import { useState } from 'react';
import { categories, guideCategories, languages, matches, phrases, route, security, writingLesson } from './content';
import type { Category } from './content';
import { useContent } from './contentStore';
import type { ExploreRecord } from './contentStore';
import { ItemReviews, ReviewSummaryBadge, useReviewSummaries } from './reviews';
import type { ReviewSummary } from './reviews';
import { Translation } from './translation';
import { WeatherWidget } from './weather';

const APP_LOGOS: Record<string, string> = {
  capcut: '/assets/logos/capcut.svg',
  canva: '/assets/logos/canva.svg',
  gemini: '/assets/logos/gemini.svg',
  chatgpt: '/assets/logos/chatgpt.svg',
  tiktok: '/assets/logos/tiktok.svg',
  facebook: '/assets/logos/facebook.svg',
  youtube: '/assets/logos/youtube.svg',
};

const DIGITAL_SIDEBAR: Array<{ id: string; label: string; icon: string; color: string }> = [
  { id: 'all', label: 'Kỹ thuật số (Tổng quan)', icon: 'fa-solid fa-microchip', color: 'text-[#157A4B]' },
  { id: 'ai', label: 'Làm chủ AI (Gemini, ChatGPT)', icon: 'fa-solid fa-robot', color: 'text-blue-600' },
  { id: 'video', label: 'Dựng phim & Ảnh (CapCut, Canva)', icon: 'fa-solid fa-film', color: 'text-amber-600' },
  { id: 'social', label: 'Sáng tạo & Đăng bài (TikTok, FB, YT)', icon: 'fa-solid fa-share-nodes', color: 'text-pink-600' },
  { id: 'safety', label: 'Bảo mật & An toàn mạng', icon: 'fa-solid fa-shield-halved', color: 'text-emerald-600' },
];

const DIGITAL_OVERVIEW_CARDS = [
  {
    id: 'ai',
    emoji: '🤖',
    title: 'Làm chủ AI',
    desc: 'Hướng dẫn chi tiết Gemini & ChatGPT trong học tập, viết kịch bản du lịch.',
    bg: 'bg-[#E6F2FF] border-blue-100',
  },
  {
    id: 'video',
    emoji: '🎬',
    title: 'Dựng phim & Hình ảnh',
    desc: 'Hướng dẫn từng bước CapCut & Canva: cắt ghép, chèn nhạc, xuất video HD.',
    bg: 'bg-[#FEF3C7] border-amber-200',
  },
  {
    id: 'social',
    emoji: '📱',
    title: 'Sáng tạo & Đăng bài',
    desc: 'Cách đăng nhập & đăng video lên TikTok, Facebook Reels, YouTube chuẩn xu hướng.',
    bg: 'bg-[#DCFCE7] border-emerald-200',
  },
  {
    id: 'safety',
    emoji: '🛡️',
    title: 'Bảo mật & An toàn',
    desc: 'Phòng chống lừa đảo trực tuyến, bảo mật 2 lớp & bảo vệ thông tin cá nhân.',
    bg: 'bg-[#EDE9FE] border-purple-200',
  },
];

const EXPLORE_SIDEBAR: Array<{ id: Category; label: string; icon: string; color: string }> = [
  { id: 'places', label: 'Gợi ý địa điểm', icon: 'fa-solid fa-location-dot', color: 'text-[#157A4B]' },
  { id: 'food', label: 'Món ăn truyền thống', icon: 'fa-solid fa-utensils', color: 'text-amber-600' },
  { id: 'costume', label: 'Trang phục truyền thống', icon: 'fa-solid fa-shirt', color: 'text-indigo-600' },
  { id: 'festival', label: 'Các ngày lễ hội & Ý nghĩa', icon: 'fa-solid fa-drum', color: 'text-rose-600' },
  { id: 'history', label: 'Lịch sử & Di sản Xứ Lạng', icon: 'fa-solid fa-landmark', color: 'text-emerald-700' },
];

function Empty({ text }: { text?: string }) {
  return (
    <div className="empty" role="status">
      <div className="text-2xl mb-1" aria-hidden="true">🔍</div>
      <p>{text ?? 'Không có kết quả phù hợp. Thử từ khóa hoặc bộ lọc khác.'}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" role="status" aria-label="Đang tải dữ liệu">
      {[1, 2, 3].map((n) => (
        <div key={n} className="bg-white rounded-3xl p-5 border border-emerald-100 animate-pulse space-y-3">
          <div className="h-32 bg-emerald-100/70 rounded-2xl"></div>
          <div className="h-4 bg-emerald-100 rounded w-2/3"></div>
          <div className="h-3 bg-slate-100 rounded w-full"></div>
        </div>
      ))}
    </div>
  );
}

function Photo({ src, alt, className = 'w-full h-48 object-cover' }: { src: string | null; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img className={className} src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <div className="w-full h-48 bg-emerald-50 text-emerald-700/80 flex flex-col items-center justify-center text-xs font-semibold gap-1.5 border-b border-emerald-100">
      <i className="fa-regular fa-image text-2xl text-emerald-400" aria-hidden="true"></i>
      <span>Ảnh đang được nhóm bổ sung</span>
    </div>
  );
}

function speakWord(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'vi-VN';
  window.speechSynthesis.speak(utter);
}

/* ========================================================================= */
/* 1. KỸ NĂNG SỐ (RESTORED PROTOTYPE SIDEBAR + BANNER + STEP SCREENSHOTS)    */
/* ========================================================================= */
export function Digital({ params }: { params: URLSearchParams }) {
  const { guides, source } = useContent();
  const [query, setQuery] = useState('');
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar bản mẫu */}
      <aside className="lg:col-span-3 space-y-4">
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

      {/* Nội dung chính */}
      <div className="lg:col-span-9 space-y-6">
        <div className="banner-digital-bg rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-4xl font-black text-[#157A4B] mb-2">Kỹ thuật số</h1>
          <p className="text-slate-700 font-medium text-sm sm:text-base max-w-xl mb-4 leading-relaxed">
            Học công nghệ, làm chủ kỹ năng số, đăng tải video sáng tạo và bảo vệ an toàn thông tin ngay tại Lạng Sơn!
          </p>
          {!selected && (
            <a
              href={route('digital', { section: 'video' })}
              className="px-5 py-2.5 rounded-full bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs sm:text-sm font-bold shadow transition inline-flex items-center gap-2 no-underline"
            >
              <i className="fa-solid fa-circle-play" aria-hidden="true"></i>
              <span>Bắt đầu học ngay</span>
            </a>
          )}
        </div>

        {/* 4 Card tổng quan pastel như bản mẫu khi đang ở tab Tất cả */}
        {!selected && active === 'all' && !query && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DIGITAL_OVERVIEW_CARDS.map((card) => (
              <a
                key={card.id}
                href={route('digital', { section: card.id })}
                className={`card-hover rounded-3xl p-5 border flex items-center justify-between gap-4 no-underline ${card.bg}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-3xl shrink-0" aria-hidden="true">
                    {card.emoji}
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg">{card.title}</h2>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.desc}</p>
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#157A4B] text-white flex items-center justify-center shrink-0" aria-hidden="true">
                  <i className="fa-solid fa-arrow-right text-xs"></i>
                </span>
              </a>
            ))}
          </div>
        )}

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
          <article className="bg-white rounded-3xl p-5 sm:p-8 border border-emerald-100 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
              <div className="flex items-center gap-4">
                {APP_LOGOS[filtered[0].id] ? (
                  <img
                    src={APP_LOGOS[filtered[0].id]}
                    alt={`Logo ${filtered[0].name}`}
                    className="w-14 h-14 rounded-2xl shadow-sm object-contain"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center text-3xl" aria-hidden="true">
                    {filtered[0].icon}
                  </div>
                )}
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#157A4B] text-[11px] font-bold mb-1">
                    {filtered[0].badge}
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-800">{filtered[0].name}</h2>
                </div>
              </div>
              <a
                href={route('digital')}
                className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#157A4B] text-xs font-bold transition no-underline"
              >
                <i className="fa-solid fa-arrow-left mr-1.5" aria-hidden="true"></i>Tất cả bài học
              </a>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{filtered[0].desc}</p>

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

            <div className="space-y-5">
              {filtered[0].steps.map((step, index) => {
                if (activeStepIdx !== null && activeStepIdx !== index) return null;
                return (
                  <section
                    key={step.title}
                    className="rounded-2xl p-5 bg-[#F8FCF9] border border-emerald-100 space-y-3"
                  >
                    <h3 className="font-display font-extrabold text-slate-800 text-base flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-[#157A4B] text-white text-xs font-black flex items-center justify-center shrink-0">
                        {index + 1}
                      </span>
                      <span>{step.title.startsWith('Bước ') ? step.title : `Bước ${index + 1}: ${step.title}`}</span>
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">{step.detail}</p>
                    {'image' in step && typeof step.image === 'string' && step.image && (
                      <div className="pt-1">
                        <img
                          className="lesson-step-img"
                          src={step.image}
                          alt={`Minh họa ${step.title}`}
                          loading="lazy"
                        />
                      </div>
                    )}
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
          </article>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-extrabold text-slate-800 text-lg">
                {active === 'all' ? 'Tất cả hướng dẫn ứng dụng' : guideCategories[active as keyof typeof guideCategories] ?? 'Bài học'}
              </h2>
              <span className="text-xs font-bold text-[#157A4B] bg-emerald-50 px-3 py-1 rounded-full">
                {filtered.length} bài học
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((lesson) => (
                <article
                  key={lesson.id}
                  className="card-hover bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      {APP_LOGOS[lesson.id] ? (
                        <img
                          src={APP_LOGOS[lesson.id]}
                          alt={`Logo ${lesson.name}`}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded-2xl object-contain shadow-sm shrink-0"
                        />
                      ) : (
                        <span className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0" aria-hidden="true">
                          {lesson.icon}
                        </span>
                      )}
                      <div>
                        <span className="text-[11px] font-bold text-[#157A4B]">{lesson.badge}</span>
                        <h3 className="font-display font-extrabold text-slate-800 text-base leading-snug">{lesson.name}</h3>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{lesson.desc}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-500">
                      <i className="fa-solid fa-list-check mr-1 text-emerald-600" aria-hidden="true"></i>
                      {lesson.steps.length} bước
                    </span>
                    <a
                      href={route('digital', { item: lesson.id })}
                      aria-label={`Mở bài học ${lesson.name}`}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white text-xs font-bold transition no-underline"
                    >
                      Học ngay →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================= */
/* 2. KHÁM PHÁ LẠNG SƠN (PROTOTYPE SIDEBAR + BANNER + D1 REVIEWS)           */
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

  if (expanded) {
    return (
      <article className="bg-white rounded-3xl border border-emerald-100 shadow-md overflow-hidden">
        <div className="relative">
          <Photo src={item.image} alt={item.title} className="w-full max-h-[420px] object-cover" />
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#157A4B]/90 text-white text-xs font-bold backdrop-blur-sm">
            {categories[category]}
          </span>
        </div>
        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-800">{item.title}</h2>
              {item.subtitle && <p className="text-sm font-semibold text-[#157A4B] mt-1">{item.subtitle}</p>}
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

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{item.summary}</p>
          {item.meaning && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-sm text-slate-700 leading-relaxed">
              <strong className="text-[#0F5C38]">Giá trị & Ý nghĩa: </strong>
              {item.meaning}
            </div>
          )}
          {item.highlights.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-display font-extrabold text-slate-800 text-sm">Điểm nổi bật</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.highlights.map((text) => (
                  <li key={text} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">
                    <i className="fa-solid fa-circle-check text-[#157A4B] mt-0.5 shrink-0" aria-hidden="true"></i>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rateable && (
            <div className="pt-4 border-t border-emerald-100">
              <ItemReviews itemType={category} itemId={item.id} />
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="card-hover group bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col">
      <div className="relative overflow-hidden">
        <Photo
          src={item.image}
          alt={item.title}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />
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
          <h2 className="font-display font-extrabold text-slate-800 text-base sm:text-lg mt-0.5 group-hover:text-[#157A4B] transition">
            {item.title}
          </h2>
          {item.subtitle && <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>}
          <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">{item.summary}</p>
        </div>
        <div className="space-y-2 pt-2 border-t border-slate-100">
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar Khám phá bản mẫu */}
      <aside className="lg:col-span-3 space-y-4">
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

      {/* Nội dung Khám phá */}
      <div className="lg:col-span-9 space-y-5">
        <div className="banner-explore-bg rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-4xl font-black text-[#157A4B] mb-2">Khám phá Lạng Sơn 🌄</h1>
          <p className="text-slate-700 font-medium text-sm sm:text-base max-w-2xl leading-relaxed">
            Cùng trải nghiệm cảnh sắc kỳ vĩ, ẩm thực đặc sắc, trang phục dân tộc tinh xảo và bề dày lịch sử – lễ hội đậm đà bản sắc vùng đất xứ Lạng!
          </p>
        </div>

        {!selected && <WeatherWidget />}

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
          <div className="flex flex-col sm:flex-row gap-3">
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
                className="px-4 py-2.5 rounded-2xl bg-white border border-emerald-200 focus:border-[#157A4B] outline-none text-sm font-semibold text-slate-700 shadow-sm sm:w-56"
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
          <div className={selected ? 'space-y-6' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'}>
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
      </div>
    </div>
  );
}

/* ========================================================================= */
/* 3. THƯ VIỆN SỐ (PROTOTYPE SIDEBAR + BANNER + 3 CARDS + DICT TABLE)        */
/* ========================================================================= */
export function Library({ params }: { params: URLSearchParams }) {
  const { dictionary, source } = useContent();
  const mode = params.get('mode') ?? 'dictionary';
  const language = languages.find((value) => value === params.get('language')) ?? 'Tày';
  const selected = params.get('item');
  const [query, setQuery] = useState('');
  const words = dictionary.filter(
    (word) =>
      word.language === language &&
      (!selected || selected === String(word.id)) &&
      matches(query, word.term, word.meaning, word.example),
  );
  const groups = phrases.flatMap((group, index) => {
    if (selected !== null && selected !== String(index)) return [];
    const items = group.items.filter((item) => matches(query, group.cat, ...Object.values(item)));
    return items.length ? [{ ...group, items }] : [];
  });

  const libNav = [
    { id: 'dictionary', label: 'Từ điển tiếng dân tộc', icon: 'fa-solid fa-spell-check', color: 'text-amber-600', href: route('library') },
    { id: 'translation', label: 'Dịch thuật đa ngôn ngữ', icon: 'fa-solid fa-language', color: 'text-blue-600', href: route('library', { mode: 'translation' }) },
    { id: 'phrases', label: 'Giao lưu (Tiếng Anh Du lịch)', icon: 'fa-solid fa-comments', color: 'text-emerald-600', href: route('library', { mode: 'phrases' }) },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar Thư viện số */}
      <aside className="lg:col-span-3 space-y-4">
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
      <div className="lg:col-span-9 space-y-6">
        <div className="banner-library-bg rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-sm">
          <h1 className="font-display text-2xl sm:text-4xl font-black text-[#157A4B] mb-2">Thư viện số</h1>
          <p className="text-slate-700 font-medium text-sm sm:text-base max-w-xl leading-relaxed">
            Kho tri thức đa dạng — Công cụ dịch thuật thông minh, từ điển tiếng Tày – Nùng – Dao và cẩm nang tiếng Anh du lịch đồng hành cùng bạn!
          </p>
        </div>

        {/* 3 Thẻ chức năng pastel bản mẫu */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href={route('library', { mode: 'translation' })}
            className={`card-hover rounded-3xl p-5 bg-gradient-to-b from-[#E6F2FF] to-[#DBEAFE] border text-center flex flex-col justify-between no-underline ${
              mode === 'translation' ? 'border-blue-500 ring-2 ring-blue-300' : 'border-blue-200'
            }`}
          >
            <div className="text-4xl my-1" aria-hidden="true">🌐</div>
            <div>
              <h2 className="font-display font-extrabold text-slate-800 text-base">Dịch thuật</h2>
              <p className="text-xs text-slate-600 mt-1">Dịch đa ngôn ngữ, giọng nói, quét ảnh OCR & tệp tài liệu.</p>
            </div>
            <span className="mt-3 py-1.5 px-4 rounded-full bg-[#157A4B] text-white text-xs font-bold mx-auto">Truy cập ngay →</span>
          </a>

          <a
            href={route('library')}
            className={`card-hover rounded-3xl p-5 bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A] border text-center flex flex-col justify-between no-underline ${
              mode === 'dictionary' ? 'border-amber-500 ring-2 ring-amber-300' : 'border-amber-200'
            }`}
          >
            <div className="text-4xl my-1" aria-hidden="true">📕</div>
            <div>
              <h2 className="font-display font-extrabold text-slate-800 text-base">Từ điển dân tộc</h2>
              <p className="text-xs text-slate-600 mt-1">Tra cứu giao tiếp hàng ngày Tiếng Tày, Nùng & Dao Lạng Sơn.</p>
            </div>
            <span className="mt-3 py-1.5 px-4 rounded-full bg-[#157A4B] text-white text-xs font-bold mx-auto">Tra cứu ngay →</span>
          </a>

          <a
            href={route('library', { mode: 'phrases' })}
            className={`card-hover rounded-3xl p-5 bg-gradient-to-b from-[#DCFCE7] to-[#BBF7D0] border text-center flex flex-col justify-between no-underline ${
              mode === 'phrases' ? 'border-emerald-600 ring-2 ring-emerald-300' : 'border-emerald-200'
            }`}
          >
            <div className="text-4xl my-1" aria-hidden="true">💬</div>
            <div>
              <h2 className="font-display font-extrabold text-slate-800 text-base">Giao lưu</h2>
              <p className="text-xs text-slate-600 mt-1">Mẫu câu hỏi đáp tiếng Anh chuyên ngành du lịch Lạng Sơn.</p>
            </div>
            <span className="mt-3 py-1.5 px-4 rounded-full bg-[#157A4B] text-white text-xs font-bold mx-auto">Xem ngay →</span>
          </a>
        </div>

        {/* Nội dung từng chế độ */}
        {mode === 'translation' ? (
          <Translation />
        ) : mode === 'phrases' ? (
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-sm space-y-4">
            <div>
              <h2 className="font-display font-extrabold text-slate-800 text-lg">
                🗣️ Giao lưu: Cẩm nang Câu Hỏi & Đáp Tiếng Anh Du lịch Lạng Sơn
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mẫu câu thực tế giúp người dân và du khách giao tiếp tự tin về đường đi, món ăn đặc sản và văn hóa Xứ Lạng.
              </p>
            </div>
            {!selected && (
              <input
                type="search"
                aria-label="Tìm câu giao tiếp"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm mẫu câu tiếng Việt hoặc tiếng Anh..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#157A4B] outline-none text-sm"
              />
            )}
            {groups.length ? (
              <div className="space-y-4">
                {groups.map((group) => (
                  <div key={group.cat} className="rounded-2xl border border-emerald-100 bg-[#F8FCF9] p-4 space-y-3">
                    <h3 className="font-display font-extrabold text-[#157A4B] text-base">{group.cat}</h3>
                    <div className="space-y-2.5">
                      {group.items.map((item) => (
                        <details key={item.q_en} className="bg-white rounded-xl p-3.5 border border-emerald-100 shadow-sm">
                          <summary className="cursor-pointer font-bold text-slate-800 text-sm" lang="en">
                            {item.q_en}
                          </summary>
                          <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-1.5 text-xs sm:text-sm">
                            <p className="text-slate-600"><strong className="text-slate-800">Hỏi:</strong> {item.q_vi}</p>
                            <p className="text-[#157A4B] font-semibold" lang="en"><strong>Answer:</strong> {item.a_en}</p>
                            <p className="text-slate-600"><strong className="text-slate-800">Trả lời:</strong> {item.a_vi}</p>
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
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-extrabold text-slate-800 text-lg">
                  📕 Từ điển Tiếng Dân tộc Lạng Sơn
                </h2>
                <p className="text-xs text-slate-500">
                  Bảo toàn dấu tiếng Việt và ký âm bản địa Tày – Nùng – Dao
                </p>
              </div>
              <nav aria-label="Ngôn ngữ từ điển" className="flex flex-wrap gap-2">
                {languages.map((name) => (
                  <a
                    key={name}
                    href={route('library', { language: name })}
                    aria-current={name === language ? 'page' : undefined}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition no-underline ${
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
              <div className="overflow-hidden rounded-2xl border border-emerald-200">
                <div className="grid grid-cols-12 bg-[#157A4B] text-white text-xs font-bold py-3 px-4">
                  <div className="col-span-4 sm:col-span-3">Tiếng {language}</div>
                  <div className="col-span-4 sm:col-span-3">Nghĩa tiếng Việt</div>
                  <div className="col-span-3 sm:col-span-5">Ví dụ sử dụng</div>
                  <div className="col-span-1 text-right">Nghe</div>
                </div>
                <div className="divide-y divide-emerald-100 max-h-[540px] overflow-y-auto bg-white">
                  {words.map((word) => (
                    <div
                      key={word.id}
                      className="grid grid-cols-12 items-center gap-2 py-3 px-4 hover:bg-emerald-50/50 transition text-xs sm:text-sm"
                    >
                      <div className="col-span-4 sm:col-span-3 font-extrabold text-[#0F5C38]">{word.term}</div>
                      <div className="col-span-4 sm:col-span-3 font-semibold text-slate-800">{word.meaning}</div>
                      <div className="col-span-3 sm:col-span-5 text-xs text-slate-600">{word.example}</div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => speakWord(word.meaning)}
                          title="Nghe nghĩa tiếng Việt"
                          aria-label={`Nghe từ ${word.meaning}`}
                          className="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-[#157A4B] text-[#157A4B] hover:text-white inline-flex items-center justify-center transition"
                        >
                          <i className="fa-solid fa-volume-high text-xs" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================= */
/* 4. TIỆN ÍCH & TRÒ CHƠI (3D FLASHCARD + PHOTO QUIZ + CULTURE QUIZ)         */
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
    <div className="bg-white rounded-3xl p-5 sm:p-8 border border-emerald-100 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-slate-800 text-lg">
            🗂️ Bộ Thẻ Flashcard 3D Tiếng Tày – Nùng – Dao
          </h2>
          <p className="text-xs text-slate-500">
            Chạm vào thẻ để lật 3D xem nghĩa & ví dụ. Đã đánh dấu thuộc:{' '}
            <strong className="text-[#157A4B]">{masteredIds.length}</strong> / <strong>{dictionary.length}</strong> từ
          </p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Ngôn ngữ flashcard">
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
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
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
        <div className="max-w-xl mx-auto space-y-5">
          <button
            type="button"
            onClick={() => setFlipped(!flipped)}
            className="w-full perspective-1000 h-64 sm:h-72 text-left bg-transparent border-0 p-0 cursor-pointer"
            aria-label="Lật thẻ flashcard"
          >
            <div className={`transform-style-3d relative w-full h-full ${flipped ? 'rotate-y-180' : ''}`}>
              {/* Mặt trước */}
              <div className="backface-hidden absolute inset-0 rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border-2 border-emerald-200 shadow-lg p-6 flex flex-col items-center justify-center text-center">
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-bold mb-3">
                  Tiếng {language}
                </span>
                <div className="font-display text-2xl sm:text-4xl font-black text-slate-800">{word.term}</div>
                <div className="mt-5 text-xs text-emerald-600 font-semibold">
                  <i className="fa-solid fa-rotate mr-1" aria-hidden="true"></i>Chạm vào thẻ để xem nghĩa tiếng Việt
                </div>
              </div>
              {/* Mặt sau */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-3xl bg-gradient-to-br from-[#157A4B] to-[#0F5C38] text-white shadow-lg p-6 flex flex-col items-center justify-center text-center">
                <span className="px-3 py-1 rounded-full bg-white/20 text-amber-200 text-xs font-bold mb-3">
                  Nghĩa tiếng Việt
                </span>
                <div className="font-display text-2xl sm:text-4xl font-black text-white mb-2">{word.meaning}</div>
                <div className="text-xs sm:text-sm text-emerald-100 max-w-md leading-relaxed">{word.example}</div>
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              <i className="fa-solid fa-chevron-left mr-1" aria-hidden="true"></i>Thẻ trước
            </button>
            <span className="text-xs font-bold text-slate-600">
              Thẻ {safeIndex + 1} / {words.length}
            </span>
            <button
              type="button"
              onClick={toggleMastered}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
                masteredIds.includes(word.id)
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 hover:bg-emerald-200 text-[#157A4B]'
              }`}
            >
              <i className="fa-solid fa-check mr-1" aria-hidden="true"></i>
              {masteredIds.includes(word.id) ? 'Đã thuộc' : 'Đánh dấu thuộc'}
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              className="px-4 py-2.5 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs font-bold transition"
            >
              Thẻ tiếp <i className="fa-solid fa-chevron-right ml-1" aria-hidden="true"></i>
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
      <section className="bg-white rounded-3xl p-8 border border-emerald-100 shadow-sm text-center space-y-4">
        <div className="text-5xl" aria-hidden="true">🏆</div>
        <h2 className="font-display text-2xl font-black text-[#157A4B]">Hoàn thành thử thách!</h2>
        <p className="text-sm text-slate-700">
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
    <section className="bg-white rounded-3xl p-5 sm:p-8 border border-emerald-100 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-extrabold text-slate-800 text-lg">
          {mode === 'places' ? '🏞️ Nhìn Hình Ảnh Đoán Địa Danh Lạng Sơn' : '👘 Nhận Diện Trang Phục Dân Tộc'}
        </h2>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">Điểm: {score}</span>
          <span className="px-3 py-1 rounded-full bg-emerald-100 text-[#157A4B] text-xs font-extrabold">
            Câu {index + 1}/{questions.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6">
          <div className="rounded-3xl overflow-hidden border-2 border-emerald-100 shadow-md">
            <Photo
              key={question.item.id}
              src={question.item.image}
              alt={mode === 'places' ? 'Ảnh địa danh cần đoán' : 'Ảnh trang phục cần đoán'}
              className="w-full h-64 sm:h-72 object-cover"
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
          <p className="text-sm font-bold text-slate-700">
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
                className={`p-3 rounded-2xl text-xs font-bold ${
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
      <section className="bg-white rounded-3xl p-8 border border-emerald-100 shadow-sm text-center space-y-4">
        <div className="text-5xl" aria-hidden="true">🎉</div>
        <h2 className="font-display text-2xl font-black text-[#157A4B]">Kết quả Quiz văn hóa Lạng Sơn</h2>
        <p className="text-sm text-slate-700">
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
    <section className="bg-white rounded-3xl p-5 sm:p-8 border border-emerald-100 shadow-sm space-y-5 max-w-3xl mx-auto">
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

      <h2 className="font-display font-extrabold text-slate-800 text-lg">
        Mô tả sau nói về địa danh, món ăn hoặc nét văn hóa nào của Lạng Sơn?
      </h2>
      <blockquote className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-sm text-slate-700 leading-relaxed">
        “{current.item.summary}”
      </blockquote>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Đáp án quiz văn hóa">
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
            className={`p-3.5 rounded-2xl text-xs font-bold ${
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

export function Games() {
  const [game, setGame] = useState<'flashcard' | 'places' | 'costume' | 'culture'>('flashcard');
  const gameCards: Array<{ id: typeof game; emoji: string; title: string; desc: string }> = [
    { id: 'flashcard', emoji: '🗂️', title: '1. Flashcard Từ Dân Tộc', desc: 'Lật thẻ 3D học tiếng Tày, Nùng, Dao mỗi ngày' },
    { id: 'places', emoji: '🏞️', title: '2. Nhìn Ảnh Đoán Địa Danh', desc: 'Thử thách nhận diện thắng cảnh Lạng Sơn' },
    { id: 'culture', emoji: '🏆', title: '3. Đố Vui Văn Hóa & Ẩm Thực', desc: 'Trắc nghiệm kiến thức lịch sử, lễ hội, đặc sản' },
    { id: 'costume', emoji: '👘', title: '4. Đoán Trang Phục Dân Tộc', desc: 'Nhận diện nét đẹp trang phục Tày, Nùng, Dao' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-[#157A4B] via-[#1B8A7A] to-[#0284C7] rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-bold mb-2">
          🎮 HỌC MÀ CHƠI • CHƠI MÀ HIỂU XỨ LẠNG
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-black mb-1">
          Kho Trò chơi Tương tác Văn hóa & Ngôn ngữ Lạng Sơn
        </h1>
        <p className="text-emerald-50 text-xs sm:text-sm max-w-2xl leading-relaxed">
          Luyện từ vựng tiếng Tày – Nùng – Dao bằng thẻ lật 3D, thử tài đoán địa danh Lạng Sơn qua hình ảnh thật và giải đố văn hóa – ẩm thực!
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="group" aria-label="Chọn trò chơi">
        {gameCards.map((c) => {
          const active = game === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={active}
              onClick={() => setGame(c.id)}
              className={`card-hover p-4 rounded-3xl bg-white text-left transition ${
                active
                  ? 'border-2 border-[#157A4B] shadow-md ring-2 ring-emerald-100'
                  : 'border border-emerald-100 hover:border-emerald-400 shadow-sm'
              }`}
            >
              <div className="text-3xl mb-2" aria-hidden="true">{c.emoji}</div>
              <div className="font-display font-extrabold text-slate-800 text-sm">{c.title}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{c.desc}</div>
            </button>
          );
        })}
      </div>

      {game === 'flashcard' && <Flashcards />}
      {game === 'places' && <PhotoQuiz key="places" mode="places" />}
      {game === 'costume' && <PhotoQuiz key="costume" mode="costume" />}
      {game === 'culture' && <CultureQuiz />}
    </div>
  );
}
