import rss from '@astrojs/rss';
import { reports } from '../lib';
import { buildFeedOptions, itemPath } from '../feed.mjs';
import { t as tr } from '../i18n';

export async function GET(context) {
  const base = import.meta.env.BASE_URL;
  const lang = 'zh';
  const t = tr(lang);
  const { d } = await reports(lang);
  return rss(buildFeedOptions({
    site: context.site,
    base,
    lang,
    items: d.map((e) => ({
      title: e.data.title,
      pubDate: e.data.date,
      description: e.data.summary || e.data.title,
      link: itemPath(base, e.id, lang),
      categories: [...e.data.sources, ...e.data.tags].map((tag) => t.tag(tag)),
    })),
  }));
}
