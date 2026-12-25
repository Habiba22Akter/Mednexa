import { OAuth2Client } from "google-auth-library";
import { SignJWT, jwtVerify } from "jose";
import { compare, hash } from "bcryptjs";
import { MongoServerError, type WithId } from "mongodb";
import type { Request } from "express";
import {
  createPasswordAccount,
  clearAuthAccountProfileImage,
  findAuthAccountByEmail,
  findAuthAccountById,
  updateAuthAccountProfile,
  updateAuthAccountProfileImage,
  upsertGoogleAccount,
  type AccountRole,
  type AuthAccount,
} from "./auth.model.ts";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

function getSessionCookieName() {
  return isProduction() ? "__Host-mednexa_session" : "mednexa_session";
}

function getOAuthStateCookieName() {
  return isProduction() ? "__Host-mednexa_oauth_state" : "mednexa_oauth_state";
}

export type OAuthMode = "login" | "register";

export class AuthConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigurationError";
  }
}

export interface PublicAuthAccount {
  id: string;
  name: string;
  email: string;
  role: AccountRole;
  isDemoAccount?: boolean;
  operatorStatus?: "pending" | "verified" | "rejected";
  profileImageUrl?: string;
  bio?: string;
  phoneNumber?: string;
}

export function toPublicAuthAccount(account: WithId<AuthAccount>): PublicAuthAccount {
  return {
    id: account._id.toHexString(),
    name: account.name,
    email: account.email,
    role: account.role,
    isDemoAccount: account.isDemoAccount === true,
    operatorStatus: account.operatorStatus,
    profileImageUrl: account.profileImageUrl,
    bio: account.bio,
    phoneNumber: account.phoneNumber,
  };
}

export class AuthRequestError extends Error {
  public readonly statusCode: number;

  constructor(
    message: string,
    statusCode: number,
  ) {
    super(message);
    this.name = "AuthRequestError";
    this.statusCode = statusCode;
  }
}

let dummyPasswordHash: Promise<string> | undefined;

function getDummyPasswordHash() {
  dummyPasswordHash ??= hash("mednexa-invalid-login-placeholder", 12);
  return dummyPasswordHash;
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

function serializeCookie(name: string, value: string, maxAge: number) {
  const secure = isProduction() ? "; Secure" : "";
  const sameSite = isProduction() ? "None" : "Lax";
  return `${name}=${value}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAge}${secure}`;
}

export function getOAuthStateCookie(state: string, mode: OAuthMode, role: AccountRole) {
  return serializeCookie(
    getOAuthStateCookieName(),
    `${state}.${mode}.${role}`,
    OAUTH_STATE_MAX_AGE_SECONDS,
  );
}

export function clearOAuthStateCookie() {
  return serializeCookie(getOAuthStateCookieName(), "", 0);
}

export function setSessionCookie(token: string) {
  return serializeCookie(getSessionCookieName(), token, SESSION_MAX_AGE_SECONDS);
}

export function clearSessionCookie() {
  return serializeCookie(getSessionCookieName(), "", 0);
}

function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return undefined;

  for (const pair of cookieHeader.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 0) continue;
    if (pair.slice(0, separator).trim() === name) {
      return pair.slice(separator + 1).trim();
    }
  }
  return undefined;
}

export function readOAuthStateCookie(
  request: Request,
): { state: string; mode: OAuthMode; role: AccountRole } | null {
  const value = readCookie(request, getOAuthStateCookieName());
  if (!value) return null;

  const parts = value.split(".");
  const state = parts[0];
  const mode = parts[1];
  const role = parts[2];
  if (!state) return null;
  if (mode !== "login" && mode !== "register") return null;
  if (role !== "patient" && role !== "operator") return null;
  return {
    state,
    mode: mode as OAuthMode,
    role: role as AccountRole,
  };
}

export function readSessionCookie(request: Request) {
  return readCookie(request, getSessionCookieName());
}

export function createOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new AuthConfigurationError("Google OAuth credentials are not configured.");
  }

  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL ??
    `http://localhost:${process.env.PORT || 5001}/api/v1/auth/google/callback`;

  return new OAuth2Client(clientId, clientSecret, callbackUrl);
}

export function createGoogleAuthorizationUrl(state: string) {
  return createOAuthClient().generateAuthUrl({
    access_type: "online",
    include_granted_scopes: true,
    prompt: "select_account",
    scope: ["openid", "email", "profile"],
    state,
  });
}

export function assertSessionConfiguration() {
  getSessionSecret();
}

function readObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new AuthRequestError("Request body must be a JSON object.", 400);
  }
  return value as Record<string, unknown>;
}

function readRequiredString(
  value: unknown,
  field: string,
  maxLength: number,
): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new AuthRequestError(`${field} is required and must be at most ${maxLength} characters.`, 400);
  }
  return value.trim();
}

function normalizeEmail(value: unknown) {
  const email = readRequiredString(value, "Email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AuthRequestError("Enter a valid email address.", 400);
  }
  return email;
}

function readProfileImageUrl(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value !== "string") {
    throw new AuthRequestError("Profile image URL must be a valid HTTP or HTTPS URL.", 400);
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new Error("Unsupported protocol.");
    }
    return url.toString();
  } catch {
    throw new AuthRequestError("Profile image URL must be a valid HTTP or HTTPS URL.", 400);
  }
}

export async function registerWithPassword(input: unknown): Promise<WithId<AuthAccount>> {
  const body = readObject(input);
  const name = readRequiredString(body.name, "Name", 100);
  const email = normalizeEmail(body.email);
  const password = body.password;
  if (
    typeof password !== "string" ||
    password.length < 6 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new AuthRequestError(
      "Password must be 6-72 bytes and include at least one uppercase and one lowercase letter.",
      400,
    );
  }

  const roleValue = body.role ?? "patient";
  if (roleValue !== "patient" && roleValue !== "operator") {
    throw new AuthRequestError("Role must be patient or operator.", 400);
  }

  const profileImageUrl = readProfileImageUrl(body.profileImageUrl);
  const passwordHash = await hash(password, 12);
  try {
    const account = await createPasswordAccount({
      name,
      email,
      passwordHash,
      role: roleValue,
      ...(profileImageUrl ? { profileImageUrl } : {}),
    });
    return account;
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      throw new AuthRequestError("An account with this email already exists.", 409);
    }
    throw error;
  }
}

export async function updateProfile(accountId: string, input: unknown): Promise<WithId<AuthAccount>> {
  const body = readObject(input);
  const name = readRequiredString(body.name, "Name", 100);
  const bio = body.bio ?? "";
  if (typeof bio !== "string" || bio.length > 500) {
    throw new AuthRequestError("Bio must be at most 500 characters.", 400);
  }

  const phoneNumber = body.phoneNumber ?? "";
  if (
    typeof phoneNumber !== "string" ||
    (phoneNumber !== "" && !/^\+?[0-9\s()-]{7,30}$/.test(phoneNumber))
  ) {
    throw new AuthRequestError("Enter a valid phone number.", 400);
  }

  const account = await updateAuthAccountProfile(accountId, {
    name,
    bio: bio.trim(),
    phoneNumber: phoneNumber.trim(),
  });
  if (!account) throw new AuthRequestError("Account could not be found.", 404);
  return account;
}

export async function saveProfileImage(accountId: string, profileImageUrl: string) {
  const account = await updateAuthAccountProfileImage(accountId, profileImageUrl);
  if (!account) throw new AuthRequestError("Account could not be found.", 404);
  return account;
}

export async function removeProfileImage(accountId: string) {
  const account = await clearAuthAccountProfileImage(accountId);
  if (!account) throw new AuthRequestError("Account could not be found.", 404);
  return account;
}

export async function loginWithPassword(input: unknown): Promise<WithId<AuthAccount>> {
  const body = readObject(input);
  const email = normalizeEmail(body.email);
  if (
    typeof body.password !== "string" ||
    body.password.length === 0 ||
    Buffer.byteLength(body.password, "utf8") > 72
  ) {
    throw new AuthRequestError("Password must be provided and no longer than 72 bytes.", 400);
  }

  const account = await findAuthAccountByEmail(email);
  const matches = await compare(
    body.password,
    account?.passwordHash ?? (await getDummyPasswordHash()),
  );
  if (!account?.passwordHash || !matches) {
    throw new AuthRequestError("Invalid email or password.", 401);
  }
  return account;
}

export async function loginToDemoAccount(roleValue: unknown): Promise<WithId<AuthAccount>> {
  if (roleValue !== "patient" && roleValue !== "operator" && roleValue !== "admin") {
    throw new AuthRequestError("Choose a valid demo account role.", 400);
  }
  const role = roleValue as AccountRole;
  const email = `demo.${role}@mednexa.local`;
  const existing = await findAuthAccountByEmail(email);
  if (existing) {
    if (existing.isDemoAccount !== true || existing.role !== role) {
      throw new AuthRequestError("This demo account email is already used by another account.", 409);
    }
    return existing;
  }
  const names = { patient: "Demo Patient", operator: "Demo Operator", admin: "Demo Admin" };
  const passwordHash = await hash("MednexaDemo2026!", 12);
  try {
    return await createPasswordAccount({
      name: names[role],
      email,
      passwordHash,
      role,
      isDemoAccount: true,
      ...(role === "operator" ? { operatorStatus: "verified" } : {}),
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      const raced = await findAuthAccountByEmail(email);
      if (raced?.isDemoAccount && raced.role === role) return raced;
    }
    throw error;
  }
}

export async function signInWithGoogle(code: string, role: AccountRole) {
  const oauthClient = createOAuthClient();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const { tokens } = await oauthClient.getToken(code);

  if (!tokens.id_token || !clientId) {
    throw new Error("Google did not return a verifiable identity token.");
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: clientId,
  });
  const profile = ticket.getPayload();
  if (!profile?.sub || !profile.email || profile.email_verified !== true) {
    throw new Error("Google account email is not verified.");
  }

  return upsertGoogleAccount({
    googleId: profile.sub,
    name: profile.name?.trim() || profile.email,
    email: profile.email.toLowerCase(),
    role,
    profileImageUrl: profile.picture,
  });
}

function getSessionSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new AuthConfigurationError("JWT_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(accountId: string, role: AccountRole) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(accountId)
    .setIssuer("mednexa-api")
    .setAudience("mednexa-web")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSessionSecret());
}

export async function getSessionAccount(token: string): Promise<PublicAuthAccount | null> {
  const secret = getSessionSecret();
  let subject: string;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      audience: "mednexa-web",
      issuer: "mednexa-api",
    });
    if (typeof payload.sub !== "string") return null;
    subject = payload.sub;
  } catch {
    return null;
  }

  const account = await findAuthAccountById(subject);
  if (!account) return null;

  return toPublicAuthAccount(account);
}
