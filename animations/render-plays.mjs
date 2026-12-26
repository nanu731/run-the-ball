// Usage: node animations/render-plays.mjs PIXELFX_DIRECTORY PORTFOLIO_DIRECTORY
// PixelFX paints at native pixel resolution. Sharp is already in the site toolchain.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [fx, site] = process.argv.slice(2);
if (!fx || !site) {
  console.error('Usage: node animations/render-plays.mjs PIXELFX_DIRECTORY PORTFOLIO_DIRECTORY');
  process.exit(1);
}
const { createFrame, painterFor, composite, hex } = await import(
  pathToFileURL(resolve(fx, 'src/core/index.js'))
);
const sharp = createRequire(resolve(site, 'package.json'))('sharp');
const W = 360,
  H = 200,
  frames = 160;
const [ink, cream, gold, mint, red, white, blue, cyan, brown] = [
  '101b2d',
  'fff2ce',
  'ffcc47',
  'b2ff72',
  'ff6947',
  'fffdf0',
  '185680',
  '51edff',
  'a74417',
].map(hex);
const clamp = (x) => Math.max(0, Math.min(x, 1));
const range = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const noise = (i) => ((i * 9973 + i * i * 251 + 17) % 997) / 997;
const { sin, cos, PI } = Math;
const frame = createFrame(W, H);
const p = painterFor(frame);
function label(str, x, y, color = cream, scale = 1, align = 'left') {
  p.text(str, x, y, color, { font: 'big', scale, align, outline: ink });
}
function football(x, y, t) {
  p.glow(x, y, 14, gold, 0.42);
  p.ellipse(x, y, 8, 5, ink);
  p.ellipse(x, y, 7, 4, brown);
  p.ellipse(x, y - 1, 6, 2, hex('ed8f40'));
  for (const i of [-2, 0, 2]) p.rect(x + i, y - 2 + Math.round(sin(t * 32)), 1, 3, white);
}
function burst(x, y, age, color) {
  if (age < 0 || age > 1) return;
  const r = 12 + 36 * Math.sqrt(age);
  p.glow(x, y, 48, color, 0.45 * (1 - age));
  p.ring(x, y, r, 1, cream, 0.8 * (1 - age));
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4,
      d = r * (0.8 + noise(i) * 0.7);
    p.beam(
      x + cos(a) * d,
      y + sin(a) * d,
      x + cos(a) * (d + 10 - 9 * age),
      y + sin(a) * (d + 10 - 9 * age),
      2,
      i % 2 ? color : white,
      1 - age,
    );
  }
}

// Articulated side-view sprites. The far arm and leg move opposite the near pair.
function player(x, y, face, phase, pose, defense = false, speed = 1) {
  p.place(Math.round(x), Math.round(y), face < 0);
  const jersey = defense ? red : blue,
    trim = defense ? white : mint;
  const stride = sin(phase) * speed,
    lean = pose === 'throw' ? -3 : pose === 'reach' ? 6 : 3;
  const bob = Math.round(Math.abs(cos(phase)) * 2 * speed);
  const shoulder = -29 - bob;
  function limb(ax, ay, bx, by, w, c) {
    p.beam(ax, ay, bx, by, w + 2, ink);
    p.beam(ax, ay, bx, by, w, c);
  }
  function leg(dir) {
    const lift = Math.max(0, dir * cos(phase)) * 9 * speed;
    const knee = dir * (stride * 8 + 2) + 4;
    const foot = dir * (stride * 13 + 5) - lift;
    limb(0, -17 - bob, knee, -10 - lift * 0.5, 6, dir === 1 ? cream : hex('95acaf'));
    limb(knee, -10 - lift * 0.5, foot, -3 - lift, 4, jersey);
    p.rect(foot - 2, -4 - lift, 8, 4, ink);
    p.rect(foot - 1, -2 - lift, 7, 1, trim);
  }
  leg(-1);
  leg(1);
  limb(0, -19 - bob, lean, shoulder, 14, jersey);
  p.rect(-6, -19 - bob, 13, 2, trim);
  p.rect(lean - 7, shoulder - 4, 15, 4, trim);
  const hand = {
    carry: [10, -25],
    throw: [-9, -40],
    release: [20, -33],
    reach: [21, -32],
    block: [17, -27],
  }[pose] ?? [3 - 13 * stride, -22 - 6 * Math.abs(stride)];
  const elbow = pose === 'throw' ? [-11, -30] : [hand[0] * 0.46 - 2, hand[1] * 0.42 - 10];
  limb(lean, shoulder, ...elbow, 6, jersey);
  limb(...elbow, ...hand, 4, cream);
  p.circle(...hand, 3, trim);
  const hx = lean + 1,
    hy = shoulder - 10;
  p.circle(hx, hy, 10, ink);
  p.circle(hx, hy, 9, defense ? white : hex('234a74'));
  p.rect(hx - 6, hy - 6, 9, 2, defense ? red : cyan);
  p.rect(hx + 1, hy - 2, 9, 6, ink);
  p.rect(hx + 4, hy - 1, 4, 1, cream);
  p.rect(hx + 1, hy + 4, 11, 2, hex('93a6ad'));
  p.rect(hx + 10, hy, 2, 5, hex('93a6ad'));
  p.circle(hx - 4, hy + 2, 3, trim);
  p.circle(hx - 4, hy + 2, 1, ink);
  p.reset();
}

function field(style, t) {
  const night = style >= 3,
    neon = style === 4;
  const sky = hex(neon ? '241839' : night ? '112841' : '7ecde0');
  p.rect(0, 0, W, H, sky);
  if (neon) {
    p.circle(211, 54, 41, hex('ff8958'));
    for (let y = 40; y < 93; y += 5) p.rect(166, y, 90, 2, sky);
    p.glow(211, 42, 76, red, 0.36);
  }
  for (let i = 0; i < 48; i++) {
    const x = i * 8,
      y = 26 + noise(i) * 40;
    p.rect(x, y, 9, 72 - y, night ? ink : hex('48819b'));
    for (let j = y + 3; j < 65; j += 5) p.rect(x + 2, j, 4, 2, night ? gold : cream, 0.6);
  }
  for (const x of [39, 304]) {
    p.rect(x, 30, 3, 55, ink);
    p.rect(x - 14, 21, 32, 15, ink);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 7; k++) p.rect(x - 12 + k * 4, 23 + 4 * j, 3, 3, white);
    p.glow(x, 28, 42, white, night ? 0.58 : 0.24);
  }
  p.rect(0, 63, W, 40, ink);
  for (let i = 0; i < 700; i++) {
    const y = 64 + Math.floor(i / 90) * 4;
    p.rect(
      (i % 90) * 4,
      y + Math.round(sin(t * 7 + i) * 1.3),
      3,
      3,
      [blue, red, mint, cream, cyan][Math.floor(noise(i) * 5)],
    );
  }
  p.rect(0, 96, W, 6, neon ? red : cream);
  const turf = hex(neon ? '222247' : night ? '16474d' : '26744b');
  p.rect(0, 102, W, 98, turf);
  p.rect(263, 102, 97, 98, neon ? hex('501e51') : blue);
  for (let i = 0; i < 13; i++) {
    const x = i * 24;
    p.line(x, 102, x + (x - 180) * 0.4, 200, neon ? cyan : cream, 0.35);
    p.rect(x, 114, 2, 6, cream);
    p.rect(x - 5, 167, 3, 9, cream);
  }
  for (let i = 0; i < 6; i++) p.rect(0, 104 + i * i * 3, W, 1, neon ? cyan : cream, 0.3);
  p.rect(261, 102, 4, 98, white);
  p.rect(259, 89, 7, 14, red);
  if (neon) p.glowLine(262, 104, 262, 197, 12, cyan, 0.7);
  if (style === 3)
    for (let i = 0; i < 195; i++) {
      const x = (noise(i) * W + W - ((t * 46) % W)) % W,
        y = (noise(i + 47) * H + t * 195) % H;
      p.line(x, y, x - 2, y + 6, cyan, 0.46);
    }
}

function play(style, t, pass) {
  // Stretch the instant of contact in the storm replay.
  if (style === 3)
    t = 0.6 * range(t, 0, 0.43) + 0.13 * range(t, 0.43, 0.82) + 0.27 * range(t, 0.82, 1);
  const start = range(t, 0.09, 0.33),
    rush = range(t, 0.33, 0.77);
  const flight = range(t, 0.36, 0.71),
    exit = range(t, 0.77, 0.96);
  const runner = 64 + 71 * start + 161 * rush + 21 * exit;
  const defender = 320 - 28 * start - (pass ? 24 * flight : 64 * rush) - exit * (pass ? 59 : 8);
  const receiver = 174 + 37 * start + 23 * flight + 15 * exit;
  const jump = pass ? 18 * Math.sin(PI * range(t, 0.59, 0.84)) : 0;
  const point = pass ? 0.71 : 0.68;
  const ballX = pass
    ? t < 0.36
      ? lerp(137, 119, start)
      : lerp(119, defender - 20, flight)
    : t < 0.33
      ? 137
      : runner + 9;
  const ballY = pass
    ? t < 0.36
      ? lerp(122, 109, start)
      : lerp(109, 117 - jump, flight) - 34 * sin(PI * flight)
    : 124;
  const age = (t - point) * 4;
  if (style === 1) {
    p.rect(0, 0, W, H, hex('124237'));
    for (let i = 0; i < 18; i++) p.rect(i * 20, 0, 1, H, cream, 0.13);
    for (let i = 0; i < 10; i++) p.rect(0, i * 20, W, 1, cream, 0.13);
    p.rect(263, 0, 97, H, hex('245649'));
    p.rect(261, 0, 3, H, cream);
    for (let j = 0; j < 16; j++) p.rect(248, j * 13, 5, 1, cream);
    for (let y of [39, 60, 144, 165]) {
      p.ring(184 + start * 12, y, 8, 2, cream);
      for (let d of [-1, 1])
        p.beam(224 - start * 11 - 6, y - 6 * d, 224 - start * 11 + 6, y + 6 * d, 2, red);
    }
    const token = (x, y, c, s) => {
      p.circle(x, y, 13, ink);
      p.circle(x, y, 11, c);
      label(s, x, y - 3, white, 1, 'center');
    };
    const rx = pass ? 64 + 71 * start : runner;
    p.beam(64, 114, rx, 114, 3, mint);
    if (pass) {
      p.beam(180, 29, receiver, 29 + 59 * flight, 3, cream);
      p.beam(320, 144, defender, 144 - 48 * flight, 3, red);
      token(receiver, 29 + 59 * flight, blue, 'WR');
      for (let i = 0; i < 15 * flight; i++) p.circle(153 + i * 6, 93, 1, gold);
    }
    token(131, 90, blue, 'QB');
    token(rx, 114, blue, 'RB');
    token(defender, pass ? 144 - 48 * flight : 144, red, 'DB');
    football(ballX, pass ? 95 : 90 + 24 * start, t);
    burst(ballX, pass ? 95 : 114, age, gold);
  } else {
    field(style, t);
    if (style === 4) {
      // The portal opens around the goal line as the offense approaches.
      for (let n = 0; n < 3; n++) {
        const phase = (t * 2 + n / 3) % 1;
        const radius = 19 + phase * 52;
        p.arc(264, 128, radius, 2, phase * 6, phase * 6 + 4, cyan, 1 - phase);
        p.glowRing(264, 128, radius, 5, red, 0.6 * (1 - phase));
      }
    }
    for (const [x, y] of [
      [128, 149],
      pass ? [receiver, 158] : [runner, 149],
      [defender, pass ? 149 : 127],
    ])
      p.ellipse(x, y, 17, 4, ink, 0.65);
    if (style === 4) {
      for (let i = 1; i <= 7; i++) {
        p.glowLine(
          ballX - i * 6,
          ballY + i * 2,
          ballX - i * 6 - 8,
          ballY + i * 2,
          5,
          i % 2 ? cyan : red,
          0.55,
        );
      }
    }
    player(180 + start * 8, 130, 1, t * 22, 'block', false, 0.3);
    player(213 - start * 4, 130, -1, t * 22, 'block', true, 0.3);
    player(
      128,
      149,
      1,
      0,
      pass ? (t < 0.18 ? 'carry' : t < 0.36 ? 'throw' : 'release') : 'block',
      false,
      0,
    );
    if (pass) {
      player(receiver, 158, 1, t * 29, t > 0.55 ? 'reach' : 'run', false, 1 - exit);
      player(defender, 149 - jump, -1, t * 32, t > 0.56 ? 'reach' : 'run', true, 1 - exit);
    } else {
      player(defender, 127, -1, t * 32, 'reach', true, 1 - exit);
      player(runner, 149, 1, t * 36, t < 0.27 ? 'run' : 'carry', false, 1 - exit);
    }
    if (style === 3 && age >= 0 && age < 0.75) {
      for (let i = 0; i < 9; i++) {
        const x = ballX + 52 * sin(i * 3.2);
        p.line(x, 30 + i * 8, ballX + (x - ballX) * 0.33, ballY - 23, white, 0.65 * (1 - age));
      }
      p.glow(ballX, ballY, 70, cyan, 0.5 * (1 - age));
    }
    football(ballX, ballY, t);
    burst(ballX, ballY, age, pass ? red : mint);
  }
  label(pass ? 'PASS' : 'RUN', 12, 9, pass ? gold : mint, 2);
  label(pass ? 'INTERCEPTION' : 'WHAT IF?', 348, 10, cream, 1, 'right');
  if (age >= 0) label(pass ? 'PICKED OFF' : 'TOUCHDOWN', 180, 175, pass ? gold : mint, 2, 'center');
}

// The fifth replay compares synchronized paths in two lanes.
function parallelPlays(t) {
  p.rect(0, 0, W, H, ink);
  for (let lane = 0; lane < 2; lane++) {
    const y = lane * 102,
      color = lane ? cyan : gold,
      turf = hex(lane ? '123955' : '266343');
    p.rect(0, y, W, 98, turf);
    for (let j = 0; j < 4; j++) p.rect(0, y + 26 + j * 18, W, 1, cream, 0.24);
    for (let j = 0; j < 54; j++) {
      const x = (noise(j) * W + t * 26) % W;
      p.rect(x, y + noise(j + 31) * 97, 2, 1, color, 0.45);
    }
    for (let i = 0; i < 15; i++) {
      p.rect(i * 24, y, 1, 98, cream, 0.25);
      p.rect(i * 24 - 2, y + 82, 5, 2, cream);
    }
    p.rect(262, y, 98, 98, ink, 0.55);
    p.rect(261, y, 3, 98, cream);
    const start = range(t, 0.08, 0.29),
      drive = range(t, 0.29, 0.7),
      leave = range(t, 0.74, 0.94);
    const runner = 55 + 69 * start + 165 * drive + 24 * leave;
    const db = 316 - 43 * drive - 64 * leave;
    const bx = lane ? 135 + 118 * drive - 64 * leave : Math.max(135, runner + 10);
    const by = y + 57 - (lane ? 33 * sin(PI * drive) : 0);
    p.glowLine(110, y + 59, bx, by, 11, color, 0.35);
    for (let i = 0; i < 45; i++) {
      const f = i / 45;
      if (f < drive)
        p.circle(135 + f * (lane ? 118 : 165), y + 57 - (lane ? 33 * sin(PI * f) : 0), 1, color);
    }
    player(124, y + 82, 1, 0, lane && start === 1 ? 'release' : 'carry', false, 0);
    player(177, y + 65, 1, t * 30, 'block', false, 0.4);
    if (!lane) player(310 - 100 * drive, y + 65, -1, t * 35, 'reach', true, 1 - leave);
    if (lane) player(195 + 44 * drive, y + 88, 1, t * 32, drive > 0.8 ? 'reach' : 'run');
    else player(runner, y + 82, 1, t * 32, 'carry', false, 1 - leave);
    if (lane) player(db, y + 88, -1, t * 35, 'reach', true, 1 - leave);
    football(bx, by, t);
    burst(bx, by, (t - 0.7) * 5, color);
    label(lane ? 'PASS' : 'RUN', 10, y + 9, color, 2);
    label(lane ? 'INTERCEPTION' : 'WHAT IF?', 349, y + 9, cream, 1, 'right');
    if (t > 0.73) label(lane ? 'PICKED OFF' : 'TOUCHDOWN', 174, y + 10, color, 2, 'center');
  }
  p.rect(0, 98, W, 4, cream);
  p.glowLine(0, 100, W, 100, 8, gold, 0.45);
}

// Each style fills the same 10 by 16 sheet. Encoding finishes before reuse.
const columns = 10;
const sheetWidth = W * columns;
const sheetHeight = (H * frames) / columns;
const pixels = Buffer.alloc(sheetWidth * sheetHeight * 4);
const rgba = Buffer.alloc(W * H * 4);
const stride = W * 4;

for (let style = 1; style <= 5; style++) {
  for (let i = 0; i < frames; i++) {
    frame.light.fill(0);
    if (style === 5) parallelPlays(Math.min(1, i / 150));
    else play(style, Math.min(1, (i % 80) / 75), i >= 80);
    composite(frame, rgba);

    const left = (i % columns) * W;
    const top = Math.floor(i / columns) * H;
    for (let y = 0; y < H; y++) {
      const offset = ((top + y) * sheetWidth + left) * 4;
      rgba.copy(pixels, offset, y * stride, (y + 1) * stride);
    }
  }

  const file = resolve(site, 'public', `goal-line-${style}.webp`);
  await sharp(pixels, { raw: { width: sheetWidth, height: sheetHeight, channels: 4 } })
    .webp({ lossless: true })
    .toFile(file);
  console.log(file);
}
