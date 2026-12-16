// ============================================================
//  บันทึกสถานะย้อนหลังรายเทิร์น — ระบบกลาง (ต้นแบบ โทคิซากิ คุรุมิ · GRID_PLAN §7.50 · GAME_SYSTEM §74)
//
//  จดภาพทั้งแมตช์ (TimeStop.snapshot — ผู้เล่นทุกคน + ฟิลด์ match ยกเว้นตัวจับเวลา/คิวฉาก) ตอนต้นเทิร์นก่อนผลต้นเทิร์นใดๆ
//   (phases/draw.js dealRound เรียก capture() ก่อน roundNumber++) — ภาพของเทิร์น R = สภาพ "ตอนเริ่มเทิร์น R"
//  ใช้: Vav (เป้าคนเดียวกลับเป็นสภาพเมื่อ 1 เทิร์นก่อน) · Het (ร่างแยกจากสภาพ 1 และ 2 เทิร์นก่อน) · Yud Bet (ย้อนทั้งเกม 5 เทิร์น)
//  เก็บไว้ที่ตัวแปรระดับโมดูล (ไม่ใส่ใน match — snapshot ของ match จะได้ไม่จดตัวเองซ้อน) · จดเฉพาะแมตช์ที่มีคนใช้ได้ (wanted)
// ============================================================
Object.assign(module.exports, { capture, entryAt, playerAt, rounds, clear });

const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");

const KEEP = 7; // ย้อนได้ไกลสุด 5 เทิร์น (Yud Bet) + กันเผื่อ
module.exports.KEEP = KEEP;
let book = []; // [{ round, snap }] เรียงจากเก่าไปใหม่

// แมตช์นี้มีคนที่ใช้บันทึกนี้ได้ไหม — คุรุมิ หรือเจ้าหญิง Echo (สวมร่างคุรุมิได้ทุกเมื่อ)
function wanted() {
  const CHAR_HOOKS = lazyRequire("../characters/index");
  return Object.values(match.players).some((p) => !p.summon && (p.characterId === "tokisaki_kurumi" || CHAR_HOOKS.echo.baseId(p) === "echo"));
}
// จดภาพของเทิร์นที่กำลังจะเริ่ม (round = roundNumber + 1) — เรียกก่อน dealRound เพิ่มเลขเทิร์น
function capture() {
  const round = (match.roundNumber || 0) + 1;
  // แมตช์ใหม่ / ถูกย้อนเลขเทิร์น = ภาพที่เลขเทิร์นตั้งแต่นี้ขึ้นไปใช้ไม่ได้แล้ว
  book = book.filter((e) => e.round < round);
  if (!wanted()) { book = []; return; }
  book.push({ round, snap: lazyRequire("./timeStop").snapshot() });
  while (book.length > KEEP) book.shift();
}
function entryAt(round) { return book.find((e) => e.round === round) || null; }
// สำเนาระเบียนผู้เล่น id ตอนเริ่มเทิร์น round (null = ไม่มีบันทึก)
function playerAt(id, round) {
  const e = entryAt(round);
  const s = e && e.snap.players[id];
  return s ? lazyRequire("./timeStop").clonePlain(s) : null;
}
function rounds() { return book.map((e) => e.round); }
function clear() { book = []; }
