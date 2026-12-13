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

## Opening (owner's feedback, 13 Dec)
- The hero photo opens the article automatically: set `heroImage` to a wide, inviting photo of the destination that also appears in the body with its credit (the layout moves it to the top).
- First body paragraph: ONE factual hook sentence that makes the reader want to go (a striking, checkable fact about the place, no hype words). Then the bold answer line with the key price. Never put the hook after the answer, and never more than one sentence.
- Do not add budget-calculator boxes or links; the layout adds the Trip Cost Radar box itself.
- Tables: only a last row that starts with Total, Per day or Summary gets highlighted, automatically. Don't end a table with a bold row that isn't a total.

## Writing rules
- Plain, short sentences. Explain any local word in brackets. No hype words ("ultimate", "breathtaking", "paradise").
- Site voice: an explorer's guide for budget travelers. Two tiers only: **tight budget** and **mid-range**. No 10–14 day totals.
- Every guide has a "## Places most visitors miss" section (3–5 real, specific places with how to get there).
- Sections a cost guide needs: bold summary line; the "*Prices checked …*" line; inline CTA; "## What X costs per day (2027)" table; "## What 7 days costs in X" table; sight ticket table (local currency + USD); "### The route, day by day" with "#### Days 1–2: City"; "## Places most visitors miss"; "## Cheapest time to go"; "## Planning X from your country"; "## Frequently asked questions" (5 bold-question lines, auto turned into FAQ schema); "## Book it".
- Where a flight-delay situation is natural (e.g. long-haul, connections), you may add one tip line pointing to Compensair: `[Compensair](/go/compensair.html?s=<post>)` only if that /go/ page exists in `src/pages/go` or `public/_redirects`; otherwise skip.
- Use 2027 in title and seoTitle. `pubDate` keeps the old post's date; `updatedDate` is the run's date.
- `description` must be 155 characters or fewer (the build enforces it).
## Photos (at least 4-6 per post, more where the post covers many places; all credited, free only)
- Free photos only: Pexels (Pexels licence) first, then Wikimedia Commons, then Openverse (Flickr and other open-licence images). Only CC0, public domain, CC BY and CC BY-SA are kept; the Action drops NC, ND and other licences. Never Google Images, hotel or booking-site photos, Getty, iStock, Shutterstock, Alamy, Unsplash+ or any paid or watermarked image, and never AI-generated pictures of real places.
- The workspace shell cannot reach image hosts, so GitHub Actions downloads them (`.github/workflows/fetch-photos.yml`, runs on every push that changes `scripts/photo-requests.json`).
- Ask by search, one request per place, for every main place in the post (header plus each main sight or area): add `{ "search": "<place, city, country>", "prefix": "<country>-<place>", "count": 4 }` to `scripts/photo-requests.json`, commit and push. Within a few minutes the Action downloads up to 4 candidates per place into `photo-candidates/` and writes each candidate's photographer, page link and Pexels alt text into `results`. If you already know a Pexels photo ID, `{ "pexels": <id>, "file": "<name>.jpg" }` downloads it straight into `public/images/`.
- `git pull --rebase origin draft/old-posts-2027`, then LOOK at each candidate with the Read tool. Use one only if it clearly shows that exact place (its landmark, coastline or building), never a look-alike. Move each chosen file with `git mv photo-candidates/<file> public/images/<country>-<place>.jpg`; delete the rest with `git rm`.
- Captions: `![alt text](/images/<file>)` then for Pexels `*Place, City, Country · Photo: [Photographer](<page link>) on [Pexels](https://www.pexels.com)*`, for Commons and Openverse `*Place, City, Country · Photo: [Author](<page link>), [<license>](<license_url>), via Wikimedia Commons*` (or `via Flickr` / the result's `provider`). Set `heroImage` to the best one.
- Search requests use `"source": "auto"` (Pexels first, then Commons, then Openverse). For a named hotel, resort or small landmark, Commons usually has it when Pexels does not.
- Hotels, villas and resorts: use a Commons photo of the property itself when one exists under an open licence; otherwise use photos of the area (Palm Jumeirah, a Brač bay) captioned as the area, never as a hotel.
- Never reuse a photo that another post already uses (grep `src/content/posts` for the file name), and never use two near-identical shots in one post. Each post gets its own photos.
- Rhythm like the Thailand post: about one photo every 250-350 words, placed right after the sight or place it shows; every sight with a Tiqets or Klook link gets a photo where a free one exists.
- Minimum 4 photos per post, aim for 6. If a search returns nothing usable, try a wider or local-language name once (Zlatni Rat -> "Bol Brač beach"); if still nothing, set the item's `"photos": "needed"` and list the missing places in its note. If the Action reports "PEXELS_API_KEY secret is not set", fall back to WebSearch `site:pexels.com <place>` + WebFetch for IDs.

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
