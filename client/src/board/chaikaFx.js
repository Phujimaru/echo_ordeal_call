// เอฟเฟกต์บนกระดานของไจกะ ทราบัน (characters/chaika.js · GRID_PLAN §7.48)
//  สไนเปอร์ต่อต้านอากาศยาน + กระสุนเวทย์: ทุกนัด = แสงปากกระบอก + วงคลื่นกระแทก + แนวกระสุนพุ่งเร็วทิ้งรอย + ระเบิดที่เป้าตามธาตุ
//  ท่าตีปกติ (ฮุค attackStyle):
//   chaikaShot       นัดธรรมดา: รอยขาวทอง เส้นบาง ประกายที่เป้า
//   chaikaRipper     🌑 มืด: เกลียววงม่วงดำ + รอยฉีกมิติ (กรงเล็บไขว้) + เศษผลึกมืด
//   chaikaBoiler     🔥💧 เกลียวคู่ไฟ/น้ำบิดเข้าหากัน → ระเบิดไอน้ำ วงไฟ ละอองน้ำ
//   chaikaSlugger    🪨 กระสุนหินหนัก: รอยหนา เศษหินตามทาง → คลื่นกระแทกพื้น เศษหินกระจาย
//   chaikaCommander  🌪️ ลมกว้าง 3 แถว: เส้นลมโค้งเต็มกรอบ + เกลียวลมที่ปลาย
//   chaikaIntruder   ☠️ พิษ: รอยเขียวหยดย้อย + ประกายไฟฟ้า → หมอกพิษ + ฟองพิษ
//  เหตุการณ์จาก server (socket "chaikaFx" → useCharSocketFx):
//   chaikaBlinder    กระสุนแสงโค้งไปจุดศูนย์กลาง → แสงจ้าขยายเต็มวงข้าวหลามตัด (tiles) + รังสีเลนส์
//   chaikaLocator    ยิงขึ้นฟ้า → พลุดาวสว่างบนฟ้า + วงพัลส์แผ่ทั้งกระดาน
//   chaikaStanceOn   ตั้งขาทราย ฝุ่นฟุ้ง + กล้องเล็งวาบ · chaikaStanceOff ฝุ่นเบาๆ
//   chaikaLoad       วงเวทฟ้า (แบบคลิปร่ายเวทย์) รอบตัว + ประกายสีของกระสุน · chaikaCraft  แสงเรืองโลงศพ
//  ค้างบนตัว (chaikaAura): ตั้งปืนอยู่ = เส้นเล็งเลเซอร์บาง ๆ + ขาทราย · บรรจุกระสุนอยู่ = แสงสีกระสุนวนที่ปลายลำกล้อง
import { P } from "./boardGeo";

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
};
const WHITE = "255,255,255";

export const CHAIKA_MS = { chaikaShot: 900, chaikaRipper: 1500, chaikaBoiler: 1600, chaikaSlugger: 1500, chaikaCommander: 1600, chaikaIntruder: 1500 };
export const CHAIKA_HIT_P = { chaikaShot: 0.3, chaikaRipper: 0.34, chaikaBoiler: 0.36, chaikaSlugger: 0.32, chaikaCommander: 0.34, chaikaIntruder: 0.34 };
export const CHAIKA_FX_DUR = {
  ...CHAIKA_MS, chaikaBlinder: 2200, chaikaLocator: 2400, chaikaStanceOn: 900, chaikaStanceOff: 600, chaikaLoad: 1200, chaikaCraft: 1000,
};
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
// ปลายทางของนัด: เป้า หรือช่องที่ไกลที่สุดในแนว/กรอบ (ตั้งปืน 7×1 · Commander) → { A, B, ux, uy, L }
function aimOf(e) {
  const A = bodyAt(e.x, e.y, e.size || 1);
  let tx = e.to.x, ty = e.to.y, tn = e.toSize || 1;
  if (Array.isArray(e.lane) && e.lane.length) {
    let best = null, bd = -1;
    for (const t of e.lane) { const d = Math.abs(t.x - e.x) + Math.abs(t.y - e.y); if (d > bd) { bd = d; best = t; } }
    if (best) { tx = best.x; ty = best.y; tn = 1; }
  }
  const B = bodyAt(tx, ty, tn);
  const H = bodyAt(e.to.x, e.to.y, e.toSize || 1);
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
  }
}

// ---------- ท่าตีปกติ ----------
function shotFx(g, e, now, p, seed, lowQ) {
  if (!e.to) return;
  const a = aimOf(e);
  const H = CHAIKA_HIT_P[e.kind] || 0.33;
  const head = clamp01(p / H);
  const fade = p < H ? 0 : (p - H) / (1 - H) * 1.4;
  const kind = e.kind;
  const main = kind === "chaikaRipper" ? TONE.ripper : kind === "chaikaBoiler" ? TONE.fire : kind === "chaikaSlugger" ? TONE.slugger
    : kind === "chaikaCommander" ? TONE.commander : kind === "chaikaIntruder" ? TONE.intruder : TONE.shot;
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
  }
  // ระเบิดที่เป้าหลัก (+ ทุกคนในแนว/กรอบ = วงเล็กตามช่อง)
  const q = (p - H) / (1 - H);
  impact(g, kind, a.H, q, seed, lowQ, e.dodge);
  if (Array.isArray(e.lane) && q >= 0 && q <= 1 && kind !== "chaikaShot") {
    for (const t of e.lane) { const T = bodyAt(t.x, t.y, 1); glow(g, T.bx, T.by, T.s * 0.35, main, (1 - q) * 0.25); }
  }
  // แสงวาบทั้งจอเล็กน้อยตอนยิง (สไนเปอร์)
  if (p < 0.08 && !lowQ) { g.fillStyle = rgba(main, 0.06 * (1 - p / 0.08)); g.fillRect(-1e4, -1e4, 2e4, 2e4); }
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
}

// เหตุการณ์ socket "chaikaFx" → { fx: [...], sfx: [[ชื่อ, ms]], shake: [ms] }
//  เสียงเฉพาะจังหวะที่ไม่มีคลิป (กฎผู้ใช้ 2026-11-03): ตั้งปืน/บรรจุครั้งที่ server ไม่คิวคลิป (ev.clip = false) · สร้างกระสุน · ปลดขาทราย
//  Blinder/Locator มีคลิป shoot ก่อน = ไม่มีเสียง
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const EV_KIND = { blinder: "chaikaBlinder", locator: "chaikaLocator", stanceOn: "chaikaStanceOn", stanceOff: "chaikaStanceOff", load: "chaikaLoad", craft: "chaikaCraft" };
export function chaikaEventFx(ev) {
  const out = { fx: [], sfx: [], shake: [] };
  const kind = ev && EV_KIND[ev.kind];
  if (!kind || !okT(ev.at)) return out;
  out.fx.push({ kind, x: ev.at.x, y: ev.at.y, at: { x: ev.at.x, y: ev.at.y }, from: okT(ev.from) ? { ...ev.from } : null, tiles: Array.isArray(ev.tiles) ? ev.tiles : null, bullet: ev.bullet || null });
  if (kind === "chaikaBlinder") out.shake.push(700);
  if (kind === "chaikaLocator") out.shake.push(720);
  if (!ev.clip) {
    if (kind === "chaikaStanceOn") out.sfx.push(["chaika_bipod", 0]);
    else if (kind === "chaikaStanceOff") out.sfx.push(["chaika_bipod_off", 0]);
    else if (kind === "chaikaLoad") out.sfx.push(["chaika_load", 0]);
    else if (kind === "chaikaCraft") out.sfx.push(["chaika_craft", 0]);
  }
  return out;
}
