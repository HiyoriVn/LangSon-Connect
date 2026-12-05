import { buildSessionCookie, createSession, logAudit, toPublicUser } from '../../_lib/auth';
import { hashPassword, sha256Hex } from '../../_lib/crypto';
import { errorResponse, getClientIp, json, parseJsonBody, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { DbUser, Env } from '../../_lib/types';
import {
  normalizePhone,
  normalizeUsername,
  validateDisplayName,
  validatePassword,
} from '../../_lib/validation';

interface RegisterPayload {
  phone?: unknown;
  username?: unknown;
  password?: unknown;
  displayName?: unknown;
}

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const ipHash = await sha256Hex(getClientIp(context.request));
  const rate = await consumeRateLimit(db, `register:ip:${ipHash}`, 10, 15 * 60, 15 * 60);
  if (!rate.allowed) {
    return errorResponse(
      429,
      'RATE_LIMITED',
      `Bạn đã thử đăng ký quá nhiều lần. Vui lòng thử lại sau ${Math.ceil(rate.retryAfter / 60)} phút.`,
      { retryAfter: rate.retryAfter },
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  const parsed = await parseJsonBody<RegisterPayload>(context.request, 16 * 1024);
  if (parsed.error) return parsed.error;
  const body = parsed.data!;

  const phone = normalizePhone(body.phone);
  if (!phone) {
    return errorResponse(
      400,
      'INVALID_PHONE',
      'Số điện thoại không hợp lệ. Vui lòng nhập số di động Việt Nam gồm 10 chữ số (ví dụ: 0912345678).',
    );
  }

  const username = normalizeUsername(body.username);
  if (!username) {
    return errorResponse(
      400,
      'INVALID_USERNAME',
      'Tên đăng nhập dài 3–24 ký tự, chỉ gồm chữ thường không dấu, số và dấu gạch dưới (_), không bắt đầu hoặc kết thúc bằng "_".',
    );
  }

  const passwordError = validatePassword(body.password);
  if (passwordError) {
    return errorResponse(400, 'INVALID_PASSWORD', passwordError);
  }

  const rawDisplayName =
    typeof body.displayName === 'string' && body.displayName.trim() ? body.displayName : username;
  const displayNameCheck = validateDisplayName(rawDisplayName);
  if (displayNameCheck.error || !displayNameCheck.value) {
    return errorResponse(400, 'INVALID_DISPLAY_NAME', displayNameCheck.error ?? 'Tên hiển thị không hợp lệ.');
  }

  const existing = await db
    .prepare('SELECT username, phone FROM users WHERE username = ? OR phone = ? LIMIT 1')
    .bind(username, phone)
    .first<{ username: string; phone: string }>();

  if (existing) {
    if (existing.username === username) {
      return errorResponse(409, 'USERNAME_TAKEN', 'Tên đăng nhập này đã được sử dụng.');
    }
    return errorResponse(409, 'PHONE_TAKEN', 'Số điện thoại này đã được đăng ký.');
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hashPassword(body.password as string);
  const nowIso = new Date().toISOString();

  try {
    await db
      .prepare(
        `INSERT INTO users (id, username, phone, phone_verified, password_hash, role, status, display_name, bio, avatar_url, created_at, updated_at)
         VALUES (?, ?, ?, 0, ?, 'user', 'active', ?, '', NULL, ?, ?)`,
      )
      .bind(userId, username, phone, passwordHash, displayNameCheck.value, nowIso, nowIso)
      .run();
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.includes('UNIQUE')) {
      return errorResponse(409, 'ACCOUNT_EXISTS', 'Tên đăng nhập hoặc số điện thoại đã tồn tại.');
    }
    throw err;
  }

  const created = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(userId)
    .first<DbUser>();

  if (!created) {
    return errorResponse(500, 'USER_CREATE_FAILED', 'Không thể tạo tài khoản. Vui lòng thử lại.');
  }

  const session = await createSession(db, userId, context.request);
  await logAudit(db, userId, 'auth.register', 'user', userId, { username });

  return json(
    {
      ok: true,
      user: toPublicUser(created),
    },
    {
      status: 201,
      headers: {
        'Set-Cookie': buildSessionCookie(session.token, context.request.url),
      },
    },
  );
};
