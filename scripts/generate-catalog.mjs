import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.resolve(process.env.REFERENCE_SOURCE || '/home/arrafi/referensi design');
const webgl = path.join(source, 'WebGL');
const archive = path.join(source, '50-Desain-Web.zip');
const covers = path.join(root, 'public/thumbnails');
const catalog = [];
const names = new Set();
const sizes = new Map();

function label(name) {
  return name.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function add(category, folder, slug, name, size, sourceUrl = null, extra = {}) {
  const key = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (names.has(key(slug)) || names.has(key(name))) return;
  const file = size ? `${folder}/${slug}.html` : null;
  // Only equal-size files can be identical. Avoid inflating the whole archive.
  if (file) {
    const matches = sizes.get(size) || [];
    if (matches.length) {
      const digest = (relative) => {
        const [type, filename] = relative.split('/');
        const data =
          type === 'zip'
            ? unzip('HTML/' + filename)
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

function unzip(member) {
  return execFileSync('unzip', ['-p', archive, member], { maxBuffer: 128 * 1024 * 1024 });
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

if (fs.existsSync(archive)) {
  const listing = execFileSync('unzip', ['-l', archive], { encoding: 'utf8' });
  const entries = new Map();
  for (const [, size, slug] of listing.matchAll(/^\s*(\d+)\s+\S+\s+\S+\s+HTML\/([\w-]+)\.html\s*$/gm)) {
    if (entries.has(slug) || !Number(size)) throw new Error(`Entri ZIP tidak valid: ${slug}`);
    entries.set(slug, Number(size));
  }
  const data = unzip('Galeri.html')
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
if (!catalog.length) throw new Error('Tidak ada referensi; periksa REFERENCE_SOURCE');
fs.writeFileSync(path.join(root, 'src/data/references.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(
  `${catalog.length} referensi unik, ${catalog.filter((item) => item.file).length} HTML lokal`,
);
