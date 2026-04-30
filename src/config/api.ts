/* =============================================================
   src/config/api.ts — API URL constants
   -------------------------------------------------------------
   Single source of truth for every backend URL in the app.
   All hooks and utilities import from here — nothing hardcodes
   a host directly.

   What it exports:
     • API_CONFIG  → REST URLs for cargo booking operations
                     (CARGO_BOOKING_URL used by all booking hooks)
     • API         → Auth + GraphQL URLs
                     (login, logout, refresh, graphql)

   How to change the host:
     Set NEXT_PUBLIC_API_HOST in .env.local.
     Falls back to https://sharing.moamlogistics.com.
   ============================================================= */

// Single source of truth for API URLs.
// Reads the host from env, with a fallback for local dev.
const HOST = (
  process.env.NEXT_PUBLIC_API_HOST || "https://sharing.moamlogistics.com"
).replace(/\/+$/, "");

const CARGO = `${HOST}/cargo/api`;
const CARGO_BOOKING = `${CARGO}/Booking`;

// Used by cargo booking hooks (cargo-shaped URLs).
export const API_CONFIG = {
  BASE_URL: HOST,
  CARGO_URL: CARGO,
  CARGO_BOOKING_URL: CARGO_BOOKING,
};

// Used by sign-in, logout, refresh, and graphql.
export const API = {
  auth: {
    login: `${HOST}/identity/api/accounts/login-admin`,
    logout: `${HOST}/identity/api/accounts/logout`,
    refresh: `${HOST}/identity/api/accounts/refresh`,
  },
  graphql: `${HOST}/graphql`,
} as const;
