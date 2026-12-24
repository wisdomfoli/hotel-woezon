import { useQuery } from "@tanstack/react-query";
import type { Room } from "@woezon/shared";
import { countNights } from "@woezon/shared/stay";
import { BedDouble, Users } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { Photo } from "../components/photo.tsx";
import { StaySearch } from "../components/stay-search.tsx";
import { Page, Pending } from "../components/ui.tsx";
import { api, type Stay } from "../lib/api.ts";
import { formatDate, formatGuests, formatPrice, plural, ROOM_TYPE_LABELS } from "../lib/format.ts";
import { completeStay, readStay, readType, writeStay } from "../lib/stay.ts";

function RoomCard({ room, stay }: { room: Room; stay: Stay | null }) {
  const nights = stay ? countNights(stay.arrival, stay.departure) : 1;
  const path = `/chambres/${room.slug}${stay ? `?${writeStay(stay)}` : ""}`;
  return (
    <li className="grid gap-6 border border-trait p-4 sm:p-6 md:grid-cols-[20rem_1fr_auto]">
      <Photo
        name={room.photos[0] ?? ""}
        alt=""
        sizes="(min-width: 768px) 20rem, 100vw"
        className="h-56 w-full"
      />
      <div>
        <h3 className="text-[1.75rem] leading-tight uppercase">{room.name}</h3>
        <p className="text-gris">
          {ROOM_TYPE_LABELS[room.type]}, {room.surface} m²
        </p>
        <p className="mt-2 text-2xl text-or">{formatPrice(room.pricePerNight)}/nuit</p>
        <p className="mt-2 flex items-center gap-2">
          <BedDouble aria-hidden size={18} className="shrink-0 text-or" />
          {room.bed}
        </p>
        <p className="mt-1 flex items-center gap-2">
          <Users aria-hidden size={18} className="shrink-0 text-or" />
          {formatGuests(room.maxAdults, room.maxChildren)}
        </p>
        <details className="mt-2">
          <summary className="inline-flex min-h-11 items-center text-or-fonce underline underline-offset-4 [&::-webkit-details-marker]:hidden">
            Détails<span className="sr-only"> de la chambre {room.name}</span>
          </summary>
          <p className="max-w-prose">{room.description}</p>
          <p className="mt-2 text-gris">{room.amenities.join(", ")}.</p>
        </details>
      </div>
      <div className="flex flex-col justify-center gap-3 md:items-end md:text-right">
        {stay && (
          <p>
            <span className="block text-xl font-medium">
              {formatPrice(room.pricePerNight * nights)}
            </span>
            <span className="text-gris">pour {plural(nights, "nuit")}</span>
          </p>
        )}
        <Link to={path} className="btn btn-contour min-h-12 rounded-md px-8 text-lg">
          {stay ? "Choisir" : "Disponibilités"}
          <span className="sr-only"> : chambre {room.name}</span>
        </Link>
      </div>
    </li>
  );
}

export function RoomsPage() {
  const [params] = useSearchParams();
  const wanted = readStay(params);
  const type = readType(params);
  const stay = completeStay(wanted);
  const {
    data: rooms,
    error,
    refetch,
  } = useQuery({
    queryKey: ["rooms", stay, type],
    queryFn: () => (stay ? api.availableRooms({ ...stay, type }) : api.rooms()),
  });

  return (
    <Page title="Chambres" heading="Chambres et tarifs">
      {/* La clé remet le formulaire à jour quand on revient en arrière. */}
      <StaySearch key={params.toString()} initial={{ ...wanted, type }} />

      <div className="mt-12 mb-6">
        <h2 className="text-[1.75rem]">{stay ? "Chambres libres" : "Toutes les chambres"}</h2>
        <p role="status" className="mt-1">
          {stay ? (
            <>
              <strong>Votre séjour :</strong> du {formatDate(stay.arrival)} au{" "}
              {formatDate(stay.departure)}, {formatGuests(stay.adults, stay.children)}
              {rooms ? `, ${plural(rooms.length, "chambre")}.` : "."}
            </>
          ) : (
            "Indiquez vos dates pour voir celles qui sont libres."
          )}
        </p>
      </div>

      {!rooms ? (
        <Pending error={error} retry={refetch} />
      ) : rooms.length > 0 ? (
        <ul className="space-y-4">
          {rooms.map((room) => (
            <RoomCard key={room.id} room={room} stay={stay} />
          ))}
        </ul>
      ) : (
        <div className="border border-trait p-6">
          <h3 className="text-xl">Aucune chambre libre pour ce séjour</h3>
          <p className="mt-2 max-w-prose text-gris">
            Essayez d'autres dates, un autre type de chambre ou moins de voyageurs. Le calendrier de
            chaque chambre montre les nuits déjà prises.
          </p>
          <Link to="/chambres" className="btn btn-contour mt-4">
            Voir toutes les chambres
          </Link>
        </div>
      )}
    </Page>
  );
}
