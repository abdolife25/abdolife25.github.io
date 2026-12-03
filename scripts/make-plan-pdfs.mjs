// Turns each dist/plans/<key>.html into public/plans/<key>.pdf (and dist/plans/<key>.pdf).
// Run after `npm run build`:  node scripts/make-plan-pdfs.mjs   (needs Playwright)
import { createServer } from 'node:http';
import { readFile, readdir, mkdir, copyFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const { chromium } = req('playwright'); // local or global install (NODE_PATH)
const sharp = req('sharp'); // comes with Astro
// Photos are shrunk for the PDF (about 1200 px wide, JPEG 66) so each plan stays small to download.
const shrink = (buf) => sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true }).jpeg({ quality: 66, mozjpeg: true }).toBuffer();

const DIST = 'dist', OUT = 'public/plans';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    let b = await readFile(join(DIST, p)); let type = types[extname(p)] || 'application/octet-stream';
    if (p.startsWith('/images/') && !p.startsWith('/images/brand/') && /\.(jpe?g|png|webp)$/i.test(p)) { b = await shrink(b); type = 'image/jpeg'; }
    res.writeHead(200, { 'content-type': type }); res.end(b);
  }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
await mkdir(OUT, { recursive: true });
const keys = (await readdir(join(DIST, 'plans'))).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, ''));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.route(/^(?!http:\/\/localhost)/, (r) => r.abort());
for (const k of keys) {
  await page.goto(`http://localhost:${port}/plans/${k}.html`, { waitUntil: 'load' });
  await page.pdf({ path: join(OUT, `${k}.pdf`), format: 'A4', printBackground: true, preferCSSPageSize: true });
  await copyFile(join(OUT, `${k}.pdf`), join(DIST, 'plans', `${k}.pdf`));
  console.log('plan pdf:', k);
}
await browser.close(); server.close();
