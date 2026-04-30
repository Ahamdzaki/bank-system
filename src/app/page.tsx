/* =============================================================
   src/app/page.tsx — Root page ( / )
   -------------------------------------------------------------
   The entry point for the "/" route. It has no UI of its own —
   it immediately redirects the user to /sign-in.

   Why not go straight to /dashboard?
     • /sign-in checks if the user is already logged in and
       bounces them to /dashboard/bookings automatically.
     • Middleware protects /dashboard, so unauthenticated users
       are always sent to sign-in first.
   ============================================================= */

import { redirect } from "next/navigation";

export default function RootPage() {
  redirect("/sign-in");
}
