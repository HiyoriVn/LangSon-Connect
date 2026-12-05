import { json } from '../_lib/http';
import type { Env } from '../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const timestamp = new Date().toISOString();
  const envName = context.env.APP_ENV ?? 'unknown';

  if (!context.env.DB) {
    return json(
      {
        ok: false,
        status: 'degraded',
        environment: envName,
        database: 'unconfigured',
        schemaReady: false,
        timestamp,
      },
      { status: 503 },
    );
  }

  try {
    await context.env.DB.prepare('SELECT 1 AS ok').first();
    const tables = await context.env.DB
      .prepare(
        `SELECT name FROM sqlite_master
         WHERE type = 'table' AND name IN ('users', 'sessions', 'auth_rate_limits', 'audit_logs')`,
      )
      .all<{ name: string }>();

    const found = new Set((tables.results ?? []).map(row => row.name));
    const required = ['users', 'sessions', 'auth_rate_limits', 'audit_logs'];
    const missingTables = required.filter(name => !found.has(name));
    const schemaReady = missingTables.length === 0;

    return json(
      {
        ok: schemaReady,
        status: schemaReady ? 'healthy' : 'migration_required',
        environment: envName,
        database: 'connected',
        schemaReady,
        missingTables,
        timestamp,
      },
      { status: schemaReady ? 200 : 503 },
    );
  } catch (err) {
    console.error('[health]', err);
    return json(
      {
        ok: false,
        status: 'unhealthy',
        environment: envName,
        database: 'error',
        schemaReady: false,
        timestamp,
      },
      { status: 503 },
    );
  }
};
