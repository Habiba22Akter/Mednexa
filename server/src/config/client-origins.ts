const DEFAULT_CLIENT_ORIGIN = "http://localhost:3000";

export function getAllowedClientOrigins(): Set<string> {
  const configuredOrigins = process.env.CLIENT_URL || DEFAULT_CLIENT_ORIGIN;
  return new Set(
    configuredOrigins
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
      .map((origin) => new URL(origin).origin),
  );
}

export function isAllowedClientOrigin(origin: string): boolean {
  return getAllowedClientOrigins().has(origin);
}
