// Builds the site once and checks the language of the importance badges inside the
// built report pages, so the labels cannot regress with render order.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'dex-trend-build-'));

let pages = [];
let files = [];
const pageHtml = new Map();

before(() => {
  execFileSync('npx', ['astro', 'build', '--outDir', out], {
    cwd: root,
    env: { ...process.env, SITE: 'https://example.github.io', BASE: '/dexhand-trend' },
    stdio: 'pipe',
  });
  // Built pages are one directory per report, named after the report id.
  const ids = (dir) => fs.readdirSync(path.join(out, dir)).filter((name) => fs.statSync(path.join(out, dir, name)).isDirectory()).sort();
  const daily = ids('daily');
  const weekly = ids('weekly');
  files = daily;
  pages = [
    ...daily.map((id) => ({ lang: 'zh', kind: 'daily', id })),
    ...weekly.map((id) => ({ lang: 'zh', kind: 'weekly', id })),
    ...daily.map((id) => ({ lang: 'en', kind: 'daily', id })),
    ...weekly.map((id) => ({ lang: 'en', kind: 'weekly', id })),
  ];
});

const html = (page) => {
  const dir = page.lang === 'en' ? path.join(out, 'en', page.kind, page.id) : path.join(out, page.kind, page.id);
  return fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
};
const key = (page) => `${page.lang}/${page.kind}/${page.id}`;
for (const page of pages) pageHtml.set(key(page), html(page));

const count = (text, re) => (text.match(re) || []).length;

/** The body's badges and chips (the glance list above them is page-level UI). */
const hasMarkers = (page) => {
  const kind = page.kind;
  const file = path.join(root, 'src/content', page.lang === 'en' ? 'en/' : '', kind, `${page.id}.md`);
  return /〔[^〕]*[1-5][^〕]*〕/.test(fs.readFileSync(file, 'utf8'));
};

const inBody = (page) => {
  const page_html = html(page);
  const start = page_html.indexOf('<div class="prose">');
  return start < 0 ? '' : page_html.slice(start);
};

describe('built report pages', () => {
  it('builds every report in both languages', () => {
    assert.ok(files.length > 0);
    assert.ok(pages.length >= 4);
    for (const page of pages) assert.ok(html(page).length > 0, `${page.lang}/${page.kind}/${page.id}`);
  });

  it('keeps the Chinese badges Chinese on every Chinese page', () => {
    for (const page of pages.filter((p) => p.lang === 'zh')) {
      const body = inBody(page);
      if (hasMarkers(page)) assert.ok(count(body, /aria-label="重要度/g) > 0, `${page.kind}/${page.id} has importance badges`);
      assert.equal(count(body, /aria-label="Importance/g), 0, `${page.kind}/${page.id} shows English badges`);
      assert.equal(count(body, /href="[^"]*\/en\/tags\//g), 0, `${page.kind}/${page.id} links English tag pages`);
      assert.equal(/〔\s*(?:重要度|Importance)\s*[1-5]\s*[｜|]/.test(body), false, `${page.kind}/${page.id} has an unrendered importance marker`);
    }
  });

  it('keeps the English badges English on every English page', () => {
    for (const page of pages.filter((p) => p.lang === 'en')) {
      const body = inBody(page);
      if (hasMarkers(page)) assert.ok(count(body, /aria-label="Importance/g) > 0, `${page.kind}/${page.id} has importance badges`);
      assert.equal(count(body, /aria-label="重要度/g), 0, `${page.kind}/${page.id} shows Chinese badges`);
      assert.equal(/〔\s*(?:重要度|Importance)\s*[1-5]\s*[｜|]/.test(body), false, `${page.kind}/${page.id} has an unrendered importance marker`);
    }
  });

  it('links item tags to the tag pages of the page language', () => {
    const latest = { lang: 'en', kind: 'daily', id: files[files.length - 1] };
    const body = inBody(latest);
    const chips = [...body.matchAll(/class="tag item-tag" href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(chips.length > 0, 'the latest English report has tag chips in its body');
    for (const href of chips) assert.match(href, /^\/dexhand-trend\/en\/tags\//);
    const zh = inBody({ ...latest, lang: 'zh' });
    const zhChips = [...zh.matchAll(/class="tag item-tag" href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(zhChips.length > 0);
    for (const href of zhChips) assert.match(href, /^\/dexhand-trend\/tags\//);
  });

  it('gives every page the browser-language facts for its own route and its mirror', () => {
    for (const page of pages) {
      const text = pageHtml.get(key(page));
      const facts = JSON.parse(text.match(/<script type="application\/json" id="lang-pref">([\s\S]*?)<\/script>/)?.[1] ?? 'null');
      assert.ok(facts, `${page.lang}/${page.kind}/${page.id} has the language facts`);
      assert.equal(facts.base, '/dexhand-trend');
      assert.equal(facts.lang, page.lang);
      assert.equal(facts.path, `/${page.kind}/${page.id}/`);
      const enPath = `/en/${page.kind}/${page.id}/`;
      assert.equal(facts.alt, `/dexhand-trend${page.lang === 'en' ? facts.path : enPath}`);
      assert.deepEqual(facts.langs, ['zh', 'en']);
      assert.match(facts.today, /^\d{4}-\d{2}-\d{2}$/);
      // hreflang is what the script keeps in step with the page it shows.
      assert.match(text, new RegExp(`<link rel="alternate" hreflang="zh-CN"[^>]*data-alt="zh"`));
      assert.match(text, new RegExp(`<link rel="alternate" hreflang="en"[^>]*data-alt="en"`));
    }
  });

  it('ships the language rule as a module script and keeps the feeds and hreflang as they were', () => {
    const latest = { lang: 'en', kind: 'daily', id: files[files.length - 1] };
    const text = pageHtml.get(key(latest));
    assert.match(text, /<script type="module">/);
    assert.match(text, /dextrend:lang/);
    assert.match(text, /<link rel="alternate" type="application\/rss\+xml"[^>]*href="\/dexhand-trend\/en\/rss\.xml"/);
    assert.match(text, /<link rel="canonical" href="https:\/\/example\.github\.io\/dexhand-trend\/en\/daily\//);
    const zh = pageHtml.get(key({ ...latest, lang: 'zh' }));
    assert.match(zh, /<link rel="alternate" type="application\/rss\+xml"[^>]*href="\/dexhand-trend\/rss\.xml"/);
  });

  it('shows the translated body on English pages only', () => {
    const latest = files[files.length - 1];
    const en = inBody({ lang: 'en', kind: 'daily', id: latest });
    const zh = inBody({ lang: 'zh', kind: 'daily', id: latest });
    assert.match(en, /Today at a glance|at a glance/);
    assert.equal(/今日要点/.test(en), false, 'English page has a Chinese heading');
    assert.equal(/Today at a glance/.test(zh), false, 'Chinese page has an English heading');
  });
});
