import { createInsertSchema } from 'drizzle-orm/zod';
import { workflows } from '../db/schema.js';
import * as z from 'zod';

export const createWorkflowSchema = createInsertSchema(workflows, {
  name: (value) => value.trim().min(2),
  buildingId: (value) => value.positive(),
})
  .pick({ name: true, buildingId: true })
  .strict();

export type CreateWorkflowDto = z.infer<typeof createWorkflowSchema>;
