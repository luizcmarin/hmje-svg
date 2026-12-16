// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Luiz Marin
//
// 망가진 SVG로 엔진을 시험한다 / feeds broken SVGs to the engine.
//
//   bun tests/broken.ts [--exe dist/SvgToPng.exe] [--random 200] [--seed 1]
//
// Broken, extreme and self-referencing SVGs must not crash or hang SvgToPng: it has to end with
// exit code 0 within a few seconds. What it draws does not matter here. With --random, copies of
// tests/svg/*.svg are also damaged at random places. A failing file stays in dist/broken.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
const options: Record<string, string> = { exe: join(root, 'dist', 'SvgToPng.exe'), random: '200', seed: '1' };
for (let i = 2; i < Bun.argv.length; i += 2) options[(Bun.argv[i] ?? '').slice(2)] = Bun.argv[i + 1] ?? '';
const TIME_LIMIT = 5000;

const svg = (content: string, attributes = 'viewBox="0 0 100 100"'): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${content}</svg>`;
const rect = (attributes: string): string => svg(`<rect width="50" height="50" ${attributes}/>`);
const path = (d: string): string => svg(`<path d="${d}" stroke="red"/>`);
const small = '<rect width="5" height="5"/>';
const gradient = (attributes: string, stops = '<stop stop-color="red"/><stop offset="1"/>', tag = 'linear'): string =>
  svg(`<${tag}Gradient id="a" ${attributes}>${stops}</${tag}Gradient><rect width="50" height="50" fill="url(#a)"/>`);

const groups: Record<string, string[]> = {
  markup: [
    '', ' \n', 'no markup', '<svg', '<svg viewBox="0 0 10', '<svg viewBox="0 0 10 10"><g><path d="M0 0L5 5"', '</svg></g>',
    svg('<g><rect width="5" height="5"></g></rect>'), '<svg><!-- never closed', svg('<style><![CDATA[ .a{fill:red'),
    '<!DOCTYPE svg [ <!ENTITY a "b"', svg('<text y="20">&amp;&#x;&#99999999999999;&#xD800;&unknown;&#0;&</text>'),
    svg('<g transform="rotate(1)">'.repeat(20000) + small), svg('<svg viewBox="0 0 1 1">'.repeat(300) + small),
    svg('<g opacity="0.9">'.repeat(200) + small), svg('&lt;'.repeat(50000)),
    svg(`<rect ${Array.from({ length: 5000 }, (_, i) => `a${i}="1"`).join(' ')}/>`),
  ],
  box: ['0 0 0 0', '0 0 -10 -10', 'a b c', '0 0 1e300 1e300', '0 0 1e-300 1e-300'].map((box) => svg(small, `viewBox="${box}"`)),
  path: [
    'L10 10', 'M', 'M10 10 C1 2 3', 'Mabc!!@#', 'M0 0A0 0 0 0 1 10 10A5 5 0 9 9 1 1', 'M5 5zzzzzz', 'M0 0A1e-9 1e9 45 1 1 10 10',
    'M1e999 1e-999L1e99999999999999999999 0 5 5z', `M${'9'.repeat(400)} 0L0.${'0'.repeat(400)}1 5 9 9z`,
  ].map(path),
  shape: [
    svg('<rect x="-1e300" y="-1e300" width="1e308" height="1e308"/><circle r="1e200" stroke="red" stroke-width="1e300"/>'),
    svg('<rect width="-5" height="5"/><circle r="-1"/><ellipse rx="0" ry="5"/><rect width="5" height="5" rx="1e300"/>'),
    svg('<polygon points="1"/><polyline points="1 2 3"/><polygon points="a,b"/>'),
  ],
  reference: [
    svg('<g id="a"><use href="#a"/></g><use href="#a"/>'),
    svg('<g id="a"><use href="#b"/></g><g id="b"><use href="#a"/></g><use href="#b"/>'),
    // 10^12 copies of one rectangle / a "billion laughs" made of `use`
    svg(`<defs><g id="a0">${small}</g>${Array.from({ length: 12 }, (_, i) => `<g id="a${i + 1}">${`<use href="#a${i}"/>`.repeat(10)}</g>`).join('')}</defs><use href="#a12"/>`),
    svg('<symbol id="s" viewBox="0 0 0 0"><rect width="1" height="1"/></symbol><use href="#s" width="-1"/>'),
    svg('<clipPath id="a" clip-path="url(#a)"><rect width="5" height="5"/></clipPath><rect width="50" height="50" clip-path="url(#a)"/>'),
    rect('clip-path="url(#none)"'), rect('fill="url(#none) blue"'), rect('fill="url(#"'), rect('fill="url("'),
  ],
  gradient: [
    svg('<linearGradient id="a" href="#b"/><linearGradient id="b" href="#a"/><rect width="50" height="50" fill="url(#a)"/>'),
    gradient('', ''), gradient('x1="0" x2="0"'), gradient('r="0"', undefined, 'radial'),
    gradient('fx="5" fy="5" spreadMethod="reflect"', undefined, 'radial'),
    gradient('', '<stop offset="9"/><stop offset="-3"/><stop offset="abc"/>'), gradient('gradientTransform="scale(0)"'),
  ],
  colour: ['#', '#zzz', 'rgb(', 'rgb(1,2', 'hsl(1e300,1e300%,-1e300%)', 'rgb(1e300,-1e300,nan)', '#'.repeat(5000)].map((fill) => rect(`fill="${fill}"`)),
  transform: ['rotate(', 'matrix(1 2 3)', 'scale(0)', 'scale(1e300) scale(1e300) rotate(1e300)', 'skewX(90)', 'matrix(1 1 1 1 0 0)'].map((value) =>
    rect(`transform="${value}" stroke="red" vector-effect="non-scaling-stroke"`)),
  stroke: [
    'stroke-dasharray="0 0"', 'stroke-dasharray="-1 5"', 'stroke-dasharray="1e-12"', 'stroke-dasharray="3 2" stroke-dashoffset="-1e300"',
    'stroke-dasharray="3 2" stroke-dashoffset="1e300"', 'stroke-dasharray="3 2" pathLength="1e-300"', 'stroke-dasharray="3 2" pathLength="1e300"',
    'stroke-dasharray=",,x 3"', 'stroke-width="0"', 'stroke-width="-5"', 'stroke-miterlimit="0"',
  ].map((attributes) => rect(`stroke="red" ${attributes}`)),
  css: [
    '.a{', '}}}{{{', '@media x { .a { fill:red }', '/* never', ',,, > > .. ## {fill:red}', '@import url(x)', 'a[b="}"]{fill:red} :not(.x){fill:red}',
  ].map((css) => svg(`<style>${css}</style>${small}`)).concat(rect('style=";;;:::fill"')),
  text: [
    'font-size="0"', 'font-size="-5"', 'font-size="1e300"', 'letter-spacing="1e300"', 'x="1 2 3" dy=","', 'transform="scale(0)"',
  ].map((attributes) => svg(`<text y="20" ${attributes}>안녕 😀 مرحبا \u0000\uFFFF <tspan><tspan></text>`)),
};

const folder = join(root, 'dist', 'broken');
rmSync(folder, { recursive: true, force: true });
mkdirSync(folder, { recursive: true });
let [count, failed] = [0, 0];

async function check(name: string, content: string | Buffer): Promise<void> {
  const file = join(folder, `${name}.svg`);
  writeFileSync(file, content);
  const started = performance.now();
  const run = Bun.spawn([options.exe ?? '', file, join(folder, 'out.png'), '64', '48'], { stdout: 'ignore', stderr: 'ignore' });
  const timer = setTimeout(() => run.kill(), TIME_LIMIT);
  const code = await run.exited;
  clearTimeout(timer);
  count++;
  if (code === 0) return rmSync(file);
  failed++;
  console.log(`FAIL ${name}: exit code ${code} after ${(performance.now() - started).toFixed(0)} ms: ${file}`);
}

for (const [name, cases] of Object.entries(groups)) for (const [i, content] of cases.entries()) await check(`${name}-${i}`, content);

// Damage at random, always the same for the same seed
let state = Number(options.seed);
const random = (limit: number): number => {
  state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
  return (state >> 8) % limit;
};
const sources = readdirSync(join(root, 'tests', 'svg')).map((name) => readFileSync(join(root, 'tests', 'svg', name)));
const pieces = ['1e300', '-1e300', '<', '>', '"', '&', '#', '(', ')', '{', '}', '0', '-', '.', '1e-300', 'url(#a)', '/>', '\0', 'NaN', '99999999999999999999', '%', ';'];
for (let i = 0; i < Number(options.random); i++) {
  let bytes = Buffer.from(sources[random(sources.length)] ?? '');
  for (let left = 1 + random(6); left > 0; left--) {
    const at = random(bytes.length);
    const piece = Buffer.from(pieces[random(pieces.length)] ?? '');
    const kind = random(4);
    if (kind === 0) bytes[at] = random(256);
    else bytes = Buffer.concat([bytes.subarray(0, at), kind === 1 ? Buffer.alloc(0) : piece, bytes.subarray(at + (kind === 2 ? 0 : 1 + random(30)))]);
  }
  await check(`random-${options.seed}-${i}`, bytes);
}

console.log(`${count} files, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
