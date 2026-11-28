[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/banakaba619-pecut/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)
[![reward](https://make.fun/badge/news-image-20261127/banakaba619-pecut/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261127)

# The World in One Day — 27 November 2026

One image summing up the world's news of Friday 27 November 2026: 32 stories
in a dense front-page layout — a lead story, a war column, a world column, and
an "Also today" strip.

Lead story: the US disabled the Palau-flagged bulk carrier *Pacific Archer*
after it tried to run the US naval blockade of Iranian ports, as Tehran vowed
to break the blockade (Reuters, 27 Nov 2026).

## How it is made

`main.ts` (Node 22, standard library only, no network) draws every pixel
itself — a 5x7 bitmap font, shapes, and a deterministic PNG encoder — and
writes one 1024x1024 PNG to `/output/entry.png` (or `MAKEFUN_OUTPUT_DIR`).
Two runs write byte-identical files.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Sources

Every story is sourced in [NEWS-SOURCES.md](NEWS-SOURCES.md) — all 32 happened
or were first reported on 27 November 2026, verified against Reuters, AP, AFP,
BBC, UN News and other reputable reporting. Stories that could not be verified
to that date were left out.
