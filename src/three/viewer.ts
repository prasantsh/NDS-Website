import * as THREE from 'three';
import { createStage, type Stage } from './stage';
/** Each file in ./models exports a function that builds one product as a group (any scale: it is fitted here). */
const models = import.meta.glob<{ default: () => THREE.Group }>('./models/*.ts');
export const slugs = Object.keys(models).map((k) => k.slice(9, -3));

/** Builds a product, scaled to fill a 4:3 frame. */
export async function fitModel(slug: string) {
  const load = models[`./models/${slug}.ts`];
  if (!load) throw new Error(`No 3D model for ${slug}`);
  await (document as any).fonts?.load('560 40px "Mona Sans Variable"').catch(() => {});
  const subject = (await load()).default();
  const box = new THREE.Box3().setFromObject(subject), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const holder = new THREE.Group();
  subject.position.sub(mid); holder.add(subject);
  // Scale so the product fills the frame as the camera sees it, whatever its shape.
  const cam = new THREE.PerspectiveCamera(24, 4 / 3, 0.1, 60);
  cam.position.copy(new THREE.Vector3(1, 0.82, 1).normalize().multiplyScalar(9.4)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  holder.updateMatrixWorld(true);
  const v = new THREE.Vector3(), k0 = 1 / size.length();
  const lo = new THREE.Vector2(9, 9), hi = new THREE.Vector2(-9, -9);
  subject.traverse((o) => {
    const pos = (o as THREE.Mesh).geometry?.attributes.position;
    if (pos) for (let i = 0; i < pos.count; i += 3) {
      v.fromBufferAttribute(pos as THREE.BufferAttribute, i).applyMatrix4(o.matrixWorld).multiplyScalar(k0).project(cam);
      lo.x = Math.min(lo.x, v.x); lo.y = Math.min(lo.y, v.y); hi.x = Math.max(hi.x, v.x); hi.y = Math.max(hi.y, v.y);
    }
  });
  const reach = Math.max((hi.x - lo.x) / 2 / 0.74, (hi.y - lo.y) / 2 / 0.74);
  holder.scale.setScalar(k0 / reach);
  return { subject, holder, floor: -(size.y / 2) * holder.scale.y - 0.01, x: (hi.x + lo.x) / 2 / reach, y: (hi.y + lo.y) / 2 / reach };
}

/** Points a stage's camera and floor at a fitted product. */
export function frameModel({ camera, ground }: Stage, { floor, x, y }: Awaited<ReturnType<typeof fitModel>>) {
  // Slide the camera so the product's visible outline, not its bounding box, is centred.
  const half = 9.4 * Math.tan((12 * Math.PI) / 180);
  camera.position.set(1, 0.82, 1).normalize().multiplyScalar(9.4);
  camera.position.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), x * half * (4 / 3));
  camera.position.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), y * half - 0.05);
  if (ground) ground.position.y = floor;
}

export async function showModel(canvas: HTMLCanvasElement, slug: string, { drag = true } = {}) {
  const model = await fitModel(slug), { subject, holder } = model;
  const stage = createStage(canvas, { drag });
  frameModel(stage, model);
  stage.root.add(holder);
  // Optional gentle motion: a model may set userData.tick(t). Used on project pages only.
  const move = subject.userData.tick as ((t: number) => void) | undefined;
  if (drag && move && !matchMedia('(prefers-reduced-motion: reduce)').matches) stage.tick((t) => { move(t); return true; });
  stage.draw();
  return stage;
}
