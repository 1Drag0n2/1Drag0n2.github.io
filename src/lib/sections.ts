export const sections = {
  noticias: { name: 'Threat Intel', blurb: 'Security news, context, and signals worth tracking.' },
  writeups: { name: 'Write-ups', blurb: 'CTFs, labs, and responsibly disclosed findings.' },
  tutoriales: { name: 'Field Guides', blurb: 'Practical notes on tools, techniques, and workflows.' },
  experiencias: { name: 'Field Notes', blurb: 'Lessons from research, bug bounty, and the journey.' },
} as const;
export type SectionId = keyof typeof sections;
