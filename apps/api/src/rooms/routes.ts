import { searchSchema } from "@woezon/shared";
import { Router } from "express";
import type { Db } from "../db/client.ts";
import { parse } from "../http.ts";
import { getRoom, listRooms, searchRooms } from "./service.ts";

export function roomRoutes(db: Db) {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await listRooms(db));
  });

  router.get("/available", async (req, res) => {
    res.json(await searchRooms(db, parse(searchSchema, req.query)));
  });

  router.get("/:slug", async (req, res) => {
    res.json(await getRoom(db, req.params.slug));
  });

  return router;
}
