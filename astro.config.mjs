import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://vtvt-media-portfolio.pages.dev',
  integrations: [sitemap()],
});
