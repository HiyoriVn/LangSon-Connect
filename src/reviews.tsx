import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ROLE_LABELS, UserAvatar, useAuth } from './auth';
import type { UserRole } from './auth';
import { route } from './content';
import { MediaGallery, MediaUploader } from './media';
import type { MediaItem } from './media';

export interface ReviewSummary {
  itemType: string;
  itemId: string;
  reviewCount: number;
  averageRating: number;
}

interface ReviewItem {
  id: string;
  itemType: 'places' | 'food';
  itemId: string;
  rating: number;
  comment: string;
  moderationStatus: 'pending' | 'approved' | 'rejected' | 'hidden';
  moderationNote: string | null;
  createdAt: string;
  updatedAt: string;
  media?: MediaItem[];
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    role: UserRole;
  };
}

export function useReviewSummaries(itemType: 'places' | 'food' | null) {
  const [summaries, setSummaries] = useState<Record<string, ReviewSummary>>({});

  useEffect(() => {
    if (!itemType) return;
    let active = true;
    fetch(`/api/reviews?summary=1&itemType=${encodeURIComponent(itemType)}`, {
      credentials: 'same-origin',
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (active && data?.ok && data.summaries) {
          setSummaries(data.summaries as Record<string, ReviewSummary>);
        }
      })
      .catch(() => {
        // Ignore when running static-only preview
      });
    return () => {
      active = false;
    };
  }, [itemType]);

  return summaries;
}

export function ReviewSummaryBadge({ summary }: { summary?: ReviewSummary }) {
  if (!summary || summary.reviewCount === 0) {
    return <p className="review-summary-line muted">Chưa có đánh giá công khai</p>;
  }
  return (
    <p className="review-summary-line">
      <strong className="star-score">★ {summary.averageRating.toFixed(1)}/5</strong>{' '}
      <small className="muted">({summary.reviewCount} đánh giá đã duyệt)</small>
    </p>
  );
}

const MOD_LABELS: Record<string, string> = {
  pending: 'Chờ kiểm duyệt',
  approved: 'Đã công bố',
  rejected: 'Chưa được duyệt',
  hidden: 'Đã ẩn',
};

export function ItemReviews({
  itemType,
  itemId,
}: {
  itemType: 'places' | 'food';
  itemId: string;
}) {
  const { status, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<{ reviewCount: number; averageRating: number }>({
    reviewCount: 0,
    averageRating: 0,
  });
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [myReview, setMyReview] = useState<ReviewItem | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewMedia, setReviewMedia] = useState<MediaItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportDetails, setReportDetails] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/reviews?itemType=${encodeURIComponent(itemType)}&itemId=${encodeURIComponent(itemId)}`,
        { credentials: 'same-origin' },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error?.message ?? 'Không thể tải đánh giá lúc này.');
      } else {
        setSummary(data.summary ?? { reviewCount: 0, averageRating: 0 });
        setReviews(data.reviews ?? []);
        setMyReview(data.myReview ?? null);
        if (data.myReview) {
          setRating(data.myReview.rating);
          setComment(data.myReview.comment ?? '');
          setReviewMedia(Array.isArray(data.myReview.media) ? (data.myReview.media as MediaItem[]) : []);
        } else {
          setReviewMedia([]);
        }
      }
    } catch {
      setError('Dịch vụ đánh giá chưa sẵn sàng trong môi trường tĩnh.');
    } finally {
      setLoading(false);
    }
  }, [itemType, itemId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setNotice({ kind: 'error', text: 'Vui lòng chọn từ 1 đến 5 sao.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/reviews', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          itemType,
          itemId,
          rating,
          comment: comment.trim(),
          mediaIds: reviewMedia.map(m => m.id),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi đánh giá.' });
      } else {
        const statusMsg =
          data.review?.moderationStatus === 'pending'
            ? 'Đã lưu đánh giá của bạn (đang chờ kiểm duyệt trước khi hiển thị công khai).'
            : 'Đã đăng đánh giá công khai.';
        setNotice({ kind: 'ok', text: statusMsg });
        setReviewMedia([]);
        await load();
      }
    } catch {
      setNotice({ kind: 'error', text: 'Lỗi kết nối khi gửi đánh giá.' });
    } finally {
      setSaving(false);
    }
  }

  async function deleteMyReview(id: string) {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      if (res.ok) {
        setMyReview(null);
        setRating(0);
        setComment('');
        setNotice({ kind: 'ok', text: 'Đã xóa đánh giá của bạn.' });
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitReport(reviewId: string) {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        targetType: 'review',
        targetId: reviewId,
        reason: reportReason,
        details: reportDetails.trim(),
      }),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      setReportingId(null);
      setReportDetails('');
      setNotice({ kind: 'ok', text: 'Đã gửi báo cáo vi phạm cho kiểm duyệt viên.' });
    } else {
      setNotice({ kind: 'error', text: data?.error?.message ?? 'Không thể gửi báo cáo.' });
    }
  }

  return (
    <section className="reviews-block" aria-label="Đánh giá công khai">
      <div className="section-heading">
        <h3>Đánh giá từ cộng đồng</h3>
        <ReviewSummaryBadge summary={{ itemType, itemId, ...summary }} />
      </div>

      {status === 'authenticated' && user ? (
        <form className="auth-form review-form" onSubmit={submitReview}>
          <fieldset className="rating">
            <legend>{myReview ? 'Cập nhật đánh giá của bạn' : 'Đánh giá của bạn (1–5 sao)'}</legend>
            <div className="stars">
              {[1, 2, 3, 4, 5].map(stars => (
                <label key={stars} className={stars <= rating ? 'filled' : ''}>
                  <input
                    type="radio"
                    name={`review-${itemId}`}
                    value={stars}
                    checked={rating === stars}
                    onChange={() => setRating(stars)}
                    aria-label={`${stars} sao`}
                  />
                  <span aria-hidden="true">★</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field">
            <span>Nhận xét trải nghiệm (tùy chọn, tối đa 1000 ký tự)</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Chia sẻ cảm nhận thực tế của bạn để giúp du khách khác…"
            />
          </label>
          <MediaUploader items={reviewMedia} onChange={setReviewMedia} maxItems={2} />
          {myReview && myReview.moderationStatus !== 'approved' && (
            <p className="status-pill status-pending">
              Trạng thái đánh giá của bạn: {MOD_LABELS[myReview.moderationStatus] ?? myReview.moderationStatus}
              {myReview.moderationNote ? ` · ${myReview.moderationNote}` : ''}
            </p>
          )}
          {notice && (
            <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
              {notice.text}
            </p>
          )}
          <div className="tabs">
            <button type="submit" disabled={saving}>
              {saving ? 'Đang lưu…' : myReview ? 'Cập nhật đánh giá' : 'Gửi đánh giá'}
            </button>
            {myReview && (
              <button type="button" disabled={saving} onClick={() => void deleteMyReview(myReview.id)}>
                Xóa đánh giá
              </button>
            )}
          </div>
        </form>
      ) : (
        <p className="muted">
          <a href={route('account')}>Đăng nhập</a> để gửi đánh giá 1–5 sao và nhận xét cho mục này.
        </p>
      )}

      {loading ? (
        <p role="status">Đang tải danh sách đánh giá…</p>
      ) : error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : reviews.length === 0 ? (
        <p className="muted">Chưa có đánh giá nào được công bố cho mục này.</p>
      ) : (
        <div className="review-list">
          {reviews.map(item => (
            <article key={item.id} className="review-item">
              <div className="post-meta">
                <UserAvatar user={item.author} size="sm" />
                <div>
                  <strong>{item.author.displayName}</strong>{' '}
                  <small className="muted">
                    @{item.author.username} · {ROLE_LABELS[item.author.role]}
                  </small>
                </div>
                <strong className="star-score" aria-label={`${item.rating} trên 5 sao`}>
                  {'★'.repeat(item.rating)}
                  {'☆'.repeat(5 - item.rating)}
                </strong>
              </div>
              {item.comment && <p className="pre-wrap">{item.comment}</p>}
              <MediaGallery items={item.media} />
              <div className="post-actions">
                <small className="muted">{new Date(item.updatedAt).toLocaleDateString('vi-VN')}</small>
                {user && user.id !== item.author.id && (
                  <button
                    type="button"
                    className="btn-compact"
                    onClick={() => setReportingId(reportingId === item.id ? null : item.id)}
                  >
                    Báo cáo
                  </button>
                )}
              </div>
              {reportingId === item.id && (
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
                  <button type="button" onClick={() => void submitReport(item.id)}>
                    Gửi báo cáo
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
