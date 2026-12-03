// ต้นเทิร์น → ลำดับเดิน (phases/action.js beginOrder)
//  ระบบการ์ดใหม่ (2026-12-03 — server/deck.js): ไม่มีช่วงจั่ว/เปิดไพ่แล้ว · dealRound จบต้นเทิร์นแล้วเรียก resolveRound ทันที
//  (ชื่อเดิมคงไว้ — server.js/เทสต์เรียกตรง) · ท่าไม้ตายแบบ afterReveal ไม่มีตัวไหนใช้แล้ว (characters/_transforms.js)
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  resolveRound,
});

const match = require("../match");
const action = require("./action");
const cutscene = require("../cutscene");
const qteSystem = require("../qte");
const timers = require("../timers");

function resolveRound() {
  timers.clearPhaseTimer();
  // QTE ที่ค้างจากเทิร์นก่อน = ถือว่าพลาด
  qteSystem.sweepQte();
  // คัตซีนที่คิวไว้ระหว่างผลต้นเทิร์น เล่นก่อนแล้วค่อยจัดลำดับเดิน
  cutscene.runCutsceneQueue(action.beginOrder);
}
