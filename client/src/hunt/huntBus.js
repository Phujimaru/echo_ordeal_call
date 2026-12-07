// HUNT OR BE HUNT — ส่งต่อระหว่างฉาก (Game.jsx คิวฉาก) กับเพลง (App.jsx)
//  เพลงเริ่มหลังฉากแจ้งเตือนของช่วงนั้น (seq) จบแล้วเท่านั้น (ผู้ใช้ 2026-12-07)
export const HUNT_SCENE_MS = 3600; // ความยาวฉากแจ้งเตือน (hunt.css --hn-t 3.5s ต้องสั้นกว่า)
let shownSeq = 0;
const subs = new Set();

export function markHuntShown(seq) {
  if (!seq || seq === shownSeq) return;
  shownSeq = seq;
  for (const fn of subs) fn(seq);
}
export function huntShownSeq() { return shownSeq; }
export function onHuntShown(fn) { subs.add(fn); return () => subs.delete(fn); }
