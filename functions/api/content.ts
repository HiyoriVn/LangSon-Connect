import { isHeldImage, publicLessonStep } from '../../src/publication';
import { json, requireDb } from '../_lib/http';
import type { Env } from '../_lib/types';

interface LivelihoodDbRow {
  id: string;
  domain: string;
  is_overview: number;
  sort_order: number;
  title: string;
  subtitle: string;
  summary: string;
  image: string | null;
  video_url: string | null;
  video_poster: string | null;
  sections_json: string;
  safety_note: string;
  source_title: string;
  source_url: string;
  verification_status: string;
}

interface PhraseDbRow {
  id: string;
  topic_id: string;
  topic_title: string;
  sort_order: number;
  q_vi: string;
  q_en: string;
  q_zh: string;
  q_pinyin: string;
  a_vi: string;
  a_en: string;
  a_zh: string;
  a_pinyin: string;
}

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const [exploreRows, lessonRows, dictRows] = await Promise.all([
    db
      .prepare(
        `SELECT id, category, title, subtitle, summary, meaning, highlights_json, image, gallery_json, source, area, verification_status, verified_source
         FROM cms_explore_items
         WHERE status = 'published'
         ORDER BY created_at ASC`,
      )
      .all<{
        id: string;
        category: string;
        title: string;
        subtitle: string;
        summary: string;
        meaning: string;
        highlights_json: string;
        image: string | null;
        gallery_json: string;
        source: string;
        area: string;
        verification_status: string;
        verified_source: string;
      }>(),
    db
      .prepare(
        `SELECT id, cat, icon, badge, name, description, steps_json, objectives_json, practice, quiz_json
         FROM cms_lessons
         WHERE status = 'published'
         ORDER BY created_at ASC`,
      )
      .all<{
        id: string;
        cat: string;
        icon: string;
        badge: string;
        name: string;
        description: string;
        steps_json: string;
        objectives_json: string;
        practice: string;
        quiz_json: string;
      }>(),
    db
      .prepare(
        `SELECT id, language, term, meaning, example, source, verified
         FROM cms_dictionary
         WHERE status = 'published'
         ORDER BY id ASC`,
      )
      .all<{
        id: number;
        language: string;
        term: string;
        meaning: string;
        example: string;
        source: string;
        verified: number;
      }>(),
  ]);

  let livelihoodResults: LivelihoodDbRow[] = [];
  let phraseResults: PhraseDbRow[] = [];

  try {
    const [livRes, phrRes] = await Promise.all([
      db
        .prepare(
          `SELECT id, domain, is_overview, sort_order, title, subtitle, summary, image, video_url, video_poster,
                  sections_json, safety_note, source_title, source_url, verification_status
           FROM cms_livelihood
           WHERE status = 'published'
           ORDER BY domain ASC, sort_order ASC, created_at ASC`,
        )
        .all<LivelihoodDbRow>(),
      db
        .prepare(
          `SELECT id, topic_id, topic_title, sort_order, q_vi, q_en, q_zh, q_pinyin, a_vi, a_en, a_zh, a_pinyin
           FROM cms_phrases
           WHERE status = 'published'
           ORDER BY sort_order ASC, created_at ASC`,
        )
        .all<PhraseDbRow>(),
    ]);
    livelihoodResults = livRes.results ?? [];
    phraseResults = phrRes.results ?? [];
  } catch {
    // Backward compatibility when migration 0015 has not been applied yet
  }

  // Group phrases by topic_id preserving sort_order
  const phraseGroupMap = new Map<
    string,
    {
      id: string;
      cat: string;
      items: Array<{
        id: string;
        q_vi: string;
        q_en: string;
        q_zh: string;
        q_pinyin: string;
        a_vi: string;
        a_en: string;
        a_zh: string;
        a_pinyin: string;
      }>;
    }
  >();
  for (const row of phraseResults) {
    let grp = phraseGroupMap.get(row.topic_id);
    if (!grp) {
      grp = { id: row.topic_id, cat: row.topic_title, items: [] };
      phraseGroupMap.set(row.topic_id, grp);
    }
    grp.items.push({
      id: row.id,
      q_vi: row.q_vi,
      q_en: row.q_en,
      q_zh: row.q_zh,
      q_pinyin: row.q_pinyin ?? '',
      a_vi: row.a_vi,
      a_en: row.a_en,
      a_zh: row.a_zh,
      a_pinyin: row.a_pinyin ?? '',
    });
  }

  return json({
    ok: true,
    explore: (exploreRows.results ?? []).map(item => {
      const gallery = safeParseArray(item.gallery_json).filter((x): x is string => typeof x === 'string');
      return {
        id: item.id,
        category: item.category,
        title: item.title,
        subtitle: item.subtitle,
        summary: item.summary,
        meaning: item.meaning,
        highlights: safeParseArray(item.highlights_json),
        image: item.image,
        gallery: gallery.length > 0 ? gallery : item.image ? [item.image] : [],
        source: item.source ?? '',
        area: item.area,
        verificationStatus: item.verification_status === 'verified' ? 'verified' : 'pending_verification',
        verifiedSource: item.verified_source ?? '',
      };
    }),
    lessons: (lessonRows.results ?? []).map(lesson => ({
      id: lesson.id,
      cat: lesson.cat,
      icon: lesson.icon,
      badge: lesson.badge,
      name: lesson.name,
      desc: lesson.description,
      steps: safeParseArray(lesson.steps_json).map(publicLessonStep),
      objectives: safeParseArray(lesson.objectives_json).filter((x): x is string => typeof x === 'string'),
      practice: lesson.practice ?? '',
      quiz: safeParseArray(lesson.quiz_json),
    })),
    dictionary: (dictRows.results ?? []).map(word => ({
      ...word,
      verified: word.verified === 1,
    })),
    livelihood: livelihoodResults.map(item => ({
      id: item.id,
      domain: item.domain,
      isOverview: item.is_overview === 1,
      sortOrder: item.sort_order,
      title: item.title,
      subtitle: item.subtitle ?? '',
      summary: item.summary ?? '',
      image: isHeldImage(item.image) ? null : item.image,
      videoUrl: item.video_url ?? null,
      videoPoster: item.video_poster ?? null,
      sections: safeParseArray(item.sections_json),
      safetyNote: item.safety_note ?? '',
      sourceTitle: item.source_title ?? '',
      sourceUrl: item.source_url ?? '',
      verificationStatus: item.verification_status === 'verified' ? 'verified' : 'pending_verification',
    })),
    phrases: Array.from(phraseGroupMap.values()),
  });
};

function safeParseArray(raw: string): unknown[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
