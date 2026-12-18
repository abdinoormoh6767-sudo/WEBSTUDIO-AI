import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(1000).optional().nullable(),
  industry: z.string().max(80).optional().nullable(),
  style: z.string().max(80).optional().nullable(),
});

export const updateProjectSchema = createProjectSchema.partial().extend({
  status: z.enum(['DRAFT', 'GENERATED', 'PUBLISHED']).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
