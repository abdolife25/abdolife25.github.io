// Downloads Pexels photos in GitHub Actions (the Claude workspace cannot reach image hosts).
// scripts/photo-requests.json holds a list of requests of two kinds:
//  1. Known photo:  { "pexels": 8385841, "file": "india-humayuns-tomb-delhi.jpg" }
//     -> public/images/<file>
//  2. Search:       { "search": "Wat Pho Bangkok", "prefix": "thailand-wat-pho", "count": 4 }
//     -> needs the PEXELS_API_KEY secret. Downloads the top <count> landscape results
//        to photo-candidates/<prefix>-<n>.jpg and writes each one's id, photographer,
//        photographer URL, page URL and Pexels' own alt text back into the request
//        ("results"). A run then looks at the candidates and moves the right ones into
//        public/images (candidates are never deployed).
import { readFile, writeFile, access, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const reqFile = path.join(root, 'scripts', 'photo-requests.json');
const list = JSON.parse(await readFile(reqFile, 'utf8'));
const KEY = process.env.PEXELS_API_KEY || '';
const exists = (p) => access(p).then(() => true, () => false);
const slug = /^[a-z0-9-]+$/;
async function save(id, dest) {
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2000`;
  const res = await fetch(url, { headers: { 'User-Agent': 'voyagelo-photo-bot' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(dest);
}
let got = 0, failed = 0;
await mkdir(path.join(root, 'photo-candidates'), { recursive: true });
for (const r of list) {
  if (r.status === 'done') continue;
  try {
    if (r.search) {
      if (!KEY) throw new Error('PEXELS_API_KEY secret is not set');
      if (!slug.test(r.prefix || '')) throw new Error('bad prefix');
      const count = Math.min(Math.max(Number(r.count) || 4, 1), 10);
      const q = new URLSearchParams({ query: r.search, per_page: String(count), orientation: r.orientation || 'landscape' });
      const res = await fetch(`https://api.pexels.com/v1/search?${q}`, { headers: { Authorization: KEY } });
      if (!res.ok) throw new Error(`Pexels API HTTP ${res.status}`);
      const data = await res.json();
      r.results = [];
      let n = 0;
      for (const p of data.photos || []) {
        n++;
        const file = `${r.prefix}-${n}.jpg`;
        await save(p.id, path.join(root, 'photo-candidates', file));
        r.results.push({ file: `photo-candidates/${file}`, pexels: p.id, photographer: p.photographer, photographer_url: p.photographer_url, page: p.url, alt: p.alt || '' });
        got++;
      }
      if (!r.results.length) throw new Error('no results');
      r.status = 'done';
    } else {
      const id = Number(r.pexels);
      if (!Number.isInteger(id) || !/^[a-z0-9-]+\.jpg$/.test(r.file || '')) throw new Error('bad id or file name');
      const dest = path.join(root, 'public', 'images', r.file);
      if (!(await exists(dest))) { await save(id, dest); got++; }
      r.status = 'done';
    }
  } catch (e) { r.status = 'failed'; r.reason = String(e.message || e); failed++; }
}
await writeFile(reqFile, JSON.stringify(list, null, 1) + '\n');
console.log(`photos downloaded: ${got}, failed: ${failed}`);
