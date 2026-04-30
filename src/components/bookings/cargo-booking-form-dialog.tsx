/* =============================================================
   src/components/bookings/cargo-booking-form-dialog.tsx
   — Add / Edit cargo booking dialog
   -------------------------------------------------------------
   A modal form that handles both creating and updating a cargo
   booking in a single component. Used by the bookings page.

   Two modes — decided by whether a `booking` prop is passed:
     • No booking prop  → CREATE mode (POST /Booking)
     • booking with id  → EDIT mode   (PUT  /Booking/{id})

   What it does:
     • Uses react-hook-form + zod for validation
     • Calls useCreateCargoBooking or useUpdateCargoBooking
       depending on mode
     • stripEmpty() removes blank strings before submitting so
       empty fields don't overwrite existing server-side data
     • useEffect re-populates the form whenever the target
       booking changes (important when editing different rows)
     • On success → closes dialog + shows toast; cache is
       invalidated automatically by the mutation hook
   ============================================================= */

"use client";

import { useEffect } from "react";
// react-hook-form: tracks form values, handles submit, exposes errors.
import { useForm } from "react-hook-form";
// zodResolver bridges zod (schema validation) to react-hook-form.
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  useCreateCargoBooking,
  useUpdateCargoBooking,
} from "@/hooks/use-cargo-bookings";
import type { CargoBooking } from "@/types/bookings";

// Zod schema: all fields optional (PUT accepts a Partial).
// `.optional()` lets the field be undefined — i.e. the user can leave it blank.
const bookingSchema = z.object({
  senderName: z.string().optional(),
  senderPhoneNo: z.string().optional(),
  originCity: z.string().optional(),
  originCountry: z.string().optional(),
  receiverName: z.string().optional(),
  receiverPhoneNo: z.string().optional(),
  destinationCity: z.string().optional(),
  destinationCountry: z.string().optional(),
});

// `z.infer` derives the TypeScript type from the schema —
// no need to keep two definitions in sync.
type BookingFormValues = z.infer<typeof bookingSchema>;

// Empty defaults so the form starts clean when creating (or after reset).
const EMPTY_FORM: BookingFormValues = {
  senderName: "",
  senderPhoneNo: "",
  originCity: "",
  originCountry: "",
  receiverName: "",
  receiverPhoneNo: "",
  destinationCity: "",
  destinationCountry: "",
};

// Field metadata drives the rendered inputs.
// Keeping it as data (not JSX) lets us .map() instead of repeating markup.
const FORM_FIELDS: {
  name: keyof BookingFormValues;
  label: string;
  placeholder: string;
}[] = [
  { name: "senderName", label: "Sender Name", placeholder: "e.g. Ali Ahmad" },
  { name: "senderPhoneNo", label: "Sender Phone", placeholder: "e.g. +93 700 000 000" },
  { name: "originCity", label: "Origin City", placeholder: "e.g. Kabul" },
  { name: "originCountry", label: "Origin Country", placeholder: "e.g. Afghanistan" },
  { name: "receiverName", label: "Receiver Name", placeholder: "e.g. Sara Khan" },
  { name: "receiverPhoneNo", label: "Receiver Phone", placeholder: "e.g. +1 555 000 0000" },
  { name: "destinationCity", label: "Destination City", placeholder: "e.g. Dubai" },
  { name: "destinationCountry", label: "Destination Country", placeholder: "e.g. UAE" },
];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // When `booking` is provided we're in edit mode; when omitted, create mode.
  // (Create isn't wired up on the page yet, but the dialog supports it.)
  booking?: CargoBooking;
};

export function CargoBookingFormDialog({ open, onOpenChange, booking }: Props) {
  // Edit when we received a booking with an id, otherwise create.
  const isEditing = !!booking?.id;
  const createBooking = useCreateCargoBooking();
  const updateBooking = useUpdateCargoBooking();

  // useForm gives us register() to bind inputs, handleSubmit() to
  // run validation before our submit fn, reset() to repopulate
  // the form, and formState.errors to show validation messages.
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: EMPTY_FORM,
  });

  // When the dialog opens (or the target booking changes), repopulate
  // the form with that booking's values. Without this, react-hook-form
  // would keep stale values from a previous edit.
  useEffect(() => {
    reset(
      booking
        ? {
            senderName: booking.senderName ?? "",
            senderPhoneNo: booking.senderPhoneNo ?? "",
            originCity: booking.originCity ?? "",
            originCountry: booking.originCountry ?? "",
            receiverName: booking.receiverName ?? "",
            receiverPhoneNo: booking.receiverPhoneNo ?? "",
            destinationCity: booking.destinationCity ?? "",
            destinationCountry: booking.destinationCountry ?? "",
          }
        : EMPTY_FORM
    );
  }, [open, booking, reset]);

  // Strip out empty strings before sending — that way "leave field
  // blank" means "don't change it" instead of "set it to empty".
  // This is important because PUT sends a Partial; missing keys =
  // unchanged values on the server.
  function stripEmpty(values: BookingFormValues): Partial<CargoBooking> {
    const out: Partial<CargoBooking> = {};
    for (const [k, v] of Object.entries(values)) {
      if (v && v.trim() !== "") {
        (out as Record<string, string>)[k] = v.trim();
      }
    }
    return out;
  }

  async function onSubmit(values: BookingFormValues) {
    const payload = stripEmpty(values);
    try {
      if (isEditing && booking?.id) {
        // PUT /Booking/{id} — update existing record.
        await updateBooking.mutateAsync({ id: booking.id, data: payload });
        toast.success("Booking updated successfully");
      } else {
        // POST /Booking — create new record (server assigns the id).
        await createBooking.mutateAsync(payload);
        toast.success("Booking created successfully");
      }
      onOpenChange(false);
    } catch {
      toast.error(
        isEditing ? "Failed to update booking" : "Failed to create booking"
      );
    }
  }

  // Either mutation could be in flight — disable the submit button for both.
  const isPending = createBooking.isPending || updateBooking.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? `Edit Booking #${booking?.id}` : "Add Booking"}
          </DialogTitle>
        </DialogHeader>

        {/* handleSubmit runs zod validation first; if it passes it
            calls onSubmit with the typed values. */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-2">
            {FORM_FIELDS.map((field) => (
              <div key={field.name} className="space-y-1">
                <Label htmlFor={field.name}>{field.label}</Label>
                <Input
                  id={field.name}
                  placeholder={field.placeholder}
                  // `register` returns the props (name, ref, onChange, onBlur)
                  // needed to wire this input into react-hook-form.
                  {...register(field.name)}
                />
                {errors[field.name] && (
                  <p className="text-xs text-red-500">
                    {errors[field.name]?.message}
                  </p>
                )}
              </div>
            ))}
          </div>

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Add Booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
