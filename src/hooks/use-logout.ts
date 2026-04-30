/* =============================================================
   src/hooks/use-logout.ts — Logout hook
   -------------------------------------------------------------
   Handles the full sign-out sequence.

   What it does:
     • POSTs to /identity/api/accounts/logout so the server
       can invalidate the session token
     • Clears local auth state (cookies + localStorage) via
       clearAuthSession()
     • Clears the React Query cache (qc.clear()) so no
       previous user's data leaks to the next session
     • Redirects to /sign-in and shows a toast

   Important:
     Logout is always completed locally even if the server call
     fails (network error, already-expired token). The user is
     never "stuck" signed in because of an API error.
   ============================================================= */

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import apiClient from "@/utils/axios";
import { API } from "@/config/api";
import { clearAuthSession } from "@/lib/auth";

/* =========================================================
   LOGOUT HOOK
   ---------------------------------------------------------
   Tells the server to invalidate the session, then wipes
   local auth state and sends the user to /sign-in.

   Usage:
     const logout = useLogout();
     <button onClick={() => logout.mutate()}>Sign out</button>
   ========================================================= */
export function useLogout() {
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    // POST to the logout endpoint. The axios interceptor attaches
    // the bearer token, so the server can identify which session
    // to invalidate. No body is needed.
    mutationFn: () => apiClient.post(API.auth.logout),

    // Even if the server call fails (network error, expired token,
    // etc.) we still want to log out locally — staying signed in
    // when the user explicitly clicked "Sign out" would be worse.
    // So we clear + redirect in BOTH onSuccess and onError.
    onSuccess: () => {
      clearAuthSession();
      qc.clear(); // drop all React Query caches — they're per-user
      toast.success("Signed out");
      router.replace("/sign-in");
    },
    onError: () => {
      clearAuthSession();
      qc.clear();
      toast.error("Sign out failed on server, but you're signed out locally");
      router.replace("/sign-in");
    },
  });
}
