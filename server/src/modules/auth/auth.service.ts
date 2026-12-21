import { OAuth2Client } from "google-auth-library";
import { SignJWT, jwtVerify } from "jose";
import type { Request } from "express";
import {
  findAuthAccountById,
  upsertGoogleAccount,
  type AccountRole,
} from "./auth.model.ts";

const SESSION_COOKIE = "mednexa_session";
const OAUTH_STATE_COOKIE = "mednexa_oauth_state";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10;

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
  profileImageUrl?: string;
}

function isProduction() {
  return process.env.NODE_ENV === "production";
}

function serializeCookie(name: string, value: string, maxAge: number) {
  const secure = isProduction() ? "; Secure" : "";
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function getOAuthStateCookie(state: string, mode: OAuthMode, role: AccountRole) {
  return serializeCookie(
    OAUTH_STATE_COOKIE,
    `${state}.${mode}.${role}`,
    OAUTH_STATE_MAX_AGE_SECONDS,
  );
}

export function clearOAuthStateCookie() {
  return serializeCookie(OAUTH_STATE_COOKIE, "", 0);
}

export function setSessionCookie(token: string) {
  return serializeCookie(SESSION_COOKIE, token, SESSION_MAX_AGE_SECONDS);
}

export function clearSessionCookie() {
  return serializeCookie(SESSION_COOKIE, "", 0);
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
  const value = readCookie(request, OAUTH_STATE_COOKIE);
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
  return readCookie(request, SESSION_COOKIE);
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

  return {
    id: account._id.toHexString(),
    name: account.name,
    email: account.email,
    role: account.role,
    profileImageUrl: account.profileImageUrl,
  };
}
