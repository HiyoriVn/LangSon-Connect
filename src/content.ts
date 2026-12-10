import guides from './data/guides.json';
import explore from './data/explore.json';
import dictionary from './data/dictionary.json';
import security from './data/security.json';
import phrases from './data/phrases.json';
import livelihood from './data/livelihood.json';

export const sections = {
  home: { label: 'Trang chủ', icon: '⌂' },
  digital: { label: 'Học tập công nghệ số', icon: '💻', description: 'Học sử dụng đa dạng ứng dụng công nghệ số, AI và bảo mật an toàn mạng.' },
  livelihood: { label: 'Học tập và sinh kế', icon: '🌱', description: 'Kiến thức chăn nuôi, trồng trọt, lâm nghiệp và nuôi trồng thủy sản gắn với thực tiễn Xứ Lạng.' },
  explore: { label: 'Tri thức văn hóa Xứ Lạng', icon: '📍', description: 'Tìm địa điểm, món ăn, trang phục, lễ hội và những câu chuyện văn hóa Xứ Lạng.' },
  community: { label: 'Học tập cộng đồng và An toàn số', icon: '👥', description: 'Diễn đàn cộng đồng, Trợ lý AI Xứ Lạng, kết bạn, nhắn tin riêng, đánh giá địa điểm và an toàn số.' },
  library: { label: 'Ngôn ngữ và kết nối', icon: '📖', description: 'Từ điển Tày – Nùng – Dao, dịch thuật đa ngôn ngữ và nhiều hội thoại giao lưu Việt – Anh – Trung.' },
  games: { label: 'Khám phá và trải nghiệm', icon: '🎮', description: 'Ôn từ bằng thẻ lật Flashcard và thử tài nhận diện văn hóa Xứ Lạng.' },
  account: { label: 'Tài khoản', icon: '👤' },
  friends: { label: 'Học tập cộng đồng và An toàn số', icon: '🤝' },
  messages: { label: 'Học tập cộng đồng và An toàn số', icon: '💬' },
  admin: { label: 'Quản trị', icon: '🛡️' },
  search: { label: 'Kết quả tìm kiếm', icon: '⌕' },
} as const;

export const categories = {
  places: 'Du lịch', food: 'Ẩm thực', costume: 'Trang phục', festival: 'Lễ hội', history: 'Lịch sử, văn hóa',
} as const;

export const guideCategories = {
  video: 'Dựng phim & thiết kế', ai: 'Làm chủ AI', social: 'Mạng xã hội', safety: 'An toàn số',
} as const;

export const livelihoodDomains = {
  livestock: {
    label: 'Chăn nuôi và thú y',
    shortLabel: 'Chăn nuôi',
    icon: 'fa-solid fa-cow',
    emoji: '🐐',
    color: 'text-amber-700',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    desc: 'An toàn sinh học chuồng trại cùng kỹ thuật nuôi dê, nuôi lợn và nuôi thỏ.',
  },
  crops: {
    label: 'Trồng trọt và bảo vệ thực vật',
    shortLabel: 'Trồng trọt',
    icon: 'fa-solid fa-seedling',
    emoji: '🍊',
    color: 'text-emerald-700',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    desc: 'Quy trình canh tác bền vững với nhiều đặc sản Xứ Lạng như Hồng Bảo Lâm, Quýt Bắc Sơn và Na Chi Lăng.',
  },
  forestry: {
    label: 'Phát triển lâm nghiệp',
    shortLabel: 'Lâm nghiệp',
    icon: 'fa-solid fa-tree',
    emoji: '🌲',
    color: 'text-teal-700',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    desc: 'Kinh tế rừng bền vững và kỹ thuật trồng, bảo vệ cây hồi, cây thông, cây quế.',
  },
  aquaculture: {
    label: 'Nuôi trồng thủy sản',
    shortLabel: 'Thủy sản',
    icon: 'fa-solid fa-fish-fins',
    emoji: '🐟',
    color: 'text-sky-700',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    desc: 'Cải tạo ao, quản lý nguồn nước cùng kỹ thuật nuôi cá chép, cá trắm và tìm hiểu mô hình ốc hương nước mặn.',
  },
} as const;

export type Category = keyof typeof categories;
export type LivelihoodDomain = keyof typeof livelihoodDomains;
export type Page = keyof typeof sections;
export type Guide = (typeof guides)[number];
export type ExploreItem = (typeof explore)[Category][number];
export const languages = ['Tày', 'Nùng', 'Dao'] as const;
export { guides, explore, dictionary, security, phrases, livelihood };

export const normalize = (value: string) => value
  .toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').trim();

export function matches(query: string, ...fields: string[]) {
  const content = normalize(fields.join(' '));
  return normalize(query).split(/\s+/).every(word => content.includes(word));
}

export function route(page: Page, params: Record<string, string> = {}) {
  const query = new URLSearchParams(params).toString();
  return page === 'home' ? '#/' : '#/' + page + (query ? '?' + query : '');
}

export function readRoute() {
  const [path, query] = window.location.hash.replace(/^#\/?/, '').split('?');
  const page = Object.hasOwn(sections, path) ? path as Page : 'home';
  return { page, params: new URLSearchParams(query) };
}

export const writingLesson = {
  id: 'viet-bai-gioi-thieu',
  name: 'Viết bài giới thiệu Xứ Lạng',
  desc: 'Viết một bài ngắn về địa danh, văn hóa hoặc ẩm thực và chia sẻ đúng cách.',
  steps: [
    { title: 'Chọn chủ đề và đối tượng đọc', detail: 'Chọn một địa điểm, món ăn hoặc nét văn hóa. Xác định khách du lịch cần biết gì trước khi đến hoặc trải nghiệm.' },
    { title: 'Kiểm tra thông tin và nguồn ảnh', detail: 'Đối chiếu tên, vị trí và chi tiết với nguồn của địa phương. Chọn ảnh bạn tự chụp hoặc được phép sử dụng, rồi ghi nguồn.' },
    { title: 'Viết và soát lại trước khi đăng', detail: 'Mở bài bằng tên chủ đề, mô tả hai điểm nổi bật và kết bằng một gợi ý trải nghiệm. Đọc lại để kiểm tra chính tả, quyền sử dụng ảnh và thông tin cá nhân.' },
  ],
};

export const searchIndex = [
  ...[...guides, writingLesson].map(item => ({
    title: item.name, description: item.desc, label: 'Học tập công nghệ số',
    url: route('digital', { item: item.id }), keywords: item.steps.map(step => step.title).join(' '),
  })),
  ...livelihood.map(item => ({
    title: item.title, description: item.summary, label: livelihoodDomains[item.domain as LivelihoodDomain]?.label ?? 'Học tập và sinh kế',
    url: route('livelihood', { domain: item.domain, item: item.id }),
    keywords: [item.subtitle, ...item.sections.map(s => s.title)].join(' '),
  })),
  ...security.map((item, index) => ({
    title: item.title, description: item.points[0], label: 'An toàn số',
    url: route('digital', { section: 'safety', item: String(index) }), keywords: item.points.join(' '),
  })),
  ...(Object.entries(explore) as [Category, ExploreItem[]][]).flatMap(([category, items]) =>
    items.map(item => ({
      title: item.title, description: item.summary, label: categories[category],
      url: route('explore', { category, item: item.id }), keywords: item.subtitle,
    }))),
  ...dictionary.map(word => ({
    title: word.term, description: word.meaning, label: 'Tiếng ' + word.language,
    url: route('library', { language: word.language, item: String(word.id) }), keywords: word.example,
  })),
  ...phrases.map((group, index) => ({
    title: group.cat, description: group.items[0].q_vi, label: 'Hội thoại Việt – Anh – Trung',
    url: route('library', { mode: 'phrases', item: String(index) }),
    keywords: group.items.map(item => Object.values(item).join(' ')).join(' '),
  })),
];
