// ============================================================
//  ฉากปืนใหญ่บนเรือด่าน Origin IV (server/originShip.js · socket "shipFx" { kind: "shipCannon", from, dir, to, hits, dodged })
//   ไฟปากกระบอกที่กราบเรือ → ลูกปืนโค้งลากควัน → ระเบิด + ทรายกระจายที่ปลายแนว · เสียงปืนใหญ่ชุดเดียวกับ Nautilus
// ============================================================
import { P, glow } from "./boardGeo";
import { playSfx, registerSounds } from "../audio";

const TAU = Math.PI * 2;
export const SHIP_FX_DUR = { shipCannon: 1600 };
export const isShipFx = (kind) => typeof kind === "string" && kind in SHIP_FX_DUR;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

let SND = false;
export function shipFxSound(ev) {
  if (!SND) { SND = true; registerSounds({ ship_cannon: "/nautilus/sfx/l8_cannon.mp3", ship_boom: "/nautilus/sfx/boom.mp3", ship_splash: "/nautilus/sfx/splash.mp3" }); }
  playSfx("ship_cannon", { gain: 1.2 });
  setTimeout(() => playSfx((ev.hits || []).length ? "ship_boom" : "ship_splash", { gain: 0.9 }), 560);
}

export function shipFx(g, e, now, lowQ) {
  const dur = SHIP_FX_DUR[e.kind], k = (now - e.t0) / dur;
  if (!(k >= 0 && k <= 1) || !e.to) return;
  const d = e.dir || { x: 1, y: 0 };
  const mx = e.x + 0.5 + d.x * 0.62, my = e.y + 0.5 + d.y * 0.62, ex = e.to.x + 0.5, ey = e.to.y + 0.5;
  // ไฟปากกระบอก + วงควัน
  if (k < 0.4) {
    const q = k / 0.4, [sx, sy, s] = P(mx, my, 0.45);
    glow(g, sx, sy, s * (0.5 + q * 1.1), "255,190,90", 1 - q);
    g.fillStyle = `rgba(255,240,200,${0.9 * (1 - q * 2.5)})`; if (q < 0.4) { g.beginPath(); g.arc(sx, sy, s * 0.16, 0, TAU); g.fill(); }
    for (let i = 0; i < (lowQ ? 4 : 8); i++) {
      const a = (i / 8) * TAU, r = s * (0.15 + q * 0.55);
      g.fillStyle = `rgba(190,190,185,${0.45 * (1 - q)})`; g.beginPath(); g.arc(sx + Math.cos(a) * r + d.x * s * q * 0.4, sy + Math.sin(a) * r * 0.5 - q * s * 0.3, s * (0.12 + q * 0.12), 0, TAU); g.fill();
    }
  }
  // ลูกปืนโค้ง + ควันลาก
  const fly = clamp((k - 0.06) / 0.34, 0, 1);
  if (fly > 0 && fly < 1) {
    const dist = Math.hypot(ex - mx, ey - my), arcH = 0.5 + dist * 0.18;
    const at = (u) => P(lerp(mx, ex, u), lerp(my, ey, u), 0.45 + Math.sin(u * Math.PI) * arcH);
    for (let i = 1; i < (lowQ ? 5 : 12); i++) {
      const u = Math.max(0, fly - i * 0.03), p = at(u);
      g.fillStyle = `rgba(210,205,195,${0.5 * (1 - i / 12)})`; g.beginPath(); g.arc(p[0], p[1], p[2] * (0.05 + i * 0.006), 0, TAU); g.fill();
    }
    const [sx, sy, s] = at(fly);
    g.fillStyle = "#16181b"; g.beginPath(); g.arc(sx, sy, s * 0.1, 0, TAU); g.fill();
    g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(sx - s * 0.03, sy - s * 0.03, s * 0.035, 0, TAU); g.fill();
    // เงาลูกบนพื้น
    const sh = P(lerp(mx, ex, fly), lerp(my, ey, fly), 0);
    g.fillStyle = "rgba(0,0,0,.2)"; g.beginPath(); g.ellipse(sh[0], sh[1], s * 0.1, s * 0.04, 0, 0, TAU); g.fill();
  }
  // ระเบิด + ทรายกระจายที่ปลายแนว
  if (k > 0.38) {
    const q = (k - 0.38) / 0.62, [sx, sy, s] = P(ex, ey, 0.2);
    glow(g, sx, sy - s * 0.2, s * (0.6 + q * 1.4), "255,150,60", 0.95 * (1 - q));
    g.strokeStyle = `rgba(255,235,200,${0.8 * (1 - q)})`; g.lineWidth = 2;
    g.beginPath(); g.ellipse(sx, sy + s * 0.15, s * (0.3 + q * 1.4), s * (0.12 + q * 0.55), 0, 0, TAU); g.stroke();
    for (let i = 0; i < (lowQ ? 8 : 18); i++) {
      const a = (i / 18) * TAU + hash(i, ex) * 0.5, r = s * easeOut(q) * (0.4 + hash(i, ey) * 0.9), up = Math.sin(q * Math.PI) * s * (0.5 + hash(i, 3) * 0.6);
      g.fillStyle = i % 3 ? `rgba(225,200,150,${0.85 * (1 - q)})` : `rgba(90,80,70,${0.7 * (1 - q)})`;
      g.beginPath(); g.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.45 - up, s * 0.035 * (1 + hash(i, 5)), 0, TAU); g.fill();
    }
    g.fillStyle = `rgba(120,115,110,${0.4 * (1 - q)})`;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(sx + (hash(i, 7) - 0.5) * s * 0.6, sy - s * (0.3 + q * 0.9) - i * s * 0.08, s * (0.18 + q * 0.3), 0, TAU); g.fill(); }
  }
}
