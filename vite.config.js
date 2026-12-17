import fs from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pipeline, Readable } from 'node:stream';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { activeTheoryPath, sandbox } from './scripts/preview-policy.mjs';
import catalog from './src/data/references.json' with { type: 'json' };

const source = path.resolve(process.env.REFERENCE_SOURCE || '/home/arrafi/referensi design');
const webgl = path.join(source, 'WebGL');
const zip = path.join(source, '50-Desain-Web.zip');
const assetIndex = path.join(webgl, 'aset.json');
const assets = new Map(
  fs.existsSync(assetIndex) ? Object.entries(JSON.parse(fs.readFileSync(assetIndex, 'utf8'))) : [],
);
const files = new Map(catalog.filter((item) => item.file).map((item) => [item.file, item]));
const sites = new Map(
  catalog.filter((item) => item.file && item.previewUrl).map((item) => [`${item.id}.localhost`, item]),
);
const bootstrap = `<script>${fs.readFileSync(new URL('./scripts/preview-frame.js', import.meta.url), 'utf8')}</script>`;
export { source, assets, bootstrap };

export function publicHtml(html) {
  const cleaned = html.replace(/((?:accessKeyId|secretAccessKey)["']?\s*:\s*["'])[^"']+(["'])/gi, '$1$2');
  if (/\bAKIA[A-Z0-9]{16}\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}\b|sk[-_]live[-_][A-Za-z0-9]{22,}/.test(cleaned))
    throw new Error('Publikasi ditolak: terdeteksi kredensial dalam arsip');
  return cleaned;
}

function localFile(dir, name) {
  if (!name || name !== path.basename(name) || name.includes('\0')) return;
  const file = path.join(dir, name);
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat?.isFile()) return { file, size: stat.size };
}

function sendFile(req, res, entry) {
  res.setHeader('Content-Length', entry.size);
  if (req.method === 'HEAD') return res.end();
  pipeline(fs.createReadStream(entry.file), res, reportStreamError);
}

function assetAt(url) {
  return (
    assets.get(url.href) ||
    (/^\?(v|ver|t|dpl|version|_)=[^&]+$/.test(url.search) && assets.get(url.origin + url.pathname))
  );
}

// Preserve original paths for CSS, relative module imports, workers and JS routers.
function serveSite(req, res, site, request) {
  const origin = new URL(site.previewUrl);
  const url = new URL(origin.origin);
  url.pathname = request.pathname;
  url.search = request.search;
  if (url.pathname === origin.pathname && !url.searchParams.has('_rsc'))
    return serveDocument(req, res, site);
  const asset = assetAt(url);
  if (asset) return serveAsset(req, res, asset);
  if (req.headers['sec-fetch-dest'] === 'document' || req.headers['sec-fetch-dest'] === 'iframe') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Security-Policy', sandbox);
    return res
      .writeHead(404)
      .end(
        `<script>parent.postMessage('reference:unavailable', '*')</script>Halaman tujuan tidak ada di arsip. Buka situs asli untuk melanjutkan.`,
      );
  }
  // The Active Theory archive omits its shaders, fonts, geometry and runtime modules.
  // These files require CORS in an opaque frame; redirecting to the CDN alone fails.
  if (url.origin === 'https://activetheory.net') {
    const pathname = activeTheoryPath(url.pathname);
    if (pathname) return serveActiveTheoryAsset(req, res, pathname);
  }
  res.writeHead(302, { Location: url.href }).end();
}

async function serveActiveTheoryAsset(req, res, pathname) {
  const controller = new AbortController();
  res.on('close', () => controller.abort());
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Security-Policy', sandbox);
  const range = req.headers.range;
  try {
    const response = await fetch(`https://activetheory.net${pathname}`, {
      method: req.method,
      headers: /^bytes=\d+-\d*$/.test(range) ? { Range: range } : {},
      redirect: 'error',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
    });
    const type = response.headers.get('content-type');
    if (!response.ok || !type || type.startsWith('text/html')) {
      await response.body?.cancel();
      return res.writeHead(response.ok ? 404 : response.status).end();
    }
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    for (const header of ['content-range', 'accept-ranges']) {
      if (response.headers.has(header)) res.setHeader(header, response.headers.get(header));
    }
    if (!response.headers.has('content-encoding') && response.headers.has('content-length'))
      res.setHeader('Content-Length', response.headers.get('content-length'));
    res.statusCode = response.status;
    if (!response.body) return res.end();
    pipeline(Readable.fromWeb(response.body), res, reportStreamError);
  } catch (error) {
    if (!res.destroyed) res.writeHead(error.name === 'TimeoutError' ? 504 : 502).end();
  }
}

function serveAsset(req, res, [name, type]) {
  const entry = localFile(path.join(webgl, 'aset'), name);
  if (!entry) return res.writeHead(404).end();
  res.setHeader('Content-Type', type || 'application/octet-stream');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Security-Policy', sandbox);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  sendFile(req, res, entry);
}

function rewriteExternalAssets(html, original) {
  const origin = new URL(original);
  return html.replace(/(\b(?:src|href|poster)\s*=\s*["'])([^"']+)(["'])/gi, (tag, start, value, end) => {
    const ref = value.replaceAll('&amp;', '&');
    if (!URL.canParse(ref, origin)) return tag;
    const url = new URL(ref, origin);
    if (!/^https?:$/.test(url.protocol)) return tag;
    if (url.origin === origin.origin) return start + url.pathname + url.search + url.hash + end;
    const hash = url.hash;
    url.hash = '';
    return assetAt(url)
      ? `${start}/__reference-asset__/${encodeURIComponent(url.href)}${hash}${end}`
      : tag;
  });
}

export function webglPreview(html, original, hosted = false) {
  const page = rewriteExternalAssets(html, original);
  const head = /<head\b[^>]*>/i;
  const init = (hosted ? '<base href="/">' : '') + bootstrap;
  return head.test(page) ? page.replace(head, (tag) => tag + init) : init + page;
}

export function bootstrapOffset(chunk) {
  // Capture the original base before framework hydration removes it.
  const header = chunk.toString('latin1', 0, 512);
  return header.match(/^\s*<!doctype html>(?:<meta charset=utf-8><base href="https:[^"]+">)?/i)?.[0].length || 0;
}

async function* withSandboxStorage(stream) {
  let first = true;
  for await (const chunk of stream) {
    if (first) {
      const offset = bootstrapOffset(chunk);
      yield chunk.subarray(0, offset);
      yield bootstrap;
      yield chunk.subarray(offset);
      first = false;
    } else yield chunk;
  }
}

function serveDocument(req, res, item, download = false) {
  const [folder, name] = item.file.split('/');
  const archive = folder === 'zip';
  const entry = archive
    ? localFile(source, '50-Desain-Web.zip')
    : localFile(folder === 'webgl' ? webgl : source, name);
  if (!entry || (archive && !/^[\w-]+\.html$/i.test(name)))
    return res.writeHead(404).end('File referensi tidak ditemukan');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Security-Policy', sandbox);
  if (download) {
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name)}`);
    if (!archive) return sendFile(req, res, entry);
    res.setHeader('Content-Length', item.size);
  }
  if (req.method === 'HEAD') return res.end();
  if (folder === 'webgl') {
    fs.readFile(entry.file, 'utf8', (error, html) => {
      if (error) return res.writeHead(500).end('Gagal membaca referensi');
      res.end(webglPreview(html, item.previewUrl));
    });
    return;
  }
  const child =
    archive && spawn('unzip', ['-p', zip, `HTML/${name}`], { stdio: ['ignore', 'pipe', 'ignore'] });
  if (child) {
    child.on('error', () => res.destroy());
    res.on('close', () => {
      if (child.exitCode === null) child.kill();
    });
  }
  const stream = archive ? child.stdout : fs.createReadStream(entry.file);
  pipeline(stream, ...(download ? [] : [withSandboxStorage]), res, reportStreamError);
}

function reportStreamError(error) {
  if (error && error.code !== 'ERR_STREAM_PREMATURE_CLOSE')
    console.error('Gagal mengirim berkas:', error.message);
}

function handleReferenceRequest(req, res, next) {
  const host = req.headers.host?.split(':')[0];
  const site = sites.get(host);
  if (!URL.canParse(req.url, 'http://localhost')) return res.writeHead(400).end();
  const url = new URL(req.url, 'http://localhost');
  const route = url.pathname.match(
    /^\/(__reference__|__reference-download__|__reference-asset__)\/(.*)$/,
  );
  if (!site && !route) return next();
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (!route) return serveSite(req, res, site, url);
  let key;
  try {
    key = decodeURIComponent(route[2]);
  } catch {
    return res.writeHead(400).end();
  }
  if (route[1] === '__reference-asset__') {
    const asset = assets.get(key);
    return asset ? serveAsset(req, res, asset) : res.writeHead(404).end();
  }
  const item = files.get(key);
  if (!item) return res.writeHead(404).end();
  const download = route[1] === '__reference-download__';
  if (!download && item.previewUrl && req.method === 'GET') {
    const original = new URL(item.previewUrl);
    const location = `http://${item.id}.localhost:${req.socket.localPort}${original.pathname}${original.search}`;
    return res.writeHead(302, { Location: location }).end();
  }
  serveDocument(req, res, item, download);
}

function setup(server) {
  server.middlewares.use(handleReferenceRequest);
}

export default defineConfig({
  plugins: [react(), { name: 'reference-files', configureServer: setup, configurePreviewServer: setup }],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1' },
});
