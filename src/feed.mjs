import { SITE_NAME } from './site-name.mjs';
import { feedSelfUrl, siteWithBase } from './site-url.mjs';
import { UI } from './i18n.ts';

/** Path-absolute daily permalink. `base` is Astro `BASE_URL` (`/` or `/dexhand-trend/`). */
export function itemPath(base, id, lang = 'zh') {
  const root = String(base ?? '/').replace(/\/$/, '');
  return `${root}${lang === 'en' ? '/en' : ''}/daily/${id}/`;
}

function xmlAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * Options for `@astrojs/rss`. `site` must include `base`, or the channel `<link>`
 * (and the atom self URL) point at the origin and 404 off the project site.
 * Item `link` values stay path-absolute from the origin (`/dexhand-trend/daily/…`),
 * so a site URL that already contains `base` does not double-prefix them.
 * `lang` picks the feed's copy: zh → /rss.xml, en → /en/rss.xml.
 */
export function buildFeedOptions({ site, base, items, lang = 'zh' }) {
  const rooted = siteWithBase(site, base);
  const feedPath = lang === 'en' ? 'en/rss.xml' : 'rss.xml';
  const self = new URL(feedPath, rooted).href;
  const other = new URL(lang === 'en' ? 'rss.xml' : 'en/rss.xml', rooted).href;
  const copy = UI[lang];
  return {
    title: lang === 'en' ? SITE_NAME : SITE_NAME,
    description: copy.feed.description,
    site: lang === 'en' ? new URL('en/', rooted).href : rooted.href,
    trailingSlash: true,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>${lang === 'en' ? 'en' : 'zh-CN'}</language><atom:link href="${xmlAttr(self)}" rel="self" type="application/rss+xml"/><atom:link href="${xmlAttr(other)}" rel="alternate" hreflang="${lang === 'en' ? 'zh-CN' : 'en'}" type="application/rss+xml"/>`,
    items,
  };
}
