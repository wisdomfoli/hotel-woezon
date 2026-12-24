import type { ContactInput, ContactMessage } from "@woezon/shared";
import { desc } from "drizzle-orm";
import type { Db } from "../db/client.ts";
import { messages } from "../db/schema.ts";

export async function saveMessage(db: Db, input: ContactInput): Promise<void> {
  await db.insert(messages).values(input);
}

export async function listMessages(db: Db): Promise<ContactMessage[]> {
  const rows = await db.select().from(messages).orderBy(desc(messages.createdAt)).limit(100);
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}
