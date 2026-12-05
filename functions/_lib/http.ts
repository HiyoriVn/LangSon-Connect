import type { Env } from './types';

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'no-store',
};

export function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
  headers?: HeadersInit,
): Response {
  return json({ ok: false, error: { code, message, ...extra } }, { status, headers });
}

export function requireDb(env: Env): D1Database | Response {
  if (!env.DB) {
    return errorResponse(
      503,
      'DB_NOT_CONFIGURED',
      'Cơ sở dữ liệu D1 chưa được cấu hình cho môi trường này.',
    );
  }
  return env.DB;
}

export async function parseJsonBody<T>(
  request: Request,
  maxBytes = 256 * 1024,
): Promise<{ data?: T; error?: Response }> {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return {
      error: errorResponse(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Yêu cầu phải sử dụng định dạng application/json.',
      ),
    };
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return {
      error: errorResponse(400, 'INVALID_BODY', 'Không thể đọc dữ liệu yêu cầu.'),
    };
  }

  if (new TextEncoder().encode(raw).byteLength > maxBytes) {
    return {
      error: errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Dữ liệu gửi lên vượt quá giới hạn cho phép.'),
    };
  }

  if (!raw.trim()) {
    return {
      error: errorResponse(400, 'EMPTY_BODY', 'Dữ liệu yêu cầu không được để trống.'),
    };
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        error: errorResponse(400, 'INVALID_JSON', 'Dữ liệu JSON phải là một đối tượng.'),
      };
    }
    return { data: parsed as T };
  } catch {
    return {
      error: errorResponse(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ.'),
    };
  }
}

export function validateCsrf(request: Request, env: Env): Response | null {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return null;
  }

  const secFetchSite = request.headers.get('Sec-Fetch-Site')?.toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return errorResponse(403, 'CSRF_BLOCKED', 'Yêu cầu từ nguồn không hợp lệ bị từ chối.');
  }

  const allowedOrigins = new Set<string>([new URL(request.url).origin]);
  if (env.APP_ORIGIN) {
    for (const part of env.APP_ORIGIN.split(',')) {
      const trimmed = part.trim();
      if (trimmed) {
        try {
          allowedOrigins.add(new URL(trimmed).origin);
        } catch {
          // Ignore malformed APP_ORIGIN entry
        }
      }
    }
  }

  const origin = request.headers.get('Origin');
  if (origin) {
    if (!allowedOrigins.has(origin)) {
      return errorResponse(403, 'ORIGIN_MISMATCH', 'Nguồn gửi yêu cầu (Origin) không được phép.');
    }
    return null;
  }

  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (allowedOrigins.has(refererOrigin)) {
        return null;
      }
    } catch {
      // Fall through to reject
    }
    return errorResponse(403, 'REFERER_MISMATCH', 'Nguồn gửi yêu cầu (Referer) không được phép.');
  }

  return errorResponse(
    403,
    'ORIGIN_REQUIRED',
    'Thiếu thông tin Origin hợp lệ cho thao tác thay đổi dữ liệu.',
  );
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'local-unknown';
}
