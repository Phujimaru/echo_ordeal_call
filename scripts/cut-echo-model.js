// ตัดภาพเต็มตัวเจ้าหญิง Echo (.claude/plans/echo-model/0-echo-master.jpg) → client/public/characters/echo/model_idle.webp + model_idle_shadow.webp (โคลน)
//  โฟลเดอร์สื่อไม่อยู่ใน git: ECHO_PUBLIC_DIR ชี้โฟลเดอร์จริงได้ (ค่าเริ่ม client/public) · ต้องมี ffmpeg · พิมพ์จุดเท้า/กรอบไว้ใส่ใน characters/echo.js MODEL
const fs = require("fs"), os = require("os"), path = require("path"), { execFileSync } = require("child_process");
const { matte } = require("./greenMatte");
const SRC = path.join(__dirname, "../.claude/plans/echo-model/0-echo-master.jpg");
const OUT = path.join(process.env.ECHO_PUBLIC_DIR || path.join(__dirname, "../client/public"), "characters/echo");
const W = 1333, H = 2000, OUT_H = 1100, PAD = 6;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "echo-")), ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
ff("-i", SRC, "-f", "rawvideo", "-pix_fmt", "rgb24", `${TMP}/s.rgb`);
const px = matte(fs.readFileSync(`${TMP}/s.rgb`), W, H, 1.6);
let x0 = W, x1 = 0, y0 = H, y1 = 0, fx = 0, fn = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
for (let y = y1 - 90; y <= y1; y++) for (let x = x0; x <= x1; x++) if (px[(y * W + x) * 4 + 3] > 128) { fx += x; fn++; }
x0 -= PAD; y0 -= PAD; x1 += PAD; y1 += PAD;
const w = x1 - x0 + 1, h = y1 - y0 + 1, save = (f, name) => {
  const o = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = ((y + y0) * W + x + x0) * 4; o.set(f([px[k], px[k + 1], px[k + 2]]), (y * w + x) * 4); o[(y * w + x) * 4 + 3] = px[k + 3]; }
  fs.writeFileSync(`${TMP}/o.rgba`, o);
  ff("-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-i", `${TMP}/o.rgba`, "-vf", `scale=-2:${OUT_H}:flags=area`, "-c:v", "libwebp", "-quality", "90", "-compression_level", "6", path.join(OUT, name));
};
save((c) => c, "model_idle.webp");
save((c) => [c[0] * 0.49, c[1] * 0.36, c[2] * 0.72].map(Math.round), "model_idle_shadow.webp"); // โทนเดียวกับ echo_cover_shadow
console.log({ box: [w, h], anchorX: +((fx / fn - x0) / w).toFixed(3), feetY: +((y1 - PAD - 24 - y0) / h).toFixed(3) });
fs.rmSync(TMP, { recursive: true, force: true });
