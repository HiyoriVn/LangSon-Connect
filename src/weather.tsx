import { useCallback, useEffect, useState } from 'react';

interface WeatherData {
  location: string;
  temperatureC: number;
  feelsLikeC: number;
  humidityPercent: number | null;
  windKmh: number | null;
  condition: string;
  observedAt: string | null;
  fetchedAt: string;
  source: string;
  sourceUrl: string;
}

function pickWeatherEmoji(condition: string): string {
  const c = condition.toLowerCase();
  if (c.includes('mưa') || c.includes('dông')) return '🌧️';
  if (c.includes('nắng') || c.includes('quang')) return '☀️';
  if (c.includes('sương')) return '🌫️';
  return '⛅';
}

export function WeatherWidget({ variant = 'card' }: { variant?: 'hero' | 'card' | 'compact' }) {
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/weather', { credentials: 'same-origin' });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) {
        setError(body?.error?.message ?? 'Không thể tải thời tiết Lạng Sơn lúc này.');
        setData(null);
      } else {
        setData(body as WeatherData);
      }
    } catch {
      setError('Không thể kết nối dịch vụ thời tiết.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (variant === 'hero') {
    return (
      <div
        className="bg-black/30 backdrop-blur-md border border-white/20 rounded-2xl px-4 py-3 lg:p-5 w-full lg:w-auto lg:min-w-[240px] self-stretch lg:self-center shadow-lg"
        aria-label="Thời tiết Lạng Sơn"
      >
        {/* Mobile compact 2-line bar (< lg) — không cắt chữ ở 360px/390px */}
        <div className="flex lg:hidden flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xl shrink-0" aria-hidden="true">
                {data ? pickWeatherEmoji(data.condition) : '🌤️'}
              </span>
              {data && (
                <strong className="font-display text-lg font-black text-white shrink-0">
                  {Math.round(data.temperatureC)}°C
                </strong>
              )}
              <span className="text-[11px] font-semibold text-emerald-100 inline-flex items-center gap-1 min-w-0">
                <i className="fa-solid fa-location-dot text-rose-400 shrink-0" aria-hidden="true"></i>
                <span className="truncate">{data?.location ?? 'TP. Lạng Sơn'}</span>
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {data && (
                <a
                  href={data.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-semibold text-white no-underline"
                >
                  {data.source}
                </a>
              )}
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                aria-label="Làm mới thời tiết"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] flex items-center justify-center transition"
              >
                <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
              </button>
            </div>
          </div>
          {loading && !data ? (
            <div className="text-xs text-emerald-100/90" role="status">Đang tải thời tiết thực tế…</div>
          ) : error ? (
            <div className="text-xs text-amber-200" role="status">{error}</div>
          ) : data ? (
            <div className="text-xs text-emerald-50 font-medium leading-snug">
              {data.condition}
              {data.humidityPercent !== null ? ` • Độ ẩm ${data.humidityPercent}%` : ''}
            </div>
          ) : null}
        </div>

        {/* Desktop frosted weather card (lg+) */}
        <div className="hidden lg:block text-right">
          <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-100 mb-1">
            <i className="fa-solid fa-location-dot text-rose-400" aria-hidden="true"></i>
            <span>{data?.location ?? 'TP. Lạng Sơn'}</span>
          </div>
          {loading && !data ? (
            <div className="py-4 text-xs text-emerald-100/90" role="status">
              Đang tải thời tiết thực tế…
            </div>
          ) : error ? (
            <div className="py-2 text-xs text-amber-200" role="status">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-2 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition"
              >
                Thử lại
              </button>
            </div>
          ) : data ? (
            <>
              <div className="flex items-center justify-end gap-3 my-1">
                <span className="font-display text-4xl xl:text-5xl font-black tracking-tight text-white">
                  {Math.round(data.temperatureC)}°C
                </span>
                <span className="text-3xl" aria-hidden="true">
                  {pickWeatherEmoji(data.condition)}
                </span>
              </div>
              <div className="text-xs text-emerald-50 font-medium">{data.condition}</div>
              <div className="text-xs text-emerald-100/90 mt-0.5">
                {data.humidityPercent !== null ? `Độ ẩm: ${data.humidityPercent}%` : ''}
                {data.windKmh !== null ? ` • Gió: ${data.windKmh.toFixed(1)} km/h` : ''}
              </div>
              <div className="mt-2.5 flex items-center justify-end gap-2">
                <a
                  href={data.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block px-2.5 py-1 rounded-full bg-white/15 border border-white/25 text-[10px] font-semibold text-white hover:bg-white/25 transition no-underline"
                >
                  Nguồn: {data.source}
                </a>
                <button
                  type="button"
                  onClick={() => void load()}
                  disabled={loading}
                  aria-label="Làm mới thời tiết"
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white text-[10px] flex items-center justify-center transition"
                >
                  <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        className="rounded-2xl p-3.5 bg-gradient-to-br from-[#F3FAF6] to-white border border-emerald-100 space-y-2.5"
        aria-label="Thời tiết Lạng Sơn"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-emerald-100 shadow-xs flex items-center justify-center text-xl shrink-0" aria-hidden="true">
              {data ? pickWeatherEmoji(data.condition) : '🌤️'}
            </div>
            <div className="min-w-0">
              {loading && !data ? (
                <div className="text-xs text-slate-500" role="status">Đang tải thời tiết…</div>
              ) : error ? (
                <div className="text-xs text-rose-600 font-semibold" role="status">{error}</div>
              ) : data ? (
                <>
                  <div className="font-display font-black text-xl text-[#157A4B] leading-none">
                    {data.temperatureC.toFixed(1)}°C
                  </div>
                  <div className="text-xs font-semibold text-slate-700 truncate mt-0.5">{data.condition}</div>
                </>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void load()}
            aria-label="Làm mới thời tiết"
            title="Làm mới thời tiết"
            className="w-8 h-8 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-[#157A4B] text-xs flex items-center justify-center shrink-0 transition"
          >
            <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
          </button>
        </div>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-slate-600">
              {data.humidityPercent !== null && (
                <div className="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-100/80 truncate">
                  💧 Độ ẩm {data.humidityPercent}%
                </div>
              )}
              {data.windKmh !== null && (
                <div className="px-2.5 py-1.5 rounded-xl bg-white border border-emerald-100/80 truncate">
                  💨 Gió {data.windKmh.toFixed(1)} km/h
                </div>
              )}
            </div>
            <div className="text-[11px] text-slate-500 leading-snug pt-1 border-t border-emerald-100/80">
              Nguồn:{' '}
              <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="text-[#157A4B] underline font-semibold">
                {data.source}
              </a>
              <div className="text-[10px] text-slate-400 mt-0.5">
                Cập nhật:{' '}
                {data.observedAt
                  ? `${data.observedAt.replace('T', ' ')} (GMT+7)`
                  : new Date(data.fetchedAt).toLocaleString('vi-VN')}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <section
      className="bg-white rounded-3xl p-4 sm:p-5 border border-emerald-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      aria-label="Thời tiết Lạng Sơn"
    >
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#157A4B] flex items-center justify-center text-2xl shrink-0">
          {data ? pickWeatherEmoji(data.condition) : '🌤️'}
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0">
              Thời tiết thực tế • {data?.location ?? 'TP. Lạng Sơn'}
            </h2>
          </div>
          {loading && !data ? (
            <p className="text-xs text-slate-500 mt-0.5" role="status">
              Đang lấy dữ liệu thời tiết từ Open-Meteo…
            </p>
          ) : error ? (
            <p className="text-xs text-rose-600 font-semibold mt-0.5" role="status">
              {error}
            </p>
          ) : data ? (
            <p className="text-xs sm:text-sm text-slate-700 mt-0.5">
              <strong className="text-[#157A4B] font-extrabold">{data.temperatureC.toFixed(1)}°C</strong> • {data.condition}
              {data.humidityPercent !== null ? ` • Độ ẩm ${data.humidityPercent}%` : ''}
              {data.windKmh !== null ? ` • Gió ${data.windKmh.toFixed(1)} km/h` : ''}
            </p>
          ) : null}
          {data && (
            <p className="text-[11px] text-slate-500 mt-0.5">
              Nguồn:{' '}
              <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="text-[#157A4B] underline font-semibold">
                {data.source}
              </a>{' '}
              • Cập nhật:{' '}
              {data.observedAt
                ? `${data.observedAt.replace('T', ' ')} (GMT+7)`
                : new Date(data.fetchedAt).toLocaleString('vi-VN')}
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        disabled={loading}
        onClick={() => void load()}
        className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#157A4B] text-xs font-bold transition inline-flex items-center gap-1.5 shrink-0"
      >
        <i className={`fa-solid fa-rotate-right ${loading ? 'animate-spin' : ''}`} aria-hidden="true"></i>
        <span>{loading ? 'Đang tải…' : 'Làm mới'}</span>
      </button>
    </section>
  );
}
