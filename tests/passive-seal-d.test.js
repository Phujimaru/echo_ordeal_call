// ลบสกิลติดตัว (noPassive · server/passiveSeal.js) — กลุ่ม d: โรลันด์ · ดิโอ · อินุอิ · เฟรดดี้
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const roland = require('../characters/roland.js');
const dio = require('../characters/dio_brando.js');

const realRandom = Math.random;
const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null, skillPoints: 0, gold: 0,
});
function setup(list) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setRoundNumber(1);
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.shield = 0; p.statuses = {}; p.statusAmt = {}; p.skillPoints = 0;
  }
  return engine.players;
}
const seal = (p) => { p.statuses.noPassive = 2; };
const unseal = (p) => { delete p.statuses.noPassive; };
const by = (src, fn) => { let r; engine.withEffectSource(src, () => { r = fn(); }); return r; };

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, boardFx: engine.boardFx, boardFxTo: engine.boardFxTo };
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
  engine.sfx = () => {};
  engine.boardFx = () => {};
  engine.boardFxTo = () => {};
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { Math.random = () => 0.99; });
test.afterEach(() => { Math.random = realRandom; engine.setGameMode('ffa'); engine.setCycleShift(0); engine.setRoundNumber(1); engine.clearPhaseTimer(); });

// ---------- โรลันด์ — Black Silence ----------
test('โรลันด์: ติดลบสกิลติดตัว = การ์ดไม่ให้ Emotion Gauge · ไม่ทอย Roll & Roll · ไม่ฟื้นแต้ม/ไม่จั่วต้นเทิร์น · ไอเทมเติมแต้มได้', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const P = setup([['R', 'roland', 4, 7], ['D', 'dummy', 5, 7]]);
  const s = P.R.roland;
  const realDie = roland.RNG.die;
  roland.RNG.die = () => 2; // ทอยได้ = เกราะ +1
  try {
    s.started = true; s.hand = [{ uid: 'y1', k: 'durandal' }, { uid: 'y2', k: 'durandal' }];
    seal(P.R);
    P.R.armor = 0; P.R.skillPoints = 0;
    roland.applyInstantSkill(engine, P.R, 'basic', ['D'], { form: 'y1' });
    assert.equal(s.gauge, 0);
    roland.onRoundStartTick(engine, P.R);
    assert.equal(s.hand.length, 1, 'ไม่จั่ว 1 ใบต้นเทิร์น');
    assert.equal(P.R.skillPoints, 0, 'ไม่ฟื้นแต้มต้นเทิร์น');
    s.bonusDraw = 1;
    roland.onRoundStartTick(engine, P.R);
    assert.equal(s.hand.length, 2, 'จั่วเพิ่มจากการ์ดยังได้');
    assert.equal(roland.blocksSkillGain(P.R, 'item'), false);

    unseal(P.R);
    const armor = P.R.armor;
    roland.applyInstantSkill(engine, P.R, 'basic', ['D'], { form: 'y2' });
    assert.equal(s.gauge, 2);
    assert.equal(P.R.armor, armor + 1, 'Roll & Roll ทำงาน');
    assert.equal(roland.blocksSkillGain(P.R, 'item'), true);
  } finally { roland.RNG.die = realDie; }
  for (let i = 0; i < 50; i++) t.mock.timers.tick(100);
});

test('โรลันด์: ติดลบสกิลติดตัว = ใช้การ์ดแบบใหม่ไม่เพิ่ม Furioso charge', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const P = setup([['R', 'roland', 4, 7], ['D', 'dummy', 5, 7]]);
  const s = P.R.roland;
  s.hand = [{ uid: 'x1', k: 'zelkova' }, { uid: 'x2', k: 'ranga' }];
  seal(P.R);
  roland.applyInstantSkill(engine, P.R, 'basic', ['D'], { form: 'x1' });
  assert.equal(s.used.length, 0);
  unseal(P.R);
  roland.applyInstantSkill(engine, P.R, 'basic', ['D'], { form: 'x2' });
  assert.deepEqual(s.used, ['ranga']);
  for (let i = 0; i < 50; i++) t.mock.timers.tick(100);
});

// ---------- ดิโอ — Vampire / Last Stand ----------
test('ดิโอ: ติดลบสกิลติดตัว = ไม่ดูดเลือด/ไม่ได้ BloodStack · Time Meter ไม่เพิ่ม · ไม่มีผลกลางวัน · ผลขั้น BloodStack ไม่ทำงาน', () => {
  const P = setup([['O', 'dio_brando', 4, 7], ['D', 'dummy', 5, 7]]);
  const s = P.O.dio;
  s.meter = 0; // ระบบการ์ดใหม่: startMatch เข้าลำดับเดินทันที (คนแรก Time Meter +)
  P.O.hp = 5;
  seal(P.O);
  dio.onStrikeResolved(engine, P.O, P.D, { dmg: 1 }, {});
  assert.equal(s.blood, 0);
  assert.equal(P.O.hp, 5);
  dio.afterStrike(engine, P.O);
  assert.equal(s.meter, 0);
  assert.equal(dio.adjustIncomingDamage(engine, P.O, 2), 2, 'กลางวันไม่ +1');
  s.blood = 6;
  assert.equal(dio.dioState(engine, P.O).meterMax, 6, 'BloodStack 6 ไม่ขยาย Time Meter');

  unseal(P.O);
  assert.equal(dio.dioState(engine, P.O).meterMax, 8);
  s.blood = 0;
  dio.onStrikeResolved(engine, P.O, P.D, { dmg: 1 }, {});
  assert.equal(s.blood, 1);
  assert.equal(P.O.hp, 6);
  dio.afterStrike(engine, P.O);
  assert.equal(s.meter, 1);
  assert.equal(dio.adjustIncomingDamage(engine, P.O, 2), 3);
});

test('ดิโอ: ติดลบสกิลติดตัว = ไม่มี Last Stand (สิทธิ์ยังอยู่)', () => {
  const P = setup([['O', 'dio_brando', 4, 7], ['D', 'dummy', 5, 7]]);
  seal(P.O);
  P.O.hp = 0;
  assert.equal(by(P.D, () => dio.preventDeath(engine, P.O)), false);
  assert.equal(P.O.dio.lastUsed, false);
});

