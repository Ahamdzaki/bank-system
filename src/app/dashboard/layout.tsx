/* =============================================================
   src/app/dashboard/layout.tsx — Dashboard shell layout
   -------------------------------------------------------------
   Wraps every page under /dashboard/* with the shared UI shell:
   sidebar, topbar, and the main content area.

   What it renders:
     • <Sidebar />  → left nav with links + logout button
     • <Topbar />   → top bar with breadcrumb + locale indicator
     • {children}   → the actual page (bookings, etc.)

   Auth protection:
     Handled by middleware.ts BEFORE this layout is rendered.
     If there is no accessToken cookie, the request never reaches
     here — middleware redirects to /sign-in first.
   ============================================================= */

// Auth check happens in middleware.ts (project root) — runs before
// this layout is even rendered. No client-side guard needed here.
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-zinc-50">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
