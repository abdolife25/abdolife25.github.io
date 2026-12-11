# Old-post 2027 rewrite: rules for each scheduled run

Read this whole file before writing. The queue is `scripts/rewrite-queue.json`.

## Evidence rule (owner's standing instruction)
Every choice on a page must rest on the SEO strategy, keyword statistics or real data you checked today: the page type and title come from the plan row, every price and fact from a named source, every "best" or ranking from data (demand, prices, ratings, distances), never from habit or memory. If no data backs a choice, say so in the queue item's "reason" field instead of guessing.

## Audience
Voyagelo targets travellers worldwide, writing in English. Any keyword check uses Keyword Planner with all locations and English for volume, and the Ahrefs free Keyword Difficulty checker for difficulty. Never make a keyword with KD above 30 the title or H1 target of a page (a new site needs 50+ linking domains for those); it may appear in a heading or section only.

## The SEO plan decides the page
Each queue item names the plan row it is built for ("plan"), the target title ("title") and the required depth ("must"). These come from the owner's keyword analysis in the Voyagelo task sheet (Content Plan, Keywords and Coverage tabs). Do not change the page type, title target or URL. Use the target keyword in the title, the first sentence and one H2. Things-to-do list pages must cover: ranked list with real prices and booking tips, time needed, free options, a one-day route, common mistakes, FAQ.

## Model posts (copy the structure, voice and markup exactly)
- Cost guide: `src/content/posts/2026--12--nepal-on-a-budget-trip-cost.md` and `2026--11--india-on-a-budget-trip-cost.md`
- Things-to-do guide: `src/content/posts/2026--11--yogyakarta-java-things-to-do.md`
- Splurge posts: keep `labels` including "Splurge"; open with one line saying this is a splurge pick for readers with a bonus and link the budget country page.

## Writing rules
- Plain, short sentences. Explain any local word in brackets. No hype words ("ultimate", "breathtaking", "paradise").
- Site voice: an explorer's guide for budget travelers. Two tiers only: **tight budget** and **mid-range**. No 10–14 day totals.
- Every guide has a "## Places most visitors miss" section (3–5 real, specific places with how to get there).
- Sections a cost guide needs: bold summary line; the "*Prices checked …*" line; inline CTA; "## What X costs per day (2027)" table; "## What 7 days costs in X" table; sight ticket table (local currency + USD); "### The route, day by day" with "#### Days 1–2: City"; "## Places most visitors miss"; "## Cheapest time to go"; "## Planning X from your country"; "## Frequently asked questions" (5 bold-question lines, auto turned into FAQ schema); "## Book it".
- Where a flight-delay situation is natural (e.g. long-haul, connections), you may add one tip line pointing to Compensair: `[Compensair](/go/compensair.html?s=<post>)` only if that /go/ page exists in `src/pages/go` or `public/_redirects`; otherwise skip.
- Use 2027 in title and seoTitle. `pubDate` keeps the old post's date; `updatedDate` is the run's date.
- `description` must be 155 characters or fewer (the build enforces it).
## Photos (3–6 per guide, all credited)
- The workspace shell cannot reach image hosts, so photos are downloaded by GitHub Actions (`.github/workflows/fetch-photos.yml`). If that file does not exist on the branch, skip new photos: keep the old images and set `"photos": "needed"` on the item.
- Free photos only (the site's strategy): Pexels photos under the Pexels licence. Never Getty, iStock, Shutterstock, Alamy, Unsplash+ or any paid or watermarked image.
- Find photos with WebSearch (`site:pexels.com <place>`) and open each photo page with WebFetch to get the photo ID (the number in `pexels.com/photo/<id>/`) and the photographer's name. Only use photos that clearly show the named place.
- Add each to `scripts/photo-requests.json`: `{ "pexels": <id>, "file": "<country>-<place>.jpg" }` (lowercase, hyphens, .jpg). Commit and push: the Action downloads them into `public/images/` on this branch within a few minutes and commits them.
- In the post, use the model posts' markup: `![alt text](/images/<file>)` then `*Place, Country · Photo: [Name](https://www.pexels.com/photo/<id>/) on [Pexels](https://www.pexels.com)*`. Set `heroImage` to the best one.
- Before your final push, `git pull --rebase origin draft/old-posts-2027` (the Action may have committed). Check `scripts/photo-requests.json` shows `"status": "done"` for your files; if any are "failed", pick another photo. If the Action has not finished after about 10 minutes, keep the old images, set the queue item's `"photos": "pending"` and carry on; the build does not fail on missing images, so check that the image files exist before you reference them.

## Prices (the most important part)
- Every price must come from a source you found today with WebSearch/WebFetch. Never estimate a fee from memory. Where sources disagree, say so on the page and give both.
- All prices shown in US dollars; ticket tables also show the local price.
- Line 2 of the body must be exactly in this shape: `*Prices checked D Month 2026 against <sources>. All prices are in US dollars, converted at about <local-format rate> (<short note>).*` — the extractor needs the currency key in that clause (`€1`, `lei`, `NPR`, `₹`, `¥`, `dirhams`, `rupiah`, `riel`, `pesos`, `EGP`). Get the rate by WebSearch (the FX API hosts are blocked here).
- If the currency is not yet supported, add it the way RON/NPR/KHR were added (commit `Price scripts: support RON, NPR, KHR`): a `LOCAL` regex in `scripts/prices/lib.mjs`, a `CUR` entry in `scripts/prices/extract.mjs`, the code in `scripts/prices/fetch-rates.mjs` (ECB list if the ECB publishes it, else the er-api list), and an `fxText` case in `scripts/prices/apply.mjs`.
- After writing: `node scripts/prices/extract.mjs <file-name-only.md>`. It moves every price into `src/data/prices/<post-name>.json` and leaves `{{p:N}}` tokens in the post. Check the output says prices > 0 and the totals line looks right.

## Affiliate links
- Attraction links: run `node scripts/tiqets-links.mjs` after writing if the post's sights are in `src/data/tiqets.json` (Tiqets) or `src/data/klook.json` (Klook, used for Japan and Indonesia). Only add new entries to those JSON files with a real product/venue URL you checked.
- CTAs: `/go/hostelworld.html?s=<slug>-inline`, `/go/ovago.html?s=<slug>-inline`, `/go/tiqets.html?s=<slug>-inline`, same markup as the model posts.
- Never use rb.gy or any URL shortener.

## URL changes
- Delete the old file(s) with `git rm`, add `/<old path>.html <new path> 301` to `public/_redirects` for each old path (copy the old `path:` frontmatter value exactly), and fix any internal links in `src/` that pointed to the old path.

## Build and ship (draft only)
- `rm -rf node_modules/.astro .astro && npm run build` must end with "Complete!". Fix errors before committing.
- Commit on branch `draft/old-posts-2027` only and push that branch. NEVER merge to main or push main: the owner publishes by typing "push".
