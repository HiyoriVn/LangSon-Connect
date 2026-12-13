import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { extractMp4DurationSeconds } from '../functions/_lib/media.ts';
// Wrangler resolves this extensionless TypeScript import during bundling.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './media' && context.parentURL?.endsWith('/functions/_lib/mediaStorage.ts')) {
      return next('./media.ts', context);
    }
    return next(specifier, context);
  },
});
const { CloudinaryMediaProvider, MediaValidationError } = await import('../functions/_lib/mediaStorage.ts');
hooks.deregister();

const video = readFileSync(new URL('../public/assets/videos/livelihood/goat.mp4', import.meta.url));

test('reads the movie duration from the published video fixture', () => {
  assert.ok(Math.abs(extractMp4DurationSeconds(video) - 57.56) < 0.01);
});

test('rejects incomplete containers', () => {
  assert.equal(extractMp4DurationSeconds(video.subarray(0, 12)), null);
  assert.equal(extractMp4DurationSeconds(new Uint8Array()), null);
});

const input = {
  key: 'local-test',
  bytes: video,
  mimeType: 'video/mp4',
  mediaKind: 'video',
  ownerId: 'owner',
  mediaId: 'video',
};

test('keeps a cloud video only after the provider reports a valid duration', async () => {
  const provider = new CloudinaryMediaProvider(
    { cloudName: 'test', apiKey: 'test', apiSecret: 'test' },
    async () => Response.json({ public_id: 'sample/video', format: 'mp4', duration: 57.56 }),
  );
  assert.deepEqual(await provider.upload(input), { storageKey: 'cld:video:mp4:sample/video' });
});

test('deletes an uploaded video without a usable provider duration', async () => {
  const calls = [];
  const provider = new CloudinaryMediaProvider(
    { cloudName: 'test', apiKey: 'test', apiSecret: 'test' },
    async url => {
      const operation = new URL(url).pathname.split('/').at(-1);
      calls.push(operation);
      return Response.json(operation === 'upload'
        ? { public_id: 'sample/video', format: 'mp4' }
        : { result: 'ok' });
    },
  );
  await assert.rejects(provider.upload(input), MediaValidationError);
  assert.deepEqual(calls, ['upload', 'destroy']);
});

test('reports unsuccessful deletion so metadata can be retained', async () => {
  const provider = new CloudinaryMediaProvider(
    { cloudName: 'test', apiKey: 'test', apiSecret: 'test' },
    async () => Response.json({ error: 'unavailable' }, { status: 503 }),
  );
  await assert.rejects(provider.delete('cld:video:mp4:sample/video', 'video'), /delete failed/);
});
