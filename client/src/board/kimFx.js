// ============================================================
//  เอฟเฟกต์บนกระดานของ Bamboo-hatted Kim (characters/bamboo_kim.js · GRID_PLAN §7.47)
//  โทนหมึกดำ + คมดาบขาว + เลือดแดงเข้ม + ทองซีด (หมวกไม้ไผ่/ลูกเต๋า)
//
//  เหตุการณ์ (socket "kimFx" → kimEventFx → { fx, look, shake }):
//   dice   ลูกเต๋า 2 ลูกเหนือหัว Kim กับคู่ทอย กลิ้งแล้วหยุดที่แต้ม (ชนะ = ทอง · แพ้ = เทา) — ค้างตาม KIM_FX.dice
//   swing  ง้างดาบตามท่า (draw ชักดาบ · pin แทงหมุด · over ฟาดฟันลง · flay เฉือนเนื้อ · bones ผ่าอัฐิ) — ตรงกับ BEAT.swing
//   impact รอยฟันบนเป้า + เลือด + เลขดาเมจ · coin เหรียญหมุน · stance วงตั้งท่ารอบเป้า · mark ออร่าเลือดรอบตัว
//  lowQ = ตัดอนุภาคครึ่งหนึ่ง
// ============================================================
import { P, glow } from "./boardGeo";

const TAU = Math.PI * 2;
// ตรงกับ server BEAT (วินาที × 1000)
export const KIM_FX = { dice: 750, swing: 320 };
export const KIM_FX_DUR = { kimDice: 1500, kimSwing: 380, kimImpact: 700, kimCoin: 900, kimStance: 1000, kimMark: 1100 };
export const isKimFx = (kind) => typeof kind === "string" && (kind in KIM_FX_DUR);
const EVENT_FX = { dice: "kimDice", swing: "kimSwing", impact: "kimImpact", coin: "kimCoin", stance: "kimStance", mark: "kimMark" };

const WHITE = "255,255,255", INK = "10,10,14", BLOOD = "176,16,32", GOLD = "232,200,120", BONE = "236,228,210";
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut3 = (t) => 1 - Math.pow(1 - t, 3);
const rgba = (c, a) => `rgba(${c},${a})`;
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const env = (p, a, b, c, d) => (p < a || p > d ? 0 : p < b ? (p - a) / (b - a || 1) : p <= c ? 1 : 1 - (p - c) / (d - c || 1));
function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) || 1; }
const rngOf = (seed) => { let n = seed % 2147483646 || 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
function bodyAt(t, n = 1) {
  n = Math.max(1, n | 0);
  const K = 1 + (n - 1) * 0.6;
  const [x, y, s] = P(t.x + n / 2, t.y + n / 2);
  return { x, y: y - s * 0.55 * K, gx: x, gy: y, r: s * 0.4 * K, s };
}
// แถบคมเรียวปลายแหลม
function blade(g, x0, y0, x1, y1, w, c, a) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  g.fillStyle = rgba(c, a);
  g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); g.quadraticCurveTo(mx - nx * w, my - ny * w, x0, y0); g.fill();
}
// รอยฟันสองชั้น (หมึกดำ + แสงขาว) จาก a ไป b ตามสัดส่วน grow
function cut(g, x0, y0, x1, y1, grow, w, a, core = WHITE) {
  const ex = x0 + (x1 - x0) * grow, ey = y0 + (y1 - y0) * grow;
  blade(g, x0, y0, ex, ey, w, INK, 0.85 * a);
  g.save(); g.globalCompositeOperation = "lighter";
  blade(g, x0, y0, ex, ey, w * 0.36, core, a);
  g.restore();
}
function blood(g, x, y, p, r, n, seed, a = 1) {
  const rnd = rngOf(seed), k = 1 - p;
  for (let i = 0; i < n; i++) {
    const an = rnd() * TAU, d = r * (0.25 + rnd() * 0.9) * easeOut3(p), sz = r * (0.04 + rnd() * 0.08) * (0.6 + k * 0.4);
    g.fillStyle = rgba(BLOOD, 0.95 * k * a);
    g.beginPath(); g.arc(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.7 + p * p * r * 0.5, sz, 0, TAU); g.fill();
  }
}
// ลูกเต๋า 1 ลูก (หน้าเหลี่ยม + ตัวเลข)
function die(g, x, y, sz, rot, num, tone, a) {
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a;
  g.fillStyle = tone === "win" ? "#f4e2ad" : tone === "lose" ? "#8b8d96" : "#e9e6df";
  g.strokeStyle = tone === "win" ? "#8a5c12" : "#26262c"; g.lineWidth = Math.max(1.5, sz * 0.08);
  const h = sz / 2, rr = sz * 0.18;
  g.beginPath(); g.moveTo(-h + rr, -h); g.arcTo(h, -h, h, h, rr); g.arcTo(h, h, -h, h, rr); g.arcTo(-h, h, -h, -h, rr); g.arcTo(-h, -h, h, -h, rr); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = tone === "win" ? "#5a2a06" : "#121216";
  g.font = `900 ${Math.round(sz * 0.56)}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(String(num), 0, sz * 0.03);
  g.restore();
}

function diceFx(g, e, p) {
  if (!okT(e.at)) return;
  const roll = clamp01(p / 0.4), a = env(p, 0, 0.06, 0.85, 1), settle = roll >= 1;
  const rnd = rngOf(hash(`${e.id}|${e.t0 | 0}`));
  const pair = [[e.at, e.me, e.win ? "win" : "lose", e.size || 1], [e.to, e.foe, e.win ? "lose" : "win", e.tsize || 1]];
  for (const [at, num, tone, n] of pair) {
    if (!okT(at)) continue;
    const B = bodyAt(at, n), sz = B.r * 0.9;
    const hop = settle ? 0 : Math.abs(Math.sin(roll * Math.PI * 3)) * B.r * 0.5 * (1 - roll);
    const x = B.x, y = B.y - B.r * 2.1 - hop;
    const shown = settle ? num : 1 + Math.floor(rnd() * 20);
    if (settle && tone === "win") { g.save(); g.globalCompositeOperation = "lighter"; glow(g, x, y, sz * 1.6, GOLD, 0.55 * a); g.restore(); }
    die(g, x, y, sz, settle ? 0 : (1 - roll) * 9 + rnd() * 0.4, shown, settle ? tone : "roll", a);
  }
}
function swingFx(g, e, p) {
  if (!okT(e.at)) return;
  const A = bodyAt(e.at, e.size || 1), to = okT(e.to) ? bodyAt(e.to, e.tsize || 1) : null;
  const an = to ? Math.atan2(to.y - A.y, to.x - A.x) : 0, k = env(p, 0, 0.15, 0.8, 1), q = easeOut3(clamp01(p));
  const L = A.r * 1.8;
  g.save(); g.globalCompositeOperation = "lighter"; glow(g, A.x, A.y, A.r * 1.4, e.move === "flay" || e.move === "bones" ? BLOOD : WHITE, 0.35 * k); g.restore();
  if (e.move === "pin") {
    for (const d of [-0.35, 0, 0.35]) blade(g, A.x, A.y, A.x + Math.cos(an + d * 0.4) * L * (0.4 + q * 0.6), A.y + Math.sin(an + d * 0.4) * L * (0.4 + q * 0.6), A.r * 0.05, WHITE, 0.9 * k);
    return;
  }
  if (e.move === "draw") {
    // ชักดาบ: ประกายตามแนวฝักก่อนฟัน
    const back = an + Math.PI;
    blade(g, A.x + Math.cos(back) * L * 0.6, A.y + Math.sin(back) * L * 0.6, A.x + Math.cos(an) * L * q, A.y + Math.sin(an) * L * q, A.r * 0.08, WHITE, k);
    return;
  }
  // over / flay / bones: ง้างดาบขึ้นเหนือหัว
  const big = e.move === "bones" ? 1.5 : 1;
  const tip = -Math.PI / 2 - 0.6 + q * 0.3;
  blade(g, A.x, A.y, A.x + Math.cos(tip) * L * big, A.y + Math.sin(tip) * L * big, A.r * 0.22 * big, INK, 0.9 * k);
  g.save(); g.globalCompositeOperation = "lighter";
  blade(g, A.x, A.y, A.x + Math.cos(tip) * L * big, A.y + Math.sin(tip) * L * big, A.r * 0.07 * big, e.move === "over" ? WHITE : "255,120,130", k);
  g.restore();
}
function impactFx(g, e, p, lowQ) {
  if (!okT(e.to)) return;
  const T = bodyAt(e.to, e.tsize || 1), R = T.r, seed = hash(`${e.targetId}|${e.t0 | 0}|${e.move}`);
  const a = env(p, 0, 0.05, 0.55, 1) * (e.dodge ? 0.35 : 1), grow = easeOut3(clamp01(p / 0.28));
  const n = lowQ ? 6 : 14;
  switch (e.move) {
    case "pin": {
      for (let i = 0; i < 3; i++) {
        const gi = easeOut3(clamp01((p - i * 0.08) / 0.2)), oy = (i - 1) * R * 0.35;
        cut(g, T.x - R * 1.3, T.y + oy, T.x + R * 1.3, T.y + oy - R * 0.15, gi, R * 0.1, a);
      }
      break;
    }
    case "over": cut(g, T.x - R * 1.2, T.y - R * 1.6, T.x + R * 1.1, T.y + R * 1.2, grow, R * 0.32, a); break;
    case "flay": {
      cut(g, T.x - R * 1.4, T.y - R * 1.2, T.x + R * 1.4, T.y + R * 1.1, grow, R * 0.26, a, "255,150,160");
      cut(g, T.x + R * 1.4, T.y - R * 1.2, T.x - R * 1.4, T.y + R * 1.1, easeOut3(clamp01((p - 0.1) / 0.28)), R * 0.26, a, "255,150,160");
      cut(g, T.x - R * 1.5, T.y, T.x + R * 1.5, T.y - R * 0.1, easeOut3(clamp01((p - 0.2) / 0.28)), R * 0.18, a, "255,150,160");
      break;
    }
    case "bones": {
      cut(g, T.x, T.y - R * 2.6, T.x, T.gy + R * 0.3, grow, R * 0.5, a, BONE);
      g.strokeStyle = rgba(INK, 0.8 * a); g.lineWidth = Math.max(2, R * 0.08);
      const rnd = rngOf(seed);
      for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (rnd() - 0.5) * 2.6, d = R * (0.8 + rnd() * 1.2) * grow; g.beginPath(); g.moveTo(T.gx, T.gy); g.lineTo(T.gx + Math.cos(an) * d, T.gy + Math.sin(an) * d * 0.5 + R * 0.2); g.stroke(); }
      if (!e.dodge) { g.save(); g.globalCompositeOperation = "lighter"; glow(g, T.x, T.y, R * 2.4 * grow, BLOOD, 0.5 * a); g.restore(); }
      break;
    }
    default: { // draw — ฟันขวางยาวพร้อมเงาค้าง
      cut(g, T.x - R * 2, T.y + R * 0.2, T.x + R * 2, T.y - R * 0.3, grow, R * 0.2, a);
      cut(g, T.x - R * 2, T.y + R * 0.45, T.x + R * 2, T.y - R * 0.05, grow, R * 0.06, a * 0.45);
    }
  }
  if (e.crit && !e.dodge) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = rgba(GOLD, 0.9 * a); g.lineWidth = 3; g.beginPath(); g.ellipse(T.x, T.y, R * (0.6 + grow * 1.2), R * (0.4 + grow * 0.8), 0, 0, TAU); g.stroke(); g.restore(); }
  if (!e.dodge) blood(g, T.x, T.y, p, R * (e.move === "bones" || e.move === "flay" ? 2.4 : 1.6), e.move === "bones" || e.move === "flay" ? n * 2 : n, seed);
}
function coinFx(g, e, p) {
  if (!okT(e.at)) return;
  const A = bodyAt(e.at, e.size || 1), a = env(p, 0, 0.08, 0.8, 1);
  const up = Math.sin(clamp01(p / 0.7) * Math.PI) * A.r * 1.4, spin = p < 0.7 ? Math.abs(Math.cos(p * 28)) : 1;
  const x = A.x + A.r * 1.1, y = A.y - A.r * 1.4 - up, r = A.r * 0.42;
  const heads = e.face === "heads", c = p < 0.7 ? GOLD : heads ? GOLD : "200,204,214";
  g.save(); g.globalAlpha = a;
  g.fillStyle = rgba(c, 1); g.strokeStyle = heads || p < 0.7 ? "#7a5410" : "#4a4f5a"; g.lineWidth = 2;
  g.beginPath(); g.ellipse(x, y, r * Math.max(0.12, spin), r, 0, 0, TAU); g.fill(); g.stroke();
  if (p >= 0.7) { g.globalCompositeOperation = "lighter"; glow(g, x, y, r * 2.2, c, 0.45 * a); }
  g.restore();
}
function stanceFx(g, e, p) {
  const at = okT(e.to) ? e.to : e.at;
  if (!okT(at)) return;
  const B = bodyAt(at, e.tsize || 1), a = env(p, 0, 0.15, 0.6, 1), q = easeOut3(clamp01(p / 0.4));
  g.save();
  g.strokeStyle = rgba(WHITE, 0.85 * a); g.lineWidth = 2.5;
  g.beginPath(); g.ellipse(B.gx, B.gy, B.r * (0.6 + q * 0.7), B.r * (0.35 + q * 0.4), 0, 0, TAU); g.stroke();
  g.strokeStyle = rgba(INK, 0.6 * a); g.lineWidth = 5;
  g.beginPath(); g.ellipse(B.gx, B.gy, B.r * (0.66 + q * 0.7), B.r * (0.4 + q * 0.4), 0, 0, TAU); g.stroke();
  g.restore();
  blade(g, B.x - B.r * 0.9, B.y - B.r * 1.5, B.x + B.r * 0.9, B.y - B.r * 1.5 - B.r * 0.2, B.r * 0.08, WHITE, 0.9 * a);
}
function markFx(g, e, p) {
  if (!okT(e.at)) return;
  const A = bodyAt(e.at, e.size || 1), a = env(p, 0, 0.15, 0.55, 1);
  g.save(); g.globalCompositeOperation = "lighter";
  glow(g, A.x, A.y, A.r * (1.6 + p * 1.2), BLOOD, 0.55 * a);
  g.restore();
  g.strokeStyle = rgba(BLOOD, 0.9 * a); g.lineWidth = 3;
  g.beginPath(); g.ellipse(A.gx, A.gy, A.r * (0.5 + p * 1.1), A.r * (0.3 + p * 0.6), 0, 0, TAU); g.stroke();
}

export function kimFx(g, e, now, lowQ) {
  const T = KIM_FX_DUR[e.kind] || 1000, p = (now - e.t0) / T;
  if (p < 0 || p > 1) return;
  switch (e.kind) {
    case "kimDice": diceFx(g, e, p); return;
    case "kimSwing": swingFx(g, e, p); return;
    case "kimImpact": impactFx(g, e, p, lowQ); return;
    case "kimCoin": coinFx(g, e, p); return;
    case "kimStance": stanceFx(g, e, p); return;
    case "kimMark": markFx(g, e, p); return;
    default:
  }
}

export function kimEventFx(ev, ctx = {}) {
  const out = { fx: [], look: [], shake: [] };
  if (!ev || typeof ev.kind !== "string") return out;
  const kind = EVENT_FX[ev.kind];
  if (!kind) return out;
  const sizeOf = ctx.sizeOf || (() => 1);
  const f = { kind, id: ev.id, at: ev.at, size: ev.size || 1, color: ev.color };
  for (const k of ["move", "to", "targetId", "dodge", "crit", "kill", "me", "foe", "win", "face"]) if (ev[k] !== undefined) f[k] = ev[k];
  if (ev.targetId != null) f.tsize = sizeOf(ev.targetId) || 1;
  if (ev.kind === "dice" && okT(ev.to)) out.look.push([ev.to, 0]);
  if (ev.kind === "impact" && okT(ev.to)) {
    out.look.push([ev.to, 0]);
    out.fx.push({ kind: "float", x: ev.to.x, y: ev.to.y, text: ev.dodge ? "หลบ" : `-${ev.dmg | 0}`, size: ev.move === "bones" || ev.crit ? 40 : 32, hitIds: ev.dodge ? undefined : [ev.targetId] });
    if (!ev.dodge) { out.shake.push(0); if (ev.move === "bones" || ev.move === "flay") out.shake.push(160); }
  }
  out.fx.push(f);
  return out;
}
