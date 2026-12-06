import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { route } from './content';

interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

interface ServerTranslationConfig {
  enabled: boolean;
  provider: string;
  model?: string;
  configured: boolean;
  autoDetectSupported: boolean;
  maxChars: number;
  languages: LanguageOption[];
  notice: string;
}

type BrowserTranslator = {
  create(options: { sourceLanguage: string; targetLanguage: string; signal: AbortSignal }): Promise<{
    translate(text: string, options: { signal: AbortSignal }): Promise<string>;
    destroy(): void;
  }>;
};

type Dictation = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

const translationBrowser = window as Window & {
  Translator?: BrowserTranslator;
  SpeechRecognition?: new () => Dictation;
  webkitSpeechRecognition?: new () => Dictation;
};

const FALLBACK_LANGUAGES: LanguageOption[] = [
  { code: 'vi', name: 'Tiếng Việt', nativeName: 'Tiếng Việt' },
  { code: 'en', name: 'Tiếng Anh', nativeName: 'English' },
];

const SPEECH_LOCALE: Record<string, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  zh: 'zh-CN',
  fr: 'fr-FR',
  ja: 'ja-JP',
  ko: 'ko-KR',
  th: 'th-TH',
  de: 'de-DE',
  es: 'es-ES',
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOC_BYTES = 5 * 1024 * 1024;

export function Translation() {
  const [config, setConfig] = useState<ServerTranslationConfig | null>(null);
  const [source, setSource] = useState('vi');
  const [target, setTarget] = useState('en');
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [notice, setNotice] = useState('');
  const [working, setWorking] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [listening, setListening] = useState(false);
  const request = useRef<AbortController | null>(null);
  const dictation = useRef<Dictation | null>(null);

  const Recognizer = translationBrowser.SpeechRecognition ?? translationBrowser.webkitSpeechRecognition;
  const maxLength = config?.maxChars ?? 2500;
  const languages = config?.configured ? config.languages : FALLBACK_LANGUAGES;
  const canUseOnDevice = Boolean(translationBrowser.Translator) && ((source === 'vi' && target === 'en') || (source === 'en' && target === 'vi'));

  useEffect(() => {
    let active = true;
    fetch('/api/translation/config', { credentials: 'same-origin', cache: 'no-store' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (active && data?.ok) {
          const nextCfg = data as ServerTranslationConfig;
          setConfig(nextCfg);
          if (!nextCfg.autoDetectSupported) {
            setSource(prev => (prev === 'auto' ? 'vi' : prev));
          }
        }
      })
      .catch(() => {
        // Static-only fallback
      });
    return () => {
      active = false;
      request.current?.abort();
      if (dictation.current) {
        dictation.current.onend = dictation.current.onerror = dictation.current.onresult = null;
        dictation.current.abort();
      }
      window.speechSynthesis?.cancel();
    };
  }, []);

  function edit(next: string) {
    setText(next.slice(0, maxLength));
    setTranslation('');
    setDetectedLang('');
    setNotice('');
  }

  function swapLanguages() {
    if (source === 'auto') {
      setSource(target);
      setTarget(target === 'vi' ? 'en' : 'vi');
    } else {
      setSource(target);
      setTarget(source);
    }
    if (translation) {
      setText(translation.slice(0, maxLength));
      setTranslation('');
    }
    setDetectedLang('');
    setNotice('');
  }

  async function translate() {
    const clean = text.trim();
    if (!clean) return;

    // 1. Prefer configured official server translation provider
    if (config?.configured) {
      const operation = new AbortController();
      request.current = operation;
      setWorking(true);
      setNotice('Đang dịch qua máy chủ…');
      try {
        const res = await fetch('/api/translation/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'same-origin',
          signal: operation.signal,
          body: JSON.stringify({ text: clean, source, target }),
        });
        const data = await res.json().catch(() => null);
        if (!operation.signal.aborted) {
          if (res.ok && data?.ok && typeof data.translatedText === 'string') {
            setTranslation(data.translatedText);
            setDetectedLang(data.detectedSourceLanguage ?? '');
            setNotice(
              data.provider === 'workers-ai'
                ? `Đã dịch xong qua Cloudflare Workers AI (${data.model ?? '@cf/meta/m2m100-1.2b'}).`
                : `Đã dịch xong (${data.provider}).`,
            );
          } else {
            setNotice(data?.error?.message ?? 'Không thể dịch văn bản lúc này.');
          }
        }
      } catch {
        if (!operation.signal.aborted) setNotice('Không thể kết nối máy chủ dịch thuật.');
      } finally {
        if (!operation.signal.aborted) setWorking(false);
        if (request.current === operation) request.current = null;
      }
      return;
    }

    // 2. Fallback to Chrome on-device Translator API when available for VI <-> EN
    if (canUseOnDevice && translationBrowser.Translator) {
      const operation = new AbortController();
      request.current = operation;
      setWorking(true);
      setNotice('Đang dịch tại chỗ trên trình duyệt (lần đầu có thể cần tải gói ngôn ngữ)…');
      try {
        const translator = await translationBrowser.Translator.create({
          sourceLanguage: source,
          targetLanguage: target,
          signal: operation.signal,
        });
        try {
          const result = await translator.translate(clean, { signal: operation.signal });
          if (!operation.signal.aborted) {
            setTranslation(result);
            setNotice(result ? 'Đã dịch xong trên thiết bị.' : 'Trình duyệt chưa trả về bản dịch.');
          }
        } finally {
          translator.destroy();
        }
      } catch {
        if (!operation.signal.aborted) {
          setNotice('Không thể dịch tại chỗ lúc này. Kiểm tra kết nối hoặc dùng Hội thoại Việt–Anh.');
        }
      } finally {
        if (!operation.signal.aborted) setWorking(false);
        if (request.current === operation) request.current = null;
      }
      return;
    }

    setNotice(
      config?.notice ??
        'Dịch vụ dịch phía máy chủ chưa được cấu hình credential hợp lệ và trình duyệt này chưa hỗ trợ dịch tại chỗ. Vui lòng dùng Hội thoại Việt–Anh hoặc Từ điển dân tộc.',
    );
  }

  async function copyResult() {
    if (!translation) return;
    try {
      await navigator.clipboard.writeText(translation);
      setNotice('Đã sao chép bản dịch vào bộ nhớ tạm.');
    } catch {
      setNotice('Trình duyệt không cho phép sao chép tự động. Bạn có thể bôi đen để sao chép.');
    }
  }

  function dictate() {
    if (!Recognizer || dictation.current) return;
    const session = new Recognizer();
    dictation.current = session;
    session.lang = SPEECH_LOCALE[source === 'auto' ? 'vi' : source] ?? 'vi-VN';
    session.onresult = event => {
      const recognized = event.results[0]?.[0]?.transcript;
      if (recognized) edit([text.trim(), recognized].filter(Boolean).join(' '));
    };
    session.onerror = () => setNotice('Không nhận được giọng nói. Hãy kiểm tra quyền micrô và thử lại.');
    session.onend = () => {
      dictation.current = null;
      setListening(false);
    };
    try {
      session.start();
      setListening(true);
      setNotice('Đang nghe giọng nói…');
    } catch {
      dictation.current = null;
      setNotice('Không mở được micrô.');
    }
  }

  function speak(value: string, langCode: string) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setNotice('Trình duyệt này chưa hỗ trợ đọc văn bản.');
      return;
    }
    const baseLang = (langCode === 'auto' ? detectedLang || 'vi' : langCode).toLowerCase().split('-')[0];
    const voice = window.speechSynthesis
      .getVoices()
      .find(option => option.lang.toLowerCase().split('-')[0] === baseLang);
    if (!voice) {
      setNotice(`Thiết bị chưa có giọng đọc cho mã ngôn ngữ "${baseLang}".`);
      return;
    }
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(value);
    message.voice = voice;
    message.lang = voice.lang;
    window.speechSynthesis.speak(message);
  }

  async function handleImageOcr(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice('OCR chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setNotice('Ảnh tải lên tối đa 5 MB.');
      return;
    }

    setExtracting(true);
    setNotice('Đang nhận diện chữ trên ảnh tại trình duyệt (không tải ảnh lên máy chủ)…');
    try {
      const Tesseract = await import('tesseract.js');
      const result = await Tesseract.recognize(file, 'vie+eng', {
        logger: m => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setNotice(`Đang nhận diện chữ trên ảnh: ${Math.round(m.progress * 100)}%…`);
          }
        },
      });
      const extracted = (result.data?.text ?? '').trim();
      if (!extracted) {
        setNotice('Không nhận diện được chữ rõ ràng trong ảnh. Hãy thử ảnh sắc nét hơn.');
      } else {
        edit(extracted);
        setNotice('Đã trích xuất chữ từ ảnh. Vui lòng kiểm tra, chỉnh sửa nếu cần rồi bấm Dịch văn bản.');
      }
    } catch {
      setNotice('Không thể chạy OCR lúc này. Kiểm tra kết nối mạng để tải bộ nhận diện chữ rồi thử lại.');
    } finally {
      setExtracting(false);
    }
  }

  async function handleDocumentUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      setNotice('Tài liệu tối đa 5 MB.');
      return;
    }

    const nameLower = file.name.toLowerCase();
    setExtracting(true);
    setNotice('Đang trích xuất văn bản tại trình duyệt (tệp không gửi lên máy chủ)…');

    try {
      let extracted = '';
      if (nameLower.endsWith('.txt') || file.type === 'text/plain') {
        extracted = await file.text();
      } else if (nameLower.endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const arrayBuffer = await file.arrayBuffer();
        const res = await mammoth.extractRawText({ arrayBuffer });
        extracted = res.value ?? '';
      } else if (nameLower.endsWith('.pdf') || file.type === 'application/pdf') {
        const pdfjs = await import('pdfjs-dist');
        const data = new Uint8Array(await file.arrayBuffer());
        const loadingTask = pdfjs.getDocument({ data, useWorkerFetch: false });
        const pdf = await loadingTask.promise;
        const maxPages = Math.min(pdf.numPages, 10);
        const chunks: string[] = [];
        for (let i = 1; i <= maxPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const line = content.items
            .map(item => ('str' in item ? String(item.str) : ''))
            .join(' ');
          chunks.push(line);
        }
        extracted = chunks.join('\n\n');
      } else {
        setNotice('Chỉ hỗ trợ trích xuất tệp .txt, .pdf và .docx.');
        return;
      }

      const cleaned = extracted.trim();
      if (!cleaned) {
        setNotice('Không tìm thấy văn bản trong tài liệu này (nếu là PDF scan ảnh, hãy dùng nút OCR ảnh).');
      } else {
        const truncated = cleaned.length > maxLength;
        edit(cleaned);
        setNotice(
          truncated
            ? `Đã trích xuất và giới hạn ${maxLength} ký tự đầu tiên. Kiểm tra lại văn bản trước khi dịch.`
            : 'Đã trích xuất văn bản từ tài liệu. Kiểm tra lại rồi bấm Dịch văn bản.',
        );
      }
    } catch {
      setNotice('Không thể đọc tài liệu này. Hãy thử lưu dưới dạng .txt hoặc .docx chuẩn.');
    } finally {
      setExtracting(false);
    }
  }

  return (
    <section className="placeholder translation">
      <div className="section-heading">
        <h2>Dịch văn bản, ảnh & tài liệu</h2>
        <span className={`status-pill ${config?.configured ? '' : 'status-pending'}`}>
          {config?.configured
            ? config.provider === 'workers-ai'
              ? `Workers AI (${config.model ?? '@cf/meta/m2m100-1.2b'})`
              : `Dịch máy chủ: ${config.provider}`
            : 'Máy chủ dịch chưa cấu hình credential'}
        </span>
      </div>

      <p className="muted" style={{ fontSize: '.9rem' }}>
        {config?.notice ??
          'Chưa kết nối dịch vụ dịch phía máy chủ. Trình duyệt Chrome hỗ trợ gói ngôn ngữ vẫn có thể dịch Việt–Anh tại chỗ.'}{' '}
        Đối với tiếng <strong>Tày, Nùng, Dao</strong>, vui lòng dùng{' '}
        <a href={route('library')}>Từ điển dân tộc đã kiểm chứng</a> (không tự tạo bản dịch máy).
      </p>

      <div className="filters" style={{ alignItems: 'flex-end' }}>
        <label className="field" style={{ width: 'min(100%, 14rem)', marginBottom: 0 }}>
          <span>Ngôn ngữ nguồn</span>
          <select
            value={source}
            disabled={working || listening || extracting}
            onChange={e => {
              const next = e.target.value;
              setSource(next);
              if (next === target && next !== 'auto') setTarget(next === 'vi' ? 'en' : 'vi');
              setTranslation('');
            }}
          >
            {config?.autoDetectSupported && <option value="auto">Tự động nhận diện</option>}
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          disabled={working || listening || extracting}
          onClick={swapLanguages}
          aria-label="Đảo chiều ngôn ngữ"
        >
          ⇄ Đảo chiều
        </button>

        <label className="field" style={{ width: 'min(100%, 14rem)', marginBottom: 0 }}>
          <span>Ngôn ngữ đích</span>
          <select
            value={target}
            disabled={working || listening || extracting}
            onChange={e => {
              const next = e.target.value;
              setTarget(next);
              if (next === source) setSource(next === 'vi' ? 'en' : 'vi');
              setTranslation('');
            }}
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="tabs" style={{ marginTop: '.75rem' }}>
        <label className="button btn-compact">
          📷 Nhận diện chữ từ ảnh (OCR)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            disabled={working || extracting}
            onChange={handleImageOcr}
          />
        </label>
        <label className="button btn-compact">
          📄 Trích xuất PDF / DOCX / TXT
          <input
            type="file"
            accept=".txt,.pdf,.docx,text/plain,application/pdf"
            hidden
            disabled={working || extracting}
            onChange={handleDocumentUpload}
          />
        </label>
      </div>

      <div className="translation-fields">
        <label className="field">
          <span>
            Văn bản gốc ({text.length}/{maxLength})
            {detectedLang ? ` · Nhận diện: ${detectedLang}` : ''}
          </span>
          <textarea
            value={text}
            rows={5}
            maxLength={maxLength}
            disabled={working || listening || extracting}
            placeholder="Nhập văn bản, nói vào micrô, hoặc tải ảnh/tài liệu để trích xuất chữ…"
            onChange={event => edit(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Bản dịch</span>
          <textarea value={translation} rows={5} readOnly placeholder="Bản dịch hiện ở đây" />
        </label>
      </div>

      <div className="tabs">
        <button
          type="button"
          disabled={!text.trim() || working || listening || extracting}
          onClick={() => void translate()}
        >
          {working ? 'Đang dịch…' : 'Dịch văn bản'}
        </button>
        <button type="button" disabled={!translation} onClick={() => void copyResult()}>
          Sao chép kết quả
        </button>
        {Recognizer ? (
          <button
            type="button"
            disabled={working || extracting}
            onClick={() => (listening ? dictation.current?.abort() : dictate())}
          >
            {listening ? 'Dừng nghe' : '🎤 Nhập giọng nói'}
          </button>
        ) : (
          <small className="muted" style={{ alignSelf: 'center' }}>
            (Trình duyệt chưa hỗ trợ nhập giọng nói)
          </small>
        )}
        <button type="button" disabled={!text.trim()} onClick={() => speak(text, source)}>
          🔊 Nghe bản gốc
        </button>
        <button type="button" disabled={!translation} onClick={() => speak(translation, target)}>
          🔊 Nghe bản dịch
        </button>
      </div>

      {notice && <p role="status">{notice}</p>}
      <p className="muted" style={{ fontSize: '.82rem', marginTop: '.5rem' }}>
        <strong>Lưu ý độ chính xác & quyền riêng tư:</strong> Bản dịch tự động có thể chưa hoàn toàn chính xác với mọi ngữ cảnh (hệ thống đã tích hợp bộ bảo vệ tên riêng địa danh Lạng Sơn). Quá trình nhận diện chữ từ ảnh (OCR) và đọc tệp PDF/DOCX/TXT được thực hiện hoàn toàn trên trình duyệt của bạn — tệp gốc không tải lên máy chủ; vui lòng kiểm tra và xóa thông tin cá nhân nhạy cảm trước khi bấm Dịch.
      </p>
    </section>
  );
}
