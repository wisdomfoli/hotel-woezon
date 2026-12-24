import type { RoomType } from "@woezon/shared";

const number = new Intl.NumberFormat("fr-FR");
export const formatPrice = (amount: number) => `${number.format(amount)} F CFA`;

// Les dates de séjour n'ont pas de fuseau : on les affiche en UTC pour ne jamais décaler d'un jour.
const long = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const short = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });

export const formatDate = (date: string) => long.format(new Date(date));
export const formatShortDate = (date: string) => short.format(new Date(date));

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count > 1 ? many : one}`;

export const formatGuests = (adults: number, children: number) =>
  [plural(adults, "adulte"), children > 0 && plural(children, "enfant")].filter(Boolean).join(", ");

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  standard: "Chambre standard",
  luxe: "Chambre luxe",
  suite: "Suite",
};
