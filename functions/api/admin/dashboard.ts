import { requireRole } from '../../_lib/auth';
import { json, requireDb } from '../../_lib/http';
import type { Env } from '../../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const auth = await requireRole(db, context.request, ['admin', 'moderator', 'editor']);
  if (auth instanceof Response) return auth;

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
  ]);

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
    },
  });
};
