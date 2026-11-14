# Freedom From Poverty Foundation — ffpf.org

A rebuild of [ffpf.org](https://ffpf.org/) as a fast, bilingual (English / French) static site, built with [Eleventy](https://www.11ty.dev/).

## Run it

```sh
bun install        # or: npm install
bun run start      # dev server with live reload at http://localhost:8080
bun run build      # production build into dist/
```

`make it_run` also works. Deploys as a static site (Cloudflare Pages: build command `npm run build`, output `dist`). `src/_redirects` keeps every old ffpf.org URL working and sends `/donate` to CanadaHelps.

## Where things live

| What | Where |
| --- | --- |
| Organisation details (address, phone, email, CRA number, gala date and prices) | `src/_data/site.json` |
| Menu, both languages | `src/_data/nav.json` |
| Board of directors | `src/_data/board.json` |
| 2009–2018 history timeline | `src/_data/timeline.json` |
| Interface text (buttons, labels) | `src/_data/i18n.json` |
| English pages | `src/*.njk` |
| French pages | `src/fr/*.njk` |
| News posts | `src/article/*.md` and `src/fr/article/*.md` |
| Photos (originals; resized automatically at build) | `src/photos/` |
| Styles / scripts | `src/assets/css/ffpf.css`, `src/assets/js/ffpf.js` |

### Adding a news post

Create `src/article/YYYY-MM-DD-slug.md`:

```md
---
title: "February 2026 camp, day 1"
date: 2026-02-04
lang: en
permalink: /article/2026/02/04/day-1/
kind: "Camp diary"
cover: news/2026/cover.jpg        # a file in src/photos/
alt: /fr/article/2026/02/04/jour-1/   # the French version, if any
gallery:
  - news/2026/photo-1.jpg
summary: "One or two sentences for the news card."
---

The post text in Markdown.
```

French posts go in `src/fr/article/` with `lang: fr`.

Pages use `{% img "folder/file.jpg", "Alt text", "sizes" %}` for responsive images. Inside loops, use `{% asyncEach %}` rather than `{% for %}` (Nunjucks can't run async shortcodes in a normal loop).
