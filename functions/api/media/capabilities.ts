import { json } from '../../_lib/http';
import { resolveMediaStorage } from '../../_lib/mediaStorage';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = ({ env }) => json({
  uploadEnabled: Boolean(env.DB) && env.MEDIA_UPLOADS_PAUSED !== 'true' && resolveMediaStorage(env).isConfigured(),
});
