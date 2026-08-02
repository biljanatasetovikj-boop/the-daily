# The Daily — Stacks

A daily edition of five things worth your attention, drawn from real RSS feeds on
three topics: **intercultural competence at work · remote work · non-relocating
professionals**. No feed, no infinite scroll, no view counts. Five cards, then
you're done. Yesterday's edition stays in the archive.

## How it works

- `api/_feeds.js` — the curated list of RSS feeds, each tagged to a topic. **This
  is the one file to edit** to change what the app pulls.
- `api/_lib.js` — fetches all feeds server-side (no CORS issues), parses RSS/Atom,
  filters to on-topic items, and freezes a deterministic 5-item edition per day.
- `api/edition.js` — the endpoint the app reads. `GET /api/edition` = today;
  `?date=YYYY-MM-DD` = a past edition; `?list=1` = the archive index.
- `api/cron.js` — run daily by Vercel Cron (5am UTC, see `vercel.json`) so each
  day's edition is frozen from a fresh feed pull.
- `public/` — the installable PWA (the phone app).

If feeds are unreachable, it degrades gracefully to a curated fallback pool so an
edition is never empty.

## Deploy (5 minutes)

1. Put this folder in a git repo (or drag it into vercel.com/new).
2. `npm i -g vercel` then `vercel --prod` from this directory.
3. Open the URL on your phone → Share → **Add to Home Screen**.

That's it. The cron freezes a new edition every morning; the archive fills itself.

## Make the archive durable (optional)

The archive currently lives in memory (fine for a prototype). To keep every past
edition permanently, add **Vercel KV** or **Upstash Redis** and replace the
`ARCHIVE` Map in `edition.js` / `cron.js` with `kv.get(key)` / `kv.set(key, ...)`.
About ten lines.

## Tuning the content

- **Add a feed:** one line in `api/_feeds.js`.
- **Change topics/keywords:** `TOPIC_KEYWORDS` in the same file filters broad
  publications (like HBR) down to only on-topic pieces.
- **Edition size:** `EDITION_SIZE` in `api/_lib.js` (default 5).
