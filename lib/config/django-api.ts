/**
 * Django API Configuration
 * Central configuration for Django backend communication
 */

export const DJANGO_API_URL =
  process.env.NEXT_PUBLIC_DJANGO_API_URL || "http://localhost:8000";
// Toggle whether the  frontend should rewrite backend absolute URLs to same-origin proxy paths.
// Set NEXT_PUBLIC_USE_PROXY=1 in environment to enable proxy rewriting.
export const NEXT_PUBLIC_USE_PROXY =
  (process.env.NEXT_PUBLIC_USE_PROXY || "0") === "1";

export const DJANGO_ENDPOINTS = {
  companies: {
    list: `${DJANGO_API_URL}/api/companies/`,
    detail: (id: string | number) => `${DJANGO_API_URL}/api/companies/${id}/`,
    search: (q: string) => `${DJANGO_API_URL}/api/companies/search/?q=${encodeURIComponent(q)}`,
  },
  // Auth endpoints
  auth: {
    register: `${DJANGO_API_URL}/api/users/`,
    login: `${DJANGO_API_URL}/api/users/token/`,
      forgotPassword: `${DJANGO_API_URL}/api/users/password-reset/`,
      passwordResetConfirm: `${DJANGO_API_URL}/api/users/password-reset-confirm/`,
    refresh: `${DJANGO_API_URL}/api/users/token/refresh/`,
    logout: `${DJANGO_API_URL}/api/users/logout/`,
    me: `${DJANGO_API_URL}/api/users/me/`,
  },

  // License endpoints
  licenses: {
    list: `${DJANGO_API_URL}/api/licenses/`,
    create: `${DJANGO_API_URL}/api/licenses/`,
    detail: (id: string) => `${DJANGO_API_URL}/api/licenses/${id}/`,
    update: (id: string) => `${DJANGO_API_URL}/api/licenses/${id}/`,
    renew: (id: string) => `${DJANGO_API_URL}/api/licenses/${id}/renew/`,
    verify: `${DJANGO_API_URL}/api/licenses/verify/`,
    qr: `${DJANGO_API_URL}/api/licenses/qr/`,
    download: (id: string) => `${DJANGO_API_URL}/api/licenses/download/${id}/`,
  },

  // Application endpoints
  applications: {
    list: `${DJANGO_API_URL}/api/applications/`,
    create: `${DJANGO_API_URL}/api/applications/`,
    detail: (id: string) => `${DJANGO_API_URL}/api/applications/${id}/`,
    update: (id: string) => `${DJANGO_API_URL}/api/applications/${id}/`,
    approve: (id: string) =>
      `${DJANGO_API_URL}/api/applications/${id}/approve/`,
    reject: (id: string) => `${DJANGO_API_URL}/api/applications/${id}/reject/`,
    requestInfo: (id: string) =>
      `${DJANGO_API_URL}/api/applications/${id}/request_info/`,
  },

  // Document endpoints
  documents: {
    list: `${DJANGO_API_URL}/api/documents/`,
    upload: `${DJANGO_API_URL}/api/documents/upload/`,
    delete: (id: string) => `${DJANGO_API_URL}/api/documents/${id}/`,
  },

  // Partnership endpoints
  partnerships: {
    list: `${DJANGO_API_URL}/api/partnerships/`,
    create: `${DJANGO_API_URL}/api/partnerships/`,
    detail: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/`,
    confirm: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/confirm/`,
    pending: `${DJANGO_API_URL}/api/partnerships/pending/`,
    approve: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/approve/`,
    reject: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/reject/`,
    requestCorrection: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/request_correction/`,
    publicDetail: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/public/`,
    active: `${DJANGO_API_URL}/api/partnerships/active/`,
    certificate: (id: string) => `${DJANGO_API_URL}/api/partnerships/${id}/certificate/`,
  },
  partnershipsApplications: {
    list: `${DJANGO_API_URL}/api/partnerships/applications/`,
    create: `${DJANGO_API_URL}/api/partnerships/applications/create/`,
    detail: (id: string) => `${DJANGO_API_URL}/api/partnerships/applications/${id}/`,
    approve: (id: string) => `${DJANGO_API_URL}/api/partnerships/applications/${id}/approve/`,
    reject: (id: string) => `${DJANGO_API_URL}/api/partnerships/applications/${id}/reject/`,
  },

  // Vehicle endpoints
  vehicles: {
    list: `${DJANGO_API_URL}/api/vehicles/`,
    create: `${DJANGO_API_URL}/api/vehicles/`,
    detail: (id: string) => `${DJANGO_API_URL}/api/vehicles/${id}/`,
  },

  // Analytics endpoints
  analytics: {
    dashboard: `${DJANGO_API_URL}/api/analytics/dashboard/`,
    statistics: `${DJANGO_API_URL}/api/analytics/statistics/`,
  },
};

/**
 * Get stored JWT tokens from localStorage
 */
export const getTokens = () => {
  if (typeof window === "undefined") return null;

  const tokens = localStorage.getItem("clms_tokens");
  if (!tokens) return null;

  try {
    return JSON.parse(tokens);
  } catch {
    return null;
  }
};

/**
 * Store JWT tokens in localStorage
 */
export const setTokens = (tokens: { access: string; refresh: string }) => {
  localStorage.setItem("clms_tokens", JSON.stringify(tokens));
};

/**
 * Clear stored tokens
 */
export const clearTokens = () => {
  localStorage.removeItem("clms_tokens");
};

/**
 * Make a Django API request with authentication
 */
export async function djangoApiRequest<T = any>(
  endpoint: string,
  options: RequestInit & { skipAuth?: boolean; suppressLog?: boolean } = {},
): Promise<T> {
  const tokens = getTokens();
  const headers = new Headers(options.headers || {});
  const originalEndpoint = endpoint;
  let rewroteToProxy = false;

  // Add JWT token to Authorization header
  if (!options.skipAuth && tokens?.access) {
    headers.set("Authorization", `Bearer ${tokens.access}`);
  }

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    // If running in the browser and the endpoint points at the configured DJANGO_API_URL,
    // rewrite to a same-origin path so the Next.js API routes (proxy) can be used and avoid CORS issues.
    if (
      typeof window !== "undefined" &&
      NEXT_PUBLIC_USE_PROXY &&
      endpoint.startsWith(DJANGO_API_URL)
    ) {
      try {
        endpoint = endpoint.replace(DJANGO_API_URL, "");
        rewroteToProxy = true;
        // eslint-disable-next-line no-console
        console.debug(
          "[v0] djangoApiRequest rewrote endpoint to use proxy:",
          endpoint,
        );
      } catch (e) {
        /* ignore */
      }
    } else if (
      typeof window !== "undefined" &&
      endpoint.startsWith(DJANGO_API_URL)
    ) {
      // Running in browser and proxy rewriting is disabled. Log instructional hint for developers.
      // eslint-disable-next-line no-console
      console.debug(
        "[v0] djangoApiRequest: calling backend directly (proxy disabled). If you see CORS issues, set NEXT_PUBLIC_USE_PROXY=1 to use Next proxy or enable CORS on the Django server.",
      );
    }

    let response = await fetch(endpoint, {
      ...options,
      cache: "no-store",
      headers,
    });

    // Handle redirects (some dev servers may respond with 308/301 to normalize paths)
    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (loc) {
        // Resolve relative locations
        let target = loc;
        try {
          const baseOrigin =
            typeof window !== "undefined" &&
            window.location &&
            window.location.origin
              ? window.location.origin
              : DJANGO_API_URL;
          const base = new URL(
            String(endpoint).startsWith("http")
              ? endpoint
              : baseOrigin + String(endpoint),
            baseOrigin,
          );
          target = new URL(loc, base).toString();
        } catch (e) {
          /* ignore */
        }
        const followResp = await fetch(target, { ...options, headers });
        if (!followResp.ok) {
          // let error handling below process it
          response = followResp;
        } else {
          return followResp.json() as Promise<T>;
        }
      }
    }

    // Handle unauthorized (401) - refresh token and retry
    if (response.status === 401 && tokens?.refresh && !options.skipAuth) {
      const refreshed = await refreshAccessToken(tokens.refresh);
      if (refreshed) {
        // Retry original request with new token
        return djangoApiRequest<T>(endpoint, { ...options, skipAuth: false });
      }
    }

    // Special-case: some dev setups return 405 for POST to Next.js proxy path.
    // If we rewrote to proxy and received 405 Method Not Allowed, retry against the original backend URL.
    if (response.status === 405 && rewroteToProxy && String(options.method || "").toUpperCase() === "POST") {
      try {
        const retryResp = await fetch(originalEndpoint, {
          ...options,
          cache: "no-store",
          headers,
        });
        if (retryResp.ok) {
          return retryResp.json() as Promise<T>;
        }
        // Replace response so the error handling below surfaces backend error details if available
        response = retryResp;
      } catch (e) {
        // fall through to error handling
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(async () => {
        const txt = await response.text().catch(() => "");
        return { detail: txt };
      });

      try {
        const isMeEndpoint =
          originalEndpoint.endsWith("/api/users/me/") ||
          endpoint.endsWith("/api/users/me/") ||
          originalEndpoint.includes("/api/users/me/") ||
          endpoint.includes("/api/users/me/");
        if (isMeEndpoint && (response.status === 404 || response.status === 401)) {
          try {
            clearTokens();
            if (typeof window !== "undefined") localStorage.removeItem("clms_user");
          } catch {}
        }
      } catch {}

      let message = "";
      if (errorData && typeof errorData === "object") {
        const detailStr =
          errorData.detail && String(errorData.detail).trim().length > 0
            ? String(errorData.detail).trim()
            : "";
        if (detailStr) {
          message = detailStr;
        } else {
          const firstNonEmpty = Object.entries(errorData).find(([k, v]) => {
            if (k === "detail") return false;
            return typeof v === "string" && String(v).trim().length > 0;
          });
          if (firstNonEmpty) {
            message = String(firstNonEmpty[1]).trim();
          }
        }
      }
      if (!message) {
        message = `API Error: ${response.status} ${response.statusText || ""}`.trim();
      }

      try {
        if (!errorData || typeof errorData !== "object") {
          (errorData as any) = { detail: message };
        } else if (!errorData.detail || String(errorData.detail).trim().length === 0) {
          (errorData as any).detail = message;
        }
      } catch (e) {}

      const error: any = new Error(message);
      error.status = response.status;
      error.error = errorData;
      try {
        (error as any).endpoint = endpoint;
      } catch {}
      if (!options.suppressLog) {
        if (response.status === 404) {
          console.debug("[v0][djangoApiRequest] Resource not found (404)", {
            endpoint,
            body: errorData,
          });
        } else {
          console.debug("[v0][djangoApiRequest] API error", {
            endpoint,
            status: response.status,
            body: errorData,
          });
        }
      }
      throw error;
    }

    return response.json() as Promise<T>;
  } catch (error: any) {
    // Network-level failures (e.g. DNS, connection refused) often surface as TypeError: "Failed to fetch".
    try {
      const asString = String(error || "");
      if (error instanceof TypeError || /failed to fetch/i.test(asString)) {
        const msg = `Network error: could not reach backend at ${DJANGO_API_URL}. Is the Django server running and reachable?`;
        const e: any = new Error(msg);
        e.status = 0;
        e.error = { detail: msg };
        try {
          e.endpoint = endpoint;
        } catch (e2) {}
        if (!options.suppressLog)
          console.error("[v0] Django API network error:", e);
        throw e;
      }
    } catch (ne) {
      // ignore and continue to normalization
    }

    // Normalize any other thrown error so callers always receive an object with a non-empty `error.detail`.
    try {
      const errAny: any = error || {};
      const candidateDetail =
        (errAny?.error?.detail && String(errAny.error.detail).trim()) ||
        (errAny?.message && String(errAny.message).trim()) ||
        "";
      if (!candidateDetail) {
        const msg =
          `API Error: ${errAny?.status || "network"} ${errAny?.statusText || ""}`.trim();
        const e: any = new Error(msg);
        e.status = errAny?.status || 0;
        e.error = { detail: msg };
        try {
          e.endpoint = endpoint;
        } catch (e2) {}
        if (!options.suppressLog)
          console.error("[v0] Django API normalized error:", e);
        throw e;
      }
    } catch (e) {
      // if normalization failed, fall back to throwing the original error
      if (!options.suppressLog)
        console.error("[v0] Django API error (normalization failed):", error);
      throw error;
    }

    if (!options.suppressLog) {
      if (error?.status === 404) {
        // 404s are common and usually handled by UI; keep as debug/warn to avoid console noise
        console.debug("[v0] Django API 404 (Not Found):", error);
      } else {
        console.error("[v0] Django API error:", error);
      }
    }
    throw error;
  }
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(
  refreshToken: string,
): Promise<boolean> {
  try {
    const response = await fetch(DJANGO_ENDPOINTS.auth.refresh, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      clearTokens();
      return false;
    }

    const data = await response.json();
    setTokens({ access: data.access, refresh: refreshToken });
    return true;
  } catch (error) {
    console.error("[v0] Token refresh failed:", error);
    clearTokens();
    return false;
  }
}
