import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { CancelButton } from "../components/cancel-button.tsx";
import { RequireUser } from "../components/require-user.tsx";
import { Pending } from "../components/ui.tsx";
import { api } from "../lib/api.ts";
import { formatDate, formatGuests, formatPrice, plural } from "../lib/format.ts";

function BookingDetail({ id }: { id: string }) {
  const {
    data: booking,
    error,
    refetch,
  } = useQuery({ queryKey: ["bookings", id], queryFn: () => api.booking(id) });
  if (!booking) return <Pending error={error} retry={refetch} />;

  const confirmed = booking.status === "confirmed";
  const rows = [
    ["Chambre", booking.room.name],
    ["Arrivée", `${formatDate(booking.arrival)}, à partir de 14 h`],
    ["Départ", `${formatDate(booking.departure)}, avant 11 h`],
    ["Voyageurs", formatGuests(booking.adults, booking.children)],
    [confirmed ? "À payer à l'hôtel" : "Montant", formatPrice(booking.totalPrice)],
    ["Détail", `${plural(booking.nights, "nuit")} à ${formatPrice(booking.pricePerNight)}`],
  ];
  return (
    <div className="mx-auto mt-12 max-w-2xl">
      <h2 className="titre">{confirmed ? "Votre chambre est réservée" : "Séjour annulé"}</h2>
      <p className="mt-2 text-lg">
        {confirmed
          ? "Notez la référence, elle suffit à la réception."
          : "Vous n'avez rien à payer. La chambre est de nouveau libre."}
      </p>
      <div className="mt-6 border border-trait border-t-4 border-t-or p-5 sm:p-7">
        <p className="text-gris">Référence</p>
        <p className="text-3xl font-medium tracking-wide">{booking.reference}</p>
        <dl className="mt-5 divide-y divide-trait border-t border-trait">
          {rows.map(([term, detail]) => (
            <div key={term} className="grid gap-x-4 py-3 sm:grid-cols-[10rem_1fr]">
              <dt className="text-gris">{term}</dt>
              <dd className="font-medium">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link to="/reservations" className="btn btn-or">
          Mes séjours
        </Link>
        {booking.canCancel && <CancelButton booking={booking} cancel={api.cancel} />}
      </div>
    </div>
  );
}

export function BookingPage() {
  const { id = "" } = useParams();
  return (
    <RequireUser title="Réservation">
      <BookingDetail id={id} />
    </RequireUser>
  );
}
