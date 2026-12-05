import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const explore = JSON.parse(fs.readFileSync(path.join(root, 'src/data/explore.json'), 'utf8'));
const guides = JSON.parse(fs.readFileSync(path.join(root, 'src/data/guides.json'), 'utf8'));
const dictionary = JSON.parse(fs.readFileSync(path.join(root, 'src/data/dictionary.json'), 'utf8'));

const areas = {
  'mau-son': 'Lộc Bình',
  'tam-thanh': 'TP. Lạng Sơn',
  'thanh-nha-mac': 'TP. Lạng Sơn',
  'bac-son': 'Bắc Sơn',
  'chi-lang': 'Chi Lăng',
  'ky-cung-ky-lua': 'TP. Lạng Sơn',
  'dang-mo': 'Bình Gia',
  'huu-nghi': 'Cửa khẩu Hữu Nghị',
};

const sqlStr = v => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const now = '2026-12-06T00:00:00.000Z';

const lines = [
  '-- Migration 0003: Idempotent seed of initial content from src/data/*.json',
  '-- Uses INSERT OR IGNORE so re-running never overwrites edited CMS records.',
  '',
];

for (const [category, items] of Object.entries(explore)) {
  for (const item of items) {
    lines.push(
      `INSERT OR IGNORE INTO cms_explore_items (id, category, title, subtitle, summary, meaning, highlights_json, image, area, status, created_at, updated_at) VALUES (${[
        sqlStr(item.id),
        sqlStr(category),
        sqlStr(item.title),
        sqlStr(item.subtitle ?? ''),
        sqlStr(item.summary ?? ''),
        sqlStr(item.meaning ?? ''),
        sqlStr(JSON.stringify(item.highlights ?? [])),
        sqlStr(item.image ?? null),
        sqlStr(areas[item.id] ?? ''),
        sqlStr('published'),
        sqlStr(now),
        sqlStr(now),
      ].join(', ')});`,
    );
  }
}

lines.push('');

for (const guide of guides) {
  lines.push(
    `INSERT OR IGNORE INTO cms_lessons (id, cat, icon, badge, name, description, steps_json, status, created_at, updated_at) VALUES (${[
      sqlStr(guide.id),
      sqlStr(guide.cat),
      sqlStr(guide.icon ?? '📘'),
      sqlStr(guide.badge ?? ''),
      sqlStr(guide.name),
      sqlStr(guide.desc ?? ''),
      sqlStr(JSON.stringify(guide.steps ?? [])),
      sqlStr('published'),
      sqlStr(now),
      sqlStr(now),
    ].join(', ')});`,
  );
}

lines.push('');

for (const word of dictionary) {
  lines.push(
    `INSERT OR IGNORE INTO cms_dictionary (language, term, meaning, example, source, verified, status, created_at, updated_at) VALUES (${[
      sqlStr(word.language),
      sqlStr(word.term),
      sqlStr(word.meaning),
      sqlStr(word.example ?? ''),
      sqlStr(word.source ?? ''),
      '0',
      sqlStr('published'),
      sqlStr(now),
      sqlStr(now),
    ].join(', ')});`,
  );
}

lines.push('');
const outPath = path.join(root, 'migrations/0003_seed_initial_content.sql');
fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} (${lines.length} lines)`);
