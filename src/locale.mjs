// Which language the report body being rendered is in.
//
// Chinese pages use Astro's own markdown pipeline. English translations render through
// the `en-*` entry type in src/markdown.mjs, which sets this flag while it renders.
export const pageLang = () => (globalThis.__dextrendLocale === 'en' ? 'en' : 'zh');
