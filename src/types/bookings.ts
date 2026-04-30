/* =============================================================
   src/types/bookings.ts — Cargo booking type definitions
   -------------------------------------------------------------
   Defines the TypeScript shapes used across the entire bookings
   feature — hooks, form dialog, and the AG Grid page all import
   from here.

   What it exports:
     • CargoBooking        → a single booking record (all fields
                             optional because the API accepts
                             partial payloads on update)
     • CargoBookingResult  → paginated response wrapper returned
                             by the GraphQL cargoBookings query
                             { items, totalCount, page, pageSize }
   ============================================================= */

export interface CargoBooking {
  // Priority 1: Main booking identity
  id?: number
  bookingNo?: string
  // Priority 2: Sender details
  senderName?: string
  senderPhoneNo?: string
  originCity?: string
  originCountry?: string
  originAddress?: string
  receiverName?: string
  destinationCity?: string
  destinationCountry?: string
  receiverPhoneNo?: string
  cargoMode?: string
  loadType?: string
  cargoType?: string
  productTypeDescription?: string
  weight?: number
  weightType?: string
  quantity?: number
  pickupTime?: string
  createdAt?: string
  length?: number
  width?: number
  height?: number
  description?: string
}

export interface CargoBookingResult {
  items: CargoBooking[];
  totalCount: number;
  page: number;
  pageSize: number;
}
