import { requireRole } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import { DEFAULT_GLOBAL_QUOTA_BYTES, DEFAULT_MONTHLY_BANDWIDTH_BYTES } from '../../_lib/media';
import { resolveMediaStorage } from '../../_lib/mediaStorage';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator', 'editor']);
  if (auth instanceof Response) return auth;

  const monthKey = `media:bw:${new Date().toISOString().slice(0, 7)}`;
  const [
    usersRow,
    postsPending,
    postsApproved,
    commentsPending,
    commentsApproved,
    reviewsPending,
    reviewsApproved,
    reportsOpen,
    exploreCount,
    lessonsCount,
    dictCount,
    mediaRow,
    bwRow,
  ] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS count FROM users').first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM community_posts WHERE moderation_status = 'pending'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM community_posts WHERE moderation_status = 'approved'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM community_comments WHERE moderation_status = 'pending'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM community_comments WHERE moderation_status = 'approved'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM item_reviews WHERE moderation_status = 'pending'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM item_reviews WHERE moderation_status = 'approved'").first<{ count: number }>(),
    db.prepare("SELECT COUNT(*) AS count FROM content_reports WHERE status = 'open'").first<{ count: number }>(),
    db.prepare('SELECT COUNT(*) AS count FROM cms_explore_items').first<{ count: number }>(),
    db.prepare('SELECT COUNT(*) AS count FROM cms_lessons').first<{ count: number }>(),
    db.prepare('SELECT COUNT(*) AS count FROM cms_dictionary').first<{ count: number }>(),
    db.prepare('SELECT COUNT(*) AS count, COALESCE(SUM(size_bytes), 0) AS bytes FROM media_objects').first<{ count: number; bytes: number }>(),
    db.prepare('SELECT COALESCE(used, 0) AS used FROM usage_quotas WHERE key = ?').bind(monthKey).first<{ used: number }>(),
  ]);

  const storage = resolveMediaStorage(context.env);
  const globalQuotaBytes =
    Number(context.env.MEDIA_GLOBAL_QUOTA_BYTES ?? DEFAULT_GLOBAL_QUOTA_BYTES) || DEFAULT_GLOBAL_QUOTA_BYTES;
  const monthlyBwLimitBytes =
    Number(context.env.MEDIA_MONTHLY_BANDWIDTH_BYTES ?? DEFAULT_MONTHLY_BANDWIDTH_BYTES) ||
    DEFAULT_MONTHLY_BANDWIDTH_BYTES;

  return json({
    ok: true,
    role: auth.user.role,
    stats: {
      users: Number(usersRow?.count ?? 0),
      postsPending: Number(postsPending?.count ?? 0),
      postsApproved: Number(postsApproved?.count ?? 0),
      commentsPending: Number(commentsPending?.count ?? 0),
      commentsApproved: Number(commentsApproved?.count ?? 0),
      reviewsPending: Number(reviewsPending?.count ?? 0),
      reviewsApproved: Number(reviewsApproved?.count ?? 0),
      reportsOpen: Number(reportsOpen?.count ?? 0),
      exploreItems: Number(exploreCount?.count ?? 0),
      lessons: Number(lessonsCount?.count ?? 0),
      dictionaryWords: Number(dictCount?.count ?? 0),
      mediaCount: Number(mediaRow?.count ?? 0),
      mediaBytes: Number(mediaRow?.bytes ?? 0),
      mediaGlobalQuotaBytes: globalQuotaBytes,
      mediaMonthlyBandwidthBytes: Number(bwRow?.used ?? 0),
      mediaMonthlyBandwidthLimitBytes: monthlyBwLimitBytes,
      mediaProvider: storage.name,
      mediaConfigured: storage.isConfigured(),
      mediaUploadsPaused: context.env.MEDIA_UPLOADS_PAUSED === 'true',
      mediaDeliveryPaused: context.env.MEDIA_DELIVERY_PAUSED === 'true',
    },
  });
};
