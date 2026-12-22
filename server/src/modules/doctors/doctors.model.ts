import { ObjectId, type Filter, type Sort, type WithId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export interface Doctor {
  demoKey?: string;
  operatorId?: ObjectId;
  clinicAffiliation?: string;
  name: string;
  department: string;
  location: string;
  consultationFee: number;
  rating?: number;
  isVerified?: boolean;
  isDemo?: boolean;
  profileImageUrl?: string;
  currency?: string;
}

let operatorLinkIndexReady: Promise<void> | undefined;

async function ensureOperatorLinkIndex() {
  if (!operatorLinkIndexReady) {
    operatorLinkIndexReady = getDatabase()
      .collection<Doctor>("doctors")
      .createIndex({ operatorId: 1 }, { unique: true, sparse: true })
      .then(() => undefined);
  }
  try {
    await operatorLinkIndexReady;
  } catch (error) {
    operatorLinkIndexReady = undefined;
    throw error;
  }
}

export async function findDoctors(
  filters: Filter<Doctor>,
  sort: Sort,
  skip: number,
  limit: number,
): Promise<WithId<Doctor>[]> {
  return getDatabase()
    .collection<Doctor>("doctors")
    .find(filters)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();
}

export async function countDoctors(filters: Filter<Doctor>): Promise<number> {
  return getDatabase().collection<Doctor>("doctors").countDocuments(filters);
}

export async function findFeaturedDoctors(limit: number): Promise<WithId<Doctor>[]> {
  return getDatabase()
    .collection<Doctor>("doctors")
    .find({ isVerified: true, rating: { $gte: 0, $lte: 5 } })
    .sort({ rating: -1, name: 1 })
    .limit(limit)
    .toArray();
}

export async function findDoctorById(id: string): Promise<WithId<Doctor> | null> {
  if (!ObjectId.isValid(id)) return null;
  return getDatabase().collection<Doctor>("doctors").findOne({ _id: new ObjectId(id) });
}

export async function findDoctorByOperatorId(operatorId: ObjectId): Promise<WithId<Doctor> | null> {
  await ensureOperatorLinkIndex();
  return getDatabase().collection<Doctor>("doctors").findOne({ operatorId });
}
