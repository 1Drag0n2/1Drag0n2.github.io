export const sections = {
  noticias: { name: 'Noticias', blurb: 'Qué pasó en seguridad y por qué importa.' },
  writeups: { name: 'Write-ups', blurb: 'CTFs, máquinas y hallazgos ya divulgables.' },
  tutoriales: { name: 'Tutoriales', blurb: 'Mini guías de herramientas, al grano.' },
  experiencias: { name: 'Experiencias', blurb: 'Lecciones de auditorías, bounty y carrera.' },
} as const;
export type SectionId = keyof typeof sections;
