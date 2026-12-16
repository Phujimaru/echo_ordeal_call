// require แบบเรียกกลางฟังก์ชัน (ไฟล์ใน server/ + characters/ require วนกันเอง จึงต้องโหลดตอนใช้) แต่จำผลไว้
//  require() ธรรมดาต้องหาไฟล์ใหม่ทุกครั้ง — ในฟังก์ชันที่ถูกเรียกหลายพันครั้งต่อวินาที (คิดดาเมจ/สร้างสถานะ) กินเวลาเซิร์ฟเวอร์ ~24%
//  ใช้: const lazyRequire = require("./lazyRequire")(require);  →  lazyRequire("./fodlan").incomingDamage(...)
//  โมดูลที่ยังโหลดไม่จบ (วนกันตอนเริ่มโปรแกรม) ไม่ถูกจำ — ได้ค่าจริงในครั้งถัดไป
module.exports = (req) => {
  const seen = new Map();
  return (id) => {
    const hit = seen.get(id);
    if (hit !== undefined) return hit;
    const mod = req(id);
    const entry = req.cache[req.resolve(id)];
    if (entry && entry.loaded) seen.set(id, mod);
    return mod;
  };
};
