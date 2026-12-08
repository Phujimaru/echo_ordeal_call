// ระบบปัดป้องด้วยแต้มการ์ด × Ophy ยิงยา (server/parry.js · characters/ophy.js doThrow) — setup แบบ tests/characters/ophy.test.js
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const ophy = require('../characters/ophy.js');
const match = require('../server/match.js');
const combat = require('../server/combat.js');
const { CHAR_BY_ID } = require('../characters.js');

const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0;
    p.statuses = {}; p.statusAmt = {};
    if (p.ophy) p.ophy.mats = Array(6).fill(null); // ระบบการ์ดใหม่: startMatch เข้าลำดับเดินทันที (ได้วัตถุดิบต้นลำดับ) — เทสต์เริ่มจากว่าง
    if (p.ophy) { p.ophy.store = Array(6).fill(null); p.ophy.store[0] = { k: 'base', n: 5 }; } // เกมจริงเริ่ม 0 ขวด (ปรับสมดุลครั้งที่ 2) — เทสต์เดิมใช้ 5
  }
  match.skillBeats = []; match.afterCutscene = []; match.cutsceneQueue.length = 0;
  return engine.players;
}
const runBeats = (p) => { for (let i = 0; i < 6 && match.skillBeats.length; i++) for (const b of match.skillBeats.splice(0)) combat.withEffectSource(p, b.fn); };
const view = (viewerId, id) => engine.buildStateFor(viewerId).players.find((p) => p.id === id);
const hook = () => require('../characters/index').ophy;
const act = (id, key, tile) => combat.withEffectSource(engine.players[id], () => hook().charAction(engine, engine.players[id], key, { tile }));
const mats = (p, list) => { p.ophy.mats = Array(6).fill(null); list.forEach(([k, n], i) => { p.ophy.mats[i] = { k, n }; }); };

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, pause: engine.pausePlayingForCutscene };
let rnd;
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
  engine.sfx = () => {};
  engine.pausePlayingForCutscene = () => {};
});
test.after(() => {
  Object.assign(engine, { triggerCutscene: saved.triggerCutscene, queueCutscene: saved.queueCutscene, skillFlash: saved.skillFlash, sfx: saved.sfx, pausePlayingForCutscene: saved.pause });
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
test.beforeEach(() => { rnd = Math.random; });
test.afterEach(() => { Math.random = rnd; engine.setGameMode('ffa'); engine.setCycleShift(0); engine.clearPhaseTimer(); match.skillBeats = []; });


// ---------- ระบบปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้ 2026-12-07) ----------
const Parry = require('../server/parry.js');
const throwCard = (id, tile, cardIndex) => combat.withEffectSource(engine.players[id], () => hook().charAction(engine, engine.players[id], 'ophy:throw', { tile, cardIndex }));
const c = (value, color = 'red') => ({ value, color });

test('ยิงยา: ศัตรูในวงปัดด้วยใบที่สูงกว่า = ไม่โดนยา · ผู้ปัดเสียการ์ด · ทุกศัตรูในวงปัดได้ = Ophy ไม่ทิ้งการ์ด', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 8]]);
  A.takeCard = true; O.cards = [c(3)]; A.cards = [c(5, 'blue')];
  engine.setActor('O');
  Math.random = () => 0.99; // ไม่หลบ
  assert.equal(throwCard('O', { x: 7, y: 7 }, 0), true);
  assert.ok(match.parryAsk, 'เปิดหน้าต่างปัด');
  assert.equal(match.parryAsk.value, 3);
  Parry.answer('A', 'A', 0);
  runBeats(O);
  assert.ok(!(A.statuses.elWater > 0), 'ปัดแล้วไม่โดนยา');
  assert.deepEqual(A.cards, [], 'ผู้ปัดเสียการ์ด');
  assert.deepEqual(O.cards, [c(3)], 'Ophy ไม่ทิ้งการ์ด');
  assert.equal(ophy.potionCount(O.ophy, 'base'), 4, 'ยาขวดนั้นใช้ไปแล้ว');
});

test('calculated: นัดต่อไป (ไม่ทิ้งการ์ด) เทียบแต้มการ์ดนัดแรกของชุด (ผู้ใช้เลือก)', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 8]]);
  A.takeCard = true; O.cards = [c(3), c(4, 'blue')]; A.cards = [c(9, 'green'), c(2)];
  engine.setActor('O');
  Math.random = () => 0.99;
  O.skillPoints = 4;
  engine.useSkill('O', 'ultimate', []);
  assert.ok(O.ophy.calc);
  throwCard('O', { x: 7, y: 7 }, 0); // นัดแรก การ์ด 3
  assert.ok(match.parryAsk);
  Parry.answer('A', 'A', null); // ไม่ปัด
  runBeats(O);
  assert.ok(A.statuses.elWater > 0, 'นัดแรกโดน');
  assert.ok(O.cards.find((x) => x.value === 3 && x.turnCard), 'นัดแรก = การ์ด 3 เป็นใบประจำตา');
  A.statuses = {}; A.statusAmt = {};
  throwCard('O', { x: 7, y: 7 }, 0); // นัดสอง ไม่ทิ้งการ์ด — เทียบแต้ม 3
  assert.ok(match.parryAsk, 'นัดสองถามปัดด้วย');
  assert.equal(match.parryAsk.value, 3, 'แต้มนัดแรก');
  Parry.answer('A', 'A', A.cards.findIndex((x) => x.value === 9));
  runBeats(O);
  assert.ok(!(A.statuses.elWater > 0), 'นัดสองปัดได้');
  assert.deepEqual(A.cards, [c(2)]);
  require('../server/deck').flushTurnCard(O); // จบตา = ใบประจำตาลงกองทิ้ง
  assert.deepEqual(O.cards, [c(4, 'blue')], 'นัดสองไม่จ่ายการ์ดเพิ่ม · จบตาเสียแค่ใบประจำตา');
  assert.notEqual(match.actorId, 'O', 'นัดสองถูกปัดสำเร็จ = จบตา (ผู้ใช้ 2026-12-08)');
  assert.ok(O.skillPoints < 4, 'จ่ายพลังงานนัดสองแล้ว');
});

test('ยิงยาสายฟ้า/ไฟลงวงที่มีเมล็ดพืช = จุดเมล็ด (ผู้ใช้ 2026-12-09 "ปาขวดไฟฟ้าใส่เมล็ดไม่ทำงาน")', () => {
  const El = require('../server/element.js');
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 9]]);
  O.ophy.call = Array(6).fill(null); O.ophy.call[0] = { k: 'bolt', n: 2 }; O.ophy.cursor = 0;
  O.cards = [c(3)]; A.cards = [];
  match.elemSeeds = [];
  El.addSeed(A, O, { x: 7, y: 7 });
  assert.equal(match.elemSeeds.length, 1);
  engine.setActor('O');
  Math.random = () => 0.99;
  assert.equal(throwCard('O', { x: 7, y: 7 }, 0), true);
  runBeats(O);
  assert.equal(match.elemSeeds.length, 0, 'เมล็ดแตก (เบ่งบานสะพรั่ง)');
});

test('ยิงยาแล้วถูกปัดสำเร็จ = จบตาหลังฉากยิง (ผู้ใช้ 2026-12-09 "ถูก parry แล้วโยนขวดต่อ")', () => {
  const timers = require('../server/timers.js');
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 8], ['B', 'dummy', 12, 2]]);
  A.takeCard = true; O.cards = [c(3)]; A.cards = [c(5, 'blue')];
  engine.setActor('O');
  Math.random = () => 0.99;
  const origStart = timers.startPhaseTimer, fires = [];
  engine.pausePlayingForCutscene = saved.pause;
  timers.startPhaseTimer = (s, fn) => { fires.push(fn); };
  try {
    assert.equal(throwCard('O', { x: 7, y: 7 }, 0), true);
    assert.ok(match.parryAsk);
    Parry.answer('A', 'A', 0); // ปัดสำเร็จ (5 > 3)
    // ไล่จังหวะฉากจนกลับเข้าตาเดิน (ไม่ยิงตัวจับเวลาตาเดินเอง — นั่นคือหมดเวลา)
    for (let i = 0; i < 8 && fires.length && match.actorId === 'O' && match.gameState !== 'ACTION'; i++) fires.shift()();
  } finally { timers.startPhaseTimer = origStart; engine.pausePlayingForCutscene = () => {}; engine.clearPhaseTimer(); }
  assert.notEqual(match.actorId, 'O', 'จบตาแล้ว ยิงต่อไม่ได้');
});
