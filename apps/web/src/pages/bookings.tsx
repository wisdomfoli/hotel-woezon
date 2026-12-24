import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Photo } from "../components/photo.tsx";
import { RequireUser } from "../components/require-user.tsx";
import { Status } from "../components/status.tsx";
import { Pending } from "../components/ui.tsx";
import { api } from "../lib/api.ts";
import { formatDate, formatPrice, plural } from "../lib/format.ts";

function BookingList() {
  const { data, error, refetch } = useQuery({ queryKey: ["bookings"], queryFn: api.bookings });
  if (!data) return <Pending error={error} retry={refetch} />;
  if (data.length === 0) {
    return (
      <div className="mt-12">
        <p className="mb-4 text-lg text-gris">Vous n'avez pas encore réservé.</p>
        <Link to="/chambres" className="btn btn-or">
          Voir les chambres
        </Link>
      </div>
    );
  }
  return (
    <ul className="mt-10 space-y-4">
      {data.map((booking) => (
        <li key={booking.id} className="border border-trait">
          <Link
            to={`/reservations/${booking.id}`}
            className="group grid grid-cols-[6rem_1fr] items-center gap-4 p-4 sm:grid-cols-[9rem_1fr_auto]"
          >
            <Photo name={booking.room.photo} alt="" sizes="9rem" className="h-20 w-full sm:h-24" />
            <div>
              <h2 className="text-xl uppercase underline-offset-4 group-hover:underline">
                {booking.room.name}
              </h2>
              <p>
                {formatDate(booking.arrival)}, {plural(booking.nights, "nuit")}
              </p>
              <Status status={booking.status} />
            </div>
            <p className="col-start-2 font-semibold sm:col-start-3">
              {formatPrice(booking.totalPrice)}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function BookingsPage() {
  return (
    <RequireUser title="Mes séjours">
      <BookingList />
    </RequireUser>
  );
}
