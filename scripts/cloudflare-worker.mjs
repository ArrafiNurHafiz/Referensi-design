import manifest from '../.wrangler/catalog.json';
import { activeTheoryPath, sandbox } from './preview-policy.mjs';

const safe = {
  'Content-Security-Policy': sandbox,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};
const cors = { ...safe, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' };
const missing = () => new Response(null, { status: 404 });

async function documentResponse(request, entry, filename, read) {
  const headers = { ...safe, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': String(entry.size) };
  if (filename) headers['Content-Disposition'] = `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`;
  if (request.method === 'HEAD') return new Response(null, { headers });
  const parts = await Promise.all(entry.parts.map(read));
  if (parts.some(part => !part.ok)) return missing();
  if (parts.length === 1) return new Response(parts[0].body, { headers });
  // Native streaming avoids buffering large HTML in the Worker's 128 MiB heap.
  const { readable, writable } = new FixedLengthStream(entry.size);
  async function join() {
    for (const part of parts) await part.body.pipeTo(writable, { preventClose: true });
    await writable.close();
  }
  join().catch(error => writable.abort(error));
  return new Response(readable, { headers });
}

async function remoteAsset(request, path) {
  const range = request.headers.get('range');
  const upstream = await fetch(`https://activetheory.net${path}`, {
    method: request.method, redirect: 'manual',
    headers: /^bytes=\d+-\d*$/.test(range) ? { Range: range } : {},
  });
  const type = upstream.headers.get('content-type');
  if (!upstream.ok || !type || type.startsWith('text/html')) {
    await upstream.body?.cancel();
    return missing();
  }
  const headers = new Headers({ ...cors, 'Content-Type': type });
  for (const key of ['content-range', 'accept-ranges']) {
    if (upstream.headers.has(key)) headers.set(key, upstream.headers.get(key));
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}

export default {
  async fetch(request, env) {
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    const url = new URL(request.url);
    const read = key => env.ASSETS.fetch(new URL(`/__archive/${key}.bin`, url));
    if (url.searchParams.has('__webgl')) {
      const item = manifest.documents[`webgl/${url.searchParams.get('__webgl')}`];
      if (item?.location !== url.pathname + url.search) return missing();
      return documentResponse(request, item.preview, null, read);
    }
    if (url.pathname === '/') return env.ASSETS.fetch(new URL('/index.html', url), { method: request.method });
    const match = url.pathname.match(/^\/(__reference__|__reference-download__|__reference-asset__)\/(.*)$/);
    let key = url.pathname + url.search;
    if (match) {
      try {
        key = decodeURIComponent(match[2]);
      } catch {
        return new Response(null, { status: 400 });
      }
      if (match[1] !== '__reference-asset__') {
        if (!Object.hasOwn(manifest.documents, key)) return missing();
        const item = manifest.documents[key];
        const download = match[1] === '__reference-download__';
        if (!download && item.location && request.method === 'GET')
          return new Response(null, { status: 302, headers: { Location: item.location, 'Referrer-Policy': 'no-referrer' } });
        return documentResponse(request, download ? item.download : item.preview, download && key.split('/')[1], read);
      }
    }
    const resource = Object.hasOwn(manifest.resources, key) ? manifest.resources[key]
      : !match && /^\?(v|ver|t|dpl|version|_)=[^&]+$/.test(url.search) && manifest.resources[url.pathname];
    if (resource) {
      const [id, type] = resource;
      const response = await read(id);
      if (!response.ok) return missing();
      return new Response(request.method === 'HEAD' ? null : response.body, { headers: { ...cors, 'Content-Type': type } });
    }
    const path = activeTheoryPath(url.pathname);
    if (path && !['document', 'iframe'].includes(request.headers.get('sec-fetch-dest'))) return remoteAsset(request, path);
    return missing();
  },
};
