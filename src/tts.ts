// Shared TTS helper: plays bundled static Mandarin MP3 audio for Giao lưu
// Chinese phrases (works on 100% of devices without OS voice packs), with
// Web Speech API fallback for arbitrary text.

import phraseAudio from './data/phraseAudio.json';

const PHRASE_AUDIO_MAP: Record<string, string> = phraseAudio;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudio: HTMLAudioElement | null = null;

function stopActivePlayback(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices();
  if (list.length > 0) cachedVoices = list;
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    refreshVoices();
  });
}

function loadVoicesAsync(timeoutMs = 600): Promise<SpeechSynthesisVoice[]> {
  const existing = refreshVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([]);

  return new Promise(resolve => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChange);
      resolve(refreshVoices());
    };
    const onChange = () => finish();
    window.speechSynthesis.addEventListener?.('voiceschanged', onChange);
    window.setTimeout(finish, timeoutMs);
  });
}

function findBestVoice(voices: SpeechSynthesisVoice[], locale: string): SpeechSynthesisVoice | null {
  const target = locale.trim().toLowerCase().replace(/_/g, '-');
  const base = target.split('-')[0];
  const isChinese = base === 'zh' || base === 'cmn';

  const matches = voices.filter(v => {
    const lang = (v.lang || '').toLowerCase().replace(/_/g, '-');
    const name = (v.name || '').toLowerCase();
    if (isChinese) {
      return (
        lang.startsWith('zh') ||
        lang.startsWith('cmn') ||
        name.includes('chinese') ||
        name.includes('mandarin') ||
        name.includes('普通话') ||
        name.includes('中文')
      );
    }
    return lang === target || lang.startsWith(`${base}-`) || lang === base;
  });

  if (matches.length === 0) return null;

  const score = (v: SpeechSynthesisVoice): number => {
    const lang = (v.lang || '').toLowerCase().replace(/_/g, '-');
    const name = (v.name || '').toLowerCase();
    let s = 0;
    if (lang === target) s += 50;
    if (isChinese && (lang.includes('cn') || lang.includes('hans'))) s += 30;
    if (name.includes('natural') || name.includes('google') || name.includes('xiaoxiao') || name.includes('yunxi')) {
      s += 20;
    }
    if (v.default) s += 5;
    return s;
  };

  return [...matches].sort((a, b) => score(b) - score(a))[0] ?? null;
}

export async function speakText(
  text: string,
  locale = 'vi-VN',
  onStatus?: (message: string | null) => void,
): Promise<boolean> {
  const clean = text.trim();
  if (!clean || typeof window === 'undefined') return false;

  stopActivePlayback();

  // Prefer bundled static Mandarin MP3 when available (100% cross-device reliability)
  const staticAudioUrl = PHRASE_AUDIO_MAP[clean];
  if (staticAudioUrl) {
    if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    try {
      const audio = new Audio(staticAudioUrl);
      activeAudio = audio;
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
      };
      onStatus?.(null);
      await audio.play();
      return true;
    } catch {
      activeAudio = null;
      // Fall through to Web Speech API if static audio fails
    }
  }

  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    onStatus?.('Trình duyệt này chưa hỗ trợ đọc văn bản bằng giọng nói.');
    return false;
  }

  const voices = await loadVoicesAsync();
  const voice = findBestVoice(voices, locale);
  const synth = window.speechSynthesis;

  const runSpeak = () => {
    const utter = new SpeechSynthesisUtterance(clean);
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    } else {
      utter.lang = locale;
    }
    utter.rate = locale.toLowerCase().startsWith('zh') ? 0.92 : 1;

    utter.onstart = () => {
      onStatus?.(null);
    };
    utter.onerror = () => {
      if (!voice && locale.toLowerCase().startsWith('zh')) {
        onStatus?.(
          'Thiết bị chưa có giọng đọc Tiếng Trung (zh-CN). Hãy mở bằng Chrome/Edge hoặc bật gói giọng nói Tiếng Trung trong Cài đặt thiết bị.',
        );
      } else {
        onStatus?.('Không thể phát âm trên thiết bị này. Vui lòng kiểm tra âm lượng hoặc trình duyệt.');
      }
    };
    utter.onend = () => {
      if (activeUtterance === utter) activeUtterance = null;
    };

    activeUtterance = utter;
    if (synth.paused) synth.resume();
    synth.speak(utter);

    if (!voice && locale.toLowerCase().startsWith('zh')) {
      onStatus?.(
        'Đang thử phát âm Tiếng Trung (nếu không nghe thấy tiếng, thiết bị chưa cài giọng đọc zh-CN — nên dùng Chrome hoặc Edge).',
      );
    } else {
      onStatus?.(null);
    }
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    window.setTimeout(runSpeak, 40);
  } else {
    runSpeak();
  }
  return Boolean(voice);
}
