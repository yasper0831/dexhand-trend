// Markdown rendering for report bodies, in the language of the page that shows them.
//
// Astro renders a body once, when content is synced, with the site's rehype plugins
// (rehype-markers.mjs and rehype-media.mjs add the importance badges, tag chips and
// figure captions). Those plugins need the report's language, and the language of a
// report is the language of the page that shows it.
//
// So this integration wraps Astro's markdown entry type and picks the renderer from
// the entry being rendered: a translation in src/content/en/ renders through a
// processor with the English labels, everything else (the Chinese source reports)
// renders through Astro's own renderer with the Chinese labels. The language follows
// the entry, and the locale is set for one render only, so the labels never depend on
// the order in which pages happen to be built.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkSectionHeadings from './remark-sections.mjs';
import rehypeMarkers from './rehype-markers.mjs';
import rehypeMedia from './rehype-media.mjs';

const require = createRequire(import.meta.url);
const astroRoot = require.resolve('astro/package.json');
const entryTypePath = fileURLToPath(new URL('./dist/vite-plugin-markdown/content-entry-type.js', new URL(`file://${astroRoot}`)));

const ENGLISH = '__dextrendLocale';
const ENGLISH_FILE = /\/src\/content\/en\//;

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
            return async (entry) => {
              if (!ENGLISH_FILE.test(String(entry.filePath))) return render(entry);
              // The locale is set for this render only and the processor is the English
              // one, so no other report can pick up these labels.
              globalThis[ENGLISH] = 'en';
              try {
                const result = await english.render(entry.body ?? '', { frontmatter: entry.data });
                return {
                  html: result.code,
                  metadata: {
                    ...result.metadata,
                    imagePaths: result.metadata.localImagePaths.concat(result.metadata.remoteImagePaths),
                  },
                };
              } finally {
                globalThis[ENGLISH] = undefined;
              }
            };
          },
        });
      },
    },
  };
}
