// Renders every 3D model to public/images/models/<slug>.webp for project cards.
// Needs `npm run dev` running and Google Chrome installed. Pass slugs to render only those.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, existsSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const all = readdirSync('src/three/models').map((f) => f.replace('.ts', ''));
const queue = process.argv.length > 2 ? process.argv.slice(2) : all;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function render(slug) {
  const dir = mkdtempSync(join(tmpdir(), 'nds-')), png = join(dir, 'a.png');
  const p = spawn(chrome, ['--headless=new', '--hide-scrollbars', `--user-data-dir=${dir}/p`, '--default-background-color=00000000', '--force-device-scale-factor=1.5',
    '--window-size=1200,900', '--virtual-time-budget=6000', `--screenshot=${png}`, `http://localhost:4321/studio?slug=${slug}`], { stdio: 'ignore' });
  for (let i = 0; i < 120 && !(existsSync(png) && statSync(png).size); i++) await wait(250);
  await wait(300); p.kill();
  if (!existsSync(png)) throw new Error(`${slug}: no screenshot`);
  const out = await sharp(png).resize(1200).webp({ quality: 86, alphaQuality: 90 }).toFile(`public/images/models/${slug}.webp`);
  console.log(slug, `${out.width}x${out.height}`, Math.round(out.size / 1024) + 'KB');
  await wait(200); rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await render(queue.shift()); }));
