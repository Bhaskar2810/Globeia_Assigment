import { prisma } from '../config/prisma';
import { AuthUserDTO } from '../types/api';
import { AppError } from '../utils/errors';
import { withDbRetry } from '../utils/dbRetry';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../utils/password';
import type { LoginInput, SignupInput } from '../validators/auth.validator';

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function toAuthUserDTO(user: {
  id: string;
  username: string;
  email: string;
  createdAt: Date;
}): AuthUserDTO {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

async function createSession(userId: string): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return token;
}

export async function signup(input: SignupInput): Promise<{ token: string; user: AuthUserDTO }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedUsername = input.username.trim();

  const existingEmail = await withDbRetry(() =>
    prisma.user.findUnique({ where: { email: normalizedEmail } })
  );
  if (existingEmail) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const existingUsername = await withDbRetry(() =>
    prisma.user.findUnique({
      where: { username: normalizedUsername },
    })
  );
  if (existingUsername) {
    throw new AppError('That username is already taken. Please choose another.', 409);
  }

  const passwordHash = await hashPassword(input.password);
  const user = await withDbRetry(() =>
    prisma.user.create({
      data: {
        username: normalizedUsername,
        email: normalizedEmail,
        passwordHash,
      },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
      },
    })
  );

  const token = await createSession(user.id);
  return { token, user: toAuthUserDTO(user) };
}

export async function login(input: LoginInput): Promise<{ token: string; user: AuthUserDTO }> {
  const rawIdentifier = input.identifier.trim();
  const normalizedEmail = rawIdentifier.toLowerCase();

  const user = await withDbRetry(() =>
    prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { username: { equals: rawIdentifier, mode: 'insensitive' } },
        ],
      },
    })
  );

  if (!user) {
    throw new AppError('Invalid email/username or password.', 401);
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new AppError('Invalid email/username or password.', 401);
  }

  const token = await createSession(user.id);
  return {
    token,
    user: toAuthUserDTO(user),
  };
}

export async function logout(token: string): Promise<void> {
  const tokenHash = hashSessionToken(token);
  await prisma.session.deleteMany({ where: { tokenHash } });
}
