# Task: build a small headless page reader that reuses the user's CentBrowser login

Work only in the current directory (`tools/reader`). Node 20+, ESM, plain JavaScript with JSDoc. Only dependency: `puppeteer-core`, already installed in the parent project. Aim for under 350 lines in total, excluding tests.
Browser: `D:/Program/CentBrowser/chrome.exe` (overridable with env `READER_BROWSER`). Never use another browser.

## Why
Reading many pages in the user's visible browser is slow. We want fast, accurate, parallel reading of pages the user can already open, for personal use.

## API (`index.mjs`)
`openReader({ domains, mode = 'headless', port = 9222, concurrency = 3, gapMs = [800, 1500] })` → `{ read, readMany, stats, close }`

- mode `headless`: connect to the running CentBrowser at 127.0.0.1:port, take cookies for `domains` only (exact domain or subdomain), disconnect, then launch CentBrowser headless with a temporary profile and put the cookies in an incognito browser context.
- mode `window`: open one new window in the user's running browser and read there, one page at a time. Never touch, list, read or close the user's own tabs. Close only pages we created, including after an error or Ctrl+C.
- `read(url, recipe)`: recipe = `{ ready, extract, complete, scroll }`. `ready` and `extract` run in the page. `ready` is awaited rather than using fixed sleeps. `scroll` (optional max count) loads lazy content until the item count stops growing. `complete(result)` checks quality; if false, re-read once, then return the result with `incomplete: true`. A missing `ready` is a failure, never an empty success.
- `readMany(items, recipe, { file, onProgress })`: results keyed by URL, saved atomically to a JSON file (write temp, then rename) after each page, resumable: finished pages are skipped, failed and incomplete ones are retried on the next run. One failure must not stop the rest.
- Refuse URLs outside `domains`, and stop if a redirect leaves them.
- Block images, media and fonts by default. Per-page timeout; one retry on network errors with backoff.
- `stats()`: pages, retries, incomplete, failures, pages per minute.

## Safety rules (hard requirements)
- Cookies stay in memory. Never log them, write them to a file, or include them in errors. Delete the temporary profile on close, on error and on SIGINT.
- Read only: no clicks on like, follow, post or message controls; only GET navigation.
- Do NOT disguise the browser: no user-agent override, no stealth plugin, no `navigator.webdriver` patching, no fingerprint changes, no proxy, no CAPTCHA solving.
- On HTTP 401, 403 or 429, a login wall, or a verification page: stop every worker at once, keep saved progress, throw `BlockedError` with `.url`, `.status`, and a plain message suggesting `mode: 'window'` or asking the user to complete the check. Do not retry a blocked site.
- The pacing gap applies per site across all workers, so raising concurrency cannot remove it.

## CLI (`cli.mjs`)
`node cli.mjs <url...> [--window] [--domain x] [--out file.json] [--text]` reads pages with a default recipe (title, main text, links). Exit code 2 when blocked.

## Tests (`reader.test.mjs`, node:test)
Use a local HTTP server on 127.0.0.1 and a separate throwaway CentBrowser instance that you launch yourself with its own temporary profile and a free debugging port. Do NOT connect to port 9222 and do not read the user's profile folder: that is the user's real, logged-in browser.
Cover: login cookie reused; cookies of other domains not taken; late-loading content; incomplete then retried; resume after interruption; 403 stops all workers; redirect off-domain refused; images blocked; temp profile removed; window mode leaves existing tabs alone; the cookie value never appears in output or files.
Stop every browser you start, by its own process id only.

## Finish
A short README.md in Chinese: usage, both modes, limits. Run the tests. Final message: what works, test results, what you could not verify. Be honest about anything that failed or was not run.
