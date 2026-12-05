import {
  buildSessionCookie,
  createSession,
  deleteSessionByRequest,
  logAudit,
  toPublicUser,
} from '../../_lib/auth';
import { sha256Hex, verifyPassword } from '../../_lib/crypto';
import { errorResponse, getClientIp, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit, resetRateLimit } from '../../_lib/rateLimit';
import type { DbUser, Env } from '../../_lib/types';
import { normalizePhone, normalizeUsername } from '../../_lib/validation';

interface LoginPayload {
  identifier?: unknown;
  password?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const ipHash = await sha256Hex(getClientIp(context.request));
  const ipRate = await consumeRateLimit(db, `login:ip:${ipHash}`, 15, 15 * 60, 15 * 60);
  if (!ipRate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Quá nhiều lần đăng nhập từ thiết bị này. Vui lòng thử lại sau ${Math.ceil(ipRate.retryAfter / 60)} phút.`,
      { retryAfter: ipRate.retryAfter },
      { 'Retry-After': String(ipRate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<LoginPayload>(context.request, 8 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  if (typeof body.identifier !== 'string' || !body.identifier.trim() || typeof body.password !== 'string' || !body.password) {
    return errorResponse(400, 'INVALID_CREDENTIALS_INPUT', 'Vui lòng nhập tên đăng nhập hoặc số điện thoại và mật khẩu.');
  }

  const rawId = body.identifier.trim();
  const normalizedPhone = normalizePhone(rawId);
  const normalizedUsername = normalizeUsername(rawId);
  const canonicalId = normalizedPhone ?? normalizedUsername ?? rawId.toLowerCase();
  const idRateKey = `login:id:${await sha256Hex(canonicalId)}`;

  const idRate = await consumeRateLimit(db, idRateKey, 5, 15 * 60, 15 * 60);
  if (!idRate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Tài khoản tạm thời bị giới hạn đăng nhập do thử sai nhiều lần. Vui lòng thử lại sau ${Math.ceil(idRate.retryAfter / 60)} phút.`,
      { retryAfter: idRate.retryAfter },
      { 'Retry-After': String(idRate.retryAfter) },
    );
  }

  let user: DbUser | null = null;
  if (normalizedPhone) {
    user = await db.prepare('SELECT * FROM users WHERE phone = ? LIMIT 1').bind(normalizedPhone).first<DbUser>();
  } else if (normalizedUsername) {
    user = await db.prepare('SELECT * FROM users WHERE username = ? LIMIT 1').bind(normalizedUsername).first<DbUser>();
  }

  if (!user) {
    return errorResponse(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập, số điện thoại hoặc mật khẩu không đúng.');
  }

  const valid = await verifyPassword(body.password, user.password_hash);
  if (!valid) {
    return errorResponse(401, 'INVALID_CREDENTIALS', 'Tên đăng nhập, số điện thoại hoặc mật khẩu không đúng.');
  }

  if (user.status !== 'active') {
    return errorResponse(403, 'ACCOUNT_SUSPENDED', 'Tài khoản này đang tạm khóa. Vui lòng liên hệ quản trị viên.');
  }

  await resetRateLimit(db, idRateKey);
  await deleteSessionByRequest(db, context.request);
  const session = await createSession(db, user.id, context.request);
  await logAudit(db, user.id, 'auth.login', 'user', user.id);

  return json(
    {
      ok: true,
      user: toPublicUser(user),
    },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildSessionCookie(session.token, context.request.url),
      },
    },
  );
};
