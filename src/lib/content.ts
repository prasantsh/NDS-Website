import site from '../../content/site.json';
import servicesData from '../../content/services.json';
import projectsData from '../../content/projects.json';
import images from '../../content/images.json';

export { site };
export const contact = {
  ...site.contact,
  // The old link was missing Nepal's country code.
  whatsappHref: 'https://wa.me/9779851280029',
};
export const services: any[] = (servicesData as any).services;
export const categories = (servicesData as any).categories.map((c: any) => ({
  ...c,
  id: c.title.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-'),
  items: c.services.map((slug: string) => services.find((s) => s.slug === slug)),
}));
export const projects: any[] = ((projectsData as any).projects ?? projectsData).map((p: any) => ({ ...p, title: p.title.replace(' - ', ': ') }));
/** Old hashed site path -> local file record { file, width, height, subject }. */
export const image = (original: string): any => {
  const hit = (images as any[]).find((i) => i.original === original);
  if (!hit) throw new Error(`No local image for ${original}`);
  return hit;
};
export const nav = [
  { label: 'Services', to: '/services' },
  { label: 'Projects', to: '/projects' },
  { label: 'About', to: '/about' },
  { label: 'Careers', to: '/careers' },
  { label: 'Blog', to: '/blog' },
];
/** "Hardware & PCB Design" -> "Hardware and PCB design" */
export const sentence = (t: string) =>
  t.replace(/ & /g, ' and ').replace(/ (?!Linux\b)([A-Z])(?=[a-z]+\b)/g, (m) => m.toLowerCase());
