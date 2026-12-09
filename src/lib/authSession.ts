// In-memory session token store (never persisted to localStorage or sessionStorage)
let memoryAuthToken: string | null = null;
let sessionRecoveryHandler: (() => Promise<string | null>) | null = null;
let inFlightRecovery: Promise<string | null> | null = null;

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function registerSessionRecoveryHandler(
  handler: (() => Promise<string | null>) | null
): void {
  sessionRecoveryHandler = handler;
}

async function performRequest(url: string, options: RequestInit, token: string | null): Promise<Response> {
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, {
    ...options,
    credentials: 'same-origin',
    headers,
  });
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  let response = await performRequest(url, options, memoryAuthToken);

  if (
    response.status === 401 &&
    !url.startsWith('/api/auth/') &&
    sessionRecoveryHandler
  ) {
    if (!inFlightRecovery) {
      inFlightRecovery = sessionRecoveryHandler().finally(() => {
        inFlightRecovery = null;
      });
    }
    const freshToken = await inFlightRecovery;
    if (freshToken) {
      response = await performRequest(url, options, freshToken);
    }
  }

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!response.ok) {
    const errMsg =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed with status ${response.status}`;
    throw new Error(errMsg);
  }

  return parsed as T;
}
