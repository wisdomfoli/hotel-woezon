import type { OccupiedRange, RoomType } from "@woezon/shared";
import { addDays, MAX_NIGHTS, stayProblem, todayAtHotel } from "@woezon/shared/stay";
import type { Search, Stay } from "./api.ts";

/** Le séjour vit dans l'adresse de la page : on peut la partager, l'actualiser, revenir en arrière. */
export function readStay(params: URLSearchParams): Partial<Stay> {
  const date = (name: string) => {
    const value = params.get(name);
    return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
      ? value
      : undefined;
  };
  const count = (name: string, min: number) => {
    const value = Number(params.get(name) ?? Number.NaN);
    return Number.isInteger(value) && value >= min && value <= 10 ? value : undefined;
  };
  return {
    arrival: date("arrivee"),
    departure: date("depart"),
    adults: count("adultes", 1),
    children: count("enfants", 0),
  };
}

export function readType(params: URLSearchParams): RoomType | undefined {
  const value = params.get("type");
  return value === "standard" || value === "luxe" || value === "suite" ? value : undefined;
}

export function writeStay(stay: Partial<Search>): URLSearchParams {
  const params = new URLSearchParams();
  if (stay.arrival) params.set("arrivee", stay.arrival);
  if (stay.departure) params.set("depart", stay.departure);
  if (stay.adults) params.set("adultes", String(stay.adults));
  if (stay.children) params.set("enfants", String(stay.children));
  if (stay.type) params.set("type", stay.type);
  return params;
}

/** Un séjour complet et valable, ou null. */
export function completeStay({ arrival, departure, adults, children }: Partial<Stay>): Stay | null {
  if (!arrival || !departure || stayProblem(arrival, departure)) return null;
  return { arrival, departure, adults: adults ?? 1, children: children ?? 0 };
}

export type Dates = { arrival?: string | undefined; departure?: string | undefined };

export const isFree = (arrival: string, departure: string, occupied: OccupiedRange[]) =>
  !occupied.some((range) => arrival < range.to && departure > range.from);

/** Clic sur un jour du calendrier : d'abord l'arrivée, puis le départ. */
export function pickDay({ arrival, departure }: Dates, day: string): Dates {
  if (arrival && !departure && day > arrival) return { arrival, departure: day };
  return { arrival: day };
}

/**
 * Un jour est cliquable comme départ si toutes les nuits jusque-là sont libres, même si la nuit
 * suivante est prise. Sinon, il doit pouvoir servir d'arrivée.
 */
export function isDayOpen(
  day: string,
  { arrival, departure }: Dates,
  occupied: OccupiedRange[],
  today = todayAtHotel(),
): boolean {
  if (day < today) return false;
  if (arrival && !departure && day > arrival) {
    return day <= addDays(arrival, MAX_NIGHTS) && isFree(arrival, day, occupied);
  }
  return isFree(day, addDays(day, 1), occupied);
}

/** Le calendrier travaille avec des Date à l'heure locale. */
export function toIso(day: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export function fromIso(date: string): Date {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Après connexion, on ne renvoie que vers une page du site. */
export function safeReturn(path: string | null): string {
  return path?.startsWith("/") && !/^\/[/\\]/.test(path) ? path : "/reservations";
}
