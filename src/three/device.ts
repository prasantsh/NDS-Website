import * as THREE from 'three';
import { M, group, slab, puck, ring, box, trace, chip, display } from './kit';

/** Connected device whose five layers open and close: app, radio, firmware chip, board, enclosure. */
export function buildDevice() {
  const enclosure = group(
    slab(2.3, 0.34, 2.3, 0.44, M.navy, [0, 0, 0], { bevel: 0.05, hole: 0.13 }),
    slab(2.2, 0.08, 2.2, 0.4, M.navy, [0, -0.13, 0]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([a, b]) => [puck(0.12, 0.16, M.navy, [a * 0.78, -0.02, b * 0.78]), puck(0.055, 0.17, M.metal, [a * 0.78, -0.01, b * 0.78], 0.01)]),
  );
  const y = 0.045;
  const board = group(slab(1.92, 0.08, 1.92, 0.3, M.board, [0, 0, 0], { bevel: 0.012 }));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const o = -0.24 + i * 0.16;
    board.add(trace([[s * 0.42, o], [s * (0.56 + i * 0.05), o], [s * (0.68 + i * 0.05), o + 0.12], [s * (0.68 + i * 0.05), 0.5]], y));
    board.add(trace([[o, s * 0.42], [o, s * (0.56 + i * 0.05)], [o + 0.12, s * (0.68 + i * 0.05)], [0.5, s * (0.68 + i * 0.05)]], y));
  }
  board.add(
    slab(0.86, 0.012, 0.86, 0.04, M.trace, [0, y, 0], { bevel: 0.002 }),
    box(0.44, 0.2, 0.32, 0.04, M.metal, [0.62, y + 0.1, 0.72]),
    box(0.3, 0.12, 0.2, 0.02, M.deep, [-0.62, y + 0.06, 0.7]), box(0.16, 0.1, 0.28, 0.02, M.white, [0.72, y + 0.05, -0.62]),
    puck(0.11, 0.24, M.metal, [-0.7, y + 0.12, -0.62]), puck(0.11, 0.24, M.metal, [-0.42, y + 0.12, -0.72]),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ring(0.055, 0.014, M.metal, [a * 0.8, y, b * 0.8])),
  );
  const cpu = group(chip(0.92, -0.06, [0, 0], 0.16, 9), slab(0.6, 0.03, 0.6, 0.05, M.metal, [0, 0.125, 0], { bevel: 0.01 }));
  const radio = group(puck(0.24, 0.13, M.navy, [0, 0, 0], 0.05), puck(0.09, 0.02, M.glow, [0, 0.07, 0], 0.008));
  const waves = [0.5, 0.77, 1.04].map((r, i) => {
    const mat = (i ? M.tint : M.navy).clone(); mat.transparent = true;
    const w = ring(r, 0.017, mat); radio.add(w); return w;
  });
  const app = group(
    slab(1.12, 0.12, 2.06, 0.2, M.navy, [0, 0, 0], { bevel: 0.045 }),
    display(1.02, 1.96, (c, W, H) => {
      const rr = (x: number, y: number, w: number, h: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
      rr(0, 0, W, H, 150, '#fff');
      c.lineCap = 'round'; c.lineWidth = 74;
      c.strokeStyle = '#dbe3f1'; c.beginPath(); c.arc(W / 2, 560, 270, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
      c.strokeStyle = '#253b68'; c.beginPath(); c.arc(W / 2, 560, 270, Math.PI * 0.75, Math.PI * 1.75); c.stroke();
      c.fillStyle = '#17233c'; c.font = '560 210px "Mona Sans Variable", sans-serif'; c.textAlign = 'center'; c.fillText('21°', W / 2 + 24, 632);
      [1010, 1300, 1590].forEach((t, i) => {
        rr(90, t, W - 180, 230, 56, '#f1f3f7'); rr(160, t + 92, [330, 250, 290][i], 46, 23, '#8793aa');
        const on = i !== 1; rr(W - 350, t + 62, 190, 106, 53, on ? '#253b68' : '#c5cede');
        c.fillStyle = '#fff'; c.beginPath(); c.arc(on ? W - 213 : W - 297, t + 115, 40, 0, 7); c.fill();
      });
    }, [0, 0.063, 0]),
  );

  const parts = [app, radio, cpu, board, enclosure];
  const open = [1.72, 0.78, 0.02, -0.72, -1.6], shut = [0.16, 0.02, -0.12, -0.22, -0.34];
  const root = group(...parts);
  /** k: 0 closed, 1 fully open. */
  const setOpen = (k: number) => {
    parts.forEach((p, i) => { p.position.y = shut[i] + (open[i] - shut[i]) * k; });
    waves.forEach((w, i) => { w.scale.setScalar(0.25 + 0.75 * k); (w.material as THREE.Material).opacity = Math.max(0, k * 1.2 - 0.2) * (1 - i * 0.12); });
  };
  return { root, parts, waves, setOpen };
}
