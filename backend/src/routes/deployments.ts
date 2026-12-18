import { Router } from 'express';
import * as deploymentController from '../controllers/deploymentController';
import { requireAuth, requireOwner } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { z } from 'zod';

export const deploymentsRouter = Router();

const deploymentSchema = z.object({
  projectId: z.string().min(1),
  generationId: z.string().min(1).optional(),
});

deploymentsRouter.use(requireAuth, requireOwner);
deploymentsRouter.get('/', deploymentController.list);
deploymentsRouter.post('/preview', validateBody(deploymentSchema), deploymentController.preview);
deploymentsRouter.post('/publish', validateBody(deploymentSchema), deploymentController.publish);
