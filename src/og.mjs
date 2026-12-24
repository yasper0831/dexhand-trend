// Open Graph / X card metadata. Paths resolve against the site root Astro builds with
// (SITE + BASE), so previews point at the deployed GitHub Pages URL.
import { SITE_NAME } from './site-name.mjs';

/** Public GitHub Pages address, for copy that has to print the full URL (README, image). */
export const PUBLIC_URL = 'https://yongchao-huangi.github.io/dexhand-trend/';

/** `public/og-image.png`, drawn by scripts/social-preview.html and served at the site root. */
export const OG_IMAGE = { file: 'og-image.png', width: 1280, height: 640 };

const COPY = {
  zh: { alt: '灵巧手领域每日趋势，精选摘要', description: '灵巧手领域每日趋势：X、小红书、GitHub、arXiv 与微信公众号精选摘要，附原文链接。' },
  en: { alt: 'A daily brief on dexterous hands', description: 'A daily trend digest for dexterous hands: selected summaries from X, Xiaohongshu, GitHub, arXiv and WeChat, with links to the originals.' },
};

/** Alt text for the shared preview image: the site name once, then what it shows. */
const imageAlt = (lang, titleText) => (titleText.startsWith(SITE_NAME) ? `${titleText} — ${COPY[lang].alt}` : `${SITE_NAME} — ${COPY[lang].alt}`);

/** The summary line, then the site's own description. */
export function ogDescription(lang, summary) {
  const s = String(summary ?? '').replace(/\s+/g, ' ').trim();
  return s ? `${s} · ${COPY[lang].description}` : COPY[lang].description;
}

/**
 * `path` is site-relative without the base (`/`, `/en/daily/…`); `pageUrl` is the
 * canonical URL the layout already computes; `imageUrl` is absolute.
 */
export function openGraph({ lang, title, summary, pageUrl, imageUrl }) {
  const titleText = title === SITE_NAME ? title : `${title} · ${SITE_NAME}`;
  const description = ogDescription(lang, summary);
  return {
    title: titleText,
    description,
    type: 'website',
    url: String(pageUrl),
    siteName: SITE_NAME,
    // Open Graph wants language_TERRITORY, so English is en_US and Chinese zh_CN.
    locale: lang === 'en' ? 'en_US' : 'zh_CN',
    localeAlternate: lang === 'en' ? 'zh_CN' : 'en_US',
    image: String(imageUrl),
    imageWidth: OG_IMAGE.width,
    imageHeight: OG_IMAGE.height,
    imageAlt: imageAlt(lang, titleText),
    twitterTitle: titleText,
    twitterDescription: description,
    twitterImageAlt: imageAlt(lang, titleText),
  };
}
