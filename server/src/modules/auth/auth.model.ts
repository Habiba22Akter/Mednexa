import { ObjectId, type WithId } from "mongodb";
import { getDatabase } from "../../config/db.ts";

export type AccountRole = "patient" | "operator";

export interface AuthAccount {
  googleId: string;
  name: string;
  email: string;
  role: AccountRole;
  profileImageUrl?: string;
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
      accounts.createIndex({ googleId: 1 }, { unique: true }),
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
  const updatedFields = {
    name: input.name,
    email: input.email,
    updatedAt: now,
    ...(input.profileImageUrl ? { profileImageUrl: input.profileImageUrl } : {}),
  };

  await accounts.updateOne(
    { googleId: input.googleId },
    {
      $set: updatedFields,
      $setOnInsert: {
        googleId: input.googleId,
        role: input.role,
        createdAt: now,
      },
      ...(!input.profileImageUrl ? { $unset: { profileImageUrl: "" } } : {}),
    },
    { upsert: true },
  );

  const account = await accounts.findOne({ googleId: input.googleId });
  if (!account) {
    throw new Error("Google account could not be loaded after sign-in.");
  }
  return account;
}

export async function findAuthAccountById(id: string): Promise<WithId<AuthAccount> | null> {
  if (!ObjectId.isValid(id)) return null;
  return getAccountsCollection().findOne({ _id: new ObjectId(id) });
}
