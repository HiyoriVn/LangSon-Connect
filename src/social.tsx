import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ROLE_LABELS, UserAvatar, useAuth } from './auth';
import type { UserRole } from './auth';
import { route } from './content';

interface SocialUser {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role?: UserRole;
  requestId?: string;
  relationship?: 'friend' | 'incoming' | 'outgoing' | 'none';
}

interface ConversationSummary {
  id: string;
  lastMessageAt: string;
  lastMessage: string;
  unreadCount: number;
  peer: SocialUser;
}

interface DirectMessage {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export function FriendsPage() {
  const { status, user } = useAuth();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SocialUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [friends, setFriends] = useState<SocialUser[]>([]);
  const [incoming, setIncoming] = useState<SocialUser[]>([]);
  const [outgoing, setOutgoing] = useState<SocialUser[]>([]);
  const [blocked, setBlocked] = useState<SocialUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const loadFriends = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/friends', { credentials: 'same-origin' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setFriends(data.friends ?? []);
        setIncoming(data.incomingRequests ?? []);
        setOutgoing(data.outgoingRequests ?? []);
        setBlocked(data.blockedUsers ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadFriends();
  }, [loadFriends]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/friends/search?q=${encodeURIComponent(query.trim())}`, {
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể tìm kiếm người dùng.' });
        setSearchResults([]);
      } else {
        setSearchResults(data.users ?? []);
        if ((data.users ?? []).length === 0) {
          setNotice({ kind: 'ok', text: 'Không tìm thấy tài khoản phù hợp.' });
        }
      }
    } finally {
      setSearching(false);
    }
  }

  async function sendRequest(userId: string) {
    setNotice(null);
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ userId }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: 'Đã gửi lời mời kết bạn.' });
      setSearchResults(prev => prev.map(u => (u.userId === userId ? { ...u, relationship: 'outgoing' } : u)));
      await loadFriends();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi lời mời.' });
    }
  }

  async function respond(requestId: string, action: 'accept' | 'reject' | 'cancel') {
    setNotice(null);
    const res = await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ requestId, action }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({
        kind: 'ok',
        text: action === 'accept' ? 'Đã chấp nhận kết bạn.' : action === 'reject' ? 'Đã từ chối lời mời.' : 'Đã hủy lời mời.',
      });
      await loadFriends();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Thao tác thất bại.' });
    }
  }

  async function unfriend(userId: string) {
    await fetch(`/api/friends/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    setNotice({ kind: 'ok', text: 'Đã hủy kết bạn.' });
    await loadFriends();
  }

  async function blockUser(userId: string) {
    await fetch('/api/friends/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ userId }),
    });
    setNotice({ kind: 'ok', text: 'Đã chặn người dùng này.' });
    setSearchResults(prev => prev.filter(u => u.userId !== userId));
    await loadFriends();
  }

  async function unblockUser(userId: string) {
    await fetch(`/api/friends/block?userId=${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    setNotice({ kind: 'ok', text: 'Đã bỏ chặn người dùng.' });
    await loadFriends();
  }

  if (status === 'loading') return <p role="status">Đang kiểm tra tài khoản…</p>;
  if (!user) {
    return (
      <div className="space-y-6">
        <section className="bg-gradient-to-br from-[#0F5C38] via-[#157A4B] to-[#1B8A7A] rounded-3xl p-6 sm:p-9 text-white shadow-lg relative overflow-hidden">
          <div className="absolute -right-12 -bottom-12 w-48 h-48 rounded-full bg-white/10 blur-xl pointer-events-none"></div>
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
                <i className="fa-solid fa-user-group" aria-hidden="true"></i> KẾT NỐI HỌC TẬP & CỘNG ĐỒNG
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-black text-white m-0">
                Kết nối bạn bè Xứ Lạng
              </h1>
              <p className="text-emerald-50 text-sm sm:text-base leading-relaxed m-0">
                Tìm kiếm bạn bè cùng sở thích học kỹ năng số, khám phá văn hóa – du lịch Lạng Sơn và học tiếng Tày – Nùng – Dao trong một không gian an toàn, tôn trọng quyền riêng tư.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={route('account')}
                  className="px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-white font-bold text-sm shadow transition inline-flex items-center gap-2 no-underline"
                >
                  <i className="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
                  <span>Đăng nhập ngay</span>
                </a>
                <a
                  href={route('account')}
                  className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-sm transition inline-flex items-center gap-2 no-underline"
                >
                  <i className="fa-solid fa-user-plus" aria-hidden="true"></i>
                  <span>Đăng ký tài khoản miễn phí</span>
                </a>
              </div>
            </div>

            {/* Minh họa vector nhẹ cân bằng bố cục desktop (ẩn trên mobile) */}
            <div className="hidden lg:flex lg:col-span-5 justify-end" aria-hidden="true">
              <svg viewBox="0 0 340 210" className="w-full max-w-[330px] h-auto drop-shadow-md">
                <rect x="8" y="8" width="324" height="194" rx="24" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.5"/>
                {/* Núi Xứ Lạng cách điệu */}
                <path d="M26 176 L92 108 L142 152 L205 88 L272 152 L314 126 L314 176 Z" fill="rgba(255,255,255,0.14)"/>
                <path d="M26 176 L112 126 L186 164 L252 114 L314 176 Z" fill="rgba(255,255,255,0.20)"/>
                {/* Đường kết nối giữa 3 nút thành viên */}
                <path d="M88 78 Q170 36 252 78" fill="none" stroke="#FDE68A" strokeWidth="2.5" strokeDasharray="6 5"/>
                <path d="M88 78 Q170 132 252 78" fill="none" stroke="#A7F3D0" strokeWidth="2" strokeDasharray="4 4"/>
                {/* Nút học sinh trái */}
                <circle cx="88" cy="78" r="26" fill="#FFFFFF"/>
                <circle cx="88" cy="71" r="9" fill="#157A4B"/>
                <path d="M72 93c2-8 10-12 16-12s14 4 16 12" fill="#157A4B"/>
                {/* Nút trung tâm: Học tập & Văn hóa */}
                <circle cx="170" cy="56" r="22" fill="#F59E0B"/>
                <text x="170" y="63" textAnchor="middle" fontSize="20">🎓</text>
                {/* Nút học sinh phải */}
                <circle cx="252" cy="78" r="26" fill="#FFFFFF"/>
                <circle cx="252" cy="71" r="9" fill="#0F4C81"/>
                <path d="M236 93c2-8 10-12 16-12s14 4 16 12" fill="#0F4C81"/>
                {/* Nhãn nhỏ phía dưới */}
                <rect x="86" y="144" width="168" height="28" rx="14" fill="rgba(15,92,56,0.75)" stroke="rgba(255,255,255,0.25)"/>
                <text x="170" y="162" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" fontFamily="sans-serif">Học tập • Văn hóa • An toàn</text>
              </svg>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Lợi ích kết nối">
          <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F0FF] text-blue-600 flex items-center justify-center text-xl">
              <i className="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            </div>
            <h2 className="font-display font-extrabold text-slate-800 text-base m-0">Tìm bạn theo tên định danh</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
              Tìm kiếm bằng tên đăng nhập hoặc tên hiển thị. Không cho phép tra cứu bằng số điện thoại để bảo vệ quyền riêng tư học sinh.
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F6EF] text-[#157A4B] flex items-center justify-center text-xl">
              <i className="fa-solid fa-handshake" aria-hidden="true"></i>
            </div>
            <h2 className="font-display font-extrabold text-slate-800 text-base m-0">Đồng hành học tập & khám phá</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
              Gửi và chấp nhận lời mời kết bạn, theo dõi các chia sẻ hữu ích về kỹ năng số, ẩm thực và danh thắng Lạng Sơn.
            </p>
          </div>
          <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-amber-600 flex items-center justify-center text-xl">
              <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
            </div>
            <h2 className="font-display font-extrabold text-slate-800 text-base m-0">Chủ động chặn & bảo vệ an toàn</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
              Dễ dàng hủy kết bạn, chặn tài khoản làm phiền hoặc báo cáo vi phạm. Tính năng nhắn tin trực tiếp chỉ mở khi có quy trình an toàn phù hợp.
            </p>
          </div>
        </section>
      </div>
    );
  }

  return (
    <>
      <div className="section-heading">
        <div>
          <h1>Bạn bè & Kết nối</h1>
          <p className="muted">
            Tìm theo username hoặc tên hiển thị (không hỗ trợ tìm bằng số điện thoại để bảo vệ quyền riêng tư).
          </p>
        </div>
        <a className="button" href={route('messages')}>
          Mở Tin nhắn →
        </a>
      </div>

      {notice && (
        <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {notice.text}
        </p>
      )}

      <div className="account-grid">
        <section className="body">
          <h2>Tìm bạn bè</h2>
          <form className="comment-form" onSubmit={handleSearch}>
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Nhập username hoặc tên hiển thị…"
              minLength={2}
              maxLength={50}
              required
            />
            <button type="submit" disabled={searching}>
              {searching ? 'Đang tìm…' : 'Tìm'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div style={{ marginTop: '.75rem' }}>
              {searchResults.map(u => (
                <div key={u.userId} className="admin-row">
                  <div className="post-meta">
                    <UserAvatar user={u} size="sm" />
                    <div>
                      <strong>{u.displayName}</strong>{' '}
                      <small className="muted">
                        @{u.username} {u.role ? `· ${ROLE_LABELS[u.role]}` : ''}
                      </small>
                    </div>
                  </div>
                  <div className="tabs" style={{ margin: 0 }}>
                    {u.relationship === 'none' && (
                      <button type="button" className="btn-compact" onClick={() => void sendRequest(u.userId)}>
                        Kết bạn
                      </button>
                    )}
                    {u.relationship === 'outgoing' && <span className="status-pill status-pending">Đã gửi lời mời</span>}
                    {u.relationship === 'incoming' && <span className="status-pill status-pending">Đang chờ bạn duyệt</span>}
                    {u.relationship === 'friend' && <span className="role-badge">Bạn bè</span>}
                    <button type="button" className="btn-compact" onClick={() => void blockUser(u.userId)}>
                      Chặn
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="body">
          <h2>Lời mời kết bạn đến ({incoming.length})</h2>
          {loading ? (
            <p className="muted">Đang tải…</p>
          ) : incoming.length === 0 ? (
            <p className="muted">Không có lời mời kết bạn nào.</p>
          ) : (
            incoming.map(u => (
              <div key={u.userId} className="admin-row">
                <div className="post-meta">
                  <UserAvatar user={u} size="sm" />
                  <div>
                    <strong>{u.displayName}</strong> <small className="muted">@{u.username}</small>
                  </div>
                </div>
                <div className="tabs" style={{ margin: 0 }}>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => u.requestId && void respond(u.requestId, 'accept')}
                  >
                    Chấp nhận
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => u.requestId && void respond(u.requestId, 'reject')}
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="body">
          <h2>Danh sách bạn bè ({friends.length})</h2>
          {loading ? (
            <p className="muted">Đang tải…</p>
          ) : friends.length === 0 ? (
            <p className="muted">Bạn chưa kết bạn với tài khoản nào.</p>
          ) : (
            friends.map(u => (
              <div key={u.userId} className="admin-row">
                <div className="post-meta">
                  <UserAvatar user={u} size="sm" />
                  <div>
                    <strong>{u.displayName}</strong> <small className="muted">@{u.username}</small>
                  </div>
                </div>
                <div className="tabs" style={{ margin: 0 }}>
                  <a className="button btn-compact" href={route('messages', { peer: u.userId })}>
                    Nhắn tin
                  </a>
                  <button type="button" className="btn-compact" onClick={() => void unfriend(u.userId)}>
                    Hủy kết bạn
                  </button>
                  <button type="button" className="btn-compact" onClick={() => void blockUser(u.userId)}>
                    Chặn
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        {outgoing.length > 0 && (
          <section className="body">
            <h2>Lời mời đã gửi ({outgoing.length})</h2>
            {outgoing.map(u => (
              <div key={u.userId} className="admin-row">
                <span>
                  <strong>{u.displayName}</strong> <small className="muted">@{u.username}</small>
                </span>
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => u.requestId && void respond(u.requestId, 'cancel')}
                >
                  Hủy lời mời
                </button>
              </div>
            ))}
          </section>
        )}

        {blocked.length > 0 && (
          <section className="body">
            <h2>Tài khoản đã chặn ({blocked.length})</h2>
            {blocked.map(u => (
              <div key={u.userId} className="admin-row">
                <span>
                  <strong>{u.displayName}</strong> <small className="muted">@{u.username}</small>
                </span>
                <button type="button" className="btn-compact" onClick={() => void unblockUser(u.userId)}>
                  Bỏ chặn
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
    </>
  );
}

export function MessagesPage({ params }: { params: URLSearchParams }) {
  const { status, user } = useAuth();
  const [config, setConfig] = useState<{ enabled: boolean; notice: string } | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [friends, setFriends] = useState<SocialUser[]>([]);
  const [activePeer, setActivePeer] = useState<SocialUser | null>(null);
  const [thread, setThread] = useState<{ peerId: string; messages: DirectMessage[] } | null>(null);
  const messages = thread?.peerId === activePeer?.userId ? thread?.messages ?? [] : [];
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const requestedPeerId = params.get('peer');

  const loadConfigAndLists = useCallback(async () => {
    const cfgRes = await fetch('/api/messages/config', { credentials: 'same-origin' });
    const cfgData = await cfgRes.json().catch(() => null);
    if (!cfgRes.ok || !cfgData?.ok) {
      setConfig({ enabled: false, notice: 'Không thể kiểm tra trạng thái dịch vụ nhắn tin.' });
      return;
    }
    setConfig({ enabled: Boolean(cfgData.enabled), notice: String(cfgData.notice ?? '') });
    if (!cfgData.enabled || !user) return;

    const [convRes, frRes] = await Promise.all([
      fetch('/api/messages/conversations', { credentials: 'same-origin' }),
      fetch('/api/friends', { credentials: 'same-origin' }),
    ]);
    const convData = await convRes.json().catch(() => null);
    const frData = await frRes.json().catch(() => null);
    const convs: ConversationSummary[] = convRes.ok && convData?.ok ? convData.conversations ?? [] : [];
    const frs: SocialUser[] = frRes.ok && frData?.ok ? frData.friends ?? [] : [];
    setConversations(convs);
    setFriends(frs);

    if (requestedPeerId) {
      const target =
        convs.find(c => c.peer.userId === requestedPeerId)?.peer ??
        frs.find(f => f.userId === requestedPeerId) ??
        null;
      if (target) setActivePeer(target);
    } else if (!activePeer && convs.length > 0) {
      setActivePeer(convs[0].peer);
    }
  }, [user, requestedPeerId, activePeer]);

  const loadThread = useCallback(async (signal?: AbortSignal) => {
    if (!config?.enabled || !user || !activePeer) return;
    try {
      const res = await fetch(`/api/messages/conversations/${encodeURIComponent(activePeer.userId)}`, {
        credentials: 'same-origin',
        signal,
      });
      const data = await res.json().catch(() => null);
      if (signal?.aborted) return;
      if (res.ok && data?.ok) {
        setThread({ peerId: activePeer.userId, messages: data.messages ?? [] });
      } else {
        setThread(null);
        setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể tải hội thoại.' });
      }
    } catch {
      if (!signal?.aborted) setNotice({ kind: 'error', text: 'Không thể tải hội thoại.' });
    }
  }, [config?.enabled, user, activePeer]);

  useEffect(() => {
    void loadConfigAndLists();
  }, [loadConfigAndLists]);

  useEffect(() => {
    const controller = new AbortController();
    setNotice(null);
    void loadThread(controller.signal);
    return () => controller.abort();
  }, [loadThread]);

  // Poll every 8s ONLY while page is visible and messaging is enabled
  useEffect(() => {
    if (!config?.enabled || !user) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void loadThread(controller.signal);
    }, 8000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [config?.enabled, user, loadThread]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activePeer || !draft.trim()) return;
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/messages/conversations/${encodeURIComponent(activePeer.userId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ content: draft.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setDraft('');
        await loadThread();
      } else {
        setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi tin nhắn.' });
      }
    } finally {
      setSending(false);
    }
  }

  async function reportMessage(messageId: string) {
    const res = await fetch('/api/messages/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ messageId, reason: 'harassment' }),
    });
    const data = await res.json().catch(() => null);
    setNotice({
      kind: res.ok && data?.ok ? 'ok' : 'error',
      text: res.ok && data?.ok ? 'Đã gửi báo cáo tin nhắn vi phạm cho kiểm duyệt viên.' : data?.error?.message ?? 'Không thể báo cáo.',
    });
  }

  if (status === 'loading' || config === null) return <p role="status">Đang tải tin nhắn…</p>;
  if (!user) {
    return (
      <>
        <h1>Tin nhắn riêng</h1>
        <section className="placeholder reading">
          <p>Bạn cần đăng nhập để sử dụng chức năng bạn bè và tin nhắn.</p>
          <a className="button primary" href={route('account')}>
            Đăng nhập / Đăng ký
          </a>
        </section>
      </>
    );
  }

  if (!config.enabled) {
    return (
      <>
        <h1>Tin nhắn riêng</h1>
        <section className="placeholder reading">
          <p>{config.notice}</p>
          <div className="tabs">
            <a className="button" href={route('friends')}>
              Quản lý Bạn bè
            </a>
            <a className="button" href={route('community')}>
              Về Cộng đồng
            </a>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="section-heading">
        <h1>Tin nhắn riêng</h1>
        <a className="button" href={route('friends')}>
          Danh sách bạn bè
        </a>
      </div>

      {notice && (
        <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {notice.text}
        </p>
      )}

      <div className="chat-layout">
        <aside className="body chat-sidebar">
          <h2>Cuộc trò chuyện</h2>
          {conversations.length === 0 && friends.length === 0 ? (
            <p className="muted">Kết bạn trước để bắt đầu trò chuyện.</p>
          ) : (
            <div className="conv-list">
              {conversations.map(c => (
                <button
                  key={c.id}
                  type="button"
                  className="conv-item"
                  aria-pressed={activePeer?.userId === c.peer.userId}
                  onClick={() => setActivePeer(c.peer)}
                >
                  <UserAvatar user={c.peer} size="sm" />
                  <span style={{ textAlign: 'left', flex: 1 }}>
                    <strong>{c.peer.displayName}</strong>
                    <br />
                    <small>{c.lastMessage || '@' + c.peer.username}</small>
                  </span>
                  {c.unreadCount > 0 && <span className="unread-badge">{c.unreadCount}</span>}
                </button>
              ))}
              {friends
                .filter(f => !conversations.some(c => c.peer.userId === f.userId))
                .map(f => (
                  <button
                    key={f.userId}
                    type="button"
                    className="conv-item"
                    aria-pressed={activePeer?.userId === f.userId}
                    onClick={() => setActivePeer(f)}
                  >
                    <UserAvatar user={f} size="sm" />
                    <span style={{ textAlign: 'left', flex: 1 }}>
                      <strong>{f.displayName}</strong>
                      <br />
                      <small>Bắt đầu trò chuyện</small>
                    </span>
                  </button>
                ))}
            </div>
          )}
        </aside>

        <section className="body chat-pane">
          {!activePeer ? (
            <p className="muted">Chọn một người bạn bên trái để xem hoặc gửi tin nhắn văn bản.</p>
          ) : (
            <>
              <div className="section-heading">
                <div className="post-meta">
                  <UserAvatar user={activePeer} size="sm" />
                  <div>
                    <strong>{activePeer.displayName}</strong>{' '}
                    <small className="muted">@{activePeer.username}</small>
                  </div>
                </div>
              </div>
              <div className="chat-log">
                {messages.length === 0 ? (
                  <p className="muted">Chưa có tin nhắn nào. Hãy gửi lời chào!</p>
                ) : (
                  messages.map(m => (
                    <div
                      key={m.id}
                      className={`chat-bubble ${m.senderId === user.id ? 'chat-user' : ''}`}
                    >
                      <p className="pre-wrap">{m.content}</p>
                      <div className="post-actions">
                        <small className="muted">{new Date(m.createdAt).toLocaleString('vi-VN')}</small>
                        {m.senderId !== user.id && (
                          <button
                            type="button"
                            className="btn-compact"
                            onClick={() => void reportMessage(m.id)}
                          >
                            Báo cáo
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <form className="comment-form" onSubmit={sendMessage}>
                <input
                  type="text"
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  placeholder="Nhập tin nhắn văn bản (không gửi thông tin nhạy cảm)…"
                  maxLength={1000}
                  disabled={sending}
                  required
                />
                <button type="submit" disabled={sending || !draft.trim()}>
                  Gửi
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}
