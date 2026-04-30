/* =============================================================
   src/lib/auth.ts — Auth session storage
   -------------------------------------------------------------
   Manages reading and writing authentication state across two
   storage backends depending on who needs the data.

   Why two backends?
     • Cookies  → visible to middleware.ts (server/edge) and the
                  browser. Tokens must live here so the server
                  can protect routes before pages render.
     • localStorage → browser only. Profile data (name, email,
                  roles) doesn't need to be server-readable.

   What it exports:
     • saveAuthSession()    → called after login; writes all fields
     • clearAuthSession()   → called on logout; wipes everything
     • getAccessToken()     → reads accessToken cookie (used by axios)
     • getRefreshToken()    → reads refreshToken cookie (used by refresh)
     • updateAuthTokens()   → called after /refresh; updates only
                              the token fields, leaves profile alone
     • hasValidAuthSession()→ checks cookie presence + expiry; used
                              by the sign-in page to skip the form
                              for already-authenticated users

   Token-related fields live in COOKIES so Next.js middleware
   (which runs on the server) can read them. User profile data
   (name, email, roles) stays in localStorage — the middleware
   doesn't need it.

   Why two storage backends?
     • Cookies are sent with every request and visible to both
       the browser and the Next.js server (via middleware).
     • localStorage is browser-only — fine for display data,
       useless for server-side route protection.
   ============================================================= */

// --- cookie keys (visible to middleware) -------------------------
const COOKIE_KEYS = {
  accessToken: "accessToken",
  refreshToken: "refreshToken",
  expiresUtc: "expiresUtc",
} as const;

// --- localStorage keys (browser-only profile data) ---------------
const STORAGE_KEYS = {
  userName: "userName",
  userId: "userId",
  email: "email",
  roles: "roles",
} as const;

// Cookie lifetime — matches typical "stay signed in" behavior.
// The actual validity of the token is enforced server-side via
// 401 responses; this max-age just controls how long the cookie
// stays on disk.
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  userName: string;
  userId: string;
  email: string;
  roles: string[];
  expiresUtc: string;
};

/* ----- Cookie helpers ------------------------------------------- */

function setCookie(name: string, value: string, maxAgeSeconds = COOKIE_MAX_AGE_SECONDS): void {
  if (typeof document === "undefined") return;
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "path=/",
    `max-age=${maxAgeSeconds}`,
    "SameSite=Lax",
  ];
  // Only mark cookies "Secure" over HTTPS — required for prod,
  // would prevent the cookie from being set on http://localhost.
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    parts.push("Secure");
  }
  document.cookie = parts.join("; ");
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  // Split on "; " so each entry is "name=value".
  // startsWith(name + "=") ensures we don't partially match
  // a cookie whose name ends with our name (e.g. "my_accessToken").
  const entry = document.cookie
    .split("; ")
    .find((row) => row.startsWith(name + "="));
  if (!entry) return null;
  // slice off "name=" and decode (we encode with encodeURIComponent on write).
  return decodeURIComponent(entry.slice(name.length + 1));
}

function deleteCookie(name: string): void {
  if (typeof document === "undefined") return;
  // Setting max-age=0 tells the browser to drop the cookie immediately.
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

/* ----- localStorage helper -------------------------------------- */

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

/* ----- Public API ----------------------------------------------- */

export function saveAuthSession(session: AuthSession): void {
  // Tokens → cookies (middleware needs to see these)
  setCookie(COOKIE_KEYS.accessToken, session.accessToken);
  setCookie(COOKIE_KEYS.refreshToken, session.refreshToken);
  setCookie(COOKIE_KEYS.expiresUtc, session.expiresUtc);

  // Profile → localStorage
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(STORAGE_KEYS.userName, session.userName);
  storage.setItem(STORAGE_KEYS.userId, session.userId);
  storage.setItem(STORAGE_KEYS.email, session.email);
  storage.setItem(STORAGE_KEYS.roles, JSON.stringify(session.roles));
}

export function clearAuthSession(): void {
  // Wipe cookies
  Object.values(COOKIE_KEYS).forEach((key) => deleteCookie(key));

  // Wipe localStorage
  const storage = getStorage();
  if (!storage) return;
  Object.values(STORAGE_KEYS).forEach((key) => storage.removeItem(key));
}

export function getAccessToken(): string | null {
  return getCookie(COOKIE_KEYS.accessToken);
}

export function getRefreshToken(): string | null {
  return getCookie(COOKIE_KEYS.refreshToken);
}

// Replace just the token-related fields after a successful refresh.
// Profile fields are left alone.
export function updateAuthTokens(tokens: {
  accessToken: string;
  refreshToken?: string;
  expiresUtc?: string;
}): void {
  setCookie(COOKIE_KEYS.accessToken, tokens.accessToken);
  if (tokens.refreshToken) {
    setCookie(COOKIE_KEYS.refreshToken, tokens.refreshToken);
  }
  if (tokens.expiresUtc) {
    setCookie(COOKIE_KEYS.expiresUtc, tokens.expiresUtc);
  }
}

export function hasValidAuthSession(): boolean {
  const token = getAccessToken();
  if (!token) return false;

  const rawExpiry = getCookie(COOKIE_KEYS.expiresUtc);
  if (!rawExpiry) return true;

  const expiry = new Date(rawExpiry);
  if (Number.isNaN(expiry.getTime())) return true;

  return expiry.getTime() > Date.now();
}
