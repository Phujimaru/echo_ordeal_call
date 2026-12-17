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
module.exports = { matte };
