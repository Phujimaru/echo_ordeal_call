// ตัดพื้นเขียว #00FF00 ของภาพเส้นม่วง (เจ้าหญิง Echo — ลายเส้นผู้ใช้) → RGBA ขอบเนียน
//  JPEG เก็บสีครึ่งความละเอียดแต่เก็บความสว่างเต็ม → หาความโปร่งของขอบจากความสว่าง (เขียว 150 → เส้น 91) ไม่ใช่จากสี
const LINE = [126, 58, 163], WHITE = [247, 244, 250];
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const Y_BG = 150, Y_LINE = luma(...LINE), Y_WHITE = luma(...WHITE);
const clamp = (v) => Math.max(0, Math.min(1, v));
// ระยะ (ช่อง) ไปหาจุดที่ตรงเงื่อนไขใกล้สุด ไม่เกิน max
function distance(test, max, w, h) {
  const N = w * h, d = new Uint8Array(N).fill(99);
  let q = [];
  for (let k = 0; k < N; k++) if (test(k)) { d[k] = 0; q.push(k); }
  for (let n = 1; n <= max; n++) {
    const next = [];
    for (const k of q) { const x = k % w; for (const j of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (j >= 0 && j < N && d[j] === 99) { d[j] = n; next.push(j); } }
    q = next;
  }
  return d;
}
// rgb = ภาพดิบ w×h · K = ภาพขยายจากต้นฉบับกี่เท่า (ความกว้างแถบขอบ) · TOP = แถวบนที่ทิ้ง
function matte(a, w, h, K = 1, TOP = 0) {
  const N = w * h, at = (k) => k * 3;
  const ex = new Float32Array(N), Y = new Float32Array(N), out = new Uint8Array(N * 4);
  for (let k = 0; k < N; k++) { const i = at(k); ex[k] = a[i + 1] - Math.max(a[i], a[i + 2]); Y[k] = luma(a[i], a[i + 1], a[i + 2]); }
  const top = (k) => k < TOP * w; // แถวบนสุดของช่อง = เศษของแถวก่อนหน้า
  const dBg = distance((k) => top(k) || ex[k] > 175, 5 * K, w, h), dIn = distance((k) => !top(k) && ex[k] < 45 && Y[k] > 200, 5 * K, w, h);
  for (let k = 0; k < N; k++) {
    const i = at(k), R = a[i], G = a[i + 1], B = a[i + 2];
    let p;
    if (dBg[k] === 0) p = [...LINE, top(k) ? 0 : Math.round(255 * clamp((Y_BG - 14 - Y[k]) / (Y_BG - 14 - Y_LINE)))];
    else if (dBg[k] <= 5 * K && ex[k] > -45) { // แถบขอบที่สีปนเขียว
      if (Y[k] < Y_BG && dBg[k] < dIn[k]) p = [...LINE, Math.round(255 * clamp((Y_BG - 14 - Y[k]) / (Y_BG - 14 - Y_LINE)))]; // เขียว → เส้น
      else if (dBg[k] < dIn[k] && ex[k] > 60) p = [...LINE, 0];
      else { const t = clamp((Y[k] - Y_LINE) / (Y_WHITE - Y_LINE)); p = Y[k] > 205 ? [R, Math.min(G, (R + B) / 2), B, 255] : [...LINE.map((v, j) => v + (WHITE[j] - v) * t), 255]; } // เส้น → ข้างใน
    } else if (R < 150 && G > R - 8 && B < G + 40) p = [...LINE, 255]; // ซอกเล็กที่สีเพี้ยนเป็นเทาเขียว
    else p = [R, ex[k] > -6 ? Math.min(G, (R + B) / 2) : G, B, 255];
    // ผม/ผ้าขาว: กลบจุดรบกวนของ JPEG (ไม่แตะสีผิว — แดงมากกว่าน้ำเงิน)
    if (p[3] === 255 && Y[k] > 214 && p[0] - p[2] < 9 && Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]) < 30) p = [...WHITE.map((v, j) => p[j] + (v - p[j]) * 0.75), 255];
    out.set(p.map(Math.round), k * 4);
  }
  // เศษลอยเล็กๆ ออก
  const seen = new Uint8Array(N);
  for (let k0 = 0; k0 < N; k0++) {
    if (seen[k0] || out[k0 * 4 + 3] < 24) continue;
    const st = [k0], co = []; seen[k0] = 1;
    while (st.length) { const k = st.pop(); co.push(k); for (const j of [k - 1, k + 1, k - w, k + w]) if (j >= 0 && j < N && !seen[j] && out[j * 4 + 3] >= 24) { seen[j] = 1; st.push(j); } }
    if (co.length < 400 * K * K) for (const k of co) out[k * 4 + 3] = 0;
  }
  for (let k = 0; k < N; k++) if (!seen[k]) { const near = [k - 1, k + 1, k - w, k + w].some((j) => j >= 0 && j < N && seen[j]); if (!near) out[k * 4 + 3] = 0; }
  return out;
}
// ตาต้นฉบับของผู้ใช้ = ม่วงเรียบ ไม่มีนัยตา/ประกาย (ผู้ใช้ 2026-12-17) — ภาพที่เจนมามักเติมให้ → ถมม่านตาในกรอบ box ให้เรียบ
//  หาก้อนสีม่านตา (ขนาด min–max px) แล้วถมทุกคอลัมน์จากบนสุดถึงล่างสุดของก้อน · ตาปิด = ไม่มีก้อน = ไม่แตะ · คืนจำนวนตาที่ถม
const IRIS = [186, 163, 240]; // วัดจากภาพต้นแบบ #BAA3F0
function flattenEyes(d, w, h, box, min, max, grow = 3) {
  const x0 = Math.max(0, Math.round(box[0])), y0 = Math.max(0, Math.round(box[1])), x1 = Math.min(w, Math.round(box[2])), y1 = Math.min(h, Math.round(box[3]));
  const is = (k) => { const r = d[k * 4], g = d[k * 4 + 1], b = d[k * 4 + 2]; return d[k * 4 + 3] > 250 && b > 190 && b - r > 34 && b - g > 40 && r > 120 && g > 105 && g < 200; };
  const seen = new Set(); let eyes = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const k0 = y * w + x; if (seen.has(k0) || !is(k0)) continue;
    const st = [k0], co = []; seen.add(k0);
    while (st.length) { const k = st.pop(); co.push(k); for (const j of [k - 1, k + 1, k - w, k + w]) { const X = j % w, Y = (j - X) / w; if (X >= x0 && X < x1 && Y >= y0 && Y < y1 && !seen.has(j) && is(j)) { seen.add(j); st.push(j); } } }
    const xs = co.map((k) => k % w), ys = co.map((k) => Math.floor(k / w)), W = Math.max(...xs) - Math.min(...xs) + 1, H = Math.max(...ys) - Math.min(...ys) + 1;
    if (W < min || H < min * 0.7 || W > max || H > max || co.length < W * H * 0.4) continue;
    eyes++;
    let set = new Set(co);
    const span = () => { const c = new Map(), r = new Map(); for (const k of set) { const X = k % w, Y = (k - X) / w; const a = c.get(X) || [Y, Y], b = r.get(Y) || [X, X]; c.set(X, [Math.min(a[0], Y), Math.max(a[1], Y)]); r.set(Y, [Math.min(b[0], X), Math.max(b[1], X)]); } for (const [X, [a, b]] of c) for (let Y = a; Y <= b; Y++) set.add(Y * w + X); for (const [Y, [a, b]] of r) for (let X = a; X <= b; X++) set.add(Y * w + X); };
    span(); span();
    const line = (k) => 0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2] < 138, pale = (k) => d[k * 4] > 214 && d[k * 4 + 1] > 205; // เส้นขอบตา / ตาขาว
    for (let n = 0; n < grow; n++) { const add = []; for (const k of set) for (const j of [k - 1, k + 1, k - w, k + w]) if (!set.has(j) && !line(j) && !pale(j)) add.push(j); for (const j of add) set.add(j); }
    for (const k of set) { const inner = [k - 1, k + 1, k - w, k + w].every((j) => set.has(j)); for (let j = 0; j < 3; j++) d[k * 4 + j] = inner ? IRIS[j] : (IRIS[j] + d[k * 4 + j]) / 2; }
  }
  return eyes;
}
module.exports = { matte, flattenEyes };
