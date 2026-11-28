// The World in One Day — 27 November 2026.
// A one-page newspaper front page drawn pixel by pixel in plain Node 22:
// a 5x7 bitmap font, a few shape helpers and a small deterministic PNG writer.
// No network, no dependencies. Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Written 2026-11-28 evening. Every story was verified against Reuters / AP /
// AFP / BBC reporting for Friday 27 November 2026; the lead is the US disabling
// of the Pacific Archer, which tried to run the naval blockade of Iran.
// UI revision, same evening: lead ship illustration, a pictogram in every card,
// a three-column "Also today" index, higher-contrast masthead, globe, footer.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// Palette.
const PAPER = [250, 244, 230];
const BANNER = [185, 28, 28];
const DEEP = [10, 50, 60];
const INK = [17, 17, 17];
const WHITE = [255, 255, 255];
const BLUE = [29, 78, 216];
const TEAL = [13, 116, 128];
const ORANGE = [234, 88, 12];
const GOLD = [180, 130, 20];
const GREY = [90, 88, 80];

// The picture lives in one RGB buffer.
const buf = new Uint8Array(W * H * 3);

function put(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function box(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) put(xx, yy, c);
  }
}

function frame(x: number, y: number, w: number, h: number, c: number[], t = 2): void {
  box(x, y, w, t, c);
  box(x, y + h - t, w, t, c);
  box(x, y, t, h, c);
  box(x + w - t, y, t, h, c);
}

function seg(x0: number, y0: number, x1: number, y1: number, c: number[], t = 3): void {
  // Bresenham, stamping a t-wide square at every step.
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (let n = 0; n < 4000; n++) {
    box(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}

function ring(cx: number, cy: number, r: number, c: number[], t = 3): void {
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      put(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}

function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  // Barycentric fill.
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      if (a >= 0 && b >= 0 && 1 - a - b >= 0) put(x, y, c);
    }
  }
}

// 5x7 capitals-only font. Each glyph is seven rows of five bits, the rows
// joined with "/". Text is uppercased before drawing; anything unknown
// becomes "?".
const GLYPHS: Record<string, string> = {
  A: "01110/10001/10001/11111/10001/10001/10001",
  B: "11110/10001/10001/11110/10001/10001/11110",
  C: "01110/10001/10000/10000/10000/10001/01110",
  D: "11110/10001/10001/10001/10001/10001/11110",
  E: "11111/10000/10000/11110/10000/10000/11111",
  F: "11111/10000/10000/11110/10000/10000/10000",
  G: "01110/10001/10000/10111/10001/10001/01111",
  H: "10001/10001/10001/11111/10001/10001/10001",
  I: "01110/00100/00100/00100/00100/00100/01110",
  J: "00111/00010/00010/00010/00010/10010/01100",
  K: "10001/10010/10100/11000/10100/10010/10001",
  L: "10000/10000/10000/10000/10000/10000/11111",
  M: "10001/11011/10101/10101/10001/10001/10001",
  N: "10001/11001/10101/10011/10001/10001/10001",
  O: "01110/10001/10001/10001/10001/10001/01110",
  P: "11110/10001/10001/11110/10000/10000/10000",
  Q: "01110/10001/10001/10001/10101/10010/01101",
  R: "11110/10001/10001/11110/10100/10010/10001",
  S: "01111/10000/10000/01110/00001/00001/11110",
  T: "11111/00100/00100/00100/00100/00100/00100",
  U: "10001/10001/10001/10001/10001/10001/01110",
  V: "10001/10001/10001/10001/10001/01010/00100",
  W: "10001/10001/10001/10101/10101/11011/10001",
  X: "10001/10001/01010/00100/01010/10001/10001",
  Y: "10001/10001/01010/00100/00100/00100/00100",
  Z: "11111/00001/00010/00100/01000/10000/11111",
  "0": "01110/10001/10011/10101/11001/10001/01110",
  "1": "00100/01100/00100/00100/00100/00100/01110",
  "2": "01110/10001/00001/00110/01000/10000/11111",
  "3": "11111/00010/00100/00010/00001/10001/01110",
  "4": "00010/00110/01010/10010/11111/00010/00010",
  "5": "11111/10000/11110/00001/00001/10001/01110",
  "6": "01110/10000/10000/11110/10001/10001/01110",
  "7": "11111/00001/00010/00100/01000/01000/01000",
  "8": "01110/10001/10001/01110/10001/10001/01110",
  "9": "01110/10001/10001/01111/00001/00001/01110",
  " ": "00000/00000/00000/00000/00000/00000/00000",
  ".": "00000/00000/00000/00000/00000/01100/01100",
  ",": "00000/00000/00000/00000/01100/00100/01000",
  ":": "00000/01100/01100/00000/01100/01100/00000",
  ";": "00000/01100/01100/00000/01100/00100/01000",
  "%": "11001/11010/00010/00100/01000/01011/10011",
  "-": "00000/00000/00000/01110/00000/00000/00000",
  "'": "00100/00100/01000/00000/00000/00000/00000",
  "/": "00001/00010/00010/00100/01000/01000/10000",
  "(": "00010/00100/01000/01000/01000/00100/00010",
  ")": "01000/00100/00010/00010/00010/00100/01000",
  "&": "01100/10010/10100/01000/10101/10010/01101",
  "!": "00100/00100/00100/00100/00100/00000/00100",
  "?": "01110/10001/00001/00110/00100/00000/00100",
  "+": "00000/00100/00100/01110/00100/00100/00000",
  "=": "00000/00000/01110/00000/01110/00000/00000",
  "$": "00100/01111/10100/01110/00101/11110/00100",
  "*": "00000/10101/01110/11111/01110/10101/00000",
};

function glyphRows(ch: string): string[] {
  return (GLYPHS[ch] ?? GLYPHS["?"]).split("/");
}

function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function text(x: number, y: number, raw: string, scale: number, c: number[]): void {
  const s = raw.toUpperCase();
  for (let i = 0; i < s.length; i++) {
    const rows = glyphRows(s[i]);
    const ox = x + i * 6 * scale;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (rows[r][col] === "1") box(ox + col * scale, y + r * scale, scale, scale, c);
      }
    }
  }
}

function textCentred(cx: number, y: number, s: string, scale: number, c: number[]): void {
  text(cx - Math.floor(textW(s, scale) / 2), y, s, scale, c);
}

function wrap(s: string, maxChars: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { out.push(cur); cur = w; }
  }
  if (cur !== "") out.push(cur);
  return out;
}

function para(x: number, y: number, s: string, scale: number, maxChars: number, c: number[], lh?: number): number {
  const lines = wrap(s, maxChars);
  const step = lh ?? 9 * scale;
  lines.forEach((ln, i) => text(x, y + i * step, ln, scale, c));
  return y + lines.length * step;
}

// Small pictograms, drawn in white inside a card's accent box (a 32x32
// area). At most a handful of shapes each, lines no thinner than 2px, so
// they still read as something at 300px. `acc` is the card's accent colour,
// used for cut-out details on a white shape.
function drawIcon(kind: string, ox: number, oy: number, acc: number[]): void {
  if (kind === "bank") {
    tri(ox + 4, oy + 14, ox + 28, oy + 14, ox + 16, oy + 5, WHITE);
    box(ox + 7, oy + 14, 4, 15, WHITE);
    box(ox + 14, oy + 14, 4, 15, WHITE);
    box(ox + 21, oy + 14, 4, 15, WHITE);
    box(ox + 4, oy + 29, 24, 3, WHITE);
  } else if (kind === "drone") {
    box(ox + 12, oy + 12, 8, 8, WHITE);
    seg(ox + 12, oy + 16, ox + 4, oy + 6, WHITE, 3);
    seg(ox + 20, oy + 16, ox + 28, oy + 6, WHITE, 3);
    seg(ox + 12, oy + 16, ox + 4, oy + 26, WHITE, 3);
    seg(ox + 20, oy + 16, ox + 28, oy + 26, WHITE, 3);
  } else if (kind === "speech") {
    box(ox + 4, oy + 4, 24, 18, WHITE);
    tri(ox + 8, oy + 22, ox + 16, oy + 22, ox + 8, oy + 30, WHITE);
    seg(ox + 8, oy + 10, ox + 24, oy + 10, acc, 2);
    seg(ox + 8, oy + 15, ox + 20, oy + 15, acc, 2);
  } else if (kind === "burst") {
    seg(ox + 16, oy + 4, ox + 16, oy + 28, WHITE, 3);
    seg(ox + 4, oy + 16, ox + 28, oy + 16, WHITE, 3);
    seg(ox + 8, oy + 8, ox + 24, oy + 24, WHITE, 3);
    seg(ox + 24, oy + 8, ox + 8, oy + 24, WHITE, 3);
  } else if (kind === "laser") {
    seg(ox + 6, oy + 26, ox + 13, oy + 10, WHITE, 3);
    seg(ox + 13, oy + 10, ox + 19, oy + 26, WHITE, 3);
    seg(ox + 19, oy + 26, ox + 26, oy + 10, WHITE, 3);
  } else if (kind === "crescent") {
    ring(ox + 16, oy + 16, 11, WHITE, 3);
    box(ox + 16, oy + 4, 14, 24, acc);
  } else if (kind === "waves") {
    seg(ox + 4, oy + 12, ox + 16, oy + 17, WHITE, 3);
    seg(ox + 16, oy + 17, ox + 28, oy + 12, WHITE, 3);
    seg(ox + 4, oy + 22, ox + 16, oy + 27, WHITE, 3);
    seg(ox + 16, oy + 27, ox + 28, oy + 22, WHITE, 3);
  } else if (kind === "scales") {
    seg(ox + 16, oy + 6, ox + 16, oy + 28, WHITE, 3);
    seg(ox + 6, oy + 10, ox + 26, oy + 10, WHITE, 3);
    seg(ox + 8, oy + 10, ox + 8, oy + 18, WHITE, 2);
    seg(ox + 24, oy + 10, ox + 24, oy + 18, WHITE, 2);
    tri(ox + 4, oy + 18, ox + 12, oy + 18, ox + 8, oy + 26, WHITE);
    tri(ox + 20, oy + 18, ox + 28, oy + 18, ox + 24, oy + 26, WHITE);
  } else if (kind === "ballot") {
    box(ox + 13, oy + 2, 6, 10, WHITE);
    box(ox + 6, oy + 12, 20, 16, WHITE);
    seg(ox + 12, oy + 12, ox + 20, oy + 12, acc, 2);
  } else if (kind === "gavel") {
    box(ox + 6, oy + 8, 14, 7, WHITE);
    seg(ox + 16, oy + 15, ox + 26, oy + 28, WHITE, 3);
    box(ox + 4, oy + 29, 24, 3, WHITE);
  } else if (kind === "book") {
    box(ox + 6, oy + 6, 20, 20, WHITE);
    seg(ox + 12, oy + 6, ox + 12, oy + 26, acc, 2);
    seg(ox + 16, oy + 12, ox + 24, oy + 12, acc, 2);
  } else if (kind === "bars") {
    box(ox + 6, oy + 22, 6, 8, WHITE);
    box(ox + 14, oy + 16, 6, 14, WHITE);
    box(ox + 22, oy + 10, 6, 20, WHITE);
    seg(ox + 5, oy + 12, ox + 27, oy + 4, WHITE, 3);
  } else if (kind === "storm") {
    box(ox + 6, oy + 12, 20, 10, WHITE);
    box(ox + 11, oy + 7, 10, 6, WHITE);
    tri(ox + 14, oy + 22, ox + 20, oy + 22, ox + 16, oy + 30, WHITE);
  } else if (kind === "barrel") {
    box(ox + 9, oy + 6, 14, 20, WHITE);
    seg(ox + 9, oy + 12, ox + 23, oy + 12, acc, 2);
    seg(ox + 9, oy + 20, ox + 23, oy + 20, acc, 2);
  }
}

// A section header bar: red fill, ink frame, white caps.
function bar(x: number, y: number, w: number, s: string): void {
  box(x, y, w, 32, BANNER);
  frame(x, y, w, 32, INK, 2);
  text(x + 10, y + 8, s, 3, WHITE);
}

// One story card. The card grows with its body, so callers must leave room:
// a two-line head plus a two-line body is 114 tall against a 118 pitch,
// leaving a 4px breathing gap between cards.
function card(x: number, y: number, w: number, accent: number[], icon: string, kick: string, heads: string[], body: string): void {
  const n = wrap(body, Math.floor((w - 10) / 12)).length;
  const h = 20 + heads.length * 26 + 6 + n * 16 + 4;
  box(x - 8, y - 6, w + 16, h, WHITE);
  frame(x - 8, y - 6, w + 16, h, GREY, 1);
  box(x - 8, y - 6, 5, h, accent);
  box(x + w - 40, y, 40, 40, accent);
  drawIcon(icon, x + w - 36, y + 4, accent);
  text(x, y, kick, 2, accent);
  heads.forEach((ln, i) => text(x, y + 20 + i * 26, ln, 3, INK));
  para(x, y + 20 + heads.length * 26 + 6, body, 2, Math.floor((w - 10) / 12), INK, 16);
}

// CRC-32 (IEEE) and a minimal deterministic PNG writer.
const CRC: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC[n] = c >>> 0;
}

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function pngBytes(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// The day's stories: [accent, pictogram, kicker, headline lines, body].
// Bodies are kept to two wrapped lines so each card is 114 tall, 4px short
// of the 118 pitch, leaving a breathing gap between cards.
const WAR: [number[], string, string, string[], string][] = [
  [TEAL, "bank", "BRUSSELS", ["EU FAILS TO", "FUND UKRAINE"], "EU SPLIT ON 45BN EURO UKRAINE LOAN. NO DEAL YET."],
  [BLUE, "drone", "ZAPORIZHZHIA", ["RUSSIA FIRES", "155 DRONES"], "ONE KILLED. ESTONIA SCRAMBLES NATO JETS."],
  [BANNER, "speech", "KYIV", ["ZELENSKY:", "PUTIN NO FRIEND"], "ZELENSKY TELLS BBC TRUMP IS WRONG ON PUTIN."],
  [BLUE, "burst", "GAZA", ["GAZA STRIKES", "KILL FIVE"], "FIVE KILLED FRIDAY. TOLL SINCE TRUCE TOPS 1,700."],
  [TEAL, "laser", "KYIV", ["UKRAINE LASER", "KILLS DRONE"], "FIRST LASER KILL OF A JET DRONE, KYIV SAYS."],
  [BANNER, "crescent", "ISLAMABAD", ["MECCA PACT", "HOLDS TALKS"], "SAUDI, PAKISTAN, TURKEY DEEPEN DEFENCE TIES."],
];

const WORLD: [number[], string, string, string[], string][] = [
  [GOLD, "waves", "DISASTER - ECUADOR", ["FLOODS KILL", "34 IN ECUADOR"], "EL NINO RAINS KILL 34. 47,000 AFFECTED."],
  [TEAL, "scales", "OCEANIA - NZ", ["NZ DEADLOCK", "65 OF 130"], "COALITION ONE SEAT SHORT. LUXON SEEKS A DEAL."],
  [INK, "ballot", "EUROPE - SPAIN", ["SPAIN VOTES", "ON SUNDAY"], "SNAP ELECTION SUNDAY. CONSERVATIVES LEAD POLLS."],
  [BLUE, "gavel", "JUSTICE - KENYA", ["CULT LEADER", "GUILTY 123"], "MACKENZIE GUILTY OVER 123 STARVED FOLLOWERS."],
  [TEAL, "book", "CANADA", ["COURT UPHOLDS", "BILL 21 BAN"], "QUEBEC RELIGIOUS SYMBOLS BAN STANDS."],
  [GOLD, "bars", "MARKETS - CHINA", ["CHINA STOCKS", "SOAR"], "SHANGHAI UP 3.7 PCT. CHINEXT UP 11.6 PCT."],
];

// The rest of the day, as short index items (each fits one line of a
// three-column list, 24 characters at most).
const STRIP_ITEMS: string[] = [
  "CPTPP INDONESIA TALKS",
  "164 FREED IN INDIA",
  "PONGKOR 13 DEAD",
  "WALL ST BEST WEEK",
  "BLACK FRIDAY $13BN",
  "FRANCE IN RECESSION",
  "ECB PICKS DE COS",
  "AIR FORCE CLOUD HACK",
  "KARACHI 8 DEAD",
  "UN 16 HUNGER HOTSPOTS",
  "MESSI OUT OF PLAYOFFS",
  "UN SLAMS KUWAIT ATTACK",
  "VENEZUELA EASES",
  "MEXICO DEA ROW",
  "PRABOWO PROBES KARHUTLA",
  "NVIDIA CHIPS IN SHANGHAI",
  "AUSTRALIA GAS LAW",
];

function drawPage(): void {
  box(0, 0, W, H, PAPER);
  // Masthead.
  box(0, 0, W, 104, BANNER);
  ring(40, 52, 26, WHITE, 3);
  seg(14, 52, 66, 52, WHITE, 2);
  seg(40, 26, 40, 78, WHITE, 2);
  box(30, 40, 6, 6, GOLD);
  box(46, 58, 6, 6, GOLD);
  textCentred(430, 16, "THE WORLD IN ONE DAY", 6, WHITE);
  textCentred(430, 66, "FRIDAY 27 NOVEMBER 2026 - 32 STORIES", 3, WHITE);
  box(860, 16, 140, 72, GOLD);
  frame(860, 16, 140, 72, WHITE, 3);
  textCentred(930, 28, "27 NOV", 3, INK);
  textCentred(930, 58, "2026", 3, INK);
  box(0, 104, W, 8, GOLD);

  // Column 1: the lead story.
  bar(24, 120, 312, "LEAD STORY");
  box(16, 156, 328, 322, WHITE);
  frame(16, 156, 328, 322, GREY, 1);
  box(16, 156, 5, 322, BANNER);
  text(24, 164, "GULF - IRAN", 2, BANNER);
  text(24, 184, "US DISABLES", 4, INK);
  text(24, 220, "BLOCKADE", 4, INK);
  text(24, 256, "SHIP", 4, INK);
  para(24, 300, "US STRUCK THE PACIFIC ARCHER IN THE GULF OF OMAN. CREW SAFE. TEHRAN VOWS TO BREAK THE BLOCKADE.", 2, 25, INK, 17);
  // The lead picture: a plain merchant ship on the sea, stopped by a
  // no-entry mark in front of its bow. No guns, no fire: the US disabled
  // the ship, it was not a battle.
  box(80, 418, 180, 20, INK);
  tri(260, 418, 296, 418, 260, 438, INK);
  box(120, 404, 60, 14, INK);
  box(150, 392, 16, 14, BANNER);
  seg(230, 392, 230, 418, INK, 3);
  seg(30, 448, 105, 453, BLUE, 3);
  seg(105, 453, 180, 448, BLUE, 3);
  seg(180, 448, 255, 453, BLUE, 3);
  seg(255, 453, 330, 448, BLUE, 3);
  seg(30, 458, 105, 463, BLUE, 3);
  seg(105, 463, 180, 458, BLUE, 3);
  seg(180, 458, 255, 463, BLUE, 3);
  seg(255, 463, 330, 458, BLUE, 3);
  seg(30, 468, 105, 473, BLUE, 3);
  seg(105, 473, 180, 468, BLUE, 3);
  seg(180, 468, 255, 473, BLUE, 3);
  seg(255, 473, 330, 468, BLUE, 3);
  ring(302, 428, 15, BANNER, 4);
  seg(291, 417, 313, 439, BANNER, 4);
  card(24, 486, 312, ORANGE, "storm", "STORM - USA", ["STORM LEAVES", "500,000 DARK"], "POWER OUT ACROSS THE EAST. MACYS PARADE MOVED TO SATURDAY.");
  card(24, 692, 312, BANNER, "barrel", "MARKETS", ["OIL NEARS", "$100 A BARREL"], "BRENT 95.44 DOLLARS. FIRST WEEKLY GAIN IN NOVEMBER.");

  // Column 2: war and conflict.
  bar(356, 120, 312, "WAR");
  WAR.forEach((s, i) => card(356, 164 + i * 118, 312, s[0], s[1], s[2], s[3], s[4]));

  // Column 3: the world today.
  bar(688, 120, 312, "THE WORLD");
  WORLD.forEach((s, i) => card(688, 164 + i * 118, 312, s[0], s[1], s[2], s[3], s[4]));

  // Bottom strip: the rest of the day, as a three-column index of briefs.
  box(24, 880, 976, 120, DEEP);
  text(44, 888, "ALSO TODAY:", 2, GOLD);
  for (let c = 0; c < 3; c++) {
    for (let r = 0; r < 6; r++) {
      const i = c * 6 + r;
      if (i >= STRIP_ITEMS.length) break;
      const ix = 44 + c * 312;
      const iy = 906 + r * 15;
      box(ix, iy + 3, 8, 8, GOLD);
      text(ix + 14, iy, STRIP_ITEMS[i], 2, WHITE);
    }
  }
  textCentred(512, 1006, "THE WORLD IN ONE DAY - FRIDAY 27 NOVEMBER 2026", 2, GREY);
}

drawPage();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), pngBytes());
