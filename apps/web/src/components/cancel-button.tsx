import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Booking } from "@woezon/shared";
import { useId, useRef } from "react";
import { formatDate } from "../lib/format.ts";
import { ErrorNote } from "./ui.tsx";

type CancelButtonProps = { booking: Booking; cancel: (id: string) => Promise<Booking> };

export function CancelButton({ booking, cancel }: CancelButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const queryClient = useQueryClient();
  const send = useMutation({
    mutationFn: () => cancel(booking.id),
    onSuccess: async () => {
      dialog.current?.close();
      await queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "me" });
    },
  });

  return (
    <>
      <button type="button" className="btn btn-contour" onClick={() => dialog.current?.showModal()}>
        Annuler<span className="sr-only"> la réservation {booking.reference}</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-md p-6 text-left backdrop:bg-black/60"
        onClose={() => send.reset()}
      >
        <h2 id={titleId} className="text-2xl">
          Annuler ce séjour ?
        </h2>
        <p className="mt-3">
          Chambre {booking.room.name}, arrivée {formatDate(booking.arrival)}. La chambre sera
          aussitôt proposée à d'autres clients.
        </p>
        <div className="mt-5 space-y-3">
          <ErrorNote error={send.error} />
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="btn bg-rouge text-white hover:bg-rouge/90"
              disabled={send.isPending}
              onClick={() => send.mutate()}
            >
              Annuler le séjour
            </button>
            <button
              type="button"
              className="btn btn-contour"
              onClick={() => dialog.current?.close()}
            >
              Garder le séjour
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
