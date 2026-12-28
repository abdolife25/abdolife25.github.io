# Voyagelo Pinterest plan (approved direction, 22 Dec 2026)

Source data: the **Pinterest** tab of the Voyagelo task sheet (Pinterest Trends, US, Dec 2025 – Dec 2026).

## Goal and how we measure it
- Goal: traffic to our guides that converts through our affiliate partners.
- Weekly KPIs (Friday report): Pinterest impressions, saves, outbound clicks (Pinterest Analytics); sessions with `utm_source=pinterest` and their `affiliate_click` events (GA4); bookings per partner (Travelpayouts, Tiqets, CJ).

## Pareto rule (80/20)
- 13 of 55 Pinterest terms (24%) carry 79% of search volume: Japan, Italy, Mexico, London, Greece, Barcelona, Spain, Thailand, Egypt, Dubai, India, Bali, Norway. **At least 80% of pins go to these**, every one has a live page.
- The rest only when its "Pin from" month has come (Amalfi, Lake Como, Santorini, Mallorca, Cinque Terre from April; Dolomites from July).
- January is the peak planning month for most terms: pin hardest from now to the end of February.

## Daily output: 3 pins at 8:00 Cairo
- 2 static pins (the site's design: full photo, red kicker, white headline, yellow number, yellow button, navy voyagelo.com bar) + 1 motion pin (8 s, same design animated).
- Pick destinations from the Top 20% rows in rotation: the one pinned least recently first; never the same destination twice in one day.
- Hooks, rotated: **real total** ("Japan, 7 days: $452"), **cheapest month** ("Italy is cheapest in January"), **free vs paid** (sights that cost nothing vs worth paying), **problem and fix** (delay compensation, eSIM cost). Numbers only from our own pages and price database; never invented.
- Titles lead with the place name (that is what Pinterest users search), then the number. Description: 2–3 sentences with the real prices, then natural keywords from the Pinterest tab.

## Links: 80/20
- 80% of pins link to our guide (`?utm_source=pinterest&utm_medium=pin&utm_campaign=<static|motion>&utm_content=<pin id>`).
- 20% link straight to a partner whose program allows social traffic (checked 22 Dec: Yesim, Trip.com, GetRentacar, Klook, Compensair, Kiwitaxi, Airalo, AirHelp, WeGoTrip, Go City, Tiqets). Full links only (tp.media format, never short tpx.lv/tp.st links), Travelpayouts sub ID `pin-<pin id>`, and "Affiliate link" at the start of the description.

## Boards
- One keyword board per destination: "<Place> Travel on a Budget" (first: Japan Travel on a Budget, 22 Dec). Create the board the first time a destination is pinned.

## Motion test (hypothesis)
- H1: motion pins get at least 1.5× the outbound-click rate (outbound clicks ÷ impressions) of static pins.
- Method: 1 motion + 2 static pins a day for 4 weeks; compare by destination pairs. Decide on 22 January 2027: keep motion if H1 holds, otherwise static only.
- First motion pin: Japan, 7 days, $452 (published 22 Dec 2026, board Japan Travel on a Budget).

## Rules
- Photos: only the site's own credited free-licence photos. No AI images of real places, no Google Images, no hotel or booking-site photos.
- No names or personal data in links.
- Each day the run saves the pins as **Pinterest drafts** (title, description, link, board filled in) and reports them; they go public when Abdelrahman taps Publish or says "publish pins" in chat.
- Log every pin in the Pinterest tab (Pin status) and the Daily Log.

## Weekly bulk scheduling (from 23 Dec 2026, approved by Abdelrahman)
- Once a week, plan 21 pins (7 days x 3: 2 static + 1 motion) in scripts/pins/weeks/<first-day>.json, render them, and check every image.
- Host the files on the orphan branch `pins-media` (folder YYYY-MM/), public at https://raw.githubusercontent.com/abdolife25/abdolife25.github.io/pins-media/<YYYY-MM>/<id>.<jpg|mp4>. That branch is not the website.
- Write the Pinterest bulk CSV (Title, Media URL, Pinterest board, Thumbnail "00:07" for video, Description, Link, Publish date in UTC, Keywords). Times: 13:00, 17:00, 21:00 UTC (15:00, 19:00, 23:00 Cairo). Boards are created automatically.
- Upload once at Pinterest Settings > Bulk create Pins. Pins take about 2 hours to be created.
- About 20% of pins link straight to a partner (Klook via tp.media with sub_id=pin-<id>, Tiqets direct partner link) with "Affiliate link." at the start of the description.

## Weekly run (from 28 Dec 2026)
- Every Monday: schedule the next 7 days (Thursday to Wednesday), 21 pins. First pin date = the day after the last scheduled pin. Never overlap or leave a gap.
- Copy the newest scripts/pins/weeks/<date>-plan.py, change dates, places and hooks, take every number from the live guide, run it (writes the .json and .csv), render, look at every image, push the files to `pins-media`, check every media address answers 200, then upload the CSV once.
- Crop check: the landmark in the photo must be the one named on the pin. Use pos and size in the plan file (for example pos='45% 100%', size='auto 150%') to lift a landmark above the text.
