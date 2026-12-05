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
    'Trợ lý Xứ Lạng tra cứu trực tiếp từ dữ liệu đã công bố trong LANGSON CONNECT (không dùng AI tạo sinh chưa phù hợp với học sinh, không bịa thông tin ngoài hệ thống).',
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
    <section className="body reading assistant-box" aria-label="Trợ lý Xứ Lạng">
      <div className="section-heading">
        <div>
          <h2>Trợ lý Xứ Lạng</h2>
          <span className="status-pill status-pending">Chế độ tra cứu dữ liệu công bố (D1)</span>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn-compact" disabled={busy} onClick={clearHistory}>
            Xóa hội thoại
          </button>
        )}
      </div>
      <p className="muted" style={{ fontSize: '.88rem' }}>
        {disclaimer} Lịch sử hội thoại chỉ lưu tạm trên thiết bị này; vui lòng không nhập số điện
        thoại hoặc thông tin cá nhân.
      </p>

      <div className="tabs" role="group" aria-label="Câu hỏi gợi ý">
        {STARTER_PROMPTS.map(prompt => (
          <button
            key={prompt}
            type="button"
            className="btn-compact"
            disabled={busy}
            onClick={() => void ask(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 ? (
          <p className="muted">
            Chọn một câu hỏi gợi ý phía trên hoặc nhập câu hỏi về địa điểm, ẩm thực, lễ hội, bài
            học kỹ năng số, từ điển Tày–Nùng–Dao hoặc lịch trình tham quan Lạng Sơn.
          </p>
        ) : (
          messages.map(msg => (
            <div key={msg.id} className={`chat-bubble chat-${msg.role}${msg.error ? ' chat-error' : ''}`}>
              <strong>{msg.role === 'user' ? 'Bạn' : 'Trợ lý Xứ Lạng'}</strong>
              <FormattedReply text={msg.text} />
              {msg.sources && msg.sources.length > 0 && (
                <div className="chat-sources">
                  <small className="muted">Nguồn nội bộ liên quan:</small>
                  <div className="tabs" style={{ margin: '.35rem 0 0' }}>
                    {msg.sources.map(src => (
                      <a key={src.url + src.title} className="button btn-compact" href={src.url}>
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
                  className="btn-compact"
                  disabled={busy}
                  onClick={() => void ask(lastQuestion)}
                >
                  Thử lại
                </button>
              )}
            </div>
          ))
        )}
        {busy && <p role="status">Đang tra cứu dữ liệu công bố…</p>}
      </div>

      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value.slice(0, MAX_INPUT))}
          placeholder="Hỏi về địa danh, món ăn, bài học số, từ điển Tày/Nùng/Dao…"
          minLength={2}
          maxLength={MAX_INPUT}
          disabled={busy}
          aria-label="Nhập câu hỏi cho Trợ lý Xứ Lạng"
          required
        />
        <button type="submit" disabled={busy || input.trim().length < 2}>
          {busy ? 'Đang tìm…' : 'Hỏi'}
        </button>
      </form>
      <small className="muted">{input.length}/{MAX_INPUT} ký tự</small>
    </section>
  );
}
