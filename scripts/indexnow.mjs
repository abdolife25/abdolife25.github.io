// Tells Bing, Yandex and other IndexNow engines which pages changed (free; Google ignores IndexNow).
// Env: KEY (required), BEFORE/AFTER git shas for a push, or ALL=1 for every page, DRY=1 to only print.
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

const HOST = 'www.voyagelo.com';
const key = process.env.KEY;
if (!key) { console.log('No KEY set; skipping.'); process.exit(0); }

const pathOf = (file) => {
  const fm = readFileSync(file, 'utf8').split('---')[1] || '';
  if (/^noindex:\s*true/m.test(fm)) return null;
  const m = fm.match(/^path:\s*"([^"]+)"/m);
  return m ? m[1] : null;
};
let files = [];
const { BEFORE, AFTER } = process.env;
const range = BEFORE && !/^0+$/.test(BEFORE) ? `${BEFORE} ${AFTER || 'HEAD'}` : 'HEAD~1 HEAD';
const changed = process.env.ALL ? [] : execSync(`git diff --name-only --diff-filter=AM ${range}`).toString().split('\n').filter(Boolean);
// A template change alters every page, so every page in the live sitemap is announced.
const all = process.env.ALL || changed.some((f) => /^src\/(layouts|components|lib)\/|^astro\.config/.test(f));
let extra = [];
if (all) {
  const get = async (u) => (await fetch(u)).text();
  const locs = (x) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  try { for (const u of locs(await get(`https://${HOST}/sitemap-index.xml`))) extra.push(...locs(await get(u))); } catch (e) { console.log('Sitemap not read:', e.message); }
  for (const dir of ['src/content/posts', 'src/content/pages']) files.push(...readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => `${dir}/${f}`));
} else {
  files = changed.filter((f) => /^src\/content\/(posts|pages)\/.+\.md$/.test(f));
  // A price or exchange-rate update changes the page too: map src/data/prices/<post>.json back to its post.
  for (const f of changed.filter((x) => /^src\/data\/prices\/.+\.json$/.test(x))) {
    const post = `src/content/posts/${f.split('/').pop().replace(/\.json$/, '')}.md`;
    try { readFileSync(post); files.push(post); } catch {}
  }
}
const urls = [...new Set([...files.map(pathOf).filter(Boolean).map((p) => `https://${HOST}${p}`), ...extra])];
if (!urls.length) { console.log('No changed pages to submit.'); process.exit(0); }
console.log(`Submitting ${urls.length} URL(s)`); urls.forEach((u) => console.log(' ', u));
if (process.env.DRY) process.exit(0);

const body = JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: urls });
for (let i = 1; i <= 3; i++) {
  try {
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body });
    console.log('IndexNow response:', r.status, await r.text());
    if (r.ok || r.status === 202) break;
  } catch (e) { console.log('IndexNow request failed:', e.message); }
  await new Promise((res) => setTimeout(res, 20000));
}
