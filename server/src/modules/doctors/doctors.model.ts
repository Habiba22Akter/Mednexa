import type { Filter, Sort } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export interface Doctor {
  name: string;
  department: string;
  location: string;
  consultationFee: number;
  rating?: number;
}

export async function findDoctors(
  filters: Filter<Doctor>,
  sort: Sort,
  skip: number,
  limit: number,
): Promise<Doctor[]> {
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
