# Monthly price run (research collector)

This is the instruction sheet for the monthly price run on voyagelo.com. Abdelrahman approved on
4 Dec 2026 that this run updates prices and publishes them **without asking him** (no "push" needed).

## How the price system works
- Every price in the guides lives in `src/data/prices/<post>.json`. Posts carry `{{p:ID}}` tags that the
  build replaces with the stored text. Never edit prices in the posts themselves.
- Exchange rates are refreshed by the GitHub workflow `prices.yml` on the 1st (and the 15 Dec trial).
  Do not touch exchange rates here.
- Flight fares for the Trip Cost Radar live in the same database, in `src/data/prices/_flights.json`
  (section "flight fares": per departure city and destination, the cheapest cached round-trip fare with its
  travel dates `depart`/`back`, the airline and the day it was `found`). Only trips leaving in the next 90 days
  are kept. `node scripts/prices/fetch-fares.mjs` refreshes them from Aviasales cached data via Travelpayouts
  (needs the `TRAVELPAYOUTS_TOKEN` secret) and adds a "Flight fares" section to the day's report. It runs in
  `prices.yml` with the exchange rates (monthly) and in `fares.yml` (Monday and Thursday). The site serves the
  file as `/data/fares.json`. Do not research fares by hand. Departure cities and destinations are in
  `scripts/fares-config.json`.
- `node scripts/prices/apply.mjs` applies research results, keeps table totals equal to their rows,
  makes repeated totals (title, intro, FAQ) follow them, updates "Prices checked" and writes a report.

## Steps
1. `git pull` on `main` (the clone is `abdolife25/abdolife25.github.io`). Run `node scripts/prices/worklist.mjs`.
   It writes one worklist per post to `src/data/prices/_work/`.
2. Research each post (one sub-agent per post works well, all in parallel). For each worklist:
   - Check every row that is not marked "do not research". Use reliable, current sources: official
     ticket, transport and government pages first; then hostel/hotel listings and recent travel-cost
     guides. Use the price for the season the sentence describes.
   - Local-currency rows: report the LOCAL amount(s) (`local`). Dollar-only rows: report dollars (`usd`).
     Give the same number of values the price has now (a range has two).
   - A table row that is an estimate built from other prices (for example "Food $22–35") changes only
     if the unit prices behind it changed; then give `usd` and `"source": "derived from items 16, 17, 18"`.
   - Never guess. If you cannot confirm a price, put its id in `notFound`. If it is still right, put
     its id in `confirmed`.
3. Write `src/data/prices/_incoming/<post>.json`:
   ```json
   { "post": "<post>", "checked": "YYYY-MM-DD",
     "updates": { "23": { "local": [16], "source": "https://…", "note": "Palma dorm now €16" },
                  "6":  { "usd": [18, 34], "source": "derived from items 23, 24, 25" } },
     "confirmed": ["16", "17"], "notFound": ["40"] }
   ```
4. Run `node scripts/prices/apply.mjs` then `npm run build`. The build must pass. Read
   `reports/prices/<date>.md`. Changes over 25% or without a source are NOT applied: they are listed
   as flagged and stay at the old price.
5. Rebuild the trip plan PDFs so they carry the new prices:
   `NODE_PATH=$(npm root -g) node scripts/make-plan-pdfs.mjs` (after the build). Each must stay 4 pages.
6. Commit everything (database, posts' updatedDate, report, PDFs) to `main` with the message
   `Monthly price update <date>` and push. The push deploys the site.
7. If the Claude Docs tools are available, add one row to the "Daily Log" sheet of
   "Voyagelo Team To-Do & KPI Log" (https://claude.ai/artifact/RvGkGJ6pFv46bwwf1MQees): date, a one-line
   summary (prices changed, flagged, posts checked), owner Claude, task 130. Then send Abdelrahman a short
   summary with the flagged prices, if any.

## Rules
- Freshness rule: a guide whose prices were not re-checked for 90 days shows "Prices being re-checked".
  A guide's "Prices checked" date moves only when at least 60% of its prices were confirmed or updated.
- All prices on the site are in US dollars, with local prices where they matter.
