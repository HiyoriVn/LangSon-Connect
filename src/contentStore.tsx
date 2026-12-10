import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  categories,
  dictionary as staticDictionary,
  explore as staticExplore,
  guides as staticGuides,
  languages,
  livelihood as staticLivelihood,
  livelihoodDomains,
  phrases as staticPhrases,
  route,
  security,
  writingLesson,
} from './content';
import type { Category, LivelihoodDomain } from './content';

export interface ExploreRecord {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  meaning: string;
  highlights: string[];
  image: string | null;
  gallery?: string[];
  source?: string;
  area?: string;
  verificationStatus?: 'pending_verification' | 'verified';
  verifiedSource?: string;
}

export type ExploreByCategory = Record<Category, ExploreRecord[]>;

export interface LessonStep {
  title: string;
  detail: string;
  image?: string;
  images?: string[];
  mockupItems?: string[];
}

export interface LessonQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonRecord {
  id: string;
  cat: string;
  icon: string;
  badge: string;
  name: string;
  desc: string;
  steps: LessonStep[];
  objectives?: string[];
  practice?: string;
  safetyNote?: string;
  source?: string;
  quiz?: LessonQuizQuestion[];
}

export interface LivelihoodSection {
  title: string;
  points: string[];
}

export interface LivelihoodRecord {
  id: string;
  domain: LivelihoodDomain;
  isOverview: boolean;
  sortOrder: number;
  title: string;
  subtitle: string;
  summary: string;
  image: string | null;
  videoUrl: string | null;
  videoPoster: string | null;
  sections: LivelihoodSection[];
  safetyNote: string;
  sourceTitle: string;
  sourceUrl: string;
  verificationStatus: 'pending_verification' | 'verified';
  verificationNote?: string;
}

export interface PhraseItem {
  id: string;
  q_vi: string;
  q_en: string;
  q_zh: string;
  q_pinyin?: string;
  a_vi: string;
  a_en: string;
  a_zh: string;
  a_pinyin?: string;
}

export interface PhraseGroup {
  id: string;
  cat: string;
  items: PhraseItem[];
}

export interface DictionaryRecord {
  id: number;
  language: (typeof languages)[number];
  term: string;
  meaning: string;
  example: string;
  source: string;
  verified?: boolean;
}

export interface SearchEntry {
  title: string;
  description: string;
  label: string;
  url: string;
  keywords: string;
}

export type ContentSource = 'loading' | 'api' | 'fallback';

interface ContentContextValue {
  source: ContentSource;
  explore: ExploreByCategory;
  guides: LessonRecord[];
  dictionary: DictionaryRecord[];
  livelihood: LivelihoodRecord[];
  phrases: PhraseGroup[];
  areas: Record<string, string>;
  searchIndex: SearchEntry[];
  refreshContent: () => Promise<void>;
}

const DEFAULT_AREAS: Record<string, string> = {
  'mau-son': 'Lộc Bình',
  'tam-thanh': 'TP. Lạng Sơn',
  'thanh-nha-mac': 'TP. Lạng Sơn',
  'bac-son': 'Bắc Sơn',
  'chi-lang': 'Chi Lăng',
  'ky-cung-ky-lua': 'TP. Lạng Sơn',
  'dang-mo': 'Bình Gia',
  'huu-nghi': 'Cửa khẩu Hữu Nghị',
};

const EMPTY_EXPLORE: ExploreByCategory = {
  places: [],
  food: [],
  costume: [],
  festival: [],
  history: [],
};

const STATIC_LESSON_EXTRAS = new Map<string, { safetyNote?: string; source?: string }>(
  (staticGuides as unknown as LessonRecord[]).map(g => [
    g.id,
    { safetyNote: g.safetyNote, source: g.source },
  ]),
);

function staticExploreCopy(): ExploreByCategory {
  const mapList = (list: typeof staticExplore.places, withDefaultArea = false): ExploreRecord[] =>
    list.map(i => {
      const rec = i as unknown as ExploreRecord;
      return {
        ...rec,
        highlights: Array.isArray(rec.highlights) ? [...rec.highlights] : [],
        gallery: Array.isArray(rec.gallery) ? [...rec.gallery] : rec.image ? [rec.image] : [],
        source: rec.source ?? '',
        area: rec.area || (withDefaultArea ? DEFAULT_AREAS[rec.id] ?? '' : ''),
      };
    });
  return {
    places: mapList(staticExplore.places, true),
    food: mapList(staticExplore.food as unknown as typeof staticExplore.places),
    costume: mapList(staticExplore.costume as unknown as typeof staticExplore.places),
    festival: mapList(staticExplore.festival as unknown as typeof staticExplore.places),
    history: mapList(staticExplore.history as unknown as typeof staticExplore.places),
  };
}

function staticGuidesCopy(): LessonRecord[] {
  return (staticGuides as unknown as LessonRecord[]).map(g => ({
    ...g,
    steps: g.steps.map(s => ({ ...s })),
  }));
}

function staticDictionaryCopy(): DictionaryRecord[] {
  return staticDictionary.map(w => ({
    id: w.id,
    language: w.language as (typeof languages)[number],
    term: w.term,
    meaning: w.meaning,
    example: w.example,
    source: w.source,
    verified: false,
  }));
}

function staticLivelihoodCopy(): LivelihoodRecord[] {
  return (staticLivelihood as unknown as LivelihoodRecord[]).map(item => ({
    ...item,
    sections: item.sections.map(s => ({ title: s.title, points: [...s.points] })),
  }));
}

function staticPhrasesCopy(): PhraseGroup[] {
  return (staticPhrases as unknown as PhraseGroup[]).map(g => ({
    ...g,
    items: g.items.map(item => ({ ...item })),
  }));
}

function buildSearchIndex(
  exploreData: ExploreByCategory,
  lessonsData: LessonRecord[],
  dictionaryData: DictionaryRecord[],
  livelihoodData: LivelihoodRecord[],
  phrasesData: PhraseGroup[],
): SearchEntry[] {
  return [
    ...[...lessonsData, writingLesson].map(item => ({
      title: item.name,
      description: item.desc,
      label: 'Học tập công nghệ số',
      url: route('digital', { item: item.id }),
      keywords: item.steps.map(step => step.title).join(' '),
    })),
    ...livelihoodData.map(item => ({
      title: item.title,
      description: item.summary,
      label: livelihoodDomains[item.domain]?.label ?? 'Học tập sinh kế',
      url: route('livelihood', { domain: item.domain, item: item.id }),
      keywords: [item.subtitle, ...item.sections.map(s => `${s.title} ${s.points.join(' ')}`)].join(' '),
    })),
    ...security.map((item, index) => ({
      title: item.title,
      description: item.points[0],
      label: 'An toàn số',
      url: route('digital', { section: 'safety', item: String(index) }),
      keywords: item.points.join(' '),
    })),
    ...(Object.entries(exploreData) as [Category, ExploreRecord[]][]).flatMap(([category, items]) =>
      items.map(item => ({
        title: item.title,
        description: item.summary,
        label: categories[category],
        url: route('explore', { category, item: item.id }),
        keywords: [item.subtitle, item.area ?? ''].join(' ').trim(),
      })),
    ),
    ...dictionaryData.map(word => ({
      title: word.term,
      description: word.meaning,
      label: 'Tiếng ' + word.language,
      url: route('library', { language: word.language, item: String(word.id) }),
      keywords: word.example,
    })),
    ...phrasesData.map((group, index) => ({
      title: group.cat,
      description: group.items[0]?.q_vi ?? '',
      label: 'Hội thoại Việt – Anh – Trung',
      url: route('library', { mode: 'phrases', item: String(index) }),
      keywords: group.items.map(item => Object.values(item).join(' ')).join(' '),
    })),
  ];
}

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<ContentSource>('loading');
  const [exploreData, setExploreData] = useState<ExploreByCategory>(EMPTY_EXPLORE);
  const [guidesData, setGuidesData] = useState<LessonRecord[]>([]);
  const [dictionaryData, setDictionaryData] = useState<DictionaryRecord[]>([]);
  const [livelihoodData, setLivelihoodData] = useState<LivelihoodRecord[]>(staticLivelihoodCopy);
  const [phrasesData, setPhrasesData] = useState<PhraseGroup[]>(staticPhrasesCopy);
  const [areasMap, setAreasMap] = useState<Record<string, string>>({});

  const refreshContent = useCallback(async () => {
    try {
      const res = await fetch('/api/content', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const contentType = res.headers.get('Content-Type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Backend content API unavailable');
      }
      const data = (await res.json()) as {
        ok?: boolean;
        explore?: Array<ExploreRecord & { category: Category }>;
        lessons?: LessonRecord[];
        dictionary?: DictionaryRecord[];
        livelihood?: LivelihoodRecord[];
        phrases?: PhraseGroup[];
      };

      if (
        !data?.ok ||
        !Array.isArray(data.explore) ||
        !Array.isArray(data.lessons) ||
        !Array.isArray(data.dictionary)
      ) {
        throw new Error('Invalid content payload');
      }

      const grouped: ExploreByCategory = {
        places: [],
        food: [],
        costume: [],
        festival: [],
        history: [],
      };
      const nextAreas: Record<string, string> = {};

      for (const item of data.explore) {
        if (Object.hasOwn(grouped, item.category)) {
          grouped[item.category].push({
            id: item.id,
            title: item.title,
            subtitle: item.subtitle ?? '',
            summary: item.summary ?? '',
            meaning: item.meaning ?? '',
            highlights: Array.isArray(item.highlights) ? item.highlights : [],
            image: item.image ?? null,
            gallery: Array.isArray(item.gallery) && item.gallery.length > 0 ? item.gallery : item.image ? [item.image] : [],
            source: item.source ?? '',
            area: item.area ?? '',
            verificationStatus: item.verificationStatus === 'verified' ? 'verified' : 'pending_verification',
            verifiedSource: item.verifiedSource ?? '',
          });
          if (item.area) nextAreas[item.id] = item.area;
        }
      }

      const nextLessons: LessonRecord[] = data.lessons.map(lesson => {
        const extras = STATIC_LESSON_EXTRAS.get(lesson.id);
        return {
          id: lesson.id,
          cat: lesson.cat,
          icon: lesson.icon || '📘',
          badge: lesson.badge || '',
          name: lesson.name,
          desc: lesson.desc || '',
          steps: Array.isArray(lesson.steps) ? lesson.steps : [],
          objectives: Array.isArray(lesson.objectives) ? lesson.objectives : [],
          practice: typeof lesson.practice === 'string' ? lesson.practice : '',
          safetyNote: lesson.safetyNote ?? extras?.safetyNote ?? '',
          source: lesson.source ?? extras?.source ?? '',
          quiz: Array.isArray(lesson.quiz) ? lesson.quiz : [],
        };
      });

      const nextDictionary: DictionaryRecord[] = data.dictionary
        .filter(word => (languages as readonly string[]).includes(word.language))
        .map(word => ({
          id: Number(word.id),
          language: word.language,
          term: word.term,
          meaning: word.meaning,
          example: word.example ?? '',
          source: word.source ?? '',
          verified: Boolean(word.verified),
        }));

      const nextLivelihood: LivelihoodRecord[] =
        Array.isArray(data.livelihood)
          ? data.livelihood.map(item => ({
              id: item.id,
              domain: (Object.hasOwn(livelihoodDomains, item.domain) ? item.domain : 'livestock') as LivelihoodDomain,
              isOverview: Boolean(item.isOverview),
              sortOrder: Number(item.sortOrder ?? 0),
              title: item.title,
              subtitle: item.subtitle ?? '',
              summary: item.summary ?? '',
              image: item.image ?? null,
              videoUrl: item.videoUrl ?? null,
              videoPoster: item.videoPoster ?? null,
              sections: Array.isArray(item.sections) ? item.sections : [],
              safetyNote: item.safetyNote ?? '',
              sourceTitle: item.sourceTitle ?? '',
              sourceUrl: item.sourceUrl ?? '',
              verificationStatus: item.verificationStatus === 'verified' ? 'verified' : 'pending_verification',
              verificationNote: item.verificationNote ?? '',
            }))
          : staticLivelihoodCopy();

      const nextPhrases: PhraseGroup[] =
        Array.isArray(data.phrases) && data.phrases.length > 0
          ? data.phrases
          : staticPhrasesCopy();

      setExploreData(grouped);
      setGuidesData(nextLessons);
      setDictionaryData(nextDictionary);
      setLivelihoodData(nextLivelihood);
      setPhrasesData(nextPhrases);
      setAreasMap(nextAreas);
      setSource('api');
    } catch {
      // Only fall back to static JSON when backend API is unreachable
      setExploreData(staticExploreCopy());
      setGuidesData(staticGuidesCopy());
      setDictionaryData(staticDictionaryCopy());
      setLivelihoodData(staticLivelihoodCopy());
      setPhrasesData(staticPhrasesCopy());
      setAreasMap(DEFAULT_AREAS);
      setSource('fallback');
    }
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  const searchIndex = useMemo(
    () => buildSearchIndex(exploreData, guidesData, dictionaryData, livelihoodData, phrasesData),
    [exploreData, guidesData, dictionaryData, livelihoodData, phrasesData],
  );

  return (
    <ContentContext.Provider
      value={{
        source,
        explore: exploreData,
        guides: guidesData,
        dictionary: dictionaryData,
        livelihood: livelihoodData,
        phrases: phrasesData,
        areas: areasMap,
        searchIndex,
        refreshContent,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
}
