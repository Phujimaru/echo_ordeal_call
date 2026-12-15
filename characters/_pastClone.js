// ============================================================
//  ร่างแยกจากอดีตที่เป็นตัวละครเต็มตัว (summon.full) — ต้นแบบ Het ของคุรุมิ (ผู้ใช้ 2026-12-15 "ทำให้ร่างแยกใช้สกิลได้" · GRID_PLAN §7.50)
//  ระเบียนร่างแยกใช้ characterId จริง + สถานะเฉพาะตัวจากภาพในอดีต (server/timeLedger.js) → ฮุค/สกิลทุกช่องของตัวละครทำงานบนร่างแยก
//  ฮุคของตัวละครเช็คตัวตนด้วย isX(p) = `characterId === ID && (!p.summon || p.summon.full)` — ตัวละครใหม่ต้องเขียนแบบนี้
// ============================================================
// ไม่ก๊อปจากภาพอดีต: การเชื่อมต่อ/ตัวตน · ของที่ใช้ร่วมกับเจ้าของ (getter) · ค่าที่ร่างแยกตั้งเอง · ความสัมพันธ์กับคนอื่น
const SKIP = new Set([
  "id", "name", "socketId", "connected", "sessionToken", "teamId", "teamConfirmed", "position", "customColor", "avatar", "img", "ready", "rematch",
  "modeVote", "modeWorld", "autoTakeCard", "takeCard", "statsKey", "duoOf", "duoWith", "echoClone", "summon",
  "skillPoints", "gold", "inventory", "cards", "whistleReady", "charms",
  "hp", "armor", "shield", "tempHp", "tempHpTurns", "alive", "result", "pos", "dim", "dimGhost", "boardSize", "corpse", "corpseKeeper", "mountId",
  "skillUsedRound", "didAttackRound", "wasAttacked", "taunt", "qte", "kuYud", "kuTetWith", "kuVav", "bustPending", "locked", "busted",
]);
// สถานะเฉพาะตัวที่ผูกกับของบนกระดาน/ฉากที่ค้างอยู่ — ร่างแยกเริ่มแบบไม่มี (ของจริงยังเป็นของร่างหลัก ก๊อปมา = ของซ้ำสองชุด)
const RESET = {
  gyro: () => ({ balls: [], pending: null }),
  diego: () => ({ nets: [], armedRound: 0, pendingNormal: false, stopping: false, stopKind: null, stopUses: 0 }),
  dio: () => ({ pending: 0, pendingRound: 0, stopping: false, actions: 0, knives: 0, duelPending: false, duelFoe: null, duel: null, lastUsed: false, clip6: false, want6: false }),
  kyo: () => ({ wires: [], flings: null }),
  law: () => ({ room: null, objects: [], marks: [], rocks: [], armed: null }),
  ophy: () => ({ nodes: [], drops: [], counterQ: [], lockIn: null, calc: null, fx: null }),
  giorno: () => ({ loop: {}, clipNext: null, clipNow: false, arrowWait: 0 }),
  armstrong: () => ({ stance: null, guardCmd: null, hold: null, counterQ: null, flowQueued: false, landing: false, qte: null }),
  kim: () => ({ stance: null, clash: null, counterQ: null, flowQueued: false, mark: null, markRoll: null, snap: null }),
  chaika: () => ({ firing: null, aim: null, recoilPending: null, deathPending: false }),
  naruhodo: () => ({ scout: null, objection: null }),
};
function copyPast(c, past) {
  for (const [k, v] of Object.entries(past || {})) {
    if (SKIP.has(k) || k === "statuses" || k === "statusAmt" || k === "characterId") continue;
    c[k] = structuredClone(v);
  }
  for (const [k, make] of Object.entries(RESET)) if (c[k] && typeof c[k] === "object") Object.assign(c[k], make());
}
module.exports = { SKIP, RESET, copyPast };
