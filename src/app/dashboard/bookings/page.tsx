/* =============================================================
   src/app/dashboard/bookings/page.tsx — Cargo Bookings page
   -------------------------------------------------------------
   The main page for managing cargo bookings. Lives at the route
   /dashboard/bookings and is protected by middleware.ts.

   What it shows:
     • AG Grid table of all cargo bookings (fetched via GraphQL)
     • "Add Booking" button (top-right) → opens create form
     • Per-row action buttons: Edit (pencil) + Delete (trash)
     • Edit dialog → pre-fills form with the row's current data
     • Delete confirmation dialog → asks before deleting
     • Loading skeletons while data is fetching
     • Error state if the request fails

   Disabled features (search + pagination):
     Search input and AG Grid pagination are commented out so
     the focus stays on CRUD. Re-enable by searching for the
     "FOR SEARCH FEATURE" and "FOR PAGINATION" comments.

   Data flow:
     useCargoBookings()      → reads list from GraphQL cache
     useCreateCargoBooking() → POST, then cache invalidated
     useUpdateCargoBooking() → PUT,  then cache invalidated
     useDeleteCargoBooking() → DELETE, then cache invalidated
   ============================================================= */

"use client";

import { useMemo, useRef, useState, useCallback } from "react";

// AG Grid React component + community modules.
// AG Grid is a powerful data table — it gives us sorting, filtering,
// resizing, pagination, and more out of the box.
import { AgGridReact } from "ag-grid-react";
import {
  AllCommunityModule,
  ModuleRegistry,
  themeQuartz,
  type ColDef,
  type ICellRendererParams,
} from "ag-grid-community";

import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
// FOR SEARCH FEATURE — currently disabled. The Search icon was the
// magnifier that lived inside the search input.
// import { Search } from "lucide-react";

// Hooks: query for reading, mutations for writes.
import {
  useCargoBookings,
  useDeleteCargoBooking,
} from "@/hooks/use-cargo-bookings";
// FOR SEARCH FEATURE — currently disabled. useDebounce delayed the
// API call until the user stopped typing.
// import { useDebounce } from "@/hooks/use-debounce";

// FOR SEARCH FEATURE — currently disabled. <Input> was only used by
// the search box; uncomment when re-enabling search.
// import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
// The edit-form dialog (uses useUpdateCargoBooking under the hood).
import { CargoBookingFormDialog } from "@/components/bookings/cargo-booking-form-dialog";

import type { CargoBooking } from "@/types/bookings";

// AG Grid v32+ requires explicit module registration.
// We register the community modules once, at module load time.
ModuleRegistry.registerModules([AllCommunityModule]);

// Theme tweaks for the grid.
const gridTheme = themeQuartz.withParams({
  fontFamily: "inherit",
  fontSize: 13,
  rowHeight: 44,
  headerHeight: 44,
  borderRadius: 0,
  wrapperBorderRadius: 0,
  accentColor: "#18181b",
  borderColor: "#e4e4e7",
  headerBackgroundColor: "#fafafa",
  oddRowBackgroundColor: "#ffffff",
  rowHoverColor: "#f4f4f5",
});

// `context` is a bag of values AG Grid passes from the page down
// into cell renderers. We use it to give the actions cell access
// to the page's edit + delete handlers.
type GridContext = {
  onEdit: (booking: CargoBooking) => void;
  onDelete: (booking: CargoBooking) => void;
};

// Custom renderer for the "Actions" column.
// AG Grid calls this with `params` for each row; `params.data` is
// the row's CargoBooking object, `params.context` is our GridContext.
function ActionsCell(params: ICellRendererParams<CargoBooking>) {
  const { onEdit, onDelete } = params.context as GridContext;
  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => params.data && onEdit(params.data)}
        className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
        title="Edit"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={() => params.data && onDelete(params.data)}
        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
        title="Delete"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export default function BookingsPage() {
  // gridRef gives us imperative access to the grid (e.g. exporting,
  // refreshing rows). Not strictly needed yet, but handy to have.
  const gridRef = useRef<AgGridReact<CargoBooking>>(null);

  // FOR SEARCH FEATURE — currently disabled.
  // `search` held the input value; `debouncedSearch` was the delayed
  // copy fed into useCargoBookings({ bookingNo: debouncedSearch }).
  // const [search, setSearch] = useState("");
  // const debouncedSearch = useDebounce(search);

  // Tracks which booking the user clicked "Delete" on.
  // When non-undefined, the confirmation dialog opens.
  const [deletingBooking, setDeletingBooking] = useState<CargoBooking | undefined>();

  // Edit dialog state: the row being edited + whether the dialog is open.
  // Two pieces of state because the dialog uses an animation on close —
  // we want the booking data to stay around until the close finishes.
  const [editingBooking, setEditingBooking] = useState<CargoBooking | undefined>();
  const [formOpen, setFormOpen] = useState(false);

  // React Query: fetch all bookings.
  // FOR SEARCH + PAGINATION — currently disabled. The original call
  // passed `take: 50` (PAGINATION) and `bookingNo: debouncedSearch` (SEARCH):
  //   const { data, isLoading, isError, error } = useCargoBookings({
  //     take: 50,
  //     bookingNo: debouncedSearch,
  //   });
  const { data, isLoading, isError, error } = useCargoBookings();

  // Mutation hook for deleting a booking.
  const deleteBooking = useDeleteCargoBooking();

  // useCallback memoizes the function so its identity is stable
  // across renders — important because we pass it through the
  // grid's `context`, and an unstable reference would cause
  // unnecessary cell re-renders.
  const handleEdit = useCallback((booking: CargoBooking) => {
    setEditingBooking(booking);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((booking: CargoBooking) => {
    setDeletingBooking(booking);
  }, []);

  // "Add Booking" button → open the same form dialog with no
  // booking attached. The dialog detects the missing id and
  // switches to create mode (POST instead of PUT).
  function openCreateForm() {
    setEditingBooking(undefined);
    setFormOpen(true);
  }

  // Called when the user confirms the delete dialog.
  // mutateAsync returns a promise so we can await it inside try/catch.
  async function confirmDelete() {
    if (!deletingBooking?.id) return;
    try {
      await deleteBooking.mutateAsync(deletingBooking.id);
      toast.success(`Booking #${deletingBooking.id} deleted`);
      setDeletingBooking(undefined);
    } catch {
      toast.error("Failed to delete booking");
    }
  }

  // Memoized to avoid recreating the object on every render.
  const gridContext = useMemo<GridContext>(
    () => ({ onEdit: handleEdit, onDelete: handleDelete }),
    [handleEdit, handleDelete]
  );

  // Column definitions tell AG Grid what to render in each column.
  //   field        → key on the row object
  //   headerName   → text shown in the header
  //   flex / width → sizing behavior (flex grows, width is fixed)
  //   valueGetter  → compute a value instead of reading a field directly
  //   cellRenderer → custom React component for the cell
  const columnDefs = useMemo<ColDef<CargoBooking>[]>(
    () => [
      {
        headerName: "#",
        valueGetter: "node.rowIndex + 1",
        width: 60,
        sortable: false,
        filter: false,
      },
      { field: "senderName", headerName: "Sender", flex: 1, minWidth: 140 },
      { field: "senderPhoneNo", headerName: "Sender Phone", width: 140 },
      {
        headerName: "Origin",
        flex: 1,
        minWidth: 140,
        // valueGetter combines two fields into one display string.
        valueGetter: (p) =>
          [p.data?.originCity, p.data?.originCountry].filter(Boolean).join(", "),
      },
      { field: "receiverName", headerName: "Receiver", flex: 1, minWidth: 140 },
      { field: "receiverPhoneNo", headerName: "Receiver Phone", width: 140 },
      {
        headerName: "Destination",
        flex: 1,
        minWidth: 140,
        valueGetter: (p) =>
          [p.data?.destinationCity, p.data?.destinationCountry]
            .filter(Boolean)
            .join(", "),
      },
      {
        headerName: "Actions",
        width: 110,
        sortable: false,
        filter: false,
        cellRenderer: ActionsCell,
      },
    ],
    []
  );

  // Defaults applied to every column unless overridden above.
  const defaultColDef = useMemo<ColDef>(
    () => ({ sortable: true, filter: true, resizable: true }),
    []
  );

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      {/* Header: title + total count */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Cargo Bookings</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading..." : `${data?.totalCount ?? 0} bookings total`}
          </p>
        </div>
      </div>

      {/* Toolbar row: just the "Add Booking" button on the right.
          (`justify-end` pushes the only child to the right.)
          FOR SEARCH FEATURE — the search input that used to live here
          is commented out below. When re-enabling, swap `justify-end`
          back to `justify-between` so the search is on the left and
          the Add button stays on the right. */}
      <div className="flex items-center justify-end">
        {/* FOR SEARCH FEATURE — currently disabled. Uncomment to bring
            back the search-by-booking-no input on the left.
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8 text-sm"
            placeholder="Search by booking no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        */}

        <Button size="sm" className="gap-1.5" onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Add Booking
        </Button>
      </div>

      {/* Three render states: error, loading, success */}
      {isError ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border bg-white">
          <p className="text-sm font-medium text-red-600">
            Failed to load bookings
          </p>
          <p className="text-xs text-muted-foreground">
            {error instanceof Error ? error.message : "Unknown error"}
          </p>
        </div>
      ) : isLoading ? (
        <div className="flex flex-col gap-2 rounded-lg border bg-white p-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-hidden rounded-lg border bg-white">
          <div className="h-full w-full">
            <AgGridReact<CargoBooking>
              ref={gridRef}
              theme={gridTheme}
              // The actual data — an array of CargoBooking rows.
              rowData={data?.items ?? []}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              // Passed through to cell renderers via params.context.
              context={gridContext}
              // FOR PAGINATION — currently disabled.
              // To re-enable AG Grid's client-side pagination, add
              // back the two props below (just delete the // in front):
              // pagination
              // paginationPageSize={20}
              suppressMovableColumns
            />
          </div>
        </div>
      )}

      {/* Edit dialog — populates with the booking's current values
          and PUTs the changes via useUpdateCargoBooking. */}
      <CargoBookingFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          // Clear the booking after the close animation finishes
          // so we don't flash an empty form on the way out.
          if (!open) setEditingBooking(undefined);
        }}
        booking={editingBooking}
      />

      {/* Delete confirmation dialog.
          Open when `deletingBooking` is set, closes when it's cleared. */}
      <Dialog
        open={!!deletingBooking}
        onOpenChange={(open) => !open && setDeletingBooking(undefined)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Booking</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete booking{" "}
              <span className="font-semibold">
                #{deletingBooking?.id} ({deletingBooking?.senderName ?? "—"})
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingBooking(undefined)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteBooking.isPending}
            >
              {deleteBooking.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
