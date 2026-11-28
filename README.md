# goated

The sickest things people built with Claude, found on X. Daily drops, plain static HTML and CSS, no build step on GitHub.

Live: https://hamzafer.github.io/goated/

## Layout
- `index.html` the latest day
- `day/YYYY-MM-DD/` one page per day
- `archive/` index of every day
- `data/YYYY-MM-DD.json` the data for each day (source of truth)
- `data/featured.json` post id -> day it was featured, so later days skip repeats

## Add a day
Write a day JSON (see format below), then run:

    export GOATED_GITHUB_TOKEN=...   # fine-grained token for this repo
    python3 /home/box/goated-publish/publish.py YYYY-MM-DD day.json

The script validates the file (no em dashes allowed), skips posts already in `featured.json`, writes `data/DATE.json`, regenerates all pages, commits and pushes. It also pushes any unpushed local commits on each run. `--rebuild` regenerates pages from `data/` only, `--push-only` just pushes.

## Day JSON format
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

Never invent numbers, links or prompts. Only include them if the post or its thread shows them.
