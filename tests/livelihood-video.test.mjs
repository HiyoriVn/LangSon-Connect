
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const base = process.env.TEST_BASE_URL ?? 'http://127.0.0.1:8788';
for (const name of ['carp', 'goat', 'grass-carp', 'pig', 'rabbit']) {
  test(name + ' serves exact video byte ranges', async () => {
    const original = readFileSync(new URL('../public/assets/videos/livelihood/' + name + '.mp4', import.meta.url));
    const url = base + '/api/livelihood-video/' + name + '.mp4';
    const size = original.length;
    const head = await fetch(url, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('Content-Length'), String(size));
    assert.equal(head.headers.get('Accept-Ranges'), 'bytes');
    assert.equal((await head.arrayBuffer()).byteLength, 0);
    for (const [header, first, last] of [
      ['bytes=2048-3071', 2048, 3071],
      ['bytes=' + (size - 400) + '-', size - 400, size - 1],
      ['bytes=-200', size - 200, size - 1],
    ]) {
      const response = await fetch(url, { headers: { Range: header } });
      assert.equal(response.status, 206);
      assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
      assert.equal(response.headers.get('Content-Range'), 'bytes ' + first + '-' + last + '/' + size);
      assert.equal(response.headers.get('Content-Length'), String(last - first + 1));
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), original.subarray(first, last + 1));
    }
    const invalid = await fetch(url, { headers: { Range: 'bytes=' + size + '-' } });
    assert.equal(invalid.status, 416);
    assert.equal(invalid.headers.get('Content-Range'), 'bytes */' + size);
    assert.equal((await invalid.arrayBuffer()).byteLength, 0);
  });
}

test('video endpoint has a fixed resource list and rejects multiple ranges', async () => {
  const response = await fetch(base + '/api/livelihood-video/other.mp4');
  assert.equal(response.status, 404);
  const multiple = await fetch(base + '/api/livelihood-video/goat.mp4', {
    headers: { Range: 'bytes=0-3,5-8' },
  });
  assert.equal(multiple.status, 416);
});
