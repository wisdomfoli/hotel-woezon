import type { Booking, Room } from "@woezon/shared";
import { eq } from "drizzle-orm";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { bookings, rooms } from "../src/db/schema.ts";
import { inDays, roomBySlug, setupApi, signUp } from "./helpers.ts";

const api = setupApi();

const stay = (room: Room, from: number, to: number, guests = { adults: 2, children: 0 }) => ({
  roomId: room.id,
  arrival: inDays(from),
  departure: inDays(to),
  ...guests,
});

const available = async (query: Record<string, string | number>) => {
  const res = await request(api.app).get("/api/v1/rooms/available").query(query).expect(200);
  return (res.body as Room[]).map((room) => room.slug);
};

describe("recherche", () => {
  it("trouve une chambre pour un adulte seul, sans enfant", async () => {
    const slugs = await available({ arrival: inDays(1), departure: inDays(3), adults: 1 });
    expect(slugs).toHaveLength(6);
  });

  it("filtre par capacité et par type", async () => {
    const dates = { arrival: inDays(1), departure: inDays(3) };
    expect(await available({ ...dates, adults: 3 })).toEqual(["sokode"]);
    expect(await available({ ...dates, adults: 2, children: 2 })).toEqual(["kpalime", "sokode"]);
    expect(await available({ ...dates, adults: 1, type: "luxe" })).toEqual(["kpalime", "kara"]);
  });

  it("explique pourquoi des dates sont refusées", async () => {
    const res = await request(api.app)
      .get("/api/v1/rooms/available")
      .query({ arrival: "25/12/2026", departure: "28/12/2026", adults: 1 });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.arrival).toMatch(/AAAA-MM-JJ/);
  });

  it("cache une chambre prise et la laisse libre dès le jour du départ", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);

    const search = (from: number, to: number) =>
      available({ arrival: inDays(from), departure: inDays(to), adults: 1 });
    expect(await search(6, 7)).not.toContain("kara");
    expect(await search(4, 6)).not.toContain("kara");
    expect(await search(3, 5)).toContain("kara");
    expect(await search(8, 9)).toContain("kara");
  });
});

describe("réservation", () => {
  it("demande d'être connecté", async () => {
    const kara = await roomBySlug(api, "kara");
    await request(api.app)
      .post("/api/v1/bookings")
      .send(stay(kara, 1, 2))
      .expect(401);
  });

  it("calcule le prix côté serveur, quoi qu'envoie le navigateur", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    const res = await guest
      .post("/api/v1/bookings")
      .send({ ...stay(kara, 1, 4), totalPrice: 1, pricePerNight: 1 })
      .expect(201);
    expect(res.body).toMatchObject({ nights: 3, pricePerNight: 60_000, totalPrice: 180_000 });
    expect(res.body.reference).toMatch(/^HH-[A-Z2-9]{8}$/);
  });

  it("n'accepte qu'une réservation quand dix demandes arrivent en même temps", async () => {
    const guests = await Promise.all(
      Array.from({ length: 10 }, (_, i) => signUp(api, `client${i}@example.com`)),
    );
    const kara = await roomBySlug(api, "kara");
    const results = await Promise.all(
      guests.map((guest) => guest.post("/api/v1/bookings").send(stay(kara, 10, 12))),
    );
    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, ...Array(9).fill(409)]);
    expect(await api.db.select().from(bookings)).toHaveLength(1);
  });

  it("refuse trop de voyageurs, une date passée et une chambre fermée", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    const post = (body: object) => guest.post("/api/v1/bookings").send(body);
    await post(stay(kara, 1, 2, { adults: 3, children: 0 })).expect(422);
    await post(stay(kara, -1, 2)).expect(400);
    await api.db.update(rooms).set({ isOpen: false }).where(eq(rooms.id, kara.id));
    await post(stay(kara, 1, 2)).expect(404);
  });

  it("garde le prix d'une réservation quand le tarif change", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    const { body } = await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 1, 2))
      .expect(201);
    await api.db.update(rooms).set({ pricePerNight: 99_000 }).where(eq(rooms.id, kara.id));
    const res = await guest.get(`/api/v1/bookings/${body.id}`).expect(200);
    expect(res.body.totalPrice).toBe(60_000);
  });
});

describe("annulation", () => {
  it("rend la chambre disponible", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    const { body } = await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);
    const cancelled = await guest.post(`/api/v1/bookings/${body.id}/cancel`).expect(200);
    expect(cancelled.body).toMatchObject({ status: "cancelled", canCancel: false });
    await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);
  });

  it("n'est plus possible le jour de l'arrivée", async () => {
    const guest = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    const { body } = await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 0, 1))
      .expect(201);
    await guest.post(`/api/v1/bookings/${body.id}/cancel`).expect(409);
  });
});

describe("droits d'accès", () => {
  it("un client ne voit ni n'annule la réservation d'un autre", async () => {
    const afi = await signUp(api, "afi@example.com");
    const kofi = await signUp(api, "kofi@example.com");
    const kara = await roomBySlug(api, "kara");
    const { body } = await afi
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);

    await kofi.get(`/api/v1/bookings/${body.id}`).expect(404);
    await kofi.post(`/api/v1/bookings/${body.id}/cancel`).expect(404);
    expect((await kofi.get("/api/v1/bookings")).body).toEqual([]);
    expect((await afi.get(`/api/v1/bookings/${body.id}`)).body.status).toBe("confirmed");
  });

  it("le calendrier public ne dit pas qui a réservé", async () => {
    const afi = await signUp(api, "afi@example.com");
    const kara = await roomBySlug(api, "kara");
    await afi
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);
    const { body } = await request(api.app).get("/api/v1/rooms/kara").expect(200);
    expect(body.occupied).toEqual([{ from: inDays(5), to: inDays(8) }]);
  });

  it.each([
    ["get", "/bookings"],
    ["get", "/rooms"],
    ["get", "/messages"],
    ["patch", "/rooms/00000000-0000-0000-0000-000000000000"],
    ["post", "/bookings/00000000-0000-0000-0000-000000000000/cancel"],
  ] as const)("l'espace hôtel est fermé aux clients : %s %s", async (method, path) => {
    const guest = await signUp(api, "afi@example.com");
    await request(api.app)[method](`/api/v1/admin${path}`).expect(401);
    await guest[method](`/api/v1/admin${path}`).expect(403);
  });
});

describe("espace hôtel", () => {
  it("classe les séjours et montre comment joindre le client", async () => {
    const guest = await signUp(api, "afi@example.com");
    const staff = await signUp(api, "hotel@example.com", "staff");
    const kara = await roomBySlug(api, "kara");
    await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 0, 2))
      .expect(201);
    await guest
      .post("/api/v1/bookings")
      .send(stay(kara, 5, 8))
      .expect(201);

    const list = async (period: string) =>
      (await staff.get("/api/v1/admin/bookings").query({ period }).expect(200)).body as Booking[];
    expect(await list("current")).toMatchObject([
      { arrival: inDays(0), guest: { email: "afi@example.com", phone: "+228 90000000" } },
    ]);
    expect(await list("upcoming")).toMatchObject([{ arrival: inDays(5) }]);
    expect(await list("past")).toEqual([]);
  });

  it("change un tarif et ferme une chambre", async () => {
    const staff = await signUp(api, "hotel@example.com", "staff");
    const kara = await roomBySlug(api, "kara");
    const patch = (body: object) => staff.patch(`/api/v1/admin/rooms/${kara.id}`).send(body);
    await patch({ pricePerNight: 65_000 }).expect(200);
    expect((await roomBySlug(api, "kara")).pricePerNight).toBe(65_000);
    await patch({ pricePerNight: -5 }).expect(400);
    await patch({}).expect(400);
    await patch({ isOpen: false }).expect(200);
    await request(api.app).get("/api/v1/rooms/kara").expect(404);
  });
});

describe("réponses d'erreur", () => {
  it("ne laisse rien fuiter", async () => {
    const guest = await signUp(api, "afi@example.com");
    await guest.get("/api/v1/bookings/pas-un-id").expect(404);
    await request(api.app).get("/api/v1/inconnu").expect(404);
    const res = await request(api.app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .send("{cassé");
    expect(res.status).toBe(400);
    expect(res.text).not.toMatch(/at .*\.ts/);
  });
});
