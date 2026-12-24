# dex-trend

A daily brief on dexterous hands, in Chinese and English.

- 中文站：<https://yongchao-huangi.github.io/dexhand-trend/>
- English site: <https://yongchao-huangi.github.io/dexhand-trend/en/>

Each daily brief collects what was discussed about dexterous hands that day across X,
Xiaohongshu, GitHub, arXiv and WeChat. Every item is a short summary with a link to the
original, and a weekly review rounds up the week.

The site is an [Astro](https://astro.build/) static site deployed to GitHub Pages.
Chinese pages live at the site root; English pages mirror them under `/en/`.

## Run locally

```sh
npm ci
npm run dev     # http://localhost:4321/
npm test
```

To preview the production URLs (absolute links, canonical and preview image), build with
the deployment site and base path:

```sh
SITE=https://yongchao-huangi.github.io BASE=/dexhand-trend/ npm run build
```

## Social preview image

`public/og-image.png` (1280×640) is used as the link preview for every page. It is
drawn from `scripts/social-preview.html`, which follows the site's colours and type.
Re-render it with a local Chrome or Chromium:

```sh
node scripts/render-social-preview.mjs
```
