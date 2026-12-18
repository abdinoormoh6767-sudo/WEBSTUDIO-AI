import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { asyncHandler } from '../utils/asyncHandler';
import { query, queryOne } from '../config/db';
import { AppError } from '../utils/errors';
import { getAiProvider, getProviderStatus } from '../services/ai';

type ProjectRow = {
  id: string;
  name: string;
  industry: string | null;
  style: string | null;
  description: string | null;
};

export const generate = asyncHandler(async (req: Request, res: Response) => {
  const { projectId, prompt } = req.body as { projectId: string; prompt: string };
  const project = await queryOne<ProjectRow>(
    'SELECT id, name, industry, style, description FROM "Project" WHERE id = $1 AND "userId" = $2',
    [projectId, req.user!.userId]
  );
  if (!project) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  const provider = getAiProvider();
  const output = await provider.generate({
    prompt,
    project: {
      name: project.name,
      industry: project.industry,
      style: project.style,
      description: project.description,
    },
  });

  const id = randomUUID();
  await query(
    `INSERT INTO "Generation" (id, prompt, provider, output, "createdAt", "projectId")
     VALUES ($1, $2, $3, $4::jsonb, NOW(), $5)`,
    [id, prompt, provider.name, JSON.stringify(output), project.id]
  );
  await query('UPDATE "Project" SET status = $1, "updatedAt" = NOW() WHERE id = $2', ['GENERATED', project.id]);

  res.status(201).json({
    generation: {
      id,
      provider: provider.name,
      createdAt: new Date().toISOString(),
      output,
    },
  });
});

export const providers = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ providers: getProviderStatus() });
});
