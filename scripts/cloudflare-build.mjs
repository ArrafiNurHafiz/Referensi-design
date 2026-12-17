import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { assets, bootstrap, bootstrapOffset, publicHtml, source, webglPreview } from '../vite.config.js';
import catalog from '../src/data/references.json' with { type: 'json' };

const archive = 'dist/__archive';
const limit = 24 * 1024 * 1024;
const documents = Object.create(null);
const resources = Object.create(null);
const origins = new Set(catalog.filter(x => x.previewUrl && x.file).map(x => new URL(x.previewUrl).origin));
fs.mkdirSync(archive);
fs.mkdirSync('.wrangler', { recursive: true });

function store(bytes) {
  const parts = [];
  for (let start = 0; start < bytes.length; start += limit) {
    const part = bytes.subarray(start, start + limit);
    const key = createHash('sha256').update(part).digest('hex').slice(0, 40);
    fs.writeFileSync(`${archive}/${key}.bin`, part);
    parts.push(key);
  }
  return { parts, size: bytes.length };
}

for (const [href, [name, type]] of assets) {
  const url = new URL(href);
  if (url.username || url.password || /(?:token|auth|credential|password|signature|session|x-amz-|key)=/i.test(url.search)) {
    assets.delete(href);
    continue;
  }
  if (!/^[a-f0-9]{32}(?:\.[a-z0-9]+)?$/i.test(name)) throw new Error('Nama aset tidak valid');
  const file = path.join(source, 'WebGL/aset', name);
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size > limit) throw new Error(`Aset tidak didukung: ${name}`);
  if (/javascript|json|text\//.test(type)) {
    const text = fs.readFileSync(file, 'latin1');
    if (publicHtml(text) !== text) throw new Error(`Kredensial di aset: ${name}`);
  }
  const key = name.split('.')[0];
  const dest = `${archive}/${key}.bin`;
  if (!fs.existsSync(dest)) fs.copyFileSync(file, dest, fs.constants.COPYFILE_FICLONE);
  const entry = [key, type || 'application/octet-stream'];
  resources[href] = entry;
  if (origins.has(url.origin)) {
    const route = url.pathname + url.search;
    if (resources[route] && resources[route][0] !== key) throw new Error(`Konflik aset: ${url.pathname}`);
    resources[route] = entry;
  }
}

for (const item of catalog) {
  if (!item.file) continue;
  const [folder, name] = item.file.split('/');
  if (!/^[\w-]+\.html$/i.test(name)) throw new Error(`Nama HTML tidak valid: ${name}`);
  const raw = folder === 'zip'
    ? execFileSync('unzip', ['-p', path.join(source, '50-Desain-Web.zip'), `HTML/${name}`], { maxBuffer: item.size + 1 })
    : fs.readFileSync(path.join(source, folder === 'webgl' ? 'WebGL' : '', name));
  if (raw.length !== item.size) throw new Error(`Katalog kedaluwarsa: ${name}`);
  const text = raw.toString('latin1');
  const safe = publicHtml(text);
  const bytes = safe === text ? raw : Buffer.from(safe, 'latin1');
  if (folder === 'webgl') {
    const preview = store(Buffer.from(webglPreview(bytes.toString(), item.previewUrl, true)));
    // Client-side routers read location.pathname, not the base tag.
    const target = new URL(item.previewUrl);
    target.searchParams.set('__webgl', name);
    documents[item.file] = { preview, download: store(bytes), location: target.pathname + target.search };
    continue;
  }
  // Separate only the opening tags so preview and download share the rest, byte for byte.
  const offset = bootstrapOffset(bytes);
  const header = bytes.subarray(0, offset);
  const body = store(bytes.subarray(offset));
  const prepend = prefix => ({
    parts: [...store(prefix).parts, ...body.parts],
    size: prefix.length + body.size,
  });
  documents[item.file] = {
    preview: prepend(Buffer.concat([header, Buffer.from(bootstrap)])),
    download: prepend(header),
  };
}
fs.writeFileSync('.wrangler/catalog.json', JSON.stringify({ documents, resources }));
console.log(`${Object.keys(documents).length} HTML, ${assets.size} URL aset, ${fs.readdirSync(archive).length} bagian statis.`);
