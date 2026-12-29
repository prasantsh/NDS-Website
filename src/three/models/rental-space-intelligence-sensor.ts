import * as THREE from 'three';
import { M, group, mesh, puck, ring, slab } from '../kit';

const H = Math.PI / 2;
const lathe = (pts: [number, number][], mat: THREE.Material) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 128), mat);
const arc = (cx: number, cy: number, r: number, a: number, b: number, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as [number, number]; });

/** Round room sensor in its desk cradle: perforated air intake, microphones, glossy radar window and a status ring. */
export default () => {
  const R = 1.25, T = 0.2;                                      // built facing +y, then stood up
  const back = lathe([[0, -0.26], [1, -0.26], ...arc(1.07, -0.12, 0.14, -H, 0), [1.21, -0.06], [1.15, -0.058], [1.15, 0.03], [0, 0.03]], M.white);
  const shell = lathe([[1.15, 0.02], [R, 0.022], ...arc(R - 0.1, T - 0.1, 0.1, 0, H, 10), [1.1, T], [1.1, T - 0.06]], M.white);
  // Side intake: fine fins bridging the gap between the two shells
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.018), M.white, 120), o = new THREE.Object3D();
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; o.position.set(Math.cos(a) * 1.15, -0.018, Math.sin(a) * 1.15); o.rotation.y = -a; o.updateMatrix(); fins.setMatrixAt(i, o.matrix); }
  const gap = puck(1.13, 0.1, M.deep, [0, -0.015, 0], 0.005);

  // Perforated grille: real holes over a dark cavity
  const disc = new THREE.Shape(new THREE.EllipseCurve(0, 0, 1.105, 1.105).getPoints(160).slice(0, -1));
  const cut = (x: number, y: number, r: number) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); disc.holes.push(p); };
  disc.holes.push(new THREE.Path(new THREE.EllipseCurve(0, 0, 0.6, 0.6, 0, Math.PI * 2, true).getPoints(120).slice(0, -1)));
  for (let k = 0; k < 5; k++) { const r = 0.71 + k * 0.08, n = 60; for (let i = 0; i < n; i++) { const a = ((i + (k % 2) / 2) / n) * Math.PI * 2; cut(Math.cos(a) * r, Math.sin(a) * r, 0.017 + k * 0.0032); } }
  const gg = new THREE.ExtrudeGeometry(disc, { depth: 0.04, bevelEnabled: false, curveSegments: 7 }); gg.rotateX(-H);
  const grille = mesh(gg, M.white, [0, T - 0.052, 0]);
  const cavity = puck(1.1, 0.03, M.deep, [0, 0.09, 0], 0.005);

  // Radar window: shallow glossy dome with one fine groove, in a lit ring
  const dome = lathe([[0.555, 0.1], [0.555, T], ...arc(0.525, T, 0.03, 0, H * 0.85, 6), ...Array.from({ length: 80 }, (_, i) => { const r = 0.5 * (1 - (i + 1) / 80), g = (c: number) => 0.007 * Math.exp(-(((r - c) / 0.008) ** 2)); return [r, T + 0.03 + 0.045 * (1 - (r / 0.52) ** 2) - g(0.36)] as [number, number]; })], M.navy);
  const light = M.glow.clone(), status = ring(0.578, 0.022, light, [0, T - 0.008, 0]);
  const mics = [0, 1, 2, 3].map((i) => { const a = i * H + H / 2; return puck(0.014, 0.01, M.deep, [Math.cos(a) * 0.43, T + 0.0405, Math.sin(a) * 0.43], 0.002); });
  const unit = group(back, gap, fins, shell, cavity, grille, dome, status, ...mics);
  unit.rotation.x = 1.06; unit.position.y = 1.22;

  const cradle = group(slab(1.5, 0.24, 1.25, 0.42, M.navy, [0, 0.12, 0.36], { bevel: 0.08 }));
  const g = group(unit, cradle);
  g.rotation.y = 0.48;
  g.userData.tick = (t: number) => { light.emissiveIntensity = 0.85 + 0.4 * Math.sin(t * 1.1); };
  return g;
};
