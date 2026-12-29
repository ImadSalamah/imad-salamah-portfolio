import { sqliteTable, text, integer, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

export const messages = sqliteTable("contact_messages", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  receivedAt: text("received_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Only the UTC day, kind of action, and total survive a request.
export const activity = sqliteTable("portfolio_activity", {
  day: text("day").notNull(),
  event: text("event").notNull(),
  total: integer("total").notNull().default(0),
}, (table) => [primaryKey({columns:[table.day, table.event]})]);
