import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users, profiles } from '../db/schema.ts';

export interface AuthUserRecord {
  id: number;
  uid: string;
  email: string;
  role: string;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  dbUser?: AuthUserRecord;
}

const DEFAULT_OWNER_EMAIL = (
  process.env.ADMIN_OWNER_EMAIL || 'sohamvkulkarni05@gmail.com'
).toLowerCase();

export async function syncFirebaseUser(decoded: DecodedIdToken): Promise<AuthUserRecord> {
  const email = (decoded.email || '').toLowerCase();
  const displayName = decoded.name || email.split('@')[0] || 'Cafe Guest';
  const avatarUrl = decoded.picture || '';

  try {
    // Check if any admin exists yet; bootstrap the configured owner or first admin
    const existingAdminRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(eq(users.role, 'admin'));
    const hasAdmin = (existingAdminRows[0]?.count ?? 0) > 0;
    const isOwnerEmail = Boolean(email && email === DEFAULT_OWNER_EMAIL);
    const initialRole = isOwnerEmail || !hasAdmin ? 'admin' : 'customer';

    const upserted = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email: email || `${decoded.uid}@users.local`,
        role: initialRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || `${decoded.uid}@users.local`,
          updatedAt: new Date(),
          ...(isOwnerEmail ? { role: 'admin' } : {}),
        },
      })
      .returning();

    const userRow = upserted[0];

    await db
      .insert(profiles)
      .values({
        userId: userRow.id,
        fullName: displayName,
        avatarUrl,
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: {
          fullName: displayName,
          avatarUrl,
          updatedAt: new Date(),
        },
      });

    return {
      id: userRow.id,
      uid: userRow.uid,
      email: userRow.email,
      role: userRow.role,
    };
  } catch (error) {
    console.error('Failed to synchronize Firebase user to PostgreSQL:', error);
    throw new Error('Authentication synchronization failed.', { cause: error });
  }
}

export async function optionalAuth(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
  } catch {
    // Ignore invalid optional tokens on public routes
  }
  next();
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    req.dbUser = await syncFirebaseUser(decoded);
    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
}

export async function requireAdmin(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({
        error: 'Forbidden: Cafe owner admin privileges are required for this action.',
      });
      return;
    }
    next();
  });
}
