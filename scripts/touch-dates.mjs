// Run before a push that changes the text of guides: sets updatedDate to today on every guide that differs from origin/main,
// so the visible date, dateModified and the sitemap match the real change. Usage: node scripts/touch-dates.mjs [base]
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const base = process.argv[2] || 'origin/main';
const now = new Date().toISOString().slice(0, 16) + ':00Z';
const files = execSync(`git diff --name-only --diff-filter=M ${base} -- src/content/posts`).toString().split('\n').filter(Boolean);
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const t = /^updatedDate:/m.test(s) ? s.replace(/^updatedDate:.*$/m, `updatedDate: "${now}"`) : s.replace(/^(pubDate:.*)$/m, `$1\nupdatedDate: "${now}"`);
  writeFileSync(f, t);
}
console.log(`${files.length} guide(s) dated ${now}`);
