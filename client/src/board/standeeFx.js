// ============================================================
//  ภาพตัวเต็มยืนบนกระดานแทนหมาก (เดิมของเฟรดดี้ ฟาซแบร์ — ถอดออก 2026-12-08 · ฟ็อกซี่ใช้ต่อ)
//  ไม่ใช่หมากหกเหลี่ยม — ภาพตัวเต็มตัดพื้นหลังยืนบนช่อง (ผู้ใช้สั่ง 2026-11-11)
//  u.standee = url ภาพ · หันตามทางเดิน · เดิน = โยกเล็กน้อย · คืนกรอบบนจอให้ drawUnit วางหลอดพลัง/กล่องคลิก
// ============================================================
import { standeeSwing } from "./muimiFx";
import { P, gEllipse } from "./boardGeo";
import { blinkFrame, poseFrame, poseMotion, rowSway, standeePose } from "./standeePose.js";

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const STANDEE_H = 1.55; // ความสูงภาพ (หน่วยช่อง)

const imgs = {};
function standeeImg(url) {
  if (!url) return null;
  if (!imgs[url] && typeof Image === "function") { const img = new Image(); img.decoding = "async"; img.src = url; imgs[url] = img; }
  const img = imgs[url];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

const track = new Map();
// ทิศที่หัน (1 = ขวาจอ): เลื่อนบนจอ = หันตามทางเลื่อน · u.face เปลี่ยน (ตีเป้า/พุ่ง/ก้าวสุดท้าย — BoardStage faces) = หันตามนั้น
function faceOf(u, wx, wy, now) {
  let tr = track.get(u.id);
  const [sx] = P(wx, wy);
  if (!tr) { if (track.size > 24) track.clear(); tr = { sx, face: (u.faceAs && track.get(u.faceAs)?.face) || 1, moveT: -1e9, frame: now, fk: "" }; track.set(u.id, tr); }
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
// ผม/กระโปรงพลิ้ว: ย่อเฟรมเป็น 2 เท่าของขนาดบนจอครั้งเดียว (จำไว้ · เท่าจอพอดี = เบลอ เพราะถูกย่อซ้ำ ผู้ใช้ทัก 2026-12-17) → เลื่อนทีละแถบเป็นพิกเซลเต็มบนผืนทด (ไม่มีรอยต่อ) → วาดลงกระดานครั้งเดียว
//  (ห้ามวาดแถบจากภาพใหญ่ลงกระดานตรงๆ — วัดแล้ว 5 ms ต่อตัว + เห็นเส้นรอยต่อ 2026-12-17)
const small = new Map(); let pad0 = null;
const mkCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function swayed(g, img, url, sx, sy, sw, sh, H, now, amt) {
  const T = g.getTransform(), px = H * Math.hypot(T.c, T.d) * 2, h = Math.min(sh, Math.max(96, Math.ceil(px / 48) * 48)), w = Math.max(1, Math.round((sw * h) / sh)), id = `${url}|${sx}|${sy}|${h}`;
  let c = small.get(id);
  if (!c) {
    if (small.size > 60) small.clear();
    c = mkCanvas(w, h); const q = c.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(img, sx, sy, sw, sh, 0, 0, w, h); small.set(id, c);
  }
  const pad = Math.ceil(h * 0.03) + 1, W = w + pad * 2;
  if (!pad0) pad0 = mkCanvas(W, h);
  if (pad0.width < W || pad0.height < h) { pad0.width = Math.max(pad0.width, W); pad0.height = Math.max(pad0.height, h); }
  const q = pad0.getContext("2d"); q.clearRect(0, 0, W + 1, h + 1);
  const step = Math.max(2, Math.round(h / 48));
  for (let y = 0; y < h; y += step) { const n = Math.min(step, h - y); q.drawImage(c, 0, y, w, n, pad + Math.round(rowSway((y + n / 2) / h, now, amt) * h), y, w, n); }
  return { c: pad0, w: W, h, pad, k: h / H };
}
export const hasStandee = (u) => !!(u && u.standee);
// วาดภาพแทนหมาก → { cx, top, bottom, left, right } (ยังโหลดไม่เสร็จ = undefined → drawUnit วาดหกเหลี่ยมแทนชั่วคราว)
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
  const pf = posed && u.standeeAnim.poseFrames ? u.standeeAnim.poseFrames[poseKey] | 0 : 0;
  const blink = !posed && !!(u.standeeAnim && u.standeeAnim.blink);
  const frames = pf > 1 ? pf : blink ? 2 : !posed && u.standeeAnim && u.standeeAnim.frames > 1 ? u.standeeAnim.frames : 1;
  const fw = img.naturalWidth / frames, fi = pf > 1 ? poseFrame(u, poseKey, now) : blink ? blinkFrame(u.id, now) : frames > 1 ? Math.floor(now / (1000 / Math.max(1, u.standeeAnim.fps || 10))) % frames : 0;
  // dual = แผ่น 2 แถว (บนหันซ้าย / ล่างหันขวา) — ไม่กลับภาพ
  const dual = !!(u.standeeAnim && u.standeeAnim.dual), ih = img.naturalHeight / (dual ? 2 : 1);
  const [bx, by, s] = P(wx, wy, Math.max(0, liftZ));
  // standeeAnim: ภาพท่าทางใช้สเกลพิกเซลเดียวกับภาพยืน (ภาพพุ่ง 180×87 ไม่ถูกยืดเป็นสูงเต็มตัว) · scale = ย่อทั้งตัว
  //  ภาพยืนเป็นแผ่นเฟรมแนวนอน (คิม) → ความสูงอ้างอิงคือความสูงภาพ ไม่ใช่ความกว้าง
  const ref = u.standeeAnim && posed ? standeeImg(u.standee) : null;
  const k = (u.k || 1) * ((!posed && STANDEE_SIZE[u.standee]) || 1) * (u.standeeAnim && u.standeeAnim.scale > 0 ? u.standeeAnim.scale : 1) * (ref && ref.naturalHeight ? img.naturalHeight / ref.naturalHeight : 1);
  const H = s * STANDEE_H * k, W = (H * fw) / ih;
  const sway = REDUCED || !moving || u.standeeAnim ? 0 : Math.sin(now / 90) * 0.05;
  g.save();
  if (liftZ <= 0.05) { gEllipse(g, wx + 0.03, wy + 0.05, 0.38, 0, 28, 0.32); g.fillStyle = "rgba(0,0,0,.32)"; g.fill(); }
  const foot = by + s * 0.12;
  // faceLeft = ภาพต้นฉบับหันซ้าย (โรลันด์) → หันขวาต้องกลับภาพ
  const mirror = dual ? 1 : (tr.face > 0 ? 1 : -1) * (u.standeeAnim && u.standeeAnim.faceLeft ? -1 : 1);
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
  // หายใจ (breathe): ยืด/หุบจากเท้าเบาๆ ตอนยืน
  if (u.standeeAnim && u.standeeAnim.breathe && !posed && !REDUCED) { const b = Math.sin(now / 620 + (u.id ? String(u.id).charCodeAt(0) : 0)); g.scale(1 - b * 0.004, 1 + b * 0.011); }
  if (dual && u.standeeAnim.sway && !REDUCED) {
    const m = poseMotion(u, posed ? poseKey : null, now), f = tr.face > 0 ? 1 : -1, sy0 = f > 0 ? ih : 0;
    g.translate(m.dx * f * H, -m.dy * H); g.transform(1, 0, -m.lean * f, 1, 0, 0); g.scale(m.sx, m.sy);
    const w = swayed(g, img, pose || u.standee, fi * fw, sy0, fw, ih, H, now, m.sway);
    g.drawImage(w.c, 0, 0, w.w, w.h, -W * ax - (w.pad / w.k), -H * fy, w.w / w.k, H);
  } else if (dual) g.drawImage(img, fi * fw, tr.face > 0 ? ih : 0, fw, ih, -W * ax, -H * fy, W, H);
  else if (frames > 1) g.drawImage(img, fi * fw, 0, fw, img.naturalHeight, -W * ax, -H * fy, W, H);
  else g.drawImage(img, -W * ax, -H * fy, W, H);
  g.restore();
  const l = mirror > 0 ? bx - W * ax : bx - W * (1 - ax);
  return { cx: bx, top: foot - H * fy, bottom: foot + H * (1 - fy), left: l, right: l + W };
}
