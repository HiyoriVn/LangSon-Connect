export interface AssistantSource {
  type: 'explore' | 'lesson' | 'dictionary' | 'safety';
  title: string;
  subtitle?: string;
  url: string;
  verified?: boolean;
}

export interface AssistantReply {
  mode: 'd1-retrieval';
  provider: string;
  disclaimer: string;
  reply: string;
  sources: AssistantSource[];
  suggestions: string[];
}

interface ExploreDbRow {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  summary: string;
  meaning: string;
  highlights_json: string;
  area: string;
}

interface LessonDbRow {
  id: string;
  cat: string;
  badge: string;
  name: string;
  description: string;
  steps_json: string;
}

interface DictDbRow {
  id: number;
  language: string;
  term: string;
  meaning: string;
  example: string;
  source: string;
  verified: number;
}

const STOP_WORDS = new Set([
  'la', 'gi', 'o', 'dau', 'cho', 'toi', 'minh', 'hoi', 've', 'cac', 'nhung', 'cua', 'va', 'hay',
  'co', 'khong', 'duoc', 'mot', 'tai', 'den', 'voi', 'trong', 'ngoai', 'khi', 'nao', 'sao', 'nhu',
  'the', 'nao', 'xin', 'vui', 'long', 'gioi', 'thieu', 'lang', 'son', 'xu', 'biet', 'them', 'can',
]);

export function normalizeQuery(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTokens(normalized: string): string[] {
  const parts = normalized.split(' ').filter(t => t.length >= 2);
  const meaningful = parts.filter(t => !STOP_WORDS.has(t));
  return meaningful.length > 0 ? meaningful : parts;
}

function scoreMatch(tokens: string[], normalizedFull: string, fields: string[]): number {
  const haystack = normalizeQuery(fields.join(' '));
  if (!haystack) return 0;
  let score = 0;
  if (normalizedFull.length >= 3 && haystack.includes(normalizedFull)) score += 6;
  for (const token of tokens) {
    if (haystack.includes(token)) score += 2;
  }
  return score;
}

const CATEGORY_LABELS: Record<string, string> = {
  places: 'Du lịch',
  food: 'Ẩm thực',
  costume: 'Trang phục',
  festival: 'Lễ hội',
  history: 'Lịch sử & Văn hóa',
};

const DEFAULT_SUGGESTIONS = [
  'Gợi ý lịch trình khám phá Lạng Sơn 1 ngày',
  'Đặc sản nổi tiếng ở Lạng Sơn có gì?',
  'Hướng dẫn dựng video bằng CapCut',
  'Từ điển tiếng Tày, Nùng, Dao có từ nào?',
  'Lưu ý an toàn khi đi du lịch và dùng mạng',
];

export async function answerFromPublishedD1(
  db: D1Database,
  rawQuestion: string,
  provider = 'd1-retrieval',
): Promise<AssistantReply> {
  const normalized = normalizeQuery(rawQuestion);
  const tokens = extractTokens(normalized);
  const disclaimer =
    'Trợ lý Xứ Lạng hoạt động theo chế độ tra cứu trực tiếp dữ liệu đã công bố trong hệ thống LANGSON CONNECT (chưa kích hoạt AI tạo sinh nhằm đảm bảo an toàn cho học sinh và người dùng nhỏ tuổi).';

  // Fetch ONLY published public records from D1 (never users, pending posts, or admin data)
  const [exploreRes, lessonRes, dictRes] = await Promise.all([
    db
      .prepare(
        `SELECT id, category, title, subtitle, summary, meaning, highlights_json, area
         FROM cms_explore_items WHERE status = 'published'`,
      )
      .all<ExploreDbRow>(),
    db
      .prepare(
        `SELECT id, cat, badge, name, description, steps_json
         FROM cms_lessons WHERE status = 'published'`,
      )
      .all<LessonDbRow>(),
    db
      .prepare(
        `SELECT id, language, term, meaning, example, source, verified
         FROM cms_dictionary WHERE status = 'published'`,
      )
      .all<DictDbRow>(),
  ]);

  const exploreItems = exploreRes.results ?? [];
  const lessons = lessonRes.results ?? [];
  const words = dictRes.results ?? [];

  // 1. Itinerary / trip planning intent
  const asksItinerary = /(lich trinh|goi y chuyen di|di choi|1 ngay|2 ngay|itinerary|tham quan)/.test(normalized);
  if (asksItinerary) {
    const places = exploreItems.filter(i => i.category === 'places').slice(0, 4);
    const foods = exploreItems.filter(i => i.category === 'food').slice(0, 2);
    if (places.length === 0) {
      return {
        mode: 'd1-retrieval',
        provider,
        disclaimer,
        reply: 'Hiện hệ thống chưa có địa điểm nào được công bố để lập gợi ý lịch trình.',
        sources: [],
        suggestions: DEFAULT_SUGGESTIONS,
      };
    }

    const lines: string[] = [
      'Gợi ý lộ trình tham khảo dựa trên các địa điểm và món ăn hiện có trong hệ thống LANGSON CONNECT:',
      '',
    ];
    places.forEach((p, idx) => {
      const slot = idx === 0 ? 'Buổi sáng' : idx === 1 ? 'Cuối sáng' : idx === 2 ? 'Buổi chiều' : 'Chiều muộn';
      const areaNote = p.area ? ` (${p.area})` : '';
      lines.push(`- **${slot}**: ${p.title}${areaNote} — ${p.summary}`);
    });
    if (foods.length > 0) {
      lines.push('');
      lines.push('**Gợi ý thưởng thức ẩm thực địa phương:**');
      foods.forEach(f => lines.push(`- ${f.title}: ${f.summary}`));
    }
    lines.push('');
    lines.push('Lưu ý: Thời gian di chuyển và lịch mở cửa thực tế cần kiểm tra trước khi khởi hành.');

    const sources: AssistantSource[] = [
      ...places.map(p => ({
        type: 'explore' as const,
        title: p.title,
        subtitle: p.area || 'Du lịch',
        url: `#/explore?category=places&item=${encodeURIComponent(p.id)}`,
      })),
      ...foods.map(f => ({
        type: 'explore' as const,
        title: f.title,
        subtitle: 'Ẩm thực',
        url: `#/explore?category=food&item=${encodeURIComponent(f.id)}`,
      })),
    ];

    return {
      mode: 'd1-retrieval',
      provider,
      disclaimer,
      reply: lines.join('\n'),
      sources,
      suggestions: ['Ẩm thực đặc sản Lạng Sơn', 'Lễ hội truyền thống Lạng Sơn', 'Lưu ý an toàn khi đi du lịch'],
    };
  }

  // 2. Safety & emergency handbook intent
  const asksSafety = /(an toan|bi lac|khan cap|lua dao|bao mat|mat khau|thoi tiet|di lai|sos|cam nang)/.test(
    normalized,
  );
  if (asksSafety) {
    const reply = [
      'Dưới đây là các lưu ý an toàn đã được ghi nhận trong phạm vi hiện có của LANGSON CONNECT:',
      '',
      '**1. An toàn số & phòng tránh lừa đảo**',
      '- Không chia sẻ mật khẩu, mã OTP hoặc số điện thoại cá nhân công khai trên diễn đàn.',
      '- Kiểm tra kỹ địa chỉ trang web trước khi đăng nhập, tránh nhấn vào đường dẫn lạ.',
      '',
      '**2. Lưu ý khi đi du lịch & di chuyển**',
      '- Luôn báo lịch trình cho người thân hoặc trưởng đoàn khi tham quan khu vực đồi núi (như Mẫu Sơn, Bắc Sơn).',
      '- Khi cần hỗ trợ khẩn cấp tại Việt Nam, gọi tổng đài quốc gia: **113** (Công an), **114** (Cứu hỏa – Cứu nạn), **115** (Cấp cứu).',
      '- Hệ thống chưa tích hợp dữ liệu thời tiết thời gian thực và danh bạ hỗ trợ riêng từng xã/huyện; vui lòng kiểm tra nguồn khí tượng chính thức trước chuyến đi.',
    ].join('\n');

    return {
      mode: 'd1-retrieval',
      provider,
      disclaimer,
      reply,
      sources: [
        {
          type: 'safety',
          title: 'Chuyên mục An toàn số',
          subtitle: 'Kỹ năng số · LANGSON CONNECT',
          url: '#/digital?section=safety',
        },
      ],
      suggestions: DEFAULT_SUGGESTIONS.slice(0, 3),
    };
  }

  // 3. Dictionary / Ethnic languages intent (do not hijack costume/festival/explore questions containing "dân tộc")
  const asksExploreCulture = /(trang phuc|ao cham|le hoi|van hoa|di san|am thuc|mon an|dia diem)/.test(normalized);
  const asksDict =
    !asksExploreCulture &&
    /(tieng tay|tieng nung|tieng dao|tu dien|dan toc|flashcard|nghia la|dich sang)/.test(normalized);
  const langFilter = normalized.includes('tay')
    ? 'Tày'
    : normalized.includes('nung')
      ? 'Nùng'
      : normalized.includes('dao')
        ? 'Dao'
        : null;

  const DICT_FILLER = new Set([
    'tieng', 'tay', 'nung', 'dao', 'tu', 'dien', 'dich', 'sang', 'nghia', 'dan', 'toc', 'flashcard', 'goi',
  ]);
  const dictTokens = tokens.filter(t => !DICT_FILLER.has(t));

  const dictMatches =
    dictTokens.length > 0
      ? words
          .filter(w => !langFilter || w.language === langFilter)
          .map(w => ({
            item: w,
            score: scoreMatch(dictTokens, dictTokens.join(' '), [w.term, w.meaning, w.example]),
          }))
          .filter(m => m.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
      : [];

  if (asksDict) {
    if (dictMatches.length > 0) {
      const lines = [
        `Tìm thấy ${dictMatches.length} mục từ phù hợp trong từ điển đã công bố:`,
        '',
        ...dictMatches.map(({ item }) => {
          const ver = item.verified === 1 ? 'Đã kiểm chứng' : 'Đang chờ nhóm kiểm chứng';
          return `- **[Tiếng ${item.language}] ${item.term}**: ${item.meaning}${item.example ? ` — Ví dụ: ${item.example}` : ''} _(${ver})_`;
        }),
      ];
      return {
        mode: 'd1-retrieval',
        provider,
        disclaimer,
        reply: lines.join('\n'),
        sources: dictMatches.map(({ item }) => ({
          type: 'dictionary' as const,
          title: `${item.term} (${item.language})`,
          subtitle: item.meaning,
          url: `#/library?language=${encodeURIComponent(item.language)}&item=${item.id}`,
          verified: item.verified === 1,
        })),
        suggestions: ['Ôn tập từ vựng bằng Flashcard', 'Hội thoại Việt–Anh cho khách du lịch', 'Trang phục dân tộc Tày, Nùng, Dao'],
      };
    }

    const sampleWords = words.filter(w => !langFilter || w.language === langFilter).slice(0, 4);
    const isBrowseOnly = dictTokens.length === 0;
    const lines = [
      isBrowseOnly
        ? `Một số mục từ${langFilter ? ` tiếng ${langFilter}` : ' Tày, Nùng, Dao'} hiện có trong từ điển đã công bố:`
        : 'Không tìm thấy từ khớp chính xác trong từ điển Tày, Nùng, Dao hiện có. Trợ lý không tự tạo bản dịch tiếng dân tộc ngoài dữ liệu đã cung cấp.',
    ];
    if (sampleWords.length > 0) {
      if (!isBrowseOnly) lines.push('', 'Một số mục từ hiện có để bạn tham khảo:');
      else lines.push('');
      sampleWords.forEach(w => lines.push(`- **[Tiếng ${w.language}] ${w.term}**: ${w.meaning}`));
    }
    return {
      mode: 'd1-retrieval',
      provider,
      disclaimer,
      reply: lines.join('\n'),
      sources: sampleWords.map(item => ({
        type: 'dictionary' as const,
        title: `${item.term} (${item.language})`,
        subtitle: item.meaning,
        url: `#/library?language=${encodeURIComponent(item.language)}&item=${item.id}`,
        verified: item.verified === 1,
      })),
      suggestions: DEFAULT_SUGGESTIONS.slice(0, 3),
    };
  }

  // 4. General ranked retrieval across Explore + Lessons + Dictionary
  const categoryHint =
    /(mon an|am thuc|an gi|dac san|pho|banh|vit|khau nhuc|na chi lang)/.test(normalized)
      ? 'food'
      : /(trang phuc|ao cham|mac gi)/.test(normalized)
        ? 'costume'
        : /(le hoi|hoi xuan|long tong|na nhem|ky cung)/.test(normalized)
          ? 'festival'
          : /(lich su|van hoa|di san|bac son|chi lang|then)/.test(normalized)
            ? 'history'
            : /(du lich|dia diem|dia danh|di dau|mau son|tam thanh|dang mo|huu nghi)/.test(normalized)
              ? 'places'
              : null;

  const exploreMatches = exploreItems
    .map(item => {
      let score = scoreMatch(tokens, normalized, [
        item.title,
        item.subtitle,
        item.summary,
        item.meaning,
        item.area,
        item.highlights_json,
      ]);
      if (categoryHint && item.category === categoryHint) score += 3;
      return { item, score };
    })
    .filter(m => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const lessonMatches = lessons
    .map(item => ({
      item,
      score: scoreMatch(tokens, normalized, [item.name, item.description, item.badge, item.cat, item.steps_json]),
    }))
    .filter(m => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const sources: AssistantSource[] = [];
  const sections: string[] = [];

  if (exploreMatches.length > 0) {
    sections.push('**Thông tin Khám phá Lạng Sơn phù hợp:**');
    for (const { item } of exploreMatches) {
      const areaNote = item.area ? ` (${item.area})` : '';
      sections.push(`- **${item.title}**${areaNote}: ${item.summary}`);
      sources.push({
        type: 'explore',
        title: item.title,
        subtitle: CATEGORY_LABELS[item.category] ?? item.category,
        url: `#/explore?category=${encodeURIComponent(item.category)}&item=${encodeURIComponent(item.id)}`,
      });
    }
  }

  if (lessonMatches.length > 0) {
    if (sections.length > 0) sections.push('');
    sections.push('**Bài học Kỹ năng số liên quan:**');
    for (const { item } of lessonMatches) {
      sections.push(`- **${item.name}**: ${item.description}`);
      sources.push({
        type: 'lesson',
        title: item.name,
        subtitle: item.badge || 'Kỹ năng số',
        url: `#/digital?item=${encodeURIComponent(item.id)}`,
      });
    }
  }

  if (dictMatches.length > 0 && sources.length < 5) {
    if (sections.length > 0) sections.push('');
    sections.push('**Mục từ Tày, Nùng, Dao liên quan:**');
    for (const { item } of dictMatches.slice(0, 2)) {
      sections.push(`- **[Tiếng ${item.language}] ${item.term}**: ${item.meaning}`);
      sources.push({
        type: 'dictionary',
        title: `${item.term} (${item.language})`,
        subtitle: item.meaning,
        url: `#/library?language=${encodeURIComponent(item.language)}&item=${item.id}`,
        verified: item.verified === 1,
      });
    }
  }

  if (sources.length === 0) {
    return {
      mode: 'd1-retrieval',
      provider,
      disclaimer,
      reply:
        'Chưa tìm thấy thông tin phù hợp với câu hỏi của bạn trong dữ liệu đã công bố của LANGSON CONNECT. Để đảm bảo độ chính xác, trợ lý không tự suy đoán nội dung ngoài hệ thống. Bạn hãy thử hỏi về địa danh (Mẫu Sơn, Tam Thanh, Bắc Sơn…), ẩm thực (phở chua, khâu nhục…), bài học (Canva, CapCut, YouTube…) hoặc từ điển Tày, Nùng, Dao.',
      sources: [],
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  return {
    mode: 'd1-retrieval',
    provider,
    disclaimer,
    reply: sections.join('\n'),
    sources,
    suggestions: DEFAULT_SUGGESTIONS.slice(0, 3),
  };
}
