import { useEffect, useState } from 'react';
import { categories, guideCategories, languages, matches, phrases, route, security, writingLesson } from './content';
import type { Category } from './content';
import { useContent } from './contentStore';
import type { ExploreRecord, LessonQuizQuestion, LessonRecord } from './contentStore';
import { ItemReviews, ReviewSummaryBadge, useReviewSummaries } from './reviews';
import type { ReviewSummary } from './reviews';
import { Translation } from './translation';
import { WeatherWidget } from './weather';

const APP_LOGOS: Record<string, string> = {
  capcut: '/assets/logos/capcut.svg',
  canva: '/assets/logos/canva.svg',
  gemini: '/assets/logos/gemini.svg',
  chatgpt: '/assets/logos/chatgpt.svg',
  notebooklm: '/assets/logos/notebooklm.svg',
  claude: '/assets/logos/claude.svg',
  tiktok: '/assets/logos/tiktok.svg',
  facebook: '/assets/logos/facebook.svg',
  youtube: '/assets/logos/youtube.svg',
};

const SHORT_LESSON_BADGE: Record<string, string> = {
  capcut: 'Dựng video',
  canva: 'Thiết kế ảnh',
  gemini: 'Trợ lý AI',
  chatgpt: 'Hội thoại AI',
  notebooklm: 'Ghi chú AI',
  claude: 'Trợ lý AI (18+)',
  tiktok: 'Video ngắn',
  facebook: 'Mạng xã hội',
  youtube: 'Video dài',
  'viet-bai-gioi-thieu': 'Viết & chia sẻ',
};

const DIGITAL_SIDEBAR: Array<{ id: string; label: string; shortLabel: string; icon: string; color: string }> = [
  { id: 'all', label: 'Tất cả bài học', shortLabel: 'Tất cả', icon: 'fa-solid fa-microchip', color: 'text-[#157A4B]' },
  { id: 'video', label: 'Dựng phim & Ảnh (CapCut, Canva)', shortLabel: 'Video & Ảnh', icon: 'fa-solid fa-film', color: 'text-amber-600' },
  { id: 'ai', label: 'Làm chủ AI (Gemini, ChatGPT, NotebookLM, Claude)', shortLabel: 'Công cụ AI', icon: 'fa-solid fa-robot', color: 'text-blue-600' },
  { id: 'social', label: 'Sáng tạo & Đăng bài (TikTok, FB, YT)', shortLabel: 'Mạng xã hội', icon: 'fa-solid fa-share-nodes', color: 'text-pink-600' },
  { id: 'safety', label: 'Bảo mật & An toàn mạng', shortLabel: 'An toàn mạng', icon: 'fa-solid fa-shield-halved', color: 'text-emerald-600' },
];

const EXPLORE_SIDEBAR: Array<{ id: Category; label: string; shortLabel: string; icon: string; color: string }> = [
  { id: 'places', label: 'Gợi ý địa điểm', shortLabel: 'Địa điểm', icon: 'fa-solid fa-location-dot', color: 'text-[#157A4B]' },
  { id: 'food', label: 'Món ăn truyền thống', shortLabel: 'Ẩm thực', icon: 'fa-solid fa-utensils', color: 'text-amber-600' },
  { id: 'costume', label: 'Trang phục truyền thống', shortLabel: 'Trang phục', icon: 'fa-solid fa-shirt', color: 'text-indigo-600' },
  { id: 'festival', label: 'Các ngày lễ hội & Ý nghĩa', shortLabel: 'Lễ hội', icon: 'fa-solid fa-drum', color: 'text-rose-600' },
  { id: 'history', label: 'Lịch sử & Di sản Xứ Lạng', shortLabel: 'Lịch sử', icon: 'fa-solid fa-landmark', color: 'text-emerald-700' },
];

function Empty({ text }: { text?: string }) {
  return (
    <div className="empty" role="status">
      <div className="text-2xl mb-1" aria-hidden="true">🔍</div>
      <p className="m-0">{text ?? 'Không có kết quả phù hợp. Thử từ khóa hoặc bộ lọc khác.'}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Đang tải dữ liệu">
      {[1, 2, 3].map((n) => (
        <div key={n} className="bg-white rounded-3xl p-4 border border-emerald-100 animate-pulse space-y-3">
          <div className="aspect-[16/10] bg-emerald-100/70 rounded-2xl"></div>
          <div className="h-4 bg-emerald-100 rounded w-2/3"></div>
          <div className="h-3 bg-slate-100 rounded w-full"></div>
        </div>
      ))}
    </div>
  );
}

function Photo({ src, alt, className = 'w-full aspect-[16/10] object-cover' }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <div className="w-full aspect-[16/10] bg-emerald-50 text-emerald-700/80 flex flex-col items-center justify-center text-xs font-semibold gap-1.5 border-b border-emerald-100">
      <i className="fa-regular fa-image text-2xl text-emerald-400" aria-hidden="true"></i>
      <span>Ảnh đang cập nhật</span>
    </div>
  );
}

function speakWord(text: string, lang = 'vi-VN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  window.speechSynthesis.speak(utter);
}

/* ========================================================================= */
/* 1. KỸ NĂNG SỐ (P0 MOBILE-FIRST TABS + DESKTOP SIDEBAR + IMAGE LIGHTBOX)   */
/* ========================================================================= */
export function Digital({ params }: { params: URLSearchParams }) {
  const { guides, source } = useContent();
  const [query, setQuery] = useState('');
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [zoomImg, setZoomImg] = useState<{ src: string; alt: string } | null>(null);
  const active = params.get('section') ?? 'all';
  const selected = params.get('item');
  const lessons = [...guides, { ...writingLesson, cat: 'social', icon: '✍️', badge: 'Viết & chia sẻ' }];
  const filtered = lessons.filter(
    (lesson) =>
      (selected ? lesson.id === selected : active === 'all' || active === lesson.cat) &&
      matches(query, lesson.name, lesson.desc, lesson.badge, ...lesson.steps.map((step) => step.title)),
  );
  const safety =
    active === 'safety'
      ? security.filter(
          (topic, index) => (selected === null || selected === String(index)) && matches(query, topic.title, ...topic.points),
        )
      : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
      {/* Sidebar chỉ hiển thị trên Desktop (lg+) */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4">
        <nav aria-label="Chủ đề kỹ năng số" className="bg-white rounded-3xl p-3.5 border border-emerald-100 shadow-sm space-y-1.5">
          {DIGITAL_SIDEBAR.map((item) => {
            const isActive = !selected && active === item.id;
            const href = item.id === 'all' ? route('digital') : route('digital', { section: item.id });
            return (
              <a
                key={item.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition no-underline ${
                  isActive
                    ? 'font-bold bg-[#157A4B] text-white shadow-sm'
                    : 'font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#157A4B]'
                }`}
              >
                <i className={`${item.icon} w-5 text-center ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="rounded-3xl p-5 bg-gradient-to-br from-sky-100 via-emerald-50 to-amber-50 border border-emerald-100 text-center shadow-sm">
          <p className="font-display font-black text-lg text-[#0F4C81] italic">Kỹ năng số</p>
          <p className="font-display font-bold text-sm text-[#157A4B] mb-2">Kết nối tương lai</p>
          <div className="text-4xl my-2" aria-hidden="true">🗼🌄📱</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ứng dụng công nghệ quảng bá vẻ đẹp Xứ Lạng ra thế giới
          </p>
        </div>
      </aside>

      {/* Nội dung chính — xuất hiện ngay đầu trang trên mobile */}
      <div className="lg:col-span-9 space-y-4 sm:space-y-5">
        <div className="banner-digital-bg rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#157A4B] mb-1.5">Học tập công nghệ số</h1>
          <p className="text-slate-700 font-medium text-xs sm:text-sm lg:text-base max-w-xl leading-relaxed m-0">
            Hướng dẫn từng bước kèm ảnh chụp thực tế cho <strong>{guides.length} ứng dụng phổ biến</strong>, kỹ năng viết bài và bảo mật an toàn mạng.
          </p>
        </div>

        {/* Mobile Horizontal Scrollable Category Tabs (< lg) */}
        <nav
          aria-label="Chọn nhóm kỹ năng số"
          className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
        >
          {DIGITAL_SIDEBAR.map((item) => {
            const isActive = !selected && active === item.id;
            const href = item.id === 'all' ? route('digital') : route('digital', { section: item.id });
            return (
              <a
                key={item.id}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition no-underline ${
                  isActive
                    ? 'bg-[#157A4B] text-white shadow-sm'
                    : 'bg-white border border-emerald-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                <i className={`${item.icon} ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                <span>{item.shortLabel}</span>
              </a>
            );
          })}
        </nav>

        {/* Thanh tìm kiếm nhanh */}
        {!selected && (
          <div className="relative">
            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs" aria-hidden="true"></i>
            <input
              type="search"
              aria-label="Tìm bài học kỹ năng số"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm nhanh bài học (VD: CapCut, Canva, Gemini, bảo mật)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-emerald-200 focus:border-[#157A4B] outline-none text-sm shadow-sm"
            />
          </div>
        )}

        {/* Danh sách hoặc chi tiết bài học */}
        {source === 'loading' && active !== 'safety' ? (
          <LoadingSkeleton />
        ) : active === 'safety' ? (
          safety.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <article className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-3">
                <h2 className="font-display font-extrabold text-slate-800 text-base">Cần trợ giúp khi đi lại</h2>
                <p className="text-sm">Khi đi lạc, dừng ở nơi an toàn và báo cho người đi cùng, ban tổ chức hoặc lực lượng tại chỗ. Gửi vị trí và mô tả mốc dễ nhận biết. Trước khi đi đường núi, kiểm tra thời tiết và báo lịch trình cho người đi cùng.</p>
                <ul className="text-sm space-y-1">
                  <li><a href="tel:112">112</a> · Sự cố, thiên tai và cứu nạn</li>
                  <li><a href="tel:113">113</a> · Công an</li>
                  <li><a href="tel:114">114</a> · Chữa cháy và cứu hộ</li>
                  <li><a href="tel:115">115</a> · Cấp cứu y tế</li>
                  <li><a href="tel:111">111</a> · Tổng đài quốc gia bảo vệ trẻ em</li>
                </ul>
                <p className="text-xs">
                  <a href="https://lspa.langson.gov.vn/ho-tro-du-khach">Hỗ trợ du khách Lạng Sơn</a>
                  {' · '}<a href="https://xaydungchinhsach.chinhphu.vn/nhung-dieu-can-biet-ve-tong-dai-112-so-dien-thoai-tiep-nhan-thong-tin-va-noi-dung-thong-tin-ve-su-co-tham-hoa-119250714134442873.htm">Thông tin tổng đài khẩn cấp</a>
                  {' · '}<a href="https://tiengchuong.chinhphu.vn/khai-truong-tong-dai-quoc-gia-bao-ve-tre-em-11320902.htm">Thông tin về 111</a>
                </p>
              </article>
              {safety.map((topic) => (
                <article key={topic.title} className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm space-y-3">
                  <h2 className="font-display font-extrabold text-slate-800 text-base flex items-center gap-2">
                    <span className="text-2xl" aria-hidden="true">{topic.icon}</span>
                    <span>{topic.title}</span>
                  </h2>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 pl-4 list-disc">
                    {topic.points.map((point) => (
                      <li key={point}>{point.replace(' (ví dụ: có khóa bảo mật https://)', '')}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <Empty />
          )
        ) : !filtered.length ? (
          <Empty />
        ) : selected ? (
          <article className="bg-white rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
              <div className="flex items-center gap-3.5">
                {APP_LOGOS[filtered[0].id] ? (
                  <img
                    src={APP_LOGOS[filtered[0].id]}
                    alt={`Logo ${filtered[0].name}`}
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl shadow-sm object-contain"
                  />
                ) : (
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-emerald-50 flex items-center justify-center text-3xl" aria-hidden="true">
                    {filtered[0].icon}
                  </div>
                )}
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#157A4B] text-[11px] font-bold mb-1">
                    {filtered[0].badge}
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-800 m-0">{filtered[0].name}</h2>
                </div>
              </div>
              <a
                href={route('digital')}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#157A4B] text-xs font-bold transition no-underline"
              >
                <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true"></i>Tất cả bài học
              </a>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed m-0">{filtered[0].desc}</p>

            {/* Lưu ý an toàn & điều kiện độ tuổi */}
            {'safetyNote' in filtered[0] && typeof filtered[0].safetyNote === 'string' && filtered[0].safetyNote && (
              <div className="rounded-2xl p-4 bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm leading-relaxed flex items-start gap-2.5">
                <i className="fa-solid fa-shield-halved text-amber-600 text-base mt-0.5 shrink-0" aria-hidden="true"></i>
                <div>
                  <strong>Lưu ý an toàn: </strong>
                  {filtered[0].safetyNote}
                </div>
              </div>
            )}

            {/* Mục tiêu bài học (H04) */}
            {'objectives' in filtered[0] && Array.isArray(filtered[0].objectives) && filtered[0].objectives.length > 0 && (
              <div className="rounded-2xl p-4 bg-emerald-50/70 border border-emerald-200 space-y-2">
                <h3 className="font-display font-extrabold text-[#157A4B] text-sm m-0 flex items-center gap-2">
                  <i className="fa-solid fa-bullseye" aria-hidden="true"></i>
                  Mục đích sử dụng & Mục tiêu bài học
                </h3>
                <ul className="space-y-1.5 m-0 pl-5 text-xs sm:text-sm text-slate-700">
                  {filtered[0].objectives.map((obj: string) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Nguồn tham khảo bài học */}
            {'source' in filtered[0] && typeof filtered[0].source === 'string' && filtered[0].source && (
              <div className="text-xs text-slate-500">
                <strong className="text-slate-700">Nguồn tham khảo: </strong>
                <a
                  href={filtered[0].source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#157A4B] hover:underline font-semibold break-all"
                >
                  {filtered[0].source} ↗
                </a>
              </div>
            )}

            {/* Điều hướng nhanh từng bước */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveStepIdx(null)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  activeStepIdx === null ? 'bg-[#157A4B] text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                Tất cả ({filtered[0].steps.length} bước)
              </button>
              {filtered[0].steps.map((step, i) => (
                <button
                  key={step.title}
                  type="button"
                  onClick={() => setActiveStepIdx(i)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeStepIdx === i ? 'bg-[#157A4B] text-white' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  Bước {i + 1}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {filtered[0].steps.map((step, index) => {
                if (activeStepIdx !== null && activeStepIdx !== index) return null;
                return (
                  <section
                    key={step.title}
                    className="rounded-2xl p-4 sm:p-5 bg-[#F8FCF9] border border-emerald-100 space-y-3"
                  >
                    <h3 className="font-display font-extrabold text-slate-800 text-base flex items-center gap-2.5 m-0">
                      <span className="w-7 h-7 rounded-full bg-[#157A4B] text-white text-xs font-black flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <span>{step.title.startsWith('Bước ') ? step.title : `Bước ${index + 1}: ${step.title}`}</span>
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed m-0">{step.detail}</p>
                    {(() => {
                      const stepImgs: string[] =
                        'images' in step && Array.isArray(step.images) && step.images.length > 0
                          ? step.images.filter((x): x is string => typeof x === 'string' && Boolean(x))
                          : 'image' in step && typeof step.image === 'string' && step.image
                            ? [step.image]
                            : [];
                      if (stepImgs.length === 0) return null;
                      return (
                        <div className="pt-1 space-y-1.5">
                          <div className={stepImgs.length > 1 ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
                            {stepImgs.map((imgSrc, imgIdx) => (
                              <button
                                key={imgSrc}
                                type="button"
                                onClick={() =>
                                  setZoomImg({
                                    src: imgSrc,
                                    alt: `Minh họa ${step.title}${stepImgs.length > 1 ? ` (${imgIdx + 1}/${stepImgs.length})` : ''}`,
                                  })
                                }
                                className="block p-0 border-0 bg-transparent text-left"
                                aria-label={`Phóng to ảnh minh họa ${step.title}`}
                              >
                                <img
                                  className="lesson-step-img"
                                  src={imgSrc}
                                  alt={`Minh họa ${step.title}${stepImgs.length > 1 ? ` (${imgIdx + 1})` : ''}`}
                                  loading="lazy"
                                />
                              </button>
                            ))}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            <i className="fa-solid fa-magnifying-glass-plus mr-1 text-[#157A4B]" aria-hidden="true"></i>
                            Chạm vào ảnh để phóng to{stepImgs.length > 1 ? ` (${stepImgs.length} ảnh minh họa)` : ''}
                          </div>
                        </div>
                      );
                    })()}
                    {'mockupItems' in step && Array.isArray(step.mockupItems) && step.mockupItems.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {step.mockupItems.map((item: string) => (
                          <span
                            key={item}
                            className="px-3 py-1 rounded-full bg-white border border-emerald-200 text-xs font-semibold text-emerald-900"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Bài tập thực hành & Câu hỏi kiểm tra cuối bài (H04) */}
            <LessonCompletionSection lesson={filtered[0] as LessonRecord} />
          </article>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
                {active === 'all'
                  ? 'Ứng dụng & Bài hướng dẫn'
                  : guideCategories[active as keyof typeof guideCategories] ?? 'Bài học'}
              </h2>
              <span className="text-[11px] sm:text-xs font-bold text-[#157A4B] bg-emerald-50 px-3 py-1 rounded-full shrink-0">
                {active === 'all' ? `${guides.length} ứng dụng • ${filtered.length} bài` : `${filtered.length} bài`}
              </span>
            </div>

            {/* Mobile 2 cột gọn gàng, Desktop 3 cột */}
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filtered.map((lesson) => (
                <article
                  key={lesson.id}
                  className="card-hover bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-emerald-100 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      {APP_LOGOS[lesson.id] ? (
                        <img
                          src={APP_LOGOS[lesson.id]}
                          alt={`Logo ${lesson.name}`}
                          width={44}
                          height={44}
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl object-contain shadow-sm shrink-0"
                        />
                      ) : (
                        <span
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0"
                          aria-hidden="true"
                        >
                          {lesson.icon}
                        </span>
                      )}
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#157A4B] block">
                          {SHORT_LESSON_BADGE[lesson.id] ?? lesson.badge}
                        </span>
                        <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base leading-snug m-0">
                          {lesson.name}
                        </h3>
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed line-clamp-2 sm:line-clamp-3 m-0">
                      {lesson.desc}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-100">
                    <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500">
                      <i className="fa-solid fa-list-check mr-1 text-emerald-600" aria-hidden="true"></i>
                      {lesson.steps.length} bước
                    </span>
                    <a
                      href={route('digital', { item: lesson.id })}
                      aria-label={`Mở bài học ${lesson.name}`}
                      className="px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-[11px] sm:text-xs font-bold transition no-underline"
                    >
                      Học →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox phóng to ảnh hướng dẫn */}
      {zoomImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomImg.alt}
          onClick={() => setZoomImg(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomImg(null)}
              aria-label="Đóng ảnh phóng to"
              className="self-end mb-2 px-3.5 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold shadow"
            >
              <i className="fa-solid fa-xmark mr-1" aria-hidden="true"></i>Đóng
            </button>
            <img
              src={zoomImg.src}
              alt={zoomImg.alt}
              className="max-w-full max-h-[82vh] rounded-2xl shadow-2xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}

const LESSON_PROGRESS_KEY = 'ls_lesson_completion_v1';

function readLessonProgress(): Record<string, { score: number; total: number; completedAt: string }> {
  try {
    const raw = localStorage.getItem(LESSON_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { score: number; total: number; completedAt: string }>) : {};
  } catch {
    return {};
  }
}

function LessonCompletionSection({ lesson }: { lesson: LessonRecord }) {
  const quiz: LessonQuizQuestion[] = Array.isArray(lesson.quiz) ? lesson.quiz : [];
  const practice = typeof lesson.practice === 'string' ? lesson.practice : '';
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [savedRecord, setSavedRecord] = useState<{ score: number; total: number; completedAt: string } | null>(() => {
    const map = readLessonProgress();
    return map[lesson.id] ?? null;
  });

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    const map = readLessonProgress();
    setSavedRecord(map[lesson.id] ?? null);
  }, [lesson.id]);

  if (!practice && quiz.length === 0) return null;

  const answeredCount = Object.keys(answers).length;
  const correctCount = quiz.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0);

  function submitQuiz() {
    setSubmitted(true);
    if (quiz.length > 0 && correctCount === quiz.length) {
      const next = readLessonProgress();
      const rec = { score: correctCount, total: quiz.length, completedAt: new Date().toISOString() };
      next[lesson.id] = rec;
      try {
        localStorage.setItem(LESSON_PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors in private browsing
      }
      setSavedRecord(rec);
    }
  }

  return (
    <div className="space-y-4 pt-2 border-t border-emerald-100">
      {practice && (
        <section className="rounded-2xl p-4 sm:p-5 bg-amber-50/70 border border-amber-200 space-y-1.5">
          <h3 className="font-display font-extrabold text-amber-900 text-sm sm:text-base m-0 flex items-center gap-2">
            <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
            Bài tập thực hành
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed m-0">{practice}</p>
        </section>
      )}

      {quiz.length > 0 && (
        <section className="rounded-2xl p-4 sm:p-5 bg-white border border-emerald-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0 flex items-center gap-2">
              <i className="fa-solid fa-circle-question text-[#157A4B]" aria-hidden="true"></i>
              Câu hỏi kiểm tra cuối bài ({quiz.length} câu)
            </h3>
            {savedRecord ? (
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-extrabold">
                <i className="fa-solid fa-circle-check mr-1" aria-hidden="true"></i>
                Đã hoàn thành ({savedRecord.score}/{savedRecord.total})
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                Chưa hoàn thành
              </span>
            )}
          </div>

          <div className="space-y-4">
            {quiz.map((q, qIdx) => {
              const picked = answers[qIdx];
              const isCorrect = picked === q.correctIndex;
              return (
                <div key={q.question} className="rounded-xl p-3.5 bg-[#F8FCF9] border border-emerald-100 space-y-2.5">
                  <p className="font-bold text-slate-800 text-xs sm:text-sm m-0">
                    Câu {qIdx + 1}: {q.question}
                  </p>
                  <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label={`Câu ${qIdx + 1}`}>
                    {q.options.map((opt, oIdx) => {
                      const selected = picked === oIdx;
                      let cls = 'bg-white hover:bg-emerald-50 border-slate-200 text-slate-700';
                      if (submitted) {
                        if (oIdx === q.correctIndex) cls = 'bg-emerald-100 border-emerald-500 text-emerald-900 font-bold';
                        else if (selected) cls = 'bg-rose-100 border-rose-400 text-rose-900';
                      } else if (selected) {
                        cls = 'bg-emerald-50 border-[#157A4B] text-[#157A4B] font-bold';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={submitted}
                          aria-pressed={selected}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p
                      role="status"
                      className={`text-xs rounded-lg p-2.5 m-0 ${
                        isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                      }`}
                    >
                      <strong>{isCorrect ? '✅ Chính xác: ' : '❌ Chưa đúng: '}</strong>
                      {q.explanation || `Đáp án đúng là: ${q.options[q.correctIndex]}.`}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {!submitted ? (
              <button
                type="button"
                disabled={answeredCount < quiz.length}
                onClick={submitQuiz}
                className="px-5 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition"
              >
                Kiểm tra đáp án ({answeredCount}/{quiz.length})
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3 w-full justify-between">
                <p role="status" className="text-xs sm:text-sm font-bold text-slate-800 m-0">
                  Kết quả: <span className="text-[#157A4B]">{correctCount}/{quiz.length}</span> câu đúng
                  {correctCount === quiz.length
                    ? ' — Chúc mừng, bạn đã hoàn thành bài học này!'
                    : ' — Hãy xem lại giải thích và thử làm lại để đạt 100%.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 text-xs font-bold transition"
                >
                  <i className="fa-solid fa-rotate-right mr-1" aria-hidden="true"></i>Làm lại
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/* ========================================================================= */
/* 2. KHÁM PHÁ LẠNG SƠN (P0 MOBILE TABS + STANDARDIZED 16:10 PHOTO CARDS)    */
/* ========================================================================= */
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
  const album = (
    item.gallery && item.gallery.length > 0 ? item.gallery : item.image ? [item.image] : []
  ).filter(Boolean);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (expanded) {
    const safeIdx = album.length ? activePhotoIdx % album.length : 0;
    const currentPhoto = album[safeIdx] ?? item.image;
    const stepPhoto = (delta: number) => {
      if (album.length <= 1) return;
      setActivePhotoIdx((safeIdx + delta + album.length) % album.length);
    };

    return (
      <article className="bg-white rounded-3xl border border-emerald-100 shadow-md overflow-hidden">
        <div className="relative bg-slate-900/5">
          {currentPhoto ? (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="block w-full p-0 border-0 bg-transparent cursor-zoom-in"
              aria-label={`Phóng to ảnh ${item.title}`}
            >
              <Photo src={currentPhoto} alt={item.title} className="w-full max-h-[440px] object-cover" />
            </button>
          ) : (
            <Photo src={null} alt={item.title} className="w-full max-h-[440px] object-cover" />
          )}
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#157A4B]/90 text-white text-xs font-bold backdrop-blur-sm">
            {categories[category]}
          </span>
          {album.length > 1 && (
            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-slate-900/75 text-white text-xs font-bold backdrop-blur-sm">
              <i className="fa-regular fa-images mr-1" aria-hidden="true"></i>
              {safeIdx + 1} / {album.length}
            </span>
          )}
          {album.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => stepPhoto(-1)}
                aria-label="Ảnh trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/65 hover:bg-slate-900/85 text-white flex items-center justify-center transition"
              >
                <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true"></i>
              </button>
              <button
                type="button"
                onClick={() => stepPhoto(1)}
                aria-label="Ảnh tiếp theo"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/65 hover:bg-slate-900/85 text-white flex items-center justify-center transition"
              >
                <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true"></i>
              </button>
            </>
          )}
        </div>

        {/* Album thumbnail strip khi mục có nhiều ảnh */}
        {album.length > 1 && (
          <div className="px-5 pt-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {album.map((imgUrl, idx) => (
              <button
                key={imgUrl}
                type="button"
                onClick={() => setActivePhotoIdx(idx)}
                aria-label={`Xem ảnh ${idx + 1} của ${item.title}`}
                className={`shrink-0 rounded-xl overflow-hidden border-2 p-0 bg-transparent transition ${
                  idx === safeIdx ? 'border-[#157A4B] ring-2 ring-emerald-200' : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <img src={imgUrl} alt="" loading="lazy" className="w-20 h-14 object-cover block" />
              </button>
            ))}
          </div>
        )}

        <div className="p-5 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-800 m-0">{item.title}</h2>
              {item.subtitle && <p className="text-sm font-semibold text-[#157A4B] mt-1 mb-0">{item.subtitle}</p>}
            </div>
            {category === 'places' && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-xs font-bold transition inline-flex items-center gap-1.5 no-underline"
              >
                <i className="fa-solid fa-map-location-dot" aria-hidden="true"></i>
                <span>Chỉ đường Google Maps ↗</span>
              </a>
            )}
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed m-0">{item.summary}</p>
          {item.meaning && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-sm text-slate-700 leading-relaxed">
              <strong className="text-[#0F5C38]">Giá trị & Ý nghĩa: </strong>
              {item.meaning}
            </div>
          )}
          {item.highlights.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-extrabold text-slate-800 text-sm m-0">Điểm nổi bật</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 list-none p-0 m-0">
                {item.highlights.map((text) => (
                  <li key={text} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">
                    <i className="fa-solid fa-circle-check text-[#157A4B] mt-0.5 shrink-0" aria-hidden="true"></i>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {item.source && (
            <div className="text-xs text-slate-500 pt-1">
              <i className="fa-solid fa-book-bookmark mr-1.5 text-[#157A4B]" aria-hidden="true"></i>
              <strong>Nguồn:</strong>{' '}
              {item.source.startsWith('https://')
                ? <a href={item.source} target="_blank" rel="noreferrer">Xem tài liệu tham khảo</a>
                : item.source}
            </div>
          )}
          {item.id === 'hat-then' && album.includes('/assets/explore/festivals/dan-tinh-lang-son.jpg') && (
            <p className="text-xs text-slate-500">
              Ảnh đàn tính tại Lạng Sơn: <a href="https://commons.wikimedia.org/wiki/File:Dan_Tinh_lute_from_Vietnam.jpg">DTH-BD-NVT, Wikimedia Commons</a>
              {' · '}<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>
            </p>
          )}
          {item.id === 'vit-quay' && !album.length && (
            <p className="text-xs text-slate-500">Ảnh đang cập nhật. Có thể xem ảnh món ăn tại nguồn tham khảo.</p>
          )}
          {rateable && (
            <div className="pt-4 border-t border-emerald-100">
              <ItemReviews itemType={category} itemId={item.id} />
            </div>
          )}
        </div>

        {/* Lightbox phóng to album ảnh */}
        {lightboxOpen && currentPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ảnh phóng to ${item.title}`}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="relative max-w-4xl w-full flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
              <div className="w-full flex items-center justify-between text-white text-xs font-bold">
                <span>
                  {item.title} {album.length > 1 ? `(${safeIdx + 1}/${album.length})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Đóng ảnh phóng to"
                  className="px-3.5 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold shadow"
                >
                  <i className="fa-solid fa-xmark mr-1" aria-hidden="true"></i>Đóng
                </button>
              </div>
              <div className="relative flex items-center justify-center w-full">
                {album.length > 1 && (
                  <button
                    type="button"
                    onClick={() => stepPhoto(-1)}
                    aria-label="Ảnh trước"
                    className="absolute left-2 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow"
                  >
                    <i className="fa-solid fa-chevron-left" aria-hidden="true"></i>
                  </button>
                )}
                <img
                  src={currentPhoto}
                  alt={item.title}
                  className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl object-contain bg-black"
                />
                {album.length > 1 && (
                  <button
                    type="button"
                    onClick={() => stepPhoto(1)}
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-2 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow"
                  >
                    <i className="fa-solid fa-chevron-right" aria-hidden="true"></i>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="card-hover group bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="relative overflow-hidden">
        <Photo
          src={item.image}
          alt={item.title}
          className="w-full aspect-[16/10] object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {album.length > 1 && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-bold backdrop-blur-sm">
            <i className="fa-regular fa-images mr-1" aria-hidden="true"></i>
            {album.length} ảnh
          </span>
        )}
        {item.area && (
          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold backdrop-blur-sm">
            <i className="fa-solid fa-location-dot text-rose-400 mr-1" aria-hidden="true"></i>
            {item.area}
          </span>
        )}
      </div>
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-[#157A4B] uppercase tracking-wide">{categories[category]}</span>
          <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg mt-0.5 mb-0 group-hover:text-[#157A4B] transition">
            {item.title}
          </h2>
          {item.subtitle && <p className="text-xs text-slate-500 mt-0.5 mb-0 line-clamp-1">{item.subtitle}</p>}
          <p className="text-xs text-slate-600 mt-2 mb-0 line-clamp-2 leading-relaxed">{item.summary}</p>
        </div>
        <div className="space-y-2 pt-2.5 border-t border-slate-100">
          {rateable && <ReviewSummaryBadge summary={reviewSummary} />}
          <a
            href={route('explore', { category, item: item.id })}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#157A4B] hover:text-[#0F5C38] no-underline"
          >
            <span>Tìm hiểu thêm & đánh giá</span>
            <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </article>
  );
}

export function Explore({ params }: { params: URLSearchParams }) {
  const { explore, areas, source } = useContent();
  const requested = params.get('category') ?? 'places';
  const category = Object.hasOwn(categories, requested) ? (requested as Category) : 'places';
  const selected = params.get('item');
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const summaries = useReviewSummaries(!selected && (category === 'places' || category === 'food') ? category : null);
  const availableAreas = [...new Set(explore.places.map((p) => p.area || areas[p.id] || '').filter(Boolean))];
  const items = explore[category].filter(
    (item) =>
      (!selected || selected === item.id) &&
      (!area || (item.area || areas[item.id] || '') === area) &&
      matches(query, item.title, item.subtitle, item.summary, item.area || areas[item.id] || ''),
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
      {/* Sidebar chỉ hiển thị trên Desktop (lg+) */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4">
        <nav aria-label="Chủ đề khám phá" className="bg-white rounded-3xl p-3.5 border border-emerald-100 shadow-sm space-y-1.5">
          {EXPLORE_SIDEBAR.map((item) => {
            const isActive = category === item.id;
            return (
              <a
                key={item.id}
                href={route('explore', { category: item.id })}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-sm transition no-underline ${
                  isActive
                    ? 'font-bold bg-[#157A4B] text-white shadow-sm'
                    : 'font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#157A4B]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <i className={`${item.icon} w-5 text-center ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                  <span>{item.label}</span>
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {explore[item.id].length}
                </span>
              </a>
            );
          })}
        </nav>

        <div className="rounded-3xl p-5 bg-gradient-to-br from-emerald-100 via-teal-50 to-amber-50 border border-emerald-100 text-center shadow-sm">
          <p className="font-display font-black text-lg text-[#157A4B] italic">Khám phá Lạng Sơn</p>
          <div className="text-4xl my-2" aria-hidden="true">🏯🌸⛰️</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Vùng đất địa đầu Tổ quốc giàu bản sắc văn hóa Tày, Nùng, Dao, Kinh, Sán Chỉ
          </p>
        </div>
      </aside>

      {/* Nội dung Khám phá — xuất hiện ngay đầu trang trên mobile */}
      <div className="lg:col-span-9 space-y-4 sm:space-y-5">
        <div className="banner-explore-bg rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#157A4B] mb-1.5">
            Khám phá Lạng Sơn 🌄
          </h1>
          <p className="text-slate-700 font-medium text-xs sm:text-sm lg:text-base max-w-2xl leading-relaxed m-0">
            Trải nghiệm cảnh sắc kỳ vĩ, ẩm thực đặc sắc, trang phục dân tộc và bề dày lịch sử – lễ hội vùng đất xứ Lạng.
          </p>
        </div>

        {/* Mobile Horizontal Scrollable Category Chips (< lg) */}
        <nav
          aria-label="Chọn danh mục khám phá"
          className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
        >
          {EXPLORE_SIDEBAR.map((item) => {
            const isActive = category === item.id;
            return (
              <a
                key={item.id}
                href={route('explore', { category: item.id })}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition no-underline ${
                  isActive
                    ? 'bg-[#157A4B] text-white shadow-sm'
                    : 'bg-white border border-emerald-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                <i className={`${item.icon} ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                <span>{item.shortLabel}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                  {explore[item.id].length}
                </span>
              </a>
            );
          })}
        </nav>

        {selected ? (
          <div>
            <a
              href={route('explore', { category })}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-200 text-[#157A4B] hover:bg-emerald-50 text-xs font-bold transition no-underline"
            >
              <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
              <span>Xem tất cả {categories[category].toLowerCase()}</span>
            </a>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs" aria-hidden="true"></i>
              <input
                type="search"
                aria-label="Tìm trong chuyên mục"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Tìm trong ${categories[category].toLowerCase()} (hỗ trợ không dấu)...`}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-emerald-200 focus:border-[#157A4B] outline-none text-sm shadow-sm"
              />
            </div>
            {category === 'places' && availableAreas.length > 0 && (
              <select
                aria-label="Lọc theo khu vực"
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="px-4 py-2.5 rounded-2xl bg-white border border-emerald-200 focus:border-[#157A4B] outline-none text-sm font-semibold text-slate-700 shadow-sm sm:w-52"
              >
                <option value="">Tất cả khu vực</option>
                {availableAreas.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {source === 'loading' ? (
          <LoadingSkeleton />
        ) : !items.length ? (
          <Empty />
        ) : (
          <div className={selected ? 'space-y-6' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5'}>
            {items.map((item) => (
              <ExploreCard
                key={item.id}
                item={item}
                category={category}
                expanded={Boolean(selected)}
                reviewSummary={summaries[`${category}:${item.id}`]}
              />
            ))}
          </div>
        )}

        {!selected && <WeatherWidget />}
      </div>
    </div>
  );
}

/* ========================================================================= */
/* 3. THƯ VIỆN SỐ (P0 MOBILE TABS + RESPONSIVE DICTIONARY CARDS/TABLE)       */
/* ========================================================================= */
export function Library({ params }: { params: URLSearchParams }) {
  const { dictionary, phrases: livePhrases, source } = useContent();
  const mode = params.get('mode') ?? 'dictionary';
  const language = languages.find((value) => value === params.get('language')) ?? 'Tày';
  const selected = params.get('item');
  const [query, setQuery] = useState('');
  const phraseGroups = livePhrases.length > 0 ? livePhrases : phrases;
  const words = dictionary.filter(
    (word) =>
      word.language === language &&
      (!selected || selected === String(word.id)) &&
      matches(query, word.term, word.meaning, word.example),
  );
  const groups = phraseGroups.flatMap((group, index) => {
    if (selected !== null && selected !== String(index)) return [];
    const items = group.items.filter((item) => matches(query, group.cat, ...Object.values(item).map(String)));
    return items.length ? [{ ...group, items }] : [];
  });
  const totalPairs = phraseGroups.reduce((acc, g) => acc + g.items.length, 0);

  const libNav = [
    { id: 'dictionary', label: 'Từ điển tiếng dân tộc', shortLabel: 'Từ điển', icon: 'fa-solid fa-spell-check', color: 'text-amber-600', href: route('library') },
    { id: 'translation', label: 'Dịch thuật đa ngôn ngữ', shortLabel: 'Dịch thuật', icon: 'fa-solid fa-language', color: 'text-blue-600', href: route('library', { mode: 'translation' }) },
    { id: 'phrases', label: 'Giao lưu (Việt – Anh – Trung)', shortLabel: 'Giao lưu', icon: 'fa-solid fa-comments', color: 'text-emerald-600', href: route('library', { mode: 'phrases' }) },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
      {/* Sidebar chỉ hiển thị trên Desktop (lg+) */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4">
        <nav aria-label="Nội dung thư viện" className="bg-white rounded-3xl p-3.5 border border-emerald-100 shadow-sm space-y-1.5">
          {libNav.map((item) => {
            const isActive = mode === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition no-underline ${
                  isActive
                    ? 'font-bold bg-[#157A4B] text-white shadow-sm'
                    : 'font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#157A4B]'
                }`}
              >
                <i className={`${item.icon} w-5 text-center ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="rounded-3xl p-5 bg-gradient-to-br from-sky-100 via-emerald-50 to-amber-50 border border-emerald-100 text-center shadow-sm">
          <p className="font-display font-black text-base text-[#0F4C81] italic">Khám phá Tri thức số</p>
          <p className="font-display font-bold text-sm text-[#157A4B] mb-2">Cùng Lạng Sơn!</p>
          <div className="text-4xl my-2" aria-hidden="true">🌐📚🗣️</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Xóa bỏ rào cản ngôn ngữ giữa du khách quốc tế và đồng bào các dân tộc
          </p>
        </div>
      </aside>

      {/* Nội dung Thư viện số */}
      <div className="lg:col-span-9 space-y-4 sm:space-y-5">
        <div className="banner-library-bg rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#157A4B] mb-1.5">Thư viện số</h1>
          <p className="text-slate-700 font-medium text-xs sm:text-sm lg:text-base max-w-xl leading-relaxed m-0">
            Từ điển tiếng Tày – Nùng – Dao, công cụ dịch thuật (OCR ảnh, PDF, DOCX, TXT) và cẩm nang giao lưu Việt – Anh – Trung.
          </p>
        </div>

        {/* Mobile Segmented Tabs (< lg) — không trùng lặp card lớn */}
        <nav
          aria-label="Chọn công cụ thư viện số"
          className="grid grid-cols-3 lg:hidden gap-1.5 bg-white p-1.5 rounded-2xl border border-emerald-100 shadow-sm"
        >
          {libNav.map((item) => {
            const isActive = mode === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 px-2 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 transition no-underline ${
                  isActive ? 'bg-[#157A4B] text-white shadow-sm' : 'text-slate-700 hover:bg-emerald-50'
                }`}
              >
                <i className={`${item.icon} ${isActive ? 'text-white' : item.color}`} aria-hidden="true"></i>
                <span className="truncate">{item.shortLabel}</span>
              </a>
            );
          })}
        </nav>

        {/* Nội dung từng chế độ */}
        {mode === 'translation' ? (
          <Translation />
        ) : mode === 'phrases' ? (
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-emerald-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-extrabold text-slate-800 text-lg m-0">
                  🗣️ Giao lưu Du lịch Xứ Lạng (Việt – Anh – Trung)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  {totalPairs} cặp hội thoại theo {phraseGroups.length} chủ đề thực tế • Hỗ trợ Tiếng Việt, Tiếng Anh, Tiếng Trung giản thể kèm Pinyin và phát âm.
                </p>
              </div>
              {selected && (
                <a
                  href={route('library', { mode: 'phrases' })}
                  className="text-xs font-bold text-[#157A4B] no-underline"
                >
                  ← Xem tất cả {phraseGroups.length} chủ đề
                </a>
              )}
            </div>
            {!selected && (
              <input
                type="search"
                aria-label="Tìm câu giao tiếp"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm mẫu câu tiếng Việt, tiếng Anh, tiếng Trung hoặc Pinyin..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#157A4B] outline-none text-sm"
              />
            )}
            {groups.length ? (
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group.cat} className="rounded-2xl border border-emerald-100 bg-[#F8FCF9] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-extrabold text-[#157A4B] text-base m-0">{group.cat}</h3>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">
                        {group.items.length} hội thoại
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {group.items.map((item, idx) => (
                        <details key={item.id ?? item.q_en} className="bg-white rounded-xl p-3.5 border border-emerald-100 shadow-sm">
                          <summary className="cursor-pointer font-bold text-slate-800 text-sm leading-snug">
                            <span className="text-[#157A4B] mr-1.5">Câu {idx + 1}:</span>
                            <span>{item.q_vi}</span>
                          </summary>
                          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                            {/* Cột Câu hỏi */}
                            <div className="rounded-xl p-3 bg-slate-50/90 border border-slate-200/70 space-y-1.5">
                              <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                                Câu hỏi / Question / 提问
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-slate-800 font-semibold m-0">
                                  <span className="text-emerald-700 font-bold mr-1">VI:</span>
                                  {item.q_vi}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => speakWord(item.q_vi, 'vi-VN')}
                                  title="Nghe câu hỏi tiếng Việt"
                                  aria-label={`Nghe câu hỏi tiếng Việt: ${item.q_vi}`}
                                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-[#157A4B] hover:border-emerald-300 inline-flex items-center justify-center shrink-0"
                                >
                                  <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                </button>
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-blue-900 font-medium m-0" lang="en">
                                  <span className="text-blue-600 font-bold mr-1">EN:</span>
                                  {item.q_en}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => speakWord(item.q_en, 'en-US')}
                                  title="Nghe câu hỏi tiếng Anh"
                                  aria-label={`Nghe câu hỏi tiếng Anh: ${item.q_en}`}
                                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 inline-flex items-center justify-center shrink-0"
                                >
                                  <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                </button>
                              </div>
                              {item.q_zh && (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-rose-900 font-medium m-0" lang="zh-Hans">
                                      <span className="text-rose-600 font-bold mr-1">中文:</span>
                                      {item.q_zh}
                                    </p>
                                    {item.q_pinyin && (
                                      <p className="text-[11px] text-slate-500 italic m-0 mt-0.5">{item.q_pinyin}</p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakWord(item.q_zh, 'zh-CN')}
                                    title="Nghe câu hỏi tiếng Trung"
                                    aria-label={`Nghe câu hỏi tiếng Trung: ${item.q_zh}`}
                                    className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center shrink-0"
                                  >
                                    <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Cột Trả lời */}
                            <div className="rounded-xl p-3 bg-emerald-50/60 border border-emerald-100 space-y-1.5">
                              <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">
                                Trả lời / Answer / 回答
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-slate-800 font-semibold m-0">
                                  <span className="text-emerald-700 font-bold mr-1">VI:</span>
                                  {item.a_vi}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => speakWord(item.a_vi, 'vi-VN')}
                                  title="Nghe câu trả lời tiếng Việt"
                                  aria-label={`Nghe câu trả lời tiếng Việt: ${item.a_vi}`}
                                  className="w-7 h-7 rounded-lg bg-white border border-emerald-200 text-[#157A4B] hover:bg-emerald-100 inline-flex items-center justify-center shrink-0"
                                >
                                  <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                </button>
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[#0F5C38] font-medium m-0" lang="en">
                                  <span className="text-blue-600 font-bold mr-1">EN:</span>
                                  {item.a_en}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => speakWord(item.a_en, 'en-US')}
                                  title="Nghe câu trả lời tiếng Anh"
                                  aria-label={`Nghe câu trả lời tiếng Anh: ${item.a_en}`}
                                  className="w-7 h-7 rounded-lg bg-white border border-emerald-200 text-blue-600 hover:bg-blue-50 inline-flex items-center justify-center shrink-0"
                                >
                                  <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                </button>
                              </div>
                              {item.a_zh && (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-rose-900 font-medium m-0" lang="zh-Hans">
                                      <span className="text-rose-600 font-bold mr-1">中文:</span>
                                      {item.a_zh}
                                    </p>
                                    {item.a_pinyin && (
                                      <p className="text-[11px] text-slate-500 italic m-0 mt-0.5">{item.a_pinyin}</p>
                                    )}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => speakWord(item.a_zh, 'zh-CN')}
                                    title="Nghe câu trả lời tiếng Trung"
                                    aria-label={`Nghe câu trả lời tiếng Trung: ${item.a_zh}`}
                                    className="w-7 h-7 rounded-lg bg-white border border-emerald-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center shrink-0"
                                  >
                                    <i className="fa-solid fa-volume-high text-[10px]" aria-hidden="true"></i>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </details>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty />
            )}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-4 sm:p-6 border border-emerald-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
                  📕 Từ điển Tiếng Dân tộc Lạng Sơn
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 mb-0">
                  {words.length} mục từ · Phát âm tiếng {language}: Đang cập nhật
                </p>
              </div>
              <nav aria-label="Ngôn ngữ từ điển" className="flex flex-wrap gap-1.5">
                {languages.map((name) => (
                  <a
                    key={name}
                    href={route('library', { language: name })}
                    aria-current={name === language ? 'page' : undefined}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition no-underline ${
                      name === language
                        ? 'bg-[#157A4B] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    Tiếng {name}
                  </a>
                ))}
              </nav>
            </div>

            {selected ? (
              <a
                href={route('library', { language })}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#157A4B] no-underline"
              >
                ← Xem tất cả từ tiếng {language}
              </a>
            ) : (
              <input
                type="search"
                aria-label="Tìm từ hoặc nghĩa tiếng Việt"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Tìm từ vựng tiếng Việt hoặc tiếng ${language}...`}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#157A4B] outline-none text-sm"
              />
            )}

            {source === 'loading' ? (
              <LoadingSkeleton />
            ) : !words.length ? (
              <Empty />
            ) : (
              <>
                {/* Mobile Card Layout (< md) — dễ đọc, không bị bó hẹp cột */}
                <div className="md:hidden space-y-2.5">
                  {words.map((word) => (
                    <article
                      key={word.id}
                      className="rounded-2xl p-3.5 bg-[#F8FCF9] border border-emerald-100 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-display font-black text-base text-[#0F5C38]">{word.term}</span>
                          <span className="text-xs font-bold text-slate-800">— {word.meaning}</span>
                        </div>
                        {word.example && <p className="text-xs text-slate-600 m-0 leading-relaxed">{word.example}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => speakWord(word.meaning)}
                        title="Nghe nghĩa tiếng Việt"
                        aria-label={`Nghe nghĩa tiếng Việt: ${word.meaning}`}
                        className="w-9 h-9 rounded-xl bg-white border border-emerald-200 text-[#157A4B] hover:bg-[#157A4B] hover:text-white inline-flex items-center justify-center shrink-0 transition"
                      >
                        <i className="fa-solid fa-volume-high text-xs" aria-hidden="true"></i>
                      </button>
                    </article>
                  ))}
                </div>

                {/* Desktop Table Layout (md+) */}
                <div className="hidden md:block overflow-hidden rounded-2xl border border-emerald-200">
                  <div className="grid grid-cols-12 bg-[#157A4B] text-white text-xs font-bold py-3 px-4">
                    <div className="col-span-3">Tiếng {language}</div>
                    <div className="col-span-3">Nghĩa tiếng Việt</div>
                    <div className="col-span-5">Ví dụ sử dụng</div>
                    <div className="col-span-1 text-right">Đọc (VI)</div>
                  </div>
                  <div className="divide-y divide-emerald-100 max-h-[540px] overflow-y-auto bg-white">
                    {words.map((word) => (
                      <div
                        key={word.id}
                        className="grid grid-cols-12 items-center gap-2 py-3 px-4 hover:bg-emerald-50/50 transition text-sm"
                      >
                        <div className="col-span-3 font-extrabold text-[#0F5C38]">{word.term}</div>
                        <div className="col-span-3 font-semibold text-slate-800">{word.meaning}</div>
                        <div className="col-span-5 text-xs text-slate-600">{word.example}</div>
                        <div className="col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => speakWord(word.meaning)}
                            title="Nghe nghĩa tiếng Việt"
                            aria-label={`Nghe nghĩa tiếng Việt: ${word.meaning}`}
                            className="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white inline-flex items-center justify-center transition"
                          >
                            <i className="fa-solid fa-volume-high text-xs" aria-hidden="true"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================= */
/* 4. TIỆN ÍCH & TRÒ CHƠI (2x2 MOBILE PASTEL GRID + 3D FLASHCARD + QUIZZES)  */
/* ========================================================================= */
function Flashcards() {
  const { dictionary, source } = useContent();
  const [language, setLanguage] = useState<(typeof languages)[number]>('Tày');
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<number[]>([]);
  const words = dictionary.filter((word) => word.language === language && matches(query, word.term, word.meaning));
  const safeIndex = words.length ? index % words.length : 0;
  const word = words[safeIndex];

  function move(offset: number) {
    if (!words.length) return;
    setIndex((safeIndex + offset + words.length) % words.length);
    setFlipped(false);
  }

  function toggleMastered() {
    if (!word) return;
    setMasteredIds((prev) => (prev.includes(word.id) ? prev.filter((id) => id !== word.id) : [...prev, word.id]));
  }

  return (
    <div className="bg-white rounded-3xl p-4 sm:p-7 border border-emerald-100 shadow-sm space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
            🗂️ Bộ Thẻ Flashcard 3D Tiếng Tày – Nùng – Dao
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Chạm vào thẻ để lật 3D. Đã đánh dấu thuộc:{' '}
            <strong className="text-[#157A4B]">{masteredIds.length}</strong> / <strong>{dictionary.length}</strong> từ
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Ngôn ngữ flashcard">
          {languages.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === language}
              onClick={() => {
                setLanguage(name);
                setIndex(0);
                setFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                name === language ? 'bg-[#157A4B] text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              Tiếng {name}
            </button>
          ))}
        </div>
      </div>

      <input
        type="search"
        aria-label="Lọc bộ thẻ"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
          setFlipped(false);
        }}
        placeholder={`Lọc nhanh từ tiếng ${language}...`}
        className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-[#157A4B] outline-none text-xs sm:text-sm"
      />

      {source === 'loading' ? (
        <LoadingSkeleton />
      ) : !word ? (
        <Empty />
      ) : (
        <div className="max-w-xl mx-auto space-y-4">
          <button
            type="button"
            onClick={() => setFlipped(!flipped)}
            className="w-full perspective-1000 h-56 sm:h-72 text-left bg-transparent border-0 p-0 cursor-pointer"
            aria-label="Lật thẻ flashcard"
          >
            <div className={`transform-style-3d relative w-full h-full ${flipped ? 'rotate-y-180' : ''}`}>
              <div className="backface-hidden absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-200 shadow-lg p-5 flex flex-col items-center justify-center text-center">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-bold mb-2.5">
                  Tiếng {language}
                </span>
                <div className="font-display text-2xl sm:text-4xl font-black text-slate-800">{word.term}</div>
                <div className="mt-4 text-xs text-emerald-600 font-semibold">
                  <i className="fa-solid fa-rotate mr-1" aria-hidden="true"></i>Chạm vào thẻ để xem nghĩa
                </div>
              </div>
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl bg-gradient-to-br from-[#157A4B] to-[#0F5C38] text-white shadow-lg p-5 flex flex-col items-center justify-center text-center">
                <span className="px-3 py-1 rounded-full bg-white/20 text-amber-200 text-xs font-bold mb-2.5">
                  Nghĩa tiếng Việt
                </span>
                <div className="font-display text-2xl sm:text-4xl font-black text-white mb-2">{word.meaning}</div>
                <div className="text-xs sm:text-sm text-emerald-100 max-w-md leading-relaxed">{word.example}</div>
              </div>
            </div>
          </button>

          <div className="grid grid-cols-3 sm:flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              className="px-3 sm:px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              <i className="fa-solid fa-chevron-left mr-1" aria-hidden="true"></i>Trước
            </button>
            <button
              type="button"
              onClick={toggleMastered}
              className={`px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                masteredIds.includes(word.id)
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 hover:bg-emerald-200 text-[#157A4B]'
              }`}
            >
              <i className="fa-solid fa-check mr-1" aria-hidden="true"></i>
              {masteredIds.includes(word.id) ? 'Đã thuộc' : `Thẻ ${safeIndex + 1}/${words.length}`}
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              className="px-3 sm:px-4 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs font-bold transition"
            >
              Tiếp <i className="fa-solid fa-chevron-right ml-1" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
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
  const questions =
    mode === 'places'
      ? explore.places.filter((item) => item.image).map((item) => ({ item, answer: item.title }))
      : explore.costume
          .map((item) => ({ item, answer: inferCostumeAnswer(item) }))
          .filter((q): q is { item: ExploreRecord; answer: string } => Boolean(q.answer && q.item.image));

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (source === 'loading') return <LoadingSkeleton />;
  if (questions.length === 0) return <Empty />;

  const question = questions[index];
  if (!question) {
    return (
      <section className="bg-white rounded-3xl p-7 border border-emerald-100 shadow-sm text-center space-y-4">
        <div className="text-5xl" aria-hidden="true">🏆</div>
        <h2 className="font-display text-2xl font-black text-[#157A4B] m-0">Hoàn thành thử thách!</h2>
        <p className="text-sm text-slate-700 m-0">
          Bạn trả lời đúng <strong className="text-[#157A4B] text-lg">{score} / {questions.length}</strong> câu.
        </p>
        <button
          type="button"
          onClick={() => {
            setIndex(0);
            setAnswer(null);
            setScore(0);
          }}
          className="px-6 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white font-bold text-sm transition"
        >
          <i className="fa-solid fa-rotate-right mr-1.5" aria-hidden="true"></i>Chơi lại
        </button>
      </section>
    );
  }

  const options =
    mode === 'places'
      ? Array.from(
          { length: Math.min(3, questions.length) },
          (_, offset) => questions[(index + offset + questions.length - (index % 3)) % questions.length].answer,
        )
      : languages;

  return (
    <section className="bg-white rounded-3xl p-4 sm:p-7 border border-emerald-100 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
          {mode === 'places' ? '🏞️ Nhìn Ảnh Đoán Địa Danh Lạng Sơn' : <><i className="fa-solid fa-shirt mr-2" aria-hidden="true" />Nhận Diện Trang Phục Dân Tộc</>}
        </h2>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">Điểm: {score}</span>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-extrabold">
            Câu {index + 1}/{questions.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6">
          <div className="rounded-2xl sm:rounded-3xl overflow-hidden border-2 border-emerald-100 shadow-md">
            <Photo
              key={question.item.id}
              src={question.item.image}
              alt={mode === 'places' ? 'Ảnh địa danh cần đoán' : 'Ảnh trang phục cần đoán'}
              className="w-full aspect-[16/10] object-cover"
            />
            {question.item.subtitle && (
              <div className="p-3 bg-slate-900/85 text-white text-xs">
                <span className="text-amber-300 font-bold">
                  <i className="fa-solid fa-lightbulb mr-1" aria-hidden="true"></i>Gợi ý:{' '}
                </span>
                {question.item.subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <p className="text-sm font-bold text-slate-700 m-0">
            {mode === 'places' ? 'Đây là địa danh nổi tiếng nào của tỉnh Lạng Sơn?' : 'Trang phục truyền thống này của dân tộc nào?'}
          </p>
          <div className="grid grid-cols-1 gap-2.5" role="group" aria-label="Đáp án">
            {options.map((option) => {
              const isSelected = answer === option;
              const isCorrect = option === question.answer;
              let btnClass = 'bg-slate-50 hover:bg-emerald-50 border-slate-200 text-slate-800';
              if (answer !== null) {
                if (isCorrect) btnClass = 'bg-emerald-100 border-emerald-500 text-emerald-900';
                else if (isSelected) btnClass = 'bg-rose-100 border-rose-400 text-rose-900';
              }
              return (
                <button
                  key={option}
                  type="button"
                  disabled={answer !== null}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setAnswer(option);
                    if (option === question.answer) setScore(score + 1);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-2xl border font-bold text-sm transition ${btnClass}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {answer !== null && (
            <div className="space-y-3 pt-1">
              <p
                role="status"
                className={`p-3 rounded-2xl text-xs font-bold m-0 ${
                  answer === question.answer ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                }`}
              >
                {answer === question.answer ? '✅ Chính xác!' : `❌ Đáp án đúng là ${question.answer}.`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIndex(index + 1);
                  setAnswer(null);
                }}
                className="w-full py-3 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white font-bold text-sm transition"
              >
                {index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function CultureQuiz() {
  const { explore, source } = useContent();
  const pool = [
    ...explore.places.map((item) => ({ item, categoryLabel: 'Địa điểm du lịch' })),
    ...explore.food.map((item) => ({ item, categoryLabel: 'Ẩm thực đặc sản' })),
    ...explore.festival.map((item) => ({ item, categoryLabel: 'Lễ hội & Di sản' })),
    ...explore.history.map((item) => ({ item, categoryLabel: 'Lịch sử & Văn hóa' })),
  ].filter((entry) => entry.item.summary && entry.item.title);

  const questions = pool.slice(0, 8);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  if (source === 'loading') return <LoadingSkeleton />;
  if (questions.length < 3) return <Empty />;

  const current = questions[index];
  if (!current) {
    return (
      <section className="bg-white rounded-3xl p-7 border border-emerald-100 shadow-sm text-center space-y-4">
        <div className="text-5xl" aria-hidden="true">🎉</div>
        <h2 className="font-display text-2xl font-black text-[#157A4B] m-0">Kết quả Quiz văn hóa Lạng Sơn</h2>
        <p className="text-sm text-slate-700 m-0">
          Bạn trả lời đúng <strong className="text-[#157A4B] text-lg">{score} / {questions.length}</strong> câu.
        </p>
        <button
          type="button"
          onClick={() => {
            setIndex(0);
            setAnswer(null);
            setScore(0);
          }}
          className="px-6 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white font-bold text-sm transition"
        >
          Chơi lại
        </button>
      </section>
    );
  }

  const distractors = pool
    .filter((p) => p.item.id !== current.item.id)
    .slice((index * 2) % Math.max(1, pool.length - 3), ((index * 2) % Math.max(1, pool.length - 3)) + 3)
    .map((p) => p.item.title);
  const options = [...new Set([current.item.title, ...distractors])].sort((a, b) => a.localeCompare(b, 'vi'));

  return (
    <section className="bg-white rounded-3xl p-4 sm:p-7 border border-emerald-100 shadow-sm space-y-4 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-bold">
          {current.categoryLabel}
        </span>
        <div className="flex gap-2">
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">Điểm: {score}</span>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold">
            Câu {index + 1}/{questions.length}
          </span>
        </div>
      </div>

      <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
        Mô tả sau nói về địa danh, món ăn hoặc nét văn hóa nào của Lạng Sơn?
      </h2>
      <blockquote className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-sm text-slate-700 leading-relaxed m-0">
        “{current.item.summary}”
      </blockquote>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Đáp án quiz văn hóa">
        {options.map((option) => {
          const isSelected = answer === option;
          const isCorrect = option === current.item.title;
          let btnClass = 'bg-slate-50 hover:bg-emerald-50 border-slate-200 text-slate-800';
          if (answer !== null) {
            if (isCorrect) btnClass = 'bg-emerald-100 border-emerald-500 text-emerald-900';
            else if (isSelected) btnClass = 'bg-rose-100 border-rose-400 text-rose-900';
          }
          return (
            <button
              key={option}
              type="button"
              disabled={answer !== null}
              aria-pressed={isSelected}
              onClick={() => {
                setAnswer(option);
                if (option === current.item.title) setScore(score + 1);
              }}
              className={`text-left px-4 py-3 rounded-2xl border font-bold text-sm transition ${btnClass}`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {answer !== null && (
        <div className="space-y-3">
          <p
            role="status"
            className={`p-3.5 rounded-2xl text-xs font-bold m-0 ${
              answer === current.item.title ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
            }`}
          >
            {answer === current.item.title ? '✅ Chính xác! ' : `❌ Đáp án đúng là ${current.item.title}. `}
            {current.item.meaning || ''}
          </p>
          <button
            type="button"
            onClick={() => {
              setIndex(index + 1);
              setAnswer(null);
            }}
            className="w-full py-3 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white font-bold text-sm transition"
          >
            {index + 1 === questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
          </button>
        </div>
      )}
    </section>
  );
}

function FolkGamesHub() {
  const MAX_THROWS = 8;
  const [power, setPower] = useState(50);
  const [running, setRunning] = useState(true);
  const [throwsLeft, setThrowsLeft] = useState(MAX_THROWS);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('ls_nemcon_best_v1') || '0') || 0;
    } catch {
      return 0;
    }
  });
  const [lastResult, setLastResult] = useState<string>('Chạm nút "Ném quả còn" đúng khi thanh lực đi qua vùng xanh (42%–58%) để ghi điểm tối đa!');

  useEffect(() => {
    if (!running || throwsLeft <= 0) return;
    let dir = 1;
    let val = 50;
    const timer = window.setInterval(() => {
      val += dir * 4;
      if (val >= 100) {
        val = 100;
        dir = -1;
      } else if (val <= 0) {
        val = 0;
        dir = 1;
      }
      setPower(val);
    }, 35);
    return () => window.clearInterval(timer);
  }, [running, throwsLeft]);

  function handleThrow() {
    if (throwsLeft <= 0) return;
    const dist = Math.abs(power - 50);
    let pts = 0;
    let msg = '';
    if (dist <= 6) {
      pts = 20;
      msg = '🎯 Xuyên hồng tâm! +20 điểm';
    } else if (dist <= 15) {
      pts = 10;
      msg = '✨ Chạm vành vòng còn! +10 điểm';
    } else {
      pts = 0;
      msg = '💨 Quả còn bay lệch vòng — thử căn nhịp lại nhé!';
    }
    const nextScore = score + pts;
    const nextLeft = throwsLeft - 1;
    setScore(nextScore);
    setThrowsLeft(nextLeft);
    setLastResult(msg);
    if (nextLeft === 0) {
      setRunning(false);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
        try {
          localStorage.setItem('ls_nemcon_best_v1', String(nextScore));
        } catch {
          // Ignore storage error
        }
      }
    }
  }

  function resetGame() {
    setScore(0);
    setThrowsLeft(MAX_THROWS);
    setRunning(true);
    setLastResult('Bắt đầu lượt mới! Chạm "Ném quả còn" đúng nhịp vùng xanh ở giữa.');
  }

  const folkCatalog = [
    {
      name: 'Ném còn',
      emoji: '🎯',
      summary: 'Dùng quả còn và cột có vòng đích. Người chơi đứng sau vạch, lần lượt tung quả còn qua vòng. Mỗi lần lọt vòng là một lượt hợp lệ. Số lượt và cách xếp hạng theo thể lệ của từng hội.',
      source: 'https://hoatham.langson.gov.vn/upload/105802/20260107/KH_To_chuc_Le_hoi_thon_Ban_Chu_nam_2026_f3736.pdf#page=10',
      label: 'Thể lệ hội Bản Chu, xã Hoa Thám',
    },
    {
      name: 'Lày cỏ',
      emoji: '✋',
      summary: 'Hai người cùng xòe ngón tay và hô số mình đoán. Cộng số ngón của cả hai. Người đoán đúng tổng thắng lượt khi đối phương đoán sai. Hô và xòe tay cùng lúc.',
      source: 'https://baolangson.vn/net-dep-van-hoa-cua-dong-bao-tay-nung-xu-lang-1263983.html',
      label: 'Báo và Phát thanh, Truyền hình Lạng Sơn',
    },
    {
      name: 'Đánh yến',
      emoji: '🪶',
      summary: 'Hai bên đánh quả yến qua lại và cố giữ quả yến trên không. Một cách chơi trong tài liệu hướng dẫn học sinh dùng vợt gỗ, bên để cầu rơi ở sân mình thua lượt. Trò đánh yến có mặt ở hội Bủng Kham và có nhiều biến thể.',
      source: 'https://truongptdtntvinhthanh.edu.vn/vi/news/chuyen-mon/tai-lieu-huong-dan-to-chuc-tap-luyen-cac-mon-the-thao-cua-dong-bao-dan-toc-thieu-so-cho-hoc-sinh-cac-truong-pho-thong-dan-toc-noi-tru-pho-thong-dan-toc-ban-tru-va-truong-pho-thong-co-hoc-sinh-ban-tru-365.html?download=1&id=2#page=56',
      label: 'Tài liệu hướng dẫn tổ chức tập luyện',
    },
  ];

  return (
    <div className="space-y-5">
      <section className="bg-white rounded-3xl p-4 sm:p-6 border border-amber-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0">
              🎯 Thử tài Ném Còn (Mô phỏng căn nhịp)
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-extrabold">
              Điểm: {score}
            </span>
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
              Kỷ lục: {bestScore}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
              Còn {throwsLeft}/{MAX_THROWS} lượt
            </span>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-gradient-to-b from-sky-50 to-emerald-50 border border-emerald-100 space-y-3">
          <div className="relative h-8 rounded-full bg-slate-200 overflow-hidden border border-slate-300" aria-label="Thanh căn nhịp ném còn">
            <div className="absolute inset-y-0 left-[35%] w-[30%] bg-amber-200/80" />
            <div className="absolute inset-y-0 left-[44%] w-[12%] bg-emerald-500/85" />
            <div
              className="absolute top-0 bottom-0 w-2.5 -ml-1.5 rounded-full bg-rose-600 shadow"
              style={{ left: `${power}%` }}
            />
          </div>
          <p role="status" className="text-xs sm:text-sm font-bold text-slate-700 text-center m-0">
            {lastResult}
          </p>
          <div className="flex justify-center gap-3">
            {throwsLeft > 0 ? (
              <button
                type="button"
                onClick={handleThrow}
                className="px-6 py-3 rounded-2xl bg-[#157A4B] hover:bg-[#0F5C38] active:scale-95 text-white font-extrabold text-sm shadow transition"
              >
                🎯 Ném quả còn!
              </button>
            ) : (
              <button
                type="button"
                onClick={resetGame}
                className="px-6 py-3 rounded-2xl bg-[#157A4B] hover:bg-[#0F5C38] text-white font-extrabold text-sm shadow transition"
              >
                <i className="fa-solid fa-rotate-right mr-1.5" aria-hidden="true"></i>Chơi lượt mới ({score} điểm)
              </button>
            )}
          </div>
        </div>

      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {folkCatalog.map((item) => (
          <article key={item.name} className="bg-white rounded-2xl p-4 border border-emerald-100 shadow-sm space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-2xl shrink-0" aria-hidden="true">
                {item.emoji}
              </span>
              <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0">{item.name}</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed m-0">{item.summary}</p>
            <a className="text-xs font-semibold text-[#157A4B]" href={item.source} target="_blank" rel="noreferrer">{item.label}</a>
          </article>
        ))}
      </div>
    </div>
  );
}

export function Games() {
  const [game, setGame] = useState<'flashcard' | 'places' | 'costume' | 'culture' | 'folk'>('flashcard');
  const gameCards: Array<{ id: typeof game; emoji: string; title: string; desc: string; tint: string }> = [
    { id: 'flashcard', emoji: '🗂️', title: 'Flashcard 3D', desc: 'Lật thẻ tiếng Tày, Nùng, Dao', tint: 'from-[#E8F6EF] to-[#D1FAE5]' },
    { id: 'places', emoji: '🏞️', title: 'Đoán Địa Danh', desc: 'Nhìn ảnh đoán thắng cảnh', tint: 'from-[#E5F0FF] to-[#DBEAFE]' },
    { id: 'culture', emoji: '🏆', title: 'Đố Vui Văn Hóa', desc: 'Lịch sử, lễ hội & ẩm thực', tint: 'from-[#FEF3C7] to-[#FDE68A]' },
    { id: 'costume', emoji: '', title: 'Đoán Trang Phục', desc: 'Bản sắc Tày, Nùng, Dao', tint: 'from-[#FCE7F3] to-[#FBCFE8]' },
    { id: 'folk', emoji: '🎯', title: 'Trò Chơi Dân Gian', desc: 'Ném còn, Lày cỏ & Đánh yến', tint: 'from-[#FFEDD5] to-[#FED7AA]' },
  ];

  function pickGame(id: typeof game) {
    setGame(id);
    if (window.innerWidth < 1024) {
      window.setTimeout(() => {
        document.getElementById('game-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="bg-gradient-to-r from-[#157A4B] via-[#1B8A7A] to-[#0284C7] rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-white shadow-lg">
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold mb-1.5">
          🎮 HỌC MÀ CHƠI • CHƠI MÀ HIỂU XỨ LẠNG
        </span>
        <h1 className="font-display text-xl sm:text-3xl font-black mb-1">
          Kho Trò chơi Văn hóa & Ngôn ngữ
        </h1>
        <p className="text-emerald-50 text-xs sm:text-sm max-w-2xl leading-relaxed m-0">
          Luyện từ vựng tiếng dân tộc bằng thẻ lật 3D, đoán địa danh Lạng Sơn qua hình ảnh thật và giải đố văn hóa.
        </p>
      </div>

      {/* 2 cột trên Mobile, 5 cột trên Desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4" role="group" aria-label="Chọn trò chơi">
        {gameCards.map((c) => {
          const active = game === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => pickGame(c.id)}
              className={`card-hover p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-gradient-to-b ${c.tint} text-left transition ${
                active
                  ? 'border-2 border-[#157A4B] shadow-md ring-2 ring-emerald-200'
                  : 'border border-emerald-100 hover:border-emerald-400 shadow-sm'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center text-2xl mb-2" aria-hidden="true">
                {c.id === 'costume' ? <i className="fa-solid fa-shirt text-indigo-600" /> : c.emoji}
              </div>
              <div className="font-display font-extrabold text-slate-800 text-xs sm:text-sm leading-snug">{c.title}</div>
              <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">{c.desc}</div>
            </button>
          );
        })}
      </div>

      <div id="game-stage">
        {game === 'flashcard' && <Flashcards />}
        {game === 'places' && <PhotoQuiz key="places" mode="places" />}
        {game === 'costume' && <PhotoQuiz key="costume" mode="costume" />}
        {game === 'culture' && <CultureQuiz />}
        {game === 'folk' && <FolkGamesHub />}
      </div>
    </div>
  );
}
