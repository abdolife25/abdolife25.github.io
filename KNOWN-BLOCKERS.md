# Known blockers and decided dead ends

Read this before asking Abdelrahman for any API key, account, connector or setup step.
Add a line the same day a new dead end is found, so nothing is asked twice.

| Thing | Status | What we do instead | Since |
|---|---|---|---|
| Pexels API key | Pexels has paused new API key issuance. The repo has no `PEXELS_API_KEY` and none can be created. | Photo searches use Wikimedia Commons (title searches such as `intitle:Railay` work best) and Openverse. A `"source": "pexels"` request falls back to those automatically. Old Pexels photos already on the site stay. | 23 Dec 2026 |
| Openverse | Often answers HTTP 429 (too many requests). | Retry later, or use `"source": "commons"`. | Dec 2026 |
| Buffer | Only one organization allowed. abdolife is for Insecto, travello for Voyagelo. | Pinterest's own scheduler, or the travello Buffer. | 22 Dec 2026 |
