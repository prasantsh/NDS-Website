import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** The only materials used on the site, so that every product looks shot in one studio. */
const phys = (color: string, o: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...o });
export const M = {
  navy: phys('#253b68', { roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),      // glossy brand shell
  deep: phys('#182746', { roughness: 0.45, clearcoat: 0.4 }),                              // chips, rubber, sockets
  white: phys('#f4f6fa', { roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }),    // moulded plastic
  tint: phys('#b9c9e6', { roughness: 0.35, clearcoat: 0.5 }),                              // soft blue parts
  grey: phys('#a0a0a0', { roughness: 0.5 }),                                               // logo grey
  metal: phys('#c9ced6', { roughness: 0.22, metalness: 1 }),                               // cans, pins, contacts
  board: phys('#1f3a75', { roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }),    // circuit board
  trace: phys('#8ea9dd', { roughness: 0.3, metalness: 0.6 }),                              // copper traces, tinted
  screen: phys('#0f1a33', { roughness: 0.08, clearcoat: 1 }),                              // glass display
  glow: new THREE.MeshStandardMaterial({ color: '#dbe8ff', emissive: '#9cc3ff', emissiveIntensity: 0.9, roughness: 0.4 }), // lit LED or lens, use sparingly
  frost: phys('#ffffff', { roughness: 0.35, transparent: true, opacity: 0.55, clearcoat: 0.6, depthWrite: false }),        // diffuser
};
export type Mat = THREE.Material;
type V3 = [number, number, number];

export function mesh(geo: THREE.BufferGeometry, mat: Mat, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...at); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true;
  return m;
}
export const group = (...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...kids); return g; };
/** Rounded box, centred. Sizes are x, y (up), z. */
export const box = (w: number, h: number, d: number, r: number, mat: Mat, at?: V3, rot?: V3) =>
  mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), mat, at, rot);

const rr = (w: number, d: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
  return s;
};
/** Flat slab lying on XZ with large corner radius and softened edges. `hole` cuts an inset opening (wall thickness). Centred on y. */
export function slab(w: number, h: number, d: number, r: number, mat: Mat, at?: V3, o: { bevel?: number; hole?: number } = {}) {
  const b = Math.min(o.bevel ?? 0.03, h / 2.2);
  const shape = rr(w - 2 * b, d - 2 * b, Math.max(r - b, 0.01));
  if (o.hole) shape.holes.push(new THREE.Path(rr(w - 2 * o.hole, d - 2 * o.hole, Math.max(r - o.hole, 0.02)).getPoints(24).reverse()));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
  return mesh(g, mat, at);
}
/** Cylinder standing on Y with softened rims, centred. */
export function puck(radius: number, h: number, mat: Mat, at?: V3, bevel = 0.03, rot?: V3) {
  const b = Math.min(bevel, h / 2.1, radius / 2), pts = [new THREE.Vector2(0, -h / 2)];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(radius - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); pts.push(new THREE.Vector2(radius - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(0, h / 2));
  return mesh(new THREE.LatheGeometry(pts, 72), mat, at, rot);
}
/** Ring lying flat on XZ. arc in radians. */
export const ring = (radius: number, tube: number, mat: Mat, at?: V3, arc = Math.PI * 2, rot: V3 = [Math.PI / 2, 0, 0]) =>
  mesh(new THREE.TorusGeometry(radius, tube, 14, 96, arc), mat, at, rot);
/** Smooth cable through points. */
export const cable = (pts: V3[], radius: number, mat: Mat) =>
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 80, radius, 12), mat);
/** Straight-segment trace on a board's top face at height y. */
export function trace(pts: [number, number][], y: number, width = 0.018, mat: Mat = M.trace) {
  const g = new THREE.Group();
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
    const m = mesh(new THREE.BoxGeometry(len + width, 0.006, width), mat, [(ax + bx) / 2, y, (az + bz) / 2], [0, -Math.atan2(bz - az, bx - ax), 0]);
    m.castShadow = false; g.add(m);
  }
  return g;
}
/** Square IC with metal legs, sitting on y. */
export function chip(size: number, y: number, at: [number, number] = [0, 0], h = 0.09, legs = 7) {
  const g = group(box(size, h, size, 0.018, M.deep, [0, h / 2 + 0.015, 0]));
  for (let i = 0; i < legs; i++) for (const s of [-1, 1]) {
    const p = (i - (legs - 1) / 2) * (size * 0.82) / (legs - 1);
    g.add(mesh(new THREE.BoxGeometry(size * 0.05, 0.02, size * 0.1), M.metal, [p, 0.012, s * (size / 2 + size * 0.03)]));
    g.add(mesh(new THREE.BoxGeometry(size * 0.1, 0.02, size * 0.05), M.metal, [s * (size / 2 + size * 0.03), 0.012, p]));
  }
  g.position.set(at[0], y, at[1]);
  return g;
}
/** Flat display graphics: draw with canvas 2D. Returns an unlit plane lying on XZ, facing up. */
export function display(w: number, d: number, paint: (c: CanvasRenderingContext2D, W: number, H: number) => void, at?: V3, rot: V3 = [-Math.PI / 2, 0, 0]) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * d) / w);
  paint(c.getContext('2d')!, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }), at, rot);
  m.castShadow = m.receiveShadow = false;
  return m;
}
