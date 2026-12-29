import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/** Flattens a still model to one mesh per material, so a scene with many products stays cheap to draw. */
export function bake(src: THREE.Object3D) {
  src.updateMatrixWorld(true);
  const sets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const add = (g0: THREE.BufferGeometry, m: THREE.Material, at: THREE.Matrix4) => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.morphAttributes = {}; g.applyMatrix4(at);
    if (!sets.has(m)) sets.set(m, []);
    sets.get(m)!.push(g);
  };
  src.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if ((m as any).isInstancedMesh) {
      const im = m as THREE.InstancedMesh, a = new THREE.Matrix4();
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, a); add(m.geometry, m.material as THREE.Material, a.clone().premultiply(m.matrixWorld)); }
    } else if (Array.isArray(m.material)) add(m.geometry, m.material[0], m.matrixWorld);
    else add(m.geometry, m.material, m.matrixWorld);
  });
  const out = new THREE.Group();
  for (const [mat, list] of sets) {
    const mesh = new THREE.Mesh(mergeGeometries(list), mat);
    const flat = (mat as any).isMeshBasicMaterial;
    mesh.castShadow = !flat && !mat.transparent; mesh.receiveShadow = !flat;
    out.add(mesh);
  }
  return out;
}
