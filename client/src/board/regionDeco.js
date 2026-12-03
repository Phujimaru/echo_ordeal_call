// ============================================================
//  ลายบนพื้นกระดาน + อนุภาคเสริม ของด่าน Origin III · VI · VII (ยกระดับภาพ 2026-12-03 — UI_PLAN.md)
//   ทุกอย่างแบนอยู่บนพื้น (ไม่บังช่อง ไม่เพิ่มสิ่งกีดขวาง) — ผังด่าน/กติกาเหมือนเดิม
//   deco(c)  อบลงชั้นกระดาน (ทั้งแบบเอียงและภาพพื้นผิว flat) · ใช้ P() จึงตามมุมกล้องเอง
//   ambient  วาดทุกเฟรม (lowQ ข้าม) — ตำแหน่งสุ่มคงที่ต่อผัง (seed จากขนาดกระดาน)
// ============================================================
import { P, gEllipse, gPoly, glow, quad, rng } from "./boardGeo";

const TAU = Math.PI * 2;
const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const CACHE = new Map();
function cached(name, info, make) {
  const k = `${name}|${info.area}|${info.cols}x${info.rows}`;
  if (!CACHE.has(k)) CACHE.set(k, make(rng(info.cols * 131 + info.rows * 17 + name.length * 7)));
  return CACHE.get(k);
}
// สีพื้นต่างกันทีละช่อง (หินปูพื้น/ดิน/น้ำแข็ง) — โปร่งบาง ทับลายหมากรุกเดิม
function tileVariation(g, info, R, cols, inset = 0.03) {
  for (let y = 0; y < info.rows; y++) for (let x = 0; x < info.cols; x++) {
    quad(g, x, y, inset); g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fill();
  }
}
// เส้นบนพื้น (หน่วยช่อง)
function line(g, pts, col, w) { gPoly(g, pts, false); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
// เส้นแตกสุ่มเดิน (หน่วยช่อง) → [[x, y], …]
function walk(R, x, y, n, step, info) {
  const pts = [[x, y]];
  let a = R() * TAU;
  for (let i = 0; i < n; i++) {
    a += (R() - 0.5) * 1.3;
    x = Math.max(0.05, Math.min(info.cols - 0.05, x + Math.cos(a) * step));
    y = Math.max(0.05, Math.min(info.rows - 0.05, y + Math.sin(a) * step));
    pts.push([x, y]);
  }
  return pts;
}

// =================================================================== VII · จุดสิ้นสุดของโลก — ลานหินออบซิเดียนแตก ลาวาไหลตามรอยต่อ
function lavaSeams(info) {
  return cached("seam", info, (R) => {
    const seams = [];
    // ลาวาไหลในรอยแยกคดเคี้ยว (ไม่เดินตามเส้นตาราง — ไม่ให้ดูเหมือนกรอบเลือกช่อง) + กิ่งแยก
    const n = Math.max(4, Math.round(info.cols * info.rows / 34));
    for (let s = 0; s < n; s++) {
      const main = walk(R, R() * info.cols, R() * info.rows, 7 + Math.floor(R() * 6), 0.28, info);
      seams.push(main);
      for (let b = 0; b < 2; b++) { const at = main[2 + Math.floor(R() * (main.length - 3))]; seams.push(walk(R, at[0], at[1], 3 + Math.floor(R() * 3), 0.2, info)); }
    }
    // รอยแตกในเนื้อหิน (เส้นคด)
    const cracks = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 9); i++) cracks.push(walk(R, R() * info.cols, R() * info.rows, 3 + Math.floor(R() * 3), 0.22, info));
    const embers = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 5); i++) embers.push([R() * info.cols, R() * info.rows, R()]);
    return { seams, cracks, embers };
  });
}
export function deco7(c) {
  const { g, info, night } = c, R = rng(info.cols * 7 + info.rows);
  // แผ่นหินแต่ละช่องสีต่างกัน + ขอบนูน (สว่างด้านไกล มืดด้านใกล้)
  tileVariation(g, info, R, night
    ? ["rgba(0,0,0,.10)", "rgba(0,0,0,.2)", "rgba(60,30,40,.18)", "rgba(20,10,14,.28)", "rgba(90,40,30,.12)"]
    : ["rgba(0,0,0,.06)", "rgba(0,0,0,.16)", "rgba(80,40,46,.16)", "rgba(20,10,14,.22)", "rgba(120,60,40,.12)"]);
  for (let y = 0; y < info.rows; y++) for (let x = 0; x < info.cols; x++) {
    line(g, [[x + 0.06, y + 0.06], [x + 0.94, y + 0.06]], "rgba(255,220,200,.10)", 1);
    line(g, [[x + 0.06, y + 0.94], [x + 0.94, y + 0.94]], "rgba(0,0,0,.28)", 1.2);
  }
  const { seams, cracks, embers } = lavaSeams(info);
  // รอยแตกในเนื้อหิน: เงาดำ + แกนส้มจาง
  for (const pts of cracks) { line(g, pts, "rgba(0,0,0,.45)", 2.2); line(g, pts, night ? "rgba(255,120,40,.55)" : "rgba(255,120,40,.4)", 0.9); }
  // ลาวาในร่อง: เรือง → ส้ม → เหลืองร้อน
  for (const pts of seams) {
    const mid = pts[Math.floor(pts.length / 2)], p = P(mid[0], mid[1]);
    glow(g, p[0], p[1], p[2] * 1.4, "255,90,30", night ? 0.32 : 0.22);
    line(g, pts, "rgba(255,80,20,.35)", Math.max(4, p[2] * 0.16));
    line(g, pts, "#ff6a1f", Math.max(2, p[2] * 0.07));
    line(g, pts, "#ffd36a", Math.max(0.8, p[2] * 0.025));
  }
  // ถ่านคุ/เศษหินบนพื้น
  for (const [x, y, r] of embers) {
    const p = P(x, y);
    if (r < 0.35) { g.fillStyle = r < 0.12 ? "#ffb14a" : "rgba(255,110,40,.75)"; g.beginPath(); g.arc(p[0], p[1], Math.max(0.8, p[2] * 0.03), 0, TAU); g.fill(); }
    else { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(p[0], p[1], p[2] * (0.03 + r * 0.05), p[2] * (0.02 + r * 0.03), r * 3, 0, TAU); g.fill(); }
  }
}
export function ambient7(g, f, t) {
  const { info, night } = f;
  const { seams } = lavaSeams(info);
  // ลาวาเต้นเป็นจังหวะตามร่อง
  seams.forEach((pts, i) => {
    const q = 0.5 + 0.5 * Math.sin(t / 650 + i * 1.7);
    const k = (t / 2600 + i * 0.37) % 1, j = Math.min(pts.length - 2, Math.floor(k * (pts.length - 1))), u = k * (pts.length - 1) - j;
    const a = pts[j], b = pts[j + 1], p = P(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
    glow(g, p[0], p[1], p[2] * 0.5, "255,170,60", (night ? 0.5 : 0.38) * q);
  });
  // เถ้าลอยขวาง (สีเทา) + ประกายไฟลอยขึ้น
  for (let i = 0; i < 30; i++) {
    const ph = (t / (9000 + (i % 5) * 1300) + hash(i, 41)) % 1;
    const [x, y] = P(-2 + ph * (info.cols + 4), hash(i, 42) * info.rows, 0.6 + hash(i, 43) * 2 + Math.sin(t / 900 + i) * 0.2);
    g.globalAlpha = Math.sin(ph * Math.PI) * 0.6; g.fillStyle = i % 4 ? "#8a7f86" : "#c9b9c2";
    g.fillRect(x, y, 2, 1.4);
  }
  for (let i = 0; i < 18; i++) {
    const s = seams[i % seams.length], m = s[i % s.length], ph = (t / (1800 + (i % 4) * 400) + hash(i, 44)) % 1;
    const [x, y] = P(m[0] + Math.sin(t / 500 + i) * 0.12, m[1], ph * 1.8);
    g.globalAlpha = Math.sin(ph * Math.PI); g.fillStyle = i % 3 ? "#ff9a3a" : "#ffe28a";
    g.fillRect(x - 1, y - 1, 2.4, 2.4);
  }
  g.globalAlpha = 1;
}

// =================================================================== VI · อาณาจักรน้ำแข็ง — ทะเลสาบน้ำแข็งใส รอยร้าว กองหิมะ
function iceLayout(info) {
  return cached("ice", info, (R) => {
    const cracks = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 16); i++) {
      const main = walk(R, R() * info.cols, R() * info.rows, 5 + Math.floor(R() * 4), 0.35, info);
      cracks.push(main);
      const at = main[2 + Math.floor(R() * (main.length - 3))];
      cracks.push(walk(R, at[0], at[1], 2 + Math.floor(R() * 2), 0.25, info));
    }
    const drifts = [];
    // กองหิมะชิดขอบกระดาน + กระจายเป็นหย่อม
    for (let i = 0; i < Math.round((info.cols + info.rows) * 0.9); i++) {
      const side = Math.floor(R() * 4), u = R();
      const x = side === 0 ? u * info.cols : side === 1 ? info.cols - R() * 0.5 : side === 2 ? u * info.cols : R() * 0.5;
      const y = side === 0 ? R() * 0.5 : side === 1 ? u * info.rows : side === 2 ? info.rows - R() * 0.5 : u * info.rows;
      drifts.push([x, y, 0.35 + R() * 0.45]);
    }
    for (let i = 0; i < Math.round(info.cols * info.rows / 22); i++) drifts.push([R() * info.cols, R() * info.rows, 0.16 + R() * 0.22]);
    const glints = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 4); i++) glints.push([R() * info.cols, R() * info.rows]);
    const streaks = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 7); i++) streaks.push([R() * info.cols, R() * info.rows, 0.4 + R() * 0.9]);
    return { cracks, drifts, glints, streaks };
  });
}
export function deco6(c) {
  const { g, info, night } = c, R = rng(info.cols * 6 + info.rows);
  tileVariation(g, info, R, night
    ? ["rgba(120,180,255,.05)", "rgba(160,210,255,.10)", "rgba(60,110,190,.10)", "rgba(200,230,255,.07)"]
    : ["rgba(120,190,240,.08)", "rgba(170,220,250,.16)", "rgba(90,160,220,.12)", "rgba(255,255,255,.22)"], 0.02);
  const { cracks, drifts, streaks } = iceLayout(info);
  // แสงสะท้อนเฉียงบนผิวน้ำแข็ง
  for (const [x, y, w] of streaks) {
    gPoly(g, [[x, y], [x + w, y - w * 0.55], [x + w + 0.12, y - w * 0.55], [x + 0.12, y]]);
    g.fillStyle = night ? "rgba(200,230,255,.09)" : "rgba(255,255,255,.4)"; g.fill();
  }
  // รอยร้าว: เงาน้ำเงินใต้ + เส้นขาว
  for (const pts of cracks) {
    line(g, pts.map(([x, y]) => [x + 0.03, y + 0.04]), night ? "rgba(20,40,90,.55)" : "rgba(60,120,180,.45)", 1.6);
    line(g, pts, night ? "rgba(220,240,255,.7)" : "rgba(255,255,255,.95)", 1);
  }
  // กองหิมะนุ่ม: ก้อนเล็กหลายก้อนซ้อนเป็นกอง (ขอบไม่กลมเรียบ) · เงาฟ้าด้านใกล้กล้อง + ไฮไลต์ด้านไกล
  for (const [x, y, r] of drifts) {
    const Rr = rng(Math.round(x * 997 + y * 131)), lumps = [];
    for (let k = 0; k < 5; k++) lumps.push([x + (Rr() - 0.5) * r * 1.6, y + (Rr() - 0.5) * r * 0.9, r * (0.35 + Rr() * 0.4)]);
    for (const [lx, ly, lr] of lumps) { gEllipse(g, lx + 0.03, ly + 0.07, lr, 0, 14, lr * 0.62); g.fillStyle = night ? "rgba(30,60,110,.32)" : "rgba(110,160,215,.3)"; g.fill(); }
    for (const [lx, ly, lr] of lumps) { gEllipse(g, lx, ly, lr, 0.02, 14, lr * 0.62); g.fillStyle = night ? "#bccce8" : "#f4f9ff"; g.fill(); }
    for (const [lx, ly, lr] of lumps) { gEllipse(g, lx - lr * 0.2, ly - lr * 0.2, lr * 0.5, 0.03, 12, lr * 0.28); g.fillStyle = night ? "rgba(225,238,255,.75)" : "#ffffff"; g.fill(); }
  }
}
export function ambient6(g, f, t) {
  const { info, night } = f, { glints } = iceLayout(info);
  // ประกายระยิบบนน้ำแข็ง (ดาวสี่แฉก)
  glints.forEach(([x, y], i) => {
    const q = Math.sin(t / 900 + i * 2.39);
    if (q < 0.7) return;
    const a = (q - 0.7) / 0.3, p = P(x, y), r = p[2] * 0.09 * a;
    g.globalAlpha = a; g.strokeStyle = night ? "#dff4ff" : "#ffffff"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(p[0] - r, p[1]); g.lineTo(p[0] + r, p[1]); g.moveTo(p[0], p[1] - r * 1.2); g.lineTo(p[0], p[1] + r * 1.2); g.stroke();
  });
  // ลมหิมะพัดเรียดพื้น
  for (let i = 0; i < 9; i++) {
    const ph = (t / (5200 + i * 700) + hash(i, 51)) % 1, y = hash(i, 52) * info.rows;
    const a = P(-2 + ph * (info.cols + 4), y, 0.08), b = P(-2 + ph * (info.cols + 4) - 1.6, y + 0.2, 0.05);
    const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, `rgba(255,255,255,${0.5 * Math.sin(ph * Math.PI)})`); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.globalAlpha = 1; g.strokeStyle = gr; g.lineWidth = Math.max(1.5, a[2] * 0.06); g.lineCap = "round";
    g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, b[0], b[1]); g.stroke();
  }
  g.lineCap = "butt"; g.globalAlpha = 1;
}

// =================================================================== III · ป่าไม้ต้องสาป — ดินชื้น มอส รากไม้ เห็ดเรืองแสง หมอกเรี่ยพื้น
function forestLayout(info) {
  return cached("forest", info, (R) => {
    const roots = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 11); i++) {
      const main = walk(R, R() * info.cols, R() * info.rows, 4 + Math.floor(R() * 4), 0.3, info);
      roots.push({ pts: main, w: 0.07 + R() * 0.06 });
      const at = main[1 + Math.floor(R() * (main.length - 2))];
      roots.push({ pts: walk(R, at[0], at[1], 2 + Math.floor(R() * 2), 0.22, info), w: 0.035 + R() * 0.03 });
    }
    const moss = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 3); i++) moss.push([R() * info.cols, R() * info.rows, 0.15 + R() * 0.35, R()]);
    const shrooms = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 10); i++) {
      const cx = R() * info.cols, cy = R() * info.rows, n = 2 + Math.floor(R() * 3), hue = R() < 0.6 ? 0 : 1;
      for (let k = 0; k < n; k++) shrooms.push([cx + (R() - 0.5) * 0.4, cy + (R() - 0.5) * 0.3, 0.07 + R() * 0.07, hue]);
    }
    const leaves = [];
    for (let i = 0; i < Math.round(info.cols * info.rows * 0.9); i++) leaves.push([R() * info.cols, R() * info.rows, R()]);
    return { roots, moss, shrooms, leaves };
  });
}
const SHROOM = [["#7dffcf", "125,255,207"], ["#c69bff", "198,155,255"]];
export function deco3(c) {
  const { g, info, night } = c, R = rng(info.cols * 3 + info.rows);
  tileVariation(g, info, R, night
    ? ["rgba(0,0,0,.08)", "rgba(10,30,20,.18)", "rgba(40,30,50,.14)", "rgba(0,0,0,.2)"]
    : ["rgba(0,0,0,.04)", "rgba(40,60,30,.14)", "rgba(70,50,60,.12)", "rgba(20,30,10,.18)", "rgba(110,120,70,.12)"]);
  const { roots, moss, shrooms, leaves } = forestLayout(info);
  // มอสเป็นหย่อม
  for (const [x, y, r, k] of moss) {
    gEllipse(g, x, y, r, 0, 14, r * 0.75);
    g.fillStyle = night ? (k < 0.5 ? "rgba(30,70,50,.45)" : "rgba(20,50,45,.4)") : (k < 0.5 ? "rgba(80,120,60,.45)" : "rgba(60,100,70,.4)"); g.fill();
  }
  // ใบไม้แห้งบนพื้น
  for (const [x, y, r] of leaves) {
    const p = P(x, y);
    g.fillStyle = night ? "rgba(60,48,40,.55)" : ["rgba(150,100,50,.65)", "rgba(120,80,60,.6)", "rgba(165,125,70,.55)", "rgba(110,60,70,.5)"][Math.floor(r * 4)];
    g.beginPath(); g.ellipse(p[0], p[1], p[2] * 0.05, p[2] * 0.024, r * 6, 0, TAU); g.fill();
  }
  // รากไม้ลอยนูน: เงา → เปลือก → ไฮไลต์
  for (const { pts, w } of roots) {
    const s = P(pts[0][0], pts[0][1])[2];
    line(g, pts.map(([x, y]) => [x + 0.03, y + 0.05]), "rgba(0,0,0,.35)", s * w * 1.1);
    line(g, pts, night ? "#2a2230" : "#4a3a40", s * w);
    line(g, pts.map(([x, y]) => [x - 0.01, y - 0.015]), night ? "rgba(120,100,130,.3)" : "rgba(170,150,150,.45)", Math.max(0.8, s * w * 0.3));
  }
  // เห็ดเรืองแสงตัวเล็ก (ก้าน + หมวก)
  for (const [x, y, r, hue] of shrooms) {
    const b = P(x, y), top = P(x, y, r * 1.6), [col, rgb] = SHROOM[hue];
    if (night) glow(g, top[0], top[1], b[2] * 0.3, rgb, 0.35);
    g.strokeStyle = night ? "#cfd8d0" : "#e8e2d0"; g.lineWidth = Math.max(1, b[2] * 0.02);
    g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(top[0], top[1]); g.stroke();
    g.fillStyle = night ? col : hue ? "#9a6ad0" : "#3fbf9a";
    g.beginPath(); g.ellipse(top[0], top[1], b[2] * r * 0.9, b[2] * r * 0.5, 0, Math.PI, 0); g.fill();
    g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(top[0] - b[2] * r * 0.3, top[1] - b[2] * r * 0.2, Math.max(0.6, b[2] * 0.008), 0, TAU); g.fill();
  }
}
export function ambient3(g, f, t) {
  const { info, night } = f, { shrooms } = forestLayout(info);
  // หมอกเรี่ยพื้นไหลช้าๆ
  for (let i = 0; i < 10; i++) {
    const ph = (t / (26000 + i * 3000) + hash(i, 61)) % 1;
    const [x, y, s] = P(-3 + ph * (info.cols + 6), hash(i, 62) * info.rows, 0.15);
    const a = Math.sin(ph * Math.PI) * (night ? 0.16 : 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, s * 2.4);
    gr.addColorStop(0, night ? `rgba(150,190,180,${a})` : `rgba(235,232,245,${a})`); gr.addColorStop(1, "rgba(235,232,245,0)");
    g.save(); g.translate(x, y); g.scale(1, 0.38); g.translate(-x, -y);
    g.fillStyle = gr; g.fillRect(x - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8); g.restore();
  }
  // สปอร์เรืองแสงลอยจากเห็ด
  for (let i = 0; i < 16; i++) {
    const m = shrooms[(i * 7) % shrooms.length], ph = (t / (3800 + (i % 5) * 600) + hash(i, 63)) % 1;
    const [x, y] = P(m[0] + Math.sin(t / 900 + i) * 0.15, m[1], 0.1 + ph * 1.4);
    g.globalAlpha = Math.sin(ph * Math.PI) * (night ? 0.95 : 0.6); g.fillStyle = SHROOM[m[3]][0];
    g.beginPath(); g.arc(x, y, night ? 1.6 : 1.3, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}

// =================================================================== I · อาณาจักรแห่งจุดเริ่มต้น / II · ทุ่งดอกไม้ — หญ้าเป็นกอ ดอกไม้เล็ก ผีเสื้อ
const inPlaza = (info, x, y) => info.plaza && Math.hypot(x - info.plaza.x, y - info.plaza.y) < (info.plaza.r1 || 3) + 0.6;
function meadowLayout(info, rich) {
  return cached(rich ? "meadow2" : "meadow1", info, (R) => {
    const tufts = [], flowers = [], patches = [];
    for (let i = 0; i < Math.round(info.cols * info.rows * (rich ? 1.1 : 1.4)); i++) { const x = R() * info.cols, y = R() * info.rows; if (!inPlaza(info, x, y)) tufts.push([x, y, R()]); }
    const nF = Math.round(info.cols * info.rows / (rich ? 2.2 : 7));
    for (let i = 0; i < nF; i++) {
      const cx = R() * info.cols, cy = R() * info.rows, kind = Math.floor(R() * 4), n = rich ? 4 + Math.floor(R() * 5) : 2 + Math.floor(R() * 3);
      if (inPlaza(info, cx, cy)) continue;
      for (let k = 0; k < n; k++) flowers.push([cx + (R() - 0.5) * 0.5, cy + (R() - 0.5) * 0.35, kind, R()]);
    }
    for (let i = 0; i < Math.round(info.cols * info.rows / 6); i++) { const x = R() * info.cols, y = R() * info.rows; if (!inPlaza(info, x, y)) patches.push([x, y, 0.3 + R() * 0.5, R()]); }
    return { tufts, flowers, patches };
  });
}
const PETAL = { day: ["#ffffff", "#ffd84a", "#ff9cc4", "#b9a2ff"], night: ["#dfe8ff", "#e8d58a", "#d8a2c4", "#a99ae0"] };
function meadowDeco(c, rich) {
  const { g, info, night } = c, R = rng(info.cols * (rich ? 2 : 1) + info.rows * 5);
  tileVariation(g, info, R, night
    ? ["rgba(0,0,0,.04)", "rgba(20,60,60,.1)", "rgba(80,120,140,.06)", "rgba(0,20,30,.1)"]
    : ["rgba(0,0,0,.02)", "rgba(60,110,40,.07)", "rgba(255,250,200,.12)", "rgba(40,90,30,.1)"]);
  const { tufts, flowers, patches } = meadowLayout(info, rich);
  // หย่อมหญ้าสีอ่อน/เข้ม
  for (const [x, y, r, k] of patches) {
    gEllipse(g, x, y, r, 0, 16, r * 0.7);
    g.fillStyle = night ? (k < 0.5 ? "rgba(60,110,110,.18)" : "rgba(10,30,40,.18)") : (k < 0.5 ? "rgba(200,230,150,.3)" : "rgba(80,140,60,.18)"); g.fill();
  }
  // กอหญ้า (ใบแหลม 3–4 ใบ)
  g.lineCap = "round";
  for (const [x, y, r] of tufts) {
    const b = P(x, y), h = b[2] * (0.08 + r * 0.06);
    g.strokeStyle = night ? (r < 0.5 ? "#2e5a55" : "#3f7068") : (r < 0.5 ? "#6fa356" : "#8cc06c"); g.lineWidth = Math.max(1, b[2] * 0.018);
    g.beginPath();
    for (const d of [-1, -0.35, 0.3, 1]) { g.moveTo(b[0] + d * h * 0.15, b[1]); g.quadraticCurveTo(b[0] + d * h * 0.3, b[1] - h * 0.6, b[0] + d * h * 0.55, b[1] - h * (1 - Math.abs(d) * 0.25)); }
    g.stroke();
  }
  g.lineCap = "butt";
  // ดอกไม้ 5 กลีบ
  const pal = PETAL[night ? "night" : "day"];
  for (const [x, y, kind, r] of flowers) {
    const p = P(x, y), s = p[2] * (rich ? 0.035 + r * 0.02 : 0.03 + r * 0.015);
    g.fillStyle = pal[kind];
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + r; g.beginPath(); g.ellipse(p[0] + Math.cos(a) * s, p[1] + Math.sin(a) * s * 0.6, s * 0.75, s * 0.5, a, 0, TAU); g.fill(); }
    g.fillStyle = kind === 1 ? "#e88a2a" : "#ffd84a"; g.beginPath(); g.arc(p[0], p[1], s * 0.5, 0, TAU); g.fill();
  }
}
export const deco1 = (c) => meadowDeco(c, false);
export const deco2 = (c) => meadowDeco(c, true);
// ผีเสื้อบินวน (กลางวัน) · หิ่งห้อย (กลางคืน)
export function butterflies(g, f, t, n) {
  const { info, night } = f;
  for (let i = 0; i < n; i++) {
    const a = t / (5200 + i * 600) + i * 2.1;
    const bx = hash(i, 71) * info.cols + Math.cos(a) * 1.4, by = hash(i, 72) * info.rows + Math.sin(a * 1.3) * 0.9;
    const [x, y] = P(bx, by, 0.9 + Math.sin(a * 3) * 0.25);
    if (night) { glow(g, x, y, 9, "255,240,150", 0.5 + 0.4 * Math.sin(t / 260 + i)); continue; }
    const flap = Math.abs(Math.sin(t / 90 + i)), w = 5 * (0.35 + flap * 0.65);
    g.fillStyle = ["#ffffff", "#ffd84a", "#ff9cc4", "#9fd0ff"][i % 4];
    g.beginPath(); g.ellipse(x - w * 0.6, y, w * 0.7, 3.6, -0.4, 0, TAU); g.ellipse(x + w * 0.6, y, w * 0.7, 3.6, 0.4, 0, TAU); g.fill();
    g.fillStyle = "#3a2a30"; g.fillRect(x - 0.6, y - 2.5, 1.2, 5);
  }
}

// =================================================================== IV · หาดทราย — ลายคลื่นทราย เปลือกหอย ปลาดาว ทรายเปียก
function beachLayout(info) {
  return cached("beach", info, (R) => {
    const ripples = [], shells = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 2.5); i++) ripples.push([R() * info.cols, R() * info.rows, 0.4 + R() * 0.6]);
    for (let i = 0; i < Math.round(info.cols * info.rows / 6); i++) shells.push([R() * info.cols, R() * info.rows, Math.floor(R() * 4), R()]);
    return { ripples, shells };
  });
}
export function deco4(c) {
  const { g, info, night } = c, R = rng(info.cols * 4 + info.rows);
  tileVariation(g, info, R, night
    ? ["rgba(0,0,0,.04)", "rgba(40,60,100,.08)", "rgba(200,210,255,.05)"]
    : ["rgba(0,0,0,.02)", "rgba(180,140,80,.08)", "rgba(255,250,230,.2)", "rgba(150,110,60,.07)"]);
  const { ripples, shells } = beachLayout(info);
  // ลายคลื่นทรายจากลม (เส้นโค้งคู่ เงา + ไฮไลต์)
  for (const [x, y, w] of ripples) {
    const pts = [], hi = [];
    for (let k = 0; k <= 6; k++) { const u = x + (k / 6) * w, v = y + Math.sin(k / 6 * Math.PI * 1.5) * 0.05; pts.push([u, v]); hi.push([u, v - 0.025]); }
    line(g, pts, night ? "rgba(20,30,60,.22)" : "rgba(150,110,60,.28)", 1.2);
    line(g, hi, night ? "rgba(220,230,255,.1)" : "rgba(255,250,235,.55)", 1);
  }
  // เปลือกหอย · ปลาดาว · หินกรวด
  for (const [x, y, kind, r] of shells) {
    const p = P(x, y), s = p[2] * (0.04 + r * 0.02);
    if (kind === 0) { // ปลาดาว
      g.fillStyle = night ? "#a0707a" : "#ff8a5a"; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + r * 3, rr = k % 2 ? s * 0.45 : s * 1.2; g.lineTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr * 0.6); }
      g.closePath(); g.fill();
    } else if (kind === 1) { // หอยพัด
      g.fillStyle = night ? "#c8c0d0" : "#fff1e0"; g.beginPath(); g.moveTo(p[0], p[1] + s * 0.4); g.arc(p[0], p[1], s, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill();
      g.strokeStyle = night ? "rgba(90,80,110,.6)" : "rgba(210,150,120,.8)"; g.lineWidth = 0.8;
      for (let k = 1; k < 5; k++) { const a = Math.PI * (1.1 + k * 0.16); g.beginPath(); g.moveTo(p[0], p[1] + s * 0.4); g.lineTo(p[0] + Math.cos(a) * s, p[1] + Math.sin(a) * s); g.stroke(); }
    } else { // กรวด
      g.fillStyle = night ? "rgba(70,75,100,.7)" : kind === 2 ? "rgba(170,150,120,.8)" : "rgba(220,205,180,.9)";
      g.beginPath(); g.ellipse(p[0], p[1], s * 0.6, s * 0.35, r * 3, 0, TAU); g.fill();
    }
  }
}

// =================================================================== V · ทะเลทราย — เนินลายลม ดินแตกระแหง กระดูก กรวด ฝุ่นลม
function desertLayout(info) {
  return cached("desert", info, (R) => {
    const dunes = [], cracked = [], bits = [];
    for (let i = 0; i < Math.round(info.cols * info.rows / 1.8); i++) dunes.push([R() * info.cols, R() * info.rows, 0.6 + R() * 0.9]);
    for (let i = 0; i < Math.round(info.cols * info.rows / 30); i++) cracked.push([R() * info.cols, R() * info.rows, 0.6 + R() * 0.6]);
    for (let i = 0; i < Math.round(info.cols * info.rows / 5); i++) bits.push([R() * info.cols, R() * info.rows, Math.floor(R() * 5), R()]);
    return { dunes, cracked, bits };
  });
}
export function deco5(c) {
  const { g, info, night } = c, R = rng(info.cols * 5 + info.rows);
  tileVariation(g, info, R, night
    ? ["rgba(0,0,0,.04)", "rgba(40,30,80,.08)", "rgba(220,210,255,.05)"]
    : ["rgba(0,0,0,.02)", "rgba(200,140,60,.1)", "rgba(255,240,200,.18)", "rgba(170,110,40,.08)"]);
  const { dunes, cracked, bits } = desertLayout(info);
  // ดินแตกระแหง (แอ่งดินสีเข้มกว่า + ลายแตกเป็นตาข่าย)
  for (const [x, y, r] of cracked) {
    gEllipse(g, x, y, r, 0, 20, r * 0.7); g.fillStyle = night ? "rgba(40,35,70,.25)" : "rgba(180,120,60,.22)"; g.fill();
    const Rr = rng(Math.round(x * 311 + y * 71));
    for (let k = 0; k < 9; k++) {
      const a = Rr() * TAU, d = Rr() * r * 0.7, sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * 0.7;
      line(g, walk(Rr, sx, sy, 2, 0.16, info), night ? "rgba(20,15,40,.5)" : "rgba(120,70,30,.5)", 1);
    }
  }
  // ลายลมบนเนินทราย
  for (const [x, y, w] of dunes) {
    const pts = [], hi = [];
    for (let k = 0; k <= 8; k++) { const u = x + (k / 8) * w, v = y + Math.sin(k / 8 * Math.PI) * 0.12 - (k / 8) * 0.1; pts.push([u, v]); hi.push([u, v - 0.03]); }
    line(g, pts, night ? "rgba(30,25,60,.25)" : "rgba(170,110,40,.3)", 1.3);
    line(g, hi, night ? "rgba(220,215,255,.08)" : "rgba(255,245,215,.55)", 1);
  }
  // กรวด · กระดูก · หญ้าแห้ง
  for (const [x, y, kind, r] of bits) {
    const p = P(x, y), s = p[2] * (0.035 + r * 0.025);
    if (kind === 0) { // กระดูก
      g.strokeStyle = night ? "#c8c4d8" : "#f4ead4"; g.lineWidth = Math.max(1.2, s * 0.35); g.lineCap = "round";
      g.beginPath(); g.moveTo(p[0] - s, p[1] - s * 0.2); g.lineTo(p[0] + s, p[1] + s * 0.2); g.stroke(); g.lineCap = "butt";
      g.fillStyle = g.strokeStyle; for (const d of [-1, 1]) { g.beginPath(); g.arc(p[0] + d * s, p[1] + d * s * 0.2, s * 0.28, 0, TAU); g.fill(); }
    } else if (kind === 1) { // หญ้าแห้ง
      g.strokeStyle = night ? "#6a6080" : "#b08a4a"; g.lineWidth = 1;
      g.beginPath(); for (const d of [-1, -0.4, 0.3, 0.9]) { g.moveTo(p[0], p[1]); g.lineTo(p[0] + d * s, p[1] - s * (1.4 - Math.abs(d) * 0.5)); } g.stroke();
    } else {
      g.fillStyle = night ? "rgba(60,55,90,.6)" : ["", "", "rgba(160,110,60,.7)", "rgba(200,160,110,.8)", "rgba(130,90,50,.6)"][kind];
      g.beginPath(); g.ellipse(p[0], p[1], s * 0.6, s * 0.36, r * 3, 0, TAU); g.fill();
    }
  }
}
// ฝุ่นทรายปลิวตามลม
export function ambient5(g, f, t) {
  const { info, night } = f;
  g.fillStyle = night ? "rgba(200,195,235,.6)" : "rgba(235,200,140,.75)";
  for (let i = 0; i < 40; i++) {
    const ph = (t / (4200 + (i % 6) * 500) + hash(i, 81)) % 1;
    const [x, y] = P(-2 + ph * (info.cols + 4), hash(i, 82) * info.rows + Math.sin(t / 600 + i) * 0.1, 0.1 + hash(i, 83) * 0.8);
    g.globalAlpha = Math.sin(ph * Math.PI) * 0.8; g.fillRect(x, y, 2.4, 1.2);
  }
  g.globalAlpha = 1;
}
