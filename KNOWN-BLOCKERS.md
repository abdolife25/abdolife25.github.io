# Known blockers and decided dead ends

Read this before asking Abdelrahman for any API key, account, connector or setup step.
Add a line the same day a new dead end is found, so nothing is asked twice.

| Thing | Status | What we do instead | Since |
|---|---|---|---|
| Pexels API key | Pexels has paused new API key issuance, so the repo has no `PEXELS_API_KEY`. Pexels stays a main photo source (Abdelrahman, 23 Dec). | Worked around without a key: (1) Claude searches pexels.com with WebFetch and requests candidates by id with `pexels_ids` (downloads need no key); (2) a `"source": "pexels"` search tries the public search page in the Action, but Pexels answers HTTP 403 there (tested 23 Dec), so use way (1). Commons and Openverse fill any gap. Never ask for a Pexels key. | 23 Dec 2026 |
| Openverse | Often answers HTTP 429 (too many requests). | Retry later, or use `"source": "commons"`. | Dec 2026 |
| Buffer | Only one organization allowed. abdolife is for Insecto, travello for Voyagelo. | Pinterest's own scheduler, or the travello Buffer. | 22 Dec 2026 |
| Ahrefs API (connector) | Our Ahrefs plan is the free Webmaster Tools plan: API calls such as projects and Search Console keywords answer "Insufficient plan". | Read Search Console directly in Chrome (signed in), Performance report filtered by page. | 23 Dec 2026 |
| Supermetrics Search Console | No Search Console connection in the Supermetrics team. | Same: Search Console in Chrome. | 23 Dec 2026 |
