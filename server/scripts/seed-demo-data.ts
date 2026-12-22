import { connectToMongoDB, disconnectFromMongoDB, getDatabase } from "../src/config/db.ts";
import type { Doctor } from "../src/modules/doctors/doctors.model.ts";
import type { AvailabilitySlot } from "../src/modules/appointments/appointment.model.ts";

const sampleDoctors: Array<Doctor & { demoKey: string }> = [
  { demoKey: "cardiology", name: "Dr. Naima Rahman", department: "Cardiology", location: "Uttara, Dhaka", clinicAffiliation: "Mednexa Specialist Centre — Uttara", consultationFee: 1200, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "cardiology-dhanmondi", name: "Dr. Farid Hasan", department: "Cardiology", location: "Dhanmondi, Dhaka", clinicAffiliation: "Mednexa Specialist Centre — Dhanmondi", consultationFee: 1400, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "cardiology-chattogram", name: "Dr. Sabiha Karim", department: "Cardiology", location: "Panchlaish, Chattogram", clinicAffiliation: "Mednexa Specialist Centre — Chattogram", consultationFee: 1100, rating: 4.6, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "neurology", name: "Dr. Rafiq Mahmud", department: "Neurology", location: "Gulshan, Dhaka", clinicAffiliation: "Mednexa Specialist Centre — Gulshan", consultationFee: 1500, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "neurology-sylhet", name: "Dr. Mehnaz Sultana", department: "Neurology", location: "Zindabazar, Sylhet", clinicAffiliation: "Mednexa Specialist Centre — Sylhet", consultationFee: 1300, rating: 4.6, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "neurology-rajshahi", name: "Dr. Ashik Hossain", department: "Neurology", location: "Boalia, Rajshahi", clinicAffiliation: "Mednexa Specialist Centre — Rajshahi", consultationFee: 1200, rating: 4.5, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "pediatrics", name: "Dr. Lamiya Noor", department: "Pediatrics", location: "Mirpur, Dhaka", clinicAffiliation: "Mednexa Child Health Centre — Mirpur", consultationFee: 900, rating: 4.9, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "pediatrics-khulna", name: "Dr. Mahir Islam", department: "Pediatrics", location: "Sonadanga, Khulna", clinicAffiliation: "Mednexa Child Health Centre — Khulna", consultationFee: 800, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "pediatrics-chattogram", name: "Dr. Orpa Chowdhury", department: "Pediatrics", location: "Agrabad, Chattogram", clinicAffiliation: "Mednexa Child Health Centre — Agrabad", consultationFee: 950, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "dermatology", name: "Dr. Zarin Ahmed", department: "Dermatology", location: "Banani, Dhaka", clinicAffiliation: "Mednexa Skin Centre — Banani", consultationFee: 1100, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "dermatology-rajshahi", name: "Dr. Samiha Akter", department: "Dermatology", location: "Shaheb Bazar, Rajshahi", clinicAffiliation: "Mednexa Skin Centre — Rajshahi", consultationFee: 850, rating: 4.6, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "dermatology-sylhet", name: "Dr. Rasheda Islam", department: "Dermatology", location: "Ambarkhana, Sylhet", clinicAffiliation: "Mednexa Skin Centre — Sylhet", consultationFee: 900, rating: 4.5, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "orthopedics", name: "Dr. Anik Sarker", department: "Orthopedics", location: "Dhanmondi, Dhaka", clinicAffiliation: "Mednexa Bone and Joint Centre — Dhanmondi", consultationFee: 1300, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "orthopedics-chattogram", name: "Dr. Nabila Yasmin", department: "Orthopedics", location: "Khulshi, Chattogram", clinicAffiliation: "Mednexa Bone and Joint Centre — Khulshi", consultationFee: 1200, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "orthopedics-khulna", name: "Dr. Saif Uddin", department: "Orthopedics", location: "Khalishpur, Khulna", clinicAffiliation: "Mednexa Bone and Joint Centre — Khulna", consultationFee: 1000, rating: 4.5, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "general-medicine", name: "Dr. Rehana Kabir", department: "General Medicine", location: "Uttara, Dhaka", clinicAffiliation: "Mednexa Family Health Centre — Uttara", consultationFee: 700, rating: 4.7, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "general-medicine-sylhet", name: "Dr. Tariq Rahman", department: "General Medicine", location: "Subid Bazar, Sylhet", clinicAffiliation: "Mednexa Family Health Centre — Sylhet", consultationFee: 650, rating: 4.6, isVerified: true, isDemo: true, currency: "bdt" },
  { demoKey: "general-medicine-rajshahi", name: "Dr. Sadia Haque", department: "General Medicine", location: "Laxmipur, Rajshahi", clinicAffiliation: "Mednexa Family Health Centre — Rajshahi", consultationFee: 700, rating: 4.8, isVerified: true, isDemo: true, currency: "bdt" },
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
  for (const doctor of sampleDoctors) {
    await doctorsCollection.updateOne(
      { demoKey: doctor.demoKey },
      { $set: doctor },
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

  console.log(`Prepared ${doctorIds.length} clearly labelled sample specialist profiles and ${insertedSlots} new sample slots.`);
}

seedDemoData()
  .catch((error: unknown) => {
    console.error("Demo data seeding failed:", error instanceof Error ? error.message : "Unknown error.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectFromMongoDB();
  });
