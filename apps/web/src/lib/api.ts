import type {
  ApiError,
  Booking,
  BookingPeriod,
  ContactInput,
  ContactMessage,
  CreateBookingInput,
  LoginInput,
  OccupiedRange,
  RegisterInput,
  Room,
  RoomType,
  StaffBooking,
  StaffRoom,
  UpdateRoomInput,
  User,
} from "@woezon/shared";

export class RequestError extends Error {
  readonly status: number;
  readonly fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(0, "Pas de connexion. Vérifiez votre réseau, puis réessayez.");
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ApiError | null)?.error;
    throw new RequestError(
      response.status,
      error?.message ?? "Le service ne répond pas. Réessayez dans un instant.",
      error?.fields,
    );
  }
  return data as T;
}

export type Stay = { arrival: string; departure: string; adults: number; children: number };
/** `type` filtre la recherche ; il ne fait pas partie du séjour. */
export type Search = Stay & { type?: RoomType | undefined };

export const api = {
  me: () => send<User | null>("GET", "/auth/me"),
  login: (input: LoginInput) => send<User>("POST", "/auth/login", input),
  register: (input: RegisterInput) => send<User>("POST", "/auth/register", input),
  logout: () => send<void>("POST", "/auth/logout"),
  rooms: () => send<Room[]>("GET", "/rooms"),
  availableRooms: ({ arrival, departure, adults, children, type }: Search) =>
    send<Room[]>(
      "GET",
      `/rooms/available?${new URLSearchParams({ arrival, departure, adults: `${adults}`, children: `${children}`, ...(type && { type }) })}`,
    ),
  room: (slug: string) =>
    send<{ room: Room; occupied: OccupiedRange[] }>("GET", `/rooms/${encodeURIComponent(slug)}`),
  book: (input: CreateBookingInput) => send<Booking>("POST", "/bookings", input),
  bookings: () => send<Booking[]>("GET", "/bookings"),
  booking: (id: string) => send<Booking>("GET", `/bookings/${encodeURIComponent(id)}`),
  cancel: (id: string) => send<Booking>("POST", `/bookings/${encodeURIComponent(id)}/cancel`),
  sendMessage: (input: ContactInput) => send<void>("POST", "/contact", input),
  staffMessages: () => send<ContactMessage[]>("GET", "/admin/messages"),
  staffBookings: (period: BookingPeriod) =>
    send<StaffBooking[]>("GET", `/admin/bookings?period=${period}`),
  staffCancel: (id: string) =>
    send<Booking>("POST", `/admin/bookings/${encodeURIComponent(id)}/cancel`),
  staffRooms: () => send<StaffRoom[]>("GET", "/admin/rooms"),
  updateRoom: (id: string, input: UpdateRoomInput) =>
    send<StaffRoom>("PATCH", `/admin/rooms/${encodeURIComponent(id)}`, input),
};
