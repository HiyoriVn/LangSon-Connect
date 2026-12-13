import { MAX_VIDEO_DURATION_SECONDS, parseByteRange } from './media';
import type { Env } from './types';

export interface MediaUploadInput {
  key: string;
  bytes: Uint8Array;
  mimeType: string;
  mediaKind: 'image' | 'video';
  ownerId: string;
  mediaId: string;
}

export interface MediaFetchResult {
  body: ReadableStream<Uint8Array> | ArrayBuffer;
  contentType: string;
  status: number;
  contentRange?: string | null;
  acceptRanges?: string | null;
  contentLength?: number | null;
}

export interface MediaStorageProvider {
  readonly name: 'kv' | 'cloudinary' | 'r2' | 'disabled';
  isConfigured(): boolean;
  upload(input: MediaUploadInput): Promise<{ storageKey: string }>;
  get(
    storageKey: string,
    opts: { mimeType: string; mediaKind: 'image' | 'video'; rangeHeader?: string | null },
  ): Promise<MediaFetchResult | null>;
  delete(storageKey: string, mediaKind: 'image' | 'video'): Promise<void>;
}

export async function sha1Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-1', data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string,
): Promise<string> {
  const canonical = Object.keys(params)
    .filter(k => params[k] !== '' && params[k] !== undefined)
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&');
  return sha1Hex(`${canonical}${apiSecret}`);
}

export function parseCloudinaryStorageKey(
  storageKey: string,
): { resourceType: 'image' | 'video'; publicId: string; format: string } | null {
  if (!storageKey.startsWith('cld:')) return null;
  const parts = storageKey.split(':');
  if (parts.length < 4) return null;
  const resourceType = parts[1] === 'video' ? 'video' : 'image';
  const format = parts[2];
  const publicId = parts.slice(3).join(':');
  if (!publicId || !format) return null;
  return { resourceType, publicId, format };
}

export class MediaValidationError extends Error {}

export class CloudinaryMediaProvider implements MediaStorageProvider {
  readonly name = 'cloudinary' as const;
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly fetchImpl: typeof fetch;

  constructor(
    config: { cloudName: string; apiKey: string; apiSecret: string },
    fetchImpl: typeof fetch = fetch,
  ) {
    this.cloudName = config.cloudName.trim();
    this.apiKey = config.apiKey.trim();
    this.apiSecret = config.apiSecret.trim();
    this.fetchImpl = fetchImpl;
  }

  isConfigured(): boolean {
    return Boolean(this.cloudName && this.apiKey && this.apiSecret);
  }

  async upload(input: MediaUploadInput): Promise<{ storageKey: string }> {
    const resourceType = input.mediaKind === 'video' ? 'video' : 'image';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const folder = `langson-connect/uploads/${input.ownerId}`;
    const publicId = input.mediaId;
    const type = 'authenticated';

    const signature = await signCloudinaryParams(
      { folder, public_id: publicId, timestamp, type },
      this.apiSecret,
    );

    const form = new FormData();
    const copy = new Uint8Array(input.bytes.byteLength);
    copy.set(input.bytes);
    form.append('file', new Blob([copy.buffer], { type: input.mimeType }), `${input.mediaId}`);
    form.append('api_key', this.apiKey);
    form.append('timestamp', timestamp);
    form.append('folder', folder);
    form.append('public_id', publicId);
    form.append('type', type);
    form.append('signature', signature);

    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.cloudName)}/${resourceType}/upload`;
    const res = await this.fetchImpl(url, { method: 'POST', body: form });
    if (!res.ok) {
      throw new Error(`Cloudinary upload failed (${res.status})`);
    }
    const payload = (await res.json()) as { public_id?: string; format?: string; duration?: number };
    const storedPublicId = payload.public_id ?? `${folder}/${publicId}`;
    const format = payload.format ?? (input.mediaKind === 'video' ? 'mp4' : 'jpg');
    const storageKey = `cld:${resourceType}:${format}:${storedPublicId}`;
    if (resourceType === 'video' && (
      typeof payload.duration !== 'number' || !Number.isFinite(payload.duration) ||
      payload.duration <= 0 || payload.duration > MAX_VIDEO_DURATION_SECONDS
    )) {
      await this.delete(storageKey, 'video');
      throw new MediaValidationError('Cloudinary could not verify an allowed video duration');
    }
    return { storageKey };
  }

  async get(
    storageKey: string,
    opts: { mimeType: string; mediaKind: 'image' | 'video'; rangeHeader?: string | null },
  ): Promise<MediaFetchResult | null> {
    const parsed = parseCloudinaryStorageKey(storageKey);
    if (!parsed) return null;

    const timestamp = String(Math.floor(Date.now() / 1000));
    const expiresAt = String(Math.floor(Date.now() / 1000) + 60);
    const params: Record<string, string> = {
      expires_at: expiresAt,
      format: parsed.format,
      public_id: parsed.publicId,
      timestamp,
      type: 'authenticated',
    };
    const signature = await signCloudinaryParams(params, this.apiSecret);
    const qs = new URLSearchParams({ ...params, api_key: this.apiKey, signature });
    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.cloudName)}/${parsed.resourceType}/download?${qs.toString()}`;

    const reqHeaders = new Headers();
    if (opts.rangeHeader) reqHeaders.set('Range', opts.rangeHeader);

    const res = await this.fetchImpl(url, { method: 'GET', headers: reqHeaders });
    if (res.status === 404) return null;
    if (!res.ok && res.status !== 206) {
      throw new Error(`Cloudinary fetch failed (${res.status})`);
    }
    const body = res.body ?? (await res.arrayBuffer());
    return {
      body,
      contentType: res.headers.get('Content-Type') ?? opts.mimeType,
      status: res.status === 206 ? 206 : 200,
      contentRange: res.headers.get('Content-Range'),
      acceptRanges: res.headers.get('Accept-Ranges'),
    };
  }

  async delete(storageKey: string, mediaKind: 'image' | 'video'): Promise<void> {
    const parsed = parseCloudinaryStorageKey(storageKey);
    if (!parsed) return;
    const resourceType = parsed.resourceType || (mediaKind === 'video' ? 'video' : 'image');
    const timestamp = String(Math.floor(Date.now() / 1000));
    const type = 'authenticated';
    const invalidate = 'true';

    const signature = await signCloudinaryParams(
      { invalidate, public_id: parsed.publicId, timestamp, type },
      this.apiSecret,
    );

    const body = new URLSearchParams({
      api_key: this.apiKey,
      invalidate,
      public_id: parsed.publicId,
      signature,
      timestamp,
      type,
    });

    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(this.cloudName)}/${resourceType}/destroy`;
    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!response.ok) throw new Error('Cloudinary delete failed');
    const result = (await response.json()) as { result?: string };
    if (result.result !== 'ok' && result.result !== 'not found') throw new Error('Cloudinary delete failed');
  }
}

export class R2MediaProvider implements MediaStorageProvider {
  readonly name = 'r2' as const;
  private readonly bucket: R2Bucket;

  constructor(bucket: R2Bucket) {
    this.bucket = bucket;
  }

  isConfigured(): boolean {
    return true;
  }

  async upload(input: MediaUploadInput): Promise<{ storageKey: string }> {
    const copy = new Uint8Array(input.bytes.byteLength);
    copy.set(input.bytes);
    await this.bucket.put(input.key, copy.buffer, {
      httpMetadata: {
        contentType: input.mimeType,
        cacheControl: 'private, max-age=3600',
      },
      customMetadata: {
        ownerId: input.ownerId,
        mediaId: input.mediaId,
      },
    });
    return { storageKey: input.key };
  }

  async get(
    storageKey: string,
    opts: { mimeType: string; mediaKind: 'image' | 'video'; rangeHeader?: string | null },
  ): Promise<MediaFetchResult | null> {
    const obj = await this.bucket.get(storageKey);
    if (!obj) return null;
    return {
      body: obj.body,
      contentType: opts.mimeType,
      status: 200,
    };
  }

  async delete(storageKey: string): Promise<void> {
    await this.bucket.delete(storageKey);
  }
}

export class KVMediaProvider implements MediaStorageProvider {
  readonly name = 'kv' as const;
  private readonly kv: KVNamespace;

  constructor(kv: KVNamespace) {
    this.kv = kv;
  }

  isConfigured(): boolean {
    return true;
  }

  async upload(input: MediaUploadInput): Promise<{ storageKey: string }> {
    const storageKey = input.key.startsWith('kv:') ? input.key : `kv:${input.key}`;
    const copy = new Uint8Array(input.bytes.byteLength);
    copy.set(input.bytes);
    await this.kv.put(storageKey, copy.buffer, {
      metadata: {
        mimeType: input.mimeType,
        mediaKind: input.mediaKind,
        sizeBytes: input.bytes.byteLength,
        ownerId: input.ownerId,
        mediaId: input.mediaId,
      },
    });
    return { storageKey };
  }

  async get(
    storageKey: string,
    opts: { mimeType: string; mediaKind: 'image' | 'video'; rangeHeader?: string | null },
  ): Promise<MediaFetchResult | null> {
    const buffer = await this.kv.get(storageKey, 'arrayBuffer');
    if (!buffer) return null;
    const size = buffer.byteLength;
    if (opts.rangeHeader) {
      const range = parseByteRange(opts.rangeHeader, size);
      if (!range) {
        return {
          body: new ArrayBuffer(0),
          contentType: opts.mimeType,
          status: 416,
          contentRange: `bytes */${size}`,
          acceptRanges: 'bytes',
          contentLength: 0,
        };
      }
      const [start, end] = range;
      const slice = buffer.slice(start, end + 1);
      return {
        body: slice,
        contentType: opts.mimeType,
        status: 206,
        contentRange: `bytes ${start}-${end}/${size}`,
        acceptRanges: 'bytes',
        contentLength: slice.byteLength,
      };
    }
    return {
      body: buffer,
      contentType: opts.mimeType,
      status: 200,
      acceptRanges: 'bytes',
      contentLength: size,
    };
  }

  async delete(storageKey: string): Promise<void> {
    await this.kv.delete(storageKey);
  }
}

export class DisabledMediaProvider implements MediaStorageProvider {
  readonly name = 'disabled' as const;
  isConfigured(): boolean {
    return false;
  }
  async upload(): Promise<{ storageKey: string }> {
    throw new Error('MEDIA_NOT_CONFIGURED');
  }
  async get(): Promise<MediaFetchResult | null> {
    return null;
  }
  async delete(): Promise<void> {
    // no-op
  }
}

export function resolveMediaStorage(env: Env, preferredKey?: string): MediaStorageProvider {
  const kv = env.MEDIA_KV ? new KVMediaProvider(env.MEDIA_KV) : null;
  const hasCloudinary = Boolean(
    env.CLOUDINARY_CLOUD_NAME?.trim() && env.CLOUDINARY_API_KEY?.trim() && env.CLOUDINARY_API_SECRET?.trim(),
  );
  const cloudinary = hasCloudinary
    ? new CloudinaryMediaProvider({
        cloudName: env.CLOUDINARY_CLOUD_NAME!,
        apiKey: env.CLOUDINARY_API_KEY!,
        apiSecret: env.CLOUDINARY_API_SECRET!,
      })
    : null;
  const r2 = env.MEDIA ? new R2MediaProvider(env.MEDIA) : null;

  // When reading or deleting an existing object, route by its storage key prefix first
  if (preferredKey?.startsWith('kv:')) {
    return kv ?? new DisabledMediaProvider();
  }
  if (preferredKey?.startsWith('cld:')) {
    return cloudinary ?? new DisabledMediaProvider();
  }
  if (preferredKey) return r2 ?? new DisabledMediaProvider();

  const configured = (env.MEDIA_PROVIDER ?? '').trim().toLowerCase();
  if (configured === 'kv') {
    return kv ?? new DisabledMediaProvider();
  }
  if (configured === 'cloudinary') {
    return cloudinary ?? new DisabledMediaProvider();
  }
  if (configured === 'r2') {
    return r2 ?? new DisabledMediaProvider();
  }
  return kv ?? cloudinary ?? r2 ?? new DisabledMediaProvider();
}
