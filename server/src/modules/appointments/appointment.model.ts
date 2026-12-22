import { ObjectId, type Filter, type WithId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export type SlotStatus = "available" | "held" | "booked";
export type AppointmentStatus = "pending_payment" | "confirmed" | "cancelled" | "payment_failed";

export interface AvailabilitySlot {
  doctorId: ObjectId;
  startsAt: Date;
  endsAt: Date;
  status: SlotStatus;
  isDemo?: boolean;
  heldBy?: ObjectId;
  holdExpiresAt?: Date;
  appointmentId?: ObjectId;
  createdAt: Date;
}

export interface Appointment {
  patientId: ObjectId;
  doctorId: ObjectId;
  slotId: ObjectId;
  status: AppointmentStatus;
  amount: number;
  currency: string;
  stripeSessionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

let indexesReady: Promise<void> | undefined;

async function ensureIndexes() {
  if (!indexesReady) {
    const database = getDatabase();
    indexesReady = Promise.all([
      database.collection<AvailabilitySlot>("availability_slots").createIndex(
        { doctorId: 1, startsAt: 1 },
        { unique: true },
      ),
      database.collection<Appointment>("appointments").createIndex(
        { patientId: 1, createdAt: -1 },
      ),
      database.collection<Appointment>("appointments").createIndex(
        { stripeSessionId: 1 },
        { unique: true, sparse: true },
      ),
    ]).then(() => undefined);
  }
  try {
    await indexesReady;
  } catch (error) {
    indexesReady = undefined;
    throw error;
  }
}

export async function findAvailabilitySlot(id: string): Promise<WithId<AvailabilitySlot> | null> {
  if (!ObjectId.isValid(id)) return null;
  await ensureIndexes();
  return getDatabase()
    .collection<AvailabilitySlot>("availability_slots")
    .findOne({ _id: new ObjectId(id) });
}

export async function listAvailabilitySlots(
  doctorId: ObjectId,
  from: Date,
  to: Date,
): Promise<WithId<AvailabilitySlot>[]> {
  await ensureIndexes();
  const now = new Date();
  const filters: Filter<AvailabilitySlot> = {
    doctorId,
    startsAt: { $gte: from, $lt: to },
    $or: [
      { status: "available" },
      { status: "held", holdExpiresAt: { $lte: now } },
    ],
  };
  return getDatabase()
    .collection<AvailabilitySlot>("availability_slots")
    .find(filters)
    .sort({ startsAt: 1 })
    .toArray();
}

export async function reserveAvailabilitySlot(
  slotId: ObjectId,
  patientId: ObjectId,
  expiresAt: Date,
): Promise<WithId<AvailabilitySlot> | null> {
  await ensureIndexes();
  const now = new Date();
  return getDatabase().collection<AvailabilitySlot>("availability_slots").findOneAndUpdate(
    {
      _id: slotId,
      $or: [
        { status: "available" },
        { status: "held", holdExpiresAt: { $lte: now } },
      ],
    },
    {
      $set: { status: "held", heldBy: patientId, holdExpiresAt: expiresAt },
      $unset: { appointmentId: "" },
    },
    { returnDocument: "after" },
  );
}

export async function createAppointment(
  input: Omit<Appointment, "createdAt" | "updatedAt">,
): Promise<WithId<Appointment>> {
  await ensureIndexes();
  const now = new Date();
  const appointment: Appointment = { ...input, createdAt: now, updatedAt: now };
  const result = await getDatabase().collection<Appointment>("appointments").insertOne(appointment);
  return { ...appointment, _id: result.insertedId };
}

export async function attachAppointmentToSlot(
  slotId: ObjectId,
  patientId: ObjectId,
  appointmentId: ObjectId,
) {
  const result = await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: "held", heldBy: patientId },
    { $set: { appointmentId } },
  );
  if (result.matchedCount !== 1) {
    throw new Error("The appointment slot reservation was lost.");
  }
}

export async function setStripeSession(appointmentId: ObjectId, sessionId: string) {
  const result = await getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, status: { $in: ["pending_payment", "confirmed"] } },
    { $set: { stripeSessionId: sessionId, updatedAt: new Date() } },
  );
  if (result.matchedCount !== 1) {
    throw new Error("Pending appointment was not found while storing its payment session.");
  }
}

export async function releaseAppointmentSlot(
  slotId: ObjectId,
  patientId: ObjectId,
  appointmentId?: ObjectId,
) {
  await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    {
      _id: slotId,
      status: "held",
      heldBy: patientId,
      ...(appointmentId ? { appointmentId } : {}),
    },
    {
      $set: { status: "available" },
      $unset: { heldBy: "", holdExpiresAt: "", appointmentId: "" },
    },
  );
}

export async function setAppointmentStatus(
  appointmentId: ObjectId,
  status: AppointmentStatus,
) {
  return getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, status: "pending_payment" },
    { $set: { status, updatedAt: new Date() } },
  );
}

export async function findAppointmentByStripeSession(sessionId: string) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({ stripeSessionId: sessionId });
}

export async function findAppointmentByStripeSessionForPatient(
  sessionId: string,
  patientId: ObjectId,
) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({
    stripeSessionId: sessionId,
    patientId,
  });
}

export async function findAppointmentById(id: string) {
  if (!ObjectId.isValid(id)) return null;
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({ _id: new ObjectId(id) });
}

export async function findAppointmentByIdForPatient(id: ObjectId, patientId: ObjectId) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({
    _id: id,
    patientId,
  });
}

export async function listPatientAppointments(patientId: ObjectId) {
  await ensureIndexes();
  return getDatabase()
    .collection<Appointment>("appointments")
    .find({ patientId })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();
}

export async function updateSlotAfterPayment(slotId: ObjectId, appointmentId: ObjectId) {
  await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: "held", appointmentId },
    {
      $set: { status: "booked" },
      $unset: { heldBy: "", holdExpiresAt: "" },
    },
  );
}

export async function releaseSlotAfterPaymentExpiry(slotId: ObjectId, appointmentId: ObjectId) {
  await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: "held", appointmentId },
    {
      $set: { status: "available" },
      $unset: { heldBy: "", holdExpiresAt: "", appointmentId: "" },
    },
  );
}

export async function releaseExpiredAvailabilitySlot(slotId: ObjectId) {
  await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: "held", holdExpiresAt: { $lte: new Date() } },
    {
      $set: { status: "available" },
      $unset: { heldBy: "", holdExpiresAt: "", appointmentId: "" },
    },
  );
}

export async function findAppointmentBySlotId(slotId: ObjectId) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({
    slotId,
    status: "pending_payment",
  });
}
