export const site = {
  name: 'HackL0g.io',
  tagline: 'Pentesting | bug bounty | hacking',
};
export const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
