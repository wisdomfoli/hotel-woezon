import { z } from "zod";
import { stayProblem } from "./stay.ts";

export * from "./stay.ts";

/** Contrats partagés entre l'API et le site : un champ renommé ici casse la compilation des deux côtés. */

export const ROOM_TYPES = ["standard", "luxe", "suite"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

const stayFields = {
  arrival: z.iso.date("Date d'arrivée attendue au format AAAA-MM-JJ."),
  departure: z.iso.date("Date de départ attendue au format AAAA-MM-JJ."),
  adults: z.coerce.number().int().min(1, "Il faut au moins un adulte.").max(10),
  children: z.coerce.number().int().min(0).max(10).default(0),
};

function checkStay(
  value: { arrival: string; departure: string },
  ctx: { addIssue: (issue: { code: "custom"; message: string; path: string[] }) => void },
) {
  const problem = stayProblem(value.arrival, value.departure);
  if (problem) ctx.addIssue({ code: "custom", message: problem, path: ["arrival"] });
}

export const searchSchema = z
  .object({ ...stayFields, type: z.enum(ROOM_TYPES).optional() })
  .superRefine(checkStay);
export type SearchInput = z.infer<typeof searchSchema>;

export const createBookingSchema = z
  .object({ ...stayFields, roomId: z.uuid() })
  .superRefine(checkStay);
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Adresse e-mail non valable."));

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ]{8,20}$/, "Numéro de téléphone non valable.");

export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Prénom obligatoire.").max(80),
  lastName: z.string().trim().min(1, "Nom obligatoire.").max(80),
  email,
  phone,
  password: z.string().min(10, "Le mot de passe doit faire au moins 10 caractères.").max(128),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export type LoginInput = z.infer<typeof loginSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Nom obligatoire.").max(160),
  email,
  phone,
  body: z.string().trim().min(10, "Votre message est trop court.").max(2000),
});
export type ContactInput = z.infer<typeof contactSchema>;
export type ContactMessage = ContactInput & { id: string; createdAt: string };

export const updateRoomSchema = z
  .object({
    pricePerNight: z.number().int().min(1000).max(10_000_000),
    isOpen: z.boolean(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Rien à modifier.");
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;

export const BOOKING_PERIODS = ["upcoming", "current", "past"] as const;
export type BookingPeriod = (typeof BOOKING_PERIODS)[number];

export type Room = {
  id: string;
  slug: string;
  name: string;
  type: RoomType;
  /** Prix en francs CFA, toujours entier : le franc CFA n'a pas de centimes. */
  pricePerNight: number;
  maxAdults: number;
  maxChildren: number;
  bed: string;
  surface: number;
  description: string;
  amenities: string[];
  photos: string[];
};

export type StaffRoom = Room & { isOpen: boolean };

/** Nuits prises : `from` est la première nuit, `to` le jour du départ (libre). */
export type OccupiedRange = { from: string; to: string };

export type BookingStatus = "confirmed" | "cancelled";

export type Booking = {
  id: string;
  reference: string;
  status: BookingStatus;
  arrival: string;
  departure: string;
  nights: number;
  adults: number;
  children: number;
  pricePerNight: number;
  totalPrice: number;
  canCancel: boolean;
  room: { slug: string; name: string; type: RoomType; photo: string };
};

export type StaffBooking = Booking & {
  guest: { firstName: string; lastName: string; email: string; phone: string };
};

export type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "guest" | "staff";
};

export type ApiError = {
  error: { code: string; message: string; fields?: Record<string, string> };
};
