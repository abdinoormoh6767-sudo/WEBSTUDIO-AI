import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { asyncHandler } from '../utils/asyncHandler';
import { query, queryOne } from '../config/db';
import { AppError } from '../utils/errors';
import { createDeployment } from '../services/vercelService';
import type { AiGenerationResult } from '../services/ai/types';

type ProjectRow = {
  id: string;
  name: string;
  industry: string | null;
};

type GenerationRow = {
  id: string;
  output: AiGenerationResult;
  created_at: Date;
};

async function loadProjectAndGeneration(userId: string, projectId: string, generationId?: string) {
  const project = await queryOne<ProjectRow>(
    'SELECT id, name, industry FROM "Project" WHERE id = $1 AND "userId" = $2',
    [projectId, userId]
  );
  if (!project) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  const generation = generationId
    ? await queryOne<GenerationRow>(
        'SELECT id, output, "createdAt" AS created_at FROM "Generation" WHERE id = $1 AND "projectId" = $2',
        [generationId, project.id]
      )
    : await queryOne<GenerationRow>(
        'SELECT id, output, "createdAt" AS created_at FROM "Generation" WHERE "projectId" = $1 ORDER BY "createdAt" DESC LIMIT 1',
        [project.id]
      );

  if (!generation) {
    throw new AppError(400, 'Generate website content before creating a deployment', 'NO_GENERATION');
  }
  return { project, generation };
}

export const list = asyncHandler(async (req: Request, res: Response) => {
  const rows = await query(
    `SELECT d.id, d."deploymentId" AS deployment_id, d.url, d.target, d.status, d."createdAt" AS created_at,
            p.id AS project_id, p.name AS project_name
     FROM "Deployment" d JOIN "Project" p ON p.id = d."projectId"
     WHERE p."userId" = $1
     ORDER BY d."createdAt" DESC LIMIT 50`,
    [req.user!.userId]
  );
  res.json({
    deployments: rows.rows.map((r: any) => ({
      id: r.id,
      deploymentId: r.deployment_id,
      url: r.url,
      target: r.target,
      status: r.status,
      createdAt: r.created_at,
      project: { id: r.project_id, name: r.project_name },
    })),
  });
});

export const preview = asyncHandler(async (req: Request, res: Response) => {
  const { projectId, generationId } = req.body as { projectId: string; generationId?: string };
  const { project, generation } = await loadProjectAndGeneration(req.user!.userId, projectId, generationId);

  const deployment = await createDeployment({
    project,
    output: generation.output,
    generationId: generation.id,
    target: 'preview',
  });

  const id = randomUUID();
  await query(
    `INSERT INTO "Deployment" (id, "projectId", "generationId", "deploymentId", url, target, status, "createdAt")
     VALUES ($1, $2, $3, $4, $5, 'preview', $6, NOW())`,
    [id, project.id, generation.id, deployment.id, deployment.url, deployment.readyState || 'READY']
  );

  res.status(201).json({
    deployment: {
      id,
      projectId: project.id,
      vercelDeploymentId: deployment.id,
      url: deployment.url,
      target: deployment.target,
      status: deployment.readyState || 'READY',
    },
  });
});

export const publish = asyncHandler(async (req: Request, res: Response) => {
  const { projectId, generationId } = req.body as { projectId: string; generationId?: string };
  const { project, generation } = await loadProjectAndGeneration(req.user!.userId, projectId, generationId);

  const deployment = await createDeployment({
    project,
    output: generation.output,
    generationId: generation.id,
    target: 'production',
  });

  const id = randomUUID();
  await query(
    `INSERT INTO "Deployment" (id, "projectId", "generationId", "deploymentId", url, target, status, "createdAt")
     VALUES ($1, $2, $3, $4, $5, 'production', $6, NOW())`,
    [id, project.id, generation.id, deployment.id, deployment.url, deployment.readyState || 'READY']
  );
  await query('UPDATE "Project" SET status = $1, "updatedAt" = NOW() WHERE id = $2', ['PUBLISHED', project.id]);

  res.status(201).json({
    deployment: {
      id,
      projectId: project.id,
      vercelDeploymentId: deployment.id,
      url: deployment.url,
      target: deployment.target,
      status: deployment.readyState || 'READY',
    },
  });
});
