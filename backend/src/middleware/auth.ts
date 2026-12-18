import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env, ownerEmails } from '../config/env';
import { AppError } from '../utils/errors';

export interface AuthPayload {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthPayload;
    req.user = { userId: payload.userId, email: payload.email };
    return next();
  } catch {
    return next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
  }
}

/** Owner-only gate: even valid accounts are rejected unless they are the configured owner. */
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  if (!ownerEmails().includes(req.user.email.toLowerCase())) {
    return next(new AppError(403, 'This workspace is owner-only', 'FORBIDDEN'));
  }
  return next();
}
