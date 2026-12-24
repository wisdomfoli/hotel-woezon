import { addDays, type Room, todayAtHotel, type User } from "@woezon/shared";
import { eq, sql } from "drizzle-orm";
import request from "supertest";
import { afterAll, beforeEach } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { connect } from "../src/db/client.ts";
import { roomsData } from "../src/db/rooms-data.ts";
import { rooms, users } from "../src/db/schema.ts";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://woezon:woezon@localhost:5434/woezon_test";

export const PUBLIC_URL = "http://localhost:5173";
export const PASSWORD = "un-mot-de-passe-long";

/** Base vidée et chambres recréées avant chaque test. */
export function setupApi(env: Record<string, string> = {}) {
  const { db, pool } = connect(TEST_DATABASE_URL);
  const newApp = () =>
    createApp(
      db,
      loadConfig({ DATABASE_URL: TEST_DATABASE_URL, PUBLIC_URL, LOG_LEVEL: "silent", ...env }),
    );
  const context = { db, app: newApp() };

  beforeEach(async () => {
    await db.execute(sql`truncate messages, bookings, sessions, users, rooms cascade`);
    await db.insert(rooms).values(roomsData);
    // Nouvelle application : les compteurs d'essais repartent de zéro.
    context.app = newApp();
  });
  afterAll(() => pool.end());
  return context;
}

type Api = ReturnType<typeof setupApi>;

export async function signUp(api: Api, email: string, role: User["role"] = "guest") {
  const agent = request.agent(api.app);
  const { body } = await agent
    .post("/api/v1/auth/register")
    .send({ firstName: "Afi", lastName: "Test", phone: "+228 90000000", email, password: PASSWORD })
    .expect(201);
  if (role === "staff") await api.db.update(users).set({ role }).where(eq(users.id, body.id));
  return agent;
}

export async function roomBySlug(api: Api, slug: string): Promise<Room> {
  const { body } = await request(api.app).get(`/api/v1/rooms/${slug}`).expect(200);
  return body.room;
}

/** Date relative à aujourd'hui : inDays(3) = dans trois jours. */
export const inDays = (days: number) => addDays(todayAtHotel(), days);
