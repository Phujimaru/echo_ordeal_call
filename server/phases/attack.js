// ทางเข้าเดียวของระบบโจมตี — โค้ดอยู่ที่ server/strike/
//   formula.js  สูตรพลังโจมตี + ตัวปรับ + ค่าคาดการณ์    dodge.js   ทอยหลบทุกด่าน (ตีปกติ/สกิล)
//   strike.js   ลงผลการตี 1 ครั้ง / สกิลที่ตีด้วยพลังโจมตี  scene.js   ฉากบนกระดาน · ตีสวน · ถอย
//   hold.js     พักเสียง/เอฟเฟกต์ไว้ปล่อยตอนฉากเริ่ม       objects.js  ของบนกระดานที่ตีได้ (หนาม · ของด่าน · เมล็ด)
// ส่งออกแบบ getter: ไฟล์ใน server/ require วนกันเอง — ไฟล์จริงถูกโหลดตอนเรียกใช้ครั้งแรก
const PARTS = [
  [() => require("../strike/formula"), ["computeAttackBase", "settledBase", "outgoing", "incoming", "estimateAttackOn", "estimateHitOn", "estimateCritOf"]],
  [() => require("../strike/dodge"), ["skillDodge", "skillDodgeRoll"]],
  [() => require("../strike/strike"), ["strike", "strikeDodgeRoll", "skillStrike"]],
  [() => require("../strike/scene"), ["attackableTargets", "attackSoundOf", "strikeCard", "doAttack", "boardAttack"]],
];
for (const [load, names] of PARTS) {
  for (const name of names) {
    Object.defineProperty(module.exports, name, {
      enumerable: true, configurable: true,
      get: () => load()[name],
      set: (v) => { load()[name] = v; }, // เทสต์สลับฟังก์ชันได้
    });
  }
}
