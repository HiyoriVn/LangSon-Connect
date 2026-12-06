import { useState } from 'react';
import { categories, guideCategories, languages, matches, phrases, route, security, writingLesson } from './content';
import type { Category } from './content';
import { useContent } from './contentStore';
import type { ExploreRecord } from './contentStore';
import { ItemReviews, ReviewSummaryBadge, useReviewSummaries } from './reviews';
import type { ReviewSummary } from './reviews';
import { Translation } from './translation';
import { WeatherWidget } from './weather';

function Filter({ label, value, setValue }: { label: string; value: string; setValue: (value: string) => void }) {
  return <label className="field"><span>{label}</span>
    <input type="search" value={value} onChange={event => setValue(event.target.value)} placeholder="Nhập từ khóa…" />
  </label>;
}

function Empty() {
  return <p className="empty" role="status">Không có kết quả phù hợp. Thử từ khóa hoặc bộ lọc khác.</p>;
}

function LoadingData() {
  return <p className="empty" role="status">Đang tải dữ liệu từ máy chủ…</p>;
}

function Photo({ src, alt }: { src: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed
    ? <img className="card-photo" src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
    : <div className="empty-photo">Ảnh đang được bổ sung</div>;
}

const APP_LOGOS: Record<string, string> = {
  capcut: '/assets/logos/capcut.svg',
  canva: '/assets/logos/canva.svg',
  gemini: '/assets/logos/gemini.svg',
  chatgpt: '/assets/logos/chatgpt.svg',
  tiktok: '/assets/logos/tiktok.svg',
  facebook: '/assets/logos/facebook.svg',
  youtube: '/assets/logos/youtube.svg',
};

export function Digital({ params }: { params: URLSearchParams }) {
  const { guides, source } = useContent();
  const [query, setQuery] = useState('');
  const active = params.get('section') ?? 'all';
  const selected = params.get('item');
  const lessons = [...guides, { ...writingLesson, cat: 'social', icon: '✍️', badge: 'Viết & chia sẻ' }];
  const filtered = lessons.filter(lesson =>
    (selected ? lesson.id === selected : active === 'all' || active === lesson.cat)
    && matches(query, lesson.name, lesson.desc, lesson.badge, ...lesson.steps.map(step => step.title))
  );
  const safety = active === 'safety' ? security.filter((topic, index) =>
    (selected === null || selected === String(index)) && matches(query, topic.title, ...topic.points)) : [];

  return <>
    <h1>Kỹ năng số</h1>
    <p>Học theo từng bước và thực hành với chủ đề Lạng Sơn.</p>
    <nav className="tabs" aria-label="Chủ đề kỹ năng số">
      <a className="button" aria-current={active === 'all' && !selected ? 'page' : undefined} href={route('digital')}>Tất cả bài học</a>
      {Object.entries(guideCategories).map(([id, label]) => <a className="button" key={id} aria-current={active === id ? 'page' : undefined} href={route('digital', { section: id })}>{label}</a>)}
    </nav>
    {!selected && <Filter label="Tìm bài học" value={query} setValue={setQuery} />}
    {source === 'loading' && active !== 'safety' ? <LoadingData /> : active === 'safety' ? (
      safety.length ? <div className="cards">{safety.map(topic => <article className="body" key={topic.title}>
        <h2>{topic.icon} {topic.title}</h2>
        <ul>{topic.points.map(point => <li key={point}>{point.replace(' (ví dụ: có khóa bảo mật https://)', '')}</li>)}</ul>
      </article>)}</div> : <Empty />
    ) : !filtered.length ? <Empty /> : selected ? (
      <article className="body reading">
        <div className="lesson-header">
          {APP_LOGOS[filtered[0].id] ? (
            <img className="app-logo" src={APP_LOGOS[filtered[0].id]} alt={`Logo ${filtered[0].name}`} width="44" height="44" />
          ) : (
            <span className="lesson-icon" aria-hidden="true">{filtered[0].icon}</span>
          )}
          <div>
            <span className="eyebrow">{filtered[0].badge}</span>
            <h2 style={{ margin: '.15rem 0 0' }}>{filtered[0].name}</h2>
          </div>
        </div>
        <p>{filtered[0].desc}</p>
        {filtered[0].steps.map((step, index) => <section className="lesson-step" key={step.title}>
          <h3>{step.title.startsWith('Bước ') ? step.title : `Bước ${index + 1}: ${step.title}`}</h3>
          <p>{step.detail}</p>
          {'image' in step && typeof step.image === 'string' && step.image && (
            <img className="lesson-step-img" src={step.image} alt={`Minh họa ${step.title} (${filtered[0].name})`} loading="lazy" />
          )}
          {'mockupItems' in step && Array.isArray(step.mockupItems) && step.mockupItems.length > 0 && <ul className="step-hints">{step.mockupItems.map((item: string) => <li key={item}>{item}</li>)}</ul>}
        </section>)}
      </article>
    ) : <div className="cards">{filtered.map(lesson => <article className="body lesson-card" key={lesson.id}>
      {APP_LOGOS[lesson.id] ? (
        <img className="app-logo" src={APP_LOGOS[lesson.id]} alt={`Logo ${lesson.name}`} width="42" height="42" />
      ) : (
        <span className="lesson-icon" aria-hidden="true">{lesson.icon}</span>
      )}
      <h2>{lesson.name}</h2><p>{lesson.desc}</p>
      <a className="button" href={route('digital', { item: lesson.id })} aria-label={'Mở bài học ' + lesson.name}>Mở bài học →</a>
    </article>)}</div>}
  </>;
}

function ExploreCard({
  item,
  category,
  expanded,
  reviewSummary,
}: {
  item: ExploreRecord;
  category: Category;
  expanded: boolean;
  reviewSummary?: ReviewSummary;
}) {
  const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.title + ' Lạng Sơn');
  const rateable = category === 'places' || category === 'food';
  return <article className={expanded ? 'explore-card expanded' : 'explore-card'}>
    <Photo src={item.image} alt={item.title} />
    <div className="body">
      <small className="eyebrow">{categories[category]}</small><h2>{item.title}</h2>
      <p className="muted">{item.subtitle}</p><p>{item.summary}</p>
      {expanded ? <>
        {item.meaning && <p>{item.meaning}</p>}
        {item.highlights.length > 0 && <ul>{item.highlights.map(text => <li key={text}>{text}</li>)}</ul>}
        {category === 'places' && <a className="button" href={mapUrl} target="_blank" rel="noreferrer">Tìm trên bản đồ ↗</a>}
        {rateable && <ItemReviews itemType={category} itemId={item.id} />}
      </> : <>
        {rateable && <ReviewSummaryBadge summary={reviewSummary} />}
        <a href={route('explore', { category, item: item.id })}>Tìm hiểu thêm & đánh giá →</a>
      </>}
    </div>
  </article>;
}

export function Explore({ params }: { params: URLSearchParams }) {
  const { explore, areas, source } = useContent();
  const requested = params.get('category') ?? 'places';
  const category = Object.hasOwn(categories, requested) ? requested as Category : 'places';
  const selected = params.get('item');
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const summaries = useReviewSummaries(!selected && (category === 'places' || category === 'food') ? category : null);
  const availableAreas = [...new Set(explore.places.map(p => p.area || areas[p.id] || '').filter(Boolean))];
  const items = explore[category].filter(item => (!selected || selected === item.id)
    && (!area || (item.area || areas[item.id] || '') === area)
    && matches(query, item.title, item.subtitle, item.summary, item.area || areas[item.id] || ''));
  return <>
    <h1>Khám phá Lạng Sơn</h1>
    {!selected && <WeatherWidget />}
    <nav className="tabs" aria-label="Chủ đề khám phá">
      {Object.entries(categories).map(([id, label]) => <a className="button" aria-current={category === id ? 'page' : undefined} key={id} href={route('explore', { category: id })}>{label}</a>)}
    </nav>
    {selected ? <p><a href={route('explore', { category })}>← Xem tất cả {categories[category].toLowerCase()}</a></p> : <div className="filters">
      <Filter label="Tìm trong chuyên mục" value={query} setValue={setQuery} />
      {category === 'places' && availableAreas.length > 0 && <label className="field"><span>Khu vực theo dữ liệu nhóm</span><select value={area} onChange={event => setArea(event.target.value)}>
        <option value="">Tất cả khu vực</option>
        {availableAreas.map(name => <option key={name}>{name}</option>)}
      </select></label>}
    </div>}
    {source === 'loading' ? <LoadingData /> : !items.length ? <Empty /> : <div className={selected ? 'reading' : 'cards'}>
      {items.map(item => <ExploreCard key={item.id} item={item} category={category} expanded={Boolean(selected)} reviewSummary={summaries[`${category}:${item.id}`]} />)}
    </div>}
  </>;
}

export function Library({ params }: { params: URLSearchParams }) {
  const { dictionary, source } = useContent();
  const mode = params.get('mode') ?? 'dictionary';
  const language = languages.find(value => value === params.get('language')) ?? 'Tày';
  const selected = params.get('item');
  const [query, setQuery] = useState('');
  const words = dictionary.filter(word => word.language === language && (!selected || selected === String(word.id))
    && matches(query, word.term, word.meaning, word.example));
  const groups = phrases.flatMap((group, index) => {
    if (selected !== null && selected !== String(index)) return [];
    const items = group.items.filter(item => matches(query, group.cat, ...Object.values(item)));
    return items.length ? [{ ...group, items }] : [];
  });
  return <>
    <h1>Thư viện số</h1>
    <nav className="tabs" aria-label="Nội dung thư viện">
      <a className="button" href={route('library')} aria-current={mode === 'dictionary' ? 'page' : undefined}>Từ điển dân tộc</a>
      <a className="button" href={route('library', { mode: 'phrases' })} aria-current={mode === 'phrases' ? 'page' : undefined}>Hội thoại Việt–Anh</a>
      <a className="button" href={route('library', { mode: 'translation' })} aria-current={mode === 'translation' ? 'page' : undefined}>Dịch văn bản</a>
    </nav>
    {mode !== 'translation' && !selected && <Filter label={mode === 'phrases' ? 'Tìm câu giao tiếp' : 'Tìm từ hoặc nghĩa tiếng Việt'} value={query} setValue={setQuery} />}
    {mode === 'translation' ? <Translation /> : mode === 'phrases' ? (
      groups.length ? <div className="reading result-list">{groups.map(group => <article className="body" key={group.cat}>
        <h2>{group.cat}</h2>{group.items.map(item => <details key={item.q_en}>
          <summary lang="en">{item.q_en}</summary><p>{item.q_vi}</p><p lang="en">{item.a_en}</p><p>{item.a_vi}</p>
        </details>)}
      </article>)}</div> : <Empty />
    ) : <>
      <nav className="tabs" aria-label="Ngôn ngữ từ điển">
        {languages.map(name => <a className="button" key={name} aria-current={name === language ? 'page' : undefined} href={route('library', { language: name })}>Tiếng {name}</a>)}
      </nav>
      {selected && <p><a href={route('library', { language })}>← Xem tất cả từ tiếng {language}</a></p>}
      {source === 'loading' ? <LoadingData /> : !words.length ? <Empty /> : <div className={selected ? 'reading' : 'cards'}>
        {words.map(word => <article className="body" key={word.id}>
          <h2>{word.term}</h2><p>{word.meaning}</p><p>{word.example}</p>
          {selected && word.source && <p><small>{word.source}</small></p>}
        </article>)}
      </div>}
    </>}
  </>;
}

function Flashcards() {
  const { dictionary, source } = useContent();
  const [language, setLanguage] = useState<(typeof languages)[number]>('Tày');
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const words = dictionary.filter(word => word.language === language && matches(query, word.term, word.meaning));
  const safeIndex = words.length ? index % words.length : 0;
  const word = words[safeIndex];
  function move(offset: number) {
    if (!words.length) return;
    setIndex((safeIndex + offset + words.length) % words.length);
    setFlipped(false);
  }

  return <>
    <div className="tabs" role="group" aria-label="Ngôn ngữ flashcard">
      {languages.map(name => <button key={name} aria-pressed={name === language} onClick={() => { setLanguage(name); setIndex(0); setFlipped(false); }}>Tiếng {name}</button>)}
    </div>
    <Filter label="Lọc bộ thẻ" value={query} setValue={value => { setQuery(value); setIndex(0); setFlipped(false); }} />
    {source === 'loading' ? <LoadingData /> : !word ? <Empty /> : <section className="body flash">
      <p>Thẻ {safeIndex + 1} / {words.length}</p>
      <button className="flashcard" onClick={() => setFlipped(!flipped)}>
        <strong>{flipped ? word.meaning : word.term}</strong>
        <small>{flipped ? word.example : 'Nhấn để xem nghĩa'}</small>
      </button>
      <div className="tabs"><button onClick={() => move(-1)}>Thẻ trước</button><button onClick={() => move(1)}>Thẻ tiếp theo</button></div>
    </section>}
  </>;
}

function inferCostumeAnswer(item: ExploreRecord): string | null {
  const haystack = (item.id + ' ' + item.title).toLowerCase();
  if (haystack.includes('tày') || haystack.includes('tay')) return 'Tày';
  if (haystack.includes('nùng') || haystack.includes('nung')) return 'Nùng';
  if (haystack.includes('dao')) return 'Dao';
  return null;
}

function PhotoQuiz({ mode }: { mode: 'places' | 'costume' }) {
  const { explore, source } = useContent();
  const questions = mode === 'places'
    ? explore.places.filter(item => item.image).map(item => ({ item, answer: item.title }))
    : explore.costume
        .map(item => ({ item, answer: inferCostumeAnswer(item) }))
        .filter((q): q is { item: ExploreRecord; answer: string } => Boolean(q.answer && q.item.image));

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (source === 'loading') return <LoadingData />;
  if (questions.length === 0) return <Empty />;

  const question = questions[index];
  if (!question) return <section className="body reading"><h2>Kết quả</h2><p>Bạn trả lời đúng {score}/{questions.length} câu.</p>
    <button onClick={() => { setIndex(0); setAnswer(null); setScore(0); }}>Chơi lại</button>
  </section>;
  const options = mode === 'places' ? Array.from({ length: Math.min(3, questions.length) }, (_, offset) =>
    questions[(index + offset + questions.length - (index % 3)) % questions.length].answer) : languages;
  return <section className="body reading quiz">
    <p>Câu {index + 1} / {questions.length}</p>
    <Photo key={question.item.id} src={question.item.image} alt={mode === 'places' ? 'Ảnh địa danh cần đoán' : 'Ảnh trang phục cần đoán'} />
    <h2>{mode === 'places' ? 'Đây là địa danh nào?' : 'Trang phục này của dân tộc nào?'}</h2>
    <div className="tabs" role="group" aria-label="Đáp án">
      {options.map(option => <button key={option} disabled={answer !== null} aria-pressed={answer === option} onClick={() => {
        setAnswer(option);
        if (option === question.answer) setScore(score + 1);
      }}>{option}</button>)}
    </div>
    {answer !== null && <>
      <p role="status">{answer === question.answer ? 'Chính xác!' : 'Đáp án đúng là ' + question.answer + '.'}</p>
      <button onClick={() => { setIndex(index + 1); setAnswer(null); }}>{index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}</button>
    </>}
  </section>;
}

function CultureQuiz() {
  const { explore, source } = useContent();
  const pool = [
    ...explore.places.map(item => ({ item, categoryLabel: 'Địa điểm du lịch' })),
    ...explore.food.map(item => ({ item, categoryLabel: 'Ẩm thực đặc sản' })),
    ...explore.festival.map(item => ({ item, categoryLabel: 'Lễ hội & Di sản' })),
    ...explore.history.map(item => ({ item, categoryLabel: 'Lịch sử & Văn hóa' })),
  ].filter(entry => entry.item.summary && entry.item.title);

  const questions = pool.slice(0, 8);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (source === 'loading') return <LoadingData />;
  if (questions.length < 3) return <Empty />;

  const current = questions[index];
  if (!current) {
    return <section className="body reading">
      <h2>Kết quả Quiz văn hóa Lạng Sơn</h2>
      <p>Bạn trả lời đúng <strong>{score}/{questions.length}</strong> câu.</p>
      <button onClick={() => { setIndex(0); setAnswer(null); setScore(0); }}>Chơi lại</button>
    </section>;
  }

  const distractors = pool
    .filter(p => p.item.id !== current.item.id)
    .slice((index * 2) % Math.max(1, pool.length - 3), (index * 2) % Math.max(1, pool.length - 3) + 3)
    .map(p => p.item.title);
  const options = [...new Set([current.item.title, ...distractors])].sort((a, b) => a.localeCompare(b, 'vi'));

  return <section className="body reading quiz">
    <p>Câu {index + 1} / {questions.length} · <span className="role-badge">{current.categoryLabel}</span></p>
    <h2>Mô tả sau nói về địa danh, món ăn hoặc nét văn hóa nào của Lạng Sơn?</h2>
    <p className="step-hints">{current.item.summary}</p>
    <div className="tabs" role="group" aria-label="Đáp án quiz văn hóa">
      {options.map(option => <button key={option} disabled={answer !== null} aria-pressed={answer === option} onClick={() => {
        setAnswer(option);
        if (option === current.item.title) setScore(score + 1);
      }}>{option}</button>)}
    </div>
    {answer !== null && <>
      <p role="status">
        {answer === current.item.title ? 'Chính xác! ' : `Đáp án đúng là ${current.item.title}. `}
        {current.item.meaning || current.item.subtitle}
      </p>
      <button onClick={() => { setIndex(index + 1); setAnswer(null); }}>
        {index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
      </button>
    </>}
  </section>;
}

export function Games() {
  const [mode, setMode] = useState<'vocab' | 'places' | 'costume' | 'culture'>('vocab');
  return <>
    <h1>Tiện ích & Trò chơi học tập</h1>
    <div className="tabs" role="group" aria-label="Chọn trò chơi">
      <button aria-pressed={mode === 'vocab'} onClick={() => setMode('vocab')}>Flashcard dân tộc</button>
      <button aria-pressed={mode === 'places'} onClick={() => setMode('places')}>Đoán địa danh</button>
      <button aria-pressed={mode === 'costume'} onClick={() => setMode('costume')}>Đoán trang phục</button>
      <button aria-pressed={mode === 'culture'} onClick={() => setMode('culture')}>Quiz văn hóa</button>
    </div>
    {mode === 'vocab' ? <Flashcards /> : mode === 'culture' ? <CultureQuiz /> : <PhotoQuiz key={mode} mode={mode} />}
  </>;
}
