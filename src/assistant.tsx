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
      <div className="px-4 py-3 bg-gradient-to-r from-[#157A4B] to-[#1B8A7A] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-lg shrink-0" aria-hidden="true">
            🤖
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-extrabold text-sm sm:text-base text-white m-0 truncate">Trợ lý Xứ Lạng</h2>
            <p className="text-[11px] text-emerald-100 m-0 truncate">Tra cứu nội dung đã công bố</p>
          </div>
        </div>
        <button
          type="button"
          disabled={busy || messages.length === 0}
          onClick={clearHistory}
          title="Xóa lịch sử hội thoại"
          className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-45 text-white text-[11px] font-bold shrink-0 inline-flex items-center gap-1 transition"
        >
          <i className="fa-solid fa-trash-can text-[10px]" aria-hidden="true"></i>
          <span>Xóa chat</span>
        </button>
      </div>

      <div className="p-3.5 sm:p-4 space-y-3">
        <p className="text-[11px] text-slate-500 leading-snug m-0">
          Tra cứu dữ liệu đã công bố trên nền tảng (chưa bật AI tạo sinh). Không nhập số điện thoại hay thông tin cá nhân.
        </p>

        {/* Gợi ý câu hỏi gọn 2 cột / chip ngắn */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" role="group" aria-label="Câu hỏi gợi ý">
          {STARTER_PROMPTS.slice(0, 4).map(prompt => (
            <button
              key={prompt}
              type="button"
              disabled={busy}
              onClick={() => void ask(prompt)}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#0F5C38] hover:text-white border border-emerald-200 text-[11px] font-bold transition text-left line-clamp-1"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="chat-log" role="log" aria-live="polite">
          {messages.length === 0 ? (
            <div className="text-center py-4 px-2 text-xs text-slate-500 space-y-1">
              <p className="m-0">
                Chọn gợi ý phía trên hoặc nhập câu hỏi về địa điểm, ẩm thực, lễ hội, kỹ năng số và từ điển Lạng Sơn.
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
                    <small className="text-[11px] text-slate-500 font-semibold">Nguồn liên quan:</small>
                    <div className="flex flex-wrap gap-1.5 mt-1">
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

        {/* Ô nhập dính gọn gàng, tự cuộn vào vùng nhìn thấy khi mở bàn phím mobile */}
        <form className="sticky bottom-0 bg-white pt-1 flex items-center gap-2" onSubmit={handleSubmit}>
          <input
            type="text"
            value={input}
            onFocus={e => e.currentTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}
            onChange={e => setInput(e.target.value.slice(0, MAX_INPUT))}
            placeholder="Nhập câu hỏi về Lạng Sơn, kỹ năng số..."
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
            {busy ? 'Tìm…' : 'Gửi'}
          </button>
        </form>
        <div className="flex items-center justify-between text-[10px] text-slate-400">
          <span className="truncate">{disclaimer}</span>
          <span className="shrink-0 ml-2">{input.length}/{MAX_INPUT}</span>
        </div>
      </div>
    </section>
  );
}
