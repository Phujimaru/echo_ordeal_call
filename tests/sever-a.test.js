// ตัดผลสกิล (server/sever.js — ระบบกลาง) — ฮุค severables ชุด A:
//  muimi · ice_spike · kate/emiliko
//  เปิดผล → sever.latest คืนอันล่าสุด → sever.cut ปิดผล + สกิลนั้นอยู่ในสภาพหลังหมดเวลาตามปกติ · ไม่มีผล = null
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const CHAR_HOOKS = require('../characters/index.js');

const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
// list = [[id, characterId, x, y], ...] — แถว y = 5 ของภูมิภาค I เป็นพื้นโล่ง · ['K~duo', null, x, y] = ตำแหน่งเอมิลิโกะ
function setup(list) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.filter(([, ch]) => ch).forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setShopPos(null);
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0;
    p.statuses = {}; p.statusAmt = {};
  }
  return engine.players;
}
const cast = (p, tier, targets = [], opts = {}) => CHAR_HOOKS[p.characterId].applyInstantSkill(engine, p, tier, targets, opts);
const latestKey = (p) => { const e = engine.sever.latest(engine, p); return e ? e.key : null; };

const saved = {
  triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash,
  notifyTransform: engine.notifyTransform, sfx: engine.sfx, boardFx: engine.boardFx,
  deferAfterCutscene: engine.deferAfterCutscene, skillBeat: engine.skillBeat,
};
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
  engine.notifyTransform = () => {};
  engine.sfx = () => {};
  engine.boardFx = () => {};
  engine.deferAfterCutscene = (fn) => fn();
  engine.skillBeat = (s, fn) => fn();
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.afterEach(() => {
  engine.clearPhaseTimer();
  match.cutsceneQueue.length = 0; match.afterCutscene = []; match.skillBeats = [];
});

test('ทุกโมดูลชุด A: ฮุคถูกเรียกกับตัวละครอื่น = ไม่มีอะไรให้ตัด', () => {
  const P = setup([['A', 'muimi', 1, 5], ['B', 'dummy', 8, 5]]);
  P.A.statuses.muimiTower = 2;
  for (const id of ['muimi', 'ice_spike', 'kate', 'emiliko']) {
    assert.equal(typeof CHAR_HOOKS[id].severables, 'function', id);
    assert.deepEqual(CHAR_HOOKS[id].severables(engine, P.B), [], `${id} กับ dummy`);
  }
});

test('มุยมิ: ตัดดาบสะบั้นที่แท้จริง = หมด + ท่าไม้ตายเข้าคูลดาวน์เหมือนแต้มหมด', () => {
  const P = setup([['M', 'muimi', 1, 5], ['B', 'dummy', 8, 5]]);
  const M = P.M, hook = CHAR_HOOKS.muimi;
  assert.equal(engine.sever.latest(engine, M), null, 'ยังไม่มีผล');
  cast(M, 'ultimate', [], { dir: 'right' });
  assert.ok(hook.towerActive(M));
  assert.equal(latestKey(M), 'muimiTower');
  assert.deepEqual(engine.sever.cut(engine, M), { key: 'muimiTower', label: 'ดาบสะบั้นที่แท้จริง' });
  assert.ok(!M.statuses.muimiTower);
  assert.equal(M.muimiUltLock, engine.roundNumber + hook.ULT_COOLDOWN_TURNS, 'ท่าไม้ตายเข้าคูลดาวน์');
  assert.equal(hook.canUseSkill(engine, M, 'ultimate'), false);
  assert.ok(M.statuses.resist > 0, 'ต้านสถานะเป็นบัฟกลาง ไม่ถูกตัดพร้อมกัน');
  assert.equal(engine.sever.cut(engine, M), null, 'ไม่เหลืออะไรให้ตัด');
});

test('Ice Spike: Ice Surge ตัด → หมดทันที คูลดาวน์เดินต่อ (ฟื้นพลังไม่ถูกตัดพร้อมกัน)', () => {
  const P = setup([['I', 'ice_spike', 1, 5], ['B', 'dummy', 8, 5]]);
  const I = P.I, hook = CHAR_HOOKS.ice_spike;
  assert.equal(engine.sever.latest(engine, I), null);
  cast(I, 'ultimate');
  assert.equal(hook.surging(I), true);
  assert.equal(latestKey(I), 'iceSurge');
  engine.sever.cut(engine, I);
  assert.equal(hook.surging(I), false);
  assert.equal(I.iceUltReady, engine.roundNumber + hook.ULT_COOLDOWN);
  assert.ok(I.statuses.spRegen > 0);
  assert.equal(engine.sever.latest(engine, I), null);
});

test('เคท & เอมิลิโกะ: ม่านแดง / ดาบเขม่าในมือ ตัดแยกรายตัว', () => {
  const P = setup([['K', 'kate', 1, 5], ['K~duo', null, 2, 5], ['B', 'dummy', 12, 12]]);
  const K = P.K, E = P['K~duo'];
  assert.equal(E.characterId, 'emiliko');
  assert.equal(engine.sever.latest(engine, K), null);
  assert.equal(engine.sever.latest(engine, E), null);
  cast(K, 'secondary', [], { form: 'hold' });
  assert.equal(latestKey(K), 'kateSword');
  cast(K, 'ultimate', [], { tile: { x: 5, y: 5 } });
  assert.equal(engine.soot.storms().filter((s) => s.owner === 'K').length, 1);
  assert.equal(engine.sever.latest(engine, K).label, 'ระบำเขม่า', 'ม่านได้มาทีหลัง');
  assert.equal(engine.sever.latest(engine, E), null, 'ม่านเป็นผลสกิลของเคท');
  engine.sever.cut(engine, K);
  assert.equal(engine.soot.storms().filter((s) => s.owner === 'K').length, 0, 'ม่านหาย');
  assert.equal(latestKey(K), 'kateSword');
  engine.sever.cut(engine, K);
  assert.equal(K.shadow.sword, null, 'เก็บดาบ — ชักใหม่ได้');
  assert.equal(engine.sever.latest(engine, K), null);
  // ส่งดาบให้เอมิลิโกะ แล้วเอมิลิโกะเลือกถือ
  cast(K, 'secondary', ['K~duo'], { form: 'give' });
  assert.equal(engine.sever.latest(engine, E), null, 'มีดาบแต่ยังถือไม้ถูพื้น');
  cast(E, 'secondary', [], { form: 'sword' });
  assert.equal(latestKey(E), 'emiSword');
  assert.equal(engine.sever.latest(engine, K), null);
  engine.sever.cut(engine, E);
  assert.equal(K.shadow.weapon, 'mop', 'กลับไปถืออาวุธก่อนหน้า');
  assert.equal(K.shadow.sword, null);
  assert.equal(engine.sever.latest(engine, E), null);
});
