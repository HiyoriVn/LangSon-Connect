import guides from './data/guides.json';
import explore from './data/explore.json';
import dictionary from './data/dictionary.json';
import security from './data/security.json';
import phrases from './data/phrases.json';

export const sections = {
  home: { label: 'Học tập', icon: '⌂' },
  digital: { label: 'Kỹ năng số', icon: '💻', description: 'Học chỉnh sửa ảnh, dựng video và chia sẻ câu chuyện về Xứ Lạng.' },
  explore: { label: 'Khám phá Lạng Sơn', icon: '📍', description: 'Tìm địa điểm, món ăn và những câu chuyện văn hóa Xứ Lạng.' },
  library: { label: 'Thư viện số', icon: '📖', description: 'Tra từ Tày, Nùng, Dao và luyện hội thoại Việt–Anh khi đi du lịch.' },
  games: { label: 'Tiện ích', icon: '🎮', description: 'Ôn từ bằng thẻ lật và thử tài nhận diện Xứ Lạng qua ảnh.' },
  community: { label: 'Trợ lý AI & Cộng đồng', icon: '👥', description: 'Diễn đàn chia sẻ, bình luận, đánh giá và cập nhật trợ lý AI.' },
  account: { label: 'Tài khoản', icon: '👤' },
  friends: { label: 'Bạn bè', icon: '🤝' },
  messages: { label: 'Tin nhắn', icon: '💬' },
  admin: { label: 'Quản trị', icon: '🛡️' },
  search: { label: 'Kết quả tìm kiếm', icon: '⌕' },
} as const;

export const categories = {
  places: 'Du lịch', food: 'Ẩm thực', costume: 'Trang phục', festival: 'Lễ hội', history: 'Lịch sử, văn hóa',
} as const;

export const guideCategories = {
  video: 'Dựng phim & thiết kế', ai: 'Làm chủ AI', social: 'Mạng xã hội', safety: 'An toàn số',
} as const;

export type Category = keyof typeof categories;
export type Page = keyof typeof sections;
export type Guide = (typeof guides)[number];
export type ExploreItem = (typeof explore)[Category][number];
export const languages = ['Tày', 'Nùng', 'Dao'] as const;
export { guides, explore, dictionary, security, phrases };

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
    title: item.name, description: item.desc, label: 'Kỹ năng số',
    url: route('digital', { item: item.id }), keywords: item.steps.map(step => step.title).join(' '),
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
    title: group.cat, description: group.items[0].q_vi, label: 'Hội thoại Việt–Anh',
    url: route('library', { mode: 'phrases', item: String(index) }),
    keywords: group.items.map(item => Object.values(item).join(' ')).join(' '),
  })),
];
