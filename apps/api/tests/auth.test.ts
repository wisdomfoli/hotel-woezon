import { eq } from "drizzle-orm";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { sessions, users } from "../src/db/schema.ts";
import { PASSWORD, setupApi, signUp } from "./helpers.ts";

const api = setupApi();

describe("compte", () => {
  it("s'inscrit, reste connecté, puis se déconnecte pour de bon", async () => {
    const agent = await signUp(api, "afi@example.com");
    const me = await agent.get("/api/v1/auth/me").expect(200);
    expect(me.body).toMatchObject({ email: "afi@example.com", role: "guest" });

    await agent.post("/api/v1/auth/logout").expect(204);
    expect((await agent.get("/api/v1/auth/me")).body).toBeNull();
    expect(await api.db.select().from(sessions)).toHaveLength(0);
  });

  it("n'expose le mot de passe ni dans la réponse, ni en clair dans la base", async () => {
    const res = await request(api.app).post("/api/v1/auth/register").send({
      firstName: "A",
      lastName: "B",
      phone: "90000000",
      email: "a@b.tg",
      password: PASSWORD,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password|argon2/i);
    const [user] = await api.db.select().from(users);
    expect(user?.passwordHash).toMatch(/^\$argon2id\$/);
  });

  it("protège le cookie de session", async () => {
    const res = await request(api.app).post("/api/v1/auth/register").send({
      firstName: "A",
      lastName: "B",
      phone: "90000000",
      email: "a@b.tg",
      password: PASSWORD,
    });
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    const [session] = await api.db.select().from(sessions);
    expect(cookie).not.toContain(session?.tokenHash);
  });

  it("ne permet pas de se créer un compte de l'hôtel", async () => {
    const res = await request(api.app).post("/api/v1/auth/register").send({
      firstName: "A",
      lastName: "B",
      phone: "90000000",
      email: "a@b.tg",
      password: PASSWORD,
      role: "staff",
    });
    expect(res.body.role).toBe("guest");
  });

  it("refuse un e-mail déjà pris, même avec d'autres majuscules", async () => {
    await signUp(api, "afi@example.com");
    const res = await request(api.app).post("/api/v1/auth/register").send({
      firstName: "A",
      lastName: "B",
      phone: "90000000",
      email: "AFI@example.com",
      password: PASSWORD,
    });
    expect(res.status).toBe(409);
  });

  it("répond pareil pour un e-mail inconnu et un mauvais mot de passe", async () => {
    await signUp(api, "afi@example.com");
    const login = (email: string) =>
      request(api.app).post("/api/v1/auth/login").send({ email, password: "mauvais" });
    const wrong = await login("afi@example.com");
    const unknown = await login("personne@example.com");
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("bloque après 10 mots de passe faux, sans bloquer les autres comptes", async () => {
    await signUp(api, "afi@example.com");
    await signUp(api, "kofi@example.com");
    const login = (email: string, password: string) =>
      request(api.app).post("/api/v1/auth/login").send({ email, password });
    for (let i = 0; i < 10; i++) await login("afi@example.com", "mauvais").expect(401);
    await login("afi@example.com", PASSWORD).expect(429);
    await login("kofi@example.com", PASSWORD).expect(200);
  });

  it("refuse une session expirée", async () => {
    const agent = await signUp(api, "afi@example.com");
    const [user] = await api.db.select().from(users).where(eq(users.email, "afi@example.com"));
    await api.db
      .update(sessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(sessions.userId, user?.id ?? ""));
    await agent.get("/api/v1/bookings").expect(401);
  });
});

describe("requêtes d'un autre site", () => {
  it("refuse une écriture venue d'ailleurs", async () => {
    const agent = await signUp(api, "afi@example.com");
    await agent.post("/api/v1/auth/logout").set("Origin", "https://pirate.example").expect(403);
    await agent.post("/api/v1/auth/logout").set("Origin", "http://localhost:5173").expect(204);
  });
});
