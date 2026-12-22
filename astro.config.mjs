import { defineConfig } from 'astro/config';

// Repo llamado TUUSUARIO.github.io -> no hace falta "base".
// Si el repo tiene otro nombre (ej. "blog"), añade: base: '/blog'
export default defineConfig({
  site: 'https://1Drag0n2.github.io',
  markdown: { shikiConfig: { theme: 'github-dark' } },
});
