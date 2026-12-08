// Ice Spike / Ophy กับระบบการ์ดใหม่ (ผู้ใช้ตัดสิน 2026-12-03 · .claude/plans/char-adapt/ice_spike_ophy.html · UPGRADE_PLAN.md)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const Ice = require('../../server/ice.js');
const match = require('../../server/match.js');
const combat = require('../../server/combat.js');
const deck = require('../../server/deck.js');
const Status = require('../../characters/_universal_status.js');

const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require('../cardHelper').stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setShopPos(null);
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0;
    p.statuses = {}; p.statusAmt = {};
    p.cards = [{ value: 2, color: 'red' }, { value: 3, color: 'blue' }];
    if (p.ophy) { p.ophy.mats = Array(6).fill(null); p.ophy.store = Array(6).fill(null); p.ophy.store[0] = { k: 'base', n: 5 }; } // เกมจริงเริ่ม 0 ขวด (ปรับสมดุลครั้งที่ 2)
  }
  match.skillBeats = []; match.afterCutscene = []; match.cutsceneQueue.length = 0;
  return engine.players;
}
const vit = (p) => (p.hp || 0) + (p.armor || 0);
const lay = (tiles) => tiles.forEach(([x, y]) => Ice.layIce(x, y, null));
const runBeats = (p) => { for (let i = 0; i < 6 && match.skillBeats.length; i++) for (const b of match.skillBeats.splice(0)) combat.withEffectSource(p, b.fn); };
const ophyHook = () => require('../../characters/index').ophy;
const act = (id, key, tile, cardIndex) => combat.withEffectSource(engine.players[id], () => ophyHook().charAction(engine, engine.players[id], key, { tile, cardIndex }));
const matCount = (p, k) => p.ophy.mats.filter((m) => m && m.k === k).reduce((a, m) => a + m.n, 0);

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, boardFx: engine.boardFx, pause: engine.pausePlayingForCutscene };
let rnd;
test.before(() => {
  engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {};
  engine.sfx = () => {}; engine.boardFx = () => {}; engine.pausePlayingForCutscene = () => {};
});
test.after(() => { Object.assign(engine, { triggerCutscene: saved.triggerCutscene, queueCutscene: saved.queueCutscene, skillFlash: saved.skillFlash, sfx: saved.sfx, boardFx: saved.boardFx, pausePlayingForCutscene: saved.pause }); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { rnd = Math.random; Math.random = () => 0.99; });
test.afterEach(() => { Math.random = rnd; engine.setGameMode('ffa'); engine.clearPhaseTimer(); match.skillBeats = []; });

// ---------------- Ice Spike ----------------
test('Ice Spike: เลือด 13 เกราะ 2 · เดิน 3', () => {
  const { I } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 9, 9]]);
  assert.equal(engine.maxHpOf(I), 13);
  assert.equal(engine.maxArmorOf(I), 2);
  assert.equal(engine.baseMovOf(I), 3);
});

test('Ice Spike: ไถลชนตอนเดิน = ทิ้งการ์ดใบที่เลือก + ดาเมจ + จบตา', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { I, B } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 5, 5]]);
  lay([[2, 5], [3, 5], [4, 5]]);
  B.hp = 10; B.armor = 0;
  engine.setActor('I');
  engine.moveTo('I', 4, 5, { cardIndex: 1 });
  require('../../server/deck').flushTurnCard(I); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(I.cards.map((c) => c.value), [2], 'ทิ้งใบที่เลือก (3 ฟ้า)');
  assert.ok(B.hp < 10);
  assert.equal(engine.gameState, 'ATTACKING');
});

test('Ice Spike: มือว่าง = ไถลไปหยุดหน้าศัตรู ไม่มีดาเมจ ไม่กระเด็น ไม่จบตา', () => {
  const { I, B } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 5, 5]]);
  lay([[2, 5], [3, 5], [4, 5]]);
  I.cards = [];
  const before = vit(B);
  engine.setActor('I');
  engine.moveTo('I', 4, 5);
  assert.deepEqual(I.pos, { x: 4, y: 5 });
  assert.equal(vit(B), before);
  assert.deepEqual(B.pos, { x: 5, y: 5 });
  assert.equal(engine.gameState, 'ACTION');
});

test('Ice Spike: วางหนามทับศัตรู ไม่ทิ้งการ์ด', () => {
  const { I, B } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 5, 5]]);
  engine.setActor('I');
  const n = I.cards.length;
  engine.useSkill('I', 'secondary', [], { tile: { x: 5, y: 5 }, dir: 'right' });
  assert.equal(I.cards.length, n);
  assert.ok(B.pos);
});

test('Ice Spike: เผ่าภูตไม่ถูกตรึง (ติดไม่ได้ · ถูกเขียนตรงก็ยังเดินได้)', () => {
  const { I } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 9, 9]]);
  assert.equal(engine.applyDebuff(I, 'rooted', 1, 2), false);
  I.statuses.rooted = 2;
  engine.setActor('I');
  assert.equal(engine.movOf(I), 3);
});

test('Ice Spike: ฟื้นพลังของ Ice Surge กับการ์ดเหลืองซ้อนกัน (+2 ต่อเทิร์น)', () => {
  const { I } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 9, 9]]);
  I.skillPoints = 0;
  Status.applyBuff(I, 'spRegen', null, 3);
  I.cardSets = { red: 0, yellow: 3, b21: 0 };
  I.cards = [{ value: 1, color: 'yellow', set: 'yellow' }, { value: 1, color: 'yellow', set: 'yellow' }, { value: 1, color: 'yellow', set: 'yellow' }];
  Status.tickSpRegen(engine, I);
  deck.onEndTurn();
  assert.equal(I.skillPoints, 2);
});

// ---------------- Ophy ----------------
test('Ophy: ยิงยาทุกครั้งทิ้งการ์ดใบที่เลือก (ยิงช่องว่างก็ทิ้ง)', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }, 0), true);
  runBeats(O);
  require('../../server/deck').flushTurnCard(O); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(O.cards.map((c) => c.value), [3]);
});

test('Ophy: มือว่าง = ยิงยาไม่ได้ (ปุ่มปิด)', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  O.cards = [];
  engine.setActor('O');
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), false);
  const a = ophyHook().hudActions(engine, O).find((x) => x.key === 'ophy:throw');
  assert.equal(a.disabled, true);
});

test('Ophy: calculated ทิ้งการ์ดเฉพาะนัดแรก นัดต่อไปจ่ายพลังงาน 2', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.skillPoints = 4;
  engine.useSkill('O', 'ultimate', []);
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O);
  assert.equal(O.cards.filter((x) => !x.turnCard).length, 1, 'นัดแรก = ใบประจำตา (ค้างในมือถึงจบตา)');
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O);
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O);
  assert.equal(O.cards.filter((x) => !x.turnCard).length, 1, 'นัดที่ 2–3 ไม่จ่ายการ์ดเพิ่ม');
  assert.equal(O.skillPoints, 0);
  // มือว่างแล้วยังยิงต่อได้ด้วยพลังงาน
  const { O: O2 } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O2.skillPoints = 2;
  engine.useSkill('O', 'ultimate', []);
  O2.cards = [{ value: 5, color: 'green' }];
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O2);
  assert.ok(O2.cards[0] && O2.cards[0].turnCard, 'ใบเดียวเป็นใบประจำตา');
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O2);
});

test('Ophy: Lock in โยนสวนได้ไม่เกิน 2 ครั้งต่อเทิร์น', () => {
  const { O, A, B, C } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 5, 7], ['B', 'dummy', 4, 8], ['C', 'dummy', 3, 7]]);
  engine.setActor('O');
  engine.useSkill('O', 'secondary', []);
  assert.ok(O.ophy.lockIn);
  const thrown = [];
  const orig = engine.boardFx;
  engine.boardFx = (ev, pl) => { if (ev === 'ophyFx' && pl.kind === 'throw' && pl.counter) thrown.push(pl); };
  for (const u of [A, B, C]) {
    match.cmdSeq = (match.cmdSeq || 0) + 1;
    engine.setActor(u.id);
    combat.withEffectSource(u, () => engine.dealMixed(O, 1, false));
    ophyHook().flushCounters ? ophyHook().flushCounters(engine, O) : null;
  }
  // คิวสวนกลับปล่อยด้วย setImmediate — เรียกตรงผ่าน onAttacked ทำให้นับครบแล้ว
  engine.boardFx = orig;
  assert.equal(O.ophy.lockIn.uses, 2);
});

test('Ophy: การ์ดที่รับ → เขียว สมุนไพร 1–2 · ฟ้า ลูกแก้ว 1–2 · เหลือง ผลึก 1 · แดงครบ 2 ใบ = ผลึก 1 · การ์ดพิเศษไม่ให้ (ปรับสมดุลครั้งที่ 2)', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  const h = ophyHook();
  Math.random = () => 0.99; // 1–2 → 2
  h.onCardReceived(engine, O, { value: 4, color: 'green' });
  h.onCardReceived(engine, O, { value: 4, color: 'blue' });
  h.onCardReceived(engine, O, { value: 4, color: 'yellow' });
  h.onCardReceived(engine, O, { special: 'king' });
  assert.equal(matCount(O, 'herb'), 2);
  assert.equal(matCount(O, 'orb'), 2);
  assert.equal(matCount(O, 'crystal'), 1);
  Math.random = () => 0; // 1–2 → 1
  h.onCardReceived(engine, O, { value: 4, color: 'green' });
  assert.equal(matCount(O, 'herb'), 3);
  // แดง: ใบแรกยังไม่ได้ · ครบ 2 ใบ (ข้ามเทิร์นได้) = ผลึก 1 · ไม่ให้ลูกแก้วแล้ว
  h.onCardReceived(engine, O, { value: 4, color: 'red' });
  assert.equal(matCount(O, 'crystal'), 1);
  match.roundNumber += 1;
  h.onCardReceived(engine, O, { value: 4, color: 'red' });
  assert.equal(matCount(O, 'crystal'), 2);
  assert.equal(matCount(O, 'orb'), 2);
});

test('Ophy: น้ำบริสุทธิ์ตามแต้มรวมหลังรับการ์ดตอนจบตา (≤6 = 0 · 7–15 = 1 · 16–20 = 2 · 21 = 3)', () => {
  assert.deepEqual([0, 6, 7, 15, 16, 20, 21].map(ophyHook().waterFor || require('../../characters/ophy.js').waterFor), [0, 0, 1, 1, 2, 2, 3]);
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  for (const [cards, want] of [[[{ value: 2, color: 'red' }, { value: 3, color: 'blue' }], 0], [[{ value: 9, color: 'red' }, { value: 8, color: 'blue' }], 2], [[{ value: 10, color: 'red' }, { value: 11, color: 'red' }], 3]]) {
    O.ophy.mats = Array(6).fill(null);
    O.cards = cards;
    O.cardTakenRound = null;
    deck.endOfOwnTurn(O, false); // ไม่รับการ์ด — แต้มเดิม
    assert.equal(matCount(O, 'water'), want);
  }
  // ตาเดียวกันได้ครั้งเดียว
  O.ophy.mats = Array(6).fill(null);
  deck.endOfOwnTurn(O, false);
  assert.equal(matCount(O, 'water'), 0);
});
