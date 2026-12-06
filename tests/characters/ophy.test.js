// Ophy นักเล่นแร่แปรธาตุ (ophy) — กระเป๋าวิเศษ / ปรุงยา / ปืนยิงยา / Lock in / calculated (GRID_PLAN §7.43)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const ophy = require('../../characters/ophy.js');
const match = require('../../server/match.js');
const combat = require('../../server/combat.js');
const { CHAR_BY_ID } = require('../../characters.js');

const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require("../cardHelper").stockHands();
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
const hook = () => require('../../characters/index').ophy;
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

test('ข้อมูล: ยาก · 13/2 · พลังงาน 0/8 · ปรุงยา 0 / Lock in 2 / calculated 0', () => {
  const ch = CHAR_BY_ID.ophy;
  assert.equal(ch.difficulty, 'hard');
  assert.deepEqual([ch.basic.cost, ch.secondary.cost, ch.ultimate.cost], [0, 2, 0]);
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 9, 7]]);
  assert.equal(engine.maxHpOf(O), 13);
  assert.equal(engine.maxArmorOf(O), 2);
  assert.equal(engine.maxSkillOf(O), 8);
  hook().resetCombat(O);
  assert.equal(ophy.potionCount(O.ophy, 'base'), 0); // ปรับสมดุลครั้งที่ 2: เริ่ม 0 ขวด
});

test('ปรุงยาถูกสูตร (สลับตำแหน่งได้) → ยาเข้ากักตุน · ไม่กินโควตา · ไม่ล็อกการเดิน', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 9, 7]]);
  engine.setActor('O');
  mats(O, [['water', 3], ['herb', 4]]);
  Math.random = () => 0.99; // ไม่ฟรี
  engine.useSkill('O', 'basic', [], { form: 'brew:m1,m0,m1' });
  assert.equal(ophy.potionCount(O.ophy, 'base'), 6);
  assert.equal(O.ophy.mats[1].n, 2);
  assert.equal(O.ophy.mats[0].n, 2);
  assert.equal(O.skillUsedRound, false);
  assert.equal(engine.action.locked, false);
  engine.useSkill('O', 'basic', [], { form: 'brew:m1,m1,m0' });
  assert.equal(ophy.potionCount(O.ophy, 'base'), 7);
});

test('ปรุงสำเร็จติดกัน 3 ขวด = ฟื้นพลัง 1 ขั้น (ปรับสมดุลครั้งที่ 2)', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 9, 7]]);
  engine.setActor('O');
  mats(O, [['water', 9], ['herb', 15]]);
  Math.random = () => 0.99;
  for (let i = 0; i < 3; i++) engine.useSkill('O', 'basic', [], { form: 'brew:m1,m1,m0' });
  assert.equal(O.statuses.spRegen, 1);
});

test('ปรุงผิดสูตร: เสีย 2 ใน 3 · ระเบิดโดนตัวเอง+ศัตรูรอบตัว 1 · ผลัก 2 · จบตา', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 5, 7]]);
  engine.setActor('O');
  mats(O, [['water', 1], ['orb', 1], ['spirit', 1]]);
  Math.random = () => 0.9; // ไม่หลบ
  const hpO = O.hp + O.armor, hpA = A.hp + A.armor;
  engine.useSkill('O', 'basic', [], { form: 'brew:m0,m1,m2' });
  assert.equal(O.ophy.mats.filter(Boolean).length, 1);
  assert.equal(O.hp + O.armor, hpO - 1);
  assert.equal(A.hp + A.armor, hpA - 1);
  assert.equal(A.pos.x, 7);
  assert.equal(O.ophy.streak, 0);
});

test('ยิงยา: ระยะ 3 วง 3×3 · ไม่มีดาเมจ · ตั้งต้น = คราบน้ำ + ภูมิต่ำ · ตาละครั้ง · เดินต่อไม่ได้', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 8]]);
  engine.setActor('O');
  Math.random = () => 0.99; // ไม่หลบ
  const hp = A.hp + A.armor;
  assert.equal(act('O', 'ophy:throw', { x: 8, y: 7 }), false); // ระยะ 4
  assert.equal(act('O', 'ophy:throw', { x: 7, y: 7 }), true);
  runBeats(O);
  assert.equal(A.hp + A.armor, hp);
  assert.ok(A.statuses.elWater > 0);
  assert.ok(A.statuses.immLow > 0);
  assert.equal(engine.action.locked, true);
  assert.equal(ophy.potionCount(O.ophy, 'base'), 4);
  assert.equal(act('O', 'ophy:throw', { x: 7, y: 7 }), false);
});

test('ภูมิต่ำ: คราบธาตุครั้งต่อไปนานขึ้น 2 เทิร์น', () => {
  const { A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 8]]);
  const E = require('../../server/element.js');
  A.statuses.immLow = 2;
  E.apply(A, 'fire', null);
  assert.equal(A.statuses.elFire, E.AURA_TURNS + 2);
});

test('ยิงโดนตัวเองถ้าอยู่ในวง · ลำดับเรียกใช้วนและข้ามช่องว่าง', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.ophy.call[0] = { k: 'heal', n: 1 }; O.ophy.call[2] = { k: 'invis', n: 2 };
  assert.deepEqual(ophy.queueOf(O.ophy), ['heal', 'invis', 'invis', 'base']);
  O.hp = 5;
  act('O', 'ophy:throw', { x: 5, y: 7 });
  runBeats(O);
  assert.equal(O.hp, 6);
  assert.ok(O.statuses.mend > 0);
  assert.deepEqual(ophy.queueOf(O.ophy), ['invis', 'invis', 'base', 'base']);
});

test('ปฏิกิริยาโดย Ophy: วัตถุดิบตก 3 (คนละช่อง) · เดินพิเศษ 3 ช่อง · เดินเก็บได้พลังงาน +2 (ย้อนได้)', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 7]]);
  engine.setActor('O');
  O.ophy.call[0] = { k: 'flame', n: 1 };
  A.statuses.elWater = 2;
  Math.random = () => 0.5;
  act('O', 'ophy:throw', { x: 7, y: 7 });
  runBeats(O);
  assert.equal(O.ophy.drops.length, 3);
  assert.equal(new Set(O.ophy.drops.map((d) => `${d.x},${d.y}`)).size, 3);
  assert.equal(engine.action.locked, false);
  assert.equal(engine.movOf(O), 3);
  const d = O.ophy.drops[0];
  O.skillPoints = 0;
  O.ophy.drops = [{ ...d, x: 5, y: 7 }];
  engine.moveTo('O', 5, 7);
  assert.equal(O.skillPoints, 2);
  assert.equal(O.ophy.drops.length, 0);
  engine.undoMove('O');
  assert.equal(O.skillPoints, 0);
  assert.equal(O.ophy.drops.length, 1);
});

test('ปรับสมดุล 2026-11-24: วัตถุดิบตกไม่ทับช่องที่มียูนิต', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 7]]);
  engine.setActor('O');
  O.ophy.call[0] = { k: 'flame', n: 1 };
  A.statuses.elWater = 2;
  Math.random = () => 0.5; // เดิมสุ่มได้ช่องกลาง = ช่องที่ A ยืน
  act('O', 'ophy:throw', { x: 7, y: 7 });
  runBeats(O);
  assert.equal(O.ophy.drops.length, 3);
  assert.ok(O.ophy.drops.every((d) => !(d.x === 7 && d.y === 7)), JSON.stringify(O.ophy.drops));
});

test('ปรับสมดุล 2026-11-24: ดื่มยาขยายปฏิกิริยา 5×5 ได้เทิร์นละ 1 ครั้ง', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.ophy.store[1] = { k: 'flame', n: 2 };
  O.hp = 13; O.armor = 2;
  const E = require('../../server/element.js');
  const ring = E.withRing;
  let wide = 0;
  E.withRing = (...a) => { wide++; return ring(...a); };
  try {
    O.statuses.elWater = 2;
    act('O', 'ophy:drink:s1');
    O.statuses = { elWater: 2 }; O.hp = 13;
    act('O', 'ophy:drink:s1');
  } finally { E.withRing = ring; }
  assert.equal(wide, 1);
});

test('ช่องพลังงาน 3 จุด ระยะ 5 อยู่ 2 เทิร์น · เดินผ่านได้ลูกแก้ว 1 (ปรับสมดุลครั้งที่ 2)', () => {
  const { O } = setup([['O', 'ophy', 8, 8], ['A', 'dummy', 20, 8]]);
  const r0 = engine.roundNumber;
  O.ophy.nodes = [];
  hook().onRoundStartTick(engine, O);
  assert.equal(O.ophy.nodes.length, 3);
  const Board = require('../../server/board.js');
  for (const n of O.ophy.nodes) assert.ok(Board.dist({ x: 8, y: 8, size: 1 }, { x: n.x, y: n.y, size: 1 }) <= 5);
  match.roundNumber = r0 + 1;
  hook().onRoundStartTick(engine, O);
  assert.equal(O.ophy.nodes.length, 6); // ชุดก่อนยังอยู่ (2 เทิร์น)
  match.roundNumber = r0 + 2;
  hook().onRoundStartTick(engine, O);
  assert.equal(O.ophy.nodes.length, 6); // ชุดแรกหมดอายุ
  match.roundNumber = r0;
  // เดินผ่าน = ลูกแก้ว 1
  O.ophy.nodes = [{ x: 9, y: 8, until: r0 + 5 }];
  mats(O, []);
  Math.random = () => 0.99;
  hook().afterWalk(engine, O, [{ x: 8, y: 8 }, { x: 9, y: 8 }]);
  assert.equal(O.ophy.mats[0].k, 'orb');
  assert.equal(O.ophy.mats[0].n, 1);
});

test('ติดตัว: ดาเมจปฏิกิริยาที่ Ophy ได้รับ −1', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['B', 'dummy', 12, 7]]);
  O.statuses.elWater = 2; O.armor = 0; O.hp = 13;
  const E = require('../../server/element.js');
  engine.withEffectSource(null, () => E.apply(O, 'fire', null));
  assert.equal(O.hp, 11); // ระเหย +3 −1
});

test('ติดตัว: ลบสกิลติดตัว = ไม่ลดดาเมจปฏิกิริยา', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['B', 'dummy', 12, 7]]);
  O.statuses.elWater = 2; O.statuses.noPassive = 2; O.armor = 0; O.hp = 13;
  const E = require('../../server/element.js');
  engine.withEffectSource(null, () => E.apply(O, 'fire', null));
  assert.equal(O.hp, 10);
});

test('ดื่มยาเอง: ไม่ล็อกการเดิน · นก (เดิน 6 · บิน · ไม่มีสกิล) · วาร์ปเลือกช่องในระยะ 4', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.ophy.store[1] = { k: 'morph', n: 1 }; O.ophy.store[2] = { k: 'warp', n: 1 };
  assert.equal(act('O', 'ophy:drink:s2', { x: 9, y: 7 }), false);
  assert.equal(act('O', 'ophy:drink:s2', { x: 6, y: 8 }), true);
  assert.deepEqual(O.pos, { x: 6, y: 8 });
  assert.equal(act('O', 'ophy:drink:s1'), true);
  assert.ok(O.statuses.bird > 0);
  assert.equal(engine.baseMovOf(O), 6);
  assert.equal(engine.action.locked, false);
  assert.equal(view('O', 'O').stageNoSkill, true);
});

test('ยาแปลงร่างที่ยิงใส่ศัตรู = ไก่ (เดิน 3 · ตีประชิด · ไม่มีสกิล)', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 6, 7]]);
  engine.setActor('O');
  O.ophy.call[0] = { k: 'morph', n: 1 };
  Math.random = () => 0.99;
  act('O', 'ophy:throw', { x: 6, y: 7 });
  runBeats(O);
  assert.ok(A.statuses.chicken > 0);
  assert.equal(engine.baseMovOf(A), 3);
  assert.deepEqual(engine.rangeOf(A), [1, 1]);
  assert.equal(view('O', 'A').morph, 'chicken');
});

test('Lock in: ถูกโจมตี = โยนยาสวนกลับ · ครบเทิร์นไม่เสียหาย = ได้ยา 1 ขวด', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 8, 7]]);
  engine.setActor('O');
  engine.useSkill('O', 'secondary', []);
  assert.ok(O.ophy.lockIn);
  Math.random = () => 0.99;
  combat.notifyAttacked(O, A, 'skill');
  ophy.flushCounters(engine, O);
  assert.ok(A.statuses.elWater > 0);
  assert.equal(ophy.potionCount(O.ophy, 'base'), 4);
  const total = ophy.potionTotal(O.ophy);
  engine.setRoundNumber(engine.roundNumber + 1);
  hook().onActorStart(engine, O);
  assert.equal(O.ophy.lockIn, null);
  assert.equal(ophy.potionTotal(O.ophy), total + 1);
});

test('Lock in: เสียหายระหว่างนั้น = ไม่ได้รางวัล', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 8, 7]]);
  engine.setActor('O');
  engine.useSkill('O', 'secondary', []);
  engine.dealMixed(O, 1);
  const total = ophy.potionTotal(O.ophy);
  engine.setRoundNumber(engine.roundNumber + 1);
  hook().onActorStart(engine, O);
  assert.equal(ophy.potionTotal(O.ophy), total);
});

test('calculated: ยิงต่อเนื่อง ครั้งแรกฟรี ต่อไป 2 · ยิงไปแล้วใช้ท่าไม้ตายไม่ได้', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.skillPoints = 4;
  engine.useSkill('O', 'ultimate', []);
  assert.ok(O.ophy.calc);
  for (let i = 0; i < 3; i++) { assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), true); runBeats(O); }
  assert.equal(O.skillPoints, 0);
  assert.equal(act('O', 'ophy:throw', { x: 6, y: 7 }), false);
  const { O: O2 } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  act('O', 'ophy:throw', { x: 6, y: 7 }); runBeats(O2);
  engine.useSkill('O', 'ultimate', []);
  assert.equal(O2.ophy.calc, null);
});

test('เรียงกระเป๋า: ของชุดเดิมเท่านั้น · คูลดาวน์ 1 เทิร์น', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  assert.equal(act('O', 'ophy:sort:c:base.5|||||/s:|||||/m:|||||'), true);
  assert.equal(O.ophy.call[0].k, 'base');
  assert.equal(act('O', 'ophy:sort:c:|||||/s:base.5|||||/m:|||||'), false); // คูลดาวน์
  assert.equal(O.ophy.sortReady - engine.roundNumber, 1); // ป้าย ⏳1
  engine.setRoundNumber(engine.roundNumber + 1); // เทิร์นถัดไปเรียงได้อีก
  assert.equal(act('O', 'ophy:sort:c:|||||/s:base.6|||||/m:|||||'), false); // ของไม่ตรง
  assert.equal(act('O', 'ophy:sort:c:|||||/s:base.3|base.2||||/m:|||||'), true);
});

test('ให้ยาเพื่อนที่ยืนติดกัน (duo) → ไอเทมในกระเป๋าเพื่อน · เพื่อนดื่มได้', () => {
  const { O, B } = setup([['O', 'ophy', 4, 7, 't1'], ['B', 'dummy', 5, 7, 't1'], ['C', 'dummy', 12, 7, 't2']], 'duo');
  engine.setActor('O');
  O.ophy.store[1] = { k: 'heal', n: 1 };
  assert.equal(act('O', 'ophy:give:s1:B'), true);
  const it = B.inventory.find((x) => x.type === 'ophyPotion');
  assert.ok(it);
  B.hp = 3;
  engine.setActor('B');
  engine.useInventoryItem('B', it.uid);
  assert.equal(B.hp, 4);
  assert.ok(!B.inventory.includes(it));
});

test('state: คนอื่นเห็นลำดับยา 4 ขวด ไม่เห็นกระเป๋า', () => {
  setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  const other = view('A', 'O');
  assert.deepEqual(other.ophy.queue, ['base', 'base', 'base', 'base']);
  assert.equal(other.ophy.call, undefined);
  assert.ok(Array.isArray(view('O', 'O').ophy.store));
});

test('เนิฟ 2026-11-24: น้ำยาล่องหนหลุดเมื่อโจมตีหรือถูกโจมตี', () => {
  const Vis = require('../../server/visibility.js');
  const P = setup([['O', 'ophy', 3, 3], ['M', 'muimi', 4, 3], ['K', 'muimi', 8, 8]]);
  const O = P.O, M = P.M, K = P.K;
  // ตีปกติ: ทั้งคนตีและคนโดนหลุด
  O.statuses.invis = 2; M.statuses.invis = 2;
  Vis.onHostileAct(O, 'strike', M);
  assert.equal(O.statuses.invis, undefined);
  assert.equal(M.statuses.invis, undefined);
  // ถูกทำร้ายในตาของคนอื่น: คนโดนหลุด · ต้นตอที่ทำในตาตัวเองก็หลุด
  O.statuses.invis = 2; K.statuses.invis = 2;
  match.actorId = 'K';
  combat.withEffectSource(K, () => engine.dealMixed(O, 1));
  assert.equal(O.statuses.invis, undefined);
  assert.equal(K.statuses.invis, undefined);
  // ผลค้างนอกตาของต้นตอ (เช่นไฟไหม้ตอนจบเทิร์น): ต้นตอไม่หลุด
  O.statuses.invis = 2; K.statuses.invis = 2;
  match.actorId = 'M';
  combat.withEffectSource(K, () => engine.dealMixed(O, 1));
  assert.equal(O.statuses.invis, undefined);
  assert.equal(K.statuses.invis, 2);
  // สกิลพื้นที่แบบโจมตีโดนศัตรู: ผู้ใช้กับคนโดนหลุด
  O.statuses.invis = 2; M.statuses.invis = 2;
  Vis.onAreaHit(O, ['M']);
  assert.equal(O.statuses.invis, undefined);
  assert.equal(M.statuses.invis, undefined);
  // ใช้ไอเทมใส่คนอื่นไม่ใช่การโจมตี
  O.statuses.invis = 2;
  Vis.onHostileAct(O, 'item');
  assert.equal(O.statuses.invis, 2);
  match.actorId = null;
});

// ---------------- ปรับสมดุลครั้งที่ 2 (2026-12-04 · เพื่อนผู้ใช้) ----------------
const matN = (p, k) => p.ophy.mats.filter((m) => m && m.k === k).reduce((a, m) => a + m.n, 0);

test('ปรับสมดุล 2: ดื่มได้ไม่เกิน 4 ครั้งต่อเทิร์น · ครั้งละพลังงาน 1 · พลังงานไม่พอ = ดื่มไม่ได้', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.ophy.store[1] = { k: 'heal', n: 5 };
  O.skillPoints = 8;
  for (let i = 0; i < 4; i++) assert.equal(act('O', 'ophy:drink:s1'), true, `ครั้งที่ ${i + 1}`);
  assert.equal(O.skillPoints, 4);
  assert.equal(act('O', 'ophy:drink:s1'), false);
  assert.equal(view('O', 'O').ophy.drinkLeft, 0);
  engine.setRoundNumber(engine.roundNumber + 1);
  O.skillPoints = 0;
  assert.equal(act('O', 'ophy:drink:s1'), false);
  O.skillPoints = 1;
  assert.equal(act('O', 'ophy:drink:s1'), true);
  assert.equal(O.skillPoints, 0);
});

test('ปรับสมดุล 2: ดื่มแล้วเกิดปฏิกิริยา = ไม่ได้เดินพิเศษ', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.ophy.store[1] = { k: 'flame', n: 1 };
  O.statuses.elWater = 2;
  engine.action.movLeft = 1;
  act('O', 'ophy:drink:s1');
  assert.notEqual(engine.action.movLeft, 3);
});

test('ปรับสมดุล 2: ปรุงเสร็จซ้อนกองชื่อเดียวกันให้ครบ 5 ก่อน (แถวเรียกใช้ก็ได้) แล้วค่อยช่องว่างกักตุน', () => {
  const s = { call: Array(6).fill(null), store: Array(6).fill(null), mats: Array(6).fill(null) };
  s.call[2] = { k: 'heal', n: 4 };
  s.store[0] = { k: 'base', n: 5 };
  assert.ok(ophy.addPotion(s, 'heal'));
  assert.equal(s.call[2].n, 5);
  assert.ok(ophy.addPotion(s, 'heal'));
  assert.deepEqual(s.store[1], { k: 'heal', n: 1 });
});

test('ปรับสมดุล 2: วัตถุดิบชื่อเดียวกันตันที่ 15 ทั้งกระเป๋า', () => {
  const s = { call: [], store: [], mats: Array(6).fill(null) };
  assert.equal(ophy.addMat(s, 'herb', 20), 15);
  assert.equal(ophy.addMat(s, 'herb', 1), 0);
  assert.equal(s.mats.filter(Boolean).length, 1);
  assert.equal(ophy.addMat(s, 'water', 3), 3);
});

test('ปรับสมดุล 2: Ophy ไม่ติดภูมิต่ำ (ยิงโดนตัวเอง) · ล่องหน 1 เทิร์น', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 5, 7]]);
  engine.setActor('O');
  Math.random = () => 0.99;
  act('O', 'ophy:throw', { x: 5, y: 7 }); runBeats(O);
  assert.ok(!(O.statuses.immLow > 0));
  assert.ok(A.statuses.immLow > 0);
  const { O: O2 } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  match.actorId = null;
  O2.ophy.store[1] = { k: 'invis', n: 1 };
  engine.setActor('O');
  const before = engine.hasActed;
  engine.hasActed = () => false;
  match.actorId = null;
  try { combat.withEffectSource(O2, () => hook().drinkItem(engine, O2, { potion: 'invis' })); } finally { engine.hasActed = before; }
  assert.equal(O2.statuses.invis, 1);
});

test('ปรับสมดุล 2: วัตถุดิบที่ตกไม่ทับของบนพื้น (วัตถุดิบ/ช่องพลังงาน) · ไม่มีที่ = ไม่ตก', () => {
  const { O, A } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 7, 7]]);
  engine.setActor('O');
  O.ophy.call[0] = { k: 'flame', n: 1 };
  A.statuses.elWater = 2;
  const r = engine.roundNumber + 5;
  // เหลือช่องว่างในวง 3×3 รอบ A แค่ (8,8)
  O.ophy.drops = [[6, 6], [7, 6], [8, 6], [6, 7], [8, 7], [6, 8]].map(([x, y], i) => ({ id: 100 + i, x, y, k: 'herb', until: r }));
  O.ophy.nodes = [{ x: 7, y: 8, until: r }];
  Math.random = () => 0.5;
  act('O', 'ophy:throw', { x: 7, y: 7 }); runBeats(O);
  const fresh = O.ophy.drops.filter((d) => d.id < 100);
  assert.equal(fresh.length, 1);
  assert.deepEqual([fresh[0].x, fresh[0].y], [8, 8]);
});

test('ปรับสมดุล 2: สสารวิญญาณ — ได้รับดีบัฟ 85% ได้ 1 · พ้น 85% ไม่ได้', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  Math.random = () => 0.5;
  match.cmdSeq = (match.cmdSeq || 0) + 1;
  engine.applyDebuff(O, 'weak', null, 2);
  assert.equal(matN(O, 'spirit'), 1);
  match.cmdSeq += 1;
  engine.applyBurn(O, 1);
  assert.equal(matN(O, 'spirit'), 2);
  Math.random = () => 0.9;
  match.cmdSeq += 1;
  engine.applyDebuff(O, 'fragile', null, 2);
  assert.equal(matN(O, 'spirit'), 2);
  // บัฟไม่นับ
  Math.random = () => 0.1;
  match.cmdSeq += 1;
  engine.applyBuff(O, 'resist', null, 1);
  assert.equal(matN(O, 'spirit'), 2);
});

test('ปรับสมดุล 2: ผลึกเวท 45% ได้ 1 · แก่นชีพจรได้ทีละ 1 · สมุนไพรจากเดิน 1–3', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  Math.random = () => 0.44; // < 45% ผลึก · < 85% ชีพจร
  act('O', 'ophy:throw', { x: 6, y: 7 }); runBeats(O);
  assert.equal(matN(O, 'crystal'), 1);
  mats(O, []);
  engine.dealMixed(O, 1);
  assert.equal(matN(O, 'pulse'), 1);
  mats(O, []);
  O.ophy.walkCarry = 3; O.ophy.walkNow = 0;
  Math.random = (() => { const seq = [0.1, 0.99]; let i = 0; return () => seq[i++ % seq.length]; })();
  hook().onActorEnd(engine, O);
  assert.equal(matN(O, 'herb'), 3);
});

test('น้ำยาเยียวยา (เนิฟ 2026-12-06): พลังชีวิตต่ำกว่า 9 = ฟื้น 1 + เยียวยา 1 · 9 ขึ้นไป = เยียวยา 1 อย่างเดียว', () => {
  const { O } = setup([['O', 'ophy', 4, 7], ['A', 'dummy', 12, 7]]);
  engine.setActor('O');
  O.hp = 8; O.statuses = {};
  combat.withEffectSource(O, () => hook().drinkItem(engine, O, { potion: 'heal' }));
  assert.equal(O.hp, 9);
  assert.equal(O.statuses.mend, 1);
  O.statuses = {};
  combat.withEffectSource(O, () => hook().drinkItem(engine, O, { potion: 'heal' }));
  assert.equal(O.hp, 9);
  assert.equal(O.statuses.mend, 1);
});
