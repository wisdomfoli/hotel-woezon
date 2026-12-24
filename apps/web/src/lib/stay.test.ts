import { describe, expect, it } from "vitest";
import { fromIso, isDayOpen, pickDay, readStay, safeReturn, toIso, writeStay } from "./stay.ts";

const today = "2027-01-01";
const occupied = [{ from: "2027-01-10", to: "2027-01-13" }];
const open = (day: string, dates = {}) => isDayOpen(day, dates, occupied, today);

describe("isDayOpen", () => {
  it("ferme les nuits prises et les jours passés", () => {
    expect(open("2026-12-31")).toBe(false);
    expect(open("2027-01-09")).toBe(true);
    expect(open("2027-01-10")).toBe(false);
    expect(open("2027-01-12")).toBe(false);
  });

  it("permet d'arriver le jour où le client précédent part", () => {
    expect(open("2027-01-13")).toBe(true);
  });

  it("permet de partir le jour où le client suivant arrive, pas après", () => {
    const dates = { arrival: "2027-01-08" };
    expect(open("2027-01-10", dates)).toBe(true);
    expect(open("2027-01-11", dates)).toBe(false);
    expect(open("2027-01-14", dates)).toBe(false);
  });

  it("limite le séjour à 30 nuits", () => {
    const dates = { arrival: "2027-02-01" };
    expect(open("2027-03-03", dates)).toBe(true);
    expect(open("2027-03-04", dates)).toBe(false);
  });
});

describe("pickDay", () => {
  it("prend l'arrivée, puis le départ, puis recommence", () => {
    const first = pickDay({}, "2027-01-05");
    const second = pickDay(first, "2027-01-07");
    expect(second).toEqual({ arrival: "2027-01-05", departure: "2027-01-07" });
    expect(pickDay(second, "2027-01-20")).toEqual({ arrival: "2027-01-20" });
  });

  it("un jour avant l'arrivée devient la nouvelle arrivée", () => {
    expect(pickDay({ arrival: "2027-01-05" }, "2027-01-03")).toEqual({ arrival: "2027-01-03" });
  });
});

describe("adresse de la page", () => {
  it("fait l'aller-retour", () => {
    const stay = { arrival: "2027-01-05", departure: "2027-01-07", adults: 2, children: 1 };
    expect(readStay(writeStay(stay))).toEqual(stay);
  });

  it("ignore les valeurs fantaisistes", () => {
    expect(readStay(new URLSearchParams("arrivee=demain&depart=2027-99-99&adultes=-3"))).toEqual(
      {},
    );
  });
});

describe("toIso et fromIso", () => {
  it("ne décalent pas le jour", () => {
    expect(toIso(fromIso("2027-03-31"))).toBe("2027-03-31");
  });
});

describe("safeReturn", () => {
  it.each(["https://pirate.example", "//pirate.example", "/\\pirate.example", null])(
    "refuse %s",
    (path) => expect(safeReturn(path)).toBe("/reservations"),
  );
  it("accepte une page du site", () => {
    expect(safeReturn("/chambres/kara?adultes=2")).toBe("/chambres/kara?adultes=2");
  });
});
