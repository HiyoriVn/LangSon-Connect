import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

export interface MediaItem {
  id: string;
  mediaKind: 'image' | 'video';
  mimeType: string;
  sizeBytes?: number;
  moderationStatus: string;
  url: string;
}

export function useMediaUploadEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/media/capabilities', { signal: controller.signal })
      .then(async response => response.ok && (await response.json())?.uploadEnabled === true)
      .then(setEnabled)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return enabled;
}

const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB after compression (KV Free)
const MAX_VIDEO_BYTES = 5 * 1024 * 1024; // 5 MB community video cap (KV Free)
const MAX_VIDEO_DURATION_SECONDS = 60; // 60s community video cap

/**
 * Re-encodes images through an offscreen canvas to strip EXIF GPS/device metadata
 * and iteratively compress post/review images below 500 KB.
 */
async function prepareImageFile(file: File, maxBytes = MAX_IMAGE_BYTES): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc ảnh.'));
      el.src = objectUrl;
    });

    const maxDim = 1440;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.82, 0.68, 0.56, 0.44, 0.34];
    let bestBlob: Blob | null = null;
    for (const q of qualities) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', q));
      if (blob) {
        bestBlob = blob;
        if (blob.size <= maxBytes) break;
      }
    }
    if (!bestBlob) return file;
    return new File([bestBlob], 'upload.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function readVideoDuration(file: File): Promise<number | null> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await new Promise<number | null>(resolve => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => resolve(Number.isFinite(video.duration) ? video.duration : null);
      video.onerror = () => resolve(null);
      video.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function MediaUploader({
  items,
  onChange,
  maxItems = 4,
}: {
  items: MediaItem[];
  onChange: (next: MediaItem[]) => void;
  maxItems?: number;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const uploadEnabled = useMediaUploadEnabled();

  async function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0];
    event.target.value = '';
    if (!rawFile || !uploadEnabled) return;
    if (items.length >= maxItems) {
      setNotice({ kind: 'error', text: `Tối đa ${maxItems} tệp ảnh/video cho mỗi nội dung.` });
      return;
    }

    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(rawFile.type);
    const isVideo = rawFile.type === 'video/mp4';
    if (!isImage && !isVideo) {
      setNotice({ kind: 'error', text: 'Chỉ hỗ trợ ảnh JPEG, PNG, WebP (≤ 500 KB sau nén) và video MP4 (≤ 5 MB, ≤ 60 giây).' });
      return;
    }

    setNotice(null);
    let fileToUpload = rawFile;
    let videoDuration: number | null = null;
    if (isImage) {
      try {
        fileToUpload = await prepareImageFile(rawFile, MAX_IMAGE_BYTES);
      } catch {
        setNotice({ kind: 'error', text: 'Không thể xử lý ảnh này.' });
        return;
      }
      if (fileToUpload.size > MAX_IMAGE_BYTES) {
        setNotice({ kind: 'error', text: 'Ảnh sau khi nén vẫn vượt quá 500 KB. Vui lòng chọn ảnh nhỏ hơn.' });
        return;
      }
    } else {
      if (fileToUpload.size > MAX_VIDEO_BYTES) {
        setNotice({ kind: 'error', text: 'Video cộng đồng vượt quá giới hạn 5 MB.' });
        return;
      }
      videoDuration = await readVideoDuration(fileToUpload);
      if (videoDuration !== null && videoDuration > MAX_VIDEO_DURATION_SECONDS) {
        setNotice({ kind: 'error', text: 'Video cộng đồng vượt quá thời lượng tối đa 60 giây.' });
        return;
      }
    }

    const form = new FormData();
    form.append('file', fileToUpload);
    if (videoDuration !== null) form.append('durationSec', String(Math.round(videoDuration)));

    setProgress(0);
    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;

    xhr.upload.onprogress = e => {
      if (e.lengthComputable) {
        setProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      xhrRef.current = null;
      setProgress(null);
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data?.ok && data.media) {
          onChange([...items, data.media as MediaItem]);
          setNotice({ kind: 'ok', text: 'Đã tải lên tệp media (sẽ đi kèm kiểm duyệt nội dung).' });
        } else {
          setNotice({
            kind: 'error',
            text: xhr.status >= 500 ? 'Tính năng đính kèm hiện chưa khả dụng.' : data?.error?.message ?? 'Tải tệp thất bại.',
          });
        }
      } catch {
        setNotice({ kind: 'error', text: 'Phản hồi tải tệp không hợp lệ.' });
      }
    };

    xhr.onerror = () => {
      xhrRef.current = null;
      setProgress(null);
      setNotice({ kind: 'error', text: 'Lỗi kết nối khi tải tệp.' });
    };

    xhr.onabort = () => {
      xhrRef.current = null;
      setProgress(null);
      setNotice({ kind: 'ok', text: 'Đã hủy tải tệp.' });
    };

    xhr.open('POST', '/api/media/upload');
    xhr.withCredentials = true;
    xhr.send(form);
  }

  function cancelUpload() {
    xhrRef.current?.abort();
  }

  async function removeItem(mediaId: string) {
    setNotice(null);
    await fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
    }).catch(() => {});
    onChange(items.filter(m => m.id !== mediaId));
  }

  return (
    <div className="media-uploader">
      {uploadEnabled && <div className="tabs" style={{ margin: '.4rem 0' }}>
        <label className="button btn-compact">
          📎 Đính kèm ảnh / video MP4 ({items.length}/{maxItems})
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4"
            hidden
            disabled={progress !== null || items.length >= maxItems}
            onChange={handleSelect}
          />
        </label>
        {progress !== null && (
          <>
            <span className="muted">Đang tải lên: {progress}%</span>
            <button type="button" className="btn-compact" onClick={cancelUpload}>
              Hủy
            </button>
          </>
        )}
      </div>}

      {notice && (
        <p className={notice.kind === 'error' ? 'form-error' : 'form-ok'} role="status">
          {notice.text}
        </p>
      )}

      {items.length > 0 && (
        <div className="media-grid">
          {items.map(item => (
            <div key={item.id} className="media-thumb">
              {item.mediaKind === 'image' ? (
                <img src={item.url} alt="Xem trước ảnh đính kèm" loading="lazy" />
              ) : (
                <video src={item.url} controls muted preload="metadata" />
              )}
              <button
                type="button"
                className="btn-compact"
                onClick={() => void removeItem(item.id)}
              >
                Xóa tệp
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MediaGallery({ items }: { items?: MediaItem[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="media-grid">
      {items.map(item => (
        <div key={item.id} className="media-thumb">
          {item.mediaKind === 'image' ? (
            <img src={item.url} alt="Ảnh đính kèm từ cộng đồng" loading="lazy" />
          ) : (
            <video src={item.url} controls preload="metadata" />
          )}
        </div>
      ))}
    </div>
  );
}
