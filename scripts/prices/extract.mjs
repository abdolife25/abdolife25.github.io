// One-off migration: move every price in the chosen posts into src/data/prices/<post>.json
// and leave a {{p:ID}} tag in its place. Run once; re-running on a migrated post does nothing.
import fs from 'node:fs'; import path from 'node:path';
import { amountRegex, templateOf } from './lib.mjs';

const POSTS = 'src/content/posts', DB = 'src/data/prices';
const files = process.argv.slice(2);
const CUR = [['$1 = $1', 'USD'], ['€1', 'EUR'], ['pesos', 'MXN'], ['dirhams', 'AED'], ['EGP', 'EGP'], ['₹', 'INR'], ['¥', 'JPY'], ['rupiah', 'IDR'], ['lei', 'RON'], ['NPR', 'NPR'], ['riel', 'KHR'], ['baht', 'THB'], ['dong', 'VND'], ['£1', 'GBP'], ['CAD', 'CAD'], ['NOK', 'NOK']];

for (const f of files) {
  const file = path.join(POSTS, f); let src = fs.readFileSync(file, 'utf8');
  if (src.includes('{{p:')) { console.log('already migrated', f); continue; }
  const fmEnd = src.indexOf('\n---', 4) + 4; let fm = src.slice(0, fmEnd), body = src.slice(fmEnd);
  const noteM = body.match(/^\*Prices checked (\d{1,2} [A-Z][a-z]+ \d{4})(.*)$/m);
  if (!noteM) throw new Error('no price note in ' + f);
  const conv = noteM[2].match(/converted at (.+?)(?=\.(?:\s|\*|$)|;)/);
  const cur = CUR.find(([k]) => conv[1].includes(k))[1];
  const n = conv[1].match(/[\d,]+(?:\.\d+)?/g).map((x) => Number(x.replace(/,/g, '')));
  const usdPerLocal = cur === 'EUR' || cur === 'GBP' ? n[1] : 1 / n[0];
  const checked = new Date(noteM[1] + ' UTC').toISOString().slice(0, 10);
  const items = {}; let k = 0;
  // the note: date and the conversion clause become tags
  const noteLine = noteM[0];
  let newNote = noteLine.replace(noteM[1], '{{checked}}').replace(conv[1], '{{fx}}');
  body = body.replace(noteLine, '\u0000NOTE\u0000');

  const re = amountRegex(cur);
  const sectionAt = (text, idx) => { const h = [...text.slice(0, idx).matchAll(/^#{2,4} (.+)$/gm)].pop(); return h ? h[1] : ''; };
  function scan(text, where) {
    // protected spans: link targets, html tags, image lines, photo captions
    const prot = [];
    for (const r of [/\]\([^)]*\)/g, /<[^>]+>/g, /^!\[.*$/gm, /^\*[^\n]*Photo: [^\n]*$/gm]) for (const m of text.matchAll(r)) prot.push([m.index, m.index + m[0].length]);
    const lines = text.split('\n'); const lineStart = []; let p = 0; for (const l of lines) { lineStart.push(p); p += l.length + 1; }
    const lineOf = (i) => { let lo = 0, hi = lineStart.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStart[mid] <= i) lo = mid; else hi = mid - 1; } return lo; };
    let out = '', last = 0;
    for (const m of text.matchAll(re)) {
      const a = m.index, b = a + m[0].length;
      if (prot.some(([x, y]) => a < y && b > x)) continue;
      const kind = Object.keys(m.groups).find((g) => m.groups[g]);
      const id = String(++k); const { tpl, parts } = templateOf(m[0], kind);
      const li = lineOf(a), line = lines[li];
      const it = { kind, text: m[0], tpl, parts, where, context: line.replace(/\s+/g, ' ').trim().slice(0, 400), section: where === 'body' ? sectionAt(text, a) : '' };
      if (where === 'body' && line.startsWith('|')) {
        let h = li; while (h > 0 && lines[h - 1].startsWith('|')) h--;
        const head = lines[h]; const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        const col = line.slice(0, a - lineStart[li]).split('|').length - 2;
        const tkind = /^\| Cost \(/.test(head) ? 'cost' : /^\| \| Tight budget \| Mid-range \|/.test(head) ? 'day' : 'other';
        const label = cells[0].replace(/\*/g, '');
        it.table = { t: h, kind: tkind, row: li - h, col, label, head: head.split('|').slice(1, -1).map((c) => c.trim()), total: tkind !== 'other' && /^(total|per day)/i.test(label) };
      }
      // fees set in dollars (visas) do not move with the local currency
      if (kind === 'u' && /visa/i.test(text.slice(Math.max(0, a - 90), a))) it.native = 'USD';
      // dollar-only pages (roundups built from our guides' dollar figures) never convert
      if (cur === 'USD') it.native = 'USD';
      items[id] = it; out += text.slice(last, a) + `{{p:${id}}}`; last = b;
    }
    return out + text.slice(last);
  }
  // frontmatter fields that show prices
  fm = fm.replace(/^(title|seoTitle|description): (".*")$/gm, (all, key, val) => `${key}: ${JSON.stringify(scan(JSON.parse(val), key))}`);
  body = scan(body, 'body');
  body = body.replace('\u0000NOTE\u0000', newNote);

  // the same totals repeated elsewhere (headline, FAQ, title) follow the table total
  const totals = Object.entries(items).filter(([, it]) => it.table?.total).sort(([, a], [, b]) => (a.table.kind === 'cost' ? 0 : 1) - (b.table.kind === 'cost' ? 0 : 1));
  for (const [id, it] of Object.entries(items)) {
    if (it.kind !== 'u' || it.table?.total) continue;
    const v = it.parts.map((p) => p.v);
    for (const [tid, t] of totals) {
      const tv = t.parts.filter((p) => p.side === 'usd').map((p) => p.v);
      if (v.length === 2 && v[0] === tv[0] && v[1] === tv[1]) { it.alias = { of: tid, map: [0, 1] }; break; }
      if (v.length === 1 && tv.length === 2 && v[0] === tv[0] && v[0] >= 30) { it.alias = { of: tid, map: [0] }; break; }
    }
  }
  const slug = f.replace(/\.md$/, ''); const pth = (fm.match(/^path: "(.*)"$/m) || [])[1];
  const db = { post: slug, path: pth, currency: cur, fx: { usdPerLocal, text: conv[1], date: checked }, checked, items: { checked: { kind: 'checked', text: noteM[1] }, fx: { kind: 'fx', text: conv[1] }, ...items } };
  fs.writeFileSync(path.join(DB, slug + '.json'), JSON.stringify(db, null, 1) + '\n');
  fs.writeFileSync(file, fm + body);
  const nt = Object.values(items).filter((i) => i.table?.total).length, na = Object.values(items).filter((i) => i.alias).length;
  console.log(`${slug}: ${cur} @${usdPerLocal.toFixed(5)} ${Object.keys(items).length} prices, ${nt} totals, ${na} repeats`);
}
