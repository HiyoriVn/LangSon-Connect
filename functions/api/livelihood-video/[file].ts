import { sha256Hex } from '../../_lib/crypto';
import { errorResponse, getClientIp, requireDb } from '../../_lib/http';
import { consumeRateLimit } from '../../_lib/rateLimit';
import type { Env } from '../../_lib/types';

// These lengths describe the five versioned MP4s in public/assets/videos/livelihood.
const videos = new Map([
  ['carp.mp4', 4592573],
  ['goat.mp4', 7058179],
  ['grass-carp.mp4', 5680555],
  ['pig.mp4', 4778922],
  ['rabbit.mp4', 9740052],
]);

function parseRange(header: string, size: number): [number, number] | null {
  const match = /^bytes=(\d{0,16})-(\d{0,16})$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const first = Number(match[1]);
  const last = Number(match[2]);
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last)) return null;
  if (!match[1]) return last > 0 ? [Math.max(0, size - last), size - 1] : null;
  const end = match[2] ? Math.min(last, size - 1) : size - 1;
  return first <= end ? [first, end] : null;
}

async function streamRange(
  source: ReadableStream<Uint8Array>,
  destination: WritableStream<Uint8Array>,
  skip: number,
  length: number,
): Promise<void> {
  const reader = source.getReader();
  const writer = destination.getWriter();
  try {
    while (length > 0) {
      const { value, done } = await reader.read();
      if (done) throw new Error('Static video ended before the requested range');
      const offset = Math.min(skip, value.length);
      skip -= offset;
      const bytes = value.subarray(offset, offset + length);
      if (bytes.length > 0) {
        await writer.write(bytes);
        length -= bytes.length;
      }
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error).catch(() => {});
  } finally {
    await reader.cancel().catch(() => {});
  }
}

export const onRequest: PagesFunction<Env> = async context => {
  const { request, env } = context;
  const file = context.params.file;
  const size = typeof file === 'string' ? videos.get(file) : undefined;
  if (size === undefined) return new Response(null, { status: 404 });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  if (env.LIVELIHOOD_VIDEO_PAUSED === 'true') {
    return errorResponse(503, 'VIDEO_PAUSED', 'Video sinh kế đang tạm ngừng phân phối.');
  }

  const db = requireDb(env);
  if (db instanceof Response) return db;
  const ip = await sha256Hex(getClientIp(request));
  const rate = await consumeRateLimit(db, `livelihood-video:ip:${ip}`, 90, 60);
  if (!rate.allowed) {
    return errorResponse(429, 'RATE_LIMITED', 'Bạn đã tải video quá nhiều lần.', undefined, {
      'Retry-After': String(rate.retryAfter),
    });
  }

  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Content-Type': 'video/mp4',
    'Content-Length': String(size),
  });
  // HTTP Range only modifies GET. Without a validator, If-Range falls back to a full GET.
  if (request.method === 'HEAD') return new Response(null, { headers });
  const rangeHeader = request.headers.has('If-Range') ? null : request.headers.get('Range');
  const range = rangeHeader === null ? null : parseRange(rangeHeader, size);
  if (rangeHeader !== null && range === null) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }

  const upstream = await env.ASSETS.fetch(new Request(new URL(`/assets/videos/livelihood/${file}`, request.url), {
    headers: { 'Accept-Encoding': 'identity' },
  }));
  const encoding = upstream.headers.get('Content-Encoding');
  const upstreamLength = upstream.headers.get('Content-Length');
  if (upstream.status !== 200 || !upstream.body ||
      !upstream.headers.get('Content-Type')?.startsWith('video/mp4') ||
      (upstreamLength !== null && upstreamLength !== String(size)) ||
      (encoding !== null && encoding !== 'identity')) {
    console.warn('Livelihood video asset unavailable', { file, status: upstream.status, upstreamLength, encoding });
    await upstream.body?.cancel();
    return errorResponse(502, 'VIDEO_UNAVAILABLE', 'Không đọc được video sinh kế.');
  }
  const [start, end] = range ?? [0, size - 1];
  const length = end - start + 1;
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(length));
  const stream = new FixedLengthStream(length);
  context.waitUntil(streamRange(upstream.body, stream.writable, start, length));
  return new Response(stream.readable, { status: range ? 206 : 200, headers });
};
