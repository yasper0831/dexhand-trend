// UI copy and locale plumbing. Chinese pages live at the site root (unchanged URLs);
// English pages live under /en/ with the same route shape.
export type Lang = 'zh' | 'en';

export const LANGS: Lang[] = ['zh', 'en'];
export const DEFAULT_LANG: Lang = 'zh';
export const LANG_HTML: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };
export const LANG_PATH: Record<Lang, string> = { zh: '/', en: '/en/' };
export const LANG_LABEL: Record<Lang, string> = { zh: '中文', en: 'EN' };

/** The importance label used in content markers (〔重要度 N｜…〕 → 〔Importance N｜…〕). */
export const IMPORTANCE: Record<Lang, string> = { zh: '重要度', en: 'Importance' };
export const LANG_NAME: Record<Lang, string> = { zh: '中文', en: 'English' };

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'zh' : 'en');

/** Path for `path` (site-relative, starting with "/") in `lang`. */
export function langPath(lang: Lang, path = '/'): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  return lang === 'en' ? `/en${p === '/' ? '/' : p}` : p;
}

/**
 * Same page in the other language. Returns the site-relative path, so the caller
 * adds the deployment base. Unknown shapes fall back to that language's home page.
 */
export function altPath(lang: Lang, path: string): string {
  let p = String(path || '/').split(/[?#]/)[0];
  if (lang === 'en') {
    if (p === '/en' || p === '/en/') p = '/';
    else if (p.startsWith('/en/')) p = p.slice(3);
  }
  if (!p.startsWith('/')) p = `/${p}`;
  return langPath(otherLang(lang), p);
}

/** Section labels and source names, keyed by the Chinese text used in content and code. */
export const TAG_EN: Record<string, string> = {
  // source sections
  X: 'X',
  小红书: 'Xiaohongshu',
  GitHub: 'GitHub',
  arXiv: 'arXiv',
  'Hacker News 与 Reddit': 'Hacker News & Reddit',
  英文媒体与博客: 'English media & blogs',
  微信: 'WeChat',
  '中文媒体（微信公众号等）': 'Chinese media (WeChat etc.)',
  中文媒体: 'Chinese media',
  微信公众号: 'WeChat official accounts',
  公司产品与论文相关: 'Companies, products & papers',
  公司产品论文相关: 'Companies, products & papers',
  个人讨论与观点: 'Personal discussion & opinions',
  公司产品论文: 'Companies, products & papers',
  公司产品: 'Companies & products',
  社区讨论: 'Community discussion',
  论文: 'Papers',
  其他: 'Other',
  // topic and item tags
  RL: 'RL',
  强化学习: 'Reinforcement learning',
  模仿学习: 'Imitation learning',
  VLA: 'VLA',
  '重定向/遥操作': 'Retargeting / teleoperation',
  重定向: 'Retargeting',
  遥操作: 'Teleoperation',
  掌内操作: 'In-hand manipulation',
  抓取: 'Grasping',
  触觉: 'Tactile',
  '仿真/sim2real': 'Simulation / sim2real',
  仿真: 'Simulation',
  硬件: 'Hardware',
  数据: 'Data',
  数据采集: 'Data collection',
  产业: 'Industry',
  开源: 'Open source',
  产品发布: 'Product launch',
  融资: 'Funding',
  基准: 'Benchmarks',
  综述: 'Surveys',
  CoRL: 'CoRL',
  力控: 'Force control',
  世界模型: 'World models',
  人类视频: 'Human video',
  全身控制: 'Whole-body control',
};

export const tagText = (lang: Lang, tag: string) => (lang === 'en' ? TAG_EN[tag] ?? tag : tag);

/**
 * Chinese section headings used by reports (new and old wording), for English pages.
 * Markdown headings only; the report body text itself comes from the translation file.
 */
export const SECTION_EN: Record<string, string> = {
  今日要点: 'Today at a glance',
  本周要点: 'This week at a glance',
  摘要: 'Summary',
  来源: 'Sources',
  概览: 'Overview',
  评论层: 'Commentary',
  '评论层·按主帖': 'Commentary · by post',
  'X · 个人讨论与观点': 'X · Personal discussion & opinions',
  'X · 个人讨论': 'X · Personal discussion',
  'X · 公司 / 产品 / 论文相关': 'X · Companies, products & papers',
  'X · 公司产品与论文相关': 'X · Companies, products & papers',
  'X · 公司产品论文相关': 'X · Companies, products & papers',
  'X讨论': 'X discussion',
  'X 讨论': 'X discussion',
  小红书: 'Xiaohongshu',
  小红书笔记: 'Xiaohongshu notes',
  GitHub: 'GitHub',
  'GitHub · Trending': 'GitHub · Trending',
  Trending: 'Trending',
  '新开源 / 新建': 'New releases / new repositories',
  '已有仓库的更新': 'Updated repositories',
  '论文代码核对': 'Paper code check',
  arXiv: 'arXiv',
  'Hacker News 与 Reddit': 'Hacker News & Reddit',
  'Hacker News 与 Reddit（社区讨论）': 'Hacker News & Reddit (community discussion)',
  'Hacker News': 'Hacker News',
  Reddit: 'Reddit',
  英文媒体与博客: 'English media & blogs',
  '中文媒体（微信公众号等）': 'Chinese media (WeChat etc.)',
  '中文媒体 / 微信公众号': 'Chinese media / WeChat',
  中文媒体: 'Chinese media',
  微信: 'WeChat',
  公众号: 'WeChat official accounts',
  其他: 'Other',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');
const utc = (d: Date | string) => new Date(d);

/** 2026-12-24 (both languages); English adds a weekday on request. */
export function formatDate(lang: Lang, d: Date | string, { weekday = false } = {}): string {
  const date = utc(d);
  const iso = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  if (lang === 'zh') return iso;
  return weekday ? `${iso} ${WEEKDAYS[date.getUTCDay()]}` : iso;
}

/** 10-16～10-23 in Chinese, Oct 16 – Oct 23 in English. */
export function formatRange(lang: Lang, start: Date | string, end: Date | string): string {
  if (lang === 'zh') return `${formatDate('zh', start)} ～ ${formatDate('zh', end)}`;
  const a = utc(start);
  const b = utc(end);
  const tail = `${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}, ${b.getUTCFullYear()}`;
  const head = a.getUTCFullYear() === b.getUTCFullYear() ? `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}` : `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()}, ${a.getUTCFullYear()}`;
  return `${head} – ${tail}`;
}

export const SITE_DESCRIPTION: Record<Lang, string> = {
  zh: '灵巧手领域每日趋势：X、小红书、GitHub、arXiv、微信公众号精选摘要。',
  en: 'A daily trend digest for dexterous hands: selected summaries from X, Xiaohongshu, GitHub, arXiv and WeChat, with links to the originals.',
};

export const UI = {
  zh: {
    nav: { daily: '日报', weekly: '周报', tags: '标签', about: '关于', rss: '订阅' },
    navLabel: '站点',
    switchLabel: '语言',
    switchTitle: 'Switch to English',
    hero: {
      kicker: '每日精选',
      dek: '每天追踪 X、小红书、GitHub、arXiv 与微信公众号上的灵巧手动态。只做精选摘要，附原文链接。',
      stats: { daily: '日报', weekly: '周报', sources: '来源', latest: '最近' },
      weekBanner: '周报',
    },
    home: { issueKicker: '每日简报', recent: '最近几期', weekly: '周报', allTags: '全部标签' },
    daily: { title: '每日简报', list: '每日简报', note: '每天约 08:00（北京时间）更新。', kind: '日报' },
    weekly: { title: '周报', kind: '周报' },
    tags: {
      title: '标签',
      sources: '来源',
      topics: '主题',
      items: '条目',
      itemsNote: '按条目标签汇总各期简报。数字是条目数。',
    },
    about: { title: '关于', heading: '关于本站' },
    glance: { label: '速览', byImportance: '按重要度' },
    importance: (n: number) => `重要度 ${n}`,
    footer: {
      note: '内容由 AI 辅助整理，评论仅为摘要，版权归原作者，详见原链接。',
      rss: '订阅',
      about: '关于与纠错',
    },
    totop: '回到顶部',
    lightbox: '图片预览',
    lightboxHint: '点击空白处关闭',
    pn: '前后期',
    feed: { title: 'RSS 订阅', description: '灵巧手领域每日趋势：精选摘要，附原文链接。' },
    date: (d: Date | string, opts?: { weekday?: boolean }) => formatDate('zh', d, opts),
    range: (a: Date | string, b: Date | string) => formatRange('zh', a, b),
    tag: (t: string) => t,
    section: (s: string) => s,
    altLangLabel: 'English',
  },
  en: {
    nav: { daily: 'Daily', weekly: 'Weekly', tags: 'Tags', about: 'About', rss: 'Subscribe' },
    navLabel: 'Site',
    switchLabel: 'Language',
    switchTitle: '切换到中文',
    hero: {
      kicker: 'Daily picks',
      dek: 'Tracking dexterous hands every day across X, Xiaohongshu, GitHub, arXiv and WeChat. Curated summaries only, each with a link to the original.',
      stats: { daily: 'Daily briefs', weekly: 'Weekly reviews', sources: 'Sources', latest: 'Latest' },
      weekBanner: 'Weekly',
    },
    home: { issueKicker: 'Daily brief', recent: 'Recent briefs', weekly: 'Weekly reviews', allTags: 'All tags' },
    daily: { title: 'Daily briefs', list: 'Daily briefs', note: 'Updated daily around 08:00 Beijing time.', kind: 'Daily' },
    weekly: { title: 'Weekly reviews', kind: 'Weekly' },
    tags: {
      title: 'Tags',
      sources: 'Sources',
      topics: 'Topics',
      items: 'Items',
      itemsNote: 'Item tags across every brief. The number is how many items carry the tag.',
    },
    about: { title: 'About', heading: 'About this site' },
    glance: { label: 'At a glance', byImportance: 'By importance' },
    importance: (n: number) => `Importance ${n}`,
    footer: {
      note: 'Assembled with AI assistance. Commentary is summarised only; copyright stays with the original authors — see the source links.',
      rss: 'Subscribe',
      about: 'About & corrections',
    },
    totop: 'Back to top',
    lightbox: 'Image preview',
    lightboxHint: 'Tap outside to close',
    pn: 'Adjacent issues',
    feed: { title: 'RSS feed', description: 'A daily trend digest for dexterous hands: selected summaries with links to the originals.' },
    date: (d: Date | string, opts?: { weekday?: boolean }) => formatDate('en', d, opts),
    range: (a: Date | string, b: Date | string) => formatRange('en', a, b),
    tag: (t: string) => tagText('en', t),
    section: (s: string) => SECTION_EN[s] ?? TAG_EN[s] ?? s,
    altLangLabel: '中文',
  },
} as const;

export const t = (lang: Lang) => UI[lang];

/**
 * English display title for a report. English pages mirror the Chinese routes,
 * so the route id stays the Chinese one; only the displayed title is English.
 */
export function titleFor(lang: Lang, entry: { id: string; data: { title: string } }, kind: 'daily' | 'weekly'): string {
  if (lang === 'zh') return entry.data.title;
  const date = String(entry.id).slice(0, 10);
  if (kind === 'weekly') {
    // Weekly ids are start_end (2026-10-28_10-31); the end may be a bare MM-DD.
    const [a, b] = String(entry.id).split('_');
    const short = (s: string) => (s || '').slice(-5);
    return `Dexterous hand weekly · ${short(a)}–${short(b)}`;
  }
  return `Dexterous hand daily brief · ${date}`;
}

/** The leading part of a Chinese weekly title that is not the issue range (e.g. "灵巧手趋势周报 · "). */
export const WEEKLY_TITLE_PREFIXES = ['灵巧手趋势周报 · ', 'dex-trend周报 · ', '灵巧手周报 · '];
