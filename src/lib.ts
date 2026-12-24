import fs, { readFileSync } from 'node:fs';
import path from 'node:path';
import { getCollection } from 'astro:content';
import { SOURCE_ORDER, sortSources } from './source-order.mjs';
import { extractMarkedItems, slug } from './markers.mjs';
import { LANGS, LANG_HTML, LANG_PATH, altPath, langPath, type Lang } from './i18n';
export { SOURCE_ORDER, sortSources, slug };
export { ITEM_TAGS } from './markers.mjs';
export const B = import.meta.env.BASE_URL.replace(/\/$/, '');
export const u = (p: string) => B + p;
export const fmt = (d: Date) => new Date(d).toISOString().slice(0, 10);
/** Source tags in display order, then topic tags in their existing order. */
export const orderedTags = (sources: string[] = [], tags: string[] = []) => [...sortSources(sources), ...tags];
export async function all() {
  const d = (await getCollection('daily')).sort((a, b) => +b.data.date - +a.data.date);
  const w = (await getCollection('weekly')).sort((a, b) => +b.data.date - +a.data.date);
  return { d, w };
}
export function markedIn(entry: { id: string }, kind: 'daily' | 'weekly') {
  const file = path.join(process.cwd(), 'src/content', kind, `${entry.id}.md`);
  const raw = readFileSync(file, 'utf8');
  return extractMarkedItems(raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ''));
}
export async function markedItems() {
  const { d } = await all();
  return d.flatMap((e) => markedIn(e, 'daily').map((it) => ({ ...it, postId: e.id, date: e.data.date, postTitle: e.data.title })));
}

/** Every tag the site knows about: report sources and tags, plus item tags. */
export async function allTags() {
  const { d, w } = await all();
  const items = await markedItems();
  const s = new Set<string>();
  for (const e of [...d, ...w]) for (const t of [...e.data.sources, ...e.data.tags]) s.add(t);
  for (const it of items) for (const t of it.tags) s.add(t);
  return [...s];
}

type Report = { id: string; data: { date: Date; start?: Date; title?: string; summary?: string; sources: string[]; tags: string[] } };
type Body = { body?: string; rendered?: { html?: string } };
type Entry = Report & Body;

/**
 * Reports for one language. Chinese is the source of truth; English is the same set of
 * ids (same routes under /en/) with translated frontmatter and body, falling back to
 * the Chinese copy for any field an English file has not filled in yet.
 */
export async function reports(lang: Lang) {
  const { d, w } = await all();
  if (lang === 'zh') return { d: d as Entry[], w: w as Entry[] };
  const [ed, ew] = await Promise.all([getCollection('en-daily'), getCollection('en-weekly')]);
  const merge = (zh: Report[], en: Entry[]) => {
    // Astro keys collection entries by path, so an English id may arrive as
    // `2026-12-24` or `2026-12-24.md` depending on how the loader stored it.
    const byId = new Map(en.map((e) => [String(e.id).replace(/\.md$/, ''), e]));
    return zh.map((e) => {
      const t = byId.get(String(e.id));
      if (!t) return e as Entry;
      // The English entry's own render is the translated body, so keep it (with its
      // collection, which is what the renderer used); the glance list and tag hits
      // read the translation through reportBody/markedInLang below.
      return {
        ...t,
        body: t.body,
        data: { ...e.data, title: t.data.title || e.data.title, summary: t.data.summary || e.data.summary },
      } as Entry;
    });
  };
  return { d: merge(d, ed as Entry[]), w: merge(w, ew as Entry[]) };
}

/** The markdown of a report in this language: the translation's body, or the Chinese one. */
export function reportBody(e: Entry, kind: 'daily' | 'weekly', lang: Lang = 'zh') {
  const file = path.join(process.cwd(), 'src/content', lang === 'en' ? 'en/' : '', kind, `${e.id}.md`);
  if (!fs.existsSync(file)) return reportBody(e, kind, 'zh');
  return readFileSync(file, 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
}

/** Marked items (glance list, tag hits) for the report in this language. */
export function markedInLang(e: Entry, kind: 'daily' | 'weekly', lang: Lang = 'zh') {
  return extractMarkedItems(reportBody(e, kind, lang));
}

/**
 * Route tables per language, for the header switch and hreflang. Chinese routes are
 * the existing root URLs; English mirrors them under /en/.
 */
export type RouteTable = Record<Lang, Map<string, { alt: string }>>;

export function routeTable(d: { id: string }[], w: { id: string }[], tags: string[]): RouteTable {
  const routes = ['/', '/daily/', '/weekly/', '/tags/', '/about/'];
  for (const e of d) routes.push(`/daily/${e.id}/`);
  for (const e of w) routes.push(`/weekly/${e.id}/`);
  for (const tag of tags) routes.push(`/tags/${slug(tag)}/`);
  const table = { zh: new Map(), en: new Map() } as RouteTable;
  for (const route of routes) {
    const enPath = altPath('zh', route);
    table.zh.set(route, { alt: u(enPath) });
    table.en.set(enPath, { alt: u(route) });
  }
  return table;
}

/** Build-time lookup for a page: current language, its switch target and hreflang alternates. */
export function pageFor(lang: Lang, path: string, table: RouteTable) {
  const here = table[lang].get(path);
  return {
    lang,
    htmlLang: LANG_HTML[lang],
    langRoot: LANG_PATH[lang],
    altHref: here ? here.alt : u(altPath(lang, path)),
    alternates: LANGS.map((l) => ({ lang: l, htmlLang: LANG_HTML[l], href: u(langPath(l, path)) })),
  };
}
