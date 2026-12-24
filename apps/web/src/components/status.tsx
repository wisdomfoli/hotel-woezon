import type { BookingStatus } from "@woezon/shared";

export function Status({ status }: { status: BookingStatus }) {
  return status === "confirmed" ? (
    <span className="font-semibold text-vert">Confirmée</span>
  ) : (
    <span className="font-semibold text-rouge">Annulée</span>
  );
}
