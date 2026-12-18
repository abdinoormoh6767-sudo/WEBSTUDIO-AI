import { z } from 'zod';

export const generateSchema = z.object({
  projectId: z.string().min(1),
  prompt: z.string().min(10).max(4000),
});
export type GenerateInput = z.infer<typeof generateSchema>;
