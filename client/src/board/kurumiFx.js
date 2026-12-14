// ============================================================
//  โทคิซากิ คุรุมิ — เอฟเฟกต์บนกระดาน (characters/tokisaki_kurumi.js · GRID_PLAN §7.50)
//  โทนดำ-แดงเป็นหลัก (ผู้ใช้ 2026-12-14) · ทองเหลืองหม่นเป็นเส้นหน้าปัดบางๆ
//
//  ตีปกติ (state.attack byStyle "kurumiShot"): ปากกระบอกเป็นหน้าปัดนาฬิกาแดงหมุน → กระสุนแกนดำเรืองแดงพุ่ง → ปะทะ = วงหน้าปัด 12 ขีดขยาย + เข็มหมุน + เศษเงาดำ
//  socket "kurumiFx" (useCharSocketFx):
//   fire { id, bullet, n, to[], at } → kurumiFire: นัดซาฟคิเอลไปทุกเป้า + เลขโรมันของนัดลอยที่เป้า · ตัวเอง = หน้าปัดล้อมตัว
//   het { owner, clones[{ id, at }] } → kurumiHet: เงาอดีตก่อตัวขึ้นจากหน้าปัดบนพื้น
//   yud { target, at } → kurumiYud: เสาเงาดำ + วงหน้าปัดแดงดึงคนกลับจากความตาย
// ============================================================
import { P } from "./boardGeo";

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rgba = (rgb, a) => `rgba(${rgb},${clamp01(a)})`;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeIn = (t) => t * t;
const hash = (a) => { const v = Math.sin(a * 127.1) * 43758.5453; return v - Math.floor(v); };

const RED = "214,18,48", BLOOD = "120,0,18", DEEP = "40,0,8", INK = "8,2,4", BRASS = "196,170,104", PALE = "255,214,210";

export const KURUMI_MS = { kurumiShot: 1000 };
export const KURUMI_HIT_P = { kurumiShot: 0.36 };
export const KURUMI_FX_DUR = { ...KURUMI_MS, kurumiFire: 1700, kurumiHet: 1700, kurumiYud: 2000, kurumiTrail: 1800 };
export const isKurumiFx = (kind) => typeof kind === "string" && kind in KURUMI_FX_DUR;

function bodyAt(x, y, n = 1) {
  n = Math.max(1, n | 0);
  const K = 1 + (n - 1) * 0.6, [bx, by, s] = P(x + n / 2, y + n / 2);
  return { bx, by, s, hy: by - s * 0.5 * K, K };
}
function glow(g, x, y, r, rgb, a, core = PALE) {
  if (a <= 0 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(core, a));
  gr.addColorStop(0.35, rgba(rgb, a * 0.8));
  gr.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
// หน้าปัดนาฬิกาแบน (มุมมองกระดาน): วง + 12 ขีด + เข็ม · flat = อัตราส่วนแกนตั้ง
function dial(g, x, y, r, a, { flat = 0.5, rot = 0, hand = 0, w = 1.5, rgb = RED, ticks = true, numeral = false } = {}) {
  if (a <= 0 || r <= 2) return;
  g.save();
  g.translate(x, y);
  g.scale(1, flat);
  g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, w);
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  g.strokeStyle = rgba(BRASS, a * 0.55); g.lineWidth = Math.max(1, w * 0.6);
  g.beginPath(); g.arc(0, 0, r * 0.86, 0, TAU); g.stroke();
  if (ticks) {
    for (let i = 0; i < 12; i++) {
      const ang = rot + (i / 12) * TAU;
      const big = i % 3 === 0;
      g.strokeStyle = rgba(big ? PALE : rgb, a * (big ? 0.95 : 0.75)); g.lineWidth = Math.max(1, w * (big ? 1.3 : 0.8));
      g.beginPath(); g.moveTo(Math.cos(ang) * r * 0.86, Math.sin(ang) * r * 0.86); g.lineTo(Math.cos(ang) * r * (big ? 0.66 : 0.74), Math.sin(ang) * r * (big ? 0.66 : 0.74)); g.stroke();
    }
  }
  if (numeral) {
    const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    g.fillStyle = rgba(PALE, a * 0.85);
    g.font = `700 ${Math.max(7, r * 0.16)}px Cinzel, Georgia, serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const ang = rot + (i / 12) * TAU - Math.PI / 2;
      g.fillText(ROMAN[i], Math.cos(ang) * r * 1.13, Math.sin(ang) * r * 1.13);
    }
  }
  // เข็ม (แดงเลือดนก) — ยาว/สั้น
  g.lineCap = "round";
  g.strokeStyle = rgba(RED, a); g.lineWidth = Math.max(1.5, w * 1.6);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(hand) * r * 0.78, Math.sin(hand) * r * 0.78); g.stroke();
  g.strokeStyle = rgba(INK, a); g.lineWidth = Math.max(1.5, w * 2);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(hand * 0.083 + 1.1) * r * 0.5, Math.sin(hand * 0.083 + 1.1) * r * 0.5); g.stroke();
  g.fillStyle = rgba(PALE, a); g.beginPath(); g.arc(0, 0, Math.max(1.5, r * 0.06), 0, TAU); g.fill();
  g.restore();
}
// เศษเงาดำ/แดงกระจาย
function shards(g, x, y, s, k, seed, q, a) {
  for (let i = 0; i < k; i++) {
    const h = hash(seed + i * 3.1), h2 = hash(seed + i * 7.7);
    const ang = h * TAU, d = s * (0.15 + 0.9 * easeOut(q) * (0.35 + h2));
    const px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.55 - s * 0.25 * q * h2;
    const L = s * 0.08 * (1 - q * 0.7);
    g.strokeStyle = rgba(i % 3 === 0 ? RED : INK, a * (1 - q)); g.lineWidth = Math.max(1, s * 0.02);
    g.beginPath(); g.moveTo(px, py); g.lineTo(px - Math.cos(ang) * L, py - Math.sin(ang) * L * 0.55); g.stroke();
  }
}
// กระสุน: แกนดำ ขอบเรืองแดง หางควันดำ
function bullet(g, ax, ay, bx, by, t, s, a, lowQ) {
  const hx = ax + (bx - ax) * t, hy = ay + (by - ay) * t;
  const tailT = Math.max(0, t - 0.28);
  const tx = ax + (bx - ax) * tailT, ty = ay + (by - ay) * tailT;
  const grad = g.createLinearGradient(tx, ty, hx, hy);
  grad.addColorStop(0, rgba(INK, 0));
  grad.addColorStop(0.6, rgba(BLOOD, a * 0.6));
  grad.addColorStop(1, rgba(RED, a));
  g.strokeStyle = grad; g.lineCap = "round"; g.lineWidth = Math.max(2, s * 0.09);
  g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
  g.strokeStyle = rgba(INK, a); g.lineWidth = Math.max(1, s * 0.035);
  g.beginPath(); g.moveTo(tx + (hx - tx) * 0.5, ty + (hy - ty) * 0.5); g.lineTo(hx, hy); g.stroke();
  if (!lowQ) glow(g, hx, hy, s * 0.22, RED, a * 0.9);
  g.fillStyle = rgba(INK, a); g.beginPath(); g.arc(hx, hy, Math.max(2, s * 0.045), 0, TAU); g.fill();
}
// ปะทะ: วงหน้าปัดขยาย + คลื่นแดง + เศษ
function impact(g, x, y, s, q, seed, lowQ, dodge, numeral) {
  const a = 1 - q;
  if (!lowQ) glow(g, x, y, s * (0.3 + 0.5 * easeOut(q)), dodge ? BRASS : RED, a * 0.55, dodge ? PALE : "255,120,120");
  dial(g, x, y, s * (0.25 + 0.55 * easeOut(q)), a, { rot: q * 2.2, hand: -Math.PI / 2 - q * TAU * 1.5, w: Math.max(1, s * 0.025), rgb: dodge ? BRASS : RED });
  if (!dodge) shards(g, x, y, s * 0.9, lowQ ? 6 : 14, seed, q, 1);
  if (numeral) {
    const k = easeOut(clamp01(q * 1.6));
    g.save();
    g.font = `700 ${Math.round(s * (0.32 + 0.08 * k))}px Cinzel, Georgia, serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = Math.max(2, s * 0.04); g.strokeStyle = rgba(INK, a);
    g.strokeText(numeral, x, y - s * (0.55 + 0.25 * k));
    g.fillStyle = rgba(RED, a);
    g.fillText(numeral, x, y - s * (0.55 + 0.25 * k));
    g.restore();
  }
}

// ---------- กระสุน (ตีปกติ + นัดซาฟคิเอล) — ผู้ใช้ 2026-12-14: แบบเดิมไม่ผ่าน ----------
//  ตามคุรุมิในเรื่อง: หน้าปัดซาฟคิเอลโผล่ข้างหลัง → เลขของนัดสว่าง เงาแดงไหลจากเลขเข้าปากกระบอก → ยิง:
//  ไฟปากกระบอก (ดาวแฉกแดง-ขาว + วงระเบิด + ควันดำ) → กระสุนแกนดำ เกลียวแดงพันสองเส้น หางเงา → ปะทะ: เงาดำแตกกระจาย + วงหน้าปัด + รอยร้าวแดง + เลขโรมันลอยขึ้น
//  ยิงใส่ตัวเอง (Aleph/Hei/Dalet/Het/Tet ฯลฯ — ท่าประจำตัว): จ่อขมับ ไฟปากกระบอกข้างหัว + วงคลื่นแดงรอบตัว + เลขเหนือหัว
const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const NUM_ANGLE = (n) => { const i = ROMAN.indexOf(n); return i < 0 ? -Math.PI / 2 : (i / 12) * TAU - Math.PI / 2; };
function star(g, x, y, r, rot, a, rgb = RED) {
  if (a <= 0 || r <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = rgba(rgb, a);
  g.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.18 : r; const an = (i / 8) * TAU; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * 0.7); }
  g.closePath(); g.fill();
  g.fillStyle = rgba(PALE, a);
  g.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.08 : r * 0.45; const an = (i / 8) * TAU; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * 0.7); }
  g.closePath(); g.fill();
  g.restore();
}
function smoke(g, x, y, s, q, seed, a) {
  for (let i = 0; i < 6; i++) {
    const h = hash(seed + i * 5.3), h2 = hash(seed + i * 9.1);
    const px = x + (h - 0.5) * s * 0.5 * (0.4 + q), py = y - s * 0.35 * q * (0.5 + h2);
    const r = s * (0.08 + 0.14 * q) * (0.7 + h2 * 0.6);
    const gr = g.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, rgba(INK, a * (1 - q) * 0.75)); gr.addColorStop(1, rgba(INK, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill();
  }
}
// หน้าปัดเรียกข้างหลังผู้ยิง (ตั้งตรง) · numeral = เลขที่สว่าง
function summonDial(g, A, q, a, numeral, lowQ) {
  if (a <= 0) return;
  const r = A.s * (0.55 + 0.12 * easeOut(q));
  const cx = A.bx, cy = A.hy - A.s * 0.15;
  dial(g, cx, cy, r, a * 0.85, { flat: 1, rot: 0, hand: NUM_ANGLE(numeral) + q * 0.4, w: Math.max(1, A.s * 0.022), numeral: !lowQ });
  if (numeral) {
    const an = NUM_ANGLE(numeral);
    const nx = cx + Math.cos(an) * r * 1.13, ny = cy + Math.sin(an) * r * 1.13;
    glow(g, nx, ny, A.s * 0.22, RED, a);
  }
}
// เงาแดงไหลจากเลขเข้าปากกระบอก
function siphon(g, from, to, q, a, s) {
  for (let i = 0; i < 5; i++) {
    const t = clamp01(q * 1.4 - i * 0.12);
    if (t <= 0 || t >= 1) continue;
    const x = from[0] + (to[0] - from[0]) * t + Math.sin(t * 9 + i) * s * 0.05;
    const y = from[1] + (to[1] - from[1]) * t + Math.cos(t * 7 + i) * s * 0.05;
    glow(g, x, y, s * 0.07, RED, a * (1 - t * 0.5), "255,150,160");
  }
}
// กระสุน + เกลียวแดง + หางเงา
function bulletPath(g, ax, ay, bx, by, t, s, a, lowQ, seed) {
  const hx = ax + (bx - ax) * t, hy = ay + (by - ay) * t;
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const t0 = Math.max(0, t - 0.45);
  // หางเงาดำ
  const grad = g.createLinearGradient(ax + dx * t0, ay + dy * t0, hx, hy);
  grad.addColorStop(0, rgba(INK, 0)); grad.addColorStop(1, rgba(INK, a * 0.8));
  g.strokeStyle = grad; g.lineCap = "round"; g.lineWidth = Math.max(3, s * 0.11);
  g.beginPath(); g.moveTo(ax + dx * t0, ay + dy * t0); g.lineTo(hx, hy); g.stroke();
  // เกลียวแดงสองเส้น
  if (!lowQ) for (const ph of [0, Math.PI]) {
    g.strokeStyle = rgba(RED, a * 0.95); g.lineWidth = Math.max(1.5, s * 0.03);
    g.beginPath();
    for (let k = 0; k <= 16; k++) {
      const tt = t0 + (t - t0) * (k / 16);
      const amp = s * 0.09 * (k / 16);
      const w = Math.sin(tt * L / (s * 0.18) + ph + seed) * amp;
      const x = ax + dx * tt + nx * w, y = ay + dy * tt + ny * w;
      if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  glow(g, hx, hy, s * 0.26, RED, a, "255,200,205");
  g.fillStyle = rgba(INK, a); g.beginPath(); g.arc(hx, hy, Math.max(2.5, s * 0.055), 0, TAU); g.fill();
  g.strokeStyle = rgba(RED, a); g.lineWidth = Math.max(1, s * 0.015); g.stroke();
}
// ปะทะ: เงาแตก + วงหน้าปัดพื้น + รอยร้าวแดง + เลขลอย
function burst(g, B, q, seed, lowQ, dodge, numeral) {
  const a = 1 - q;
  if (!lowQ) glow(g, B.bx, B.hy, B.s * (0.35 + 0.55 * easeOut(q)), dodge ? BRASS : BLOOD, a * 0.8, dodge ? PALE : "255,90,110");
  star(g, B.bx, B.hy, B.s * 0.55 * (1 - q * 0.6), seed, q < 0.35 ? 1 - q / 0.35 : 0);
  dial(g, B.bx, B.by, B.s * (0.3 + 0.6 * easeOut(q)), a, { flat: 0.42, rot: q * 2, hand: -Math.PI / 2 - q * TAU * 2, w: Math.max(1, B.s * 0.03), rgb: dodge ? BRASS : RED });
  if (!dodge) {
    // รอยร้าวแดงแตกออกจากจุดปะทะ
    for (let i = 0; i < (lowQ ? 4 : 7); i++) {
      const an = hash(seed + i * 2.7) * TAU, len = B.s * (0.3 + 0.5 * hash(seed + i * 4.1)) * easeOut(Math.min(1, q * 3));
      g.strokeStyle = rgba(i % 2 ? RED : PALE, a); g.lineWidth = Math.max(1, B.s * 0.02);
      g.beginPath(); g.moveTo(B.bx, B.hy);
      g.lineTo(B.bx + Math.cos(an) * len * 0.5 + Math.sin(i) * B.s * 0.05, B.hy + Math.sin(an) * len * 0.35);
      g.lineTo(B.bx + Math.cos(an) * len, B.hy + Math.sin(an) * len * 0.6);
      g.stroke();
    }
    shards(g, B.bx, B.hy, B.s * 1.1, lowQ ? 6 : 16, seed, q, 1);
  }
  if (numeral) {
    const k = easeOut(clamp01(q * 1.5));
    g.save();
    g.font = `700 ${Math.round(B.s * (0.38 + 0.1 * k))}px Cinzel, Georgia, serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = Math.max(3, B.s * 0.05); g.strokeStyle = rgba(INK, a);
    g.strokeText(numeral, B.bx, B.hy - B.s * (0.7 + 0.3 * k));
    g.fillStyle = rgba(RED, a);
    g.fillText(numeral, B.bx, B.hy - B.s * (0.7 + 0.3 * k));
    g.restore();
  }
}
// นัดเดียว (ตีปกติ / ซาฟคิเอลหนึ่งเป้า) · CH = สัดส่วนเรียกหน้าปัด · FI = จังหวะยิง · HI = ปะทะ
function oneShot(g, e, p, seed, lowQ, { numeral = null, CH = 0.18, HI = 0.42, dialOn = true } = {}) {
  const A = bodyAt(e.x, e.y, e.size || 1), B = bodyAt(e.to.x, e.to.y, e.toSize || 1);
  const self = Math.abs(A.bx - B.bx) < 1 && Math.abs(A.by - B.by) < 1;
  const dir = Math.sign(B.bx - A.bx) || 1;
  const M = self ? [A.bx + A.s * 0.18, A.hy - A.s * 0.42] : [A.bx + dir * A.s * 0.28, A.hy - A.s * 0.05]; // ปากกระบอก (จ่อขมับเมื่อยิงตัวเอง)
  if (dialOn) {
    const dq = clamp01(p / CH);
    const da = p < HI ? Math.min(1, dq * 1.4) : 1 - clamp01((p - HI) / 0.25);
    summonDial(g, A, dq, da, numeral, lowQ);
    if (numeral && p < CH + 0.05) {
      const r = A.s * 0.6, an = NUM_ANGLE(numeral);
      siphon(g, [A.bx + Math.cos(an) * r * 1.13, A.hy - A.s * 0.15 + Math.sin(an) * r * 1.13], M, dq, 1, A.s);
    }
  }
  // ไฟปากกระบอก + ควัน
  const fq = clamp01((p - CH) / 0.12);
  if (p >= CH && fq < 1) { star(g, M[0], M[1], A.s * 0.45 * (1 - fq * 0.5), seed, 1 - fq); if (!lowQ) glow(g, M[0], M[1], A.s * 0.4, RED, 1 - fq, "255,240,220"); }
  if (p >= CH) smoke(g, M[0], M[1], A.s, clamp01((p - CH) / 0.6), seed, 1);
  if (self) {
    // ยิงตัวเอง: วงคลื่นแดงรอบตัว
    if (p >= CH) {
      const q = clamp01((p - CH) / (1 - CH));
      dial(g, A.bx, A.hy - A.s * 0.1, A.s * (0.4 + 0.6 * easeOut(q)), 1 - q, { flat: 1, rot: q * 3, hand: -q * TAU * 3, w: Math.max(1, A.s * 0.03) });
      dial(g, A.bx, A.by, A.s * (0.35 + 0.6 * easeOut(q)), 1 - q, { flat: 0.42, ticks: false, hand: q * TAU, w: Math.max(1, A.s * 0.025) });
      if (numeral) burst(g, { ...A, hy: A.hy - A.s * 0.2 }, q, seed, lowQ, false, numeral);
    }
    return;
  }
  if (p >= CH && p < HI) bulletPath(g, M[0], M[1], B.bx, B.hy, easeIn((p - CH) / (HI - CH)), A.s, 1, lowQ, seed);
  if (p >= HI) burst(g, B, clamp01((p - HI) / (1 - HI)), seed, lowQ, e.dodge, numeral);
}
function shotFx(g, e, now, p, seed, lowQ) {
  oneShot(g, e, p, seed, lowQ, { numeral: null, CH: 0.12, HI: KURUMI_HIT_P.kurumiShot, dialOn: !lowQ });
}
// ---------- นัดซาฟคิเอล (เป้าละ 1 fx · Tet = 2 fx เลื่อนเวลา) ----------
function fireFx(g, e, now, p, seed, lowQ) {
  if (!e.to) return;
  oneShot(g, e, p, seed, lowQ, { numeral: e.n || null, CH: 0.26, HI: 0.48 });
}

// ---------- Het: เงาอดีตก่อตัว ----------
function hetFx(g, e, now, p, seed, lowQ) {
  for (const [i, c] of (e.pts || []).entries()) {
    const B = bodyAt(c.x, c.y, c.size || 1);
    const q = clamp01((p - i * 0.12) / 0.88);
    if (q <= 0) continue;
    dial(g, B.bx, B.by, B.s * (0.3 + 0.4 * easeOut(q)), 1 - easeIn(q), { flat: 0.42, rot: -q * 3, hand: q * TAU * -2.5, w: Math.max(1, B.s * 0.025) });
    // เสาเงาดำขึ้นจากพื้น
    const h = B.s * 1.3 * easeOut(Math.min(1, q * 1.6));
    const grad = g.createLinearGradient(B.bx, B.by, B.bx, B.by - h);
    grad.addColorStop(0, rgba(INK, 0.75 * (1 - q)));
    grad.addColorStop(0.7, rgba(BLOOD, 0.4 * (1 - q)));
    grad.addColorStop(1, rgba(RED, 0));
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(B.bx, B.by - h / 2, B.s * 0.28, h / 2, 0, 0, TAU); g.fill();
    if (!lowQ) shards(g, B.bx, B.hy, B.s * 0.8, 10, seed + i * 9, q, 0.9);
  }
}
// ---------- Yud: ดึงกลับจากความตาย ----------
function yudFx(g, e, now, p, seed, lowQ) {
  if (!e.to) return;
  const B = bodyAt(e.to.x, e.to.y, e.toSize || 1);
  const q = clamp01(p);
  dial(g, B.bx, B.by, B.s * (0.9 - 0.4 * easeOut(q)), 1 - easeIn(q), { flat: 0.42, rot: q * 4, hand: -Math.PI / 2 - q * TAU * 3, w: Math.max(1.2, B.s * 0.03), numeral: !lowQ });
  const h = B.s * 2.2 * easeOut(Math.min(1, q * 2));
  const grad = g.createLinearGradient(B.bx, B.by, B.bx, B.by - h);
  grad.addColorStop(0, rgba(DEEP, 0.85 * (1 - q)));
  grad.addColorStop(0.5, rgba(RED, 0.35 * (1 - q)));
  grad.addColorStop(1, rgba(RED, 0));
  g.fillStyle = grad;
  g.fillRect(B.bx - B.s * 0.22, B.by - h, B.s * 0.44, h);
  if (!lowQ) { glow(g, B.bx, B.hy, B.s * 0.7, BLOOD, (1 - q) * 0.6, RED); shards(g, B.bx, B.by, B.s, 18, seed, q, 1); }
  if (q > 0.35) impact(g, B.bx, B.hy, B.s, (q - 0.35) / 0.65, seed + 3, lowQ, false, "X");
}

// ---------- ย้อนเวลา: เส้นแดงไหลจากตำแหน่งก่อนย้อน (x, y) กลับไปตำแหน่งในอดีต (to) ----------
//  เงาร่างที่จุดเดิมจางหาย · เส้นประไหลตามทิศย้อน · หัวดาวหางวิ่งไปถึงตัวที่ยืนอยู่ตอนนี้ · วงหน้าปัดกระแทกตอนถึง
function trailFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.x, e.y, e.size || 1), B = bodyAt(e.to.x, e.to.y, e.size || 1);
  const run = easeInOut(clamp01(p / 0.62));
  const fade = 1 - clamp01((p - 0.7) / 0.3);
  // เงาร่างเดิม
  g.save();
  g.globalAlpha = 0.6 * (1 - clamp01(p / 0.5));
  g.fillStyle = rgba(RED, 1);
  g.beginPath(); g.ellipse(A.bx, A.hy, A.s * 0.26, A.s * 0.42, 0, 0, TAU); g.fill();
  g.restore();
  // เส้นทาง (เส้นประไหล)
  const hx = A.bx + (B.bx - A.bx) * run, hy = A.hy + (B.hy - A.hy) * run;
  g.save();
  g.lineCap = "round";
  g.strokeStyle = rgba(BLOOD, 0.75 * fade); g.lineWidth = Math.max(4, A.s * 0.2);
  g.beginPath(); g.moveTo(A.bx, A.hy); g.lineTo(hx, hy); g.stroke();
  g.setLineDash([A.s * 0.16, A.s * 0.12]);
  g.lineDashOffset = -now * 0.06;
  g.strokeStyle = rgba(RED, fade); g.lineWidth = Math.max(2, A.s * 0.07);
  g.beginPath(); g.moveTo(A.bx, A.hy); g.lineTo(hx, hy); g.stroke();
  g.restore();
  if (!lowQ) glow(g, hx, hy, A.s * 0.3, RED, fade * (p < 0.62 ? 1 : 0.4));
  g.fillStyle = rgba(INK, fade); g.beginPath(); g.arc(hx, hy, Math.max(2, A.s * 0.05), 0, TAU); g.fill();
  // ถึงตัว: วงหน้าปัด
  if (p > 0.55) dial(g, B.bx, B.by, B.s * (0.3 + 0.45 * easeOut(clamp01((p - 0.55) / 0.45))), 1 - clamp01((p - 0.55) / 0.45), { flat: 0.42, rot: -p * 3, hand: -p * TAU * 2, w: Math.max(1, B.s * 0.025) });
}
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export function kurumiFx(g, e, now, lowQ) {
  const dur = e.dur || KURUMI_FX_DUR[e.kind];
  const p = (now - e.t0) / dur;
  if (p < 0 || p > 1) return;
  const seed = ((e.t0 | 0) % 977) / 97;
  if (e.kind === "kurumiShot") shotFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "kurumiFire") fireFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "kurumiHet") hetFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "kurumiYud") yudFx(g, e, now, p, seed, lowQ);
  else if (e.kind === "kurumiTrail" && e.to) trailFx(g, e, now, p, seed, lowQ);
}

// socket "kurumiFx" → { fx, sfx, shake } · ctx.posOf(id) → { x, y, size } | null
//  เสียงยิง/เปิดซาฟคิเอลมาจาก server (engine.sfx) — ที่นี่เพิ่มเสียงนาฬิกาตอนปะทะ (ไม่มีคลิปในจังหวะนี้)
export function kurumiEventFx(ev, ctx = {}) {
  const out = { fx: [], sfx: [], shake: [] };
  if (!ev) return out;
  const posOf = (id) => (ctx.posOf ? ctx.posOf(id) : null);
  const ok = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
  if (ev.kind === "fire") {
    const me = posOf(ev.id) || (ok(ev.at) ? { ...ev.at, size: 1 } : null);
    if (!me || ev.clip) return out; // Yud Aleph / Yud Bet: ฉากลูกโลกเต็มจอแทน
    // เป้าละ 1 นัด (Tet = 2 นัด ยิงทีละนัด รวมนัดจ่อขมับตัวเอง) · ไม่มีเป้า (Yud) = นัดขึ้นฟ้าเหนือตัว
    const tos = (ev.to || []).map((id) => posOf(id)).filter(ok);
    const list = tos.length ? tos : [{ x: me.x, y: me.y, size: me.size || 1 }];
    const dur = KURUMI_FX_DUR.kurumiFire, GAP = 520;
    list.forEach((t, i) => {
      const d = i * GAP;
      out.fx.push({ kind: "kurumiFire", x: me.x, y: me.y, size: me.size || 1, to: { x: t.x, y: t.y }, toSize: t.size || 1, n: ev.n || "", delay: d || undefined });
      // เสียงยิงมาก่อนเสียงอื่นทุกนัด (ผู้ใช้ 2026-12-14) — ตรงจังหวะไฟปากกระบอก · ติ๊กนาฬิกาตอนปะทะ
      out.sfx.push(["kurumi_shot", d + Math.round(dur * 0.26)]);
      out.sfx.push(["kurumi_tick", d + Math.round(dur * 0.48)]);
      out.shake.push(d + Math.round(dur * 0.48));
    });
    out.sfx.push(["kurumi_zafkiel_voice", Math.round(dur * 0.26) + 650]); // เสียงเปิดซาฟคิเอลหลังเสียงยิงนัดแรก
  } else if (ev.kind === "het") {
    const pts = (ev.clones || []).map((c) => (ok(c.at) ? { x: c.at.x, y: c.at.y, size: 1 } : null)).filter(Boolean);
    if (pts.length) { out.fx.push({ kind: "kurumiHet", x: pts[0].x, y: pts[0].y, pts }); out.sfx.push(["kurumi_tick", 0]); }
  } else if (ev.kind === "yud") {
    if (!ok(ev.at)) return out;
    out.fx.push({ kind: "kurumiYud", x: ev.at.x, y: ev.at.y, to: { x: ev.at.x, y: ev.at.y }, toSize: 1 });
    out.sfx.push(["kurumi_bell", 200]);
    out.shake.push(700);
  }
  return out;
}
