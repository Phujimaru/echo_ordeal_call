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

// ---------- ตีปกติ ----------
function shotFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.x, e.y, e.size || 1);
  const B = bodyAt(e.to.x, e.to.y, e.toSize || 1);
  const hitP = KURUMI_HIT_P[e.kind] || 0.36;
  // ปากกระบอก: หน้าปัดเล็กหมุนที่ปลายแขน
  if (p < hitP + 0.1) {
    const q = clamp01(p / (hitP + 0.1));
    dial(g, A.bx, A.hy, A.s * 0.32, (1 - q) * 0.9, { rot: q * 3, hand: q * TAU * 2, w: Math.max(1, A.s * 0.02) });
    if (!lowQ && p < 0.12) glow(g, A.bx, A.hy, A.s * 0.35, RED, 1 - p / 0.12);
  }
  if (p < hitP) bullet(g, A.bx, A.hy, B.bx, B.hy, easeIn(p / hitP), A.s, 1, lowQ);
  else impact(g, B.bx, B.hy, B.s, clamp01((p - hitP) / (1 - hitP)), seed, lowQ, e.dodge, null);
}

// ---------- นัดซาฟคิเอล ----------
function fireFx(g, e, now, p, seed, lowQ) {
  const A = bodyAt(e.x, e.y, e.size || 1);
  const pts = Array.isArray(e.pts) ? e.pts : [];
  const hitP = 0.38;
  // วงหน้าปัดใต้เท้าคุรุมิ (เรียกซาฟคิเอล)
  const q0 = clamp01(p / 0.5);
  dial(g, A.bx, A.by, A.s * (0.55 + 0.2 * easeOut(q0)), (1 - easeIn(p)) * 0.95, { flat: 0.42, rot: -p * 2.5, hand: -Math.PI / 2 + p * TAU * 2, w: Math.max(1, A.s * 0.025), numeral: !lowQ });
  if (!lowQ) glow(g, A.bx, A.hy, A.s * 0.5, BLOOD, (1 - p) * 0.45, RED);
  for (const [i, B0] of pts.entries()) {
    const B = bodyAt(B0.x, B0.y, B0.size || 1);
    const self = Math.abs(B.bx - A.bx) < 1 && Math.abs(B.by - A.by) < 1;
    if (self) {
      // ยิงใส่ตัวเอง: หน้าปัดแนวตั้งล้อมตัวหมุนเข้าหา
      const q = clamp01((p - 0.15) / 0.85);
      dial(g, B.bx, B.hy, B.s * (0.75 - 0.25 * easeOut(q)), 1 - q, { flat: 1, rot: q * 4, hand: -q * TAU * 3, w: Math.max(1, B.s * 0.03), numeral: !lowQ });
      if (q > 0.5) impact(g, B.bx, B.hy, B.s, (q - 0.5) * 2, seed + i, lowQ, false, e.n);
      continue;
    }
    if (p < hitP) bullet(g, A.bx, A.hy, B.bx, B.hy, easeIn(p / hitP), A.s, 1, lowQ);
    else impact(g, B.bx, B.hy, B.s, clamp01((p - hitP) / (1 - hitP)), seed + i, lowQ, B0.dodge, e.n);
  }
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
    if (!me || ev.clip) return out; // Yud Aleph / Yud Bet: ฉากหมุนเวลาเต็มจอแทน
    const pts = (ev.to || []).map((id) => posOf(id)).filter(ok);
    out.fx.push({ kind: "kurumiFire", x: me.x, y: me.y, size: me.size || 1, pts, n: ev.n || "" });
    out.sfx.push(["kurumi_tick", Math.round(KURUMI_FX_DUR.kurumiFire * 0.38)]);
    out.shake.push(Math.round(KURUMI_FX_DUR.kurumiFire * 0.38));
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
