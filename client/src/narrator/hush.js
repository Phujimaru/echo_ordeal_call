// ฉาก/ป้ายที่กำลังขึ้นจอ ซึ่งไม่ได้อยู่ใน noticeBus (การ์ดสกิลเด้ง · ประกาศแปลงร่าง · คาดการณ์ผล · ดวล …) — ผู้บรรยายต้องเงียบ
//  แยกจาก noticeBus เพราะชื่อใน noticeBus ทำให้คิวฉากของ Game.jsx รอกันเองด้วย
const on = new Set(), subs = new Set();
export function setHush(name, active) {
  if (on.has(name) === !!active) return;
  if (active) on.add(name); else on.delete(name);
  for (const f of [...subs]) f();
}
export const hushed = () => on.size > 0;
export const onHush = (f) => { subs.add(f); return () => subs.delete(f); };
