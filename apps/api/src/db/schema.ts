import type { BookingStatus, RoomType, User } from "@woezon/shared";
import { boolean, date, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Colonnes pour les requêtes typées. Contraintes et index : voir drizzle/*.sql. */

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull(),
  passwordHash: text("password_hash").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text().notNull(),
  role: text().$type<User["role"]>().notNull().default("guest"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const rooms = pgTable("rooms", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull(),
  name: text().notNull(),
  type: text().$type<RoomType>().notNull(),
  pricePerNight: integer("price_per_night").notNull(),
  maxAdults: integer("max_adults").notNull(),
  maxChildren: integer("max_children").notNull(),
  bed: text().notNull(),
  surface: integer().notNull(),
  description: text().notNull(),
  amenities: text().array().notNull(),
  photos: text().array().notNull(),
  isOpen: boolean("is_open").notNull().default(true),
});

export const bookings = pgTable("bookings", {
  id: uuid().primaryKey().defaultRandom(),
  reference: text().notNull(),
  roomId: uuid("room_id").notNull(),
  userId: uuid("user_id").notNull(),
  arrival: date({ mode: "string" }).notNull(),
  departure: date({ mode: "string" }).notNull(),
  adults: integer().notNull(),
  children: integer().notNull(),
  pricePerNight: integer("price_per_night").notNull(),
  totalPrice: integer("total_price").notNull(),
  status: text().$type<BookingStatus>().notNull().default("confirmed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull(),
  phone: text().notNull(),
  body: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
