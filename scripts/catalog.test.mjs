import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, get } from 'node:http';
import { once } from 'node:events';
import config, { publicHtml } from '../vite.config.js';
import { test } from 'node:test';
import catalog from '../src/data/references.json' with { type: 'json' };

test('public HTML strips embedded credentials and refuses unrecognized AWS credentials', () => {
  const key = 'AKIA' + 'A'.repeat(16);
  const html = `<script>const a={accessKeyId:"${key}",secretAccessKey:"${'a'.repeat(40)}"}</script>`;
  assert.equal(publicHtml(html), '<script>const a={accessKeyId:"",secretAccessKey:""}</script>');
  assert.throws(() => publicHtml(`<p>${key}</p>`), /kredensial/);
  const embedded = `<img src="data:image/png;base64,AAAA${key}AAAA">`;
  assert.equal(publicHtml(embedded), embedded);
});

test('a design appears once across sources, including case and punctuation variants', () => {
  const seen = new Set();
  const sources = new Set();
  for (const item of catalog) {
    if (item.sourceUrl) {
      assert(!sources.has(item.sourceUrl), `Duplicate source: ${item.sourceUrl}`);
      sources.add(item.sourceUrl);
    }
    const aliases = new Set(
      [item.name, item.file?.split('/')[1].replace(/\.html$/, '')]
        .filter(Boolean)
        .map((value) => value.toLowerCase().replace(/[^a-z0-9]/g, '')),
    );
    for (const key of aliases) {
      assert(!seen.has(key), `Duplicate design: ${item.name}`);
      seen.add(key);
    }
  }
});

test('every local design has a JPEG cover, and links never advertise downloads', () => {
  for (const item of catalog) {
    assert.equal(item.available, Boolean(item.file), item.name);
    if (!item.file) assert.match(item.sourceUrl, /^https:\/\//);
    if (item.file || item.thumbnail) {
      assert.ok(item.thumbnail, item.name);
      const bytes = readFileSync(new URL(`../public${item.thumbnail}`, import.meta.url));
      assert.equal(bytes.readUInt16BE(), 0xffd8, item.name);
      assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, item.name);
    }
  }
});

test('missing Active Theory assets load in a sandbox without forwarding caller credentials', async (t) => {
  const site = catalog.find((item) => item.previewUrl === 'https://activetheory.net/');
  const server = createServer();
  config.plugins
    .find((plugin) => plugin.name === 'reference-files')
    .configureServer({
      middlewares: { use: (handler) => server.on('request', handler) },
    });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const request = (path) =>
    new Promise((resolve, reject) => {
      get(
        {
          hostname: '127.0.0.1',
          port: server.address().port,
          path,
          headers: { host: `${site.id}.localhost`, cookie: 'local=private' },
        },
        (response) => {
          let text = '';
          response.setEncoding('utf8');
          response.on('data', (chunk) => {
            text += chunk;
          });
          response.on('end', () =>
            resolve({ headers: response.headers, status: response.statusCode, text }),
          );
        },
      ).on('error', reject);
    });
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('shader source'));
  const result = await request('/assets/shaders/compiled.vs?local=private');
  assert.equal(result.status, 200);
  assert.equal(result.headers['access-control-allow-origin'], '*');
  assert.equal(result.text, 'shader source');
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(String(url), 'https://activetheory.net/assets/shaders/compiled.vs');
  assert.equal(new Headers(options.headers).has('Cookie'), false);
  assert.equal(options.redirect, 'error');
  await request('/assets/images/lab.gif');
  await request('/assets/images/pbr/damaged_road_normal.jpg');
  assert.deepEqual(
    upstream.mock.calls.slice(1).map((call) => String(call.arguments[0])),
    [
      'https://activetheory.net/assets/images/lab.jpg',
      'https://activetheory.net/assets/images/pbr/damaged_road_normal.png',
    ],
  );

  upstream.mock.mockImplementation(
    async () =>
      new Response('<html></html>', {
        headers: { 'content-type': 'text/html' },
      }),
  );
  assert.equal((await request('/assets/images/missing.png')).status, 404);
  await request('/assets/invalid%2Fpath.png');
  await request('/outside/assets/compiled.vs');
  assert.equal(upstream.mock.callCount(), 4);
});
