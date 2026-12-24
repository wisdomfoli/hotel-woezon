import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BookingPeriod, StaffRoom } from "@woezon/shared";
import { type SubmitEvent, useState } from "react";
import { CancelButton } from "../components/cancel-button.tsx";
import { RequireUser } from "../components/require-user.tsx";
import { Status } from "../components/status.tsx";
import { ErrorNote, Pending } from "../components/ui.tsx";
import { api } from "../lib/api.ts";
import { formatGuests, formatPrice, formatShortDate, plural } from "../lib/format.ts";
import { useUser } from "../lib/user.ts";

const periods: [BookingPeriod, string, string][] = [
  ["upcoming", "À venir", "Aucune arrivée prévue."],
  ["current", "En ce moment", "Aucun client dans l'hôtel."],
  ["past", "Passés", "Aucun séjour terminé."],
];

function Bookings() {
  const [period, setPeriod] = useState<BookingPeriod>("upcoming");
  const { data, error, refetch } = useQuery({
    queryKey: ["staff", "bookings", period],
    queryFn: () => api.staffBookings(period),
  });

  return (
    <section className="mt-12">
      <h2 className="titre">Séjours</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {periods.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
            className="btn btn-contour min-h-11 aria-pressed:border-or-fonce aria-pressed:bg-or-fonce aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      {!data ? (
        <Pending error={error} retry={refetch} />
      ) : data.length === 0 ? (
        <p className="py-8 text-gris">{periods.find(([value]) => value === period)?.[2]}</p>
      ) : (
        <ul className="mt-5">
          {data.map((booking) => (
            <li
              key={booking.id}
              className="grid gap-x-6 gap-y-2 border-t border-trait py-4 md:grid-cols-[9rem_1fr_1fr_auto] md:items-center"
            >
              <div>
                <p className="font-semibold">
                  {formatShortDate(booking.arrival)} au {formatShortDate(booking.departure)}
                </p>
                <p className="text-gris">{plural(booking.nights, "nuit")}</p>
              </div>
              <div>
                <p className="font-semibold">
                  {booking.guest.firstName} {booking.guest.lastName}
                </p>
                <p className="break-words text-gris">
                  <a className="underline" href={`tel:${booking.guest.phone.replaceAll(" ", "")}`}>
                    {booking.guest.phone}
                  </a>
                  , {booking.guest.email}
                </p>
              </div>
              <div>
                <p>
                  {booking.room.name}, {formatGuests(booking.adults, booking.children)}
                </p>
                <p className="text-gris">
                  {booking.reference}, {formatPrice(booking.totalPrice)}
                </p>
              </div>
              {booking.canCancel ? (
                <CancelButton booking={booking} cancel={api.staffCancel} />
              ) : (
                <Status status={booking.status} />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RoomSettings({ room }: { room: StaffRoom }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (values: { pricePerNight: number; isOpen: boolean }) =>
      api.updateRoom(room.id, values),
    onSuccess: () =>
      queryClient.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "me" }),
  });
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    save.mutate({
      pricePerNight: Number(values.get("pricePerNight")),
      isOpen: values.get("isOpen") === "on",
    });
  };
  return (
    <li className="border-t border-trait py-4">
      <form
        onSubmit={submit}
        onChange={() => save.reset()}
        aria-label={`Chambre ${room.name}`}
        className="grid items-center gap-x-6 gap-y-3 sm:grid-cols-[1fr_auto_auto_auto]"
      >
        <p className="font-semibold">{room.name}</p>
        <label className="flex items-center gap-2">
          Prix par nuit
          <input
            name="pricePerNight"
            type="number"
            min={1000}
            step={500}
            required
            defaultValue={room.pricePerNight}
            className="champ w-32"
          />
          F CFA
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input
            name="isOpen"
            type="checkbox"
            defaultChecked={room.isOpen}
            className="size-5 accent-or-fonce"
          />
          Ouverte à la réservation
        </label>
        <button type="submit" className="btn btn-contour" disabled={save.isPending}>
          {save.isSuccess ? "Enregistré" : "Enregistrer"}
        </button>
      </form>
      {save.error && (
        <div className="mt-3">
          <ErrorNote error={save.error} />
        </div>
      )}
    </li>
  );
}

function RoomsSettings() {
  const { data, error, refetch } = useQuery({
    queryKey: ["staff", "rooms"],
    queryFn: api.staffRooms,
  });
  return (
    <section className="mt-14">
      <h2 className="titre">Chambres et tarifs</h2>
      <p className="mt-2 mb-5 max-w-prose text-gris">
        Un nouveau tarif s'applique aux prochaines réservations. Les séjours déjà réservés gardent
        leur prix.
      </p>
      {data ? (
        <ul>
          {data.map((room) => (
            <RoomSettings key={room.id} room={room} />
          ))}
        </ul>
      ) : (
        <Pending error={error} retry={refetch} />
      )}
    </section>
  );
}

function Messages() {
  const { data, error, refetch } = useQuery({
    queryKey: ["staff", "messages"],
    queryFn: api.staffMessages,
  });
  return (
    <section className="mt-14">
      <h2 className="titre mb-5">Messages reçus</h2>
      {!data ? (
        <Pending error={error} retry={refetch} />
      ) : data.length === 0 ? (
        <p className="text-gris">Aucun message.</p>
      ) : (
        <ul>
          {data.map((message) => (
            <li key={message.id} className="border-t border-trait py-4">
              <p className="font-semibold">
                {message.name}, {formatShortDate(message.createdAt)}
              </p>
              <p className="break-words text-gris">
                <a className="underline" href={`mailto:${message.email}`}>
                  {message.email}
                </a>
                , {message.phone}
              </p>
              <p className="mt-2 max-w-prose break-words whitespace-pre-line">{message.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function StaffPage() {
  const { data: user } = useUser();
  return (
    <RequireUser title="Gestion" heading="Gestion de l'hôtel">
      {user?.role === "staff" ? (
        <>
          <Bookings />
          <RoomsSettings />
          <Messages />
        </>
      ) : (
        <p className="mt-12 text-lg">Cette page est réservée à l'hôtel.</p>
      )}
    </RequireUser>
  );
}
