// เปิดไพ่ (ระบบกระดาน GRID_PLAN §4/§10) — resolveRound() ผ่าน engine จริง
//  ไม่มีผู้ชนะ/ผู้แพ้การจั่วแล้ว: แต้มต่ำสุดไม่เสียเลือด/ไม่ได้แต้มสกิล · แต้มใช้จัดลำดับเดินเท่านั้น
//  ลำดับ = แต้มมากเดินก่อน · เท่ากันสุ่ม · ไพ่แตกไปท้ายแถว · เหรียญตามลำดับเดิน (แรก 3 · ปกติ 2 · สุดท้าย/ไพ่แตก 1) · จบแล้วเข้า ORDER
// startMatch() ในโหมดปกติพักรอฉากแผนที่การเดินทางก่อนแจกไพ่ — เทสต์นี้ต้องการเทิร์นแรกทันที
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine, resolveRound } = require('../server.js');
const action = require('../server/phases/action.js');
const { GOLD_ORDER_FIRST, GOLD_ORDER_NORMAL, GOLD_ORDER_LAST, ORDER_TIME, ORDER_TIME_MS } = require('../server/constants.js');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
// 'dummy' = ตัวละครสมมติไม่มีฮุค — ไม่มีผลพิเศษตอนเปิดไพ่
function setup(ids = ['A', 'B', 'C']) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  ids.forEach((id, i) => { engine.players[id] = blank(id, 'dummy', i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  engine.setGameState('PLAYING');
  for (const p of Object.values(engine.players)) {
    p.locked = true; p.skillPoints = 3; p.skillUsedRound = false; p.gold = 0;
    p.hp = engine.maxHpOf(p); p.armor = 0; p.shield = 0; p.statuses = {}; p.statusAmt = {};
  }
  return engine.players;
}

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash };
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.afterEach(() => { engine.clearPhaseTimer(); });

test('เปิดไพ่: แต้มน้อยสุดไม่เสียเลือด ไม่ได้แต้มสกิล · ลำดับเดินเรียงแต้มมากไปน้อย · เข้า ORDER', () => {
  const { A, B, C } = setup();
  A.cards = [{ value: 5, color: 'blue' }];
  B.cards = [{ value: 10, color: 'red' }, { value: 9, color: 'green' }];
  C.cards = [{ value: 8, color: 'yellow' }, { value: 4, color: 'blue' }];
  const hp = A.hp;
  resolveRound();
  assert.equal(A.hp, hp, 'แต้มต่ำสุดไม่เสียเลือดแล้ว');
  assert.ok(!A.isLoser && !B.isWinner, 'ไม่มีผู้ชนะ/ผู้แพ้การจั่ว');
  for (const p of [A, B, C]) assert.equal(p.skillPoints, 3);
  assert.deepEqual(engine.turnOrder, ['B', 'C', 'A']);
  assert.equal(engine.gameState, 'ORDER');
  assert.equal(engine.actorId, null, 'ยังไม่มีใครเริ่มเดินระหว่างแบนเนอร์ลำดับเดิน');
});

test('ระบบการ์ดใหม่: ความเร็วเท่ากัน = การ์ดในมือน้อยใบกว่าเดินก่อน · Joker = ความเร็ว 21 เทิร์นที่จอง', () => {
  const { A, B, C } = setup();
  A.cards = [{ value: 6, color: 'blue' }, { value: 3, color: 'red' }]; // 9 · 2 ใบ
  B.cards = [{ value: 9, color: 'blue' }]; // 9 · 1 ใบ
  C.cards = [{ value: 2, color: 'red' }];
  C.jokerRound = engine.roundNumber; // Joker: ความเร็ว 21 เทิร์นนี้
  resolveRound();
  assert.deepEqual(engine.turnOrder, ['C', 'B', 'A']);
  assert.equal(engine.gameState, 'ORDER');
});

test('เหรียญตามลำดับเดิน (ผู้ใช้ 2026-12-07): คนแรก 3 · ปกติ 2 · คนสุดท้าย 1', () => {
  const { A, B, C } = setup();
  A.cards = [{ value: 4, color: 'blue' }];
  B.cards = [{ value: 7, color: 'red' }];
  C.cards = [{ value: 11, color: 'green' }];
  resolveRound();
  assert.deepEqual(engine.turnOrder, ['C', 'B', 'A']);
  assert.deepEqual([GOLD_ORDER_FIRST, GOLD_ORDER_NORMAL, GOLD_ORDER_LAST], [3, 2, 1]);
  assert.equal(C.gold, 3);
  assert.equal(B.gold, 2);
  assert.equal(A.gold, 1);
});

test('เหรียญตามลำดับเดิน: ไพ่แตก (สตันเทิร์นนี้) ได้ 1 แม้ไม่ใช่คนสุดท้าย', () => {
  const { A, B, C } = setup(['A', 'B', 'C', 'D']);
  const D = engine.players.D;
  A.cards = [{ value: 4, color: 'blue' }];
  B.cards = [{ value: 7, color: 'red' }];
  C.cards = [{ value: 11, color: 'green' }];
  D.cards = [{ value: 9, color: 'green' }];
  B.bustStunRound = engine.roundNumber;
  resolveRound();
  assert.deepEqual(engine.turnOrder, ['C', 'D', 'B', 'A']);
  assert.equal(C.gold, 3);
  assert.equal(D.gold, 2);
  assert.equal(B.gold, 1, 'ไพ่แตก');
  assert.equal(A.gold, 1, 'คนสุดท้าย');
});

test('turnOrderOf: ความเร็วมากก่อน · เท่ากัน = ใบน้อยก่อน · ยังเท่าสุ่ม', () => {
  const { A, B, C } = setup(['A', 'B', 'C', 'D']);
  const D = engine.players.D;
  A.cards = [{ value: 8, color: 'red' }];
  B.cards = [{ value: 8, color: 'blue' }];
  C.cards = [{ value: 4, color: 'red' }, { value: 4, color: 'blue' }];
  D.cards = [{ value: 10, color: 'green' }];
  const seq = (vals) => { let i = 0; return () => vals[i++]; };
  assert.deepEqual(action.turnOrderOf([A, B, C, D], seq([0.1, 0.9, 0.2, 0.8])), ['D', 'A', 'B', 'C']);
  assert.deepEqual(action.turnOrderOf([A, B, C, D], seq([0.9, 0.1, 0.2, 0.8])), ['D', 'B', 'A', 'C']);
});

test('ไพ่แตก: มือหาย · ไม่ลดระยะเดิน · ต้นเทิร์นถัดไปสตัน + ได้การ์ดใหม่ 1 ใบ', () => {
  const deck = require('../server/deck.js');
  const { A } = setup(['A', 'B']);
  A.cards = [{ value: 10, color: 'red' }, { value: 9, color: 'blue' }];
  A.takeCard = true;
  require('../server/match').centralDeck = [{ value: 5, color: 'green' }];
  deck.endOfOwnTurn(A);
  assert.equal(A.cards.length, 0, 'แตก = การ์ดในมือหาย');
  assert.equal(A.bustPending, true);
  assert.equal(action.movOf(A), action.baseMovOf(A), 'ไม่มีโทษระยะเดินแล้ว');
  deck.roundStartFor(A);
  assert.equal(A.cards.length, 1, 'ได้การ์ดใหม่ 1 ใบ');
  assert.ok(!A.cards[0].special);
  assert.equal(A.statuses.stun, 1, 'สตันทั้งเทิร์นนี้');
});

test('เฟสลำดับเดิน (ORDER) ยาว 6.5 วิ (ฉากลำดับเดินเต็มจอฝั่ง client) แล้วเข้าตาเดินของคนแรก', (t) => {
  assert.equal(ORDER_TIME_MS, 6500);
  assert.equal(ORDER_TIME, 6.5);
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  try {
    const { A, B, C } = setup();
    A.cards = [{ value: 5, color: 'blue' }];
    B.cards = [{ value: 10, color: 'red' }];
    C.cards = [{ value: 8, color: 'yellow' }];
    resolveRound();
    assert.equal(engine.gameState, 'ORDER');
    assert.equal(engine.timeLeft, 7, 'นับถอยหลังเป็นจำนวนเต็ม (ปัดขึ้น)');
    // เดินนาฬิกาทีละช่วง (mock timers ไม่นับ setInterval ที่ตั้งกลาง tick ก้อนเดียวตามเวลาจริง)
    t.mock.timers.tick(500);
    assert.equal(engine.timeLeft, 6);
    for (let i = 0; i < 5; i++) t.mock.timers.tick(1000);
    t.mock.timers.tick(999);
    assert.equal(engine.gameState, 'ORDER', 'ยังไม่ครบ 6.5 วิ (6.499 วิ)');
    t.mock.timers.tick(1);
    assert.equal(engine.gameState, 'ACTION', 'ครบ 6.5 วิ → ตาเดินของคนแรก');
    assert.equal(engine.actorId, 'B');
  } finally { engine.clearPhaseTimer(); t.mock.timers.reset(); }
});
