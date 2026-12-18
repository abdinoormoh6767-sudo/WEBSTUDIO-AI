import { Router } from 'express';
import * as projectController from '../controllers/projectController';
import { requireAuth, requireOwner } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createProjectSchema, updateProjectSchema } from '../validators/project';

export const projectsRouter = Router();

projectsRouter.use(requireAuth, requireOwner);
projectsRouter.get('/', projectController.list);
projectsRouter.post('/', validateBody(createProjectSchema), projectController.create);
projectsRouter.get('/:id', projectController.get);
projectsRouter.patch('/:id', validateBody(updateProjectSchema), projectController.update);
projectsRouter.delete('/:id', projectController.remove);
