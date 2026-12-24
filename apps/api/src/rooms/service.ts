import {
  type OccupiedRange,
  type Room,
  type SearchInput,
  todayAtHotel,
  type UpdateRoomInput,
} from "@woezon/shared";
import { and, asc, eq, getTableColumns, gt, gte, lt, notExists } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { bookings, rooms } from "../db/schema.ts";
import { notFound } from "../http.ts";

const { isOpen: _, ...publicRoom } = getTableColumns(rooms);

export function listRooms(db: Db): Promise<Room[]> {
  return db
    .select(publicRoom)
    .from(rooms)
    .where(eq(rooms.isOpen, true))
    .orderBy(asc(rooms.pricePerNight));
}

export function searchRooms(db: Db, search: SearchInput): Promise<Room[]> {
  const overlapping = db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.roomId, rooms.id),
        eq(bookings.status, "confirmed"),
        lt(bookings.arrival, search.departure),
        gt(bookings.departure, search.arrival),
      ),
    );
  return db
    .select(publicRoom)
    .from(rooms)
    .where(
      and(
        eq(rooms.isOpen, true),
        gte(rooms.maxAdults, search.adults),
        gte(rooms.maxChildren, search.children),
        search.type ? eq(rooms.type, search.type) : undefined,
        notExists(overlapping),
      ),
    )
    .orderBy(asc(rooms.pricePerNight));
}

export async function getRoom(
  db: Db,
  slug: string,
): Promise<{ room: Room; occupied: OccupiedRange[] }> {
  const [room] = await db
    .select(publicRoom)
    .from(rooms)
    .where(and(eq(rooms.slug, slug), eq(rooms.isOpen, true)));
  if (!room) throw notFound("Cette chambre n'existe pas ou n'est plus proposée.");

  const occupied = await db
    .select({ from: bookings.arrival, to: bookings.departure })
    .from(bookings)
    .where(
      and(
        eq(bookings.roomId, room.id),
        eq(bookings.status, "confirmed"),
        gt(bookings.departure, todayAtHotel()),
      ),
    )
    .orderBy(asc(bookings.arrival));
  return { room, occupied };
}

export function listAllRooms(db: Db) {
  return db.select().from(rooms).orderBy(asc(rooms.pricePerNight));
}

export async function updateRoom(db: Db, id: string, input: UpdateRoomInput) {
  const [room] = await db.update(rooms).set(input).where(eq(rooms.id, id)).returning();
  if (!room) throw notFound("Chambre introuvable.");
  return room;
}
