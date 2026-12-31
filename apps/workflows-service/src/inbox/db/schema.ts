import {
  integer,
  json,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import { createSelectSchema } from 'drizzle-orm/zod';
import { z } from 'zod';

export const inboxStatus = pgEnum('inbox_status', ['pending', 'processed']);

export const inbox = pgTable('inbox', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  messageId: text().notNull().unique(),
  pattern: text().notNull(),
  status: inboxStatus().notNull(),
  payload: json().$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp().defaultNow().notNull(),
});

const inboxSchema = createSelectSchema(inbox);

export type Inbox = z.infer<typeof inboxSchema>;
