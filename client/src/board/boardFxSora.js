// ============================================================
//  ฉากฟันไขว้ (mythSlash) + ระเบิดปลายทางพุ่ง (soraBoom) — แยกจาก boardDraw.js · เดิมของโซระ โอโตสุมิ (ถอดออก 2026-12-07)
// ============================================================
import { P, gEllipse, glow } from "./boardGeo";
import { REDUCED } from "./boardCamera";
import { easeOut3 } from "./boardFxBasic";
import { taper } from "./boardFxBeam";

// =================================================================== ฉากฟัน/ระเบิดกลาง (เดิมของโซระ — ตัวละครอื่นยังใช้)
//  mythSlash = ฉากปะทะฟันไขว้ (ฮุค attackHitFx · โทน red/gold) · soraBoom = ระเบิดฟ้าปลายทางพุ่ง (engine.setDash ที่ไม่มี style)
//   step = ms ต่อช่องของฉากพุ่ง (ตรงกับ server) · lead = เล่นเสียงมีดก่อนจังหวะปะทะ · slash2 = ฟันแรก → ฟันที่สอง · boom = ระยะระเบิดฟ้า
export const SORA_T = { step: 90, lead: 250, slash2: 750, boom: 1200 };
const SKY = "80,185,255", SKY_HI = "185,235,255", DEEP = "28,72,235", ICE = "225,246,255";
const SORA_PAL = { SKY, SKY_HI, DEEP, ICE };
// fx.fire = ระเบิดไฟ (อาร์มสตรอง: ไปคุยกับรากมะม่วง): ส้มไฟ / เหลืองร้อน / แดงลึก / แกนขาวอมเหลือง
const FIRE_PAL = { SKY: "255,120,40", SKY_HI: "255,214,110", DEEP: "220,30,20", ICE: "255,240,200" };
const h01 = (n) => { const s = Math.sin(n * 91.7 + 47.3) * 43758.5453; return s - Math.floor(s); };

//  fx { kind: "mythSlash", x, y (มุมบนซ้ายเป้า), size } — ฟันมีด 2 ครั้ง: ครั้งแรกที่ t0 (จังหวะปะทะ) · ครั้งที่สอง t0 + SORA_T.slash2 ไขว้กันเป็นรูป X
//   แต่ละครั้ง = เสี้ยวพระจันทร์ฟ้ากวาดเร็ว (แกนขาว + เรืองน้ำเงิน) + เส้นคม + แฟลช + ประกายแตก แล้วหางหดจางไป
//  lowQ = ไม่มีชั้นเรือง/ประกาย · ลดการเคลื่อนไหว = ขึ้นเต็มทันที ไม่มีประกายกระเด็น
export const SL_SWEEP = 110, SL_LIFE = 500;
// เสี้ยวโค้ง: วงกลมรัศมี R (ท้องโค้งผ่านจุด cx, cy) กาง span rad · วาดช่วง u0..u1 (0..1) · หนาสุด W กลางเสี้ยว
function crescent(g, cx, cy, R, rot, span, u0, u1, W, fill) {
  if (u1 - u0 < 0.01) return;
  const c = Math.cos(rot), s = Math.sin(rot), N = 22, out = [], inn = [];
  for (let i = 0; i <= N; i++) {
    const u = u0 + (u1 - u0) * i / N, a = -Math.PI / 2 - span / 2 + span * u, w = W * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.7);
    for (const [arr, r] of [[out, R + w * 0.6], [inn, R - w * 0.4]]) {
      const lx = Math.cos(a) * r, ly = R + Math.sin(a) * r;
      arr.push([cx + lx * c - ly * s, cy + lx * s + ly * c]);
    }
  }
  g.beginPath(); out.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  for (let i = inn.length - 1; i >= 0; i--) g.lineTo(inn[i][0], inn[i][1]);
  g.closePath(); g.fillStyle = fill; g.fill();
}
// tone "red" = ดาบ BeamSaber ของบานาจ (แกนขาว + เรืองแดง)
const SABER = { SKY: "255,70,90", SKY_HI: "255,190,200", DEEP: "220,20,40", ICE: "255,228,232" };
// tone "gold" = ดาบของโจชัว รอสฟิลด์ (แกนขาว + เรืองทองอมแดงเพลิง)
const GOLD = { SKY: "255,190,90", SKY_HI: "255,236,180", DEEP: "200,60,30", ICE: "255,246,224" };
export function mythSlashFx(g, e, now, lowQ) {
  const { SKY, SKY_HI, DEEP, ICE } = e.tone === "red" ? SABER : e.tone === "gold" ? GOLD : SORA_PAL;
  const t = now - e.t0, n = Math.max(1, e.size | 0), still = lowQ || REDUCED;
  const [cx, cy, s0] = P(e.x + n / 2, e.y + n / 2, 0.85 + (n - 1) * 0.4);
  const S = s0 * 1.2 * (1 + (n - 1) * 0.5), R = S * 0.62, span = 2.0;
  g.save(); g.lineCap = "round";
  // [มุมเอียง, กวาดกลับทาง?] — ฟันแรก "\" ซ้าย→ขวา · ฟันสอง "/" ขวา→ซ้าย (ไขว้เป็น X)
  [[0.62, false], [-0.7, true]].forEach(([rot, rev], k) => {
    const age = t - k * SORA_T.slash2;
    if (age < 0 || age > SL_LIFE) return;
    const sw = REDUCED ? 1 : easeOut3(Math.min(1, age / SL_SWEEP));
    const fade = age < SL_SWEEP ? 1 : Math.pow(1 - (age - SL_SWEEP) / (SL_LIFE - SL_SWEEP), 1.4);
    const tail = REDUCED ? 0 : 0.7 * (1 - fade);
    const [u0, u1] = rev ? [1 - sw, 1 - tail] : [tail, sw];
    const wK = 0.45 + 0.55 * fade;
    if (!lowQ) { g.globalCompositeOperation = "lighter"; crescent(g, cx, cy, R, rot, span, u0, u1, S * 0.38 * wK, `rgba(${DEEP},${0.5 * fade})`); }
    g.globalCompositeOperation = "source-over";
    crescent(g, cx, cy, R, rot, span, u0, u1, S * 0.2 * wK, `rgba(${SKY},${0.95 * fade})`);
    g.globalCompositeOperation = "lighter";
    crescent(g, cx, cy, R, rot, span, u0, u1, S * 0.085 * wK, `rgba(255,255,255,${fade})`);
    // เส้นคมยาวทะลุตามแนวฟัน
    const L = S * 0.95 * sw, ca = Math.cos(rot), sa = Math.sin(rot);
    g.strokeStyle = `rgba(${ICE},${0.85 * fade})`; g.lineWidth = Math.max(1.2, S * 0.025 * fade);
    g.beginPath(); g.moveTo(cx - ca * L, cy - sa * L - R * 0.05); g.lineTo(cx + ca * L, cy + sa * L - R * 0.05); g.stroke();
    if (age < 170) glow(g, cx, cy - R * 0.1, S * (0.5 + age / 170 * 0.5), ICE, 0.9 * (1 - age / 170));
    g.globalCompositeOperation = "source-over";
    if (still) return;
    // ประกายแตกออกตามแนวฟัน (ตกลงนิดๆ)
    const q = age / SL_LIFE;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1, th = rot + (side < 0 ? Math.PI : 0) + (h01(i + k * 13) - 0.5) * 1.1;
      const d = S * (0.2 + (0.6 + h01(i * 3 + k) * 0.7) * easeOut3(q));
      const px = cx + Math.cos(th) * d, py = cy + Math.sin(th) * d + S * 0.5 * q * q;
      g.fillStyle = i % 3 ? `rgba(${SKY_HI},${1 - q})` : `rgba(255,255,255,${1 - q})`;
      g.beginPath(); g.arc(px, py, Math.max(0.8, (1.6 + h01(i + 7) * 2) * (1 - q)), 0, 7); g.fill();
    }
  });
  g.restore();
}

//  fx { kind: "soraBoom", x, y (มุมบนซ้ายเป้า), size } — ระเบิดตูมสีฟ้า (ขยายตามขนาดเป้า)
//   แฟลชขาวฟ้า → ลูกพลาสมาฟ้าพองแล้วยุบ + เสาแสงพุ่ง → คลื่นกระแทก 3 วงบนพื้น + รอยไหม้ → ประกาย/เศษพื้นกระเด็น → ควันฟ้าลอยจาง
//  lowQ = คลื่นวงเดียว ไม่มีเสาแสง/เศษ/ควัน · ลดการเคลื่อนไหว = ไม่มีเศษกระเด็น
function plasma(g, x, y, r, a, fire) {
  if (r <= 0 || a <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(255,255,255,${a})`);
  gr.addColorStop(0.22, `rgba(${fire ? FIRE_PAL.ICE : ICE},${a})`);
  gr.addColorStop(0.5, fire ? `rgba(255,110,30,${0.85 * a})` : `rgba(70,165,255,${0.85 * a})`);
  gr.addColorStop(1, fire ? "rgba(170,20,10,0)" : "rgba(20,40,170,0)");
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
export function boomFx(g, e, now, lowQ) {
  const t = now - e.t0, D = SORA_T.boom;
  if (t < 0 || t > D) return;
  const { SKY, SKY_HI, ICE } = e.fire ? FIRE_PAL : SORA_PAL;
  const n = Math.max(1, e.size | 0), cx = e.x + n / 2, cy = e.y + n / 2, K = 0.8 + n * 0.45, still = lowQ || REDUCED;
  const q = t / D, k = 1 - q;
  g.save(); g.lineCap = "round";
  gEllipse(g, cx, cy, 0.5 * K, 0, 32); g.fillStyle = e.fire ? `rgba(60,12,4,${0.5 * k})` : `rgba(8,22,70,${0.5 * k})`; g.fill();
  const sc0 = P(cx, cy)[2];
  (lowQ ? [0] : [0, 90, 200]).forEach((d0, i) => {
    const r = (t - d0) / 560;
    if (r <= 0 || r >= 1) return;
    g.strokeStyle = `rgba(${i === 1 ? ICE : SKY},${0.95 * (1 - r)})`; g.lineWidth = Math.max(1.5, sc0 * 0.1 * K * (1 - r));
    gEllipse(g, cx, cy, 0.3 * K + easeOut3(r) * (1.4 * K + 0.4), 0.03, 44); g.stroke();
  });
  const B = P(cx, cy, 0.45 * K);
  if (!lowQ && t < 440) {
    const p = t / 440;
    g.globalCompositeOperation = "lighter";
    taper(g, P(cx, cy, 0), P(cx, cy, (1.2 + p * 2.6) * K), 0.6 * K * (1 - p), `rgba(${SKY},${0.75 * (1 - p)})`);
    taper(g, P(cx, cy, 0), P(cx, cy, (1 + p * 2.2) * K), 0.22 * K * (1 - p), `rgba(255,255,255,${0.9 * (1 - p)})`);
    g.globalCompositeOperation = "source-over";
  }
  if (t < 680) {
    const p = t / 680, puff = Math.sin(Math.min(1, p * 1.6) * Math.PI / 2);
    plasma(g, B[0], B[1], B[2] * K * (0.4 + 0.7 * puff) * (1 - 0.25 * p), 1 - p * p, e.fire);
  }
  if (t < 170) { g.globalCompositeOperation = "lighter"; glow(g, B[0], B[1], Math.max(1, B[2] * K * 1.4), ICE, 1 - t / 170); g.globalCompositeOperation = "source-over"; }
  if (!still) {
    const s = t / 1000;
    for (let d = 0; d < 14 + n * 4; d++) {
      const r1 = h01(d * 3 + 1), r2 = h01(d * 5 + 2), th = r1 * Math.PI * 2, sp = (1 + r2 * 1.6) * K, vz = (3 + r2 * 3.5) * K;
      const z = vz * s - 9 * s * s;
      if (z < -0.05) continue;
      const [px, py, ps] = P(cx + Math.cos(th) * sp * s, cy + Math.sin(th) * sp * s, z);
      const spark = d % 3 !== 0;
      g.fillStyle = spark ? `rgba(${d % 2 ? SKY_HI : "255,255,255"},${k})` : `rgba(40,52,78,${k})`;
      g.beginPath(); g.arc(px, py, Math.max(1.2, ps * (spark ? 0.03 : 0.055)), 0, 7); g.fill();
    }
  }
  if (!lowQ && t > 220) { const [sx, sy, ss] = P(cx, cy, (0.6 + q * 1.4) * K); glow(g, sx, sy, Math.max(1, ss * K * (0.4 + q * 0.6)), e.fire ? "120,70,50" : "90,130,190", 0.42 * k); }
  g.restore();
}

