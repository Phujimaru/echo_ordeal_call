// ============================================================
//  ช่องพัง (terrain "chasm" — action.addChasm / engine.addChasm · เช่นบอส Eos) — หลุมดำขอบหยัก ก้นเรืองแดง ต่อขอบกับช่องข้างๆ
//  แยกมาจากเอฟเฟกต์ตัวละครที่ถอดออกแล้ว (2026-12-04) — boardDraw เรียก drawChasms ใต้ไฮไลต์และตัวละคร
// ============================================================
import { P, glow } from "./boardGeo";

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const RED = "255,31,61", HOT = "255,194,204";
const lerp = (a, b, t) => a + (b - a) * t;
function rngOf(seed) { let s = Math.abs(seed | 0) % 2147483646 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

// ขอบหลุมของช่องพัง (โลก): ด้านที่ติดช่องพังอีกช่อง = ตรงตามขอบช่อง (ต่อกันเนียน) · ด้านอื่นหยักเข้าด้านใน
const INS = 0.06;
function rimOf(t) {
  if (t._rim) return t._rim;
  const { x, y } = t, c = t.conn || {};
  const L = !c.l, Rr = !c.r, U = !c.u, Dd = !c.d;
  const TL = [x + (L ? INS : 0), y + (U ? INS : 0)], TR = [x + 1 - (Rr ? INS : 0), y + (U ? INS : 0)];
  const BR = [x + 1 - (Rr ? INS : 0), y + 1 - (Dd ? INS : 0)], BL = [x + (L ? INS : 0), y + 1 - (Dd ? INS : 0)];
  const sides = [[TL, TR, U, [0, 1]], [TR, BR, Rr, [-1, 0]], [BR, BL, Dd, [0, -1]], [BL, TL, L, [1, 0]]];
  const pts = [], walls = [];
  sides.forEach(([a, b, jag, nrm], si) => {
    const seg = [a];
    if (jag) {
      const R0 = rngOf(x * 7919 + y * 337 + si * 53 + 11);
      for (let j = 1; j <= 5; j++) {
        const u = (j + (R0() - 0.5) * 0.6) / 6, off = INS * (0.2 + R0() * 1.6);
        seg.push([lerp(a[0], b[0], u) + nrm[0] * off, lerp(a[1], b[1], u) + nrm[1] * off]);
      }
    }
    seg.push(b);
    for (let i = 0; i < seg.length - 1; i++) pts.push(seg[i]);
    if (jag) walls.push(seg);
  });
  t._rim = { pts, walls };
  return t._rim;
}
function pathW(g, pts, z) {
  g.beginPath();
  pts.forEach((p, i) => { const q = P(p[0], p[1], z); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
  g.closePath();
}
function drawChasm(g, t, now, lowQ) {
  const rim = rimOf(t), cx = t.x + 0.5, cy = t.y + 0.5;
  g.save();
  pathW(g, rim.pts, 0);
  g.fillStyle = "#050207"; g.fill();
  g.clip();
  // ผนังด้านใน (ด้านไกลกล้องเห็น — ด้านใกล้ตกนอกขอบถูกตัดทิ้งเอง)
  for (const seg of rim.walls) {
    const top = seg.map((p) => P(p[0], p[1], 0)), bot = seg.map((p) => P(p[0], p[1], -0.5));
    g.beginPath(); top.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]);
    g.closePath();
    const my0 = top.reduce((s, p) => s + p[1], 0) / top.length, my1 = bot.reduce((s, p) => s + p[1], 0) / bot.length;
    const gr = g.createLinearGradient(0, my0, 0, my1);
    gr.addColorStop(0, "rgba(64,42,48,1)"); gr.addColorStop(0.55, "rgba(26,14,20,1)"); gr.addColorStop(1, "rgba(8,3,8,1)");
    g.fillStyle = gr; g.fill();
  }
  // ก้นหลุมเรืองแดงจาง (หายใจช้าๆ)
  const br = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(now / 1500 + cx * 0.7 + cy * 0.4);
  const b = P(cx, cy, -0.6);
  g.globalCompositeOperation = "lighter";
  glow(g, b[0], b[1], b[2] * 0.8, RED, 0.16 + 0.07 * br);
  if (!lowQ) glow(g, b[0], b[1], b[2] * 0.35, HOT, 0.06 + 0.04 * br);
  g.restore();
  // ขอบหยัก: เงาเข้ม + ขอบสว่างบาง + รอยร้าวเล็กแตกออกไปบนพื้น
  g.save(); g.lineJoin = "round"; g.lineCap = "round";
  for (const seg of rim.walls) {
    g.beginPath(); seg.forEach((p, i) => { const q = P(p[0], p[1], 0.004); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    g.strokeStyle = "rgba(24,14,18,.85)"; g.lineWidth = 2.6; g.stroke();
    g.strokeStyle = "rgba(255,236,228,.16)"; g.lineWidth = 1; g.stroke();
  }
  if (!lowQ) {
    g.strokeStyle = "rgba(30,16,22,.55)"; g.lineWidth = 1;
    rim.walls.forEach((seg, si) => {
      const R0 = rngOf(t.x * 131 + t.y * 71 + si * 17 + 5);
      for (let k = 0; k < 2; k++) {
        const p = seg[1 + Math.floor(R0() * (seg.length - 2))], m = seg[0], n2 = seg[seg.length - 1];
        const ox = -(n2[1] - m[1]), oy = n2[0] - m[0], L = Math.hypot(ox, oy) || 1, len = 0.1 + R0() * 0.14;
        const a = P(p[0], p[1], 0.004), q = P(p[0] - (ox / L) * len + (R0() - 0.5) * 0.08, p[1] - (oy / L) * len + (R0() - 0.5) * 0.08, 0.004);
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(q[0], q[1]); g.stroke();
      }
    });
  }
  g.restore();
}
const chasmOf = (info) => (info ? (info._chasm || (info._chasm = (info.terrain || []).filter((t) => t.kind === "chasm"))) : []);

export function drawChasms(g, info, now, lowQ) {
  for (const t of chasmOf(info)) drawChasm(g, t, now, lowQ);
}
