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

export function WeatherWidget() {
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

  return (
    <section className="body weather-card" aria-label="Thời tiết Lạng Sơn">
      <div className="section-heading" style={{ marginBottom: '.35rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Thời tiết thực tế · TP. Lạng Sơn</h2>
        <button type="button" className="btn-compact" disabled={loading} onClick={() => void load()}>
          {loading ? 'Đang tải…' : 'Làm mới'}
        </button>
      </div>
      {loading && !data ? (
        <p className="muted" role="status">
          Đang lấy dữ liệu thời tiết từ Open-Meteo…
        </p>
      ) : error ? (
        <p className="form-error" role="status" style={{ margin: '.35rem 0 0' }}>
          {error}
        </p>
      ) : data ? (
        <>
          <p style={{ margin: '.35rem 0' }}>
            <strong>{data.temperatureC.toFixed(1)}°C</strong> · {data.condition}
            {data.humidityPercent !== null ? ` · Độ ẩm ${data.humidityPercent}%` : ''}
            {data.windKmh !== null ? ` · Gió ${data.windKmh.toFixed(1)} km/h` : ''}
          </p>
          <small className="muted">
            Nguồn:{' '}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer">
              {data.source}
            </a>{' '}
            · Cập nhật: {data.observedAt ? data.observedAt.replace('T', ' ') + ' (GMT+7)' : new Date(data.fetchedAt).toLocaleString('vi-VN')}
          </small>
        </>
      ) : null}
    </section>
  );
}
