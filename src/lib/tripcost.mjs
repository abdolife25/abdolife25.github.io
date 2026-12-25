// Fills {{trip:n=9;t=2;s=tight}} tags in a trip-cost guide from that guide's own 6-night cost table.
// Same maths as the Trip Cost Radar (src/pages/tools/trip-cost-radar.astro, cost()): per-night costs scale with
// nights, travel between cities does not. So a FAQ total always equals what the Radar shows for the same trip.
// n = nights, t = travelers, s = tight | mid, only=spend counts food, local transport and sights (no bed, no intercity).
const num = (s) => Number(s.replace(/,/g, ''));
const range = (cell) => { const m = [...cell.replace(/\*/g, '').matchAll(/\$?\s*([\d,]+(?:\.\d+)?)/g)].map((x) => num(x[1])); return m.length ? [m[0], m[1] ?? m[0]] : null; };
const kind = (l) => (/→/.test(l) ? 'intercity' : /^beds/i.test(l) ? 'stay' : /^food/i.test(l) ? 'food' : /sights/i.test(l) ? 'sights' : /^total/i.test(l.replace(/\*/g, '')) ? 'total' : 'move');

export function costTable(body) {
  const lines = body.split('\n'), i = lines.findIndex((l) => /^\| Cost \(/.test(l)), out = {};
  if (i < 0) return null;
  for (let j = i + 2; j < lines.length && lines[j].startsWith('|'); j++) {
    const c = lines[j].split('|').slice(1, -1).map((x) => x.trim()), tight = range(c[1]), mid = range(c[2]);
    if (tight && mid) out[kind(c[0])] = { tight, mid };
  }
  return out;
}
export function tripCost(tbl, { n, t = 1, s = 'tight', only }) {
  const cats = only === 'spend' ? ['food', 'move', 'sights'] : ['stay', 'food', 'move', 'intercity', 'sights'];
  const r = [0, 1].map((i) => {
    let sum = 0, six = 0;
    for (const c of cats) if (tbl[c]) { sum += tbl[c][s][i] * (c === 'intercity' ? 1 : n / 6); six += tbl[c][s][i]; }
    return (sum + (only ? 0 : tbl.total[s][i] - six)) * t;
  }).map(Math.round);
  const m = (x) => '$' + x.toLocaleString('en-US');
  return r[0] === r[1] ? m(r[0]) : `${m(r[0])}–${r[1].toLocaleString('en-US')}`;
}
export function fillTrips(text, body, where) {
  if (!text || !text.includes('{{trip:')) return text;
  const tbl = costTable(body);
  if (!tbl?.total) throw new Error(`[tripcost] ${where}: no cost table for a {{trip:}} tag`);
  return text.replace(/\{\{trip:([^}]+)\}\}/g, (_, q) => {
    const o = Object.fromEntries(q.split(';').map((p) => p.split('=')));
    if (!(+o.n >= 3 && +o.n <= 21)) throw new Error(`[tripcost] ${where}: nights must be 3 to 21 in ${q}`);
    return tripCost(tbl, { n: +o.n, t: +(o.t ?? 1), s: o.s ?? 'tight', only: o.only });
  });
}
