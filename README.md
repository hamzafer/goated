# goated

The best things people built with Claude, picked from X every day. Live at [hamzafer.github.io/goated](https://hamzafer.github.io/goated/).

## How a day gets published

The goated bot writes `data/YYYY-MM-DD.json` (and updates `data/featured.json`) and pushes to `main`. The push runs `.github/workflows/deploy-pages.yml`, which builds the site with Astro and publishes it to GitHub Pages. The bot only ever touches `data/`; every page is built from those files.

## Run locally

    npm ci
    npm run dev

## Day file format

`date` must match the filename. `title` and `intro` are kept in the data but not shown: the site is one running collection, not numbered issues. Picks are shown in `rank` order (ties keep file order, missing ranks go last) and numbered 1 to n, with number one set large at the top. A pick without a `title` is skipped.

    {
      "date": "2026-11-28", "title": "...", "intro": "...",
      "picks": [{
        "rank": 1, "title": "...",
        "creator": {"handle": "someone", "name": "Name (optional)"},
        "why": "1-2 casual sentences",
        "stats": {"likes": 0, "views": 0, "reposts": 0},     // exactly as the X API returns
        "post_id": "123", "post_url": "https://x.com/someone/status/123",
        "image": "https://pbs.twimg.com/... (optional)",
        "artifact_url": "optional", "artifact_label": "optional",
        "repo_url": "optional", "prompt": "optional, only if shown in the thread", "prompt_url": "optional",
        "model": "optional", "from_hamza": "liked | bookmarked | null", "note": "optional"
      }]
    }

Never invent numbers, links or prompts. Only include them if the post or its thread shows them. Links that are not `http(s)` are dropped from the page.

`data/featured.json` maps post id to the day it was featured, so later days skip repeats. The site ignores it.

## Stack

Astro (static output), plain CSS, Archivo. No client-side JavaScript.

Each pick is shown as a card. Its frame colour (rarity) comes from the post's views on X: Legendary 1M+, Epic 100K+, Rare 10K+, Common below that. Number one is the large foil card at the top.
