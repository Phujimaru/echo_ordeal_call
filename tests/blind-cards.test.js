// ตาบอด (ผู้ใช้ 2026-12-09): มือตัวเองเป็นการ์ดคว่ำ — ไม่เห็นสี/แต้ม แต่เลือกตี/ปัดได้
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const Parry = require('../server/parry.js');
const blank = (id, characterId, position) => ({ id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: true, statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [] });
function setup() {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = blank('A', 'muimi', 1); engine.players.B = blank('B', 'muimi', 2);
  engine.setGameMode('ffa'); engine.startMatch(); engine.clearPhaseTimer(); engine.setJourneyArea(1);
  const { A, B } = engine.players;
  A.pos = { x: 2, y: 7 }; B.pos = { x: 3, y: 7 };
  return { A, B };
}
const realRandom = Math.random;
test.afterEach(() => { Math.random = realRandom; });
test.after(() => { engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id]; });

test('ตาบอด: เห็นการ์ดคว่ำครบจำนวน ไม่มีสี/แต้ม · ปัดด้วยการ์ดคว่ำได้', () => {
  const { A, B } = setup();
  B.cards = [{ value: 7, color: 'red' }, { value: 2, color: 'blue' }, { special: 'king' }];
  B.statuses.blind = 2;
  const me = engine.buildStateFor('B').players.find((p) => p.id === 'B');
  assert.equal(me.cards.length, 3, 'เห็นจำนวนการ์ด');
  for (const c of me.cards) { assert.equal(c.hidden, true); assert.equal(c.value, undefined); assert.equal(c.color, undefined); assert.equal(c.special, undefined); }
  assert.deepEqual(me.setOptions, [], 'ไม่บอกสีที่มีผ่านปุ่มชุดสี');
  // ปัด: เลือกการ์ดคว่ำใบแรก (7) ปัดการ์ด 3 ของ A ได้
  A.cards = [{ value: 3, color: 'red' }];
  engine.setActor('A');
  Math.random = () => 0.99;
  assert.ok(engine.attackTarget('A', 'B'));
  assert.ok(match.parryAsk);
  assert.ok(Parry.answer('B', 'B', 0));
  assert.equal(match.parryAsk, null);
  assert.equal(B.cards.length, 2, 'ใช้การ์ดปัดแล้ว');
});

test('ตาบอด: เลือกการ์ดคว่ำที่เป็นการ์ดพิเศษ = ไม่ปัด (รับดาเมจ) ไม่ค้าง', () => {
  const { A, B } = setup();
  B.cards = [{ special: 'king' }, { value: 2, color: 'blue' }];
  B.statuses.blind = 2;
  A.cards = [{ value: 3, color: 'red' }];
  engine.setActor('A');
  Math.random = () => 0.99;
  assert.ok(engine.attackTarget('A', 'B'));
  assert.ok(match.parryAsk);
  assert.ok(Parry.answer('B', 'B', 0));
  assert.equal(match.parryAsk, null, 'ตัดสินผลแล้ว');
  assert.equal(B.cards.length, 2, 'ไม่เสียการ์ดพิเศษ');
});
