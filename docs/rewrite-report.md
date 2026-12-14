# Old-post 2027 rewrite: final QA report

Checked 14 December 2026 on branch `draft/old-posts-2027` (queue item 20). Prices are counted in `src/data/prices/<post>.json`. Photos are credited images in the post body.

## One line per item

| # | URL | Plan row | Prices in DB | Photos |
|---|-----|----------|-------------:|--------|
| 1 | /romania-trip-cost.html | Coverage, Romania: build trip-cost page, merge 2 old posts (things to do in romania KD 5) | 74 | 6 |
| 2 | /things-to-do-in-bucharest.html | Keywords: things to do in bucharest 10K-100K, KD 3 | 57 | 7 (more needed) |
| 3 | /cambodia-itinerary.html | Keywords: cambodia itinerary KD 0, angkor wat tickets 10K-100K | 79 | 6 |
| 4 | /dubai-luxury-hotels.html | Coverage, Dubai: splurge post (luxury hotels dubai KD 20) | 51 | 5 (more needed) |
| 5 | /croatia-trip-cost.html (edited) | Keywords: Croatia camping + best beaches in Croatia, strengthen country page | 79 | 9 (more needed) |
| 6 | /croatia-villa-rental.html | Coverage, Croatia: splurge post (villa rental croatia KD 5) | 59 | 5 (more needed) |
| 7 | /best-things-to-do-in-thailand.html | Content Plan #23 (demand 24,071) | 75 | 9 (more needed) |
| 8 | /best-things-to-do-in-vietnam.html | Content Plan #91 (demand 16,126) | 95 | 7 (more needed) |
| 9 | /vietnam-itinerary.html | Coverage, Vietnam: build trip-cost page (vietnam itinerary KD 0) | 80 | 5 |
| 10 | /best-things-to-do-in-indonesia.html | Content Plan #70 (demand 18,870) | 90 | 10 |
| 11 | /best-things-to-do-in-uk.html | Content Plan #38 (demand 49,093) | 93 | 12 |
| 12 | /best-things-to-do-in-canada.html | Content Plan #42 (demand 19,194) | 86 | 12 |
| 13 | /things-to-do-in-oslo.html | Content Plan #109 (demand 9,220) | 79 | 10 |
| 14 | /caribbean-all-inclusive-resorts.html | Coverage, Caribbean: splurge post (KD 12) | 75 | 7 (more needed) |
| 15 | /italy-all-inclusive-resorts.html | Coverage, Italy: splurge post (KD 0) | 53 | 5 (more needed) |
| 16 | /spain-all-inclusive-resorts.html | Coverage, Spain: splurge post (KD 2) | 57 | 6 (more needed) |
| 17 | /best-beaches-in-italy.html | Content Plan #105 (demand 5,919) | 64 | 10 |
| 18 | /cheapest-places-to-travel.html | Keywords: cheapest places to travel 10K-100K, KD 28 | 119 | 7 |
| 19 | (spare slot) | Nothing failed or left claimed | – | – |
| 20 | (final QA) | This report | – | – |

Total: 18 pages, 1,365 prices in the database. "More needed" means the item's note names specific places with no usable free photo yet. Every post still has 5 or more credited photos.

## Checks

- **Clean build:** `rm -rf node_modules/.astro .astro && npm run build` gives 182 pages, "Complete!", and 62 redirect pages.
- **Redirects:** 64 rules in `public/_redirects`. Every target exists in `dist`, there are no chains, and every non-wildcard source except `/sitemap.xml` has a redirect page.
- **Links to deleted URLs:** none in the built HTML. The only match in `src` is the Japan post's `oldPath` frontmatter (metadata, not a link).
- **Other broken internal links:** `/plans/nepal.pdf` and `/plans/romania.pdf` were missing, so the download buttons on /plans.html returned 404. Both PDFs are now generated with `scripts/make-plan-pdfs.mjs`. The other plan PDFs were left as they were.
- **Price database:** every rewritten post has its JSON, and every `{{p:N}}` token has an entry. The Romania DB had one orphan (#73, a FAQ line removed later), which is now deleted. `node scripts/prices/apply.mjs` runs clean: 0 posts updated, 0 flagged.
- **Photos site-wide:** 237 image files are used in posts, and no file appears in two posts. The pHash scan (imagehash, distance 8 or less) over all 239 images in posts, pages and data found no near-identical pair. The closest is 16, and the homepage hero's two sizes at 0 are the same photo by design. Nothing needed replacing.
- **Museum of the Future:** `scripts/tiqets-links.mjs` now skips venues marked `closed`, so it no longer re-adds the link to the Dubai budget post (reported in items 8-17).
- **Merge check:** a local test merge of this branch into `origin/main` had no conflicts (nothing was pushed to main).

## Left for the owner

- Photos still wanted for the places named in the notes of items 2, 4, 5, 6, 7, 8, 14, 15 and 16.
- `/cheapest-places-to-travel.html` copies figures from the guides, so the monthly price run updates it separately and the numbers can drift (see the item 18 note).
- Roman Baths prices change on 19 December 2026; recheck the UK page.
