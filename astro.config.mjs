import { defineConfig } from 'astro/config';

// This repository is the account's GitHub Pages user site.
// Keep the site at https://1drag0n2.github.io/ (no project subpath).
export default defineConfig({
  site: 'https://1drag0n2.github.io',
  markdown: { shikiConfig: { theme: 'github-dark' } },
});
