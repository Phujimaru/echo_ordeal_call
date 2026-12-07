// HUNT OR BE HUNT — ช่วงปัดป้องทั้งสนามของ Origin (ผู้ใช้ตัดสิน 2026-12-07 · GAME_SYSTEM §72)
//  เริ่ม: คู่ศัตรู A กับ B ปัดกันคนละครั้ง (A ปัดการโจมตีของ B ได้ → ทีหลัง B ปัดการโจมตีของ A ได้) → ทั้งสนามเข้าช่วง Hunt
//  ระหว่างช่วง: ทุกคนปัดสำเร็จ = ไม่เสียการ์ด (ปัดพลาดยังเสียการ์ด + โดนตามเดิม) · ไม่มีการสวนกลับเพิ่ม
//   · เพลง "Hunt or Be Hunted" เล่นหลังฉากแจ้งเตือนจบ — ไม่มีเพลงไหนทับ รวมเพลงท่าไม้ตาย (client audioPolicy)
//  จบ: 2 เทิร์นติดกันไม่มีใครปัดสำเร็จ (ไม่มีใครปัด หรือปัดพลาดหมด) — ตัดสินตอนจบเทิร์น
//  เฉพาะ Origin (การเดินทาง ffa/duo/trio บนโลก earth — ไม่ใช่สนาม Eos)
//  เรื่องที่ Claude ตั้ง: การปัดที่จุดชนวนก็ไม่เสียการ์ด · ปัดของแต่ละคู่จำข้ามภูมิภาคจนช่วง Hunt เกิด แล้วล้างทั้งหมดตอนช่วงจบ
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, { reset, enabled, active, onParry, onEndTurn, publicInfo });

const match = require("./match");

const QUIET_TURNS = 2; // เทิร์นติดกันที่ไม่มีใครปัดสำเร็จ → จบ

function reset() {
  match.hunt = null;      // { seq, a, b, startRound, lastOk } ช่วงที่กำลังเกิด
  match.huntPairs = {};   // "id1|id2" → id ของคนที่ปัดได้ล่าสุดในคู่นั้น (ก่อนช่วง Hunt เกิด)
  match.huntSeq = match.huntSeq || 0;
}

function enabled() {
  const Journey = require("../characters/_journey");
  return Journey.active(require("./engine").engine) && match.world !== "eos";
}
function active() { return !!match.hunt; }

const pairKey = (x, y) => (x < y ? `${x}|${y}` : `${y}|${x}`);

// server/parry.js resolve: t ปัดการโจมตีของ attacker · ok = ปัดสำเร็จ → คืน true = ไม่เสียการ์ดใบที่ใช้ปัด
function onParry(t, attacker, ok) {
  if (!ok || !t || !attacker || !enabled()) return false;
  const round = match.roundNumber || 0;
  if (match.hunt) { match.hunt.lastOk = round; return true; }
  if (!match.huntPairs) match.huntPairs = {};
  const key = pairKey(t.id, attacker.id);
  // คนที่ตีมาตอนนี้เคยปัดการโจมตีของ t ได้ = ปัดกันคนละครั้ง → เริ่มช่วง Hunt
  if (match.huntPairs[key] === attacker.id) {
    match.huntSeq = (match.huntSeq || 0) + 1;
    match.hunt = { seq: match.huntSeq, a: attacker.id, b: t.id, startRound: round, lastOk: round };
    match.huntPairs = {};
    match.lastLog.push(`⚔️ HUNT OR BE HUNT — ${attacker.name} กับ ${t.name} ปัดกันไปมา! ทั้งสนามปัดสำเร็จไม่เสียการ์ด`);
    return true;
  }
  match.huntPairs[key] = t.id;
  return false;
}

// phases/endTurn.js — จบเทิร์นที่ 2 ติดกันที่ไม่มีใครปัดสำเร็จ = จบช่วง
function onEndTurn() {
  const h = match.hunt;
  if (!h) return;
  if ((match.roundNumber || 0) - h.lastOk >= QUIET_TURNS || !enabled()) {
    match.hunt = null;
    match.huntPairs = {};
    match.lastLog.push("⚔️ HUNT OR BE HUNT จบ — ไม่มีใครปัดสำเร็จ 2 เทิร์น");
  }
}

// state.hunt (view.js) — client: ฉากแจ้งเตือน (seq ใหม่) · ป้ายค้าง · เพลง
function publicInfo() {
  const h = match.hunt;
  if (!h) return null;
  const left = Math.max(1, Math.min(QUIET_TURNS, h.lastOk + QUIET_TURNS + 1 - (match.roundNumber || 0)));
  return { seq: h.seq, a: h.a, b: h.b, turnsLeft: left };
}
