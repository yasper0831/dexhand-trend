import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { altPath, formatDate, formatRange, langPath, tagText, titleFor } from '../src/i18n.ts';
import { compareReport, reportFiles } from './i18n-check.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

describe('language switch', () => {
  it('keeps every Chinese URL and mirrors it under /en/', () => {
    assert.equal(langPath('zh', '/'), '/');
    assert.equal(langPath('en', '/'), '/en/');
    assert.equal(langPath('zh', '/daily/2026-12-24/'), '/daily/2026-12-24/');
    assert.equal(langPath('en', '/daily/2026-12-24/'), '/en/daily/2026-12-24/');
    assert.equal(langPath('en', '/weekly/2026-10-28_10-31/'), '/en/weekly/2026-10-28_10-31/');
    assert.equal(langPath('en', '/tags/VLA/'), '/en/tags/VLA/');
  });

  it('links a page to the same page in the other language', () => {
    assert.equal(altPath('zh', '/daily/2026-12-24/'), '/en/daily/2026-12-24/');
    assert.equal(altPath('en', '/en/daily/2026-12-24/'), '/daily/2026-12-24/');
    assert.equal(altPath('zh', '/tags/%E8%A7%A6%E8%A7%89/'), '/en/tags/%E8%A7%A6%E8%A7%89/');
    assert.equal(altPath('en', '/en/tags/%E8%A7%A6%E8%A7%89/'), '/tags/%E8%A7%A6%E8%A7%89/');
    assert.equal(altPath('zh', '/weekly/2026-10-21_10-27/'), '/en/weekly/2026-10-21_10-27/');
    assert.equal(altPath('en', '/en/'), '/');
    assert.equal(altPath('en', '/en'), '/');
    assert.equal(altPath('zh', '/daily/2026-12-24/#item-3'), '/en/daily/2026-12-24/');
  });

  it('puts the switch in the header of every page, with both languages', () => {
    const layout = read('src/layouts/Base.astro');
    assert.match(layout, /class="lang-switch"/);
    assert.match(layout, /data-lang-switch/);
    assert.match(layout, /href=\{page\.altHref\}/);
    assert.match(layout, /<span class=\{lang === 'zh' \? 'on' : ''\} lang="zh-CN">中文<\/span>/);
    assert.match(layout, /<span class=\{lang === 'en' \? 'on' : ''\} lang="en">EN<\/span>/);
  });

  it('keeps the switch on one line on phones', () => {
    const css = read('src/styles/global.css');
    assert.match(css, /\.nav-links\s*\{[^}]*display:\s*flex;/);
    assert.match(css, /\.lang-switch\s*\{[^}]*white-space:\s*nowrap;/);
    assert.match(css, /\.lang-switch\s*\{[^}]*min-height:\s*44px;/);
    // The nav row scrolls sideways instead of squeezing the switch when the copy is long.
    assert.match(css, /nav a\s*\{[^}]*white-space:\s*nowrap;/);
  });

  it('declares the language and hreflang alternates on both sides', () => {
    const layout = read('src/layouts/Base.astro');
    assert.match(layout, /<html lang=\{page\.htmlLang\}>/);
    assert.match(layout, /rel="alternate" hreflang=\{a\.htmlLang\}/);
    assert.match(layout, /hreflang="x-default"/);
  });

  it('sends each language to its own feed', () => {
    const layout = read('src/layouts/Base.astro');
    assert.match(layout, /type="application\/rss\+xml"[^>]*href=\{u\(`\$\{root\}rss\.xml`\)\}/);
  });

  it('loads the browser-language rule on every page with the page facts it needs', () => {
    const layout = read('src/layouts/Base.astro');
    assert.match(layout, /import \{ initLangPref \} from '\.\.\/lang-pref\.mjs';/);
    assert.match(layout, /initLangPref\(JSON\.parse\(document\.getElementById\('lang-pref'\)!\.textContent!\)\)/);
    assert.match(layout, /id="lang-pref" set:html=\{JSON\.stringify\(\{ path, base: import\.meta\.env\.BASE_URL, lang, alt: page\.altHref, langs: LANGS, today: /);
    // The switch is the manual choice; the old per-page sessionStorage hack is gone.
    assert.match(layout, /data-lang-switch/);
    assert.equal(layout.includes('sessionStorage'), false);
  });
});

describe('English pages', () => {
  it('render under /en/ with the Chinese route shape', () => {
    for (const page of ['src/pages/en/index.astro', 'src/pages/en/daily/index.astro', 'src/pages/en/daily/[id].astro', 'src/pages/en/weekly/index.astro', 'src/pages/en/weekly/[id].astro', 'src/pages/en/tags/index.astro', 'src/pages/en/tags/[tag].astro', 'src/pages/en/about.astro', 'src/pages/en/rss.xml.js']) {
      assert.ok(fs.existsSync(path.join(root, page)), page);
    }
    assert.match(read('src/pages/en/daily/[id].astro'), /<Post kind="daily" lang="en"/);
    assert.match(read('src/pages/daily/[id].astro'), /<Post kind="daily" lang="zh"/);
  });

  it('render the translated body with English labels', () => {
    const config = read('src/content.config.ts');
    assert.match(config, /'en-daily': defineCollection\(\{ loader: glob\(\{ pattern: '\*\.md', base: '\.\/src\/content\/en\/daily' \}\)/);
    assert.match(config, /'en-weekly': defineCollection\(\{ loader: glob\(\{ pattern: '\*\.md', base: '\.\/src\/content\/en\/weekly' \}\)/);
    assert.match(read('astro.config.mjs'), /integrations: \[localeMarkdown\(\)\]/);
    const md = read('src/markdown.mjs');
    assert.match(md, /remarkSectionHeadings/);
    assert.match(md, /rehypeMarkers, rehypeMedia/);
    // The English renderer is chosen per entry (src/content/en/), not by build order.
    assert.match(md, /const ENGLISH_FILE = \/\\\/src\\\/content\\\/en\\\/\//);
    assert.match(md, /if \(!ENGLISH_FILE\.test\(String\(entry\.filePath\)\)\) return render\(entry\)/);
    // Chinese pages keep the Chinese pipeline.
    const markers = read('src/rehype-markers.mjs');
    assert.match(markers, /pageLang\(\)/);
    assert.match(read('src/rehype-media.mjs'), /pageLang\(\)/);
    // The English page renders the translation's own entry, not the Chinese one.
    assert.match(read('src/lib.ts'), /getCollection\('en-daily'\)/);
    assert.match(read('src/lib.ts'), /return \{\s*\n\s*\.\.\.t,/);
  });

  it('translate the UI copy used by the pages', () => {
    const i18n = read('src/i18n.ts');
    for (const label of ['Daily briefs', 'Weekly reviews', 'About this site', 'At a glance', 'Importance']) {
      assert.ok(i18n.includes(label), label);
    }
    assert.ok(!/nav:\s*\{[^}]*日报/.test(i18n.split("en: {")[1]), 'English copy has no Chinese navigation labels');
  });

  it('format dates and titles in English', () => {
    assert.equal(formatDate('zh', '2026-12-24'), '2026-12-24');
    assert.equal(formatDate('en', '2026-12-24'), '2026-12-24');
    assert.equal(formatDate('en', '2026-12-24', { weekday: true }), '2026-12-24 Thu');
    assert.equal(formatRange('zh', '2026-10-28', '2026-10-31'), '2026-10-28 ～ 2026-10-31');
    assert.equal(formatRange('en', '2026-10-28', '2026-10-31'), 'Oct 28 – Oct 31, 2026');
    assert.equal(titleFor('en', { id: '2026-12-24', data: { title: '灵巧手每日简报 · 2026-12-24' } }, 'daily'), 'Dexterous hand daily brief · 2026-12-24');
    assert.equal(titleFor('en', { id: '2026-10-28_10-31', data: { title: '灵巧手趋势周报 · 2026-10-28～10-31' } }, 'weekly'), 'Dexterous hand weekly · 10-28–10-31');
    assert.equal(tagText('en', '小红书'), 'Xiaohongshu');
    assert.equal(tagText('en', '触觉'), 'Tactile');
    assert.equal(tagText('en', 'unknown-tag'), 'unknown-tag');
    assert.equal(tagText('zh', '触觉'), '触觉');
  });
});

describe('translations', () => {
  it('has an English counterpart for every Chinese daily and weekly report', () => {
    for (const kind of ['daily', 'weekly']) {
      const zh = reportFiles(root, kind, 'zh');
      const en = new Set(reportFiles(root, kind, 'en'));
      assert.ok(zh.length > 0, kind);
      for (const file of zh) assert.ok(en.has(file), `${kind}/${file} has no English version`);
      for (const file of en) assert.ok(zh.includes(file), `${kind}/${file} has no Chinese source`);
    }
  });

  it('keeps every link, importance score and xsec_token of the Chinese original', () => {
    for (const kind of ['daily', 'weekly']) {
      for (const file of reportFiles(root, kind, 'zh')) {
        const zh = read(`src/content/${kind}/${file}`);
        const en = read(`src/content/en/${kind}/${file}`);
        assert.deepEqual(compareReport(zh, en), [], `${kind}/${file}`);
      }
    }
  });

  it('translates the titles and summaries of every report', () => {
    for (const kind of ['daily', 'weekly']) {
      for (const file of reportFiles(root, kind, 'en')) {
        const en = read(`src/content/en/${kind}/${file}`);
        const title = en.match(/^title: "?(.*?)"?$/m)?.[1] ?? '';
        assert.match(title, /^Dexterous hand (daily brief|weekly) · /, `${kind}/${file}`);
        const summary = en.match(/^summary: "?(.*?)"?$/m)?.[1] ?? '';
        assert.ok(summary.length > 0, `${kind}/${file} summary`);
        // Chinese characters inside the prose are fine for names and quotes, but the
        // title and summary are English copy.
        assert.equal(/[\u4e00-\u9fff]/.test(title), false, `${kind}/${file} title`);
      }
    }
  });
});
