import { integer, pgTable, text } from 'drizzle-orm/pg-core';

export const buildings = pgTable('buildings', {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),

  name: text().notNull(),
});
