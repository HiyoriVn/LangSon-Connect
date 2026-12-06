import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { LangSonAssistant } from './assistant';
import { ROLE_LABELS, UserAvatar, useAuth } from './auth';
import type { UserRole } from './auth';
import { route } from './content';
import { MediaGallery, MediaUploader } from './media';
import type { MediaItem } from './media';
import { WeatherWidget } from './weather';

type PostCategory = 'hoi-dap' | 'trai-nghiem' | 'chia-se' | 'gop-y';

interface Author {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
}

interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category: PostCategory;
  moderationStatus: 'pending' | 'approved' | 'rejected' | 'hidden';
  moderationNote: string | null;
  createdAt: string;
  updatedAt: string;
  author: Author;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  media?: MediaItem[];
}

interface CommunityComment {
  id: string;
  postId: string;
  content: string;
  moderationStatus: 'pending' | 'approved' | 'rejected' | 'hidden';
  createdAt: string;
  author: Author;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

const CATEGORY_LABELS: Record<PostCategory, string> = {
  'hoi-dap': 'Hỏi đáp',
  'trai-nghiem': 'Trải nghiệm',
  'chia-se': 'Chia sẻ',
  'gop-y': 'Góp ý',
};

const MOD_STATUS_LABELS: Record<string, string> = {
  pending: 'Chờ kiểm duyệt',
  approved: 'Đã công bố',
  rejected: 'Chưa được duyệt',
  hidden: 'Đã ẩn',
};

function PostComments({ postId, canComment }: { postId: string; canComment: boolean }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/comments`, {
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setComments(data.comments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ content: content.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi bình luận.' });
      } else {
        setContent('');
        setNotice({
          kind: 'ok',
          text:
            data.comment?.moderationStatus === 'pending'
              ? 'Bình luận đã được gửi và đang chờ kiểm duyệt.'
              : 'Đã đăng bình luận.',
        });
        await loadComments();
      }
    } finally {
      setBusy(false);
    }
  }

  async function removeComment(commentId: string) {
    const res = await fetch(`/api/community/comments/${encodeURIComponent(commentId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) await loadComments();
  }

  async function reportComment(commentId: string) {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ targetType: 'comment', targetId: commentId, reason: 'inappropriate' }),
    });
    const data = await res.json().catch(() => null);
    setNotice({
      kind: res.ok && data?.ok ? 'ok' : 'error',
      text: res.ok && data?.ok ? 'Đã báo cáo bình luận cho kiểm duyệt viên.' : data?.error?.message ?? 'Không thể báo cáo.',
    });
  }

  return (
    <div className="comments-box">
      {loading ? (
        <p className="muted">Đang tải bình luận…</p>
      ) : comments.length === 0 ? (
        <p className="muted">Chưa có bình luận nào.</p>
      ) : (
        <div className="comment-list">
          {comments.map(c => (
            <div key={c.id} className="comment-item">
              <div className="post-meta">
                <UserAvatar user={c.author} size="sm" />
                <strong>{c.author.displayName}</strong>
                <small className="muted">@{c.author.username}</small>
                {c.moderationStatus !== 'approved' && (
                  <span className={`status-pill status-${c.moderationStatus}`}>
                    {MOD_STATUS_LABELS[c.moderationStatus]}
                  </span>
                )}
              </div>
              <p className="pre-wrap">{c.content}</p>
              <div className="post-actions">
                <small className="muted">{new Date(c.createdAt).toLocaleString('vi-VN')}</small>
                {user && (user.id === c.author.id || user.role === 'admin' || user.role === 'moderator') && (
                  <button type="button" className="btn-compact" onClick={() => void removeComment(c.id)}>
                    Xóa
                  </button>
                )}
                {user && user.id !== c.author.id && (
                  <button type="button" className="btn-compact" onClick={() => void reportComment(c.id)}>
                    Báo cáo
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {canComment && user ? (
        <form className="comment-form" onSubmit={submitComment}>
          <input
            type="text"
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Viết bình luận lịch sự, mang tính xây dựng…"
            minLength={2}
            maxLength={1000}
            required
          />
          <button type="submit" disabled={busy}>
            Gửi
          </button>
        </form>
      ) : !user ? (
        <p className="muted">
          <a href={route('account')}>Đăng nhập</a> để bình luận.
        </p>
      ) : null}

      {notice && (
        <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {notice.text}
        </p>
      )}
    </div>
  );
}

export function CommunityForumPage() {
  const { status, user } = useAuth();
  const [category, setCategory] = useState<string>('all');
  const [mineOnly, setMineOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create/Edit post form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('chia-se');
  const [content, setContent] = useState('');
  const [postMedia, setPostMedia] = useState<MediaItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [formNotice, setFormNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Expanded comments & report state
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [actionNotice, setActionNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotif, setShowNotif] = useState(false);
  const [mobileTab, setMobileTab] = useState<'feed' | 'assistant' | 'safety'>('feed');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '10' });
      if (category !== 'all') qs.set('category', category);
      if (mineOnly) qs.set('mine', '1');
      const res = await fetch(`/api/community/posts?${qs.toString()}`, {
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error?.message ?? 'Không thể tải danh sách bài viết cộng đồng.');
      } else {
        setPosts(data.posts ?? []);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } catch {
      setError('Dịch vụ cộng đồng chưa kết nối được trong môi trường hiện tại.');
    } finally {
      setLoading(false);
    }
  }, [page, category, mineOnly]);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const res = await fetch('/api/notifications', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotifications(data.notifications ?? []);
      setUnreadCount(Number(data.unreadCount ?? 0));
    }
  }, [user]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function handleSubmitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormNotice(null);
    try {
      const url = editingId ? `/api/community/posts/${encodeURIComponent(editingId)}` : '/api/community/posts';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          title: title.trim(),
          category: postCategory,
          content: content.trim(),
          ...(editingId ? {} : { mediaIds: postMedia.map(m => m.id) }),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setFormNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể lưu bài viết.' });
      } else {
        const isPending = data.post?.moderationStatus === 'pending';
        setFormNotice({
          kind: 'ok',
          text: isPending
            ? 'Bài viết đã được lưu và đang chờ kiểm duyệt trước khi hiển thị công khai.'
            : editingId
              ? 'Đã cập nhật bài viết.'
              : 'Đã đăng bài viết công khai.',
        });
        setEditingId(null);
        setTitle('');
        setContent('');
        setPostMedia([]);
        setPage(1);
        await loadPosts();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleLike(postId: string) {
    if (!user) {
      setActionNotice({ kind: 'error', text: 'Vui lòng đăng nhập để thích bài viết.' });
      return;
    }
    const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({}),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setPosts(prev =>
        prev.map(p => (p.id === postId ? { ...p, likedByMe: data.liked, likeCount: data.likeCount } : p)),
      );
    }
  }

  async function handleDeletePost(postId: string) {
    const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      setActionNotice({ kind: 'ok', text: 'Đã xóa bài viết.' });
      await loadPosts();
    }
  }

  async function handleReportPost(postId: string) {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        targetType: 'post',
        targetId: postId,
        reason: reportReason,
        details: reportDetails.trim(),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setReportingPostId(null);
      setReportDetails('');
      setActionNotice({ kind: 'ok', text: 'Đã gửi báo cáo vi phạm cho kiểm duyệt viên.' });
    } else {
      setActionNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi báo cáo.' });
    }
  }

  async function markAllNotifRead() {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ all: true }),
    });
    await loadNotifications();
  }

  return (
    <>
      <div className="banner-community-bg rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#157A4B] text-white text-xs font-bold mb-2">
              <i className="fa-solid fa-users" aria-hidden="true"></i> CỘNG ĐỒNG & TRỢ LÝ XỨ LẠNG
            </span>
            <h1 className="font-display text-2xl sm:text-4xl font-black text-slate-800 mb-1.5">
              Kết nối - Chia sẻ - Hỗ trợ
            </h1>
            <p className="text-slate-700 text-sm sm:text-base leading-relaxed m-0">
              Cùng nhau khám phá, trao đổi kinh nghiệm học tập, du lịch và xây dựng cộng đồng văn minh, an toàn cho học sinh tại Lạng Sơn!
            </p>
          </div>
          {user && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowNotif(!showNotif)}
                className="px-4 py-2 rounded-xl bg-white border border-emerald-200 text-[#157A4B] hover:bg-emerald-50 text-xs font-bold shadow-sm transition"
              >
                <i className="fa-regular fa-bell mr-1.5" aria-hidden="true"></i>
                Thông báo {unreadCount > 0 ? `(${unreadCount})` : ''}
              </button>
              {user.role !== 'user' && (
                <a className="button primary" href={route('admin')}>
                  <i className="fa-solid fa-shield-halved" aria-hidden="true"></i> Trang quản trị
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {showNotif && user && (
        <section className="body reading notif-panel">
          <div className="section-heading">
            <h2>Thông báo của bạn</h2>
            {unreadCount > 0 && (
              <button type="button" className="btn-compact" onClick={() => void markAllNotifRead()}>
                Đánh dấu đã đọc tất cả
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="muted">Chưa có thông báo nào.</p>
          ) : (
            <ul className="notif-list">
              {notifications.map(n => (
                <li key={n.id} className={n.isRead ? '' : 'unread'}>
                  <strong>{n.title}</strong>: {n.message}{' '}
                  <small className="muted">({new Date(n.createdAt).toLocaleString('vi-VN')})</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Mobile 3-tab switcher (< lg): Bảng tin | Trợ lý | An toàn */}
      <div
        role="tablist"
        aria-label="Chuyển khu vực cộng đồng"
        className="grid grid-cols-3 lg:hidden gap-1.5 bg-white p-1.5 rounded-2xl border border-emerald-100 shadow-sm mb-4"
      >
        {[
          { id: 'feed' as const, label: 'Bảng tin', icon: 'fa-solid fa-newspaper' },
          { id: 'assistant' as const, label: 'Trợ lý', icon: 'fa-solid fa-robot' },
          { id: 'safety' as const, label: 'An toàn', icon: 'fa-solid fa-shield-heart' },
        ].map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={mobileTab === t.id}
            onClick={() => setMobileTab(t.id)}
            className={`py-2 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mobileTab === t.id ? 'bg-[#157A4B] text-white shadow-sm' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <i className={t.icon} aria-hidden="true"></i>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Desktop 65/35 two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cột chính (Bảng tin, soạn bài, lọc) */}
        <div className={`lg:col-span-7 xl:col-span-8 space-y-5 ${mobileTab === 'feed' ? 'block' : 'hidden lg:block'}`}>
      {status === 'authenticated' && user ? (
        <section className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-4">
          <h2 className="font-display font-extrabold text-slate-800 text-lg m-0">
            <i className="fa-solid fa-pen-to-square text-[#157A4B] mr-2" aria-hidden="true"></i>
            {editingId ? 'Chỉnh sửa bài viết' : 'Chia sẻ bài viết với cộng đồng'}
          </h2>
          <form className="auth-form" onSubmit={handleSubmitPost}>
            <label className="field">
              <span>Chuyên mục</span>
              <select value={postCategory} onChange={e => setPostCategory(e.target.value as PostCategory)}>
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Tiêu đề (5–140 ký tự)</span>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                minLength={5}
                maxLength={140}
                placeholder="Ví dụ: Kinh nghiệm săn mây Mẫu Sơn cuối tuần…"
                required
              />
            </label>
            <label className="field">
              <span>Nội dung (10–3000 ký tự · không chia sẻ số điện thoại hay thông tin nhạy cảm)</span>
              <textarea
                rows={4}
                value={content}
                onChange={e => setContent(e.target.value)}
                minLength={10}
                maxLength={3000}
                required
              />
            </label>
            {!editingId && <MediaUploader items={postMedia} onChange={setPostMedia} />}
            {formNotice && (
              <p className={formNotice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
                {formNotice.text}
              </p>
            )}
            <div className="tabs mb-0">
              <button type="submit" disabled={saving} className="button primary">
                <i className="fa-solid fa-paper-plane" aria-hidden="true"></i>
                <span>{saving ? 'Đang gửi…' : editingId ? 'Lưu chỉnh sửa' : 'Đăng bài'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTitle('');
                    setContent('');
                  }}
                >
                  Hủy chỉnh sửa
                </button>
              )}
            </div>
          </form>
        </section>
      ) : (
        <section className="bg-white rounded-3xl p-5 border border-emerald-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#157A4B] flex items-center justify-center text-xl shrink-0">
              <i className="fa-solid fa-comments" aria-hidden="true"></i>
            </div>
            <div>
              <h2 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0">
                Tham gia chia sẻ cùng cộng đồng Xứ Lạng
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 mb-0 leading-relaxed">
                Bạn có thể đọc miễn phí bài viết đã công bố. Đăng nhập để đăng bài, bình luận và gửi đánh giá.
              </p>
            </div>
          </div>
          <a href={route('account')} className="button primary shrink-0 no-underline">
            <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
            <span>Đăng nhập / Đăng ký</span>
          </a>
        </section>
      )}

      <div className="tabs" role="group" aria-label="Lọc bài viết cộng đồng">
        <button
          type="button"
          aria-pressed={category === 'all' && !mineOnly}
          onClick={() => {
            setCategory('all');
            setMineOnly(false);
            setPage(1);
          }}
        >
          Tất cả
        </button>
        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
          <button
            type="button"
            key={k}
            aria-pressed={category === k && !mineOnly}
            onClick={() => {
              setCategory(k);
              setMineOnly(false);
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
        {user && (
          <button
            type="button"
            aria-pressed={mineOnly}
            onClick={() => {
              setMineOnly(!mineOnly);
              setPage(1);
            }}
          >
            Bài viết của tôi
          </button>
        )}
      </div>

      {actionNotice && (
        <p className={actionNotice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {actionNotice.text}
        </p>
      )}

      {loading ? (
        <p role="status">Đang tải bài viết cộng đồng…</p>
      ) : error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 border border-dashed border-emerald-200 text-center space-y-3" role="status">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#157A4B] flex items-center justify-center text-3xl mx-auto" aria-hidden="true">
            📝
          </div>
          <h3 className="font-display font-extrabold text-slate-800 text-base m-0">
            Chưa có bài viết nào trong chuyên mục này
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto m-0 leading-relaxed">
            Hãy là người đầu tiên chia sẻ kinh nghiệm du lịch Lạng Sơn, mẹo học kỹ năng số hoặc đặt câu hỏi cho cộng đồng!
          </p>
          {!user && (
            <div className="pt-1">
              <a href={route('account')} className="button primary no-underline">
                Đăng nhập để đăng bài đầu tiên
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="result-list">
          {posts.map(post => (
            <article key={post.id} className="body post-card">
              <div className="post-meta">
                <UserAvatar user={post.author} size="sm" />
                <div>
                  <strong>{post.author.displayName}</strong>{' '}
                  <small className="muted">
                    @{post.author.username} · {ROLE_LABELS[post.author.role]}
                  </small>
                </div>
                <span className="role-badge">{CATEGORY_LABELS[post.category]}</span>
                {post.moderationStatus !== 'approved' && (
                  <span className={`status-pill status-${post.moderationStatus}`}>
                    {MOD_STATUS_LABELS[post.moderationStatus]}
                  </span>
                )}
              </div>
              <h2>{post.title}</h2>
              <p className="pre-wrap">{post.content}</p>
              <MediaGallery items={post.media} />
              {post.moderationNote && post.moderationStatus !== 'approved' && (
                <p className="muted">
                  <small>Ghi chú kiểm duyệt: {post.moderationNote}</small>
                </p>
              )}
              <div className="post-actions">
                <small className="muted">{new Date(post.createdAt).toLocaleString('vi-VN')}</small>
                {post.moderationStatus === 'approved' && (
                  <button
                    type="button"
                    className="btn-compact"
                    aria-pressed={post.likedByMe}
                    onClick={() => void handleToggleLike(post.id)}
                  >
                    ♥ Thích ({post.likeCount})
                  </button>
                )}
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => setOpenCommentsId(openCommentsId === post.id ? null : post.id)}
                >
                  💬 Bình luận ({post.commentCount})
                </button>
                {user && (user.id === post.author.id || user.role === 'admin') && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setEditingId(post.id);
                      setTitle(post.title);
                      setPostCategory(post.category);
                      setContent(post.content);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Sửa
                  </button>
                )}
                {user && (user.id === post.author.id || user.role === 'admin' || user.role === 'moderator') && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => void handleDeletePost(post.id)}
                  >
                    Xóa
                  </button>
                )}
                {user && user.id !== post.author.id && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => setReportingPostId(reportingPostId === post.id ? null : post.id)}
                  >
                    Báo cáo
                  </button>
                )}
              </div>

              {reportingPostId === post.id && (
                <div className="inline-report">
                  <select value={reportReason} onChange={e => setReportReason(e.target.value)}>
                    <option value="inappropriate">Nội dung không phù hợp</option>
                    <option value="spam">Spam / quảng cáo</option>
                    <option value="misinformation">Thông tin sai lệch</option>
                    <option value="harassment">Ngôn từ công kích</option>
                    <option value="personal-info">Lộ thông tin cá nhân</option>
                    <option value="other">Lý do khác</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Chi tiết thêm (tùy chọn)"
                    value={reportDetails}
                    onChange={e => setReportDetails(e.target.value)}
                    maxLength={300}
                  />
                  <button type="button" onClick={() => void handleReportPost(post.id)}>
                    Gửi báo cáo
                  </button>
                </div>
              )}

              {openCommentsId === post.id && (
                <PostComments postId={post.id} canComment={post.moderationStatus === 'approved'} />
              )}
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="tabs">
          <button type="button" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>
            ← Trang trước
          </button>
          <span className="muted">
            Trang {page} / {totalPages}
          </span>
          <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            Trang sau →
          </button>
        </div>
      )}

        </div>

        {/* Cột phụ Desktop (Trợ lý Xứ Lạng + Cẩm nang an toàn) / Mobile tab tương ứng */}
        <aside className="lg:col-span-5 xl:col-span-4 space-y-5">
          <div className={mobileTab === 'assistant' ? 'block' : 'hidden lg:block'}>
            <LangSonAssistant />
          </div>

          <section
            className={`bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-3.5 ${
              mobileTab === 'safety' ? 'block' : 'hidden lg:block'
            }`}
            aria-labelledby="safety-handbook-title"
          >
            <h2 id="safety-handbook-title" className="font-display font-extrabold text-slate-800 text-base flex items-center gap-2 m-0">
              <i className="fa-solid fa-shield-heart text-[#157A4B]" aria-hidden="true"></i>
              <span>Cẩm nang An toàn Du lịch & Trực tuyến</span>
            </h2>
            <WeatherWidget />
            <ul className="space-y-2 text-xs text-slate-700 leading-relaxed pl-4 list-disc m-0">
              <li>
                <strong>Khẩn cấp tại Việt Nam</strong>: Công an <strong>113</strong> • Cứu hỏa / Cứu nạn <strong>114</strong> • Cấp cứu <strong>115</strong>.
              </li>
              <li>
                <strong>Di chuyển vùng núi</strong>: Khi lên Mẫu Sơn, Bắc Sơn hoặc đường đèo, hãy theo dõi thời tiết thực tế, mang áo ấm và báo lịch trình cho người thân.
              </li>
              <li>
                <strong>An toàn cho học sinh</strong>: Không chia sẻ số điện thoại, địa chỉ nhà hoặc mật khẩu công khai; dùng nút <em>Báo cáo</em> nếu gặp nội dung không phù hợp.
              </li>
            </ul>
            <div className="pt-2.5 border-t border-slate-100">
              <a
                href={route('digital', { section: 'safety' })}
                className="inline-flex items-center gap-1.5 text-xs text-[#157A4B] hover:text-[#0F5C38] font-bold no-underline hover:underline"
              >
                <span>Xem thêm 4 bài An toàn số</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
