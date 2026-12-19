const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(message, status, code, fields) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch {
    throw new ApiError("Couldn't reach PlaceTrack. Check your connection and try again.", 0, "NETWORK_ERROR");
  }

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = payload?.error || {};
    if (
      response.status === 401 &&
      !["/auth/me", "/auth/login", "/auth/register"].includes(path)
    ) {
      window.dispatchEvent(new Event("placetrack:unauthorized"));
    }
    throw new ApiError(
      error.message || "Something went wrong. Please try again.",
      response.status,
      error.code || "REQUEST_FAILED",
      error.fields
    );
  }
  return payload;
}

export function getErrorMessage(error) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
