// Downloads requested Pexels photos into public/images. Runs in GitHub Actions,
// where the internet is open (the Claude workspace cannot reach image hosts).
// Request file: scripts/photo-requests.json = [{ "pexels": 8385841, "file": "india-humayuns-tomb-delhi.jpg" }]
import { readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const reqFile = path.join(root, 'scripts', 'photo-requests.json');
const list = JSON.parse(await readFile(reqFile, 'utf8'));
let got = 0, failed = 0;
for (const r of list) {
  if (r.status === 'done') continue;
  const id = Number(r.pexels);
  if (!Number.isInteger(id) || !/^[a-z0-9-]+\.jpg$/.test(r.file || '')) { r.status = 'failed'; r.reason = 'bad id or file name'; failed++; continue; }
  const dest = path.join(root, 'public', 'images', r.file);
  if (await access(dest).then(() => true, () => false)) { r.status = 'done'; continue; }
  const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=2000`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'voyagelo-photo-bot' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await sharp(buf).rotate().resize({ width: 1600, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(dest);
    r.status = 'done'; got++;
  } catch (e) { r.status = 'failed'; r.reason = String(e.message || e); failed++; }
}
await writeFile(reqFile, JSON.stringify(list, null, 1) + '\n');
console.log(`photos downloaded: ${got}, failed: ${failed}`);
