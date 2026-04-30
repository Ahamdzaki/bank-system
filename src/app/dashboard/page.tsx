/* =============================================================
   src/app/dashboard/page.tsx — /dashboard index
   -------------------------------------------------------------
   The /dashboard route has no UI of its own. It immediately
   redirects to the default dashboard section: bookings.

   Why redirect instead of showing content here?
     • Bookings is the main feature; sending the user straight
       there skips an unnecessary empty page.
     • If more sections are added later (e.g. /dashboard/reports),
       update this redirect to point to whichever is "home".
   ============================================================= */

import { redirect } from "next/navigation";

export default function DashboardPage() {
  redirect("/dashboard/bookings");
}
