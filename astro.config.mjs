import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://kerven-portfolio.pages.dev',
  integrations: [sitemap()],
});
