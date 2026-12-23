import { defineConfig } from 'astro/config';

// GitHub Pages project site: https://1drag0n2.github.io/HackL0g.io/
export default defineConfig({
  site: 'https://1drag0n2.github.io',
  base: '/HackL0g.io',
  markdown: { shikiConfig: { theme: 'github-dark' } },
});
