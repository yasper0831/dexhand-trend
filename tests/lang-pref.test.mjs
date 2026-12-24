// The browser-language rule for which language a page opens in (src/lang-pref.mjs).
// Runs the real function against a minimal fake window, so the redirects, the remembered
// choice and the switch target are checked the way the built site runs them.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { initLangPref } from '../src/lang-pref.mjs';

const BASE = '/dexhand-trend';
const TODAY = '2026-12-24';
const KEY = 'dextrend:lang';

/** The site-relative path of the other language's page, as the layout's route table gives it. */
const altOf = (path, lang) => (lang === 'en' ? path.replace(/^\/en(?=\/|$)/, '') || '/' : `/en${path}`);

function run({ path = '/', lang = 'zh', alt = altOf(path, lang), browser = 'en-US', stored = null, search = '', hash = '' }) {
  const replaced = [];
  const storage = new Map(stored ? [[KEY, stored]] : []);
  const origin = 'https://example.github.io';
  const link = { attrs: new Map(), listeners: {}, setAttribute(k, v) { this.attrs.set(k, v); }, getAttribute(k) { return this.attrs.get(k); }, addEventListener(type, fn) { this.listeners[type] = fn; } };
  const altLink = { attrs: new Map([['href', `${origin}${BASE}/${alt.slice(1)}`]]), setAttribute(k, v) { this.attrs.set(k, v); } };
  const window = {
    location: {
      origin,
      href: `${origin}${BASE}/${path.slice(1)}${search}${hash}`,
      pathname: `${BASE}/${path.slice(1)}`,
      search,
      hash,
      replace: (url) => replaced.push(url),
    },
    navigator: { language: browser, languages: browser ? [browser] : [] },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
    },
  };
  // The layout renders the switch with the page's alternate href, as the browser sees it.
  link.attrs.set('href', altLink.attrs.get('href'));
  const document = {
    querySelector: (sel) => (sel === '[data-lang-switch]' ? link : null),
    querySelectorAll: (sel) => (sel === '[data-alt="zh"]' ? [altLink] : []),
  };
  globalThis.window = window;
  globalThis.document = document;
  try {
    initLangPref({
      path,
      base: `${BASE}/`,
      lang,
      alt: `${BASE}${alt}`,
      langs: ['zh', 'en'],
      today: TODAY,
    });
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
  return { replaced, storage, switchHref: link.attrs.get('href'), zhAltHref: altLink.attrs.get('href'), clickSwitch: () => link.listeners.click() };
}

const daily = (date, lang = 'zh') => (lang === 'en' ? `/en/daily/${date}/` : `/daily/${date}/`);

describe('browser language on first visit', () => {
  it('keeps Chinese pages for a Chinese browser', () => {
    for (const browser of ['zh', 'zh-CN', 'zh-TW', 'zh-HK', 'zh-Hans-CN', 'zh-cn']) {
      for (const path of ['/', '/daily/', daily('2026-12-24'), daily('2026-12-01'), '/weekly/', '/weekly/2026-10-28_10-31/', '/tags/', '/tags/VLA/', '/about/']) {
        assert.deepEqual(run({ path, browser }).replaced, [], `${browser} ${path}`);
      }
    }
  });

  it('sends an English browser to the matching English page', () => {
    const cases = [
      ['/', '/en/'],
      [daily('2026-12-01'), daily('2026-12-01', 'en')],
      [daily('2026-12-24'), daily('2026-12-24', 'en')],
      ['/daily/', '/en/daily/'],
      ['/weekly/2026-10-28_10-31/', '/en/weekly/2026-10-28_10-31/'],
      ['/weekly/', '/en/weekly/'],
      ['/tags/VLA/', '/en/tags/VLA/'],
      ['/tags/', '/en/tags/'],
      ['/about/', '/en/about/'],
    ];
    for (const [from, to] of cases) assert.deepEqual(run({ path: from, browser: 'en-US' }).replaced, [`${BASE}/${to.slice(1)}`], from);
  });

  it('treats any non-Chinese browser language as English', () => {
    for (const browser of ['en-GB', 'fr-FR', 'de', 'ja-JP', 'ko-KR', 'ar', '']) {
      assert.deepEqual(run({ path: '/about/', browser }).replaced, [`${BASE}/en/about/`], browser);
    }
    // The first language in the list that the site publishes decides.
    assert.deepEqual(run({ path: '/about/', browser: 'zh-CN' }).replaced, []);
  });

  it('follows the browser from the home page, and the Chinese root stays the fallback', () => {
    assert.deepEqual(run({ path: '/', browser: 'en-US' }).replaced, [`${BASE}/en/`]);
    // /en/ is the page whose route is '/', so a Chinese browser stays there: the root
    // sends English visitors to /en/, and sending them back would loop.
    assert.deepEqual(run({ path: '/', lang: 'en', browser: 'zh-CN' }).replaced, []);
    // The switch on /en/ points back at the Chinese home page.
    assert.equal(run({ path: '/', lang: 'en', browser: 'zh-CN' }).switchHref, `${BASE}/`);
  });

  it('opens a deep link to one daily report in the browser language, keeping the query and hash', () => {
    const zh = run({ path: daily('2026-12-01'), browser: 'zh-CN', search: '?from=feed', hash: '#item-3' });
    assert.deepEqual(zh.replaced, []);
    const en = run({ path: daily('2026-12-01'), browser: 'en-US', search: '?from=feed', hash: '#item-3' });
    assert.deepEqual(en.replaced, [`${BASE}/en/daily/2026-12-01/?from=feed#item-3`]);
  });
});

describe('manual switch', () => {
  it('remembers the choice when the switch is pressed', () => {
    const zh = run({ path: daily('2026-12-01'), browser: 'zh-CN' });
    zh.clickSwitch();
    assert.equal(zh.storage.get(KEY), 'en');
    const en = run({ path: daily('2026-12-01', 'en'), lang: 'en', browser: 'en-US' });
    en.clickSwitch();
    assert.equal(en.storage.get(KEY), 'zh');
  });

  it('never overrides a remembered choice with the browser language', () => {
    // Chose English on a Chinese browser: Chinese pages go to their English counterpart.
    assert.deepEqual(run({ path: '/about/', browser: 'zh-CN', stored: 'en' }).replaced, [`${BASE}/en/about/`]);
    assert.deepEqual(run({ path: daily('2026-12-01'), browser: 'zh-CN', stored: 'en' }).replaced, [`${BASE}/en/daily/2026-12-01/`]);
    assert.deepEqual(run({ path: daily('2026-12-01', 'en'), lang: 'en', browser: 'zh-CN', stored: 'en' }).replaced, []);
    // Chose Chinese on an English browser: English pages go back to Chinese.
    assert.deepEqual(run({ path: '/en/about/', lang: 'en', browser: 'en-US', stored: 'zh' }).replaced, [`${BASE}/about/`]);
    assert.deepEqual(run({ path: daily('2026-12-01', 'en'), lang: 'en', browser: 'en-US', stored: 'zh' }).replaced, [`${BASE}/daily/2026-12-01/`]);
    assert.deepEqual(run({ path: daily('2026-12-01'), browser: 'en-US', stored: 'zh' }).replaced, []);
  });

  it('leaves /en/ alone for a Chinese browser once English was chosen', () => {
    assert.deepEqual(run({ path: '/en/', lang: 'en', browser: 'zh-CN', stored: 'en' }).replaced, []);
    assert.deepEqual(run({ path: '/', browser: 'en-US', stored: 'zh' }).replaced, []);
  });

  it('does not loop on a page whose counterpart the other language lacks', () => {
    // A Chinese page whose English counterpart is the /en/ section home: follow the
    // browser to that section, and a visitor who chose Chinese is not bounced back here.
    const alone = run({ path: '/tags/unknown/', browser: 'en-US', alt: '/en/tags/' });
    assert.deepEqual(alone.replaced, [`${BASE}/en/tags/`]);
    assert.deepEqual(run({ path: '/tags/unknown/', browser: 'en-US', stored: 'zh', alt: '/en/tags/' }).replaced, []);
    // The switch on that page still offers the section, not the page that has no mirror.
    assert.equal(run({ path: '/tags/unknown/', browser: 'zh-CN', alt: '/en/tags/' }).switchHref, `${BASE}/en/tags/`);
    // The English section home's counterpart is the Chinese section, so a visitor who
    // chose Chinese goes there.
    assert.deepEqual(run({ path: '/en/tags/', lang: 'en', browser: 'en-US', stored: 'zh', alt: '/tags/' }).replaced, [`${BASE}/tags/`]);
    // Without a remembered choice the /en/ page keeps its URL (see above).
    assert.deepEqual(run({ path: '/en/tags/', lang: 'en', browser: 'en-US', alt: '/tags/unknown/' }).replaced, []);
  });
});

describe('switch and alternate links', () => {
  it('points the switch at the mirror of the page it is on', () => {
    assert.equal(run({ path: daily('2026-12-01'), browser: 'zh-CN' }).switchHref, `${BASE}/en/daily/2026-12-01/`);
    assert.equal(run({ path: daily('2026-12-01', 'en'), lang: 'en', browser: 'en-US' }).switchHref, `${BASE}/daily/2026-12-01/`);
    assert.equal(run({ path: '/', browser: 'zh-CN' }).switchHref, `${BASE}/en/`);
    assert.equal(run({ path: '/en/', lang: 'en', browser: 'en-US' }).switchHref, `${BASE}/`);
  });

  it('keeps hreflang pointing at the Chinese page actually shown', () => {
    assert.equal(run({ path: daily('2026-12-01'), lang: 'en', browser: 'zh-CN', stored: 'en' }).zhAltHref, `${BASE}/daily/2026-12-01/`);
    // The built href is left alone when the page has no Chinese counterpart of its own.
    assert.equal(run({ path: '/tags/', lang: 'en', browser: 'en-US', alt: '/tags/' }).zhAltHref, `${BASE}/tags/`);
  });

  it('works without storage or navigator.languages', () => {
    const result = run({ path: '/about/', browser: 'en-US' });
    assert.deepEqual(result.replaced, [`${BASE}/en/about/`]);
    assert.deepEqual(run({ path: '/about/', browser: 'en-US', stored: null }).storage.size, 0);
  });
});
