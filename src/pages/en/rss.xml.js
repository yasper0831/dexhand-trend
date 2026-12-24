import rss from '@astrojs/rss';
import { reports } from '../../lib';
import { buildFeedOptions, itemPath } from '../../feed.mjs';
import { t as tr, titleFor } from '../../i18n';

export async function GET(context) {
  const base = import.meta.env.BASE_URL;
  const lang = 'en';
  const t = tr(lang);
  const { d } = await reports(lang);
  return rss(buildFeedOptions({
    site: context.site,
    base,
    lang,
    items: d.map((e) => ({
      title: titleFor(lang, e, 'daily'),
      pubDate: e.data.date,
      description: e.data.summary || titleFor(lang, e, 'daily'),
      link: itemPath(base, e.id, lang),
      categories: [...e.data.sources, ...e.data.tags].map((tag) => t.tag(tag)),
    })),
  }));
}
