import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { LangSonAssistant } from './assistant';
import { ROLE_LABELS, UserAvatar, useAuth } from './auth';
import type { UserRole } from './auth';
import { route, security } from './content';
import { useContent } from './contentStore';
import { MediaGallery, MediaUploader } from './media';
import type { MediaItem } from './media';
import { ItemReviews } from './reviews';
import { FriendsPage, MessagesPage } from './social';
import { WeatherWidget } from './weather';

export type CommunityTab = 'feed' | 'assistant' | 'friends' | 'messages' | 'reviews' | 'safety';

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

export function CommunityForumPage({
  params,
  initialTab,
  unreadDm = 0,
}: {
  params?: URLSearchParams;
  initialTab?: CommunityTab;
  unreadDm?: number;
} = {}) {
  const { status, user } = useAuth();
  const { explore } = useContent();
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

  const paramTab = params?.get('tab') as CommunityTab | null;
  const resolvedInitialTab: CommunityTab =
    initialTab ??
    (paramTab && ['feed', 'assistant', 'friends', 'messages', 'reviews', 'safety'].includes(paramTab)
      ? paramTab
      : 'feed');
  const [activeTab, setActiveTab] = useState<CommunityTab>(resolvedInitialTab);
  const [reviewPlaceId, setReviewPlaceId] = useState<string>('');

  useEffect(() => {
    setActiveTab(resolvedInitialTab);
  }, [resolvedInitialTab]);

  const rateablePlaces = [
    ...explore.places.map((p) => ({ ...p, itemType: 'places' as const })),
    ...explore.food.map((p) => ({ ...p, itemType: 'food' as const })),
  ];
  const activeReviewPlace =
    rateablePlaces.find((p) => p.id === reviewPlaceId) ?? rateablePlaces[0] ?? null;
  const featuredFestival = explore.festival[0] ?? null;
  const socialParams = params ?? new URLSearchParams();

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
      <div className="banner-community-bg rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-sm mb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#157A4B] text-white text-xs font-bold mb-2">
              <i className="fa-solid fa-users" aria-hidden="true"></i> HỌC TẬP CỘNG ĐỒNG & AN TOÀN SỐ
            </span>
            <h1 className="font-display text-2xl sm:text-4xl font-black text-slate-800 mb-1.5">
              Kết nối – Chia sẻ – Hỗ trợ
            </h1>
            <p className="text-slate-700 text-xs sm:text-base leading-relaxed m-0">
              Cùng nhau thảo luận học tập, kết bạn, nhắn tin riêng, hỏi đáp Trợ lý AI Xứ Lạng, đánh giá địa điểm và giữ gìn không gian mạng văn minh, an toàn!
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
                <a className="button primary no-underline" href={route('admin')}>
                  <i className="fa-solid fa-shield-halved" aria-hidden="true"></i> Trang quản trị
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {showNotif && user && (
        <section className="body reading notif-panel mb-5">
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

      {/* Mobile horizontal scrollable tab switcher (< lg) */}
      <div
        role="tablist"
        aria-label="Chuyển khu vực Kết nối cộng đồng"
        className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar bg-white p-1.5 rounded-2xl border border-emerald-100 shadow-sm mb-4"
      >
        {(
          [
            { id: 'feed', label: 'Bảng tin', icon: 'fa-solid fa-house-user' },
            { id: 'assistant', label: 'Hỏi đáp AI', icon: 'fa-solid fa-robot' },
            { id: 'friends', label: 'Kết bạn', icon: 'fa-solid fa-user-plus' },
            { id: 'messages', label: 'Nhắn tin', icon: 'fa-solid fa-message', badge: unreadDm },
            { id: 'reviews', label: 'Đánh giá', icon: 'fa-solid fa-star' },
            { id: 'safety', label: 'An toàn số', icon: 'fa-solid fa-shield-heart' },
          ] as Array<{ id: CommunityTab; label: string; icon: string; badge?: number }>
        ).map(t => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`shrink-0 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === t.id ? 'bg-[#157A4B] text-white shadow-sm' : 'text-slate-700 hover:bg-emerald-50'
            }`}
          >
            <i className={t.icon} aria-hidden="true"></i>
            <span>{t.label}</span>
            {t.badge && t.badge > 0 ? (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black leading-none">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Desktop 3-column layout (Left Nav | Center Interactive | Right Info) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cột trái Desktop: Sidebar điều hướng Kết nối cộng đồng */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <nav
            aria-label="Điều hướng Kết nối cộng đồng"
            className="bg-white rounded-3xl p-3 border border-emerald-100 shadow-sm space-y-1.5"
          >
            {(
              [
                { id: 'feed', label: 'Trang cộng đồng', icon: 'fa-solid fa-house-user', color: 'text-[#157A4B]' },
                { id: 'assistant', label: 'Hỏi đáp AI Xứ Lạng', icon: 'fa-solid fa-robot', color: 'text-sky-600' },
                { id: 'friends', label: 'Tìm kiếm & Kết bạn', icon: 'fa-solid fa-user-plus', color: 'text-indigo-600' },
                { id: 'messages', label: 'Tin nhắn riêng', icon: 'fa-solid fa-comments', color: 'text-emerald-600', badge: unreadDm },
                { id: 'reviews', label: 'Đánh giá Địa điểm', icon: 'fa-solid fa-star', color: 'text-amber-500' },
                { id: 'safety', label: 'An toàn số & Du lịch', icon: 'fa-solid fa-shield-halved', color: 'text-teal-600' },
              ] as Array<{ id: CommunityTab; label: string; icon: string; color: string; badge?: number }>
            ).map((navItem) => {
              const active = activeTab === navItem.id;
              return (
                <button
                  key={navItem.id}
                  type="button"
                  onClick={() => setActiveTab(navItem.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl text-sm transition text-left ${
                    active
                      ? 'bg-[#E6F7EE] text-[#0F5C38] font-extrabold shadow-xs border border-emerald-200'
                      : 'text-slate-700 font-semibold hover:bg-emerald-50/70 hover:text-[#157A4B]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <i className={`${navItem.icon} w-5 text-center ${navItem.color}`} aria-hidden="true"></i>
                    <span className="truncate">{navItem.label}</span>
                  </span>
                  {navItem.badge && navItem.badge > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-black">
                      {navItem.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="rounded-3xl p-4 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 text-center">
            <p className="font-display font-bold italic text-[#0F5C38] text-xs sm:text-sm m-0 leading-relaxed">
              “Cùng xây dựng cộng đồng học tập Xứ Lạng văn minh, an toàn và sẻ chia!”
            </p>
          </div>
        </aside>

        {/* Cột giữa: Nội dung tương tác chính */}
        <div className={activeTab === 'feed' ? 'lg:col-span-6 space-y-5 min-w-0' : 'lg:col-span-9 space-y-5 min-w-0'}>
          {activeTab === 'assistant' && <LangSonAssistant />}

          {activeTab === 'friends' && (
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-emerald-100 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-emerald-100">
                <span className="text-xs font-bold text-slate-600">
                  Kết bạn hai chiều giúp kết nối học tập và trò chuyện an toàn.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-xs font-bold transition"
                >
                  <i className="fa-solid fa-comments mr-1.5" aria-hidden="true"></i>Mở Tin nhắn riêng
                </button>
              </div>
              <FriendsPage />
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="bg-white rounded-3xl p-4 sm:p-6 border border-emerald-100 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-emerald-100">
                <span className="text-xs font-bold text-slate-600">
                  Nhắn tin riêng giữa bạn bè đã kết nối • Hỗ trợ chặn & báo cáo vi phạm.
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('friends')}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-xs font-bold transition"
                >
                  <i className="fa-solid fa-user-plus mr-1.5" aria-hidden="true"></i>Quản lý Bạn bè
                </button>
              </div>
              <MessagesPage params={socialParams} />
            </div>
          )}

          {activeTab === 'reviews' && (
            <section className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-black text-slate-800 text-xl m-0">
                    ⭐ Đánh giá Địa điểm & Ẩm thực Xứ Lạng
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 mb-0">
                    Chọn một địa danh hoặc đặc sản bên dưới để xem nhận xét thực tế và gửi đánh giá 1–5 sao.
                  </p>
                </div>
                <a
                  href={route('explore')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-xs font-bold transition no-underline"
                >
                  Khám phá tất cả ↗
                </a>
              </div>

              {rateablePlaces.length > 0 && activeReviewPlace ? (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-slate-700">Chọn địa điểm / món ăn cần đánh giá</span>
                    <select
                      value={activeReviewPlace.id}
                      onChange={(e) => setReviewPlaceId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-[#F8FCF9] text-sm font-semibold text-slate-800 outline-none focus:border-[#157A4B]"
                    >
                      {rateablePlaces.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} {item.area ? `(${item.area})` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <ItemReviews itemType={activeReviewPlace.itemType} itemId={activeReviewPlace.id} />
                </>
              ) : (
                <p className="muted">Đang tải danh sách địa điểm...</p>
              )}
            </section>
          )}

          {activeTab === 'safety' && (
            <div className="space-y-4">
              <section className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-sm space-y-3.5">
                <h2 className="font-display font-extrabold text-slate-800 text-lg flex items-center gap-2 m-0">
                  <i className="fa-solid fa-shield-heart text-[#157A4B]" aria-hidden="true"></i>
                  <span>Cẩm nang An toàn số & Hỗ trợ khẩn cấp</span>
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed pl-4 list-disc m-0">
                  <li>
                    <strong>Đường dây nóng khẩn cấp tại Việt Nam:</strong> Tổng đài sự cố/cứu nạn{' '}
                    <a href="tel:112" className="font-bold text-[#157A4B]">112</a> • Công an{' '}
                    <a href="tel:113" className="font-bold text-[#157A4B]">113</a> • Chữa cháy & cứu hộ{' '}
                    <a href="tel:114" className="font-bold text-[#157A4B]">114</a> • Cấp cứu y tế{' '}
                    <a href="tel:115" className="font-bold text-[#157A4B]">115</a> • Bảo vệ trẻ em{' '}
                    <a href="tel:111" className="font-bold text-[#157A4B]">111</a>.
                  </li>
                  <li>
                    <strong>An toàn khi đi du lịch vùng núi:</strong> Theo dõi thời tiết thực tế trước khi lên Mẫu Sơn, Bắc Sơn hoặc đường đèo; báo lịch trình cho người thân.
                  </li>
                  <li>
                    <strong>Bảo vệ học sinh trên không gian mạng:</strong> Không công khai số điện thoại, địa chỉ nhà, mật khẩu hoặc ảnh nhạy cảm; sử dụng nút <em>Chặn</em> hoặc <em>Báo cáo</em> ngay khi gặp dấu hiệu quấy rối.
                  </li>
                </ul>
              </section>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {security.map((topic) => (
                  <article key={topic.title} className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-2.5">
                    <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0 flex items-center gap-2">
                      <span className="text-xl" aria-hidden="true">{topic.icon}</span>
                      <span>{topic.title}</span>
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-700 pl-4 list-disc m-0">
                      {topic.points.map((pt) => (
                        <li key={pt}>{pt}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'feed' && (
            <>
              {/* Quick Shortcut Cards (giống bố cục mẫu, không dùng số liệu giả) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('assistant')}
                  className="text-left p-3.5 rounded-2xl bg-sky-50/80 hover:bg-sky-100/80 border border-sky-200 transition"
                >
                  <div className="font-display font-extrabold text-sky-900 text-xs sm:text-sm flex items-center gap-1.5">
                    <i className="fa-solid fa-robot text-sky-600" aria-hidden="true"></i> Hỏi đáp AI
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 mb-0">Tra cứu văn hóa, kỹ năng, sinh kế</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className="text-left p-3.5 rounded-2xl bg-emerald-50/80 hover:bg-emerald-100/80 border border-emerald-200 transition"
                >
                  <div className="font-display font-extrabold text-emerald-900 text-xs sm:text-sm flex items-center gap-1.5">
                    <i className="fa-solid fa-user-group text-emerald-600" aria-hidden="true"></i> Kết bạn & Nhắn tin
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 mb-0">Trò chuyện an toàn giữa bạn bè</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className="text-left p-3.5 rounded-2xl bg-amber-50/80 hover:bg-amber-100/80 border border-amber-200 transition"
                >
                  <div className="font-display font-extrabold text-amber-900 text-xs sm:text-sm flex items-center gap-1.5">
                    <i className="fa-solid fa-star text-amber-500" aria-hidden="true"></i> Đánh giá Địa điểm
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 mb-0">Chấm sao & nhận xét thực tế</p>
                </button>
              </div>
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

            </>
          )}
        </div>

        {/* Cột phải Desktop (Thông tin bổ trợ: Chủ đề quan tâm, Thời tiết, Lễ hội Xứ Lạng) */}
        {activeTab === 'feed' && (
          <aside className="lg:col-span-3 space-y-4">
            <section className="bg-white rounded-3xl p-4 border border-emerald-100 shadow-sm space-y-3">
              <h2 className="font-display font-extrabold text-slate-800 text-sm m-0 flex items-center gap-1.5">
                <i className="fa-solid fa-star text-amber-500" aria-hidden="true"></i>
                <span>Chủ đề được quan tâm</span>
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setMineOnly(false);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                    category === 'all' && !mineOnly
                      ? 'bg-[#157A4B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  Tất cả bài viết
                </button>
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setCategory(k);
                      setMineOnly(false);
                      setPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                      category === k && !mineOnly
                        ? 'bg-[#157A4B] text-white'
                        : 'bg-emerald-50 text-[#0F5C38] hover:bg-emerald-100'
                    }`}
                  >
                    #{label}
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-3xl p-4 border border-emerald-100 shadow-sm space-y-3">
              <h2 className="font-display font-extrabold text-slate-800 text-sm m-0 flex items-center gap-1.5">
                <i className="fa-solid fa-cloud-sun text-sky-600" aria-hidden="true"></i>
                <span>Thời tiết TP. Lạng Sơn</span>
              </h2>
              <WeatherWidget variant="compact" />
            </section>

            {featuredFestival && (
              <section className="bg-white rounded-3xl p-4 border border-emerald-100 shadow-sm space-y-2.5">
                <h2 className="font-display font-extrabold text-slate-800 text-sm m-0 flex items-center gap-1.5">
                  <i className="fa-regular fa-calendar text-[#157A4B]" aria-hidden="true"></i>
                  <span>Lễ hội tiêu biểu Xứ Lạng</span>
                </h2>
                <a
                  href={route('explore', { category: 'festival', item: featuredFestival.id })}
                  className="block group no-underline space-y-2"
                >
                  {featuredFestival.image && (
                    <img
                      src={featuredFestival.image}
                      alt={featuredFestival.title}
                      loading="lazy"
                      className="w-full h-32 object-cover rounded-2xl"
                    />
                  )}
                  <div className="font-display font-extrabold text-slate-800 text-xs sm:text-sm group-hover:text-[#157A4B] transition">
                    {featuredFestival.title}
                  </div>
                  <p className="text-[11px] text-slate-600 line-clamp-2 m-0 leading-relaxed">
                    {featuredFestival.summary}
                  </p>
                </a>
              </section>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
