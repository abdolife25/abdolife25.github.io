// Downloads Pexels photos in GitHub Actions (the Claude workspace cannot reach image hosts).
// scripts/photo-requests.json holds a list of requests of two kinds:
//  1. Known photo:  { "pexels": 8385841, "file": "india-humayuns-tomb-delhi.jpg" }
//     -> public/images/<file>
//  2. Search:       { "search": "Wat Pho Bangkok", "prefix": "thailand-wat-pho", "count": 4, "source": "auto" }
//     source: "pexels" (needs the PEXELS_API_KEY secret), "commons" (Wikimedia Commons, no key;
//     only CC0, public domain, CC BY and CC BY-SA files are kept) or "auto" (default: Pexels first,
//     then Commons, then Openverse (Flickr and other CC images, commercial use and changes allowed),
//     to fill up to <count>). "openverse" alone is also accepted. Downloads the top <count> landscape results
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
const UA = 'voyagelo-photo-bot/1.0 (https://www.voyagelo.com; contact@voyagelo.com)';
const OPEN = /^(cc0|public domain|pd|cc by(-sa)? \d(\.\d)?( [a-z]+)?|cc by(-sa)?)$/i;
const strip = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
async function saveUrl(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).rotate().resize({ width: 1000, height: 1400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 75, mozjpeg: true }).toFile(dest);
}
async function commons(query, count) {
  const q = new URLSearchParams({ action: 'query', format: 'json', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: String(count * 3), prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '2000', origin: '*' });
  const res = await fetch(`https://commons.wikimedia.org/w/api.php?${q}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Commons HTTP ${res.status}`);
  const pages = Object.values((await res.json()).query?.pages || {}).sort((a, b) => a.index - b.index);
  const out = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0]; const m = ii?.extmetadata || {};
    const lic = strip(m.LicenseShortName?.value);
    if (!ii || !OPEN.test(lic) || (ii.width || 0) < 1000) continue;
    out.push({ url: ii.thumburl || ii.url, page: ii.descriptionurl, author: strip(m.Artist?.value) || 'Unknown', license: lic, license_url: m.LicenseUrl?.value || '', alt: strip(m.ImageDescription?.value).slice(0, 200), title: p.title });
    if (out.length >= count) break;
  }
  return out;
}
async function openverse(query, count) {
  // Openverse (WordPress Foundation): Flickr and other CC images; only licences that allow commercial use and changes.
  const q = new URLSearchParams({ q: query, license_type: 'commercial,modification', page_size: String(count * 3), size: 'large', mature: 'false' });
  const res = await fetch(`https://api.openverse.org/v1/images/?${q}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`Openverse HTTP ${res.status}`);
  const out = [];
  for (const r of (await res.json()).results || []) {
    const lic = `${r.license === 'cc0' || r.license === 'pdm' ? r.license.toUpperCase() : 'CC ' + String(r.license).toUpperCase()} ${r.license_version || ''}`.trim();
    if (!/^(CC0|PDM|CC BY(-SA)?( [\d.]+)?)$/.test(lic) || (r.width || 0) < 1000) continue;
    out.push({ url: r.url, page: r.foreign_landing_url, author: r.creator || 'Unknown', license: lic, license_url: r.license_url || '', alt: r.title || '', title: r.title || '', provider: r.provider });
    if (out.length >= count) break;
  }
  return out;
}
async function save(id, dest) {
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2000`;
  const res = await fetch(url, { headers: { 'User-Agent': 'voyagelo-photo-bot' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await sharp(buf).rotate().resize({ width: 1000, height: 1400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 75, mozjpeg: true }).toFile(dest);
}
let got = 0, failed = 0;
await mkdir(path.join(root, 'photo-candidates'), { recursive: true });
for (const r of list) {
  if (r.status === 'done') continue;
  try {
    if (r.search) {
      if (!slug.test(r.prefix || '')) throw new Error('bad prefix');
      const count = Math.min(Math.max(Number(r.count) || 4, 1), 10);
      // Pexels stopped issuing new API keys (Dec 2026) and this repo has none: a "pexels" search falls back to auto (Commons, then Openverse).
      const src = (r.source === 'pexels' && !KEY) ? 'auto' : (r.source || 'auto');
      r.results = []; const notes = [];
      let n = 0;
      if ((src === 'pexels' || src === 'auto') && KEY) {
        const q = new URLSearchParams({ query: r.search, per_page: String(count), orientation: r.orientation || 'landscape' });
        const res = await fetch(`https://api.pexels.com/v1/search?${q}`, { headers: { Authorization: KEY } });
        if (!res.ok) notes.push(`Pexels API HTTP ${res.status}`);
        else for (const p of (await res.json()).photos || []) {
          const file = `${r.prefix}-${++n}.jpg`;
          await save(p.id, path.join(root, 'photo-candidates', file));
          r.results.push({ file: `photo-candidates/${file}`, source: 'pexels', pexels: p.id, photographer: p.photographer, photographer_url: p.photographer_url, page: p.url, alt: p.alt || '' });
          got++;
        }
      }
      if ((src === 'commons' || src === 'auto') && r.results.length < count) {
        for (const c of await commons(r.search, count - r.results.length)) {
          const file = `${r.prefix}-${++n}.jpg`;
          try { await saveUrl(c.url, path.join(root, 'photo-candidates', file)); } catch (e) { n--; continue; }
          r.results.push({ file: `photo-candidates/${file}`, source: 'commons', author: c.author, license: c.license, license_url: c.license_url, page: c.page, alt: c.alt, title: c.title });
          got++;
        }
      }
      if ((src === 'openverse' || src === 'auto') && r.results.length < count) {
        try {
          for (const c of await openverse(r.search, count - r.results.length)) {
            const file = `${r.prefix}-${++n}.jpg`;
            try { await saveUrl(c.url, path.join(root, 'photo-candidates', file)); } catch (e) { n--; continue; }
            r.results.push({ file: `photo-candidates/${file}`, source: 'openverse', provider: c.provider, author: c.author, license: c.license, license_url: c.license_url, page: c.page, alt: c.alt, title: c.title });
            got++;
          }
        } catch (e) { notes.push(String(e.message || e)); }
      }
      if (notes.length) r.notes = notes.join('; ');
      if (!r.results.length) throw new Error('no results' + (notes.length ? ` (${notes.join('; ')})` : ''));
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
