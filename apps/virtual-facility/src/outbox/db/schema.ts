import { integer, json, pgTable, text, timestamp } from 'drizzle-orm/pg-core';
import { createSelectSchema } from 'drizzle-orm/zod';
import { z } from 'zod';

export const outbox = pgTable('outbox', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  type: text().notNull(),
  payload: json().$type<Record<string, unknown>>().notNull(),
  target: text().notNull(),
  createdAt: timestamp().defaultNow().notNull(),
});

const outboxSchema = createSelectSchema(outbox);

export type Outbox = z.infer<typeof outboxSchema>;
