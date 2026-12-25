import { MongoServerError, ObjectId } from "mongodb";
import {
  countAuthAccountsByRole,
  findAuthAccountById,
  listAdminAccounts,
  updateAdminManagedAccountRole,
  updateAdminOperatorStatus,
  type AccountRole,
  type OperatorStatus,
} from "../auth/auth.model.ts";
import type { PublicAuthAccount } from "../auth/auth.service.ts";
import {
  getPlatformAppointmentAnalytics,
  listAdminPaymentRecords,
} from "../appointments/appointment.model.ts";
import {
  countAdminDoctorListings,
  findDoctorById,
  findDoctorByOperatorId,
  listAdminDoctors,
  setDoctorOperatorLink,
  updateAdminDoctor,
  type Doctor,
} from "../doctors/doctors.model.ts";
import { getDatabase } from "../../config/db.ts";
import { AuthRequestError } from "../auth/auth.service.ts";

const MAX_PAGE_SIZE = 100;

function readPage(value: unknown, name: string, defaultValue: number) {
  if (value === undefined) return defaultValue;
  const parsed = typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new AuthRequestError(`${name} must be a positive integer.`, 400);
  }
  return parsed;
}

function readLimit(value: unknown) {
  const limit = readPage(value, "limit", 20);
  if (limit > MAX_PAGE_SIZE) {
    throw new AuthRequestError(`limit must not exceed ${MAX_PAGE_SIZE}.`, 400);
  }
  return limit;
}

function readObjectBody(body: unknown) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AuthRequestError("Request body must be a JSON object.", 400);
  }
  return body as Record<string, unknown>;
}

function publicDoctor(doctor: Doctor & { _id: ObjectId }) {
  return {
    id: doctor._id.toHexString(),
    name: doctor.name,
    department: doctor.department,
    location: doctor.location,
    clinicAffiliation: doctor.clinicAffiliation ?? null,
    consultationFee: doctor.consultationFee,
    currency: (doctor.currency ?? "bdt").toUpperCase(),
    isVerified: doctor.isVerified === true,
    isSuspended: doctor.isSuspended === true,
    isDemo: doctor.isDemo === true,
    operatorLinked: Boolean(doctor.operatorId),
    documentsSubmitted: false,
  };
}

function publicAccount(account: {
  _id: ObjectId;
  name: string;
  email: string;
  role: AccountRole;
  operatorStatus?: OperatorStatus;
  createdAt: Date;
}) {
  return {
    id: account._id.toHexString(),
    name: account.name,
    email: account.email,
    role: account.role,
    operatorStatus: account.operatorStatus ?? null,
    createdAt: account.createdAt.toISOString(),
  };
}

async function findDoctorIdsForOperator(operatorId: ObjectId) {
  const doctor = await findDoctorByOperatorId(operatorId);
  return doctor;
}

export async function getAdminOverview() {
  const [accountsByRole, doctorCount, verifiedDoctorCount, suspendedDoctorCount, appointments] =
    await Promise.all([
      countAuthAccountsByRole(),
      countAdminDoctorListings(),
      countAdminDoctorListings({ isVerified: true }),
      countAdminDoctorListings({ isSuspended: true }),
      getPlatformAppointmentAnalytics(),
    ]);

  return {
    totalUsers: Object.values(accountsByRole).reduce((total, count) => total + count, 0),
    usersByRole: {
      admin: accountsByRole.admin ?? 0,
      operator: accountsByRole.operator ?? 0,
      patient: accountsByRole.patient ?? 0,
    },
    totalDoctorListings: doctorCount,
    verifiedDoctorListings: verifiedDoctorCount,
    suspendedDoctorListings: suspendedDoctorCount,
    totalAppointments: appointments.totalAppointments,
    activeAppointments: appointments.activeAppointments,
    appointmentStatuses: appointments.appointmentStatuses,
    revenue: appointments.revenue,
    topSpecialties: appointments.topSpecialties,
  };
}

export async function getDoctorApplications(query: Record<string, unknown>) {
  const page = readPage(query.page, "page", 1);
  const limit = readLimit(query.limit);
  let verified: boolean | undefined;
  if (query.status === undefined || query.status === "pending") verified = false;
  else if (query.status === "approved") verified = true;
  else if (query.status !== "all") {
    throw new AuthRequestError("status must be pending, approved, or all.", 400);
  }

  const { data, total } = await listAdminDoctors(page, limit, verified);
  return {
    data: data.map(publicDoctor),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function reviewDoctorListing(doctorIdValue: string, body: unknown) {
  if (!ObjectId.isValid(doctorIdValue)) throw new AuthRequestError("A valid doctor ID is required.", 400);
  const input = readObjectBody(body);
  const updates: Pick<Doctor, "isVerified" | "isSuspended"> = {};
  if (typeof input.isVerified === "boolean") updates.isVerified = input.isVerified;
  if (typeof input.isSuspended === "boolean") updates.isSuspended = input.isSuspended;
  if (!Object.keys(updates).length) {
    throw new AuthRequestError("Provide isVerified or isSuspended as a boolean.", 400);
  }
  const doctor = await updateAdminDoctor(new ObjectId(doctorIdValue), updates);
  if (!doctor) throw new AuthRequestError("Doctor listing was not found.", 404);
  return publicDoctor(doctor);
}

export async function getOperatorApplications(query: Record<string, unknown>) {
  const page = readPage(query.page, "page", 1);
  const limit = readLimit(query.limit);
  const rawStatus = query.status ?? "pending";
  if (
    typeof rawStatus !== "string" ||
    !["pending", "verified", "rejected"].includes(rawStatus)
  ) {
    throw new AuthRequestError("status must be pending, verified, or rejected.", 400);
  }

  const { data, total } = await listAdminAccounts(page, limit, {
    role: "operator",
    operatorStatus: rawStatus as OperatorStatus,
  });
  const applications = await Promise.all(
    data.map(async (account) => {
      const linkedDoctor = await findDoctorIdsForOperator(account._id);
      return {
        ...publicAccount(account),
        phoneNumber: account.phoneNumber ?? null,
        bio: account.bio ?? null,
        linkedDoctor: linkedDoctor
          ? {
              id: linkedDoctor._id.toHexString(),
              name: linkedDoctor.name,
              department: linkedDoctor.department,
              isVerified: linkedDoctor.isVerified === true,
              isSuspended: linkedDoctor.isSuspended === true,
            }
          : null,
        documentsSubmitted: false,
      };
    }),
  );
  return {
    data: applications,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function reviewOperatorApplication(operatorIdValue: string, body: unknown) {
  if (!ObjectId.isValid(operatorIdValue)) {
    throw new AuthRequestError("A valid operator ID is required.", 400);
  }
  const input = readObjectBody(body);
  if (
    input.operatorStatus !== "pending" &&
    input.operatorStatus !== "verified" &&
    input.operatorStatus !== "rejected"
  ) {
    throw new AuthRequestError("operatorStatus must be pending, verified, or rejected.", 400);
  }
  if (
    input.doctorId !== undefined &&
    input.doctorId !== null &&
    input.operatorStatus !== "verified"
  ) {
    throw new AuthRequestError("A doctor profile can only be linked while verifying an operator.", 400);
  }
  const operatorId = new ObjectId(operatorIdValue);
  const operatorAccount = await findAuthAccountById(operatorIdValue);
  if (!operatorAccount || operatorAccount.role !== "operator") {
    throw new AuthRequestError("Operator application was not found.", 404);
  }
  const linkedDoctor = await findDoctorIdsForOperator(operatorId);
  if (
    input.operatorStatus === "verified" &&
    linkedDoctor &&
    (linkedDoctor.isVerified !== true || linkedDoctor.isSuspended === true) &&
    (typeof input.doctorId !== "string" || input.doctorId === linkedDoctor._id.toHexString())
  ) {
    throw new AuthRequestError(
      "The linked doctor listing must be approved and active before verifying this operator.",
      409,
    );
  }

  if (input.doctorId !== undefined && input.doctorId !== null) {
    if (typeof input.doctorId !== "string" || !ObjectId.isValid(input.doctorId)) {
      throw new AuthRequestError("doctorId must identify a valid doctor listing.", 400);
    }
    const doctorId = new ObjectId(input.doctorId);
    const doctorProfile = await findDoctorById(input.doctorId);
    if (!doctorProfile) throw new AuthRequestError("Doctor listing was not found.", 404);
    if (doctorProfile.isVerified !== true || doctorProfile.isSuspended === true) {
      throw new AuthRequestError("Only an approved, active doctor listing can be linked to an operator.", 409);
    }
    if (doctorProfile.operatorId && !doctorProfile.operatorId.equals(operatorId)) {
      throw new AuthRequestError("This doctor listing is already linked to another operator.", 409);
    }
    if (linkedDoctor && !linkedDoctor._id.equals(doctorId)) {
      await setDoctorOperatorLink(linkedDoctor._id, null);
      try {
        await setDoctorOperatorLink(doctorId, operatorId);
      } catch (error) {
        await setDoctorOperatorLink(linkedDoctor._id, operatorId);
        if (error instanceof MongoServerError && error.code === 11000) {
          throw new AuthRequestError("This doctor listing is already linked to another operator.", 409);
        }
        throw error;
      }
      await updateAdminDoctor(linkedDoctor._id, {
        isVerified: false,
        isSuspended: linkedDoctor.isSuspended === true,
      });
    }
    try {
      if (!linkedDoctor || linkedDoctor._id.equals(doctorId)) {
        const doctor = await setDoctorOperatorLink(doctorId, operatorId);
        if (!doctor) throw new AuthRequestError("Doctor listing was not found.", 404);
      }
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new AuthRequestError("This doctor or operator account is already linked elsewhere.", 409);
      }
      throw error;
    }
  }

  if (input.operatorStatus === "verified" && !linkedDoctor && !input.doctorId) {
    throw new AuthRequestError("Link a doctor profile before verifying this operator.", 409);
  }

  if (input.operatorStatus === "rejected" || input.operatorStatus === "pending") {
    const doctorToUnlink =
      input.operatorStatus === "rejected" && linkedDoctor
        ? linkedDoctor
        : input.operatorStatus === "pending" && linkedDoctor
          ? linkedDoctor
          : null;
    if (doctorToUnlink) {
      await updateAdminDoctor(doctorToUnlink._id, {
        isVerified: false,
        isSuspended: doctorToUnlink.isSuspended === true,
      });
      await setDoctorOperatorLink(doctorToUnlink._id, null);
    }
  }

  const account = await updateAdminOperatorStatus(
    operatorId,
    input.operatorStatus as OperatorStatus,
  );
  if (!account) throw new AuthRequestError("Operator application was not found.", 404);
  return publicAccount(account);
}

export async function getAdminUsers(query: Record<string, unknown>) {
  const page = readPage(query.page, "page", 1);
  const limit = readLimit(query.limit);
  let role: AccountRole | undefined;
  if (query.role !== undefined && query.role !== "all") {
    if (query.role !== "patient" && query.role !== "operator" && query.role !== "admin") {
      throw new AuthRequestError("role must be patient, operator, admin, or all.", 400);
    }
    role = query.role;
  }
  const { data, total } = await listAdminAccounts(page, limit, { role });
  return {
    data: data.map(publicAccount),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function changeAdminManagedUserRole(userIdValue: string, body: unknown) {
  if (!ObjectId.isValid(userIdValue)) throw new AuthRequestError("A valid user ID is required.", 400);
  const input = readObjectBody(body);
  if (input.role !== "patient" && input.role !== "operator") {
    throw new AuthRequestError(
      "The admin dashboard may assign patient or operator roles only. Admin access is provisioned through trusted database access.",
      403,
    );
  }

  const userId = new ObjectId(userIdValue);
  const currentUser = await findAuthAccountById(userIdValue);
  if (!currentUser) throw new AuthRequestError("User was not found.", 404);
  if (currentUser.role === "admin") {
    throw new AuthRequestError("Admin accounts cannot be changed from the dashboard.", 403);
  }
  if (currentUser.role === input.role) {
    throw new AuthRequestError("The user already has this role.", 409);
  }

  if (currentUser.role === "operator" && input.role === "patient") {
    const linkedDoctor = await findDoctorIdsForOperator(userId);
    if (linkedDoctor) {
      await updateAdminDoctor(linkedDoctor._id, {
        isVerified: false,
        isSuspended: linkedDoctor.isSuspended === true,
      });
      await setDoctorOperatorLink(linkedDoctor._id, null);
    }
  }

  const updated = await updateAdminManagedAccountRole(userId, input.role);
  if (!updated) throw new AuthRequestError("User role could not be updated.", 409);
  return publicAccount(updated);
}

export async function getAdminPaymentAudit(query: Record<string, unknown>) {
  const page = readPage(query.page, "page", 1);
  const limit = readLimit(query.limit);
  const { data, total } = await listAdminPaymentRecords((page - 1) * limit, limit);
  const transactions = await Promise.all(
    data.map(async (appointment) => {
      const [patient, doctor] = await Promise.all([
        findAuthAccountById(appointment.patientId.toHexString()),
        getDatabase()
          .collection<Doctor>("doctors")
          .findOne({ _id: appointment.doctorId }, { projection: { name: 1 } }),
      ]);
      const paid = appointment.status === "confirmed" || appointment.status === "in_person_paid";
      const clinicPayment = appointment.mode === "in_person";
      return {
        id: appointment._id.toHexString(),
        patient: patient?.name ?? "Patient account unavailable",
        doctor: doctor?.name ?? "Specialist unavailable",
        mode: appointment.mode ?? "online",
        provider: clinicPayment ? "Clinic (recorded by operator)" : "Stripe",
        status: appointment.status,
        amount: appointment.amount,
        currency: appointment.currency.toUpperCase(),
        paymentReference: clinicPayment
          ? null
          : appointment.stripePaymentIntentId ?? appointment.stripeSessionId ?? null,
        createdAt: appointment.createdAt.toISOString(),
        paidAt: paid
          ? appointment.paidAt?.toISOString() ?? appointment.updatedAt.toISOString()
          : null,
        paidBy: appointment.paidBy?.toHexString() ?? null,
      };
    }),
  );
  return {
    data: transactions,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    note: "Audit includes Mednexa appointment records only. SSLCommerz is not integrated.",
  };
}
