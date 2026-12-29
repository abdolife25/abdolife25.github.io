import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync } from 'node:fs';
// Sitemap lastmod = the page's last real change: updatedDate, pubDate or "Prices checked" date, whichever is newest.
const lastmod = {};
for (const dir of ['src/content/posts', 'src/content/pages']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const t = readFileSync(`${dir}/${f}`, 'utf8'); const fm = t.split('---')[1] || '';
    const path = fm.match(/^path:\s*"([^"]+)"/m)?.[1]; if (!path) continue;
    const ds = [fm.match(/^pubDate:\s*"?([^"\n]+)/m)?.[1], fm.match(/^updatedDate:\s*"?([^"\n]+)/m)?.[1]];
    const chk = t.match(/(?:Prices checked|last checked) (\d{1,2} [A-Z][a-z]+ \d{4})/)?.[1]; if (chk) ds.push(chk + ' 12:00 UTC');
    const dates = ds.filter(Boolean).map((x) => new Date(x)).filter((x) => !isNaN(x));
    if (dates.length) lastmod[path] = new Date(Math.max(...dates)).toISOString();
  }
}

import { rehypeLinks } from './src/lib/rehype-links.mjs';
import { rehypeFaq } from './src/lib/rehype-faq.mjs';

export default defineConfig({
  site: 'https://www.voyagelo.com',
  // Blogger URLs end in .html; 'file' format writes /2024/05/x.html exactly.
  build: { format: 'file' },
  trailingSlash: 'never',
  // Pages are fetched in the background when a visitor points at a link, so clicks feel instant.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [sitemap({
    filter: (page) => !page.includes('/go/') && !page.includes('/p/start-blogging-now') && !page.includes('/check-your-email') && !page.includes('/email-confirmed') && !page.includes('/plans'),
    // Pages are written as /x.html, so list that exact URL (matches the canonical tag).
    serialize: (item) => {
      const u = new URL(item.url);
      if (u.pathname !== '/' && !u.pathname.endsWith('.html') && !u.pathname.endsWith('/')) item.url = u.origin + u.pathname + '.html';
      const lm = lastmod[new URL(item.url).pathname]; if (lm) item.lastmod = lm;
      return item;
    },
  })],
  markdown: { rehypePlugins: [rehypeLinks, rehypeFaq] },
});
