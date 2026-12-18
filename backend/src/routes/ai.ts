import { Router } from 'express';
import * as aiController from '../controllers/aiController';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { generateSchema } from '../validators/ai';

export const aiRouter = Router();

aiRouter.use(requireAuth);
aiRouter.get('/providers', aiController.providers);
aiRouter.post('/generate', validateBody(generateSchema), aiController.generate);
