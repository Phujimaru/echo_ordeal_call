// การ์ด = ความเร็ว (ระบบใหม่ 2026-12-03 — UPGRADE_PLAN.md "ระบบการ์ดใหม่ — สเปกลงโค้ด" · GAME_SYSTEM §4)
//  มือสะสมข้ามเทิร์น · ไม่มีช่วงจั่วไพ่ · รับการ์ด 1 ใบตอนจบตาตัวเอง (เลือกได้) · แต้มรวม = ความเร็ว (จัดลำดับเดิน)
//  21 พอดี = โบนัส (มือค้างที่ 21) · เกิน 21 = แตก (ทิ้งทั้งมือ + สตันเทิร์นถัดไป + ได้การ์ดใหม่ 1 ใบต้นเทิร์นนั้น)
//  โจมตีปกติ = ทิ้งการ์ด 1 ใบที่เลือก · ชุดสีเดียวกัน 3 ใบ กดใช้เองในตาตัวเอง
//  กองกลาง 43 ใบ + กองทิ้ง ใช้ร่วมกันทั้งแมตช์ (กองกลางหมด = สับกองทิ้งกลับ) · K/Q/Joker ทำงานแล้วสอดกลับกองกลาง
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  cardPointsOf, spendCard,
  canonicalDeckCards, cardKey, buildCentralDeck, resetMatchDeck, drawFromCentralDeck, drawCardFor, drawInitialCard,
  drawToScore, calculateScore, checkBlueTrigger, onCardDrawn, applyLockColorTriggers,
  fortuneTargetList, scoreCap, scoreOf, bustedOf, speedOf,
  holderOf, holdsCards, canTake, takeCard, resolveHand, discardCard, discardForAttack, needsCardToStrike, turnCardOf, flushTurnCard,
  useColorSet, setOptions, endOfOwnTurn, roundStartFor, onEndTurn, dealStartHand, ensureHand, clearHand,
  cardSetsOf, syncCardAtk, dropHand, isStrikeSkill, skillNeedsCard, toDiscard, reconcile,
});

const match = require("./match");
const combat = require("./combat");
const shop = require("./shop");
const Duo = require("./duo");
const CHAR_HOOKS = require("../characters/index");

const CARD_COLORS = ["red", "blue", "green", "yellow"];
const CAP = 21;
const SET_SIZE = 2; // ชุดสี 2 ใบ (ผู้ใช้ 2026-12-08 — เดิม 3)
const SET_TURNS = 3;          // บัฟชุดเหลือง/แดง อยู่ 3 เทิร์น (นับตอนจบเทิร์น) — ไม่ผูกกับการ์ดแล้ว
const BLUE_RESIST_TURNS = 2;  // ชุดฟ้า: ต้านสถานะผิดปกติ 2 เทิร์น (ผู้ใช้สั่ง 2026-12-03)
const BONUS21_TURNS = 2;      // โบนัส 21: พลังโจมตี +1 และต้านสถานะ 2 เทิร์น
const BONUS21_SP = 2;
const KING_GOLD = 10;
const HASTE_SPEED = 5;         // ยาเร่ง (server/shop.js): ความเร็ว +5 เทิร์นถัดไป (ผู้ใช้ 2026-12-06 · ตัวเลข Claude ตั้ง)
const COLOR_NAME = { red: "แดง", blue: "ฟ้า", green: "เขียว", yellow: "เหลือง" };
const COLOR_ICON = { red: "🔴", blue: "🔵", green: "🟢", yellow: "🟡" };

// ============================================================
//  กอง
// ============================================================
// รายชื่อการ์ดทั้ง 43 ใบแบบไม่สับ (ลำดับคงที่) — แม่แบบของสมุดการ์ด (deckLedger)
function canonicalDeckCards() {
  const deck = [];
  for (let v = 1; v <= 10; v++) for (const color of CARD_COLORS) deck.push({ value: v, color });
  deck.push({ special: "king" }, { special: "queen" }, { special: "joker" });
  return deck;
}
function cardKey(c) { return c.special || `${c.value}-${c.color}`; }
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function buildCentralDeck() { return shuffle(canonicalDeckCards()); }
// เริ่มแมตช์: กองกลางใหม่ 43 ใบ + กองทิ้งว่าง
function resetMatchDeck() {
  match.centralDeck = buildCentralDeck();
  match.discardPile = [];
}
// การ์ดกลับลงกอง: ล้างป้ายที่ติดในมือ (ชุดสี / Ophy นับแล้ว)
function bare(c) {
  // เงาสะท้อนไพ่: การ์ดที่สีหายกลับลงกองด้วยสีเดิม (twinColor) — สมุดการ์ด/กองกลางไม่เพี้ยน
  if (c.special) return { special: c.special };
  // ยาเปลี่ยนสี: กลับลงกองด้วยสีที่พิมพ์มาจริง (origColor) — กองไม่มีการ์ดซ้ำ (บัค 2026-12-08)
  return { value: c.value, color: c.origColor || c.twinColor || c.color };
}
function toDiscard(cards) {
  if (!Array.isArray(match.discardPile)) match.discardPile = [];
  for (const c of cards) if (c && !c.copy) match.discardPile.push(bare(c)); // c.copy = สำเนามือในอดีต (ร่างแยก Het) — ไม่ใช่การ์ดของกองนี้
  refillIfOnlySpecials();
}
// การ์ดพิเศษทำงานแล้ว: สอดกลับกองกลางตำแหน่งสุ่ม
function returnToDeck(c) {
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  const at = Math.floor(Math.random() * (match.centralDeck.length + 1));
  match.centralDeck.splice(at, 0, bare(c));
}
// กองกลางไม่มีใบที่เข้าเงื่อนไข = สับกองทิ้งกลับเข้ากองกลางแล้วลองใหม่ (ครั้งเดียว)
function refillFromDiscard() {
  if (!Array.isArray(match.discardPile) || !match.discardPile.length) return false;
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  match.centralDeck.push(...match.discardPile.splice(0));
  shuffle(match.centralDeck);
  if (Array.isArray(match.lastLog)) match.lastLog.push("🔄 สับกองทิ้งกลับเข้ากองกลาง");
  return true;
}
// กองกลางไม่เหลือการ์ดตัวเลข (เหลือแต่ K/Q/Joker หรือว่าง) = สับกองทิ้งรวมกลับทันที (ผู้ใช้ 2026-12-04 — ไม่ให้คนรับถัดไปได้การ์ดพิเศษแน่นอน)
function refillIfOnlySpecials() {
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  if (match.centralDeck.some((c) => c && !c.special)) return false;
  return refillFromDiscard();
}
// หลังมือของใครถูกย้อนเวลา (คุรุมิ: Yud Bet / Vav / Dalet): กองกลางนับต่อจากตอนนี้ ไม่ย้อน (ผู้ใช้ 2026-12-15)
//  การ์ดที่กลับมาอยู่ในมือ = เอาออกจากกองทิ้งก่อน แล้วค่อยกองกลาง · การ์ดที่ไม่อยู่ที่ไหนเลย = ลงกองทิ้ง → ครบ 43 ใบ สับกลับได้ตามปกติ
function reconcile() {
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  if (!Array.isArray(match.discardPile)) match.discardPile = [];
  const keyOf = (c) => cardKey(bare(c));
  const held = new Set();
  for (const p of Object.values(match.players)) {
    if (Duo.isPartner(p) || (p.summon && !p.summon.ownHand) || !Array.isArray(p.cards)) continue;
    for (const c of p.cards) if (c && !c.copy) held.add(keyOf(c));
  }
  const seen = new Set(held);
  const keepNew = (c) => { const k = keyOf(c); if (seen.has(k)) return false; seen.add(k); return true; };
  match.centralDeck = match.centralDeck.filter(keepNew);
  match.discardPile = match.discardPile.filter(keepNew);
  for (const c of canonicalDeckCards()) if (!seen.has(cardKey(c))) (c.special ? match.centralDeck : match.discardPile).push(c);
  refillIfOnlySpecials();
}
// สุ่มดึง 1 ใบออกจากกองกลาง โดยเลือกจาก index ที่ผ่าน predicate (คืน null ถ้าไม่มีใบให้จั่วแม้สับกองทิ้งแล้ว)
function drawFromCentralDeck(predicate) {
  if (!Array.isArray(match.centralDeck)) match.centralDeck = [];
  const pick = () => {
    const idxPool = [];
    for (let i = 0; i < match.centralDeck.length; i++) if (!predicate || predicate(match.centralDeck[i])) idxPool.push(i);
    if (!idxPool.length) return null;
    return match.centralDeck.splice(idxPool[Math.floor(Math.random() * idxPool.length)], 1)[0];
  };
  refillIfOnlySpecials();
  const c = pick() || (refillFromDiscard() ? pick() : null);
  refillIfOnlySpecials();
  return c;
}
function drawCardFor(p) {
  if (!p || !(p.alive || Duo.inGame(p))) return null; // ระบบคู่: เจ้าของที่ล้มขณะคู่ยังอยู่ยังรับการ์ดได้
  // บัค 2026-12-08 (ผู้ใช้: "การ์ดน้อย เพื่อนได้แต่การ์ดพิเศษ"): K/Q/Joker ใช้แล้วสอดกลับกองกลางเสมอ แต่การ์ดเลขไปค้างในมือ/กองทิ้ง
  //  กองกลางยิ่งบาง สัดส่วนการ์ดพิเศษยิ่งสูง (เหลือเลข 1 ใบ = ได้การ์ดพิเศษ 75%) → นับการ์ดเลขในกองทิ้งรวมด้วยตอนทอยว่าจะได้การ์ดพิเศษไหม
  //  (สัดส่วนเท่ากองเต็ม) · ไม่ได้การ์ดพิเศษ = จั่วการ์ดเลข (กองกลางไม่มีเลขเหลือ = สับกองทิ้งกลับ)
  const central = Array.isArray(match.centralDeck) ? match.centralDeck : [];
  const specials = central.filter((c) => c && c.special).length;
  const numbers = central.filter((c) => c && !c.special).length + (Array.isArray(match.discardPile) ? match.discardPile.filter((c) => c && !c.special).length : 0);
  if (specials && Math.random() < specials / (specials + numbers)) return drawFromCentralDeck((c) => !!c.special);
  return drawFromCentralDeck((c) => !c.special) || drawFromCentralDeck(null);
}
// การ์ดเริ่มมือ / หลังไพ่แตก: ห้ามเป็นการ์ดพิเศษ
function drawInitialCard() {
  return drawFromCentralDeck((card) => !card.special);
}

// ============================================================
//  แต้ม = ความเร็ว
// ============================================================
function calculateScore(cards) {
  let base = 0;
  for (const c of cards || []) if (c && !c.special) base += c.value || 0;
  return base;
}
function scoreCap() { return CAP; }
function scoreOf(p) { return calculateScore(p && p.cards); }
// มือที่ค้างเกิน 21 ไม่มีแล้ว (แตกทันที) — เหลือไว้ให้โค้ด/ตัวละครเดิมเรียกได้
function bustedOf(p) { return scoreOf(p) > CAP; }
// แต้มการ์ด (ที่โชว์บนกระดาน): การ์ดจริง (Joker = 21 เฉพาะเทิร์นที่จอง) + ไพ่ลับในแขนเสื้อ +3 เกิน 21 ได้ถึง CARD_BONUS_CAP
//  ไพ่แตก/โบนัส 21/รับการ์ดได้ไหม ยังนับเฉพาะการ์ดจริง (scoreOf) — ผู้ใช้ 2026-12-07
const CARD_BONUS_CAP = 24;
function cardPointsOf(p) {
  if (!p) return 0;
  const base = p.jokerRound === match.roundNumber ? CAP : scoreOf(p);
  const bonus = require("./charms").cardBonus(p);
  return bonus > 0 ? Math.min(CARD_BONUS_CAP, base + bonus) : base;
}
// ความเร็วที่ใช้จัดลำดับ = แต้มการ์ด + ยาเร่ง
function speedOf(p) {
  if (!p) return 0;
  // + ยาเร่ง (ร้านยา: เทิร์นถัดจากที่ดื่ม +HASTE_SPEED)สายฟ้า (server/charms.js)
  const haste = p.hasteRound === match.roundNumber ? HASTE_SPEED : 0;
  // + ฮุค broadcast speedShift(engine, p) → แต้มทิพ ± (คุรุมิ: Aleph +3 / Bet −3 — ไม่แตะไพ่ · เกิน 21 ได้ · ต่ำสุด 0)
  const shift = combat.sumHook("speedShift", require("./engine").engine, p);
  return Math.max(0, cardPointsOf(p) + haste + shift);
}

// ============================================================
//  ผู้ถือการ์ด
// ============================================================
// ผู้ถือมือของยูนิตนี้: ระบบคู่ = เจ้าของ · ยูนิตที่ถูกเรียก = ไม่มี (ไม่ถือการ์ด)
//  summon.ownHand = ยูนิตที่ถือมือของตัวเอง (ร่างแยกจากอดีต Het ของคุรุมิ — มือในอดีต · หมด = ตีไม่ได้ · ผู้ใช้ 2026-12-14)
function holderOf(u) {
  if (u && u.summon) return u.summon.ownHand ? u : null;
  if (!u) return null;
  const o = Duo.ownerOf(u);
  return o && !o.summon ? o : null;
}
// การ์ดเข้ามือ 1 ใบ (ไม่ใช่การ์ดพิเศษ) → ฮุค onCardReceived(engine, ผู้ถือ, card) ของตัวละครผู้ถือ (Ophy: ใบละวัตถุดิบ 1 ชิ้น)
function received(p, card) {
  if (!p || !card || card.special) return;
  // ร่างแยกที่ถือมือเอง (Het ของคุรุมิ) ได้การ์ดเลขด้วย 1 ใบทุกครั้งที่ร่างหลักได้ (ผู้ใช้ 2026-12-14)
  if (!p.summon) for (const u of Object.values(match.players)) {
    if (!u.summon || !u.summon.ownHand || !u.alive || u.summon.side !== p.id) continue;
    const c = drawFromCentralDeck((x) => x && !x.special);
    if (c) { u.cards.push(c); match.lastLog.push(`🃏 ${u.name} รับการ์ดตามร่างหลัก`); }
  }
  const h = CHAR_HOOKS[p.characterId];
  if (h && typeof h.onCardReceived === "function") combat.runHook(h, "onCardReceived", require("./engine").engine, p, card);
}
// ฮุค noCards(p) → true = ไม่ถือการ์ดเลย (Master · โจชัวร่างนกฟีนิกซ์)
function holdsCards(p) {
  if (!p || (p.summon && !p.summon.ownHand) || Duo.isPartner(p)) return false;
  const h = CHAR_HOOKS[p.characterId];
  return !(h && typeof h.noCards === "function" && combat.runHook(h, "noCards", p));
}
function cardSetsOf(p) {
  if (!p.cardSets || typeof p.cardSets !== "object") p.cardSets = { red: 0, yellow: 0, b21: 0 };
  return p.cardSets;
}
// พลังโจมตีจากการ์ด (attack.js computeAttackBase อ่าน statusAmt.cardAtkBonus): ชุดแดง +1 · โบนัส 21 +1
function syncCardAtk(p) {
  const s = cardSetsOf(p);
  const n = (s.red > 0 ? 1 : 0) + (s.b21 > 0 ? 1 : 0);
  for (const u of Duo.unitsOf(p)) {
    u.statusAmt = u.statusAmt || {};
    u.statusAmt.cardAtkBonus = u.alive ? n : 0;
  }
}
function aliveUnits(p) { return Duo.unitsOf(p).filter((u) => u.alive); }

// ============================================================
//  รับการ์ด
// ============================================================
// รับการ์ดได้ไหม (ตอนจบตา): ถือการ์ด · ไม่ติดห้ามจั่ว · แต้มยังไม่ถึง 21
function canTake(p) {
  if (!p || !Duo.inGame(p) || !holdsCards(p)) return false;
  if (aliveUnits(p).some((u) => (u.statuses.nodraw || 0) > 0)) return false;
  // ฮุค blocksTakeCard(p) → true = เทิร์นนี้รับการ์ดไม่ได้ (Bamboo-hatted Kim: Yield My Flesh — เดินลำดับแรกแทน)
  if (aliveUnits(p).some((u) => { const h = CHAR_HOOKS[u.characterId]; return !!(h && typeof h.blocksTakeCard === "function" && combat.runHook(h, "blocksTakeCard", u)); })) return false;
  return scoreOf(p) < CAP;
}
// รับการ์ด 1 ครั้ง (ยาโชคลาภ · สภาพชา = ได้ 2 ใบ) → คืนจำนวนใบที่ได้ (การ์ดพิเศษนับด้วย)
function takeCard(p) {
  if (!canTake(p)) return 0;
  let got = 0;
  const unit = Duo.cardUnit(p);
  const take = (card) => {
    if (!card) return;
    got++;
    if (card.special) {
      applySpecial(p, card);
      // มือไม่มีการ์ดเลขเลย = ได้การ์ดเลขอีกใบ (ไม่งั้นตาหน้าตี/ปัดไม่ได้ — บัค 2026-12-08)
      if (!(p.cards || []).some((c) => c && !c.special)) {
        const n = drawInitialCard();
        if (n) { p.cards.push(n); match.lastLog.push(`🃏 ${p.name} รับการ์ด`); received(p, n); }
      }
      return;
    }
    p.cards.push(card);
    match.lastLog.push(`🃏 ${p.name} รับการ์ด`);
    received(p, card);
  };
  // ยาโชคลาภ: ปรับใบที่รับให้แต้มรวมตก 19–21 (ใช้ 1 หน่วย) — ไม่มีใบพอดีเป้าไหนเลย = สุ่มตามปกติ
  if ((unit.statuses.fortune || 0) > 0) {
    unit.statuses.fortune--;
    if (unit.statuses.fortune <= 0) delete unit.statuses.fortune;
    const cur = scoreOf(p);
    let picked = null;
    for (const target of fortuneTargetList(cur)) {
      const need = target - cur;
      if (need < 1 || need > 10) continue;
      const c = drawFromCentralDeck((card) => !card.special && card.value === need);
      if (c) { picked = { target, card: c }; break; }
    }
    if (picked) {
      p.cards.push(picked.card);
      received(p, picked.card);
      got++;
      match.lastLog.push(`🍀 ${p.name} โชคลาภทำงาน — แต้มรวมเป็น ${picked.target}`);
    } else {
      take(drawCardFor(p));
    }
  } else {
    take(drawCardFor(p));
  }
  // สภาพชา: รับ 1 ครั้งได้ 2 ใบ (ใบที่ 2 สุ่มเสมอ · แตกได้)
  if (aliveUnits(p).some((u) => (u.statuses.chaa || 0) > 0) && scoreOf(p) <= CAP) {
    const extra = drawCardFor(p);
    if (extra) {
      match.lastLog.push(`🌀 ${p.name} อยู่ในสภาพชา — ได้การ์ดอีกใบ`);
      take(extra);
    }
  }
  resolveHand(p);
  return got;
}
// การ์ดพิเศษ: ทำงานทันทีครั้งเดียว แล้วกลับกองกลาง (ไม่อยู่ในมือ ไม่นับแต้ม)
function applySpecial(p, card) {
  if (card.special === "king") {
    const g = shop.addGold(p, KING_GOLD);
    match.lastLog.push(g > 0 ? `👑 ${p.name} ได้การ์ดราชา — เหรียญ +${g}` : `👑 ${p.name} ได้การ์ดราชา — เหรียญเต็มแล้ว`);
  } else if (card.special === "queen") {
    const u = Duo.cardUnit(p);
    u.statuses.freecast = Math.max(1, u.statuses.freecast || 0); // ใช้สกิลฟรี 1 ครั้ง — ค้างจนกว่าจะใช้ (NO_TICK_STATUS)
    match.lastLog.push(`👸 ${p.name} ได้การ์ดราชินี — ใช้สกิลฟรี 1 ครั้ง`);
  } else if (card.special === "joker") {
    p.jokerRound = match.roundNumber + 1; // ความเร็ว 21 ในการจัดลำดับเทิร์นถัดไป
    match.lastLog.push(`🃏 ${p.name} ได้การ์ดโจ๊กเกอร์ — ความเร็ว 21 เทิร์นหน้า`);
    bonus21(p, "joker");
  }
  cardFx(p, card.special);
  returnToDeck(card);
}
// หลังมือเปลี่ยน: เกิน 21 = แตก · ขึ้นมาถึง 21 ใหม่ = โบนัส · ชุดสีที่เหลือไม่ครบ = บัฟหาย
function resolveHand(p) {
  if (!p) return;
  if (!Array.isArray(p.cards)) p.cards = [];
  const s = scoreOf(p);
  const cap = CAP;
  if (s > cap) { bust(p); return; }
  if (s === cap && !p.at21) { p.at21 = true; bonus21(p, "hand"); }
  else if (s < cap) p.at21 = false;
  checkSets(p);
}
function bust(p) {
  toDiscard(p.cards);
  p.cards = [];
  p.at21 = false;
  p.bustPending = true;
  const s = cardSetsOf(p);
  const lost = [s.red > 0 && "แดง", s.yellow > 0 && "เหลือง"].filter(Boolean);
  s.red = 0;
  s.yellow = 0;
  syncCardAtk(p);
  match.lastLog.push(`💥 ${p.name} ไพ่แตก — การ์ดในมือหายหมด สตันเทิร์นหน้า${lost.length ? ` · บัฟการ์ด${lost.join("/")}หาย` : ""}`);
  cardFx(p, "bust");
}
// โบนัส 21 พอดี / Joker: ทุกสีทำงานพร้อมกัน
function bonus21(p, why) {
  const s = cardSetsOf(p);
  s.b21 = BONUS21_TURNS;
  syncCardAtk(p);
  for (const u of aliveUnits(p)) {
    combat.applyBuff(u, "resist", 1, BONUS21_TURNS);
    combat.healHp(u, 1);
  }
  combat.addSkill(Duo.cardUnit(p), BONUS21_SP, "card");
  match.lastLog.push(`✨ ${p.name} ${why === "joker" ? "โจ๊กเกอร์" : "21 พอดี"} — พลังโจมตี +1 · ต้านสถานะ ${BONUS21_TURNS} เทิร์น · ฟื้นเลือด 1 · แต้มสกิล +${BONUS21_SP}`);
  cardFx(p, "21");
}
// เอฟเฟกต์การ์ดของผู้เล่น (client: state.cardFx — คิวเหตุการณ์ล่าสุด · seq เพิ่มเรื่อยๆ)
function cardFx(p, kind) {
  match.cardFxSeq = (match.cardFxSeq || 0) + 1;
  match.cardFx = { seq: match.cardFxSeq, id: p.id, kind };
}

// ============================================================
//  ทิ้งการ์ด
// ============================================================
function discardCard(p, index) {
  if (!p || !Array.isArray(p.cards) || !p.cards.length) return null;
  const i = Number.isInteger(index) && index >= 0 && index < p.cards.length ? index : lowestIndex(p.cards);
  const [c] = p.cards.splice(i, 1);
  toDiscard([c]);
  resolveHand(p);
  return c;
}
function lowestIndex(cards) {
  let best = 0;
  for (let i = 1; i < cards.length; i++) if ((cards[i].value || 0) < (cards[best].value || 0)) best = i;
  return best;
}
// โจมตีปกติต้องทิ้งการ์ดไหม: ยูนิตของผู้ถือการ์ด (ยูนิตที่ถูกเรียก / Master ไม่ต้อง)
function needsCardToStrike(u) {
  const h = holderOf(u);
  return !!(h && holdsCards(h));
}
// ---------- การ์ดประจำตา (ผู้ใช้ 2026-12-08) ----------
//  ตาเดินของฝ่ายนี้จะโจมตีกี่ครั้งก็ตาม (ตีปกติ · สกิลทำดาเมจ · ตีรัว · ไถลชน · ยิงยา · กระสุน) ใช้การ์ดใบเดียว
//  ใบแรกที่จ่ายในตา = การ์ดประจำตา (match.turnCards · c.turnCard) ค้างในมือ แต้มไม่เปลี่ยน · ศัตรูปัดเทียบกับใบนี้ทุกครั้ง
//  จบตา (action.finishActor) = ทิ้ง (flushTurnCard) · โดนปัดตั้งแต่ครั้งแรก (keepCard) = ไม่เคยจ่าย ไม่เสีย
function turnHolderOf(u) {
  const a = match.actorId ? match.players[match.actorId] : null;
  const h = holderOf(u);
  return a && h && holderOf(a) === h ? h : null;
}
//  เก็บแยกต่อผู้ถือมือ (match.turnCards[holderId]) — ตาพิเศษที่แทรกกลางตาคนอื่น (หยุดเวลา ฯลฯ) ไม่ทับใบของเจ้าของตาเดิม
function turnCardOf(u) {
  const h = holderOf(u), c = h && match.turnCards ? match.turnCards[h.id] : null;
  return c && (h.cards || []).includes(c) ? c : null;
}
function flushTurnCard(actor) {
  const h = holderOf(actor);
  if (!h || !match.turnCards || !match.turnCards[h.id]) return null;
  const card = match.turnCards[h.id];
  delete match.turnCards[h.id];
  delete card.turnCard;
  const i = (h.cards || []).indexOf(card);
  if (i < 0) return null;
  const c = spendCard(h, h, i);
  if (c && !c.kept) match.lastLog.push(`🗡️ ${h.name} จบตา — การ์ดประจำตา ${c.value} ${COLOR_NAME[c.color] || ""} ลงกองทิ้ง`);
  return c;
}
// โจมตีปกติ / สกิลที่ทำความเสียหาย สำเร็จ: จ่ายการ์ดใบที่เลือก (ไม่ระบุ/ผิด = ใบแต้มน้อยสุด)
//  ในตาเดินของฝ่ายตัวเอง = ตั้งเป็นการ์ดประจำตา (ครั้งต่อๆ ไปในตาเดียวกันไม่จ่ายเพิ่ม) · นอกตาตัวเอง = ทิ้งทันทีแบบเดิม
function discardForAttack(u, index, why) {
  if (!needsCardToStrike(u)) return null;
  const h = holderOf(u);
  if (turnHolderOf(u)) {
    if (turnCardOf(u)) return null; // จ่ายไปแล้วในตานี้
    if (!Array.isArray(h.cards) || !h.cards.length) return null;
    const i = Number.isInteger(index) && index >= 0 && index < h.cards.length ? index : lowestIndex(h.cards);
    const c = h.cards[i];
    if (!c || c.special) return null;
    c.turnCard = true;
    (match.turnCards || (match.turnCards = {}))[h.id] = c;
    match.lastLog.push(`🗡️ ${u.name} ลงการ์ด ${c.value} ${COLOR_NAME[c.color] || ""} — ใช้โจมตีได้ทั้งตา`);
    return c;
  }
  const c = spendCard(u, h, index);
  if (c && !c.kept) match.lastLog.push(`🗡️ ${u.name} ทิ้งการ์ด ${c.value} ${COLOR_NAME[c.color] || ""} ${why === "skill" ? "เพื่อใช้สกิล" : "เพื่อโจมตี"}`);
  return c;
}
// ใช้การ์ด 1 ใบ (ตี/สกิล/ปัดป้อง) — ปกติ = ทิ้ง · เครื่องรางเงาสะท้อนไพ่ (server/charms.js): ใบแรกของเทิร์นไม่หาย แต่สีหาย
//  (c.color = null · c.twinColor = สีเดิม · c.ghost) — เข้าชุดสีไม่ได้ ยังนับแต้ม/ปัดได้ · ใบที่สีหายแล้วใช้อีก = ทิ้ง · ใบที่ติดชุดสีอยู่ (c.set) ทิ้งตามปกติ
//  คืนการ์ด (ทิ้ง) หรือ { ...การ์ด, kept: true } (ยังอยู่ในมือ)
function spendCard(u, h, index) {
  if (!h || !Array.isArray(h.cards) || !h.cards.length) return null;
  const i = Number.isInteger(index) && index >= 0 && index < h.cards.length ? index : lowestIndex(h.cards);
  const c = h.cards[i];
  const Charms = require("./charms");
  if (c && !c.special && c.color && !c.ghost && !c.set && Charms.twinReady(u, h)) {
    Charms.useTwin(h);
    const was = c.color;
    c.twinColor = was; c.color = null; c.ghost = true;
    match.lastLog.push(`🪞 ${(u || h).name} เงาสะท้อนไพ่ — การ์ด ${c.value} ${COLOR_NAME[was] || ""} ยังอยู่ (สีหาย)`);
    resolveHand(h);
    return { ...c, kept: true };
  }
  return discardCard(h, i);
}
// สกิลช่องนี้ทำความเสียหายไหม (characters/_strikeSkills.js — true/false หรือฟังก์ชัน (p, opts)) · ไม่มีในตาราง = ไม่ใช่
let STRIKE_TABLE = null;
function strikeTable() {
  if (STRIKE_TABLE) return STRIKE_TABLE;
  try { STRIKE_TABLE = require("../characters/_strikeSkills"); } catch (e) { STRIKE_TABLE = {}; }
  return STRIKE_TABLE;
}
//  targets = รายชื่อเป้าที่สกิลจะโดนจริง (useSkill ส่งหลัง resolveArea · ไม่รู้ = undefined) — ตัวละครที่ความเสียหายติดเพดานใช้ตัดสิน (เวอจิล)
function isStrikeSkill(p, tier, opts, targets) {
  const row = p && strikeTable()[p.characterId];
  const v = row ? row[tier] : false;
  if (typeof v === "function") { try { return !!v(p, opts || {}, targets); } catch (e) { console.error("[strikeSkills]", p.characterId, tier, e); return false; } }
  return !!v;
}
function skillNeedsCard(p, tier, opts, targets) {
  return isStrikeSkill(p, tier, opts, targets) && needsCardToStrike(p);
}

// ============================================================
//  ชุดสีเดียวกัน 2 ใบ (ผู้ใช้ 2026-12-08 — เดิม 3)
// ============================================================
function countColor(p, color) { return (p.cards || []).filter((c) => c && c.color === color).length; }
// ชุดสี (ผู้ใช้ 2026-12-08): ใช้ = การ์ด 2 ใบสีหายกลายเป็นการ์ดขาว (c.white · c.origColor สีเดิม) ค้างในมือ นับแต้ม/ตี/ปัดได้ เข้าชุดสีไม่ได้อีก
//  บัฟเหลือง/แดงอยู่ครบเวลาของมันเอง ไม่ผูกกับการ์ดแล้ว — checkSets เหลือแค่ล้างป้ายเก่า (c.set) ของเกมที่ค้างจากเวอร์ชันก่อน
function checkSets(p) {
  for (const c of p.cards || []) if (c && c.set) delete c.set;
}
// ชุดที่กดได้ตอนนี้ (client แสดงปุ่ม): สีที่มีการ์ดยังไม่ติดป้ายครบ 3 · เหลือง/แดงที่ทำงานอยู่กดซ้ำไม่ได้
function setOptions(p) {
  const s = cardSetsOf(p);
  return CARD_COLORS.filter((color) => {
    if ((color === "red" || color === "yellow") && s[color] > 0) return false;
    return (p.cards || []).filter((c) => c && c.color === color).length >= SET_SIZE;
  });
}
// กดใช้ชุดสี (ตาตัวเองเท่านั้น — เช็คที่ action.js) · indices = 2 ใบที่เลือก (ไม่ส่ง = ใบแต้มน้อยสุด 2 ใบ)
//  ใช้แล้วการ์ดไม่หาย: สีหายกลายเป็นการ์ดขาว (ผู้ใช้ 2026-12-08) · ฟ้า ต้านสถานะ · เขียว ฟื้นเลือด 1 · เหลือง/แดง บัฟ SET_TURNS เทิร์น (กดซ้ำระหว่างทำงานไม่ได้)
function useColorSet(p, color, indices) {
  if (!p || !CARD_COLORS.includes(color) || !Array.isArray(p.cards)) return false;
  if (!setOptions(p).includes(color)) return false;
  const free = p.cards.map((c, i) => ({ c, i })).filter((o) => o.c && o.c.color === color);
  let pick;
  if (Array.isArray(indices) && indices.length === SET_SIZE) {
    const want = [...new Set(indices.map(Number))];
    if (want.length !== SET_SIZE || !want.every((i) => free.some((o) => o.i === i))) return false;
    pick = want;
  } else {
    pick = free.sort((x, y) => x.c.value - y.c.value).slice(0, SET_SIZE).map((o) => o.i);
  }
  for (const i of pick) {
    const c = p.cards[i];
    if (!c.origColor) c.origColor = c.color; // กลับลงกองด้วยสีเดิม (bare)
    c.color = null; c.white = true;
  }
  const s = cardSetsOf(p);
  const units = aliveUnits(p);
  const n = SET_SIZE;
  if (color === "red" || color === "yellow") {
    s[color] = SET_TURNS;
    syncCardAtk(p);
    match.lastLog.push(color === "red"
      ? `🔴 ${p.name} ใช้การ์ดแดง ${n} ใบ — พลังโจมตี +1 นาน ${SET_TURNS} เทิร์น`
      : `🟡 ${p.name} ใช้การ์ดเหลือง ${n} ใบ — ฟื้นแต้มสกิล 1 ทุกเทิร์น นาน ${SET_TURNS} เทิร์น`);
  } else if (color === "blue") {
    for (const u of units) combat.applyBuff(u, "resist", 1, BLUE_RESIST_TURNS);
    match.lastLog.push(`🔵 ${p.name} ใช้การ์ดฟ้า ${n} ใบ — ต้านสถานะผิดปกติ ${BLUE_RESIST_TURNS} เทิร์น`);
  } else {
    for (const u of units) {
      const h = combat.healHp(u, 1);
      match.lastLog.push(h > 0 ? `🟢 ${u.name} ใช้การ์ดเขียว ${n} ใบ — ฟื้นพลังชีวิต +${h}` : `🟢 ${u.name} ใช้การ์ดเขียว ${n} ใบ`);
    }
  }
  resolveHand(p);
  cardFx(p, color);
  return true;
}

// ============================================================
//  จังหวะของเทิร์น
// ============================================================
// เริ่มแมตช์: มือ 1 ใบ (ไม่ใช่การ์ดพิเศษ) · ล้างสถานะการ์ดทั้งหมด
function dealStartHand(p) {
  clearHand(p);
  if (!holdsCards(p)) return;
  const c = drawInitialCard();
  if (c) { p.cards.push(c); received(p, c); }
}
// ตกรอบทั้งฝ่าย: การ์ดในมือลงกองทิ้ง
function dropHand(p) {
  if (!p) return;
  if (Array.isArray(p.cards) && p.cards.length && !Duo.isPartner(p)) toDiscard(p.cards);
  p.cards = [];
  p.at21 = false;
  p.locked = true;
  p.busted = false;
  if (p.cardSets) { p.cardSets.red = 0; p.cardSets.yellow = 0; }
}
function clearHand(p) {
  p.cards = [];
  p.at21 = false;
  p.bustPending = false;
  p.jokerRound = null;
  p.cardTakenRound = null;
  p.takeCard = true; // เริ่มแมตช์ = ถามรับการ์ดทุกจบตา (ปุ่มสลับเดิมเลิกใช้ — ค่าเก่าที่ค้างจาก 6.7.x ไม่ให้ติดมา)
  p.cardSets = { red: 0, yellow: 0, b21: 0 };
  p.colorTrigger = { red: 0, blue: 0, green: 0, yellow: 0 };
  p.locked = true;
  p.busted = false;
  syncCardAtk(p);
}
// ฟื้นคืนชีพ / กลับเข้าเกมด้วยมือว่าง: ได้การ์ด 1 ใบ
function ensureHand(p) {
  if (!p || !holdsCards(p)) return;
  if (!Array.isArray(p.cards)) p.cards = [];
  if (p.cards.length || p.bustPending) return;
  const c = drawInitialCard();
  if (c) { p.cards.push(c); received(p, c); }
}
// ต้นเทิร์น (dealRound): ไพ่แตกเมื่อเทิร์นก่อน = ได้การ์ดใหม่ 1 ใบ + สตันทั้งเทิร์นนี้ · คืนค่า true ถ้าสตัน
function roundStartFor(p) {
  if (!p) return false;
  p.locked = true;
  if (!holdsCards(p)) { if (Array.isArray(p.cards) && p.cards.length) toDiscard(p.cards); p.cards = []; p.busted = false; return false; }
  if (!Array.isArray(p.cards)) p.cards = [];
  p.busted = false;
  if (!p.bustPending) return false;
  p.bustPending = false;
  p.bustStunRound = match.roundNumber; // เทิร์นที่สตันจากไพ่แตก (Ophy: วัตถุดิบวิญญาณ)
  const c = drawInitialCard();
  if (c) { p.cards.push(c); received(p, c); }
  for (const u of aliveUnits(p)) u.statuses.stun = Math.max(1, u.statuses.stun || 0);
  return true;
}
// จบตาของฝ่ายนี้ (action.finishActor): รับการ์ดตามปุ่มสลับ · ครั้งเดียวต่อเทิร์น
//  take = คำตอบจากหน้าต่างถาม (action.askTakeCard) · ไม่ส่ง = ตามค่า p.takeCard (เทสต์/ระบบ)
function endOfOwnTurn(p, take) {
  if (!p || !Duo.inGame(p) || !holdsCards(p)) return;
  if (p.cardTakenRound === match.roundNumber) return;
  p.cardTakenRound = match.roundNumber;
  const want = take === undefined ? p.takeCard !== false : !!take;
  if (want) takeCard(p);
  // ฮุค onCardTurnEnd(engine, p): หลังรับ/ไม่รับการ์ดของตานี้ (แต้มในมือนิ่งแล้ว) — Ophy: น้ำบริสุทธิ์ตามแต้มรวม
  const h = CHAR_HOOKS[p.characterId];
  if (h && typeof h.onCardTurnEnd === "function") combat.runHook(h, "onCardTurnEnd", require("./engine").engine, p);
}
// จบเทิร์น (endTurn): นับเวลาชุดเหลือง/แดง + โบนัส 21 · เหลือง = แต้มสกิล +1 ทุกครั้ง · ครบเวลา = การ์ดที่ติดป้ายลงกองทิ้ง
function onEndTurn() {
  for (const p of Duo.cardHolders()) {
    if (!holdsCards(p)) continue;
    const s = cardSetsOf(p);
    if (s.yellow > 0) {
      combat.addSkill(Duo.cardUnit(p), 1, "card");
      match.lastLog.push(`🟡 ${p.name} การ์ดเหลือง — แต้มสกิล +1`);
    }
    for (const color of ["red", "yellow"]) {
      if (!(s[color] > 0)) continue;
      s[color]--;
      if (s[color] > 0) continue;
      match.lastLog.push(`${COLOR_ICON[color]} ${p.name} บัฟการ์ด${COLOR_NAME[color]}ครบเวลา`);
    }
    if (s.b21 > 0) s.b21--;
    syncCardAtk(p);
    resolveHand(p);
  }
}

// ============================================================
//  ของเดิมที่ยังเรียกอยู่
// ============================================================
// บังคับแต้มขึ้นถึงเป้า (ไม่มีตัวละครใช้แล้ว — engine.drawToScore ยังเปิดไว้)
function drawToScore(p, target) {
  while (calculateScore(p.cards) < target) {
    const c = drawCardFor(p);
    if (!c) break;
    if (c.special) { applySpecial(p, c); continue; }
    p.cards.push(c);
    received(p, c);
  }
  resolveHand(p);
}
// ช่วงจั่วเดิมเลิกใช้: ทริกเกอร์อัตโนมัติไม่มีแล้ว (ชุดสีกดเองผ่าน useColorSet)
function checkBlueTrigger() {}
function applyLockColorTriggers() {}
function onCardDrawn(p, card) {
  if (card && card.special) { const i = p.cards.indexOf(card); if (i >= 0) p.cards.splice(i, 1); applySpecial(p, card); }
  else received(p, card);
  resolveHand(p);
}
// ยาโชคลาภ: ลำดับแต้มเป้าหมาย (19/20/21)
function fortuneTargetList(currentScore) {
  if (currentScore === 20) return [21];
  if (currentScore === 19) return Math.random() < 0.5 ? [21, 20] : [20, 21];
  const roll = Math.random();
  const primary = roll < 0.4 ? 19 : roll < 0.7 ? 20 : 21;
  return [primary, ...[19, 20, 21].filter((v) => v !== primary)];
}

Object.assign(module.exports, { CARD_COLORS, SET_SIZE, SET_TURNS, CAP });
