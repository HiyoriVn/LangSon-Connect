import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

// Bundle functions/_lib/translation.ts and functions/_lib/assistant.ts into ESM in-memory via temp files or data URL
const transBundle = esbuild.buildSync({
  entryPoints: ['functions/_lib/translation.ts'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  write: false,
});
const transMod = await import('data:text/javascript;base64,' + Buffer.from(transBundle.outputFiles[0].text).toString('base64'));

const assistBundle = esbuild.buildSync({
  entryPoints: ['functions/_lib/assistant.ts'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  write: false,
});
const assistMod = await import('data:text/javascript;base64,' + Buffer.from(assistBundle.outputFiles[0].text).toString('base64'));

// 1. Config, kill-switch, and auto-detect rejection
const mockAi = {
  calls: [],
  async run(model, inputs) {
    this.calls.push({ model, inputs });
    return { translated_text: `[${inputs.source_lang}->${inputs.target_lang}] ${inputs.text}` };
  },
};

const activeEnv = {
  TRANSLATION_ENABLED: 'true',
  TRANSLATION_PROVIDER: 'workers-ai',
  WORKERS_AI_ENABLED: 'true',
  AI: mockAi,
};
const cfg = transMod.getTranslationConfig(activeEnv);
assert.equal(cfg.configured, true);
assert.equal(cfg.provider, 'workers-ai');
assert.equal(cfg.model, '@cf/meta/m2m100-1.2b');
assert.equal(cfg.autoDetectSupported, false, 'M2M100 must NOT claim autoDetectSupported');
assert.ok(cfg.languages.length >= 7, 'Must expose at least 7 verified languages');

const killSwitchCfg = transMod.getTranslationConfig({ ...activeEnv, WORKERS_AI_ENABLED: 'false' });
assert.equal(killSwitchCfg.configured, false, 'WORKERS_AI_ENABLED=false must disable Workers AI');

await assert.rejects(
  () => transMod.translateWithProvider(activeEnv, { text: 'Xin chào', source: 'auto', target: 'en' }),
  err => err.status === 400 && err.code === 'AUTO_DETECT_UNSUPPORTED',
);
console.log('PASS [1/5] Workers AI config, kill-switch, and explicit source_lang guard verified');

// 2. Chunking & multi-paragraph translation
const para1 = 'Lạng Sơn là tỉnh miền núi biên giới phía Đông Bắc Việt Nam với nhiều danh thắng nổi tiếng như Đỉnh Mẫu Sơn và Động Tam Thanh. '.repeat(3).trim();
const para2 = 'Ẩm thực Xứ Lạng có phở chua, khâu nhục, vịt quay lá mắc mật và bánh ngải thơm ngon. '.repeat(3).trim();
const longText = `${para1}\n\n${para2}`;
const chunks = transMod.splitTextIntoChunks(longText, 300);
assert.ok(chunks.length >= 2, 'Long text must be split into multiple chunks');
assert.ok(chunks.every(c => c.length <= 300), 'Every chunk must stay within maxChunkChars');

mockAi.calls = [];
const multiRes = await transMod.translateWithProvider(activeEnv, { text: longText, source: 'vi', target: 'en' });
assert.equal(multiRes.provider, 'workers-ai');
assert.equal(multiRes.model, '@cf/meta/m2m100-1.2b');
assert.ok(multiRes.chunksProcessed >= 2);
assert.equal(mockAi.calls.length, multiRes.chunksProcessed);
assert.ok(multiRes.translatedText.includes('[vi->en]'));
console.log('PASS [2/5] Workers AI long-text chunking & sequential translation verified');

// 3. Neuron estimation, quota error (429), and upstream failure (503)
const n100 = transMod.estimateTranslationNeurons(100);
const n1000 = transMod.estimateTranslationNeurons(1000);
assert.ok(n100 >= 1 && n1000 > n100, 'Neuron estimate must scale with character count');

const quotaEnv = {
  ...activeEnv,
  AI: {
    async run() {
      throw new Error('429 daily free Neurons quota limit reached');
    },
  },
};
await assert.rejects(
  () => transMod.translateWithProvider(quotaEnv, { text: 'Xin chào', source: 'vi', target: 'en' }),
  err => err.status === 429 && err.code === 'WORKERS_AI_QUOTA_EXCEEDED',
);

const failEnv = {
  ...activeEnv,
  AI: {
    async run() {
      throw new Error('Internal model error');
    },
  },
};
await assert.rejects(
  () => transMod.translateWithProvider(failEnv, { text: 'Xin chào', source: 'vi', target: 'en' }),
  err => err.status === 503 && err.code === 'UPSTREAM_ERROR',
);
console.log('PASS [3/5] Workers AI Neuron estimation, 429 quota handling, and 503 error handling verified');

// 4. Smart Assistant grounded synthesis flag & fallback to D1 Retrieval
const baseReply = {
  mode: 'd1-retrieval',
  provider: 'd1-retrieval',
  disclaimer: 'D1 retrieval',
  reply: '**Thông tin Khám phá Lạng Sơn phù hợp:**\n- **Đỉnh Mẫu Sơn**: Độ cao 1.541m.',
  sources: [{ type: 'explore', title: 'Khu du lịch Đỉnh Mẫu Sơn', url: '#/explore?category=places&item=mau-son' }],
  suggestions: [],
};
const mockDb = {
  prepare() {
    return {
      bind() {
        return {
          async first() {
            return { used: 25 };
          },
          async run() {
            return { success: true };
          },
        };
      },
    };
  },
};

const offReply = await assistMod.synthesizeGroundedAnswerWithWorkersAI(
  mockDb,
  { ...activeEnv, ASSISTANT_AI_SYNTHESIS_ENABLED: 'false' },
  'Mẫu Sơn ở đâu?',
  baseReply,
);
assert.equal(offReply.mode, 'd1-retrieval', 'Flag OFF must keep deterministic D1 retrieval');

const onReply = await assistMod.synthesizeGroundedAnswerWithWorkersAI(
  mockDb,
  {
    ...activeEnv,
    ASSISTANT_AI_SYNTHESIS_ENABLED: 'true',
    AI: {
      async run() {
        return { response: 'Đỉnh Mẫu Sơn là khu du lịch nổi tiếng ở độ cao 1.541m tại Lạng Sơn.' };
      },
    },
  },
  'Mẫu Sơn ở đâu?',
  baseReply,
);
assert.equal(onReply.mode, 'd1-workers-ai');
assert.ok(onReply.reply.includes('Mẫu Sơn'));
assert.equal(onReply.sources.length, 1);

const fallbackReply = await assistMod.synthesizeGroundedAnswerWithWorkersAI(
  mockDb,
  {
    ...activeEnv,
    ASSISTANT_AI_SYNTHESIS_ENABLED: 'true',
    AI: {
      async run() {
        throw new Error('Workers AI unavailable');
      },
    },
  },
  'Mẫu Sơn ở đâu?',
  baseReply,
);
assert.equal(fallbackReply.mode, 'd1-retrieval', 'AI error must seamlessly fall back to D1 retrieval');
console.log('PASS [4/5] Smart Assistant grounded synthesis flag & D1 fallback verified');

// 5. Verify D1 migration 0010 cleaned descriptions & redacted youtube-4.jpg on disk
const BASE = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8788';
const contentRes = await fetch(`${BASE}/api/content`);
assert.equal(contentRes.status, 200);
const contentData = await contentRes.json();
const exploreArr = Array.isArray(contentData.explore) ? contentData.explore : [];
const bct = exploreArr.find(i => i.id === 'banh-cuon-trung');
const ncl = exploreArr.find(i => i.id === 'na-chi-lang');
assert.ok(bct && !bct.summary.toLowerCase().includes('coóng phù'), 'D1 banh-cuon-trung must not mention banh coong phu');
assert.ok(ncl && !ncl.summary.toLowerCase().includes('bảo lâm'), 'D1 na-chi-lang must not mention hong Bao Lam');
const yt4 = fs.readFileSync('public/assets/lessons/youtube-4.jpg');
assert.equal(yt4[0], 0xff);
assert.equal(yt4[1], 0xd8);
console.log('PASS [5/5] Migration 0010 D1 descriptions & redacted youtube-4.jpg verified');

console.log('\nALL 5/5 PHASE 09 WORKERS AI & QA REGRESSION TESTS PASSED.');
