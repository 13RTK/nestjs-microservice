import { createInsertSchema } from 'drizzle-orm/zod';
import { buildings } from '../db/schema.js';
import * as z from 'zod';

export const createBuildingSchema = createInsertSchema(buildings, {
  name: (value) => value.trim().min(2),
})
  .pick({ name: true })
  .strict();

export type CreateBuildingDto = z.infer<typeof createBuildingSchema>;
