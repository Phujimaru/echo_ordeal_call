// เจ้าหญิง Echo ตัวเต็มบนกระดาน (ลายเส้นผู้ใช้) — ตัดพื้นเขียวออกอย่างเดียว → client/public/characters/echo/model_*.webp
//  ห้ามแก้ภาพ: กิ๊บ/ตา/เส้น ใช้ตามแผ่นของผู้ใช้ทุกจุด (ผู้ใช้ 2026-12-17: "ใช้แบบเดิม แบบไม่แก้ไขภาพ — ไปแก้แล้วกิ๊ฟพัง")
//  ต้นฉบับ .claude/plans/echo-model/ (แผ่น 2000×1500 · 4×2 ช่อง): sheet1 ยืน/กะพริบตา/เดิน (หันซ้าย) · sheet2 โจมตี/โดนตี/หลบ (หันขวา) · sheet3 ไดอารี่/ล้ม (หันซ้าย · ช่องท่าชนะไม่ได้ใช้ — ผู้ใช้ให้เอาออกจากหน้าจอชนะ)
//  ทุกไฟล์มี 2 แถว: บน = หันซ้าย · ล่าง = หันขวา (กลับภาพทั้งตัวตรงๆ) — board/standeeFx เลือกแถวตามทิศ
//  รัน: ECHO_PUBLIC_DIR=<โฟลเดอร์สื่อจริง> node scripts/cut-echo-model.js · ต้องมี ffmpeg · พิมพ์ค่าไปใส่ characters/echo.js MODEL
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const { matte } = require("./greenMatte");
const SRC = path.join(__dirname, "../.claude/plans/echo-model");
const OUT = path.join(process.env.ECHO_PUBLIC_DIR || path.join(__dirname, "../client/public"), "characters/echo");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "echo-")), ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
const img = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
const flip = (a) => { const o = img(a.w, a.h); for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 4; o.d.set(a.d.subarray(i, i + 4), (y * a.w + a.w - 1 - x) * 4); } return o; };
const alphaAt = (a, x, y) => (x < 0 || y < 0 || x >= a.w || y >= a.h ? 0 : a.d[(y * a.w + x) * 4 + 3]);
function bounds(a) { let x0 = a.w, x1 = -1, y0 = a.h, y1 = -1; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (alphaAt(a, x, y) > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; }
// วางภาพ p ให้จุด (ax, ay) ตรงกับ (x, y) ของแผ่นปลายทาง · ย่อ s (เฉลี่ยพื้นที่ เส้นไม่ขาด)
function paste(a, p, ax, ay, x, y, s) {
  for (let Y = Math.floor(y - ay * s); Y <= y + (p.h - ay) * s; Y++) for (let X = Math.floor(x - ax * s); X <= x + (p.w - ax) * s; X++) {
    if (X < 0 || Y < 0 || X >= a.w || Y >= a.h) continue;
    const u0 = (X - x) / s + ax, v0 = (Y - y) / s + ay, n = Math.max(1, Math.ceil(1 / s) + 1); let c = [0, 0, 0, 0], k = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = Math.floor(u0 + (i + 0.5) / n / s), v = Math.floor(v0 + (j + 0.5) / n / s); k++; if (u < 0 || v < 0 || u >= p.w || v >= p.h) continue; const q = (v * p.w + u) * 4, A = p.d[q + 3]; c[0] += p.d[q] * A; c[1] += p.d[q + 1] * A; c[2] += p.d[q + 2] * A; c[3] += A; }
    if (!c[3]) continue;
    const o = (Y * a.w + X) * 4; for (let j = 0; j < 3; j++) a.d[o + j] = c[j] / c[3];
    a.d[o + 3] = c[3] / k;
  }
}

// ---------- ช่องในแผ่น → { left, right } ----------
const K = 2, CW = 500 * K, CH = 750 * K;
function sheet(n, facesRight = false) {
  ff("-i", `${SRC}/sheet${n}.jpg`, "-vf", `scale=${2000 * K}:${1500 * K}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp`, "-f", "rawvideo", "-pix_fmt", "rgb24", `${TMP}/s.rgb`);
  const all = fs.readFileSync(`${TMP}/s.rgb`), W = 2000 * K;
  return (r, c) => {
    const rgb = Buffer.alloc(CW * CH * 3); for (let y = 0; y < CH; y++) all.copy(rgb, y * CW * 3, ((r * CH + y) * W + c * CW) * 3, ((r * CH + y) * W + (c + 1) * CW) * 3);
    const a = { w: CW, h: CH, d: Uint8ClampedArray.from(matte(rgb, CW, CH, K)) };
    return facesRight ? { left: flip(a), right: a } : { left: a, right: flip(a) };
  };
}

// ---------- จัดเฟรมลงแผ่น 2 แถว: จุดเท้าตรงกันทุกเฟรม · สเกลเดียวกันทุกท่า (ตัวยืนสูง 820 px — ในแผ่นผู้ใช้สูงจริง 689 · ใหญ่กว่านี้ = เปลืองหน่วยความจำ ไม่คมขึ้น) ----------
const KS = 820 / (689 * K);
const footX = (a) => { const b = bounds(a), from = Math.round(b.y1 - (b.y1 - b.y0) * 0.05); let s = 0, n = 0; for (let y = from; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (alphaAt(a, x, y) > 128) { s += x; n++; } return { x: s / n, y: b.y1 }; };
function strip(name, frames, tint = null) {
  const info = frames.flatMap((f) => [f.left, f.right]).map((a) => ({ a, f: footX(a), b: bounds(a) }));
  const L = Math.ceil(Math.max(...info.map((i) => i.f.x - i.b.x0)) * KS) + 6, R = Math.ceil(Math.max(...info.map((i) => i.b.x1 - i.f.x)) * KS) + 6, T = Math.ceil(Math.max(...info.map((i) => i.f.y - i.b.y0)) * KS) + 6;
  const half = Math.max(L, R), fw = half * 2, fh = T + 10, n = frames.length, out = img(fw * n, fh * 2);
  info.forEach((i, j) => paste(out, i.a, i.f.x, i.f.y, Math.floor(j / 2) * fw + half, (j % 2) * fh + T, KS));
  if (tint) for (let p = 0; p < out.d.length; p += 4) for (let c = 0; c < 3; c++) out.d[p + c] *= tint[c];
  fs.writeFileSync(`${TMP}/o.rgba`, Buffer.from(out.d.buffer));
  ff("-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${out.w}x${out.h}`, "-i", `${TMP}/o.rgba`, "-c:v", "libwebp", "-quality", "88", "-compression_level", "6", path.join(OUT, name));
  console.log(name, { frames: n, fw, fh, feet: +(T / fh).toFixed(3) });
}
const s1 = sheet(1), s2 = sheet(2, true), s3 = sheet(3), four = (s, r) => [0, 1, 2, 3].map((c) => s(r, c));
const react = four(s2, 1);
const STRIPS = { idle: four(s1, 0), walk: four(s1, 1), atk: four(s2, 0), hit: react.slice(0, 2), dodge: react.slice(2), cast: four(s3, 0), down: [s3(1, 0), s3(1, 1)] };
for (const [sfx, tint] of [["", null], ["_shadow", [0.49, 0.36, 0.72]]]) // โคลน = โทนเดียวกับ echo_cover_shadow
  for (const [k, f] of Object.entries(STRIPS)) strip(`model_${k}${sfx}.webp`, f, tint);
fs.rmSync(TMP, { recursive: true, force: true });
