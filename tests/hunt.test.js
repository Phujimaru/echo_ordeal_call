// HUNT OR BE HUNT (server/hunt.js · ผู้ใช้ตัดสิน 2026-12-07)
//  A กับ B ปัดกันคนละครั้ง → ทั้งสนามเข้าช่วง Hunt: ปัดสำเร็จไม่เสียการ์ด · ปัดพลาดเสียตามเดิม · 2 เทิร์นไม่มีใครปัดสำเร็จ = จบ
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const Parry = require('../server/parry');
const Hunt = require('../server/hunt');
const cut = require('../server/cutscene');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
function setup(list = [['A', 'dummy', 3, 7], ['B', 'dummy', 4, 7], ['C', 'dummy', 3, 8]]) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.clearPhaseTimer();
  match.turnOrder = []; match.actorIndex = -1;
  match.parryAsk = null; Parry.reset(); match.skillBeats = []; match.cutsceneQueue.length = 0;
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0; p.statuses = {}; p.statusAmt = {};
    p.hp = engine.maxHpOf(p); p.armor = 0; p.takeCard = true; p.autoTakeCard = false;
    p.cardSets = { red: 0, yellow: 0, b21: 0 };
  }
  match.discardPile = [];
  return engine.players;
}
const c = (value, color = 'red') => ({ value, color });
const idxOf = (p, v) => p.cards.findIndex((x) => x.value === v);
// ผู้ตี by ตี to ด้วยการ์ดใบแรก · to ปัดด้วยใบแต้ม pick (null = ไม่ปัด)
function strikeParry(by, to, pick) {
  engine.setActor(by.id);
  engine.attackTarget(by.id, to.id, 0);
  assert.ok(match.parryAsk, 'เปิดหน้าต่างปัด');
  Parry.answer(to.id, to.id, pick == null ? null : idxOf(to, pick));
  assert.equal(match.parryAsk, null);
  Parry.reset();
}

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash };
const savedPause = cut.pausePlayingForCutscene;
test.before(() => { engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; cut.pausePlayingForCutscene = () => {}; });
test.after(() => { Object.assign(engine, saved); cut.pausePlayingForCutscene = savedPause; engine.clearPhaseTimer(); match.parryAsk = null; for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.afterEach(() => { engine.clearPhaseTimer(); match.parryAsk = null; });

test('ปัดฝ่ายเดียวยังไม่เกิด · A กับ B ปัดกันคนละครั้ง = เริ่มช่วง Hunt (การปัดที่จุดชนวนไม่เสียการ์ด)', () => {
  const { A, B } = setup();
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(8)];
  strikeParry(B, A, 9); // A ปัดการโจมตีของ B
  assert.equal(Hunt.active(), false, 'ปัดครั้งเดียวยังไม่เกิด');
  assert.deepEqual(A.cards, [c(3)], 'นอกช่วง Hunt ปัดแล้วเสียการ์ด');
  A.cards = [c(3)]; B.cards = [c(2), c(8)];
  strikeParry(A, B, 8); // B ปัดการโจมตีของ A
  assert.equal(Hunt.active(), true, 'ปัดกันคนละครั้ง = Hunt');
  assert.deepEqual(B.cards, [c(2), c(8)], 'การปัดที่จุดชนวนไม่เสียการ์ด');
  assert.deepEqual(Hunt.publicInfo().a, 'A');
  assert.deepEqual(Hunt.publicInfo().b, 'B');
});

test('ปัดซ้ำฝ่ายเดิมไม่จุดชนวน', () => {
  const { A, B } = setup();
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(4)];
  strikeParry(B, A, 9);
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(4)];
  strikeParry(B, A, 9);
  assert.equal(Hunt.active(), false);
});

test('ระหว่าง Hunt: ทั้งสนาม (คนอื่นด้วย) ปัดสำเร็จไม่เสียการ์ด · ปัดพลาดเสียการ์ด + โดน', () => {
  const { A, B, C } = setup();
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(8)];
  strikeParry(B, A, 9);
  A.cards = [c(3)]; B.cards = [c(2), c(8)];
  strikeParry(A, B, 8);
  assert.equal(Hunt.active(), true);
  // C ไม่ได้อยู่ในคู่ที่จุดชนวน
  C.cards = [c(6), c(10)]; A.cards = [c(5)];
  strikeParry(A, C, 10);
  assert.deepEqual(C.cards, [c(6), c(10)], 'C ปัดสำเร็จ การ์ดไม่หาย');
  // ปัดพลาด
  C.cards = [c(6), c(10)]; A.cards = [c(7)];
  const hp = C.hp;
  strikeParry(A, C, 6);
  assert.deepEqual(C.cards, [c(10)], 'ปัดพลาดเสียการ์ด');
  assert.ok(C.hp < hp, 'ปัดพลาดโดนตามเดิม');
});

test('จบเมื่อ 2 เทิร์นติดกันไม่มีใครปัดสำเร็จ · ปัดสำเร็จต่อเวลา · ปัดพลาดไม่ต่อ', () => {
  const { A, B, C } = setup();
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(8)];
  strikeParry(B, A, 9);
  A.cards = [c(3)]; B.cards = [c(2), c(8)];
  strikeParry(A, B, 8);
  const r0 = match.roundNumber;
  assert.equal(Hunt.publicInfo().turnsLeft, 2);
  match.roundNumber = r0; Hunt.onEndTurn();
  assert.equal(Hunt.active(), true);
  match.roundNumber = r0 + 1; assert.equal(Hunt.publicInfo().turnsLeft, 2);
  // เทิร์น r0+1: ปัดพลาด ไม่นับ
  C.cards = [c(2)]; A.cards = [c(7)];
  strikeParry(A, C, 2);
  Hunt.onEndTurn();
  assert.equal(Hunt.active(), true);
  match.roundNumber = r0 + 2; assert.equal(Hunt.publicInfo().turnsLeft, 1);
  // เทิร์น r0+2: ปัดสำเร็จ = นับใหม่
  C.cards = [c(10)]; A.cards = [c(7)];
  strikeParry(A, C, 10);
  Hunt.onEndTurn();
  assert.equal(Hunt.active(), true, 'ปัดสำเร็จต่อเวลา');
  match.roundNumber = r0 + 3; Hunt.onEndTurn();
  assert.equal(Hunt.active(), true);
  match.roundNumber = r0 + 4; Hunt.onEndTurn();
  assert.equal(Hunt.active(), false, '2 เทิร์นเงียบ = จบ');
  // จบแล้วต้องปัดกันคนละครั้งใหม่
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(8)];
  strikeParry(A, B, 8);
  assert.equal(Hunt.active(), false);
});

test('เริ่มแมตช์ใหม่ = ล้างช่วง Hunt', () => {
  const { A, B } = setup();
  A.cards = [c(3), c(9)]; B.cards = [c(2), c(8)];
  strikeParry(B, A, 9);
  A.cards = [c(3)]; B.cards = [c(2), c(8)];
  strikeParry(A, B, 8);
  assert.equal(Hunt.active(), true);
  setup();
  assert.equal(Hunt.active(), false);
  assert.equal(Hunt.publicInfo(), null);
});
