// Flight fares for the Trip Cost Radar, kept in the price database at src/data/prices/_flights.json
// (the site serves it as /data/fares.json). Run by the monthly price update (prices.yml) and by the
// Monday/Thursday fare refresh (fares.yml). Needs TRAVELPAYOUTS_TOKEN.
//
// Source: the cheapest CACHED round-trip fare (Aviasales data via Travelpayouts) for each origin -> destination
// pair. Cached fares are searches other travellers made in the last few days: a guide to what is cheap, not a live
// quote, and the site labels them that way. Every fare keeps its travel dates (depart, back) and the day we found it.
// Only trips that leave within the next WINDOW days count, so the Radar never shows a fare for a date a year away
// or one that has already gone. For each pair it asks once per calendar month in the window and keeps the cheapest
// trip of 5 to 10 nights (the Radar plans about a week); only if there is none, the cheapest of 4 to 14 nights.
// A pair the API fails on keeps its previous fare only while that fare's departure is still inside the window.
// The run appends a "Flight fares" section to reports/prices/<date>.md.
import fs from 'node:fs';

const cfg = JSON.parse(fs.readFileSync(new URL('../fares-config.json', import.meta.url)));
const DB = 'src/data/prices/_flights.json';
const WINDOW = 90, MIN_FARES = 10, NIGHTS = [5, 10], NIGHTS_WIDE = [4, 14];
const token = process.env.TRAVELPAYOUTS_TOKEN;
if (!token) { console.error('TRAVELPAYOUTS_TOKEN is not set'); process.exit(1); }
const base = process.env.FARES_API || 'https://api.travelpayouts.com/aviasales/v3/prices_for_dates';
const today = process.env.FARES_TODAY || new Date().toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const first = addDays(today, 1), last = addDays(today, WINDOW);
const inWindow = (f) => !!f && f.depart >= first && f.depart <= last;
const nightsOf = (f) => f.back ? Math.round((Date.parse(f.back) - Date.parse(f.depart)) / 864e5) : 0;
const fits = (f, [lo, hi]) => f.nights >= lo && f.nights <= hi;
const months = [];
for (let d = first.slice(0, 7); d <= last.slice(0, 7);) {
  months.push(d); const [y, m] = d.split('-').map(Number);
  d = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

const old = fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : { fares: {} };
const out = {
  updated: today, currency: 'usd', window: { from: first, to: last, days: WINDOW },
  source: 'Aviasales cached round-trip fares via Travelpayouts (searches made in the last few days, not live quotes)',
  origins: cfg.origins, fares: {},
};
let found = 0, kept = 0, none = 0, errors = 0;
for (const o of Object.keys(cfg.origins)) {
  out.fares[o] = {};
  for (const [key, code] of Object.entries(cfg.dests)) {
    if (code === o) continue;
    let best = null, wide = null, failed = false;
    for (const mon of months) {
      const u = `${base}?origin=${o}&destination=${code}&departure_at=${mon}&one_way=false&currency=usd&sorting=price&limit=30&unique=false`;
      try {
        const r = await fetch(u, { headers: { 'X-Access-Token': token } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        for (const f of j?.data ?? []) {
          const c = { price: Math.round(Number(f.price)), depart: (f.departure_at || '').slice(0, 10), back: (f.return_at || '').slice(0, 10), airline: f.airline || '' };
          c.nights = nightsOf(c);
          if (!(c.price > 0) || !inWindow(c)) continue;
          if (fits(c, NIGHTS) && (!best || c.price < best.price)) best = c;
          if (fits(c, NIGHTS_WIDE) && (!wide || c.price < wide.price)) wide = c;
        }
      } catch (e) { failed = true; console.warn(`${o}->${code} ${mon}: ${e.message}`); }
      await new Promise((r) => setTimeout(r, Number(process.env.FARES_DELAY_MS ?? 250)));
    }
    best = best || wide;
    const prev = old.fares?.[o]?.[key];
    if (best) { out.fares[o][key] = { ...best, found: today }; found++; }
    else if (failed && inWindow(prev)) { out.fares[o][key] = { found: old.updated, ...prev }; kept++; errors++; }
    else { none++; if (failed) errors++; }
  }
}
console.log(`fares found ${found}, kept from last run ${kept}, none in the next ${WINDOW} days ${none}, pairs with errors ${errors}`);
if (found < MIN_FARES) { console.error('Too few fares came back; keeping the previous fares.'); process.exit(1); }
fs.writeFileSync(DB, JSON.stringify(out, null, 1) + '\n');

// Report: what moved since the last run.
const moved = [], gone = [], added = [];
for (const o of Object.keys(out.fares)) for (const k of Object.keys(cfg.dests)) {
  const a = old.fares?.[o]?.[k], b = out.fares[o][k];
  if (a && b && a.price !== b.price) moved.push({ o, k, a, b, ch: (b.price - a.price) / a.price });
  else if (a && !b) gone.push(`${o}→${k}`);
  else if (!a && b) added.push(`${o}→${k}`);
}
moved.sort((x, y) => Math.abs(y.ch) - Math.abs(x.ch));
const pct = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
const lines = ['', '## Flight fares (Trip Cost Radar)', '',
  `${found} fares found for trips leaving ${first} to ${last}; ${kept} kept from the last run after an error; ${none} pairs with no fare in that window. Previous fares were from ${old.updated ?? 'never'}.`,
  `${moved.length} fares changed, ${added.length} pairs gained a fare, ${gone.length} lost one.`,
  '', 'Biggest moves:', ...moved.slice(0, 15).map((r) => `- ${r.o}→${r.k}: $${r.a.price} (leaving ${r.a.depart || '?'}) → $${r.b.price} (leaving ${r.b.depart}) ${pct(r.ch)}`)];
if (gone.length) lines.push('', 'No fare in the window any more: ' + gone.join(', '));
const rep = `reports/prices/${today}.md`;
fs.mkdirSync('reports/prices', { recursive: true });
const head = fs.existsSync(rep) ? fs.readFileSync(rep, 'utf8').replace(/\n## Flight fares \(Trip Cost Radar\)[\s\S]*$/, '') : `# Price update ${today}\n`;
fs.writeFileSync(rep, head.trimEnd() + '\n' + lines.join('\n') + '\n');
