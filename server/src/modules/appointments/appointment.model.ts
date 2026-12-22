import { ObjectId, type Filter, type WithId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export type SlotStatus = "available" | "held" | "booked";
export type SlotMode = "online" | "in_person";
export type AppointmentStatus =
  | "pending_payment"
  | "confirmed"
  | "in_person_unpaid"
  | "in_person_paid"
  | "cancelled"
  | "payment_failed";
export type ConsultationStatus = "pending" | "in_progress" | "completed";
export type AttendanceStatus = "attended" | "no_show";

export interface AvailabilitySlot {
  doctorId: ObjectId;
  startsAt: Date;
  endsAt: Date;
  status: SlotStatus;
  consultationFee?: number;
  mode?: SlotMode;
  occupancyKeys?: number[];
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
  consultationStatus?: ConsultationStatus;
  attendanceStatus?: AttendanceStatus;
  feedbackRating?: number;
  patientMedicalHistory?: string;
  patientSymptoms?: string;
  prescriptionText?: string;
  consultationNotesText?: string;
  paidAt?: Date;
  paidBy?: ObjectId;
  mode?: SlotMode;
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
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
      database.collection<AvailabilitySlot>("availability_slots").createIndex(
        { doctorId: 1, occupancyKeys: 1 },
        { unique: true, partialFilterExpression: { occupancyKeys: { $exists: true } } },
      ),
      database.collection<Appointment>("appointments").createIndex(
        { patientId: 1, createdAt: -1 },
      ),
      database.collection<Appointment>("appointments").createIndex({ doctorId: 1, status: 1, slotId: 1 }),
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

export async function listDoctorSlots(
  doctorId: ObjectId,
  from: Date,
  to: Date,
): Promise<WithId<AvailabilitySlot>[]> {
  await ensureIndexes();
  return getDatabase()
    .collection<AvailabilitySlot>("availability_slots")
    .find({ doctorId, startsAt: { $gte: from, $lt: to } })
    .sort({ startsAt: 1 })
    .limit(500)
    .toArray();
}

export async function findOverlappingAvailabilitySlot(
  doctorId: ObjectId,
  startsAt: Date,
  endsAt: Date,
  excludeSlotId?: ObjectId,
) {
  await ensureIndexes();
  return getDatabase().collection<AvailabilitySlot>("availability_slots").findOne({
    doctorId,
    ...(excludeSlotId ? { _id: { $ne: excludeSlotId } } : {}),
    startsAt: { $lt: endsAt },
    endsAt: { $gt: startsAt },
    status: { $in: ["available", "held", "booked"] },
  });
}

export async function createDoctorSlot(
  input: Omit<AvailabilitySlot, "createdAt">,
): Promise<WithId<AvailabilitySlot>> {
  await ensureIndexes();
  const slot: AvailabilitySlot = { ...input, createdAt: new Date() };
  const result = await getDatabase().collection<AvailabilitySlot>("availability_slots").insertOne(slot);
  return { ...slot, _id: result.insertedId };
}

export async function updateDoctorSlot(
  slotId: ObjectId,
  doctorId: ObjectId,
  input: Pick<AvailabilitySlot, "startsAt" | "endsAt" | "consultationFee" | "mode" | "occupancyKeys">,
) {
  await ensureIndexes();
  return getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, doctorId, status: "available", startsAt: { $gt: new Date() } },
    { $set: input },
  );
}

export async function deleteDoctorSlot(slotId: ObjectId, doctorId: ObjectId) {
  await ensureIndexes();
  return getDatabase().collection<AvailabilitySlot>("availability_slots").deleteOne({
    _id: slotId,
    doctorId,
    status: "available",
    startsAt: { $gt: new Date() },
  });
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

export async function hasConfirmedDoctorSlotCollision(doctorId: ObjectId, startsAt: Date, endsAt: Date) {
  await ensureIndexes();
  const [collision] = await getDatabase().collection<Appointment>("appointments").aggregate([
    { $match: { doctorId, status: "confirmed" } },
    { $lookup: { from: "availability_slots", localField: "slotId", foreignField: "_id", as: "slot" } },
    { $unwind: "$slot" },
    { $match: { "slot.startsAt": { $lt: endsAt }, "slot.endsAt": { $gt: startsAt } } },
    { $limit: 1 },
    { $project: { _id: 1 } },
  ]).toArray();
  return Boolean(collision);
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

export async function updateOperatorClinicalRecord(
  appointmentId: ObjectId,
  doctorId: ObjectId,
  record: { prescriptionText: string; consultationNotesText: string },
) {
  return getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, doctorId, consultationStatus: { $in: ["in_progress", "completed"] } },
    { $set: { ...record, updatedAt: new Date() } },
  );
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
  const allowedCurrentStatuses: AppointmentStatus[] =
    status === "cancelled"
      ? ["pending_payment", "in_person_unpaid"]
      : ["pending_payment"];
  return getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, status: { $in: allowedCurrentStatuses } },
    { $set: { status, updatedAt: new Date() } },
  );
}

export async function markStripeAppointmentPaid(
  appointmentId: ObjectId,
  paymentIntentId: string | undefined,
) {
  return getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, status: "pending_payment" },
    {
      $set: {
        status: "confirmed",
        paidAt: new Date(),
        updatedAt: new Date(),
        ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
      },
    },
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

export async function listDoctorAppointments(doctorId: ObjectId) {
  await ensureIndexes();
  return getDatabase()
    .collection<Appointment>("appointments")
    .find({
      doctorId,
      status: { $in: ["confirmed", "in_person_unpaid", "in_person_paid"] },
    })
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();
}

export async function findDoctorAppointment(appointmentId: ObjectId, doctorId: ObjectId) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").findOne({
    _id: appointmentId,
    doctorId,
  });
}

export async function updateDoctorAppointmentAttendance(
  appointmentId: ObjectId,
  doctorId: ObjectId,
  attendanceStatus: AttendanceStatus,
) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").updateOne(
    {
      _id: appointmentId,
      doctorId,
      status: { $in: ["confirmed", "in_person_unpaid", "in_person_paid"] },
      $or: [{ consultationStatus: "pending" }, { consultationStatus: { $exists: false } }],
    },
    { $set: { attendanceStatus, updatedAt: new Date() } },
  );
}

export async function updateDoctorAppointmentProgress(
  appointmentId: ObjectId,
  doctorId: ObjectId,
  consultationStatus: Exclude<ConsultationStatus, "pending">,
) {
  await ensureIndexes();
  const lifecycleFilter: Filter<Appointment> =
    consultationStatus === "in_progress"
      ? { $or: [{ consultationStatus: "pending" }, { consultationStatus: { $exists: false } }] }
      : { consultationStatus: "in_progress" };
  return getDatabase().collection<Appointment>("appointments").updateOne(
    {
      _id: appointmentId,
      doctorId,
      status: { $in: ["confirmed", "in_person_unpaid", "in_person_paid"] },
      ...lifecycleFilter,
      ...(consultationStatus === "in_progress" ? { attendanceStatus: { $ne: "no_show" } } : {}),
    },
    {
      $set: {
        consultationStatus,
        ...(consultationStatus === "in_progress" ? { attendanceStatus: "attended" as const } : {}),
        updatedAt: new Date(),
      },
    },
  );
}

export async function markInPersonPaymentReceived(
  appointmentId: ObjectId,
  doctorId: ObjectId,
  operatorId: ObjectId,
) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").updateOne(
    { _id: appointmentId, doctorId, status: "in_person_unpaid" },
    {
      $set: {
        status: "in_person_paid",
        paidAt: new Date(),
        paidBy: operatorId,
        updatedAt: new Date(),
      },
    },
  );
}

export async function saveAppointmentFeedback(
  appointmentId: ObjectId,
  patientId: ObjectId,
  rating: number,
) {
  await ensureIndexes();
  return getDatabase().collection<Appointment>("appointments").updateOne(
    {
      _id: appointmentId,
      patientId,
      status: { $in: ["confirmed", "in_person_paid"] },
      consultationStatus: "completed",
      feedbackRating: { $exists: false },
    },
    { $set: { feedbackRating: rating, updatedAt: new Date() } },
  );
}

export async function getDoctorAppointmentAnalytics(doctorIds: ObjectId[]) {
  await ensureIndexes();
  const [result] = await getDatabase()
    .collection<Appointment>("appointments")
    .aggregate<{
      overview: Array<{ totalAppointments: number; paidAppointments: number }>;
      revenue: Array<{ _id: string; amount: number; count: number }>;
      feedback: Array<{ average: number; count: number }>;
      monthly: Array<{ _id: { doctorId: ObjectId; year: number; month: number }; appointments: number }>;
      perDoctor: Array<{ doctorId: string; appointmentCount: number; totalRevenue: number; averageRating: number | null; ratingCount: number }>;
    }>([
      {
        $match: {
          doctorId: { $in: doctorIds },
          status: { $in: ["confirmed", "in_person_unpaid", "in_person_paid"] },
        },
      },
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,
                totalAppointments: { $sum: 1 },
                paidAppointments: {
                  $sum: {
                    $cond: [{ $in: ["$status", ["confirmed", "in_person_paid"]] }, 1, 0],
                  },
                },
              },
            },
            { $project: { _id: 0, totalAppointments: 1, paidAppointments: 1 } },
          ],
          revenue: [
            { $match: { status: { $in: ["confirmed", "in_person_paid"] } } },
            {
              $group: {
                _id: "$currency",
                amount: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
          ],
          feedback: [
            { $match: { feedbackRating: { $type: "number" } } },
            {
              $group: {
                _id: null,
                average: { $avg: "$feedbackRating" },
                count: { $sum: 1 },
              },
            },
            { $project: { _id: 0, average: 1, count: 1 } },
          ],
          monthly: [
            { $group: { _id: { doctorId: "$doctorId", year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, appointments: { $sum: 1 } } },
            { $project: { _id: 1, appointments: 1 } },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
          ],
          perDoctor: [
            { $group: {
              _id: "$doctorId",
              appointmentCount: { $sum: 1 },
              totalRevenue: { $sum: { $cond: [{ $in: ["$status", ["confirmed", "in_person_paid"]] }, "$amount", 0] } },
              averageRating: { $avg: "$feedbackRating" },
              ratingCount: { $sum: { $cond: [{ $isNumber: "$feedbackRating" }, 1, 0] } },
            } },
            { $project: { _id: 0, doctorId: { $toString: "$_id" }, appointmentCount: 1, totalRevenue: 1, averageRating: 1, ratingCount: 1 } },
          ],
        },
      },
    ])
    .toArray();

  return {
    totalAppointments: result?.overview[0]?.totalAppointments ?? 0,
    paidAppointments: result?.overview[0]?.paidAppointments ?? 0,
    revenue: (result?.revenue ?? []).map((entry) => ({
      currency: entry._id.toUpperCase(),
      amount: entry.amount,
      count: entry.count,
    })),
    feedbackAverage: result?.feedback[0]?.average ?? null,
    feedbackCount: result?.feedback[0]?.count ?? 0,
    monthlyAppointments: (result?.monthly ?? []).map((entry) => ({
      doctorId: entry._id.doctorId.toHexString(), year: entry._id.year, month: entry._id.month, appointments: entry.appointments,
    })),
    perDoctor: (result?.perDoctor ?? []).map((entry) => ({
      doctorId: entry.doctorId, appointmentCount: entry.appointmentCount, totalRevenue: entry.totalRevenue,
      averageRating: entry.averageRating, ratingCount: entry.ratingCount,
    })),
  };
}

export async function getPlatformAppointmentAnalytics(now = new Date()) {
  await ensureIndexes();
  const [result] = await getDatabase()
    .collection<Appointment>("appointments")
    .aggregate<{
      totals: Array<{ totalAppointments: number }>;
      active: Array<{ activeAppointments: number }>;
      statuses: Array<{ _id: AppointmentStatus; count: number }>;
      revenue: Array<{ _id: string; amount: number; count: number }>;
      specialties: Array<{ _id: string; count: number }>;
    }>([
      {
        $facet: {
          totals: [{ $count: "totalAppointments" }],
          statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          active: [
            {
              $match: {
                status: {
                  $in: ["pending_payment", "confirmed", "in_person_unpaid", "in_person_paid"],
                },
              },
            },
            {
              $lookup: {
                from: "availability_slots",
                localField: "slotId",
                foreignField: "_id",
                as: "slot",
              },
            },
            { $unwind: "$slot" },
            { $match: { "slot.startsAt": { $gte: now } } },
            { $count: "activeAppointments" },
          ],
          revenue: [
            { $match: { status: { $in: ["confirmed", "in_person_paid"] } } },
            {
              $group: {
                _id: "$currency",
                amount: { $sum: "$amount" },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          specialties: [
            {
              $match: {
                status: { $in: ["confirmed", "in_person_unpaid", "in_person_paid"] },
              },
            },
            {
              $lookup: {
                from: "doctors",
                localField: "doctorId",
                foreignField: "_id",
                as: "doctor",
              },
            },
            { $unwind: "$doctor" },
            { $group: { _id: "$doctor.department", count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
            { $limit: 8 },
          ],
        },
      },
    ])
    .toArray();
  return {
    totalAppointments: result?.totals[0]?.totalAppointments ?? 0,
    activeAppointments: result?.active[0]?.activeAppointments ?? 0,
    appointmentStatuses: Object.fromEntries(
      (result?.statuses ?? []).map((entry) => [entry._id, entry.count]),
    ) as Partial<Record<AppointmentStatus, number>>,
    revenue: (result?.revenue ?? []).map((entry) => ({
      currency: entry._id.toUpperCase(),
      amount: entry.amount,
      count: entry.count,
    })),
    topSpecialties: (result?.specialties ?? []).map((entry) => ({
      specialty: entry._id,
      appointments: entry.count,
    })),
  };
}

export async function listAdminPaymentRecords(skip: number, limit: number) {
  await ensureIndexes();
  const collection = getDatabase().collection<Appointment>("appointments");
  const [data, total] = await Promise.all([
    collection
      .find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments({}),
  ]);
  return { data, total };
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

export async function markAvailabilitySlotBookedWithoutPayment(
  slotId: ObjectId,
  patientId: ObjectId,
  appointmentId: ObjectId,
) {
  return getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: "held", heldBy: patientId, appointmentId },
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

export async function releaseCancelledAppointmentSlot(slotId: ObjectId, appointmentId: ObjectId) {
  await getDatabase().collection<AvailabilitySlot>("availability_slots").updateOne(
    { _id: slotId, status: { $in: ["held", "booked"] }, appointmentId },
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
