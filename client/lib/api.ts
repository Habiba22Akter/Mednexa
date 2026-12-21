const configuredApiUrl =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
const normalizedApiUrl = configuredApiUrl.replace(/\/+$/, "");
export const API_URL = normalizedApiUrl.endsWith("/api")
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`;

interface ApiOptions extends RequestInit {
  token?: string;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<T> {
  const { token, headers, body, ...restOptions } = options;

  const requestHeaders = new Headers(headers);

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  if (body && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...restOptions,
      body,
      headers: requestHeaders,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Could not reach the API at ${API_URL}. Check NEXT_PUBLIC_API_URL and the server CLIENT_URL CORS setting.`,
      );
    }
    throw error;
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      `The API returned an unexpected response (${response.status}). Set NEXT_PUBLIC_API_URL to the server API base URL ending in /api.`,
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data as T;
}