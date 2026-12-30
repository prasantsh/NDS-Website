import { canWebGL } from './webgl';
/** Project cards: the product turns with the pointer. three.js is only downloaded on the first hover. */
const able = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches;
const cards = able ? document.querySelectorAll<HTMLElement>('.product[data-turn]') : [];
let over: HTMLElement | undefined, yaw = 0, ok: boolean | undefined;
cards.forEach((el) => {
  const link = el.closest('a') ?? el, slug = el.dataset.turn!;
  const send = (to: () => number | null) => import('../three/turntable').then(({ aim }) => aim(el, slug, to())).catch(() => {});
  const move = (e: PointerEvent) => {
    if (!(ok ??= canWebGL())) return;
    const r = link.getBoundingClientRect();
    over = el; yaw = ((e.clientX - r.left) / r.width - 0.5) * 0.9;
    send(() => (over === el ? yaw : null));
  };
  link.addEventListener('pointerenter', move);
  link.addEventListener('pointermove', move);
  link.addEventListener('pointerleave', () => { if (over === el) over = undefined; if (ok) send(() => (over === el ? yaw : null)); });
});
