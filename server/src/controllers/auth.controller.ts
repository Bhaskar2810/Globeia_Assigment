import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import type { LoginInput, SignupInput } from '../validators/auth.validator';

export async function signup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as SignupInput;
    const result = await authService.signup(input);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as LoginInput;
    const result = await authService.login(input);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (req.sessionToken) {
      await authService.logout(req.sessionToken);
    }
    res.status(200).json({ success: true, data: { message: 'Logged out successfully.' } });
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt.toISOString(),
      },
    },
  });
}
