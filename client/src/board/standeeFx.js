// ============================================================
//  ภาพตัวเต็มยืนบนกระดานแทนหมาก (เดิมของเฟรดดี้ ฟาซแบร์ — ถอดออก 2026-12-08 · ฟ็อกซี่ใช้ต่อ)
//  ไม่ใช่หมากหกเหลี่ยม — ภาพตัวเต็มตัดพื้นหลังยืนบนช่อง (ผู้ใช้สั่ง 2026-11-11)
//  u.standee = url ภาพ · หันตามทางเดิน · เดิน = โยกเล็กน้อย · คืนกรอบบนจอให้ drawUnit วางหลอดพลัง/กล่องคลิก
// ============================================================
import { standeeSwing } from "./muimiFx";
import { P, gEllipse } from "./boardGeo";

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const STANDEE_H = 1.55; // ความสูงภาพ (หน่วยช่อง)

const imgs = {};
function standeeImg(url) {
  if (!url) return null;
  if (!imgs[url] && typeof Image === "function") { const img = new Image(); img.decoding = "async"; img.src = url; imgs[url] = img; }
  const img = imgs[url];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}
export const preloadStandee = (url) => { standeeImg(url); };

const track = new Map();
function faceOf(u, wx, wy, now) {
  let tr = track.get(u.id);
  const [sx] = P(wx, wy);
  if (!tr) { if (track.size > 24) track.clear(); tr = { sx, face: 1, moveT: -1e9, frame: now }; track.set(u.id, tr); }
  if (tr.frame !== now) {
    if (Math.abs(sx - tr.sx) > 0.3) { tr.face = sx > tr.sx ? 1 : -1; tr.moveT = now; }
    tr.sx = sx; tr.frame = now;
  }
  return tr;
}
export const hasStandee = (u) => !!(u && u.standee);
// วาดภาพแทนหมาก → { cx, top, bottom, left, right } (ยังโหลดไม่เสร็จ = undefined → drawUnit วาดหกเหลี่ยมแทนชั่วคราว)
// ภาพท่าทาง (u.standeeAnim — Bamboo-hatted Kim): โดนตี > ตี (ตัวเลื่อนจากช่อง) > เดิน/พุ่ง > ยืน (แผ่นเฟรม)
function animPose(u, now, moving) {
  const a = u.standeeAnim, ps = a && a.poses;
  if (!ps) return null;
  if (u.hitT && now >= u.hitT && now - u.hitT < 450 && ps.hit) return ps.hit;
  if (Math.hypot(u.ox || 0, u.oy || 0) > 0.08 && ps.atk) return ps.atk;
  if ((moving || u.dash) && ps.move) return ps.move; // ภาพเคลื่อนที่ (ไฟล์ "เคลื่อนที่_Sprite" ของผู้ใช้) ทั้งเดินและท่าพุ่ง · สเกลพิกเซลเท่าภาพยืน
  return null;
}
// จุดยึดเท้าตามแนวนอนของภาพยืน (สัดส่วนความกว้างภาพ · ปกติ 0.5 = กลางภาพ) — ภาพที่ตัวไม่อยู่กลาง (ปืนยาวยื่นออกข้าง)
//  ไจกะ: ตัว+โลงศพอยู่ซ้ายของภาพ ลำกล้องยาวไปทางขวา (ผู้ใช้สั่ง 2026-12-03 ให้ตัวตรงฐาน)
const STANDEE_ANCHOR = { "/characters/chaika/chaika_model.webp": 0.27, "/characters/muimi/muimi.webp": 0.71, "/characters/muimi/muimi_model_ub.webp": 0.34, "/characters/kyoichiro_yozakura/kyoichiro_model.webp": 0.63 }; // เคียวอิจิโร่: ท่าเอนตัว เท้าอยู่ราว 63% ของภาพ (ลวดวงรอบตัวทำภาพกว้าง — ผู้ใช้สั่ง 2026-12-09 ให้ตรงฐาน) // มุยมิ: ตัวอยู่เยื้อง (ดาบยื่นออกข้าง)
// ขนาดภาพยืนเฉพาะตัว (คูณความสูง) — ตัวละครตัวสูง
const STANDEE_SIZE = { "/characters/kyoichiro_yozakura/kyoichiro_model.webp": 1.25 }; // เคียวอิจิโร่: ผู้ชายตัวสูง (ผู้ใช้สั่ง 2026-12-09 ให้ใหญ่ขึ้น)
export function drawStandee(g, u, now, wx, wy, liftZ = 0) {
  const tr = faceOf(u, wx, wy, now), moving = now - tr.moveT < 160;
  const pose = animPose(u, now, moving);
  const img = standeeImg(pose || u.standee);
  if (!img) return undefined;
  const frames = !pose && u.standeeAnim && u.standeeAnim.frames > 1 ? u.standeeAnim.frames : 1;
  const fw = img.naturalWidth / frames, fi = frames > 1 ? Math.floor(now / (1000 / Math.max(1, u.standeeAnim.fps || 10))) % frames : 0;
  const [bx, by, s] = P(wx, wy, Math.max(0, liftZ));
  // standeeAnim: ภาพท่าทางใช้สเกลพิกเซลเดียวกับภาพยืน (ภาพพุ่ง 180×87 ไม่ถูกยืดเป็นสูงเต็มตัว) · scale = ย่อทั้งตัว
  const ref = u.standeeAnim && pose ? standeeImg(u.standee) : null;
  const k = (u.k || 1) * ((!pose && STANDEE_SIZE[u.standee]) || 1) * (u.standeeAnim && u.standeeAnim.scale > 0 ? u.standeeAnim.scale : 1) * (ref && ref.naturalHeight ? img.naturalHeight / ref.naturalHeight : 1);
  const H = s * STANDEE_H * k, W = (H * fw) / img.naturalHeight;
  const sway = REDUCED || !moving || u.standeeAnim ? 0 : Math.sin(now / 90) * 0.05;
  g.save();
  if (liftZ <= 0.05) { gEllipse(g, wx + 0.03, wy + 0.05, 0.38, 0, 28, 0.32); g.fillStyle = "rgba(0,0,0,.32)"; g.fill(); }
  const foot = by + s * 0.12;
  g.translate(bx, foot); g.rotate(sway); g.scale(tr.face > 0 ? 1 : -1, 1);
  // ท่าทางระหว่างฟัน (มุยมิ — muimiFx.standeeSwing): เอน/เหวี่ยง/หมุนรอบจุดยืน ในแกนของทิศที่หัน
  const sw = standeeSwing(u.id, now);
  if (sw && !REDUCED) { g.translate(sw.dx * s, -sw.hop * s); g.rotate(sw.rot); g.scale(sw.sx, 1); }
  if (u.isActor) { g.shadowColor = "rgba(255,255,255,.55)"; g.shadowBlur = 14; }
  const ax = (!pose && STANDEE_ANCHOR[u.standee]) || 0.5;
  if (frames > 1) g.drawImage(img, fi * fw, 0, fw, img.naturalHeight, -W * ax, -H, W, H);
  else g.drawImage(img, -W * ax, -H, W, H);
  g.restore();
  const l = tr.face > 0 ? bx - W * ax : bx - W * (1 - ax);
  return { cx: bx, top: foot - H, bottom: foot, left: l, right: l + W };
}
