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
const { matte, flattenEyes } = require("./greenMatte");
// ช่อง (แถว r, คอลัมน์ c) ของแผ่น → RGBA
function cell(a, r, c) {
  const rgb = Buffer.alloc(C * C * 3);
  for (let y = 0; y < C; y++) a.copy(rgb, y * C * 3, ((r * C + y) * W + c * C) * 3, ((r * C + y) * W + (c + 1) * C) * 3);
  return matte(rgb, C, C, K, 6 * K); // 6 แถวบนสุดของช่อง = เศษของแถวก่อนหน้า
}
fs.mkdirSync(OUT, { recursive: true });
for (const n of [2, 3, 4]) {
  ff("-i", `${SRC}/${n}.jpg`, "-vf", `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp`, "-f", "rawvideo", "-pix_fmt", "rgb24", `${TMP}/s.rgb`);
  const a = fs.readFileSync(`${TMP}/s.rgb`);
  for (let r = 0; r < 3; r++) {
    const cells = [0, 1, 2, 3].map((c) => { const d = cell(a, r, c), [ex, ey] = geo[n].e; flattenEyes(d, C, C, [(ex - 66) * K, (ey - 32) * K, (ex + 66) * K, (ey + 32) * K], 12 * K, 46 * K); return d; }), o = Buffer.alloc(BW * FULL_H * 4);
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
