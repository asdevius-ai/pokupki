// Generates PNG app icons without dependencies: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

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
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C1 = hex('#34d399'), C2 = hex('#047857');
const WHITE = [255, 255, 255];

// signed-distance helpers (normalized 0..1 coords)
function sdRoundRect(x, y, x0, y0, x1, y1, r) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r;
  const dx = Math.abs(x - cx) - hx, dy = Math.abs(y - cy) - hy;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}
// basket body: trapezoid top y=.46 (x .21-.79) to bottom y=.76 (x .28-.72)
function inBody(x, y) {
  if (y < 0.46 || y > 0.76) return false;
  const t = (y - 0.46) / 0.3;
  const half = 0.29 - t * 0.07;
  if (Math.abs(x - 0.5) > half) return false;
  // round bottom corners
  if (y > 0.71) {
    const cx = 0.5 + Math.sign(x - 0.5) * (half - 0.05);
    if (Math.abs(x - 0.5) > half - 0.05 && Math.hypot(x - cx, y - 0.71) > 0.05) return false;
  }
  return true;
}
function shade(x, y) {
  // background gradient
  const g = Math.min(1, Math.max(0, (x + y) / 2));
  let col = C1.map((c, i) => c + (C2[i] - c) * g);
  let white = false;
  // handle: ring upper part
  const d = Math.hypot(x - 0.5, y - 0.44);
  if (y < 0.44 && d > 0.17 && d < 0.225) white = true;
  // rim
  if (sdRoundRect(x, y, 0.15, 0.4, 0.85, 0.48, 0.035) < 0) white = true;
  if (inBody(x, y)) {
    white = true;
    // slats (cut-outs)
    for (const sx of [0.375, 0.5, 0.625]) {
      if (sdRoundRect(x, y, sx - 0.022, 0.535, sx + 0.022, 0.695, 0.022) < 0) white = false;
    }
  }
  return white ? WHITE : col;
}

function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  const S = 4;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const c = shade((px + (sx + 0.5) / S) / size, (py + (sy + 0.5) / S) / size);
        r += c[0]; g += c[1]; b += c[2];
      }
      const i = (py * size + px) * 4;
      buf[i] = r / (S * S); buf[i + 1] = g / (S * S); buf[i + 2] = b / (S * S); buf[i + 3] = 255;
    }
  }
  return png(size, size, buf);
}

const out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });
for (const s of [180, 192, 512]) {
  fs.writeFileSync(path.join(out, `icon-${s}.png`), render(s));
  console.log('icon', s);
}
fs.writeFileSync(path.join(out, 'favicon-32.png'), render(32));
