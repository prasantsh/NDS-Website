import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/** /studio previews the 3D models. It exists in `npm run dev` only. */
const studio = {
  name: 'studio',
  hooks: { 'astro:config:setup': ({ command, injectRoute }) => {
    if (command === 'dev') injectRoute({ pattern: '/studio', entrypoint: './src/dev/studio.astro' });
  } },
};
const aliases = /\/services\/(firmware|iot|IoT|backend|web-dev|app-dev)\/?$/;

export default defineConfig({
  site: 'https://nepaldigital.systems',
  integrations: [sitemap({ filter: (page) => !aliases.test(page) && !/\/apply\/?$/.test(page) }), studio],
  devToolbar: { enabled: false },
});
