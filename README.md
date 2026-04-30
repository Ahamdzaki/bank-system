# MOAM Admin UI Practice

Next.js 16 admin dashboard prototype for MOAM workflows.

## Features

- Admin sign-in flow
- Protected dashboard shell (sidebar + topbar)
- Banks management page with:
  - list and search (GraphQL)
  - create/update/delete (REST)
  - AG Grid data table
- React Query caching and invalidation
- Shadcn/Radix UI components with Tailwind CSS v4

## Tech Stack

- Next.js 16 (App Router)
- React 19 + TypeScript (strict)
- Tailwind CSS 4
- TanStack Query
- AG Grid
- Axios + Fetch
- React Hook Form + Zod
- Sonner toasts

## Environment Variables

Create `.env.local`:

```bash
NEXT_PUBLIC_API_HOST=https://your-api-host
```

`NEXT_PUBLIC_API_HOST` is required.

## Scripts

```bash
npm run dev        # development server
npm run lint       # ESLint checks
npm run typecheck  # TypeScript checks
npm run build      # production build (outputs to /build)
npm run start      # run production server
```

## Project Structure

- `src/app/` route entries and layouts
- `src/components/` UI and page components
- `src/hooks/` feature hooks (auth, banks, debounce, mutations)
- `src/lib/` shared helpers
- `src/config/` API endpoint config
- `src/providers/` app-level providers
- `src/types/` feature types

## Notes

- Dashboard routes are client-protected based on stored session token/expiry.
- Production build output uses `distDir: "build"` to avoid conflicts with active dev `.next` artifacts.
