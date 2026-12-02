import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'organizer' | 'participant';
}

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

const COOKIE_NAME = 'catraca_session';

function getSecret(): string {
  return process.env.SESSION_SECRET ?? 'catraca-dev-secret-2026';
}

export function signSession(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySession(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionUser;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: Response, user: SessionUser): void {
  res.cookie(COOKIE_NAME, signSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function attachUser(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[COOKIE_NAME];
  if (typeof token === 'string') {
    const user = verifySession(token);
    if (user) {
      req.user = user;
      res.locals.user = user;
    }
  }
  if (!res.locals.user) {
    res.locals.user = null;
  }
  next();
}

export function requireOrganizer(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).redirect('/login');
    return;
  }
  if (req.user.role !== 'organizer') {
    res.status(403).send('Acesso restrito a organizadores.');
    return;
  }
  next();
}

export function requireParticipant(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).redirect('/login');
    return;
  }
  if (req.user.role !== 'participant') {
    res.status(403).send('Acesso restrito a participantes.');
    return;
  }
  next();
}
