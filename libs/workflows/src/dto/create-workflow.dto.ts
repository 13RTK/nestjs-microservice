import { workflows } from '../db/schema.js';
import { createInsertSchema } from 'drizzle-orm/zod';
import { z } from 'zod';

export const createWorkflowSchema = createInsertSchema(workflows, {
  name: z.string().trim().min(2),
  buildingId: z.number().positive(),
})
  .pick({
    buildingId: true,
    name: true,
  })
  .strict();

export type CreateWorkflowDto = z.infer<typeof createWorkflowSchema>;
