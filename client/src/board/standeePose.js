// ============================================================
//  ท่าทางของภาพยืน: เลือกท่า + เฟรม ตามเวลา (คำนวณล้วน ไม่วาด — เทสต์ใน node ได้) · ตัววาดอยู่ standeeFx.js
// ============================================================
// ภาพท่าทาง (u.standeeAnim — Bamboo-hatted Kim · โรลันด์) → ชื่อท่า: หลบ > โดนตี > ตี (ตัวเลื่อนจากช่อง / atkT ท่าสกิลที่ไม่ขยับตัว) > เดิน/พุ่ง > ยืน (null)
//  dodgeT = ขึ้นคำว่า "หลบ" บนตัว (BoardCanvas) · หลบมาก่อนโดนตีเพราะฉากหลบก็ส่งรอยฟัน (ตั้ง hitT) ที่ช่องเดียวกัน
export const STANDEE_POSE_MS = { dodge: 550, hit: 450, atk: 650 };
export function standeePose(u, now, moving) {
  const a = u.standeeAnim, ps = a && a.poses;
  if (!ps) return null;
  const within = (t, ms) => !!t && now >= t && now - t < ms, MS = { ...STANDEE_POSE_MS, ...(a.poseMs || {}) };
  if (ps.down && within(u.downT, MS.down)) return "down"; // ทรุดลงก่อนระเบิดตกรอบ (fx standeeDown)
  if (ps.dodge && within(u.dodgeT, MS.dodge)) return "dodge";
  if (ps.hit && within(u.hitT, MS.hit)) return "hit";
  if (ps.atk && (within(u.atkT, MS.atk) || Math.hypot(u.ox || 0, u.oy || 0) > 0.08)) return "atk";
  if (ps.cast && within(u.castT, MS.cast) && !moving) return "cast"; // เปิดไดอารี่ (เจ้าหญิง Echo สวมร่าง — fx.castIds)
  if (ps.move && (moving || u.dash)) return "move"; // ภาพเคลื่อนที่ ทั้งเดินและท่าพุ่ง · สเกลพิกเซลเท่าภาพยืน
  return null;
}
// เฟรมของท่า (standeeAnim.poseFrames — ท่าหลายเฟรม เช่น เจ้าหญิง Echo): เดิน = วนตาม moveFps · ท่าอื่น = เล่นครั้งเดียว ค้างเฟรมสุดท้าย · poseSteps = จังหวะเริ่มของแต่ละเฟรม (0..1)
export function poseFrame(u, key, now) {
  const a = u.standeeAnim, n = (a && a.poseFrames && a.poseFrames[key]) | 0;
  if (n <= 1) return 0;
  if (key === "move") return Math.floor((now / 1000) * (a.moveFps || 7)) % n;
  const t0 = { atk: u.atkT, hit: u.hitT, dodge: u.dodgeT, cast: u.castT, down: u.downT }[key] || 0, ms = (a.poseMs && a.poseMs[key]) || STANDEE_POSE_MS[key] || 500;
  if (!t0 || now < t0) return 0;
  const t = (now - t0) / ms, st = a.poseSteps && a.poseSteps[key];
  if (!st) return Math.min(n - 1, Math.floor(t * n));
  let i = 0; while (i + 1 < n && t >= st[i + 1]) i++;
  return i;
}
// กะพริบตาตอนยืน (standeeAnim.blink — ภาพยืน 2 เฟรม ลืมตา/หลับตา): หลับ 0.14 วิ ทุก 3.8 วิ · แต่ละคนคนละจังหวะ
export const BLINK_MS = 140, BLINK_EVERY = 3800;
export function blinkFrame(id, now) {
  let h = 0; for (const c of String(id || "")) h = (h * 31 + c.charCodeAt(0)) % BLINK_EVERY;
  return (now + h) % BLINK_EVERY < BLINK_MS ? 1 : 0;
}
// ข้อมูลภาพยืนจาก server (echoModel / kimState / rolandState) → u.standeeAnim
export function standeeAnimOf(sa) {
  return sa ? { frames: sa.frames | 0, fps: sa.fps | 0, poses: sa.poses || null, scale: Number(sa.scale) || 1, faceLeft: !!sa.faceLeft, anchors: sa.anchors || null, feet: sa.feet || null, dual: !!sa.dual, breathe: !!sa.breathe, blink: !!sa.blink, poseFrames: sa.poseFrames || null, poseMs: sa.poseMs || null, poseSteps: sa.poseSteps || null, moveFps: Number(sa.moveFps) || 7 } : null;
}
