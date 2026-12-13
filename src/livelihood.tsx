import { isHeldImage } from './publication';
import { useState } from 'react';
import { livelihoodDomains, matches, route } from './content';
import type { LivelihoodDomain } from './content';
import { useContent } from './contentStore';
import type { LivelihoodRecord } from './contentStore';

const DOMAIN_KEYS: LivelihoodDomain[] = ['livestock', 'crops', 'forestry', 'aquaculture'];

function LivelihoodPhoto({
  src,
  alt,
  className = 'w-full aspect-[16/10] object-cover',
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />
  ) : (
    <div className="w-full aspect-[16/10] bg-emerald-50 text-emerald-700/80 flex flex-col items-center justify-center text-xs font-semibold gap-1.5">
      <i className="fa-regular fa-image text-2xl text-emerald-400" aria-hidden="true"></i>
      <span>Ảnh minh họa</span>
    </div>
  );
}

function LivelihoodDetail({
  item,
  siblings,
}: {
  item: LivelihoodRecord;
  siblings: LivelihoodRecord[];
}) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const domainMeta = livelihoodDomains[item.domain];
  const isSaltwaterExample = item.id === 'aquaculture-babylon-snail';

  return (
    <article className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-6 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3">
        <a
          href={route('livelihood', { domain: item.domain })}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#157A4B] hover:text-[#0F5C38] no-underline"
        >
          <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
          <span>Quay lại {domainMeta.label}</span>
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${domainMeta.badgeClass}`}>
            {domainMeta.emoji} {domainMeta.label}
          </span>
          {item.isOverview && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-[#0F5C38]">
              Bài tổng quan
            </span>
          )}
          {item.videoUrl && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              <i className="fa-solid fa-circle-play mr-1" aria-hidden="true"></i>Có video minh họa
            </span>
          )}
        </div>
      </div>

      {/* Ảnh đại diện */}
      {item.image && !isHeldImage(item.image) && (
        <div className="relative bg-slate-900/5">
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`Phóng to ảnh ${item.title}`}
            className="block w-full p-0 border-0 bg-transparent cursor-zoom-in"
          >
            <LivelihoodPhoto
              src={isHeldImage(item.image) ? null : item.image}
              alt={item.title}
              className="w-full max-h-[420px] object-cover"
            />
          </button>
        </div>
      )}

      <div className="p-5 sm:p-7 space-y-6">
        <header className="space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-800 m-0 leading-snug">
            {item.title}
          </h2>
          {item.subtitle && (
            <p className="text-sm font-semibold text-[#157A4B] m-0">{item.subtitle}</p>
          )}
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed m-0 pt-1">
            {item.summary}
          </p>
        </header>

        {/* Cảnh báo địa lý bắt buộc cho ví dụ Ốc hương nước mặn */}
        {isSaltwaterExample && (
          <div className="rounded-2xl p-4 bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm leading-relaxed flex items-start gap-3">
            <i className="fa-solid fa-triangle-exclamation text-amber-600 text-base mt-0.5 shrink-0" aria-hidden="true"></i>
            <div>
              <strong>Lưu ý điều kiện tự nhiên:</strong> Ốc hương là ví dụ về <strong>nuôi trồng thủy sản nước mặn</strong> (độ mặn 25–35‰ ở vùng ven biển), được đưa vào nhằm mở rộng kiến thức so sánh đa dạng mô hình. Mô hình này <strong>không mặc định phù hợp với điều kiện tự nhiên nước ngọt nội địa tại Lạng Sơn</strong>.
            </div>
          </div>
        )}

        {/* Video minh họa HTML5 — chỉ hiển thị khi bài có video đủ điều kiện */}
        {item.videoUrl && (
          <section className="rounded-2xl p-4 sm:p-5 bg-slate-900 text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-extrabold text-sm sm:text-base text-white m-0 flex items-center gap-2">
                <i className="fa-solid fa-film text-emerald-400" aria-hidden="true"></i>
                <span>Video minh họa trực quan</span>
              </h3>
              <span className="text-[11px] text-slate-300">
                Nhấn phát để xem • Hỗ trợ tua nhanh & toàn màn hình
              </span>
            </div>
            <div className="flex justify-center bg-black rounded-xl overflow-hidden">
              <video
                controls
                preload="metadata"
                playsInline
                poster={item.videoPoster ?? undefined}
                className="w-full max-h-[520px] rounded-xl bg-black"
                aria-label={`Video minh họa: ${item.title}`}
              >
                <source
                  src={import.meta.env.DEV ? item.videoUrl : item.videoUrl.replace(
                    /^\/assets\/videos\/livelihood\/((?:carp|goat|grass-carp|pig|rabbit)\.mp4)$/,
                    '/api/livelihood-video/$1',
                  )}
                  type="video/mp4"
                />
                Trình duyệt của bạn không hỗ trợ phát video HTML5.
              </video>
            </div>
          </section>
        )}

        {/* Các nhóm kiến thức / quy trình */}
        <section className="space-y-3.5" aria-label="Quy trình và kiến thức chính">
          <h3 className="font-display font-extrabold text-slate-800 text-base sm:text-lg m-0 flex items-center gap-2">
            <i className="fa-solid fa-list-check text-[#157A4B]" aria-hidden="true"></i>
            <span>Kiến thức & Quy trình tham khảo</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {item.sections.map((sec) => (
              <div
                key={sec.title}
                className="rounded-2xl p-4 bg-[#F8FCF9] border border-emerald-100 space-y-2"
              >
                <h4 className="font-display font-extrabold text-[#0F5C38] text-sm sm:text-base m-0">
                  {sec.title}
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 pl-4 m-0 list-disc leading-relaxed">
                  {sec.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Lưu ý an toàn & chuyên môn */}
        {item.safetyNote && (
          <section className="rounded-2xl p-4 bg-sky-50/80 border border-sky-200 text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2.5">
            <i className="fa-solid fa-shield-halved text-sky-600 mt-0.5 shrink-0" aria-hidden="true"></i>
            <div>
              <strong className="text-sky-900">Lưu ý chuyên môn & an toàn: </strong>
              {item.safetyNote}
            </div>
          </section>
        )}

        {/* Nguồn tham khảo */}
        {(item.sourceTitle || item.sourceUrl) && (
          <footer className="pt-3 border-t border-emerald-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              <strong className="text-slate-700">Nguồn tham khảo: </strong>
              {item.sourceUrl ? (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#157A4B] hover:underline font-semibold break-all"
                >
                  {item.sourceTitle || item.sourceUrl} ↗
                </a>
              ) : (
                <span>{item.sourceTitle}</span>
              )}
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
              {item.verificationStatus === 'verified' ? 'Đã xác minh chuyên môn' : 'Tài liệu giáo dục tham khảo'}
            </span>
          </footer>
        )}

        {/* Điều hướng nhanh các bài cùng lĩnh vực */}
        {siblings.length > 1 && (
          <div className="pt-4 border-t border-emerald-100 space-y-2.5">
            <div className="text-xs font-extrabold text-slate-600 uppercase tracking-wide">
              Bài học khác trong {domainMeta.label}
            </div>
            <div className="flex flex-wrap gap-2">
              {siblings
                .filter((s) => s.id !== item.id)
                .map((s) => (
                  <a
                    key={s.id}
                    href={route('livelihood', { domain: s.domain, item: s.id })}
                    className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-[#157A4B] text-[#0F5C38] hover:text-white text-xs font-bold transition no-underline"
                  >
                    {s.isOverview ? '📘 ' : ''}
                    {s.title}
                  </a>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox phóng to ảnh */}
      {zoomOpen && item.image && !isHeldImage(item.image) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ảnh phóng to ${item.title}`}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Đóng ảnh phóng to"
              className="absolute -top-11 right-0 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              Đóng ✕
            </button>
            <img
              src={item.image ?? undefined}
              alt={item.title}
              className="w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl bg-black"
            />
          </div>
        </div>
      )}
    </article>
  );
}

export function Livelihood({ params }: { params: URLSearchParams }) {
  const { livelihood, source } = useContent();
  const [query, setQuery] = useState('');
  const rawDomain = params.get('domain');
  const activeDomain: LivelihoodDomain =
    rawDomain && Object.hasOwn(livelihoodDomains, rawDomain)
      ? (rawDomain as LivelihoodDomain)
      : 'livestock';
  const selectedId = params.get('item');

  const selectedItem = selectedId ? livelihood.find((x) => x.id === selectedId) ?? null : null;

  const domainItems = livelihood
    .filter((item) => item.domain === activeDomain)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const searchResults = query.trim()
    ? livelihood.filter((item) =>
        matches(
          query,
          item.title,
          item.subtitle,
          item.summary,
          livelihoodDomains[item.domain]?.label ?? '',
          ...item.sections.flatMap((s) => [s.title, ...s.points]),
        ),
      )
    : [];

  const overview = domainItems.find((item) => item.isOverview) ?? null;
  const examples = domainItems.filter((item) => !item.isOverview);
  const activeDomainMeta = livelihoodDomains[activeDomain];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
      {/* Sidebar Desktop (lg+) */}
      <aside className="hidden lg:block lg:col-span-3 space-y-4">
        <nav
          aria-label="Lĩnh vực học tập và sinh kế"
          className="bg-white rounded-3xl p-3.5 border border-emerald-100 shadow-sm space-y-1.5"
        >
          {DOMAIN_KEYS.map((key) => {
            const meta = livelihoodDomains[key];
            const isActive = (selectedItem ? selectedItem.domain === key : activeDomain === key) && !query.trim();
            return (
              <a
                key={key}
                href={route('livelihood', { domain: key })}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition no-underline ${
                  isActive
                    ? 'font-bold bg-[#157A4B] text-white shadow-sm'
                    : 'font-semibold text-slate-700 hover:bg-emerald-50 hover:text-[#157A4B]'
                }`}
              >
                <i className={`${meta.icon} w-5 text-center ${isActive ? 'text-white' : meta.color}`} aria-hidden="true"></i>
                <span>{meta.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="rounded-3xl p-5 bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50 border border-emerald-100 text-center shadow-sm space-y-2">
          <p className="font-display font-black text-lg text-[#0F5C38] m-0">Học tập và sinh kế</p>
          <p className="font-display font-bold text-xs text-[#157A4B] m-0">Đa dạng lĩnh vực • Mô hình thực tiễn</p>
          <div className="text-3xl py-1" aria-hidden="true">🌱🐐🌲🐟</div>
          <p className="text-xs text-slate-600 leading-relaxed m-0">
            Kiến thức nông – lâm – ngư nghiệp chọn lọc, trực quan và gắn với định hướng phát triển kinh tế bền vững Xứ Lạng.
          </p>
        </div>
      </aside>

      {/* Nội dung chính */}
      <div className="lg:col-span-9 space-y-4 sm:space-y-5">
        {/* Banner đầu trang */}
        <div className="rounded-2xl sm:rounded-3xl p-5 sm:p-7 bg-gradient-to-r from-[#E6F7EE] via-[#EFFAF3] to-[#FEF7E6] border border-emerald-100 shadow-sm">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 text-[#157A4B] text-[11px] font-bold mb-2">
            <i className="fa-solid fa-seedling" aria-hidden="true"></i>
            <span>Đa dạng lĩnh vực • Nhiều bài học sinh kế</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-black text-[#157A4B] mb-1.5">
            Học tập và sinh kế
          </h1>
          <p className="text-slate-700 font-medium text-xs sm:text-sm lg:text-base max-w-2xl leading-relaxed m-0">
            Khám phá kiến thức tổng quan cùng nhiều ví dụ trực quan về chăn nuôi – thú y, trồng trọt – bảo vệ thực vật, phát triển lâm nghiệp và nuôi trồng thủy sản.
          </p>
        </div>

        {/* Mobile Domain Tabs (< lg) */}
        <nav
          aria-label="Chọn lĩnh vực sinh kế"
          className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
        >
          {DOMAIN_KEYS.map((key) => {
            const meta = livelihoodDomains[key];
            const isActive = (selectedItem ? selectedItem.domain === key : activeDomain === key) && !query.trim();
            return (
              <a
                key={key}
                href={route('livelihood', { domain: key })}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition no-underline ${
                  isActive
                    ? 'bg-[#157A4B] text-white shadow-sm'
                    : 'bg-white border border-emerald-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                <i className={`${meta.icon} ${isActive ? 'text-white' : meta.color}`} aria-hidden="true"></i>
                <span>{meta.shortLabel}</span>
              </a>
            );
          })}
        </nav>

        {/* Thanh tìm kiếm nhanh */}
        {!selectedItem && (
          <div className="relative">
            <i
              className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
              aria-hidden="true"
            ></i>
            <input
              type="search"
              aria-label="Tìm bài học sinh kế"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh kỹ thuật (VD: nuôi dê, na Chi Lăng, cây hồi, cá trắm, quýt Bắc Sơn)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-emerald-200 focus:border-[#157A4B] outline-none text-sm shadow-sm"
            />
          </div>
        )}

        {source === 'loading' && livelihood.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4" role="status" aria-label="Đang tải bài học sinh kế">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-3xl p-4 border border-emerald-100 animate-pulse space-y-3">
                <div className="aspect-[16/10] bg-emerald-100/70 rounded-2xl"></div>
                <div className="h-4 bg-emerald-100 rounded w-2/3"></div>
                <div className="h-3 bg-slate-100 rounded w-full"></div>
              </div>
            ))}
          </div>
        ) : selectedItem ? (
          <LivelihoodDetail
            item={selectedItem}
            siblings={livelihood
              .filter((s) => s.domain === selectedItem.domain)
              .sort((a, b) => a.sortOrder - b.sortOrder)}
          />
        ) : query.trim() ? (
          <section className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-600 font-semibold m-0" role="status">
              Tìm thấy {searchResults.length} bài học sinh kế cho “{query.trim()}”
            </p>
            {searchResults.length === 0 ? (
              <div className="empty">Không tìm thấy bài học phù hợp. Hãy thử từ khóa khác như dê, hồng, hồi, cá chép...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {searchResults.map((item) => (
                  <a
                    key={item.id}
                    href={route('livelihood', { domain: item.domain, item: item.id })}
                    className="card-hover group bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col no-underline"
                  >
                    <div className="relative overflow-hidden">
                      <LivelihoodPhoto
                        src={isHeldImage(item.image) ? null : item.image}
                        alt={item.title}
                        className="w-full aspect-[16/10] object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {item.videoUrl && (
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-bold">
                          <i className="fa-solid fa-play mr-1" aria-hidden="true"></i>Video
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <span className="inline-block text-[11px] font-bold text-[#157A4B] mb-1">
                          {livelihoodDomains[item.domain].label}
                        </span>
                        <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0 group-hover:text-[#157A4B] transition">
                          {item.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">{item.summary}</p>
                      </div>
                      <span className="text-xs font-bold text-[#157A4B] inline-flex items-center gap-1 pt-1">
                        Xem chi tiết <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i>
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        ) : (
          <div className="space-y-6">
            {/* Phần 1: Bài tổng quan lĩnh vực */}
            {overview && (
              <section
                aria-labelledby="overview-heading"
                className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="md:col-span-5 relative bg-emerald-50">
                    <LivelihoodPhoto
                      src={isHeldImage(overview.image) ? null : overview.image}
                      alt={overview.title}
                      className="w-full h-full min-h-[210px] object-cover"
                    />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#157A4B]/90 text-white text-xs font-bold backdrop-blur-sm">
                      {activeDomainMeta.emoji} Tổng quan lĩnh vực
                    </span>
                  </div>
                  <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h2
                        id="overview-heading"
                        className="font-display text-xl sm:text-2xl font-black text-slate-800 m-0 leading-snug"
                      >
                        {overview.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed m-0">
                        {overview.summary}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 list-none p-0 m-0">
                        {overview.sections.slice(0, 4).map((sec) => (
                          <li
                            key={sec.title}
                            className="text-xs font-semibold text-[#0F5C38] bg-emerald-50/70 px-3 py-1.5 rounded-xl truncate"
                          >
                            ✓ {sec.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-100">
                      <a
                        href={route('livelihood', { domain: overview.domain, item: overview.id })}
                        className="px-4 py-2 rounded-xl bg-[#157A4B] hover:bg-[#0F5C38] text-white text-xs sm:text-sm font-bold transition inline-flex items-center gap-1.5 no-underline"
                      >
                        <span>Đọc toàn bộ bài tổng quan</span>
                        <i className="fa-solid fa-arrow-right text-[11px]" aria-hidden="true"></i>
                      </a>
                      {overview.sourceTitle && (
                        <span className="text-[11px] text-slate-500 truncate max-w-[260px]">
                          Nguồn: {overview.sourceTitle}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Phần 2: 3 ví dụ minh họa trực quan */}
            <section aria-labelledby="examples-heading" className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="examples-heading"
                  className="font-display text-lg sm:text-xl font-extrabold text-slate-800 m-0 flex items-center gap-2"
                >
                  <i className={`${activeDomainMeta.icon} ${activeDomainMeta.color}`} aria-hidden="true"></i>
                  <span>Ví dụ minh họa trực quan</span>
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {examples.map((item) => {
                  const isSaltwater = item.id === 'aquaculture-babylon-snail';
                  return (
                    <a
                      key={item.id}
                      href={route('livelihood', { domain: item.domain, item: item.id })}
                      className="card-hover group bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col no-underline"
                    >
                      <div className="relative overflow-hidden">
                        <LivelihoodPhoto
                          src={isHeldImage(item.image) ? null : item.image}
                          alt={item.title}
                          className="w-full aspect-[16/10] object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {item.videoUrl && (
                          <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-bold backdrop-blur-sm">
                            <i className="fa-solid fa-circle-play text-emerald-400 mr-1" aria-hidden="true"></i>
                            Video
                          </span>
                        )}
                        {isSaltwater && (
                          <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-amber-500/95 text-white text-[10px] font-bold shadow">
                            Thủy sản nước mặn
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <h3 className="font-display font-extrabold text-slate-800 text-sm sm:text-base m-0 group-hover:text-[#157A4B] transition leading-snug">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed m-0">
                            {item.summary}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-bold text-[#157A4B]">
                          <span>Xem hướng dẫn {item.videoUrl ? '& video' : ''}</span>
                          <i className="fa-solid fa-arrow-right text-[10px]" aria-hidden="true"></i>
                        </div>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
