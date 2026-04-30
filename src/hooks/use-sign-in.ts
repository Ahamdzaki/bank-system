/* =============================================================
   src/hooks/use-sign-in.ts — Sign-in hook
   -------------------------------------------------------------
   Handles the login form submission flow end-to-end.

   What it does:
     • POSTs credentials to /identity/api/accounts/login-admin
     • On success → saveAuthSession() writes tokens to cookies
       and profile to localStorage, then redirects to the
       intended destination (or /dashboard/bookings by default)
     • On failure → shows an error toast, stays on sign-in page
     • Exposes isLoading so the submit button can show a spinner

   Security note:
     sanitizeRedirectPath() validates the ?next= param to prevent
     open redirect attacks (only allows paths starting with "/").
   ============================================================= */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { API } from "@/config/api";
import { saveAuthSession, type AuthSession } from "@/lib/auth";

const ADMIN_ROLE = "Admin";
const POST_LOGIN_REDIRECT = "/dashboard/bookings";

type UseSignInOptions = {
  redirectTo?: string;
};

function sanitizeRedirectPath(path: string | undefined): string {
  if (!path) return POST_LOGIN_REDIRECT;
  if (!path.startsWith("/") || path.startsWith("//")) {
    return POST_LOGIN_REDIRECT;
  }
  return path;
}

export function useSignIn(options: UseSignInOptions = {}) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const redirectTo = sanitizeRedirectPath(options.redirectTo);

  async function signIn(email: string, password: string): Promise<void> {
    setIsLoading(true);

    try {
      const response = await fetch(API.auth.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: ADMIN_ROLE }),
      });

      if (!response.ok) {
        toast.error("Invalid email or password");
        return;
      }

      const session: AuthSession = await response.json();
      saveAuthSession(session);

      toast.success("Signed in successfully");
      router.replace(redirectTo);
    } catch (error) {
      console.error("Sign-in failed:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return { signIn, isLoading };
}
