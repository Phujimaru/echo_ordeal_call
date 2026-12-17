// ตัด sprite เจ้าหญิง Echo ผู้บรรยาย จากแผ่นพื้นเขียว (.claude/plans/echo-narrator-src/2..4.jpg · 2000×1500 · 3 ท่า × 4 เฟรม)
//  → client/src/assets/narrator/<ท่า>.webp (ผังไฟล์ดู client/src/narrator/poses.js) · ต้องมี ffmpeg · รัน: node scripts/cut-echo-narrator.js
//  ทำงานที่ความละเอียด 2 เท่า: ไฟล์ JPEG เก็บสีครึ่งความละเอียด (ขอบเขียวเป็นขั้นๆ) แต่เก็บความสว่างเต็ม → หาความโปร่งของขอบจากความสว่าง
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const SRC = path.join(__dirname, "../.claude/plans/echo-narrator-src"), OUT = path.join(__dirname, "../client/src/assets/narrator");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "echo-"));
const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
const K = 2, W = 2000 * K, H = 1500 * K, C = 500 * K;
const names = { 2: ["sleepy", "point", "comfort"], 3: ["talk", "happy", "surprise"], 4: ["wave", "excited", "proud"] };
const geo = { 2: { e: [237, 148], m: [238, 190] }, 3: { e: [237, 140], m: [238, 180] }, 4: { e: [247, 133], m: [249, 170] } }; // กลางตา / กลางปาก ในช่อง 500
const X0 = 70 * K, BW = 404 * K, EW = 124 * K, EH = 60 * K, MW = 84 * K, MH = 52 * K, FULL_H = C + EH;
const LINE = [126, 58, 163], WHITE = [247, 244, 250];
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const Y_BG = 150, Y_LINE = luma(...LINE), Y_WHITE = luma(...WHITE);
const clamp = (v) => Math.max(0, Math.min(1, v));
// ระยะ (ช่อง) ไปหาจุดที่ตรงเงื่อนไขใกล้สุด ไม่เกิน max
function distance(test, max) {
  const d = new Uint8Array(C * C).fill(99);
  let q = [];
  for (let k = 0; k < C * C; k++) if (test(k)) { d[k] = 0; q.push(k); }
  for (let n = 1; n <= max; n++) {
    const next = [];
    for (const k of q) { const x = k % C; for (const j of [x > 0 ? k - 1 : -1, x < C - 1 ? k + 1 : -1, k - C, k + C]) if (j >= 0 && j < C * C && d[j] === 99) { d[j] = n; next.push(j); } }
    q = next;
  }
  return d;
}
function cell(a, r, c) {
  const N = C * C, at = (k) => (((r * C + Math.floor(k / C)) * W) + c * C + (k % C)) * 3;
  const ex = new Float32Array(N), Y = new Float32Array(N), out = new Uint8Array(N * 4), TOP = 6 * K;
  for (let k = 0; k < N; k++) { const i = at(k); ex[k] = a[i + 1] - Math.max(a[i], a[i + 2]); Y[k] = luma(a[i], a[i + 1], a[i + 2]); }
  const top = (k) => k < TOP * C; // แถวบนสุดของช่อง = เศษของแถวก่อนหน้า
  const dBg = distance((k) => top(k) || ex[k] > 175, 5 * K), dIn = distance((k) => !top(k) && ex[k] < 45 && Y[k] > 200, 5 * K);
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
    while (st.length) { const k = st.pop(); co.push(k); for (const j of [k - 1, k + 1, k - C, k + C]) if (j >= 0 && j < N && !seen[j] && out[j * 4 + 3] >= 24) { seen[j] = 1; st.push(j); } }
    if (co.length < 400 * K * K) for (const k of co) out[k * 4 + 3] = 0;
  }
  for (let k = 0; k < N; k++) if (!seen[k]) { const near = [k - 1, k + 1, k - C, k + C].some((j) => j >= 0 && j < N && seen[j]); if (!near) out[k * 4 + 3] = 0; }
  return out;
}
fs.mkdirSync(OUT, { recursive: true });
for (const n of [2, 3, 4]) {
  ff("-i", `${SRC}/${n}.jpg`, "-vf", `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp`, "-f", "rawvideo", "-pix_fmt", "rgb24", `${TMP}/s.rgb`);
  const a = fs.readFileSync(`${TMP}/s.rgb`);
  for (let r = 0; r < 3; r++) {
    const cells = [0, 1, 2, 3].map((c) => cell(a, r, c)), o = Buffer.alloc(BW * FULL_H * 4);
    const px = (c, x, y) => { const k = (y * C + x) * 4; return [...cells[c].subarray(k, k + 4)]; };
    const put = (x, y, p) => o.set(p, (y * BW + x) * 4);
    for (let y = 0; y < C; y++) for (let x = 0; x < BW; x++) put(x, y, px(0, x + X0, y));
    const patch = (c, [cx, cy], w, h, dx) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = px(c, cx * K - w / 2 + x, cy * K - h / 2 + y);
        p[3] = Math.round(p[3] * Math.min(1, (Math.min(x, y, w - 1 - x, h - 1 - y) + 0.5) / (6 * K))); // ขอบแผ่นแปะกลืนกับภาพเต็ม
        put(dx + x, C + y, p);
      }
    };
    patch(1, geo[n].m, MW, MH, 0); patch(2, geo[n].m, MW, MH, MW); patch(3, geo[n].e, EW, EH, MW * 2);
    fs.writeFileSync(`${TMP}/o.rgba`, o);
    ff("-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${BW}x${FULL_H}`, "-i", `${TMP}/o.rgba`, "-c:v", "libwebp", "-quality", "84", "-compression_level", "6", `${OUT}/${names[n][r]}.webp`);
  }
}
fs.rmSync(TMP, { recursive: true, force: true });
