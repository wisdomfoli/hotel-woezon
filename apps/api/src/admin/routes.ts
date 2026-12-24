import { BOOKING_PERIODS, updateRoomSchema } from "@woezon/shared";
import { Router } from "express";
import { z } from "zod";
import { requireStaff } from "../auth/session.ts";
import { cancelBooking, listStaffBookings } from "../bookings/service.ts";
import { listMessages } from "../contact/service.ts";
import type { Db } from "../db/client.ts";
import { idParam, parse } from "../http.ts";
import { listAllRooms, updateRoom } from "../rooms/service.ts";

const listSchema = z.object({ period: z.enum(BOOKING_PERIODS).default("upcoming") });

export function adminRoutes(db: Db) {
  const router = Router();
  router.use(requireStaff);

  router.get("/bookings", async (req, res) => {
    res.json(await listStaffBookings(db, parse(listSchema, req.query).period));
  });

  router.post("/bookings/:id/cancel", async (req, res) => {
    res.json(await cancelBooking(db, idParam(req.params.id)));
  });

  router.get("/messages", async (_req, res) => {
    res.json(await listMessages(db));
  });

  router.get("/rooms", async (_req, res) => {
    res.json(await listAllRooms(db));
  });

  router.patch("/rooms/:id", async (req, res) => {
    res.json(await updateRoom(db, idParam(req.params.id), parse(updateRoomSchema, req.body)));
  });

  return router;
}
