// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Luiz Marin
//
// 엔진을 Chrome과 견준다 / compares the engine with Chrome.
//
//   bun tests/compare.ts [--exe dist/SvgToPng.exe] [--out dist/compare] [--scale 2]
//                        [--dir tests/svg] [filter]
//
// Every .svg of the folder is drawn by SvgToPng and by Chrome (inline in a page, transparent
// background). The report has both images and their difference, amplified. "mean" is the mean
// difference per channel over the painted pixels (0..255); "big" is the share of those pixels that
// differ by more than 64 in some channel. Nothing to install: only Bun and Chrome.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
const options: Record<string, string> = {
  exe: join(root, 'dist', 'SvgToPng.exe'),
  out: join(root, 'dist', 'compare'),
  scale: '2',
  dir: join(root, 'tests', 'svg'),
};
let filter = '';
for (let i = 2; i < Bun.argv.length; i++) {
  const argument = Bun.argv[i] ?? '';
  if (argument.startsWith('--')) options[argument.slice(2)] = Bun.argv[++i] ?? '';
  else filter = argument;
}
const [WIDTH, HEIGHT] = [240, 160];
// Above these the test fails. Text is a little looser: the two use different text rasterizers.
const LIMIT = { mean: 4, big: 0.01 };
const TEXT_LIMIT = { mean: 14, big: 0.04 };
// Chrome measures curved dashes roughly: on the circle of 07-dash its dash ends drift up to 0.33
// units from r·angle, ours up to 0.09. So this limit only catches a missing or misplaced dash.
const DASH_LIMIT = { mean: 4, big: 0.015 };

const chrome = [
  process.env.CHROME ?? '',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path !== '' && existsSync(path));
if (!chrome) throw new Error('Chrome not found: set CHROME');

const out = resolve(options.out ?? '');
mkdirSync(out, { recursive: true });
const scale = Number(options.scale);
const [w, h] = [WIDTH * scale, HEIGHT * scale];
const url = (path: string): string => `file:///${path.replaceAll('\\', '/')}`;

/** The fonts bundled with HMJE, so that Chrome uses the very same files. */
function fontFaces(): string {
  const toolchains = join(process.env.LOCALAPPDATA ?? '', 'hmje', 'toolchains');
  if (!existsSync(toolchains)) return '';
  const found = readdirSync(toolchains).find((name) => name.endsWith('-public'));
  const fonts = join(toolchains, found ?? '', 'lib/hmje/platform-libraries/hmje-ui/assets/fonts');
  const weights = { Thin: 100, ExtraLight: 200, Light: 300, Regular: 400, Medium: 500 };
  const heavy = { SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 };
  const faces: string[] = [];
  for (const [name, weight] of Object.entries({ ...weights, ...heavy })) {
    for (const [family, extension] of [['Pretendard', 'otf'], ['Montserrat', 'ttf'], ['D2Coding', 'ttf']]) {
      const file = join(fonts, `${family}-${name}.${extension}`);
      if (!existsSync(file)) continue;
      faces.push(`@font-face{font-family:${family};font-weight:${weight};src:url('${url(file)}')}`);
    }
  }
  return faces.join('\n');
}

async function runChrome(page: string, ...flags: string[]): Promise<string> {
  const process = Bun.spawn(
    [
      chrome ?? '', '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
      '--force-device-scale-factor=1', '--allow-file-access-from-files', '--virtual-time-budget=5000',
      `--user-data-dir=${join(out, 'profile')}`, ...flags, url(page),
    ],
    { stdout: 'pipe', stderr: 'ignore' },
  );
  const text = await new Response(process.stdout).text();
  await process.exited;
  return text;
}

const files = readdirSync(options.dir ?? '')
  .filter((name) => name.endsWith('.svg') && name.includes(filter))
  .toSorted();

// 1. The engine
for (const file of files) {
  const run = Bun.spawnSync([
    options.exe ?? '', join(options.dir ?? '', file), join(out, `${basename(file, '.svg')}.png`), `${w}`, `${h}`,
  ]);
  if (run.exitCode !== 0) throw new Error(`${file}: ${run.stdout.toString()}${run.stderr.toString()}`);
}

// 2. Chrome: each file in its own page, then one screenshot
const faces = fontFaces();
for (const file of files) {
  const svg = readFileSync(join(options.dir ?? '', file), 'utf8').replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>/g, '');
  const name = basename(file, '.svg');
  const page = join(out, `${name}.html`);
  writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><style>${faces}
    html,body{margin:0;background:transparent} body>svg{display:block;width:${w}px;height:${h}px;text-rendering:geometricPrecision}</style>${svg}`);
  await runChrome(page, '--default-background-color=00000000', `--window-size=${w},${h}`, `--screenshot=${join(out, `${name}.chrome.png`)}`);
}

// 3. The report page measures the difference itself
const report = join(out, 'report.html');
const picture = (path: string): string => `data:image/png;base64,${readFileSync(path).toString('base64')}`;
const rows = files.map((file) => {
  const name = basename(file, '.svg');
  return { name, ours: picture(join(out, `${name}.png`)), chrome: picture(join(out, `${name}.chrome.png`)) };
});
writeFileSync(report, `<!DOCTYPE html><meta charset="utf-8"><title>hmje-svg × Chrome</title>
<style>body{font:14px sans-serif;margin:16px;background:#fff} .row{display:flex;gap:8px;margin-bottom:12px;align-items:center}
canvas,img{border:1px solid #dee2e6;width:${WIDTH * 1.5}px} .name{width:170px}</style>
<div class="row"><div class="name"></div><b style="width:${WIDTH * 1.5}px">hmje-svg</b><b style="width:${WIDTH * 1.5}px">Chrome</b><b>difference ×4</b></div>
<pre id="result" style="display:none"></pre>
<script type="module">
const rows = ${JSON.stringify(rows)};
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = (image) => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h};
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, ${w}, ${h}); g.drawImage(image, 0, 0); return g.getImageData(0, 0, ${w}, ${h}); };
const results = [];
for (const row of rows) {
  const [a, b] = await Promise.all([load(row.ours), load(row.chrome)]);
  const [pa, pb] = [pixels(a), pixels(b)];
  const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h};
  const g = c.getContext('2d'); const d = g.createImageData(${w}, ${h});
  let sum = 0, big = 0, painted = 0;
  for (let i = 0; i < pa.data.length; i += 4) {
    let worst = 0, ink = 0;
    for (let k = 0; k < 3; k++) {
      const e = Math.abs(pa.data[i + k] - pb.data[i + k]); sum += e; worst = Math.max(worst, e);
      ink = Math.max(ink, 255 - pa.data[i + k], 255 - pb.data[i + k]); d.data[i + k] = 255 - Math.min(255, e * 4);
    }
    d.data[i + 3] = 255; if (ink > 0) painted++; if (worst > 64) big++;
  }
  g.putImageData(d, 0, 0);
  const result = { name: row.name, mean: sum / 3 / painted, big: big / painted }; results.push(result);
  const line = document.createElement('div'); line.className = 'row';
  line.innerHTML = '<div class="name"><b>' + row.name + '</b><br>mean ' + result.mean.toFixed(2) + '<br>big ' + (result.big * 100).toFixed(2) + ' %</div>';
  line.append(a, b, c); document.body.append(line);
}
document.getElementById('result').textContent = 'RESULT' + JSON.stringify(results) + 'END';
</script>`);
const dom = await runChrome(report, '--dump-dom');
const json = /RESULT(\[.*?\])END/.exec(dom)?.[1];
if (!json) throw new Error('the report page did not answer');
await runChrome(report, `--window-size=1340,${files.length * 268 + 60}`, `--screenshot=${join(out, 'report.png')}`);

let failed = 0;
for (const { name, mean, big } of JSON.parse(json) as { name: string; mean: number; big: number }[]) {
  const source = readFileSync(join(options.dir ?? '', `${name}.svg`), 'utf8');
  const limit = source.includes('<text') ? TEXT_LIMIT : source.includes('stroke-dasharray') ? DASH_LIMIT : LIMIT;
  const passed = mean <= limit.mean && big <= limit.big;
  if (!passed) failed++;
  console.log(`${passed ? 'ok  ' : 'FAIL'} ${name.padEnd(22)} mean ${mean.toFixed(2).padStart(6)}   big ${(big * 100).toFixed(2).padStart(6)} %`);
}
console.log(`report: ${join(out, 'report.html')}`);
process.exit(failed === 0 ? 0 : 1);
