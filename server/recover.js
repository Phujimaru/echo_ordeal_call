// กู้แมตช์ที่หยุดกลางทาง: โค้ดโยน error ในฉาก/ตัวจับเวลา/คำสั่งผู้เล่น หลังนาฬิกาถูกล้างไปแล้ว = ไม่มีอะไรพาเกมเดินต่อ (จอค้างทั้งห้อง)
//  เรียก afterError(err, ที่ไหน) ทุกจุดที่จับ error ของเกม — นาฬิกายังเดินอยู่ = แค่บันทึก · ไม่มีนาฬิกา = ล้างฉากที่ค้างแล้วไปต่อ
//   ยังมีคนในลำดับเดิน → คนถัดไป · ยังไม่จัดลำดับ → จัดลำดับเดิน · พังซ้ำเกิน MAX_TRIES ครั้งติดกัน → ขึ้นเทิร์นใหม่
Object.assign(module.exports, { afterError, stalled });

const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");

const RETRY_SECONDS = 1;
const MAX_TRIES = 3;
const IDLE = new Set(["LOBBY", "TEAM_MODE", "CHAR_SELECT", "GAMEOVER"]);
let tries = { round: -1, n: 0 };

function stalled() { return !IDLE.has(match.gameState) && !match.phaseTimerId; }
function afterError(err, where) {
  console.error(`[${where}] error ระหว่างแมตช์:`, err);
  if (!stalled()) return false;
  clearScene();
  match.lastLog.push("⚠️ ฉากผิดพลาด — ข้ามไปต่อ");
  tries = tries.round === match.roundNumber ? { round: tries.round, n: tries.n + 1 } : { round: match.roundNumber, n: 1 };
  lazyRequire("./timers").startPhaseTimer(RETRY_SECONDS, proceed);
  lazyRequire("./view").broadcastState();
  return true;
}
// ของที่ค้างจากฉากที่พัง
function clearScene() {
  match.parryAsk = null; match.cardAsk = null; match.strikeCard = null;
  match.voiceHold = null; match.fxHold = null; match.hitFxHold = null;
  match.cutsceneQueue = []; match.cutsceneInfo = null; match.afterCutscene = []; match.skillBeats = [];
  match.flowWanted = false; match.flowHandoff = null; match.effectSourceId = null;
  match.strikeDepth = 0; match.dotTick = false; match.reflecting = false;
  match.gameState = "ATTACKING"; // เฟสที่กดอะไรไม่ได้ ระหว่างรอไปต่อ
}
function proceed() {
  if (tries.n > MAX_TRIES) { lazyRequire("./phases/draw").dealRound(); return; }
  const action = lazyRequire("./phases/action");
  if (match.turnOrder.length) action.nextActor();
  else action.beginOrder();
}
