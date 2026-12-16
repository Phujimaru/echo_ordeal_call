// ตัวจับเวลาเฟส + เวลาเฟสจั่วไพ่
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  clearPhaseTimer, startPhaseTimer,
  cardPhaseSeconds,
});

const lazyRequire = require("./lazyRequire")(require);
const { io } = require("./app");
const { CARD_TIME, RESYNC_EVERY } = require("./constants");
const match = require("./match");
const view = require("./view");
const TimeStop = require("./timeStop");

function clearPhaseTimer() {
  // ตาเดินถูกพัก (ตี/ฉากสกิล/จบตัว) — จดเวลาที่เหลือไว้ให้ระบบคู่/เดินต่อหลังจบตากลับมาเล่นต่อ (action.resumeAction)
  if (match.gameState === "ACTION" && match.phaseTimerId) match.actionLeft = match.timeLeft;
  if (match.phaseTimerId) clearInterval(match.phaseTimerId);
  match.phaseTimerId = null;
}
// seconds เป็นเศษได้ (เช่น ORDER 6.5 วิ): timeLeft ปัดขึ้นเป็นจำนวนเต็ม แล้ว tick แรกมาหลังเศษนั้น (500ms)
//  จากนั้นนับถอยหลังทีละ 1 วิตามเดิม → หมดเวลาพอดี seconds · จำนวนเต็มทำงานแบบเดิมทุกอย่าง
function startPhaseTimer(seconds, onExpire) {
  clearPhaseTimer();
  const fracMs = Math.round((seconds - Math.floor(seconds)) * 1000);
  match.timeLeft = Math.ceil(seconds);
  const tick = () => {
    match.timeLeft--;
    if (match.timeLeft <= 0) {
      clearPhaseTimer();
      // ผลที่ลงทีหลังในฉาก (สกิล/ตีปกติ) ถูกหยุดเวลาตัด = ย้อนไปจุดเริ่มคำสั่งของตานี้ (server/timeStop.js)
      try { onExpire(); } catch (err) { if (!TimeStop.catchInterrupt(err)) lazyRequire("./recover").afterError(err, "phaseTimer"); } // ฉากพัง = ไปต่อ ไม่ค้างทั้งห้อง (server/recover.js)
    }
    // ทุกวินาที client ต้องการแค่ตัวเลขนับถอยหลัง — ส่ง "tick" (ไม่กี่ไบต์) แทน state ตัวเต็ม
    //  (state ตัวเต็มมีคำอธิบายสกิลของผู้เล่นทุกคน ~10 KB/คน = bandwidth มหาศาลถ้ายิงทุกวินาที)
    //  ยังคง broadcast ตัวเต็มทุก ๆ RESYNC_EVERY วิ เป็นตาข่ายกันเหนียว เผื่อมีจุดไหนแก้ state
    //  แล้วลืมเรียก broadcastState() เอง (เดิมตัวจับเวลากลบให้ภายใน 1 วิ)
    else if (match.timeLeft % RESYNC_EVERY === 0) view.broadcastState();
    else io.emit("tick", match.timeLeft);
  };
  if (fracMs <= 0) { match.phaseTimerId = setInterval(tick, 1000); return; }
  // clearInterval (clearPhaseTimer) ล้าง setTimeout ได้ด้วยใน Node
  const first = setTimeout(() => {
    tick();
    if (match.phaseTimerId === first) match.phaseTimerId = setInterval(tick, 1000); // ยังเป็นตัวจับเวลาของเรา (ไม่หมด/ไม่ถูกแทน)
  }, fracMs);
  match.phaseTimerId = first;
}
// เวลาของเฟสจั่วการ์ดในเทิร์นนี้
function cardPhaseSeconds() {
  return CARD_TIME;
}
