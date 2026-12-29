import postsData from '../../../content/posts.json';
import images from '../../../content/images.json';

export const page = postsData.page;
const API = 'https://api.nepaldigital.systems';

/** Uploaded image path -> local copy when we have one, otherwise the CMS address. */
const picture = (src: string) => {
  const hit = (images as any[]).find((i) => i.original === src.replace(API, ''));
  if (!hit) return { src: src.startsWith('/uploads/') ? API + src : src, alt: '' };
  return { src: hit.file, width: hit.width, height: hit.height, alt: hit.subject.replace(/\s*\([^)]*\)$/, '') };
};

const esc = (s: string) => s.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const allowed = new Set('p,h1,h2,h3,h4,ul,ol,li,a,strong,b,em,i,code,pre,blockquote,br,hr,img,table,thead,tbody,tr,th,td,figure,figcaption,sup,sub'.split(','));

/** Rebuilds every tag from an allowlist, so classes, styles, handlers and unknown tags never get through. */
const sanitize = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|svg|math|template|noscript)\b[\s\S]*?(<\/\1\s*>|$)/gi, '')
    .replace(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|</gi, (whole, close, name, attrs) => {
      if (whole === '<') return '&lt;';
      const tag = name.toLowerCase();
      if (!allowed.has(tag)) return '';
      if (close) return `</${tag}>`;
      const attr = (key: string) => {
        const m = attrs.match(new RegExp(`(?:^|\\s)${key}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
        return m ? (m[1] ?? m[2]) as string : '';
      };
      if (tag === 'a') {
        const href = attr('href').trim();
        return /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(href) ? `<a href="${esc(href)}">` : '<a>';
      }
      if (tag === 'img') {
        const src = attr('src').trim();
        if (!/^(https?:\/\/|\/)/i.test(src)) return '';
        const p = picture(src);
        // The CMS fills alt with the file name, which helps nobody.
        const alt = p.alt || (/\.(png|jpe?g|webp|gif)$/i.test(attr('alt')) ? '' : attr('alt'));
        return `<img src="${esc(p.src)}" alt="${esc(alt)}"${p.width ? ` width="${p.width}" height="${p.height}"` : ''} loading="lazy">`;
      }
      return `<${tag}>`;
    });

const prepare = (post: any) => {
  const title = post.title.trim().replace(/\s*:$/, '');
  let html = sanitize(post.contentHtml);
  // The body repeats the title as its own h1. Keep whatever it adds as the standfirst.
  let standfirst = '';
  html = html.replace(/^\s*<h1>([\s\S]*?)<\/h1>/, (whole, inner) => {
    const text = plain(inner);
    if (!text.toLowerCase().startsWith(title.toLowerCase())) return whole;
    standfirst = text.slice(title.length).replace(/^[\s:]+/, '');
    return '';
  });
  html = html.replace(/<(\/?)h1>/g, '<$1h2>');
  if (!/<h2>/.test(html)) html = html.replace(/<(\/?)h3>/g, '<$1h2>');
  html = html
    .replace(/<(h[234])>([\s\S]*?)<\/\1>/g, (_, h, inner) => `<${h}>${inner.replace(/<\/?(strong|b)>/g, '')}</${h}>`)
    .replace(/<a( href="[^"]*")?>\s+/g, ' <a$1>');
  // Stored excerpts are cut mid-sentence, so use the first full sentence of the article.
  const opening = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => plain(m[1])).find((t) => t.length > 90);
  const summary = opening?.match(/^.*?[.?!](?=\s|$)/)?.[0] ?? post.excerpt;
  const date = new Date(post.publishedAt);
  return {
    slug: post.slug as string, title, standfirst, html, summary,
    cover: post.image ? picture(post.image) : null,
    iso: date.toISOString(),
    date: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kathmandu' }),
  };
};

export const posts = (postsData.posts as any[]).map(prepare).sort((a, b) => b.iso.localeCompare(a.iso));
