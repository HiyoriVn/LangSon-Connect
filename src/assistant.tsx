import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

interface AssistantSource {
  type: 'explore' | 'lesson' | 'dictionary' | 'safety';
  title: string;
  subtitle?: string;
  url: string;
  verified?: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: AssistantSource[];
  error?: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'langson.assistant.history.v1';
const MAX_STORED = 20;
const MAX_INPUT = 500;

const STARTER_PROMPTS = [
  'Gợi ý lịch trình khám phá Lạng Sơn 1 ngày',
  'Đặc sản nổi tiếng ở Lạng Sơn có gì?',
  'Hướng dẫn dựng video bằng CapCut',
  'Từ điển tiếng Tày có những từ nào?',
  'Cẩm nang an toàn khi đi du lịch và dùng mạng',
];

function loadHistory(): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-MAX_STORED) : [];
  } catch {
    return [];
  }
}

function saveHistory(messages: ChatMessage[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_STORED)));
  } catch {
    // Ignore storage quota errors
  }
}

function renderFormattedLine(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={`${keyPrefix}-${idx}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return <em key={`${keyPrefix}-${idx}`}>{part.slice(1, -1)}</em>;
    }
    return <span key={`${keyPrefix}-${idx}`}>{part}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="formatted-reply">
      {lines.map((line, i) =>
        line.trim() === '' ? (
          <br key={i} />
        ) : (
          <p key={i} style={{ margin: '.25rem 0' }}>
            {renderFormattedLine(line, `l${i}`)}
          </p>
        ),
      )}
    </div>
  );
}

export function LangSonAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastQuestion, setLastQuestion] = useState('');
  const [disclaimer, setDisclaimer] = useState(
    'Trợ lý Xứ Lạng tra cứu trực tiếp từ thông tin đã được công bố trên LANGSON CONNECT kèm nguồn tham khảo (chưa bật AI tạo sinh).',
  );

  useEffect(() => {
    saveHistory(messages);
  }, [messages]);

  async function ask(questionText: string) {
    const clean = questionText.trim().slice(0, MAX_INPUT);
    if (clean.length < 2 || busy) return;

    setLastQuestion(clean);
    setInput('');
    setBusy(true);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev.slice(-(MAX_STORED - 2)), userMsg]);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ message: clean }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setMessages(prev => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: data?.error?.message ?? 'Không thể kết nối Trợ lý Xứ Lạng lúc này. Bạn có thể bấm Thử lại.',
            error: true,
            createdAt: new Date().toISOString(),
          },
        ]);
      } else {
        if (typeof data.disclaimer === 'string' && data.disclaimer) {
          setDisclaimer(data.disclaimer);
        }
        setMessages(prev => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: String(data.reply ?? ''),
            sources: Array.isArray(data.sources) ? data.sources : [],
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Mất kết nối máy chủ tra cứu. Vui lòng kiểm tra mạng và thử lại.',
          error: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  function clearHistory() {
    setMessages([]);
    setLastQuestion('');
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  return (
    <section className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col" aria-label="Trợ lý Xứ Lạng">
      <div className="p-4 bg-gradient-to-r from-[#157A4B] to-[#1B8A7A] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-xl shrink-0" aria-hidden="true">
            🤖
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-extrabold text-sm sm:text-base text-white m-0 truncate">Trợ lý Xứ Lạng</h2>
            <p className="text-[11px] text-emerald-100 m-0 truncate">Tra cứu thông tin đã được công bố trên nền tảng</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={clearHistory}
            className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold shrink-0 transition"
          >
            Làm mới
          </button>
        )}
      </div>

      <div className="p-4 space-y-3">
        <p className="text-xs text-slate-600 leading-relaxed m-0">
          {disclaimer} Lịch sử hội thoại chỉ lưu tạm trên thiết bị này; vui lòng không nhập số điện thoại hay thông tin cá nhân.
        </p>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Câu hỏi gợi ý">
          {STARTER_PROMPTS.map(prompt => (
            <button
              key={prompt}
              type="button"
              disabled={busy}
              onClick={() => void ask(prompt)}
              className="px-3 py-1.5 rounded-full bg-emerald-50 hover:bg-[#157A4B] text-[#0F5C38] hover:text-white border border-emerald-200 text-[11px] font-bold transition text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="chat-log" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="text-center py-6 px-3 text-xs text-slate-500 space-y-1">
              <div className="text-2xl" aria-hidden="true">✨</div>
              <p className="m-0">
                Chọn một câu hỏi gợi ý phía trên hoặc hỏi về địa điểm, ẩm thực, lễ hội, kỹ năng số, từ điển Tày–Nùng–Dao hoặc lịch trình Lạng Sơn.
              </p>
            </div>
          ) : (
            messages.map(msg => (
              <div key={msg.id} className={`chat-bubble chat-${msg.role}${msg.error ? ' chat-error' : ''}`}>
                <strong className="block text-[11px] mb-1 opacity-80">
                  {msg.role === 'user' ? 'Bạn' : 'Trợ lý Xứ Lạng'}
                </strong>
                <FormattedReply text={msg.text} />
                {msg.sources && msg.sources.length > 0 && (
                  <div className="chat-sources">
                    <small className="text-[11px] text-slate-500 font-semibold">Nguồn liên quan trên nền tảng:</small>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {msg.sources.map(src => (
                        <a
                          key={src.url + src.title}
                          href={src.url}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-[11px] font-bold transition no-underline"
                        >
                          {src.title}
                          {src.subtitle ? ` · ${src.subtitle}` : ''} →
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {msg.error && lastQuestion && (
                  <button
                    type="button"
                    className="btn-compact mt-2"
                    disabled={busy}
                    onClick={() => void ask(lastQuestion)}
                  >
                    Thử lại
                  </button>
                )}
              </div>
            ))
          )}
          {busy && <p className="text-xs text-[#157A4B] font-semibold m-0" role="status">Đang tra cứu thông tin công bố…</p>}
        </div>

        <form className="flex items-center gap-2" onSubmit={handleSubmit}>
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value.slice(0, MAX_INPUT))}
            placeholder="Hỏi về địa danh, món ăn, bài học số..."
            minLength={2}
            maxLength={MAX_INPUT}
            disabled={busy}
            aria-label="Nhập câu hỏi cho Trợ lý Xứ Lạng"
            required
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-100 focus:bg-white border border-slate-200 focus:border-[#157A4B] outline-none text-xs sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || input.trim().length < 2}
            className="px-4 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition shrink-0"
          >
            <i className="fa-solid fa-paper-plane mr-1" aria-hidden="true"></i>
            {busy ? 'Tìm…' : 'Hỏi'}
          </button>
        </form>
        <div className="text-right text-[11px] text-slate-400">{input.length}/{MAX_INPUT} ký tự</div>
      </div>
    </section>
  );
}
