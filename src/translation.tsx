/// <reference types="vite/client" />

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

type TranslationTab = 'text' | 'image' | 'document';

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
  const [mode, setMode] = useState<TranslationTab>('text');
  const [source, setSource] = useState('vi');
  const [target, setTarget] = useState('en');
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState(false);
  const [working, setWorking] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [listening, setListening] = useState(false);
  const request = useRef<AbortController | null>(null);
  const dictation = useRef<Dictation | null>(null);

  const Recognizer = translationBrowser.SpeechRecognition ?? translationBrowser.webkitSpeechRecognition;
  const maxLength = config?.maxChars ?? 2500;
  const languages = config?.configured ? config.languages : FALLBACK_LANGUAGES;
  const canUseOnDevice =
    Boolean(translationBrowser.Translator) &&
    ((source === 'vi' && target === 'en') || (source === 'en' && target === 'vi'));

  const safeText = typeof text === 'string' ? text : '';
  const safeTranslation = typeof translation === 'string' ? translation : '';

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
    const cleaned = typeof next === 'string' ? next.slice(0, maxLength) : '';
    setText(cleaned);
    setTranslation('');
    setDetectedLang('');
    setNotice('');
    setCopied(false);
  }

  function swapLanguages() {
    if (source === 'auto') {
      setSource(target);
      setTarget(target === 'vi' ? 'en' : 'vi');
    } else {
      setSource(target);
      setTarget(source);
    }
    if (safeTranslation) {
      setText(safeTranslation.slice(0, maxLength));
      setTranslation('');
    }
    setDetectedLang('');
    setNotice('');
    setCopied(false);
  }

  async function translate() {
    const clean = safeText.trim();
    if (!clean) return;

    // 1. Prefer configured server translation service
    if (config?.configured) {
      const operation = new AbortController();
      request.current = operation;
      setWorking(true);
      setCopied(false);
      setNotice('Đang dịch văn bản…');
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
            setDetectedLang(typeof data.detectedSourceLanguage === 'string' ? data.detectedSourceLanguage : '');
            setNotice('');
          } else {
            setNotice(data?.error?.message ?? 'Không thể dịch văn bản lúc này. Vui lòng thử lại sau.');
          }
        }
      } catch {
        if (!operation.signal.aborted) setNotice('Không thể kết nối dịch vụ dịch thuật. Vui lòng thử lại.');
      } finally {
        if (!operation.signal.aborted) setWorking(false);
        if (request.current === operation) request.current = null;
      }
      return;
    }

    // 2. Fallback to browser on-device Translator API when available for VI <-> EN
    if (canUseOnDevice && translationBrowser.Translator) {
      const operation = new AbortController();
      request.current = operation;
      setWorking(true);
      setCopied(false);
      setNotice('Đang dịch trên trình duyệt…');
      try {
        const translator = await translationBrowser.Translator.create({
          sourceLanguage: source,
          targetLanguage: target,
          signal: operation.signal,
        });
        try {
          const result = await translator.translate(clean, { signal: operation.signal });
          if (!operation.signal.aborted) {
            setTranslation(typeof result === 'string' ? result : '');
            setNotice(result ? '' : 'Trình duyệt chưa trả về bản dịch.');
          }
        } finally {
          translator.destroy();
        }
      } catch {
        if (!operation.signal.aborted) {
          setNotice('Không thể dịch lúc này. Vui lòng thử lại hoặc dùng Hội thoại Việt–Anh.');
        }
      } finally {
        if (!operation.signal.aborted) setWorking(false);
        if (request.current === operation) request.current = null;
      }
      return;
    }

    setNotice('Dịch vụ dịch trực tuyến hiện tạm bảo trì. Bạn có thể dùng Hội thoại Việt–Anh hoặc Từ điển dân tộc.');
  }

  async function copyResult() {
    if (!safeTranslation) return;
    try {
      await navigator.clipboard.writeText(safeTranslation);
      setCopied(true);
      setNotice('Đã sao chép bản dịch.');
      window.setTimeout(() => setCopied(false), 2000);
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
      if (recognized) edit([safeText.trim(), recognized].filter(Boolean).join(' '));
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
    if (!value.trim()) return;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setNotice('Trình duyệt này chưa hỗ trợ đọc văn bản.');
      return;
    }
    const baseLang = (langCode === 'auto' ? detectedLang || 'vi' : langCode).toLowerCase().split('-')[0];
    const voice = window.speechSynthesis
      .getVoices()
      .find(option => option.lang.toLowerCase().split('-')[0] === baseLang);
    if (!voice) {
      setNotice('Thiết bị chưa có giọng đọc cho ngôn ngữ này.');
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
      setNotice('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setNotice('Ảnh tải lên tối đa 5 MB.');
      return;
    }

    setExtracting(true);
    setNotice('Đang nhận diện chữ trên ảnh tại trình duyệt…');
    try {
      const [Tesseract, worker, core] = await Promise.all([
        import('tesseract.js'),
        import('tesseract.js/dist/worker.min.js?url'),
        import('tesseract.js-core/tesseract-core-lstm.wasm.js?url'),
      ]);
      const result = await Tesseract.recognize(file, 'vie+eng', {
        workerPath: worker.default,
        corePath: core.default,
        workerBlobURL: false,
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
        setNotice('Đã trích xuất chữ từ ảnh. Kiểm tra hoặc chỉnh sửa rồi bấm "Dịch văn bản".');
      }
    } catch {
      setNotice('Không thể nhận diện chữ lúc này. Kiểm tra kết nối mạng rồi thử lại.');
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
    setNotice('Đang trích xuất văn bản từ tài liệu…');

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
        const [pdfjs, worker] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const data = new Uint8Array(await file.arrayBuffer());
        const loadingTask = pdfjs.getDocument({ data, useWorkerFetch: false });
        const pdf = await loadingTask.promise;
        const maxPages = Math.min(pdf.numPages, 10);
        const chunks: string[] = [];
        for (let i = 1; i <= maxPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const line = content.items.map(item => ('str' in item ? String(item.str) : '')).join(' ');
          chunks.push(line);
        }
        extracted = chunks.join('\n\n');
      } else {
        setNotice('Chỉ hỗ trợ tệp .txt, .pdf và .docx.');
        return;
      }

      const cleaned = extracted.trim();
      if (!cleaned) {
        setNotice('Không tìm thấy văn bản trong tài liệu này (nếu là PDF scan ảnh, hãy dùng tab Hình ảnh).');
      } else {
        const truncated = cleaned.length > maxLength;
        edit(cleaned);
        setNotice(
          truncated
            ? `Đã trích xuất ${maxLength} ký tự đầu tiên. Kiểm tra lại rồi bấm "Dịch văn bản".`
            : 'Đã trích xuất văn bản từ tài liệu. Kiểm tra lại rồi bấm "Dịch văn bản".',
        );
      }
    } catch {
      setNotice('Không thể đọc tài liệu này. Hãy thử lưu dưới dạng .txt hoặc .docx chuẩn.');
    } finally {
      setExtracting(false);
    }
  }

  return (
    <section
      className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-4 sm:p-6 space-y-4"
      aria-label="Dịch thuật đa ngôn ngữ"
    >
      {/* Header + Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="font-display font-extrabold text-lg sm:text-xl text-slate-800 m-0 flex items-center gap-2">
          <i className="fa-solid fa-language text-[#157A4B]" aria-hidden="true"></i>
          <span>Dịch thuật đa ngôn ngữ</span>
        </h2>

        <div className="inline-flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl self-start sm:self-auto" role="tablist" aria-label="Chế độ dịch">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'text'}
            onClick={() => setMode('text')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
              mode === 'text'
                ? 'bg-white text-[#157A4B] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <i className="fa-solid fa-font" aria-hidden="true"></i>
            <span>Văn bản</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'image'}
            onClick={() => setMode('image')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
              mode === 'image'
                ? 'bg-white text-[#157A4B] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <i className="fa-solid fa-image" aria-hidden="true"></i>
            <span>Hình ảnh</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'document'}
            onClick={() => setMode('document')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 ${
              mode === 'document'
                ? 'bg-white text-[#157A4B] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <i className="fa-solid fa-file-lines" aria-hidden="true"></i>
            <span>Tài liệu</span>
          </button>
        </div>
      </div>

      {/* Upload bar for Image OCR / Document mode */}
      {mode === 'image' && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-slate-800 m-0">
              Nhận diện chữ từ hình ảnh (JPG, PNG, WebP)
            </p>
            <p className="text-xs text-slate-600 m-0">
              Chữ trích xuất sẽ hiện ở ô bên trái để bạn kiểm tra, chỉnh sửa trước khi dịch (tối đa 5 MB).
            </p>
          </div>
          <label className="px-4 py-2 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2 shrink-0 transition">
            <i className="fa-solid fa-camera" aria-hidden="true"></i>
            <span>{extracting ? 'Đang nhận diện…' : 'Chọn ảnh'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              disabled={working || extracting}
              onChange={handleImageOcr}
            />
          </label>
        </div>
      )}

      {mode === 'document' && (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-slate-800 m-0">
              Trích xuất văn bản từ tài liệu (PDF, DOCX, TXT)
            </p>
            <p className="text-xs text-slate-600 m-0">
              Nội dung trích xuất sẽ hiện ở ô bên trái để bạn rà soát trước khi dịch (tối đa 5 MB).
            </p>
          </div>
          <label className="px-4 py-2 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-2 shrink-0 transition">
            <i className="fa-solid fa-file-arrow-up" aria-hidden="true"></i>
            <span>{extracting ? 'Đang đọc tệp…' : 'Chọn tài liệu'}</span>
            <input
              type="file"
              accept=".txt,.pdf,.docx,text/plain,application/pdf"
              hidden
              disabled={working || extracting}
              onChange={handleDocumentUpload}
            />
          </label>
        </div>
      )}

      {/* Single-row Language Bar: [Source] [⇄] [Target] */}
      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-1.5">
        <select
          aria-label="Ngôn ngữ nguồn"
          value={source}
          disabled={working || listening || extracting}
          onChange={e => {
            const next = e.target.value;
            setSource(next);
            if (next === target && next !== 'auto') setTarget(next === 'vi' ? 'en' : 'vi');
            setTranslation('');
            setCopied(false);
          }}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-[#157A4B]"
        >
          {config?.autoDetectSupported && <option value="auto">Tự động nhận diện</option>}
          {languages.map(lang => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={working || listening || extracting}
          onClick={swapLanguages}
          aria-label="Đảo chiều ngôn ngữ"
          title="Đảo chiều ngôn ngữ"
          className="w-9 h-9 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-[#157A4B] flex items-center justify-center shrink-0 transition"
        >
          <i className="fa-solid fa-arrow-right-arrow-left text-xs" aria-hidden="true"></i>
        </button>

        <select
          aria-label="Ngôn ngữ đích"
          value={target}
          disabled={working || listening || extracting}
          onChange={e => {
            const next = e.target.value;
            setTarget(next);
            if (next === source) setSource(next === 'vi' ? 'en' : 'vi');
            setTranslation('');
            setCopied(false);
          }}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-[#157A4B]"
        >
          {languages.map(lang => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
        </select>
      </div>

      {/* Dual Translation Panes: Side-by-side on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Source Pane */}
        <div className="flex flex-col rounded-2xl border border-slate-200 focus-within:border-[#157A4B] bg-white overflow-hidden transition">
          <div className="relative flex-1">
            <textarea
              aria-label="Văn bản gốc"
              value={safeText}
              rows={6}
              maxLength={maxLength}
              disabled={working || listening || extracting}
              placeholder="Nhập văn bản cần dịch..."
              onChange={event => edit(event.target.value)}
              className="w-full h-full min-h-[150px] p-3.5 pr-9 bg-transparent border-0 outline-none resize-none text-sm text-slate-800 placeholder:text-slate-400 leading-relaxed"
            />
            {safeText.length > 0 && !working && !extracting && (
              <button
                type="button"
                onClick={() => edit('')}
                aria-label="Xóa văn bản"
                title="Xóa văn bản"
                className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition"
              >
                <i className="fa-solid fa-xmark text-xs" aria-hidden="true"></i>
              </button>
            )}
          </div>
          <div className="px-3 py-2 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {Recognizer && (
                <button
                  type="button"
                  disabled={working || extracting}
                  onClick={() => (listening ? dictation.current?.abort() : dictate())}
                  aria-label={listening ? 'Dừng nghe giọng nói' : 'Nhập bằng giọng nói'}
                  title={listening ? 'Dừng nghe' : 'Nhập bằng giọng nói'}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                    listening
                      ? 'bg-rose-100 text-rose-700'
                      : 'text-slate-600 hover:bg-white hover:text-[#157A4B]'
                  }`}
                >
                  <i className={`fa-solid ${listening ? 'fa-microphone-slash' : 'fa-microphone'}`} aria-hidden="true"></i>
                  <span>{listening ? 'Dừng' : 'Nói'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={!safeText.trim()}
                onClick={() => speak(safeText, source)}
                aria-label="Nghe văn bản gốc"
                title="Nghe văn bản gốc"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white hover:text-[#157A4B] disabled:opacity-40 inline-flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-volume-high" aria-hidden="true"></i>
                <span>Nghe</span>
              </button>
            </div>
            <span className="text-[11px] text-slate-400 font-medium tabular-nums">
              {safeText.length}/{maxLength}
            </span>
          </div>
        </div>

        {/* Target Pane */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
          <div className="flex-1">
            <textarea
              aria-label="Bản dịch"
              value={safeTranslation}
              rows={6}
              readOnly
              placeholder="Bản dịch sẽ xuất hiện ở đây"
              className="w-full h-full min-h-[150px] p-3.5 bg-transparent border-0 outline-none resize-none text-sm text-slate-800 placeholder:text-slate-400 leading-relaxed"
            />
          </div>
          <div className="px-3 py-2 bg-slate-100/70 border-t border-slate-200/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!safeTranslation}
                onClick={() => speak(safeTranslation, target)}
                aria-label="Nghe bản dịch"
                title="Nghe bản dịch"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white hover:text-[#157A4B] disabled:opacity-40 inline-flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-volume-high" aria-hidden="true"></i>
                <span>Nghe</span>
              </button>
              <button
                type="button"
                disabled={!safeTranslation}
                onClick={() => void copyResult()}
                aria-label="Sao chép bản dịch"
                title="Sao chép bản dịch"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-white hover:text-[#157A4B] disabled:opacity-40 inline-flex items-center gap-1.5 transition"
              >
                <i className={`fa-solid ${copied ? 'fa-check text-[#157A4B]' : 'fa-copy'}`} aria-hidden="true"></i>
                <span>{copied ? 'Đã sao chép' : 'Sao chép'}</span>
              </button>
            </div>
            {detectedLang && (
              <span className="text-[11px] text-slate-500">Nhận diện: {detectedLang}</span>
            )}
          </div>
        </div>
      </div>

      {/* Primary Translate CTA + Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          disabled={!safeText.trim() || working || listening || extracting}
          onClick={() => void translate()}
          className="px-6 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] disabled:opacity-50 text-white text-sm font-bold shadow-sm inline-flex items-center justify-center gap-2 transition"
        >
          <i className={`fa-solid ${working ? 'fa-spinner fa-spin' : 'fa-language'}`} aria-hidden="true"></i>
          <span>{working ? 'Đang dịch…' : 'Dịch văn bản'}</span>
        </button>

        {notice && (
          <p role="status" className="text-xs font-medium text-[#157A4B] m-0">
            {notice}
          </p>
        )}
      </div>

      {/* Short Caption & Collapsible Privacy Note */}
      <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
        <p className="m-0">
          Bản dịch tự động có thể chưa hoàn toàn chính xác. Với tiếng <strong>Tày, Nùng, Dao</strong>, vui lòng tra cứu tại{' '}
          <a href={route('library')} className="text-[#157A4B] font-semibold no-underline hover:underline">
            Từ điển dân tộc
          </a>
          .
        </p>
        <details className="text-xs text-slate-500">
          <summary className="cursor-pointer font-semibold text-slate-600 hover:text-[#157A4B] select-none">
            Lưu ý về quyền riêng tư & xử lý tệp
          </summary>
          <p className="mt-1.5 mb-0 leading-relaxed text-slate-500">
            Quá trình nhận diện chữ từ ảnh và trích xuất tệp PDF, DOCX, TXT được thực hiện trực tiếp trên trình duyệt của bạn — tệp gốc không tải lên máy chủ. Vui lòng kiểm tra và xóa thông tin cá nhân nhạy cảm trước khi bấm Dịch văn bản.
          </p>
        </details>
      </div>
    </section>
  );
}
