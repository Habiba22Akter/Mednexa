import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import {
  AuthConfigurationError,
  clearOAuthStateCookie,
  clearSessionCookie,
  createGoogleAuthorizationUrl,
  createSessionToken,
  getOAuthStateCookie,
  getSessionAccount,
  readOAuthStateCookie,
  readSessionCookie,
  setSessionCookie,
  signInWithGoogle,
  type OAuthMode,
  type PublicAuthAccount,
} from "./auth.service.ts";
import type { AccountRole } from "./auth.model.ts";

function getClientUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");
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
  const mode = req.query.mode === "register" ? "register" : "login";
  const role: AccountRole =
    mode === "register" && req.query.role === "operator" ? "operator" : "patient";
  const state = randomBytes(32).toString("base64url");

  try {
    const authorizationUrl = createGoogleAuthorizationUrl(state);
    res.setHeader("Set-Cookie", getOAuthStateCookie(state, mode, role));
    res.redirect(authorizationUrl);
  } catch (error) {
    if (error instanceof AuthConfigurationError) {
      redirectToAuthError(res, mode, "google_not_configured");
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
    console.error("Google OAuth callback failed:", error);
    res.setHeader("Set-Cookie", cookies);
    redirectToAuthError(res, mode, "google_sign_in_failed");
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

export function logout(_req: Request, res: Response) {
  res.setHeader("Set-Cookie", clearSessionCookie());
  res.status(200).json({ success: true });
}
