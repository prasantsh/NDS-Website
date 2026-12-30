import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** /studio previews the 3D models. It exists in `npm run dev` only. */
const studio = {
  name: 'studio',
  hooks: { 'astro:config:setup': ({ command, injectRoute }) => {
    if (command === 'dev') injectRoute({ pattern: '/studio', entrypoint: './src/dev/studio.astro' });
  } },
};
/** BASE_PATH=/NDS-Website builds the temporary GitHub Pages copy, which lives under a folder. Without it the site is built for its own domain. */
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
const underBase = {
  name: 'under-base',
  hooks: { 'astro:build:done': ({ dir }) => {
    if (!base) return;
    const root = fileURLToPath(dir), at = `/(?!/|${base.slice(1)}(?:[/"#?]|$))`;
    for (const f of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))) {
      const html = readFileSync(join(root, f), 'utf8');
      writeFileSync(join(root, f), html.replace(new RegExp(`(\\s(?:href|src|poster)="|content="0;url=)${at}`, 'g'), `$1${base}/`));
    }
  } },
};
const aliases = /\/services\/(firmware|iot|IoT|backend|web-dev|app-dev)\/?$/;

export default defineConfig({
  site: 'https://nepaldigital.systems',
  base: base || undefined,
  integrations: [sitemap({ filter: (page) => !aliases.test(page) && !/\/apply\/?$/.test(page) }), studio, underBase],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },   // pages are ready by the time a link is clicked
  // Prepared when the dev server starts, so the 3D never waits on (or loses) a late-built copy of three.js
  vite: { optimizeDeps: { include: ['three', 'three/examples/jsm/environments/RoomEnvironment.js', 'three/examples/jsm/geometries/RoundedBoxGeometry.js', 'three/examples/jsm/utils/BufferGeometryUtils.js'] } },
  devToolbar: { enabled: false },
});
