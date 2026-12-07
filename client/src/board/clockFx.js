// เอฟเฟกต์บนกระดานของช่วง Clock Up (server/clockUp.js — GAME_SYSTEM §46)
//  clockClash = หมากสองตัวชนกัน (แสงขาววาบ + คลื่นกระแทก + ประกายไฟแตกกระจาย + เส้นตัดตั้งฉาก) ก่อนหน้าต่างกดรัว
//  socket "clockFx" → useCharSocketFx (เดิมอยู่ใน zectFx.js ของไรเดอร์ ZECT — ถอดตัวละครออก 2026-12-04 · ระบบกลางเก็บไว้)
import { P } from "./boardGeo";

const TAU = Math.PI * 2;
const C = { clash: "120,215,255", clashHot: "255,250,235", spark: "255,190,90" };
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rgba = (rgb, a) => `rgba(${rgb},${clamp01(a)})`;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

export const CLOCK_FX_DUR = { clockClash: 900 };
export const isClockFx = (kind) => typeof kind === "string" && kind in CLOCK_FX_DUR;

function bodyAt(x, y, n = 1) {
  n = Math.max(1, n | 0);
  const K = 1 + (n - 1) * 0.6, cx = x + n / 2, cy = y + n / 2;
  const [bx, by, s] = P(cx, cy);
  return { bx, by, s, r: s * 0.4 * K, hy: by - s * 0.86 * K };
}
function halo(g, x, y, r, rgb, a) {
  if (a <= 0 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba("255,255,255", a));
  gr.addColorStop(0.35, rgba(rgb, a * 0.8));
  gr.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
function ring(g, x, y, r, rgb, a, w) {
  if (a <= 0) return;
  g.strokeStyle = rgba(rgb, a); g.lineWidth = w;
  g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.stroke();
}
function rays(g, x, y, r0, r1, n, seed, rgb, a, w) {
  if (a <= 0) return;
  g.strokeStyle = rgba(rgb, a); g.lineWidth = w;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU + seed, k = 0.7 + 0.3 * Math.sin(seed * 9 + i * 2.3);
    g.moveTo(x + Math.cos(t) * r0, y + Math.sin(t) * r0 * 0.8);
    g.lineTo(x + Math.cos(t) * r1 * k, y + Math.sin(t) * r1 * k * 0.8);
  }
  g.stroke();
}
const dirOf = (A, B) => { const L = Math.hypot(B.bx - A.bx, B.hy - A.hy) || 1; return { ux: (B.bx - A.bx) / L, uy: (B.hy - A.hy) / L, L }; };
function clash(g, e, p, seed) {
  const A = bodyAt(e.x, e.y), B = bodyAt(e.to.x, e.to.y);
  const mx = (A.bx + B.bx) / 2, my = (A.hy + B.hy) / 2, r = (A.r + B.r) / 2;
  const o = easeOut(p), f = 1 - p;
  const { ux, uy } = dirOf(A, B);
  halo(g, mx, my, r * (1.4 + o * 4.5), C.clash, Math.min(1, f * 1.6));
  if (p < 0.18) halo(g, mx, my, r * 3.2, C.clashHot, 1 - p / 0.18);
  ring(g, mx, my, r * (0.6 + o * 7), C.clashHot, f, 7 * f + 1);
  ring(g, mx, my, r * (0.3 + o * 4), C.clash, f * 0.9, 4 * f + 1);
  // เส้นตัดตั้งฉากกับแนวชน (ใบมีดสองฝั่งกระทบกัน)
  const L = r * (1.5 + o * 5);
  g.lineCap = "round";
  g.strokeStyle = rgba(C.clashHot, f); g.lineWidth = r * 0.22 * f + 1;
  g.beginPath(); g.moveTo(mx - uy * L, my + ux * L); g.lineTo(mx + uy * L, my - ux * L); g.stroke();
  g.strokeStyle = rgba(C.clash, f * 0.7); g.lineWidth = r * 0.08 + 1;
  g.beginPath(); g.moveTo(mx - ux * L * 0.6, my - uy * L * 0.6); g.lineTo(mx + ux * L * 0.6, my + uy * L * 0.6); g.stroke();
  // ประกายไฟ
  for (let i = 0; i < 22; i++) {
    const t = seed * 3 + i * 2.399, sp = 0.8 + ((i * 7) % 5) * 0.35;
    const d0 = r * (0.2 + o * 1.6 * sp), d1 = d0 + r * (0.5 + 0.9 * f);
    g.strokeStyle = rgba(i % 3 ? C.spark : C.clashHot, f); g.lineWidth = (1.5 + (i % 3)) * (0.4 + f);
    g.beginPath(); g.moveTo(mx + Math.cos(t) * d0, my + Math.sin(t) * d0 * 0.75); g.lineTo(mx + Math.cos(t) * d1, my + Math.sin(t) * d1 * 0.75); g.stroke();
  }
  rays(g, mx, my, r * 0.4, r * (2 + o * 3), 12, seed, C.clashHot, f * 0.8, 2);
}

export function clockFx(g, e, now) {
  if (!e.to) return;
  const dur = CLOCK_FX_DUR[e.kind];
  const p = (now - e.t0) / dur;
  if (p < 0 || p > 1) return;
  const seed = ((e.t0 | 0) % 977) / 97;
  g.save();
  if (e.kind === "clockClash") clash(g, e, p, seed);
  g.restore();
}

// ภาพค้างตามตัวของสมาชิกช่วง Clock Up (เดิมอยู่ใน faizFx.js ของอินุอิ — ถอดตัวละครออก 2026-12-08 · ระบบกลางเก็บไว้)
//  ค้าง 1.3 วิ · ทึบ 0.62 · ห่างกัน 55 ms (ผู้ใช้สั่ง 2026-11-07)
const TRAIL_LIFE = 1300, TRAIL_ALPHA = 0.62, TRAIL_GAP = 55;
const trails = new Map(); // id → [{ x, y, t }]
export function clockGhosts(id, now, x, y) {
  let list = trails.get(id);
  if (!list) { list = []; trails.set(id, list); }
  const head = list[list.length - 1];
  if (!head || (now - head.t >= TRAIL_GAP && (head.x !== x || head.y !== y))) list.push({ x, y, t: now });
  while (list.length && now - list[0].t > TRAIL_LIFE) list.shift();
  return list.slice(0, -1).map((p) => ({ x: p.x, y: p.y, a: TRAIL_ALPHA * (1 - (now - p.t) / TRAIL_LIFE) }));
}
export function clockTrailClear(id) { trails.delete(id); }
