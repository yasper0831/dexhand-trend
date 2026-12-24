// Renders public/og-image.png from scripts/social-preview.html with a local Chrome.
//   node scripts/render-social-preview.mjs [outfile]
// Headless Chrome writes the screenshot and then sometimes fails to exit on its own,
// so the process is stopped once the file is on disk and a full frame.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'scripts', 'social-preview.html');
const out = path.resolve(process.argv[2] || path.join(root, 'public', 'og-image.png'));
const WIDTH = 1280;
const HEIGHT = 640;

const chrome = process.env.CHROME || ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable']
  .find((name) => (process.env.PATH || '').split(path.delimiter).some((dir) => {
    try { fs.accessSync(path.join(dir, name), fs.constants.X_OK); return true; } catch { return false; }
  }));
if (!chrome) throw new Error('No Chrome/Chromium on PATH; set CHROME=/path/to/chrome');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(fs.readFileSync(source));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/social-preview.html`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.rmSync(out, { force: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dex-trend-og-'));
const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--no-default-browser-check',
  '--disable-dev-shm-usage', '--hide-scrollbars', '--force-device-scale-factor=1',
  `--user-data-dir=${profile}`, `--window-size=${WIDTH},${HEIGHT}`,
  '--virtual-time-budget=3000', `--screenshot=${out}`, url,
], { stdio: 'ignore' });

const pngSize = (file) => {
  try {
    const b = fs.readFileSync(file);
    if (b.subarray(0, 8).toString('latin1') !== '\x89PNG\r\n\x1a\n') return null;
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  } catch { return null; }
};

const deadline = Date.now() + 60000;
let size = null;
while (Date.now() < deadline) {
  await new Promise((r) => setTimeout(r, 250));
  const s = pngSize(out);
  // A full frame is larger than a blank one; wait for two equal reads.
  if (s && s.width === WIDTH && s.height === HEIGHT) {
    await new Promise((r) => setTimeout(r, 500));
    const again = pngSize(out);
    if (again && again.width === WIDTH && again.height === HEIGHT && fs.statSync(out).size > 5000) { size = again; break; }
  }
}
proc.kill('SIGKILL');
server.close();
fs.rmSync(profile, { recursive: true, force: true });
if (!size) throw new Error(`Chrome did not produce a ${WIDTH}×${HEIGHT} PNG at ${out}`);
console.log(`${path.relative(root, out)} ${size.width}×${size.height} ${fs.statSync(out).size} bytes`);
