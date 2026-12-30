// Checks every internal link, anchor and image in dist/. Run after `npm run build`.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
const pages = readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(pages.map((p) => [p, readFileSync(`dist/${p}`, 'utf8')]));
const base = (process.env.BASE_PATH ?? '').replace(/\/$/, '');
let bad = 0, n = 0;
for (const [p, h] of Object.entries(html)) {
  if (/http-equiv="refresh"/.test(h)) continue;
  const h1 = (h.match(/<h1[\s>]/g) || []).length, desc = /<meta name="description" content="[^"]{20,}/.test(h);
  if (h1 !== 1 || !desc) { bad++; console.log(`${p}: h1=${h1} description=${desc}`); }
  for (const [, url] of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    n++; const [path, hash] = url.replace(/&#38;|&amp;/g, '&').split('#'), clean = decodeURI(path.split('?')[0]).slice(base.length) || '/';
    if (!url.startsWith(base)) { bad++; console.log(`${p}: outside ${base}: ${url}`); continue; }
    const file = [clean.slice(1), `${clean.slice(1).replace(/\/$/, '')}/index.html`.replace(/^\//, ''), `${clean.slice(1)}.html`].find((f) => f && existsSync(`dist/${f}`) && statSync(`dist/${f}`).isFile());
    if (!file) { bad++; console.log(`${p}: missing ${url}`); }
    else if (hash && !html[file]?.includes(`id="${hash}"`)) { bad++; console.log(`${p}: no anchor ${url}`); }
  }
}
console.log(`${pages.length} pages, ${n} links, ${bad} problems`); process.exit(bad ? 1 : 0);
