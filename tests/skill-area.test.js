// ระยะสกิลบนกระดาน (GRID_PLAN.md §7): เป้าต้องอยู่ในระยะ · บัฟของโอเบรอน = ระยะเดิน · คลื่นดาบมุยมิแนว 4×3
//  และจังหวะบัฟ/สตั้นของจุดจบของความฝัน (§7.4) — ผ่าน engine จริง
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine, resolveRound } = require('../server.js');
const muimi = require('../characters/muimi.js');

const realRandom = Math.random;
const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
// list = [[id, characterId, x, y, teamId?], ...]
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.hp = 5; p.armor = 0; p.shield = 0; p.skillPoints = 8; p.skillUsedRound = false;
    p.statuses = {}; p.statusAmt = {};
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
test.afterEach(() => { Math.random = realRandom; engine.clearPhaseTimer(); });

test('ข้อมูลระยะสกิล: มุยมิ self/แนว 4×1/แนว 5×3 · โอเบรอน รอบตัว/เป้า/เป้า = ระยะเดิน', () => {
  const { CHAR_BY_ID } = require('../characters.js');
  const m = CHAR_BY_ID.muimi, o = CHAR_BY_ID.oberon_summer;
  assert.deepEqual([m.basic.area.kind, m.secondary.area.kind], ['self', 'line']);
  assert.deepEqual(m.ultimate.area, { kind: 'line', len: 5, width: 3, hostile: true });
  for (const t of ['basic', 'secondary', 'ultimate']) assert.equal(o[t].area.range, 'mov');
  assert.equal(o.basic.area.kind, 'aoe');
  for (const ch of [m, o]) for (const t of ['basic', 'secondary', 'ultimate']) assert.doesNotMatch(ch[t].desc, /ก่อนเปิดไพ่|ไพ่แตก/);
});

test('state: ระยะ "mov" ส่งให้ client เป็นตัวเลข = ระยะเดินปกติสูงสุดของผู้เล่น', () => {
  setup([['O', 'oberon_summer', 7, 9], ['X', 'dummy', 0, 4]]);
  const me = engine.buildStateFor('O').players.find((p) => p.id === 'O');
  assert.equal(me.character.secondary.area.range, 4);
  assert.equal(me.character.basic.area.kind, 'aoe');
});

test('นกจาบยามเช้า: เป้าต้องอยู่ในระยะเดิน (4) · ไกลกว่านั้นกดไม่ได้และไม่เสียแต้ม · เลือกตัวเองได้', () => {
  const P = setup([['O', 'oberon_summer', 7, 9], ['N', 'dummy', 7, 5], ['F', 'dummy', 7, 4]]);
  engine.setActor('O');
  engine.useSkill('O', 'secondary', ['F']); // ห่าง 5
  assert.equal(P.O.skillPoints, 8);
  assert.equal(P.F.statuses.obsLark, undefined);
  engine.useSkill('O', 'secondary', ['N']); // ห่าง 4
  assert.equal(P.N.statuses.obsLark, 2);
  assert.equal(P.O.skillPoints, 4);
});

test('ม่านแห่งราตรี: บัฟเฉพาะคนในรัศมีเท่าระยะเดิน (รวมตัวเอง) — คนไกลไม่ได้', () => {
  const P = setup([['O', 'oberon_summer', 7, 9], ['N', 'dummy', 5, 7], ['F', 'dummy', 0, 4]]);
  engine.setActor('O');
  engine.useSkill('O', 'basic');
  assert.ok(P.O.statuses.obsVeil > 0);
  assert.ok(P.N.statuses.obsVeil > 0, 'ห่าง 4 อยู่ในรัศมี');
  assert.equal(P.F.statuses.obsVeil, undefined, 'อยู่ไกลเกินระยะ');
});

test('จุดจบของความฝัน: ให้ก่อนเป้าเดิน = ใช้ได้เทิร์นนี้ แล้วขึ้นเทิร์นใหม่สตั้นทันที', () => {
  const P = setup([['O', 'oberon_summer', 7, 9], ['T', 'dummy', 7, 8]]);
  P.O.cards = [{ value: 20, color: 'blue' }]; P.T.cards = [{ value: 10, color: 'blue' }]; // O เดินก่อน
  resolveRound(); engine.clearPhaseTimer();
  engine.finishActor(); engine.clearPhaseTimer();
  assert.equal(engine.actorId, 'O');
  engine.useSkill('O', 'ultimate', ['T']);
  assert.equal(P.T.statuses.obsDream, 1);
  assert.equal(P.T.obsDreamUseRound, engine.roundNumber);
  engine.endTurn(); engine.clearPhaseTimer();
  assert.equal(P.T.statuses.obsDream, undefined);
  assert.ok(P.T.statuses.stun > 0, 'สตั้นตอนขึ้นเทิร์นใหม่');
});

test('จุดจบของความฝัน: ให้หลังเป้าเดินไปแล้ว = บัฟค้างไปใช้ตาเดินเทิร์นหน้า แล้วค่อยสตั้น', () => {
  const P = setup([['O', 'oberon_summer', 7, 9], ['T', 'dummy', 7, 8]]);
  P.T.cards = [{ value: 20, color: 'blue' }]; P.O.cards = [{ value: 10, color: 'blue' }]; // T เดินก่อน
  resolveRound(); engine.clearPhaseTimer();
  engine.finishActor(); engine.clearPhaseTimer();
  assert.equal(engine.actorId, 'T');
  engine.waitAction('T'); engine.clearPhaseTimer();
  assert.equal(engine.actorId, 'O');
  const r0 = engine.roundNumber;
  engine.useSkill('O', 'ultimate', ['T']);
  assert.equal(P.T.obsDreamUseRound, r0 + 1);
  engine.endTurn(); engine.clearPhaseTimer();
  assert.ok(P.T.statuses.obsDream > 0, 'บัฟยังอยู่ให้ใช้เทิร์นหน้า');
  assert.equal(P.T.statuses.stun, undefined, 'ยังไม่สตั้น');
  engine.setRoundNumber(r0 + 1);
  engine.endTurn(); engine.clearPhaseTimer();
  assert.equal(P.T.statuses.obsDream, undefined);
  assert.ok(P.T.statuses.stun > 0);
});

test('คลื่นดาบมุยมิ: ต้องเลือกทิศ · โดนศัตรูทุกคนในแนว 5×3 เท่าพลังโจมตี (1+3) เกราะรับก่อน · คนนอกแนวไม่โดน · ใช้แล้วจบตาเดิน', () => {
  const P = setup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8], ['B', 'dummy', 6, 4], ['C', 'dummy', 7, 3], ['D', 'dummy', 9, 8]]);
  P.A.armor = 2;
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], {});
  assert.equal(P.M.statuses.muimiTower, undefined, 'ไม่เลือกทิศ = กดไม่ได้');
  engine.useSkill('M', 'ultimate', [], { dir: 'up' });
  assert.ok(P.M.statuses.muimiTower > 0);
  assert.equal(P.A.armor, 0); assert.equal(P.A.hp, 3, 'ดาเมจ 4: เกราะ 2 ก่อน แล้วเลือด 2');
  assert.equal(P.B.hp, 1, 'แนวกว้าง 3 · ยาว 5 (y 8..4)');
  assert.equal(P.C.hp, 5, 'ยาวเกิน 5 ช่อง');
  assert.equal(P.D.hp, 5, 'นอกแนวด้านข้าง');
  // โบนัส +3 เป็นของคลื่นดาบเท่านั้น — ตีปกติระหว่างดาบสะบั้นที่แท้จริงได้ +2
  assert.equal(engine.attackPowerAgainst(P.M, P.D), 1 + muimi.TOWER_ATK_BONUS);
  assert.equal(muimi.TOWER_ATK_BONUS, 2);
  // ท่าไม้ตายจบตาเดินทันที — เดินต่อไม่ได้
  assert.notEqual(engine.actorId === 'M' && engine.gameState === 'ACTION', true);
  assert.equal(engine.moveTo('M', 7, 10), false);
});

test('คลื่นดาบมุยมิ: ศัตรูในแนวหลบได้ทุกคนก็ยังได้ดาบสะบั้นที่แท้จริง (ผู้ใช้ยกเลิกกติกาเสียท่า 2026-12-06)', () => {
  const P = setup([['M', 'muimi', 7, 9], ['E', 'dummy', 7, 8]]);
  engine.applyEvade(P.E, 100);
  Math.random = () => 0;
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], { dir: 'up' });
  assert.equal(P.E.hp, 5, 'หลบหลีก 100%');
  assert.ok(P.M.statuses.muimiTower > 0);
});

test('คลื่นดาบมุยมิ: หลบหลีกหลบได้ · ไม่โดนเพื่อนร่วมทีม', () => {
  const P = setup([['M', 'muimi', 7, 9, 'A'], ['F', 'dummy', 7, 8, 'A'], ['E', 'dummy', 8, 7, 'B'], ['G', 'dummy', 6, 7, 'B']], 'duo');
  engine.applyEvade(P.E, 100);
  Math.random = () => 0;
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], { dir: 'up' });
  assert.equal(P.F.hp, 5, 'เพื่อนร่วมทีมไม่โดน');
  assert.equal(P.E.hp, 5, 'หลบหลีก 100%');
  assert.equal(P.G.hp, 1);
});

test('หายไปซะ: แนว 4×1 ต้องเลือกทิศ · 2 แต้ม · ใช้แล้วเดินไม่ได้อีก', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const P = setup([['M', 'muimi', 2, 7], ['A', 'dummy', 12, 12]]);
  const me = engine.buildStateFor('M').players.find((p) => p.id === 'M');
  assert.deepEqual(me.character.secondary.area, { kind: 'line', len: 4, width: 1, hostile: true });
  assert.equal(me.character.secondary.cost, 2);
  assert.equal(me.muimiDash, muimi.DASH.charges);
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], {});
  assert.equal(P.M.skillPoints, 8, 'ไม่เลือกทิศ = กดไม่ได้');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  t.mock.timers.tick(3000);
  assert.equal(P.M.skillPoints, 6);
  assert.deepEqual(P.M.pos, { x: 6, y: 7 });
  assert.equal(engine.action.locked, true);
  engine.clearPhaseTimer();
});

test('ท่าไม้ตายมุยมิ: คลื่นระเบิดรอบตัว + พื้นระเบิดบนกระดาน (quakeFx) ตามแนวที่เลือก', () => {
  const P = setup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8]]);
  const fx = [];
  const realFx = engine.boardFx;
  engine.boardFx = (event, payload) => fx.push({ event, payload });
  try {
    engine.setActor('M');
    engine.useSkill('M', 'ultimate', [], { dir: 'left' });
  } finally {
    engine.boardFx = realFx;
  }
  assert.deepEqual(fx, [
    { event: 'muimiFx', payload: { kind: 'burst', id: 'M', at: { x: 7, y: 9 } } },
    { event: 'quakeFx', payload: { from: { x: 7, y: 9 }, dir: 'left', len: 5, width: 3, color: engine.colorOf(P.M) } },
  ]);
});
