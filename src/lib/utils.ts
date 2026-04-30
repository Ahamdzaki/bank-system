/* =============================================================
   src/lib/utils.ts — Tailwind class utility
   -------------------------------------------------------------
   Provides the `cn()` helper used throughout every component
   to merge Tailwind classes safely.

   What it does:
     • cn(...classes) combines class strings with clsx (handles
       conditionals, arrays, objects) and then passes the result
       through tailwind-merge, which removes conflicting Tailwind
       classes (e.g. "p-2 p-4" → "p-4").

   Usage:
     className={cn("base-class", isActive && "active-class")}
   ============================================================= */

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
