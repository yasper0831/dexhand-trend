// Browser language preference, in the browser (GitHub Pages is static).
//
// The visitor's browser language decides which language a page opens in, unless the
// visitor picked one with the header switch. That choice is remembered in localStorage
// and always wins, in both directions. Two cases keep the URL they name:
//   - the home page: `/` and `/en/` share the route '/', so neither redirects to the
//     other (a Chinese browser on /en/ stays, an English browser on / stays);
//   - a deep link to a report other than today's, which is shared or bookmarked and
//     opens the language the URL names.
// Every redirect goes to the other language's page of the same route, and the Chinese
// page of a route is the site root, so a redirect can never bounce back.
//
// The layout renders the facts as JSON (`#lang-pref`) and this module runs from a
// bundled script; tests/lang-pref.test.mjs imports it directly.

const EN = /^\/en(\/|$)/;

/**
 * `base` is Astro's BASE_URL: `/` at the site root, or a path with a trailing slash
 * (`/dexhand-trend/`) on GitHub Pages.
 */
export function initLangPref({ path, base, lang, alt, langs, today }) {
  const root = window;
  const KEY = 'dextrend:lang';
  const EN_ROOT = '/en/';
  const BASE = String(base || '/');
  const B = BASE.replace(/\/$/, '');
  /** Site-relative path → URL on this site, keeping the deployment base. */
  const withBase = (p) => `${B}${p}`;

  /** `/dexhand-trend/daily/…/` → `/daily/…/`; the deployment base is not part of the key. */
  const route = (pathname) => {
    const p = String(pathname || '/');
    if (B && (p === B || p.startsWith(BASE))) return p.slice(B.length);
    return p;
  };
  /** `/daily/2026-12-24/` → `/en/daily/2026-12-24/`; the site root maps to `/en/`. */
  const toEn = (pathname) => {
    const r = route(pathname);
    if (EN.test(r)) return r;
    return r === '/' ? EN_ROOT : `/en${r}`;
  };
  /** `/en/daily/2026-12-24/` → `/daily/2026-12-24/`. */
  const toZh = (pathname) => {
    const r = route(pathname);
    const rest = r.replace(/^\/en(\/|$)/, '/');
    return rest || '/';
  };

  const store = {
    get() {
      try {
        return root.localStorage.getItem(KEY);
      } catch (e) {
        return null;
      }
    },
    set(value) {
      try {
        root.localStorage.setItem(KEY, value);
      } catch (e) {
        // Private mode or storage disabled: the page language still works, just not remembered.
      }
    },
  };

  /** The visitor's preferred language: Chinese for any zh-*, English for the languages we publish. */
  const browserLang = () => {
    const nav = root.navigator || {};
    const list = nav.languages && nav.languages.length ? nav.languages : [nav.language || ''];
    for (const tag of list) {
      const lc = String(tag || '').toLowerCase();
      if (lc.startsWith('zh')) return 'zh';
      if (lc === 'en' || lc.startsWith('en-')) return 'en';
    }
    return 'en';
  };

  // `path` is the language-neutral route (`/about/`, `/daily/…/`) for both languages,
  // and `alt` is the same page in the other language with the deployment base. So the
  // Chinese page is always at `path` and the English one at `/en/` + `path`.
  const zhPath = route(path);
  const enPath = toEn(zhPath);
  const here = lang === 'en' ? enPath : zhPath;
  // The route table's alternate is only used when it really points at the other
  // language: a page without a counterpart falls back to a section home page, and on an
  // English page the "en" alternate is the page itself.
  const altPath = route(alt);
  const mirror = (target) => {
    if (target === lang) return here;
    if (target === 'en') return EN.test(altPath) && !EN.test(zhPath) ? altPath : enPath;
    return !EN.test(altPath) && EN.test(zhPath) ? altPath : zhPath;
  };

  // Persist the choice as soon as the switch is pressed, before the next page loads.
  const sw = document.querySelector('[data-lang-switch]');
  if (sw) sw.addEventListener('click', () => store.set(lang === 'en' ? 'zh' : 'en'));

  const wanted = store.get();
  const known = langs.filter((l) => l !== lang);
  const go = (target) => root.location.replace(`${withBase(target)}${root.location.search}${root.location.hash}`);
  // The report for today opened from a bare link is the "open the site" case, so it
  // follows the browser language. Any other report is a deep link and keeps its URL.
  const isToday = zhPath === today;

  if (wanted && wanted !== lang) {
    // Remembered choice wins over both the URL and the browser. A remembered language
    // this page has no counterpart for keeps the current page; the switch still works.
    const target = mirror(wanted);
    if (known.includes(wanted) && target !== here) {
      go(target);
      return;
    }
  } else if (!wanted && lang === 'en') {
    // No remembered choice: the URL is a deep link, which opens the language it names.
    if (browserLang() === 'zh' && zhPath !== '/' && !isToday) {
      go(zhPath);
      return;
    }
  } else if (!wanted && lang === 'zh') {
    // No remembered choice: follow the browser, except for a deep link to a report
    // other than today's (and the home page, where `mirror` gives the page itself).
    if (browserLang() === 'en' && !isToday) {
      const target = mirror('en');
      if (target !== here) {
        go(target);
        return;
      }
    }
  }

  // Reflect the current page in the switch and the alternate links, so a visitor who
  // chose a language is offered the counterpart of the page they are on.
  if (lang !== 'zh') {
    for (const a of document.querySelectorAll('[data-alt="zh"]')) a.setAttribute('href', withBase(zhPath));
  }
  if (sw) {
    const other = known[0];
    if (other) sw.setAttribute('href', withBase(mirror(other)));
  }
}
