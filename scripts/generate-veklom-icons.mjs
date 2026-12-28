#!/usr/bin/env node
/**
 * Deterministic zero-dependency VEKLOM Raster PNG Icon Kit Generator.
 * Enforces VEKLOM Brand Identity Cheat Sheet:
 * - Dark Tactical Surface: #0B1219 canvas, #FFFFFF outer hex + V, #22D3EE inner brackets (32px+ only)
 * - Micro Identity (16px, 24px): Drops inner cyan brackets and thickens solid V + hex wall
 * - Maskable Icon (512px): Preserves >=14% safe-zone padding around all sides on solid #0B1219
 * - Zero gradients, glows, drop shadows, bevels, or amber accents inside corporate marks
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BG = [0x0b, 0x12, 0x19, 0xff];
const WHITE = [0xff, 0xff, 0xff, 0xff];
const CYAN = [0x22, 0xd3, 0xee, 0xff];

// Precompute CRC32 table for valid PNG chunk checksums
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, {level: 9});
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function pointInPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function hexVertices(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 3;
    pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
  }
  return pts;
}

function renderVeklomPng(size, {micro = false, maskable = false} = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  // Scale inside 64x64 canonical grid; maskable adds 15% outer safe margin
  const scale = maskable ? 0.72 : 1.0;
  const toGrid = (v) => ((v / size) * 64 - 32) / scale + 32;

  const outerHex = hexVertices(32, 32, micro ? 26.5 : 26);
  const hexHalfStroke = micro ? 3.2 : 2.35;

  // Inner cyan corner brackets (32px+ Master Mark only)
  const leftBracket = [
    [16.2, 23.2],
    [16.2, 41.0],
    [25.2, 46.2],
  ];
  const rightBracket = [
    [47.8, 23.2],
    [47.8, 41.0],
    [38.8, 46.2],
  ];
  const topChevron = [
    [22.4, 17.8],
    [32.0, 12.4],
    [41.6, 17.8],
  ];

  // Crisp flat-geometric central V polygon (60deg apex aligned with hex facets)
  const vPoly = micro
    ? [
        [17.5, 20.5],
        [25.5, 20.5],
        [32.0, 35.8],
        [38.5, 20.5],
        [46.5, 20.5],
        [32.0, 48.0],
      ]
    : [
        [18.8, 21.5],
        [25.6, 21.5],
        [32.0, 35.6],
        [38.4, 21.5],
        [45.2, 21.5],
        [32.0, 47.0],
      ];

  // 2x2 supersampling for razor-sharp edges without blur
  const samples = [
    [0.25, 0.25],
    [0.75, 0.25],
    [0.25, 0.75],
    [0.75, 0.75],
  ];

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;

      for (const [ox, oy] of samples) {
        const gx = toGrid(px + ox);
        const gy = toGrid(py + oy);

        let col = BG;

        // 1. Inner cyan brackets (32px+ only)
        if (!micro) {
          let minCyan = Infinity;
          for (const chain of [leftBracket, rightBracket, topChevron]) {
            for (let i = 0; i < chain.length - 1; i++) {
              minCyan = Math.min(
                minCyan,
                distToSegment(gx, gy, chain[i][0], chain[i][1], chain[i + 1][0], chain[i + 1][1]),
              );
            }
          }
          if (minCyan <= 1.2) {
            col = CYAN;
          }
        }

        // 2. Outer white hexagon stroke
        let minHex = Infinity;
        for (let i = 0; i < 6; i++) {
          const a = outerHex[i];
          const b = outerHex[(i + 1) % 6];
          minHex = Math.min(minHex, distToSegment(gx, gy, a[0], a[1], b[0], b[1]));
        }
        if (minHex <= hexHalfStroke) {
          col = WHITE;
        }

        // 3. Central bold V polygon
        if (pointInPoly(gx, gy, vPoly)) {
          col = WHITE;
        }

        rSum += col[0];
        gSum += col[1];
        bSum += col[2];
      }

      const idx = (py * size + px) * 4;
      rgba[idx] = Math.round(rSum / 4);
      rgba[idx + 1] = Math.round(gSum / 4);
      rgba[idx + 2] = Math.round(bSum / 4);
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, {recursive: true});

const targets = [
  {file: 'icon-16.png', size: 16, micro: true},
  {file: 'icon-24.png', size: 24, micro: true},
  {file: 'icon-32.png', size: 32},
  {file: 'icon-48.png', size: 48},
  {file: 'icon-64.png', size: 64},
  {file: 'icon-128.png', size: 128},
  {file: 'apple-touch-icon.png', size: 180},
  {file: 'pwa-192x192.png', size: 192},
  {file: 'pwa-512x512.png', size: 512},
  {file: 'pwa-maskable-512x512.png', size: 512, maskable: true},
];

for (const t of targets) {
  const png = renderVeklomPng(t.size, {micro: !!t.micro, maskable: !!t.maskable});
  fs.writeFileSync(path.join(outDir, t.file), png);
  console.log(`Generated public/${t.file} (${t.size}x${t.size}, ${png.length} bytes)`);
}
