import request from "supertest";
import { describe, expect, it } from "vitest";
import { setupApi, signUp } from "./helpers.ts";

const api = setupApi();
const message = {
  name: "Afi Test",
  email: "afi@example.com",
  phone: "+228 90000000",
  body: "Avez-vous un lit bébé ?",
};

describe("message à l'hôtel", () => {
  it("arrive dans l'espace de l'hôtel", async () => {
    await request(api.app).post("/api/v1/contact").send(message).expect(204);
    const staff = await signUp(api, "hotel@example.com", "staff");
    const { body } = await staff.get("/api/v1/admin/messages").expect(200);
    expect(body).toMatchObject([message]);
  });

  it("refuse un message incomplet en disant quoi corriger", async () => {
    const res = await request(api.app)
      .post("/api/v1/contact")
      .send({ ...message, body: "ok" });
    expect(res.status).toBe(400);
    expect(res.body.error.fields.body).toMatch(/trop court/);
  });

  it("limite les envois en série", async () => {
    for (let i = 0; i < 10; i++) {
      await request(api.app).post("/api/v1/contact").send(message).expect(204);
    }
    await request(api.app).post("/api/v1/contact").send(message).expect(429);
  });
});
