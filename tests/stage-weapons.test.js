// ของในด่านที่ผู้เล่นใช้ยิงกัน (Fodlan · Nautilus · Origin IV) = การโจมตีจริง: หลบได้ทุกด่านหลบ · นับเป็นของผู้ใช้ (ผู้ใช้ให้ตรวจ 2026-12-17)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const Board = require('../server/board.js');
const Fodlan = require('../server/fodlan.js');
const Dodge = require('../server/strike/dodge.js');
const kit = require('../server/fodlan/ntKit.js');
const MAPS = [7, 8, 9, 10, 11, 12].map((n) => ({ n, area: 39 + n, def: require(`../server/fodlan/map${n}.js`) }));

const realStart = timers.startPhaseTimer, realRandom = Math.random, realErr = console.error;
let errs = [];
test.before(() => { timers.startPhaseTimer = (s) => { match.phaseTimerId = 1; match.timeLeft = s; }; });
test.beforeEach(() => { errs = []; console.error = (...a) => errs.push(a.map((x) => (x && x.stack) || x).join(' ')); });
test.afterEach(() => { Math.random = realRandom; console.error = realErr; });
test.after(() => {
  timers.startPhaseTimer = realStart; engine.clearPhaseTimer();
  match.world = 'earth'; match.fodlan = null; engine.setGameMode('ffa'); delete process.env.ECHO_DEV_START_AREA;
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
function setup(area, chars = ['muimi', 'muimi']) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  chars.forEach((c, i) => { engine.players['AB'[i]] = { id: 'AB'[i], name: 'AB'[i], position: i + 1, characterId: c, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null }; });
  match.world = 'earth'; match.nautilusWhale = false; engine.setGameMode('ffa');
  process.env.ECHO_DEV_START_AREA = String(area);
  engine.startMatch(); delete process.env.ECHO_DEV_START_AREA;
  const { A, B } = engine.players;
  for (const p of [A, B]) { p.hp = 10; p.armor = 0; p.statuses = {}; p.statusAmt = {}; }
  Math.random = () => 0.99;
  return { A, B };
}
const act = (p) => { match.gameState = 'ACTION'; match.actorId = p.id; match.action = { locked: false, moved: false, canto: false, from: { ...p.pos } }; p.didAttackRound = false; };

test('ด่าน Nautilus ทุกชั้น: 14×14 · ช่องเดินไม่ได้ไม่เกิน 14% · เดินถึงกันหมดทุกช่อง (ผู้ใช้: "ใหญ่เกินไป สิ่งกีดขวางเยอะเกินไป")', () => {
  for (const { n, area } of MAPS) {
    const m = Board.MAPS[area];
    assert.equal(`${m.cols}x${m.rows}`, '14x14', `ชั้น ${n}`);
    let blocked = 0;
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (Board.isObstacle(m, x, y)) blocked++;
    assert.ok(blocked / (m.cols * m.rows) <= 0.14, `ชั้น ${n}: ${blocked} ช่อง`);
    const s = m.spawns[0], reach = Board.reachable(m, { id: 'w', x: s.x, y: s.y }, 999, []);
    assert.equal(reach.size, m.cols * m.rows - blocked, `ชั้น ${n} มีช่องที่เดินไปไม่ถึง`);
  }
});

test('ของที่คนอื่นใช้ใส่: หลบแน่นอน 1 ครั้ง (ต้นไม้/Hei) ใช้ได้ · ภัยของด่านเอง = ไม่กินผลนั้น แต่หลบหลีกได้', () => {
  const { A, B } = setup(46);
  B.statuses.kuHei = 1;
  assert.equal(Dodge.stageDodge(B, { name: 'หินตก' }), false); assert.equal(B.statuses.kuHei, 1);
  assert.equal(Dodge.stageDodge(B, { by: A, name: 'ปืนใหญ่' }), true); assert.ok(!B.statuses.kuHei);
  engine.applyEvade(B, 100, 2);
  assert.equal(Dodge.stageDodge(B, { name: 'หินตก' }), true);
  assert.equal(kit.hurt(Fodlan.makeCtx(), B, 3, { by: A, name: 'ปืน' }), false); assert.equal(B.hp, 10);
});

test('ปืนใหญ่ในซากเรือใส่เฟิร์น: กันการโจมตีทั้งก้อน (นับเป็นการโจมตีของผู้ยิง)', () => {
  const { A, B } = setup(47, ['muimi', 'fern']);
  const [cx, cy] = MAPS[1].def.map.terrain.fd_nt_cannon.find(([x]) => x < 7);
  A.pos = { x: cx + 1, y: cy + 1 }; B.pos = { x: cx + 3, y: cy };
  if (Board.dist(A.pos, { x: cx, y: cy }) !== 1) A.pos = { x: cx - 1, y: cy };
  act(A); B.hp = 8;
  assert.equal(Fodlan.charAction('A', 'fd:l8:cannon', { ...B.pos }), true);
  assert.equal(B.hp, 8); assert.deepEqual(errs, []);
});

test('กว้านโซ่สมอฆ่าเป้า = ไม่พัง', () => {
  const { A, B } = setup(47);
  const [wx, wy] = MAPS[1].def.map.terrain.fd_nt_winch[0];
  A.pos = { x: wx, y: wy + 1 }; B.pos = { x: 6, y: 7 }; B.hp = 1;
  act(A);
  assert.equal(Fodlan.charAction('A', 'fd:l8:winch', { ...B.pos }), true);
  assert.equal(B.alive, false); assert.deepEqual(errs, []);
});

test('โจรุโน่ Requiem โดนของในด่าน: ย้อนตาผู้ใช้ ไม่ error', () => {
  const { A, B } = setup(47, ['muimi', 'giorno_giovanna']);
  B.giorno.requiem = { until: match.roundNumber + 5, at: 1 };
  const [wx, wy] = MAPS[1].def.map.terrain.fd_nt_winch[0];
  A.pos = { x: wx, y: wy + 1 }; B.pos = { x: 6, y: 7 };
  act(A); require('../server/timeStop.js').mark(30);
  Math.random = () => 0.1; // ทอยย้อนติด
  Fodlan.charAction('A', 'fd:l8:winch', { ...B.pos });
  assert.equal(B.hp, 10); assert.equal(match.fodlan.s.nt8.winch, 0, 'กว้านยังไม่ถูกใช้ (ย้อนแล้ว)');
  assert.deepEqual(errs, []);
});

test('ตอร์ปิโดของเรือ: หลบด้วย Hei ได้', () => {
  const { A, B } = setup(46);
  const d = MAPS[0].def.DOCK;
  A.pos = { x: d.x + 1, y: d.y + d.h }; B.pos = { x: d.x + 2, y: 5 }; B.statuses.kuHei = 1;
  act(A);
  const btn = Fodlan.hudActions(A).find((a) => a.key === 'fd:nt:torpedo');
  const tile = btn && btn.tiles.find((t) => t.x === B.pos.x);
  assert.ok(tile, 'เล็งลงใต้ได้');
  assert.equal(Fodlan.charAction('A', 'fd:nt:torpedo', tile), true);
  assert.equal(B.hp, 10); assert.ok(!B.statuses.kuHei); assert.deepEqual(errs, []);
});
