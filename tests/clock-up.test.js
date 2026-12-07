// ระบบกลาง Clock Up (server/clockUp.js · GAME_SYSTEM §46) — เดิมเทสต์ผ่านอินุอิ ทาคุมิ (ถอดตัวละครออก 2026-12-08)
//  ผู้ใช้สั่งเก็บระบบเร่งความเร็วไว้ → เทสต์ตรงกับ engine.clockUp ด้วยตัวละคร dummy
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const ClockUp = require('../server/clockUp');

function setup() {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  const mk = (id, x) => {
    engine.players[id] = {
      id, name: id, characterId: 'dummy', avatar: 0, ready: true, skillPoints: 0, alive: true, statuses: {}, statusAmt: {},
      cards: [{ value: 1, color: 'red' }], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: '',
    };
    return engine.players[id];
  };
  const a = mk('a'), b = mk('b');
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.clearPhaseTimer();
  a.pos = { x: 2, y: 2 }; b.pos = { x: 8, y: 8 };
  engine.setActor('a');
  return { a, b };
}

test.afterEach(() => { ClockUp.reset(); engine.clearPhaseTimer(); });

test('เริ่มช่วง: เจ้าของตาเป็นสมาชิก · เวลา/จำนวนตีตาม opts · state ฝั่ง client', () => {
  const { a } = setup();
  const m = engine.clockUp.start(a, { kind: 'clock', secs: 10, max: 3 });
  assert.equal(m.left, 10);
  assert.equal(m.max, 3);
  assert.equal(engine.clockUp.active().owner, 'a');
  assert.equal(engine.clockUp.owns(), true);
  const pub = ClockUp.publicInfo();
  assert.deepEqual(pub.members.map((x) => [x.id, x.kind, x.left, x.max, x.over]), [['a', 'clock', 10, 3, false]]);
  assert.equal(pub.paused, false);
});

test('คนนอกตา: เข้าร่วมได้ระหว่างช่วง · เข้าแล้วกดซ้ำไม่ได้', () => {
  const { a, b } = setup();
  assert.equal(engine.clockUp.canEnter(b), 'interrupt', 'ยังไม่มีช่วง = แทรกเป็นตาพิเศษ');
  engine.clockUp.start(a, { secs: 10, max: 3 });
  assert.equal(engine.clockUp.canEnter(b), 'join');
  assert.equal(engine.clockUp.enter(b, { secs: 6, max: 2 }), true);
  assert.equal(engine.clockUp.memberOf(b).left, 6);
  assert.equal(engine.clockUp.canEnter(b), null);
});

test('เวลานับลงทุกวินาทีพร้อมกัน · สมาชิกที่ไม่ได้ถือตาหมดเวลา = Clock Over', () => {
  const { a, b } = setup();
  engine.clockUp.start(a, { secs: 5, max: 3 });
  engine.clockUp.enter(b, { secs: 1, max: 2 });
  engine.clockUp.tick();
  assert.equal(engine.clockUp.memberOf(a).left, 4);
  const mb = engine.clockUp.memberOf(b);
  assert.equal(mb.done, true);
  assert.equal(mb.over, true);
  assert.equal(engine.clockUp.activeMember(b), null);
});

test('ตีครบตามจำนวน = จบ · ยังไม่ครบ = เติมระยะเดินใหม่', () => {
  const { a } = setup();
  engine.clockUp.start(a, { secs: 10, max: 2 });
  assert.equal(ClockUp.afterStrike(a), true, 'ตีครั้งแรก ยังตีได้อีก');
  assert.equal(ClockUp.afterStrike(a), false, 'ครบ 2 ครั้ง');
});

test('ทุกสมาชิกจบ = ช่วงจบ เวลากลับมาเดินปกติ', () => {
  const { a } = setup();
  engine.clockUp.start(a, { secs: 10, max: 2 });
  ClockUp.memberFinish(a, false);
  assert.equal(match.clockUp, null);
  assert.equal(engine.clockUp.active(), null);
});
