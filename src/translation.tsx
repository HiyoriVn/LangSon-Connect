import { useEffect, useRef, useState } from 'react';

type Language = 'vi' | 'en';
type TranslationOptions = { sourceLanguage: Language; targetLanguage: Language };
type BrowserTranslator = {
  create(options: TranslationOptions & { signal: AbortSignal }): Promise<{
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
const languageNames = { vi: 'Tiếng Việt', en: 'Tiếng Anh' } as const;
const maxLength = 4000;

export function Translation() {
  const [source, setSource] = useState<Language>('vi');
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [notice, setNotice] = useState('');
  const [working, setWorking] = useState(false);
  const [listening, setListening] = useState(false);
  const request = useRef<AbortController | null>(null);
  const dictation = useRef<Dictation | null>(null);
  const target = source === 'vi' ? 'en' : 'vi';
  const Recognizer = translationBrowser.SpeechRecognition ?? translationBrowser.webkitSpeechRecognition;

  useEffect(() => {
    return () => {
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
    setNotice('');
  }

  async function translate() {
    if (!translationBrowser.Translator) {
      setNotice('Trình duyệt này chưa hỗ trợ dịch tại chỗ. Hãy dùng Chrome trên máy tính hoặc mở Hội thoại Việt–Anh.');
      return;
    }
    const operation = new AbortController();
    request.current = operation;
    setWorking(true);
    setNotice('Đang dịch. Lần đầu trình duyệt có thể cần tải gói ngôn ngữ.');
    try {
      const translator = await translationBrowser.Translator.create({ sourceLanguage: source, targetLanguage: target, signal: operation.signal });
      try {
        const result = await translator.translate(text.trim(), { signal: operation.signal });
        if (!operation.signal.aborted) {
          setTranslation(result);
          setNotice(result ? 'Đã dịch xong.' : 'Trình duyệt chưa trả về bản dịch.');
        }
      } finally {
        translator.destroy();
      }
    } catch {
      if (!operation.signal.aborted) setNotice('Không thể dịch lúc này. Kiểm tra kết nối để tải gói ngôn ngữ rồi thử lại.');
    } finally {
      if (!operation.signal.aborted) setWorking(false);
      if (request.current === operation) request.current = null;
    }
  }

  function dictate() {
    if (!Recognizer || dictation.current) return;
    const session = new Recognizer();
    dictation.current = session;
    session.lang = source === 'vi' ? 'vi-VN' : 'en-US';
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
      setNotice('Đang nghe…');
    } catch {
      dictation.current = null;
      setNotice('Không mở được micrô.');
    }
  }

  function speak(value: string, language: Language) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setNotice('Trình duyệt này chưa hỗ trợ đọc văn bản.');
      return;
    }
    const voice = window.speechSynthesis.getVoices().find(option => option.lang.toLowerCase().split('-')[0] === language);
    if (!voice) {
      setNotice('Thiết bị chưa có giọng đọc cho ' + languageNames[language].toLowerCase() + '.');
      return;
    }
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(value);
    message.voice = voice;
    message.lang = voice.lang;
    window.speechSynthesis.speak(message);
  }

  return <section className="placeholder translation">
    <h2>Dịch Việt–Anh</h2>
    <p>Bản dịch tại chỗ cần Chrome trên máy tính hỗ trợ gói ngôn ngữ. Micrô và giọng đọc tùy trình duyệt và thiết bị.</p>
    <button disabled={working || listening} onClick={() => {
      setSource(target);
      edit(translation || text);
    }}>{languageNames[source]} → {languageNames[target]} · Đổi chiều</button>
    <div className="translation-fields">
      <label className="field"><span>{languageNames[source]}</span>
        <textarea value={text} rows={5} maxLength={maxLength} disabled={working || listening} onChange={event => edit(event.target.value)} />
      </label>
      <label className="field"><span>{languageNames[target]}</span>
        <textarea value={translation} rows={5} readOnly placeholder="Bản dịch hiện ở đây" />
      </label>
    </div>
    <div className="tabs">
      <button disabled={!text.trim() || working || listening} onClick={translate}>Dịch văn bản</button>
      {Recognizer && <button disabled={working} onClick={() => listening ? dictation.current?.abort() : dictate()}>{listening ? 'Dừng nghe' : 'Nhập bằng giọng nói'}</button>}
      <button disabled={!text.trim()} onClick={() => speak(text, source)}>Nghe văn bản gốc</button>
      <button disabled={!translation} onClick={() => speak(translation, target)}>Nghe bản dịch</button>
    </div>
    <p role="status">{notice}</p>
  </section>;
}
