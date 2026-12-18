import { randomUUID } from 'crypto';
import { query, queryOne } from '../config/db';
import { AppError } from '../utils/errors';
import { CreateProjectInput, UpdateProjectInput } from '../validators/project';

type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  style: string | null;
  status: 'DRAFT' | 'GENERATED' | 'PUBLISHED';
  created_at: Date;
  updated_at: Date;
  user_id: string;
  generation_count?: string;
  last_generation_at?: Date | null;
  last_generation_provider?: string | null;
};

function mapProject(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    industry: row.industry,
    style: row.style,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    userId: row.user_id,
    _count: { generations: Number(row.generation_count || 0) },
    generations: row.last_generation_provider
      ? [{ createdAt: row.last_generation_at, provider: row.last_generation_provider }]
      : [],
  };
}

export async function listProjects(userId: string) {
  const res = await query<ProjectRow>(
    `SELECT p.id, p.name, p.description, p.industry, p.style, p.status,
            p."createdAt" AS created_at, p."updatedAt" AS updated_at, p."userId" AS user_id,
            (SELECT COUNT(*) FROM "Generation" g WHERE g."projectId" = p.id) AS generation_count,
            (SELECT g."createdAt" FROM "Generation" g WHERE g."projectId" = p.id ORDER BY g."createdAt" DESC LIMIT 1) AS last_generation_at,
            (SELECT g."provider" FROM "Generation" g WHERE g."projectId" = p.id ORDER BY g."createdAt" DESC LIMIT 1) AS last_generation_provider
     FROM "Project" p
     WHERE p."userId" = $1
     ORDER BY p."updatedAt" DESC`,
    [userId]
  );
  return res.rows.map(mapProject);
}

export async function createProject(userId: string, input: CreateProjectInput) {
  const row = await queryOne<ProjectRow>(
    `INSERT INTO "Project" (id, name, description, industry, style, status, "createdAt", "updatedAt", "userId")
     VALUES ($1, $2, $3, $4, $5, 'DRAFT', NOW(), NOW(), $6)
     RETURNING id, name, description, industry, style, status, "createdAt" AS created_at, "updatedAt" AS updated_at, "userId" AS user_id`,
    [randomUUID(), input.name.trim(), input.description ?? null, input.industry ?? null, input.style ?? null, userId]
  );
  return mapProject(row!);
}

export async function getProject(userId: string, id: string) {
  const project = await queryOne<ProjectRow>(
    `SELECT id, name, description, industry, style, status, "createdAt" AS created_at, "updatedAt" AS updated_at, "userId" AS user_id
     FROM "Project" WHERE id = $1 AND "userId" = $2`,
    [id, userId]
  );
  if (!project) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  const gens = await query(
    `SELECT id, prompt, provider, output, "createdAt" AS created_at
     FROM "Generation" WHERE "projectId" = $1 ORDER BY "createdAt" DESC LIMIT 10`,
    [id]
  );
  const count = await queryOne<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM "Generation" WHERE "projectId" = $1',
    [id]
  );
  return {
    ...mapProject(project),
    generations: gens.rows.map((g: any) => ({
      id: g.id,
      prompt: g.prompt,
      provider: g.provider,
      output: g.output,
      createdAt: g.created_at,
    })),
    _count: { generations: Number(count?.count || 0) },
  };
}

export async function updateProject(userId: string, id: string, input: UpdateProjectInput) {
  const existing = await queryOne<{ id: string }>('SELECT id FROM "Project" WHERE id = $1 AND "userId" = $2', [id, userId]);
  if (!existing) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');

  const sets: string[] = [];
  const params: unknown[] = [id, userId];
  const add = (column: string, value: unknown) => {
    params.push(value);
    sets.push(`${column} = $${params.length}`);
  };
  if (input.name !== undefined) add('name', input.name.trim());
  if (input.description !== undefined) add('description', input.description);
  if (input.industry !== undefined) add('industry', input.industry);
  if (input.style !== undefined) add('style', input.style);
  if (input.status !== undefined) add('status', input.status);

  if (sets.length === 0) return getProject(userId, id);

  const row = await queryOne<ProjectRow>(
    `UPDATE "Project" SET ${sets.join(', ')}, "updatedAt" = NOW()
     WHERE id = $1 AND "userId" = $2
     RETURNING id, name, description, industry, style, status, "createdAt" AS created_at, "updatedAt" AS updated_at, "userId" AS user_id`,
    params
  );
  return mapProject(row!);
}

export async function deleteProject(userId: string, id: string) {
  const res = await query('DELETE FROM "Project" WHERE id = $1 AND "userId" = $2', [id, userId]);
  if (res.rowCount === 0) throw new AppError(404, 'Project not found', 'PROJECT_NOT_FOUND');
  return { ok: true };
}
