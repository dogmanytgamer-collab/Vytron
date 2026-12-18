/*
 * Gera os ícones do app desktop (PNG 256/512 e ICO) sem dependências externas.
 * Reproduz o motivo do favicon.svg: quadrado escuro arredondado com "V" verde-lima.
 *
 * Uso: node scripts/make-icon.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const BG = [9, 11, 10];
const LIME = [163, 255, 63];
const LIME2 = [121, 217, 43];

// Polígonos do "V" em coordenadas 64x64 (mesmas do favicon.svg).
const V_MAIN = [
  [14, 16], [25, 16], [32, 35], [39, 16], [50, 16], [37.5, 50], [26.5, 50],
];
const V_SHADE = [
  [43, 16], [36, 35], [40, 45], [54, 16],
];

function insidePolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// Distância com sinal negativa dentro de um retângulo arredondado.
function roundedRectSdf(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - r;
}

/** Retorna RGBA (0-255) para um ponto no espaço 64x64. */
function shade(x, y) {
  // Fundo: retângulo arredondado rx=16.
  const d = roundedRectSdf(x, y, 32, 32, 32, 32, 16);
  if (d > 0) return null; // transparente fora

  let color = BG;
  // Borda sutil interna.
  if (d > -0.55) color = [24, 30, 25];

  // Brilho radial suave no canto superior esquerdo.
  const glow = Math.max(0, 1 - Math.hypot(x - 18, y - 14) / 34);
  color = color.map((c, i) => Math.round(c + [16, 26, 9][i] * glow * 0.55));

  if (insidePolygon(x, y, V_SHADE)) {
    // Camada de sombra sobre o V (equivale ao path com opacidade sobre o fundo/lima).
    const base = insidePolygon(x, y, V_MAIN) ? LIME : color;
    color = base.map((c, i) => Math.round(c * 0.35 + LIME2[i] * 0.65));
  } else if (insidePolygon(x, y, V_MAIN)) {
    color = LIME;
  }

  return color;
}

function render(size) {
  const SS = 3; // supersampling para suavizar bordas
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = ((px + (sx + 0.5) / SS) / size) * 64;
          const y = ((py + (sy + 0.5) / SS) / size) * 64;
          const c = shade(x, y);
          if (c) {
            r += c[0]; g += c[1]; b += c[2]; a += 255;
          }
        }
      }
      const n = SS * SS;
      const idx = (py * size + px) * 4;
      const alpha = a / n;
      buf[idx] = alpha ? Math.round(r / (a / 255)) : 0;
      buf[idx + 1] = alpha ? Math.round(g / (a / 255)) : 0;
      buf[idx + 2] = alpha ? Math.round(b / (a / 255)) : 0;
      buf[idx + 3] = Math.round(alpha);
    }
  }
  return buf;
}

// ---------- Encoder PNG mínimo (RGBA 8 bits, sem filtro) ----------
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

function encodePng(rgba, size) {
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filtro None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildIco(pngBySize) {
  const entries = Object.entries(pngBySize).map(([s, png]) => ({ size: Number(s), png }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // tipo ICO
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + 16 * entries.length;
  entries.forEach((e, i) => {
    const b = i * 16;
    dir[b] = e.size >= 256 ? 0 : e.size;
    dir[b + 1] = e.size >= 256 ? 0 : e.size;
    dir[b + 2] = 0;
    dir[b + 3] = 0;
    dir.writeUInt16LE(1, b + 4);
    dir.writeUInt16LE(32, b + 6);
    dir.writeUInt32LE(e.png.length, b + 8);
    dir.writeUInt32LE(offset, b + 12);
    offset += e.png.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const buildDir = path.join(__dirname, '..', 'build');
fs.mkdirSync(buildDir, { recursive: true });

const pngs = { 16: null, 32: null, 48: null, 64: null, 128: null, 256: null };
for (const s of [16, 32, 48, 64, 128, 256]) pngs[s] = encodePng(render(s), s);
fs.writeFileSync(path.join(buildDir, 'icon.ico'), buildIco(pngs));

const icon512 = encodePng(render(512), 512);
fs.writeFileSync(path.join(buildDir, 'icon.png'), icon512);
fs.writeFileSync(path.join(buildDir, 'icon-256.png'), pngs[256]);

console.log('Ícones gerados em', buildDir);
