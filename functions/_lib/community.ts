import type { UserRole } from './types';

export const POST_CATEGORIES = ['hoi-dap', 'trai-nghiem', 'chia-se', 'gop-y'] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

export const MODERATION_STATUSES = ['pending', 'approved', 'rejected', 'hidden'] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const REVIEW_ITEM_TYPES = ['places', 'food'] as const;
export type ReviewItemType = (typeof REVIEW_ITEM_TYPES)[number];

export const REPORT_TARGET_TYPES = ['post', 'comment', 'review'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = [
  'spam',
  'inappropriate',
  'misinformation',
  'harassment',
  'personal-info',
  'other',
] as const;

export const EXPLORE_CATEGORIES = ['places', 'food', 'costume', 'festival', 'history'] as const;
export const LESSON_CATEGORIES = ['video', 'ai', 'social', 'safety'] as const;
export const DICT_LANGUAGES = ['Tày', 'Nùng', 'Dao'] as const;

export interface SafeAuthor {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
}

export function isModeratorRole(role: UserRole): boolean {
  return role === 'admin' || role === 'moderator';
}

export function isEditorRole(role: UserRole): boolean {
  return role === 'admin' || role === 'editor';
}

export function initialModerationStatus(role: UserRole): ModerationStatus {
  return isModeratorRole(role) ? 'approved' : 'pending';
}

export function parsePagination(url: URL, defaultLimit = 10, maxLimit = 50) {
  const rawPage = Number(url.searchParams.get('page') ?? '1');
  const rawLimit = Number(url.searchParams.get('limit') ?? String(defaultLimit));
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? Math.min(rawPage, 500) : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  return { page, limit, offset: (page - 1) * limit };
}

export function sanitizeText(
  raw: unknown,
  min: number,
  max: number,
  label: string,
): { value?: string; error?: string } {
  if (typeof raw !== 'string') {
    if (min === 0 && (raw === undefined || raw === null)) return { value: '' };
    return { error: `${label} không hợp lệ.` };
  }
  const value = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (value.length < min) {
    return { error: `${label} cần tối thiểu ${min} ký tự.` };
  }
  if (value.length > max) {
    return { error: `${label} tối đa ${max} ký tự.` };
  }
  return { value };
}

export function validateSlugId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/.test(trimmed) ? trimmed : null;
}

export async function createNotification(
  db: D1Database,
  userId: string,
  type: string,
  title: string,
  message: string,
  link?: string,
): Promise<void> {
  try {
    await db
      .prepare(
        `INSERT INTO notifications (id, user_id, type, title, message, link, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      )
      .bind(crypto.randomUUID(), userId, type, title, message, link ?? null, new Date().toISOString())
      .run();
  } catch {
    // Non-fatal notification write error
  }
}
