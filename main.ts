// News image for 27 November 2026: a very dense one-page newspaper front page.
// Node 22, standard library only, no network, fully deterministic.
// Revised 2026-11-28 evening: all 32 stories re-verified against Reuters/AP/AFP/BBC
// reporting; lead is the Pacific Archer blockade incident (Reuters 27 Nov).
// It draws every pixel itself (a 5x7 bitmap font, shapes, a PNG encoder)
// and writes one 1024x1024 PNG to /output/entry.png (or MAKEFUN_OUTPUT_DIR).
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---- colours ----
const PAPER = [250, 244, 230];
const PEACH = [185, 28, 28];
const DEEP = [10, 50, 60];
const INK = [17, 17, 17];
const WHITE = [255, 255, 255];
const RED = [185, 28, 28];
const BLUE = [29, 78, 216];
const TEAL = [13, 116, 128];
const ORANGE = [234, 88, 12];
const GOLD = [180, 130, 20];
const GREY = [90, 88, 80];

// ---- canvas: RGB buffer ----
const px = new Uint8Array(W * H * 3);
function setPixel(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
}
function rectBorder(x: number, y: number, w: number, h: number, c: number[], t = 2): void {
  fillRect(x, y, w, t, c); fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
}
function drawLine(x0: number, y0: number, x1: number, y1: number, c: number[], t = 3): void {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (let n = 0; n < 4000; n++) {
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    if (x * x + y * y <= r * r) setPixel(cx + x, cy + y, c);
  }
}
function circleOutline(cx: number, cy: number, r: number, c: number[], t = 3): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) setPixel(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
  }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
    const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
    const cc = 1 - a - b;
    if (a >= 0 && b >= 0 && cc >= 0) setPixel(x, y, c);
  }
}

// ---- 5x7 bitmap font, uppercase only (text is uppercased) ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "=": ["00000", "00000", "01110", "00000", "01110", "00000", "00000"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
};
function charWidth(scale: number): number { return 6 * scale; }
function textWidth(text: string, scale: number): number {
  return text.length * charWidth(scale) - scale;
}
function drawText(x: number, y: number, raw: string, scale: number, c: number[]): void {
  const text = raw.toUpperCase();
  for (let i = 0; i < text.length; i++) {
    const g = FONT[text[i]] ?? FONT["?"];
    const ox = x + i * charWidth(scale);
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
      if (g[r][col] === "1") fillRect(ox + col * scale, y + r * scale, scale, scale, c);
    }
  }
}
function drawTextCentred(cx: number, y: number, text: string, scale: number, c: number[]): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}
function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawPara(x: number, y: number, text: string, scale: number, maxChars: number, c: number[], lh?: number): number {
  const lines = wrapText(text, maxChars);
  const lineH = lh ?? 9 * scale;
  lines.forEach((ln, i) => drawText(x, y + i * lineH, ln, scale, c));
  return y + lines.length * lineH;
}

// ---- layout helpers ----
function panel(x: number, y: number, w: number, h: number, accent: number[]): void {
  fillRect(x, y, w, h, WHITE);
  rectBorder(x, y, w, h, INK, 2);
  fillRect(x, y, w, 5, accent);
}
function sectionBar(x: number, y: number, w: number, text: string): void {
  fillRect(x, y, w, 32, PEACH);
  rectBorder(x, y, w, 32, INK, 2);
  drawText(x + 10, y + 8, text, 3, WHITE);
}
function mag(x: number, y: number, w: number, accent: number[], sym: string, kick: string, head: string[], body: string): void {
  const lines = wrapText(body, Math.floor((w - 10) / 12)).length;
  const h = 20 + head.length * 27 + 6 + lines * 17 + 4;
  fillRect(x - 8, y - 6, w + 16, h, WHITE);
  rectBorder(x - 8, y - 6, w + 16, h, GREY, 1);
  fillRect(x - 8, y - 6, 5, h, accent);
  fillRect(x + w - 28, y, 28, 28, accent);
  drawText(x + w - 22, y + 5, sym, 3, WHITE);
  drawText(x, y, kick, 2, accent);
  head.forEach((ln, i) => drawText(x, y + 20 + i * 27, ln, 3, INK));
  drawPara(x, y + 20 + head.length * 27 + 6, body, 2, Math.floor((w - 10) / 12), INK, 17);
}

// ---- CRC32 + PNG encoder (deterministic) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
}

// ---- draw the very dense front page: 14 panels + a strip ----
// Columns for the 4-wide rows: x = 24, 272, 520, 768; width 232.
function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);
  // Masthead
  // Masthead, like the example's banner, with a date badge
  fillRect(0, 0, W, 104, RED);
  drawTextCentred(430, 16, "THE WORLD IN ONE DAY", 6, WHITE);
  drawTextCentred(430, 66, "FRIDAY 27 NOVEMBER 2026 - 32 STORIES", 3, GOLD);
  fillRect(880, 16, 120, 72, GOLD);
  rectBorder(880, 16, 120, 72, WHITE, 3);
  drawText(892, 28, "27 NOV", 3, INK);
  drawText(916, 58, "2026", 3, INK);
  fillRect(0, 104, W, 8, GOLD);

  // Column 1: lead story, in a neat card with a framed globe picture
  sectionBar(24, 120, 312, "LEAD STORY");
  fillRect(16, 156, 328, 322, WHITE);
  rectBorder(16, 156, 328, 322, GREY, 1);
  fillRect(16, 156, 5, 322, RED);
  drawText(24, 164, "GULF - IRAN", 2, RED);
  drawText(24, 184, "US DISABLES", 4, INK);
  drawText(24, 220, "BLOCKADE", 4, INK);
  drawText(24, 256, "RUNNER", 4, INK);
  drawPara(24, 300, "US STRUCK THE PACIFIC ARCHER IN THE GULF OF OMAN. CREW SAFE. TEHRAN VOWS TO BREAK THE BLOCKADE.", 2, 25, INK, 17);
  rectBorder(130, 390, 100, 80, INK, 2);
  circleOutline(180, 430, 34, BLUE, 4);
  drawLine(146, 430, 214, 430, BLUE, 3);
  drawLine(180, 396, 180, 464, BLUE, 3);
  drawText(166, 414, "!", 3, RED);
  mag(24, 486, 312, ORANGE, "!", "STORM - USA", ["STORM LEAVES", "500,000 DARK"], "POWER OUT ACROSS THE EAST. MACYS PARADE MOVED TO SATURDAY.");
  fillTriangle(180, 640, 158, 672, 202, 672, ORANGE);
  mag(24, 692, 312, RED, "$", "MARKETS", ["OIL NEARS", "$100 A BARREL"], "BRENT 95.44 DOLLARS. FIRST WEEKLY GAIN IN NOVEMBER.");
  fillRect(60, 856, 40, 12, RED);
  fillRect(120, 846, 40, 22, TEAL);
  fillRect(180, 836, 40, 32, RED);
  fillRect(240, 850, 40, 18, GOLD);

  // Column 2: war and conflict
  sectionBar(356, 120, 312, "WAR");
  mag(356, 164, 312, TEAL, "!", "EU - UKRAINE", ["EU FAILS TO", "FUND UKRAINE"], "EU SPLIT ON 45BN EURO UKRAINE LOAN. NO DEAL YET.");
  mag(356, 282, 312, BLUE, "!", "WAR - UKRAINE", ["RUSSIA FIRES", "155 DRONES"], "ONE KILLED. ESTONIA SCRAMBLES NATO JETS.");
  mag(356, 400, 312, RED, "!", "WAR - UKRAINE", ["ZELENSKY:", "PUTIN NO FRIEND"], "ZELENSKY TELLS BBC TRUMP IS WRONG ON PUTIN.");
  mag(356, 518, 312, BLUE, "!", "GAZA", ["GAZA STRIKES", "KILL FIVE"], "FIVE KILLED FRIDAY. TOLL SINCE TRUCE TOPS 1,700.");
  mag(356, 636, 312, TEAL, "!", "WAR - UKRAINE", ["UKRAINE LASER", "KILLS DRONE"], "FIRST LASER KILL OF A JET DRONE, KYIV SAYS.");
  mag(356, 754, 312, RED, "!", "MECCA ALLIANCE", ["MECCA PACT", "HOLDS TALKS"], "SAUDI, PAKISTAN, TURKEY DEEPEN DEFENCE TIES.");

  // Column 3: the world today
  sectionBar(688, 120, 312, "THE WORLD");
  mag(688, 164, 312, GOLD, "*", "DISASTER - ECUADOR", ["FLOODS KILL", "34 IN ECUADOR"], "EL NINO RAINS KILL 34. 47,000 AFFECTED.");
  mag(688, 282, 312, TEAL, "*", "OCEANIA - NZ", ["NZ DEADLOCK", "65 OF 130"], "COALITION ONE SEAT SHORT. LUXON SEEKS A DEAL.");
  mag(688, 400, 312, INK, "?", "EUROPE - SPAIN", ["SPAIN VOTES", "ON SUNDAY"], "SNAP ELECTION SUNDAY. CONSERVATIVES LEAD POLLS.");
  mag(688, 518, 312, BLUE, "?", "JUSTICE - KENYA", ["CULT LEADER", "GUILTY 123"], "MACKENZIE GUILTY OVER 123 STARVED FOLLOWERS.");
  mag(688, 636, 312, TEAL, "+", "CANADA", ["COURT UPHOLDS", "BILL 21 BAN"], "QUEBEC RELIGIOUS SYMBOLS BAN STANDS.");
  mag(688, 754, 312, GOLD, "+", "MARKETS - CHINA", ["CHINA STOCKS", "SOAR"], "SHANGHAI UP 3.7 PCT. CHINEXT UP 11.6 PCT.");

  // Bottom strip: the rest, in the example's dense style
  fillRect(24, 880, 976, 120, DEEP);
  drawText(44, 892, "ALSO TODAY:", 2, GOLD);
  drawPara(44, 912, "CPTPP INDONESIA TALKS - INDIA RESCUES 164 INDONESIANS - PONGKOR 13 DEAD - WALL ST BEST WEEK - BLACK FRIDAY $13BN ONLINE - FRANCE IN RECESSION - ECB PICKS DE COS - AIR FORCE CLOUD HACK - KARACHI 8 DEAD - UN 16 HUNGER HOTSPOTS - MESSI OUT OF PLAYOFFS - UN CONDEMNS KUWAIT ATTACK - VENEZUELA EASES - MEXICO DEA ROW - PRABOWO PROBES KARHUTLA - NVIDIA BLACKWELL IN SHANGHAI - AUSTRALIA GAS LAW", 2, 78, WHITE, 14);
}

drawPage();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePng());
