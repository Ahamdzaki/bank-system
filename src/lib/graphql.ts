/* =============================================================
   src/lib/graphql.ts — GraphQL fetch helper
   -------------------------------------------------------------
   Thin wrapper for sending GraphQL queries to the backend.
   Used by useCargoBookings (read hook) to fetch the list.

   What it does:
     • POSTs query + variables to API.graphql via apiClient
       (axios) — so the auth token is attached automatically
       by the request interceptor, and 401s trigger the token
       refresh flow just like any other API call.
     • Throws a readable error if the server returns a non-2xx
       status (handled by axios).
     • Throws on GraphQL-level errors (errors[] in a 200 body).
     • Returns the typed data field as T.
   ============================================================= */

import axios from "axios";
import apiClient from "@/utils/axios";
import { API } from "@/config/api";

export async function gqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  try {
    // apiClient attaches Authorization: Bearer <token> via the
    // request interceptor, and handles 401 refresh automatically.
    const { data } = await apiClient.post<{
      data: T;
      errors?: Array<{ message: string }>;
    }>(API.graphql, { query, variables });

    // GraphQL errors come back as HTTP 200 with an errors array.
    // Surface the first message so React Query sets isError.
    if (data.errors?.length) {
      throw new Error(data.errors[0].message);
    }

    return data.data;
  } catch (err) {
    // If the server returned a non-2xx with a GraphQL error body
    // (e.g. the current server returns 500 for auth failures),
    // surface the GraphQL message rather than the generic axios error.
    if (axios.isAxiosError(err) && err.response?.data?.errors?.length) {
      throw new Error(err.response.data.errors[0].message);
    }
    throw err;
  }
}
