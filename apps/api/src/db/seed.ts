import { hash } from "@node-rs/argon2";
import { registerSchema } from "@woezon/shared";
import { connect } from "./client.ts";
import { roomsData } from "./rooms-data.ts";
import { rooms, users } from "./schema.ts";

/** Crée les chambres et, si STAFF_EMAIL et STAFF_PASSWORD sont fournis, un compte de l'hôtel. */
const { DATABASE_URL, STAFF_EMAIL, STAFF_PASSWORD } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL manque.");

const { db, pool } = connect(DATABASE_URL);
try {
  const added = await db.insert(rooms).values(roomsData).onConflictDoNothing().returning();
  console.log(`${added.length} chambre(s) ajoutée(s).`);

  if (STAFF_EMAIL && STAFF_PASSWORD) {
    const { password, ...staff } = registerSchema.parse({
      firstName: "Réception",
      lastName: "Hot Hotel",
      phone: "+228 00000000",
      email: STAFF_EMAIL,
      password: STAFF_PASSWORD,
    });
    const created = await db
      .insert(users)
      .values({ ...staff, passwordHash: await hash(password), role: "staff" })
      .onConflictDoNothing()
      .returning();
    console.log(created.length ? "Compte de l'hôtel créé." : "Le compte de l'hôtel existe déjà.");
  }
} finally {
  await pool.end();
}
