import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';

export interface MediaItem {
  id: string;
  mediaKind: 'image' | 'video';
  mimeType: string;
  sizeBytes?: number;
  moderationStatus: string;
  url: string;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

/**
 * Re-encodes images through an offscreen canvas to strip EXIF GPS/device metadata
 * and keep upload sizes modest before sending to R2.
 */
async function prepareImageFile(file: File): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc ảnh.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, outMime, 0.84));
    if (!blob) return file;
    const ext = outMime === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `upload.${ext}`, { type: outMime });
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

  async function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const rawFile = event.target.files?.[0];
    event.target.value = '';
    if (!rawFile) return;
    if (items.length >= maxItems) {
      setNotice({ kind: 'error', text: `Tối đa ${maxItems} tệp ảnh/video cho mỗi nội dung.` });
      return;
    }

    const isImage = ['image/jpeg', 'image/png', 'image/webp'].includes(rawFile.type);
    const isVideo = rawFile.type === 'video/mp4';
    if (!isImage && !isVideo) {
      setNotice({ kind: 'error', text: 'Chỉ hỗ trợ ảnh JPEG, PNG, WebP (≤5 MB) và video MP4 (≤20 MB).' });
      return;
    }

    setNotice(null);
    let fileToUpload = rawFile;
    if (isImage) {
      try {
        fileToUpload = await prepareImageFile(rawFile);
      } catch {
        setNotice({ kind: 'error', text: 'Không thể xử lý ảnh này.' });
        return;
      }
      if (fileToUpload.size > MAX_IMAGE_BYTES) {
        setNotice({ kind: 'error', text: 'Ảnh sau khi nén vẫn vượt quá 5 MB.' });
        return;
      }
    } else if (fileToUpload.size > MAX_VIDEO_BYTES) {
      setNotice({ kind: 'error', text: 'Video vượt quá giới hạn 20 MB.' });
      return;
    }

    const form = new FormData();
    form.append('file', fileToUpload);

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
          setNotice({ kind: 'error', text: data?.error?.message ?? 'Tải tệp thất bại.' });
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
      <div className="tabs" style={{ margin: '.4rem 0' }}>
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
      </div>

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
