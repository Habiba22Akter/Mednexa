import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import {
  AuthConfigurationError,
  AuthRequestError,
  assertSessionConfiguration,
  clearOAuthStateCookie,
  clearSessionCookie,
  createGoogleAuthorizationUrl,
  createSessionToken,
  getOAuthStateCookie,
  getSessionAccount,
  loginWithPassword,
  loginToDemoAccount,
  removeProfileImage,
  readOAuthStateCookie,
  readSessionCookie,
  registerWithPassword,
  saveProfileImage,
  setSessionCookie,
  signInWithGoogle,
  updateProfile,
  toPublicAuthAccount,
  type OAuthMode,
  type PublicAuthAccount,
} from "./auth.service.ts";
import { uploadProfileImage } from "./profile-image.service.ts";
import type { AccountRole } from "./auth.model.ts";

function getClientUrl() {
  const primaryClientUrl = process.env.CLIENT_URL?.split(",")[0]?.trim();
  return (primaryClientUrl || "http://localhost:3000").replace(/\/$/, "");
}

function redirectToAuthError(
  res: Response,
  mode: OAuthMode,
  error: string,
) {
  res.redirect(`${getClientUrl()}/${mode}?authError=${encodeURIComponent(error)}`);
}

function sameState(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function readQueryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function startGoogleAuth(req: Request, res: Response) {
  const mode: OAuthMode = req.body?.mode === "register" ? "register" : "login";
  const role: AccountRole =
    mode === "register" && req.body?.role === "operator" ? "operator" : "patient";
  const state = randomBytes(32).toString("base64url");

  try {
    assertSessionConfiguration();
    const authorizationUrl = createGoogleAuthorizationUrl(state);
    res.setHeader("Set-Cookie", getOAuthStateCookie(state, mode, role));
    res.status(200).json({ success: true, authorizationUrl });
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      res.status(503).json({
        success: false,
        message: error.message.startsWith("Google OAuth")
          ? "Google OAuth credentials are not configured on the server."
          : error.message,
      });
      return;
    }
    throw error;
  }
}

export async function handleGoogleCallback(req: Request, res: Response) {
  const stateData = readOAuthStateCookie(req);
  const mode = stateData?.mode ?? "login";
  const cookies = [clearOAuthStateCookie()];
  const providerError = readQueryString(req.query.error);
  const state = readQueryString(req.query.state);
  const code = readQueryString(req.query.code);

  if (providerError) {
    res.setHeader("Set-Cookie", cookies);
    redirectToAuthError(res, mode, "google_sign_in_cancelled");
    return;
  }

  if (!stateData || !state || !sameState(stateData.state, state)) {
    res.setHeader("Set-Cookie", cookies);
    redirectToAuthError(res, mode, "invalid_oauth_state");
    return;
  }

  if (!code) {
    res.setHeader("Set-Cookie", cookies);
    redirectToAuthError(res, mode, "google_sign_in_failed");
    return;
  }

  try {
    const account = await signInWithGoogle(code, stateData.role);
    const sessionToken = await createSessionToken(account._id.toHexString(), account.role);
    cookies.push(setSessionCookie(sessionToken));
    res.setHeader("Set-Cookie", cookies);
    res.redirect(getClientUrl());
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      res.setHeader("Set-Cookie", cookies);
      redirectToAuthError(res, mode, "auth_not_configured");
      return;
    }
    // Log the provider's short error message so local OAuth misconfiguration can
    // be diagnosed without ever logging authorization codes, tokens, or secrets.
    console.error(
      "Google OAuth callback failed:",
      error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error.",
    );
    res.setHeader("Set-Cookie", cookies);
    redirectToAuthError(res, mode, "google_sign_in_failed");
  }
}

function handleCredentialError(res: Response, error: unknown) {
  if (error instanceof AuthRequestError) {
    res.status(error.statusCode).json({ success: false, message: error.message });
    return;
  }
  if (error instanceof AuthConfigurationError) {
    res.status(503).json({ success: false, message: error.message });
    return;
  }
  console.error(
    "Authentication request failed:",
    error instanceof Error ? error.name : "Unknown error.",
  );
  res.status(500).json({ success: false, message: "Authentication could not be completed." });
}

export async function register(req: Request, res: Response) {
  try {
    assertSessionConfiguration();
    const account = await registerWithPassword(req.body);
    const token = await createSessionToken(account._id.toHexString(), account.role);
    res.setHeader("Set-Cookie", setSessionCookie(token));
    res.status(201).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export async function login(req: Request, res: Response) {
  try {
    assertSessionConfiguration();
    const account = await loginWithPassword(req.body);
    const token = await createSessionToken(account._id.toHexString(), account.role);
    res.setHeader("Set-Cookie", setSessionCookie(token));
    res.status(200).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export async function demoLogin(req: Request, res: Response) {
  try {
    assertSessionConfiguration();
    const account = await loginToDemoAccount(req.body?.role);
    const token = await createSessionToken(account._id.toHexString(), account.role);
    res.setHeader("Set-Cookie", setSessionCookie(token));
    res.status(200).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export async function getCurrentSession(req: Request, res: Response) {
  const token = readSessionCookie(req);
  const account: PublicAuthAccount | null = token
    ? await getSessionAccount(token)
    : null;

  res.status(200).json({
    success: true,
    authenticated: Boolean(account),
    user: account,
  });
}

export async function updateCurrentProfile(req: Request, res: Response) {
  if (!req.authUser) {
    res.status(401).json({ success: false, message: "Authentication is required." });
    return;
  }

  try {
    const account = await updateProfile(req.authUser.id, req.body);
    res.status(200).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export async function uploadCurrentProfileImage(req: Request, res: Response) {
  if (!req.authUser) {
    res.status(401).json({ success: false, message: "Authentication is required." });
    return;
  }

  const contentType = req.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  if (!Buffer.isBuffer(req.body)) {
    res.status(400).json({ success: false, message: "Send the image file as the request body." });
    return;
  }

  try {
    const imageUrl = await uploadProfileImage(req.body, contentType);
    const account = await saveProfileImage(req.authUser.id, imageUrl);
    res.status(200).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export async function deleteCurrentProfileImage(req: Request, res: Response) {
  if (!req.authUser) {
    res.status(401).json({ success: false, message: "Authentication is required." });
    return;
  }
  try {
    const account = await removeProfileImage(req.authUser.id);
    res.status(200).json({ success: true, user: toPublicAuthAccount(account) });
  } catch (error) {
    handleCredentialError(res, error);
  }
}

export function logout(_req: Request, res: Response) {
  res.setHeader("Set-Cookie", clearSessionCookie());
  res.status(200).json({ success: true });
}
import type {} from "../../types/express.ts";
