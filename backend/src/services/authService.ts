import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { query, queryOne } from '../config/db';
import { env, ownerEmails } from '../config/env';
import { AppError } from '../utils/errors';
import { LoginInput, RegisterInput } from '../validators/auth';

type UserRow = {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
};

function toPublic(row: UserRow) {
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at };
}

function signToken(userId: string, email: string) {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ userId, email }, env.JWT_SECRET, options);
}

export async function registerUser(input: RegisterInput) {
  const email = input.email.toLowerCase();
  if (!ownerEmails().includes(email)) {
    throw new AppError(403, 'This private workspace only allows the configured owner account', 'OWNER_ONLY');
  }
  const existing = await queryOne<UserRow>('SELECT * FROM "User" WHERE email = $1', [email]);
  if (existing) {
    throw new AppError(409, 'An account with this email already exists', 'EMAIL_IN_USE');
  }
  const passwordHash = await bcrypt.hash(input.password, 12);
  const row = await queryOne<UserRow>(
    `INSERT INTO "User" (id, email, name, "passwordHash", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     RETURNING id, email, name, "passwordHash" AS password_hash, "createdAt" AS created_at, "updatedAt" AS updated_at`,
    [randomUUID(), email, input.name.trim(), passwordHash]
  );
  const user = toPublic(row!);
  return { user, token: signToken(user.id, user.email) };
}

export async function loginUser(input: LoginInput) {
  const email = input.email.toLowerCase();
  const row = await queryOne<UserRow>(
    `SELECT id, email, name, "passwordHash" AS password_hash, "createdAt" AS created_at, "updatedAt" AS updated_at
     FROM "User" WHERE email = $1`,
    [email]
  );
  if (!row) throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  const ok = await bcrypt.compare(input.password, row.password_hash);
  if (!ok) throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  const user = toPublic(row);
  return { user, token: signToken(user.id, user.email) };
}

export async function getMe(userId: string) {
  const row = await queryOne<UserRow>(
    `SELECT id, email, name, "passwordHash" AS password_hash, "createdAt" AS created_at, "updatedAt" AS updated_at
     FROM "User" WHERE id = $1`,
    [userId]
  );
  if (!row) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
  return toPublic(row);
}
