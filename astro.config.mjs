import { defineConfig } from 'astro/config';

// Deploy configuration for GitHub Pages (https://vuybruh.github.io/)
export default defineConfig({
  site: 'https://vuybruh.github.io',
  base: '/',
  output: 'static',
  build: {
    assets: '_astro',
  },
});
