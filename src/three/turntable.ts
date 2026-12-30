import { createStage, type Stage } from './stage';
import { fitModel, frameModel } from './viewer';

/** Live models for hovered project cards. A few canvases are shared, so a full grid never holds a WebGL context per card. */
interface Turner { canvas: HTMLCanvasElement; stage: Stage; host?: HTMLElement; slug?: string; ready: boolean; held: boolean; yaw: number }
const pool: Turner[] = [], limit = 3;
const fitted = new Map<string, ReturnType<typeof fitModel>>();

function make() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const stage = createStage(canvas, { drag: false });
  const t: Turner = { canvas, stage, ready: false, held: false, yaw: 0 };
  stage.tick(() => {
    if (!t.host || !t.ready) return;
    // Back at rest the model matches the still image exactly, so the swap cannot be seen.
    if (!t.held && Math.abs(stage.root.rotation.y) < 0.004) { t.host.classList.remove('on'); t.host = undefined; }
    else t.host.classList.add('on');
  });
  pool.push(t);
  return t;
}

async function mount(t: Turner, host: HTMLElement, slug: string) {
  t.host?.classList.remove('on');
  t.host = host; t.ready = false;
  host.append(t.canvas);
  try {
    if (!fitted.has(slug)) fitted.set(slug, fitModel(slug));
    const model = await fitted.get(slug)!;
    if (t.host !== host) return;
    if (t.slug !== slug) { t.stage.root.clear(); t.stage.root.add(model.holder); frameModel(t.stage, model); t.slug = slug; }
    t.ready = true; t.stage.turn(t.yaw, 0);
  } catch { fitted.delete(slug); if (t.host === host) t.host = undefined; }   // the still image stays
}

/** Turn a card's product to `yaw` radians, or let it settle back with null. */
export function aim(host: HTMLElement, slug: string, yaw: number | null) {
  let t = pool.find((p) => p.host === host);
  if (!t) {
    if (yaw === null) return;
    t = pool.find((p) => !p.host) ?? (pool.length < limit ? make() : pool.find((p) => !p.held));
    if (!t) return;
    t.yaw = yaw; t.held = true;
    mount(t, host, slug);
    return;
  }
  t.held = yaw !== null; t.yaw = yaw ?? 0;
  t.stage.turn(t.yaw);
}
