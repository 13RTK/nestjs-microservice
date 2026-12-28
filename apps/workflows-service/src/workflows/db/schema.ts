import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const workflows = pgTable('workflows', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),

  name: text().notNull(),

  buildingId: integer().notNull(),
});
