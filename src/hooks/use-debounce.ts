/* =============================================================
   src/hooks/use-debounce.ts — Debounce hook
   -------------------------------------------------------------
   Delays propagating a value until the user has stopped
   changing it for a given number of milliseconds.

   What it does:
     • Returns a "delayed copy" of the input value.
     • Every time the value changes, it resets a timer.
     • Only when the timer fires (user paused) does the
       returned value update.

   Where it's used:
     • Search inputs — so the API is called once after the
       user stops typing, not on every keystroke.
       (Currently disabled/commented in the bookings page
        but ready to re-enable with search.)

   Usage:
     const debouncedSearch = useDebounce(search, 400);
   ============================================================= */

"use client";

import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delayMs: number = 400): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
