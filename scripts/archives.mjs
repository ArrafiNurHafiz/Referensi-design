import { execFileSync } from 'node:child_process';
import path from 'node:path';

export const source = path.resolve(process.env.REFERENCE_SOURCE || '/home/arrafi/referensi design');
export const archives = new Map([
  ['zip', { file: path.join(source, '50-Desain-Web.zip'), prefix: 'HTML/' }],
  ['vol2', { file: path.join(source, 'Koleksi-Web-Vol-2-Revisi.zip'), prefix: 'Koleksi-Web-Vol-2/' }],
]);

export function unzip(archive, member) {
  return execFileSync('unzip', ['-p', archive.file, member], { maxBuffer: 128 * 1024 * 1024 });
}

export function htmlEntries(archive) {
  const listing = execFileSync('unzip', ['-l', archive.file], { encoding: 'utf8' });
  const entries = new Map();
  for (const [, size, prefix, slug] of listing.matchAll(/^\s*(\d+)\s+\S+\s+\S+\s+([\w-]+\/)([\w-]+)\.html\s*$/gm)) {
    if (prefix !== archive.prefix) continue;
    if (entries.has(slug) || !Number(size)) throw new Error(`Entri ZIP tidak valid: ${slug}`);
    entries.set(slug, Number(size));
  }
  if (!entries.size) throw new Error(`Tidak ada HTML di ${archive.file}`);
  return entries;
}
