import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OccupiedRange, Room } from "@woezon/shared";
import { countNights, todayAtHotel } from "@woezon/shared/stay";
import { BedDouble, CalendarDays, Check, type LucideIcon, Ruler, Users } from "lucide-react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { fr } from "react-day-picker/locale/fr";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { Gallery } from "../components/gallery.tsx";
import { Stars } from "../components/stars.tsx";
import { ErrorNote, Page, Pending } from "../components/ui.tsx";
import { api, RequestError, type Stay } from "../lib/api.ts";
import {
  formatGuests,
  formatPrice,
  formatShortDate,
  plural,
  ROOM_TYPE_LABELS,
} from "../lib/format.ts";
import {
  completeStay,
  type Dates,
  fromIso,
  isDayOpen,
  isFree,
  pickDay,
  readStay,
  toIso,
  writeStay,
} from "../lib/stay.ts";
import { useUser } from "../lib/user.ts";

function GuestSelect(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const options = Array.from({ length: props.max - props.min + 1 }, (_, i) => props.min + i);
  return (
    <label className="font-bold">
      {props.label}
      <select
        className="champ mt-1"
        value={props.value}
        onChange={(event) => props.onChange(Number(event.target.value))}
      >
        {options.map((count) => (
          <option key={count}>{count}</option>
        ))}
      </select>
    </label>
  );
}

/** Ferme le calendrier avec Échap ou en cliquant ailleurs. */
function useDismiss(box: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    const onPointer = (event: PointerEvent) =>
      !box.current?.contains(event.target as Node) && close();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [box, open, close]);
}

type DateFieldProps = { dates: Dates; occupied: OccupiedRange[]; onChange: (dates: Dates) => void };

function DateField({ dates, occupied, onChange }: DateFieldProps) {
  const { arrival, departure } = dates;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [close] = useState(() => () => setOpen(false));
  useDismiss(box, open, close);

  const pick = (day: string) => {
    const next = pickDay(dates, day);
    onChange(next);
    if (next.departure) {
      setOpen(false);
      button.current?.focus();
    }
  };

  return (
    <div ref={box} className="relative col-span-2 md:col-span-1">
      <span id="dates-label" className="font-bold">
        Arrivée et départ
      </span>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-labelledby="dates-label dates-value"
        onClick={() => setOpen(!open)}
        className="champ mt-1 flex items-center justify-between gap-2 text-left"
      >
        <span id="dates-value">
          {arrival
            ? `${formatShortDate(arrival)} au ${departure ? formatShortDate(departure) : "…"}`
            : "Choisir les dates"}
        </span>
        <CalendarDays aria-hidden size={20} className="shrink-0 text-or" />
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 min-w-[19rem] border border-trait bg-white p-4 shadow-lg">
          <p aria-live="polite" className="mb-1">
            {!arrival || departure
              ? "Choisissez votre jour d'arrivée"
              : "Choisissez votre jour de départ"}
          </p>
          <DayPicker
            mode="range"
            className="calendrier"
            locale={fr}
            selected={{
              from: arrival ? fromIso(arrival) : undefined,
              to: departure ? fromIso(departure) : undefined,
            }}
            onSelect={(_range, day) => pick(toIso(day))}
            defaultMonth={arrival ? fromIso(arrival) : undefined}
            startMonth={fromIso(todayAtHotel())}
            disabled={(day) => !isDayOpen(toIso(day), dates, occupied)}
          />
          {arrival && (
            <button
              type="button"
              className="min-h-11 text-sm underline underline-offset-4"
              onClick={() => onChange({})}
            >
              Effacer les dates
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Feature({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <li className="flex items-center gap-4">
      <Icon aria-hidden size={20} className="shrink-0 text-or" />
      {children}
    </li>
  );
}

function RoomDetail({ room, occupied }: { room: Room; occupied: OccupiedRange[] }) {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useUser();

  const wanted = readStay(params);
  const adults = Math.min(wanted.adults ?? 1, room.maxAdults);
  const children = Math.min(wanted.children ?? 0, room.maxChildren);
  const { arrival, departure } = wanted;
  const stay = completeStay({ arrival, departure, adults, children });
  const taken = stay !== null && !isFree(stay.arrival, stay.departure, occupied);
  const nights = stay ? countNights(stay.arrival, stay.departure) : 0;

  const book = useMutation({
    mutationFn: api.book,
    onSuccess: async (booking) => {
      queryClient.setQueryData(["bookings", booking.id], booking);
      await navigate(`/reservations/${booking.id}`);
      await queryClient.invalidateQueries({ queryKey: ["rooms"] });
      await queryClient.invalidateQueries({ queryKey: ["bookings"], exact: true });
    },
    onError: (error) => {
      if (!(error instanceof RequestError)) return;
      // Quelqu'un d'autre a pris la chambre, ou la session a expiré : on remet l'écran à jour.
      if (error.status === 409) queryClient.invalidateQueries({ queryKey: ["rooms"] });
      if (error.status === 401) queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });

  const update = (change: Partial<Stay>) => {
    book.reset();
    setParams(writeStay({ arrival, departure, adults, children, ...change }), {
      replace: true,
      preventScrollReset: true,
    });
  };

  const submit = () => {
    if (!stay) return;
    if (user) book.mutate({ ...stay, roomId: room.id });
    else navigate(`/connexion?retour=${encodeURIComponent(`${pathname}?${writeStay(stay)}`)}`);
  };

  return (
    <>
      <div className="relative z-10 -mt-12 grid grid-cols-2 gap-4 bg-white p-4 shadow-[0_0.5rem_1rem_rgb(0_0_0/0.15)] sm:p-5 md:grid-cols-3">
        <DateField
          dates={{ arrival, departure }}
          occupied={occupied}
          onChange={(dates) => update({ arrival: undefined, departure: undefined, ...dates })}
        />
        <GuestSelect
          label="Adultes"
          value={adults}
          min={1}
          max={room.maxAdults}
          onChange={(value) => update({ adults: value })}
        />
        <GuestSelect
          label="Enfants"
          value={children}
          min={0}
          max={room.maxChildren}
          onChange={(value) => update({ children: value })}
        />
      </div>

      <div className="mt-12 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <Gallery room={room} />

        <section aria-label="Réserver cette chambre">
          <h2 className="text-2xl text-or uppercase">{ROOM_TYPE_LABELS[room.type]}</h2>
          <Stars type={room.type} />
          <ul className="mt-5 space-y-4">
            <Feature icon={Users}>{formatGuests(room.maxAdults, room.maxChildren)}</Feature>
            <Feature icon={BedDouble}>{room.bed}</Feature>
            <Feature icon={Ruler}>{`${room.surface} m²`}</Feature>
          </ul>

          <div className="mt-7 border border-trait p-5">
            <h3 className="text-xl">Votre séjour</h3>
            <p className="text-gris">Annulation gratuite jusqu'à la veille de l'arrivée</p>
            {stay && !taken ? (
              <p className="mt-4">
                <span className="block text-[1.75rem] font-medium text-or">
                  {formatPrice(nights * room.pricePerNight)}
                </span>
                pour {plural(nights, "nuit")}, à payer à l'hôtel
              </p>
            ) : (
              <p className="mt-4">
                <span className="block text-[1.75rem] font-medium text-or">
                  {formatPrice(room.pricePerNight)}
                </span>
                par nuit
              </p>
            )}
            <div className="mt-5 space-y-3">
              {taken && !book.error && (
                <p role="alert" className="text-rouge">
                  Cette chambre est déjà prise à ces dates. Ouvrez le calendrier pour en choisir
                  d'autres.
                </p>
              )}
              {!stay && <p>Choisissez vos dates pour réserver.</p>}
              <ErrorNote error={book.error} />
              <button
                type="button"
                className="btn btn-or w-full rounded-md"
                disabled={!stay || taken || book.isPending}
                onClick={submit}
              >
                {book.isPending ? "Réservation…" : user ? "Réserver" : "Se connecter et réserver"}
              </button>
            </div>
          </div>
        </section>

        <div>
          <h2 className="text-2xl text-or">Équipements</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {room.amenities.map((amenity) => (
              <li key={amenity} className="flex items-center gap-3">
                <Check aria-hidden size={18} className="shrink-0 text-or" />
                {amenity}
              </li>
            ))}
          </ul>
          <h2 className="mt-10 text-2xl text-or">Description</h2>
          <p className="mt-4 max-w-prose">{room.description}</p>
        </div>
      </div>
    </>
  );
}

export function RoomPage() {
  const { slug = "" } = useParams();
  const { data, error, refetch } = useQuery({
    queryKey: ["rooms", slug],
    queryFn: () => api.room(slug),
  });
  return (
    <Page title={data ? `Chambre ${data.room.name}` : "Chambre"}>
      {data ? <RoomDetail {...data} /> : <Pending error={error} retry={refetch} />}
    </Page>
  );
}
