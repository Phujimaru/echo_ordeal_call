// ============================================================
//  เคียวอิจิโร่ โยซากุระ — ลวดเหล็กบนกระดาน (GRID_PLAN §7.49 · server characters/kyoichiro_yozakura.js)
//   drawKyoWires     ชั้นค้าง: ลวดทุกเส้น (board.kyo.wires) ประกายจางวิ่งตามเส้น · สีธาตุ · หมุดปลายสีเจ้าของ · ลวดใกล้หมดอายุกะพริบ
//                    + พรีวิวตอนเล็งไยแมงมุมเหล็ก (เส้นประสว่าง)
//   kyoFx            เหตุการณ์ (socket "kyoFx" → kyoEventFx): place · snap · cut · nick · charge · react · swirl · crystal ·
//                    gather · gatherHit · infuse · mode · dash · strikeWire · ท่าตีปกติ kyoSlash (attackStyle)
//   traceWire        เรขาคณิตเดียวกับ server (traceWire) — ใช้พรีวิวมุมก่อนกด
// ============================================================
import { P } from "./boardGeo";

const TAU = Math.PI * 2;
const H = 0.34; // ความสูงของลวดเหนือพื้น (หน่วยช่อง)
const REDUCED = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const STEEL = "214,226,240";
export const EL_RGB = { fire: "255,110,50", ice: "150,220,255", bolt: "255,226,90", water: "70,150,255", plant: "120,215,80", poison: "170,90,220", light: "255,245,190", dark: "120,80,170", wind: "150,240,200", rock: "214,170,100" };
const rgba = (rgb, a) => `rgba(${rgb},${a})`;
function hexRgb(hex) {
  const h = String(hex || "#9fb8d0").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return Number.isFinite(n) ? `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}` : "159,184,208";
}
function additive(g, fn) { const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; fn(); g.globalCompositeOperation = o; }
function glowDot(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(rgb, a)); gr.addColorStop(1, rgba(rgb, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const okPt = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y);

// เวลาฉาก (ms) — ต้องตรงกับ server T
export const KYO_T = { dashStep: 85, snap: 520, gather: 1400, drag: 420 };
// ท่าตีปกติ (attackStyle "kyoSlash") — STYLE_MS / STYLE_HIT_P (boardFxBasic)
export const KYO_MS = { kyoSlash: 640 };
export const KYO_HIT_P = { kyoSlash: 0.5 };
export const KYO_FX_DUR = {
  kyoPlace: 620, kyoSnap: 900, kyoCut: 700, kyoNick: 420, kyoCharge: 760, kyoReact: 1100, kyoSwirl: 1000, kyoCrystal: 1000,
  kyoGather: 1600, kyoGatherHit: 1500, kyoFist: 1400, kyoFistHit: 2300, kyoInfuse: 900, kyoMode: 520, kyoDash: 520, kyoStrikeWire: 520, kyoAim: 1,
};
export const isKyoFx = (kind) => typeof kind === "string" && (kind in KYO_FX_DUR || kind in KYO_MS);

// ---------- เรขาคณิต (เหมือน server) ----------
//  obstacle(x, y) → true = สิ่งกีดขวาง/นอกกระดาน · คืน { a, b, tiles } | null
export function traceWire(obstacle, cx, cy, ax, ay) {
  if (obstacle(cx, cy)) return null;
  const dx = ax - cx, dy = ay - cy, len = Math.hypot(dx, dy);
  if (!len) return null;
  const ux = dx / len, uy = dy / len, ox = cx + 0.5, oy = cy + 0.5, STEP = 0.05;
  const seen = new Set([`${cx},${cy}`]), tiles = [{ x: cx, y: cy }], ends = [];
  for (const s of [1, -1]) {
    let t = 0;
    for (let guard = 0; guard < 2000; guard++) {
      const nt = t + STEP, x = Math.floor(ox + ux * nt * s), y = Math.floor(oy + uy * nt * s);
      if (obstacle(x, y)) break;
      t = nt;
      if (!seen.has(`${x},${y}`)) { seen.add(`${x},${y}`); tiles.push({ x, y }); }
    }
    ends.push(t * s);
  }
  const ta = Math.min(...ends), tb = Math.max(...ends);
  return { a: { x: ox + ux * ta, y: oy + uy * ta }, b: { x: ox + ux * tb, y: oy + uy * tb }, tiles };
}

// ---------- ชั้นค้าง: ลวดทุกเส้น ----------
//  kyo = { wires: [{ id, owner, color, a, b, el, hits, left, mode }], preview: { a, b, ok } | null, flash: { [id]: t0 } }
// bend = จุดที่ลวดถูกหมากดันยืด (ตัว V: a → bend → b) | null = ตรง
function strokeWire(g, a, b, now, w, lowQ, alpha = 1, bend = null) {
  const [x1, y1, s] = P(a.x, a.y, H), [x2, y2] = P(b.x, b.y, H);
  const rgb = w.el && EL_RGB[w.el] ? EL_RGB[w.el] : STEEL;
  const blink = (w.left | 0) <= 1 && !REDUCED ? 0.55 + 0.45 * Math.abs(Math.sin(now / 240)) : 1;
  const A = alpha * blink;
  const lw = Math.max(1.4, s * 0.03);
  const [bx, by] = bend ? P(bend.x, bend.y, H) : [0, 0];
  const path = (z) => {
    g.beginPath();
    if (z) { const [p1x, p1y] = P(a.x, a.y, 0), [p2x, p2y] = P(b.x, b.y, 0); g.moveTo(p1x, p1y); if (bend) { const [qx, qy] = P(bend.x, bend.y, 0); g.lineTo(qx, qy); } g.lineTo(p2x, p2y); return; }
    g.moveTo(x1, y1); if (bend) g.lineTo(bx, by); g.lineTo(x2, y2);
  };
  g.save();
  g.lineCap = "round"; g.lineJoin = "round";
  // เงาบนพื้น (เส้นจางใต้ลวด — ให้เห็นว่าลอยอยู่)
  g.strokeStyle = `rgba(10,14,24,${0.22 * A})`; g.lineWidth = lw * 1.6;
  path(true); g.stroke();
  // ตัวลวด (ลวดที่ถูกฟันแล้ว 1 ครั้ง = ขาดเป็นช่วงสั้นๆ)
  if (w.hits > 0) g.setLineDash([s * 0.5, s * 0.08]);
  // ขอบเข้ม (อ่านออกบนแผนที่สว่าง เช่น น้ำแข็ง/หิมะ) แล้วแกนสว่างทับ · ยืดอยู่ = เส้นตึงบางลงนิด
  g.strokeStyle = `rgba(18,26,44,${0.62 * A})`; g.lineWidth = lw * (bend ? 1.9 : 2.2);
  path(); g.stroke();
  g.strokeStyle = rgba(rgb, (w.el || bend ? 0.95 : 0.85) * A); g.lineWidth = lw * (bend ? 0.85 : 1);
  path(); g.stroke();
  g.setLineDash([]);
  if (bend && !lowQ) {
    // จุดที่ลวดกดหมาก: ประกายตึง
    additive(g, () => glowDot(g, bx, by, s * 0.22, "235,245,255", REDUCED ? 0.5 : 0.4 + 0.2 * Math.sin(now / 120)));
  }
  if (!lowQ && !bend) {
    additive(g, () => {
      // ธาตุ: เรืองตลอดเส้น (หายใจช้า)
      if (w.el) {
        const br = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(now / 520 + (w.id | 0));
        g.strokeStyle = rgba(rgb, (0.18 + 0.16 * br) * A); g.lineWidth = lw * 4;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      }
      // ประกายจางวิ่งตามเส้น (ทุกคนเห็นลวด — ผู้ใช้เลือก "ประกายจางๆ")
      const L = Math.hypot(x2 - x1, y2 - y1) || 1, sp = 2600 + (w.id | 0) % 5 * 300;
      const u = REDUCED ? 0.5 : ((now + (w.id | 0) * 977) % sp) / sp;
      const gx = x1 + (x2 - x1) * u, gy = y1 + (y2 - y1) * u;
      const gl = g.createLinearGradient(gx - (x2 - x1) / L * s * 0.9, gy - (y2 - y1) / L * s * 0.9, gx + (x2 - x1) / L * s * 0.9, gy + (y2 - y1) / L * s * 0.9);
      gl.addColorStop(0, rgba(rgb, 0)); gl.addColorStop(0.5, rgba("255,255,255", 0.75 * A)); gl.addColorStop(1, rgba(rgb, 0));
      g.strokeStyle = gl; g.lineWidth = lw * 1.8;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      glowDot(g, gx, gy, s * 0.12, "255,255,255", 0.5 * A);
    });
  }
  // หมุดปลายลวด (สีเจ้าของ)
  const oc = hexRgb(w.color);
  for (const [px, py] of [[x1, y1], [x2, y2]]) {
    g.fillStyle = rgba("20,24,34", 0.8 * A); g.beginPath(); g.arc(px, py, Math.max(2.2, s * 0.05), 0, TAU); g.fill();
    g.fillStyle = rgba(oc, 0.95 * A); g.beginPath(); g.arc(px, py, Math.max(1.4, s * 0.032), 0, TAU); g.fill();
  }
  g.restore();
}
// ลวดยืดตามคนที่กำลังเดิน (server stretchPreview): ตำแหน่งหมากที่วาดอยู่ (เดินเลื่อน/พุ่ง) ข้ามเส้นไปแล้วจริงเท่านั้นถึงงอ
//  → Map("<เจ้าของ>:<id>" → จุดงอ) + จุดหมาก/ช่องที่จะกระเด็น
function stretchOf(kyo, units) {
  const sx = kyo.stretch;
  if (!sx || !Array.isArray(sx.wires) || !Array.isArray(units)) return null;
  const u = units.find((q) => q && q.id === sx.id);
  if (!u) return null;
  const h = Math.max(1, u.size | 0) / 2;
  const C = { x: (u.rx != null ? u.rx : u.x) + h + (u.ox || 0), y: (u.ry != null ? u.ry : u.y) + h + (u.oy || 0) };
  if (!okPt(C)) return null;
  const byKey = new Map((kyo.wires || []).map((w) => [`${w.owner}:${w.id}`, w]));
  const bends = new Map();
  for (const r of sx.wires) {
    const w = byKey.get(`${r.owner}:${r.id}`);
    if (!w || !okPt(w.a) || !okPt(w.b)) continue;
    const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const side = ux * (C.y - w.a.y) - uy * (C.x - w.a.x);
    // ไม่เช็คว่ายืนตรงช่วงลวด: ฝ่าแล้วยืนเลยปลายเส้น (ลวดสั้น/X) ก็ต้องเห็นลวดยืด — server บอกแล้วว่าเส้นนี้ทำงาน
    if (Math.sign(side) === -r.side && Math.abs(side) > 0.04) bends.set(`${r.owner}:${r.id}`, C);
  }
  return bends.size ? { bends, C, land: okPt(sx.land) ? sx.land : null, crash: okPt(sx.crash) ? sx.crash : null, legs: Array.isArray(sx.legs) ? sx.legs.filter(okPt) : [] } : null;
}
// ช่องที่จะกระเด็นไป: เส้นประโค้งจากหมาก → วงที่ช่องลง (ชน = ประกายแดงที่ช่องชน)
function drawLanding(g, sx, now, lowQ) {
  if (!sx.land) return;
  const L = { x: sx.land.x + 0.5, y: sx.land.y + 0.5 };
  const [cx, cy, s] = P(sx.C.x, sx.C.y, 0.05), [lx, ly] = P(L.x, L.y, 0.05);
  const moved = Math.hypot(L.x - sx.C.x, L.y - sx.C.y) > 0.3;
  const pulse = REDUCED ? 0.5 : 0.5 + 0.5 * Math.sin(now / 200);
  g.save(); g.lineCap = "round";
  if (moved && sx.legs.length > 2) {
    // ลวดล้อม: เส้นประหักเลี้ยวตามจุดเด้ง (หมาก → เด้ง… → ช่องลง) + วงเล็กที่จุดเด้ง
    const pts = [[cx, cy], ...sx.legs.slice(1).map((p) => P(p.x + 0.5, p.y + 0.5, 0.05))];
    if (Math.hypot(pts[pts.length - 1][0] - lx, pts[pts.length - 1][1] - ly) > 1) pts.push([lx, ly]); // ไถลน้ำแข็งต่อ
    g.setLineDash([s * 0.14, s * 0.1]); g.lineDashOffset = REDUCED ? 0 : -now / 30;
    for (const [col, lw] of [["rgba(18,26,44,.55)", Math.max(2.5, s * 0.055)], ["rgba(240,248,255,.95)", Math.max(1.4, s * 0.03)]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    }
    g.setLineDash([]);
    for (const [x, y] of pts.slice(1, -1)) { g.strokeStyle = "rgba(255,190,120,.95)"; g.lineWidth = Math.max(1.2, s * 0.025); g.beginPath(); g.arc(x, y, s * 0.12, 0, TAU); g.stroke(); }
  } else if (moved) {
    const mx = (cx + lx) / 2, my = (cy + ly) / 2 - s * 0.45;
    g.setLineDash([s * 0.14, s * 0.1]); g.lineDashOffset = REDUCED ? 0 : -now / 30;
    g.strokeStyle = "rgba(18,26,44,.55)"; g.lineWidth = Math.max(2.5, s * 0.055);
    g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, lx, ly); g.stroke();
    g.strokeStyle = "rgba(240,248,255,.95)"; g.lineWidth = Math.max(1.4, s * 0.03);
    g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(mx, my, lx, ly); g.stroke();
    g.setLineDash([]);
  }
  // วงช่องลง (วงรีบนพื้น)
  for (const [rr, col, lw] of [[0.36, "rgba(18,26,44,.5)", 3.2], [0.36, "rgba(240,248,255,.95)", 1.8], [0.2 + 0.06 * pulse, "rgba(200,225,255,.8)", 1.2]]) {
    g.strokeStyle = col; g.lineWidth = Math.max(1, s * 0.012 * lw);
    g.beginPath(); g.ellipse(lx, ly, s * rr, s * rr * 0.5, 0, 0, TAU); g.stroke();
  }
  if (sx.crash) {
    const [kx, ky] = P(sx.crash.x + 0.5, sx.crash.y + 0.5, 0.3);
    if (!lowQ) additive(g, () => glowDot(g, kx, ky, s * 0.4, "255,120,90", 0.35 + 0.3 * pulse));
    g.strokeStyle = "rgba(255,110,80,.95)"; g.lineWidth = Math.max(1.6, s * 0.035);
    const r = s * 0.13;
    g.beginPath(); g.moveTo(kx - r, ky - r); g.lineTo(kx + r, ky + r); g.moveTo(kx + r, ky - r); g.lineTo(kx - r, ky + r); g.stroke();
  }
  g.restore();
}
export function drawKyoWires(g, kyo, fx, now, lowQ, units) {
  if (!kyo) return;
  // ลวดที่กำลังเล่นฉาก (ดีด/ขาด/รวบ) วาดในฉากแทน — ไม่วาดซ้อน
  const busy = new Set();
  for (const e of fx || []) {
    if (!e || !isKyoFx(e.kind)) continue;
    if ((e.kind === "kyoSnap" || e.kind === "kyoGather" || e.kind === "kyoFist") && Array.isArray(e.wires)) for (const w of e.wires) busy.add(`${w.owner}:${w.id}`);
    if ((e.kind === "kyoPlace" || e.kind === "kyoCut") && e.wire) busy.add(`${e.wire.owner}:${e.wire.id}`);
  }
  const snapping = (fx || []).some((e) => e && (e.kind === "kyoSnap" || e.kind === "kyoGather" || e.kind === "kyoFist"));
  const sx = snapping ? null : stretchOf(kyo, units); // ฉากขึง/ขาดของเส้นอื่นไม่ทำให้เส้นที่ฝ่าอยู่หยุดยืด
  for (const w of kyo.wires || []) {
    const k = `${w.owner}:${w.id}`;
    if (!okPt(w.a) || !okPt(w.b) || busy.has(k)) continue;
    strokeWire(g, w.a, w.b, now, w, lowQ, 1, sx ? sx.bends.get(k) || null : null);
  }
  if (sx) drawLanding(g, sx, now, lowQ);
  const pv = kyo.preview;
  if (pv && okPt(pv.a) && okPt(pv.b)) {
    const [x1, y1, s] = P(pv.a.x, pv.a.y, H), [x2, y2] = P(pv.b.x, pv.b.y, H);
    g.save(); g.lineCap = "round";
    g.setLineDash([s * 0.22, s * 0.14]); g.lineDashOffset = REDUCED ? 0 : -now / 40;
    g.strokeStyle = pv.ok ? "rgba(235,248,255,.95)" : "rgba(255,120,120,.8)"; g.lineWidth = Math.max(1.5, s * 0.035);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.setLineDash([]);
    if (!lowQ) additive(g, () => { g.strokeStyle = "rgba(160,210,255,.25)"; g.lineWidth = Math.max(4, s * 0.12); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); });
    if (okPt(pv.c)) { const [cx, cy] = P(pv.c.x, pv.c.y, H); g.fillStyle = "rgba(235,248,255,.95)"; g.beginPath(); g.arc(cx, cy, Math.max(3, s * 0.07), 0, TAU); g.fill(); }
    g.restore();
  }
}

// ---------- ฉาก ----------
const sparks = (g, x, y, s, rgb, t, n, seed) => {
  for (let i = 0; i < n; i++) {
    const an = seed * 1.7 + i * (TAU / n) + i * 0.4, d = s * (0.15 + 0.55 * easeOut(t)) * (0.6 + ((i * 37 + seed) % 10) / 20);
    g.strokeStyle = rgba(rgb, 0.9 * (1 - t)); g.lineWidth = Math.max(1, s * 0.02);
    g.beginPath(); g.moveTo(x + Math.cos(an) * d * 0.5, y + Math.sin(an) * d * 0.5); g.lineTo(x + Math.cos(an) * d, y + Math.sin(an) * d); g.stroke();
  }
};
// ลวดสั่นแบบสปริง (sag = ระยะยืดกลางเส้นตั้งฉาก · ค่อยๆ หยุด)
function wobbleWire(g, a, b, sag, rgb, alpha, s) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const [x1, y1] = P(a.x, a.y, H), [x2, y2] = P(b.x, b.y, H), [cx, cy] = P(mx + nx * sag, my + ny * sag, H);
  g.strokeStyle = rgba(rgb, alpha); g.lineWidth = Math.max(1.2, s * 0.026);
  g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
}
function placeFx(g, e, t, lowQ) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const c = { x: (w.a.x + w.b.x) / 2, y: (w.a.y + w.b.y) / 2 };
  const from = okPt(e.from) ? e.from : c;
  const k = easeOut(clamp01(t / 0.55));
  // เส้นยิงจากมือไปกลางลวด แล้วกางออกสองฝั่ง
  const shoot = clamp01(t / 0.22), [fx, fy, s] = P(from.x, from.y, 0.6), mid = lerp(from, c, shoot), [mx, my] = P(mid.x, mid.y, H);
  g.save(); g.lineCap = "round";
  if (t < 0.4) { g.strokeStyle = rgba(STEEL, 0.9 * (1 - t / 0.4)); g.lineWidth = Math.max(1, s * 0.018); g.beginPath(); g.moveTo(fx, fy); g.lineTo(mx, my); g.stroke(); }
  if (t > 0.18) {
    const u = easeOut(clamp01((t - 0.18) / 0.45));
    const A = lerp(c, w.a, u), B = lerp(c, w.b, u);
    const ring = REDUCED ? 0 : Math.sin(clamp01((t - 0.55) / 0.45) * Math.PI * 5) * 0.12 * (1 - clamp01((t - 0.55) / 0.45));
    wobbleWire(g, A, B, ring, w.el && EL_RGB[w.el] ? EL_RGB[w.el] : STEEL, 0.95, s);
    if (!lowQ) additive(g, () => {
      for (const p of [A, B]) { const [px, py] = P(p.x, p.y, H); glowDot(g, px, py, s * 0.2, "220,240,255", 0.7 * (1 - u * 0.6)); }
      if (u >= 0.98) for (const p of [w.a, w.b]) { const [px, py] = P(p.x, p.y, H); sparks(g, px, py, s, "230,245,255", clamp01((t - 0.62) / 0.38), 7, (w.id | 0) + p.x); }
    });
  }
  void k;
  g.restore();
}
function snapFx(g, e, t, lowQ) {
  const wires = Array.isArray(e.wires) ? e.wires.filter((w) => okPt(w.a) && okPt(w.b)) : [];
  if (!wires.length) return;
  const at = okPt(e.at) ? { x: e.at.x + 0.5, y: e.at.y + 0.5 } : null;
  const SN = KYO_T.snap / KYO_FX_DUR.kyoSnap;
  g.save(); g.lineCap = "round";
  for (const w of wires) {
    const rgb = w.el && EL_RGB[w.el] ? EL_RGB[w.el] : STEEL;
    const [, , s] = P(w.a.x, w.a.y, H);
    if (at && t < SN * 0.55 && !e.dodged) {
      // ยืดเป็นรูปตัว V ไปถึงคนที่ฝ่า
      const k = 1 - clamp01(t / (SN * 0.55)) * 0.15;
      const [x1, y1] = P(w.a.x, w.a.y, H), [x2, y2] = P(w.b.x, w.b.y, H), [px, py] = P(at.x, at.y, H * 1.2);
      g.strokeStyle = rgba(rgb, 0.95); g.lineWidth = Math.max(1.2, s * 0.028) * k;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(px, py); g.lineTo(x2, y2); g.stroke();
      if (!lowQ) additive(g, () => glowDot(g, px, py, s * 0.35, "230,245,255", 0.55));
    } else {
      // ดีดกลับ: สั่นแบบสปริงแล้วนิ่ง
      const u = clamp01((t - (e.dodged ? 0 : SN * 0.55)) / (1 - (e.dodged ? 0 : SN * 0.55)));
      const amp = (e.dodged ? 0.25 : 0.55) * (1 - u);
      const sag = REDUCED ? 0 : Math.sin(u * Math.PI * 7) * amp;
      wobbleWire(g, w.a, w.b, sag, rgb, 0.95, s);
      if (!lowQ && u < 0.3) additive(g, () => { const m = lerp(w.a, w.b, 0.5), [mx, my] = P(m.x, m.y, H); glowDot(g, mx, my, s * 0.5, "255,255,255", 0.5 * (1 - u / 0.3)); });
    }
  }
  // เส้นทางกระเด็น (เส้นประจาง) + ชน
  if (!e.dodged && Array.isArray(e.path) && e.path.length > 1 && t > SN * 0.5 && !lowQ) {
    const u = clamp01((t - SN * 0.5) / 0.5);
    g.setLineDash([4, 6]); g.strokeStyle = `rgba(230,245,255,${0.5 * (1 - u)})`; g.lineWidth = 2;
    g.beginPath();
    e.path.forEach((p, i) => { const [x, y] = P(p.x + 0.5, p.y + 0.5, 0.05); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.stroke(); g.setLineDash([]);
  }
  // ลวดล้อม: จุดเด้ง — ประกาย + ลวดเส้นที่ชนสั่น ตามลำดับเวลาที่กระเด็นผ่าน
  const bn = Array.isArray(e.bounces) ? e.bounces : [];
  bn.forEach((b, i) => {
    if (!okPt(b.at)) return;
    const t0 = SN * 0.55 + ((i + 1) / (bn.length + 1)) * (1 - SN * 0.55) * 0.85, u = clamp01((t - t0) / 0.18);
    if (u <= 0 || u >= 1) return;
    const rgb = b.el && EL_RGB[b.el] ? EL_RGB[b.el] : "235,245,255", [bx, by, bs] = P(b.at.x, b.at.y, H);
    if (b.wire && okPt(b.wire.a) && okPt(b.wire.b)) wobbleWire(g, b.wire.a, b.wire.b, REDUCED ? 0 : Math.sin(u * Math.PI * 5) * 0.4 * (1 - u), rgb, 0.95, bs);
    if (!lowQ) additive(g, () => { glowDot(g, bx, by, bs * 0.45, rgb, 0.85 * (1 - u)); sparks(g, bx, by, bs, rgb, u, 9, i * 7 + 3); });
  });
  if (e.crash && okPt(e.crash) && t > 0.75) {
    const u = clamp01((t - 0.75) / 0.25), [cx, cy, s] = P(e.crash.x + 0.5, e.crash.y + 0.5, 0.4);
    additive(g, () => { glowDot(g, cx, cy, s * 0.6, "255,220,160", 0.8 * (1 - u)); sparks(g, cx, cy, s, "255,230,180", u, 9, 3); });
  }
  g.restore();
}
function cutFx(g, e, t) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const m = lerp(w.a, w.b, 0.5), [, , s] = P(m.x, m.y, H), rgb = w.el && EL_RGB[w.el] ? EL_RGB[w.el] : STEEL;
  const k = easeOut(t), drop = k * 0.32;
  g.save(); g.lineCap = "round";
  for (const [end, side] of [[w.a, -1], [w.b, 1]]) {
    const tip = lerp(m, end, 0.08 + 0.5 * k);
    const [x1, y1] = P(end.x, end.y, H), [x2, y2] = P(tip.x, tip.y, Math.max(0, H - drop)), [cx, cy] = P((end.x + tip.x) / 2, (end.y + tip.y) / 2, H - drop * 0.4 + side * 0);
    g.strokeStyle = rgba(rgb, 0.9 * (1 - t)); g.lineWidth = Math.max(1, s * 0.024);
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
  }
  if (e.why !== "expire" && e.why !== "old") {
    const [mx, my] = P(m.x, m.y, H);
    additive(g, () => { glowDot(g, mx, my, s * 0.45, "255,240,210", 0.8 * (1 - t)); sparks(g, mx, my, s, "255,235,200", t, 10, (w.id | 0)); });
  }
  g.restore();
}
function nickFx(g, e, t) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const m = lerp(w.a, w.b, 0.5), [mx, my, s] = P(m.x, m.y, H);
  additive(g, () => { glowDot(g, mx, my, s * 0.4, "255,236,190", 0.75 * (1 - t)); sparks(g, mx, my, s, "255,236,190", t, 6, (w.id | 0) + 5); });
}
function chargeFx(g, e, t, lowQ) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const rgb = EL_RGB[e.el] || STEEL, m = lerp(w.a, w.b, 0.5), [, , s] = P(m.x, m.y, H);
  const u = easeOut(clamp01(t / 0.7));
  g.save(); g.lineCap = "round";
  additive(g, () => {
    for (const end of [w.a, w.b]) {
      const p = lerp(end, m, u), [x1, y1] = P(end.x, end.y, H), [x2, y2] = P(p.x, p.y, H);
      g.strokeStyle = rgba(rgb, 0.85 * (1 - t * 0.6)); g.lineWidth = Math.max(2, s * 0.07);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      if (!lowQ) glowDot(g, x2, y2, s * 0.3, rgb, 0.8 * (1 - t));
    }
  });
  // ป้ายธาตุลอยขึ้นกลางเส้น: วงสีธาตุวาดด้วยเส้น (ไม่ใช้อีโมจิบน canvas — ผู้ใช้แจ้ง 2026-12-09 เกมกระตุกตอนลวดติดธาตุ)
  if (t > 0.15) {
    const k = clamp01((t - 0.15) / 0.85), [bx, by] = P(m.x, m.y, H + 0.25 + k * 0.6), r = s * (0.13 + 0.05 * easeOut(k)), a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    g.fillStyle = `rgba(12,18,32,${0.75 * a})`; g.beginPath(); g.arc(bx, by, r * 1.25, 0, TAU); g.fill();
    g.fillStyle = rgba(rgb, 0.95 * a); g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill();
    g.strokeStyle = `rgba(255,255,255,${0.9 * a})`; g.lineWidth = Math.max(1.2, s * 0.022); g.beginPath(); g.arc(bx, by, r * 1.25, 0, TAU); g.stroke();
    g.fillStyle = `rgba(255,255,255,${0.85 * a})`; g.beginPath(); g.arc(bx - r * 0.3, by - r * 0.3, r * 0.3, 0, TAU); g.fill();
  }
  g.restore();
}
function reactFx(g, e, t, lowQ) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const A = EL_RGB[e.a] || STEEL, B = EL_RGB[e.b] || STEEL, [, , s] = P(w.a.x, w.a.y, H);
  const delay = Math.min(0.5, (e.step | 0) * 0.22), u = clamp01((t - delay) / (1 - delay));
  if (u <= 0) return;
  const run = easeOut(clamp01(u / 0.45)); // คลื่นธาตุใหม่วิ่งตามเส้น
  const [x1, y1] = P(w.a.x, w.a.y, H), [x2, y2] = P(w.b.x, w.b.y, H);
  g.save(); g.lineCap = "round";
  additive(g, () => {
    g.strokeStyle = rgba(A, 0.75 * (1 - u)); g.lineWidth = Math.max(3, s * 0.12 * (1 - u * 0.5));
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    const hx = x1 + (x2 - x1) * run, hy = y1 + (y2 - y1) * run;
    g.strokeStyle = rgba(B, 0.95 * (1 - u)); g.lineWidth = Math.max(2, s * 0.08);
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(hx, hy); g.stroke();
    if (!lowQ) {
      glowDot(g, hx, hy, s * 0.55, B, 0.9 * (1 - u));
      // ระเบิดเป็นช่วงๆ ตามเส้น
      const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / (s * 1.2)));
      for (let i = 0; i <= n; i++) {
        const f = i / n; if (f > run) break;
        const px = x1 + (x2 - x1) * f, py = y1 + (y2 - y1) * f, k = clamp01((u - f * 0.45) / 0.4);
        if (k > 0 && k < 1) glowDot(g, px, py, s * (0.25 + 0.35 * k), i % 2 ? A : B, 0.7 * (1 - k));
      }
    }
  });
  g.restore();
}
function swirlFx(g, e, t, crystal) {
  const w = e.wire; if (!w || !okPt(w.a) || !okPt(w.b)) return;
  const rgb = EL_RGB[e.a] || STEEL, [, , s] = P(w.a.x, w.a.y, H);
  const n = 7;
  g.save();
  additive(g, () => {
    for (let i = 0; i <= n; i++) {
      const p = lerp(w.a, w.b, i / n), [px, py] = P(p.x, p.y, H);
      if (crystal) {
        const k = easeOut(clamp01(t / 0.4)) * (1 - clamp01((t - 0.7) / 0.3));
        g.fillStyle = rgba("230,200,140", 0.85 * k);
        g.beginPath(); g.moveTo(px, py - s * 0.32 * k); g.lineTo(px + s * 0.1, py); g.lineTo(px, py + s * 0.08); g.lineTo(px - s * 0.1, py); g.closePath(); g.fill();
        glowDot(g, px, py, s * 0.25, rgb, 0.4 * k);
      } else {
        const an = t * 9 + i, r = s * (0.2 + 0.5 * t);
        g.strokeStyle = rgba(i % 2 ? rgb : "200,255,230", 0.8 * (1 - t)); g.lineWidth = Math.max(1, s * 0.03);
        g.beginPath(); g.arc(px, py - s * 0.1, r, an, an + 2.2); g.stroke();
      }
    }
  });
  g.restore();
}
// ---------- ท่าไม้ตาย: ได้เวลาเลิกงานสักที (อิงคลิป: วงแหวนแดงเรืองในมือบนฉากม่วงคราม → โดมวงแหวนหนามแดง → แสงขาว + รอยบาดแดง) ----------
const CRIMSON = "255,54,104", ROSE = "255,150,190", HOT = "255,235,245", INDIGO = "16,10,46";
// จุดบนจอจริง (พิกเซลแคนวาส) ของพิกัดตรรกะ — วาดชั้นเต็มจอ (ม่าน/แสงวาบ) ใต้ setTransform(1,0,0,1,0,0)
const devPt = (g, x, y) => { const m = g.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, Math.hypot(m.a, m.b)]; };
function screenVeil(g, cx, cy, a, clearR) {
  const [dx, dy, k] = devPt(g, cx, cy);
  const W = g.canvas.width, Hh = g.canvas.height;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const R = Math.hypot(W, Hh);
  const gr = g.createRadialGradient(dx, dy, clearR * k * 0.35, dx, dy, Math.max(clearR * k * 1.4, R * 0.6));
  gr.addColorStop(0, rgba(INDIGO, 0)); gr.addColorStop(0.35, rgba(INDIGO, a * 0.55)); gr.addColorStop(1, rgba(INDIGO, a));
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  g.restore();
}
function screenFlash(g, a, rgb = "255,255,255") {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = rgba(rgb, a); g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}
// กลีบซากุระเรืองชมพู (ร่างผลิบานของสายเลือดโยซากุระ)
function petal(g, x, y, r, rot, a) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.fillStyle = rgba(ROSE, a);
  g.beginPath(); g.moveTo(0, -r); g.bezierCurveTo(r * 0.9, -r * 0.6, r * 0.7, r * 0.6, 0, r); g.bezierCurveTo(-r * 0.7, r * 0.6, -r * 0.9, -r * 0.6, 0, -r); g.fill();
  g.restore();
}
// วงแหวนแดงหมุน (บนพื้นที่ความสูง h) — ส่วนโค้งหลายเส้น + แกนขาว + หนามขีดตามวง
function crimsonRing(g, c, r, h, spin, a, s, thorns = 0) {
  const pts = (rr, a0, a1, n) => { const out = []; for (let i = 0; i <= n; i++) { const an = a0 + (a1 - a0) * (i / n); out.push(P(c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr, h)); } return out; };
  const path = (arr) => { g.beginPath(); arr.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  additive(g, () => {
    path(pts(r, 0, TAU, 64)); g.strokeStyle = rgba(CRIMSON, 0.55 * a); g.lineWidth = Math.max(3, s * 0.16); g.stroke();
    path(pts(r, 0, TAU, 64)); g.strokeStyle = rgba(HOT, 0.85 * a); g.lineWidth = Math.max(1.2, s * 0.035); g.stroke();
    for (let k = 0; k < 3; k++) {
      const a0 = spin * (k % 2 ? -1.3 : 1) + k * 2.1;
      path(pts(r * (0.86 + k * 0.08), a0, a0 + 1.6 + k * 0.4, 24)); g.strokeStyle = rgba(k ? ROSE : CRIMSON, 0.8 * a); g.lineWidth = Math.max(1.5, s * 0.05); g.stroke();
    }
    if (thorns > 0) {
      g.strokeStyle = rgba(HOT, 0.7 * a); g.lineWidth = Math.max(1, s * 0.025);
      for (let i = 0; i < thorns; i++) {
        const an = (i / thorns) * TAU + spin * 0.4;
        const [x1, y1] = P(c.x + Math.cos(an) * r * 0.94, c.y + Math.sin(an) * r * 0.94, h), [x2, y2] = P(c.x + Math.cos(an + 0.04) * r * 1.08, c.y + Math.sin(an + 0.04) * r * 1.08, h + 0.04);
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      }
    }
  });
}
function gatherFx(g, e, t, lowQ) {
  const wires = Array.isArray(e.wires) ? e.wires.filter((w) => okPt(w.a) && okPt(w.b)) : [];
  const O = okPt(e.at) ? e.at : null;
  if (!O) return;
  const [ox, oy, s] = P(O.x, O.y, 0.7);
  const veil = clamp01(t / 0.15) * (1 - clamp01((t - 0.86) / 0.14));
  if (!lowQ) screenVeil(g, ox, oy, 0.62 * veil, s * 2.2);
  const pull = Math.pow(clamp01((t - 0.08) / 0.62), 1.8); // ลวดเลื่อนเข้า (เร่งตอนท้าย)
  g.save(); g.lineCap = "round";
  for (const w of wires) {
    const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const d = (O.x - w.a.x) * nx + (O.y - w.a.y) * ny;
    const m = lerp(w.a, w.b, 0.5), shrink = 0.9 * pull, sh = { x: nx * d * pull, y: ny * d * pull };
    const A = { x: lerp(w.a, m, shrink).x + sh.x, y: lerp(w.a, m, shrink).y + sh.y };
    const B = { x: lerp(w.b, m, shrink).x + sh.x, y: lerp(w.b, m, shrink).y + sh.y };
    const fade = 1 - clamp01((t - 0.7) / 0.12);
    if (fade <= 0) continue;
    const el = w.el && EL_RGB[w.el] ? EL_RGB[w.el] : null;
    // หลายเส้นสั่นเป็นมัด (ลวดหลายสิบเส้นแบบในคลิป)
    const strands = lowQ ? 2 : 6;
    for (let k = 0; k < strands; k++) {
      const off = (k - (strands - 1) / 2) * 0.07, wob = REDUCED ? 0 : Math.sin(t * 30 + k * 1.7) * 0.05 * (1 - pull);
      const sA = { x: A.x + nx * (off + wob), y: A.y + ny * (off + wob) }, sB = { x: B.x + nx * (off - wob), y: B.y + ny * (off - wob) };
      const [x1, y1] = P(sA.x, sA.y, H + k * 0.02), [x2, y2] = P(sB.x, sB.y, H + k * 0.02);
      g.strokeStyle = rgba(k === 0 ? "20,12,30" : el || (k % 2 ? CRIMSON : "40,26,52"), (k === 0 ? 0.6 : 0.9) * fade); g.lineWidth = Math.max(1, s * (k === 0 ? 0.05 : 0.018));
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
    const [x1, y1] = P(A.x, A.y, H), [x2, y2] = P(B.x, B.y, H);
    if (!lowQ) additive(g, () => {
      g.strokeStyle = rgba(el || CRIMSON, 0.55 * fade * (0.4 + pull)); g.lineWidth = Math.max(4, s * 0.18);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.strokeStyle = rgba(HOT, 0.8 * fade); g.lineWidth = Math.max(1, s * 0.02);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      // ประกายวิ่งเข้าหามือตามเส้นดึง
      for (const [px, py] of [[x1, y1], [x2, y2]]) {
        g.strokeStyle = rgba(CRIMSON, 0.6 * fade); g.lineWidth = Math.max(1, s * 0.02);
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + ox) / 2, Math.min(py, oy) - s * 0.6, ox, oy); g.stroke();
        const u = REDUCED ? 0.5 : (t * 2.5) % 1, bx = (1 - u) * (1 - u) * px + 2 * (1 - u) * u * ((px + ox) / 2) + u * u * ox, by = (1 - u) * (1 - u) * py + 2 * (1 - u) * u * (Math.min(py, oy) - s * 0.6) + u * u * oy;
        glowDot(g, bx, by, s * 0.14, HOT, 0.8 * fade);
      }
    });
  }
  g.restore();
  // วงแหวนแดงก่อตัวในมือ → ขยาย → แฟลร์
  const form = clamp01((t - 0.3) / 0.45);
  if (form > 0) {
    const flare = clamp01((t - 0.78) / 0.22);
    const r = 0.35 + 0.45 * easeOut(form) + 0.9 * easeOut(flare);
    const a = Math.min(1, form * 1.4) * (1 - flare * 0.85);
    const spin = REDUCED ? 0 : t * 9;
    crimsonRing(g, O, r, 0.7, spin, a, s, lowQ ? 0 : 18);
    if (!lowQ) additive(g, () => glowDot(g, ox, oy, s * (0.6 + 1.2 * form), CRIMSON, 0.45 * a));
  }
  // กลีบซากุระหมุนวนเข้า
  if (!lowQ) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const ph = i * 2.399, u = clamp01((t - 0.15 - (i % 5) * 0.03) / 0.7);
      if (u <= 0 || u >= 1) continue;
      const rr = (2.6 - 2.3 * easeOut(u)) * (0.8 + (i % 3) * 0.2), an = ph + u * 5;
      const [px, py, ps] = P(O.x + Math.cos(an) * rr, O.y + Math.sin(an) * rr, 0.4 + 0.5 * Math.sin(u * Math.PI));
      additive(g, () => petal(g, px, py, ps * 0.09, an * 2, 0.8 * Math.sin(u * Math.PI)));
    }
  }
}
function gatherHitFx(g, e, t, lowQ) {
  if (!okPt(e.at)) return;
  const O = e.at, pts = Array.isArray(e.pts) ? e.pts.filter(okPt) : [];
  const [ox, oy, s] = P(O.x, O.y, 0.6);
  const reach = Math.max(2.5, ...pts.map((p) => Math.hypot(p.x - O.x, p.y - O.y) + 1.5));
  // แสงขาววาบทั้งจอ (คลิปตอนจบ) + ม่านม่วงครามค่อยจาง
  if (!lowQ) {
    screenVeil(g, ox, oy, 0.5 * (1 - clamp01(t / 0.6)), s * 2);
    const fl = t < 0.06 ? t / 0.06 : 1 - clamp01((t - 0.06) / 0.22);
    if (fl > 0) screenFlash(g, 0.75 * fl);
  }
  // โดมวงแหวนหนามแดง 4 ชั้นขยายออก
  const grow = easeOut(clamp01(t / 0.55)), fade = 1 - clamp01((t - 0.55) / 0.45);
  for (let k = 0; k < 4; k++) {
    const r = reach * grow * (0.55 + k * 0.17);
    if (r <= 0.05) continue;
    crimsonRing(g, O, r, 0.05 + k * 0.02, (REDUCED ? 0 : t * 4) * (k % 2 ? -1 : 1) + k, fade * (1 - k * 0.15), s, lowQ ? 0 : 24 + k * 8);
  }
  // ส่วนโค้งโดม (แนวตั้ง) — ซุ้มแดงคร่อมพื้นที่
  if (!lowQ) additive(g, () => {
    for (let k = 0; k < 5; k++) {
      const an = (k / 5) * Math.PI + 0.3, r = reach * grow;
      g.strokeStyle = rgba(k % 2 ? ROSE : CRIMSON, 0.5 * fade); g.lineWidth = Math.max(1.5, s * 0.04);
      g.beginPath();
      for (let i = 0; i <= 24; i++) {
        const f = i / 24, ang = Math.PI * f;
        const [x, y] = P(O.x + Math.cos(an) * r * Math.cos(ang), O.y + Math.sin(an) * r * Math.cos(ang), Math.sin(ang) * r * 0.55);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
  });
  // รอยบาดแดง + ขาวผ่านตัวเป้าแต่ละคน (เส้นยาวแนวนอน) · ระเบิดเลือดสีแดงเป็นจุด
  const cut = clamp01((t - 0.12) / 0.3), cutFade = 1 - clamp01((t - 0.5) / 0.4);
  if (cut > 0 && cutFade > 0) {
    g.save(); g.lineCap = "round";
    for (const p of pts) {
      const [px, py, ps] = P(p.x, p.y, 0.55), len = ps * 2.6 * easeOut(cut);
      additive(g, () => {
        g.strokeStyle = rgba(CRIMSON, 0.85 * cutFade); g.lineWidth = Math.max(4, ps * 0.16);
        g.beginPath(); g.moveTo(px - len, py + ps * 0.08); g.lineTo(px + len, py - ps * 0.08); g.stroke();
        g.strokeStyle = rgba(HOT, cutFade); g.lineWidth = Math.max(1.5, ps * 0.04);
        g.beginPath(); g.moveTo(px - len, py + ps * 0.08); g.lineTo(px + len, py - ps * 0.08); g.stroke();
        glowDot(g, px, py, ps * 0.9, CRIMSON, 0.6 * cutFade);
      });
      if (!lowQ) for (let i = 0; i < 7; i++) {
        const an = -0.4 + i * 0.13, d = ps * (0.4 + 1.6 * easeOut(cut)) * (0.6 + (i % 3) * 0.25);
        g.fillStyle = rgba("170,20,50", 0.8 * cutFade);
        g.beginPath(); g.ellipse(px + Math.cos(an) * d, py + Math.sin(an) * d * 0.4, ps * 0.07, ps * 0.03, an, 0, TAU); g.fill();
      }
    }
    g.restore();
  }
  // กลีบซากุระระเบิดออก
  if (!lowQ) for (let i = 0; i < 22; i++) {
    const an = i * 2.399, u = clamp01((t - 0.05) / 0.85), rr = 0.3 + reach * 0.9 * easeOut(u) * (0.6 + (i % 4) * 0.15);
    const [px, py, ps] = P(O.x + Math.cos(an) * rr, O.y + Math.sin(an) * rr, 0.3 + 1.2 * Math.sin(u * Math.PI) * ((i % 3) / 3 + 0.3));
    additive(g, () => petal(g, px, py, ps * 0.09, an + u * 6, 0.85 * (1 - u)));
  }
}
// ---------- หมัดลวด (ท่าไม้ตายแบบที่ 2 — ตามคลิปผู้ใช้ 2026-12-09) ----------
//  kyoFist: ลวดทุกเส้นม้วนกลับเข้ามือ (ปลายลวดวิ่งเข้าหามือตามสีธาตุ) → ขดลวดเกลียวรัดรอบกำปั้น (วงรีหมุน แดง/เหล็ก)
function fistFx(g, e, t, lowQ) {
  const O = okPt(e.at) ? e.at : null;
  if (!O) return;
  const wires = Array.isArray(e.wires) ? e.wires.filter((w) => okPt(w.a) && okPt(w.b)) : [];
  const [ox, oy, s] = P(O.x, O.y, 0.75);
  const veil = clamp01(t / 0.12) * (1 - clamp01((t - 0.85) / 0.15));
  if (!lowQ) screenVeil(g, ox, oy, 0.55 * veil, s * 1.8);
  const reel = Math.pow(clamp01(t / 0.55), 1.6); // ปลายลวดวิ่งเข้ามือ (เร่งตอนท้าย)
  g.save(); g.lineCap = "round";
  for (const w of wires) {
    const rgb = w.el && EL_RGB[w.el] ? EL_RGB[w.el] : STEEL, fade = 1 - clamp01((t - 0.55) / 0.12);
    if (fade <= 0) continue;
    for (const end of [w.a, w.b]) {
      const p = lerp(end, O, reel), [x1, y1] = P(p.x, p.y, H + 0.4 * reel);
      g.strokeStyle = rgba("20,12,30", 0.55 * fade); g.lineWidth = Math.max(2, s * 0.05);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(ox, oy); g.stroke();
      g.strokeStyle = rgba(rgb, 0.95 * fade); g.lineWidth = Math.max(1.2, s * 0.022);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(ox, oy); g.stroke();
      if (!lowQ) additive(g, () => glowDot(g, x1, y1, s * 0.16, rgb, 0.8 * fade));
    }
  }
  g.restore();
  // ขดลวดเกลียวรอบกำปั้น: วงรีเอียงซ้อนกันหมุนเร็ว แคบลงเรื่อยๆ (รัดแน่น)
  const coil = clamp01((t - 0.3) / 0.5);
  if (coil > 0) {
    const a = Math.min(1, coil * 1.6) * (1 - clamp01((t - 0.9) / 0.1)), spin = REDUCED ? 0 : t * 22;
    g.save(); g.lineCap = "round";
    const rings = lowQ ? 3 : 6;
    for (let i = 0; i < rings; i++) {
      const rr = s * (0.62 - 0.32 * easeOut(coil)) * (1 - i * 0.06), yy = oy - s * 0.18 + i * s * 0.07;
      g.strokeStyle = rgba(i % 2 ? CRIMSON : STEEL, 0.9 * a); g.lineWidth = Math.max(1, s * 0.022);
      g.beginPath(); g.ellipse(ox, yy, rr, rr * 0.32, Math.sin(spin + i) * 0.35, 0, TAU); g.stroke();
    }
    if (!lowQ) additive(g, () => glowDot(g, ox, oy, s * (0.5 + 0.7 * coil), CRIMSON, 0.5 * a));
    g.restore();
  }
}
// kyoFistHit: เส้นความเร็วตามทิศหมัด → สว่านเกลียวลวดชมพูแดงพุ่งตลอดพื้นที่ → ดาวสี่แฉกขาววาบกลางพื้นที่ → หลุมวงแหวนฝุ่น + วงกระเพื่อม
//  + วงสีธาตุตามลำดับเส้นที่ตัวเป้าแต่ละคน (ต่างธาตุ = ปฏิกิริยาต่อเนื่อง)
function fistHitFx(g, e, t, lowQ) {
  const tiles = Array.isArray(e.tiles) ? e.tiles.filter(okPt) : [];
  const O = okPt(e.at) ? e.at : null;
  if (!O || !tiles.length) return;
  const C = { x: tiles.reduce((v, p) => v + p.x + 0.5, 0) / tiles.length, y: tiles.reduce((v, p) => v + p.y + 0.5, 0) / tiles.length };
  let dx = C.x - O.x, dy = C.y - O.y;
  const L0 = Math.hypot(dx, dy) || 1; dx /= L0; dy /= L0;
  const far = Math.max(...tiles.map((p) => (p.x + 0.5 - O.x) * dx + (p.y + 0.5 - O.y) * dy)) + 0.5;
  const nx = -dy, ny = dx;
  const pts = Array.isArray(e.pts) ? e.pts.filter(okPt) : [];
  const [cx, cy, s] = P(C.x, C.y, 0.4);
  // ม่านมืด + แสงวาบตอนดาวแตก
  if (!lowQ) {
    screenVeil(g, cx, cy, 0.72 * clamp01(t / 0.08) * (1 - clamp01((t - 0.6) / 0.35)), s * 2.4); // มืดแบบคลิป ให้หมัด/ดาวเด่น
    const fl = clamp01((t - 0.32) / 0.04) * (1 - clamp01((t - 0.36) / 0.18));
    if (fl > 0) screenFlash(g, 0.7 * fl);
  }
  g.save(); g.lineCap = "round";
  // 1) เส้นความเร็ว (0–0.35)
  const sp = clamp01(t / 0.35), spFade = 1 - clamp01((t - 0.25) / 0.15);
  if (spFade > 0) {
    const n = lowQ ? 10 : 26;
    for (let i = 0; i < n; i++) {
      const side = ((i * 37) % 100) / 100 * 3.2 - 1.6, start = ((i * 53) % 100) / 100 * far * 0.6;
      const head = start + (far + 1) * sp * (0.7 + (i % 3) * 0.15), tail = Math.max(0, head - 1.4 - (i % 4) * 0.4);
      const [x1, y1] = P(O.x + dx * tail + nx * side, O.y + dy * tail + ny * side, 0.35 + (i % 5) * 0.12);
      const [x2, y2] = P(O.x + dx * head + nx * side, O.y + dy * head + ny * side, 0.35 + (i % 5) * 0.12);
      g.strokeStyle = rgba(i % 3 ? "235,225,200" : "255,255,255", 0.7 * spFade); g.lineWidth = Math.max(1, s * (i % 4 ? 0.012 : 0.03));
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  // 2) สว่านเกลียวลวดชมพูแดง (0.08–0.5) — เกลียว 3 สายพุ่งจากมือถึงปลายพื้นที่ หมุน
  const dr = clamp01((t - 0.08) / 0.27), drFade = 1 - clamp01((t - 0.4) / 0.12);
  if (dr > 0 && drFade > 0) {
    const reach = far * easeOut(dr), strands = lowQ ? 2 : 5, spin = REDUCED ? 0 : t * 40;
    for (let k = 0; k < strands; k++) {
      g.strokeStyle = rgba(k % 2 ? ROSE : CRIMSON, 0.95 * drFade); g.lineWidth = Math.max(2, s * (k === 0 ? 0.08 : 0.04));
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const f = i / 40, d = reach * f, rad = (0.25 + 1.1 * f) * (1 - 0.2 * k / strands);
        const an = f * 14 + spin + (k * TAU) / strands;
        const [x, y] = P(O.x + dx * d + nx * Math.cos(an) * rad, O.y + dy * d + ny * Math.cos(an) * rad, 0.55 + Math.sin(an) * rad * 0.5);
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
      if (!lowQ && k === 0) additive(g, () => { g.strokeStyle = rgba(ROSE, 0.35 * drFade); g.lineWidth = Math.max(6, s * 0.22); g.stroke(); });
    }
    if (!lowQ) additive(g, () => { const [hx, hy] = P(O.x + dx * reach, O.y + dy * reach, 0.55); glowDot(g, hx, hy, s * 1.2, ROSE, 0.75 * drFade); });
  }
  // 3) ดาวสี่แฉกขาว (0.3–0.55) กลางพื้นที่
  const st = clamp01((t - 0.3) / 0.06), stFade = 1 - clamp01((t - 0.38) / 0.17);
  if (st > 0 && stFade > 0) {
    const [sx, sy] = P(C.x, C.y, 0.9), R = s * (1.2 + 2.2 * easeOut(st)), w = s * 0.07;
    additive(g, () => {
      glowDot(g, sx, sy, s * 1.6, "255,255,255", 0.9 * stFade);
      g.fillStyle = rgba("255,255,255", stFade);
      for (const [ax, ay] of [[1, 0], [0, 1]]) {
        g.beginPath(); g.moveTo(sx - ax * R, sy - ay * R); g.lineTo(sx + ay * w, sy + ax * w); g.lineTo(sx + ax * R, sy + ay * R); g.lineTo(sx - ay * w, sy - ax * w); g.closePath(); g.fill();
      }
      if (!lowQ) for (let i = 0; i < 12; i++) { const an = i * 0.52 + 0.2, r1 = s * 0.6, r2 = s * (1.1 + (i % 3) * 0.5) * st; g.strokeStyle = rgba("255,230,245", 0.8 * stFade); g.lineWidth = 1.2; g.beginPath(); g.moveTo(sx + Math.cos(an) * r1, sy + Math.sin(an) * r1); g.lineTo(sx + Math.cos(an) * r2, sy + Math.sin(an) * r2); g.stroke(); }
    });
  }
  // 4) หลุมวงแหวนฝุ่น (ขอบหยัก) + วงกระเพื่อมบาง 2 ชั้น — กลางพื้นที่และที่เป้าแต่ละคน (0.4–1)
  const cr = clamp01((t - 0.4) / 0.6);
  if (cr > 0) {
    const centers = [C, ...pts];
    centers.forEach((Q, qi) => {
      const big = qi === 0, base = big ? 1.5 : 0.75, grow = easeOut(cr), a = 1 - clamp01((cr - 0.6) / 0.4);
      // ฝุ่นวงหยัก (เข้มพอให้เห็นบนแผนที่สว่าง)
      g.fillStyle = rgba("168,138,98", 0.78 * a); g.strokeStyle = rgba("70,50,32", 0.7 * a); g.lineWidth = Math.max(1.5, s * 0.025);
      for (const [r0, r1] of [[base * 0.62, base * 0.95]]) {
        g.beginPath();
        for (let i = 0; i <= 48; i++) { const an = (i / 48) * TAU, j = 1 + 0.12 * Math.sin(an * 7 + qi) + 0.06 * Math.sin(an * 13); const [x, y] = P(Q.x + Math.cos(an) * r1 * grow * j, Q.y + Math.sin(an) * r1 * grow * j, 0.03); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        for (let i = 48; i >= 0; i--) { const an = (i / 48) * TAU; const [x, y] = P(Q.x + Math.cos(an) * r0 * grow, Q.y + Math.sin(an) * r0 * grow, 0.03); g.lineTo(x, y); }
        g.closePath(); g.fill(); g.stroke();
      }
      for (let k = 0; k < 2; k++) {
        const rr = base * (1.15 + k * 0.45) * easeOut(clamp01(cr * (1.3 - k * 0.2)));
        g.strokeStyle = rgba("255,250,235", 0.9 * a * (1 - k * 0.3)); g.lineWidth = Math.max(1.5, s * 0.024);
        g.beginPath();
        for (let i = 0; i <= 40; i++) { const an = (i / 40) * TAU; const [x, y] = P(Q.x + Math.cos(an) * rr, Q.y + Math.sin(an) * rr, 0.05); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      }
    });
  }
  // 5) วงสีธาตุตามลำดับเส้น ที่ตัวเป้าแต่ละคน (เริ่มตอนดาวแตก ทีละธาตุ)
  const els = Array.isArray(e.els) ? e.els : [];
  if (pts.length) els.forEach((el, i) => {
    const rgb = el && EL_RGB[el] ? EL_RGB[el] : STEEL, u = clamp01((t - 0.36 - i * 0.07) / 0.3);
    if (u <= 0 || u >= 1) return;
    for (const p of pts) {
      const [px, py, ps] = P(p.x, p.y, 0.55);
      additive(g, () => {
        g.strokeStyle = rgba(rgb, 0.95 * (1 - u)); g.lineWidth = Math.max(2, ps * 0.07 * (1 - u));
        g.beginPath(); g.ellipse(px, py, ps * (0.2 + 0.9 * easeOut(u)), ps * (0.1 + 0.45 * easeOut(u)), 0, 0, TAU); g.stroke();
        if (el) glowDot(g, px, py, ps * 0.6, rgb, 0.55 * (1 - u));
      });
    }
  });
  g.restore();
  // กลีบซากุระปลิวตามทิศหมัด
  if (!lowQ) for (let i = 0; i < 18; i++) {
    const u = clamp01((t - 0.15 - (i % 6) * 0.03) / 0.75);
    if (u <= 0 || u >= 1) continue;
    const d = far * (0.2 + 0.9 * u) * (0.6 + (i % 4) * 0.12), side = ((i * 29) % 100) / 100 * 3 - 1.5;
    const [px, py, ps] = P(O.x + dx * d + nx * side, O.y + dy * d + ny * side, 0.3 + Math.sin(u * Math.PI) * (0.5 + (i % 3) * 0.3));
    additive(g, () => petal(g, px, py, ps * 0.09, i * 2.4 + u * 7, 0.8 * (1 - u)));
  }
}
function infuseFx(g, e, t, lowQ) {
  if (!okPt(e.from) || !okPt(e.at)) return;
  const rgb = EL_RGB[e.el] || STEEL, u = easeOut(clamp01(t / 0.5));
  const p = lerp(e.from, e.at, u), arc = Math.sin(u * Math.PI) * 0.9;
  const [px, py, s] = P(p.x, p.y, 0.6 + arc);
  additive(g, () => { glowDot(g, px, py, s * 0.35, rgb, 0.95 * (1 - clamp01((t - 0.5) / 0.5))); if (t > 0.5 && !lowQ) { const [ax, ay] = P(e.at.x, e.at.y, H); sparks(g, ax, ay, s, rgb, (t - 0.5) / 0.5, 8, 7); } });
  if (t > 0.45 && e.wire) chargeFx(g, { wire: e.wire, el: e.el }, (t - 0.45) / 0.55, lowQ);
}
function modeFx(g, e, t) {
  const rgb = e.mode === "all" ? "255,140,220" : "120,220,255";
  g.save(); g.lineCap = "round";
  additive(g, () => {
    for (const w of e.wires || []) {
      if (!okPt(w.a) || !okPt(w.b)) continue;
      const [x1, y1, s] = P(w.a.x, w.a.y, H), [x2, y2] = P(w.b.x, w.b.y, H);
      g.strokeStyle = rgba(rgb, 0.8 * (1 - t)); g.lineWidth = Math.max(2, s * 0.09 * (1 - t));
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  });
  g.restore();
}
// อุ้งเท้าปีศาจ: รอยกรงเล็บ 3 เส้นที่จุดออกตัว + เงาค้างตามทาง
function dashFx(g, e, t, lowQ) {
  const path = Array.isArray(e.path) ? e.path.filter(okPt) : [];
  if (path.length < 2) return;
  const a = path[0], b = path[path.length - 1];
  const [x1, y1, s] = P(a.x + 0.5, a.y + 0.5, 0.05), [x2, y2] = P(b.x + 0.5, b.y + 0.5, 0.05);
  const ang = Math.atan2(y2 - y1, x2 - x1), rgb = hexRgb(e.color);
  g.save(); g.lineCap = "round";
  for (let i = -1; i <= 1; i++) {
    const k = clamp01(t / 0.35), off = i * s * 0.12;
    const px = Math.cos(ang + Math.PI / 2) * off, py = Math.sin(ang + Math.PI / 2) * off;
    g.strokeStyle = `rgba(30,14,28,${0.75 * (1 - t)})`; g.lineWidth = Math.max(1.5, s * 0.035);
    g.beginPath(); g.moveTo(x1 + px - Math.cos(ang) * s * 0.3, y1 + py - Math.sin(ang) * s * 0.3); g.lineTo(x1 + px + Math.cos(ang) * s * 0.4 * k, y1 + py + Math.sin(ang) * s * 0.4 * k); g.stroke();
  }
  if (!lowQ) additive(g, () => {
    g.strokeStyle = rgba(rgb, 0.35 * (1 - t)); g.lineWidth = Math.max(4, s * 0.3 * (1 - t));
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  });
  g.restore();
}
function strikeWireFx(g, e, t) {
  if (!okPt(e.at)) return;
  const [x, y, s] = P(e.at.x, e.at.y, H);
  additive(g, () => { glowDot(g, x, y, s * 0.5, "255,240,200", 0.85 * (1 - t)); sparks(g, x, y, s, "255,240,210", t, 10, 11); });
}
// ตีปกติ ลวดบาด: ลวดฟาดเป็นคลื่นจากมือถึงเป้า → รอยบาดไขว้ที่เป้า
function slashFx(g, e, t, lowQ) {
  if (!okPt(e) || !okPt(e.to)) return;
  const n = Math.max(1, e.size | 0), tn = Math.max(1, e.toSize | 0);
  const [x1, y1, s] = P(e.x + n / 2, e.y + n / 2, 0.75), [x2, y2] = P(e.to.x + tn / 2, e.to.y + tn / 2, 0.55);
  const HIT = KYO_HIT_P.kyoSlash;
  g.save(); g.lineCap = "round";
  if (t < HIT + 0.1) {
    const k = easeOut(clamp01(t / HIT)), ex = x1 + (x2 - x1) * k, ey = y1 + (y2 - y1) * k;
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    g.strokeStyle = `rgba(${STEEL},${0.95})`; g.lineWidth = Math.max(1.2, s * 0.022);
    g.beginPath(); g.moveTo(x1, y1);
    const seg = 10;
    for (let i = 1; i <= seg; i++) {
      const f = i / seg, w = Math.sin(f * Math.PI * 3 + t * 20) * s * 0.18 * (1 - f) * (1 - k * 0.6);
      g.lineTo(x1 + (ex - x1) * f + nx * w, y1 + (ey - y1) * f + ny * w);
    }
    g.stroke();
    if (!lowQ) additive(g, () => glowDot(g, ex, ey, s * 0.2, "235,248,255", 0.8));
  }
  if (t >= HIT && !e.dodge) {
    const u = clamp01((t - HIT) / (1 - HIT));
    g.strokeStyle = `rgba(255,255,255,${0.95 * (1 - u)})`; g.lineWidth = Math.max(1.5, s * 0.03 * (1 - u * 0.5));
    for (const [ax, ay] of [[-1, -0.6], [1, -0.4], [-0.8, 0.5]]) {
      const r = s * 0.42 * easeOut(clamp01(u * 2.5));
      g.beginPath(); g.moveTo(x2 - ax * r, y2 - ay * r); g.lineTo(x2 + ax * r, y2 + ay * r); g.stroke();
    }
    if (!lowQ) additive(g, () => glowDot(g, x2, y2, s * 0.5, "255,190,220", 0.6 * (1 - u)));
  }
  g.restore();
}

export function kyoFx(g, e, now, lowQ) {
  const D = e.dur || KYO_FX_DUR[e.kind] || KYO_MS[e.kind] || 600, t = (now - e.t0) / D;
  if (t < 0 || t > 1) return;
  switch (e.kind) {
    case "kyoPlace": placeFx(g, e, t, lowQ); break;
    case "kyoSnap": snapFx(g, e, t, lowQ); break;
    case "kyoCut": cutFx(g, e, t); break;
    case "kyoNick": nickFx(g, e, t); break;
    case "kyoCharge": chargeFx(g, e, t, lowQ); break;
    case "kyoReact": reactFx(g, e, t, lowQ); break;
    case "kyoSwirl": swirlFx(g, e, t, false); break;
    case "kyoCrystal": swirlFx(g, e, t, true); break;
    case "kyoGather": gatherFx(g, e, t, lowQ); break;
    case "kyoGatherHit": gatherHitFx(g, e, t, lowQ); break;
    case "kyoFist": fistFx(g, e, t, lowQ); break;
    case "kyoFistHit": fistHitFx(g, e, t, lowQ); break;
    case "kyoInfuse": infuseFx(g, e, t, lowQ); break;
    case "kyoMode": modeFx(g, e, t); break;
    case "kyoDash": dashFx(g, e, t, lowQ); break;
    case "kyoStrikeWire": strikeWireFx(g, e, t); break;
    case "kyoSlash": slashFx(g, e, t, lowQ); break;
    default: break;
  }
}

// socket "kyoFx" → { fx, look, shake }
const EVENT = { place: "kyoPlace", snap: "kyoSnap", cut: "kyoCut", nick: "kyoNick", charge: "kyoCharge", react: "kyoReact", swirl: "kyoSwirl", crystal: "kyoCrystal", gather: "kyoGather", gatherHit: "kyoGatherHit", fist: "kyoFist", fistHit: "kyoFistHit", infuse: "kyoInfuse", mode: "kyoMode", dash: "kyoDash", strikeWire: "kyoStrikeWire" };
export function kyoEventFx(ev) {
  const out = { fx: [], look: [], shake: [] };
  const kind = ev && EVENT[ev.kind];
  if (!kind) return out;
  out.fx.push({ ...ev, kind });
  if (ev.kind === "snap" && ev.crash) out.shake.push(KYO_T.snap + 200);
  // ลวดล้อม: ฉากดีดยาวขึ้นตามจำนวนเด้ง
  if (ev.kind === "snap" && Array.isArray(ev.bounces) && ev.bounces.length) out.fx[0].dur = KYO_FX_DUR.kyoSnap + 320 * ev.bounces.length;
  // ลวดติดธาตุ: ป้ายธาตุวาดใน chargeFx เอง (เลิกใช้อีโมจิลอย — แสดงอีโมจิบน canvas ครั้งแรกทำเฟรมค้างบน Windows)
  if (ev.kind === "react") out.shake.push(200 + (ev.step | 0) * 240);
  if (ev.kind === "gatherHit") out.shake.push(60, 260, 520);
  if (ev.kind === "gather") out.shake.push(1000);
  if (ev.kind === "fist") out.shake.push(900);
  if (ev.kind === "fistHit") out.shake.push(200, 620, 900);
  if (ev.kind === "fist" && okPt(ev.at)) out.look.push([{ x: Math.floor(ev.at.x), y: Math.floor(ev.at.y) }, 0]);
  if (ev.kind === "gather" && okPt(ev.at)) out.look.push([{ x: Math.floor(ev.at.x), y: Math.floor(ev.at.y) }, 0]);
  if (ev.kind === "snap" && okPt(ev.at)) out.look.push([ev.at, 0]);
  return out;
}
