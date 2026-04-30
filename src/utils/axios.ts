/* =============================================================
   src/utils/axios.ts — Shared REST API client
   -------------------------------------------------------------
   The single axios instance used for all REST calls in the app
   (booking create, update, delete, logout).

   What it sets up:
     • Request interceptor  → reads accessToken from cookies and
       attaches "Authorization: Bearer <token>" to every request
     • Response interceptor → catches 401 (expired/invalid token)
       and attempts an automatic token refresh before retrying

   Token refresh logic:
     • On 401 → POST /identity/api/accounts/refresh
     • On success → updateAuthTokens(), retry original request
     • If multiple requests fail at once → only ONE refresh call
       is made; others queue until the new token is ready
     • On refresh failure → clearAuthSession() + hard redirect
       to /sign-in?next=<current path>

   Why raw axios for the /refresh call?
     Using apiClient for the refresh request would trigger this
     same interceptor on a 401 from /refresh, causing an
     infinite loop. Raw axios bypasses the interceptor.
   ============================================================= */

import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import {
  getAccessToken,
  getRefreshToken,
  updateAuthTokens,
  clearAuthSession,
} from "@/lib/auth";
import { API } from "@/config/api";

/* =========================================================
   Shared axios instance for all REST calls.
   ---------------------------------------------------------
   • Request interceptor  → attaches the bearer token.
   • Response interceptor → on 401, tries to refresh the
     token once, then retries the original request.
   ========================================================= */

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_HOST,
  headers: { "Content-Type": "application/json" },
});

// ── Request interceptor ─────────────────────────────────────
// Runs before every outgoing request. Attaches the access
// token from cookies (via getAccessToken in lib/auth.ts).
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Refresh coordination ────────────────────────────────────
// If 5 requests fail with 401 at the same time, we don't want
// to call /refresh 5 times. Instead the FIRST one runs the
// refresh, and the others wait for it to finish, then retry
// with the new token.
//
// `isRefreshing`     → is a refresh currently in flight?
// `pendingRequests`  → callbacks to run once it finishes
let isRefreshing = false;
let pendingRequests: Array<(token: string | null) => void> = [];

// Marker we attach to a request so we don't try to refresh
// it twice. (After one failed retry, we give up.)
type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Shape of the /refresh endpoint response. Adjust if the
// real API returns different field names.
type RefreshResponse = {
  accessToken: string;
  refreshToken?: string;
  expiresUtc?: string;
};

// ── Response interceptor ────────────────────────────────────
apiClient.interceptors.response.use(
  // Successful responses pass through untouched.
  (response) => response,

  // Errors go through this branch.
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;

    // Bail out (don't try to refresh) if any of these are true:
    //   • there's no original request (shouldn't happen)
    //   • the error wasn't a 401 (refresh only fixes auth)
    //   • we already retried this exact request once
    //   • the failing call IS the refresh endpoint itself
    //     (otherwise we'd loop forever)
    if (
      !original ||
      error.response?.status !== 401 ||
      original._retry ||
      original.url?.includes("/accounts/refresh")
    ) {
      return Promise.reject(error);
    }

    // Another request is already refreshing → queue this one
    // and resume it once the new token arrives.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingRequests.push((newToken) => {
          if (!newToken) {
            reject(error); // refresh failed → propagate the original error
            return;
          }
          original.headers.Authorization = `Bearer ${newToken}`;
          resolve(apiClient(original));
        });
      });
    }

    // Mark + lock so concurrent 401s queue instead of double-refreshing.
    original._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) throw new Error("No refresh token stored");

      // Call /refresh with raw axios (NOT apiClient) so the
      // request interceptor doesn't loop and so a 401 from the
      // refresh endpoint doesn't re-trigger this branch.
      const { data } = await axios.post<RefreshResponse>(
        API.auth.refresh,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } }
      );

      // Save the new tokens. updateAuthTokens leaves user profile
      // fields (name, email, roles) untouched.
      updateAuthTokens(data);

      // Wake up any other requests waiting on this refresh.
      flushPending(data.accessToken);

      // Retry the original request with the new token.
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return apiClient(original);
    } catch (refreshError) {
      // Refresh failed → reject everyone in the queue, wipe the
      // session, and bounce to /sign-in. We use window.location
      // (hard navigation) because we're outside React Router here.
      flushPending(null);
      clearAuthSession();
      if (typeof window !== "undefined" && window.location.pathname !== "/sign-in") {
        const next = encodeURIComponent(
          window.location.pathname + window.location.search
        );
        window.location.href = `/sign-in?next=${next}`;
      }
      return Promise.reject(refreshError);
    } finally {
      // Always release the lock so future 401s can start a fresh refresh.
      isRefreshing = false;
    }
  }
);

function flushPending(token: string | null) {
  pendingRequests.forEach((cb) => cb(token));
  pendingRequests = [];
}

export default apiClient;
