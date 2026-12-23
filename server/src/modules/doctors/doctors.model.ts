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
  isSuspended?: boolean;
  isDemo?: boolean;
  profileImageUrl?: string;
  registrationNumber?: string;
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
    .find({ ...filters, isVerified: true, isSuspended: { $ne: true } })
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();
}

export async function countDoctors(filters: Filter<Doctor>): Promise<number> {
  return getDatabase().collection<Doctor>("doctors").countDocuments({
    ...filters,
    isVerified: true,
    isSuspended: { $ne: true },
  });
}

export async function listDoctorFilterOptions() {
  const doctors = getDatabase().collection<Doctor>("doctors");
  const activeFilter = { isVerified: true, isSuspended: { $ne: true } };
  const [rawDepartments, rawLocations] = await Promise.all([
    doctors.distinct("department", activeFilter),
    doctors.distinct("location", activeFilter),
  ]);
  const departments = rawDepartments.filter((value): value is string => typeof value === "string");
  const locations = rawLocations.filter((value): value is string => typeof value === "string");
  return {
    departments: departments.sort((left, right) => left.localeCompare(right)),
    locations: locations.sort((left, right) => left.localeCompare(right)),
  };
}

export async function listAdminDoctors(page: number, limit: number, verified?: boolean) {
  const filters: Filter<Doctor> = {
    ...(verified === undefined
      ? {}
      : verified
        ? { isVerified: true }
        : { isVerified: { $ne: true }, isSuspended: { $ne: true } }),
  };
  const collection = getDatabase().collection<Doctor>("doctors");
  const [data, total] = await Promise.all([
    collection
      .find(filters)
      .sort({ isVerified: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filters),
  ]);
  return { data, total };
}

export async function countDoctorsByDepartment() {
  return getDatabase()
    .collection<Doctor>("doctors")
    .aggregate<{ _id: string; count: number }>([
      { $match: { isVerified: true, isSuspended: { $ne: true } } },
      { $group: { _id: "$department", count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 8 },
    ])
    .toArray();
}

export async function countAdminDoctorListings(filter: Filter<Doctor> = {}) {
  return getDatabase().collection<Doctor>("doctors").countDocuments(filter);
}

export async function updateAdminDoctor(
  id: ObjectId,
  updates: Pick<Doctor, "isVerified" | "isSuspended">,
) {
  return getDatabase().collection<Doctor>("doctors").findOneAndUpdate(
    { _id: id },
    { $set: { ...updates, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function setDoctorOperatorLink(
  doctorId: ObjectId,
  operatorId: ObjectId | null,
) {
  await ensureOperatorLinkIndex();
  const collection = getDatabase().collection<Doctor>("doctors");
  if (operatorId) {
    return collection.findOneAndUpdate(
      { _id: doctorId },
      { $set: { operatorId, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
  }
  return collection.findOneAndUpdate(
    { _id: doctorId },
    { $unset: { operatorId: "" }, $set: { updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function findFeaturedDoctors(limit: number): Promise<WithId<Doctor>[]> {
  return getDatabase()
    .collection<Doctor>("doctors")
    .find({ isVerified: true, isSuspended: { $ne: true }, rating: { $gte: 0, $lte: 5 } })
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
