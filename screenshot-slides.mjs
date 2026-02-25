import puppeteer from 'puppeteer';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = 4321;
const SLIDE_COUNT = 5;
const OUT_DIR = join(__dirname, 'screenshots');
import { mkdirSync } from 'fs';
mkdirSync(OUT_DIR, { recursive: true });

// ── Static file server ──────────────────────────────
const MIME = { '.html':'text/html', '.jpg':'image/jpeg', '.png':'image/png', '.css':'text/css', '.js':'application/javascript' };
const server = createServer((req, res) => {
  let filePath = join(__dirname, req.url === '/' ? 'index.html' : req.url);
  if (!existsSync(filePath)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'text/plain' });
  res.end(readFileSync(filePath));
});
await new Promise(r => server.listen(PORT, r));
console.log(`Server on http://localhost:${PORT}`);

// ── Puppeteer screenshots ───────────────────────────
const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 2 }); // 2x = retina quality

await page.goto(`http://localhost:${PORT}`, { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 800)); // let fonts load

for (let i = 0; i < SLIDE_COUNT; i++) {
  if (i > 0) {
    await page.keyboard.press('ArrowRight');
    await new Promise(r => setTimeout(r, 600)); // wait for transition
  }
  // For slide 4 (index 3), wait for auto-play to NOT interfere — just screenshot immediately
  const path = join(OUT_DIR, `slide-${String(i + 1).padStart(2, '0')}.png`);
  await page.screenshot({ path, type: 'png' });
  console.log(`✓ Slide ${i + 1} → ${path}`);
}

await browser.close();
server.close();
console.log('\nAll screenshots saved to screenshots/');
