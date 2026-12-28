import type { z } from 'zod';
import { createWorkflowSchema } from './create-workflow.dto.js';

export const updateWorkflowSchema = createWorkflowSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    'must contain at least one field to update',
  );

export type UpdateWorkflowDto = z.infer<typeof updateWorkflowSchema>;
