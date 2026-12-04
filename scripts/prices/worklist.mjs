// Write one plain worklist per post for the monthly research run: every price the researcher should check,
// with the sentence it sits in (other prices shown as they read today). Output: src/data/prices/_work/<post>.md
import fs from 'node:fs'; import path from 'node:path';
const DIR = 'src/data/prices', OUT = path.join(DIR, '_work'); fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2];
for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.startsWith('_'))) {
  const db = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  if (only && !db.post.includes(only)) continue;
  const show = (t) => t.replace(/\{\{p:(\d+)\}\}/g, (_, id) => db.items[id]?.text ?? '?');
  const lines = [`# ${db.path} (currency ${db.currency}, last checked ${db.checked})`, '',
    'id | kind | price as shown | where | sentence', '---|---|---|---|---'];
  for (const [id, it] of Object.entries(db.items)) {
    if (!it.parts) continue;
    const role = it.alias ? `repeat of ${it.alias.of} (do not research)` : it.table?.total ? 'table total (do not research)' : it.table ? `table "${it.table.label}" column ${it.table.col}` : it.native ? 'set in US dollars' : it.where;
    const kind = it.parts.some((p) => p.side === 'local') ? `local ${db.currency}` : 'USD';
    lines.push(`${id} | ${kind} | ${it.text} | ${role} | ${show(it.context).replace(/\|/g, '/')}${it.section ? ` (section: ${it.section})` : ''}`);
  }
  fs.writeFileSync(path.join(OUT, db.post + '.md'), lines.join('\n') + '\n');
}
console.log('worklists in', OUT);
