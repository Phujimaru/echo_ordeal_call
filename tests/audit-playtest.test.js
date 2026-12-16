// บั๊กที่พบจากการเล่นแมตช์จริงด้วยบอทคิดล่วงหน้า 2026-12-17 — หนึ่งเทสต์ต่อหนึ่งข้อ
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const TimeStop = require('../server/timeStop.js');
const H = require('../characters/index.js');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
const realStart = timers.startPhaseTimer, realRandom = Math.random, realErr = console.error;
const saved = {};
let pending = null, errs = [];
test.before(() => {
  for (const k of ['sfx', 'boardFx', 'boardFxTo', 'skillFlash', 'notifyTransform']) { saved[k] = engine[k]; engine[k] = () => {}; }
  timers.startPhaseTimer = (secs, fn) => { pending = fn; match.phaseTimerId = 1; };
});
test.after(() => {
  Object.assign(engine, saved);
  timers.startPhaseTimer = realStart;
  engine.clearPhaseTimer();
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
test.beforeEach(() => { errs = []; console.error = (...a) => errs.push(a.map((x) => (x && x.stack) || x).join(' ')); });
test.afterEach(() => { Math.random = realRandom; console.error = realErr; match.parryAsk = null; match.timeFreeze = null; });

function setup(list) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.setJourneyArea(1);
  engine.setShopPos(null);
  match.coinBags = [];
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.statuses = {}; p.statusAmt = {}; p.skillPoints = 8; p.cards = [{ value: 5, color: 'red' }];
  }
  pending = null;
  return engine.players;
}
function drain(n = 30) {
  for (let i = 0; i < n && match.gameState !== 'ACTION' && match.gameState !== 'GAMEOVER' && pending; i++) { const fn = pending; pending = null; fn(); }
}

test('Ophy กำลังจะโยนสวน (Lock in) แล้วจดภาพเวลา = ไม่พัง และไม่มีตัวจับเวลาค้างในข้อมูลผู้เล่น', async () => {
  const P = setup([['A', 'muimi', 5, 7], ['O', 'ophy', 6, 7], ['K', 'tokisaki_kurumi', 12, 2]]);
  engine.setActor('O');
  engine.useSkill('O', 'secondary', [], {});
  drain();
  assert.ok(P.O.ophy.lockIn, 'ตั้ง Lock in แล้ว');
  engine.setActor('A');
  Math.random = () => 0.99;
  // การโจมตีเรียกฮุคนี้ → ต่อคิวโยนสวนไว้หลังงานปัจจุบัน
  H.ophy.onAttacked(engine, P.O, P.A);
  assert.equal(P.O.ophy.counterQ.length, 1);
  assert.doesNotThrow(() => structuredClone(P.O.ophy), 'ข้อมูลผู้เล่นต้องคัดลอกได้');
  assert.doesNotThrow(() => TimeStop.restore(TimeStop.snapshot()));
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(errs, []);
});

test('ภาพเวลา: อ็อบเจกต์พิเศษที่อ้างอิงวนกันเอง = คงตัวเดิม ไม่วนจน stack เต็ม', () => {
  const t = setTimeout(() => {}, 1000);
  const loop = new (class Node1 { constructor() { this.self = this; } })();
  const out = TimeStop.clonePlain({ a: { n: 1 }, t, loop, fn: () => 1 });
  clearTimeout(t);
  assert.equal(out.loop, loop); assert.equal(out.a.n, 1);
});

test('มิโดริยะ: คนที่โดนแล้วตายจากปฏิกิริยาของคนถัดไป = ไม่พัง', () => {
  const P = setup([['A', 'midoriya_izuku', 5, 7], ['B', 'muimi', 6, 7], ['C', 'muimi', 7, 7]]);
  const real = engine.skillStrike;
  engine.skillStrike = (p, t, ...r) => {
    if (t.id === 'C') { P.B.alive = false; P.B.pos = null; }
    return real(p, t, ...r);
  };
  try {
    engine.setActor('A');
    Math.random = () => 0.99;
    const c = (H.midoriya_izuku.FORMS && Object.keys(H.midoriya_izuku.FORMS)[0]) || 'smash';
    engine.useSkill('A', 'basic', [], { form: c, dir: 'right' });
    drain();
  } finally { engine.skillStrike = real; }
  assert.equal(P.B.pos, null);
  assert.deepEqual(errs, []);
});

test('ทุกคนออกจากห้องตอนมียูนิตของสนาม (วาฬ/มอนสเตอร์) ค้างอยู่ = ห้องกลับเป็นห้องรอ เข้าใหม่ได้', () => {
  const P = setup([['A', 'muimi', 5, 7], ['B', 'roland', 9, 7]]);
  const Summon = require('../server/summon.js');
  Summon.spawn({ id: 'thalassa', name: 'ทาลัสซา', position: 0, customColor: null, teamId: null },
    { kind: 'ntWhale', pos: { x: 1, y: 1 }, hp: 50, armor: 0, mov: 0, range: [1, 1], name: 'ทาลัสซา', data: { side: 'ntwhale', whaleProxy: true } });
  assert.equal(Object.keys(engine.players).length, 3);
  const { removeDisconnectedPlayer } = require('../server/socket.js');
  for (const id of ['A', 'B']) { P[id].connected = false; removeDisconnectedPlayer(id); }
  assert.deepEqual(Object.keys(engine.players), []);
  assert.equal(match.gameState, 'LOBBY');
  assert.deepEqual(errs, []);
});

// ผู้ใช้แจ้ง 2026-12-17: โจรุโน่ปักธนูสำเร็จแล้วบางตัวละครกดสกิลไม่ได้ (ไจโร/เซลิน/Ophy — บันทึกย้อนการเดินมีฟังก์ชัน ภาพเวลาคัดลอกไม่ได้)
test('ศัตรูเป็นโจรุโน่ร่าง Requiem: ทุกตัวละครเดินแล้วยังตี/ใช้สกิลได้ ไม่ error', () => {
  const { CHARACTERS } = require('../characters.js');
  for (const c of CHARACTERS.filter((x) => !x.hidden && !x.duoOnly && x.id !== 'giorno_giovanna' && x.id !== 'master')) {
    const P = setup([['A', c.id, 5, 7], ['G', 'giorno_giovanna', 7, 7], ['Z', 'muimi', 12, 2]]);
    P.G.giorno.requiem = { until: match.roundNumber + 5, at: 1 };
    engine.setActor('A');
    Math.random = () => 0.99; // ไม่ย้อน
    TimeStop.mark(30);
    engine.moveTo('A', 5, 6);
    errs.length = 0;
    for (const tier of ['basic', 'secondary', 'ultimate']) {
      if (!c[tier]) continue;
      const a = engine.players.A;
      a.skillPoints = 8;
      const choices = (H[c.id].skillPub && (H[c.id].skillPub(a, tier) || {}).choices) || [null];
      engine.useSkill('A', tier, ['G'], { form: choices[0] ? choices[0].key : undefined, dir: 'right', tile: { x: 7, y: 7 } });
      drain();
    }
    if (match.gameState === 'ACTION' && match.actorId === 'A') engine.attackTarget('A', 'G');
    assert.deepEqual(errs, [], c.id);
  }
});
