import type { Filter, Sort } from "mongodb";
import {
  countDoctors,
  findDoctors,
  type Doctor,
} from "./doctors.model.ts";

export class DoctorSearchValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DoctorSearchValidationError";
  }
}

export interface DoctorSearchQuery {
  search?: unknown;
  department?: unknown;
  location?: unknown;
  minFee?: unknown;
  maxFee?: unknown;
  page?: unknown;
  limit?: unknown;
  sortBy?: unknown;
  sortOrder?: unknown;
}

const MAX_LIMIT = 100;
const SORT_FIELDS = ["name", "consultationFee", "rating"] as const;

function readString(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") {
    throw new DoctorSearchValidationError(`${name} must be a non-empty string.`);
  }
  return value.trim();
}

function readNumber(
  value: unknown,
  name: string,
  defaultValue?: number,
  integer = false,
): number | undefined {
  if (value === undefined) return defaultValue;
  if (typeof value !== "string" || value.trim() === "") {
    throw new DoctorSearchValidationError(`${name} must be a valid number.`);
  }

  const parsed = Number(value);
  if (
    !Number.isFinite(parsed) ||
    parsed < 0 ||
    (integer && !Number.isInteger(parsed))
  ) {
    throw new DoctorSearchValidationError(`${name} must be a valid non-negative ${integer ? "integer" : "number"}.`);
  }
  return parsed;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function searchDoctors(query: DoctorSearchQuery) {
  const search = readString(query.search, "search");
  const department = readString(query.department, "department");
  const location = readString(query.location, "location");
  const minFee = readNumber(query.minFee, "minFee");
  const maxFee = readNumber(query.maxFee, "maxFee");
  const page = readNumber(query.page, "page", 1, true) as number;
  const requestedLimit = readNumber(query.limit, "limit", 10, true) as number;

  if (page < 1) {
    throw new DoctorSearchValidationError("page must be at least 1.");
  }
  if (requestedLimit < 1 || requestedLimit > MAX_LIMIT) {
    throw new DoctorSearchValidationError(`limit must be between 1 and ${MAX_LIMIT}.`);
  }
  if (minFee !== undefined && maxFee !== undefined && minFee > maxFee) {
    throw new DoctorSearchValidationError("minFee cannot be greater than maxFee.");
  }

  const sortBy = readString(query.sortBy, "sortBy") ?? "rating";
  if (!SORT_FIELDS.includes(sortBy as (typeof SORT_FIELDS)[number])) {
    throw new DoctorSearchValidationError(`sortBy must be one of: ${SORT_FIELDS.join(", ")}.`);
  }

  const sortOrder = readString(query.sortOrder, "sortOrder") ?? "desc";
  if (sortOrder !== "asc" && sortOrder !== "desc") {
    throw new DoctorSearchValidationError("sortOrder must be asc or desc.");
  }

  const filters: Filter<Doctor> = {};
  if (search) {
    const expression = { $regex: escapeRegExp(search), $options: "i" };
    filters.$or = [
      { name: expression },
      { department: expression },
      { location: expression },
      { clinicAffiliation: expression },
    ];
  }
  if (department) {
    filters.department = { $regex: escapeRegExp(department), $options: "i" };
  }
  if (location) {
    filters.location = { $regex: escapeRegExp(location), $options: "i" };
  }
  if (minFee !== undefined || maxFee !== undefined) {
    filters.consultationFee = {
      ...(minFee === undefined ? {} : { $gte: minFee }),
      ...(maxFee === undefined ? {} : { $lte: maxFee }),
    };
  }

  const sort: Sort = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };
  const skip = (page - 1) * requestedLimit;
  const [doctors, total] = await Promise.all([
    findDoctors(filters, sort, skip, requestedLimit),
    countDoctors(filters),
  ]);

  return {
    doctors,
    pagination: {
      page,
      limit: requestedLimit,
      total,
      totalPages: Math.ceil(total / requestedLimit),
    },
  };
}
