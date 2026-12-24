/** Règles de dates, sans dépendance : le site les importe sans embarquer Zod. */

export const MAX_NIGHTS = 30;
export const MAX_DAYS_AHEAD = 365;

const DAY_MS = 86_400_000;

/** Les dates de séjour sont des chaînes AAAA-MM-JJ, sans heure ni fuseau. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Le Togo est à UTC+0 toute l'année : la date UTC est la date de l'hôtel. */
export function todayAtHotel(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function countNights(arrival: string, departure: string): number {
  return Math.round((Date.parse(departure) - Date.parse(arrival)) / DAY_MS);
}

/** Renvoie la raison du refus, ou null si le séjour est valable. */
export function stayProblem(
  arrival: string,
  departure: string,
  today = todayAtHotel(),
): string | null {
  const nights = countNights(arrival, departure);
  if (arrival < today) return "La date d'arrivée est déjà passée.";
  if (nights < 1) return "Le départ doit être après l'arrivée.";
  if (nights > MAX_NIGHTS) return `Un séjour dure ${MAX_NIGHTS} nuits au maximum.`;
  if (arrival > addDays(today, MAX_DAYS_AHEAD)) {
    return "Les réservations ouvrent un an à l'avance.";
  }
  return null;
}
