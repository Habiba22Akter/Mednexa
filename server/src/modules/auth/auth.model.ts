import { ObjectId, type WithId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export type AccountRole = "admin" | "operator" | "patient";
export type OperatorStatus = "pending" | "verified" | "rejected";

export interface AuthAccount {
  googleId?: string;
  passwordHash?: string;
  name: string;
  email: string;
  role: AccountRole;
  operatorStatus?: OperatorStatus;
  profileImageUrl?: string;
  bio?: string;
  phoneNumber?: string;
  createdAt: Date;
  updatedAt: Date;
}

let indexesReady: Promise<void> | undefined;

function getAccountsCollection() {
  return getDatabase().collection<AuthAccount>("users");
}

async function ensureIndexes() {
  if (!indexesReady) {
    const accounts = getAccountsCollection();
    indexesReady = Promise.all([
      accounts.createIndex({ email: 1 }, { unique: true }),
      accounts.createIndex({ googleId: 1 }, { unique: true, sparse: true }),
    ]).then(() => undefined);
  }

  try {
    await indexesReady;
  } catch (error) {
    indexesReady = undefined;
    throw error;
  }
}

export async function upsertGoogleAccount(input: {
  googleId: string;
  name: string;
  email: string;
  role: AccountRole;
  profileImageUrl?: string;
}): Promise<WithId<AuthAccount>> {
  await ensureIndexes();
  const accounts = getAccountsCollection();
  const now = new Date();
  const updatedFields: Partial<AuthAccount> = {
    googleId: input.googleId,
    name: input.name,
    email: input.email,
    updatedAt: now,
    ...(input.profileImageUrl ? { profileImageUrl: input.profileImageUrl } : {}),
  };

  const existing =
    (await accounts.findOne({ googleId: input.googleId })) ??
    (await accounts.findOne({ email: input.email }));
  if (existing) {
    await accounts.updateOne(
      { _id: existing._id },
      {
        $set: updatedFields,
        ...(!input.profileImageUrl ? { $unset: { profileImageUrl: "" } } : {}),
      },
    );
    const updated = await accounts.findOne({ _id: existing._id });
    if (!updated) throw new Error("Google account could not be loaded after sign-in.");
    return updated;
  }

  await accounts.insertOne({
    googleId: input.googleId,
    name: input.name,
    email: input.email,
    role: input.role,
    ...(input.role === "operator" ? { operatorStatus: "pending" as const } : {}),
    createdAt: now,
    updatedAt: now,
    ...(input.profileImageUrl ? { profileImageUrl: input.profileImageUrl } : {}),
  });
  const account = await accounts.findOne({ googleId: input.googleId });
  if (!account) {
    throw new Error("Google account could not be loaded after sign-in.");
  }
  return account;
}

export async function createPasswordAccount(input: {
  name: string;
  email: string;
  passwordHash: string;
  role: AccountRole;
  profileImageUrl?: string;
}): Promise<WithId<AuthAccount>> {
  await ensureIndexes();
  const accounts = getAccountsCollection();
  const now = new Date();
  const result = await accounts.insertOne({
    ...input,
    ...(input.role === "operator" ? { operatorStatus: "pending" as const } : {}),
    createdAt: now,
    updatedAt: now,
  });
  const account = await accounts.findOne({ _id: result.insertedId });
  if (!account) {
    throw new Error("Registered account could not be loaded.");
  }
  return account;
}

export async function findAuthAccountByEmail(email: string): Promise<WithId<AuthAccount> | null> {
  await ensureIndexes();
  return getAccountsCollection().findOne({ email });
}

export async function findAuthAccountById(id: string): Promise<WithId<AuthAccount> | null> {
  if (!ObjectId.isValid(id)) return null;
  return getAccountsCollection().findOne({ _id: new ObjectId(id) });
}

export async function updateAuthAccountProfile(
  id: string,
  updates: Pick<AuthAccount, "name" | "bio" | "phoneNumber">,
): Promise<WithId<AuthAccount> | null> {
  if (!ObjectId.isValid(id)) return null;
  return getAccountsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updates, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}

export async function updateAuthAccountProfileImage(
  id: string,
  profileImageUrl: string,
): Promise<WithId<AuthAccount> | null> {
  if (!ObjectId.isValid(id)) return null;
  return getAccountsCollection().findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { profileImageUrl, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
}
