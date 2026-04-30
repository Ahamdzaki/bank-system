/* =============================================================
   src/components/layout/sidebar.tsx — Dashboard sidebar
   -------------------------------------------------------------
   The left-side navigation panel shown on every dashboard page.
   Rendered by src/app/dashboard/layout.tsx.

   What it contains:
     • MOAM logo + "Admin Dashboard" label (top)
     • Search input placeholder (not yet functional)
     • Navigation links (Dashboard, Bookings) — highlights the
       active route using usePathname()
     • User section at the bottom with logout button

   Logout:
     Uses useLogout() — POSTs /accounts/logout, wipes cookies
     and localStorage, clears React Query cache, redirects to
     /sign-in. Button shows disabled + 50% opacity while pending.
   ============================================================= */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLogout } from "@/hooks/use-logout";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Bookings", href: "/dashboard/bookings", icon: Package },
];

export function Sidebar() {
  const pathname = usePathname();
  // useLogout: POSTs /accounts/logout, then clears local session + redirects.
  const logout = useLogout();

  return (
    <aside className="flex h-full w-44 flex-col border-r bg-white">
      {/* Logo */}
      <div className="flex items-center gap-2.5 border-b px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
          M
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">MOAM</p>
          <p className="text-[11px] text-muted-foreground">Admin Dashboard</p>
        </div>
      </div>

      {/* Search */}
      <div className="border-b px-3 py-2.5">
        <input
          className="w-full rounded-md border bg-muted/40 px-2.5 py-1.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          placeholder="Search..."
        />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 p-2">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              pathname === item.href
                ? "bg-zinc-900 text-white"
                : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        ))}
      </nav>

      {/* User */}
      <div className="border-t p-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
            A
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">Admin</p>
            <p className="truncate text-[11px] text-muted-foreground">admin@example.com</p>
          </div>
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="shrink-0 text-muted-foreground hover:text-zinc-900 disabled:opacity-50"
            title={logout.isPending ? "Signing out..." : "Sign out"}
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
