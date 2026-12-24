// Sharing metadata (src/og.mjs), the preview image it points at, and the README links.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { OG_IMAGE, PUBLIC_URL, ogDescription, openGraph } from '../src/og.mjs';
import { SITE_NAME } from '../src/site-name.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT_URL = 'https://yongchao-huangi.github.io/dexhand-trend/';
const IMAGE_URL = `${ROOT_URL}og-image.png`;

const page = (lang, { title = SITE_NAME, summary } = {}) => openGraph({
  lang,
  title,
  summary,
  pageUrl: new URL(lang === 'en' ? 'en/daily/2026-12-23/' : 'daily/2026-12-23/', ROOT_URL),
  imageUrl: new URL('og-image.png', ROOT_URL),
});

describe('preview image', () => {
  it('is a 1280×640 PNG under public/, served at the site root', () => {
    assert.equal(OG_IMAGE.file, 'og-image.png');
    const file = path.join(root, 'public', OG_IMAGE.file);
    const png = fs.readFileSync(file);
    assert.equal(png.subarray(0, 8).toString('latin1'), '\x89PNG\r\n\x1a\n', 'PNG signature');
    assert.equal(png.readUInt32BE(16), 1280);
    assert.equal(png.readUInt32BE(20), 640);
    assert.equal(png.readUInt32BE(16), OG_IMAGE.width);
    assert.equal(png.readUInt32BE(20), OG_IMAGE.height);
  });
});

describe('open graph copy', () => {
  it('names the site and uses the deployed absolute image URL', () => {
    const og = page('zh');
    assert.equal(og.title, 'dex-trend');
    assert.equal(og.siteName, SITE_NAME);
    assert.equal(og.type, 'website');
    assert.equal(og.url, `${ROOT_URL}daily/2026-12-23/`);
    assert.equal(og.image, IMAGE_URL);
    assert.equal(og.imageWidth, 1280);
    assert.equal(og.imageHeight, 640);
    assert.match(og.imageAlt, /dex-trend/);
  });

  it('keeps Chinese pages Chinese and English pages English', () => {
    const zh = page('zh');
    const en = page('en');
    // Open Graph locales are language_TERRITORY, never a bare language code.
    assert.equal(zh.locale, 'zh_CN');
    assert.equal(zh.localeAlternate, 'en_US');
    assert.equal(en.locale, 'en_US');
    assert.equal(en.localeAlternate, 'zh_CN');
    for (const og of [zh, en]) {
      assert.match(og.locale, /^[a-z]{2}_[A-Z]{2}$/);
      assert.match(og.localeAlternate, /^[a-z]{2}_[A-Z]{2}$/);
    }
    assert.match(zh.description, /灵巧手/);
    assert.equal(/灵巧手/.test(en.description), false);
    assert.match(en.description, /dexterous hands/);
    assert.match(en.imageAlt, /A daily brief on dexterous hands/);
    assert.equal(zh.imageAlt, 'dex-trend — 灵巧手领域每日趋势，精选摘要');
    assert.equal(en.imageAlt, 'dex-trend — A daily brief on dexterous hands');
    assert.equal(zh.twitterImageAlt, zh.imageAlt, 'no doubled site name on the home page');
    assert.equal(en.twitterImageAlt, en.imageAlt);

    const report = page('zh', { title: '灵巧手每日简报 · 2026-12-23' });
    assert.equal(report.imageAlt, zh.imageAlt);
    assert.equal(report.twitterImageAlt, zh.imageAlt, 'report pages share the same image alt');
    assert.match(en.url, /\/en\/daily\/2026-12-23\/$/);
  });

  it('puts the report summary first and the site description after it', () => {
    const og = page('en', { title: 'Dexterous hand daily brief · 2026-12-23', summary: 'A short summary.' });
    assert.equal(og.title, 'Dexterous hand daily brief · 2026-12-23 · dex-trend');
    assert.match(og.description, /^A short summary\. · A daily trend digest for dexterous hands/);
    assert.equal(og.twitterTitle, og.title);
    assert.equal(og.twitterDescription, og.description);
    assert.equal(ogDescription('zh', ''), page('zh').description);
  });

  it('uses the site address, never the extra-j spelling', () => {
    assert.equal(PUBLIC_URL, ROOT_URL);
    for (const file of ['README.md', 'src/og.mjs', 'scripts/social-preview.html', 'src/layouts/Base.astro']) {
      assert.equal(fs.readFileSync(path.join(root, file), 'utf8').includes('huangji'), false, file);
    }
  });
});

describe('README', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');

  it('leads with the Chinese and English site entries', () => {
    assert.match(readme, new RegExp(`<${ROOT_URL}>`));
    assert.match(readme, new RegExp(`<${ROOT_URL}en/>`));
  });

  it('says what the project is', () => {
    assert.match(readme, /A daily brief on dexterous hands/);
  });

  it('adds no badges and no license', () => {
    assert.equal(/!\[|badge/i.test(readme), false);
    assert.equal(/##?\s*License/i.test(readme), false);
    assert.equal(fs.existsSync(path.join(root, 'LICENSE')), false);
  });
});
