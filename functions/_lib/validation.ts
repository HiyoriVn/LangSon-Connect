const RESERVED_USERNAMES = new Set([
  'system',
  'null',
  'undefined',
  'anonymous',
  'guest',
  'api',
  'auth',
  'profile',
]);

const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9_]{1,22})[a-z0-9]$/;
const VN_PHONE_PATTERN = /^0[35789]\d{8}$/;
const ASSET_AVATAR_PATTERN = /^\/assets\/(?:avatars\/)?[a-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i;
const DATA_AVATAR_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_AVATAR_DATA_LENGTH = 200_000;

export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let cleaned = raw.trim().replace(/[\s().-]+/g, '');
  if (cleaned.startsWith('+84')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('84') && cleaned.length === 11) {
    cleaned = '0' + cleaned.slice(2);
  }
  return VN_PHONE_PATTERN.test(cleaned) ? cleaned : null;
}

export function normalizeUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(normalized)) return null;
  if (normalized.includes('__')) return null;
  if (RESERVED_USERNAMES.has(normalized)) return null;
  return normalized;
}

export function validatePassword(raw: unknown): string | null {
  if (typeof raw !== 'string') return 'Mật khẩu không hợp lệ.';
  if (raw.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.';
  if (raw.length > 128) return 'Mật khẩu tối đa 128 ký tự.';
  if (!/[A-Za-z]/.test(raw) || !/\d/.test(raw)) {
    return 'Mật khẩu cần có cả chữ cái và chữ số.';
  }
  return null;
}

export function validateDisplayName(raw: unknown): { value?: string; error?: string } {
  if (typeof raw !== 'string') return { error: 'Tên hiển thị không hợp lệ.' };
  const value = raw.trim().replace(/\s+/g, ' ');
  if (value.length < 2) return { error: 'Tên hiển thị cần ít nhất 2 ký tự.' };
  if (value.length > 60) return { error: 'Tên hiển thị tối đa 60 ký tự.' };
  if (/[\u0000-\u001F\u007F]/.test(value)) return { error: 'Tên hiển thị chứa ký tự không hợp lệ.' };
  return { value };
}

export function validateBio(raw: unknown): { value?: string; error?: string } {
  if (raw === undefined || raw === null) return { value: '' };
  if (typeof raw !== 'string') return { error: 'Giới thiệu bản thân không hợp lệ.' };
  const value = raw.trim();
  if (value.length > 300) return { error: 'Giới thiệu bản thân tối đa 300 ký tự.' };
  return { value };
}

export function validateAvatarUrl(raw: unknown): { value?: string | null; error?: string } {
  if (raw === undefined) return { value: undefined };
  if (raw === null || raw === '') return { value: null };
  if (typeof raw !== 'string') return { error: 'Ảnh đại diện không hợp lệ.' };
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  if (ASSET_AVATAR_PATTERN.test(trimmed)) return { value: trimmed };
  if (/^\/api\/media\/[0-9a-f-]{36}$/i.test(trimmed)) return { value: trimmed };
  if (DATA_AVATAR_PATTERN.test(trimmed)) {
    if (trimmed.length > MAX_AVATAR_DATA_LENGTH) {
      return { error: 'Ảnh đại diện vượt quá dung lượng cho phép (tối đa ~150 KB).' };
    }
    return { value: trimmed };
  }
  return { error: 'Ảnh đại diện chỉ hỗ trợ ảnh JPG, PNG, WebP tải lên hoặc ảnh có sẵn.' };
}
