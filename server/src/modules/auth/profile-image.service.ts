import { AuthConfigurationError, AuthRequestError } from "./auth.service.ts";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function isValidImage(buffer: Buffer, contentType: string) {
  if (contentType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (contentType === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  return (
    contentType === "image/webp" &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function readImageUrl(value: unknown): string | undefined {
  if (
    typeof value !== "object" ||
    value === null ||
    !("success" in value) ||
    value.success !== true ||
    !("data" in value)
  ) return undefined;
  const data = value.data;
  if (typeof data !== "object" || data === null || !("url" in data)) return undefined;
  if (typeof data.url !== "string") return undefined;

  try {
    const url = new URL(data.url);
    return url.protocol === "https:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export async function uploadProfileImage(buffer: Buffer, contentType: string): Promise<string> {
  if (!allowedTypes.has(contentType)) {
    throw new AuthRequestError("Upload a JPEG, PNG, or WebP profile image.", 415);
  }
  if (buffer.length === 0) {
    throw new AuthRequestError("Choose a profile image first.", 400);
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new AuthRequestError("Profile images must be smaller than 5 MB.", 413);
  }
  if (!isValidImage(buffer, contentType)) {
    throw new AuthRequestError("The uploaded file is not a valid image.", 400);
  }

  const apiKey = process.env.IMGBB_API_KEY;
  if (!apiKey) {
    throw new AuthConfigurationError("IMGBB_API_KEY is not configured.");
  }

  const formData = new FormData();
  formData.set("image", buffer.toString("base64"));
  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
    { method: "POST", body: formData, signal: AbortSignal.timeout(15_000) },
  );
  const payload: unknown = await response.json();
  const imageUrl = readImageUrl(payload);
  if (!response.ok || !imageUrl) {
    throw new AuthRequestError("ImgBB could not store this profile image.", 502);
  }

  return imageUrl;
}
