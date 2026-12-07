// Overload Force (server/overload.js · ผู้ใช้สั่ง 2026-12-07)
//  แต้มเท่ากันตอนจัดลำดับ → 30% · 5 เทิร์น เพดาน 42 · การ์ดไร้สี 1–10 · เทิร์นที่ 3+ รับทีละ 2 ใบ · หมดผล = ไร้สีหาย + มือเกิน 21 ทิ้งใบใหญ่สุด · ไม่ซ้อน · คูลดาวน์ 5
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const deck = require('../server/deck');
const OF = require('../server/overload');

const blank = (id, characterId, position) => ({ id, name: id, position, characterId, alive: true, connected: true, cards: [], statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null });
function setup() {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  ['A', 'B', 'C'].forEach((id, i) => { engine.players[id] = blank(id, 'dummy', i + 1); });
  engine.setGameMode('ffa'); engine.startMatch(); engine.clearPhaseTimer();
  match.turnOrder = []; match.actorIndex = -1; match.parryAsk = null;
  OF.reset();
  for (const p of Object.values(engine.players)) { p.takeCard = false; p.cards = []; p.cardSets = { red: 0, yellow: 0, b21: 0 }; p.statuses = {}; p.statusAmt = {}; }
  return engine.players;
}
const c = (value, color = 'red') => ({ value, color });
test.after(() => { engine.clearPhaseTimer(); OF.reset(); });

test('ไม่มีแต้มเท่ากัน = ไม่เกิด · แต้มเท่ากัน + สุ่มผ่าน (< 30%) = เกิด · สุ่มไม่ผ่าน = ไม่เกิด', () => {
  const { A, B, C } = setup();
  A.cards = [c(5)]; B.cards = [c(7)]; C.cards = [c(9)];
  assert.equal(OF.maybeTrigger([A, B, C], () => 0), false, 'ไม่มีใครเท่ากัน');
  B.cards = [c(5, 'blue')];
  assert.equal(OF.maybeTrigger([A, B, C], () => 0.31), false, 'สุ่มไม่ผ่าน');
  assert.equal(OF.active(), false);
  assert.equal(OF.maybeTrigger([A, B, C], () => 0.29), true);
  assert.equal(OF.active(), true);
  assert.equal(deck.scoreCap(), 42);
  assert.equal(match.centralDeck.filter((x) => x.ink).length, 10, 'การ์ดไร้สี 1–10');
  assert.deepEqual(match.centralDeck.filter((x) => x.ink).map((x) => x.value).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(OF.maybeTrigger([A, B, C], () => 0), false, 'ไม่ซ้อน');
});

test('เพดาน 42: เกิน 21 ไม่แตก · รับการ์ดได้จนถึง 42 · เกิน 42 = แตก', () => {
  const { A } = setup();
  OF.start();
  A.cards = [c(10), c(10, 'blue'), c(9)];
  deck.resolveHand(A);
  assert.equal(A.cards.length, 3, '29 ไม่แตก');
  assert.equal(deck.canTake(A), true);
  A.cards.push(c(10, 'green'), c(4));
  deck.resolveHand(A);
  assert.equal(A.cards.length, 0, '43 > 42 = แตก');
  assert.equal(A.bustPending, true);
});

test('2 เทิร์นแรกรับ 1 ใบ · เทิร์นที่ 3 ขึ้นไปรับทีละ 2 ใบ', () => {
  const { A } = setup();
  engine.setRoundNumber(5);
  OF.start();
  A.cards = [c(1)];
  assert.equal(OF.doubleTake(), false);
  assert.equal(deck.takeCard(A) >= 1, true);
  const n1 = A.cards.length;
  engine.setRoundNumber(7); // เทิร์นที่ 3 ของ Overload Force
  assert.equal(OF.turnNo(), 3);
  assert.equal(OF.doubleTake(), true);
  A.cards = [c(1)];
  const got = deck.takeCard(A);
  assert.equal(got, 2, 'ได้ 2 ใบ (การ์ดพิเศษนับด้วย)');
  assert.ok(n1 >= 1);
});

test('หมดผล (จบเทิร์นที่ 5): การ์ดไร้สีหายทุกที่ · มือเกิน 21 ทิ้งใบใหญ่สุดจนไม่เกิน 21 ไม่สตัน · เพดานกลับ 21 · คูลดาวน์ 5 เทิร์น', () => {
  const { A, B } = setup();
  engine.setRoundNumber(3);
  OF.start();
  A.cards = [c(10), c(9, 'blue'), c(8), c(3, 'green'), { value: 4, color: null, ink: true }];
  match.discardPile = [{ value: 2, color: null, ink: true }, c(6)];
  engine.setRoundNumber(6);
  assert.equal(OF.onEndTurn(), false, 'ยังไม่ครบ');
  engine.setRoundNumber(7);
  assert.equal(OF.onEndTurn(), true);
  assert.equal(OF.active(), false);
  assert.equal(deck.scoreCap(), 21);
  assert.equal(A.cards.some((x) => x.ink), false);
  assert.ok(deck.scoreOf(A) <= 21, 'ไม่เกิน 21');
  assert.deepEqual(A.cards.map((x) => x.value).sort((a, b) => a - b), [3, 8, 9], 'ทิ้ง 10 (ใบใหญ่สุด)');
  assert.equal(match.centralDeck.some((x) => x.ink), false);
  assert.equal(match.discardPile.some((x) => x.ink), false);
  assert.ok(!(A.statuses.stun > 0), 'ไม่สตัน');
  // คูลดาวน์ 5 เทิร์นหลังหมดผล
  B.cards = [c(5)]; A.cards = [c(5, 'blue')];
  engine.setRoundNumber(8);
  assert.equal(OF.maybeTrigger([A, B], () => 0), false, 'ติดคูลดาวน์');
  engine.setRoundNumber(7 + 1 + OF.COOLDOWN);
  assert.equal(OF.maybeTrigger([A, B], () => 0), true, 'พ้นคูลดาวน์');
});

test('state ฝั่ง client: overload { cap, turn, left, double }', () => {
  setup();
  engine.setRoundNumber(2);
  assert.equal(engine.buildStateFor('A').overload, null);
  OF.start();
  const s = engine.buildStateFor('A').overload;
  assert.deepEqual({ cap: s.cap, turn: s.turn, left: s.left, double: s.double }, { cap: 42, turn: 1, left: 5, double: false });
});
