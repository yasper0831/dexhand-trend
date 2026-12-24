import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';
import { getRssString } from '@astrojs/rss';
import { SITE_NAME } from '../src/site-name.mjs';
import { buildFeedOptions, itemPath } from '../src/feed.mjs';

const root = new URL('../', import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), 'utf8');

describe('site name', () => {
  it('is dex-trend', () => {
    assert.equal(SITE_NAME, 'dex-trend');
  });

  it('uses the constant for every place the site names itself', () => {
    const layout = read('src/layouts/Base.astro');
    assert.match(layout, /import \{ SITE_NAME \}/);
    assert.match(layout, /const \{ lang = 'zh', path, title = SITE_NAME, description, summary \} = Astro\.props;/);
    assert.match(layout, /<span class="brand-name">\{SITE_NAME\}<\/span>/);
    assert.match(layout, /<p class="colophon-name">\{SITE_NAME\}<\/p>/);
    assert.match(layout, /title === SITE_NAME/);
    assert.equal(layout.includes('灵巧手趋势'), false);

    const home = read('src/pages/index.astro');
    assert.match(home, /<h1>\{SITE_NAME\}<\/h1>/);
    assert.equal(home.includes('>灵巧手趋势<'), false);
    assert.equal(home.includes('灵巧手趋势周报'), true, 'only as a prefix stripped from existing weekly titles');

    const about = read('src/pages/about.astro');
    assert.equal(about.includes('灵巧手趋势'), false);
  });

  it('leaves existing daily and weekly content titles untouched', () => {
    for (const kind of ['daily', 'weekly']) {
      const dir = new URL(`src/content/${kind}/`, root);
      for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
        const raw = fs.readFileSync(new URL(name, dir), 'utf8');
        assert.equal(/^title:\s*"dex-trend/m.test(raw), false, `${kind}/${name}`);
      }
    }
    assert.match(read('src/content/daily/2026-12-23.md'), /^title: "灵巧手每日简报 · 2026-12-23"/m);
    assert.match(read('src/content/weekly/2026-10-28_10-31.md'), /^title: "灵巧手趋势周报 · 2026-10-28～10-31"/m);
  });

  it('names the RSS feed dex-trend', async () => {
    const xml = await getRssString(buildFeedOptions({
      site: 'https://yongchao-huangi.github.io',
      base: '/dexhand-trend/',
      items: [{ title: 'x', pubDate: new Date('2026-11-16T00:00:00Z'), description: 'd', link: itemPath('/dexhand-trend/', '2026-11-16') }],
    }));
    assert.match(xml, /<title>dex-trend<\/title>/);
    assert.equal(xml.includes('<title>灵巧手趋势</title>'), false);
  });
});

describe('list cards', () => {
  it('makes the whole card one link while tag chips stay separate', () => {
    const card = read('src/components/Card.astro');
    assert.match(card, /<a class="card-link" href=\{href\}>/);
    assert.match(card, /class="tag" href=\{u\(`\$\{root\}tags\//);
  });

  it('stretches the card link over the card and lifts chips above it', () => {
    const css = read('src/styles/global.css');
    assert.match(css, /\.card a\.card-link::after\s*\{[^}]*position:\s*absolute;[^}]*inset:\s*0;/);
    assert.match(css, /\.card \.tags\s*\{[^}]*position:\s*relative;[^}]*z-index:\s*1;/);
    assert.match(css, /\.card\s*\{[^}]*position:\s*relative;/);
  });
});
