import { errorResponse, json } from '../_lib/http';
import type { Env } from '../_lib/types';

// TP. Lạng Sơn coordinates
const LANGSON_LAT = 21.8537;
const LANGSON_LON = 106.7615;

function describeWmoCode(code: number): string {
  if (code === 0) return 'Trời quang';
  if (code === 1) return 'Ít mây';
  if (code === 2) return 'Mây rải rác';
  if (code === 3) return 'Nhiều mây';
  if (code === 45 || code === 48) return 'Có sương mù';
  if (code >= 51 && code <= 57) return 'Mưa phùn';
  if (code >= 61 && code <= 67) return 'Có mưa';
  if (code >= 71 && code <= 77) return 'Mưa tuyết / băng giá';
  if (code >= 80 && code <= 82) return 'Mưa rào';
  if (code >= 95 && code <= 99) return 'Có mưa dông';
  return 'Thời tiết thay đổi';
}

export const onRequestGet: PagesFunction<Env> = async () => {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LANGSON_LAT}&longitude=${LANGSON_LON}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
    '&timezone=Asia%2FBangkok';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      return errorResponse(503, 'WEATHER_UNAVAILABLE', 'Nguồn dữ liệu thời tiết Open-Meteo tạm thời không phản hồi.');
    }

    const data = (await res.json()) as {
      current?: {
        time?: string;
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
        weather_code?: number;
        wind_speed_10m?: number;
      };
    };

    const cur = data?.current;
    if (!cur || typeof cur.temperature_2m !== 'number' || typeof cur.weather_code !== 'number') {
      return errorResponse(503, 'WEATHER_INVALID_DATA', 'Dữ liệu thời tiết trả về không đầy đủ.');
    }

    return json(
      {
        ok: true,
        location: 'TP. Lạng Sơn',
        coordinates: { latitude: LANGSON_LAT, longitude: LANGSON_LON },
        temperatureC: cur.temperature_2m,
        feelsLikeC: typeof cur.apparent_temperature === 'number' ? cur.apparent_temperature : cur.temperature_2m,
        humidityPercent: typeof cur.relative_humidity_2m === 'number' ? cur.relative_humidity_2m : null,
        windKmh: typeof cur.wind_speed_10m === 'number' ? cur.wind_speed_10m : null,
        weatherCode: cur.weather_code,
        condition: describeWmoCode(cur.weather_code),
        observedAt: cur.time ?? null,
        fetchedAt: new Date().toISOString(),
        source: 'Open-Meteo',
        sourceUrl: 'https://open-meteo.com/',
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=600',
        },
      },
    );
  } catch {
    return errorResponse(503, 'WEATHER_UNAVAILABLE', 'Không thể kết nối nguồn thời tiết Open-Meteo lúc này.');
  } finally {
    clearTimeout(timer);
  }
};
