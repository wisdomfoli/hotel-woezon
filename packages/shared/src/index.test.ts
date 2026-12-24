import { describe, expect, it } from "vitest";
import {
  addDays,
  countNights,
  registerSchema,
  searchSchema,
  stayProblem,
  todayAtHotel,
} from "./index.ts";

const today = "2026-12-24";

describe("countNights", () => {
  it("compte les nuits, pas les jours", () => {
    expect(countNights("2026-12-24", "2026-12-25")).toBe(1);
    expect(countNights("2026-12-30", "2027-01-02")).toBe(3);
  });

  it("traverse le 29 février", () => {
    expect(countNights("2028-02-28", "2028-03-01")).toBe(2);
  });
});

describe("addDays", () => {
  it("change de mois et d'année", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("todayAtHotel", () => {
  it("donne la date de Lomé", () => {
    expect(todayAtHotel(new Date("2026-12-24T23:59:00Z"))).toBe("2026-12-24");
  });
});

describe("stayProblem", () => {
  it("accepte une nuit dès aujourd'hui", () => {
    expect(stayProblem("2026-12-24", "2026-12-25", today)).toBeNull();
  });

  it.each([
    ["arrivée passée", "2026-12-23", "2026-12-25", /passée/],
    ["départ le même jour", "2026-12-25", "2026-12-25", /après l'arrivée/],
    ["départ avant l'arrivée", "2026-12-28", "2026-12-25", /après l'arrivée/],
    ["31 nuits", "2026-12-24", "2027-01-24", /30 nuits/],
    ["plus d'un an à l'avance", "2027-12-25", "2027-12-26", /un an/],
  ])("refuse : %s", (_label, arrival, departure, message) => {
    expect(stayProblem(arrival, departure, today)).toMatch(message);
  });

  it("accepte 30 nuits", () => {
    expect(stayProblem("2026-12-24", "2027-01-23", today)).toBeNull();
  });
});

describe("searchSchema", () => {
  const stay = { arrival: addDays(todayAtHotel(), 5), departure: addDays(todayAtHotel(), 7) };

  it("accepte un adulte seul, sans enfant", () => {
    expect(searchSchema.parse({ ...stay, adults: "1" })).toMatchObject({ adults: 1, children: 0 });
  });

  it("refuse le format JJ/MM/AAAA", () => {
    expect(searchSchema.safeParse({ ...stay, arrival: "25/12/2026", adults: 1 }).success).toBe(
      false,
    );
  });
});

describe("registerSchema", () => {
  it("normalise l'e-mail", () => {
    const user = registerSchema.parse({
      firstName: "Afi",
      lastName: "Test",
      email: " Afi@Example.com ",
      phone: "+228 90 00 00 00",
      password: "un-mot-de-passe",
    });
    expect(user.email).toBe("afi@example.com");
  });
});
