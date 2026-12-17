// ============================================================
//  ภาพตัวเต็มยืนบนกระดานแทนหมาก (เดิมของเฟรดดี้ ฟาซแบร์ — ถอดออก 2026-12-08 · ฟ็อกซี่ใช้ต่อ)
//  ไม่ใช่หมากหกเหลี่ยม — ภาพตัวเต็มตัดพื้นหลังยืนบนช่อง (ผู้ใช้สั่ง 2026-11-11)
//  u.standee = url ภาพ · หันตามทางเดิน · เดิน = โยกเล็กน้อย · คืนกรอบบนจอให้ drawUnit วางหลอดพลัง/กล่องคลิก
// ============================================================
import { standeeSwing } from "./muimiFx";
import { P, gEllipse } from "./boardGeo";
import { idleFrame, poseFrame, standeePose } from "./standeePose.js";

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const STANDEE_H = 1.55; // ความสูงภาพ (หน่วยช่อง)

const imgs = {};
function standeeImg(url) {
  if (!url) return null;
  if (!imgs[url] && typeof Image === "function") { const img = new Image(); img.decoding = "async"; img.src = url; imgs[url] = img; }
  const img = imgs[url];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

// แผ่นหลายท่า (dual — เจ้าหญิง Echo): เตรียมไว้ล่วงหน้าทีละชิ้นตอนเครื่องว่าง — fetch → ImageBitmap (ถอดรหัสนอกเธรดหลัก) → ตัดเป็นเฟรมเดี่ยว
//  วาดจากแผ่นใหญ่ตรงๆ ครั้งแรกของแต่ละท่า = ค้าง 22–59 ms กลางท่า (วัด 2026-12-17) · ยังไม่พร้อม = null (ใช้ภาพยืนไปก่อน) · fetch ไม่ได้ (สื่อข้ามโดเมน) = กลับไปใช้ <img>
const jobs = []; let busy = false;
//  ไม่รอ requestIdleCallback (เครื่องงานแน่น = 5 ครั้ง/วิ ท่าไม่พร้อมเกือบ 10 วิ) — ทำรอบละไม่เกิน ~4 ms เว้น 12 ms
function pump() {
  const t = performance.now();
  while (jobs.length && performance.now() - t < 4) { try { jobs.shift()(); } catch { /* ข้ามชิ้นนี้ — ตอนวาดย่อเอง */ } }
  if (jobs.length) setTimeout(pump, 12); else busy = false;
}
function later(f, first = false) { if (first) jobs.unshift(f); else jobs.push(f); if (!busy) { busy = true; setTimeout(pump, 12); } }
const mkCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const sheets = {};
function sheetImg(url, n = 1, first = false) {
  if (!url) return null;
  if (typeof createImageBitmap !== "function" || typeof fetch !== "function") return standeeImg(url);
  let s = sheets[url];
  if (!s) {
    s = sheets[url] = { img: null, bad: false };
    fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b) => createImageBitmap(b)).then((b) => {
      const w = b.width / n, h = b.height / 2, cells = new Map();
      for (let i = 0; i < n * 2; i++) later(() => {
        const x = (i % n) * w, y = i < n ? 0 : h, c = mkCanvas(w, h);
        c.getContext("2d").drawImage(b, x, y, w, h, 0, 0, w, h); cells.set(`${x}|${y}`, c);
        if (cells.size === n * 2) { s.img = { naturalWidth: b.width, naturalHeight: b.height, cells }; b.close(); }
      }, first);
    }).catch(() => { s.bad = true; });
  }
  return s.bad ? standeeImg(url) : s.img;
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
// ย่อเฟรมเป็น 2 เท่าของขนาดบนจอไว้ครั้งเดียว (วาดย่อจากแผ่นใหญ่ทุกเฟรม = ช้าและเส้นแตก · เท่าจอพอดี = เบลอ)
const small = new Map(); const warm = { h: 0, at: 0, done: false };
function smallOf(img, url, sx, sy, sw, sh, h) {
  const cell = img.cells && img.cells.get(`${sx}|${sy}`);
  if (cell && h >= sh) return cell;
  const id = `${url}|${sx}|${sy}|${h}`; let c = small.get(id);
  if (!c) {
    if (small.size > 90) for (const k of small.keys()) if (!k.endsWith(`|${h}`) || small.size > 160) small.delete(k);
    const w = Math.max(1, Math.round((sw * h) / sh)); c = mkCanvas(w, h);
    const q = c.getContext("2d"); q.imageSmoothingQuality = "high";
    if (cell) q.drawImage(cell, 0, 0, w, h); else q.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    small.set(id, c);
  }
  return c;
}
// ซูมนิ่งแล้ว: ย่อเฟรมของทุกท่าไว้ก่อนตอนว่าง
function warmUp(h) {
  const t = performance.now();
  if (warm.h !== h) { warm.h = h; warm.at = t; warm.done = false; return; }
  if (warm.done || t - warm.at < 400) return;
  warm.done = true;
  for (const [url, s] of Object.entries(sheets)) {
    if (!s.img) { if (!s.bad) warm.done = false; continue; }
    for (const [k, c] of s.img.cells) { const [x, y] = k.split("|").map(Number); if (h < c.height && !small.has(`${url}|${x}|${y}|${h}`)) later(() => { if (warm.h === h) smallOf(s.img, url, x, y, c.width, c.height, h); }); }
  }
  if (!warm.done) warm.at = t;
}
function sharpCell(g, img, url, sx, sy, sw, sh, H) {
  const T = g.getTransform(), want = Math.max(96, Math.ceil((H * Math.hypot(T.c, T.d) * 2) / 48) * 48), h = want > sh * 0.85 ? Math.round(sh) : want;
  const c = smallOf(img, url, sx, sy, sw, sh, h);
  if (img.cells) warmUp(h);
  return c;
}
export const hasStandee = (u) => !!(u && u.standee);
// วาดภาพแทนหมาก → { cx, top, bottom, left, right } (ยังโหลดไม่เสร็จ = undefined → drawUnit วาดหกเหลี่ยมแทนชั่วคราว)
// จุดยึดเท้าตามแนวนอนของภาพยืน (สัดส่วนความกว้างภาพ · ปกติ 0.5 = กลางภาพ) — ภาพที่ตัวไม่อยู่กลาง (ปืนยาวยื่นออกข้าง)
//  ไจกะ: ตัว+โลงศพอยู่ซ้ายของภาพ ลำกล้องยาวไปทางขวา (ผู้ใช้สั่ง 2026-12-03 ให้ตัวตรงฐาน)
const STANDEE_ANCHOR = { "/characters/chaika/chaika_model.webp": 0.27, "/characters/muimi/muimi.webp": 0.71, "/characters/muimi/muimi_model_ub.webp": 0.34, "/characters/kyoichiro_yozakura/kyoichiro_model.webp": 0.63, "/characters/ice_spike/ice_spike_model2.webp": 0.475 }; // Ice Spike: ภาพใหม่ผู้ใช้ 2026-12-14 (ตัวอยู่ 47.5% ของภาพ — วัดจากพิกเซลทึบ) // เคียวอิจิโร่: ท่าเอนตัว เท้าอยู่ราว 63% ของภาพ (ลวดวงรอบตัวทำภาพกว้าง — ผู้ใช้สั่ง 2026-12-09 ให้ตรงฐาน) // มุยมิ: ตัวอยู่เยื้อง (ดาบยื่นออกข้าง)
// ขนาดภาพยืนเฉพาะตัว (คูณความสูง) — ว่าง = ทุกตัวขนาดมาตรฐาน (เคียวอิจิโร่เคยขยาย 1.25 → ผู้ใช้สั่ง 2026-12-09 ลดกลับมาตรฐาน)
const STANDEE_SIZE = {};
// โหลดแผ่นของตัวนี้ไว้ก่อนกระดานขึ้น (ไม่งั้นเห็นหมากหกเหลี่ยมแวบแรก) — model = echoModel จาก server
export function preloadStandee(model) {
  if (!model || !model.dual || typeof Image !== "function") return;
  sheetImg(model.standee, model.idle4 ? 4 : 1, true);
  for (const k in model.poses || {}) sheetImg(model.poses[k], (model.poseFrames && model.poseFrames[k]) || 1);
}
export function drawStandee(g, u, now, wx, wy, liftZ = 0) {
  const sa0 = u.standeeAnim, pfs = (sa0 && sa0.poseFrames) || {};
  const load = sa0 && sa0.dual ? (url) => sheetImg(url, url === u.standee ? (sa0.idle4 ? 4 : 1) : pfs[Object.keys(sa0.poses || {}).find((k) => sa0.poses[k] === url)] || 1, url === u.standee) : standeeImg;
  const tr = faceOf(u, wx, wy, now), moving = now - tr.moveT < 160;
  if (u.standeeAnim && u.standeeAnim.poses) for (const k in u.standeeAnim.poses) load(u.standeeAnim.poses[k]); // โหลดภาพท่าไว้ก่อนถึงจังหวะใช้
  const poseKey = standeePose(u, now, moving);
  const pose = poseKey ? u.standeeAnim.poses[poseKey] : null;
  const img = load(pose || u.standee) || (pose ? load(u.standee) : null); // ภาพท่ายังโหลดไม่เสร็จ = ใช้ภาพยืนไปก่อน (ไม่กะพริบเป็นหกเหลี่ยม)
  if (!img) return undefined;
  const posed = !!pose && img !== load(u.standee);
  const pf = posed && u.standeeAnim.poseFrames ? u.standeeAnim.poseFrames[poseKey] | 0 : 0;
  const idle4 = !posed && !!(u.standeeAnim && u.standeeAnim.idle4);
  const frames = pf > 1 ? pf : idle4 ? 4 : !posed && u.standeeAnim && u.standeeAnim.frames > 1 ? u.standeeAnim.frames : 1;
  const fw = img.naturalWidth / frames, fi = pf > 1 ? poseFrame(u, poseKey, now) : idle4 ? idleFrame(u.id, now) : frames > 1 ? Math.floor(now / (1000 / Math.max(1, u.standeeAnim.fps || 10))) % frames : 0;
  // dual = แผ่น 2 แถว (บนหันซ้าย / ล่างหันขวา) — ไม่กลับภาพ
  const dual = !!(u.standeeAnim && u.standeeAnim.dual), ih = img.naturalHeight / (dual ? 2 : 1);
  const [bx, by, s] = P(wx, wy, Math.max(0, liftZ));
  // standeeAnim: ภาพท่าทางใช้สเกลพิกเซลเดียวกับภาพยืน (ภาพพุ่ง 180×87 ไม่ถูกยืดเป็นสูงเต็มตัว) · scale = ย่อทั้งตัว
  //  ภาพยืนเป็นแผ่นเฟรมแนวนอน (คิม) → ความสูงอ้างอิงคือความสูงภาพ ไม่ใช่ความกว้าง
  const ref = u.standeeAnim && posed ? load(u.standee) : null;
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
  if (dual) g.drawImage(sharpCell(g, img, pose || u.standee, fi * fw, tr.face > 0 ? ih : 0, fw, ih, H), -W * ax, -H * fy, W, H);
  else if (frames > 1) g.drawImage(img, fi * fw, 0, fw, img.naturalHeight, -W * ax, -H * fy, W, H);
  else g.drawImage(img, -W * ax, -H * fy, W, H);
  g.restore();
  const l = mirror > 0 ? bx - W * ax : bx - W * (1 - ax);
  return { cx: bx, top: foot - H * fy, bottom: foot + H * (1 - fy), left: l, right: l + W };
}
