// ระบบการ์ดใหม่ (ผู้ใช้สั่ง 2026-12-03 — UPGRADE_PLAN.md "ระบบการ์ดใหม่ — สเปกลงโค้ด" · server/deck.js)
//  มือสะสมข้ามเทิร์น · รับการ์ดตอนจบตา · ความเร็ว = แต้มรวม · 21 พอดี = โบนัส · เกิน 21 = แตก · ตี/สกิลทำความเสียหาย = ทิ้งการ์ด
//  ชุดสี 2 ใบ (ใช้แล้วกลายเป็นการ์ดขาว) · K/Q/Joker · กองกลาง + กองทิ้ง
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const deck = require('../server/deck');
const { CHAR_BY_ID } = require('../characters');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
function setup(list = [['A', 'dummy', 3, 7], ['B', 'dummy', 4, 7]]) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.clearPhaseTimer();
  match.turnOrder = []; match.actorIndex = -1;
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0; p.statuses = {}; p.statusAmt = {};
    p.hp = engine.maxHpOf(p); p.armor = 0; p.takeCard = false;
    p.cardSets = { red: 0, yellow: 0, b21: 0 };
  }
  match.discardPile = [];
  return engine.players;
}
const c = (value, color = 'red') => ({ value, color });
const setDeck = (cards) => { match.centralDeck = cards.map((x) => ({ ...x })); };

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash };
test.before(() => { engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; });
test.after(() => { Object.assign(engine, saved); engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.afterEach(() => engine.clearPhaseTimer());

test('เริ่มแมตช์: กองกลางใหม่ · ทุกคนได้การ์ด 1 ใบ (ไม่ใช่การ์ดพิเศษ) · เข้าลำดับเดินทันที (ไม่มีช่วงจั่ว)', () => {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = blank('A', 'dummy', 1);
  engine.players.B = blank('B', 'dummy', 2);
  engine.setGameMode('ffa');
  engine.startMatch();
  assert.equal(engine.gameState, 'ORDER');
  for (const p of Object.values(engine.players)) {
    assert.equal(p.cards.length, 1);
    assert.ok(!p.cards[0].special);
  }
  assert.equal(match.centralDeck.length + match.discardPile.length, 41);
});

test('รับการ์ดตอนจบตา: ปุ่มสลับ รับ/ไม่รับ · ครั้งเดียวต่อเทิร์น · มือสะสมข้ามเทิร์น', () => {
  const { A } = setup();
  A.cards = [c(2)];
  setDeck([c(3, 'blue'), c(4, 'green')]);
  A.takeCard = false;
  deck.endOfOwnTurn(A);
  assert.equal(A.cards.length, 1, 'ไม่รับ');
  match.roundNumber++;
  A.takeCard = true;
  deck.endOfOwnTurn(A);
  assert.equal(A.cards.length, 2, 'รับ 1 ใบ');
  deck.endOfOwnTurn(A);
  assert.equal(A.cards.length, 2, 'ครั้งเดียวต่อเทิร์น');
  require('../server/phases/draw.js').dealRound();
  engine.clearPhaseTimer();
  assert.equal(A.cards.length, 2, 'ต้นเทิร์นไม่ล้างมือ');
});

test('ความเร็ว = แต้มรวม · Joker = 21 เทิร์นที่จอง', () => {
  const { A } = setup();
  A.cards = [c(5), c(7, 'blue')];
  assert.equal(deck.speedOf(A), 12);
  A.jokerRound = match.roundNumber;
  assert.equal(deck.speedOf(A), 21);
});

test('21 พอดี: โบนัสทุกสี (พลังโจมตี +1 · ต้านสถานะ 2 · ฟื้นเลือด 1 · แต้มสกิล +2) · มือค้างที่ 21 · รับเพิ่มไม่ได้ · ขึ้นมาใหม่ได้โบนัสอีก', () => {
  const { A } = setup();
  A.hp = 3; A.skillPoints = 0;
  A.cards = [c(10), c(5, 'blue')];
  A.takeCard = true;
  setDeck([c(6, 'green')]);
  deck.endOfOwnTurn(A);
  assert.equal(deck.scoreOf(A), 21);
  assert.equal(A.cards.length, 3, 'มือค้างไว้');
  assert.equal(A.hp, 4);
  assert.equal(A.skillPoints, 2);
  assert.equal(A.statuses.resist, 2);
  assert.equal(A.statusAmt.cardAtkBonus, 1);
  assert.equal(deck.canTake(A), false, 'ถึง 21 = รับเพิ่มไม่ได้');
  // ลงจาก 21 แล้วขึ้นใหม่ = โบนัสอีกครั้ง
  deck.discardCard(A, 2);
  assert.equal(A.at21, false);
  A.cards.push(c(6, 'yellow'));
  deck.resolveHand(A);
  assert.equal(A.skillPoints, 4);
});

test('เกิน 21 = แตก: การ์ดลงกองทิ้ง · บัฟเหลือง/แดงหาย · ต้นเทิร์นหน้าสตัน + การ์ดใหม่ 1 ใบ', () => {
  const { A } = setup();
  A.cards = [c(10), c(9, 'red'), c(1, 'red')];
  deck.useColorSet(A, 'red', [0, 1, 2]);
  assert.equal(A.cardSets.red, 3);
  A.takeCard = true;
  setDeck([c(5, 'blue')]);
  deck.endOfOwnTurn(A);
  assert.equal(A.cards.length, 0);
  assert.equal(A.cardSets.red, 0, 'บัฟแดงหาย');
  assert.equal(A.statusAmt.cardAtkBonus, 0);
  // กองกลางว่าง → การ์ดที่แตก 4 ใบสับกลับเข้ากองกลางทันที (กองกลางเหลือแต่ใบพิเศษ/ว่าง = รีกอง · ผู้ใช้ 2026-12-04)
  assert.equal(match.discardPile.length + match.centralDeck.length, 4);
  require('../server/phases/draw.js').dealRound();
  engine.clearPhaseTimer();
  assert.equal(A.cards.length, 1, 'ได้การ์ดใหม่');
  assert.ok(A.statuses.stun >= 1);
  assert.notEqual(engine.turnOrder.indexOf('A'), -1);
});

test('โจมตีปกติ: ทิ้งการ์ดใบที่เลือก · มือว่างตีไม่ได้', () => {
  const { A, B } = setup();
  A.cards = [c(3), c(8, 'blue')];
  engine.setActor('A');
  assert.equal(engine.attackTarget('A', 'B', 1), true);
  engine.clearPhaseTimer();
  require('../server/deck').flushTurnCard(A); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(A.cards, [c(3)], 'ทิ้งใบที่เลือก (8)');
  A.cards = [];
  engine.setActor('A');
  assert.equal(engine.attackTarget('A', 'B'), false, 'มือว่าง');
  assert.ok(B.alive);
});

test('สกิลที่ทำความเสียหาย: ทิ้งการ์ด 1 ใบ · มือว่างใช้ไม่ได้ · สกิลไม่ทำความเสียหายไม่ต้องทิ้ง', () => {
  const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
  const strikeTier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  assert.ok(strikeTier, 'มิโดริยะมีสกิลทำความเสียหาย');
  M.cards = [];
  engine.setActor('M');
  const sp = M.skillPoints;
  engine.useSkill('M', strikeTier, ['B'], { dir: 'right' });
  assert.equal(M.skillPoints, sp, 'มือว่าง = ใช้ไม่ได้ ไม่เสียแต้ม');
  assert.ok(B.alive);
});

test('ชุดสี 2 ใบ (ผู้ใช้ 2026-12-08): ใช้แล้วการ์ดไม่หาย กลายเป็นการ์ดขาว (นับแต้ม · เข้าชุดไม่ได้) · ฟ้า ต้านสถานะ 2 เทิร์น · เขียว ฟื้นเลือด 1', () => {
  const { A } = setup();
  A.hp = 3;
  A.cards = [c(1, 'blue'), c(2, 'blue'), c(4, 'green'), c(5, 'green')];
  assert.deepEqual(deck.setOptions(A).sort(), ['blue', 'green']);
  const score = deck.scoreOf(A);
  assert.equal(deck.useColorSet(A, 'blue'), true);
  assert.equal(A.statuses.resist, 2);
  assert.equal(A.cards.length, 4, 'การ์ดไม่หาย');
  assert.deepEqual(A.cards.slice(0, 2).map((x) => [x.color, !!x.white]), [[null, true], [null, true]], 'กลายเป็นการ์ดขาว');
  assert.equal(deck.scoreOf(A), score, 'ยังนับแต้ม');
  assert.deepEqual(deck.setOptions(A), ['green'], 'การ์ดขาวเข้าชุดไม่ได้');
  assert.equal(deck.useColorSet(A, 'green'), true);
  assert.equal(A.hp, 4);
  assert.equal(A.cards.length, 4);
  match.discardPile = [];
  deck.discardCard(A, 0);
  assert.deepEqual(match.discardPile.concat(match.centralDeck || []).some((x) => x.value === 1 && x.color === 'blue'), true, 'ทิ้งการ์ดขาว = กลับกองด้วยสีเดิม');
});

test('ชุดเหลือง/แดง 2 ใบ: บัฟ 3 เทิร์น ไม่ผูกกับการ์ด (ทิ้งการ์ดขาวแล้วบัฟยังอยู่) · เหลือง แต้มสกิล +1 ทุกจบเทิร์น · ไม่ซ้อน · ครบเวลาการ์ดไม่หาย', () => {
  const { A } = setup();
  A.skillPoints = 0;
  A.cards = [c(1, 'yellow'), c(2, 'yellow'), c(3, 'yellow'), c(4, 'red'), c(5, 'red')];
  assert.equal(deck.useColorSet(A, 'yellow', [0, 1]), true);
  assert.equal(deck.useColorSet(A, 'yellow'), false, 'ไม่ซ้อน');
  assert.equal(deck.useColorSet(A, 'red'), true);
  assert.equal(A.statusAmt.cardAtkBonus, 1);
  deck.discardCard(A, 3);
  assert.equal(A.cardSets.red, 3, 'ทิ้งการ์ดขาวแล้วบัฟยังอยู่');
  for (let i = 0; i < 3; i++) deck.onEndTurn();
  assert.equal(A.skillPoints, 3);
  assert.equal(A.cardSets.yellow, 0);
  assert.equal(A.cards.length, 4, 'ครบเวลาการ์ดไม่หาย');
  assert.equal(A.statusAmt.cardAtkBonus, 0);
});

test('การ์ดพิเศษ: K เงิน +10 · Q ใช้สกิลฟรีค้างจนใช้ · Joker โบนัส 21 + ความเร็ว 21 เทิร์นหน้า · ทั้งหมดกลับกองกลาง ไม่อยู่ในมือ', () => {
  const { A } = setup();
  A.gold = 0; A.cards = [c(2)]; A.skillPoints = 0;
  for (const special of ['king', 'queen', 'joker']) {
    setDeck([{ special }]);
    A.takeCard = true; A.cardTakenRound = null;
    deck.endOfOwnTurn(A);
    assert.ok(match.centralDeck.some((x) => x.special === special), `${special} กลับกองกลาง`);
  }
  assert.equal(A.gold, 10);
  assert.equal(A.statuses.freecast, 1);
  assert.equal(A.jokerRound, match.roundNumber + 1);
  assert.equal(A.skillPoints, 2, 'โบนัส 21 จาก Joker');
  assert.deepEqual(A.cards, [c(2)]);
  engine.endTurn();
  engine.clearPhaseTimer();
  assert.equal(A.statuses.freecast, 1, 'การ์ดราชินีไม่หายตอนจบเทิร์น');
});

test('กองกลางหมด = สับกองทิ้งกลับ', () => {
  const { A } = setup();
  A.cards = [];
  match.centralDeck = [];
  match.discardPile = [c(4, 'blue')];
  A.takeCard = true;
  deck.endOfOwnTurn(A);
  assert.deepEqual(A.cards, [c(4, 'blue')]);
  assert.equal(match.discardPile.length, 0);
});

test('ตารางสกิลที่ทำความเสียหายครบทุกตัวละคร (characters/_strikeSkills.js)', () => {
  const table = require('../characters/_strikeSkills');
  for (const id of Object.keys(CHAR_BY_ID)) {
    assert.ok(table[id], `ไม่มี ${id}`);
    for (const tier of ['basic', 'secondary', 'ultimate']) {
      const v = table[id][tier];
      assert.ok(typeof v === 'boolean' || typeof v === 'function', `${id}.${tier}`);
    }
  }
});

// ---------- หน้าต่างถามรับการ์ดตอนจบตา (ผู้ใช้สั่ง 2026-12-03 แทนปุ่มสลับ) ----------
function myTurnOrder(id) {
  match.turnOrder = [id]; match.actorIndex = 0; engine.setActor(id);
}
test('จบตา (มีการ์ดในมือ) = ถามรับการ์ด 8 วิ · ตอบ "รับ" = ได้การ์ด แล้วไปคนถัดไป', () => {
  const { A } = setup();
  A.takeCard = true; A.cards = [c(2)];
  setDeck([c(5, 'blue')]);
  myTurnOrder('A');
  engine.waitAction('A');
  assert.equal(engine.gameState, 'ATTACKING');
  assert.deepEqual(engine.buildStateFor('A').cardAsk.id, 'A');
  assert.equal(engine.buildStateFor('B').cardAsk.id, 'A', 'คนอื่นเห็นว่าใครกำลังตัดสิน');
  assert.equal(require('../server/phases/action').answerTakeCard('B', true), false, 'คนอื่นตอบแทนไม่ได้');
  assert.equal(require('../server/phases/action').answerTakeCard('A', true), true);
  assert.equal(A.cards.length, 2);
  assert.equal(match.cardAsk, null);
  assert.notEqual(engine.gameState, 'ATTACKING');
});

test('ปุ่มรับการ์ดอัตโนมัติ: เปิดไว้ = จบตารับเลยไม่ถาม · กดระหว่างหน้าต่างถาม = รับใบนั้น (ผู้ใช้ 2026-12-04)', () => {
  const action = require('../server/phases/action');
  const { A } = setup();
  A.takeCard = true; A.cards = [c(2)];
  setDeck([c(5, 'blue'), c(3, 'green')]);
  myTurnOrder('A');
  engine.waitAction('A');
  assert.ok(match.cardAsk, 'ยังไม่เปิด = ถาม');
  assert.equal(action.setAutoTakeCard('A', true), true);
  assert.equal(match.cardAsk, null, 'กดออโต้ระหว่างถาม = ปิดหน้าต่าง');
  assert.equal(A.cards.length, 2, 'และรับใบนั้น');
  assert.equal(engine.buildStateFor('A').players.find((p) => p.id === 'A').autoTake, true);
  match.roundNumber++;
  myTurnOrder('A');
  engine.waitAction('A');
  assert.equal(match.cardAsk, null, 'เปิดออโต้ = ไม่ถาม');
  assert.equal(A.cards.length, 3);
  action.setAutoTakeCard('A', false);
  match.roundNumber++;
  myTurnOrder('A');
  engine.waitAction('A');
  assert.ok(match.cardAsk, 'ปิดออโต้ = กลับมาถาม');
});

test('ถามรับการ์ด: หมดเวลา = ไม่รับ', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const { A } = setup();
  A.takeCard = true; A.cards = [c(2)];
  setDeck([c(5, 'blue')]);
  myTurnOrder('A');
  engine.waitAction('A');
  assert.ok(match.cardAsk);
  for (let i = 0; i < 81; i++) t.mock.timers.tick(100);
  assert.equal(match.cardAsk, null);
  assert.deepEqual(A.cards, [c(2)], 'หมดเวลา = ไม่รับ');
  assert.equal(A.cardTakenRound, match.roundNumber, 'ถามครั้งเดียวต่อเทิร์น');
});

test('ถามรับการ์ด: ตอบ "ไม่รับ" = ไม่ได้การ์ด · มือว่าง = รับเลยไม่ถาม · ถึง 21 = ไม่ถาม', () => {
  const action = require('../server/phases/action');
  const { A } = setup();
  A.takeCard = true; A.cards = [c(2)];
  setDeck([c(5, 'blue'), c(6, 'green')]);
  myTurnOrder('A');
  engine.waitAction('A');
  action.answerTakeCard('A', false);
  assert.deepEqual(A.cards, [c(2)]);
  // มือว่าง (ตีจนหมด) = ได้การ์ดเลย ไม่ค้างหน้าต่าง
  match.roundNumber++;
  A.cards = [];
  myTurnOrder('A');
  engine.waitAction('A');
  assert.equal(match.cardAsk, null);
  assert.equal(A.cards.length, 1, 'มือว่าง = รับเสมอ');
  // 21 = รับไม่ได้ = ไม่ถาม
  match.roundNumber++;
  A.cards = [c(10), c(10, 'blue'), c(1, 'green')]; A.at21 = true;
  myTurnOrder('A');
  engine.waitAction('A');
  assert.equal(match.cardAsk, null);
  assert.equal(A.cards.length, 3);
});

test('ถามรับการ์ด: ผู้เล่นหลุด = ไม่ถาม (ไม่รับ) · ตีแล้วจบตา = ทิ้งการ์ดก่อนแล้วค่อยถาม', () => {
  const action = require('../server/phases/action');
  const { A, B } = setup();
  A.takeCard = true; A.connected = false; A.cards = [c(2)];
  myTurnOrder('A');
  engine.waitAction('A');
  assert.equal(match.cardAsk, null);
  assert.deepEqual(A.cards, [c(2)]);
  match.roundNumber++;
  A.connected = true; A.cards = [c(3), c(4, 'blue')];
  setDeck([c(5, 'green')]);
  myTurnOrder('A');
  assert.equal(engine.attackTarget('A', 'B', 0), true);
  engine.clearPhaseTimer();
  engine.finishActor(); // ฉากตีจบ → จบตา
  assert.ok(match.cardAsk, 'ตีจบตาแล้วถาม');
  assert.deepEqual(A.cards, [c(4, 'blue')], 'ทิ้งใบที่เลือกก่อนถาม');
  action.answerTakeCard('A', true);
  assert.equal(A.cards.length, 2);
  assert.ok(B);
});

test('ถูกข้ามตา (สตัน) = ยังถามรับการ์ดตอนถึงคิว · ตอบแล้วไปคนถัดไป', () => {
  const action = require('../server/phases/action');
  const { A, B } = setup();
  A.takeCard = true; A.cards = [c(2)]; A.statuses.stun = 1;
  B.takeCard = false;
  setDeck([c(5, 'blue')]);
  match.turnOrder = ['A', 'B']; match.actorIndex = -1;
  action.nextActor();
  assert.ok(match.cardAsk, 'สตันแต่ถามรับการ์ด');
  assert.equal(match.cardAsk.id, 'A');
  action.answerTakeCard('A', true);
  assert.equal(A.cards.length, 2);
  assert.equal(engine.actorId, 'B', 'ไปคนถัดไป');
  assert.equal(engine.gameState, 'ACTION');
});

test('กองกลางเหลือแต่การ์ดพิเศษ = สับกองทิ้งรวมกลับทันที (ผู้ใช้ 2026-12-04)', () => {
  const m = require('../server/match');
  const d = require('../server/deck.js');
  m.lastLog = [];
  m.centralDeck = [{ special: 'king' }, { special: 'queen' }, { special: 'joker' }];
  m.discardPile = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, color: 'blue' }));
  d.drawCardFor({ id: 'x', alive: true, cards: [] });
  assert.equal(m.discardPile.length, 0, 'กองทิ้งถูกสับกลับหมด');
  assert.equal(m.centralDeck.length, 12, '13 ใบ − ที่จั่วไป 1');
  // ทิ้งการ์ดตอนกองกลางเหลือแต่ใบพิเศษ = สับกลับทันทีเช่นกัน
  m.centralDeck = [{ special: 'king' }];
  m.discardPile = [];
  d.discardCard({ cards: [{ value: 4, color: 'red' }] }, 0);
  assert.equal(m.discardPile.length, 0);
  assert.equal(m.centralDeck.length, 2);
});

test('บัค 2026-12-08 "การ์ดน้อย ได้แต่การ์ดพิเศษ": กองกลางบาง = โอกาสการ์ดพิเศษนับการ์ดเลขในกองทิ้งด้วย · มือไม่มีการ์ดเลข + ได้การ์ดพิเศษ = ได้การ์ดเลขเพิ่ม', () => {
  const { A } = setup();
  const nums = (n) => Array.from({ length: n }, (_, i) => ({ value: (i % 10) + 1, color: 'red' }));
  let special = 0;
  const N = 600;
  for (let i = 0; i < N; i++) {
    match.centralDeck = [{ value: 5, color: 'blue' }, { special: 'king' }, { special: 'queen' }, { special: 'joker' }];
    match.discardPile = nums(20);
    const c = deck.drawCardFor(A);
    if (c && c.special) special++;
  }
  assert.ok(special / N < 0.25, `ได้การ์ดพิเศษ ${(100 * special / N).toFixed(0)}% (เดิม ~75%)`);
  // มือว่าง + จั่วได้การ์ดพิเศษ = ได้การ์ดเลขด้วย
  match.centralDeck = [{ special: 'king' }];
  match.discardPile = nums(5);
  A.cards = []; A.cardTakenRound = null; A.takeCard = true;
  const orig = Math.random; Math.random = () => 0; // บังคับทอยได้การ์ดพิเศษ
  try { deck.takeCard(A); } finally { Math.random = orig; }
  assert.ok(A.cards.some((c) => !c.special), 'มีการ์ดเลขในมือ');
});
