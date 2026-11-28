# goated artifacts

A living collection of the best Claude builds on X, synced daily by Grok and sorted by momentum. Live at [hamzafer.github.io/goated](https://hamzafer.github.io/goated/).

## How updates work

The Grok bot writes `data/YYYY-MM-DD.json` (and updates `data/featured.json`) and pushes to `main`. The push runs `.github/workflows/deploy-pages.yml`, which builds the static Astro site and publishes it to GitHub Pages.

The site merges and deduplicates all `data/YYYY-MM-DD.json` files by `post_id` into one collection, auto-sorting by **Hot** (engagement, recency, and 24h view delta), **Top views**, **Most liked**, and **Newest**.

## Run locally

```sh
npm ci
npm run dev
```

## Day file format

`date` must match the filename. Re-including an existing `post_id` in a newer day's file refreshes its stats and automatically computes the 24h view delta.

```json
{
  "date": "2026-11-28",
  "picks": [{
    "rank": 1,
    "title": "...",
    "creator": { "handle": "someone", "name": "Name (optional)" },
    "why": "1-2 casual sentences",
    "stats": { "likes": 0, "views": 0, "reposts": 0, "views_delta_24h": 0 },
    "post_id": "123",
    "post_url": "https://x.com/someone/status/123",
    "post_date": "2026-11-28T12:00:00Z",
    "image": "https://pbs.twimg.com/... (optional)",
    "category": "Maps | Games | Motion | 3D | Slides | Apps (optional, auto-inferred)",
    "artifact_url": "optional",
    "artifact_label": "optional",
    "repo_url": "optional",
    "prompt": "optional",
    "prompt_url": "optional",
    "model": "optional",
    "from_hamza": "liked | bookmarked | null",
    "note": "optional"
  }]
}
```

## Stack

Astro (static output), vanilla CSS, Space Grotesk + DM Sans, zero framework runtime.
