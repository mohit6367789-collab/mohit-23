import type { NextFunction, Request, Response } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateOAuthUser, getUserByUid } from '../db/queries.ts';
import { verifySessionToken } from '../utils/crypto.ts';
import type { UserRow } from '../db/schema.ts';

export interface AuthRequest extends Request {
  authUser?: UserRow;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is empty.' });
    return;
  }

  try {
    // 1. Check server-signed session token (Email & Password / Initial Admin)
    if (token.startsWith('kd.')) {
      const payload = verifySessionToken(token);
      if (!payload) {
        res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
        return;
      }
      const user = await getUserByUid(payload.uid);
      if (!user) {
        res.status(401).json({ error: 'Account no longer exists.' });
        return;
      }
      if (user.status !== 'active') {
        res.status(403).json({ error: 'Account is suspended. Contact an administrator.' });
        return;
      }
      req.authUser = user;
      next();
      return;
    }

    // 2. Verify Firebase ID Token (Google Sign-In)
    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email ?? '';
    const name = decoded.name || (email ? email.split('@')[0] : 'Workspace Member');
    const user = await getOrCreateOAuthUser(decoded.uid, email, name);
    if (user.status !== 'active') {
      res.status(403).json({ error: 'Account is suspended. Contact an administrator.' });
      return;
    }
    req.authUser = user;
    next();
  } catch (error) {
    console.error('Authentication verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  next();
};
