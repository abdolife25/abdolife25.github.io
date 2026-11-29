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
if (process.env.ALL) {
  for (const dir of ['src/content/posts', 'src/content/pages']) files.push(...readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => `${dir}/${f}`));
} else {
  const { BEFORE, AFTER } = process.env;
  const range = BEFORE && !/^0+$/.test(BEFORE) ? `${BEFORE} ${AFTER || 'HEAD'}` : 'HEAD~1 HEAD';
  files = execSync(`git diff --name-only --diff-filter=AM ${range}`).toString().split('\n').filter((f) => /^src\/content\/(posts|pages)\/.+\.md$/.test(f));
}
const urls = [...new Set(files.map(pathOf).filter(Boolean))].map((p) => `https://${HOST}${p}`);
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
