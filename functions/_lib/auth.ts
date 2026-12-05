import { generateSessionToken, sha256Hex } from './crypto';
import { errorResponse, getClientIp } from './http';
import type { AuthSession, DbUser, PublicUser, UserRole } from './types';

export const SESSION_COOKIE_NAME = 'ls_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function toPublicUser(row: DbUser): PublicUser {
  return {
    id: row.id,
    username: row.username,
    phone: row.phone,
    phoneVerified: row.phone_verified === 1,
    role: row.role,
    status: row.status,
    displayName: row.display_name,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name) cookies[name] = decodeURIComponent(value);
  }
  return cookies;
}

export function buildSessionCookie(token: string, requestUrl: string, maxAgeSeconds = SESSION_TTL_SECONDS): string {
  const isHttps = new URL(requestUrl).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearSessionCookie(requestUrl: string): string {
  const isHttps = new URL(requestUrl).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export async function createSession(
  db: D1Database,
  userId: string,
  request: Request,
): Promise<{ token: string; sessionId: string; expiresAt: string }> {
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const sessionId = crypto.randomUUID();
  const now = new Date();
  const nowIso = now.toISOString();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();
  const ipHash = await sha256Hex(getClientIp(request));
  const userAgent = (request.headers.get('User-Agent') ?? '').slice(0, 255);

  await db
    .prepare(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, last_seen_at, ip_hash, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(sessionId, userId, tokenHash, expiresAt, nowIso, nowIso, ipHash, userAgent)
    .run();

  return { token, sessionId, expiresAt };
}

export async function deleteSessionByRequest(db: D1Database, request: Request): Promise<void> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return;
  const tokenHash = await sha256Hex(token);
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}

export async function getSessionAuth(db: D1Database, request: Request): Promise<AuthSession | null> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const nowIso = new Date().toISOString();

  const row = await db
    .prepare(
      `SELECT
         s.id AS session_id,
         s.expires_at AS session_expires_at,
         u.id, u.username, u.phone, u.phone_verified, u.password_hash,
         u.role, u.status, u.display_name, u.bio, u.avatar_url,
         u.created_at, u.updated_at
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first<DbUser & { session_id: string; session_expires_at: string }>();

  if (!row) return null;

  if (row.session_expires_at <= nowIso) {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(row.session_id).run();
    return null;
  }

  if (row.status !== 'active') {
    return null;
  }

  // Opportunistically update last_seen_at without blocking failure
  await db
    .prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
    .bind(nowIso, row.session_id)
    .run();

  return {
    sessionId: row.session_id,
    dbUser: row,
    user: toPublicUser(row),
  };
}

export async function requireAuth(db: D1Database, request: Request): Promise<AuthSession | Response> {
  const auth = await getSessionAuth(db, request);
  if (!auth) {
    return errorResponse(401, 'UNAUTHORIZED', 'Bạn cần đăng nhập để thực hiện thao tác này.');
  }
  return auth;
}

export async function requireRole(
  db: D1Database,
  request: Request,
  allowedRoles: readonly UserRole[],
): Promise<AuthSession | Response> {
  const auth = await requireAuth(db, request);
  if (auth instanceof Response) return auth;
  if (!allowedRoles.includes(auth.user.role)) {
    return errorResponse(403, 'FORBIDDEN', 'Tài khoản của bạn không có quyền thực hiện thao tác này.');
  }
  return auth;
}

export async function logAudit(
  db: D1Database,
  actorId: string | null,
  action: string,
  targetType?: string,
  targetId?: string,
  meta?: Record<string, unknown>,
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO audit_logs (id, actor_id, action, target_type, target_id, meta, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        actorId,
        action,
        targetType ?? null,
        targetId ?? null,
        meta ? JSON.stringify(meta) : null,
        new Date().toISOString(),
      )
      .run();
  } catch {
    // Non-fatal audit logging failure
  }
}
