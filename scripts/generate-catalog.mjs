import { createHash } from 'node:crypto';
import { archives, htmlEntries, source, unzip } from './archives.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const webgl = path.join(source, 'WebGL');
const covers = path.join(root, 'public/thumbnails');
const catalog = [];
const names = new Set();
const sources = new Set();
const sizes = new Map();

function label(name) {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function add(category, folder, slug, name, size, sourceUrl = null, extra = {}) {
  const key = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (names.has(key(slug)) || names.has(key(name)) || sources.has(sourceUrl)) return;
  const file = size ? `${folder}/${slug}.html` : null;
  // Only equal-size files can be identical. Avoid inflating the whole archive.
  if (file) {
    const matches = sizes.get(size) || [];
    if (matches.length) {
      const digest = (relative) => {
        const [type, filename] = relative.split('/');
        const archive = archives.get(type);
        const data = archive
          ? unzip(archive, archive.prefix + filename)
          : fs.readFileSync(path.join(type === 'root' ? source : webgl, filename));
        return createHash('sha256').update(data).digest('hex');
      };
      const hash = digest(file);
      if (matches.some((other) => digest(other) === hash)) return;
    }
    matches.push(file);
    sizes.set(size, matches);
  }
  names.add(key(slug));
  names.add(key(name));
  if (sourceUrl) sources.add(sourceUrl);
  const cover = `${folder}/${slug}.jpg`;
  const thumbnail = fs.existsSync(path.join(covers, cover)) ? `/thumbnails/${cover}` : null;
  catalog.push({
    id: `${folder}-${slug}`,
    name,
    category,
    file,
    sourceUrl,
    available: Boolean(file),
    size,
    thumbnail,
    ...extra,
  });
}

for (const file of fs
  .readdirSync(source, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
  .sort((a, b) => a.name.localeCompare(b.name))) {
  const slug = path.basename(file.name, '.html');
  add('Curated', 'root', slug, label(slug), fs.statSync(path.join(source, file.name)).size);
}

if (fs.existsSync(path.join(webgl, 'situs.json'))) {
  for (const site of JSON.parse(fs.readFileSync(path.join(webgl, 'situs.json'), 'utf8'))) {
    const size = site.file ? fs.statSync(path.join(webgl, site.file)).size : 0;
    add('WebGL', 'webgl', site.name, label(site.name), size, site.source || site.url, {
      id: `webgl-${site.id}`,
      previewUrl: site.url,
      note: site.note || null,
    });
  }
}

const archive = archives.get('zip');
if (fs.existsSync(archive.file)) {
  const entries = htmlEntries(archive);
  const data = unzip(archive, 'Galeri.html')
    .toString()
    .match(/const data=(\[\[[\s\S]*?\]\])\s*,\s*grid=/);
  if (!data || !entries.size) throw new Error('Galeri atau HTML tidak ditemukan dalam ZIP');
  fs.mkdirSync(path.join(covers, 'zip'), { recursive: true });
  for (const [slug, title, , url, jpeg] of JSON.parse(data[1])) {
    const size = entries.get(slug);
    if (!size || !/^https?:\/\//.test(url)) throw new Error(`Metadata ZIP tidak cocok: ${slug}`);
    entries.delete(slug);
    const image = Buffer.from(jpeg, 'base64');
    if (image.readUInt16BE() !== 0xffd8 || image.readUInt16BE(image.length - 2) !== 0xffd9)
      throw new Error(`JPEG tidak valid: ${slug}`);
    fs.writeFileSync(path.join(covers, 'zip', slug + '.jpg'), image);
    add('50 Desain', 'zip', slug, title, size, url);
  }
  if (entries.size) throw new Error(`HTML tanpa gambar: ${[...entries.keys()]}`);
}

const volume = archives.get('vol2');
if (fs.existsSync(volume.file)) {
  const entries = htmlEntries(volume);
  const notes = unzip(volume, volume.prefix + 'BACA-DULU.txt').toString();
  const titles = new Map([['threejs-journey', 'Three.js Journey'], ['snohetta', 'Snøhetta'], ['vitsoe', 'Vitsœ']]);
  for (const [, slug, url] of notes.matchAll(/^[ \t]*([\w-]+)\.html[ \t]+(https:\/\/\S+)[ \t]*\r?$/gm)) {
    const size = entries.get(slug);
    if (!size || !URL.canParse(url)) throw new Error(`Metadata Vol. 2 tidak cocok: ${slug}`);
    entries.delete(slug);
    add('Vol. 2', 'vol2', slug, titles.get(slug) || label(slug), size, url);
  }
  if (entries.size) throw new Error(`HTML tanpa sumber: ${[...entries.keys()]}`);
}

if (!catalog.length) throw new Error('Tidak ada referensi; periksa REFERENCE_SOURCE');
fs.writeFileSync(path.join(root, 'src/data/references.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(
  `${catalog.length} referensi unik, ${catalog.filter((item) => item.file).length} HTML lokal`,
);
