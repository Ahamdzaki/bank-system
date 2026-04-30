/* =============================================================
   src/providers/query-providers.tsx — React Query provider
   -------------------------------------------------------------
   Wraps the entire app in React Query's QueryClientProvider so
   every component can use useQuery / useMutation hooks.

   What it does:
     • Creates a single QueryClient instance (once per app mount)
       that holds the shared cache for all queries.
     • In development, renders ReactQueryDevtools — a floating
       panel showing cached queries and their states.
     • In production, devtools are excluded from the bundle.

   Where it's used:
     • Imported and rendered in src/app/layout.tsx (root layout)
       so the cache is available on every page.
   ============================================================= */

"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === "development" ? (
        <ReactQueryDevtools initialIsOpen={false} />
      ) : null}
    </QueryClientProvider>
  );
}
