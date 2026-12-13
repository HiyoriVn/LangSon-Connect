import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ROLE_LABELS, useAuth } from './auth';
import type { AuthUser, UserRole } from './auth';
import { route } from './content';
import { useContent } from './contentStore';
import { MediaGallery } from './media';
import type { MediaItem } from './media';

type AdminTab =
  | 'overview'
  | 'moderation'
  | 'reports'
  | 'msgReports'
  | 'users'
  | 'explore'
  | 'livelihood'
  | 'lessons'
  | 'dictionary'
  | 'phrases'
  | 'audit';

interface DashboardStats {
  users: number;
  postsPending: number;
  postsApproved: number;
  commentsPending: number;
  commentsApproved: number;
  reviewsPending: number;
  reviewsApproved: number;
  reportsOpen: number;
  exploreItems: number;
  lessons: number;
  dictionaryWords: number;
  mediaCount?: number;
  mediaBytes?: number;
  mediaGlobalQuotaBytes?: number;
  mediaMonthlyBandwidthBytes?: number;
  mediaMonthlyBandwidthLimitBytes?: number;
  mediaProvider?: string;
  mediaConfigured?: boolean;
  mediaUploadsPaused?: boolean;
  mediaDeliveryPaused?: boolean;
}

export function AdminDashboardPage() {
  const { status, user } = useAuth();
  const { refreshContent } = useContent();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Overview
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // Moderation
  const [modFilter, setModFilter] = useState('pending');
  const [modPosts, setModPosts] = useState<Array<Record<string, unknown>>>([]);
  const [modComments, setModComments] = useState<Array<Record<string, unknown>>>([]);
  const [modReviews, setModReviews] = useState<Array<Record<string, unknown>>>([]);

  // Reports
  const [reportFilter, setReportFilter] = useState('open');
  const [reports, setReports] = useState<Array<Record<string, unknown>>>([]);
  const [msgReports, setMsgReports] = useState<Array<Record<string, unknown>>>([]);

  // Users
  const [users, setUsers] = useState<AuthUser[]>([]);

  // CMS Explore
  const [exploreItems, setExploreItems] = useState<Array<Record<string, unknown>>>([]);
  const [editingExploreId, setEditingExploreId] = useState<string | null>(null);
  const [exId, setExId] = useState('');
  const [exCat, setExCat] = useState('places');

  // CMS Livelihood
  const [livelihoodItems, setLivelihoodItems] = useState<Array<Record<string, unknown>>>([]);
  const [editingLivId, setEditingLivId] = useState<string | null>(null);
  const [livDomain, setLivDomain] = useState('livestock');
  const [livTitle, setLivTitle] = useState('');
  const [livSubtitle, setLivSubtitle] = useState('');
  const [livSummary, setLivSummary] = useState('');
  const [livImage, setLivImage] = useState('');
  const [livVideoUrl, setLivVideoUrl] = useState('');
  const [livSourceTitle, setLivSourceTitle] = useState('');
  const [livSourceUrl, setLivSourceUrl] = useState('');
  const [livStatus, setLivStatus] = useState<'published' | 'draft'>('published');
  const [livVerification, setLivVerification] = useState<'pending_verification' | 'verified'>('pending_verification');
  const [livVerificationNote, setLivVerificationNote] = useState('');

  // CMS Phrases (21 trilingual dialogues)
  const [phraseItems, setPhraseItems] = useState<Array<Record<string, unknown>>>([]);
  const [editingPhraseId, setEditingPhraseId] = useState<string | null>(null);
  const [phrQVi, setPhrQVi] = useState('');
  const [phrQEn, setPhrQEn] = useState('');
  const [phrQZh, setPhrQZh] = useState('');
  const [phrQPinyin, setPhrQPinyin] = useState('');
  const [phrAVi, setPhrAVi] = useState('');
  const [phrAEn, setPhrAEn] = useState('');
  const [phrAZh, setPhrAZh] = useState('');
  const [phrAPinyin, setPhrAPinyin] = useState('');
  const [phrStatus, setPhrStatus] = useState<'published' | 'draft'>('published');
  const [phrVerification, setPhrVerification] = useState<'pending_verification' | 'verified'>('verified');
  const [exTitle, setExTitle] = useState('');
  const [exSubtitle, setExSubtitle] = useState('');
  const [exSummary, setExSummary] = useState('');
  const [exArea, setExArea] = useState('');
  const [exImage, setExImage] = useState('');
  const [exGallery, setExGallery] = useState('');
  const [exSource, setExSource] = useState('');
  const [exStatus, setExStatus] = useState<'published' | 'draft'>('published');
  const [exVerification, setExVerification] = useState<'pending_verification' | 'verified'>('pending_verification');
  const [exVerifiedSource, setExVerifiedSource] = useState('');
  const [exListFilter, setExListFilter] = useState<'all' | 'published' | 'draft' | 'pending_verification' | 'verified'>('all');

  // CMS Lessons
  const [lessons, setLessons] = useState<Array<Record<string, unknown>>>([]);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lesId, setLesId] = useState('');
  const [lesCat, setLesCat] = useState('video');
  const [lesName, setLesName] = useState('');
  const [lesDesc, setLesDesc] = useState('');
  const [lesObjectives, setLesObjectives] = useState('');
  const [lesPractice, setLesPractice] = useState('');
  const [lesQuizJson, setLesQuizJson] = useState('');

  // CMS Dictionary
  const [words, setWords] = useState<Array<Record<string, unknown>>>([]);
  const [editingWordId, setEditingWordId] = useState<number | null>(null);
  const [dictLang, setDictLang] = useState('Tày');
  const [dictTerm, setDictTerm] = useState('');
  const [dictMeaning, setDictMeaning] = useState('');
  const [dictExample, setDictExample] = useState('');
  const [dictSource, setDictSource] = useState('');

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);

  const isAdmin = user?.role === 'admin';
  const canModerate = user?.role === 'admin' || user?.role === 'moderator';
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const loadDashboard = useCallback(async () => {
    const res = await fetch('/api/admin/dashboard', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setStats(data.stats);
  }, []);

  const loadModeration = useCallback(async () => {
    if (!canModerate) return;
    const res = await fetch(`/api/admin/moderation?status=${encodeURIComponent(modFilter)}`, {
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setModPosts(data.posts ?? []);
      setModComments(data.comments ?? []);
      setModReviews(data.reviews ?? []);
    }
  }, [canModerate, modFilter]);

  const loadReports = useCallback(async () => {
    if (!canModerate) return;
    const res = await fetch(`/api/admin/reports?status=${encodeURIComponent(reportFilter)}`, {
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setReports(data.reports ?? []);
  }, [canModerate, reportFilter]);

  const loadMsgReports = useCallback(async () => {
    if (!canModerate) return;
    const res = await fetch(`/api/admin/message-reports?status=${encodeURIComponent(reportFilter)}`, {
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setMsgReports(data.reports ?? []);
  }, [canModerate, reportFilter]);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    const res = await fetch('/api/admin/users', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setUsers(data.users ?? []);
  }, [isAdmin]);

  const loadExplore = useCallback(async () => {
    if (!canEdit) return;
    const res = await fetch('/api/admin/content/explore', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setExploreItems(data.items ?? []);
  }, [canEdit]);

  const loadLessons = useCallback(async () => {
    if (!canEdit) return;
    const res = await fetch('/api/admin/content/lessons', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setLessons(data.lessons ?? []);
  }, [canEdit]);

  const loadDictionary = useCallback(async () => {
    if (!canEdit) return;
    const res = await fetch('/api/admin/content/dictionary', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setWords(data.words ?? []);
  }, [canEdit]);

  const loadLivelihood = useCallback(async () => {
    if (!canEdit) return;
    const res = await fetch('/api/admin/content/livelihood', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setLivelihoodItems(data.items ?? []);
  }, [canEdit]);

  const loadPhrases = useCallback(async () => {
    if (!canEdit) return;
    const res = await fetch('/api/admin/content/phrases', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setPhraseItems(data.phrases ?? []);
  }, [canEdit]);

  const loadAudit = useCallback(async () => {
    if (!canModerate) return;
    const res = await fetch('/api/admin/audit-logs?limit=40', { credentials: 'same-origin' });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) setAuditLogs(data.logs ?? []);
  }, [canModerate]);

  useEffect(() => {
    if (!user || user.role === 'user') return;
    if (tab === 'overview') void loadDashboard();
    if (tab === 'moderation') void loadModeration();
    if (tab === 'reports') void loadReports();
    if (tab === 'msgReports') void loadMsgReports();
    if (tab === 'users') void loadUsers();
    if (tab === 'explore') void loadExplore();
    if (tab === 'livelihood') void loadLivelihood();
    if (tab === 'lessons') void loadLessons();
    if (tab === 'dictionary') void loadDictionary();
    if (tab === 'phrases') void loadPhrases();
    if (tab === 'audit') void loadAudit();
  }, [
    user,
    tab,
    loadDashboard,
    loadModeration,
    loadReports,
    loadMsgReports,
    loadUsers,
    loadExplore,
    loadLivelihood,
    loadLessons,
    loadDictionary,
    loadPhrases,
    loadAudit,
  ]);

  if (status === 'loading') {
    return (
      <>
        <h1>Quản trị X-LEARN</h1>
        <p role="status">Đang kiểm tra quyền truy cập…</p>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <h1>Quản trị X-LEARN</h1>
        <section className="placeholder reading">
          <h2>Yêu cầu đăng nhập</h2>
          <p>Bạn cần đăng nhập bằng tài khoản quản trị, kiểm duyệt hoặc biên tập để truy cập trang này.</p>
          <a className="button primary" href={route('account')}>
            Đi tới đăng nhập
          </a>
        </section>
      </>
    );
  }

  if (user.role === 'user') {
    return (
      <>
        <h1>Quản trị X-LEARN</h1>
        <section className="placeholder reading">
          <h2>Không có quyền truy cập</h2>
          <p>
            Tài khoản <strong>@{user.username}</strong> hiện có vai trò <strong>Thành viên</strong>.
            Chỉ Quản trị viên, Kiểm duyệt viên hoặc Biên tập viên mới được truy cập bảng điều khiển này.
          </p>
          <a className="button" href={route('home')}>
            Về trang chủ
          </a>
        </section>
      </>
    );
  }

  async function moderate(
    targetType: 'post' | 'comment' | 'review',
    targetId: string,
    decision: 'approved' | 'rejected' | 'hidden',
  ) {
    setNotice(null);
    const res = await fetch('/api/admin/moderation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ targetType, targetId, decision }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: `Đã cập nhật trạng thái kiểm duyệt → ${decision}.` });
      await loadModeration();
      await loadDashboard();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể kiểm duyệt.' });
    }
  }

  async function runMediaCleanup() {
    setNotice(null);
    const res = await fetch('/api/admin/media/cleanup', {
      method: 'POST',
      credentials: 'same-origin',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({
        kind: 'ok',
        text: `Đã dọn ${Number(data.deletedCount ?? 0)} tệp media mồ côi (chờ thử lại: ${Number(data.pendingCount ?? 0)}, giải phóng giữ chỗ cũ: ${Number(data.releasedReservations ?? 0)}).`,
      });
      await loadDashboard();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể chạy dọn dẹp media.' });
    }
  }

  async function resolveReport(id: string, nextStatus: 'resolved' | 'dismissed', hideTarget: boolean) {
    setNotice(null);
    const res = await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ id, status: nextStatus, hideTarget }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: 'Đã xử lý báo cáo vi phạm.' });
      await loadReports();
      await loadDashboard();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể xử lý báo cáo.' });
    }
  }

  async function updateUserRole(userId: string, role: UserRole) {
    setNotice(null);
    const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ role }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: 'Đã cập nhật vai trò tài khoản.' });
      await loadUsers();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể đổi vai trò.' });
    }
  }

  async function toggleUserStatus(target: AuthUser) {
    setNotice(null);
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    const res = await fetch(`/api/admin/users/${encodeURIComponent(target.id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: `Đã chuyển trạng thái @${target.username} sang ${nextStatus}.` });
      await loadUsers();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể cập nhật trạng thái.' });
    }
  }

  async function saveExplore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    const isEdit = Boolean(editingExploreId);
    const res = await fetch('/api/admin/content/explore', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        id: (editingExploreId ?? exId).trim().toLowerCase(),
        category: exCat,
        title: exTitle.trim(),
        subtitle: exSubtitle.trim(),
        summary: exSummary.trim(),
        area: exArea.trim(),
        image: exImage.trim() || null,
        gallery: exGallery
          .split(/\r?\n/)
          .map(s => s.trim())
          .filter(Boolean),
        source: exSource.trim(),
        status: exStatus,
        verificationStatus: exVerification,
        verifiedSource: exVerifiedSource.trim(),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setEditingExploreId(null);
      setExId('');
      setExTitle('');
      setExSubtitle('');
      setExSummary('');
      setExArea('');
      setExImage('');
      setExGallery('');
      setExSource('');
      setExStatus('published');
      setExVerification('pending_verification');
      setExVerifiedSource('');
      setNotice({ kind: 'ok', text: isEdit ? 'Đã cập nhật mục khám phá.' : 'Đã thêm mục khám phá mới vào D1.' });
      await Promise.all([loadExplore(), refreshContent()]);
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể lưu mục khám phá.' });
    }
  }

  async function deleteExplore(id: string) {
    if (!window.confirm(`Bạn chắc chắn muốn xóa mục "${id}" khỏi D1? Thao tác này không thể hoàn tác.`)) return;
    const res = await fetch(`/api/admin/content/explore?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (editingExploreId === id) setEditingExploreId(null);
      await Promise.all([loadExplore(), refreshContent()]);
    }
  }

  async function saveLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    const isEdit = Boolean(editingLessonId);
    let parsedQuiz: unknown = undefined;
    if (lesQuizJson.trim()) {
      try {
        const q = JSON.parse(lesQuizJson);
        if (!Array.isArray(q)) throw new Error('not array');
        parsedQuiz = q;
      } catch {
        setNotice({ kind: 'error', text: 'Danh sách câu hỏi quiz phải là mảng JSON hợp lệ.' });
        return;
      }
    }
    const objectivesList = lesObjectives
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/admin/content/lessons', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        id: (editingLessonId ?? lesId).trim().toLowerCase(),
        cat: lesCat,
        name: lesName.trim(),
        desc: lesDesc.trim(),
        objectives: objectivesList,
        practice: lesPractice.trim(),
        ...(parsedQuiz !== undefined ? { quiz: parsedQuiz } : {}),
        ...(isEdit ? {} : { steps: [] }),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setEditingLessonId(null);
      setLesId('');
      setLesName('');
      setLesDesc('');
      setLesObjectives('');
      setLesPractice('');
      setLesQuizJson('');
      setNotice({ kind: 'ok', text: isEdit ? 'Đã cập nhật bài học.' : 'Đã thêm bài học kỹ năng số vào D1.' });
      await Promise.all([loadLessons(), refreshContent()]);
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể lưu bài học.' });
    }
  }

  async function deleteLesson(id: string) {
    if (!window.confirm(`Bạn chắc chắn muốn xóa bài học "${id}"? Thao tác này không thể hoàn tác.`)) return;
    const res = await fetch(`/api/admin/content/lessons?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (editingLessonId === id) setEditingLessonId(null);
      await Promise.all([loadLessons(), refreshContent()]);
    }
  }

  async function saveWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    const isEdit = editingWordId !== null;
    const res = await fetch('/api/admin/content/dictionary', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        ...(isEdit ? { id: editingWordId } : { language: dictLang }),
        term: dictTerm.trim(),
        meaning: dictMeaning.trim(),
        example: dictExample.trim(),
        source: dictSource.trim(),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setEditingWordId(null);
      setDictTerm('');
      setDictMeaning('');
      setDictExample('');
      setDictSource('');
      setNotice({ kind: 'ok', text: isEdit ? 'Đã cập nhật từ vựng.' : 'Đã thêm từ vựng mới vào D1.' });
      await Promise.all([loadDictionary(), refreshContent()]);
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể lưu từ vựng.' });
    }
  }

  async function toggleVerifyWord(id: number, current: boolean) {
    const res = await fetch('/api/admin/content/dictionary', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ id, verified: !current }),
    });
    if (res.ok) await Promise.all([loadDictionary(), refreshContent()]);
  }

  async function deleteWord(id: number) {
    if (!window.confirm('Bạn chắc chắn muốn xóa mục từ vựng này khỏi từ điển?')) return;
    const res = await fetch(`/api/admin/content/dictionary?id=${id}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    if (res.ok) {
      if (editingWordId === id) setEditingWordId(null);
      await Promise.all([loadDictionary(), refreshContent()]);
    }
  }

  async function resolveMsgReport(id: string, nextStatus: 'resolved' | 'dismissed', hideMessage: boolean) {
    setNotice(null);
    const res = await fetch('/api/admin/message-reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ id, status: nextStatus, hideMessage }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setNotice({ kind: 'ok', text: 'Đã xử lý báo cáo tin nhắn và ghi audit log.' });
      await loadMsgReports();
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể xử lý báo cáo tin nhắn.' });
    }
  }

  return (
    <>
      <div className="section-heading">
        <div>
          <h1>Quản trị X-LEARN</h1>
          <p className="muted">
            Đăng nhập: <strong>{user.displayName}</strong> (@{user.username}) ·{' '}
            <span className="role-badge">{ROLE_LABELS[user.role]}</span>
          </p>
        </div>
      </div>

      <nav className="tabs" aria-label="Phân hệ quản trị">
        <button type="button" aria-pressed={tab === 'overview'} onClick={() => setTab('overview')}>
          Tổng quan
        </button>
        {canModerate && (
          <button type="button" aria-pressed={tab === 'moderation'} onClick={() => setTab('moderation')}>
            Kiểm duyệt
          </button>
        )}
        {canModerate && (
          <button type="button" aria-pressed={tab === 'reports'} onClick={() => setTab('reports')}>
            Báo cáo vi phạm
          </button>
        )}
        {canModerate && (
          <button type="button" aria-pressed={tab === 'msgReports'} onClick={() => setTab('msgReports')}>
            Báo cáo tin nhắn
          </button>
        )}
        {isAdmin && (
          <button type="button" aria-pressed={tab === 'users'} onClick={() => setTab('users')}>
            Tài khoản & Vai trò
          </button>
        )}
        {canEdit && (
          <button type="button" aria-pressed={tab === 'explore'} onClick={() => setTab('explore')}>
            Tri thức văn hóa Xứ Lạng
          </button>
        )}
        {canEdit && (
          <button type="button" aria-pressed={tab === 'livelihood'} onClick={() => setTab('livelihood')}>
            Học tập và sinh kế
          </button>
        )}
        {canEdit && (
          <button type="button" aria-pressed={tab === 'lessons'} onClick={() => setTab('lessons')}>
            Công nghệ số
          </button>
        )}
        {canEdit && (
          <button type="button" aria-pressed={tab === 'dictionary'} onClick={() => setTab('dictionary')}>
            Từ điển & Flashcard
          </button>
        )}
        {canEdit && (
          <button type="button" aria-pressed={tab === 'phrases'} onClick={() => setTab('phrases')}>
            Hội thoại 3 ngôn ngữ
          </button>
        )}
        {canModerate && (
          <button type="button" aria-pressed={tab === 'audit'} onClick={() => setTab('audit')}>
            Audit log
          </button>
        )}
      </nav>

      {notice && (
        <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {notice.text}
        </p>
      )}

      {tab === 'overview' && (
        <section className="stats-grid">
          {!stats ? (
            <p role="status">Đang tải thống kê thực tế từ D1…</p>
          ) : (
            <>
              <article className="body stat-card">
                <small>Tài khoản</small>
                <strong>{stats.users}</strong>
              </article>
              <article className="body stat-card">
                <small>Bài viết chờ duyệt / đã duyệt</small>
                <strong>
                  {stats.postsPending} / {stats.postsApproved}
                </strong>
              </article>
              <article className="body stat-card">
                <small>Bình luận chờ duyệt / đã duyệt</small>
                <strong>
                  {stats.commentsPending} / {stats.commentsApproved}
                </strong>
              </article>
              <article className="body stat-card">
                <small>Đánh giá chờ duyệt / đã duyệt</small>
                <strong>
                  {stats.reviewsPending} / {stats.reviewsApproved}
                </strong>
              </article>
              <article className="body stat-card">
                <small>Báo cáo đang mở</small>
                <strong>{stats.reportsOpen}</strong>
              </article>
              <article className="body stat-card">
                <small>Nội dung CMS (Khám phá / Bài học / Từ điển)</small>
                <strong>
                  {stats.exploreItems} / {stats.lessons} / {stats.dictionaryWords}
                </strong>
              </article>
              <article className="body stat-card">
                <small>
                  Kho media ({stats.mediaProvider ?? 'disabled'} ·{' '}
                  {stats.mediaConfigured
                    ? stats.mediaUploadsPaused
                      ? 'Tạm ngưng upload'
                      : 'Sẵn sàng'
                    : 'Chưa cấu hình'})
                </small>
                <strong>
                  {stats.mediaCount ?? 0} tệp · {((stats.mediaBytes ?? 0) / (1024 * 1024)).toFixed(1)} /{' '}
                  {Math.round((stats.mediaGlobalQuotaBytes ?? 524288000) / (1024 * 1024))} MB
                </strong>
                <small className="muted">
                  Băng thông tháng: {((stats.mediaMonthlyBandwidthBytes ?? 0) / (1024 * 1024)).toFixed(1)} MB /{' '}
                  {Math.round((stats.mediaMonthlyBandwidthLimitBytes ?? 10737418240) / (1024 * 1024 * 1024))} GB
                  {stats.mediaDeliveryPaused ? ' · Đang tạm dừng phân phối' : ''}
                </small>
                {canModerate && (
                  <div style={{ marginTop: '.45rem' }}>
                    <button type="button" className="btn-compact" onClick={() => void runMediaCleanup()}>
                      Dọn tệp media mồ côi
                    </button>
                  </div>
                )}
              </article>
            </>
          )}
        </section>
      )}

      {tab === 'moderation' && canModerate && (
        <section className="account-grid">
          <div className="tabs">
            {(['pending', 'approved', 'rejected', 'hidden', 'all'] as const).map(s => (
              <button key={s} type="button" aria-pressed={modFilter === s} onClick={() => setModFilter(s)}>
                {s}
              </button>
            ))}
          </div>

          <article className="body">
            <h2>Bài viết ({modPosts.length})</h2>
            {modPosts.length === 0 ? (
              <p className="muted">Không có bài viết nào.</p>
            ) : (
              modPosts.map(p => (
                <div key={String(p.id)} className="admin-row">
                  <div>
                    <strong>{String(p.title)}</strong>{' '}
                    <small className="muted">
                      @{String(p.author_username)} · {String(p.moderation_status)}
                    </small>
                    <p className="pre-wrap">{String(p.content)}</p>
                    <MediaGallery items={Array.isArray(p.media) ? (p.media as MediaItem[]) : undefined} />
                  </div>
                  <div className="tabs">
                    <button type="button" className="btn-compact" onClick={() => void moderate('post', String(p.id), 'approved')}>
                      Duyệt
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('post', String(p.id), 'rejected')}>
                      Từ chối
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('post', String(p.id), 'hidden')}>
                      Ẩn
                    </button>
                  </div>
                </div>
              ))
            )}
          </article>

          <article className="body">
            <h2>Bình luận ({modComments.length})</h2>
            {modComments.length === 0 ? (
              <p className="muted">Không có bình luận nào.</p>
            ) : (
              modComments.map(c => (
                <div key={String(c.id)} className="admin-row">
                  <div>
                    <strong>@{String(c.author_username)}</strong>{' '}
                    <small className="muted">
                      trên “{String(c.post_title)}” · {String(c.moderation_status)}
                    </small>
                    <p className="pre-wrap">{String(c.content)}</p>
                  </div>
                  <div className="tabs">
                    <button type="button" className="btn-compact" onClick={() => void moderate('comment', String(c.id), 'approved')}>
                      Duyệt
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('comment', String(c.id), 'rejected')}>
                      Từ chối
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('comment', String(c.id), 'hidden')}>
                      Ẩn
                    </button>
                  </div>
                </div>
              ))
            )}
          </article>

          <article className="body">
            <h2>Đánh giá 1–5 sao ({modReviews.length})</h2>
            {modReviews.length === 0 ? (
              <p className="muted">Không có đánh giá nào.</p>
            ) : (
              modReviews.map(r => (
                <div key={String(r.id)} className="admin-row">
                  <div>
                    <strong>
                      {String(r.item_type)}:{String(r.item_id)} · {String(r.rating)}★
                    </strong>{' '}
                    <small className="muted">
                      @{String(r.author_username)} · {String(r.moderation_status)}
                    </small>
                    {Boolean(r.comment) && <p className="pre-wrap">{String(r.comment)}</p>}
                    <MediaGallery items={Array.isArray(r.media) ? (r.media as MediaItem[]) : undefined} />
                  </div>
                  <div className="tabs">
                    <button type="button" className="btn-compact" onClick={() => void moderate('review', String(r.id), 'approved')}>
                      Duyệt
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('review', String(r.id), 'rejected')}>
                      Từ chối
                    </button>
                    <button type="button" className="btn-compact" onClick={() => void moderate('review', String(r.id), 'hidden')}>
                      Ẩn
                    </button>
                  </div>
                </div>
              ))
            )}
          </article>
        </section>
      )}

      {tab === 'reports' && canModerate && (
        <section className="body reading">
          <h2>Báo cáo nội dung vi phạm ({reports.length})</h2>
          <div className="tabs">
            {(['open', 'resolved', 'dismissed', 'all'] as const).map(s => (
              <button key={s} type="button" aria-pressed={reportFilter === s} onClick={() => setReportFilter(s)}>
                {s}
              </button>
            ))}
          </div>
          {reports.length === 0 ? (
            <p className="muted">Không có báo cáo nào.</p>
          ) : (
            reports.map(r => (
              <div key={String(r.id)} className="admin-row">
                <div>
                  <strong>
                    {String(r.target_type)} ({String(r.reason)})
                  </strong>{' '}
                  <small className="muted">
                    bởi @{String(r.reporter_username)} · {String(r.status)}
                  </small>
                  {Boolean(r.details) && <p>{String(r.details)}</p>}
                </div>
                {r.status === 'open' && (
                  <div className="tabs">
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => void resolveReport(String(r.id), 'resolved', true)}
                    >
                      Ẩn nội dung & Đóng
                    </button>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => void resolveReport(String(r.id), 'dismissed', false)}
                    >
                      Bỏ qua
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'msgReports' && canModerate && (
        <section className="body reading">
          <h2>Báo cáo tin nhắn vi phạm ({msgReports.length})</h2>
          <p className="muted" style={{ fontSize: '.88rem' }}>
            Chính sách riêng tư: kiểm duyệt viên chỉ xem được nội dung của các tin nhắn bị báo cáo
            vi phạm; mọi lượt truy cập và xử lý đều được ghi vào Audit log.
          </p>
          <div className="tabs">
            {(['open', 'resolved', 'dismissed', 'all'] as const).map(s => (
              <button key={s} type="button" aria-pressed={reportFilter === s} onClick={() => setReportFilter(s)}>
                {s}
              </button>
            ))}
          </div>
          {msgReports.length === 0 ? (
            <p className="muted">Không có báo cáo tin nhắn nào.</p>
          ) : (
            msgReports.map(r => (
              <div key={String(r.id)} className="admin-row">
                <div>
                  <strong>Lý do: {String(r.reason)}</strong>{' '}
                  <small className="muted">
                    Người gửi: @{String(r.sender_username)} · Người báo cáo: @{String(r.reporter_username)} · {String(r.status)}
                  </small>
                  <p className="pre-wrap">“{String(r.reported_content)}”</p>
                </div>
                {r.status === 'open' && (
                  <div className="tabs">
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => void resolveMsgReport(String(r.id), 'resolved', true)}
                    >
                      Ẩn tin nhắn & Đóng
                    </button>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => void resolveMsgReport(String(r.id), 'dismissed', false)}
                    >
                      Bỏ qua
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'users' && isAdmin && (
        <section className="body">
          <h2>Quản lý tài khoản & phân quyền ({users.length})</h2>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tài khoản</th>
                  <th>Tên hiển thị</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td>@{u.username}</td>
                    <td>{u.displayName}</td>
                    <td>
                      <select
                        aria-label={`Vai trò của ${u.username}`}
                        value={u.role}
                        onChange={e => void updateUserRole(u.id, e.target.value as UserRole)}
                      >
                        <option value="user">Thành viên (user)</option>
                        <option value="editor">Biên tập viên (editor)</option>
                        <option value="moderator">Kiểm duyệt viên (moderator)</option>
                        <option value="admin">Quản trị viên (admin)</option>
                      </select>
                    </td>
                    <td>{u.status === 'active' ? 'Hoạt động' : 'Tạm khóa'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn-compact"
                        disabled={u.id === user.id}
                        onClick={() => void toggleUserStatus(u)}
                      >
                        {u.status === 'active' ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'explore' && canEdit && (
        <section className="account-grid">
          <article className="body">
            <h2>{editingExploreId ? `Chỉnh sửa mục (${editingExploreId})` : 'Thêm mục Khám phá Lạng Sơn'}</h2>
            <form className="auth-form" onSubmit={saveExplore}>
              <label className="field">
                <span>Mã slug (ổn định để giữ liên kết đánh giá)</span>
                <input
                  value={editingExploreId ?? exId}
                  disabled={Boolean(editingExploreId)}
                  onChange={e => setExId(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Chuyên mục</span>
                <select value={exCat} disabled={Boolean(editingExploreId)} onChange={e => setExCat(e.target.value)}>
                  <option value="places">Du lịch</option>
                  <option value="food">Ẩm thực</option>
                  <option value="costume">Trang phục</option>
                  <option value="festival">Lễ hội</option>
                  <option value="history">Lịch sử, văn hóa</option>
                </select>
              </label>
              <label className="field">
                <span>Tiêu đề</span>
                <input value={exTitle} onChange={e => setExTitle(e.target.value)} required />
              </label>
              <label className="field">
                <span>Phụ đề</span>
                <input value={exSubtitle} onChange={e => setExSubtitle(e.target.value)} />
              </label>
              <label className="field">
                <span>Khu vực</span>
                <input value={exArea} onChange={e => setExArea(e.target.value)} />
              </label>
              <label className="field">
                <span>Đường dẫn ảnh đại diện (/assets/… tùy chọn)</span>
                <input value={exImage} onChange={e => setExImage(e.target.value)} placeholder="/assets/mau-son.jpg" />
              </label>
              <label className="field">
                <span>Album ảnh (mỗi dòng 1 đường dẫn /assets/…, giữ đúng thứ tự hiển thị)</span>
                <textarea
                  rows={3}
                  value={exGallery}
                  onChange={e => setExGallery(e.target.value)}
                  placeholder="/assets/explore/tourism/chua-tam-thanh.jpg"
                />
              </label>
              <label className="field">
                <span>Nguồn nội dung / ảnh</span>
                <input value={exSource} onChange={e => setExSource(e.target.value)} placeholder="Tài nguyên gốc nhóm học sinh…" />
              </label>
              <label className="field">
                <span>Trạng thái xuất bản</span>
                <select value={exStatus} onChange={e => setExStatus(e.target.value as 'published' | 'draft')}>
                  <option value="published">Đã xuất bản (published)</option>
                  <option value="draft">Bản nháp (draft)</option>
                </select>
              </label>
              <label className="field">
                <span>Trạng thái xác minh nội dung</span>
                <select
                  value={exVerification}
                  onChange={e => setExVerification(e.target.value as 'pending_verification' | 'verified')}
                >
                  <option value="pending_verification">Chờ xác minh (pending_verification)</option>
                  <option value="verified">Đã xác minh (verified — yêu cầu nguồn tham khảo)</option>
                </select>
              </label>
              <label className="field">
                <span>Nguồn tham khảo xác minh (bắt buộc khi đánh dấu Đã xác minh)</span>
                <input
                  value={exVerifiedSource}
                  onChange={e => setExVerifiedSource(e.target.value)}
                  placeholder="VD: Cổng TTĐT tỉnh Lạng Sơn / Hồ sơ di tích..."
                />
              </label>
              <label className="field">
                <span>Tóm tắt</span>
                <textarea rows={2} value={exSummary} onChange={e => setExSummary(e.target.value)} />
              </label>
              <div className="tabs">
                <button type="submit">{editingExploreId ? 'Lưu cập nhật' : 'Thêm mục khám phá'}</button>
                {editingExploreId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExploreId(null);
                      setExId('');
                      setExTitle('');
                      setExSubtitle('');
                      setExSummary('');
                      setExArea('');
                      setExImage('');
                      setExGallery('');
                      setExSource('');
                      setExStatus('published');
                      setExVerification('pending_verification');
                      setExVerifiedSource('');
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </article>
          <article className="body">
            <h2>Danh sách nội dung Khám phá trong D1 ({exploreItems.length})</h2>
            <div className="tabs" style={{ marginBottom: '.75rem' }}>
              {(
                [
                  ['all', 'Tất cả'],
                  ['published', 'Đã xuất bản'],
                  ['draft', 'Bản nháp'],
                  ['pending_verification', 'Chờ xác minh'],
                  ['verified', 'Đã xác minh'],
                ] as const
              ).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={exListFilter === key} onClick={() => setExListFilter(key)}>
                  {label}
                </button>
              ))}
            </div>
            {exploreItems
              .filter(item => {
                if (exListFilter === 'published' || exListFilter === 'draft') return item.status === exListFilter;
                if (exListFilter === 'pending_verification' || exListFilter === 'verified') {
                  return (item.verificationStatus ?? 'pending_verification') === exListFilter;
                }
                return true;
              })
              .map(item => (
              <div key={String(item.id)} className="admin-row">
                <div>
                  <strong>{String(item.title)}</strong>{' '}
                  <small className="muted">
                    ({String(item.category)} · {String(item.status)} ·{' '}
                    {item.verificationStatus === 'verified' ? 'Đã xác minh' : 'Chờ xác minh'})
                  </small>
                </div>
                <div className="tabs">
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setEditingExploreId(String(item.id));
                      setExCat(String(item.category));
                      setExTitle(String(item.title ?? ''));
                      setExSubtitle(String(item.subtitle ?? ''));
                      setExSummary(String(item.summary ?? ''));
                      setExArea(String(item.area ?? ''));
                      setExImage(String(item.image ?? ''));
                      setExGallery(Array.isArray(item.gallery) ? item.gallery.join('\n') : '');
                      setExSource(String(item.source ?? ''));
                      setExStatus(item.status === 'draft' ? 'draft' : 'published');
                      setExVerification(item.verificationStatus === 'verified' ? 'verified' : 'pending_verification');
                      setExVerifiedSource(String(item.verifiedSource ?? ''));
                    }}
                  >
                    Sửa
                  </button>
                  <button type="button" className="btn-compact" onClick={() => void deleteExplore(String(item.id))}>
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </article>
        </section>
      )}

      {tab === 'lessons' && canEdit && (
        <section className="account-grid">
          <article className="body">
            <h2>{editingLessonId ? `Chỉnh sửa bài học (${editingLessonId})` : 'Thêm bài học kỹ năng số'}</h2>
            <form className="auth-form" onSubmit={saveLesson}>
              <label className="field">
                <span>Mã slug (ví dụ: capcut-nang-cao)</span>
                <input
                  value={editingLessonId ?? lesId}
                  disabled={Boolean(editingLessonId)}
                  onChange={e => setLesId(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Nhóm bài học</span>
                <select value={lesCat} disabled={Boolean(editingLessonId)} onChange={e => setLesCat(e.target.value)}>
                  <option value="video">Dựng phim & thiết kế</option>
                  <option value="ai">Làm chủ AI</option>
                  <option value="social">Mạng xã hội</option>
                  <option value="safety">An toàn số</option>
                </select>
              </label>
              <label className="field">
                <span>Tên bài học</span>
                <input value={lesName} onChange={e => setLesName(e.target.value)} required />
              </label>
              <label className="field">
                <span>Mô tả</span>
                <textarea rows={2} value={lesDesc} onChange={e => setLesDesc(e.target.value)} />
              </label>
              <label className="field">
                <span>Mục tiêu bài học (mỗi dòng 1 mục tiêu)</span>
                <textarea rows={3} value={lesObjectives} onChange={e => setLesObjectives(e.target.value)} />
              </label>
              <label className="field">
                <span>Bài tập thực hành</span>
                <textarea rows={2} value={lesPractice} onChange={e => setLesPractice(e.target.value)} />
              </label>
              <label className="field">
                <span>Câu hỏi kiểm tra cuối bài (JSON: [&#123;question, options, correctIndex, explanation&#125;])</span>
                <textarea rows={5} value={lesQuizJson} onChange={e => setLesQuizJson(e.target.value)} />
              </label>
              <div className="tabs">
                <button type="submit">{editingLessonId ? 'Lưu cập nhật' : 'Thêm bài học'}</button>
                {editingLessonId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLessonId(null);
                      setLesId('');
                      setLesName('');
                      setLesDesc('');
                      setLesObjectives('');
                      setLesPractice('');
                      setLesQuizJson('');
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </article>
          <article className="body">
            <h2>Danh sách bài học trong D1 ({lessons.length})</h2>
            {lessons.map(l => (
              <div key={String(l.id)} className="admin-row">
                <div>
                  <strong>{String(l.name)}</strong>{' '}
                  <small className="muted">
                    ({String(l.cat)} · {Array.isArray(l.quiz) ? `${l.quiz.length} câu quiz` : '0 quiz'})
                  </small>
                </div>
                <div className="tabs">
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setEditingLessonId(String(l.id));
                      setLesCat(String(l.cat));
                      setLesName(String(l.name ?? ''));
                      setLesDesc(String(l.desc ?? ''));
                      setLesObjectives(Array.isArray(l.objectives) ? l.objectives.join('\n') : '');
                      setLesPractice(String(l.practice ?? ''));
                      setLesQuizJson(Array.isArray(l.quiz) && l.quiz.length > 0 ? JSON.stringify(l.quiz, null, 2) : '');
                    }}
                  >
                    Sửa
                  </button>
                  <button type="button" className="btn-compact" onClick={() => void deleteLesson(String(l.id))}>
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </article>
        </section>
      )}

      {tab === 'dictionary' && canEdit && (
        <section className="account-grid">
          <article className="body">
            <h2>{editingWordId !== null ? `Chỉnh sửa từ vựng (#${editingWordId})` : 'Thêm từ vựng Tày / Nùng / Dao'}</h2>
            <form className="auth-form" onSubmit={saveWord}>
              <label className="field">
                <span>Ngôn ngữ</span>
                <select value={dictLang} disabled={editingWordId !== null} onChange={e => setDictLang(e.target.value)}>
                  <option value="Tày">Tiếng Tày</option>
                  <option value="Nùng">Tiếng Nùng</option>
                  <option value="Dao">Tiếng Dao</option>
                </select>
              </label>
              <label className="field">
                <span>Từ vựng</span>
                <input value={dictTerm} onChange={e => setDictTerm(e.target.value)} required />
              </label>
              <label className="field">
                <span>Nghĩa tiếng Việt</span>
                <input value={dictMeaning} onChange={e => setDictMeaning(e.target.value)} required />
              </label>
              <label className="field">
                <span>Ví dụ</span>
                <input value={dictExample} onChange={e => setDictExample(e.target.value)} />
              </label>
              <label className="field">
                <span>Nguồn kiểm chứng</span>
                <input value={dictSource} onChange={e => setDictSource(e.target.value)} />
              </label>
              <div className="tabs">
                <button type="submit">{editingWordId !== null ? 'Lưu cập nhật' : 'Thêm từ vựng'}</button>
                {editingWordId !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingWordId(null);
                      setDictTerm('');
                      setDictMeaning('');
                      setDictExample('');
                      setDictSource('');
                    }}
                  >
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </article>
          <article className="body">
            <h2>Từ điển trong D1 ({words.length} mục)</h2>
            {words.slice(0, 80).map(w => (
              <div key={String(w.id)} className="admin-row">
                <div>
                  <strong>
                    [{String(w.language)}] {String(w.term)}
                  </strong>{' '}
                  — {String(w.meaning)}{' '}
                  <small className="muted">({w.verified ? 'Đã kiểm chứng' : 'Chờ kiểm chứng'})</small>
                </div>
                <div className="tabs">
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setEditingWordId(Number(w.id));
                      setDictLang(String(w.language));
                      setDictTerm(String(w.term ?? ''));
                      setDictMeaning(String(w.meaning ?? ''));
                      setDictExample(String(w.example ?? ''));
                      setDictSource(String(w.source ?? ''));
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => void toggleVerifyWord(Number(w.id), Boolean(w.verified))}
                  >
                    {w.verified ? 'Bỏ xác nhận' : 'Xác nhận'}
                  </button>
                  <button type="button" className="btn-compact" onClick={() => void deleteWord(Number(w.id))}>
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </article>
        </section>
      )}

      {tab === 'livelihood' && canEdit && (
        <section className="cms-grid">
          <article className="body">
            <h2>{editingLivId ? `Chỉnh sửa bài sinh kế: ${editingLivId}` : 'Chọn bài học sinh kế để cập nhật'}</h2>
            {editingLivId ? (
              <form
                className="auth-form"
                onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                  e.preventDefault();
                  setNotice(null);
                  const res = await fetch('/api/admin/content/livelihood', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                      id: editingLivId,
                      domain: livDomain,
                      title: livTitle,
                      subtitle: livSubtitle,
                      summary: livSummary,
                      image: livImage,
                      videoUrl: livVideoUrl,
                      sourceTitle: livSourceTitle,
                      sourceUrl: livSourceUrl,
                      status: livStatus,
                      verificationStatus: livVerification,
                      verificationNote: livVerificationNote,
                    }),
                  });
                  const data = await res.json().catch(() => null);
                  if (res.ok && data?.ok) {
                    setNotice({ kind: 'ok', text: `Đã cập nhật bài học sinh kế “${livTitle}”.` });
                    setEditingLivId(null);
                    await loadLivelihood();
                    await refreshContent();
                  } else {
                    setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể cập nhật bài học sinh kế.' });
                  }
                }}
              >
                <label className="field">
                  <span>Lĩnh vực</span>
                  <select value={livDomain} onChange={e => setLivDomain(e.target.value)}>
                    <option value="livestock">Chăn nuôi và thú y</option>
                    <option value="crops">Trồng trọt và bảo vệ thực vật</option>
                    <option value="forestry">Phát triển lâm nghiệp</option>
                    <option value="aquaculture">Nuôi trồng thủy sản</option>
                  </select>
                </label>
                <label className="field">
                  <span>Tiêu đề</span>
                  <input type="text" value={livTitle} onChange={e => setLivTitle(e.target.value)} required />
                </label>
                <label className="field">
                  <span>Phụ đề</span>
                  <input type="text" value={livSubtitle} onChange={e => setLivSubtitle(e.target.value)} />
                </label>
                <label className="field">
                  <span>Tóm tắt nội dung</span>
                  <textarea rows={3} value={livSummary} onChange={e => setLivSummary(e.target.value)} />
                </label>
                <label className="field">
                  <span>Đường dẫn ảnh (/assets/livelihood/...)</span>
                  <input type="text" value={livImage} onChange={e => setLivImage(e.target.value)} />
                </label>
                <label className="field">
                  <span>Đường dẫn video có sẵn (để trống nếu chưa có)</span>
                  <input type="text" value={livVideoUrl} onChange={e => setLivVideoUrl(e.target.value)} />
                </label>
                <label className="field">
                  <span>Tên nguồn tham khảo</span>
                  <input type="text" value={livSourceTitle} onChange={e => setLivSourceTitle(e.target.value)} />
                </label>
                <label className="field">
                  <span>Liên kết nguồn tham khảo</span>
                  <input type="text" value={livSourceUrl} onChange={e => setLivSourceUrl(e.target.value)} />
                </label>
                <label className="field">
                  <span>Trạng thái xuất bản (tách riêng với xác minh)</span>
                  <select value={livStatus} onChange={e => setLivStatus(e.target.value as 'published' | 'draft')}>
                    <option value="published">Đã xuất bản (Hiển thị công khai)</option>
                    <option value="draft">Bản nháp (Ẩn khỏi người dùng)</option>
                  </select>
                </label>
                <label className="field">
                  <span>Trạng thái xác minh chuyên môn</span>
                  <select
                    value={livVerification}
                    onChange={e => setLivVerification(e.target.value as 'pending_verification' | 'verified')}
                  >
                    <option value="pending_verification">Chờ xác minh chuyên môn</option>
                    <option value="verified">Đã xác minh chuyên môn</option>
                  </select>
                </label>
                <label className="field">
                  <span>Ghi chú kiểm chứng nội bộ (CMS)</span>
                  <textarea rows={2} value={livVerificationNote} onChange={e => setLivVerificationNote(e.target.value)} />
                </label>
                <div className="tabs">
                  <button type="submit" className="button primary">Lưu thay đổi</button>
                  <button type="button" onClick={() => setEditingLivId(null)}>Hủy</button>
                </div>
              </form>
            ) : (
              <p className="muted">
                Chọn nút <strong>Sửa</strong> ở danh sách bên cạnh để cập nhật tiêu đề, nội dung, ảnh, video, nguồn tham khảo và trạng thái xuất bản / xác minh chuyên môn.
              </p>
            )}
          </article>

          <article className="body">
            <h2>Danh sách bài học sinh kế ({livelihoodItems.length})</h2>
            {livelihoodItems.map(item => (
              <div key={String(item.id)} className="admin-row">
                <div>
                  <strong>{String(item.title)}</strong>{' '}
                  <small className="muted">
                    ({String(item.domain)} · {item.status === 'draft' ? 'Bản nháp' : 'Đã xuất bản'} ·{' '}
                    {item.verificationStatus === 'verified' ? 'Đã xác minh' : 'Chờ xác minh'})
                  </small>
                  {item.videoUrl ? <small className="muted"> · 🎬 Có video</small> : null}
                </div>
                <div className="tabs">
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => {
                      setEditingLivId(String(item.id));
                      setLivDomain(String(item.domain ?? 'livestock'));
                      setLivTitle(String(item.title ?? ''));
                      setLivSubtitle(String(item.subtitle ?? ''));
                      setLivSummary(String(item.summary ?? ''));
                      setLivImage(String(item.image ?? ''));
                      setLivVideoUrl(String(item.videoUrl ?? ''));
                      setLivSourceTitle(String(item.sourceTitle ?? ''));
                      setLivSourceUrl(String(item.sourceUrl ?? ''));
                      setLivStatus(item.status === 'draft' ? 'draft' : 'published');
                      setLivVerification(
                        item.verificationStatus === 'verified' ? 'verified' : 'pending_verification',
                      );
                      setLivVerificationNote(String(item.verificationNote ?? ''));
                    }}
                  >
                    Sửa
                  </button>
                </div>
              </div>
            ))}
          </article>
        </section>
      )}

      {tab === 'phrases' && canEdit && (
        <section className="cms-grid">
          <article className="body">
            <h2>{editingPhraseId ? `Sửa hội thoại: ${editingPhraseId}` : 'Chọn cặp hội thoại để chỉnh sửa'}</h2>
            {editingPhraseId ? (
              <form
                className="auth-form"
                onSubmit={async (e: FormEvent<HTMLFormElement>) => {
                  e.preventDefault();
                  setNotice(null);
                  const res = await fetch('/api/admin/content/phrases', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                      id: editingPhraseId,
                      q_vi: phrQVi,
                      q_en: phrQEn,
                      q_zh: phrQZh,
                      q_pinyin: phrQPinyin,
                      a_vi: phrAVi,
                      a_en: phrAEn,
                      a_zh: phrAZh,
                      a_pinyin: phrAPinyin,
                      status: phrStatus,
                      verificationStatus: phrVerification,
                    }),
                  });
                  const data = await res.json().catch(() => null);
                  if (res.ok && data?.ok) {
                    setNotice({ kind: 'ok', text: `Đã cập nhật hội thoại ${editingPhraseId}.` });
                    setEditingPhraseId(null);
                    await loadPhrases();
                    await refreshContent();
                  } else {
                    setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể cập nhật hội thoại.' });
                  }
                }}
              >
                <label className="field"><span>Câu hỏi (VI)</span><input type="text" value={phrQVi} onChange={e => setPhrQVi(e.target.value)} required /></label>
                <label className="field"><span>Question (EN)</span><input type="text" value={phrQEn} onChange={e => setPhrQEn(e.target.value)} required /></label>
                <label className="field"><span>提问 (中文)</span><input type="text" value={phrQZh} onChange={e => setPhrQZh(e.target.value)} required /></label>
                <label className="field"><span>Pinyin (提问)</span><input type="text" value={phrQPinyin} onChange={e => setPhrQPinyin(e.target.value)} /></label>
                <label className="field"><span>Trả lời (VI)</span><input type="text" value={phrAVi} onChange={e => setPhrAVi(e.target.value)} required /></label>
                <label className="field"><span>Answer (EN)</span><input type="text" value={phrAEn} onChange={e => setPhrAEn(e.target.value)} required /></label>
                <label className="field"><span>回答 (中文)</span><input type="text" value={phrAZh} onChange={e => setPhrAZh(e.target.value)} required /></label>
                <label className="field"><span>Pinyin (回答)</span><input type="text" value={phrAPinyin} onChange={e => setPhrAPinyin(e.target.value)} /></label>
                <label className="field">
                  <span>Xuất bản</span>
                  <select value={phrStatus} onChange={e => setPhrStatus(e.target.value as 'published' | 'draft')}>
                    <option value="published">Đã xuất bản</option>
                    <option value="draft">Bản nháp</option>
                  </select>
                </label>
                <label className="field">
                  <span>Xác minh</span>
                  <select value={phrVerification} onChange={e => setPhrVerification(e.target.value as 'pending_verification' | 'verified')}>
                    <option value="verified">Đã xác minh</option>
                    <option value="pending_verification">Chờ xác minh</option>
                  </select>
                </label>
                <div className="tabs">
                  <button type="submit" className="button primary">Lưu hội thoại</button>
                  <button type="button" onClick={() => setEditingPhraseId(null)}>Hủy</button>
                </div>
              </form>
            ) : (
              <p className="muted">Chọn <strong>Sửa</strong> ở danh sách 21 cặp hội thoại Việt – Anh – Trung bên cạnh.</p>
            )}
          </article>

          <article className="body">
            <h2>Danh sách hội thoại 3 ngôn ngữ ({phraseItems.length})</h2>
            {phraseItems.map(p => (
              <div key={String(p.id)} className="admin-row">
                <div>
                  <strong>{String(p.q_vi)}</strong>
                  <div><small className="muted">{String(p.q_en)} · {String(p.q_zh)}</small></div>
                </div>
                <button
                  type="button"
                  className="btn-compact"
                  onClick={() => {
                    setEditingPhraseId(String(p.id));
                    setPhrQVi(String(p.q_vi ?? ''));
                    setPhrQEn(String(p.q_en ?? ''));
                    setPhrQZh(String(p.q_zh ?? ''));
                    setPhrQPinyin(String(p.q_pinyin ?? ''));
                    setPhrAVi(String(p.a_vi ?? ''));
                    setPhrAEn(String(p.a_en ?? ''));
                    setPhrAZh(String(p.a_zh ?? ''));
                    setPhrAPinyin(String(p.a_pinyin ?? ''));
                    setPhrStatus(p.status === 'draft' ? 'draft' : 'published');
                    setPhrVerification(p.verificationStatus === 'verified' ? 'verified' : 'pending_verification');
                  }}
                >
                  Sửa
                </button>
              </div>
            ))}
          </article>
        </section>
      )}

      {tab === 'audit' && canModerate && (
        <section className="body">
          <h2>Nhật ký hệ thống (Audit log)</h2>
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Người thực hiện</th>
                  <th>Hành động</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map(log => (
                  <tr key={String(log.id)}>
                    <td>{new Date(String(log.created_at)).toLocaleString('vi-VN')}</td>
                    <td>{log.actor_username ? `@${String(log.actor_username)}` : 'system'}</td>
                    <td>{String(log.action)}</td>
                    <td>
                      {log.target_type ? `${String(log.target_type)}:${String(log.target_id ?? '')}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
