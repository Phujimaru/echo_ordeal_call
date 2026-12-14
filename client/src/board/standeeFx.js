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
// ทิศที่หัน (1 = ขวาจอ): เลื่อนบนจอ = หันตามทางเลื่อน · u.face เปลี่ยน (ตีเป้า/พุ่ง/ก้าวสุดท้าย — BoardStage faces) = หันตามนั้น
function faceOf(u, wx, wy, now) {
  let tr = track.get(u.id);
  const [sx] = P(wx, wy);
  if (!tr) { if (track.size > 24) track.clear(); tr = { sx, face: 1, moveT: -1e9, frame: now, fk: "" }; track.set(u.id, tr); }
  if (tr.frame !== now) {
    if (Math.abs(sx - tr.sx) > 0.3) { tr.face = sx > tr.sx ? 1 : -1; tr.moveT = now; }
    tr.sx = sx; tr.frame = now;
  }
  const f = u.face, fk = f ? `${f.x},${f.y}` : "";
  if (fk !== tr.fk) {
    tr.fk = fk;
    if (f) { const [fx] = P(wx + (f.x || 0), wy + (f.y || 0)); if (Math.abs(fx - sx) > 0.5) tr.face = fx > sx ? 1 : -1; }
  }
  return tr;
}
export const hasStandee = (u) => !!(u && u.standee);
// วาดภาพแทนหมาก → { cx, top, bottom, left, right } (ยังโหลดไม่เสร็จ = undefined → drawUnit วาดหกเหลี่ยมแทนชั่วคราว)
// ภาพท่าทาง (u.standeeAnim — Bamboo-hatted Kim · โรลันด์) → ชื่อท่า: หลบ > โดนตี > ตี (ตัวเลื่อนจากช่อง / atkT ท่าสกิลที่ไม่ขยับตัว) > เดิน/พุ่ง > ยืน (null)
//  dodgeT = ขึ้นคำว่า "หลบ" บนตัว (BoardCanvas) · หลบมาก่อนโดนตีเพราะฉากหลบก็ส่งรอยฟัน (ตั้ง hitT) ที่ช่องเดียวกัน
export const STANDEE_POSE_MS = { dodge: 550, hit: 450, atk: 650 };
export function standeePose(u, now, moving) {
  const a = u.standeeAnim, ps = a && a.poses;
  if (!ps) return null;
  const within = (t, ms) => !!t && now >= t && now - t < ms;
  if (ps.dodge && within(u.dodgeT, STANDEE_POSE_MS.dodge)) return "dodge";
  if (ps.hit && within(u.hitT, STANDEE_POSE_MS.hit)) return "hit";
  if (ps.atk && (within(u.atkT, STANDEE_POSE_MS.atk) || Math.hypot(u.ox || 0, u.oy || 0) > 0.08)) return "atk";
  if (ps.move && (moving || u.dash)) return "move"; // ภาพเคลื่อนที่ ทั้งเดินและท่าพุ่ง · สเกลพิกเซลเท่าภาพยืน
  return null;
}
// จุดยึดเท้าตามแนวนอนของภาพยืน (สัดส่วนความกว้างภาพ · ปกติ 0.5 = กลางภาพ) — ภาพที่ตัวไม่อยู่กลาง (ปืนยาวยื่นออกข้าง)
//  ไจกะ: ตัว+โลงศพอยู่ซ้ายของภาพ ลำกล้องยาวไปทางขวา (ผู้ใช้สั่ง 2026-12-03 ให้ตัวตรงฐาน)
const STANDEE_ANCHOR = { "/characters/chaika/chaika_model.webp": 0.27, "/characters/muimi/muimi.webp": 0.71, "/characters/muimi/muimi_model_ub.webp": 0.34, "/characters/kyoichiro_yozakura/kyoichiro_model.webp": 0.63, "/characters/ice_spike/ice_spike_model2.webp": 0.475 }; // Ice Spike: ภาพใหม่ผู้ใช้ 2026-12-14 (ตัวอยู่ 47.5% ของภาพ — วัดจากพิกเซลทึบ) // เคียวอิจิโร่: ท่าเอนตัว เท้าอยู่ราว 63% ของภาพ (ลวดวงรอบตัวทำภาพกว้าง — ผู้ใช้สั่ง 2026-12-09 ให้ตรงฐาน) // มุยมิ: ตัวอยู่เยื้อง (ดาบยื่นออกข้าง)
// ขนาดภาพยืนเฉพาะตัว (คูณความสูง) — ว่าง = ทุกตัวขนาดมาตรฐาน (เคียวอิจิโร่เคยขยาย 1.25 → ผู้ใช้สั่ง 2026-12-09 ลดกลับมาตรฐาน)
const STANDEE_SIZE = {};
export function drawStandee(g, u, now, wx, wy, liftZ = 0) {
  const tr = faceOf(u, wx, wy, now), moving = now - tr.moveT < 160;
  if (u.standeeAnim && u.standeeAnim.poses) for (const k in u.standeeAnim.poses) standeeImg(u.standeeAnim.poses[k]); // โหลดภาพท่าไว้ก่อนถึงจังหวะใช้
  const poseKey = standeePose(u, now, moving);
  const pose = poseKey ? u.standeeAnim.poses[poseKey] : null;
  const img = standeeImg(pose || u.standee) || (pose ? standeeImg(u.standee) : null); // ภาพท่ายังโหลดไม่เสร็จ = ใช้ภาพยืนไปก่อน (ไม่กะพริบเป็นหกเหลี่ยม)
  if (!img) return undefined;
  const posed = !!pose && img !== standeeImg(u.standee);
  const frames = !posed && u.standeeAnim && u.standeeAnim.frames > 1 ? u.standeeAnim.frames : 1;
  const fw = img.naturalWidth / frames, fi = frames > 1 ? Math.floor(now / (1000 / Math.max(1, u.standeeAnim.fps || 10))) % frames : 0;
  const [bx, by, s] = P(wx, wy, Math.max(0, liftZ));
  // standeeAnim: ภาพท่าทางใช้สเกลพิกเซลเดียวกับภาพยืน (ภาพพุ่ง 180×87 ไม่ถูกยืดเป็นสูงเต็มตัว) · scale = ย่อทั้งตัว
  //  ภาพยืนเป็นแผ่นเฟรมแนวนอน (คิม) → ความสูงอ้างอิงคือความสูงภาพ ไม่ใช่ความกว้าง
  const ref = u.standeeAnim && posed ? standeeImg(u.standee) : null;
  const k = (u.k || 1) * ((!posed && STANDEE_SIZE[u.standee]) || 1) * (u.standeeAnim && u.standeeAnim.scale > 0 ? u.standeeAnim.scale : 1) * (ref && ref.naturalHeight ? img.naturalHeight / ref.naturalHeight : 1);
  const H = s * STANDEE_H * k, W = (H * fw) / img.naturalHeight;
  const sway = REDUCED || !moving || u.standeeAnim ? 0 : Math.sin(now / 90) * 0.05;
  g.save();
  if (liftZ <= 0.05) { gEllipse(g, wx + 0.03, wy + 0.05, 0.38, 0, 28, 0.32); g.fillStyle = "rgba(0,0,0,.32)"; g.fill(); }
  const foot = by + s * 0.12;
  // faceLeft = ภาพต้นฉบับหันซ้าย (โรลันด์) → หันขวาต้องกลับภาพ
  const mirror = (tr.face > 0 ? 1 : -1) * (u.standeeAnim && u.standeeAnim.faceLeft ? -1 : 1);
  g.translate(bx, foot); g.rotate(sway); g.scale(mirror, 1);
  // ท่าทางระหว่างฟัน (มุยมิ — muimiFx.standeeSwing): เอน/เหวี่ยง/หมุนรอบจุดยืน ในแกนของทิศที่หัน
  const sw = standeeSwing(u.id, now);
  if (sw && !REDUCED) { g.translate(sw.dx * s, -sw.hop * s); g.rotate(sw.rot); g.scale(sw.sx, 1); }
  if (u.isActor) { g.shadowColor = "rgba(255,255,255,.55)"; g.shadowBlur = 14; }
  // จุดเท้า: standeeAnim.anchors ต่อท่า (ภาพแต่ละท่ากว้างไม่เท่ากัน — ตัวไม่กระโดดไปมาตอนสลับท่า) · ไม่มี = ตารางภาพยืน / กลางภาพ
  const an = u.standeeAnim && u.standeeAnim.anchors;
  const ax = (an && Number(an[posed ? poseKey : "idle"])) || (!posed && STANDEE_ANCHOR[u.standee]) || 0.5;
  // ระดับเท้า (standeeAnim.feet ต่อท่า): ส่วนที่ต่ำกว่าเท้า (ดาบ) ห้อยลงใต้จุดยืน
  const fe = u.standeeAnim && u.standeeAnim.feet, fy = Math.min(1, Math.max(0.3, (fe && Number(fe[posed ? poseKey : "idle"])) || 1));
  if (frames > 1) g.drawImage(img, fi * fw, 0, fw, img.naturalHeight, -W * ax, -H * fy, W, H);
  else g.drawImage(img, -W * ax, -H * fy, W, H);
  g.restore();
  const l = mirror > 0 ? bx - W * ax : bx - W * (1 - ax);
  return { cx: bx, top: foot - H * fy, bottom: foot + H * (1 - fy), left: l, right: l + W };
}
