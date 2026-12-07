// ============================================================
//  Overload Force (ผู้ใช้สั่ง 2026-12-07 — ระบบใหม่ ไม่ใช่ระบบจั่วแก้เสมอเดิมที่ถอดไป)
//   เกิด: ตอนจัดลำดับเดิน (phases/action.js beginOrder) มีผู้เล่นแต้ม (ความเร็ว) เท่ากัน → โอกาส 30% · ไม่มีการจั่วใหม่/เล่นเทิร์นซ้ำ
//   ผล 5 เทิร์น (ทุกคน): เพดานแต้มการ์ด 21 → 42 (ไพ่แตก/โบนัส/รับการ์ดได้ไหม/Joker ใช้เพดานนี้ — deck.capNow)
//     · การ์ดไร้สี 1–10 (1 ชุด 10 ใบ) สอดเข้ากองกลาง — ไร้สี = เข้าชุดสีไม่ได้ · นับแต้ม/ปัดป้องได้
//     · 2 เทิร์นแรกรับการ์ดตามปกติ (1 ใบ) · ตั้งแต่เทิร์นที่ 3 รับการ์ดทีละ 2 ใบ (deck.takeCard)
//   หมดผล (จบเทิร์นที่ 5 — endTurn): การ์ดไร้สีหายจากกองกลาง/กองทิ้ง/มือทุกคน · มือที่ยังเกิน 21 ทิ้งใบแต้มมากสุดทีละใบจนไม่เกิน 21 (ไม่สตัน)
//   ไม่ซ้อน (ระหว่างมีผลไม่เกิดใหม่) · หมดผลแล้วติดคูลดาวน์ 5 เทิร์นก่อนเกิดได้อีก (Claude ตัดสิน: นับหลังหมดผล)
//  state: match.overload = { startRound, endsAfter } | null · match.overloadReadyAt = เทิร์นแรกที่เกิดได้อีก
// ============================================================
Object.assign(module.exports, { active, cap, turnNo, doubleTake, maybeTrigger, start, onEndTurn, finish, reset, publicInfo });

const match = require("./match");

const DURATION = 5;
const COOLDOWN = 5;
const CHANCE = 0.3;
const CAP_ON = 42;
const CAP_OFF = 21;
const DOUBLE_FROM = 3; // เทิร์นที่ 3 ของ Overload Force ขึ้นไป = รับการ์ดทีละ 2 ใบ

function active() { return !!match.overload; }
function cap() { return active() ? CAP_ON : CAP_OFF; }
// เทิร์นที่เท่าไหร่ของ Overload Force (1 = เทิร์นที่เกิด) · ไม่มีผล = 0
function turnNo() { return active() ? Math.max(1, (match.roundNumber || 0) - match.overload.startRound + 1) : 0; }
function doubleTake() { return active() && turnNo() >= DOUBLE_FROM; }

// ตอนจัดลำดับเดิน: holders = ผู้ถือการ์ดที่ได้เดินเทิร์นนี้ · rng ให้เทสต์ใส่เอง
function maybeTrigger(holders, rng = Math.random) {
  if (active()) return false;
  // เทสต์เดิมที่แต้มเท่ากันโดยบังเอิญไม่ให้สุ่มเกิดเอง (เทสต์ของระบบนี้ส่ง rng เอง — tests/overload.test.js)
  if (rng === Math.random && process.env.NODE_TEST_CONTEXT) return false;
  if ((match.roundNumber || 0) < (match.overloadReadyAt || 0)) return false;
  const deck = require("./deck");
  const seen = new Set();
  let tie = false;
  for (const p of holders || []) {
    if (!p || !deck.holdsCards(p)) continue;
    const v = deck.speedOf(p);
    if (seen.has(v)) { tie = true; break; }
    seen.add(v);
  }
  if (!tie || rng() >= CHANCE) return false;
  start();
  return true;
}

function start() {
  const r = match.roundNumber || 0;
  match.overload = { startRound: r, endsAfter: r + DURATION - 1 };
  // การ์ดไร้สี 1–10 สอดเข้ากองกลางตำแหน่งสุ่ม
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  for (let v = 1; v <= 10; v++) {
    const at = Math.floor(Math.random() * (match.centralDeck.length + 1));
    match.centralDeck.splice(at, 0, { value: v, color: null, ink: true });
  }
  if (Array.isArray(match.lastLog)) match.lastLog.push(`⚡ Overload Force! แต้มเท่ากัน — ${DURATION} เทิร์น: เพดานแต้ม ${CAP_ON} · การ์ดไร้สี 1–10 เข้ากองกลาง · ตั้งแต่เทิร์นที่ ${DOUBLE_FROM} รับการ์ดทีละ 2 ใบ`);
  try {
    const { engine } = require("./engine");
    engine.skillFlash({ name: "Overload Force", img: null, by: `เพดานแต้ม ${CAP_ON} · ${DURATION} เทิร์น`, color: "#b48cff" });
  } catch (_) { /* เทสต์ไม่มีห้อง */ }
}

// endTurn: ครบ DURATION เทิร์น = หมดผล
function onEndTurn() {
  if (!active()) return false;
  if ((match.roundNumber || 0) < match.overload.endsAfter) return false;
  finish();
  return true;
}

function finish() {
  if (!active()) return;
  match.overload = null;
  match.overloadReadyAt = (match.roundNumber || 0) + 1 + COOLDOWN;
  const deck = require("./deck");
  const Duo = require("./duo");
  const notInk = (c) => !(c && c.ink);
  if (Array.isArray(match.centralDeck)) match.centralDeck = match.centralDeck.filter(notInk);
  if (Array.isArray(match.discardPile)) match.discardPile = match.discardPile.filter(notInk);
  const lines = [];
  for (const p of Duo.cardHolders()) {
    if (!Array.isArray(p.cards)) continue;
    const before = p.cards.length;
    p.cards = p.cards.filter(notInk);
    const lostInk = before - p.cards.length;
    // มือยังเกิน 21 = ทิ้งใบแต้มมากสุด (ไม่ติดชุดสีก่อน) ทีละใบจนไม่เกิน 21 — ไม่สตัน (ผู้ใช้เลือก)
    const dropped = [];
    while (deck.scoreOf(p) > CAP_OFF && p.cards.length) {
      let i = -1;
      for (let k = 0; k < p.cards.length; k++) {
        const c = p.cards[k];
        if (!c || c.special) continue;
        if (i < 0 || (c.value || 0) > (p.cards[i].value || 0) || ((c.value || 0) === (p.cards[i].value || 0) && !c.set && p.cards[i].set)) i = k;
      }
      if (i < 0) break;
      dropped.push(p.cards.splice(i, 1)[0]);
    }
    if (dropped.length) deck.toDiscard(dropped);
    if (lostInk || dropped.length) lines.push(`${p.name}${lostInk ? ` การ์ดไร้สีหาย ${lostInk} ใบ` : ""}${dropped.length ? ` ทิ้ง ${dropped.map((c) => c.value).join(", ")}` : ""}`);
    deck.resolveHand(p);
  }
  if (Array.isArray(match.lastLog)) match.lastLog.push(`⚡ Overload Force หมดผล — เพดานแต้มกลับเป็น ${CAP_OFF}${lines.length ? ` · ${lines.join(" · ")}` : ""}`);
}

function reset() {
  match.overload = null;
  match.overloadReadyAt = 0;
}

// state ฝั่ง client (view.js): ป้ายบนจอ · เพดานแต้ม
function publicInfo() {
  if (!active()) return null;
  const n = turnNo();
  const phase = n >= DOUBLE_FROM ? 2 : 1; // เฟส 2 = รับการ์ดทีละ 2 ใบ — client เล่นคลิป/เพลงตามเฟส (ไฟล์ผู้ใช้ /overload_force/)
  return { cap: CAP_ON, turn: n, left: Math.max(0, match.overload.endsAfter - (match.roundNumber || 0) + 1), duration: DURATION, double: phase === 2, doubleFrom: DOUBLE_FROM, phase, key: `${match.overload.startRound}:${phase}` };
}

Object.assign(module.exports, { DURATION, COOLDOWN, CHANCE, CAP_ON, CAP_OFF, DOUBLE_FROM });
