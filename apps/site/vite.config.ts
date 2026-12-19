import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const siteRoot = import.meta.dirname;
const coreRoot = path.resolve(siteRoot, '../../packages/core');

const withSlash = (value: string) => value.replace(/\/?$/, '/');

/**
 * The version the site shows: the core package's (the five packages are version-locked, so it
 * is every package's). SITE_VERSION overrides it, for a snapshot built under another name
 * (`scripts/build-pages.mjs --snapshot=<version>`).
 */
const version: string =
  process.env.SITE_VERSION ??
  JSON.parse(fs.readFileSync(path.join(coreRoot, 'package.json'), 'utf8')).version;

/**
 * The site is served from the root of its own domain. SITE_BASE moves it: to a snapshot's
 * `v/<version>/` or the unreleased site's `next/` (scripts/build-pages.mjs sets it), or under
 * `/<repo>/` for a copy published without a domain.
 */
const base = withSlash(process.env.SITE_BASE || '/');
/**
 * Where the latest site and its `versions.json` live. The latest site is built there, so the
 * two are the same. The two other kinds of build live under it and are given SITE_ROOT=<root>:
 * a release's snapshot at `<root>v/<version>/` and the unreleased site at `<root>next/`
 * (`scripts/build-pages.mjs --snapshot` and `--next`). That difference is what tells them
 * from the latest site.
 */
const rootBase = withSlash(process.env.SITE_ROOT ?? base);
const besideLatest = rootBase !== base;

/** Storybook's story id: the title lowercased, runs of non-alphanumerics folded to `-`. */
function storyId(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function titleCase(folder: string): string {
  return folder
    .split('-')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

interface ElementEntry {
  name: string;
  tag: string;
  title: string;
  docsId: string;
}
interface ComponentEntry extends ElementEntry {
  children: ElementEntry[];
}
interface Group {
  category: string;
  components: ComponentEntry[];
}

type DocsComponent = {
  tag: string;
  filePath: string;
  docs: string;
  props: Record<string, unknown>[];
  events: Record<string, unknown>[];
  methods: Record<string, unknown>[];
  slots: Record<string, unknown>[];
  parts: Record<string, unknown>[];
  styles: Record<string, unknown>[];
};

/**
 * Everything the site knows about the components comes from two places in packages/core:
 * Stencil's `dist/docs.json` (the shipped set, with props, events, slots, parts) and the
 * `title:` of the story file next to each component (so links use the ids Storybook
 * actually generates).
 */
function readCatalogue() {
  const docs = JSON.parse(fs.readFileSync(path.join(coreRoot, 'dist/docs.json'), 'utf8'));
  const components = docs.components as DocsComponent[];

  // Slim per-element API data, one file each, loaded by the showcase on demand.
  const pick = (rows: Record<string, unknown>[], keys: string[]) =>
    rows.map((row) => Object.fromEntries(keys.map((k) => [k, row[k]])));
  const data = new Map(
    components.map((c) => [
      c.tag,
      {
        tag: c.tag,
        docs: c.docs,
        props: pick(c.props, ['name', 'attr', 'type', 'default', 'docs', 'required']),
        events: pick(c.events, ['event', 'detail', 'docs']),
        methods: pick(c.methods, ['name', 'signature', 'docs']),
        slots: pick(c.slots, ['name', 'docs']),
        parts: pick(c.parts, ['name', 'docs']),
        styles: pick(c.styles, ['name', 'docs']),
      },
    ]),
  );

  // Folder → primary component (named after the folder) plus its sub-elements.
  const folders = new Map<
    string,
    { category: string; primary?: ElementEntry; rest: ElementEntry[] }
  >();
  for (const comp of components) {
    const m = comp.filePath.match(/components\/([^/]+)\/([^/]+)\/([^/]+)\.tsx$/);
    if (!m) continue;
    const [, category, folder, base] = m;
    const storiesFile = path.join(
      coreRoot,
      'src/components',
      category,
      folder,
      `${base}.stories.ts`,
    );
    let title = `${titleCase(category)}/${titleCase(base.replace(/^empty-tortilla-/, ''))}`;
    if (fs.existsSync(storiesFile)) {
      const found = fs.readFileSync(storiesFile, 'utf8').match(/^\s*title:\s*'([^']+)'/m);
      if (found) title = found[1];
    }
    const entry: ElementEntry = {
      name: title.split('/').pop()!,
      tag: comp.tag,
      title,
      docsId: `${storyId(title)}--docs`,
    };
    const key = `${category}/${folder}`;
    const bucket = folders.get(key) ?? { category, rest: [] };
    // A few folders prefix their files with the tag namespace.
    if (base === folder || base === `empty-tortilla-${folder}`) bucket.primary = entry;
    else bucket.rest.push(entry);
    folders.set(key, bucket);
  }

  const groups = new Map<string, ComponentEntry[]>();
  for (const { category, primary, rest } of folders.values()) {
    const [head, ...children] = primary ? [primary, ...rest] : rest;
    const list = groups.get(category) ?? [];
    list.push({ ...head, children: children.sort((a, b) => a.name.localeCompare(b.name)) });
    groups.set(category, list);
  }
  const order = ['display', 'form', 'interactive', 'navigation', 'overlay', 'feedback', 'layout'];
  const index: Group[] = order
    .filter((c) => groups.has(c))
    .map((category) => ({
      category: titleCase(category),
      components: groups.get(category)!.sort((a, b) => a.name.localeCompare(b.name)),
    }));

  return { index, data };
}

function cataloguePlugin(): Plugin {
  const VIRTUAL_ID = 'virtual:component-index';
  const RESOLVED_ID = '\0' + VIRTUAL_ID;
  const DATA_PREFIX = '/components/data/';
  let catalogue: ReturnType<typeof readCatalogue>;

  return {
    name: 'component-catalogue',
    buildStart() {
      catalogue = readCatalogue();
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID;
    },
    load(id) {
      if (id === RESOLVED_ID) return `export default ${JSON.stringify(catalogue.index)};`;
    },
    // Production: one JSON asset per element next to the showcase page.
    generateBundle() {
      for (const [tag, entry] of catalogue.data) {
        this.emitFile({
          type: 'asset',
          fileName: `components/data/${tag}.json`,
          source: JSON.stringify(entry),
        });
      }
    },
    // Development: serve the same files from memory.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';
        if (!url.startsWith(DATA_PREFIX) || !url.endsWith('.json')) return next();
        const tag = url.slice(DATA_PREFIX.length, -'.json'.length);
        const entry = catalogue.data.get(tag);
        if (!entry) return next();
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(entry));
      });
    },
  };
}

/**
 * The public URL of the latest site, with a trailing slash. Canonical links, Open Graph tags,
 * JSON-LD and the sitemap need it absolute. It is the site's own domain, the one set as the
 * custom domain in the repository's Pages settings (a deploy from Actions reads no CNAME
 * file); SITE_URL replaces it for a copy published somewhere else. A snapshot and the
 * unreleased site are given the same URL, not their own: their pages name the latest ones as
 * canonical.
 */
const siteUrl = withSlash(process.env.SITE_URL || 'https://empty-tortilla.com/');

/** Pages listed in the sitemap, relative to the site URL. */
const sitemapPages = ['', 'components/'];

/**
 * Fills `%SITE_URL%` in the HTML entry points and emits robots.txt and sitemap.xml, so the
 * absolute URLs follow wherever the site is deployed.
 *
 * A snapshot is an old copy of pages the latest site has, and the unreleased site a copy of
 * them that is not released yet. Both are kept out of search results: `noindex` on every
 * page, no robots.txt or sitemap of their own, and no mention in the latest site's. And
 * `%SITE_URL%` being the latest site's, their canonical and Open Graph URLs are the latest
 * pages'.
 */
function seoPlugin(): Plugin {
  return {
    name: 'site-seo',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ({
        html: html.replaceAll('%SITE_URL%', siteUrl),
        tags: besideLatest
          ? [{ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' }]
          : [],
      }),
    },
    generateBundle() {
      if (besideLatest) return;
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}sitemap.xml\n`,
      });
      const urls = sitemapPages.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
    },
  };
}

/**
 * The favicon is the mark, kept in /logos/mark.svg (Storybook serves the same file).
 * Both pages link `favicon.svg` at the site root: a build emits it there, the dev server
 * answers with the file.
 */
function logoPlugin(): Plugin {
  const logo = path.resolve(siteRoot, '../../logos/mark.svg');
  return {
    name: 'site-logo',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'favicon.svg', source: fs.readFileSync(logo) });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/favicon.svg') return next();
        res.setHeader('Content-Type', 'image/svg+xml');
        res.end(fs.readFileSync(logo));
      });
    },
  };
}

/**
 * Storybook at /storybook/ in development too, exactly where the published site has it
 * (scripts/build-pages.mjs copies storybook-static there). The site's Storybook links and the
 * showcase's story frame and story index then use one address in both modes, same-origin —
 * no Storybook dev server on another port, no cross-origin fetch of its index. Serves the
 * last build (`pnpm storybook:build` refreshes it).
 */
function storybookPlugin(): Plugin {
  const dir = path.resolve(siteRoot, '../storybook/storybook-static');
  const TYPES: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
  };
  return {
    name: 'site-storybook',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0]);
        if (url !== '/storybook' && !url.startsWith('/storybook/')) return next();
        if (url === '/storybook') {
          res.statusCode = 301;
          res.setHeader('Location', '/storybook/');
          res.end();
          return;
        }
        if (!fs.existsSync(dir)) {
          res.statusCode = 503;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Storybook is not built yet: run `pnpm storybook:build`.');
          return;
        }
        let rel = url.slice('/storybook/'.length);
        if (rel === '' || rel.endsWith('/')) rel += 'index.html';
        const file = path.resolve(dir, rel);
        // Never outside the build folder (a `..` in the path).
        if (!file.startsWith(dir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
          return next();
        res.setHeader('Content-Type', TYPES[path.extname(file)] ?? 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  base,
  // What src/versions.ts knows about this build (declared in src/env.d.ts).
  define: {
    __SITE_VERSION__: JSON.stringify(version),
    __SITE_ROOT__: JSON.stringify(rootBase),
  },
  plugins: [cataloguePlugin(), seoPlugin(), logoPlugin(), storybookPlugin()],
  build: {
    // Browsers with native `light-dark()`. Below these the minifier rewrites it into
    // variables switched by `prefers-color-scheme`, which the Theme setting's
    // `color-scheme` cannot reach: Light and Dark would do nothing. Older browsers get the
    // light page instead (the `@supports` fallback at the top of site.css).
    cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    rollupOptions: {
      input: {
        main: path.join(siteRoot, 'index.html'),
        components: path.join(siteRoot, 'components/index.html'),
      },
    },
  },
  server: { port: 5180 },
  preview: { port: 5180 },
});
