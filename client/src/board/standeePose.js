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
  return sa ? { frames: sa.frames | 0, fps: sa.fps | 0, poses: sa.poses || null, scale: Number(sa.scale) || 1, faceLeft: !!sa.faceLeft, anchors: sa.anchors || null, feet: sa.feet || null, dual: !!sa.dual, breathe: !!sa.breathe, blink: !!sa.blink, sway: !!sa.sway, poseFrames: sa.poseFrames || null, poseMs: sa.poseMs || null, poseSteps: sa.poseSteps || null, moveFps: Number(sa.moveFps) || 7 } : null;
}
// การเคลื่อนไหวต่อเนื่องระหว่างเฟรม (standeeAnim.sway — เจ้าหญิง Echo · ผู้ใช้ 2026-12-17 "ไม่ค่อยเป็น sprite เพราะภาพน้อย")
//  → { dx, dy, lean, sx, sy, sway } หน่วย = สัดส่วนความสูงตัว · dx/lean + = ไปทางที่หันหน้า · dy + = ขึ้น · sway = แรงพลิ้วของผม/กระโปรง (rowSway)
const ease = (t) => t * t * (3 - 2 * t), pulse = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t));
export function poseMotion(u, key, now) {
  const a = u.standeeAnim || {}, m = { dx: 0, dy: 0, lean: 0, sx: 1, sy: 1, sway: 0.006 };
  if (!key) { const b = Math.sin(now / 620 + (u.id ? String(u.id).charCodeAt(0) : 0)); m.sy = 1 + b * 0.011; m.sx = 1 - b * 0.004; return m; }
  if (key === "move") { // ย่ำสองจังหวะต่อรอบเฟรม: ยกตัวตอนขาชิด (เฟรมคี่)
    const c = ((now / 1000) * (a.moveFps || 7)) / 2, b = Math.sin(Math.PI * (c % 1)); // 0 = ก้าวกว้าง · 1 = ขาชิด
    m.dy = 0.022 * b; m.lean = 0.035; m.sy = 1 + 0.012 * (b - 0.5); m.sway = 0.016; return m;
  }
  const t0 = { atk: u.atkT, hit: u.hitT, dodge: u.dodgeT, cast: u.castT, down: u.downT }[key];
  const t = t0 ? Math.max(0, Math.min(1, (now - t0) / ((a.poseMs && a.poseMs[key]) || STANDEE_POSE_MS[key] || 500))) : 0.4;
  if (key === "atk") { // เงื้อถอย → พุ่งตัว → ค้าง → คืน
    const back = pulse(t / 0.28), go = t < 0.22 ? 0 : t < 0.34 ? ease((t - 0.22) / 0.12) : t < 0.6 ? 1 : 1 - ease(Math.min(1, (t - 0.6) / 0.3));
    m.dx = -0.04 * back * (1 - go) + 0.07 * go; m.lean = -0.05 * back * (1 - go) + 0.05 * go; m.sy = 1 - 0.025 * back * (1 - go) + 0.015 * go; m.sway = 0.006 + 0.014 * go;
  } else if (key === "hit") { // กระเด็นถอยเร็ว แล้วค่อยๆ คืน
    const k = t < 0.18 ? ease(t / 0.18) : 1 - ease((t - 0.18) / 0.82);
    m.dx = -0.09 * k; m.lean = -0.08 * k; m.sy = 1 - 0.03 * k; m.sway = 0.02 * k + 0.004;
  } else if (key === "dodge") { // กระโดดหลบเป็นโค้ง แล้วกลับที่
    m.dx = -0.2 * pulse(t); m.dy = 0.1 * pulse(Math.min(1, t * 1.6)); m.lean = -0.05 * pulse(t); m.sway = 0.02 * (1 - t) + 0.004;
  } else if (key === "cast") { // ลอยขึ้นเบาๆ ระหว่างเปิดไดอารี่
    m.dy = 0.03 * pulse(t) + 0.006 * Math.sin(now / 260) * pulse(t); m.sway = 0.013;
  } else if (key === "down") { // ทรุด: ตกลงพื้นแล้วยุบนิดหนึ่ง
    const s = pulse(Math.min(1, t / 0.22)) + 0.7 * pulse(Math.max(0, Math.min(1, (t - 0.4) / 0.2)));
    m.sy = 1 - 0.045 * s; m.sx = 1 + 0.02 * s; m.sway = 0.004;
  }
  return m;
}
// เลื่อนแนวนอนของแถวที่ v (0 = บนหัว · 1 = เท้า): คลื่นไล่จากหัวลงชายกระโปรง · เท้านิ่ง
export function rowSway(v, now, amt) {
  const w = v < 0.16 ? v / 0.16 * 0.35 : v < 0.82 ? 0.35 + 0.65 * ((v - 0.16) / 0.66) : Math.max(0, 1 - (v - 0.82) / 0.06);
  return amt * w * Math.sin(now / 230 - v * 5.2);
}
