// เจ้าหญิง Echo ตัวเต็มบนกระดาน (ลายเส้นผู้ใช้) — ตัดพื้นเขียว + แก้ของติดผม → client/public/characters/echo/model_*.webp
//  ต้นฉบับ .claude/plans/echo-model/: 0-echo-master (มงกุฎ/เปีย/ตา) · sheet1 (ยืน + กะพริบตา · เดิน) · sheet2 (โจมตี 4 · โดนตี 2 · หลบ 2 — ทั้งแผ่นหันขวา กลับด้านก่อนใช้)
//  ภาพที่เจนมามีกิ๊บเป็นดาว → เปลี่ยนเป็นมงกุฎจากภาพต้นแบบ · มงกุฎ+เปียต้องอยู่ข้างเดิมของหัวเสมอ (ผู้ใช้ 2026-12-17)
//  → ทุกไฟล์มี 2 แถว: บน = หันซ้าย · ล่าง = หันขวา (ตัวกลับด้าน แต่ย้ายมงกุฎ+เปียกลับข้างเดิม) — board/standeeFx ใช้แถวล่างแทนการกลับภาพ
//  รัน: ECHO_PUBLIC_DIR=<โฟลเดอร์สื่อจริง> node scripts/cut-echo-model.js [--check=<ไฟล์ png>] · ต้องมี ffmpeg · พิมพ์ค่าไปใส่ characters/echo.js MODEL
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const { matte, flattenEyes } = require("./greenMatte");
const SRC = path.join(__dirname, "../.claude/plans/echo-model");
const OUT = path.join(process.env.ECHO_PUBLIC_DIR || path.join(__dirname, "../client/public"), "characters/echo");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "echo-")), ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
const WHITE = [247, 244, 250];
const img = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
const load = (file, vf, w, h, K) => { ff("-i", `${SRC}/${file}`, ...(vf ? ["-vf", vf] : []), "-f", "rawvideo", "-pix_fmt", "rgb24", `${TMP}/s.rgb`); const rgb = fs.readFileSync(`${TMP}/s.rgb`); return { rgb, w, h, K }; };
const flip = (a) => { const o = img(a.w, a.h); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4; o.d.set(a.d.subarray(i, i + 4), (y * a.w + a.w - 1 - x) * 4); } return o; };
const alphaAt = (a, x, y) => (x < 0 || y < 0 || x >= a.w || y >= a.h ? 0 : a.d[(y * a.w + x) * 4 + 3]);
function bounds(a, yFrom = 0, yTo = a.h) { let x0 = a.w, x1 = -1, y0 = a.h, y1 = -1; for (let y = yFrom; y < yTo; y++) for (let x = 0; x < a.w; x++) if (alphaAt(a, x, y) > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; }
// วางแผ่นเล็ก p (มีความโปร่ง) ให้จุด (ax, ay) ของแผ่นตรงกับ (x, y) ของภาพ · ย่อขยาย s
function paste(a, p, ax, ay, x, y, s) {
  for (let Y = Math.floor(y - ay * s); Y <= y + (p.h - ay) * s; Y++) for (let X = Math.floor(x - ax * s); X <= x + (p.w - ax) * s; X++) {
    if (X < 0 || Y < 0 || X >= a.w || Y >= a.h) continue;
    // เฉลี่ยพื้นที่ (ย่อภาพแล้วเส้นไม่ขาด)
    const u0 = (X - x) / s + ax, v0 = (Y - y) / s + ay, n = Math.max(1, Math.ceil(1 / s) + 1); let c = [0, 0, 0, 0], k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = Math.floor(u0 + (i + 0.5) / n / s), v = Math.floor(v0 + (j + 0.5) / n / s); k++; if (u < 0 || v < 0 || u >= p.w || v >= p.h) continue; const q = (v * p.w + u) * 4, A = p.d[q + 3]; c[0] += p.d[q] * A; c[1] += p.d[q + 1] * A; c[2] += p.d[q + 2] * A; c[3] += A; }
    if (!c[3]) continue;
    const A = c[3] / k / 255, o = (Y * a.w + X) * 4, B = a.d[o + 3] / 255, R = A + B * (1 - A);
    for (let j = 0; j < 3; j++) a.d[o + j] = ((c[j] / c[3]) * A + a.d[o + j] * B * (1 - A)) / R;
    a.d[o + 3] = R * 255;
  }
}
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const cutPoly = (a, P) => { const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]), x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys)), o = img(Math.ceil(Math.max(...xs)) - x0 + 1, Math.ceil(Math.max(...ys)) - y0 + 1); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { const i = ((y + y0) * a.w + x + x0) * 4; if (inPoly(x + x0 + 0.5, y + y0 + 0.5, P)) o.d.set(a.d.subarray(i, i + 4), (y * o.w + x) * 4); } return { ...o, x0, y0 }; };
// ระบายผมขาวทับในวง (เว้นเส้นขอบตัว: จุดที่ใกล้พื้นโปร่งคงไว้)
function whiten(a, cx, cy, r, keep) {
  const orig = Uint8ClampedArray.from(a.d), al = (x, y) => (x < 0 || y < 0 || x >= a.w || y >= a.h ? 0 : orig[(y * a.w + x) * 4 + 3]);
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    if (Math.hypot(x - cx, y - cy) > r || al(x, y) < 250) continue;
    let edge = false; for (let d = 1; d <= keep && !edge; d++) edge = al(x - d, y) < 200 || al(x + d, y) < 200 || al(x, y - d) < 200 || al(x, y + d) < 200;
    if (!edge) a.d.set(WHITE, (y * a.w + x) * 4);
  }
}

// ---------- ภาพต้นแบบ ----------
const M = load("0-echo-master.jpg", null, 1333, 2000), master = { w: 1333, h: 2000, d: Uint8ClampedArray.from(matte(M.rgb, 1333, 2000, 1.6)) };
const crop5 = (P) => P.map(([x, y]) => [670 + x / 5, 170 + y / 5]);
const CROWN = cutPoly(master, crop5([[100, 244], [158, 244], [166, 272], [200, 290], [230, 194], [198, 182], [218, 120], [288, 146], [274, 184], [350, 236], [364, 202], [356, 174], [384, 150], [426, 190], [410, 216], [408, 300], [416, 300], [426, 338], [210, 422], [192, 382], [142, 302], [100, 302]]));
const CC = [722, 228]; // กลางมงกุฎในภาพต้นแบบ
const BRAID = cutPoly(master, [[752, 214], [775, 212], [800, 240], [824, 270], [822, 308], [800, 306], [768, 284], [756, 250]]); // เปียข้างหัว (เลยขอบหัวออกไปนิดหนึ่ง)

// ---------- เฟรมจากแผ่น (หันซ้าย · มงกุฎอยู่ขวาของภาพ) ----------
const K = 2, CW = 500 * K, CH = 750 * K, S = 0.375 * K; // S = ขนาดตัวในแผ่นเทียบภาพต้นแบบ
function sheet(n) { return load(`sheet${n}.jpg`, `scale=${2000 * K}:${1500 * K}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp`, 2000 * K, 1500 * K); }
function frame(sh, r, c, mirrored, star) {
  const rgb = Buffer.alloc(CW * CH * 3); for (let y = 0; y < CH; y++) sh.rgb.copy(rgb, y * CW * 3, ((r * CH + y) * sh.w + c * CW) * 3, ((r * CH + y) * sh.w + (c + 1) * CW) * 3);
  let a = { w: CW, h: CH, d: Uint8ClampedArray.from(matte(rgb, CW, CH, K)) }, sx = (star[0] - c * 500) * K, sy = (star[1] - r * 750) * K;
  if (mirrored) { a = flip(a); sx = CW - 1 - sx; }
  flattenEyes(a.d, CW, CH, [sx - 82 * K, sy + 18 * K, sx + 8 * K, sy + 74 * K], 9 * K, 30 * K);
  whiten(a, sx, sy, 15 * K, 2);
  return pair(a, sx, sy, S);
}
// → { left, right }: ใส่มงกุฎ + ทำภาพหันขวาโดยมงกุฎ/เปียไม่ย้ายข้าง · cx,cy = กลางมงกุฎ · s = ขนาดเทียบภาพต้นแบบ
function pair(a, cx, cy, s, hasCrown = false) {
  const base = { w: a.w, h: a.h, d: Uint8ClampedArray.from(a.d) };
  if (!hasCrown) paste(a, CROWN, CC[0] - CROWN.x0, CC[1] - CROWN.y0, cx, cy, s * 1.16);
  const right = flip(base), fx = a.w - 1 - cx;
  if (hasCrown) whiten(right, fx, cy, 44 * s, Math.round(5 * s));
  const bx = (770 - CC[0]) * s, by = (262 - CC[1]) * s;
  whiten(right, fx - bx - 6 * s, cy + by, 46 * s, Math.max(3, Math.round(5 * s))); // เปียเดิม (ตอนนี้อยู่ผิดข้าง)
  // แกนกลางหัวที่ระดับมงกุฎ → ตำแหน่งกระจกของมงกุฎ
  const edge = (Y) => { let l = right.w, r = 0; for (let x = Math.max(0, Math.round(fx - 150 * s)); x < Math.min(right.w, fx + 330 * s); x++) if (alphaAt(right, x, Math.round(Y)) > 128) { l = Math.min(l, x); r = Math.max(r, x); } return [l, r]; };
  const [xl, xr] = edge(cy - 6 * s), tx = xr - (fx - xl) * 0.6;
  paste(right, BRAID, 770 - BRAID.x0, 262 - BRAID.y0, edge(cy + by)[1] - 26 * s, cy + by + 4 * s, s);
  paste(right, CROWN, CC[0] - CROWN.x0, CC[1] - CROWN.y0, tx, cy, s * (hasCrown ? 1 : 1.16));
  return { left: a, right };
}

// ---------- จัดเฟรมลงแผ่น 2 แถว ----------
// ความสูงตัวเท่ากันทุกท่า: ท่ายืน 1092 px · จุดเท้าอยู่ตำแหน่งเดียวกันทุกเฟรม
const BODY = 1092;
const footX = (a) => { const b = bounds(a), from = Math.round(b.y1 - (b.y1 - b.y0) * 0.05); let s = 0, n = 0; for (let y = from; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (alphaAt(a, x, y) > 128) { s += x; n++; } return { x: s / n, y: b.y1 }; };
function strip(name, frames, k, tint = null) {
  const all = frames.flatMap((f) => [f.left, f.right]), info = all.map((a) => ({ a, f: footX(a), b: bounds(a) }));
  const L = Math.ceil(Math.max(...info.map((i) => i.f.x - i.b.x0)) * k) + 6, R = Math.ceil(Math.max(...info.map((i) => i.b.x1 - i.f.x)) * k) + 6, T = Math.ceil(Math.max(...info.map((i) => i.f.y - i.b.y0)) * k) + 6;
  const half = Math.max(L, R), fw = half * 2, fh = T + 10, n = frames.length, out = img(fw * n, fh * 2);
  info.forEach((i, j) => paste(out, i.a, i.f.x, i.f.y, Math.floor(j / 2) * fw + half, (j % 2) * fh + T, k));
  if (tint) for (let p = 0; p < out.d.length; p += 4) for (let c = 0; c < 3; c++) out.d[p + c] *= tint[c];
  fs.writeFileSync(`${TMP}/o.rgba`, Buffer.from(out.d.buffer));
  ff("-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${out.w}x${out.h}`, "-i", `${TMP}/o.rgba`, "-c:v", "libwebp", "-quality", "88", "-compression_level", "6", path.join(OUT, name));
  console.log(name, { frames: n, fw, fh, feet: +(T / fh).toFixed(3) });
}
// แผ่น 01 ฉบับหันซ้ายทางเดียว (ผู้ใช้อนุมัติ 2026-12-17): ยืน = ช่อง 1 · กะพริบตา = ช่อง 4 (หายใจใช้โค้ด ลื่นกว่าสลับช่อง 2–3) · เดิน = แถวล่าง
const s1 = sheet(1), idle = [[0, 273, 85], [3, 1777, 86]].map(([c, x, y]) => frame(s1, 0, c, false, [x, y]));
const walk = [[273, 847], [774, 843], [1272, 847], [1776, 841]].map((p, c) => frame(s1, 1, c, false, p));
const s2 = sheet(2), atk = [[228, 89], [732, 91], [1265, 117], [1727, 88]].map((p, c) => frame(s2, 0, c, true, p));
const low = [[196, 864], [749, 860], [1234, 848], [1727, 838]].map((p, c) => frame(s2, 1, c, true, p));
const kS = BODY / (689 * K), SHADOW = [0.49, 0.36, 0.72];
for (const [sfx, tint] of [["", null], ["_shadow", SHADOW]]) { // โคลน = โทนเดียวกับ echo_cover_shadow
  strip(`model_idle${sfx}.webp`, idle, kS, tint); strip(`model_walk${sfx}.webp`, walk, kS, tint); strip(`model_atk${sfx}.webp`, atk, kS, tint);
  strip(`model_hit${sfx}.webp`, low.slice(0, 2), kS, tint); strip(`model_dodge${sfx}.webp`, low.slice(2), kS, tint);
}
fs.rmSync(TMP, { recursive: true, force: true });
