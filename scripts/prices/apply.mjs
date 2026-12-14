// Apply a monthly price update to the database, then the build puts the new prices in every post.
//   node scripts/prices/apply.mjs [--fx] [--date YYYY-MM-DD]
//   --fx      re-convert dollar prices with src/data/prices/_rates.json (any move of 1% or more)
//   incoming  research results in src/data/prices/_incoming/<post>.json are applied and then removed
// Rules: a researched change over 25%, or without a source, is NOT applied and is flagged in the report.
// Table totals are always the sum of their rows; the same totals repeated in titles and FAQs follow them.
import fs from 'node:fs'; import path from 'node:path';
import { render } from './lib.mjs';

const DIR = 'src/data/prices', IN = path.join(DIR, '_incoming'), POSTS = 'src/content/posts';
const args = process.argv.slice(2); const flag = (k) => args.includes(k);
const date = args.includes('--date') ? args[args.indexOf('--date') + 1] : new Date().toISOString().slice(0, 10);
const MAX_CHANGE = 0.25, FX_MOVE = 0.01, CHECKED_SHARE = 0.6;
const long = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const rates = flag('--fx') ? JSON.parse(fs.readFileSync(path.join(DIR, '_rates.json'), 'utf8')) : null;
const side = (it, s) => it.parts.filter((p) => p.side === s);
const isUnit = (it) => it.parts && !it.alias && !it.table?.total;
const round = (v, dec) => dec ? Number(v.toFixed(dec)) : Math.round(v);

function fxText(cur, r, rdate, src) {
  const d = long(rdate).replace(/ \d{4}$/, ''); const per = 1 / r;
  const fmt = (v) => v.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const ref = src === 'ECB' ? `the ECB reference rate on ${d}` : `the reference rate on ${d}`;
  switch (cur) {
    case 'EUR': return `about €1 = $${r.toFixed(2)} (${ref} was ${r.toFixed(4)})`;
    case 'JPY': return `about ¥${fmt(per)} = $1 (${ref})`;
    case 'INR': return `about ₹${fmt(per)} = $1 (${ref})`;
    case 'EGP': return `about EGP ${per.toFixed(1)} = $1 (${ref})`;
    case 'MXN': return `about ${per.toFixed(1)} pesos to $1 (${ref})`;
    case 'IDR': return `about ${fmt(Math.round(per / 100) * 100)} rupiah to $1 (${ref})`;
    case 'RON': return `about ${per.toFixed(2)} lei to $1 (${ref})`;
    case 'NPR': return `about NPR ${fmt(per)} = $1 (${ref})`;
    case 'KHR': return `about ${fmt(Math.round(per / 10) * 10)} riel to $1 (${ref})`;
    case 'VND': return `about ${fmt(Math.round(per / 100) * 100)} dong to $1 (${ref})`;
    case 'CAD': return `about CAD ${per.toFixed(2)} = $1 (${ref})`;
    case 'NOK': return `about NOK ${per.toFixed(2)} = $1 (${ref})`;
    case 'GBP': return `about £1 = $${r.toFixed(2)} (${ref} was ${r.toFixed(4)})`;
    case 'THB': return `about ${per.toFixed(1)} baht to $1 (${ref})`;
    case 'USD': return `$1 = $1 (no conversion on this page, because each guide converted its local prices when it was checked)`;
    case 'AED': return `about 3.67 dirhams (AED) per dollar (the dirham is pegged to the dollar)`;
  }
}
// dollars from local prices (pairs) or from the implied local amount (dollar-only prices)
function convert(it, r) {
  const L = side(it, 'local'), U = side(it, 'usd');
  if (!U.length) return;
  if (L.length) U.forEach((u, i) => { u.v = round(L[Math.min(i, L.length - 1)].v * r, u.dec); });
  else U.forEach((u) => { u.v = round(u.imp * r, u.dec); });
}

const report = []; const summary = { date, posts: 0, changed: 0, flagged: 0, fx: [] };
const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.startsWith('_'));
for (const f of files) {
  const file = path.join(DIR, f); const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  const before = Object.fromEntries(Object.entries(db.items).map(([k, it]) => [k, it.text]));
  const lines = []; let touched = false;
  // dollar-only prices remember their local value so repeated conversions never drift
  for (const it of Object.values(db.items)) if (it.parts) for (const p of it.parts) if (p.side === 'usd' && p.imp == null && !side(it, 'local').length) p.imp = p.v / db.fx.usdPerLocal;

  // 1) exchange rates first, so researched dollar prices are read at today's rate
  if (rates && rates.usdPer[db.currency]) {
    const r = rates.usdPer[db.currency], move = r / db.fx.usdPerLocal - 1;
    if (Math.abs(move) >= FX_MOVE) {
      for (const it of Object.values(db.items)) if (isUnit(it) && !it.native) convert(it, r);
      db.fx = { usdPerLocal: r, text: fxText(db.currency, r, rates.date, rates.source[db.currency]), date: rates.date };
      db.items.fx.text = db.fx.text;
      lines.push(`- ${db.currency} moved ${(move * 100).toFixed(1)}%: dollar prices re-converted at ${db.fx.text}`);
      if (!summary.fx.some((x) => x.startsWith(db.currency))) summary.fx.push(`${db.currency} ${(move * 100).toFixed(1)}%`);
    }
  }

  // 2) research results
  const incFile = path.join(IN, f);
  if (fs.existsSync(incFile)) {
    const inc = JSON.parse(fs.readFileSync(incFile, 'utf8'));
    const units = Object.entries(db.items).filter(([, it]) => isUnit(it));
    let ok = new Set(inc.confirmed || []);
    for (const [id, u] of Object.entries(inc.updates || {})) {
      const it = db.items[id];
      if (!it || !isUnit(it)) { lines.push(`- ${id}: skipped (not a unit price)`); continue; }
      const L = side(it, 'local'), U = side(it, 'usd');
      const target = L.length ? L : U, vals = L.length ? u.local : (u.usd ?? u.local);
      if (!Array.isArray(vals) || vals.length !== target.length || vals.some((v) => !(v > 0))) { lines.push(`- ${id} "${it.text}": flagged, bad values ${JSON.stringify(vals)}`); summary.flagged++; continue; }
      if (!u.source) { lines.push(`- ${id} "${it.text}": flagged, no source given`); summary.flagged++; continue; }
      const worst = Math.max(...vals.map((v, i) => Math.abs(v / target[i].v - 1)));
      if (worst > MAX_CHANGE) { lines.push(`- ${id} "${it.text}" → ${JSON.stringify(vals)}: flagged, ${Math.round(worst * 100)}% change, kept the old price (${u.source})`); summary.flagged++; (it.flags ||= []).push({ date, vals, source: u.source, note: u.note || '' }); continue; }
      target.forEach((p, i) => { p.v = round(vals[i], p.dec); if (!L.length) p.imp = vals[i] / db.fx.usdPerLocal; });
      if (L.length) convert(it, db.fx.usdPerLocal);
      it.source = u.source; it.checked = date; ok.add(id);
      if (u.note) it.note = u.note;
    }
    for (const id of ok) if (db.items[id]) db.items[id].checked = date;
    const share = units.filter(([id]) => ok.has(id)).length / Math.max(1, units.length);
    if (share >= CHECKED_SHARE) { db.checked = date; db.items.checked.text = long(date); touched = true; }
    lines.unshift(`- Checked ${Math.round(share * 100)}% of ${units.length} unit prices${share >= CHECKED_SHARE ? `, "Prices checked" date set to ${long(date)}` : ', too few to change the "Prices checked" date'}`);
    if (inc.notFound?.length) lines.push(`- Not found this month (kept as is): ${inc.notFound.join(', ')}`);
    fs.unlinkSync(incFile);
  }

  // 3) table totals = sum of their rows, only when a row changed
  const tables = {};
  for (const it of Object.values(db.items)) if (it.table && it.table.kind !== 'other') (tables[it.table.t] ||= []).push(it);
  for (const rows of Object.values(tables)) {
    for (const tot of rows.filter((x) => x.table.total)) {
      const comps = rows.filter((x) => !x.table.total && x.table.col === tot.table.col && x.table.row < tot.table.row);
      if (!comps.some((c) => c.text !== render(c)) && !comps.some((c) => before[idOf(c)] !== render(c))) continue;
      const U = side(tot, 'usd');
      const sum = (i) => comps.reduce((a, c) => { const cu = side(c, 'usd'); return a + (cu[Math.min(i, cu.length - 1)]?.v ?? 0); }, 0);
      U.forEach((u, i) => { u.v = Math.round(sum(i)); });
    }
  }
  function idOf(it) { return Object.keys(db.items).find((k) => db.items[k] === it); }
  // 4) repeats follow their total
  for (const it of Object.values(db.items)) if (it.alias) {
    const T = side(db.items[it.alias.of], 'usd');
    side(it, 'usd').forEach((u, i) => { u.v = T[it.alias.map[i]].v; });
  }
  // 5) new text
  let changed = 0;
  for (const [id, it] of Object.entries(db.items)) {
    if (!it.parts) continue;
    const t = render(it); if (t !== it.text) { lines.push(`- ${id}: ${it.text} → ${t}`); it.text = t; changed++; }
  }
  if (changed || touched || lines.length) {
    summary.posts++; summary.changed += changed;
    fs.writeFileSync(file, JSON.stringify(db, null, 1) + '\n');
    if (changed || touched) {
      const md = path.join(POSTS, db.post + '.md'); let src = fs.readFileSync(md, 'utf8');
      src = src.replace(/^updatedDate: ".*"$/m, `updatedDate: "${date}T12:00:00Z"`); fs.writeFileSync(md, src);
    }
    report.push(`### ${db.path}\n${lines.join('\n')}`);
  }
}
fs.mkdirSync('reports/prices', { recursive: true });
const head = `# Price update ${date}\n\n${summary.posts} posts updated, ${summary.changed} prices changed, ${summary.flagged} flagged.${summary.fx.length ? ' Exchange-rate moves: ' + summary.fx.join(', ') + '.' : ''}\n\n`;
fs.writeFileSync(`reports/prices/${date}.md`, head + report.join('\n\n') + '\n');
console.log(head.trim());
