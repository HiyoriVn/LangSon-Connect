import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { matches, readRoute, route, sections } from './content';
import type { Page } from './content';
import { ContentProvider, useContent } from './contentStore';
import { AdminDashboardPage } from './admin';
import { AccountPage, AuthProvider, UserAvatar, useAuth } from './auth';
import { CommunityForumPage } from './community';
import { Livelihood } from './livelihood';
import { Digital, Explore, Library, Games } from './pages';
import { WeatherWidget } from './weather';
import './style.css';

const NAV_ITEMS: Array<{ id: Page; label: string; icon: string }> = [
  { id: 'home', label: 'Trang chủ', icon: 'fa-solid fa-house' },
  { id: 'digital', label: 'Học tập công nghệ số', icon: 'fa-solid fa-laptop-code' },
  { id: 'livelihood', label: 'Học tập và sinh kế', icon: 'fa-solid fa-seedling' },
  { id: 'explore', label: 'Tri thức văn hóa Xứ Lạng', icon: 'fa-solid fa-map-location-dot' },
  { id: 'community', label: 'Học tập cộng đồng và An toàn số', icon: 'fa-solid fa-comments' },
  { id: 'library', label: 'Ngôn ngữ và kết nối', icon: 'fa-solid fa-book-open' },
  { id: 'games', label: 'Khám phá và trải nghiệm', icon: 'fa-solid fa-gamepad' },
];

const HOME_TILES = [
  {
    page: 'digital' as Page,
    emoji: '💻',
    title: 'Học tập công nghệ số',
    desc: 'Sử dụng công nghệ thật dễ dàng',
    cardClass: 'bg-gradient-to-b from-[#E5F0FF] to-[#D6E6FF] border-blue-100',
    arrowClass: 'bg-blue-600/15 text-blue-700',
  },
  {
    page: 'livelihood' as Page,
    emoji: '🌱',
    title: 'Học tập và sinh kế',
    desc: 'Kỹ năng, nghề nghiệp, việc làm',
    cardClass: 'bg-gradient-to-b from-[#EDE9FE] to-[#DDD6FE] border-purple-200',
    arrowClass: 'bg-purple-600/15 text-purple-700',
  },
  {
    page: 'explore' as Page,
    emoji: '🗺️',
    title: 'Tri thức văn hóa Xứ Lạng',
    desc: 'Du lịch, văn hóa, ẩm thực',
    cardClass: 'bg-gradient-to-b from-[#E3F5E8] to-[#D1EDD9] border-emerald-200',
    arrowClass: 'bg-emerald-600/15 text-emerald-700',
  },
  {
    page: 'community' as Page,
    emoji: '👥',
    title: 'Học tập cộng đồng và An toàn số',
    desc: 'Hỏi đáp, chia sẻ, hỗ trợ',
    cardClass: 'bg-gradient-to-b from-[#FFEDD5] to-[#FED7AA] border-orange-200',
    arrowClass: 'bg-orange-600/15 text-orange-700',
  },
  {
    page: 'library' as Page,
    emoji: '📖',
    title: 'Ngôn ngữ và kết nối',
    desc: 'Dịch thuật, từ điển dân tộc',
    cardClass: 'bg-gradient-to-b from-[#DCFCE7] to-[#BBF7D0] border-teal-200',
    arrowClass: 'bg-teal-600/15 text-teal-700',
  },
  {
    page: 'games' as Page,
    emoji: '🎮',
    title: 'Khám phá và trải nghiệm',
    desc: 'Trò chơi văn hóa, flashcard',
    cardClass: 'bg-gradient-to-b from-[#FCE7F3] to-[#FBCFE8] border-pink-200',
    arrowClass: 'bg-pink-600/15 text-pink-700',
  },
];

function Home() {
  const { guides, livelihood } = useContent();
  const featuredDigital = guides.find((g) => g.id === 'notebooklm') ?? guides[0];
  const featuredLivelihood = livelihood.find((l) => l.id === 'livestock-goat') ?? livelihood[0];
  const lessonShortcuts = [
    {
      badge: 'Học tập công nghệ số',
      badgeIcon: 'fa-solid fa-laptop-code',
      title: featuredDigital ? `Làm chủ ${featuredDigital.name}` : 'Làm chủ công cụ AI NotebookLM',
      summary:
        featuredDigital?.desc ??
        'Hướng dẫn từng bước sử dụng công cụ AI hỗ trợ tổng hợp tài liệu, ghi chú và học tập hiệu quả.',
      image: '/assets/lessons/notebooklm-step-2.jpg',
      href: route('digital', { item: featuredDigital?.id ?? 'notebooklm' }),
      cta: 'Bắt đầu bài học',
    },
    {
      badge: 'Học tập và sinh kế',
      badgeIcon: 'fa-solid fa-seedling',
      title: featuredLivelihood?.title ?? 'Kỹ thuật nuôi dê giống và chăm sóc đàn dê',
      summary:
        featuredLivelihood?.summary ??
        'Tìm hiểu quy trình chọn giống, chăm sóc và phát triển sinh kế bền vững phù hợp với điều kiện Xứ Lạng.',
      image: featuredLivelihood?.image ?? '/assets/livelihood/livestock-goat.jpg',
      href: route('livelihood', {
        domain: featuredLivelihood?.domain ?? 'livestock',
        item: featuredLivelihood?.id ?? 'livestock-goat',
      }),
      cta: 'Xem hướng dẫn & video',
    },
    {
      badge: 'Ngôn ngữ và kết nối',
      badgeIcon: 'fa-solid fa-book-open',
      title: 'Từ điển Tiếng Tày – Nùng – Dao',
      summary:
        'Tra cứu kho từ vựng tiếng dân tộc đa dạng kèm nghĩa tiếng Việt, ví dụ thực tế và thẻ lật ôn tập sinh động.',
      image: '/assets/explore/festivals/dan-tinh-lang-son.jpg',
      href: route('library', { language: 'Tày' }),
      cta: 'Tra cứu từ điển',
    },
  ];
  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Hero Banner Xứ Lạng — thu gọn hợp lý trên mobile */}
      <section className="hero-ls-bg rounded-3xl p-5 sm:p-8 lg:p-11 text-white shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 lg:gap-8">
        <div className="max-w-2xl space-y-2.5 sm:space-y-3.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[11px] sm:text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-300" aria-hidden="true"></span>
            <span>Cuộc thi Lạng Sơn Học tập suốt đời • Xứ Lạng</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-black leading-[1.15] tracking-tight uppercase">
            LẠNG SƠN
            <br />
            HỌC TẬP SUỐT ĐỜI
          </h1>
          <p className="text-base sm:text-xl font-bold text-amber-200">
            Khơi nguồn sáng kiến • Kiến tạo tương lai
          </p>
          <p className="text-xs sm:text-base text-emerald-50/95 leading-relaxed max-w-xl">
            Nền tảng học tập cộng đồng, cung cấp nền tảng kỹ năng số, dịch thuật đa ngôn ngữ, tri thức văn hóa địa phương, kỹ thuật nghề nghiệp hướng tới phát triển kinh tế.
          </p>
          <div className="pt-1.5 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <a
              href={route('digital')}
              className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-lg shadow-amber-900/25 transition inline-flex items-center gap-2 no-underline"
            >
              <span>Bắt đầu học ngay</span>
              <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
            </a>
            <a
              href={route('explore')}
              className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm border border-white/30 text-white font-bold text-xs sm:text-sm transition no-underline"
            >
              Tri thức văn hóa Xứ Lạng
            </a>
          </div>
        </div>

        {/* Widget Thời tiết thực tế Open-Meteo */}
        <WeatherWidget variant="hero" />
      </section>

      {/* Các Chuyên Mục Chính — 2 cột mobile, 3 cột tablet, 6 cột desktop */}
      <section aria-labelledby="sections-title">
        <div className="flex items-center justify-between mb-3.5">
          <h2 id="sections-title" className="font-display text-base sm:text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-graduation-cap text-[#157A4B]" aria-hidden="true"></i>
            <span>CÁC CHUYÊN MỤC CHÍNH</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Chọn chuyên mục để trải nghiệm đầy đủ tính năng
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {HOME_TILES.map((tile) => (
            <a
              key={tile.page}
              href={route(tile.page)}
              className={`card-hover rounded-2xl sm:rounded-3xl p-4 sm:p-5 border flex flex-col items-center text-center justify-between min-h-[152px] sm:min-h-[188px] no-underline ${tile.cardClass}`}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-2xl sm:text-3xl mb-2.5" aria-hidden="true">
                {tile.emoji}
              </div>
              <div>
                <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-[15px] leading-snug">{tile.title}</h3>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-snug">{tile.desc}</p>
              </div>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs mt-2.5 ${tile.arrowClass}`} aria-hidden="true">
                <i className="fa-solid fa-arrow-right"></i>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Điểm nhấn nhanh (dữ liệu thực từ hệ thống) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5" aria-label="Điểm nổi bật">
        <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-[#157A4B] flex items-center justify-center text-2xl shrink-0">
            <i className="fa-solid fa-video" aria-hidden="true"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Làm chủ đa dạng Công cụ Kỹ năng số</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Hướng dẫn trực quan từng bước kèm ảnh chụp thực tế: CapCut, Canva, TikTok, Facebook, YouTube, Gemini, ChatGPT, NotebookLM & Claude AI.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center text-2xl shrink-0">
            <i className="fa-solid fa-language" aria-hidden="true"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Bảo tồn Tiếng Tày – Nùng & Dao</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Kho từ vựng giao tiếp bản địa phong phú kèm thẻ lật Flashcard 3D, công cụ đọc tài liệu & nhận diện chữ ảnh.
            </p>
          </div>
        </div>
        <div className="bg-white rounded-3xl p-5 border border-emerald-100 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center text-2xl shrink-0">
            <i className="fa-solid fa-comments" aria-hidden="true"></i>
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Cộng đồng Du lịch & Học tập An toàn</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Đánh giá 1–5 sao địa điểm thực tế, Trợ lý Xứ Lạng tra cứu có nguồn và diễn đàn kiểm duyệt thân thiện học sinh.
            </p>
          </div>
        </div>
      </section>

      {/* Gợi ý các bài học đa dạng (Công nghệ số · Sinh kế · Từ điển) */}
      <section aria-labelledby="suggested-lessons-title">
        <div className="flex items-center justify-between mb-4">
          <h2 id="suggested-lessons-title" className="font-display text-lg sm:text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-compass text-[#157A4B]" aria-hidden="true"></i>
            <span>Gợi ý các bài học</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {lessonShortcuts.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="card-hover group bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col no-underline"
            >
              <div className="relative h-48 bg-emerald-50 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-semibold backdrop-blur-sm">
                  <i className={`${item.badgeIcon} text-emerald-300 mr-1`} aria-hidden="true"></i>
                  {item.badge}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <h3 className="font-display font-extrabold text-slate-800 text-base group-hover:text-[#157A4B] transition">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">{item.summary}</p>
                </div>
                <span className="text-xs font-bold text-[#157A4B] inline-flex items-center gap-1 pt-1">
                  {item.cta} <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i>
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

function SearchResults({ query }: { query: string }) {
  const { searchIndex, source } = useContent();
  const results = query
    ? searchIndex.filter((result) => matches(query, result.title, result.description, result.label, result.keywords))
    : [];
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl p-6 border border-emerald-100 shadow-sm">
        <h1 className="font-display text-2xl font-black text-[#157A4B] mb-1">
          <i className="fa-solid fa-magnifying-glass mr-2" aria-hidden="true"></i>Kết quả tìm kiếm
        </h1>
        <p className="text-sm text-slate-600" role="status">
          {source === 'loading'
            ? 'Đang tải dữ liệu tìm kiếm…'
            : query
              ? `Tìm thấy ${results.length} kết quả cho “${query}”`
              : 'Nhập từ khóa vào ô tìm kiếm để tìm bài học, địa danh hoặc từ vựng.'}
        </p>
      </div>
      {results.length === 0 && query && source !== 'loading' ? (
        <div className="empty">Không tìm thấy kết quả phù hợp cho “{query}”. Hãy thử từ khóa ngắn hơn (ví dụ: Mẫu Sơn, CapCut, Phở chua).</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((result) => (
            <a
              key={result.url}
              href={result.url}
              className="card-hover bg-white rounded-2xl p-5 border border-emerald-100 shadow-sm block no-underline"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#157A4B] text-[11px] font-bold mb-2">
                {result.label}
              </span>
              <h2 className="font-display font-extrabold text-slate-800 text-base mb-1">{result.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{result.description}</p>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  const { status, user } = useAuth();
  const { source } = useContent();
  const [{ page, params }, setRoute] = useState(readRoute);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [unreadDm, setUnreadDm] = useState(0);

  const isStaff = status === 'authenticated' && user && ['admin', 'moderator', 'editor'].includes(user.role);

  useEffect(() => {
    if (status !== 'authenticated') {
      setUnreadDm(0);
      return;
    }
    let active = true;
    const poll = () => {
      if (document.hidden) return;
      fetch('/api/messages/unread', { credentials: 'same-origin' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (active && data?.ok) setUnreadDm(Number(data.unreadCount ?? 0));
        })
        .catch(() => {});
    };
    poll();
    const id = window.setInterval(poll, 15000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [status]);

  useEffect(() => {
    function onNavigate() {
      const next = readRoute();
      setRoute(next);
      setSearch(next.params.get('q') ?? '');
      setMenuOpen(false);
      window.scrollTo(0, 0);
      document.getElementById('main')?.focus({ preventScroll: true });
    }
    window.addEventListener('hashchange', onNavigate);
    return () => window.removeEventListener('hashchange', onNavigate);
  }, []);

  useEffect(() => {
    document.title =
      page === 'home'
        ? 'X-LEARN — Tri thức dẫn lối – Kết nối Xứ Lạng'
        : `${sections[page].label} | X-LEARN`;
  }, [page]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (search.trim()) window.location.hash = route('search', { q: search.trim() });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F3FAF6] text-[#1E293B]">
      <a className="skip-link" href="#main">
        Chuyển nhanh tới nội dung chính
      </a>

      {/* ==================== HEADER BẢN MẪU NÂNG CẤP ==================== */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Logo chính thức X-LEARN */}
          <a href={route('home')} className="flex items-center gap-2 text-left shrink-0 group no-underline">
            <img
              src="/assets/brand/xlearn-logo.png"
              width={44}
              height={44}
              alt="Logo X-LEARN"
              className="w-11 h-11 rounded-xl object-contain transition-transform group-hover:scale-105"
            />
            <div>
              <div className="font-display font-black text-[17px] leading-none tracking-tight text-[#0F4C81]">
                X-<span className="text-[#16A34A]">LEARN</span>
              </div>
              <div className="text-[9.5px] text-slate-500 font-semibold hidden sm:block mt-0.5">
                Tri thức dẫn lối – Kết nối Xứ Lạng
              </div>
            </div>
          </a>

          {/* Menu chính Desktop — gọn trên 1 hàng, bọc 2 dòng tinh tế để không tràn ngang ở 1280px & 1440px */}
          <nav aria-label="Điều hướng chính" className="hidden xl:flex items-center gap-0.5 text-[11.5px] font-semibold text-slate-700 min-w-0">
            {NAV_ITEMS.map((item) => {
              const active =
                page === item.id ||
                (item.id === 'community' && (page === 'friends' || page === 'messages'));
              return (
                <a
                  key={item.id}
                  href={route(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-2 py-1.5 rounded-xl transition text-center leading-tight max-w-[104px] 2xl:max-w-[122px] no-underline ${
                    active
                      ? 'bg-[#157A4B] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-emerald-50 hover:text-[#157A4B]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            {isStaff && (
              <a
                href={route('admin')}
                aria-current={page === 'admin' ? 'page' : undefined}
                className={`px-2.5 py-1.5 rounded-xl transition whitespace-nowrap no-underline ${
                  page === 'admin'
                    ? 'bg-[#0F4C81] text-white shadow-sm'
                    : 'text-[#0F4C81] bg-blue-50 hover:bg-blue-100'
                }`}
              >
                <i className="fa-solid fa-shield-halved mr-1" aria-hidden="true"></i>Quản trị
              </a>
            )}
          </nav>

          {/* Tìm kiếm toàn cục + Tin nhắn + Tài khoản + Mobile Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <form role="search" onSubmit={submitSearch} className="relative hidden md:block w-40 lg:w-44 2xl:w-52">
              <i
                className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"
                aria-hidden="true"
              ></i>
              <input
                type="search"
                aria-label="Tìm kiếm toàn trang"
                placeholder="Tìm bài học, địa điểm..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                required
                maxLength={120}
                className="w-full pl-9 pr-3 py-1.5 rounded-full bg-slate-100/90 border border-slate-200 focus:bg-white focus:border-[#157A4B] outline-none text-xs text-slate-700"
              />
            </form>

            <button
              type="button"
              aria-label="Mở tìm kiếm"
              aria-expanded={mobileSearchOpen}
              onClick={() => {
                setMobileSearchOpen(!mobileSearchOpen);
                setMenuOpen(false);
              }}
              className="md:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#157A4B] flex items-center justify-center transition"
            >
              <i className="fa-solid fa-magnifying-glass text-xs" aria-hidden="true"></i>
            </button>

            {status === 'authenticated' && user && (
              <a
                href={route('messages')}
                title="Tin nhắn & Kết nối"
                aria-label="Tin nhắn"
                className="relative w-9 h-9 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-[#157A4B] flex items-center justify-center transition no-underline"
              >
                <i className="fa-regular fa-bell" aria-hidden="true"></i>
                {unreadDm > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadDm}
                  </span>
                )}
              </a>
            )}

            <a
              href={route('account')}
              aria-current={page === 'account' ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-full text-xs sm:text-sm font-bold shadow-sm transition no-underline ${
                status === 'authenticated' && user
                  ? 'pl-1.5 pr-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-[#0F5C38] border border-emerald-200'
                  : 'px-4 py-2 bg-[#157A4B] hover:bg-[#0F5C38] text-white'
              }`}
            >
              {status === 'authenticated' && user ? (
                <>
                  <UserAvatar user={user} size="sm" />
                  <span className="max-w-[90px] truncate hidden sm:inline">@{user.username}</span>
                </>
              ) : (
                <>
                  <i className="fa-solid fa-right-to-bracket text-xs" aria-hidden="true"></i>
                  <span>Đăng nhập</span>
                </>
              )}
            </a>

            <button
              type="button"
              aria-label="Mở menu điều hướng"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(!menuOpen)}
              className="xl:hidden w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#157A4B] flex items-center justify-center transition"
            >
              <i className={`fa-solid ${menuOpen ? 'fa-xmark' : 'fa-bars'}`} aria-hidden="true"></i>
            </button>
          </div>
        </div>

        {/* Thanh tìm kiếm nhanh trên Mobile */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-white border-t border-emerald-100 px-3 py-2.5 shadow-sm">
            <form
              role="search"
              onSubmit={(e) => {
                submitSearch(e);
                setMobileSearchOpen(false);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <i
                  className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                  aria-hidden="true"
                ></i>
                <input
                  type="search"
                  aria-label="Tìm kiếm toàn trang"
                  placeholder="Tìm bài học, địa điểm, từ vựng..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  required
                  maxLength={120}
                  autoFocus
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 border border-slate-200 focus:bg-white focus:border-[#157A4B] outline-none text-xs"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#157A4B] text-white text-xs font-bold shrink-0"
              >
                Tìm
              </button>
            </form>
          </div>
        )}

        {/* Menu Mobile / Tablet */}
        {menuOpen && (
          <div id="mobile-menu" className="xl:hidden bg-white border-t border-emerald-100 px-4 py-3 space-y-3 shadow-lg">
            <form role="search" onSubmit={submitSearch} className="md:hidden relative">
              <i
                className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                aria-hidden="true"
              ></i>
              <input
                type="search"
                aria-label="Tìm kiếm toàn trang"
                placeholder="Tìm bài học, địa điểm, từ vựng..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                required
                maxLength={120}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 border border-slate-200 focus:bg-white focus:border-[#157A4B] outline-none text-xs"
              />
            </form>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold">
              {NAV_ITEMS.map((item) => {
                const active = page === item.id;
                return (
                  <a
                    key={item.id}
                    href={route(item.id)}
                    onClick={() => setMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-left flex items-center gap-2 no-underline transition ${
                      active
                        ? 'bg-[#157A4B] text-white shadow-sm'
                        : 'bg-slate-50 hover:bg-emerald-50 text-slate-700'
                    }`}
                  >
                    <i className={item.icon} aria-hidden="true"></i>
                    <span>{item.label}</span>
                  </a>
                );
              })}
              {isStaff && (
                <a
                  href={route('admin')}
                  onClick={() => setMenuOpen(false)}
                  className="p-2.5 rounded-xl text-left flex items-center gap-2 no-underline bg-blue-50 text-[#0F4C81]"
                >
                  <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
                  <span>Quản trị</span>
                </a>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ==================== NỘI DUNG CHÍNH ==================== */}
      <main id="main" tabIndex={-1} className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-6 py-5 outline-none">
        {source === 'fallback' && (
          <aside className="mb-4 px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
            <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
            <span>Không kết nối được máy chủ dữ liệu • Đang hiển thị bản dữ liệu tĩnh dự phòng.</span>
          </aside>
        )}
        {page === 'home' && <Home />}
        {page === 'digital' && <Digital key={params.toString()} params={params} />}
        {page === 'livelihood' && <Livelihood key={params.toString()} params={params} />}
        {page === 'explore' && <Explore key={params.toString()} params={params} />}
        {page === 'library' && <Library key={params.toString()} params={params} />}
        {page === 'games' && <Games />}
        {page === 'search' && <SearchResults query={params.get('q')?.trim() ?? ''} />}
        {page === 'community' && <CommunityForumPage params={params} unreadDm={unreadDm} />}
        {page === 'friends' && <CommunityForumPage params={params} initialTab="friends" unreadDm={unreadDm} />}
        {page === 'messages' && <CommunityForumPage params={params} initialTab="messages" unreadDm={unreadDm} />}
        {page === 'account' && <AccountPage />}
        {page === 'admin' && <AdminDashboardPage />}
      </main>

      {/* ==================== FOOTER BẢN MẪU NÂNG CẤP ==================== */}
      <footer className="bg-white border-t border-emerald-100 mt-10 py-8 px-4 text-xs text-slate-600">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-6 pb-6 border-b border-emerald-100">
          <div className="md:col-span-5 space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/brand/xlearn-logo.png"
                width={36}
                height={36}
                alt=""
                className="w-9 h-9 rounded-xl object-contain"
              />
              <div>
                <div className="font-display font-black text-sm text-[#157A4B]">
                  X-LEARN • Cuộc thi Lạng Sơn Học tập suốt đời
                </div>
                <div className="text-[11px] text-slate-500 font-semibold">
                  Tri thức dẫn lối – Kết nối Xứ Lạng
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-md m-0">
              Nền tảng học tập cộng đồng, cung cấp nền tảng kỹ năng số, dịch thuật đa ngôn ngữ, tri thức văn hóa địa phương, kỹ thuật nghề nghiệp hướng tới phát triển kinh tế.
            </p>
          </div>

          <div className="md:col-span-4 space-y-2">
            <div className="font-display font-extrabold text-slate-800 text-xs uppercase tracking-wide">
              Điều hướng nhanh
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {NAV_ITEMS.filter((i) => i.id !== 'home').map((item) => (
                <a
                  key={item.id}
                  href={route(item.id)}
                  className="text-slate-600 hover:text-[#157A4B] font-semibold no-underline transition"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div className="md:col-span-3 space-y-2">
            <div className="font-display font-extrabold text-slate-800 text-xs uppercase tracking-wide">
              An toàn & Chính sách
            </div>
            <div className="flex flex-col gap-1.5">
              <a href={route('digital', { section: 'safety' })} className="text-slate-600 hover:text-[#157A4B] font-semibold no-underline">
                Cẩm nang An toàn số
              </a>
              <a href={route('community')} className="text-slate-600 hover:text-[#157A4B] font-semibold no-underline">
                Quy tắc cộng đồng & Quyền riêng tư
              </a>
            </div>
          </div>
        </div>

        <div className="max-w-[1400px] mx-auto pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 text-center sm:text-left">
          <div className="font-bold text-[#157A4B]">X-LEARN • Cuộc thi Lạng Sơn Học tập suốt đời</div>
          <div>Tri thức dẫn lối – Kết nối Xứ Lạng</div>
        </div>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <ContentProvider>
      <App />
    </ContentProvider>
  </AuthProvider>,
);
