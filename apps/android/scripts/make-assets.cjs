/*
 * Gera os recursos visuais do projeto Android (ícones e splash screens) com a
 * identidade do VYTRON, sem dependências externas.
 *
 * Uso (a partir de apps/android): node scripts/make-assets.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const RES = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');

const BG = [9, 11, 10];
const LIME = [163, 255, 63];
const LIME2 = [121, 217, 43];

// Polígonos do "V" em coordenadas 64x64 (mesmas do favicon.svg).
const V_MAIN = [[14, 16], [25, 16], [32, 35], [39, 16], [50, 16], [37.5, 50], [26.5, 50]];
const V_SHADE = [[43, 16], [36, 35], [40, 45], [54, 16]];

function insidePolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function roundedRectSdf(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Aplica o "V" (com sombra) sobre uma cor de base. Retorna null se o ponto não está no V. */
function markColor(gx, gy) {
  if (insidePolygon(gx, gy, V_SHADE)) {
    const base = insidePolygon(gx, gy, V_MAIN) ? LIME : BG;
    return base.map((c, i) => Math.round(c * 0.35 + LIME2[i] * 0.65));
  }
  if (insidePolygon(gx, gy, V_MAIN)) return LIME;
  return null;
}

/** Fundo escuro com brilho verde sutil. */
function darkBg(gx, gy) {
  const glow = Math.max(0, 1 - Math.hypot(gx - 20, gy - 16) / 40);
  return BG.map((c, i) => Math.round(c + [22, 36, 12][i] * glow * glow * 0.6));
}

function iconPixel(gx, gy, shape) {
  if (shape === 'rounded') {
    const d = roundedRectSdf(gx, gy, 32, 32, 32, 32, 15);
    if (d > 0) return null;
  } else if (shape === 'circle') {
    if (Math.hypot(gx - 32, gy - 32) > 31.5) return null;
  }
  let color = darkBg(gx, gy);
  const m = markColor(gx, gy);
  if (m) color = m;
  // Borda sutil para dar acabamento em fundos muito escuros.
  if (shape === 'rounded') {
    const d = roundedRectSdf(gx, gy, 32, 32, 32, 32, 15);
    if (d > -0.5 && !m) color = color.map((c, i) => Math.round(c * 0.6 + [30, 38, 32][i] * 0.4));
  } else if (shape === 'circle') {
    const d = 31.5 - Math.hypot(gx - 32, gy - 32);
    if (d < 0.5 && !m) color = color.map((c, i) => Math.round(c * 0.6 + [30, 38, 32][i] * 0.4));
  }
  return color;
}

/** Foreground adaptativo (108dp): V centralizado dentro da zona segura (~84dp). */
function foregroundPixel(px, py, size) {
  const dp = (px / size) * 108;
  const dpy = (py / size) * 108;
  const gx = 32 + (dp - 54) * (64 / 84);
  const gy = 32 + (dpy - 54) * (64 / 84);
  return markColor(gx, gy);
}

/** Splash: fundo escuro + brilho radial + V centralizado. */
function splashPixel(px, py, w, h) {
  const cx = w / 2;
  const cy = h * 0.46;
  const R = Math.min(w, h) * 0.7;
  const t = Math.max(0, 1 - Math.hypot(px - cx, py - cy) / R);
  let color = BG.map((c, i) => Math.round(c + [24, 42, 10][i] * t * t * 0.85));
  const L = Math.min(w, h) * 0.36;
  const gx = 32 + ((px - cx) / L) * 64;
  const gy = 32 + ((py - cy) / L) * 64;
  const m = markColor(gx, gy);
  if (m) color = m;
  return color;
}

/** Renderiza com supersampling. fn(x, y) retorna [r,g,b] ou null (transparente). */
function rasterize(w, h, fn, ss) {
  const buf = Buffer.alloc(w * h * 4);
  const n = ss * ss;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const c = fn(px + (sx + 0.5) / ss, py + (sy + 0.5) / ss);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a += 1; }
        }
      }
      const idx = (py * w + px) * 4;
      if (a > 0) {
        buf[idx] = Math.round(r / a);
        buf[idx + 1] = Math.round(g / a);
        buf[idx + 2] = Math.round(b / a);
        buf[idx + 3] = Math.round((a / n) * 255);
      }
    }
  }
  return buf;
}

// ---------- PNG ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(rgba, w, h) {
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function writePng(file, w, h, fn, ss) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(rasterize(w, h, fn, ss), w, h));
  console.log('  •', path.relative(path.join(__dirname, '..'), file), `${w}x${h}`);
}

console.log('Ícones de launcher:');
const DENSITIES = [
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4],
];
for (const [d, scale] of DENSITIES) {
  const legacy = Math.round(48 * scale * (48 / 48));
  const size = Math.round(48 * scale);
  const fg = Math.round(108 * scale);
  const dir = path.join(RES, `mipmap-${d}`);
  writePng(path.join(dir, 'ic_launcher.png'), size, size, (x, y) => iconPixel((x / size) * 64, (y / size) * 64, 'rounded'), 3);
  writePng(path.join(dir, 'ic_launcher_round.png'), size, size, (x, y) => iconPixel((x / size) * 64, (y / size) * 64, 'circle'), 3);
  writePng(path.join(dir, 'ic_launcher_foreground.png'), fg, fg, (x, y) => foregroundPixel(x, y, fg), 2);
  void legacy;
}

console.log('Splash screens:');
const SPLASHES = [
  ['drawable', 480, 320],
  ['drawable-land-mdpi', 480, 320],
  ['drawable-land-hdpi', 800, 480],
  ['drawable-land-xhdpi', 1280, 720],
  ['drawable-land-xxhdpi', 1600, 960],
  ['drawable-land-xxxhdpi', 1920, 1280],
  ['drawable-port-mdpi', 320, 480],
  ['drawable-port-hdpi', 480, 800],
  ['drawable-port-xhdpi', 720, 1280],
  ['drawable-port-xxhdpi', 960, 1600],
  ['drawable-port-xxxhdpi', 1280, 1920],
];
for (const [dir, w, h] of SPLASHES) {
  writePng(path.join(RES, dir, 'splash.png'), w, h, (x, y) => splashPixel(x, y, w, h), 2);
}
console.log('Concluído.');
