import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import type { LoginInput, RegisterInput, User } from "@woezon/shared";
import { and, eq, gt, lt } from "drizzle-orm";
import { type Db, pgErrorCode, UNIQUE_VIOLATION } from "../db/client.ts";
import { sessions, users } from "../db/schema.ts";
import { HttpError } from "../http.ts";

export const SESSION_DAYS = 7;

const publicUser = {
  id: users.id,
  firstName: users.firstName,
  lastName: users.lastName,
  email: users.email,
  role: users.role,
};

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Comparé quand l'e-mail est inconnu, pour que la réponse prenne le même temps.
const decoyHash = hash(randomBytes(16).toString("hex"));

export async function register(db: Db, input: RegisterInput): Promise<User> {
  const { password, ...profile } = input;
  try {
    const [user] = await db
      .insert(users)
      .values({ ...profile, passwordHash: await hash(password) })
      .returning(publicUser);
    return user as User;
  } catch (error) {
    if (pgErrorCode(error) === UNIQUE_VIOLATION) {
      throw new HttpError(409, "email_taken", "Un compte existe déjà avec cet e-mail.");
    }
    throw error;
  }
}

export async function login(db: Db, input: LoginInput): Promise<User> {
  const [found] = await db
    .select({ ...publicUser, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, input.email));
  const valid = await verify(found?.passwordHash ?? (await decoyHash), input.password);
  if (!found || !valid) {
    throw new HttpError(401, "bad_credentials", "E-mail ou mot de passe incorrect.");
  }
  const { passwordHash: _, ...user } = found;
  return user;
}

export async function openSession(db: Db, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
  });
  return token;
}

export async function closeSession(db: Db, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
}

export async function findSessionUser(db: Db, token: string): Promise<User | undefined> {
  const [user] = await db
    .select(publicUser)
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())));
  return user;
}
