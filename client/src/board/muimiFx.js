// ============================================================
//  เอฟเฟกต์บนกระดานของมุยมิ (characters/muimi.js · GRID_PLAN §7.3 — ปรับปรุงใหญ่ 2026-12-06)
//  โทนส้ม–ทอง (ไฟ) + น้ำตาลหิน (ท่าธาตุหิน)
//
//  ท่าตีปกติ (ฮุค attackStyle → STYLE_MS / STYLE_HIT_P ใน boardFxBasic.js) · fx { x, y (ช่องผู้ตี), to, lane }
//   muimiSlash  ฟันเสี้ยวจันทร์ใส่เป้า (ปกติ)
//   muimiArc    กวาดดาบครึ่งวงรัศมี 2 ทางทิศของเป้า (ระหว่างดาบสะบั้นที่แท้จริง) — ใช้ซ้ำกับพุ่งตีครึ่งวง (มี dir)
//  เหตุการณ์ (socket "muimiFx" → muimiEventFx → { fx, look, shake }):
//   dash   เส้นพุ่ง + เงาค้างจากจุดเริ่มถึงจุดลง        slash  รอยฟันบนศัตรูที่พุ่งผ่าน
//   arc    ครึ่งวงจากจุดที่เจอศัตรู ตามทิศที่พุ่ง          spin   หมุนตัว 360° รัศมี 3 (คมดาบแห่งการบดขยี้ 🪨)
//   burst  คลื่นระเบิดรอบตัวตอนเปิดท่าไม้ตาย
//  ออร่าค้าง (units[].aura "muimiTower"): สี่เหลี่ยมสีส้มลอยขึ้นรอบตัวเรื่อยๆ (ผู้ใช้สั่ง 2026-12-06)
//  lowQ = ตัดอนุภาคครึ่งหนึ่ง
// ============================================================
import { P, glow } from "./boardGeo";

const TAU = Math.PI * 2;
export const MUIMI_MS = { muimiSlash: 720, muimiArc: 900 };
export const MUIMI_DASH_STEP = 70; // ms ต่อช่องตอนพุ่ง (= STEP_MS ใน characters/muimi.js)
export const MUIMI_HIT_P = { muimiSlash: 0.4, muimiArc: 0.38 };
export const MUIMI_FX_DUR = { ...MUIMI_MS, muimiDash: 460, muimiCut: 620, muimiSpin: 1250, muimiBurst: 1300 };
export const isMuimiFx = (kind) => typeof kind === "string" && kind in MUIMI_FX_DUR;
const EVENT_FX = { slash: "muimiCut", arc: "muimiArc", spin: "muimiSpin", burst: "muimiBurst" };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const WHITE = "255,250,235", GOLD = "255,214,110", ORANGE = "255,150,40", FIRE = "255,92,28", ROCK = "176,128,84", DUST = "226,196,150";
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const rgba = (c, a) => `rgba(${c},${Math.max(0, Math.min(1, a))})`;
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const env = (p, a, b, c, d) => (p < a || p > d ? 0 : p < b ? (p - a) / (b - a || 1) : p <= c ? 1 : 1 - (p - c) / (d - c || 1));
const rngOf = (seed) => { let n = (Math.abs(seed | 0) % 2147483646) || 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
const seedOf = (e) => ((e.t0 | 0) ^ ((e.x | 0) * 73856093) ^ ((e.y | 0) * 19349663)) || 1;
// ทิศหลักจากผู้ตีไปเป้า (แบบเดียวกับ Board.coneToward)
function dirOf(e) {
  if (e.dir && DIRS[e.dir]) return DIRS[e.dir];
  if (!okT(e.to)) return [0, -1];
  const dx = e.to.x - e.x, dy = e.to.y - e.y;
  return Math.abs(dx) >= Math.abs(dy) ? [dx >= 0 ? 1 : -1, 0] : [0, dy >= 0 ? 1 : -1];
}
// สี่เหลี่ยมหมุน (เศษแสง) ที่พิกัดจอ
function sq(g, x, y, sz, rot, c, a) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = rgba(c, a); g.fillRect(-sz / 2, -sz / 2, sz, sz);
  g.restore();
}
// เส้นโค้งบนพื้น: จุดบนวงรัศมี r (หน่วยช่อง) รอบ (cx, cy) มุม an (เรเดียนในระนาบกระดาน)
const ground = (cx, cy, r, an) => P(cx + Math.cos(an) * r, cy + Math.sin(an) * r);
// พัดบนพื้น (เซกเตอร์วง) จากมุม a0 ถึง a1 รัศมี r0..r1
function sector(g, cx, cy, r0, r1, a0, a1) {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 0.12));
  g.beginPath();
  for (let i = 0; i <= n; i++) { const [x, y] = ground(cx, cy, r1, a0 + ((a1 - a0) * i) / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const [x, y] = ground(cx, cy, r0, a0 + ((a1 - a0) * i) / n); g.lineTo(x, y); }
  g.closePath();
}
// แถบคมเรียวปลายแหลม (พิกัดจอ)
function blade(g, x0, y0, x1, y1, w, c, a) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  g.fillStyle = rgba(c, a);
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); g.fill();
}
// เศษสี่เหลี่ยมกระเด็นจากจุด (พิกัดจอ)
function shards(g, x, y, p, R, n, seed, c, up = 1) {
  const rnd = rngOf(seed), k = 1 - p;
  for (let i = 0; i < n; i++) {
    const an = rnd() * TAU, d = R * (0.3 + rnd() * 0.9) * easeOut3(p), sz = R * (0.07 + rnd() * 0.1);
    sq(g, x + Math.cos(an) * d, y + Math.sin(an) * d * 0.55 - up * R * (0.2 + rnd() * 0.9) * p + p * p * R * 0.35, sz, rnd() * TAU + p * 5, c, 0.95 * k);
  }
}

// ---------- ตีปกติ: ฟันเสี้ยวจันทร์ ----------
function slashFx(g, e, p, lowQ, tone = ORANGE) {
  const at = okT(e.to) ? e.to : e;
  const [bx, by, s] = P(at.x + 0.5, at.y + 0.5);
  const cx = bx, cy = by - s * 0.5, R = s * 0.85, H = MUIMI_HIT_P.muimiSlash;
  const grow = easeOut3(clamp01(p / H)), a = env(p, 0, 0.06, 0.6, 1);
  g.save(); g.globalCompositeOperation = "lighter";
  // เสี้ยวจันทร์สองชั้น กวาดจากบนซ้ายลงล่างขวา
  const a0 = -2.5, a1 = a0 + 3.3 * grow;
  for (const [w, c, al] of [[0.34, tone, 0.75], [0.16, GOLD, 0.9], [0.06, WHITE, 1]]) {
    g.strokeStyle = rgba(c, al * a); g.lineWidth = Math.max(1.5, R * w * (0.5 + 0.5 * Math.sin(Math.PI * grow)));
    g.lineCap = "round";
    g.beginPath(); g.ellipse(cx, cy, R, R * 0.7, -0.5, a0, a1); g.stroke();
  }
  if (p >= H) {
    const q = (p - H) / (1 - H);
    glow(g, cx, cy, R * (0.8 + q * 1.2), tone, 0.6 * (1 - q), WHITE);
    if (!e.dodge) shards(g, cx, cy, q, R * 1.5, lowQ ? 5 : 11, seedOf(e), GOLD);
  }
  g.restore();
}

// ---------- ระหว่างดาบสะบั้น: กวาดครึ่งวงบนพื้น ----------
function arcFx(g, e, p, lowQ) {
  const [vx, vy] = dirOf(e), base = Math.atan2(vy, vx), R = (Number(e.r) || 2) + 0.55;
  const cx = e.x + 0.5, cy = e.y + 0.5, H = MUIMI_HIT_P.muimiArc;
  const sweep = easeOut3(clamp01(p / H)), a = env(p, 0, 0.05, 0.55, 1);
  const a0 = base - Math.PI / 2, a1 = a0 + Math.PI * sweep;
  g.save(); g.globalCompositeOperation = "lighter";
  // พื้นไฟที่ดาบกวาดผ่าน
  const [gx, gy, s] = P(cx, cy);
  const grad = g.createRadialGradient(gx, gy, s * 0.2, gx, gy, s * R);
  grad.addColorStop(0, rgba(GOLD, 0.05 * a)); grad.addColorStop(0.7, rgba(ORANGE, 0.42 * a)); grad.addColorStop(1, rgba(FIRE, 0.7 * a));
  g.fillStyle = grad; sector(g, cx, cy, 0.35, R, a0, a1); g.fill();
  // ขอบคมดาบด้านนอก
  g.strokeStyle = rgba(WHITE, 0.95 * a); g.lineWidth = Math.max(2, s * 0.07); g.lineJoin = "round";
  g.beginPath();
  const n = 24;
  for (let i = 0; i <= n; i++) { const [x, y] = ground(cx, cy, R, a0 + ((a1 - a0) * i) / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
  // ใบดาบนำหน้า
  if (p < H + 0.08) {
    const [tx, ty] = ground(cx, cy, R * 1.05, a1), [ox, oy] = ground(cx, cy, 0.25, a1);
    blade(g, ox, oy - s * 0.35, tx, ty - s * 0.25, s * 0.2, GOLD, 0.95);
    blade(g, ox, oy - s * 0.35, tx, ty - s * 0.25, s * 0.07, WHITE, 1);
  }
  // เปลวสี่เหลี่ยมลุกขึ้นจากครึ่งวงหลังกวาดผ่าน
  if (p > H * 0.5) {
    const q = clamp01((p - H * 0.5) / (1 - H * 0.5)), rnd = rngOf(seedOf(e)), N = lowQ ? 10 : 22;
    for (let i = 0; i < N; i++) {
      const an = a0 + rnd() * Math.PI, rr = 0.5 + rnd() * (R - 0.5), d = rnd() * 0.5;
      if (an > a1) continue;
      const [x, y, ss] = ground(cx, cy, rr, an), l = clamp01((q - d) / 0.5);
      if (l <= 0 || l >= 1) continue;
      sq(g, x, y - ss * (0.1 + l * (0.6 + rnd() * 0.6)), ss * (0.08 + rnd() * 0.08) * (1 - l * 0.5), l * 4 + rnd() * TAU, rnd() < 0.5 ? ORANGE : GOLD, Math.sin(Math.PI * l));
    }
  }
  g.restore();
}

// ---------- หายไปซะ: เส้นพุ่ง + เงาค้างของตัวมุยมิ ----------
//  e: { x, y (ช่องเริ่ม), to, tower, img (ภาพตัวเต็ม), moveMs (เวลาที่ตัววิ่งถึงปลายทาง) } — เล่นพร้อมตัวที่เลื่อนตามเส้นทาง (useStateDiffFx)
const GHOSTS = {};
function ghostImg(src) {
  if (!src || typeof Image === "undefined") return null;
  let im = GHOSTS[src];
  if (!im) { im = GHOSTS[src] = new Image(); im.src = src; }
  return im.complete && im.naturalWidth ? im : null;
}
function dashFx(g, e, p, lowQ) {
  if (!okT(e.to)) return;
  const T = e.dur || MUIMI_FX_DUR.muimiDash, run = clamp01((e.moveMs || T * 0.5) / T);
  const [x0, y0, s0] = P(e.x + 0.5, e.y + 0.5), [x1, y1, s1] = P(e.to.x + 0.5, e.to.y + 0.5);
  const head = clamp01(p / (run || 1)), tail = easeOut3(clamp01((p - run * 0.35) / (1 - run * 0.35))), a = 1 - clamp01((p - run) / (1 - run || 1));
  const lx = (t) => x0 + (x1 - x0) * t, gy = (t) => y0 + (y1 - y0) * t, sAt = (t) => s0 + (s1 - s0) * t, ly = (t) => gy(t) - sAt(t) * 0.5;
  const tone = e.tower ? FIRE : ORANGE;
  g.save();
  // เงาค้างของตัว (ภาพตัวเต็มจางๆ ไล่ตามทาง)
  const im = ghostImg(e.img);
  if (im) {
    const N = lowQ ? 3 : 5, face = x1 >= x0 ? 1 : -1;
    for (let i = 1; i <= N; i++) {
      const t = head - (i / (N + 1)) * Math.min(head, 0.75);
      if (t <= tail) continue;
      const s = sAt(t), H = s * 1.55, W = (H * im.naturalWidth) / im.naturalHeight;
      g.save(); g.globalAlpha = 0.42 * (1 - i / (N + 1)) * a;
      g.translate(lx(t), gy(t) + s * 0.12); g.scale(face, 1);
      g.drawImage(im, -W * 0.6, -H, W, H);
      g.restore();
    }
  }
  g.globalCompositeOperation = "lighter";
  // ลำแสงตามทางพุ่ง: ขอบส้ม → ทอง → แกนขาว
  blade(g, lx(tail), ly(tail), lx(head), ly(head), s0 * 0.55, tone, 0.55 * a);
  blade(g, lx(tail), ly(tail), lx(head), ly(head), s0 * 0.26, GOLD, 0.85 * a);
  blade(g, lx(tail), ly(tail), lx(head), ly(head), s0 * 0.09, WHITE, a);
  // เส้นความเร็วขนานสองข้าง
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.lineCap = "round";
  for (const k of [-0.45, -0.25, 0.25, 0.45]) {
    const t0 = Math.max(tail, head - 0.45 - Math.abs(k) * 0.3), ox = nx * s0 * k, oy = ny * s0 * k;
    g.strokeStyle = rgba(k * k > 0.1 ? tone : GOLD, 0.7 * a); g.lineWidth = Math.max(1.5, s0 * 0.035);
    g.beginPath(); g.moveTo(lx(t0) + ox, ly(t0) + oy); g.lineTo(lx(head) + ox, ly(head) + oy); g.stroke();
  }
  // หัวพุ่ง + ฝุ่นแสงที่ปลายทาง
  glow(g, lx(head), ly(head), s0 * 0.9, tone, 0.6 * a);
  if (p > run) { const q = (p - run) / (1 - run || 1); glow(g, x1, y1 - s1 * 0.2, s1 * (0.7 + q * 1.3), GOLD, 0.6 * (1 - q)); }
  const rnd = rngOf(seedOf(e)), N = lowQ ? 10 : 24;
  for (let i = 0; i < N; i++) {
    const t = rnd() * head, l = clamp01(p * 1.5 - t * 0.5);
    sq(g, lx(t) + (rnd() - 0.5) * s0 * 0.7, ly(t) + (rnd() - 0.5) * s0 * 0.7 - l * s0 * 0.5, s0 * (0.06 + rnd() * 0.08), rnd() * TAU + p * 6, rnd() < 0.5 ? tone : GOLD, (1 - l) * a);
  }
  g.restore();
}

// ---------- คมดาบแห่งการบดขยี้: หมุนตัว 360° ----------
function spinFx(g, e, p, lowQ) {
  const cx = e.x + 0.5, cy = e.y + 0.5, R = (Number(e.r) || 3) + 0.55;
  const [gx, gy, s] = P(cx, cy);
  const SPIN = 0.5, turn = easeOut3(clamp01(p / SPIN)), a = env(p, 0, 0.05, 0.6, 1);
  const head = -Math.PI / 2 + TAU * 1.25 * turn, trail = Math.min(TAU, TAU * 1.25 * turn);
  g.save(); g.globalCompositeOperation = "lighter";
  // หางดาบหมุนรอบตัว (จางตามระยะจากหัว)
  const seg = 28;
  for (let i = 0; i < seg; i++) {
    const t0 = head - (trail * i) / seg, t1 = head - (trail * (i + 1)) / seg, k = 1 - i / seg;
    g.fillStyle = rgba(i % 3 ? ROCK : ORANGE, 0.5 * k * a);
    sector(g, cx, cy, 0.4, R * (0.55 + 0.45 * turn), t1, t0); g.fill();
  }
  if (p < SPIN + 0.06) {
    const [tx, ty] = ground(cx, cy, R * (0.55 + 0.45 * turn), head);
    blade(g, gx, gy - s * 0.4, tx, ty - s * 0.2, s * 0.24, GOLD, 0.95);
    blade(g, gx, gy - s * 0.4, tx, ty - s * 0.2, s * 0.08, WHITE, 1);
  }
  // คลื่นกระแทกหิน + เศษหินหลังหมุนจบ
  if (p > SPIN * 0.8) {
    const q = clamp01((p - SPIN * 0.8) / (1 - SPIN * 0.8)), rr = R * (0.3 + 0.75 * easeOut3(q));
    g.strokeStyle = rgba(DUST, 0.9 * (1 - q)); g.lineWidth = Math.max(2, s * 0.16 * (1 - q));
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = ground(cx, cy, rr, (TAU * i) / 40); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.stroke();
    glow(g, gx, gy - s * 0.3, s * (1 + q * 1.5), ORANGE, 0.5 * (1 - q), WHITE);
    const rnd = rngOf(seedOf(e)), N = lowQ ? 12 : 28;
    g.globalCompositeOperation = "source-over";
    for (let i = 0; i < N; i++) {
      const an = rnd() * TAU, d = 0.6 + rnd() * (R - 0.6), [x, y, ss] = ground(cx, cy, d * easeOut3(q), an);
      const h = Math.sin(Math.PI * q) * ss * (0.5 + rnd() * 1.1);
      sq(g, x, y - h, ss * (0.09 + rnd() * 0.12), rnd() * TAU + q * 7, rnd() < 0.6 ? ROCK : DUST, 1 - q * q);
    }
  }
  g.restore();
}

// ---------- เปิดท่าไม้ตาย: คลื่นระเบิดรอบตัว ----------
function burstFx(g, e, p, lowQ) {
  const cx = e.x + 0.5, cy = e.y + 0.5, [gx, gy, s] = P(cx, cy);
  const a = env(p, 0, 0.04, 0.5, 1);
  g.save(); g.globalCompositeOperation = "lighter";
  // เสาแสงพุ่งขึ้น
  const pil = env(p, 0, 0.08, 0.3, 0.7), w = s * (0.5 + 0.3 * Math.sin(p * 30)) * pil;
  if (pil > 0) {
    const grad = g.createLinearGradient(gx, gy, gx, gy - s * 4.5);
    grad.addColorStop(0, rgba(WHITE, 0.9 * pil)); grad.addColorStop(0.3, rgba(GOLD, 0.7 * pil)); grad.addColorStop(1, rgba(ORANGE, 0));
    g.fillStyle = grad; g.fillRect(gx - w / 2, gy - s * 4.5, w, s * 4.5);
  }
  glow(g, gx, gy - s * 0.4, s * (0.8 + p * 2.2), ORANGE, 0.75 * a, WHITE);
  // วงคลื่นสองชั้นแผ่ออกบนพื้น
  for (const d of [0, 0.16]) {
    const q = clamp01((p - d) / (0.75 - d));
    if (q <= 0 || q >= 1) continue;
    const rr = 0.3 + 2.6 * easeOut3(q);
    g.strokeStyle = rgba(d ? ORANGE : GOLD, 0.95 * (1 - q)); g.lineWidth = Math.max(2, s * 0.22 * (1 - q));
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const [x, y] = ground(cx, cy, rr, (TAU * i) / 40); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.stroke();
  }
  // สี่เหลี่ยมส้มพุ่งขึ้นรอบตัว
  const rnd = rngOf(seedOf(e)), N = lowQ ? 14 : 32;
  for (let i = 0; i < N; i++) {
    const an = rnd() * TAU, d = 0.3 + rnd() * 1.8, del = rnd() * 0.35, l = clamp01((p - del) / 0.6);
    if (l <= 0 || l >= 1) continue;
    const [x, y, ss] = ground(cx, cy, d * (0.4 + 0.6 * l), an);
    sq(g, x, y - ss * l * (1.2 + rnd() * 1.8), ss * (0.08 + rnd() * 0.12), rnd() * TAU + l * 5, rnd() < 0.5 ? ORANGE : GOLD, Math.sin(Math.PI * l));
  }
  g.restore();
}

// ---------- ท่าทางของภาพตัวเต็มระหว่างฟัน (ผู้ใช้สั่ง 2026-12-06: ภาพต้องหมุน/เหวี่ยงไปพร้อมเอฟเฟกต์) ----------
//  เอฟเฟกต์ที่มีเจ้าของ (e.by / e.id) จดท่าไว้ที่นี่ทุกเฟรม → standeeFx.drawStandee ถาม standeeSwing(id, now)
//  คืน { rot (เรเดียน · บวก = เอนไปข้างหน้า), dx (ช่อง · ไปข้างหน้า), hop (ช่อง · ลอยขึ้น), sx (สเกลแนวนอน — หมุนรอบแกนตั้ง) }
const SWING = new Map();
const SWING_KIND = { muimiSlash: "slash", muimiCut: "slash", muimiArc: "arc", muimiSpin: "spin" };
const easeIO = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export function standeeSwing(id, now) {
  const w = id != null && SWING.get(id);
  if (!w) return null;
  const p = (now - w.t0) / w.dur;
  if (p < 0 || p >= 1) { if (p >= 1) SWING.delete(id); return null; }
  if (w.kind === "spin") {
    // หมุนตัว 2 รอบ (สเกลแนวนอนพลิกไปมา) + ย่อตัวแล้วเด้งขึ้นตอนคลื่นกระแทก
    const turn = easeIO(clamp01(p / 0.55));
    return { rot: Math.sin(turn * TAU) * 0.22, dx: 0, hop: Math.sin(Math.PI * clamp01(p / 0.6)) * 0.22, sx: Math.cos(turn * TAU * 2) };
  }
  const big = w.kind === "arc" ? 1.6 : 1, H = w.hit;
  // ง้างไปข้างหลัง → เหวี่ยงไปข้างหน้าถึงจังหวะปะทะ → ค่อยๆ คืนท่า
  let rot, dx;
  if (p < H * 0.55) { const q = easeOut3(p / (H * 0.55)); rot = -0.38 * big * q; dx = -0.1 * q; }
  else if (p < H) { const q = easeOut3((p - H * 0.55) / (H * 0.45)); rot = (-0.38 + 1.0 * q) * big; dx = -0.1 + 0.38 * q * big; }
  else { const q = easeIO((p - H) / (1 - H)); rot = 0.62 * big * (1 - q); dx = 0.28 * big * (1 - q); }
  return { rot, dx, hop: w.kind === "arc" ? Math.sin(Math.PI * clamp01(p / H)) * 0.12 : 0, sx: 1 };
}

export function muimiFx(g, e, now, lowQ) {
  const T = e.dur || MUIMI_FX_DUR[e.kind] || 800, p = (now - e.t0) / T;
  if (p < 0 || p > 1) return;
  const owner = e.by != null ? e.by : e.id, sk = SWING_KIND[e.kind];
  if (sk && owner != null) {
    const cur = SWING.get(owner);
    if (!cur || cur.t0 !== e.t0) SWING.set(owner, { kind: sk, t0: e.t0, dur: sk === "spin" ? T * 0.7 : T, hit: e.kind === "muimiArc" ? MUIMI_HIT_P.muimiArc : MUIMI_HIT_P.muimiSlash });
  }
  switch (e.kind) {
    case "muimiSlash": slashFx(g, e, p, lowQ); return;
    case "muimiCut": slashFx(g, { ...e, to: { x: e.x, y: e.y } }, p, lowQ, e.tower ? FIRE : ORANGE); return;
    case "muimiArc": arcFx(g, e, p, lowQ); return;
    case "muimiDash": dashFx(g, e, p, lowQ); return;
    case "muimiSpin": spinFx(g, e, p, lowQ); return;
    case "muimiBurst": burstFx(g, e, p, lowQ); return;
    default:
  }
}

// socket "muimiFx" → รายการเอฟเฟกต์ + จุดที่กล้องตาม + จังหวะจอสั่น (ms)
export function muimiEventFx(ev) {
  const out = { fx: [], look: [], shake: [] };
  const kind = ev && EVENT_FX[ev.kind];
  if (!kind) return out;
  if (ev.kind === "slash") {
    // id (ไว้ขยับภาพตัวมุยมิ) ใส่เฉพาะรอยแรก — หลายรอย = เหวี่ยงครั้งเดียว
    for (const h of Array.isArray(ev.hits) ? ev.hits : []) if (okT(h)) out.fx.push({ kind, x: h.x, y: h.y, id: out.fx.length ? undefined : ev.id });
    return out;
  }
  const at = ev.at;
  if (!okT(at)) return out;
  const f = { kind, id: ev.id, x: at.x, y: at.y };
  if (ev.dir) f.dir = ev.dir;
  if (ev.r) f.r = ev.r;
  if (ev.kind === "arc") out.shake.push(MUIMI_MS.muimiArc * MUIMI_HIT_P.muimiArc);
  if (ev.kind === "spin") { out.look.push([at, 0]); out.shake.push(MUIMI_FX_DUR.muimiSpin * 0.45); }
  if (ev.kind === "burst") { out.look.push([at, 0]); out.shake.push(80); }
  out.fx.push(f);
  return out;
}

// ---------- ออร่าค้าง: ดาบสะบั้นที่แท้จริง — สี่เหลี่ยมสีส้มลอยขึ้นรอบตัว ----------
const AURA_N = 14, AURA_MS = 2600;
function auraSquares(g, x, y, now, lowQ, alpha, front) {
  const [bx, by, s] = P(x, y);
  g.save(); g.globalAlpha *= alpha; g.globalCompositeOperation = "lighter";
  const N = lowQ ? AURA_N / 2 : AURA_N;
  for (let i = front ? 1 : 0; i < N; i += 2) {
    // ค่าคงที่ต่อชิ้น (ไม่สุ่มใหม่ทุกเฟรม): มุมรอบตัว · ระยะ · ความเร็ว · ขนาด
    const h1 = Math.sin(i * 12.9898) * 43758.5453, h2 = Math.sin(i * 78.233) * 12543.123;
    const r1 = h1 - Math.floor(h1), r2 = h2 - Math.floor(h2);
    const life = ((now / (AURA_MS * (0.75 + r1 * 0.6)) + r2) % 1 + 1) % 1;
    const an = r1 * TAU + now / 2400, rad = s * (0.3 + r2 * 0.28);
    const px = bx + Math.cos(an) * rad, py = by + Math.sin(an) * rad * 0.42 - s * life * (1.1 + r1 * 0.7);
    const a = Math.sin(Math.PI * life), sz = s * (0.07 + r2 * 0.07) * (1 - life * 0.45);
    sq(g, px, py, sz, life * 3 + r1 * TAU, i % 4 < 2 ? ORANGE : GOLD, 0.9 * a);
    g.strokeStyle = rgba(WHITE, 0.55 * a); g.lineWidth = 1;
    g.save(); g.translate(px, py); g.rotate(life * 3 + r1 * TAU); g.strokeRect(-sz / 2, -sz / 2, sz, sz); g.restore();
  }
  g.restore();
}
export function muimiAuraBack(g, x, y, now, lowQ, alpha = 1) {
  const [bx, by, s] = P(x, y);
  g.save(); g.globalAlpha *= alpha; g.globalCompositeOperation = "lighter";
  glow(g, bx, by - s * 0.15, s * 0.7, ORANGE, 0.32 + 0.1 * Math.sin(now / 260), FIRE);
  g.restore();
  auraSquares(g, x, y, now, lowQ, alpha, false);
}
export function muimiAuraFront(g, x, y, now, lowQ, alpha = 1) {
  auraSquares(g, x, y, now, lowQ, alpha, true);
}
