import {
  buildClearSessionCookie,
  deleteSessionByRequest,
  getSessionAuth,
  logAudit,
} from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

export const onRequestPost: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  await deleteSessionByRequest(db, context.request);
  if (auth) {
    await logAudit(db, auth.user.id, 'auth.logout', 'user', auth.user.id);
  }

  return json(
    { ok: true },
    {
      status: 200,
      headers: {
        'Set-Cookie': buildClearSessionCookie(context.request.url),
      },
    },
  );
};
