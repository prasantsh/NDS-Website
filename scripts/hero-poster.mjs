// Renders the homepage scene to public/images/hero-scene.webp (shown until the 3D loads). Dev server must be running.
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dir = mkdtempSync(join(tmpdir(), 'nds-')), png = join(dir, 'a.png');
const p = spawn(chrome, ['--headless=new', '--hide-scrollbars', `--user-data-dir=${dir}/p`, '--window-size=1920,1080', '--virtual-time-budget=6000', `--screenshot=${png}`, 'http://localhost:4321/studio?scene'], { stdio: 'ignore' });
for (let i = 0; i < 120 && !(existsSync(png) && statSync(png).size); i++) await new Promise((r) => setTimeout(r, 250));
await new Promise((r) => setTimeout(r, 300)); p.kill();
const o = await sharp(png).webp({ quality: 82 }).toFile('public/images/hero-scene.webp');
console.log(`${o.width}x${o.height} ${Math.round(o.size / 1024)}KB`);
