import { M, box, display, group, puck, ring, slab } from '../kit';

/** Landscape wall tablet running the thermostat, with the radar module docked below it. */
export default () => {
  const wall = box(3.7, 2.86, 0.24, 0.07, M.tint, [0, 1.43, 0]);
  const plate = slab(2.6, 0.08, 1.6, 0.12, M.metal);
  const body = slab(3, 0.16, 1.96, 0.17, M.navy, [0, 0.12, 0], { bevel: 0.06 });
  const glass = slab(2.88, 0.03, 1.84, 0.13, M.screen, [0, 0.196, 0], { bevel: 0.012 });
  const face = display(2.7, 1.66, (c, W, H) => {
    const x = W / 2, y = H / 2 + 14, R = 236, a0 = Math.PI * 0.75, span = Math.PI * 1.5, at = 0.58;
    c.lineCap = 'round';
    for (let i = 0; i <= 60; i++) {
      const a = a0 + (span * i) / 60, on = i / 60 <= at;
      c.strokeStyle = on ? '#9cc3ff' : '#33456e'; c.lineWidth = 7; c.beginPath();
      c.moveTo(x + Math.cos(a) * (R - 16), y + Math.sin(a) * (R - 16)); c.lineTo(x + Math.cos(a) * (R + 16), y + Math.sin(a) * (R + 16)); c.stroke();
    }
    const k = a0 + span * at;
    c.strokeStyle = '#fff'; c.lineWidth = 15; c.beginPath(); c.moveTo(x + Math.cos(k) * (R - 34), y + Math.sin(k) * (R - 34)); c.lineTo(x + Math.cos(k) * (R + 30), y + Math.sin(k) * (R + 30)); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '560 176px "Mona Sans Variable", sans-serif'; c.fillText('21°', x + 16, y + 6);
    for (const s of [-1, 1]) {
      const bx = x + s * 390;
      c.fillStyle = '#1e2f57'; c.beginPath(); c.arc(bx, y, 58, 0, 7); c.fill();
      c.strokeStyle = '#dbe8ff'; c.lineWidth = 9; c.beginPath(); c.moveTo(bx - 21, y); c.lineTo(bx + 21, y); if (s > 0) { c.moveTo(bx, y - 21); c.lineTo(bx, y + 21); } c.stroke();
    }
  }, [0, 0.214, 0]);
  const tablet = group(plate, body, glass, face);
  tablet.rotation.x = Math.PI / 2; tablet.position.set(0, 1.62, 0.15);
  // Radar module: a small pod with a domed window
  const pod = group(slab(0.95, 0.2, 0.34, 0.17, M.white, [0, 0.1, 0], { bevel: 0.06 }), ring(0.105, 0.014, M.metal, [0, 0.2, 0]), puck(0.095, 0.1, M.navy, [0, 0.2, 0], 0.045), puck(0.022, 0.02, M.glow, [0.3, 0.198, 0], 0.006));
  pod.rotation.x = Math.PI / 2; pod.position.set(0, 0.36, 0.11);
  const g = group(wall, tablet, pod);
  g.rotation.y = 0.56;
  return g;
};
