import { json, requireDb } from '../_lib/http';
import type { Env } from '../_lib/types';

export const onRequestGet: PagesFunction<Env> = async context => {
  const db = requireDb(context.env);
  if (db instanceof Response) return db;

  const [exploreRows, lessonRows, dictRows] = await Promise.all([
    db
      .prepare(
        `SELECT id, category, title, subtitle, summary, meaning, highlights_json, image, gallery_json, source, area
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
      }>(),
    db
      .prepare(
        `SELECT id, cat, icon, badge, name, description, steps_json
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
      };
    }),
    lessons: (lessonRows.results ?? []).map(lesson => ({
      id: lesson.id,
      cat: lesson.cat,
      icon: lesson.icon,
      badge: lesson.badge,
      name: lesson.name,
      desc: lesson.description,
      steps: safeParseArray(lesson.steps_json),
    })),
    dictionary: (dictRows.results ?? []).map(word => ({
      ...word,
      verified: word.verified === 1,
    })),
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
