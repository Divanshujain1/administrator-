/**
 * Shared HTTP client for pacee-next → PACEE-backend.
 * Local: falls back to localhost:5001 when NEXT_PUBLIC_API_BASE_URL is unset.
 * Production: refuses to call an accidental localhost base URL.
 */

const RAW_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const DEV_FALLBACK = "http://localhost:5001";

function resolveApiBase(): string {
  if (RAW_BASE) return RAW_BASE.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") {
    // Fail closed: a prod build without the public env var must not bake in localhost.
    console.error(
      "[api] NEXT_PUBLIC_API_BASE_URL is missing in a production build. Set it before deploying.",
    );
    return "";
  }
  return DEV_FALLBACK;
}

export const API_BASE = resolveApiBase();

/** Default request timeout (ms). */
export const API_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string;
  /** Override default timeout; pass 0 to disable. */
  timeoutMs?: number;
};

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/** Register a single handler invoked on any API 401 (e.g. clear auth session). */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

function notifyUnauthorized(status: number) {
  if (status === 401 && unauthorizedHandler) {
    try {
      unauthorizedHandler();
    } catch {
      // never break the throw path
    }
  }
}

function assertApiBase() {
  if (!API_BASE) {
    throw new ApiError(
      "API is not configured. Set NEXT_PUBLIC_API_BASE_URL for this environment.",
      0,
    );
  }
  if (
    process.env.NODE_ENV === "production" &&
    /localhost|127\.0\.0\.1/i.test(API_BASE)
  ) {
    throw new ApiError(
      "API base URL points at localhost in production. Check NEXT_PUBLIC_API_BASE_URL.",
      0,
    );
  }
}

async function parseJson(res: Response): Promise<{ error?: string } & Record<string, unknown>> {
  return (await res.json().catch(() => ({}))) as { error?: string } & Record<string, unknown>;
}

function throwIfNotOk(res: Response, payload: { error?: string }): never {
  notifyUnauthorized(res.status);
  throw new ApiError(payload.error || `Request failed (${res.status})`, res.status);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  if (!timeoutMs || timeoutMs <= 0) {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError("Request timed out. Check your connection and try again.", 408);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  assertApiBase();
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  const timeoutMs = options.timeoutMs ?? API_TIMEOUT_MS;
  const res = await fetchWithTimeout(
    `${API_BASE}${path}`,
    {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    },
    timeoutMs,
  );

  const payload = await parseJson(res);
  if (!res.ok) throwIfNotOk(res, payload);
  return payload as T;
}

export async function apiForm<T>(
  path: string,
  form: FormData,
  token: string,
  method = "POST",
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<T> {
  assertApiBase();
  const res = await fetchWithTimeout(
    `${API_BASE}${path}`,
    {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    },
    timeoutMs,
  );

  const payload = await parseJson(res);
  if (!res.ok) throwIfNotOk(res, payload);
  return payload as T;
}
