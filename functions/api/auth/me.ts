import { getSessionAuth } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await getSessionAuth(db, context.request);
  return json({
    ok: true,
    authenticated: Boolean(auth),
    user: auth ? auth.user : null,
  });
};
