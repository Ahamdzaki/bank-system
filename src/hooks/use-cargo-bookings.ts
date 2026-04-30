/* =============================================================
   src/hooks/use-cargo-bookings.ts — Cargo booking data hooks
   -------------------------------------------------------------
   All four data operations for cargo bookings in one file.
   Every hook shares a single React Query cache key so any
   write (create/update/delete) automatically refreshes the list.

   What it exports:
     • useCargoBookings()        → READ   (GraphQL query)
     • useCreateCargoBooking()   → CREATE (POST /Booking)
     • useUpdateCargoBooking()   → UPDATE (PUT  /Booking/{id})
     • useDeleteCargoBooking()   → DELETE (DELETE /Booking/{id})

   Read vs write transport:
     • Read uses gqlFetch (GraphQL) because the listing/filter
       API is only exposed through the GraphQL endpoint.
     • Writes use apiClient (REST) because mutations are
       standard REST endpoints on /cargo/api/Booking.

   Search + pagination:
     Currently DISABLED to focus on CRUD. The full version
     with skip/take/bookingNo is preserved in a comment block
     at the bottom of this file — search for "DISABLED".
   ============================================================= */

"use client";

// React Query: useQuery for reads, useMutation for writes,
// useQueryClient to refresh cached data after a write.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// Shared axios instance — already wired with baseURL + auth token
// via interceptor (see src/utils/axios.ts). Use this instead of raw
// `axios` so we don't have to attach the bearer token by hand.
import apiClient from "@/utils/axios";

// Helper that POSTs a GraphQL query to the /graphql endpoint and
// returns just the `data` field (or throws on errors).
import { gqlFetch } from "@/lib/graphql";

// Centralized API URLs (so we don't hardcode hosts in components).
import { API_CONFIG } from "@/config/api";

// Types for cargo bookings — single row + paginated result shape.
import type { CargoBooking, CargoBookingResult } from "@/types/bookings";

// Query keys identify cached data in React Query.
const cargoBookingKeys = {
  all: ["cargoBookings"] as const,
};

/* =========================================================
   READ HOOK (GraphQL)
   ---------------------------------------------------------
   Fetches the list of cargo bookings — all of them.

   ⚠️ NOTE: Search by bookingNo + pagination via skip/take
   are TEMPORARILY DISABLED so we can focus on CRUD.
   The disabled code is preserved at the bottom of this file
   under "DISABLED: search + pagination". Uncomment that block
   (and delete this simpler version) to bring them back.
   ========================================================= */

// Simple query — no variables, no filtering. Just "give me everything".
const GET_CARGO_BOOKINGS = /* GraphQL */ `
  query GetCargoBookings {
    cargoBookings {
      totalCount
      items {
        id
        bookingNo
        senderName
        senderPhoneNo
        originCity
        originCountry
        receiverName
        receiverPhoneNo
        destinationCity
        destinationCountry
      }
    }
  }
`;

type CargoBookingsResponse = { cargoBookings: CargoBookingResult };

export function useCargoBookings() {
  return useQuery({
    queryKey: cargoBookingKeys.all,
    queryFn: () => gqlFetch<CargoBookingsResponse>(GET_CARGO_BOOKINGS),
    select: (res) => res.cargoBookings,
  });
}

/* =========================================================
   CREATE HOOK
   ---------------------------------------------------------
   Creates a new cargo booking. The server assigns the id.

   Usage:
     const createBooking = useCreateCargoBooking();
     createBooking.mutate({ senderName: "Ali", originCity: "Kabul" });
   ========================================================= */
export function useCreateCargoBooking() {
  const qc = useQueryClient();

  return useMutation({
    // POST to the collection URL (no /{id} on the end — that's
    // what tells the server "create new" instead of "update existing").
    mutationFn: (data: Partial<CargoBooking>) =>
      apiClient.post(API_CONFIG.CARGO_BOOKING_URL, data),

    // Refresh the list so the new row appears.
    onSuccess: () => qc.invalidateQueries({ queryKey: cargoBookingKeys.all }),
  });
}

/* =========================================================
   DELETE HOOK
   ---------------------------------------------------------
   Deletes one cargo booking by its id.

   Usage:
     const deleteBooking = useDeleteCargoBooking();
     deleteBooking.mutate(123);
   ========================================================= */
export function useDeleteCargoBooking() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      apiClient.delete(`${API_CONFIG.CARGO_BOOKING_URL}/${id}`),

    onSuccess: () => qc.invalidateQueries({ queryKey: cargoBookingKeys.all }),
  });
}

/* =========================================================
   UPDATE HOOK
   ---------------------------------------------------------
   Updates one cargo booking by id with a partial payload
   (only the fields you want to change).

   Usage:
     const updateBooking = useUpdateCargoBooking();
     updateBooking.mutate({ id: 123, data: { senderName: "Ali" } });
   ========================================================= */
export function useUpdateCargoBooking() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<CargoBooking> }) =>
      apiClient.put(`${API_CONFIG.CARGO_BOOKING_URL}/${id}`, data),

    onSuccess: () => qc.invalidateQueries({ queryKey: cargoBookingKeys.all }),
  });
}

/* ========================================================================
   DISABLED: search + pagination
   ------------------------------------------------------------------------
   This block USED to power:
     • search   → filter results by bookingNo (`where: { contains: ... }`)
     • pagination → skip + take variables on the GraphQL query

   To re-enable both, DELETE the simple `GET_CARGO_BOOKINGS` constant
   and the simple `useCargoBookings()` function above, then uncomment
   the code inside this block.

   ── search + pagination version (currently disabled) ───────────────────

const GET_CARGO_BOOKINGS = `
  query GetCargoBookings($skip: Int!, $take: Int!, $bookingNo: String) {
    cargoBookings(
      skip: $skip
      take: $take
      where: { bookingNo: { contains: $bookingNo } }
    ) {
      totalCount
      items {
        id
        bookingNo
        senderName
        senderPhoneNo
        originCity
        originCountry
        receiverName
        receiverPhoneNo
        destinationCity
        destinationCountry
      }
    }
  }
`;

type UseCargoBookingsParams = {
  skip?: number;       // FOR PAGINATION — how many rows to skip
  take?: number;       // FOR PAGINATION — how many rows per page
  bookingNo?: string;  // FOR SEARCH — substring to match against bookingNo
};

export function useCargoBookings({
  skip = 0,
  take = 20,
  bookingNo = "",
}: UseCargoBookingsParams = {}) {
  return useQuery({
    // The params are part of the queryKey so each (skip, take, search)
    // combination is cached separately, and changing any of them
    // triggers a refetch.
    queryKey: [...cargoBookingKeys.all, { skip, take, bookingNo }],
    queryFn: () =>
      gqlFetch<CargoBookingsResponse>(GET_CARGO_BOOKINGS, {
        skip,
        take,
        bookingNo,
      }),
    select: (res) => res.cargoBookings,
  });
}

   ──────────────────────────────────────────────────────────────────────
   ======================================================================== */
