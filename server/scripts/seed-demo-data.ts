import { connectToMongoDB, disconnectFromMongoDB, getDatabase } from "../src/config/db.ts";
import type { Doctor } from "../src/modules/doctors/doctors.model.ts";
import type { AvailabilitySlot } from "../src/modules/appointments/appointment.model.ts";

const demoDoctors: Array<Doctor & { demoKey: string }> = [
  { demoKey: "cardiology", name: "Demo Doctor One", department: "Cardiology", location: "Dhaka", consultationFee: 800, rating: 4.9, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "neurology", name: "Demo Doctor Two", department: "Neurology", location: "Dhaka", consultationFee: 1000, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "pediatrics", name: "Demo Doctor Three", department: "Pediatrics", location: "Chattogram", consultationFee: 700, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "dermatology", name: "Demo Doctor Four", department: "Dermatology", location: "Dhaka", consultationFee: 900, rating: 4.6, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "orthopedics", name: "Demo Doctor Five", department: "Orthopedics", location: "Sylhet", consultationFee: 1100, rating: 4.5, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "general-medicine", name: "Demo Doctor Six", department: "General Medicine", location: "Dhaka", consultationFee: 600, rating: 4.4, isVerified: true, isDemo: true, currency: "bdt" },
];

function dhakaDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, Number(value)]));
  return { year: values.year, month: values.month, day: values.day };
}

async function seedDemoData() {
  if (process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error("Set ALLOW_DEMO_SEED=true to explicitly seed fictional demo records.");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo data seeding is disabled in production.");
  }

  await connectToMongoDB();
  const database = getDatabase();
  const doctorsCollection = database.collection<Doctor & { demoKey: string }>("doctors");
  const slotsCollection = database.collection<AvailabilitySlot>("availability_slots");
  await doctorsCollection.createIndex({ demoKey: 1 }, { unique: true, sparse: true });
  await slotsCollection.createIndex({ doctorId: 1, startsAt: 1 }, { unique: true });

  const doctorIds = [];
  for (const doctor of demoDoctors) {
    await doctorsCollection.updateOne(
      { demoKey: doctor.demoKey },
      { $setOnInsert: doctor },
      { upsert: true },
    );
    const savedDoctor = await doctorsCollection.findOne({ demoKey: doctor.demoKey });
    if (!savedDoctor) throw new Error(`Could not load seeded demo doctor: ${doctor.demoKey}`);
    doctorIds.push(savedDoctor._id);
  }

  const baseDate = dhakaDateParts(new Date());
  const slotTimes = [9, 10, 14, 15];
  let insertedSlots = 0;
  for (const doctorId of doctorIds) {
    for (let dayOffset = 1; dayOffset <= 14; dayOffset += 1) {
      for (const localHour of slotTimes) {
        const startsAt = new Date(Date.UTC(
          baseDate.year,
          baseDate.month - 1,
          baseDate.day + dayOffset,
          localHour - 6,
        ));
        const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000);
        const result = await slotsCollection.updateOne(
          { doctorId, startsAt },
          {
            $setOnInsert: {
              doctorId,
              startsAt,
              endsAt,
              status: "available",
              isDemo: true,
              createdAt: new Date(),
            },
          },
          { upsert: true },
        );
        if (result.upsertedCount) insertedSlots += 1;
      }
    }
  }

  console.log(`Seeded ${doctorIds.length} demo doctors and ${insertedSlots} new demo slots.`);
}

seedDemoData()
  .catch((error: unknown) => {
    console.error("Demo data seeding failed:", error instanceof Error ? error.message : "Unknown error.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectFromMongoDB();
  });
