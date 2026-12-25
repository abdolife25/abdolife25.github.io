// Cheapest places ranking. One rule everywhere: the mid-point of each guide's own 7-day, tight-budget total (no flights).
// It is rebuilt from the guides' cost tables and price database at every build, so a price update that changes the
// order changes the homepage top 5, the ranking table, the "one by one" sections and the line in each guide by itself.
import fs from 'node:fs'; import path from 'node:path';
import { costTable } from './tripcost.mjs';

// key -> name, continent (for "cheapest in Europe") and the cheapest or best-value months, as each guide states them.
const PLACES = {
  thailand: ['Thailand', 'Asia', 'June to October'], nepal: ['Nepal', 'Asia', 'June to September (monsoon)'],
  vietnam: ['Vietnam', 'Asia', 'March, April, September, October'], cambodia: ['Cambodia', 'Asia', 'May, June, September to November'],
  india: ['India', 'Asia', 'April to June (very hot)'], romania: ['Romania', 'Europe', 'May, June, September'],
  'cancun-riviera-maya': ['Cancún and the Riviera Maya, Mexico', 'Americas'], mexico: ['Mexico (Mexico City and Oaxaca)', 'Americas'],
  egypt: ['Egypt', 'Africa', 'June to August (very hot)'], dubai: ['Dubai', 'Middle East'], 'canary-islands': ['Tenerife, Canary Islands', 'Europe'],
  'balearic-islands': ['Balearic Islands, Spain', 'Europe'], portugal: ['Portugal', 'Europe'], japan: ['Japan', 'Asia'], spain: ['Spain', 'Europe'],
  croatia: ['Croatia', 'Europe'], greece: ['Greece', 'Europe'], italy: ['Italy', 'Europe'],
};
export const RANKED = /^\/(?:([a-z-]+)-trip-cost|(vietnam|cambodia)-itinerary)\.html$/;
export const keyOf = (p) => { const m = p.match(RANKED); return m ? m[1] ?? m[2] : ''; };
const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
export const money = (r) => (Math.round(r[0]) === Math.round(r[1]) ? 'about ' + usd(r[0]) : `${usd(r[0])}–${Math.round(r[1]).toLocaleString('en-US')}`);
const mid = (r) => (r[0] + r[1]) / 2, div = (r, n) => r.map((v) => v / n);

let cache = null;
export function rankList() {
  if (cache) return cache;
  const posts = path.resolve('src/content/posts'), prices = path.resolve('src/data/prices'), out = [];
  for (const f of fs.readdirSync(posts).filter((x) => x.endsWith('.md'))) {
    const raw = fs.readFileSync(path.join(posts, f), 'utf8'), url = raw.match(/^path: "(.*)"/m)?.[1] ?? '', key = keyOf(url);
    if (!key) continue;
    const db = JSON.parse(fs.readFileSync(path.join(prices, f.replace(/\.md$/, '.json')), 'utf8'));
    const body = raw.replace(/\{\{p:(\d+)\}\}/g, (_, i) => db.items[i].text), t = costTable(body);
    if (!t?.total || !t.stay || !t.food) throw new Error(`[ranking] ${f}: no 7-day cost table to rank`);
    if (!PLACES[key]) throw new Error(`[ranking] ${key}: add its name and continent to PLACES in src/lib/ranking.mjs`);
    const nights = Number(body.match(/^\| Beds[^|]*\((\d) (?:hotel )?nights\)/m)?.[1] ?? 6), [name, region, months] = PLACES[key];
    out.push({ key, name, region, months, guide: url, image: raw.match(/^heroImage: "(.*)"/m)?.[1] ?? '', week: t.total.tight, weekMid: t.total.mid,
      day: div(t.total.tight, 7), dayMid: div(t.total.mid, 7), bed: div(t.stay.tight, nights), food: div(t.food.tight, 7), inCalc: true });
  }
  out.sort((a, b) => mid(a.week) - mid(b.week) || mid(a.weekMid) - mid(b.weekMid)).forEach((d, i) => { d.pos = i + 1; });
  return (cache = out);
}

// Tags for posts: {{rank:1.name}} by position, {{rank:italy.week}} by place, plus count, last, europe and mid1 (cheapest at mid-range).
const FIELD = { name: (d) => d.name, pos: (d) => String(d.pos), week: (d) => money(d.week), mid: (d) => money(d.weekMid), day: (d) => money(d.day), daymid: (d) => money(d.dayMid) };
const pick = (id, L) => /^\d+$/.test(id) ? L[id - 1] : id === 'last' ? L[L.length - 1] : id === 'europe' ? L.find((d) => d.region === 'Europe')
  : /^mid\d$/.test(id) ? [...L].sort((a, b) => mid(a.weekMid) - mid(b.weekMid))[id[3] - 1] : L.find((d) => d.key === id);
const table = (L) => `<div class="table-wrap"><table><thead><tr><th>Rank</th><th>Destination</th><th>7 days, tight budget</th><th>Per day</th><th>7 days, mid-range</th><th>Per day</th></tr></thead><tbody>${
  L.map((d) => `<tr><td>${d.pos}</td><td><a href="${d.guide}">${d.name}</a></td><td>${money(d.week)}</td><td>${money(d.day)}</td><td>${money(d.weekMid)}</td><td>${money(d.dayMid)}</td></tr>`).join('')}</tbody></table></div>`;
export function fillRanks(text, where = '') {
  if (!text || !text.includes('rank')) return text;
  const L = rankList();
  // sections written between <!--rank:key--> and <!--/rank--> are put in ranking order: the first five, then the rest
  if (text.includes('<!--rank-top-->')) {
    const blocks = {};
    text = text.replace(/<!--rank:([a-z-]+)-->([\s\S]*?)<!--\/rank-->/g, (_, k, b) => { blocks[k] = b; return ''; });
    const head = (d, n) => (blocks[d.key] ?? `<h3>${d.name}</h3><p>A week costs ${money(d.week)} on a tight budget. See <a href="${d.guide}">the full ${d.name} guide</a> for every price.</p>`)
      .replace(/(<h3[^>]*>)[\s\S]*?<\/h3>/, (_, h3) => `${h3}${n ? n + '. ' : ''}${d.name}: ${money(d.week)} for a week</h3>`);
    text = text.replace('<!--rank-top-->', () => L.slice(0, 5).map((d) => head(d, d.pos)).join('\n')).replace('<!--rank-rest-->', () => L.slice(5).filter((d) => blocks[d.key]).map((d) => head(d, 0)).join('\n'));
  }
  return text.replace(/<p>\{\{rank:table\}\}<\/p>|\{\{rank:table\}\}/g, () => table(L)).replace(/\{\{rank:count\}\}/g, String(L.length))
    .replace(/\{\{rank:([a-z0-9-]+)\.([a-z]+)\}\}/g, (all, id, f) => {
      const d = pick(id, L); if (!d || !FIELD[f]) throw new Error(`[ranking] ${where}: unknown tag ${all}`);
      return FIELD[f](d);
    });
}
