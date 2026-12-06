import { getSessionAuth } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import { canUseMessaging, isMessagingEnabled } from '../../_lib/social';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  let enabled = false;
  if (isMessagingEnabled(context.env)) {
    const db = requireDb(context.env);
    if (db instanceof Response) return db;
    const auth = await getSessionAuth(db, context.request);
    enabled = Boolean(auth && await canUseMessaging(db, auth.user.id));
  }

  return json({
    ok: true,
    enabled,
    notice: enabled ? '' : 'Tính năng nhắn tin riêng hiện đang tạm bảo trì. Vui lòng thử lại sau.',
  });
};
