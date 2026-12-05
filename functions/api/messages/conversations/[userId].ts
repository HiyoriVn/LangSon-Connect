import { requireAuth } from '../../../_lib/auth';
import { parsePagination, sanitizeText } from '../../../_lib/community';
import { errorResponse, json, parseJsonBody, requireDb } from '../../../_lib/http';
import { consumeRateLimit } from '../../../_lib/rateLimit';
import { areFriends, isBlockedEitherWay, isMessagingEnabled, makePairKey } from '../../../_lib/social';
import type { Env } from '../../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  if (!isMessagingEnabled(context.env)) {
    return errorResponse(
      403,
      'MESSAGING_DISABLED',
      'Tính năng nhắn tin riêng hiện đang tắt theo mặc định để bảo vệ người dùng nhỏ tuổi.',
    );
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const peerId = typeof context.params.userId === 'string' ? context.params.userId.trim() : '';
  if (!peerId || peerId === auth.user.id) {
    return errorResponse(400, 'INVALID_PEER', 'Mã người nhận không hợp lệ.');
  }

  if (await isBlockedEitherWay(db, auth.user.id, peerId)) {
    return errorResponse(403, 'USER_BLOCKED', 'Không thể truy cập hội thoại do có trạng thái chặn.');
  }

  if (!(await areFriends(db, auth.user.id, peerId))) {
    return errorResponse(403, 'FRIENDS_ONLY', 'Chỉ có thể nhắn tin giữa các tài khoản đã kết bạn hai chiều.');
  }

  const pairKey = makePairKey(auth.user.id, peerId);
  const conv = await db
    .prepare('SELECT id FROM conversations WHERE pair_key = ? LIMIT 1')
    .bind(pairKey)
    .first<{ id: string }>();

  if (!conv) {
    return json({
      ok: true,
      conversationId: null,
      messages: [],
      pagination: { page: 1, limit: 30, total: 0, totalPages: 1 },
    });
  }

  // Mark incoming messages in this conversation as read
  await db
    .prepare('UPDATE direct_messages SET is_read = 1 WHERE conversation_id = ? AND recipient_id = ? AND is_read = 0')
    .bind(conv.id, auth.user.id)
    .run();

  const { page, limit, offset } = parsePagination(new URL(context.request.url), 30, 50);
  const countRow = await db
    .prepare("SELECT COUNT(*) AS total FROM direct_messages WHERE conversation_id = ? AND moderation_status = 'active'")
    .bind(conv.id)
    .first<{ total: number }>();

  const rows = await db
    .prepare(
      `SELECT id, sender_id, recipient_id, content, is_read, created_at
       FROM direct_messages
       WHERE conversation_id = ? AND moderation_status = 'active'
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .bind(conv.id, limit, offset)
    .all<{
      id: string;
      sender_id: string;
      recipient_id: string;
      content: string;
      is_read: number;
      created_at: string;
    }>();

  const total = Number(countRow?.total ?? 0);
  const ordered = [...(rows.results ?? [])].reverse();

  return json({
    ok: true,
    conversationId: conv.id,
    messages: ordered.map(m => ({
      id: m.id,
      senderId: m.sender_id,
      recipientId: m.recipient_id,
      content: m.content,
      isRead: m.is_read === 1,
      createdAt: m.created_at,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
};

export const onRequestPost: PagesFunction<Env> = async context => {
  if (!isMessagingEnabled(context.env)) {
    return errorResponse(
      403,
      'MESSAGING_DISABLED',
      'Tính năng nhắn tin riêng hiện đang tắt theo mặc định để bảo vệ người dùng nhỏ tuổi.',
    );
  }

  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireAuth(db, context.request);
  if (auth instanceof Response) return auth;

  const rate = await consumeRateLimit(db, `dm:send:${auth.user.id}`, 40, 15 * 60, 5 * 60);
  if (!rate.allowed) {
    return errorResponse(429, 'RATE_LIMITED', 'Bạn gửi tin nhắn quá nhanh. Vui lòng thử lại sau.', {
      retryAfter: rate.retryAfter,
    });
  }

  const peerId = typeof context.params.userId === 'string' ? context.params.userId.trim() : '';
  if (!peerId || peerId === auth.user.id) {
    return errorResponse(400, 'INVALID_PEER', 'Mã người nhận không hợp lệ.');
  }

  if (await isBlockedEitherWay(db, auth.user.id, peerId)) {
    return errorResponse(403, 'USER_BLOCKED', 'Không thể gửi tin nhắn do có trạng thái chặn.');
  }

  if (!(await areFriends(db, auth.user.id, peerId))) {
    return errorResponse(403, 'FRIENDS_ONLY', 'Chỉ được phép nhắn tin với tài khoản đã kết bạn hai chiều.');
  }

  const parsed = await parseJsonBody<{ content?: unknown }>(context.request, 4 * 1024);
  if (parsed.error) return parsed.error;

  const check = sanitizeText(parsed.data?.content, 1, 1000, 'Nội dung tin nhắn');
  if (check.error || !check.value) {
    return errorResponse(400, 'INVALID_MESSAGE', check.error ?? 'Nội dung tin nhắn không hợp lệ.');
  }

  const pairKey = makePairKey(auth.user.id, peerId);
  const nowIso = new Date().toISOString();

  let conv = await db
    .prepare('SELECT id FROM conversations WHERE pair_key = ? LIMIT 1')
    .bind(pairKey)
    .first<{ id: string }>();

  const convId = conv?.id ?? crypto.randomUUID();
  if (!conv) {
    const [userA, userB] = auth.user.id < peerId ? [auth.user.id, peerId] : [peerId, auth.user.id];
    await db
      .prepare(
        `INSERT INTO conversations (id, pair_key, user_a, user_b, last_message_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(convId, pairKey, userA, userB, nowIso, nowIso)
      .run();
  } else {
    await db
      .prepare('UPDATE conversations SET last_message_at = ? WHERE id = ?')
      .bind(nowIso, convId)
      .run();
  }

  const msgId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO direct_messages
       (id, conversation_id, sender_id, recipient_id, content, is_read, moderation_status, created_at)
       VALUES (?, ?, ?, ?, ?, 0, 'active', ?)`,
    )
    .bind(msgId, convId, auth.user.id, peerId, check.value, nowIso)
    .run();

  return json(
    {
      ok: true,
      message: {
        id: msgId,
        conversationId: convId,
        senderId: auth.user.id,
        recipientId: peerId,
        content: check.value,
        isRead: false,
        createdAt: nowIso,
      },
    },
    { status: 201 },
  );
};
