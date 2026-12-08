// ============================================================
//  เอฟเฟกต์ระบบธาตุบนกระดาน (server/element.js · GRID_PLAN §8.7 — ผู้ใช้อนุมัติแนวเอฟเฟกต์ 2026-11-14)
//
//  ผลค้างบนตัว (u.elem จาก BoardStage = คราบธาตุ fire/ice/bolt/water):
//   back  = วงแสงสีธาตุใต้ฐาน เต้นช้าๆ + อนุภาค (สะเก็ดไฟลอยขึ้น / เกล็ดน้ำแข็ง+ไอเย็น / ประกายไฟฟ้า / หยดน้ำไหล)
//   front = ป้ายไอคอนธาตุมุมขวาบนของหมาก
//  เหตุการณ์ (socket):
//   elemReact { key, name, a, b, id, at, ring, size } → elReact (ชนิดเก็บใน rx) (ฉากปฏิกิริยา ~1 วิ ตามชนิด) + elName (ป้ายชื่อเด้ง)
//   elemBomb  { from, to, el, tiles, hits }           → elBomb (ลูกระเบิดโค้ง → วงธาตุ 3×3)
//   elemAura  { id, el }                               → elAura (ติดคราบ: วงสีวาบที่ฐาน)
//  lowQ = ตัดอนุภาค · ลดการเคลื่อนไหว = นิ่ง
// ============================================================
import { P, gEllipse, glow } from "./boardGeo";
import { elReact } from "./elementReactFx";
import { elBombFx } from "./elementBombFx"; // ระเบิดธาตุ รอบ 2 // ฉากปฏิกิริยา (รอบ 2 — อิงขนาดช่องจริง)

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;

export const EL_RGB = { plant: "110,200,70", fire: "255,122,61", ice: "143,216,255", bolt: "255,216,74", water: "74,163,255", wind: "127,224,181", poison: "125,220,74", light: "255,236,160", dark: "138,92,255", rock: "214,170,98" };
const EL_ICON = { plant: "🌿", fire: "🔥", ice: "❄️", bolt: "⚡", water: "💧", wind: "🌪️", poison: "☠️", light: "✨", dark: "🌑" };
const WHITE = "255,255,255", STEAM = "235,240,245";

export const ELEM_FX_DUR = { elReact: 1800, elName: 1800, elBomb: 2000, elAura: 800, elLink: 750, elTouch: 1100 };
export const isElemFx = (kind) => typeof kind === "string" && (kind in ELEM_FX_DUR);

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const env = (p, a, b, c, d) => (p < a || p > d ? 0 : p < b ? (p - a) / (b - a || 1) : p <= c ? 1 : 1 - (p - c) / (d - c || 1));
const hash01 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rgba = (c, a) => `rgba(${c},${a})`;
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const mid = (t, n = 1) => [t.x + Math.max(1, n | 0) / 2, t.y + Math.max(1, n | 0) / 2];
const additive = (g, fn) => { g.globalCompositeOperation = "lighter"; fn(); g.globalCompositeOperation = "source-over"; };

// ---------- ผลค้างบนตัว ----------
export function elemUnitBack(g, u, now, wx, wy) {
  const el = u.elem, rgb = EL_RGB[el];
  if (!rgb) return;
  const K = u.k || 1, t = REDUCED ? 0 : now;
  const pulse = REDUCED ? 0.8 : 0.62 + 0.38 * Math.sin(t / 420);
  g.save();
  gEllipse(g, wx, wy, 0.5 * K, 0.012, 36); g.fillStyle = rgba(rgb, 0.16 * pulse); g.fill();
  gEllipse(g, wx, wy, 0.5 * K, 0.012, 36); g.strokeStyle = rgba(rgb, 0.85 * pulse); g.lineWidth = 2; g.stroke();
  const [x, y, s] = P(wx, wy, 0.3);
  additive(g, () => glow(g, x, y, s * 0.75 * K, rgb, 0.22 * pulse));
  if (!u.lowQ && !REDUCED) {
    const seed = ((u.id && String(u.id).length) || 1) * 13;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const h = hash01(seed + i), an = h * TAU + t / 1600;
      if (el === "fire") { // สะเก็ดไฟลอยขึ้น
        const q = ((t / 1300 + h) % 1), rr = 0.22 + h * 0.2;
        const [px, py, ps] = P(wx + Math.cos(an) * rr * K, wy + Math.sin(an) * rr * K, 0.15 + q * 1.1);
        g.fillStyle = rgba(i % 2 ? "255,200,90" : rgb, 0.85 * (1 - q)); g.beginPath(); g.arc(px, py, Math.max(1, ps * 0.035), 0, TAU); g.fill();
      } else if (el === "ice") { // เกล็ดน้ำแข็งเกาะขอบ + ไอเย็นลอยต่ำ
        const [px, py, ps] = P(wx + Math.cos(an) * 0.42 * K, wy + Math.sin(an) * 0.42 * K, 0.1 + 0.25 * hash01(seed + i * 3));
        flake(g, px, py, ps * 0.07, rgb, 0.8 * pulse, an);
        const q = ((t / 2400 + h) % 1), [mx, my, ms] = P(wx + Math.cos(an) * (0.3 + q * 0.3) * K, wy + Math.sin(an) * (0.3 + q * 0.3) * K, 0.05);
        additive(g, () => glow(g, mx, my, ms * 0.18, STEAM, 0.12 * (1 - q)));
      } else if (el === "bolt") { // ประกายไฟฟ้าแลบเป็นช่วงๆ
        if (((t / 140 + i * 3) | 0) % 5 !== 0) continue;
        const [ax, ay, as] = P(wx + Math.cos(an) * 0.4 * K, wy + Math.sin(an) * 0.4 * K, 0.2 + h * 0.6);
        zap(g, ax, ay, as * 0.22, rgb, 0.95, seed + i + ((t / 140) | 0));
      } else if (el === "water") { // หยดน้ำไหลลง
        const q = ((t / 1500 + h) % 1), rr = 0.3 + h * 0.15;
        const [px, py, ps] = P(wx + Math.cos(an) * rr * K, wy + Math.sin(an) * rr * K, 1.0 - q * 0.9);
        drop(g, px, py, ps * 0.05, rgb, 0.8 * (1 - q * 0.6));
      } else if (el === "plant") { // ใบไม้หมุนวนรอบตัวช้าๆ
        const q = ((t / 2600 + h) % 1), an2 = an + q * TAU;
        const [px, py, ps] = P(wx + Math.cos(an2) * 0.42 * K, wy + Math.sin(an2) * 0.42 * K, 0.15 + Math.sin(q * Math.PI) * 0.6);
        g.save(); g.translate(px, py); g.rotate(an2 * 2); g.fillStyle = rgba(i % 2 ? "200,255,150" : rgb, 0.85); g.beginPath(); g.ellipse(0, 0, Math.max(2.5, ps * 0.06), Math.max(1.2, ps * 0.025), 0, 0, TAU); g.fill(); g.restore();
      }
    }
  }
  g.restore();
}
export function elemUnitFront(g, u, bx, hy, hexR) {
  const el = u.elem;
  if (!EL_RGB[el]) return;
  const r = Math.max(8, hexR * 0.32), x = bx + hexR * 0.78, y = hy - hexR * 0.78;
  g.save();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = "rgba(5,12,24,.86)"; g.fill();
  g.lineWidth = Math.max(1.5, r * 0.16); g.strokeStyle = rgba(EL_RGB[el], 0.95); g.stroke();
  g.font = `${Math.round(r * 1.15)}px system-ui, "Segoe UI Emoji", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(EL_ICON[el], x, y + r * 0.06);
  g.restore();
}

// ---------- รูปทรง (พิกัดจอ) ----------
function flake(g, x, y, s, rgb, a, an) {
  g.save(); g.translate(x, y); g.rotate(an); g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, s * 0.25);
  for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); }
  g.restore();
}
function zap(g, x, y, s, rgb, a, seed) {
  g.save(); g.strokeStyle = rgba(rgb, a); g.lineWidth = Math.max(1, s * 0.12); g.beginPath(); g.moveTo(x, y - s);
  for (let i = 1; i <= 4; i++) g.lineTo(x + (hash01(seed * 7 + i) - 0.5) * s * 0.9, y - s + (i / 4) * s * 2);
  g.stroke(); g.restore();
}
function drop(g, x, y, s, rgb, a) {
  g.fillStyle = rgba(rgb, a); g.beginPath(); g.moveTo(x, y - s * 1.8);
  g.quadraticCurveTo(x + s, y, x, y + s); g.quadraticCurveTo(x - s, y, x, y - s * 1.8); g.fill();
}
function ring(g, wx, wy, r, z, rgb, a, w) { gEllipse(g, wx, wy, r, z, 44); g.strokeStyle = rgba(rgb, a); g.lineWidth = w; g.stroke(); }

// ---------- เหตุการณ์ ----------
//  e: { kind, t0, at, size, rx?, a?, b?, el?, ringAt?: [{x,y,size}], from?, to?, tiles?, name? }
export function elemFx(g, e, now, lowQ) {
  const T = ELEM_FX_DUR[e.kind] || 1000, p = (now - e.t0) / T;
  if (p < 0 || p > 1) return;
  g.save();
  if (e.kind === "elAura" && okT(e.at)) {
    const n = Math.max(1, e.size | 0), [wx, wy] = mid(e.at, n), rgb = EL_RGB[e.el] || WHITE, q = easeOut3(p);
    ring(g, wx, wy, (0.25 + q * 0.4) * (1 + (n - 1) * 0.6), 0.02, rgb, 0.9 * (1 - p), 3);
  } else if (e.kind === "elName" && okT(e.at)) {
    const n = Math.max(1, e.size | 0), [wx, wy] = mid(e.at, n), [x, y, s] = P(wx, wy, 1.35 + p * 0.25);
    const k = env(p, 0, 0.1, 0.72, 1), sc = 0.7 + 0.3 * easeOut3(clamp01(p / 0.15));
    const a = EL_RGB[e.a] || WHITE, b = EL_RGB[e.b] || a;
    const fs = Math.max(16, s * 0.42) * sc;
    g.globalAlpha = k; g.font = `700 ${fs}px "Chakra Petch", "Kanit", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const gr = g.createLinearGradient(x - fs * 1.6, y, x + fs * 1.6, y); gr.addColorStop(0, rgba(a, 1)); gr.addColorStop(1, rgba(b, 1));
    g.lineWidth = Math.max(3, fs * 0.16); g.strokeStyle = "rgba(10,14,28,.92)"; g.strokeText(e.name || "", x, y);
    g.shadowColor = rgba(a, 0.9); g.shadowBlur = fs * 0.5; g.fillStyle = gr; g.fillText(e.name || "", x, y);
  } else if (e.kind === "elTouch" && okT(e.at)) {
    if (e.el === "rock") rockTouch(g, e, p, lowQ); else windTouch(g, e, p, lowQ);
  } else if (e.kind === "elLink" && okT(e.from) && okT(e.to)) {
    elLink(g, e, p);
  } else if (e.kind === "elBomb" && okT(e.from) && okT(e.to)) {
    elBombFx(g, e, p, lowQ);
  } else if (e.kind === "elReact" && okT(e.at)) {
    elReact(g, e, p, lowQ);
  }
  g.restore();
}


// เส้นลูกโซ่: ธาตุวิ่งจากตัวก่อนหน้าไปตัวถัดไป (เส้นหยักเรืองสีธาตุที่เข้ามา + ลูกพลังวิ่งตามเส้น)
function elLink(g, e, p) {
  const [fx, fy] = mid(e.from, e.from.size || 1), [tx, ty] = mid(e.to, e.to.size || 1);
  const B = EL_RGB[e.b] || WHITE, A = EL_RGB[e.a] || B, seed = (e.t0 | 0) % 977;
  const k = env(p, 0, 0.08, 0.6, 1), head = easeOut3(clamp01(p / 0.45));
  const [x0, y0] = P(fx, fy, 0.6), [x1, y1] = P(fx + (tx - fx) * head, fy + (ty - fy) * head, 0.6);
  g.save();
  additive(g, () => {
    for (const [w, c, a] of [[10, B, 0.35], [5, B, 0.85], [2, WHITE, 0.95]]) {
      g.strokeStyle = rgba(c, a * k); g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); g.moveTo(x0, y0);
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      for (let i = 1; i < 8; i++) { const q = i / 8, j = (hash01(seed + i + ((p * 20) | 0)) - 0.5) * Math.min(40, len * 0.18); g.lineTo(x0 + dx * q + nx * j, y0 + dy * q + ny * j); }
      g.lineTo(x1, y1); g.stroke();
    }
    const [, , s] = P(fx + (tx - fx) * head, fy + (ty - fy) * head, 0.6);
    glow(g, x1, y1, s * 0.7, A, 0.9 * k); glow(g, x1, y1, s * 0.35, WHITE, 0.9 * k);
  });
  g.restore();
}

// ---------- ลม/หินโดนเป้า (ไม่เกิดปฏิกิริยา — ผู้ใช้ 2026-12-07 "ลมไม่ค่อยโชว์เอฟเฟกต์เท่ๆ") ----------
// ลม: วงลมหมุน 3 ชั้นไต่ขึ้นรอบตัว + เส้นลมกวาดผ่าน + ใบไม้ปลิว
function windTouch(g, e, p, lowQ) {
  const n = Math.max(1, e.size | 0), [wx, wy] = mid(e.at, n), K = 1 + (n - 1) * 0.6, rgb = EL_RGB.wind;
  const fade = env(p, 0, 0.12, 0.6, 1), spin = (REDUCED ? 0.3 : p) * TAU * 2.2;
  additive(g, () => {
    for (let k = 0; k < 3; k++) {
      const z = 0.15 + k * 0.42 + p * 0.35, r = (0.42 - k * 0.07 + p * 0.12) * K;
      g.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = spin + k * 2.1 + (i / 26) * TAU * 0.72, [x, y] = P(wx + Math.cos(a) * r, wy + Math.sin(a) * r * 0.55, z + (i / 26) * 0.18);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      const [, , s] = P(wx, wy, z);
      g.strokeStyle = rgba(rgb, 0.85 * fade); g.lineWidth = Math.max(2, s * 0.06 * (1 - k * 0.2)); g.lineCap = "round";
      g.shadowColor = rgba(rgb, 0.9); g.shadowBlur = s * 0.25; g.stroke();
    }
    g.shadowBlur = 0;
    // เส้นลมกวาดผ่านแนวนอน
    for (let i = 0; i < 4; i++) {
      const lane = (i - 1.5) * 0.18 * K, run = clamp01(p * 1.6 - i * 0.12), [x0, y0, s] = P(wx - 0.9 * K + run * 1.8 * K, wy + lane, 0.5 + i * 0.12);
      const len = s * 0.9 * (1 - run * 0.4);
      g.strokeStyle = rgba(WHITE, 0.55 * env(run, 0, 0.2, 0.7, 1)); g.lineWidth = Math.max(1.2, s * 0.03);
      g.beginPath(); g.moveTo(x0 - len, y0); g.quadraticCurveTo(x0 - len * 0.4, y0 - s * 0.08, x0, y0); g.stroke();
    }
  });
  if (lowQ) return;
  // ใบไม้ปลิววนขึ้น
  for (let i = 0; i < 7; i++) {
    const h = hash01((e.t0 | 0) % 997 + i * 13), a = spin * (0.8 + h * 0.5) + i, r = (0.3 + h * 0.35) * K;
    const [x, y, s] = P(wx + Math.cos(a) * r, wy + Math.sin(a) * r * 0.5, 0.2 + p * (0.9 + h * 0.6));
    const sz = s * (0.05 + h * 0.03);
    g.save(); g.translate(x, y); g.rotate(a * 1.7);
    g.fillStyle = rgba(i % 2 ? rgb : "180,240,200", 0.9 * fade);
    g.beginPath(); g.ellipse(0, 0, sz, sz * 0.45, 0, 0, TAU); g.fill();
    g.restore();
  }
}
// หิน: พื้นแตกร้าวใต้ฐาน + เศษหินพุ่งขึ้นแล้วตก + ฝุ่นฟุ้ง
function rockTouch(g, e, p, lowQ) {
  const n = Math.max(1, e.size | 0), [wx, wy] = mid(e.at, n), K = 1 + (n - 1) * 0.6, rgb = EL_RGB.rock, seed = (e.t0 | 0) % 991;
  const fade = env(p, 0, 0.05, 0.6, 1);
  // รอยแตก
  g.strokeStyle = rgba("70,48,24", 0.85 * fade); g.lineWidth = 2.2; g.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + hash01(seed + i) * 0.6, L = (0.35 + hash01(seed + i * 7) * 0.3) * K * easeOut3(clamp01(p * 4));
    g.beginPath();
    let [x, y] = P(wx, wy, 0.01); g.moveTo(x, y);
    for (let k = 1; k <= 3; k++) { const j = (hash01(seed + i * 31 + k) - 0.5) * 0.25; [x, y] = P(wx + Math.cos(a + j) * L * k / 3, wy + Math.sin(a + j) * L * k / 3 * 0.6, 0.01); g.lineTo(x, y); }
    g.stroke();
  }
  ring(g, wx, wy, (0.3 + easeOut3(p) * 0.55) * K, 0.02, rgb, 0.8 * (1 - p), 3);
  // เศษหินพุ่ง
  const pieces = lowQ ? 5 : 10;
  for (let i = 0; i < pieces; i++) {
    const h = hash01(seed + i * 17), a = (i / pieces) * TAU + h, v = 0.35 + h * 0.4, t = REDUCED ? 0.4 : p;
    const z = Math.max(0, 0.15 + t * (2.4 + h) - t * t * 3.2), [x, y, s] = P(wx + Math.cos(a) * v * t * 1.4 * K, wy + Math.sin(a) * v * t * 0.8 * K, z);
    const sz = s * (0.06 + h * 0.05);
    g.save(); g.translate(x, y); g.rotate(t * 8 + i);
    g.fillStyle = rgba(i % 3 ? rgb : "150,110,60", 0.95 * fade); g.strokeStyle = rgba("60,40,20", 0.8 * fade); g.lineWidth = 1;
    g.beginPath(); g.moveTo(-sz, -sz * 0.4); g.lineTo(sz * 0.2, -sz); g.lineTo(sz, sz * 0.1); g.lineTo(-sz * 0.3, sz * 0.8); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  if (lowQ) return;
  for (let i = 0; i < 6; i++) {
    const h = hash01(seed + i * 5 + 3), a = (i / 6) * TAU + h, [x, y, s] = P(wx + Math.cos(a) * (0.3 + p * 0.5) * K, wy + Math.sin(a) * (0.2 + p * 0.3) * K, 0.1 + p * 0.3);
    g.fillStyle = rgba("200,175,140", 0.35 * (1 - p)); g.beginPath(); g.arc(x, y, s * (0.1 + p * 0.15), 0, TAU); g.fill();
  }
}

// ---------- เมล็ดพืช 🌱 ค้างบนกระดาน (state.board.elemSeeds — server/element.js seedsPub) ----------
//  ออกแบบใหม่ (ผู้ใช้ 2026-12-08): แกนพืชเรืองแสงทรงไข่ลอยเหนือช่อง (ไล่สีเขียวเข้ม → เขียวมะนาว → แกนขาว) · ใบอ่อน 3 ใบงอกบนยอด
//   วงพื้นมีใบไม้ 3 ใบหมุนรอบ · ละอองสปอร์ลอยขึ้น · ใกล้แตก (เหลือ 1 เทิร์น) = เต้นถี่ + รอยร้าวเรืองทอง
//   ป้ายเทิร์นที่เหลือ: วงเล็กใต้เมล็ด
function leaf(g, x, y, len, wid, an, fill, a) {
  g.save(); g.translate(x, y); g.rotate(an); g.globalAlpha *= a;
  g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -wid, len, 0); g.quadraticCurveTo(len * 0.5, wid, 0, 0); g.fill();
  g.strokeStyle = "rgba(30,80,20,.55)"; g.lineWidth = Math.max(0.8, wid * 0.18); g.beginPath(); g.moveTo(len * 0.1, 0); g.lineTo(len * 0.85, 0); g.stroke();
  g.restore();
}
//  part = "ground" (เงา วงเรือง ใบหมุน — ชั้นพื้น) · "body" (ตัวเมล็ด + ป้ายเทิร์น — วาดเหนือพุ่มดอกไม้ผ่าน seedItems)
//  แยกชั้นเพราะพุ่มดอกไม้ของเซลินวาดเรียงความลึกทับชั้นพื้น — เมล็ดในพุ่มเคยมองไม่เห็น (ผู้ใช้ 2026-12-08)
export function seedItems(items, g, seeds, now, lowQ, depthOf) {
  for (const sd of seeds) {
    if (!okT(sd)) continue;
    items.push({ d: depthOf(sd.x + 0.5, sd.y + 0.5) + 0.03, f: () => drawSeeds(g, [sd], now, lowQ, "body") });
  }
}
export function drawSeeds(g, seeds, now, lowQ, part = "ground") {
  const t = REDUCED ? 0 : now;
  for (const sd of seeds) {
    if (!okT(sd)) continue;
    const wx = sd.x + 0.5, wy = sd.y + 0.5, last = (sd.turns | 0) <= 1;
    const ph = sd.x * 1.7 + sd.y * 2.3;
    const beat = REDUCED ? 0.7 : last ? 0.5 + 0.5 * Math.abs(Math.sin(t / 170 + ph)) : 0.5 + 0.5 * Math.sin(t / 650 + ph);
    const bob = REDUCED ? 0 : Math.sin(t / 520 + ph) * 0.05;
    g.save();
    if (part === "ground") {
    // พื้น: เงา + วงเรือง + ใบไม้ 3 ใบหมุนรอบ
    gEllipse(g, wx, wy, 0.28, 0.008, 24); g.fillStyle = "rgba(20,50,10,.4)"; g.fill();
    gEllipse(g, wx, wy, 0.44, 0.01, 40); g.fillStyle = rgba("110,200,70", 0.12 + 0.1 * beat); g.fill();
    gEllipse(g, wx, wy, 0.44, 0.01, 40); g.strokeStyle = rgba(last ? "255,226,120" : "150,230,90", 0.55 + 0.35 * beat); g.lineWidth = last ? 2.6 : 1.8; g.stroke();
    for (let i = 0; i < 3; i++) {
      const an = t / 1400 + ph + i * TAU / 3;
      const [lx, ly, ls] = P(wx + Math.cos(an) * 0.36, wy + Math.sin(an) * 0.36, 0.015);
      leaf(g, lx, ly, ls * 0.2, ls * 0.07, an + Math.PI / 2, "#7fd04a", 0.85);
    }
    g.restore();
    continue;
    }
    // ตัวเมล็ด — ลอยเหนือยอดพุ่ม · จานรองสีเข้ม + ขอบทอง ตัดกับพุ่มสีเขียว
    const [x, y, s] = P(wx, wy, 0.9 + bob);
    const R = Math.max(9, s * 0.24);
    g.fillStyle = "rgba(12,30,8,.72)"; g.beginPath(); g.arc(x, y, R * 1.55, 0, TAU); g.fill();
    g.strokeStyle = rgba(last ? "255,226,120" : "255,236,160", 0.75 + 0.25 * beat); g.lineWidth = Math.max(1.6, R * 0.16); g.stroke();
    if (!lowQ) additive(g, () => { glow(g, x, y, R * (last ? 4.2 : 3.2), "110,220,70", 0.35 + 0.35 * beat); glow(g, x, y, R * 1.6, "220,255,170", 0.25 * beat); });
    const gr = g.createRadialGradient(x - R * 0.35, y - R * 0.45, R * 0.1, x, y, R * 1.25);
    gr.addColorStop(0, "#f4ffd8"); gr.addColorStop(0.28, "#b8f06a"); gr.addColorStop(0.7, "#4fae2e"); gr.addColorStop(1, "#1f5a17");
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, R * 0.95, R * 1.15, 0, 0, TAU); g.fill();
    g.strokeStyle = "rgba(20,60,15,.8)"; g.lineWidth = Math.max(1, R * 0.1); g.stroke();
    // ลายเส้นเมล็ด (ร่องโค้ง 2 เส้น)
    g.strokeStyle = rgba("230,255,190", 0.55); g.lineWidth = Math.max(1, R * 0.08);
    for (const k of [-0.35, 0.35]) { g.beginPath(); g.ellipse(x + R * k, y + R * 0.05, R * 0.18, R * 0.85, k * 0.4, -1.2, 1.2); g.stroke(); }
    // ใกล้แตก: รอยร้าวเรืองทอง
    if (last) {
      g.strokeStyle = rgba("255,226,120", 0.6 + 0.4 * beat); g.lineWidth = Math.max(1.2, R * 0.12); g.lineJoin = "round";
      g.beginPath(); g.moveTo(x - R * 0.1, y - R * 1.0); g.lineTo(x + R * 0.15, y - R * 0.4); g.lineTo(x - R * 0.2, y + R * 0.1); g.lineTo(x + R * 0.1, y + R * 0.7); g.stroke();
      additive(g, () => glow(g, x, y, R * 1.3, "255,226,120", 0.45 * beat));
    }
    // ใบอ่อน 3 ใบบนยอด
    const sway = REDUCED ? 0 : Math.sin(t / 700 + ph) * 0.15;
    leaf(g, x, y - R * 1.05, R * 1.1, R * 0.38, -Math.PI / 2 - 0.65 + sway, "#6cc63e", 1);
    leaf(g, x, y - R * 1.05, R * 1.1, R * 0.38, -Math.PI / 2 + 0.65 + sway, "#6cc63e", 1);
    leaf(g, x, y - R * 1.05, R * 1.35, R * 0.42, -Math.PI / 2 + sway * 0.5, "#9be35f", 1);
    // สปอร์ลอยขึ้น
    if (!lowQ && !REDUCED) for (let i = 0; i < 6; i++) {
      const h = hash01(ph * 10 + i), q = (t / 1800 + h) % 1, an = h * TAU;
      const [px, py, ps] = P(wx + Math.cos(an) * 0.25, wy + Math.sin(an) * 0.25, 0.2 + q * 1.1);
      additive(g, () => glow(g, px, py, Math.max(2, ps * 0.05), i % 2 ? "200,255,150" : "255,240,160", 0.8 * (1 - q)));
    }
    // ป้ายเทิร์นที่เหลือ (มุมขวาล่างของตัวเมล็ด — เหนือพุ่ม)
    const br = Math.max(7, R * 0.62), bx = x + R * 1.3, byy = y + R * 1.1;
    g.fillStyle = last ? "rgba(120,70,0,.92)" : "rgba(15,45,12,.9)"; g.beginPath(); g.arc(bx, byy, br, 0, TAU); g.fill();
    g.strokeStyle = last ? "#ffe27a" : "#9be35f"; g.lineWidth = 1.6; g.stroke();
    g.font = `900 ${Math.round(br * 1.25)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#fff"; g.fillText(String(sd.turns | 0), bx, byy + br * 0.05);
    g.restore();
  }
}
