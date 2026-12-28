import * as z from 'zod';
import { createBuildingSchema } from './create-building.dto.js';

export const updateBuildingSchema = createBuildingSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    'must contain at least one field to update',
  );

export type UpdateBuildingDto = z.infer<typeof updateBuildingSchema>;
