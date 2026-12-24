import { defineConfig } from 'astro/config';

// GitHub Pages project site: https://1drag0n2.github.io/hackl0g.io/
export default defineConfig({
  site: 'https://1drag0n2.github.io',
  base: '/hackl0g.io',
  markdown: { shikiConfig: { theme: 'github-dark' } },
});
