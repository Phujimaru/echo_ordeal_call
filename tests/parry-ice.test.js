// ระบบปัดป้องด้วยแต้มการ์ด × Ice Spike ไถลชน — setup แบบ tests/characters/ice_ophy_cards.test.js
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const Ice = require('../server/ice.js');
const match = require('../server/match.js');
const combat = require('../server/combat.js');
const deck = require('../server/deck.js');
const Status = require('../characters/_universal_status.js');

const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require('./cardHelper').stockHands();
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
const ophyHook = () => require('../characters/index').ophy;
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


// ---------- ระบบปัดป้องด้วยแต้มการ์ด × Ice Spike ไถลชน (server/parry.js · ผู้ใช้ 2026-12-07) ----------
const Parry = require('../server/parry.js');

test('Ice Spike ไถลชน: ศัตรูที่จะโดนชนปัดได้ก่อนไถล · ปัดแล้วไม่โดน ไม่กระเด็น · Ice Spike ไถลสะท้อนกลับทางเดิม · ไม่ทิ้งการ์ด', () => {
  const { I, B } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 5, 5]]);
  lay([[2, 5], [3, 5], [4, 5]]);
  B.takeCard = true; B.cards = [{ value: 9, color: 'green' }];
  const before = vit(B);
  engine.setActor('I');
  assert.equal(engine.moveTo('I', 4, 5, { cardIndex: 1 }), true);
  assert.ok(match.parryAsk, 'ถามปัดก่อนไถล');
  assert.equal(match.parryAsk.value, 3);
  assert.deepEqual(I.pos, { x: 2, y: 5 }, 'หยุดรอบนช่องน้ำแข็งแรก');
  Parry.answer('B', 'B', 0);
  assert.equal(match.parryAsk, null);
  assert.equal(vit(B), before, 'ปัดแล้วไม่โดน');
  assert.deepEqual(B.pos, { x: 5, y: 5 }, 'ไม่กระเด็น');
  assert.deepEqual(B.cards, [], 'ผู้ปัดเสียการ์ด');
  assert.deepEqual(I.cards.map((c) => c.value), [2, 3], 'Ice Spike ไม่ทิ้งการ์ด');
  assert.deepEqual(I.pos, { x: 2, y: 5 }, 'ไถลสะท้อนกลับไปสุดน้ำแข็งทางเดิม');
  assert.ok(match.lastLog.some((l) => l.includes('ไถลสะท้อนกลับ')), 'ไถลไปชนแล้วสะท้อนจริง');
  assert.equal(engine.gameState, 'ATTACKING', 'นับเป็นการโจมตี จบตา');
});

test('Ice Spike ไถลชน: ไม่ปัด = ชนตามปกติ + ทิ้งการ์ด', () => {
  const { I, B } = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 5, 5]]);
  lay([[2, 5], [3, 5], [4, 5]]);
  B.takeCard = true; B.cards = [{ value: 9, color: 'green' }];
  B.hp = 10; B.armor = 0;
  engine.setActor('I');
  engine.moveTo('I', 4, 5, { cardIndex: 1 });
  assert.ok(match.parryAsk);
  Parry.answer('B', 'B', null);
  assert.ok(B.hp < 10, 'โดนชน');
  require('../server/deck').flushTurnCard(I); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(I.cards.map((c) => c.value), [2], 'ทิ้งการ์ด 3');
  assert.deepEqual(B.cards.map((c) => c.value), [9]);
});
