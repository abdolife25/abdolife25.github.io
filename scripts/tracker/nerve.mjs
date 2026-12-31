// Builds nerve.json for the nerve map in the Routine tracker (artifact GBPt2V7j97LHCQ5wSkXX8b).
// Run after every push to main, on a fresh build of it, then publish the file to that artifact as nerve.json.
//   npm run build && node scripts/tracker/nerve.mjs <out file>
// Links are read from the built pages, so tables and sections filled in at build time count too.
// Not counted: the automatic "Keep planning" cards, menus and tag pages.
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const DIR = 'src/content/posts', out = process.argv[2] || 'nerve.json';
if (!fs.existsSync('dist/index.html')) throw new Error('Run "npm run build" first.');
const REGION = ['Europe', 'Asia', 'Americas', 'Middle East'], SKIP = ['Budget Travel', 'Splurge', ...REGION];
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const pages = fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => {
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8'), [, fm, ...rest] = raw.split(/^---$/m), body = rest.join('---');
  const g = (k) => fm.match(new RegExp(`^${k}: "?([^"\\n]+)`, 'm'))?.[1];
  const labels = JSON.parse(fm.match(/^labels: (.*)$/m)[1]), id = g('path'), html = fs.readFileSync(path.join('dist', id), 'utf8');
  const art = html.slice(html.indexOf('<article'), html.indexOf('</article>')).split('<div class="share"')[0];
  return { id, title: g('title').replace(/\{\{[^}]*\}\}/g, '…'), place: labels.find((l) => !SKIP.includes(l)) || 'Worldwide', region: labels.find((l) => REGION.includes(l)) || 'Worldwide',
    pub: g('pubDate').slice(0, 10), upd: (g('updatedDate') || g('pubDate')).slice(0, 10), words: body.replace(/<[^>]+>|\]\([^)]*\)|[*#|]/g, ' ').split(/\s+/).filter(Boolean).length,
    img: g('heroImage'), aff: (body.match(/\/go\//g) || []).length, to: [...new Set([...art.matchAll(/<a [^>]*href="(?:https:\/\/www\.voyagelo\.com)?(\/[a-z0-9-]+\.html)/g)].map((m) => m[1]))] };
});
const by = new Map(pages.map((p) => [p.id, p])), edges = [];
pages.forEach((p) => p.to.forEach((t) => { if (by.has(t) && t !== p.id) edges.push([p.id, t]); }));
const has = new Set(edges.map((e) => e.join('>'))), hubs = {}, cut = [];
pages.forEach((p) => { const h = `/${slug(p.place)}-trip-cost.html`; if (by.has(h)) hubs[p.place] = h; });
pages.forEach((p) => { const h = hubs[p.place]; if (!h || h === p.id) return;
  if (!has.has(`${h}>${p.id}`)) cut.push([h, p.id]);
  if (!has.has(`${p.id}>${h}`)) cut.push([p.id, h]); });
const data = { at: new Date().toISOString(), commit: execSync('git rev-parse --short origin/main').toString().trim(), pages: pages.map(({ to, ...p }) => p), edges, cut, hubs };
fs.writeFileSync(out, JSON.stringify(data));
const inn = (id) => edges.filter((e) => e[1] === id).length;
console.log(`${pages.length} pages, ${edges.length} links, ${cut.length} missing hub links, ${pages.filter((p) => !inn(p.id)).length} with no link in; ${data.commit}`);
