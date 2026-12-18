import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as projectService from '../services/projectService';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const projects = await projectService.listProjects(req.user!.userId);
  res.json({ projects });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.createProject(req.user!.userId, req.body);
  res.status(201).json({ project });
});

export const get = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.getProject(req.user!.userId, String(req.params.id));
  res.json({ project });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const project = await projectService.updateProject(req.user!.userId, String(req.params.id), req.body);
  res.json({ project });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await projectService.deleteProject(req.user!.userId, String(req.params.id));
  res.status(204).send();
});
