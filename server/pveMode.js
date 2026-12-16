// ============================================================
//  โหมด PVE ร่วมมือ — ตัวเช็คกลางของ "บัฟเฉพาะ Eos" ในตัวละคร
//  สนาม Eos (GRID_PLAN §8.6) · ความคืบหน้าที่บัฟผูกไว้: Eos = แต้มรวมเทียบเป้า
// ============================================================
const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");

// world กับ gameMode ตั้งคู่กันเสมอในเกมจริง · เทสต์บางตัวตั้งแค่อย่างเดียว (Eos ผ่าน Fodlan.isEos — เทสต์จำลองฟังก์ชันนี้)
const isEos = () => match.gameMode === "eos" || lazyRequire("./fodlan").isEos();
const isPveCoop = () => isEos();

// สถานะของสนาม Eos ที่ระบบมอนสร้างแล้ว (null = ยังไม่เริ่ม/ไม่ใช่ Eos) — ต้องอยู่ในโลก Eos จริง (match.world)
function eosState() {
  return lazyRequire("./fodlan").isEos() && match.fodlan && match.fodlan.s && match.fodlan.s.eos ? match.fodlan.s.eos : null;
}
// โหมดทำงานจริงแล้ว (Eos: มีสถานะสนาม)
function pveActive() { return !!eosState(); }

// มอนของโหมด PVE (ยูนิตที่ถูกเรียก ฝ่าย eosmob)
const isPveMob = (u) => !!(u && u.summon && u.summon.side === "eosmob");
// บอส: Eos ราชาปีศาจ (trait "boss")
const isPveBoss = (u) => !!(u && u.summon && (u.summon.trait === "boss" || u.summon.boss));

module.exports = { isEos, isPveCoop, eosState, pveActive, isPveMob, isPveBoss };
