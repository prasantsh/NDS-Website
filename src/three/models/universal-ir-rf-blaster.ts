import * as THREE from 'three';
import { M, box, cable, group, mesh, puck, ring, slab } from '../kit';

const lathe = (pts: [number, number][], mat: THREE.Material) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 96), mat);
const arc = (cx: number, cy: number, r: number, a: number, b: number, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as [number, number]; });
const H = Math.PI / 2;

/** Smart remote hub: glossy base, smoked dome over a crown of infrared emitters, with the kind of remote it replaces. */
export default () => {
  // Base, with a parting line just above the foot
  const base = lathe([[0, 0.03], [0.9, 0.03], ...arc(0.94, 0.09, 0.06, -H, 0), [1, 0.13], [0.982, 0.138], [0.982, 0.152], [1, 0.16], ...arc(0.92, 0.36, 0.08, 0, H), [0.87, 0.44], [0.87, 0.36], [0, 0.36]], M.navy);
  const foot = puck(0.84, 0.05, M.deep, [0, 0.025, 0], 0.01);
  const light = M.glow.clone(), halo = ring(0.895, 0.014, light, [0, 0.44, 0]);

  // Smoked dome: an even, slightly flattened cap
  const smoke = M.screen.clone(); smoke.transparent = true; smoke.opacity = 0.26; smoke.depthWrite = false;
  const far = smoke.clone(); far.side = THREE.BackSide; far.opacity = 0.62;
  const dome = lathe([[0.862, 0.4], [0.862, 0.47], ...Array.from({ length: 28 }, (_, i) => { const a = ((i + 1) / 28) * H; return [Math.cos(a) * 0.862, 0.47 + Math.sin(a) * 0.5] as [number, number]; })], smoke);
  dome.castShadow = false; dome.renderOrder = 2;
  const inner = new THREE.Mesh(dome.geometry, far); inner.renderOrder = 1;

  // Emitters: 5 mm LEDs leaning outwards round a raised hub, one looking straight up
  const hub = group(puck(0.8, 0.04, M.board, [0, 0.38, 0], 0.01), lathe([[0.4, 0.39], [0.33, 0.52], ...arc(0.27, 0.54, 0.05, 0, H), [0, 0.59]], M.navy));
  const lamps: THREE.MeshStandardMaterial[] = [];
  const led = (s = 1) => {
    const mat = M.glow.clone(); mat.emissiveIntensity = 1; lamps.push(mat);
    const g = group(
      lathe([[0, 0], [0.066, 0], [0.066, 0.17], ...arc(0, 0.17, 0.066, 0, H, 10)], mat),
      puck(0.088, 0.05, M.metal, [0, 0, 0], 0.012));
    g.scale.setScalar(s); return g;
  };
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, l = led(), arm = new THREE.Group();
    l.position.set(0.4, 0.475, 0); l.rotation.z = -1.02; arm.add(l); arm.rotation.y = a; hub.add(arm);
  }
  const up = led(1.15); up.position.y = 0.6; hub.add(up);

  // USB-C lead leaving the back, round to the right
  const out = new THREE.Vector3(0.94, 0, -0.34).normalize(), side = Math.atan2(-out.z, out.x);
  const lead = group(box(0.2, 0.11, 0.25, 0.05, M.deep, [1.06, 0.2, 0]), box(0.05, 0.075, 0.2, 0.035, M.metal, [0.975, 0.2, 0]), puck(0.045, 0.12, M.deep, [1.19, 0.2, 0], 0.015, [0, 0, H]));
  lead.rotation.y = side;
  const s = out.clone().multiplyScalar(1.2), e: [number, number, number] = [0.98, 0.06, 0.98];
  const wire = cable([[s.x, 0.2, s.z], [s.x + 0.15, 0.17, s.z - 0.03], [s.x + 0.28, 0.06, s.z + 0.16], [s.x + 0.24, 0.034, s.z + 0.55], [1.22, 0.034, 0.7], e], 0.034, M.deep);
  const plug = group(box(0.16, 0.11, 0.34, 0.05, M.deep, [0, 0, 0.14]), box(0.12, 0.05, 0.2, 0.024, M.metal, [0, 0, 0.36])); plug.position.set(...e); plug.rotation.y = -0.72;

  // A slim white remote
  const rc = group(slab(0.52, 0.15, 1.75, 0.2, M.white, [0, 0.085, 0], { bevel: 0.05 }), slab(0.4, 0.02, 1.5, 0.12, M.deep, [0, 0.008, 0], { bevel: 0.004 }));
  const T = 0.16;
  rc.add(ring(0.155, 0.04, M.navy, [0, T, -0.32]), puck(0.075, 0.04, M.navy, [0, T, -0.32], 0.015), puck(0.045, 0.03, M.navy, [-0.11, T, -0.66], 0.012), puck(0.045, 0.03, M.tint, [0.11, T, -0.66], 0.012));
  for (let r = 0; r < 4; r++) for (const x of [-0.11, 0.11]) rc.add(puck(0.052, 0.035, M.tint, [x, T, 0.06 + r * 0.17], 0.014));
  rc.position.set(-0.45, 0, 1.36); rc.rotation.y = 0.92;

  const g = group(foot, base, halo, hub, inner, dome, lead, wire, plug, rc);
  // A command going out: the crown fires round once, then rests
  g.userData.tick = (t: number) => lamps.forEach((m, i) => { const p = ((t * 0.35) % 1) * 14 - i; m.emissiveIntensity = 0.7 + 1.2 * Math.exp(-p * p * 0.7); });
  return g;
};
