// ============================================================
//  คณิตกล้อง + เครื่องมือวาดพื้นฐานของกระดาน (ใช้ร่วมกันระหว่าง boardDraw / boardProps / regionThemes)
//  พิกัดตรรกะ 1280 × 720 · กล้องเอียง 38° แบบต้นแบบ .claude/plans/region1-board.html
// ============================================================

export const LW = 1280;
export const LH = 720;

export const F_UI = '"Chakra Petch","Kanit",sans-serif';
export const F_TH = '"Kanit","Chakra Petch",sans-serif';

export const key = (x, y) => x + "," + y;
export const parseKey = (k) => String(k).split(",").map(Number);

// =================================================================== projection
//  กล้องเอียง 32° · ขอบใกล้ของกระดานอยู่ที่ y ตรรกะ NEAR_Y = 600 เสมอ (เดิม 528 เว้นที่ล่างให้ HUD ≈ 27% — ผู้ใช้ 2026-12-04 "พื้นที่ว่างโดยใช่เหตุ"
//   → กระดานลงต่ำ ขอบไกลอยู่ที่เดิม (FAR_BASE) = กระดานใหญ่ขึ้น · HUD ชิดขอบจอแทน)
//  หมุนมุมมองได้ทีละ 90° (rotation 0..3 = หมุนตามเข็มนาฬิกา) — หมุนแค่ภาพ ข้อมูลเกมยังเป็นพิกัดกระดานเดิม
//  ขนาดกระดานอ่านจาก map.cols × map.rows (setBoardSize) — กลางกระดานอยู่กลางจอ (OX) เสมอ · ระยะกล้องคำนวณจาก
//   ขนาดตามแนวจอหลังหมุน (กระดานจัตุรัส เช่น 14 × 14 = ทุกมุมเหมือนกันเป๊ะ)
//   พิกัด 3 แบบ
//    - กระดาน (x, y)     = พิกัดเกม · P(x, y, z)
//    - มุมมอง (X, Y)     = หลังหมุน วัดจากกลางกระดาน · Y มาก = ใกล้กล้อง · PV(X, Y, z)
//    - ฉาก (x, y)        = กรอบสี่เหลี่ยมตามแนวจอขนาดเท่ากระดานหลังหมุน (มุม 0 = เหมือนพิกัดกระดาน) · PS(x, y, z)
//                          ใช้กับของรอบนอก (ลายพื้น ต้นไม้ข้างกระดาน) ที่ไม่หมุนตามกระดาน
//  ซูม/เลื่อนกล้อง (มุมใกล้) ไม่ยุ่งกับไฟล์นี้ — เป็นการขยายภาพ 2 มิติทั้งเฟรมใน computeView (cam)
//  มุมกล้อง: ปกติ 32° (ผู้ใช้เลือก 2026-10-09 · เดิม 38°) · มุมมองจากด้านบน (bird's-eye) = 90° — setPitch() สลับได้ระหว่างเล่น
// มุมเอียงหลัก 50° แบบ SoV (UI_PLAN.md · ผู้ใช้เลือก A + มองบน D 2026-12-03 — เดิม 32°)
export const PITCH_NORMAL = 50, PITCH_BIRD = 90;
// สนาม Eos (กล้อง RTS — ผู้ใช้สั่ง 2026-11-09 "มุมก้มชัน/แบนเกินไป"): มุมต่ำกว่า เห็นไกลขึ้น
export const PITCH_LOW = 26;
let PITCH_DEG = PITCH_NORMAL, SN = 0, CS = 0, FOC0 = 0, FAR0 = 0;
const CAM_D = 22;
// ระยะกล้องจริง: กระดานลึกเกิน 24 ช่อง (สนาม Eos 32×32) ถอยกล้องตามความลึก — ไม่งั้นช่องใกล้ใหญ่กว่าช่องไกล ~4 เท่า (ภาพบิด/เบียด)
let CAMD = CAM_D;
export const NEAR_Y = 600;
const FAR_BASE = 528; // ขอบไกลคิดจากค่าเดิม — ขยับขอบใกล้ลงอย่างเดียว ไม่ดันทั้งกระดานลง
export const OX = 640;
// ขอบไกลของกระดานลึก 12 ช่อง (ครึ่งลึก 6) ตามต้นแบบ 16 × 12 — กระดานที่ลึกกว่ายอมให้ขอบไกลสูงขึ้นช่องละ 7.5 px แล้วย่อกล้องให้พอดี
function setTrig() {
  const a = PITCH_DEG * Math.PI / 180;
  SN = Math.sin(a); CS = Math.abs(Math.cos(a)) < 1e-9 ? 0 : Math.cos(a);
  FOC0 = 66.25 * (CAM_D - 6 * CS); FAR0 = FAR_BASE - 6 * SN * 66.25 - 6 * SN * FOC0 / (CAM_D + 6 * CS);
}
setTrig();
// มองจากด้านบน: ขอบไกลอยู่สูงขึ้นมาใต้แถบบน (กระดานเป็นสี่เหลี่ยมตรงๆ ใช้ความสูงจอได้เต็มกว่า)
const BIRD_FAR_Y = 70;
// ขอบใกล้กว้างได้ไม่เกินนี้ (กระดานกว้างมาก = ย่อกล้องเพิ่ม ขอบไกลต่ำลง) · 16 × 12 = 1060 ไม่ถึง
const MAX_NEAR_W = 1140;
// จุดหมุนของมุมมอง (หน่วยช่องบนกระดาน) · null = กลางกระดาน
//  สนาม Eos (กล้อง RTS — ผู้ใช้แจ้ง 2026-11-09 "หมุนไม่สม่ำเสมอ เหมือนจานเอียง หมากหด/ขยาย"): หมุนรอบตัวเราจริง
//   เดิมหมุนรอบกลางกระดานแล้วเลื่อนภาพตาม → ตัวเราเข้าใกล้/ห่างกล้องระหว่างหมุน ขนาดเลยเปลี่ยน · ตอนนี้ตัวเราอยู่ที่ (0, 0) ของมุมมองเสมอ
let PCX = null, PCY = null;
export function setViewCenter(c) { PCX = c ? c.x : null; PCY = c ? c.y : null; }
export const viewCenter = () => (PCX == null ? null : { x: PCX, y: PCY });
const cxOf = () => (PCX == null ? BC / 2 : PCX), cyOf = () => (PCY == null ? BR / 2 : PCY);
let BC = 16, BR = 12, TH = 0, cT = 1, sT = 0, HCe = 8, HRe = 6, FOC = FOC0, OY = NEAR_Y - 6 * SN * 66.25;
function fit() {
  const a = TH * Math.PI / 2;
  cT = Math.cos(a); sT = Math.sin(a);
  if (Math.abs(cT) < 1e-9) cT = 0;
  if (Math.abs(sT) < 1e-9) sT = 0;
  HCe = Math.abs(cT) * BC / 2 + Math.abs(sT) * BR / 2;
  HRe = Math.abs(sT) * BC / 2 + Math.abs(cT) * BR / 2;
  // กระดานใหญ่ (สนาม Eos หมุนอิสระทุกองศา): กรอบคงที่ทุกมุม — ไม่งั้นมุมเฉียงกรอบใหญ่ขึ้น กล้องแกว่งเหมือนจานเอียง (ผู้ใช้แจ้ง 2026-11-09)
  if (Math.max(BC, BR) >= 24) { HCe = BC / 2; HRe = BR / 2; }
  CAMD = HRe >= 12 ? HRe * 2.6 : CAM_D;
  const dn = Math.max(1, CAMD - HRe * CS), df = CAMD + HRe * CS, farY = PITCH_DEG >= 80 ? BIRD_FAR_Y : FAR0 - (HRe - 6) * 7.5;
  FOC = Math.min((NEAR_Y - farY) / (HRe * SN * (1 / dn + 1 / df)), MAX_NEAR_W * dn / (2 * HCe));
  OY = NEAR_Y - HRe * SN * FOC / dn;
}
// มุมกล้อง (องศา) — 32 = ปกติ · 90 = มองจากด้านบน
export function setPitch(deg) { if (deg !== PITCH_DEG) { PITCH_DEG = deg; setTrig(); fit(); } }
export const pitchOf = () => PITCH_DEG;
// ขั้นซูมของกล้อง จากไกลไปใกล้: มองจากด้านบน (2) → ปกติ (0) → ใกล้ (1) · dir +1 = ใกล้ขึ้น · −1 = ไกลขึ้น
export const ZOOM_ORDER = [2, 0, 1];
export function nextZoom(cur, dir) {
  const i = ZOOM_ORDER.indexOf(cur), j = Math.max(0, Math.min(ZOOM_ORDER.length - 1, (i < 0 ? 1 : i) + dir));
  return ZOOM_ORDER[j];
}
// ขนาดกระดาน (ช่อง) — อ่านจากแผนที่ (map.cols × map.rows)
export function setBoardSize(cols, rows) { if (cols !== BC || rows !== BR) { BC = cols; BR = rows; fit(); } }
// มุมมอง: จำนวนรอบ 90° ตามเข็มนาฬิกา (ทศนิยมได้ = ระหว่างหมุน)
export function setViewTurn(t) { if (t !== TH) { TH = t; fit(); } }
export const viewTurn = () => TH;
// ขนาดกรอบฉาก (หน่วยช่อง) = ขนาดกระดานตามแนวจอ
export const sceneSize = () => ({ cols: HCe * 2, rows: HRe * 2 });

// มุมมอง (X, Y, สูง z) → [sx, sy, สเกล] ในพิกัดตรรกะ
export function PV(X, Y, z = 0) {
  const depth = CAMD - Y * CS - z * SN, s = FOC / depth;
  return [OX + X * s, OY + (Y * SN - z * CS) * s, s];
}
// กระดาน → มุมมอง [X, Y]
export function toView(x, y) {
  const dx = x - cxOf(), dy = y - cyOf();
  return [dx * cT - dy * sT, dx * sT + dy * cT];
}
// ตัวฉายภาพแทนที่ (สนาม Colony — board/colony3d.js): { project(x, y, z) → [sx, sy, s], unproject(sx, sy) → {x, y} | null, depth(x, y) }
//  ตั้งไว้ = ทุกอย่างที่วาดผ่าน P / quad / gEllipse / unproject / depthOf ไปอยู่บนผิวกระบอกตามกล้อง 3D · null = กล้องเอียงปกติ
let CUSTOM = null;
export function setCustomProjection(c) { CUSTOM = c || null; }
export const customProjection = () => CUSTOM;
// สนาม Colony: ของที่ยืนบนผิวโค้ง (หมาก บ้าน ต้นไม้ ...) — หมุนทั้งชิ้นรอบจุดยึดให้ "ขึ้น" ของสไปรต์ชี้เข้าแกนกระบอก
//  ภายใน fn: P ยังคืนจุดจริงบนผิวกระบอก (หมุนย้อนไว้ก่อน → ลง canvas ที่หมุนแล้วตรงตำแหน่ง) · ส่วนที่วาดเป็นระยะบนจอ (by − สูง) ตั้งฉากผิว
//  คืน null = จุดยึดอยู่หลังกล้อง (ไม่ต้องวาด) · ไม่มีตัวฉายภาพแทนที่ = { th: 0 } วาดตามปกติ
//  k = ย่อทั้งชิ้น (รวมฐานบนพื้น) รอบจุดยึด เมื่ออยู่ใกล้กล้องมาก (ช่องบนจอใหญ่เกิน FRAME_SMAX) ไม่ให้บังจอ
const FRAME_SMAX = 110;
export function localFrame(ax, ay) {
  const C = CUSTOM;
  if (!C) return { x: 0, y: 0, th: 0, s: 1, k: 1 };
  const p0 = C.project(ax, ay, 0), p1 = C.project(ax, ay, 0.6);
  if (!(p0[2] > 0) || !(p1[2] > 0) || !Number.isFinite(p0[0]) || !Number.isFinite(p1[0])) return null;
  return { x: p0[0], y: p0[1], th: Math.atan2(p1[0] - p0[0], p0[1] - p1[1]), s: p0[2], k: Math.min(1, FRAME_SMAX / p0[2]) };
}
export function withLocalFrame(g, fr, fn) {
  const C = CUSTOM;
  if (!C || !fr || (!fr.th && fr.k === 1)) return fn();
  const c = Math.cos(fr.th), s = Math.sin(fr.th), k = fr.k || 1;
  CUSTOM = {
    project(x, y, z = 0) {
      const q = C.project(x, y, z), dx = q[0] - fr.x, dy = q[1] - fr.y;
      return [fr.x + dx * c + dy * s, fr.y - dx * s + dy * c, q[2]];
    },
    depth: C.depth, unproject: C.unproject,
  };
  g.save(); g.translate(fr.x, fr.y); g.rotate(fr.th); g.scale(k, k); g.translate(-fr.x, -fr.y);
  try { return fn(); } finally { g.restore(); CUSTOM = C; }
}
// จุดในกรอบหมุน (fr) → จอจริง
export function frameToScreen(fr, x, y) {
  if (!fr || (!fr.th && fr.k === 1)) return [x, y];
  const c = Math.cos(fr.th), s = Math.sin(fr.th), k = fr.k || 1, dx = (x - fr.x) * k, dy = (y - fr.y) * k;
  return [fr.x + dx * c - dy * s, fr.y + dx * s + dy * c];
}
// ความลึก (Y ของมุมมอง) ของจุดบนกระดาน — ใช้เรียงของหน้า/หลัง
export const depthOf = (x, y) => (CUSTOM ? CUSTOM.depth(x, y) : (x - cxOf()) * sT + (y - cyOf()) * cT);
// แกนของมุมมองในพิกัดกระดาน: f = ทิศเข้าหากล้อง · r = ทิศขวาของจอ
export const viewAxes = () => ({ fx: sT, fy: cT, rx: cT, ry: -sT });
// กระดาน (x, y, สูง z) → [sx, sy, สเกล]
export function project(x, y, z = 0) {
  if (CUSTOM) return CUSTOM.project(x, y, z);
  const dx = x - cxOf(), dy = y - cyOf();
  return PV(dx * cT - dy * sT, dx * sT + dy * cT, z);
}
export const P = project;
// พื้นกระดาน (z = 0) → จอตรรกะ เป็นเมทริกซ์ 3×3 แบบ homogeneous: [sx·w, sy·w, w] = M · [x, y, 1] (PV เป็นกล้องรูเข็ม = homography พอดี)
//  ใช้วาดภาพพื้นทั้งแผ่นด้วย WebGL ครั้งเดียว (boardDraw.drawGroundWarp) · ตัวฉายภาพแทนที่ (Colony) = null
export function groundMatrix() {
  if (CUSTOM) return null;
  const cx = cxOf(), cy = cyOf();
  const X = [cT, -sT, -cT * cx + sT * cy], Y = [sT, cT, -sT * cx - cT * cy];
  const W = [-CS * Y[0], -CS * Y[1], CAMD - CS * Y[2]];
  const row = (o, A, f) => [o * W[0] + f * A[0], o * W[1] + f * A[1], o * W[2] + f * A[2]];
  return [row(OX, X, FOC), row(OY, Y, FOC * SN), W];
}
// ตัดของนอกจอ (วัด 2026-11-10: กล้องซูมใกล้เห็น ~20% ของแผนที่ แต่ของทุกชิ้นถูกวาดทุกเฟรมตอนกล้องขยับ)
//  drawFrame ตั้งกรอบจอ (พิกัดตรรกะ) ทุกเฟรม · onScreen(x, y, h) = กล่องสูง h ช่องที่ (x, y) มีส่วนอยู่ในจอไหม · ไม่ตั้งกรอบ = true เสมอ
let CULL = null;
export function setCullView(v) { CULL = v ? { x0: v.x0, y0: v.y0, x1: v.x1, y1: v.y1 } : null; }
export function onScreen(x, y, h = 2, w = 1) {
  if (!CULL || CUSTOM) return true;
  const a = project(x, y, 0), b = project(x, y, h);
  if (!(a[2] > 0) || !Number.isFinite(a[0])) return false;
  const r = a[2] * (w + 1.4); // เผื่อขอบกว้าง (ทรงพุ่มไม้/เงา/ป้าย) — ไม่ให้ของโผล่/หายที่ขอบจอตอนเลื่อน
  const top = Math.min(a[1], b[1]) - r, bot = Math.max(a[1], b[1]) + r;
  return a[0] + r >= CULL.x0 && a[0] - r <= CULL.x1 && bot >= CULL.y0 && top <= CULL.y1;
}
// จุดยึดของสไปรต์: กลางช่อง (x, y) ขยับเข้าหากล้อง off ช่อง
export function PA(x, y, off = 0, z = 0) { return P(x + 0.5 + sT * off, y + 0.5 + cT * off, z); }
// ฉาก (x, y, z) → [sx, sy, สเกล]
//  กรอบฉากยึดกับกลางกระดานเสมอ (จุดหมุนอยู่ที่ตัวเรา = เลื่อนกรอบตาม ไม่ให้ฉากรอบนอกไหลตามตัวเรา)
const sceneOff = () => (PCX == null ? [0, 0] : toView(BC / 2, BR / 2));
export function PS(x, y, z = 0) { const [ox, oy] = sceneOff(); return PV(x - HCe + ox, y - HRe + oy, z); }
// ด้านข้างแนวตั้งของกล่อง (normal n ในพิกัดกระดาน ที่จุด px, py) หันเข้ากล้องไหม
export function faceVisible(nx, ny, px, py) {
  const [X, Y] = toView(px, py), vx = nx * cT - ny * sT, vy = nx * sT + ny * cT;
  return vx * -X + vy * (CAMD * CS - Y) > 0;
}
// จุดบนจอ (ตรรกะ) → มุมมอง {X, Y} บนพื้น (z = 0) · เหนือเส้นขอบฟ้า = null
function unprojectView(sx, sy) {
  const v = (sy - OY) / FOC, den = SN + v * CS;
  if (den <= 1e-6) return null;
  const Y = v * CAMD / den, depth = CAMD - Y * CS;
  if (depth <= 0.5) return null;
  return { X: (sx - OX) / (FOC / depth), Y };
}
// จุดบนจอ → พิกัดกระดาน (ย้อนการหมุน)
export function unproject(sx, sy) {
  if (CUSTOM) return CUSTOM.unproject(sx, sy);
  const v = unprojectView(sx, sy);
  if (!v) return null;
  return { x: v.X * cT + v.Y * sT + cxOf(), y: -v.X * sT + v.Y * cT + cyOf() };
}
// จุดบนจอ → พิกัดฉาก
export function unprojectScene(sx, sy) {
  const v = unprojectView(sx, sy);
  if (!v) return null;
  const [ox, oy] = sceneOff();
  return { x: v.X + HCe - ox, y: v.Y + HRe - oy };
}
// ขนาดแคนวาสจริง (CSS px) → ตัวแปลงพิกัด ตรรกะ ↔ CSS · ย่อให้เห็นเฟรม 1280×720 ครบ แล้วต่อฉากรอบนอกให้เต็มจอ
//  cam = { z, cx, cy } (ไม่ใส่ = มุมปกติ) — ขยาย z เท่า โดยให้จุดตรรกะ (cx, cy) อยู่กลางจอ (มุมใกล้)
//   z = 1 และ (cx, cy) = (640, 360) = เหมือนไม่ใส่ · x0..y1 = ขอบจอในพิกัดตรรกะ (ส่วนที่มองเห็น)
export function computeView(w, h, cam) {
  const k0 = Math.min(w / LW, h / LH) || 1;
  const ox0 = (w - LW * k0) / 2, oy0 = (h - LH * k0) / 2;
  const z = cam && cam.z > 0 ? cam.z : 1;
  const cx = cam && Number.isFinite(cam.cx) ? cam.cx : LW / 2, cy = cam && Number.isFinite(cam.cy) ? cam.cy : LH / 2;
  const k = k0 * z, ox = ox0 + k0 * (LW / 2 - z * cx), oy = oy0 + k0 * (LH / 2 - z * cy);
  return { w, h, k, ox, oy, z, x0: -ox / k, y0: -oy / k, x1: (w - ox) / k, y1: (h - oy) / k };
}
export function toLogical(view, cx, cy) {
  return [(cx - view.ox) / view.k, (cy - view.oy) / view.k];
}

// =================================================================== shapes
// สี่เหลี่ยมของช่อง (x, y) บนพื้น · inset = หดเข้าจากขอบ (หน่วยช่อง)
export function quad(g, x, y, inset = 0, z = 0) {
  const a = P(x + inset, y + inset, z), b = P(x + 1 - inset, y + inset, z), c = P(x + 1 - inset, y + 1 - inset, z), d = P(x + inset, y + 1 - inset, z);
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
}
// วงรีบนพื้น (รัศมีเป็นหน่วยช่อง) · ry ไม่ใส่ = วงกลม
export function gEllipse(g, cx, cy, r, z = 0, n = 40, ry = r) {
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2, p = P(cx + Math.cos(a) * r, cy + Math.sin(a) * ry, z);
    if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]);
  }
  g.closePath();
}
// เส้นหลายจุดบนพื้น/ในอากาศ: pts = [[x, y, z?], …]
export function gPoly(g, pts, close = true) {
  g.beginPath();
  pts.forEach(([x, y, z = 0], i) => { const p = P(x, y, z); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
  if (close) g.closePath();
}
export function hexPath(g, cx, cy, r, ry) {
  ry = ry || r * 0.866; g.beginPath();
  g.moveTo(cx - r, cy); g.lineTo(cx - r / 2, cy - ry); g.lineTo(cx + r / 2, cy - ry); g.lineTo(cx + r, cy); g.lineTo(cx + r / 2, cy + ry); g.lineTo(cx - r / 2, cy + ry); g.closePath();
}
export function rng(seed) { seed = Math.abs(Math.floor(seed)) % 2147483646 || 1; return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
// วงเรืองแสง (radial gradient) ที่จุดบนจอ
export function glow(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}

// =================================================================== colors
export function normColor(c) {
  if (typeof c !== "string") return "#3d8bd9";
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return "#" + c.slice(1).split("").map((h) => h + h).join("");
  return "#3d8bd9";
}
export function rgbOf(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
export function shadeHex(h, k) { return `rgb(${rgbOf(h).map((v) => Math.max(0, Math.min(255, v + v * k)) | 0)})`; }
export function hexA(h, a) { return `rgba(${rgbOf(h)},${a})`; }
