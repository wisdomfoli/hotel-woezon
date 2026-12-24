import { createBookingSchema } from "@woezon/shared";
import { Router } from "express";
import { currentUser } from "../auth/session.ts";
import type { Db } from "../db/client.ts";
import { idParam, parse } from "../http.ts";
import { cancelBooking, createBooking, getUserBooking, listUserBookings } from "./service.ts";

export function bookingRoutes(db: Db) {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await listUserBookings(db, currentUser(res).id));
  });

  router.post("/", async (req, res) => {
    const user = currentUser(res);
    res.status(201).json(await createBooking(db, user.id, parse(createBookingSchema, req.body)));
  });

  router.get("/:id", async (req, res) => {
    const user = currentUser(res);
    res.json(await getUserBooking(db, idParam(req.params.id), user.id));
  });

  router.post("/:id/cancel", async (req, res) => {
    const user = currentUser(res);
    res.json(await cancelBooking(db, idParam(req.params.id), user.id));
  });

  return router;
}
