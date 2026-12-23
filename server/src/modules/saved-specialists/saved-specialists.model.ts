import { ObjectId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export interface SavedSpecialist {
  patientId: ObjectId;
  doctorId: ObjectId;
  createdAt: Date;
}

let indexesReady: Promise<void> | undefined;

async function ensureIndexes() {
  if (!indexesReady) {
    indexesReady = getDatabase()
      .collection<SavedSpecialist>("saved_specialists")
      .createIndex({ patientId: 1, doctorId: 1 }, { unique: true })
      .then(() => undefined);
  }
  try {
    await indexesReady;
  } catch (error) {
    indexesReady = undefined;
    throw error;
  }
}

export async function listSavedSpecialistIds(patientId: ObjectId) {
  await ensureIndexes();
  const rows = await getDatabase()
    .collection<SavedSpecialist>("saved_specialists")
    .find({ patientId })
    .sort({ createdAt: -1 })
    .toArray();
  return rows.map((row) => row.doctorId);
}

export async function saveSpecialist(patientId: ObjectId, doctorId: ObjectId) {
  await ensureIndexes();
  await getDatabase().collection<SavedSpecialist>("saved_specialists").updateOne(
    { patientId, doctorId },
    { $setOnInsert: { patientId, doctorId, createdAt: new Date() } },
    { upsert: true },
  );
}

export async function removeSavedSpecialist(patientId: ObjectId, doctorId: ObjectId) {
  await ensureIndexes();
  const result = await getDatabase()
    .collection<SavedSpecialist>("saved_specialists")
    .deleteOne({ patientId, doctorId });
  return result.deletedCount > 0;
}
