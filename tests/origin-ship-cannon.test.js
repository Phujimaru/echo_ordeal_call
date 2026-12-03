// ด่าน Origin IV: ปืนใหญ่บนเรือกลางกระดาน (server/originShip.js — ผู้ใช้สั่ง 2026-12-03 · ตัวเลขเดียวกับปืนใหญ่ Nautilus)
//  ยืนติดเรือ → ปุ่ม "ยิงปืนใหญ่" ใช้แทนการตี · แนวตรงจากกราบเรือไกล 7 · ทุกคนในแนวดาเมจ 3 + กระเด็น 1 · กราบนั้นบรรจุใหม่ 2 เทิร์น · หลบได้
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const Ship = require('../server/originShip.js');

const realRandom = Math.random;
const realStart = timers.startPhaseTimer;
function setup(n = 3) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  for (let i = 0; i < n; i++) engine.players['p' + i] = { id: 'p' + i, name: 'P' + i, position: i + 1, characterId: 'dummy', alive: true, connected: true, cards: [{ value: 1, color: 'red' }], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, inventory: [] };
  engine.setGameMode('ffa');
  match.world = 'earth';
  engine.startMatch(); require('./cardHelper').stockHands();
  engine.clearPhaseTimer();
  match.board = { area: 4 };
  match.originShip = null;
  match.roundNumber = 3;
  const P = Object.values(match.players);
  for (const p of P) { p.hp = 20; p.maxHp = 20; p.armor = 0; p.statuses = {}; p.statusAmt = {}; }
  P.forEach((p, i) => { p.pos = { x: 11 + (i % 2), y: 12 }; });
  return P;
}
function act(p) { match.gameState = 'ACTION'; match.actorId = p.id; match.action = { locked: false }; p.didAttackRound = false; }

test.beforeEach(() => { timers.startPhaseTimer = () => {}; Math.random = () => 0.99; });
test.afterEach(() => { Math.random = realRandom; timers.startPhaseTimer = realStart; engine.clearPhaseTimer(); });
test.after(() => { match.originShip = null; for (const id of Object.keys(engine.players)) delete engine.players[id]; });

test('เรือ = ช่อง wreck 2×2 กลางด่าน IV · ไม่ยืนติดเรือ = ไม่มีปุ่ม', () => {
  const [a] = setup();
  assert.equal(Ship.active(), true);
  assert.equal(Ship.shipTiles().length, 4);
  act(a);
  assert.equal(Ship.hudAction(a), null);
});

test('ยิงขึ้นเหนือจากกราบ: คนในแนวดาเมจ 3 + กระเด็น 1 · คนยิงไม่โดน · ใช้การตีของตา · กราบนั้นพัก 2 เทิร์น', () => {
  const [a, b, c] = setup();
  a.pos = { x: 5, y: 6 }; b.pos = { x: 6, y: 4 }; c.pos = { x: 7, y: 3 };
  act(a);
  const h = Ship.hudAction(a);
  assert.ok(h && !h.disabled && h.tiles.some((t) => t.x === 6 && t.y === 4));
  assert.equal(Ship.fire(a.id, { x: 6, y: 4 }), true);
  assert.equal(b.hp, 17);
  assert.deepEqual(b.pos, { x: 6, y: 3 });
  assert.equal(c.hp, 20, 'อีกแนวของกราบเดียวกัน ไม่โดน');
  assert.equal(a.hp, 20);
  assert.equal(a.didAttackRound, true);
  // กราบเหนือพักอยู่ (ทั้งสองแนว) · กราบอื่นยังยิงได้
  act(a);
  assert.ok(!Ship.lines().some((l) => l.dir.y === -1));
  assert.ok(Ship.lines().some((l) => l.dir.y === 1));
  match.roundNumber += 2;
  assert.ok(Ship.lines().some((l) => l.dir.y === -1));
});

test('หลบได้ (หลบหลีก) · เกราะรับก่อน', () => {
  const [a, b, c] = setup();
  a.pos = { x: 5, y: 7 }; b.pos = { x: 6, y: 9 }; c.pos = { x: 6, y: 11 };
  b.statuses.evade = 1; c.armor = 2;
  act(a);
  Math.random = () => 0;
  assert.equal(Ship.fire(a.id, { x: 6, y: 9 }), true);
  assert.equal(b.hp, 20, 'หลบได้');
  assert.equal(c.armor, 0); assert.equal(c.hp, 19);
});

test('ด่านอื่น / โลกอื่น = ไม่มีปืน', () => {
  const [a] = setup();
  a.pos = { x: 5, y: 6 }; act(a);
  match.board = { area: 3 };
  assert.equal(Ship.hudAction(a), null);
  match.board = { area: 4 }; match.world = 'fodlan';
  assert.equal(Ship.hudAction(a), null);
  match.world = 'earth';
});
