// Links the first mention of each attraction in a post to its own ticket page: Tiqets (/go/t/<slug>.html) everywhere,
// Klook (/go/k/<slug>.html) in the countries listed in KLOOK_COUNTRIES. One tours partner per page.
// Only in posts about that country; never inside headings, existing links, HTML blocks, photo captions or the sources line.
// Free or tour-only sights keep their name plain: an honest note with the link ('after') follows the name instead.
// Safe to run again: attractions already linked in a post are skipped.
import fs from 'node:fs'; import path from 'node:path';
const TQ = JSON.parse(fs.readFileSync('src/data/tiqets.json', 'utf8'));
const KL = JSON.parse(fs.readFileSync('src/data/klook.json', 'utf8'));
const KLOOK_COUNTRIES = ['jp', 'id', 'th'];
const DIR = 'src/content/posts', MAX = 8;
const COUNTRY = [['it', /italy|rome|florence|tuscany|puglia|venice/], ['es', /spain|basque|andalusia|seville|barcelona|madrid|granada|balearic|mallorca|ibiza|menorca/], ['pt', /portugal|lisbon|porto|sintra/],
  ['gr', /greece|athens|mykonos|rhodes|cyclades|santorini/], ['eg', /egypt|cairo|luxor/], ['ae', /dubai|abu-dhabi/i], ['mx', /mexico|cancun|yucatan|riviera/],
  ['jp', /japan|tokyo|kyoto/], ['hr', /croatia|dubrovnik|split/], ['ic', /canary|tenerife/], ['in', /india|delhi|jaipur|agra/], ['id', /yogyakarta|java|bali|indonesia/], ['ro', /romania|bucharest/], ['gb', /-in-uk|united-kingdom|britain|london|edinburgh|scotland/], ['ca', /canada|toronto|vancouver|niagara/], ['no', /norway|oslo/], ['th', /thailand|krabi|samui|phuket|bangkok|chiang-mai|koh-|andaman/]];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const report = [];
for (const f of fs.readdirSync(DIR)) {
  const file = path.join(DIR, f); const src = fs.readFileSync(file, 'utf8');
  if (/^draft: true/m.test(src)) continue;
  const fmEnd = src.indexOf('\n---', 4) + 4; const fm = src.slice(0, fmEnd); let body = src.slice(fmEnd);
  const p = (fm.match(/^path: "\/?(.*?)\.html"/m) || [])[1] || f;
  const countries = COUNTRY.filter(([, re]) => re.test(p) || re.test(f.toLowerCase())).map(([c]) => c);
  if (!countries.length) continue;
  const useKlook = countries.some((c) => KLOOK_COUNTRIES.includes(c));
  const DATA = useKlook ? KL : TQ, dir = useKlook ? 'k' : 't';
  const tag = p.replace(/[^a-z0-9-]/gi, '').toLowerCase().slice(0, 50);
  let added = 0; const done = [];
  for (const [slug, t] of Object.entries(DATA)) {
    if (added >= MAX) break;
    if (t.closed || !countries.includes(t.country) || body.includes(`/go/${dir}/${slug}.html`)) continue; // closed: venue shut, never link
    const lines = body.split('\n'); let hit = false;
    // Table rows first (owner's feedback: sights in price tables should be clickable), then the text.
    const order = [...lines.keys()].sort((a, b) => (lines[b].trim().startsWith('|') ? 1 : 0) - (lines[a].trim().startsWith('|') ? 1 : 0) || a - b);
    for (const i of order) {
      if (hit) break;
      const l = lines[i];
      if (/^(#|<|!\[|\|\s*-|\*?Prices checked)/.test(l.trim()) || /photo:/i.test(l) || /^\s*$/.test(l)) continue;
      for (const a of t.aliases) {
        // not part of a longer name ("Acropolis Museum" for the Acropolis), not already inside a link
        const re = new RegExp(`(?<![\\w\\[/-])${a === 'Egyptian Museum' ? '(?<!Grand )' : ''}${esc(a)}(?![\\w])${a === 'Acropolis' ? '(?! (Museum|of Lindos))' : ''}`);
        const m = re.exec(l); if (!m) continue;
        const before = l.slice(0, m.index);
        if ((before.match(/\[/g) || []).length > (before.match(/\]/g) || []).length) continue; // inside link text
        if (/\]\([^)]*$/.test(before) || /<[^>]*$/.test(before) || /\{\{[^}]*$/.test(before)) continue;
        const u = `/go/${dir}/${slug}.html?s=${tag}`;
        lines[i] = t.after ? before + m[0] + t.after.replace('{u}', u) + l.slice(m.index + m[0].length)
                           : before + `[${m[0]}](${u})` + l.slice(m.index + m[0].length);
        hit = true; break;
      }
    }
    if (hit) { body = lines.join('\n'); added++; done.push(slug); }
  }
  if (added) { fs.writeFileSync(file, fm + body); report.push(`${f}: ${done.join(', ')}`); }
}
console.log(report.join('\n') || 'nothing to link');
