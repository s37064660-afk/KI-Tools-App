import { pgTable, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const chatHistoryTable = pgTable("chat_history", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  messages: jsonb("messages").notNull().default([]),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type ChatHistory = typeof chatHistoryTable.$inferSelect;
