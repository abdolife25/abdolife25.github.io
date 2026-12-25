// Price database: every price in the guides lives in src/data/prices/<post>.json and the posts carry
// {{p:ID}} tags. This file swaps the tags for the stored text when the site is built.
import fs from 'node:fs'; import path from 'node:path';
import { slug as slugify } from 'github-slugger';
import { fillTrips } from './tripcost.mjs';
import { fillRanks } from './ranking.mjs';

const DIR = path.resolve('src/data/prices');
export const STALE_DAYS = 90;
let cache = null;
export function loadPriceDb() {
  if (cache) return cache;
  cache = { byPath: new Map(), byPost: new Map() };
  if (!fs.existsSync(DIR)) return cache;
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    const db = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
    cache.byPath.set(db.path, db); cache.byPost.set(db.post, db);
  }
  return cache;
}
const long = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const isStale = (iso, now = Date.now()) => (now - Date.parse(iso + 'T00:00:00Z')) / 864e5 > STALE_DAYS;

// html: true wraps the price-check note so the browser can mark it stale between builds too
export function resolvePrices(text, db, { html = false } = {}) {
  if (!text || !db || !text.includes('{{')) return text;
  const date = db.items.checked?.text ?? long(db.checked);
  const stale = isStale(db.checked);
  const note = stale ? `Prices being re-checked (last checked ${date})` : `Prices checked ${date}`;
  return text
    .replace(/Prices checked \{\{checked\}\}/g, html ? `<span class="price-check${stale ? ' stale' : ''}" data-checked="${db.checked}" data-date="${date}">${note}</span>` : note)
    .replace(/\{\{checked\}\}/g, date)
    .replace(/\{\{fx\}\}/g, db.items.fx?.text ?? '')
    .replace(/\{\{p:(\d+)\}\}/g, (all, id) => {
      const it = db.items[id];
      if (!it) throw new Error(`[prices] ${db.post}: missing price ${id}`);
      return it.text;
    });
}

// Wrap a content loader so titles, descriptions, bodies and rendered HTML get the stored prices.
export function withPrices(loader) {
  return {
    ...loader,
    name: loader.name + '-with-prices',
    load: async (ctx) => {
      const { byPath, byPost } = loadPriceDb();
      const dbFor = (id, data) => (data?.path && byPath.get(data.path)) || byPost.get(id);
      const deep = (v, db) => typeof v === 'string' ? fillRanks(resolvePrices(v, db)) : Array.isArray(v) ? v.map((x) => deep(x, db)) : v && typeof v === 'object' && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, db)])) : v;
      const store = new Proxy(ctx.store, {
        get(t, prop) {
          // always re-read entries so a price change shows even when the post file did not change
          if (prop === 'get') return () => undefined;
          if (prop === 'set') return (entry) => {
            const db = dbFor(entry.id, entry.data);
            if (db) {
              const priced = resolvePrices(entry.body, db);
              entry = { ...entry, body: fillRanks(fillTrips(priced, priced, entry.id), entry.id) };
              if (entry.rendered) {
                let html = fillRanks(fillTrips(resolvePrices(entry.rendered.html, db, { html: true }), priced, entry.id), entry.id);
                // headings with a price: fix their text and their anchor (the anchor was made from the tag)
                const headings = (entry.rendered.metadata?.headings || []).map((h) => {
                  const raw = String(h.text).replace(/\$\{\$\{p:(\d+)\}\}/g, '{{p:$1}}');
                  if (!raw.includes('{{')) return h;
                  const text = resolvePrices(raw, db), slug = slugify(text);
                  html = html.replaceAll(`id="${h.slug}"`, `id="${slug}"`).replaceAll(`href="#${h.slug}"`, `href="#${slug}"`);
                  return { ...h, text, slug };
                });
                entry.rendered = { ...entry.rendered, html, metadata: entry.rendered.metadata && { ...entry.rendered.metadata, headings } };
              }
            }
            return t.set(entry);
          };
          const v = Reflect.get(t, prop); return typeof v === 'function' ? v.bind(t) : v;
        },
      });
      const parseData = async (args) => ctx.parseData({ ...args, data: deep(args.data, dbFor(args.id, args.data)) });
      return loader.load({ ...ctx, store, parseData });
    },
  };
}
