const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/$/, "");

export const TOKEN_KEY = "splitwise.authToken";

class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Couldn't reach the server. Check your connection and try again.",
      0,
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const fieldErrors = body?.details
      ? Object.values(body.details).filter(Boolean).join(" ")
      : "";
    throw new ApiError(
      [body?.error || "Something went wrong.", fieldErrors]
        .filter(Boolean)
        .join(" "),
      response.status,
      body?.details,
    );
  }

  if (!body) {
    throw new ApiError(
      "The server returned an unreadable response.",
      response.status,
    );
  }
  return body;
}

export function getErrorMessage(error) {
  return error instanceof ApiError
    ? error.message
    : "Something went wrong. Please try again.";
}
