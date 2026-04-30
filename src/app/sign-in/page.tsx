/* =============================================================
   src/app/sign-in/page.tsx — Sign-in page ( /sign-in )
   -------------------------------------------------------------
   The login screen. Entry point for unauthenticated users.

   What it does:
     • Renders an email + password form
     • Delegates submission to useSignIn() hook
     • If the user is already authenticated (valid cookie) →
       immediately redirects to ?next= or /dashboard/bookings
     • Wrapped in <Suspense> because useSearchParams() requires
       it in Next.js app router

   ?next= param:
     Set by middleware when an unauthenticated user tries to
     visit a protected route. After sign-in succeeds, the user
     is sent to that original URL instead of the default.
   ============================================================= */

"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSignIn } from "@/hooks/use-sign-in";
import { hasValidAuthSession } from "@/lib/auth";

const DEFAULT_REDIRECT = "/dashboard/bookings";

function SignInContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const next = searchParams.get("next");
  const redirectTo =
    next && next.startsWith("/") && !next.startsWith("//")
      ? next
      : DEFAULT_REDIRECT;
  const { signIn, isLoading } = useSignIn({ redirectTo });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (hasValidAuthSession()) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await signIn(email, password);
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm space-y-6 rounded-xl border p-8 shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold">Sign In</h1>
          <p className="mt-1 text-sm text-muted-foreground">MOAM Admin Panel</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="********"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function SignInFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="w-full max-w-sm rounded-xl border p-8 text-sm text-muted-foreground shadow-sm">
        Loading sign-in...
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInContent />
    </Suspense>
  );
}
