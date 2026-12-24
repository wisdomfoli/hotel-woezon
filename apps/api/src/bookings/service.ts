import { randomInt } from "node:crypto";
import {
  type Booking,
  type BookingPeriod,
  type CreateBookingInput,
  countNights,
  type StaffBooking,
  todayAtHotel,
} from "@woezon/shared";
import { and, asc, desc, eq, gt, lte, type SQL } from "drizzle-orm";
import { type Db, EXCLUSION_VIOLATION, pgErrorCode } from "../db/client.ts";
import { bookings, rooms, users } from "../db/schema.ts";
import { HttpError, notFound } from "../http.ts";

type Row = {
  booking: typeof bookings.$inferSelect;
  room: typeof rooms.$inferSelect;
};

function toBooking({ booking, room }: Row): Booking {
  return {
    id: booking.id,
    reference: booking.reference,
    status: booking.status,
    arrival: booking.arrival,
    departure: booking.departure,
    nights: countNights(booking.arrival, booking.departure),
    adults: booking.adults,
    children: booking.children,
    pricePerNight: booking.pricePerNight,
    totalPrice: booking.totalPrice,
    canCancel: booking.status === "confirmed" && booking.arrival > todayAtHotel(),
    room: { slug: room.slug, name: room.name, type: room.type, photo: room.photos[0] ?? "" },
  };
}

// Sans 0, O, 1 ni I : la référence se dicte au téléphone.
const REFERENCE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newReference(): string {
  const letters = Array.from({ length: 8 }, () => REFERENCE_LETTERS[randomInt(32)]);
  return `HH-${letters.join("")}`;
}

export async function createBooking(
  db: Db,
  userId: string,
  input: CreateBookingInput,
): Promise<Booking> {
  const [room] = await db
    .select()
    .from(rooms)
    .where(and(eq(rooms.id, input.roomId), eq(rooms.isOpen, true)));
  if (!room) throw notFound("Cette chambre n'existe pas ou n'est plus proposée.");
  if (input.adults > room.maxAdults || input.children > room.maxChildren) {
    throw new HttpError(422, "too_many_guests", "Cette chambre est trop petite pour vous tous.");
  }

  // Le prix vient de la base, jamais du navigateur.
  const nights = countNights(input.arrival, input.departure);
  try {
    const [booking] = await db
      .insert(bookings)
      .values({
        ...input,
        userId,
        reference: newReference(),
        pricePerNight: room.pricePerNight,
        totalPrice: room.pricePerNight * nights,
      })
      .returning();
    return toBooking({ booking: booking as Row["booking"], room });
  } catch (error) {
    if (pgErrorCode(error) === EXCLUSION_VIOLATION) {
      throw new HttpError(409, "room_taken", "Cette chambre vient d'être réservée à ces dates.");
    }
    throw error;
  }
}

const select = (db: Db) =>
  db
    .select({ booking: bookings, room: rooms })
    .from(bookings)
    .innerJoin(rooms, eq(rooms.id, bookings.roomId));

export async function listUserBookings(db: Db, userId: string): Promise<Booking[]> {
  const rows = await select(db).where(eq(bookings.userId, userId)).orderBy(desc(bookings.arrival));
  return rows.map(toBooking);
}

/** Avec `userId`, la réservation d'un autre client est introuvable, comme si elle n'existait pas. */
async function findBooking(db: Db, id: string, userId?: string): Promise<Booking> {
  const owner = userId ? eq(bookings.userId, userId) : undefined;
  const [row] = await select(db).where(and(eq(bookings.id, id), owner));
  if (!row) throw notFound("Réservation introuvable.");
  return toBooking(row);
}

export const getUserBooking = (db: Db, id: string, userId: string) => findBooking(db, id, userId);

export async function cancelBooking(db: Db, id: string, userId?: string): Promise<Booking> {
  const booking = await findBooking(db, id, userId);
  if (booking.status === "cancelled") return booking;
  if (!booking.canCancel) {
    throw new HttpError(
      409,
      "too_late",
      "Une réservation s'annule en ligne jusqu'à la veille de l'arrivée.",
    );
  }
  await db.update(bookings).set({ status: "cancelled" }).where(eq(bookings.id, id));
  return { ...booking, status: "cancelled", canCancel: false };
}

export async function listStaffBookings(db: Db, period: BookingPeriod): Promise<StaffBooking[]> {
  const today = todayAtHotel();
  const filters: Record<BookingPeriod, SQL | undefined> = {
    upcoming: gt(bookings.arrival, today),
    current: and(lte(bookings.arrival, today), gt(bookings.departure, today)),
    past: lte(bookings.departure, today),
  };
  const rows = await db
    .select({ booking: bookings, room: rooms, user: users })
    .from(bookings)
    .innerJoin(rooms, eq(rooms.id, bookings.roomId))
    .innerJoin(users, eq(users.id, bookings.userId))
    .where(filters[period])
    .orderBy(period === "past" ? desc(bookings.arrival) : asc(bookings.arrival))
    .limit(200);
  return rows.map((row) => ({
    ...toBooking(row),
    guest: {
      firstName: row.user.firstName,
      lastName: row.user.lastName,
      email: row.user.email,
      phone: row.user.phone,
    },
  }));
}
