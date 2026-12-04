// เอฟเฟกต์บนกระดานของไจกะ ทราบัน (characters/chaika.js · GRID_PLAN §7.48)
//  สไนเปอร์ต่อต้านอากาศยาน + กระสุนเวทย์: ทุกนัด = แสงปากกระบอก + วงคลื่นกระแทก + แนวกระสุนพุ่งเร็วทิ้งรอย + ระเบิดที่เป้าตามธาตุ
//  ท่าตีปกติ (ฮุค attackStyle):
//   chaikaShot       นัดธรรมดา: รอยขาวทอง เส้นบาง ประกายที่เป้า
//   chaikaRipper     🌑 มืด: เกลียววงม่วงดำ + รอยฉีกมิติ (กรงเล็บไขว้) + เศษผลึกมืด
//   chaikaBoiler     🔥💧 เกลียวคู่ไฟ/น้ำบิดเข้าหากัน → ระเบิดไอน้ำ วงไฟ ละอองน้ำ
//   chaikaSlugger    🪨 กระสุนหินหนัก: รอยหนา เศษหินตามทาง → คลื่นกระแทกพื้น เศษหินกระจาย
//   chaikaCommander  🌪️ ลมกว้าง 3 แถว: เส้นลมโค้งเต็มกรอบ + เกลียวลมที่ปลาย
//   chaikaIntruder   ☠️ พิษ: รอยเขียวหยดย้อย + ประกายไฟฟ้า → หมอกพิษ + ฟองพิษ
//   chaikaBreaker    🧊 น้ำแข็ง: นัดฟ้าซีดเร็ว ผลึกน้ำแข็งร่วงตามรอย → โล่แตกเป็นเสี่ยง เศษแก้ว/น้ำแข็ง แสงขาววาบ + น้ำแข็งคืบตามแนวยิง
//   chaikaBurner     🔥 ไฟ: สายเพลิงกว้างเต็มแนว 8×3 พุ่งกวาดทั้งแถบ + ลูกไฟ ถ่านปลิว ไอร้อน (ไม่มีแสงวาบแบบดาเมจ)
//   chaikaTenseAir   💨 ลม: กระสุนอากาศอัด วงโซนิคบูมรูปกรวยตามทาง → คลื่นกระแทกที่เป้า + ลมถีบไจกะถอยหลัง
//   chaikaAnnihilator ⚡🔥 กระสุนเทพ: ชาร์จที่ปากกระบอก → คลื่นลำแสงสายฟ้า+ไฟกว้าง 3 ช่องสุดแผนที่ สายฟ้าแตกแขนงฟาดพื้น แกนไฟ แสงวาบทั้งจอ รอยไหม้ค้าง
//   chaikaMeraviglios 🌗 กระสุนเทพ: ลำแสงยักษ์เกลียวคู่แสงทอง/ความมืดม่วงดำ ประกายดาว รอยแยกมิติบนพื้น → หลุมดำยุบตัวแล้วระเบิดแสงที่เป้า
//  เหตุการณ์จาก server (socket "chaikaFx" → useCharSocketFx):
//   chaikaBlinder    กระสุนแสงโค้งไปจุดศูนย์กลาง → แสงจ้าขยายเต็มวงข้าวหลามตัด (tiles) + รังสีเลนส์
//   chaikaLocator    ยิงขึ้นฟ้า → พลุดาวสว่างบนฟ้า + วงพัลส์แผ่ทั้งกระดาน
//   chaikaStanceOn   ตั้งขาทราย ฝุ่นฟุ้ง + กล้องเล็งวาบ · chaikaStanceOff ฝุ่นเบาๆ
//   chaikaLoad       วงเวทฟ้า (แบบคลิปร่ายเวทย์) รอบตัว + ประกายสีของกระสุน · chaikaCraft  แสงเรืองโลงศพ
//   chaikaSilencer   นัดเงียบโค้งไปจุดกลาง → โดมเก็บเสียงสีเทาครอบวง + คลื่นเสียงที่แข็งค้าง
//   chaikaConcealer  นัดโค้ง → ม่านหมอกระยิบแผ่ทั่ววง
//   chaikaTornado    นัดโค้ง → พายุหมุนรัศมี 5 เศษซากหมุนดูดเข้ากลาง
//   chaikaBuster     กระสุนระเบิดโค้ง → ลูกไฟยักษ์ทั้งวง วงคลื่นกระแทก ถ่านปลิว ควัน
//   chaika…Hit       ตามหลังผลลง: วงเทาปิดเสียง / ประกายจางหาย (ล่องหน) / ลมหมุน / ไฟปะทุบนคนที่โดน
//   chaikaSlugAlly   กระสุนหินใส่เพื่อน (ผลัก ไม่มีดาเมจ) · chaikaBreakerIce น้ำแข็งแผ่ตามช่อง
//   chaikaRecoil     แรงสะท้อนกระสุนเทพเข้าตัวไจกะ · chaikaGodOn/Off อาวุธสังหารเทพ (อักขระทองแดงเข้ม) / สลาย
//   chaikaDelayBurst ดาเมจหน่วง (Silencer) ปล่อย: วงเทายุบ → ระเบิด
//  ค้างบนตัว (chaikaAura): ตั้งปืนอยู่ = เส้นเล็งเลเซอร์บาง ๆ + ขาทราย · บรรจุกระสุนอยู่ = แสงสีกระสุนวนที่ปลายลำกล้อง
import { P, gEllipse, quad } from "./boardGeo";

const TAU = Math.PI * 2;
const REDUCED = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rgba = (rgb, a) => `rgba(${rgb},${clamp01(a)})`;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;
const hash = (a) => { const v = Math.sin(a * 127.1) * 43758.5453; return v - Math.floor(v); };

export const TONE = {
  shot: "255,236,190", ripper: "168,92,255", ripperCore: "40,0,70", blinder: "255,232,140", locator: "214,232,255",
  fire: "255,128,48", water: "70,170,255", steam: "235,245,255", slugger: "196,156,104", rock: "120,92,60",
  commander: "112,240,206", intruder: "150,236,82", bolt: "200,230,255", rune: "110,200,255",
  ice: "160,228,255", iceCore: "235,252,255", breaker: "160,228,255", flame: "255,96,24", ember: "255,186,70", burner: "255,110,30",
  air: "214,244,255", tenseair: "214,244,255", electric: "110,160,255", light: "255,226,150", dark: "150,70,255", voidC: "14,0,26",
  annihilator: "150,200,255", meraviglios: "200,150,255", grey: "160,166,180", mist: "210,220,245", wind: "176,244,222",
  gold: "255,196,80", crimson: "230,30,60", blood: "255,40,40", silencer: "160,166,180", concealer: "210,220,245", tornado: "176,244,222", buster: "255,120,40",
};
const WHITE = "255,255,255";

export const CHAIKA_MS = {
  chaikaShot: 900, chaikaRipper: 1500, chaikaBoiler: 1600, chaikaSlugger: 1500, chaikaCommander: 1600, chaikaIntruder: 1500,
  chaikaBreaker: 1300, chaikaBurner: 1700, chaikaTenseAir: 1300, chaikaAnnihilator: 2900, chaikaMeraviglios: 2900,
};
export const CHAIKA_HIT_P = {
  chaikaShot: 0.3, chaikaRipper: 0.34, chaikaBoiler: 0.36, chaikaSlugger: 0.32, chaikaCommander: 0.34, chaikaIntruder: 0.34,
  chaikaBreaker: 0.24, chaikaBurner: 0.3, chaikaTenseAir: 0.22, chaikaAnnihilator: 0.34, chaikaMeraviglios: 0.34,
};
export const CHAIKA_FX_DUR = {
  ...CHAIKA_MS, chaikaBlinder: 2200, chaikaLocator: 2400, chaikaStanceOn: 900, chaikaStanceOff: 600, chaikaLoad: 1200, chaikaCraft: 1000,
  chaikaSilencer: 2000, chaikaConcealer: 2000, chaikaTornado: 2200, chaikaBuster: 1900,
  chaikaSilencerHit: 900, chaikaConcealerHit: 1000, chaikaTornadoHit: 1000, chaikaBusterHit: 1000,
  chaikaSlugAlly: 1100, chaikaBreakerIce: 1300, chaikaRecoil: 1100, chaikaGodOn: 1800, chaikaGodOff: 700, chaikaDelayBurst: 1100,
};
const GOD = new Set(["chaikaAnnihilator", "chaikaMeraviglios"]);
export const isChaikaFx = (kind) => typeof kind === "string" && kind in CHAIKA_FX_DUR;

function bodyAt(x, y, n = 1) {
  n = Math.max(1, n | 0);
  const K = 1 + (n - 1) * 0.6, [bx, by, s] = P(x + n / 2, y + n / 2);
  return { bx, by, s, hy: by - s * 0.5 * K, K };
}
function glow(g, x, y, r, rgb, a, core = WHITE) {
  if (a <= 0 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(core, a));
  gr.addColorStop(0.3, rgba(rgb, a * 0.85));
  gr.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function ring(g, x, y, r, w, a, rgb, flat = 0.5) {
  if (a <= 0 || r <= 0) return;
  g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, w);
  g.beginPath(); g.ellipse(x, y, r, r * flat, 0, 0, TAU); g.stroke();
}
function line(g, x0, y0, x1, y1, w, rgb, a) {
  if (a <= 0) return;
  g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, w); g.lineCap = "round";
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
function sparks(g, x, y, s, k, seed, q, a, rgb, spread = 1) {
  for (let i = 0; i < k; i++) {
    const h = hash(seed + i * 3.1), h2 = hash(seed + i * 7.7);
    const ang = h * TAU, d = s * spread * (0.1 + 0.9 * easeOut(q) * (0.4 + h2));
    const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.6;
    const L = s * 0.06 * (1 - q);
    line(g, px, py, px - Math.cos(ang) * L, py - Math.sin(ang) * L * 0.6, Math.max(1, s * 0.015), rgb, a * (1 - q));
  }
}

// ---------- แนวยิง ----------
// แกนนัดในพิกัดกระดาน (หน่วยช่อง · กลางตัวไจกะ): ทิศ = จากไจกะไปจุดกึ่งกลางของแนว (ใช้ได้ทั้ง 8 ทิศ รวมทแยง) ·
//  len = ปลายแนวตามแกน · half = ครึ่งความกว้างของแถบ · ไม่มีแนว = ตรงไปเป้า
function bandOf(e) {
  const n = e.size || 1, tn = e.toSize || 1;
  const sx = e.x + n / 2, sy = e.y + n / 2;
  let dx = e.to.x + tn / 2 - sx, dy = e.to.y + tn / 2 - sy;
  const lane = Array.isArray(e.lane) && e.lane.length ? e.lane : null;
  if (lane) {
    let cx = 0, cy = 0;
    for (const t of lane) { cx += t.x + 0.5; cy += t.y + 0.5; }
    cx = cx / lane.length - sx; cy = cy / lane.length - sy;
    if (Math.hypot(cx, cy) > 0.3) { dx = cx; dy = cy; }
  }
  const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  let len = d, half = 0.5 * tn;
  if (lane) {
    len = 0; half = 0.5;
    for (const t of lane) {
      const ox = t.x + 0.5 - sx, oy = t.y + 0.5 - sy;
      len = Math.max(len, ox * ux + oy * uy);
      half = Math.max(half, Math.abs(oy * ux - ox * uy) + 0.5);
    }
    len += 0.5;
  }
  return { sx, sy, ux, uy, nx: -uy, ny: ux, len, half, n };
}
// จุดบนแกน (ระยะ t ช่อง) ยกขึ้น lift × ขนาดช่องบนจอ (0.5 = ระดับลำกล้องแบบ bodyAt) → [x, y, s]
function bpt(b, t, lift = 0.5, off = 0) {
  const [x, y, s] = P(b.sx + b.ux * t + b.nx * off, b.sy + b.uy * t + b.ny * off);
  return [x, y - s * lift, s];
}
// ปลายทางของนัด: เป้า หรือปลายแกนของแนว/กรอบ (ตั้งปืน · Commander · Burner · กระสุนเทพ — ทแยงได้) → { A, B, ux, uy, L }
function aimOf(e) {
  const A = bodyAt(e.x, e.y, e.size || 1);
  const H = bodyAt(e.to.x, e.to.y, e.toSize || 1);
  let B = H;
  if (Array.isArray(e.lane) && e.lane.length) {
    const b = bandOf(e), t = Math.max(0.5, b.len - 0.5);
    B = bodyAt(b.sx + b.ux * t - 0.5, b.sy + b.uy * t - 0.5, 1);
  }
  const dx = B.bx - A.bx, dy = B.hy - A.hy, L = Math.hypot(dx, dy) || 1;
  return { A, B, H, ux: dx / L, uy: dy / L, L };
}
// แสงปากกระบอก + วงคลื่นกระแทก + ควัน (q 0–1 ของช่วงยิง)
function muzzle(g, A, ux, uy, q, rgb, lowQ) {
  const mx = A.bx + ux * A.s * 0.45, my = A.hy + uy * A.s * 0.45;
  if (q < 0.35) {
    const f = 1 - q / 0.35;
    glow(g, mx, my, A.s * 0.9 * f + A.s * 0.2, rgb, f, WHITE);
    // แฉกไฟปากกระบอก 3 แฉก
    for (const k of [-0.5, 0, 0.5]) {
      const ang = Math.atan2(uy, ux) + k;
      line(g, mx, my, mx + Math.cos(ang) * A.s * 0.9 * f, my + Math.sin(ang) * A.s * 0.9 * f, A.s * 0.06 * f, rgb, f);
    }
  }
  ring(g, mx, my, A.s * (0.2 + 1.2 * easeOut(q)), A.s * 0.04, (1 - q) * 0.7, WHITE, 0.6);
  if (!lowQ) ring(g, mx, my, A.s * (0.1 + 0.8 * easeOut(q)), A.s * 0.025, (1 - q) * 0.5, rgb, 0.6);
}
// แนวกระสุน: หัวกระสุนวิ่ง head (0–1) · รอยทิ้งไว้จางตาม fade
function tracer(g, a, head, fade, rgb, w, core = WHITE) {
  const { A, ux, uy, L } = a;
  const x0 = A.bx + ux * A.s * 0.45, y0 = A.hy + uy * A.s * 0.45;
  const len = L * clamp01(head);
  const tail = Math.max(0, len - L * 0.45);
  const al = clamp01(1 - fade);
  line(g, x0 + ux * tail, y0 + uy * tail, x0 + ux * len, y0 + uy * len, w * 2.6, rgb, al * 0.25);
  line(g, x0 + ux * tail, y0 + uy * tail, x0 + ux * len, y0 + uy * len, w, rgb, al * 0.9);
  line(g, x0 + ux * tail, y0 + uy * tail, x0 + ux * len, y0 + uy * len, Math.max(1, w * 0.35), core, al);
  if (head < 1) glow(g, x0 + ux * len, y0 + uy * len, w * 3.2, rgb, 1, core);
  return [x0 + ux * len, y0 + uy * len];
}
// เกลียวรอบแนว (amp เป็นสัดส่วนของช่อง) — Ripper/Boiler
function helix(g, a, head, fade, rgb, amp, turns, phase, w) {
  const { A, ux, uy, L } = a;
  const nx = -uy, ny = ux;
  const x0 = A.bx + ux * A.s * 0.45, y0 = A.hy + uy * A.s * 0.45;
  const n = 48, al = clamp01(1 - fade);
  g.strokeStyle = rgba(rgb, al * 0.85); g.lineWidth = Math.max(1, w); g.lineCap = "round";
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * clamp01(head);
    const o = Math.sin(t * turns * TAU + phase) * A.s * amp * (0.4 + 0.6 * t);
    const x = x0 + ux * L * t + nx * o, y = y0 + uy * L * t + ny * o * 0.6;
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke();
}
// ลำแสงหนา (ท่อ) ตามแกน b จาก t0 ถึง t1 — ตัดเป็นท่อน ท่อนละความกว้างตามขนาดช่องตรงนั้น (ใกล้กล้อง = ใหญ่)
//  hw = ครึ่งกว้าง (หน่วยช่อง) หรือฟังก์ชัน (t) → ครึ่งกว้าง
function tube(g, b, t0, t1, hw, lift, rgb, a) {
  if (t1 <= t0 || a <= 0) return;
  const CH = 1.5;
  g.lineCap = "butt"; g.lineJoin = "round"; g.strokeStyle = rgba(rgb, a);
  for (let c = t0; c < t1; c += CH) {
    const c1 = Math.min(t1, c + CH);
    const m = (c + c1) / 2, w = typeof hw === "function" ? hw(m) : hw;
    if (w <= 0) continue;
    const p0 = bpt(b, c, lift), p1 = bpt(b, c1 + 0.05, lift);
    g.lineWidth = Math.max(1, 2 * w * bpt(b, m, lift)[2]);
    g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
  }
}
// แถบบนพื้นตามแกน (ครึ่งกว้าง hw ช่อง)
function band(g, b, t0, t1, hw, fill) {
  if (t1 <= t0 || hw <= 0) return;
  const N = Math.max(2, Math.min(32, Math.ceil(t1 - t0)));
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const t = t0 + (t1 - t0) * i / N, [x, y] = P(b.sx + b.ux * t + b.nx * hw, b.sy + b.uy * t + b.ny * hw, 0.02);
    if (i) g.lineTo(x, y); else g.moveTo(x, y);
  }
  for (let i = N; i >= 0; i--) {
    const t = t0 + (t1 - t0) * i / N, [x, y] = P(b.sx + b.ux * t - b.nx * hw, b.sy + b.uy * t - b.ny * hw, 0.02);
    g.lineTo(x, y);
  }
  g.closePath(); g.fillStyle = fill; g.fill();
}
// สายฟ้าหยัก จาก (x0,y0) ถึง (x1,y1)
function jag(g, x0, y0, x1, y1, seg, amp, sd, w, rgb, a, core = WHITE) {
  if (a <= 0) return;
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const pts = [[x0, y0]];
  for (let i = 1; i < seg; i++) {
    const t = i / seg, o = (hash(sd + i * 1.93) - 0.5) * 2 * amp * Math.sin(t * Math.PI);
    pts.push([x0 + dx * t + nx * o, y0 + dy * t + ny * o]);
  }
  pts.push([x1, y1]);
  g.lineCap = "round"; g.lineJoin = "round";
  for (const [ww, rr, aa] of [[w * 3, rgb, a * 0.3], [w, rgb, a], [Math.max(1, w * 0.4), core, a]]) {
    g.strokeStyle = rgba(rr, aa); g.lineWidth = Math.max(1, ww);
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
}
// ผลึก/เศษแก้วรูปข้าวหลามตัดยาว
function crystal(g, x, y, r, rot, rgb, a) {
  if (a <= 0 || r <= 0) return;
  const c = Math.cos(rot), s = Math.sin(rot);
  g.fillStyle = rgba(rgb, a);
  g.beginPath();
  g.moveTo(x + c * r * 1.8, y + s * r * 1.8); g.lineTo(x - s * r * 0.5, y + c * r * 0.5);
  g.lineTo(x - c * r * 1.8, y - s * r * 1.8); g.lineTo(x + s * r * 0.5, y - c * r * 0.5);
  g.closePath(); g.fill();
}
// ประกายดาว 4 แฉก
function star(g, x, y, r, rgb, a) {
  if (a <= 0 || r <= 0) return;
  glow(g, x, y, r * 0.9, rgb, a * 0.6);
  line(g, x - r, y, x + r, y, Math.max(1, r * 0.12), WHITE, a);
  line(g, x, y - r, x, y + r, Math.max(1, r * 0.12), WHITE, a);
}
// กระสุนโค้ง (ปุ่ม HUD): จาก A ขึ้นฟ้าแล้วตกที่ C · q 0–1 · รอยหาง 40% → [x, y] หัวกระสุน
function arcShot(g, A, C, q, rgb, w, core = WHITE) {
  const mx = (A.bx + C.bx) / 2, my = Math.min(A.hy, C.hy) - A.s * 2.2;
  const bez = (t) => [(1 - t) * (1 - t) * A.bx + 2 * (1 - t) * t * mx + t * t * C.bx, (1 - t) * (1 - t) * A.hy + 2 * (1 - t) * t * my + t * t * C.by];
  const t0 = Math.max(0, q - 0.4);
  g.lineCap = "round";
  for (const [ww, aa, rr] of [[w * 2.6, 0.25, rgb], [w, 0.85, rgb], [Math.max(1, w * 0.35), 1, core]]) {
    g.strokeStyle = rgba(rr, aa); g.lineWidth = Math.max(1, ww);
    g.beginPath();
    for (let i = 0; i <= 16; i++) { const [x, y] = bez(t0 + (q - t0) * i / 16); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  const [hx, hy] = bez(q);
  glow(g, hx, hy, w * 4, rgb, 1, core);
  return [hx, hy];
}
// น้ำแข็งคืบตามแนวยิง (ช่องในแนว · ไม่มีแนว = เส้นตรงถึงเป้า) ตามหัวกระสุน
function frostPath(g, e, p, H, seed, lowQ) {
  const b = bandOf(e);
  const pts = [];
  if (Array.isArray(e.lane) && e.lane.length) for (const t of e.lane) pts.push([t.x + 0.5, t.y + 0.5]);
  else for (let t = 0.9; t < b.len - 0.3; t += 0.6) pts.push([b.sx + b.ux * t, b.sy + b.uy * t]);
  const end = clamp01((1 - p) / 0.25);
  pts.forEach(([x, y], i) => {
    const d = (x - b.sx) * b.ux + (y - b.sy) * b.uy;
    const lp = clamp01((p - H * clamp01(d / b.len)) / 0.3);
    if (lp <= 0) return;
    const al = lp * end;
    gEllipse(g, x, y, 0.44 * easeOut(lp), 0.02, 16);
    g.fillStyle = rgba(TONE.ice, 0.22 * al); g.fill();
    g.strokeStyle = rgba(TONE.iceCore, 0.55 * al); g.lineWidth = 1.5; g.stroke();
    if (!lowQ) for (let j = 0; j < 3; j++) {
      const an = hash(seed + i * 3 + j) * TAU, [qx, qy, qs] = P(x + Math.cos(an) * 0.25, y + Math.sin(an) * 0.25, 0);
      const h = qs * 0.24 * easeOut(lp) * (0.4 + hash(seed + i * 7 + j));
      g.fillStyle = rgba(TONE.iceCore, 0.8 * al);
      g.beginPath(); g.moveTo(qx - qs * 0.03, qy); g.lineTo(qx, qy - h); g.lineTo(qx + qs * 0.03, qy); g.closePath(); g.fill();
    }
  });
}

// ---------- ระเบิดที่เป้าตามกระสุน ----------
function impact(g, kind, H, q, seed, lowQ, dodge) {
  if (q < 0 || q > 1) return;
  const s = H.s, x = H.bx, y = H.hy;
  if (dodge) { sparks(g, x, y, s, 6, seed, q, 0.6, TONE.shot, 0.6); return; }
  if (kind === "chaikaShot") {
    glow(g, x, y, s * (0.3 + 0.4 * q), TONE.shot, (1 - q) * 0.9);
    sparks(g, x, y, s, lowQ ? 6 : 12, seed, q, 1, TONE.shot, 0.7);
  } else if (kind === "chaikaRipper") {
    // รอยฉีกมิติ: กรงเล็บไขว้ 2 ชุด ดำแกนม่วง
    const open = easeOut(clamp01(q / 0.35));
    for (let j = 0; j < 2; j++) for (let i = -1; i <= 1; i++) {
      const ang = (j ? 0.75 : -0.75) + i * 0.14, Lr = s * 0.75 * open;
      const ox = Math.cos(ang + Math.PI / 2) * i * s * 0.12;
      const oy = Math.sin(ang + Math.PI / 2) * i * s * 0.12;
      line(g, x + ox - Math.cos(ang) * Lr, y + oy - Math.sin(ang) * Lr, x + ox + Math.cos(ang) * Lr, y + oy + Math.sin(ang) * Lr, s * 0.07, TONE.ripper, (1 - q) * 0.9);
      line(g, x + ox - Math.cos(ang) * Lr, y + oy - Math.sin(ang) * Lr, x + ox + Math.cos(ang) * Lr, y + oy + Math.sin(ang) * Lr, s * 0.025, TONE.ripperCore, (1 - q));
    }
    glow(g, x, y, s * (0.5 + 0.6 * q), TONE.ripper, (1 - q) * 0.7, "220,180,255");
    // เศษผลึกมืดกระเด็น
    for (let i = 0; i < (lowQ ? 6 : 14); i++) {
      const h = hash(seed + i), ang = h * TAU, d = s * (0.2 + 1.1 * easeOut(q) * (0.5 + hash(seed + i * 9)));
      const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.6;
      g.fillStyle = rgba(i % 2 ? TONE.ripper : "90,40,150", (1 - q));
      g.beginPath(); g.moveTo(px, py - s * 0.05); g.lineTo(px + s * 0.03, py); g.lineTo(px, py + s * 0.05); g.lineTo(px - s * 0.03, py); g.fill();
    }
    ring(g, x, H.by, s * (0.3 + 0.9 * easeOut(q)), s * 0.05, (1 - q) * 0.8, TONE.ripper);
  } else if (kind === "chaikaBoiler") {
    // ไอน้ำระเบิด + วงไฟ + ละอองน้ำ
    glow(g, x, y, s * (0.5 + 1.1 * easeOut(q)), TONE.steam, (1 - q) * 0.75, WHITE);
    ring(g, x, H.by, s * (0.3 + 1.0 * easeOut(q)), s * 0.07, (1 - q) * 0.9, TONE.fire);
    ring(g, x, H.by, s * (0.2 + 0.7 * easeOut(q)), s * 0.05, (1 - q) * 0.8, TONE.water);
    for (let i = 0; i < (lowQ ? 5 : 12); i++) {
      const h = hash(seed + i * 2.3), ang = h * TAU, d = s * (0.3 + 0.8 * easeOut(q));
      glow(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.5 - s * 0.4 * q, s * 0.22 * (1 - q * 0.5), TONE.steam, (1 - q) * 0.45, WHITE);
    }
    sparks(g, x, y, s, lowQ ? 6 : 14, seed + 5, q, 1, TONE.water, 1.2);
    sparks(g, x, y, s, lowQ ? 4 : 10, seed + 9, q, 1, TONE.fire, 0.9);
  } else if (kind === "chaikaSlugger") {
    // คลื่นกระแทกพื้น + เศษหิน
    ring(g, x, H.by, s * (0.3 + 1.4 * easeOut(q)), s * 0.1, (1 - q) * 0.85, TONE.slugger);
    ring(g, x, H.by, s * (0.2 + 0.9 * easeOut(q)), s * 0.05, (1 - q) * 0.7, WHITE);
    glow(g, x, y, s * (0.4 + 0.4 * q), TONE.slugger, (1 - q) * 0.6, "255,240,210");
    for (let i = 0; i < (lowQ ? 6 : 14); i++) {
      const h = hash(seed + i * 4.1), ang = -Math.PI * (0.1 + 0.8 * h), sp = s * (0.6 + hash(seed + i) * 0.9);
      const px = x + Math.cos(ang) * sp * q, py = y + Math.sin(ang) * sp * q + s * 1.4 * q * q;
      g.fillStyle = rgba(i % 3 ? TONE.rock : TONE.slugger, 1 - q);
      const r = s * (0.03 + 0.04 * hash(seed + i * 5));
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }
  } else if (kind === "chaikaCommander") {
    // เกลียวลมหมุนที่ปลายกรอบ
    for (let i = 0; i < 3; i++) {
      const r = s * (0.3 + 0.5 * easeOut(q) + i * 0.18);
      g.strokeStyle = rgba(TONE.commander, (1 - q) * (0.8 - i * 0.2)); g.lineWidth = Math.max(1, s * 0.04);
      g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, q * 6 + i, q * 6 + i + Math.PI * 1.3); g.stroke();
    }
    glow(g, x, y, s * 0.6, TONE.commander, (1 - q) * 0.4, "220,255,245");
  } else if (kind === "chaikaIntruder") {
    // หมอกพิษ + ฟอง + ประกายไฟฟ้า (ช็อต)
    for (let i = 0; i < (lowQ ? 4 : 9); i++) {
      const h = hash(seed + i * 1.7), ang = h * TAU, d = s * (0.15 + 0.6 * easeOut(q));
      glow(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.5, s * (0.25 + 0.2 * q), TONE.intruder, (1 - q) * 0.45, "220,255,190");
    }
    for (let i = 0; i < (lowQ ? 3 : 7); i++) {
      const h = hash(seed + i * 3.3), bx = x + (h - 0.5) * s * 0.9, by = y - s * 0.6 * easeOut(q) * (0.5 + h);
      ring(g, bx, by, s * 0.05 * (1 + h), Math.max(1, s * 0.012), (1 - q) * 0.9, TONE.intruder, 1);
    }
    if (q < 0.6) for (let i = 0; i < 3; i++) {
      const h = hash(seed + i * 11 + Math.floor(q * 12)), ang = h * TAU;
      let px = x, py = y;
      g.strokeStyle = rgba(TONE.bolt, (1 - q / 0.6)); g.lineWidth = Math.max(1, s * 0.018);
      g.beginPath(); g.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += Math.cos(ang + (hash(h + k) - 0.5)) * s * 0.18; py += Math.sin(ang + (hash(h * 3 + k) - 0.5)) * s * 0.1; g.lineTo(px, py); }
      g.stroke();
    }
  } else if (kind === "chaikaBreaker") {
    // ทลายเกราะ: แสงขาววาบ + โล่หกเหลี่ยมแตกกระจายเป็นเสี่ยง + เศษแก้ว/น้ำแข็งพุ่งแล้วร่วง
    const op = easeOut(q);
    if (q < 0.2) glow(g, x, y, s * (0.6 + 1.8 * q / 0.2), WHITE, 1 - q / 0.2, WHITE);
    for (let i = 0; i < 6; i++) {
      const a0 = i * TAU / 6, a1 = a0 + TAU / 6, mid = a0 + TAU / 12, r = s * 0.55, push = s * 0.95 * op;
      const ox = Math.cos(mid) * push, oy = Math.sin(mid) * push * 0.7 + s * 0.7 * q * q;
      line(g, x + Math.cos(a0) * r + ox, y + Math.sin(a0) * r * 0.9 + oy, x + Math.cos(a1) * r + ox, y + Math.sin(a1) * r * 0.9 + oy, s * 0.06, TONE.ice, 1 - q);
      line(g, x + Math.cos(a0) * r + ox, y + Math.sin(a0) * r * 0.9 + oy, x + Math.cos(a1) * r + ox, y + Math.sin(a1) * r * 0.9 + oy, s * 0.02, WHITE, 1 - q);
    }
    for (let i = 0; i < (lowQ ? 10 : 26); i++) {
      const h = hash(seed + i * 2.9), ang = h * TAU, d = s * (0.2 + 1.7 * op * (0.4 + hash(seed + i * 6.1)));
      crystal(g, x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.65 + s * 0.9 * q * q, s * (0.03 + 0.04 * hash(seed + i)), ang + q * 8 * (h - 0.5), i % 3 ? TONE.ice : WHITE, 1 - q);
    }
    ring(g, x, H.by, s * (0.3 + 1.4 * op), s * 0.07, (1 - q) * 0.9, TONE.ice);
    ring(g, x, H.by, s * (0.2 + 0.9 * op), s * 0.03, 1 - q, WHITE);
    glow(g, x, y, s * (0.5 + 0.5 * q), TONE.ice, (1 - q) * 0.6, TONE.iceCore);
  } else if (kind === "chaikaBurner") {
    // ไฟปะทุที่ปลายสาย: ลิ้นไฟพุ่งขึ้น + วงไฟ (ไม่มีแสงขาววาบ)
    glow(g, x, y, s * (0.6 + 0.8 * easeOut(q)), TONE.flame, (1 - q) * 0.75, TONE.ember);
    for (let i = 0; i < (lowQ ? 4 : 9); i++) {
      const h = hash(seed + i * 1.3), bx = x + (h - 0.5) * s * 1.1, up = s * (0.5 + 0.9 * hash(seed + i * 4)) * easeOut(q);
      line(g, bx, H.by - s * 0.1, bx + (hash(seed + i * 8) - 0.5) * s * 0.3, H.by - s * 0.1 - up, s * 0.08 * (1 - q), TONE.flame, (1 - q) * 0.8);
    }
    ring(g, x, H.by, s * (0.3 + 1.1 * easeOut(q)), s * 0.07, (1 - q) * 0.8, TONE.flame);
  } else if (kind === "chaikaTenseAir") {
    // คลื่นกระแทกอากาศ: วงซ้อน 3 ชั้นบนพื้น + วงทรงกลม + เส้นแรงลมพุ่งออก
    for (let k = 0; k < 3; k++) {
      const qq = clamp01(q * 1.4 - k * 0.15);
      if (qq <= 0 || qq >= 1) continue;
      ring(g, x, H.by, s * (0.3 + 1.9 * easeOut(qq)), s * 0.07 * (1 - qq), (1 - qq) * 0.9, k ? TONE.air : WHITE);
    }
    ring(g, x, y, s * (0.2 + 1.1 * easeOut(q)), s * 0.05, (1 - q) * 0.8, WHITE, 1);
    glow(g, x, y, s * (0.4 + 0.5 * q), TONE.air, (1 - q) * 0.55);
    for (let i = 0; i < (lowQ ? 8 : 16); i++) {
      const ang = i * TAU / (lowQ ? 8 : 16) + hash(seed + i) * 0.3, d0 = s * (0.3 + 1.3 * easeOut(q));
      line(g, x + Math.cos(ang) * d0, y + Math.sin(ang) * d0 * 0.6, x + Math.cos(ang) * (d0 + s * 0.45 * (1 - q)), y + Math.sin(ang) * (d0 + s * 0.45 * (1 - q)) * 0.6, s * 0.025, WHITE, (1 - q) * 0.8);
    }
  }
}

// ---------- ท่าตีปกติ ----------
function shotFx(g, e, now, p, seed, lowQ) {
  if (!e.to) return;
  if (GOD.has(e.kind)) { beamFx(g, e, now, p, seed, lowQ); return; }
  const a = aimOf(e);
  const H = CHAIKA_HIT_P[e.kind] || 0.33;
  const head = clamp01(p / H);
  const fade = p < H ? 0 : (p - H) / (1 - H) * 1.4;
  const kind = e.kind;
  const main = kind === "chaikaRipper" ? TONE.ripper : kind === "chaikaBoiler" ? TONE.fire : kind === "chaikaSlugger" ? TONE.slugger
    : kind === "chaikaCommander" ? TONE.commander : kind === "chaikaIntruder" ? TONE.intruder
      : kind === "chaikaBreaker" ? TONE.ice : kind === "chaikaBurner" ? TONE.flame : kind === "chaikaTenseAir" ? TONE.air : TONE.shot;
  g.save(); g.globalCompositeOperation = "lighter";
  muzzle(g, a.A, a.ux, a.uy, clamp01(p / 0.5), main, lowQ);
  const s = a.A.s;
  if (kind === "chaikaShot") tracer(g, a, head, fade, main, s * 0.035);
  else if (kind === "chaikaRipper") {
    helix(g, a, head, fade, TONE.ripper, 0.18, 3, now / 60, s * 0.04);
    if (!lowQ) helix(g, a, head, fade, "90,40,150", 0.18, 3, now / 60 + Math.PI, s * 0.03);
    tracer(g, a, head, fade, TONE.ripper, s * 0.06, "235,215,255");
  } else if (kind === "chaikaBoiler") {
    helix(g, a, head, fade, TONE.fire, 0.16, 2.5, now / 70, s * 0.05);
    helix(g, a, head, fade, TONE.water, 0.16, 2.5, now / 70 + Math.PI, s * 0.05);
    tracer(g, a, head, fade, TONE.steam, s * 0.045);
  } else if (kind === "chaikaSlugger") {
    const [hx, hy] = tracer(g, a, head, fade, TONE.slugger, s * 0.11, "255,240,210");
    if (head < 1) { g.fillStyle = rgba(TONE.rock, 1); g.beginPath(); g.arc(hx, hy, s * 0.09, 0, TAU); g.fill(); }
    // เศษหินร่วงตามทาง
    if (!lowQ) for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) / 10; if (t > head) break;
      const x = a.A.bx + a.ux * a.L * t, y = a.A.hy + a.uy * a.L * t + s * 0.3 * clamp01(p - t * H);
      g.fillStyle = rgba(TONE.rock, clamp01(1 - fade) * 0.9);
      g.fillRect(x - s * 0.02, y - s * 0.02, s * 0.04, s * 0.04);
    }
  } else if (kind === "chaikaCommander") {
    // ลมกว้าง: เส้นลมโค้ง 5 เส้นขนานเต็มความกว้าง 3 ช่อง
    const nx = -a.uy, ny = a.ux;
    for (let k = -2; k <= 2; k++) {
      const off = k * s * 0.5;
      const sub = { ...a, A: { ...a.A, bx: a.A.bx + nx * off, hy: a.A.hy + ny * off * 0.6 } };
      helix(g, sub, clamp01(head * (1.1 - Math.abs(k) * 0.05)), fade, TONE.commander, 0.08, 4, now / 50 + k, s * (k ? 0.025 : 0.05));
    }
    tracer(g, a, head, fade, TONE.commander, s * 0.05, "230,255,250");
  } else if (kind === "chaikaIntruder") {
    const [hx, hy] = tracer(g, a, head, fade, TONE.intruder, s * 0.05, "235,255,210");
    // หยดพิษย้อยจากรอย
    if (!lowQ) for (let i = 0; i < 8; i++) {
      const t = (i + 0.3) / 8; if (t > head) break;
      const x = a.A.bx + a.ux * a.L * t, y0 = a.A.hy + a.uy * a.L * t;
      const drip = s * 0.25 * clamp01((p - t * H) * 2);
      line(g, x, y0, x, y0 + drip, s * 0.02, TONE.intruder, clamp01(1 - fade) * 0.8);
    }
    if (head < 1) glow(g, hx, hy, s * 0.15, TONE.bolt, 0.8);
  } else if (kind === "chaikaBreaker") {
    const [hx, hy] = tracer(g, a, head, fade, TONE.ice, s * 0.045, TONE.iceCore);
    // ผลึกน้ำแข็งร่วงตามรอย
    const K = lowQ ? 8 : 18;
    for (let i = 0; i < K; i++) {
      const t = (i + hash(seed + i)) / K;
      if (t > head) break;
      const age = clamp01((p - t * H) / 0.5);
      if (age >= 1) continue;
      const off = (hash(seed + i * 5) - 0.5) * s * 0.4;
      const x = a.A.bx + a.ux * a.L * t - a.uy * off, y = a.A.hy + a.uy * a.L * t + a.ux * off * 0.6 + s * 0.2 * age;
      crystal(g, x, y, s * 0.05 * (1 - age * 0.5), hash(seed + i * 9) * TAU + age * 3, i % 2 ? TONE.ice : WHITE, (1 - age) * 0.9);
    }
    if (head < 1) { glow(g, hx, hy, s * 0.32, TONE.ice, 0.9, WHITE); ring(g, hx, hy, s * 0.18, s * 0.02, 0.8, WHITE, 1); }
    frostPath(g, e, p, H, seed, lowQ);
  } else if (kind === "chaikaBurner") {
    burnerFx(g, e, now, p, H, seed, lowQ);
  } else if (kind === "chaikaTenseAir") {
    const [hx, hy] = tracer(g, a, head, fade, TONE.air, s * 0.05, WHITE);
    // วงโซนิคบูมรูปกรวยตามทาง (วงรีตั้งฉากกับแนวยิง ขยายแล้วจาง)
    const ang = Math.atan2(a.uy, a.ux), K = lowQ ? 4 : 8;
    for (let i = 0; i < K; i++) {
      const t = (i + 1) / (K + 1);
      if (t > head) break;
      const age = clamp01((p - t * H) / 0.35);
      if (age >= 1) continue;
      const x = a.A.bx + a.ux * (a.L * t + s * 0.45), y = a.A.hy + a.uy * (a.L * t + s * 0.45);
      const r = s * (0.15 + 0.55 * easeOut(age)) * (0.6 + t * 0.6);
      g.strokeStyle = rgba(i % 2 ? TONE.air : WHITE, (1 - age) * 0.75); g.lineWidth = Math.max(1, s * 0.035 * (1 - age));
      g.beginPath(); g.ellipse(x - a.ux * s * 0.25 * age, y - a.uy * s * 0.25 * age, r * 0.28, r, ang, 0, TAU); g.stroke();
    }
    if (head < 1) {
      for (const k of [-1, 1]) {
        const an = ang + Math.PI + k * 0.42;
        line(g, hx, hy, hx + Math.cos(an) * s * 0.8, hy + Math.sin(an) * s * 0.8, s * 0.035, WHITE, 0.85);
      }
      glow(g, hx, hy, s * 0.28, TONE.air, 0.95, WHITE);
    }
    // แรงถีบกลับ: ลมพัดออกด้านหลังไจกะ + ฝุ่น (หลังปะทะ — server ดันตัวถอยตามมา)
    const rq = clamp01((p - H) / (1 - H));
    if (rq > 0 && rq < 1) {
      const A = a.A, bx = -a.ux, by = -a.uy;
      for (let i = 0; i < (lowQ ? 5 : 11); i++) {
        const h = hash(seed + i * 3.7), off = (h - 0.5) * A.s * 0.9;
        const d0 = A.s * (0.3 + 2.4 * easeOut(rq) * (0.5 + hash(seed + i)));
        const x0 = A.bx + bx * d0 - by * off, y0 = A.hy + by * d0 * 0.7 + bx * off * 0.5;
        line(g, x0, y0, x0 - bx * A.s * 0.6 * (1 - rq), y0 - by * A.s * 0.42 * (1 - rq), A.s * 0.03, i % 2 ? TONE.air : WHITE, (1 - rq) * 0.8);
      }
      ring(g, A.bx, A.by, A.s * (0.3 + 1.2 * easeOut(rq)), A.s * 0.05, (1 - rq) * 0.7, TONE.air);
      if (!lowQ) for (let i = 0; i < 6; i++) {
        const h = hash(seed + i * 9.1), ang2 = Math.atan2(by, bx) + (h - 0.5) * 1.6, d = A.s * (0.2 + 0.9 * easeOut(rq));
        glow(g, A.bx + Math.cos(ang2) * d, A.by + Math.sin(ang2) * d * 0.4, A.s * 0.18 * (1 + rq), "200,185,160", (1 - rq) * 0.35);
      }
    }
  }
  // ระเบิดที่เป้าหลัก (+ ทุกคนในแนว/กรอบ = วงเล็กตามช่อง)
  const q = (p - H) / (1 - H);
  impact(g, kind, a.H, q, seed, lowQ, e.dodge);
  if (Array.isArray(e.lane) && q >= 0 && q <= 1 && kind !== "chaikaShot" && kind !== "chaikaBurner" && kind !== "chaikaBreaker") {
    for (const t of e.lane) { const T = bodyAt(t.x, t.y, 1); glow(g, T.bx, T.by, T.s * 0.35, main, (1 - q) * 0.25); }
  }
  // แสงวาบทั้งจอเล็กน้อยตอนยิง (สไนเปอร์)
  if (p < 0.08 && !lowQ) { g.fillStyle = rgba(main, 0.06 * (1 - p / 0.08)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
  g.restore();
}

// ---------- Burner: สายเพลิงเต็มแถบ ----------
//  หน้าคลื่นเพลิงพุ่งถึงปลายแถบตอน H → ไฟลุกโหมทั้งแถบ → หางไฟไล่ตามไปจนหมด (0.6–0.95)
function burnerFx(g, e, now, p, H, seed, lowQ) {
  const b = bandOf(e);
  const lane = Array.isArray(e.lane) && e.lane.length;
  const hw = lane ? Math.max(0.6, b.half - 0.15) : 0.6;
  const t0 = 0.4 * b.n;
  const front = t0 + (b.len - t0) * easeOut(clamp01(p / H));
  const back = t0 + (b.len - t0) * easeIn(clamp01((p - 0.6) / 0.35));
  const al = 1 - clamp01((p - 0.85) / 0.15);
  if (front - back <= 0.05 || al <= 0) return;
  const hwAt = (t) => hw * (0.3 + 0.7 * clamp01((t - t0) / 2.2)); // กรวยไฟบานออกจากปากกระบอก
  band(g, b, Math.max(back, t0 + 0.8), front, hw, rgba(TONE.flame, 0.16 * al));
  tube(g, b, back, front, (t) => hwAt(t) * 1.15, 0.45, "200,40,10", 0.22 * al);
  tube(g, b, back, front, (t) => hwAt(t) * 0.75, 0.45, TONE.flame, 0.35 * al);
  tube(g, b, back, front, (t) => hwAt(t) * 0.3, 0.45, "255,230,160", 0.55 * al);
  const flow = REDUCED ? 0 : now / 420;
  // ก้อนเพลิงไหลไปตามแถบ: กลางสาย = เหลืองขาว · ขอบ = ส้มแดง
  for (let i = 0, N = lowQ ? 34 : 80; i < N; i++) {
    const u = (hash(seed + i * 1.7) + flow) % 1, t = back + (front - back) * u;
    const side = (hash(seed + i * 3.3) - 0.5) * 2, w = hwAt(t);
    const [x, y, s] = bpt(b, t, 0.3 + 0.5 * hash(seed + i * 5.1) * u, side * w * 0.85);
    const core = Math.abs(side) < 0.35;
    const r = s * (0.22 + 0.3 * hash(seed + i * 7)) * (0.6 + 0.9 * u);
    glow(g, x, y - s * 0.4 * u * u, r, core ? TONE.ember : i % 3 ? TONE.flame : "210,50,10", al * (1 - u * 0.55) * 0.6, core ? "255,245,200" : TONE.ember);
  }
  // หน้าคลื่นเพลิง
  if (p < H + 0.15) {
    const [fx, fy, fs] = bpt(b, front, 0.45);
    glow(g, fx, fy, fs * hw * 1.6, TONE.flame, (1 - clamp01((p - H) / 0.15)) * 0.9, "255,240,190");
  }
  // ถ่านปลิวขึ้น
  for (let i = 0; i < (lowQ ? 12 : 34); i++) {
    const u = (hash(seed + i * 4.4) + flow * 0.7) % 1;
    const t = back + (front - back) * hash(seed + i * 2.1), side = (hash(seed + i * 6.6) - 0.5) * 2 * hw;
    const [x, y, s] = bpt(b, t, 0.2, side);
    g.fillStyle = rgba(i % 2 ? TONE.ember : "255,240,180", al * (1 - u));
    g.fillRect(x + Math.sin(u * 6 + i) * s * 0.15 - 1.2, y - s * 1.6 * u - 1.2, 2.4, 2.4);
  }
  // ไอร้อนเหนือแถบ
  if (!lowQ) for (let k = 0; k < 3; k++) {
    g.strokeStyle = rgba("255,220,190", 0.08 * al); g.lineWidth = 2;
    g.beginPath();
    for (let j = 0; j <= 20; j++) {
      const t = back + (front - back) * j / 20, [x, y, s] = bpt(b, t, 1.1 + k * 0.3, (k - 1) * hw * 0.6);
      const yy = y + Math.sin(t * 3 + (REDUCED ? 0 : now / 110) + k) * s * 0.07;
      if (j) g.lineTo(x, yy); else g.moveTo(x, yy);
    }
    g.stroke();
  }
}

// ---------- กระสุนเทพ: คลื่นลำแสงกว้าง 3 ช่องสุดแผนที่ ----------
//  0–0.2 ชาร์จ (โลกมืดลง อนุภาคดูดเข้าปากกระบอก) → 0.2–0.34 ลำแสงพุ่งถึงปลายแนว (แสงวาบทั้งจอ) → ค้างโหม → 0.74–1 ลำแสงหดหาย รอยไหม้ค้าง
const BEAM = { charge: 0.2, reach: 0.34, hold: 0.74 };
function beamFx(g, e, now, p, seed, lowQ) {
  const ann = e.kind === "chaikaAnnihilator";
  const a = aimOf(e), b = bandOf(e), A = a.A, s = A.s, T = a.H;
  const hw = Math.max(1.25, b.half);
  const t0 = 0.4 * b.n;
  // ชั้นสีจากนอกเข้าใน: Annihilator = สายฟ้าฟ้าขาวห่อแกนไฟ · Meraviglios = ม่วงมืดห่อแสงทอง
  const C1 = ann ? TONE.electric : TONE.dark, C2 = ann ? TONE.bolt : "190,120,255", C3 = ann ? TONE.flame : TONE.light, C4 = ann ? "255,214,120" : "255,248,220";
  const mx = A.bx + a.ux * s * 0.45, my = A.hy + a.uy * s * 0.45;
  const qc = clamp01(p / BEAM.charge);
  const qr = clamp01((p - BEAM.charge) / (BEAM.reach - BEAM.charge));
  const qf = clamp01((p - BEAM.hold) / (1 - BEAM.hold));
  const live = 1 - qf;
  const front = t0 + (b.len - t0) * easeOut(qr);
  const pulse = REDUCED ? 1 : 1 + 0.07 * Math.sin(now / 40) + 0.04 * Math.sin(now / 17);
  const wid = hw * (0.55 + 0.45 * qr) * (1 - 0.9 * easeIn(qf)) * pulse;
  const fr = REDUCED ? 0 : Math.floor(now / 70);
  const L1 = 0.5;
  g.save();
  // 0) โลกมืดลงระหว่างชาร์จ/ยิง + รอยไหม้ (สายฟ้าไฟ) / รอยแยกมิติ (แสงมืด) บนพื้น
  const dim = (ann ? 0.24 : 0.4) * qc * (1 - easeIn(clamp01((p - 0.8) / 0.2)));
  if (dim > 0) { g.fillStyle = rgba(ann ? "6,8,20" : "8,0,16", dim * (lowQ ? 0.6 : 1)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
  if (qr > 0) {
    const sc = 1 - clamp01((p - 0.88) / 0.12);
    band(g, b, t0 + 0.6, front, hw, rgba(ann ? "40,12,0" : "16,0,28", 0.5 * sc));
    if (!ann) for (let i = 0; i < (lowQ ? 6 : 16); i++) {
      const t = t0 + 0.8 + hash(seed + i * 3.7) * Math.max(0, b.len - t0 - 0.8);
      if (t > front) continue;
      const side = i % 2 ? 1 : -1;
      const [x0, y0, ss] = bpt(b, t, 0, side * hw * 0.2);
      const [x1, y1] = bpt(b, t + (hash(seed + i) - 0.5) * 1.6, 0, side * hw * (1.1 + 0.6 * hash(seed + i * 5)));
      jag(g, x0, y0, x1, y1, 5, ss * 0.18, seed + i * 7, ss * 0.035, TONE.voidC, 0.8 * sc, "150,60,255");
    }
  }
  g.globalCompositeOperation = "lighter";
  if (qr > 0) band(g, b, t0 + 0.6, front, hw, rgba(ann ? TONE.flame : TONE.dark, 0.14 * live));
  // 1) ชาร์จที่ปากกระบอก: แสงโตขึ้น อนุภาคดูดเข้า วงหดเข้า
  if (p < BEAM.reach + 0.06) {
    const f = qc * (1 - clamp01((p - BEAM.reach) / 0.06));
    glow(g, mx, my, s * (0.4 + 1.8 * qc), C2, 0.5 + 0.5 * f, WHITE);
    for (let i = 0; i < (lowQ ? 10 : 28); i++) {
      const u = (hash(seed + i * 3) + p * 5) % 1, ang = hash(seed + i) * TAU + (REDUCED ? 0 : now / 500), d = s * 2.6 * (1 - u), r = s * 0.035;
      g.fillStyle = rgba(i % 2 ? C2 : C3, u * f);
      g.fillRect(mx + Math.cos(ang) * d - r, my + Math.sin(ang) * d * 0.7 - r, r * 2, r * 2);
    }
    for (let k = 0; k < 3; k++) { const u = (p * 6 + k / 3) % 1; ring(g, mx, my, s * (0.2 + 2.4 * (1 - u)), s * 0.03, u * f * 0.8, k % 2 ? C3 : C2, 0.8); }
    if (ann) {
      for (let i = 0; i < (lowQ ? 2 : 5); i++) {
        const an = hash(seed + i * 5 + fr * 1.3) * TAU, L = s * (0.6 + 0.9 * hash(seed + i + fr));
        jag(g, mx, my, mx + Math.cos(an) * L, my + Math.sin(an) * L * 0.7, 5, s * 0.12, seed + i + fr, s * 0.025, TONE.bolt, f);
      }
    } else {
      const rot = REDUCED ? 0 : now / 160;
      for (let k = 0; k < 2; k++) {
        g.strokeStyle = rgba(k ? TONE.dark : TONE.light, f * 0.9); g.lineWidth = Math.max(1, s * 0.05);
        g.beginPath(); g.ellipse(mx, my, s * (0.8 + 0.3 * k), s * (0.5 + 0.2 * k), 0, rot + k * Math.PI, rot + k * Math.PI + 2.2); g.stroke();
      }
    }
  }
  // 2) ลำแสง
  if (qr > 0 && live > 0) {
    tube(g, b, t0, front, wid * 1.7, L1, C1, 0.13 * live);
    tube(g, b, t0, front, wid * 1.15, L1, C2, 0.26 * live);
    tube(g, b, t0, front, wid * 0.72, L1, C3, 0.45 * live);
    tube(g, b, t0, front, wid * 0.36, L1, C4, 0.7 * live);
    tube(g, b, t0, front, wid * 0.13, L1, WHITE, 0.95 * live);
    glow(g, mx, my, s * 1.4 * pulse * (1 - qf), C3, 0.85 * live, WHITE);
    // วงคลื่นวิ่งไปตามลำ
    for (let k = 0, K = lowQ ? 3 : 6; k < K; k++) {
      const u = (REDUCED ? k / K : now / 520 + k / K) % 1, t = t0 + (front - t0) * u;
      const [x, y, ss] = bpt(b, t, L1), [x2, y2] = bpt(b, t + 0.5, L1);
      const ang = Math.atan2(y2 - y, x2 - x), r = ss * wid * 1.25;
      g.strokeStyle = rgba(k % 2 ? C2 : C4, 0.5 * live * Math.sin(u * Math.PI)); g.lineWidth = Math.max(1, ss * 0.06);
      g.beginPath(); g.ellipse(x, y, r * 0.25, r, ang, 0, TAU); g.stroke();
    }
    // หัวคลื่นตอนพุ่ง
    if (qr < 1) {
      const [hx, hy, hs] = bpt(b, front, L1);
      glow(g, hx, hy, hs * wid * 2.4, C2, 1, WHITE);
      glow(g, hx, hy, hs * wid * 1.2, C3, 1, WHITE);
    }
    if (ann) {
      // แกนไฟลุกโหมในลำ
      for (let i = 0; i < (lowQ ? 10 : 26); i++) {
        const u = (hash(seed + i * 2.3) + (REDUCED ? 0 : now / 300)) % 1, t = t0 + (front - t0) * u;
        const [x, y, ss] = bpt(b, t, L1 + (hash(seed + i * 4) - 0.5) * wid * 0.4, (hash(seed + i * 6) - 0.5) * wid * 0.5);
        glow(g, x, y, ss * wid * 0.45, TONE.flame, 0.35 * live, TONE.ember);
      }
      // สายฟ้าแตกแขนงออกจากลำ / ฟาดลงพื้นข้างแถบ (สุ่มใหม่ทุก 70ms)
      for (let i = 0, N = lowQ ? 4 : 10; i < N; i++) {
        const t = t0 + hash(seed + i * 13 + fr * 1.37) * (front - t0);
        const side = hash(seed + i * 7 + fr * 2.11) > 0.5 ? 1 : -1;
        const [x0, y0, ss] = bpt(b, t, L1, side * wid * 0.4);
        if (i % 2) {
          const [x1, y1] = bpt(b, t + (hash(seed + i + fr) - 0.5) * 2, 0, side * hw * (1.4 + hash(seed + i * 3 + fr)));
          jag(g, x0, y0, x1, y1, 6, ss * 0.3, seed + i * 5 + fr, ss * 0.035, TONE.bolt, live * 0.9);
          glow(g, x1, y1, ss * 0.5, TONE.bolt, live * 0.6);
        } else {
          const x1 = x0 + (hash(seed + i * 9 + fr) - 0.5) * ss * 2.4, y1 = y0 - ss * (0.8 + 1.4 * hash(seed + i * 11 + fr));
          jag(g, x0, y0, x1, y1, 5, ss * 0.25, seed + i * 3 + fr, ss * 0.03, TONE.bolt, live * 0.85);
        }
      }
    } else {
      // เกลียวคู่: แสงทอง (บวกแสง) พันกับความมืดม่วงดำ (ทับสี) รอบแกน
      const spin = REDUCED ? 0 : now / 90, N = Math.min(140, Math.ceil((front - t0) * 4));
      for (const j of [1, 0]) {
        g.beginPath();
        for (let i = 0; i <= N; i++) {
          const t = t0 + (front - t0) * i / N, ph = t * 1.5 - spin + j * Math.PI, w = wid * 0.85;
          const [x, y] = bpt(b, t, L1 + 0.75 * w * Math.sin(ph), w * Math.cos(ph));
          if (i) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.lineCap = "round"; g.lineJoin = "round";
        if (j) {
          g.globalCompositeOperation = "source-over";
          g.strokeStyle = rgba(TONE.voidC, 0.85 * live); g.lineWidth = Math.max(2, s * 0.16); g.stroke();
          g.globalCompositeOperation = "lighter";
          g.strokeStyle = rgba("170,80,255", 0.8 * live); g.lineWidth = Math.max(1, s * 0.035); g.stroke();
        } else {
          g.strokeStyle = rgba(TONE.gold, 0.3 * live); g.lineWidth = Math.max(2, s * 0.2); g.stroke();
          g.strokeStyle = rgba(TONE.light, 0.9 * live); g.lineWidth = Math.max(1, s * 0.07); g.stroke();
          g.strokeStyle = rgba(WHITE, live); g.lineWidth = Math.max(1, s * 0.025); g.stroke();
        }
      }
      // ประกายดาวกระพริบตามลำ
      for (let i = 0; i < (lowQ ? 10 : 30); i++) {
        const t = t0 + hash(seed + i * 2.7) * (front - t0);
        const [x, y, ss] = bpt(b, t, L1 + (hash(seed + i * 5) - 0.5) * wid, (hash(seed + i * 8) - 0.5) * 2 * wid);
        const tw = REDUCED ? 1 : 0.5 + 0.5 * Math.sin(now / 70 + i * 1.7);
        star(g, x, y, ss * 0.2 * tw, i % 3 ? TONE.light : WHITE, live * tw);
      }
    }
  }
  // 3) แสงวาบทั้งจอตอนลำแสงออก
  if (p > BEAM.charge && p < BEAM.charge + 0.12) {
    const f = 1 - (p - BEAM.charge) / 0.12;
    g.fillStyle = rgba(ann ? "215,232,255" : "255,244,220", (REDUCED ? 0.18 : 0.6) * f * (lowQ ? 0.6 : 1));
    g.fillRect(-1e4, -1e4, 2e4, 2e4);
  }
  // 4) ที่เป้า + ปลายแนว
  const [ex, ey, es] = bpt(b, b.len, L1);
  if (ann) {
    const qh = clamp01((p - BEAM.reach) / 0.4);
    if (qh > 0 && qh < 1) {
      if (!e.dodge) {
        glow(g, T.bx, T.hy, T.s * (1 + 2.4 * easeOut(qh)), TONE.flame, (1 - qh) * 0.9, "255,240,200");
        ring(g, T.bx, T.by, T.s * (0.4 + 2.6 * easeOut(qh)), T.s * 0.08, (1 - qh) * 0.9, TONE.bolt);
        sparks(g, T.bx, T.hy, T.s, lowQ ? 8 : 20, seed + 3, qh, 1, TONE.ember, 2.2);
      }
      glow(g, ex, ey, es * (1 + 1.8 * qh), TONE.bolt, (1 - qh) * 0.7, WHITE);
    }
    // ถ่านไฟค้างบนรอยไหม้
    const qe = clamp01((p - BEAM.reach) / (1 - BEAM.reach));
    if (qe > 0) for (let i = 0; i < (lowQ ? 8 : 24); i++) {
      const t = t0 + 0.8 + hash(seed + i * 1.9) * Math.max(0, b.len - t0 - 0.8);
      if (t > front) continue;
      const [x, y, ss] = bpt(b, t, 0, (hash(seed + i * 4.1) - 0.5) * 2 * hw * 0.9);
      const fl = REDUCED ? 1 : 0.6 + 0.4 * Math.sin(now / 60 + i * 2.3);
      glow(g, x, y, ss * 0.22, TONE.flame, (1 - qe) * 0.7 * fl, TONE.ember);
    }
  } else {
    // หลุมดำยุบตัวที่เป้า → ระเบิดแสง
    const qi = clamp01((p - 0.6) / 0.24);
    if (qi > 0 && qi < 1 && !e.dodge) {
      for (let k = 0; k < 4; k++) {
        const u = clamp01(qi * 1.3 - k * 0.1);
        ring(g, T.bx, T.hy, T.s * (3.2 * (1 - easeOut(u)) + 0.2), T.s * 0.05, Math.min(1, u * (1 - u) * 4), k % 2 ? TONE.light : TONE.dark, 0.7);
      }
      const rot = REDUCED ? 0 : now / 120, k2 = 1 - qi * 0.5;
      g.strokeStyle = rgba(TONE.gold, 0.85 * Math.sin(qi * Math.PI)); g.lineWidth = Math.max(1, T.s * 0.06);
      g.beginPath(); g.ellipse(T.bx, T.hy, T.s * 1.0 * k2, T.s * 0.34 * k2, -0.25, rot, rot + Math.PI * 1.6); g.stroke();
      g.globalCompositeOperation = "source-over";
      const r = T.s * 0.8 * (qi < 0.8 ? easeOut(qi / 0.8) : 1 - (qi - 0.8) / 0.2 * 0.9);
      glow(g, T.bx, T.hy, r * 1.5, TONE.voidC, 0.95, "0,0,0");
      g.globalCompositeOperation = "lighter";
    }
    const qb = clamp01((p - 0.84) / 0.16);
    if (qb > 0 && qb < 1 && !e.dodge) {
      glow(g, T.bx, T.hy, T.s * (0.6 + 3.6 * easeOut(qb)), TONE.dark, 1 - qb, WHITE);
      star(g, T.bx, T.hy, T.s * 3.2 * (1 - qb), TONE.light, 1 - qb);
      ring(g, T.bx, T.by, T.s * (0.4 + 3 * easeOut(qb)), T.s * 0.07, 1 - qb, TONE.light);
      sparks(g, T.bx, T.hy, T.s, lowQ ? 8 : 18, seed + 7, qb, 1, TONE.light, 2.4);
    }
    const qh = clamp01((p - BEAM.reach) / 0.4);
    if (qh > 0 && qh < 1) glow(g, ex, ey, es * (1 + 1.8 * qh), TONE.dark, (1 - qh) * 0.7, WHITE);
  }
  if (e.dodge) { const qd = clamp01((p - BEAM.reach) / 0.3); if (qd > 0 && qd < 1) sparks(g, T.bx, T.hy, T.s, 8, seed, qd, 0.7, TONE.shot, 0.8); }
  g.restore();
}

// ---------- เหตุการณ์ ----------
function blinderFx(g, e, now, p, seed, lowQ) {
  if (!e.at) return;
  const C = bodyAt(e.at.x, e.at.y, 1);
  const A = e.from ? bodyAt(e.from.x, e.from.y, 1) : null;
  const T1 = 0.32;
  g.save(); g.globalCompositeOperation = "lighter";
  if (A && p < T1 + 0.05) {
    // กระสุนแสงโค้งขึ้นแล้วตกลงจุดศูนย์กลาง
    const q = clamp01(p / T1);
    const mx = (A.bx + C.bx) / 2, my = Math.min(A.hy, C.hy) - A.s * 2.2;
    const bez = (t) => [(1 - t) * (1 - t) * A.bx + 2 * (1 - t) * t * mx + t * t * C.bx, (1 - t) * (1 - t) * A.hy + 2 * (1 - t) * t * my + t * t * C.by];
    g.strokeStyle = rgba(TONE.blinder, 0.7); g.lineWidth = Math.max(1, A.s * 0.04); g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const [x, y] = bez((i / 24) * q); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    const [hx, hy] = bez(q);
    glow(g, hx, hy, A.s * 0.35, TONE.blinder, 1);
    muzzle(g, A, 0, -1, clamp01(p / 0.2), TONE.blinder, lowQ);
  }
  if (p >= T1) {
    const q = (p - T1) / (1 - T1);
    // ช่องในวงเรืองขาวทอง (จางจากกลาง)
    for (const t of e.tiles || []) {
      const d = Math.abs(t.x - e.at.x) + Math.abs(t.y - e.at.y);
      const local = clamp01(q * 3 - d * 0.35);
      if (local <= 0) continue;
      const T = bodyAt(t.x, t.y, 1);
      glow(g, T.bx, T.by, T.s * 0.6, TONE.blinder, local * (1 - q) * 0.55, WHITE);
    }
    // แสงจ้าศูนย์กลาง + รังสีเลนส์
    const f = 1 - q;
    glow(g, C.bx, C.hy, C.s * (1.2 + 4 * easeOut(q)), TONE.blinder, f * 0.9, WHITE);
    if (!lowQ) for (let i = 0; i < 12; i++) {
      const ang = i * TAU / 12 + (REDUCED ? 0 : now / 900);
      const Lr = C.s * (1.5 + 3.5 * easeOut(q)) * (i % 2 ? 0.6 : 1);
      line(g, C.bx, C.hy, C.bx + Math.cos(ang) * Lr, C.hy + Math.sin(ang) * Lr * 0.6, C.s * 0.05 * f, TONE.blinder, f * 0.8);
    }
    ring(g, C.bx, C.by, C.s * (0.5 + 4.2 * easeOut(q)), C.s * 0.08, f * 0.8, TONE.blinder);
    if (q < 0.15 && !lowQ) { g.fillStyle = rgba(WHITE, 0.35 * (1 - q / 0.15)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
  }
  g.restore();
}
function locatorFx(g, e, now, p, seed, lowQ) {
  if (!e.at) return;
  const A = bodyAt(e.at.x, e.at.y, 1);
  const sky = A.hy - A.s * 5;
  g.save(); g.globalCompositeOperation = "lighter";
  const T1 = 0.3;
  muzzle(g, A, 0, -1, clamp01(p / 0.3), TONE.locator, lowQ);
  if (p < T1 + 0.1) {
    const q = clamp01(p / T1);
    line(g, A.bx, A.hy - A.s * 0.4, A.bx, A.hy - A.s * 0.4 + (sky - A.hy) * q, A.s * 0.04, TONE.locator, 0.9);
    glow(g, A.bx, A.hy + (sky - A.hy) * q, A.s * 0.3, TONE.locator, 1);
  }
  if (p >= T1) {
    const q = (p - T1) / (1 - T1);
    const f = 1 - q;
    // พลุดาวบนฟ้า
    glow(g, A.bx, sky, A.s * (0.8 + 1.4 * easeOut(q)), TONE.locator, f, WHITE);
    for (let i = 0; i < (lowQ ? 6 : 14); i++) {
      const ang = i * TAU / (lowQ ? 6 : 14), d = A.s * 2.4 * easeOut(q);
      line(g, A.bx, sky, A.bx + Math.cos(ang) * d, sky + Math.sin(ang) * d + A.s * 1.2 * q * q, A.s * 0.03, TONE.locator, f * 0.8);
    }
    // วงพัลส์แผ่ทั้งกระดาน
    for (let k = 0; k < 3; k++) {
      const qq = clamp01(q * 1.3 - k * 0.15);
      if (qq <= 0) continue;
      ring(g, A.bx, A.by, A.s * (1 + 14 * easeOut(qq)), A.s * 0.06, (1 - qq) * 0.55, TONE.locator);
    }
  }
  g.restore();
}
function stanceFx(g, e, p, seed, lowQ, on) {
  if (!e.at) return;
  const A = bodyAt(e.at.x, e.at.y, 1);
  g.save();
  // ฝุ่นฟุ้งจากขาทราย
  for (let i = 0; i < (lowQ ? 4 : 10); i++) {
    const h = hash(seed + i), ang = Math.PI * (0.9 + 1.2 * h), d = A.s * (0.2 + 0.5 * easeOut(p));
    g.fillStyle = rgba("200,180,150", (1 - p) * 0.45);
    g.beginPath(); g.arc(A.bx + Math.cos(ang) * d, A.by + Math.sin(ang) * d * 0.4 - A.s * 0.1 * p, A.s * 0.08 * (1 + p), 0, TAU); g.fill();
  }
  if (on) {
    g.globalCompositeOperation = "lighter";
    // กล้องเล็งวาบ
    const f = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
    glow(g, A.bx + A.s * 0.25, A.hy - A.s * 0.1, A.s * 0.25 * f, TONE.rune, f, WHITE);
    line(g, A.bx + A.s * 0.25 - A.s * 0.45 * f, A.hy - A.s * 0.1, A.bx + A.s * 0.25 + A.s * 0.45 * f, A.hy - A.s * 0.1, A.s * 0.02, WHITE, f);
  }
  g.restore();
}
function loadFx(g, e, now, p, seed, lowQ, craft) {
  if (!e.at) return;
  const A = bodyAt(e.at.x, e.at.y, 1);
  const tone = TONE[e.bullet] || TONE.rune;
  g.save(); g.globalCompositeOperation = "lighter";
  const f = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
  if (craft) {
    glow(g, A.bx, A.hy, A.s * 0.8, "170,60,70", f * 0.6, "255,220,200");
    sparks(g, A.bx, A.hy, A.s, lowQ ? 5 : 10, seed, p, 1, tone, 0.8);
  } else {
    // วงเวทฟ้าตั้งฉากด้านหน้า (แบบคลิปร่ายเวทย์) — ยืดเป็นวงรีหมุน
    const rot = REDUCED ? 0 : now / 700;
    for (let k = 0; k < 3; k++) {
      const r = A.s * (0.45 + k * 0.16) * (0.6 + 0.4 * easeOut(clamp01(p * 2)));
      g.strokeStyle = rgba(TONE.rune, f * (0.9 - k * 0.2)); g.lineWidth = Math.max(1, A.s * 0.02);
      g.beginPath(); g.ellipse(A.bx + A.s * 0.35, A.hy, r * 0.35, r, 0, rot + k, rot + k + TAU * 0.85); g.stroke();
    }
    glow(g, A.bx + A.s * 0.35, A.hy, A.s * 0.3, tone, f, WHITE);
  }
  g.restore();
}


// ---------- กระสุนปุ่ม HUD ชุดใหม่ (Silencer / Concealer / Tornado / Buster) ----------
const HUD_TONE = { chaikaSilencer: TONE.grey, chaikaConcealer: TONE.mist, chaikaTornado: TONE.wind, chaikaBuster: TONE.buster };
// ยิงโค้งจากไจกะไปจุดกลาง (ช่วง 0–T1) · Silencer = นัดเก็บเสียง ไม่มีแสงปากกระบอก มีแค่ควันจาง
function hudShot(g, e, p, T1, lowQ) {
  if (!okT(e.from) || p >= T1 + 0.03) return;
  const A = bodyAt(e.from.x, e.from.y, 1), C = bodyAt(e.at.x, e.at.y, 1);
  const rgb = HUD_TONE[e.kind] || TONE.shot;
  if (e.kind === "chaikaSilencer") {
    const k = clamp01(p / 0.15);
    ring(g, A.bx, A.hy - A.s * 0.3, A.s * (0.15 + 0.4 * easeOut(k)), A.s * 0.02, (1 - k) * 0.6, rgb, 0.6);
  } else muzzle(g, A, 0, -1, clamp01(p / 0.2), rgb, lowQ);
  const [hx, hy] = arcShot(g, A, C, clamp01(p / T1), rgb, A.s * (e.kind === "chaikaBuster" ? 0.06 : 0.035));
  if (e.kind === "chaikaBuster") glow(g, hx, hy, A.s * 0.45, TONE.flame, 0.9, TONE.ember);
}
function silencerFx(g, e, now, p, seed, lowQ) {
  const T1 = 0.3;
  g.save(); g.globalCompositeOperation = "lighter";
  hudShot(g, e, p, T1, lowQ);
  if (p >= T1) {
    const q = (p - T1) / (1 - T1), f = 1 - clamp01((q - 0.7) / 0.3);
    const cx = e.at.x + 0.5, cy = e.at.y + 0.5, R = 4.5, grow = easeOut(clamp01(q / 0.35));
    // ช่องในวงหม่นลง (ทับสี)
    g.globalCompositeOperation = "source-over";
    for (const t of e.tiles || []) {
      const local = clamp01(q * 3 - (Math.abs(t.x - e.at.x) + Math.abs(t.y - e.at.y)) * 0.3);
      if (local <= 0) continue;
      quad(g, t.x, t.y, 0.04, 0.01); g.fillStyle = rgba("36,38,48", 0.38 * local * f); g.fill();
    }
    g.globalCompositeOperation = "lighter";
    // โดมเก็บเสียง: วงซ้อนตามความสูง (ครึ่งทรงกลมแบน) + เส้นเมริเดียน
    const dome = (th, r) => [cx + 0, cy + 0, R * Math.cos(th) * grow * r, R * 0.55 * Math.sin(th) * grow];
    for (let j = 0; j < 6; j++) {
      const [, , r, z] = dome((j / 6) * Math.PI / 2, 1);
      if (r <= 0.05) continue;
      gEllipse(g, cx, cy, r, z, 48);
      g.strokeStyle = rgba(j ? TONE.grey : WHITE, (j ? 0.35 : 0.6) * f); g.lineWidth = j ? 1.5 : 3; g.stroke();
    }
    for (let k = 0, K = lowQ ? 4 : 8; k < K; k++) {
      const an = k * TAU / K;
      g.beginPath();
      for (let j = 0; j <= 10; j++) {
        const [, , r, z] = dome(j / 10 * Math.PI / 2, 1), [x, y] = P(cx + Math.cos(an) * r, cy + Math.sin(an) * r, z);
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = rgba(TONE.grey, 0.25 * f); g.lineWidth = 1.5; g.stroke();
    }
    // คลื่นเสียงขยายแล้วแข็งค้างกลางทาง
    for (let k = 0; k < 4; k++) {
      const u = easeOut(clamp01(q * 2.4 - k * 0.25));
      if (u <= 0) continue;
      gEllipse(g, cx, cy, (k + 1) / 4.5 * R * u, 0.03, 40);
      g.strokeStyle = rgba(u >= 1 ? "200,206,220" : WHITE, (u >= 1 ? 0.45 : 0.8) * f); g.lineWidth = u >= 1 ? 2 : 3; g.stroke();
    }
    // แท่งคลื่นเสียงตรงกลางยุบแบน
    const C = bodyAt(e.at.x, e.at.y, 1), damp = 1 - easeOut(clamp01(q / 0.5));
    for (let i = -3; i <= 3; i++) {
      const h = C.s * (0.15 + 0.6 * damp * (0.5 + 0.5 * Math.abs(Math.sin(i * 1.7 + (REDUCED ? 0 : now / 90)))));
      line(g, C.bx + i * C.s * 0.14, C.hy - h / 2, C.bx + i * C.s * 0.14, C.hy + h / 2, C.s * 0.06, TONE.grey, 0.8 * f);
    }
    if (q < 0.15) glow(g, C.bx, C.hy, C.s * 1.5, TONE.grey, (1 - q / 0.15) * 0.5);
  }
  g.restore();
}
function concealerFx(g, e, now, p, seed, lowQ) {
  const T1 = 0.3;
  g.save(); g.globalCompositeOperation = "lighter";
  hudShot(g, e, p, T1, lowQ);
  if (p >= T1) {
    const q = (p - T1) / (1 - T1), f = 1 - clamp01((q - 0.65) / 0.35);
    const tiles = e.tiles || [], cx = e.at.x + 0.5, cy = e.at.y + 0.5;
    // ช่องระยิบ
    for (const t of tiles) {
      const local = clamp01(q * 3 - (Math.abs(t.x - e.at.x) + Math.abs(t.y - e.at.y)) * 0.35);
      if (local <= 0) continue;
      const sh = REDUCED ? 0.6 : 0.5 + 0.5 * Math.sin(now / 180 + t.x * 1.3 + t.y * 0.7);
      quad(g, t.x, t.y, 0.06, 0.01); g.fillStyle = rgba(TONE.mist, 0.1 * local * f * (0.5 + sh)); g.fill();
    }
    // ม่านหมอกขาวขุ่นแผ่ออก (ทับสี)
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < (lowQ ? 14 : 36); i++) {
      const ang = hash(seed + i * 1.9) * TAU + (REDUCED ? 0 : now / 3000), d = (0.3 + 3.8 * hash(seed + i * 4.3)) * easeOut(clamp01(q / 0.5));
      const [x, y, s] = P(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, 0.35 + 0.4 * hash(seed + i));
      glow(g, x, y - s * 0.3 * q, s * (0.7 + 0.5 * hash(seed + i * 7)), TONE.mist, 0.22 * f * clamp01(q * 4), WHITE);
    }
    g.globalCompositeOperation = "lighter";
    gEllipse(g, cx, cy, 4.5 * easeOut(clamp01(q / 0.4)), 0.05, 48);
    g.strokeStyle = rgba(TONE.mist, 0.5 * f); g.lineWidth = 2; g.stroke();
    // ประกายระยิบ
    for (let i = 0; i < (lowQ ? 8 : 22); i++) {
      const t = tiles.length ? tiles[Math.floor(hash(seed + i * 3.1) * tiles.length)] : e.at;
      const [x, y, s] = P(t.x + 0.2 + 0.6 * hash(seed + i), t.y + 0.2 + 0.6 * hash(seed + i * 2), 0.3 + hash(seed + i * 5) * 1.2);
      const tw = REDUCED ? 0.8 : Math.max(0, Math.sin(now / 110 + i * 2.1));
      star(g, x, y, s * 0.15 * tw, TONE.mist, f * tw * clamp01(q * 3));
    }
    const C = bodyAt(e.at.x, e.at.y, 1);
    if (q < 0.2) glow(g, C.bx, C.hy, C.s * 1.8, TONE.mist, (1 - q / 0.2) * 0.6, WHITE);
  }
  g.restore();
}
function tornadoFx(g, e, now, p, seed, lowQ) {
  const T1 = 0.28;
  g.save(); g.globalCompositeOperation = "lighter";
  hudShot(g, e, p, T1, lowQ);
  if (p >= T1) {
    const q = (p - T1) / (1 - T1), f = 1 - clamp01((q - 0.75) / 0.25), grow = easeOut(clamp01(q / 0.25));
    const cx = e.at.x + 0.5, cy = e.at.y + 0.5, R = 5.4, spin = REDUCED ? q * 4 : now / 140;
    // พื้นลม: แขนเกลียวดูดเข้ากลาง
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      for (let j = 0; j <= 28; j++) {
        const u = j / 28, an = spin + i * TAU / 4 + u * 3.6, r = R * (1 - u) * grow + 0.2;
        const [x, y] = P(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 0.03);
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = rgba(TONE.wind, 0.5 * f); g.lineWidth = 2.5; g.stroke();
    }
    gEllipse(g, cx, cy, R * grow, 0.03, 56); g.strokeStyle = rgba(TONE.wind, 0.35 * f); g.lineWidth = 2; g.stroke();
    // กรวยพายุ: วงซ้อนตามความสูง บานออกด้านบน ส่ายไปมา
    const L = lowQ ? 7 : 14;
    for (let k = 0; k < L; k++) {
      const z = k * 0.38 * grow, r = (0.45 + k * 0.3) * grow;
      const wob = REDUCED ? 0 : Math.sin(now / 260 + k * 0.5) * 0.18 * k / L;
      const a0 = spin * (1.4 - k * 0.04) + k;
      g.beginPath();
      for (let j = 0; j <= 18; j++) {
        const an = a0 + j / 18 * Math.PI * 1.5, [x, y] = P(cx + wob + Math.cos(an) * r, cy + Math.sin(an) * r, z);
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = rgba(k % 3 ? TONE.wind : WHITE, (0.75 - k / L * 0.35) * f); g.lineWidth = 2 + (k % 2); g.stroke();
    }
    // เศษซากหมุนดูดเข้ากลางแล้วลอยขึ้น (ทับสี)
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < (lowQ ? 12 : 30); i++) {
      const h = hash(seed + i * 2.2), u = (hash(seed + i * 5.5) + q * 1.6) % 1;
      const r = R * (0.3 + 0.7 * h) * (1 - u) + 0.3 * u, an = h * TAU + u * 7 + spin;
      const [x, y, s] = P(cx + Math.cos(an) * r, cy + Math.sin(an) * r, u * u * 4);
      const sz = s * (0.04 + 0.05 * hash(seed + i));
      g.fillStyle = rgba(i % 3 ? "130,112,90" : "200,200,190", 0.9 * f);
      g.save(); g.translate(x, y); g.rotate(u * 9 + i); g.fillRect(-sz, -sz * 0.6, sz * 2, sz * 1.2); g.restore();
    }
    g.globalCompositeOperation = "lighter";
    if (q < 0.15) { const C = bodyAt(e.at.x, e.at.y, 1); glow(g, C.bx, C.hy, C.s * 2, TONE.wind, (1 - q / 0.15) * 0.6, WHITE); }
  }
  g.restore();
}
function busterFx(g, e, now, p, seed, lowQ) {
  const T1 = 0.3;
  g.save(); g.globalCompositeOperation = "lighter";
  hudShot(g, e, p, T1, lowQ);
  if (p >= T1) {
    const q = (p - T1) / (1 - T1), C = bodyAt(e.at.x, e.at.y, 1), cx = e.at.x + 0.5, cy = e.at.y + 0.5;
    if (q < 0.1 && !lowQ) { g.fillStyle = rgba("255,230,190", 0.35 * (1 - q / 0.1)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
    // พื้นทั้งวงลุกเป็นไฟ (ไล่จากกลาง)
    const tiles = e.tiles || [];
    const R = (tiles.length ? Math.max(1, ...tiles.map((t) => Math.abs(t.x - e.at.x) + Math.abs(t.y - e.at.y))) : 4) / 4; // วงคลื่นกระแทกตามรัศมีจริง (เดิมวาดเผื่อ 4)
    for (const t of tiles) {
      const local = clamp01(q * 4 - (Math.abs(t.x - e.at.x) + Math.abs(t.y - e.at.y)) * 0.35);
      if (local <= 0) continue;
      quad(g, t.x, t.y, 0.04, 0.01); g.fillStyle = rgba(TONE.flame, 0.32 * local * (1 - q)); g.fill();
    }
    // วงคลื่นกระแทก
    const sw = easeOut(clamp01(q * 1.6));
    gEllipse(g, cx, cy, 0.4 + 4.4 * R * sw, 0.03, 56); g.strokeStyle = rgba(WHITE, 0.9 * (1 - sw)); g.lineWidth = 5 * (1 - sw) + 1; g.stroke();
    gEllipse(g, cx, cy, 0.3 + 3.6 * R * sw, 0.03, 56); g.strokeStyle = rgba(TONE.flame, 0.8 * (1 - sw)); g.lineWidth = 4; g.stroke();
    // ลูกไฟยักษ์ลอยขึ้น
    const rise = C.s * 1.2 * easeOut(q);
    glow(g, C.bx, C.hy - rise, C.s * (1 + 3.4 * easeOut(clamp01(q * 2))), TONE.flame, (1 - q) * 0.95, "255,240,200");
    glow(g, C.bx, C.hy - rise, C.s * (0.6 + 1.4 * q), "255,230,160", Math.max(0, 1 - q * 2), WHITE);
    // เสาไฟบนช่องสุ่ม
    if (tiles.length) for (let i = 0; i < (lowQ ? 6 : 16); i++) {
      const t = tiles[Math.floor(hash(seed + i * 3.3) * tiles.length)];
      const lq = clamp01((q - hash(seed + i) * 0.25) / 0.6);
      if (lq <= 0 || lq >= 1) continue;
      const [x, y, s] = P(t.x + 0.5, t.y + 0.5, 0);
      glow(g, x, y - s * 0.8 * easeOut(lq), s * 0.6 * (1 - lq * 0.5), TONE.flame, (1 - lq) * 0.8, TONE.ember);
    }
    sparks(g, C.bx, C.hy, C.s, lowQ ? 14 : 40, seed + 1, q, 1, TONE.ember, 4);
    // ควันดำลอยขึ้น (ทับสี)
    if (q > 0.3) {
      const qq = (q - 0.3) / 0.7;
      g.globalCompositeOperation = "source-over";
      for (let i = 0; i < (lowQ ? 4 : 10); i++) {
        const ang = hash(seed + i * 6.1) * TAU, d = C.s * (0.4 + 1.8 * hash(seed + i * 2));
        glow(g, C.bx + Math.cos(ang) * d, C.hy - rise - C.s * 1.2 * qq + Math.sin(ang) * d * 0.4, C.s * (0.6 + 0.6 * qq), "50,40,36", 0.35 * (1 - qq), "70,60,55");
      }
    }
  }
  g.restore();
}
// ตามหลังผลลง: e.pts = ตำแหน่งคนที่โดน [{ x, y, size, dodge }]
function hitsFx(g, e, now, p, seed, lowQ) {
  const pts = e.pts || [], f = 1 - p, spin = REDUCED ? p * 4 : now / 120;
  g.save(); g.globalCompositeOperation = "lighter";
  if (e.kind === "chaikaTornadoHit" && okT(e.at)) {
    const cx = e.at.x + 0.5, cy = e.at.y + 0.5;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      for (let j = 0; j <= 20; j++) {
        const u = j / 20, an = spin + i * TAU / 3 + u * 3, r = (0.3 + u * 1.4) * (1 - p * 0.5);
        const [x, y] = P(cx + Math.cos(an) * r, cy + Math.sin(an) * r, 0.05 + u * 0.4);
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = rgba(TONE.wind, 0.6 * f); g.lineWidth = 2.5; g.stroke();
    }
  }
  pts.forEach((t, i) => {
    const B = bodyAt(t.x, t.y, t.size || 1), s = B.s, sd = seed + i * 7;
    if (e.kind === "chaikaSilencerHit") {
      // วงเทาหดเข้าหาตัว = เสียง/ความเสียหายถูกเก็บไว้
      for (let k = 0; k < 3; k++) {
        const u = clamp01(p * 1.4 - k * 0.15);
        ring(g, B.bx, B.hy, s * (0.9 - 0.6 * easeOut(u)), s * 0.03, Math.sin(u * Math.PI) * 0.8, k % 2 ? WHITE : TONE.grey, 0.6);
      }
      glow(g, B.bx, B.hy, s * 0.5, TONE.grey, f * 0.4);
    } else if (e.kind === "chaikaConcealerHit") {
      // ร่างจางหาย: แสงนวล + ประกายลอยขึ้น
      glow(g, B.bx, B.hy, s * (0.6 + 0.3 * p), TONE.mist, f * 0.5, WHITE);
      for (let k = 0; k < (lowQ ? 5 : 12); k++) {
        const x = B.bx + (hash(sd + k) - 0.5) * s * 0.9, y = B.hy + s * 0.4 - s * 1.4 * easeOut(clamp01(p * 1.2 - hash(sd + k * 3) * 0.2));
        star(g, x, y, s * 0.1 * f, TONE.mist, f);
      }
    } else if (e.kind === "chaikaTornadoHit") {
      for (let k = 0; k < 2; k++) {
        g.strokeStyle = rgba(k ? WHITE : TONE.wind, 0.8 * f); g.lineWidth = Math.max(1, s * 0.035);
        g.beginPath(); g.ellipse(B.bx, B.by - s * 0.35 * k, s * (0.5 + 0.12 * k), s * 0.2, 0, spin + k, spin + k + Math.PI * 1.4); g.stroke();
      }
    } else if (e.kind === "chaikaBusterHit") {
      if (t.dodge) { sparks(g, B.bx, B.hy, s, 6, sd, p, 0.6, TONE.shot, 0.6); return; }
      glow(g, B.bx, B.hy, s * (0.5 + 0.8 * easeOut(p)), TONE.flame, f * 0.85, TONE.ember);
      for (let k = 0; k < (lowQ ? 3 : 6); k++) {
        const bx = B.bx + (hash(sd + k) - 0.5) * s * 0.8, up = s * (0.4 + 0.7 * hash(sd + k * 4)) * easeOut(p);
        line(g, bx, B.by - s * 0.1, bx + (hash(sd + k * 8) - 0.5) * s * 0.25, B.by - s * 0.1 - up, s * 0.07 * f, TONE.flame, f * 0.8);
      }
      sparks(g, B.bx, B.hy, s, lowQ ? 6 : 12, sd, p, 1, TONE.ember, 1);
    }
  });
  g.restore();
}

// ---------- เหตุการณ์หลังยิงตีปกติ / โหมดเทพ ----------
// Slugger ใส่เพื่อน: กระสุนหินพุ่งถึง → ระเบิดดัน (ฝุ่นพุ่งไปทางผลัก) ไม่มีแสงแดง/ดาเมจ
function slugAllyFx(g, e, now, p, seed, lowQ) {
  if (!okT(e.to)) return;
  const A = bodyAt(e.at.x, e.at.y, 1), B = bodyAt(e.to.x, e.to.y, e.toSize || 1);
  const dx = B.bx - A.bx, dy = B.hy - A.hy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const a = { A, ux, uy, L }, H = 0.3, s = A.s;
  const head = clamp01(p / H), fade = p < H ? 0 : (p - H) / (1 - H) * 1.4;
  g.save(); g.globalCompositeOperation = "lighter";
  muzzle(g, A, ux, uy, clamp01(p / 0.5), TONE.slugger, lowQ);
  const [hx, hy] = tracer(g, a, head, fade, TONE.slugger, s * 0.1, "255,240,210");
  if (head < 1) { g.fillStyle = rgba(TONE.rock, 1); g.beginPath(); g.arc(hx, hy, s * 0.09, 0, TAU); g.fill(); }
  const q = (p - H) / (1 - H);
  if (q >= 0 && q <= 1) {
    ring(g, B.bx, B.by, B.s * (0.3 + 1.3 * easeOut(q)), B.s * 0.08, (1 - q) * 0.85, TONE.slugger);
    ring(g, B.bx, B.by, B.s * (0.2 + 0.8 * easeOut(q)), B.s * 0.04, (1 - q) * 0.7, WHITE);
    for (let i = 0; i < (lowQ ? 5 : 10); i++) {
      const off = (hash(seed + i * 3) - 0.5) * B.s * 0.9, d = B.s * (0.3 + 1.8 * easeOut(q) * (0.5 + hash(seed + i)));
      const x0 = B.bx + ux * d - uy * off, y0 = B.hy + uy * d + ux * off * 0.5;
      line(g, x0, y0, x0 - ux * B.s * 0.5 * (1 - q), y0 - uy * B.s * 0.5 * (1 - q), B.s * 0.035, i % 2 ? TONE.slugger : "230,215,190", (1 - q) * 0.85);
    }
  }
  g.restore();
}
// Breaker: พื้นตามแนวยิงกลายเป็นน้ำแข็ง (ไล่จากไจกะออกไป)
function breakerIceFx(g, e, now, p, seed, lowQ) {
  const f = 1 - clamp01((p - 0.75) / 0.25);
  g.save(); g.globalCompositeOperation = "lighter";
  (e.tiles || []).forEach((t, i) => {
    if (!okT(t)) return;
    const lp = clamp01(p * 2.5 - Math.hypot(t.x - e.at.x, t.y - e.at.y) * 0.12);
    if (lp <= 0) return;
    quad(g, t.x, t.y, 0.04 + 0.3 * (1 - easeOut(lp)), 0.01);
    g.fillStyle = rgba(TONE.ice, 0.28 * f); g.fill();
    g.strokeStyle = rgba(TONE.iceCore, 0.6 * f); g.lineWidth = 1.5; g.stroke();
    const [x, y, s] = P(t.x + 0.5, t.y + 0.5, 0);
    if (lp < 1) glow(g, x, y, s * 0.6, WHITE, (1 - lp) * 0.5);
    if (!lowQ) for (let j = 0; j < 2; j++) {
      const [qx, qy, qs] = P(t.x + 0.25 + 0.5 * hash(seed + i * 3 + j), t.y + 0.25 + 0.5 * hash(seed + i * 5 + j), 0);
      const h = qs * 0.35 * easeOut(lp) * (0.5 + hash(seed + i + j * 9));
      g.fillStyle = rgba(TONE.iceCore, 0.75 * f);
      g.beginPath(); g.moveTo(qx - qs * 0.04, qy); g.lineTo(qx, qy - h); g.lineTo(qx + qs * 0.04, qy); g.closePath(); g.fill();
    }
  });
  g.restore();
}
// แรงสะท้อนกระสุนเทพเข้าตัวไจกะ: แสงแดงวาบ + ประกาย · Annihilator = สายฟ้า+ไฟ · Meraviglios = วงแสง/ความมืด
function recoilFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.at.x, e.at.y, 1), s = A.s, f = 1 - p;
  const fr = REDUCED ? 0 : Math.floor(now / 70);
  g.save();
  if (e.bullet === "meraviglios") {
    const r = s * 0.7 * Math.sin(clamp01(p / 0.7) * Math.PI);
    if (r > 0) glow(g, A.bx, A.hy, r * 1.5, TONE.voidC, 0.9, "0,0,0");
  }
  g.globalCompositeOperation = "lighter";
  if (p < 0.2 && !lowQ) { g.fillStyle = rgba(TONE.blood, 0.14 * (1 - p / 0.2)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
  if (p < 0.15) glow(g, A.bx, A.hy, s * (0.8 + 1.5 * p / 0.15), TONE.blood, (1 - p / 0.15) * 0.9, "255,200,200");
  ring(g, A.bx, A.by, s * (0.3 + 1.4 * easeOut(p)), s * 0.06, f * 0.8, TONE.blood);
  sparks(g, A.bx, A.hy, s, lowQ ? 8 : 18, seed, p, 1, TONE.blood, 1.3);
  sparks(g, A.bx, A.hy, s, lowQ ? 4 : 8, seed + 4, p, 1, WHITE, 1);
  if (e.bullet === "annihilator") {
    glow(g, A.bx, A.hy, s * (0.6 + 0.8 * p), TONE.flame, f * 0.7, TONE.ember);
    if (p < 0.7) for (let i = 0; i < (lowQ ? 3 : 6); i++) {
      const an = hash(seed + i * 5 + fr * 1.3) * TAU, L = s * (0.6 + 0.8 * hash(seed + i + fr));
      jag(g, A.bx, A.hy, A.bx + Math.cos(an) * L, A.hy + Math.sin(an) * L * 0.7, 5, s * 0.12, seed + i + fr, s * 0.025, TONE.bolt, 1 - p / 0.7);
    }
  } else if (e.bullet === "meraviglios") {
    ring(g, A.bx, A.hy, s * (0.3 + 1.2 * easeOut(p)), s * 0.05, f, TONE.light, 1);
    ring(g, A.bx, A.hy, s * (0.2 + 0.9 * easeOut(p)), s * 0.04, f, TONE.dark, 1);
    star(g, A.bx, A.hy, s * 1.2 * f, TONE.light, f);
  }
  g.restore();
}
// อาวุธสังหารเทพ: วงอักขระทอง-แดงเข้มหมุนบนพื้น + ดาวหกแฉก + เสาแสง + ออร่าหนัก + ประกายแดงลอยขึ้น
function godOnFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.at.x, e.at.y, 1), cx = e.at.x + 0.5, cy = e.at.y + 0.5;
  const f = p < 0.2 ? p / 0.2 : 1 - clamp01((p - 0.7) / 0.3);
  const rot = REDUCED ? 0 : now / 600, gr = easeOut(clamp01(p / 0.3));
  g.save(); g.globalCompositeOperation = "lighter";
  if (p < 0.12 && !lowQ) { g.fillStyle = rgba(TONE.crimson, 0.15 * (1 - p / 0.12)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
  gEllipse(g, cx, cy, 1.5 * gr, 0.02, 48); g.strokeStyle = rgba(TONE.gold, 0.9 * f); g.lineWidth = 3; g.stroke();
  gEllipse(g, cx, cy, 1.15 * gr, 0.02, 48); g.strokeStyle = rgba(TONE.crimson, 0.8 * f); g.lineWidth = 2; g.stroke();
  for (let tri = 0; tri < 2; tri++) {
    g.beginPath();
    for (let k = 0; k <= 3; k++) {
      const an = (tri ? -rot : rot) + tri * Math.PI / 3 + k * TAU / 3, [x, y] = P(cx + Math.cos(an) * 1.1 * gr, cy + Math.sin(an) * 1.1 * gr, 0.02);
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.strokeStyle = rgba(tri ? TONE.crimson : TONE.gold, 0.75 * f); g.lineWidth = 2; g.stroke();
  }
  for (let i = 0, N = lowQ ? 12 : 24; i < N; i++) {
    const an = -rot * 1.5 + i * TAU / N, [x0, y0] = P(cx + Math.cos(an) * 1.22 * gr, cy + Math.sin(an) * 1.22 * gr, 0.02);
    const [x1, y1] = P(cx + Math.cos(an) * (i % 3 ? 1.36 : 1.44) * gr, cy + Math.sin(an) * (i % 3 ? 1.36 : 1.44) * gr, 0.02);
    line(g, x0, y0, x1, y1, 2, TONE.gold, 0.8 * f);
  }
  for (let k = 0; k < 6; k++) glow(g, A.bx, A.by - A.s * k * 0.55 * easeOut(clamp01(p / 0.4)), A.s * (0.7 - k * 0.06), k % 2 ? TONE.crimson : TONE.gold, f * 0.35, "255,230,200");
  glow(g, A.bx, A.hy, A.s * 1.3, TONE.crimson, f * 0.6, TONE.gold);
  for (let i = 0; i < (lowQ ? 8 : 20); i++) {
    const u = (hash(seed + i * 2.3) + p * 1.5) % 1, x = A.bx + (hash(seed + i * 5) - 0.5) * A.s * 1.4, y = A.by - A.s * 2.4 * u;
    g.fillStyle = rgba(i % 2 ? TONE.crimson : TONE.gold, f * (1 - u)); g.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  g.restore();
}
function godOffFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.at.x, e.at.y, 1), f = 1 - p;
  g.save(); g.globalCompositeOperation = "lighter";
  glow(g, A.bx, A.hy, A.s * (1 - 0.5 * p), TONE.crimson, f * 0.5, TONE.gold);
  ring(g, A.bx, A.by, A.s * (0.6 + 1.2 * easeOut(p)), A.s * 0.04, f * 0.7, TONE.gold);
  for (let i = 0; i < (lowQ ? 6 : 14); i++) {
    const x = A.bx + (hash(seed + i * 5) - 0.5) * A.s * 1.4, y = A.hy - A.s * 1.4 * easeOut(p) * (0.4 + hash(seed + i));
    g.fillStyle = rgba(i % 2 ? TONE.crimson : TONE.gold, f); g.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  g.restore();
}
// ดาเมจหน่วง (Silencer) ปล่อย: วงเทายุบเข้าตัว (0–0.45) → ระเบิด
function delayBurstFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.at.x, e.at.y, e.size || 1), s = A.s, T1 = 0.45;
  g.save(); g.globalCompositeOperation = "lighter";
  if (p < T1) {
    const q = p / T1;
    for (let k = 0; k < 3; k++) ring(g, A.bx, A.hy, s * (0.25 + 1.6 * (1 - easeOut(clamp01(q * 1.2 - k * 0.12)))), s * 0.04, 0.4 + 0.5 * q, k % 2 ? TONE.grey : WHITE, 0.7);
    glow(g, A.bx, A.hy, s * 0.35 * q, TONE.grey, q);
  } else {
    const q = (p - T1) / (1 - T1);
    glow(g, A.bx, A.hy, s * (0.4 + 1.4 * easeOut(q)), "255,110,110", (1 - q) * 0.85, WHITE);
    ring(g, A.bx, A.by, s * (0.3 + 1.3 * easeOut(q)), s * 0.06, (1 - q) * 0.85, TONE.grey);
    sparks(g, A.bx, A.hy, s, lowQ ? 8 : 18, seed, q, 1, WHITE, 1.4);
  }
  g.restore();
}

const EV_DRAW = {
  chaikaSilencer: silencerFx, chaikaConcealer: concealerFx, chaikaTornado: tornadoFx, chaikaBuster: busterFx,
  chaikaSilencerHit: hitsFx, chaikaConcealerHit: hitsFx, chaikaTornadoHit: hitsFx, chaikaBusterHit: hitsFx,
  chaikaSlugAlly: slugAllyFx, chaikaBreakerIce: breakerIceFx, chaikaRecoil: recoilFx, chaikaGodOn: godOnFx, chaikaGodOff: godOffFx, chaikaDelayBurst: delayBurstFx,
};
export function chaikaFx(g, e, now, lowQ) {
  const dur = e.dur || CHAIKA_FX_DUR[e.kind];
  const p = (now - e.t0) / dur;
  if (p < 0 || p > 1) return;
  const seed = ((e.t0 | 0) % 977) / 97;
  if (e.kind in CHAIKA_MS) shotFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "chaikaBlinder") blinderFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "chaikaLocator") locatorFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "chaikaStanceOn" || e.kind === "chaikaStanceOff") stanceFx(g, e, p, seed, lowQ, e.kind === "chaikaStanceOn");
  else if (e.kind === "chaikaLoad" || e.kind === "chaikaCraft") loadFx(g, e, now, p, seed, lowQ, e.kind === "chaikaCraft");
  else if (EV_DRAW[e.kind] && okT(e.at)) EV_DRAW[e.kind](g, e, now, p, seed, lowQ);
}

// เหตุการณ์ socket "chaikaFx" → { fx: [...], sfx: [[ชื่อ, ms]], shake: [ms] } · fx ที่มี delay (ms) = ผู้เรียกเลื่อนเอง
//  เสียงเฉพาะจังหวะที่ไม่มีคลิป (กฎผู้ใช้ 2026-11-03): ตั้งปืน/บรรจุ/โหมดเทพครั้งที่ server ไม่คิวคลิป (ev.clip = false) · สร้างกระสุน · ปลดขาทราย ·
//   Slugger ใส่เพื่อน (ไม่มีคลิป) · กระสุนปุ่ม HUD: เสียงยิง+ปะทะช่วงฉากบนกระดานหลังคลิป shoot (HUD_SFX — ผู้ใช้ 2026-12-04) · หลังคลิป (น้ำแข็ง/แรงสะท้อน/ดาเมจหน่วง) = ไม่มีเสียง (ไม่มีไฟล์เสียงเฉพาะ)
//  ctx.posOf(id) → { x, y, size } | null — ตำแหน่งคนที่โดน (hits เป็น id)
function okT(t) { return !!t && Number.isFinite(t.x) && Number.isFinite(t.y); }
const EV_KIND = {
  blinder: "chaikaBlinder", locator: "chaikaLocator", stanceOn: "chaikaStanceOn", stanceOff: "chaikaStanceOff", load: "chaikaLoad", craft: "chaikaCraft",
  silencer: "chaikaSilencer", concealer: "chaikaConcealer", tornado: "chaikaTornado", buster: "chaikaBuster",
  silencerHit: "chaikaSilencerHit", concealerHit: "chaikaConcealerHit", tornadoHit: "chaikaTornadoHit", busterHit: "chaikaBusterHit",
  slugAlly: "chaikaSlugAlly", breakerIce: "chaikaBreakerIce", recoil: "chaikaRecoil", godOn: "chaikaGodOn", godOff: "chaikaGodOff", delayBurst: "chaikaDelayBurst",
};
const HUD_SFX = { chaikaBlinder: "elem_glare", chaikaLocator: "elem_spread", chaikaSilencer: "elem_fog", chaikaConcealer: "elem_fog", chaikaTornado: "elem_swirl", chaikaBuster: "elem_bomb_fire" };
const HUD_HIT_P = { chaikaBlinder: 0.32, chaikaLocator: 0.3, chaikaSilencer: 0.3, chaikaConcealer: 0.3, chaikaTornado: 0.28, chaikaBuster: 0.3 }; // = T1 ในฟังก์ชันวาดแต่ละแบบ
const HIT_KINDS = new Set(["chaikaSilencerHit", "chaikaConcealerHit", "chaikaTornadoHit", "chaikaBusterHit"]);
const EV_SHAKE = { chaikaBlinder: [700], chaikaLocator: [720], chaikaBuster: [570, 760], chaikaTornado: [620], chaikaSlugAlly: [330], chaikaDelayBurst: [500], chaikaGodOn: [100] };
export function chaikaEventFx(ev, ctx = {}) {
  const out = { fx: [], sfx: [], shake: [] };
  const kind = ev && EV_KIND[ev.kind];
  if (!kind || !okT(ev.at)) return out;
  const posOf = (h) => {
    if (h && typeof h === "object" && okT(h.at)) return { x: h.at.x, y: h.at.y, size: 1 };
    const id = h && typeof h === "object" ? h.id : h;
    const q = id != null && ctx.posOf ? ctx.posOf(id) : null;
    return okT(q) ? { x: q.x, y: q.y, size: q.size || 1 } : null;
  };
  const fx = { kind, x: ev.at.x, y: ev.at.y, at: { x: ev.at.x, y: ev.at.y }, from: okT(ev.from) ? { ...ev.from } : null, tiles: Array.isArray(ev.tiles) ? ev.tiles : null, bullet: ev.bullet || null };
  if (HIT_KINDS.has(kind)) {
    fx.pts = (Array.isArray(ev.hits) ? ev.hits : []).map((h) => { const q = posOf(h); return q ? { ...q, dodge: !!(h && h.dodge) } : null; }).filter(Boolean);
    if (!fx.pts.length && kind !== "chaikaTornadoHit") return out;
  }
  if (kind === "chaikaSlugAlly") {
    if (!okT(ev.to)) return out;
    fx.to = { x: ev.to.x, y: ev.to.y };
    fx.toSize = (posOf(ev.target) || {}).size || 1;
  }
  if (kind === "chaikaDelayBurst") fx.size = (posOf(ev.id) || {}).size || 1;
  out.fx.push(fx);
  // ตัวเลขดาเมจหน่วง: useStateDiffFx ขึ้นให้จากเลือด/เกราะที่ลดอยู่แล้ว (กันขึ้นซ้ำ)
  out.shake.push(...(EV_SHAKE[kind] || []));
  if (kind === "chaikaRecoil" && (ev.bullet === "annihilator" || ev.bullet === "meraviglios")) out.shake.push(0);
  // กระสุนปุ่ม HUD: ฉากบนกระดานมาหลังคลิป shoot จบ → เสียงปล่อยกระสุน + เสียงปะทะตอนกระสุนถึง (ผู้ใช้ 2026-12-04: ยิงแล้วไม่มีเสียง)
  //  ถ้าคลิป hit ตัดเข้ามา ตัวกันเสียงซ้อนคลิป (audio.js) ตัดเสียงเอง
  if (HUD_SFX[kind]) { out.sfx.push(["chaika_shot", 0]); out.sfx.push([HUD_SFX[kind], Math.round(CHAIKA_FX_DUR[kind] * HUD_HIT_P[kind])]); }
  if (!ev.clip) {
    if (kind === "chaikaStanceOn") out.sfx.push(["chaika_bipod", 0]);
    else if (kind === "chaikaStanceOff") out.sfx.push(["chaika_bipod_off", 0]);
    else if (kind === "chaikaLoad") out.sfx.push(["chaika_load", 0]);
    else if (kind === "chaikaCraft") out.sfx.push(["chaika_craft", 0]);
    else if (kind === "chaikaSlugAlly") out.sfx.push(["chaika_shot", 0]);
    else if (kind === "chaikaGodOn") out.sfx.push(["chaika_load", 0]);
  }
  return out;
}
