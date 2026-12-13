import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { route } from './content';
import { useMediaUploadEnabled } from './media';

export type UserRole = 'user' | 'editor' | 'moderator' | 'admin';

export interface AuthUser {
  id: string;
  username: string;
  phone: string;
  phoneVerified: boolean;
  role: UserRole;
  status: 'active' | 'suspended';
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AuthStateStatus = 'loading' | 'authenticated' | 'guest' | 'unavailable';

interface ApiErrorPayload {
  ok?: false;
  error?: { code?: string; message?: string };
}

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AuthContextValue {
  status: AuthStateStatus;
  user: AuthUser | null;
  refresh: () => Promise<void>;
  login: (identifier: string, password: string) => Promise<AuthResult>;
  register: (input: {
    phone: string;
    username: string;
    password: string;
    displayName: string;
  }) => Promise<AuthResult>;
  logout: () => Promise<AuthResult>;
  updateProfile: (input: {
    displayName?: string;
    bio?: string;
    avatarUrl?: string | null;
  }) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Thành viên',
  editor: 'Biên tập viên',
  moderator: 'Kiểm duyệt viên',
  admin: 'Quản trị viên',
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
): Promise<{ status: number; data: T | null; networkError: boolean }> {
  try {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'same-origin',
    });
    const contentType = response.headers.get('Content-Type') ?? '';
    if (!contentType.includes('application/json')) {
      return { status: response.status, data: null, networkError: false };
    }
    const data = (await response.json()) as T;
    return { status: response.status, data, networkError: false };
  } catch {
    return { status: 0, data: null, networkError: true };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStateStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    const res = await apiRequest<{ ok: boolean; authenticated?: boolean; user?: AuthUser | null }>(
      '/api/auth/me',
    );
    if (res.networkError || !res.data || res.status === 404 || res.status >= 500) {
      setUser(null);
      setStatus('unavailable');
      return;
    }
    if (res.data.ok && res.data.authenticated && res.data.user) {
      setUser(res.data.user);
      setStatus('authenticated');
    } else {
      setUser(null);
      setStatus('guest');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (identifier: string, password: string): Promise<AuthResult> => {
    const res = await apiRequest<{ ok: boolean; user?: AuthUser } & ApiErrorPayload>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      },
    );
    if (res.networkError || !res.data) {
      return { ok: false, message: 'Không thể kết nối máy chủ xác thực.' };
    }
    if (res.status >= 200 && res.status < 300 && res.data.ok && res.data.user) {
      setUser(res.data.user);
      setStatus('authenticated');
      return { ok: true };
    }
    return { ok: false, message: res.data.error?.message ?? 'Đăng nhập không thành công.' };
  }, []);

  const register = useCallback(
    async (input: {
      phone: string;
      username: string;
      password: string;
      displayName: string;
    }): Promise<AuthResult> => {
      const res = await apiRequest<{ ok: boolean; user?: AuthUser } & ApiErrorPayload>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      );
      if (res.networkError || !res.data) {
        return { ok: false, message: 'Không thể kết nối máy chủ xác thực.' };
      }
      if (res.status >= 200 && res.status < 300 && res.data.ok && res.data.user) {
        setUser(res.data.user);
        setStatus('authenticated');
        return { ok: true };
      }
      return { ok: false, message: res.data.error?.message ?? 'Đăng ký không thành công.' };
    },
    [],
  );

  const logout = useCallback(async (): Promise<AuthResult> => {
    const res = await apiRequest<{ ok: boolean } & ApiErrorPayload>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    if (res.networkError) {
      return { ok: false, message: 'Không thể kết nối máy chủ để đăng xuất.' };
    }
    setUser(null);
    setStatus('guest');
    return { ok: true };
  }, []);

  const updateProfile = useCallback(
    async (input: {
      displayName?: string;
      bio?: string;
      avatarUrl?: string | null;
    }): Promise<AuthResult> => {
      const res = await apiRequest<{ ok: boolean; user?: AuthUser } & ApiErrorPayload>(
        '/api/profile',
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      );
      if (res.networkError || !res.data) {
        return { ok: false, message: 'Không thể kết nối máy chủ để lưu hồ sơ.' };
      }
      if (res.status >= 200 && res.status < 300 && res.data.ok && res.data.user) {
        setUser(res.data.user);
        return { ok: true, message: 'Đã cập nhật hồ sơ cá nhân.' };
      }
      return { ok: false, message: res.data.error?.message ?? 'Cập nhật hồ sơ thất bại.' };
    },
    [],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
      const res = await apiRequest<{ ok: boolean; message?: string } & ApiErrorPayload>(
        '/api/profile/password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      );
      if (res.networkError || !res.data) {
        return { ok: false, message: 'Không thể kết nối máy chủ để đổi mật khẩu.' };
      }
      if (res.status >= 200 && res.status < 300 && res.data.ok) {
        return { ok: true, message: res.data.message ?? 'Đã đổi mật khẩu thành công.' };
      }
      return { ok: false, message: res.data.error?.message ?? 'Đổi mật khẩu thất bại.' };
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{ status, user, refresh, login, register, logout, updateProfile, changePassword }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function UserAvatar({
  user,
  size = 'sm',
}: {
  user: Pick<AuthUser, 'displayName' | 'username' | 'avatarUrl'>;
  size?: 'sm' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = (user.displayName || user.username).trim();
  const initials = label
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase() ?? '')
    .join('');

  if (user.avatarUrl && !imgFailed) {
    return (
      <img
        className={`avatar avatar-${size}`}
        src={user.avatarUrl}
        alt={`Ảnh đại diện của ${label}`}
        onError={() => setImgFailed(true)}
      />
    );
  }
  return (
    <span className={`avatar avatar-${size} avatar-fallback`} aria-hidden="true">
      {initials || '?'}
    </span>
  );
}

async function compressAvatarFile(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ảnh gốc tối đa 5 MB.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh này.'));
      el.src = objectUrl;
    });

    const maxSize = 256;
    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    if (dataUrl.length > 195_000) {
      throw new Error('Ảnh sau khi nén vẫn vượt quá 150 KB. Vui lòng chọn ảnh nhỏ hơn.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AccountPage() {
  const { status, user, login, register, logout, updateProfile, changePassword, refresh } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register fields
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // Profile fields
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState<string | null>(null);
  const [profileNotice, setProfileNotice] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordNotice, setPasswordNotice] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setEditDisplayName(user.displayName);
      setEditBio(user.bio);
      setEditAvatar(user.avatarUrl);
    }
  }, [user]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setBusy(true);
    const result = await login(identifier.trim(), loginPassword);
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.message ?? 'Đăng nhập thất bại.' });
    } else {
      setLoginPassword('');
    }
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    if (regPassword !== regConfirm) {
      setNotice({ kind: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    setBusy(true);
    const result = await register({
      phone: phone.trim(),
      username: username.trim().toLowerCase(),
      displayName: displayName.trim() || username.trim().toLowerCase(),
      password: regPassword,
    });
    setBusy(false);
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.message ?? 'Đăng ký thất bại.' });
    } else {
      setRegPassword('');
      setRegConfirm('');
    }
  }

  const mediaUploadEnabled = useMediaUploadEnabled();

  async function handleAvatarSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setProfileNotice(null);
    try {
      const compressedDataUrl = await compressAvatarFile(file);
      // Prefer uploading compressed avatar (<= 150 KB) to Media Storage (Workers KV) when configured
      try {
        const blobRes = mediaUploadEnabled ? await fetch(compressedDataUrl) : null;
        const blob = await blobRes?.blob();
        if (blob && blob.size <= 150 * 1024) {
          const form = new FormData();
          form.append('file', new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
          form.append('purpose', 'avatar');
          const up = await fetch('/api/media/upload', { method: 'POST', credentials: 'same-origin', body: form });
          const upData = await up.json().catch(() => null);
          if (up.ok && upData?.ok && upData.media?.url) {
            setEditAvatar(String(upData.media.url));
            setProfileNotice({ kind: 'ok', text: 'Đã tải ảnh đại diện lên kho lưu trữ. Nhấn “Lưu hồ sơ” để áp dụng.' });
            return;
          }
        }
      } catch {
        // Fallback to compact <= 150 KB thumbnail if external media storage is not configured
      }
      setEditAvatar(compressedDataUrl);
      setProfileNotice({ kind: 'ok', text: 'Đã chọn ảnh đại diện mới. Nhấn “Lưu hồ sơ” để áp dụng.' });
    } catch (err) {
      setProfileNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Không thể xử lý ảnh.',
      });
    }
  }

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileNotice(null);
    setBusy(true);
    const result = await updateProfile({
      displayName: editDisplayName.trim(),
      bio: editBio.trim(),
      avatarUrl: editAvatar,
    });
    setBusy(false);
    setProfileNotice({
      kind: result.ok ? 'ok' : 'error',
      text: result.message ?? (result.ok ? 'Đã lưu hồ sơ.' : 'Không thể lưu hồ sơ.'),
    });
  }

  async function handlePasswordSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordNotice(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordNotice({ kind: 'error', text: 'Mật khẩu mới xác nhận không khớp.' });
      return;
    }
    setBusy(true);
    const result = await changePassword(currentPassword, newPassword);
    setBusy(false);
    if (result.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
    setPasswordNotice({
      kind: result.ok ? 'ok' : 'error',
      text: result.message ?? (result.ok ? 'Đã đổi mật khẩu.' : 'Không thể đổi mật khẩu.'),
    });
  }

  if (status === 'loading') {
    return (
      <>
        <h1>Tài khoản</h1>
        <p role="status">Đang kiểm tra phiên đăng nhập…</p>
      </>
    );
  }

  if (status === 'unavailable') {
    return (
      <>
        <h1>Tài khoản</h1>
        <section className="placeholder reading">
          <h2>Dịch vụ tài khoản chưa sẵn sàng</h2>
          <p>
            Hệ thống tài khoản hiện đang tạm gián đoạn kết nối. Bạn vẫn có thể xem toàn bộ nội dung công khai trên X-LEARN.
          </p>
          <div className="tabs">
            <button type="button" onClick={() => void refresh()}>
              Thử kết nối lại
            </button>
            <a className="button" href={route('home')}>
              Về trang chủ
            </a>
          </div>
        </section>
      </>
    );
  }

  if (status === 'authenticated' && user) {
    return (
      <>
        <h1>Hồ sơ tài khoản</h1>
        <div className="account-grid">
          <section className="body profile-summary">
            <div className="profile-head">
              <UserAvatar user={{ ...user, avatarUrl: editAvatar }} size="lg" />
              <div>
                <h2>{user.displayName}</h2>
                <p className="muted">
                  @{user.username} · <span className="role-badge">{ROLE_LABELS[user.role]}</span>
                </p>
                <p className="muted">
                  SĐT: {user.phone}{' '}
                  <small>({user.phoneVerified ? 'Đã xác minh' : 'Chưa xác minh'})</small>
                </p>
              </div>
            </div>
            <div className="tabs">
              <a className="button" href={route('community')}>
                Tới Cộng đồng
              </a>
              {user.role !== 'user' && (
                <a className="button primary" href={route('admin')}>
                  Trang quản trị
                </a>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await logout();
                  setBusy(false);
                }}
              >
                Đăng xuất
              </button>
            </div>
          </section>

          <section className="body">
            <h2>Cập nhật hồ sơ & ảnh đại diện</h2>
            <form className="auth-form" onSubmit={handleProfileSave}>
              <label className="field">
                <span>Tên hiển thị</span>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={e => setEditDisplayName(e.target.value)}
                  minLength={2}
                  maxLength={60}
                  required
                />
              </label>
              <label className="field">
                <span>Giới thiệu ngắn</span>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={e => setEditBio(e.target.value)}
                  maxLength={300}
                  placeholder="Đôi nét về bạn hoặc nơi bạn yêu thích ở Lạng Sơn…"
                />
              </label>
              <div className="field">
                <span>Ảnh đại diện (Chọn mẫu Việt Nam hoặc tải ảnh JPG, PNG, WebP)</span>
                <div className="grid grid-cols-6 gap-2 my-1">
                  {[
                    { src: '/assets/avatars/non-la.jpg', label: 'Nón lá' },
                    { src: '/assets/avatars/ao-dai-xanh.jpg', label: 'Áo dài xanh' },
                    { src: '/assets/avatars/ao-dai-do.jpg', label: 'Áo dài đỏ' },
                    { src: '/assets/avatars/ao-dai-hong.jpg', label: 'Áo dài hồng' },
                    { src: '/assets/avatars/ao-dai-sen.jpg', label: 'Áo dài sen' },
                    { src: '/assets/avatars/co-viet-nam.jpg', label: 'Cờ Việt Nam' },
                  ].map(preset => (
                    <button
                      key={preset.src}
                      type="button"
                      title={preset.label}
                      onClick={() => setEditAvatar(preset.src)}
                      className={`p-1 rounded-full border-2 transition bg-white ${
                        editAvatar === preset.src
                          ? 'border-[#157A4B] ring-2 ring-emerald-200 scale-105'
                          : 'border-emerald-100 hover:border-emerald-400'
                      }`}
                    >
                      <img src={preset.src} alt={preset.label} className="w-11 h-11 rounded-full object-cover mx-auto" />
                    </button>
                  ))}
                </div>
                <div className="tabs">
                  <label className="button">
                    <i className="fa-solid fa-upload" aria-hidden="true"></i> Chọn ảnh từ máy
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={handleAvatarSelect}
                    />
                  </label>
                  {editAvatar && (
                    <button type="button" onClick={() => setEditAvatar(null)}>
                      Xóa ảnh đại diện
                    </button>
                  )}
                </div>
              </div>
              {profileNotice && (
                <p
                  className={profileNotice.kind === 'error' ? 'form-error' : 'form-ok'}
                  role={profileNotice.kind === 'error' ? 'alert' : 'status'}
                >
                  {profileNotice.text}
                </p>
              )}
              <button type="submit" disabled={busy}>
                Lưu hồ sơ
              </button>
            </form>
          </section>

          <section className="body">
            <h2>Đổi mật khẩu</h2>
            <form className="auth-form" onSubmit={handlePasswordSave}>
              <label className="field">
                <span>Mật khẩu hiện tại</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Mật khẩu mới (ít nhất 8 ký tự, có chữ và số)</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>
              <label className="field">
                <span>Xác nhận mật khẩu mới</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={e => setConfirmNewPassword(e.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>
              {passwordNotice && (
                <p
                  className={passwordNotice.kind === 'error' ? 'form-error' : 'form-ok'}
                  role={passwordNotice.kind === 'error' ? 'alert' : 'status'}
                >
                  {passwordNotice.text}
                </p>
              )}
              <button type="submit" disabled={busy}>
                Cập nhật mật khẩu
              </button>
            </form>
          </section>
        </div>
      </>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl shadow-xl border border-emerald-100 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Mobile Compact Brand Header (< lg) — giúp form xuất hiện ngay viewport đầu tiên */}
        <div className="lg:hidden bg-gradient-to-r from-[#0F5C38] to-[#157A4B] text-white px-5 py-4 flex items-center gap-3.5">
          <div className="bg-white rounded-2xl p-1.5 shadow shrink-0">
            <img
              src="/assets/brand/xlearn-logo.png"
              alt="Logo X-LEARN"
              className="w-11 h-11 object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-amber-200 uppercase tracking-wide truncate">
              Cuộc thi Lạng Sơn Học tập suốt đời
            </div>
            <h1 className="font-display text-base font-black text-white m-0 leading-snug">
              Chào mừng đến với X-LEARN
            </h1>
          </div>
        </div>

        {/* Cột trái Desktop (lg+) & phần giới thiệu chi tiết đặt dưới form trên mobile */}
        <div className="order-2 lg:order-1 lg:col-span-5 bg-gradient-to-br from-[#0F5C38] via-[#157A4B] to-[#1D976C] text-white p-5 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none"></div>
          <div className="absolute -left-10 top-10 w-32 h-32 rounded-full bg-amber-300/15 blur-xl pointer-events-none"></div>
          <div className="relative z-10 hidden lg:block">
            <div className="bg-white rounded-3xl p-3 inline-flex items-center justify-center shadow-lg mb-4">
              <img
                src="/assets/brand/xlearn-logo.png"
                alt="Logo X-LEARN"
                className="w-24 h-24 object-contain"
              />
            </div>
            <div className="mb-2.5">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-semibold">
                Cuộc thi Lạng Sơn Học tập suốt đời
              </span>
            </div>
            <h1 className="font-display text-2xl xl:text-3xl font-black leading-snug mb-2.5 text-white">
              Chào mừng đến với không gian số Xứ Lạng!
            </h1>
            <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed mb-4">
              Khách chưa đăng nhập vẫn xem được toàn bộ bài học, địa danh và từ điển. Đăng nhập để lưu hồ sơ, đánh giá địa điểm và tham gia cộng đồng.
            </p>
          </div>
          <div className="relative z-10 space-y-2.5 text-xs text-emerald-100 bg-white/10 p-4 rounded-2xl border border-white/15">
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-shield-halved text-amber-300 shrink-0" aria-hidden="true"></i>
              <span>Thông tin đăng nhập được bảo vệ an toàn</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-star text-amber-300 shrink-0" aria-hidden="true"></i>
              <span>Đánh giá 1–5 sao địa danh, ẩm thực và đăng bài cộng đồng</span>
            </div>
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-user-check text-amber-300 shrink-0" aria-hidden="true"></i>
              <span>Hồ sơ cá nhân kèm 6 ảnh đại diện truyền thống Việt Nam</span>
            </div>
          </div>
        </div>

        {/* Cột phải Desktop / Xuất hiện đầu tiên ngay dưới thanh logo trên Mobile */}
        <div className="order-1 lg:order-2 lg:col-span-7 p-5 sm:p-7">
          <div className="flex bg-emerald-50 p-1 rounded-2xl mb-5 border border-emerald-100" role="tablist" aria-label="Chế độ tài khoản">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setNotice(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                mode === 'login' ? 'bg-[#157A4B] text-white shadow' : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              <i className="fa-solid fa-right-to-bracket mr-1.5" aria-hidden="true"></i>Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setNotice(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${
                mode === 'register' ? 'bg-[#157A4B] text-white shadow' : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              <i className="fa-solid fa-user-plus mr-1.5" aria-hidden="true"></i>Đăng ký mới
            </button>
          </div>

          {mode === 'login' ? (
            <form className="auth-form" onSubmit={handleLogin}>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-800 m-0">Đăng nhập tài khoản</h2>
              <label className="field">
                <span>Tên đăng nhập hoặc số điện thoại</span>
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="ví dụ: minh_langson hoặc 0912345678"
                  required
                />
              </label>
              <label className="field">
                <span>Mật khẩu</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    required
                    style={{ paddingRight: '2.75rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-500 hover:text-[#157A4B] flex items-center justify-center bg-transparent border-0"
                  >
                    <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`} aria-hidden="true"></i>
                  </button>
                </div>
              </label>
              {notice && (
                <p className={notice.kind === 'error' ? 'form-error' : 'form-success'} role="alert">
                  {notice.text}
                </p>
              )}
              <button type="submit" disabled={busy} className="button primary w-full py-3">
                <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
                <span>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</span>
              </button>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleRegister}>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-800 m-0">Đăng ký bằng số điện thoại</h2>
              <label className="field">
                <span>Số điện thoại (di động Việt Nam)</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="0912345678"
                  required
                />
              </label>
              <label className="field">
                <span>Tên đăng nhập duy nhất (3–24 ký tự, chữ thường, số, _)</span>
                <input
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="minh_langson"
                  minLength={3}
                  maxLength={24}
                  required
                />
              </label>
              <label className="field">
                <span>Tên hiển thị</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Nguyễn Minh"
                  minLength={2}
                  maxLength={60}
                />
              </label>
              <label className="field">
                <span>Mật khẩu (tối thiểu 8 ký tự, gồm chữ cái và chữ số)</span>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    minLength={8}
                    maxLength={128}
                    required
                    style={{ paddingRight: '2.75rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-slate-500 hover:text-[#157A4B] flex items-center justify-center bg-transparent border-0"
                  >
                    <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`} aria-hidden="true"></i>
                  </button>
                </div>
              </label>
              <label className="field">
                <span>Xác nhận mật khẩu</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={regConfirm}
                  onChange={e => setRegConfirm(e.target.value)}
                  minLength={8}
                  maxLength={128}
                  required
                />
              </label>
              {notice && (
                <p className={notice.kind === 'error' ? 'form-error' : 'form-success'} role="alert">
                  {notice.text}
                </p>
              )}
              <button type="submit" disabled={busy} className="button primary w-full py-3">
                <i className="fa-solid fa-rocket" aria-hidden="true"></i>
                <span>{busy ? 'Đang tạo tài khoản…' : 'Hoàn tất Đăng ký'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function CommunityPage() {
  const { status, user } = useAuth();

  return (
    <>
      <h1>Trợ lý AI & Cộng đồng</h1>
      <div className="account-grid">
        <section className="placeholder">
          <h2>Tài khoản & Tương tác cộng đồng</h2>
          {status === 'authenticated' && user ? (
            <>
              <div className="profile-head">
                <UserAvatar user={user} size="sm" />
                <div>
                  <strong>{user.displayName}</strong>{' '}
                  <span className="role-badge">{ROLE_LABELS[user.role]}</span>
                  <p className="muted">Đã đăng nhập với @{user.username}.</p>
                </div>
              </div>
              <p>
                Tài khoản của bạn đã sẵn sàng cho các tính năng diễn đàn, bình luận, đánh giá công
                khai 1–5 sao và báo cáo nội dung đang được tích hợp ở giai đoạn tiếp theo.
              </p>
              <div className="tabs">
                <a className="button" href={route('account')}>
                  Quản lý hồ sơ
                </a>
                <a className="button" href={route('explore')}>
                  Khám phá Lạng Sơn
                </a>
              </div>
            </>
          ) : status === 'unavailable' ? (
            <>
              <p>
                Hệ thống tài khoản và cơ sở dữ liệu chưa được kết nối trong bản xem tĩnh này. Bạn
                vẫn có thể xem toàn bộ nội dung công khai.
              </p>
              <a className="button" href={route('search')}>
                Tìm trong tài liệu hiện có →
              </a>
            </>
          ) : (
            <>
              <p>
                Khách chưa đăng nhập có thể xem tự do toàn bộ bài học, địa danh và từ điển. Khi đăng
                bài, bình luận hoặc gửi đánh giá công khai, hệ thống yêu cầu đăng nhập tài khoản.
              </p>
              <div className="tabs">
                <a className="button primary" href={route('account')}>
                  Đăng nhập / Đăng ký
                </a>
                <a className="button" href={route('search')}>
                  Tìm trong tài liệu hiện có →
                </a>
              </div>
            </>
          )}
        </section>

        <section className="placeholder">
          <h2>Trợ lý AI & Kiểm duyệt</h2>
          <p>
            Trợ lý AI hỏi đáp về học tập, văn hóa và du lịch Lạng Sơn sẽ kết nối qua máy chủ để bảo
            vệ khóa API và kiểm soát giới hạn sử dụng. Tính năng cộng đồng cho người dùng nhỏ tuổi
            sẽ đi kèm cơ chế báo cáo nội dung và kiểm duyệt.
          </p>
        </section>
      </div>
    </>
  );
}
