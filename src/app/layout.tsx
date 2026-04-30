/* =============================================================
   src/app/layout.tsx — Root layout (every page)
   -------------------------------------------------------------
   The outermost shell that wraps every page in the app.
   Next.js renders this once and keeps it mounted across
   client-side navigations.

   What it sets up:
     • <QueryProvider>  → React Query cache available app-wide
     • <Toaster />      → sonner toast surface (top-right corner)
     • HTML lang="en"   → base language for the document
     • font-sans        → base font class from Tailwind
   ============================================================= */

import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/providers/query-providers";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Ui Practice",
  description: "MOAM Ui",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans">
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
