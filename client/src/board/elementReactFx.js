// ============================================================
//  ฉากปฏิกิริยาธาตุ (elementFx.js เรียก · GRID_PLAN §8.7) — รอบ 2 (ผู้ใช้ 2026-11-14: "รุนแรงกว่านี้ อลังการกว่านี้ · อ้างอิงขนาดช่องจริง")
//  อิงขนาดช่องจริง: 1 หน่วยโลก = 1 ช่อง · ปฏิกิริยาที่โดนรอบตัว (ปะทุ/ระเบิด/พัดพา) = พื้น + กรอบ 3×3 รอบตัวเป้าพอดี (ตัว n×n = (n+2)×(n+2))
//   ปฏิกิริยาเป้าเดียว (ระเหย/กัดเซาะ/เยือกแข็ง/นำไฟฟ้า) = พื้น + กรอบเฉพาะช่องของเป้า · คลื่นกระแทกวิ่งถึงขอบกล่องพอดี
//  e: { rx, a, b, at, size, t0, ringAt: [{ x, y, size }] } · p = 0..1 ของ ELEM_FX_DUR.elReact
// ============================================================
import { P, gEllipse, glow } from "./boardGeo";

const TAU = Math.PI * 2;
const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const RGB = { plant: "110,200,70", rock: "214,170,98", fire: "255,122,61", ice: "143,216,255", bolt: "255,216,74", water: "74,163,255", wind: "127,224,181", poison: "125,220,74", light: "255,236,160", dark: "138,92,255" };
const LEAF = "110,200,70", LEAF_HI = "200,255,150", SEED_GOLD = "255,230,120";
const TOX = "150,235,80", MIASMA = "120,70,150", VOID = "30,10,45";
const WHITE = "255,255,255", STEAM = "235,240,245", SMOKE = "70,55,50", HOT = "255,220,120";

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const env = (p, a, b, c, d) => (p < a || p > d ? 0 : p < b ? (p - a) / (b - a || 1) : p <= c ? 1 : 1 - (p - c) / (d - c || 1));
const hash01 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rgba = (c, a) => `rgba(${c},${Math.max(0, a)})`;
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const mid = (t, n = 1) => [t.x + Math.max(1, n | 0) / 2, t.y + Math.max(1, n | 0) / 2];
const additive = (g, fn) => { g.globalCompositeOperation = "lighter"; fn(); g.globalCompositeOperation = "source-over"; };

// ---------- รูปทรง ----------
function quad(g, x, y, w, h, z, fill) {
  const c = [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)];
  g.fillStyle = fill; g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (let i = 1; i < 4; i++) g.lineTo(c[i][0], c[i][1]); g.closePath(); g.fill();
}
function quadStroke(g, x, y, w, h, z, stroke, lw) {
  const c = [P(x, y, z), P(x + w, y, z), P(x + w, y + h, z), P(x, y + h, z)];
  g.strokeStyle = stroke; g.lineWidth = lw; g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (let i = 1; i < 4; i++) g.lineTo(c[i][0], c[i][1]); g.closePath(); g.stroke();
}
// ช่องของกล่องรอบตัวเป้า: own = ช่องของเป้า · ring = 8 ทิศรอบ (ตัวใหญ่ = รอบทั้งกล่อง)
function areaTiles(at, n) {
  const own = [], ring = [];
  for (let y = at.y - 1; y < at.y + n + 1; y++) for (let x = at.x - 1; x < at.x + n + 1; x++) {
    (x >= at.x && x < at.x + n && y >= at.y && y < at.y + n ? own : ring).push({ x, y });
  }
  return { own, ring };
}
function flake(g, x, y, s, rgb, a, an) {
  g.save(); g.translate(x, y); g.rotate(an); g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, s * 0.25);
  for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); }
  g.restore();
}
function drop(g, x, y, s, rgb, a) {
  g.fillStyle = rgba(rgb, a); g.beginPath(); g.moveTo(x, y - s * 1.8);
  g.quadraticCurveTo(x + s, y, x, y + s); g.quadraticCurveTo(x - s, y, x, y - s * 1.8); g.fill();
}
function bolt(g, x0, y0, x1, y1, rgb, a, w, seed, seg = 7) {
  g.strokeStyle = rgba(rgb, a); g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); g.moveTo(x0, y0);
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  for (let i = 1; i < seg; i++) { const q = i / seg, j = (hash01(seed + i) - 0.5) * len * 0.22; g.lineTo(x0 + dx * q + nx * j, y0 + dy * q + ny * j); }
  g.lineTo(x1, y1); g.stroke();
}
function dot(g, x, y, r, rgb, a) { g.fillStyle = rgba(rgb, a); g.beginPath(); g.arc(x, y, Math.max(1.5, r), 0, TAU); g.fill(); }
// แท่งผลึกน้ำแข็งตั้งจากพื้น (สองหน้า มืด/สว่าง + ขอบขาว)
function crystal(g, wx, wy, r, h, rgb, a, tilt = 0) {
  if (h <= 0.01) return;
  const [bx, by] = P(wx, wy, 0), [tx, ty] = P(wx + tilt, wy, h), [lx, ly] = P(wx - r, wy, 0), [rx, ry] = P(wx + r, wy, 0);
  g.fillStyle = rgba(rgb, a * 0.6); g.beginPath(); g.moveTo(lx, ly); g.lineTo(tx, ty); g.lineTo(bx, by); g.closePath(); g.fill();
  g.fillStyle = rgba("232,250,255", a * 0.9); g.beginPath(); g.moveTo(rx, ry); g.lineTo(tx, ty); g.lineTo(bx, by); g.closePath(); g.fill();
  g.strokeStyle = rgba(WHITE, a); g.lineWidth = 1.3; g.beginPath(); g.moveTo(lx, ly); g.lineTo(tx, ty); g.lineTo(rx, ry); g.stroke();
}
function flame(g, x, y, w, h, rgb, a) {
  g.fillStyle = rgba(rgb, a); g.beginPath(); g.moveTo(x, y - h);
  g.bezierCurveTo(x + w, y - h * 0.45, x + w * 0.8, y, x, y);
  g.bezierCurveTo(x - w * 0.8, y, x - w, y - h * 0.45, x, y - h); g.fill();
}
// คลื่นกระแทกบนพื้นถึงรัศมี R (ช่อง) · w = 0..1
function shock(g, wx, wy, R, w, rgb, a, thick) {
  if (w <= 0 || w >= 1) return;
  gEllipse(g, wx, wy, 0.25 + w * (R - 0.25), 0.04, 60); g.strokeStyle = rgba(rgb, a * (1 - w)); g.lineWidth = thick * (1 - w) + 2; g.stroke();
  gEllipse(g, wx, wy, 0.25 + w * (R - 0.25), 0.04, 60); g.strokeStyle = rgba(WHITE, 0.7 * a * (1 - w)); g.lineWidth = 1.5; g.stroke();
}
// เศษกระเด็นออกจากกลางเป็นวิถีโค้ง · spread = ไกลสุด (ช่อง)
function shards(g, wx, wy, q, cnt, spread, seed, draw) {
  for (let i = 0; i < cnt; i++) {
    const h = hash01(seed + i), an = h * TAU + i, rr = easeOut3(q) * spread * (0.4 + hash01(seed + i * 3) * 0.6);
    const z = Math.max(0.02, 0.3 + Math.sin(Math.min(1, q * 1.15) * Math.PI) * (0.8 + h * 1.8) - q * 0.4);
    const [px, py, ps] = P(wx + Math.cos(an) * rr, wy + Math.sin(an) * rr, z);
    draw(px, py, ps, an, h);
  }
}
// สายฟ้าจากฟ้าลงพื้น: ลำหลักหนา + แกนขาว + กิ่ง
function skyBolt(g, wx, wy, top, rgb, a, w, seed) {
  const [x0, y0] = P(wx, wy, top), [x1, y1] = P(wx, wy, 0.1);
  additive(g, () => {
    bolt(g, x0, y0, x1, y1, rgb, a, w * 3, seed, 12); bolt(g, x0, y0, x1, y1, WHITE, a, w, seed, 12);
    for (let i = 0; i < 4; i++) {
      const q = 0.25 + hash01(seed + i) * 0.5, mx = x0 + (x1 - x0) * q, my = y0 + (y1 - y0) * q;
      bolt(g, mx, my, mx + (hash01(seed + 9 + i) - 0.5) * w * 50, my + w * 22, rgb, a * 0.75, w * 0.9, seed + 20 + i, 5);
    }
  });
}
// ไฮไลต์ศัตรูที่โดนผลวง (ring) — วงแสงที่ฐาน
function ringHits(g, others, rgb, k) {
  for (const [ox, oy] of others) {
    gEllipse(g, ox, oy, 0.46, 0.03, 32); g.strokeStyle = rgba(rgb, 0.95 * k); g.lineWidth = 4; g.stroke();
    const [qx, qy, qs] = P(ox, oy, 0.5); additive(g, () => glow(g, qx, qy, qs * 1.1, rgb, 0.75 * k));
  }
}

export function elReact(g, e, p, lowQ) {
  if (!okT(e.at)) return;
  const n = Math.max(1, e.size | 0), [wx, wy] = mid(e.at, n);
  const A = RGB[e.a] || WHITE, B = RGB[e.b] || A, seed = (e.t0 | 0) % 997;
  const { own, ring } = areaTiles(e.at, n);
  const R3 = (n / 2 + 1) * 1.414; // รัศมีถึงมุมกล่อง 3×3
  const others = (e.ringAt || []).filter(okT).map((t) => mid(t, t.size || 1));
  const many = lowQ ? 0.5 : 1;
  const [x, y, s] = P(wx, wy, 0.5);
  g.save();
  switch (e.rx) {
    // 🔥❄️ ปะทุ: ร้อนสุดชนเย็นสุด — ดูดเข้า (แกนขาวโต) → ระเบิดสองขั้วเต็ม 3×3 (ฝั่งไฟ/ฝั่งน้ำแข็ง) · ผลึกน้ำแข็งพุ่งขึ้นจาก 8 ช่องรอบตัว · ไอน้ำพวยพุ่ง · เศษกระจาย
    case "burst": {
      const IN = 0.16;
      if (p < IN) {
        const k = p / IN;
        for (let i = 0; i < 30 * many; i++) {
          const h = hash01(seed + i), an = h * TAU + k * 2, rr = (1 - k) * R3 * (0.6 + h * 0.5);
          const [px, py, ps] = P(wx + Math.cos(an) * rr, wy + Math.sin(an) * rr, 0.3 + h * 1.2);
          if (i % 2) flake(g, px, py, ps * 0.1, B, 0.95, an); else dot(g, px, py, ps * 0.06, A, 0.95);
        }
        additive(g, () => { glow(g, x, y, s * (0.4 + k * 0.9), WHITE, 0.6 + k * 0.4); glow(g, x, y, s * 1.4 * k, k > 0.5 ? A : B, 0.5); });
        break;
      }
      const q = (p - IN) / (1 - IN), k = env(q, 0, 0.03, 0.55, 1);
      for (const t of [...own, ...ring]) quad(g, t.x, t.y, 1, 1, 0.01, rgba((t.x - e.at.x) + (t.y - e.at.y) < n ? A : B, 0.5 * k));
      quadStroke(g, e.at.x - 1, e.at.y - 1, n + 2, n + 2, 0.02, rgba(WHITE, 0.9 * k), 4);
      additive(g, () => {
        glow(g, x, y, s * R3 * 2.8, WHITE, 0.95 * env(q, 0, 0.02, 0.08, 0.3));
        const [fx1, fy1, fs1] = P(wx - 0.6, wy - 0.6, 0.8), [fx2, fy2, fs2] = P(wx + 0.6, wy + 0.6, 0.8);
        glow(g, fx1, fy1, fs1 * (1 + q * 1.6), A, 0.85 * k); glow(g, fx2, fy2, fs2 * (1 + q * 1.6), B, 0.85 * k);
      });
      shock(g, wx, wy, R3, easeOut3(clamp01(q / 0.45)), A, 1, 14);
      shock(g, wx, wy, R3, easeOut3(clamp01((q - 0.1) / 0.45)), B, 1, 10);
      ring.forEach((t, i) => {
        const up = easeOut3(clamp01((q - 0.04 - i * 0.012) / 0.2)), fade = 1 - clamp01((q - 0.7) / 0.3);
        for (let j = 0; j < 2; j++) crystal(g, t.x + 0.3 + j * 0.4, t.y + 0.5 + (j ? 0.15 : -0.1), 0.13, 1.1 * up * (0.6 + hash01(seed + i * 3 + j) * 0.8), B, 0.95 * fade, (hash01(seed + i * 5 + j) - 0.5) * 0.4);
      });
      for (let i = 0; i < 18 * many; i++) {
        const h = hash01(seed + 50 + i), c = clamp01(q * 1.3 - h * 0.25);
        const [px, py, ps] = P(wx + (h - 0.5) * 0.9 * n, wy + (hash01(seed + 70 + i) - 0.5) * 0.9 * n, 0.4 + c * 3.2);
        dot(g, px, py, ps * (0.18 + c * 0.4), STEAM, 0.5 * (1 - c));
      }
      shards(g, wx, wy, q, 46 * many, R3 * 1.1, seed, (px, py, ps, an, h) => {
        if (h > 0.5) flake(g, px, py, ps * 0.12, B, 0.95 * (1 - q), an); else dot(g, px, py, ps * 0.06, h > 0.25 ? A : HOT, 0.95 * (1 - q));
      });
      ringHits(g, others, B, env(q, 0.05, 0.15, 0.45, 0.8));
      break;
    }
    // 🔥⚡ ระเบิด: แฟลช → ลูกไฟยักษ์คลุม 3×3 ลอยขึ้นเป็นเห็ด · สายฟ้าแตกไปทุกช่องรอบตัว · คลื่นกระแทก · พื้นไหม้ดำ · เปลวกระเด็น
    case "blast": {
      const q = p, k = env(q, 0, 0.03, 0.5, 1), ball = easeOut3(clamp01(q / 0.25)), rise = clamp01((q - 0.15) / 0.85);
      for (const t of [...own, ...ring]) {
        quad(g, t.x, t.y, 1, 1, 0.01, rgba(A, 0.55 * env(q, 0, 0.03, 0.25, 0.45)));
        quad(g, t.x, t.y, 1, 1, 0.012, rgba("35,25,20", 0.5 * clamp01((q - 0.2) / 0.2) * k));
      }
      quadStroke(g, e.at.x - 1, e.at.y - 1, n + 2, n + 2, 0.02, rgba(A, 0.95 * k), 4);
      additive(g, () => {
        glow(g, x, y, s * R3 * 3.2, "255,245,215", 0.95 * env(q, 0, 0.015, 0.07, 0.22));
        const [bx, by, bs] = P(wx, wy, 0.6 + rise * 2.2);
        glow(g, bx, by, bs * (n / 2 + 1) * (0.9 + ball * 1.3), A, 0.95 * k);
        glow(g, bx, by, bs * (n / 2 + 1) * 0.8 * ball, HOT, 0.9 * k);
      });
      for (let i = 0; i < 22 * many; i++) { // เห็ดควัน
        const h = hash01(seed + i), c = clamp01(q * 1.35 - 0.12 - h * 0.2), an = h * TAU;
        const [px, py, ps] = P(wx + Math.cos(an) * (0.3 + c * 1.1), wy + Math.sin(an) * (0.3 + c * 1.1), 0.5 + c * 2.8);
        dot(g, px, py, ps * (0.2 + c * 0.35), SMOKE, 0.5 * (1 - c) * k);
      }
      shock(g, wx, wy, R3, easeOut3(clamp01(q / 0.35)), WHITE, 1, 16);
      if (q < 0.6 && ((q * 40) | 0) % 3 !== 2) for (const [i, t] of ring.entries()) {
        const [sx, sy] = P(wx, wy, 1.0), [ex, ey] = P(t.x + 0.5, t.y + 0.5, 0.05), sd = seed + i * 13 + ((q * 30) | 0);
        additive(g, () => { bolt(g, sx, sy, ex, ey, B, 0.95, 5, sd, 7); bolt(g, sx, sy, ex, ey, WHITE, 0.95, 1.8, sd, 7); });
      }
      shards(g, wx, wy, q, 36 * many, R3 * 1.2, seed + 3, (px, py, ps, an, h) => flame(g, px, py, ps * 0.06, ps * 0.17, h > 0.5 ? A : HOT, 0.95 * (1 - q)));
      ringHits(g, others, A, env(q, 0.04, 0.1, 0.35, 0.7));
      break;
    }
    // 🔥💧 ระเหย: น้ำบนช่องเดือดพล่าน (ฟองแตก) → เสาไอน้ำร้อนพุ่งสูงจากช่อง ร้อนแดงที่โคน · ไอแผ่ทั่วช่อง
    case "vapor": {
      const q = p, k = env(q, 0, 0.04, 0.7, 1);
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(B, 0.5 * k)); quad(g, t.x, t.y, 1, 1, 0.012, rgba(A, 0.35 * clamp01(q / 0.3) * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(A, 0.95 * k), 4); }
      for (let i = 0; i < 26 * many; i++) {
        const h = hash01(seed + i), c = (q * 3.5 + h) % 1;
        const [px, py, ps] = P(e.at.x + 0.08 + hash01(seed + i * 3) * (n - 0.16), e.at.y + 0.08 + hash01(seed + i * 7) * (n - 0.16), 0.02 + c * 0.2);
        g.strokeStyle = rgba(WHITE, 0.9 * (1 - c) * k); g.lineWidth = 2; g.beginPath(); g.arc(px, py, ps * (0.03 + c * 0.06), 0, TAU); g.stroke();
      }
      additive(g, () => { const [cx, cy, cs] = P(wx, wy, 0.3); glow(g, cx, cy, cs * 1.8 * n, A, 0.85 * k); });
      for (let i = 0; i < 48 * many; i++) {
        const h = hash01(seed + 100 + i), c = clamp01(q * 1.2 - h * 0.25), sway = Math.sin(c * 5 + h * 9) * 0.2;
        const [px, py, ps] = P(wx + (h - 0.5) * 0.8 * n + sway, wy + (hash01(seed + 200 + i) - 0.5) * 0.8 * n, 0.2 + c * 4.2);
        dot(g, px, py, ps * (0.14 + c * 0.45), c < 0.18 ? "255,190,160" : STEAM, 0.6 * (1 - c) * k);
      }
      break;
    }
    // ❄️⚡ กัดเซาะ: ผลึกน้ำแข็งหุ้มตัวเป้า + รอยร้าว → สายฟ้าฟาดจากฟ้าลงกลางช่อง → ผลึกแตก + แผ่นเกราะกระจาย
    case "erode": {
      const STRIKE = 0.36, k = env(p, 0, 0.04, 0.82, 1);
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(A, 0.45 * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(B, 0.95 * k), 4); }
      if (p < STRIKE + 0.03) {
        const g1 = easeOut3(clamp01(p / 0.24));
        for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU; crystal(g, wx + Math.cos(an) * 0.34 * n, wy + Math.sin(an) * 0.34 * n, 0.15, (1.2 + hash01(seed + i) * 0.5) * g1, A, 0.92, -Math.cos(an) * 0.2); }
        const [cx, cy, cs] = P(wx, wy, 0.7), cr = clamp01((p - 0.18) / 0.15);
        g.strokeStyle = rgba(WHITE, 0.95 * cr); g.lineWidth = 2;
        for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU + hash01(seed + i); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * cs * 0.3, cy + Math.sin(an) * cs * 0.35); g.lineTo(cx + Math.cos(an + 0.2) * cs * 0.6 * cr, cy + Math.sin(an + 0.2) * cs * 0.7 * cr); g.stroke(); }
        if (p > STRIKE - 0.1) { const [tx, ty] = P(wx, wy, 7); additive(g, () => glow(g, tx, ty, s * 1.2, B, 0.8 * clamp01((p - STRIKE + 0.1) / 0.1))); }
      }
      if (p >= STRIKE - 0.02 && p < STRIKE + 0.22) skyBolt(g, wx, wy, 7, B, 1, 3.5, seed + ((p * 25) | 0));
      if (p >= STRIKE) {
        const q = (p - STRIKE) / (1 - STRIKE);
        additive(g, () => { glow(g, x, y, s * 3 * n, WHITE, 0.95 * env(q, 0, 0.02, 0.08, 0.3)); glow(g, x, y, s * 1.8 * n, B, 0.8 * (1 - q)); });
        shock(g, wx, wy, 0.75 * n, easeOut3(clamp01(q / 0.4)), B, 1, 10);
        shards(g, wx, wy, q, 38 * many, 1.8 * n, seed + 7, (px, py, ps, an, h) => {
          if (h > 0.45) flake(g, px, py, ps * 0.13, A, 0.95 * (1 - q), an);
          else { g.save(); g.translate(px, py); g.rotate(an + q * 9); g.fillStyle = rgba("175,190,210", 0.95 * (1 - q)); g.fillRect(-ps * 0.08, -ps * 0.05, ps * 0.16, ps * 0.1); g.strokeStyle = rgba(WHITE, 0.7 * (1 - q)); g.lineWidth = 1; g.strokeRect(-ps * 0.08, -ps * 0.05, ps * 0.16, ps * 0.1); g.restore(); }
        });
      }
      break;
    }
    // ❄️💧 เยือกแข็ง: คลื่นน้ำซัดม้วนขึ้นรอบตัว → แข็งตัวกลางอากาศเป็นหนามน้ำแข็งรอบขอบช่อง · ก้อนน้ำแข็งหุ้มตัว · ลายน้ำแข็งเกาะพื้น · เกล็ดหิมะวน
    case "freeze": {
      const k = env(p, 0, 0.04, 0.82, 1), wave = clamp01(p / 0.32), fz = easeOut3(clamp01((p - 0.22) / 0.28));
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(B, 0.4 * (1 - fz) * k)); quad(g, t.x, t.y, 1, 1, 0.012, rgba(A, 0.6 * fz * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(WHITE, 0.95 * k), 4); }
      g.strokeStyle = rgba(WHITE, 0.85 * fz * k); g.lineWidth = 1.6;
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU, L = 0.5 * n * fz, [ax, ay] = P(wx, wy, 0.02), [bx, by] = P(wx + Math.cos(an) * L, wy + Math.sin(an) * L, 0.02), [cx, cy] = P(wx + Math.cos(an + 0.25) * L * 0.6, wy + Math.sin(an + 0.25) * L * 0.6, 0.02);
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.moveTo((ax + bx) / 2, (ay + by) / 2); g.lineTo(cx, cy); g.stroke();
      }
      if (p < 0.45) for (let i = 0; i < 26 * many; i++) {
        const an = (i / 26) * TAU, up = Math.sin(wave * Math.PI) * 1.8 * (0.6 + hash01(seed + i) * 0.6);
        const [px, py, ps] = P(wx + Math.cos(an) * 0.5 * n, wy + Math.sin(an) * 0.5 * n, up);
        drop(g, px, py, ps * 0.08, B, 0.95 * (1 - fz));
      }
      for (let i = 0; i < 12; i++) {
        const an = (i / 12) * TAU + 0.3, up = easeOut3(clamp01((p - 0.24 - i * 0.01) / 0.18));
        crystal(g, wx + Math.cos(an) * 0.5 * n, wy + Math.sin(an) * 0.5 * n, 0.12, (0.9 + hash01(seed + i) * 0.9) * up, A, 0.95 * k, Math.cos(an) * 0.3);
      }
      if (fz > 0) {
        const [bx, by, bs] = P(wx, wy, 0.6), w = bs * 0.55 * n * fz, h = bs * 0.9 * n * fz;
        g.fillStyle = rgba(A, 0.42 * k); g.strokeStyle = rgba(WHITE, 0.95 * k); g.lineWidth = 3;
        g.beginPath(); g.moveTo(bx, by - h); g.lineTo(bx + w, by - h * 0.35); g.lineTo(bx + w * 0.85, by + h * 0.6); g.lineTo(bx - w * 0.85, by + h * 0.6); g.lineTo(bx - w, by - h * 0.35); g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = rgba(WHITE, 0.65 * k); g.lineWidth = 1.5; g.beginPath(); g.moveTo(bx - w * 0.55, by - h * 0.6); g.lineTo(bx - w * 0.2, by + h * 0.4); g.moveTo(bx + w * 0.3, by - h * 0.5); g.lineTo(bx + w * 0.5, by); g.stroke();
        additive(g, () => glow(g, bx, by, bs * 1.2 * n, A, 0.5 * env(p, 0.22, 0.3, 0.5, 0.9)));
      }
      for (let i = 0; i < 24 * many; i++) {
        const h = hash01(seed + 300 + i), an = h * TAU + p * 7, rr = 0.55 + h * 0.6;
        const [px, py, ps] = P(wx + Math.cos(an) * rr * n, wy + Math.sin(an) * rr * n, 0.3 + h * 1.8 - p * 0.6);
        flake(g, px, py, ps * 0.08, A, 0.95 * k, an);
      }
      break;
    }
    // 🪨 ตกผลึก (หิน + คราบใดก็ได้): คราบสีเดิมถูกดูดลงพื้น → ผลึกหินสีทรายงอกล้อมตัวเป็นกรงแล้วแข็งค้าง → แตกเป็นฝุ่น
    case "crystal": {
      const k = env(p, 0, 0.05, 0.8, 1), sink = clamp01(p / 0.3), grow = easeOut3(clamp01((p - 0.18) / 0.3));
      const ROCK = RGB.rock;
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(A, 0.45 * (1 - sink) * k)); quad(g, t.x, t.y, 1, 1, 0.012, rgba(ROCK, 0.5 * grow * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(ROCK, 0.9 * k), 3); }
      if (p < 0.4) for (let i = 0; i < 18 * many; i++) {
        const an = (i / 18) * TAU, h = hash01(seed + i), down = 1.6 * (1 - sink) * (0.5 + h * 0.6);
        const [px, py, ps] = P(wx + Math.cos(an) * 0.45 * n, wy + Math.sin(an) * 0.45 * n, down);
        drop(g, px, py, ps * 0.07, A, 0.9 * (1 - sink));
      }
      for (let i = 0; i < 10; i++) {
        const an = (i / 10) * TAU + 0.2, up = easeOut3(clamp01((p - 0.18 - i * 0.012) / 0.2));
        crystal(g, wx + Math.cos(an) * 0.48 * n, wy + Math.sin(an) * 0.48 * n, 0.14, (1 + hash01(seed + 40 + i) * 0.8) * up, ROCK, 0.95 * k, Math.cos(an) * 0.25);
      }
      if (grow > 0) { const [bx, by, bs] = P(wx, wy, 0.6); additive(g, () => glow(g, bx, by, bs * 1.1 * n, ROCK, 0.45 * env(p, 0.2, 0.3, 0.55, 0.9))); }
      if (p > 0.75) for (let i = 0; i < 20 * many; i++) {
        const h = hash01(seed + 200 + i), an = h * TAU, rr = 0.4 + (p - 0.75) * 3 * (0.5 + h);
        const [px, py, ps] = P(wx + Math.cos(an) * rr * n * 0.5, wy + Math.sin(an) * rr * n * 0.5, 0.2 + h * 0.8);
        drop(g, px, py, ps * 0.05, ROCK, 0.8 * k);
      }
      break;
    }
    // ⚡💧 นำไฟฟ้า: แอ่งน้ำแผ่ทั้งช่อง → ไฟฟ้าวิ่งบนผิวน้ำ → สายฟ้าหลายเส้นแทงทะลุตัวขึ้นฟ้า · หมากสว่างวาบจากข้างใน · ประกายกระเด็น
    case "conduct": {
      const k = env(p, 0, 0.04, 0.82, 1), pool = easeOut3(clamp01(p / 0.2));
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(B, 0.55 * pool * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(A, 0.95 * k), 4); }
      if (((p * 50) | 0) % 2 === 0) for (let i = 0; i < 12 * many; i++) {
        const a0 = hash01(seed + i + ((p * 12) | 0)) * TAU, a1 = a0 + 1 + hash01(seed + i * 3) * 2;
        const [sx, sy] = P(wx + Math.cos(a0) * 0.48 * n, wy + Math.sin(a0) * 0.48 * n, 0.03), [ex, ey] = P(wx + Math.cos(a1) * 0.2 * n, wy + Math.sin(a1) * 0.2 * n, 0.03);
        additive(g, () => bolt(g, sx, sy, ex, ey, A, 0.95, 3, seed + i * 5 + ((p * 40) | 0), 5));
      }
      if (p > 0.3 && p < 0.72) for (let i = 0; i < 4; i++) {
        const [bx, by] = P(wx + (hash01(seed + i) - 0.5) * 0.6 * n, wy + (hash01(seed + i * 2) - 0.5) * 0.6 * n, 0.05), [tx, ty] = P(wx + (hash01(seed + i * 4) - 0.5) * 0.6, wy, 5);
        const sd = seed + i * 17 + ((p * 30) | 0);
        additive(g, () => { bolt(g, bx, by, tx, ty, A, 0.95, 7, sd, 10); bolt(g, bx, by, tx, ty, WHITE, 0.95, 2.4, sd, 10); });
      }
      additive(g, () => { glow(g, x, y, s * 2.4 * n, A, 0.95 * env(p, 0.28, 0.36, 0.55, 0.85)); glow(g, x, y, s * 1.2 * n, WHITE, 0.95 * env(p, 0.3, 0.36, 0.45, 0.62)); });
      shock(g, wx, wy, 0.75 * n, easeOut3(clamp01((p - 0.32) / 0.35)), A, 1, 10);
      shards(g, wx, wy, clamp01((p - 0.33) / 0.67), 30 * many, 1.6 * n, seed + 11, (px, py, ps, an, h) => dot(g, px, py, ps * 0.05, h > 0.5 ? A : WHITE, 0.95 * (1 - p)));
      break;
    }
    // 🌪️ พัดพา: ทอร์นาโดสูงหมุนที่เป้า ดูดอนุภาคธาตุขึ้นไป แล้วเหวี่ยงไปลงตัว/ช่องรอบข้าง · พื้น 3×3 เป็นลม
    // ☠️🔥 หมอกพิษ: ไฟจุดพิษ → ควันเขียวม่วงพวยพุ่งเต็ม 3×3 แล้วแผ่ค้าง (หมอกที่ค้างวาดจาก state — masterFieldFx)
    case "fog": {
      const k = env(p, 0, 0.08, 0.7, 1), grow = easeOut3(clamp01(p / 0.4));
      for (const t of [...own, ...ring]) quad(g, t.x, t.y, 1, 1, 0.01, rgba(TOX, 0.22 * k));
      quadStroke(g, e.at.x - 1, e.at.y - 1, n + 2, n + 2, 0.02, rgba(TOX, 0.8 * k), 3);
      for (let i = 0; i < 26 * many; i++) {
        const h = hash01(seed + i), an = h * TAU, r = (0.2 + hash01(seed + i * 7) * 1.4) * grow, z = 0.2 + hash01(seed + i * 3) * 1.6 * grow + p * 0.6;
        const [px, py, ps] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, z);
        glow(g, px, py, ps * (0.35 + h * 0.4), i % 3 ? TOX : MIASMA, 0.5 * k);
      }
      additive(g, () => { const [fx, fy, fs] = P(wx, wy, 0.4); glow(g, fx, fy, fs * 1.4 * (1 - p), RGB.fire, 0.8 * env(p, 0, 0.03, 0.15, 0.35)); });
      break;
    }
    // ☠️⚡ กระตุ้น: ประกายเขียวเหลืองวิ่งรอบตัว + ฟองพิษเดือด
    case "stir": {
      const k = env(p, 0, 0.05, 0.75, 1);
      additive(g, () => {
        glow(g, x, y, s * 1.3 * n, TOX, 0.5 * k);
        for (let i = 0; i < 14 * many; i++) {
          const h = hash01(seed + i), an = h * TAU + p * 9, r = 0.35 * n + h * 0.3;
          const [ax, ay] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, 0.2 + h * 1.2);
          const [bx, by] = P(wx + Math.cos(an + 0.5) * r, wy + Math.sin(an + 0.5) * r, 0.3 + h * 1.2);
          g.strokeStyle = rgba(i % 2 ? RGB.bolt : TOX, 0.9 * k); g.lineWidth = 2.2; g.beginPath(); g.moveTo(ax, ay); g.lineTo((ax + bx) / 2 + (h - 0.5) * 10, (ay + by) / 2 - 6); g.lineTo(bx, by); g.stroke();
        }
      });
      for (let i = 0; i < 12 * many; i++) {
        const h = hash01(seed + i * 5), q = (p * 2 + h) % 1, an = h * TAU;
        const [px, py, ps] = P(wx + Math.cos(an) * 0.3 * n, wy + Math.sin(an) * 0.3 * n, 0.2 + q * 1.4);
        g.strokeStyle = rgba(TOX, 0.8 * k * (1 - q)); g.lineWidth = 1.5; g.beginPath(); g.arc(px, py, Math.max(2, ps * 0.06), 0, TAU); g.stroke();
      }
      break;
    }
    // ☠️🌪️ กระจายพิษ: ลมหมุนหอบละอองพิษ แล้วยิงหยดพิษไปศัตรูในกรอบ 5×5
    case "spread": {
      const k = env(p, 0, 0.05, 0.8, 1), spin = p * TAU * 3;
      quadStroke(g, e.at.x - 2, e.at.y - 2, n + 4, n + 4, 0.02, rgba(TOX, 0.75 * k), 3);
      for (let j = 0; j < 8; j++) { gEllipse(g, wx, wy, (0.3 + j * 0.25) * n, j * 0.35, 36); g.strokeStyle = rgba(j % 2 ? TOX : RGB.wind, (0.7 - j * 0.06) * k); g.lineWidth = 3; g.stroke(); }
      for (const [ox, oy] of others) {
        const q = clamp01((p - 0.2) / 0.45);
        const mx = wx + (ox - wx) * q, my = wy + (oy - wy) * q, z = 0.4 + Math.sin(q * Math.PI) * 1.4;
        const [px, py, ps] = P(mx, my, z);
        glow(g, px, py, ps * 0.25, TOX, 0.95 * k);
        if (q >= 1) { const [hx, hy, hs] = P(ox, oy, 0.4); glow(g, hx, hy, hs * 0.6 * (1 - clamp01((p - 0.65) / 0.3)), TOX, 0.8); }
      }
      for (let i = 0; i < 20 * many; i++) {
        const h = hash01(seed + i), an = spin + h * TAU, r = (0.2 + h * 0.9) * n;
        const [px, py, ps] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, h * 2.2);
        g.fillStyle = rgba(TOX, 0.8 * k); g.beginPath(); g.arc(px, py, Math.max(1.5, ps * 0.04), 0, TAU); g.fill();
      }
      break;
    }
    // ✨🌑 หลุมดำ: แสงกับความมืดชนกัน → จุดดำยุบตัว วงแสงม่วงทองหมุนเข้า (หลุมที่ค้างวาดจาก state — masterFieldFx)
    case "hole": {
      const k = env(p, 0, 0.06, 0.8, 1), shrink = 1 - easeOut3(clamp01(p / 0.5));
      additive(g, () => {
        glow(g, x, y, s * (2.5 * shrink + 0.6), RGB.light, 0.8 * k);
        for (let j = 0; j < 5; j++) { gEllipse(g, wx, wy, (2.4 - j * 0.4) * (0.4 + shrink * 0.6), 0.6, 44); g.strokeStyle = rgba(j % 2 ? RGB.dark : RGB.light, 0.8 * k); g.lineWidth = 3; g.stroke(); }
      });
      const [cx, cy, cs] = P(wx, wy, 0.6);
      g.fillStyle = rgba(VOID, 0.95 * k); g.beginPath(); g.arc(cx, cy, cs * 0.35 * (1 - shrink * 0.5), 0, TAU); g.fill();
      break;
    }
    // ✨✨ แสงจ้า: ดาวแสงขาวระเบิดที่ตา — แฉกยาวเต็มจอสั้นๆ + วงทอง
    case "glare": {
      const k = env(p, 0, 0.04, 0.5, 1), [hx, hy, hs] = P(wx, wy, 1.0);
      additive(g, () => {
        glow(g, hx, hy, hs * 3.2 * k, RGB.light, 0.95 * k, WHITE);
        g.strokeStyle = rgba(WHITE, 0.9 * k); g.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const an = i * (TAU / 8) + p * 0.6, L = hs * (i % 2 ? 2.2 : 4.5) * k;
          g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(an) * L, hy + Math.sin(an) * L); g.stroke();
        }
      });
      gEllipse(g, wx, wy, 0.8 * n * (0.5 + p), 0.05, 40); g.strokeStyle = rgba(RGB.light, 0.8 * k); g.lineWidth = 3; g.stroke();
      break;
    }
    case "swirl": {
      // พัดพา (ปรับ 2026-12-07 — ผู้ใช้: "ไม่เคยเห็นเอฟเฟกต์ตอนลมทำปฏิกิริยากับหลายธาตุพร้อมกัน")
      //  ทอร์นาโดสูง เกลียวสีแยกตามธาตุที่ถูกพัด (els) · ไอคอนธาตุโคจรรอบเสา · ลำธาตุโค้งพุ่งไปหาทุกคนที่โดนพัด สีตามธาตุ · วงกระแทกตอนถึง
      const W = RGB.wind, k = env(p, 0, 0.05, 0.8, 1), grow = easeOut3(clamp01(p / 0.25)), spin = p * TAU * 3.6;
      const els = (Array.isArray(e.els) && e.els.length ? e.els : [e.b]).filter((x) => RGB[x]);
      const COLS = els.length ? els.map((x) => RGB[x]) : [B];
      const R = 2; // รัศมีพัดพา (server SWIRL_RING)
      quadStroke(g, e.at.x - R, e.at.y - R, n + R * 2, n + R * 2, 0.02, rgba(W, 0.55 * k), 3);
      for (const t of [...own, ...ring]) quad(g, t.x, t.y, 1, 1, 0.01, rgba(W, 0.22 * k));
      // วงลมกวาดพื้น — แต่ละธาตุหนึ่งเกลียว
      COLS.forEach((C, ci) => {
        for (let i = 0; i < 2; i++) {
          g.strokeStyle = rgba(i ? WHITE : C, (i ? 0.5 : 0.85) * k); g.lineWidth = i ? 2 : 3.5; g.beginPath();
          for (let j = 0; j <= 30; j++) {
            const q = j / 30, an = spin + ci * (TAU / COLS.length) + i * 0.6 + q * 4, r = 0.3 + q * (n / 2 + R + 0.4);
            const [px, py] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, 0.03);
            if (j) g.lineTo(px, py); else g.moveTo(px, py);
          }
          g.stroke();
        }
      });
      // เสาทอร์นาโด: วงซ้อนสลับสีธาตุ
      for (let j = 0; j < 14; j++) {
        const z = (j / 13) * 4.6 * grow, r = (0.18 + (j / 13) * 1.25) * n, off = Math.sin(spin + j * 0.7) * 0.18;
        gEllipse(g, wx + off, wy, r, z, 40);
        g.strokeStyle = rgba(j % 3 === 2 ? WHITE : COLS[j % COLS.length], (0.9 - j * 0.035) * k); g.lineWidth = 4; g.stroke();
      }
      // ริบบิ้นธาตุไต่ขึ้นตามเสา (เรืองแสง)
      additive(g, () => COLS.forEach((C, ci) => {
        g.beginPath();
        for (let j = 0; j <= 40; j++) {
          const q = j / 40, z = q * 4.4 * grow, an = spin * 1.3 + ci * (TAU / COLS.length) + q * 9, r = (0.2 + q * 1.15) * n;
          const [px, py] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, z);
          if (j) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.strokeStyle = rgba(C, 0.9 * k); g.lineWidth = 5; g.shadowColor = rgba(C, 1); g.shadowBlur = s * 0.35; g.stroke(); g.shadowBlur = 0;
      }));
      // อนุภาคสีธาตุหมุนขึ้น
      for (let i = 0; i < 46 * many; i++) {
        const h = hash01(seed + i), z = ((p * 1.6 + h) % 1) * 4.4 * grow, an = spin * 1.5 + h * TAU, r = (0.18 + z / 4) * n;
        const [px, py, ps] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, z);
        dot(g, px, py, ps * 0.07, i % 4 === 3 ? W : COLS[i % COLS.length], 0.95 * k);
      }
      // ไอคอนธาตุโคจรรอบเสา
      if (!lowQ) {
        const ICON = { fire: "🔥", ice: "❄️", bolt: "⚡", water: "💧", poison: "☠️", light: "✨", dark: "🌑" };
        els.forEach((el, ci) => {
          const an = spin * 0.7 + ci * (TAU / els.length), [px, py, ps] = P(wx + Math.cos(an) * 1.2 * n, wy + Math.sin(an) * 0.8 * n, 1.6 + Math.sin(spin + ci) * 0.4);
          g.globalAlpha = k; g.font = `${Math.max(14, ps * 0.42)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(ICON[el] || "", px, py); g.globalAlpha = 1;
        });
      }
      // ลำธาตุพุ่งไปหาทุกคนที่โดนพัด (สีวนตามธาตุ) + วงกระแทกตอนถึง
      const travel = clamp01((p - 0.3) / 0.45);
      const dests = others.length ? others : ring.filter((_, i) => i % 2 === 1).map((t) => [t.x + 0.5, t.y + 0.5]);
      dests.forEach(([ox, oy], di) => {
        if (travel <= 0) return;
        const C = COLS[di % COLS.length];
        additive(g, () => {
          g.beginPath();
          for (let j = 0; j <= 20; j++) {
            const c = (j / 20) * travel, [px, py] = P(wx + (ox - wx) * c, wy + (oy - wy) * c, 3.2 * (1 - c) + Math.sin(c * Math.PI) * 1.2);
            if (j) g.lineTo(px, py); else g.moveTo(px, py);
          }
          g.strokeStyle = rgba(C, 0.85 * (1 - clamp01((p - 0.8) / 0.2))); g.lineWidth = 4; g.shadowColor = rgba(C, 1); g.shadowBlur = s * 0.3; g.stroke(); g.shadowBlur = 0;
        });
        for (let i = 0; i < 8 * many; i++) {
          const h = hash01(seed + i + ox * 3 + oy), c = clamp01(travel - h * 0.2);
          const [px, py, ps] = P(wx + (ox - wx) * c, wy + (oy - wy) * c, 3.2 * (1 - c) + Math.sin(c * Math.PI) * 1.2);
          dot(g, px, py, ps * 0.09, COLS[(i + di) % COLS.length], 0.95);
        }
        if (travel > 0.85) {
          const hit = clamp01((travel - 0.85) / 0.15), [qx, qy, qs] = P(ox, oy, 0.4);
          additive(g, () => glow(g, qx, qy, qs * (1 + hit * 0.6), C, 0.95 * (1 - p)));
          gEllipse(g, ox, oy, 0.3 + hit * 0.45, 0.03, 32); g.strokeStyle = rgba(C, 0.95 * (1 - p)); g.lineWidth = 4; g.stroke();
        }
      });
      break;
    }
    // ---- ธาตุพืช 🌿 (server/element.js · ผู้ใช้ 2026-12-08) ----
    // เบ่งบาน 🌿💧: ฟองน้ำเขียวพองขึ้น → ดอกไม้บานกลางช่อง (เมล็ดวาดค้างบนกระดาน — drawSeeds)
    // เมล็ดแตก (seedBurst) / เบ่งบานเพลิง (burgeon): ดอกระเบิดเป็นกลีบ + คลื่นกระแทกตามรัศมี (e.r)
    // เร่งปฏิกิริยา / ทวีกระแส / แผ่ขยาย: วงใบไม้หมุน + ประกาย · เผาไหม้: ไฟเขียวส้มรอบตัว · ไฟลามทุ่ง (flowerFire): ไฟบนช่องพุ่ม (e.tiles)
    case "bloom": case "seedBurst": case "burgeon": {
      const k = env(p, 0, 0.05, 0.75, 1), R = e.rx === "burgeon" ? 2.2 : e.rx === "seedBurst" ? 1.5 : 0.7 * n;
      const core = e.rx === "burgeon" ? RGB.fire : LEAF;
      for (const t of own) quad(g, t.x, t.y, 1, 1, 0.01, rgba(LEAF, 0.35 * k));
      additive(g, () => { glow(g, x, y, s * (1.2 + R) * n, core, 0.8 * env(p, 0.05, 0.15, 0.4, 0.8)); glow(g, x, y, s * 0.9, WHITE, 0.7 * env(p, 0.1, 0.18, 0.3, 0.5)); });
      if (e.rx !== "bloom") shock(g, wx, wy, R, easeOut3(clamp01((p - 0.12) / 0.6)), core, 1, 10);
      const petals = (e.rx === "bloom" ? 10 : 22) * many;
      shards(g, wx, wy, clamp01(p / 0.9), petals, R, seed + 5, (px, py, ps, an, h) => {
        g.save(); g.translate(px, py); g.rotate(an + p * 6); g.fillStyle = rgba(h > 0.6 ? LEAF_HI : h > 0.3 ? LEAF : SEED_GOLD, 0.95 * (1 - p));
        g.beginPath(); g.ellipse(0, 0, Math.max(2, ps * 0.09), Math.max(1, ps * 0.04), 0, 0, TAU); g.fill(); g.restore();
      });
      break;
    }
    case "hyperbloom": {
      const k = env(p, 0, 0.05, 0.7, 1);
      additive(g, () => { glow(g, x, y, s * 1.6 * n, LEAF, 0.85 * k); glow(g, x, y, s * 0.8, RGB.bolt, 0.9 * env(p, 0, 0.08, 0.3, 0.6)); });
      shock(g, wx, wy, 1, easeOut3(clamp01(p / 0.6)), LEAF, 1, 8);
      shards(g, wx, wy, clamp01(p / 0.8), 16 * many, 1.2, seed + 9, (px, py, ps, an, h) => dot(g, px, py, ps * 0.05, h > 0.5 ? LEAF_HI : RGB.bolt, 0.95 * (1 - p)));
      break;
    }
    case "quicken": case "aggravate": case "spread_plant": {
      const k = env(p, 0, 0.05, 0.75, 1), hot = e.rx === "aggravate" ? RGB.bolt : e.rx === "spread_plant" ? LEAF_HI : LEAF;
      for (const t of own) { quad(g, t.x, t.y, 1, 1, 0.01, rgba(LEAF, 0.3 * k)); quadStroke(g, t.x, t.y, 1, 1, 0.02, rgba(hot, 0.95 * k), 4); }
      additive(g, () => {
        glow(g, x, y, s * 1.4 * n, hot, 0.6 * k);
        for (let i = 0; i < 12 * many; i++) {
          const h = hash01(seed + i), an = h * TAU + p * 8, r = 0.35 * n + h * 0.25;
          const [ax, ay] = P(wx + Math.cos(an) * r, wy + Math.sin(an) * r, 0.2 + h * 1.1);
          g.fillStyle = rgba(i % 3 ? LEAF : RGB.bolt, 0.9 * k); g.beginPath(); g.ellipse(ax, ay, 5, 2.4, an, 0, TAU); g.fill();
        }
      });
      if (e.rx !== "quicken") shards(g, wx, wy, clamp01(p / 0.7), 18 * many, 0.9 * n, seed + 3, (px, py, ps, an, h) => dot(g, px, py, ps * 0.05, h > 0.5 ? hot : WHITE, 0.95 * (1 - p)));
      break;
    }
    // เผาไหม้ (ออกแบบใหม่ ผู้ใช้ 2026-12-08): พืชติดไฟ — พื้นไหม้เกรียมดำขยายออก · เปลวไฟซ้อน 4 ชั้น (ฐานเขียว → ส้มแดง → เหลือง → แกนขาว) สั่นไหว
    //  ใบไม้เขียวลอยขึ้นแล้วไหม้เป็นส้ม→ดำ · สะเก็ดไฟพุ่ง · ควันท้ายฉาก · ไฟลามทุ่ง (flowerFire) = ไล่ติดทีละช่องตามระยะจากจุดเริ่ม
    case "burning": case "flowerFire": {
      const spread = e.rx === "flowerFire";
      const tiles = spread && Array.isArray(e.tiles) ? e.tiles : [...own, ...ring];
      const ox = e.at.x, oy = e.at.y;
      const maxD = Math.max(1, ...tiles.map((t) => Math.abs(t.x - ox) + Math.abs(t.y - oy)));
      for (const t of tiles) {
        const d = Math.abs(t.x - ox) + Math.abs(t.y - oy);
        const t0 = spread ? (d / maxD) * 0.35 : own.some((o) => o.x === t.x && o.y === t.y) ? 0 : 0.08;
        const q = clamp01((p - t0) / (1 - t0));
        if (q <= 0) continue;
        const k = env(q, 0, 0.08, 0.7, 1), grow = easeOut3(clamp01(q / 0.25));
        const cx = t.x + 0.5, cy = t.y + 0.5, sd = seed + t.x * 31 + t.y * 17;
        // พื้นไหม้เกรียม + ขอบถ่านแดง
        gEllipse(g, cx, cy, 0.48 * grow, 0.008, 28); g.fillStyle = rgba("35,20,12", 0.55 * k); g.fill();
        gEllipse(g, cx, cy, 0.48 * grow, 0.008, 28); g.strokeStyle = rgba("255,110,40", 0.7 * k); g.lineWidth = 2.5; g.stroke();
        // เปลวไฟ 3–5 ลิ้นต่อช่อง ซ้อน 4 ชั้น
        const tongues = lowQ ? 2 : 4;
        for (let i = 0; i < tongues; i++) {
          const h = hash01(sd + i), fl = REDUCED ? 1 : 0.8 + 0.2 * Math.sin(p * 40 + h * 20) + 0.1 * Math.sin(p * 67 + i);
          const [fx0, fy0, fs] = P(cx + (h - 0.5) * 0.55, cy + (hash01(sd + i * 3) - 0.5) * 0.45, 0.01);
          const H = fs * (0.5 + h * 0.35) * grow * fl * (1 - 0.6 * clamp01((q - 0.7) / 0.3)), W = fs * (0.13 + h * 0.06);
          flame(g, fx0, fy0, W * 1.25, H * 1.05, LEAF, 0.55 * k);
          flame(g, fx0, fy0 - H * 0.04, W, H, "230,60,25", 0.85 * k);
          flame(g, fx0, fy0 - H * 0.02, W * 0.7, H * 0.72, "255,150,40", 0.9 * k);
          additive(g, () => flame(g, fx0, fy0, W * 0.38, H * 0.42, "255,240,170", 0.9 * k));
        }
        // ใบไม้ติดไฟลอยขึ้น (เขียว → ส้ม → ดำ)
        if (!lowQ) for (let i = 0; i < 3; i++) {
          const h = hash01(sd + 50 + i), c = (q * 1.6 + h) % 1, an = h * TAU + c * 4;
          const [lx, ly, ls] = P(cx + Math.cos(an) * 0.25, cy + Math.sin(an) * 0.25, 0.1 + c * 1.3);
          const col = c < 0.35 ? "110,200,70" : c < 0.7 ? "255,140,40" : "50,35,25";
          g.save(); g.translate(lx, ly); g.rotate(an * 2); g.fillStyle = rgba(col, 0.9 * k * (1 - c * 0.6));
          g.beginPath(); g.ellipse(0, 0, Math.max(2.5, ls * 0.07), Math.max(1.2, ls * 0.03), 0, 0, TAU); g.fill(); g.restore();
        }
        // สะเก็ดไฟ
        if (!lowQ) additive(g, () => {
          for (let i = 0; i < 5; i++) {
            const h = hash01(sd + 90 + i), c = (q * 2.4 + h) % 1;
            const [px, py, ps] = P(cx + (h - 0.5) * 0.6 + Math.sin(c * 6 + h * 9) * 0.08, cy + (hash01(sd + i) - 0.5) * 0.5, 0.2 + c * 1.8);
            dot(g, px, py, ps * 0.025, i % 2 ? "255,200,90" : "255,120,40", 0.95 * k * (1 - c));
          }
        });
        // ควันท้ายฉาก
        if (q > 0.55) for (let i = 0; i < (lowQ ? 1 : 3); i++) {
          const h = hash01(sd + 130 + i), c = clamp01((q - 0.55) / 0.45);
          const [mx, my, ms] = P(cx + (h - 0.5) * 0.4, cy, 0.6 + c * 1.4 + h * 0.3);
          glow(g, mx, my, ms * (0.25 + c * 0.35), "70,60,55", 0.35 * (1 - c));
        }
      }
      additive(g, () => glow(g, x, y, s * 1.6 * n, "255,120,40", 0.5 * env(p, 0, 0.08, 0.6, 1)));
      break;
    }
    default: break;
  }
  g.restore();
}
