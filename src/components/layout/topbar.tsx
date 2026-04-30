/* =============================================================
   src/components/layout/topbar.tsx — Dashboard top bar
   -------------------------------------------------------------
   The horizontal bar at the top of every dashboard page.
   Rendered by src/app/dashboard/layout.tsx.

   What it contains:
     • Breadcrumb nav — reads the current pathname and maps
       segments to human-readable labels via BREADCRUMB_MAP.
       Falls back to capitalising the raw URL segment if no
       mapping exists (e.g. /dashboard/xyz → "Xyz").
     • Notification bell button (placeholder, not yet wired)
     • Language/locale indicator ("US English")
   ============================================================= */

"use client";

import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

const BREADCRUMB_MAP: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/bookings": "Bookings",
};

export function Topbar() {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, i) => {
    const href = "/" + segments.slice(0, i + 1).join("/");
    const label = BREADCRUMB_MAP[href] ?? seg.charAt(0).toUpperCase() + seg.slice(1);
    return { label, href };
  });

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-white px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => (
          <span key={crumb.href} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-muted-foreground">/</span>}
            <span
              className={
                i === crumbs.length - 1
                  ? "font-medium text-zinc-900"
                  : "text-muted-foreground"
              }
            >
              {crumb.label}
            </span>
          </span>
        ))}
      </nav>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="relative rounded-md p-1.5 text-muted-foreground hover:bg-zinc-100 hover:text-zinc-900"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium">
          <span className="text-[10px] leading-none text-muted-foreground">US</span>
          English
        </div>
      </div>
    </header>
  );
}
