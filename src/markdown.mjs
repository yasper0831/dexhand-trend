// Markdown rendering for report bodies.
//
// Astro renders a body once, when content is synced, with the site's rehype plugins
// (rehype-markers.mjs and rehype-media.mjs label importance badges, tag chips and
// figure captions). This integration wraps Astro's renderer with a locale switch:
// while an English translation renders, `globalThis.__dextrendLocale` is 'en' and the
// plugins use the English labels and English tag links (see src/locale.mjs).
//
// A report renders in English when it has a translation: the renderer keys off the
// file path, and an entry from src/content/en/<kind>/<id>.md renders that translation's
// markdown with the English labels. Chinese entries (src/content/daily, weekly) and
// reports without a translation render through Astro's own pipeline unchanged.
// Renders take turns because the locale is a build-global and Astro renders many
// bodies in parallel.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkSectionHeadings from './remark-sections.mjs';
import rehypeMarkers from './rehype-markers.mjs';
import rehypeMedia from './rehype-media.mjs';

const require = createRequire(import.meta.url);
const astroRoot = require.resolve('astro/package.json');
const entryTypePath = fileURLToPath(new URL('./dist/vite-plugin-markdown/content-entry-type.js', new URL(`file://${astroRoot}`)));

const LOCK = Symbol.for('dextrend.render-lock');
const LOCALE = '__dextrendLocale';
const ENGLISH = /\/src\/content\/(daily|weekly)\//;
const kindOf = (filePath) => (String(filePath).includes('/weekly/') ? 'weekly' : 'daily');

async function exclusive(fn) {
  const prev = globalThis[LOCK] ?? Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  globalThis[LOCK] = prev.then(() => current);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (globalThis[LOCK] === current) globalThis[LOCK] = undefined;
  }
}

export default function localeMarkdown() {
  let base;
  let english;
  return {
    name: 'dextrend-locale-markdown',
    hooks: {
      'astro:config:setup'({ addContentEntryType }) {
        // Loaded with Node's own module loader (not Vite's) so it works while Astro
        // is still setting up.
        ({ markdownContentEntryType: base } = require(entryTypePath));
        addContentEntryType({
          ...base,
          async getRenderFunction(config) {
            const render = await base.getRenderFunction(config);
            english ??= await createMarkdownProcessor({
              ...config.markdown,
              remarkPlugins: [remarkSectionHeadings],
              rehypePlugins: [rehypeMarkers, rehypeMedia],
            });
            return (entry) => exclusive(async () => {
              if (!ENGLISH.test(String(entry.filePath))) return render(entry);
              const kind = kindOf(entry.filePath);
              // The Chinese pass already replaced the markers with Chinese chips, so the
              // English processor works from the markdown instead of the rendered HTML.
              const markdown = readFileSync(fileURLToPath(new URL(`./content/en/${kind}/${entry.id}.md`, import.meta.url)), 'utf8');
              globalThis[LOCALE] = 'en';
              try {
                const result = await english.render(markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ''), { frontmatter: entry.data });
                return {
                  html: result.code,
                  metadata: {
                    ...result.metadata,
                    imagePaths: result.metadata.localImagePaths.concat(result.metadata.remoteImagePaths),
                  },
                };
              } finally {
                globalThis[LOCALE] = undefined;
              }
            });
          },
        });
      },
    },
  };
}
