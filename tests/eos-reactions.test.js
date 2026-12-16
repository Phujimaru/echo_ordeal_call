// สนาม Eos: ผลของผู้เล่นต้องทำงานกับมอน (ผู้ใช้แจ้ง 2026-12-17 "บางตัวผลไม่ทำงาน สกิลบางตัวใช้ไม่ได้เลย")
//  มอนตีผ่าน ctx.mobHit (หลบ · สวนกลับ · กัน · สะท้อน · คุ้มครอง/อ่อนแอ) · ผลที่หมดเทิร์นนี้ยังคุ้มจนมอนลงมือเสร็จ (withGrace)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const combat = require('../server/combat.js');
const action = require('../server/phases/action.js');
const Fodlan = require('../server/fodlan.js');
const S6 = require('../server/fodlan/stage6.js');
const H = require('../characters/index.js');
for (const k of Object.keys(require('../server/fodlan/eosElite.js').EL.pct)) require('../server/fodlan/eosElite.js').EL.pct[k] = 0;

const realStart = timers.startPhaseTimer, realRandom = Math.random, realErr = console.error;
const saved = {};
let pending = null, errs = [];
test.before(() => {
  for (const k of ['sfx', 'boardFx', 'boardFxTo', 'skillFlash', 'notifyTransform']) { saved[k] = engine[k]; engine[k] = () => {}; }
  timers.startPhaseTimer = (secs, fn) => { pending = fn; match.phaseTimerId = 1; };
});
test.beforeEach(() => { errs = []; console.error = (...a) => errs.push(a.map((x) => (x && x.stack) || x).join(' ')); });
test.afterEach(() => { Math.random = realRandom; console.error = realErr; });
test.after(() => {
  Object.assign(engine, saved); timers.startPhaseTimer = realStart; engine.clearPhaseTimer();
  match.world = 'earth'; match.fodlan = null; match.forcedWinnerId = null; engine.setGameMode('ffa');
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: 'A', teamConfirmed: true,
});
const mobAt = (x, y, o = {}) => {
  const m = S6.spawnMob(Fodlan.makeCtx(), match.fodlan.s.eos, 'daemon', { x, y }, { hp: 30, armor: 0, atk: 2, mov: 4, gold: 2, ...o }, { look: 1, tier: 1 });
  m.summon.born = 0; m.name = 'มอน'; return m;
};
// ตาของ A (ch) มีมอนติดตัว 1 ตัว
function setup(ch) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = blank('A', ch, 1); engine.players.B = blank('B', 'dummy', 2);
  match.world = 'eos'; engine.setGameMode('eos'); engine.startMatch();
  for (let i = 0; i < 40 && match.gameState !== 'ACTION' && pending; i++) { const f = pending; pending = null; f(); }
  for (const p of Object.values(engine.players)) if (p.summon) delete engine.players[p.id];
  match.shops = []; match.coinBags = [];
  const A = engine.players.A;
  A.pos = { x: 13, y: 14 }; engine.players.B.pos = { x: 30, y: 2 };
  match.turnOrder = ['A', 'B']; match.actorIndex = 0; engine.setActor('A');
  A.hp = 10; A.armor = 0; A.skillPoints = 8; A.statuses = {}; A.statusAmt = {};
  Math.random = () => 0.55;
  return { A, m: mobAt(14, 14) };
}
// เดินเกมจนขึ้นเทิร์นใหม่ (ตามอนอยู่ระหว่างนั้น)
function passTurn() {
  const r = match.roundNumber;
  for (let k = 0; k < 150 && match.roundNumber === r; k++) {
    if (match.gameState === 'ACTION' && ['A', 'B'].includes(match.actorId)) action.waitAction(match.actorId);
    else if (pending) { const f = pending; pending = null; f(); } else break;
  }
  assert.equal(match.roundNumber, r + 1, 'ขึ้นเทิร์นใหม่ได้');
}

test('ไม่มีผลใดๆ: มอนตีเข้าเต็ม (ตัวเทียบ)', () => {
  const { A } = setup('dummy'); passTurn(); assert.equal(A.hp, 8);
});
for (const [name, ch, act, check] of [
  ['หลบหลีก 1 เทิร์น', 'dummy', (A) => engine.applyEvade(A, 100, 1), (A) => A.hp === 10],
  ['คุ้มครอง 1 เทิร์น', 'dummy', (A) => engine.applyBuff(A, 'guard', 1, 1), (A) => A.hp === 9],
  ['อ่อนแอ 1 เทิร์นบนมอน', 'dummy', (A, m) => engine.applyDebuff(m, 'weak', 1, 1), (A) => A.hp === 9],
  ['มุยมิ เสบียงฉุกเฉิน (ความเสียหายเลื่อนไป)', 'muimi', () => engine.useSkill('A', 'basic', [], {}), (A) => A.hp === 10 && (A.muimiDelayQ || []).length === 1],
  ['คิม ฟาดฟันลง (ชนะลูกเต๋า = กันแล้วสวน)', 'bamboo_kim', (A) => { A.kim.coin = 'heads'; engine.useSkill('A', 'secondary', ['A'], {}); }, (A, m) => A.hp >= 10 && m.hp < 30],
  ['อาร์มสตรอง สวนกลับ', 'armstrong', () => engine.useSkill('A', 'basic', [], {}), (A, m) => m.hp === 27],
  ['โจรุโน่ ต้นไม้หลบ 1 ครั้ง', 'giorno_giovanna', () => engine.useSkill('A', 'secondary', ['A'], { form: 'tree' }), (A) => A.hp === 10],
  ['โจรุโน่ สะท้อน', 'giorno_giovanna', () => engine.useSkill('A', 'secondary', [], { form: 'reflect' }), (A, m) => A.hp === 10 && m.hp === 28],
  ['คุรุมิ Hei', 'tokisaki_kurumi', (A) => { A.statuses.kuHei = 1; }, (A) => A.hp === 10],
  ['คุรุมิ Zayin หยุดเวลามอน', 'tokisaki_kurumi', (A, m) => engine.useSkill('A', 'secondary', [m.id], { form: 'zayin' }), (A, m) => m.summon.haltRound === match.roundNumber - 1 && A.hp === 10],
  ['โรลันด์ Crystal Atelier', 'roland', (A) => { A.statuses.rolandCrystal = 1; A.roland.crystalDodge = 1; }, (A) => A.hp === 10],
  ['คาซุมะ METAL', 'kensaki_kazuma', (A) => { A.kazuma.metal = 1; A.statuses.kazumaMetal = 1; }, (A) => A.hp === 10],
  ['เฟิร์น กันการโจมตี', 'fern', () => {}, (A) => A.hp >= 10 || A.hp === engine.maxHpOf(A)],
]) {
  test(`ตั้งรับมอนได้: ${name}`, () => {
    const { A, m } = setup(ch);
    act(A, m);
    for (let i = 0; i < 20 && match.gameState !== 'ACTION' && pending; i++) { const f = pending; pending = null; f(); }
    if (ch !== 'fern') { A.hp = 10; A.armor = 0; }
    passTurn();
    assert.ok(check(A, m), `A ${A.hp}/${A.armor} มอน ${m.hp}`);
    assert.deepEqual(errs, []);
  });
}

test('ผลที่หมดเทิร์นนี้หายจริงหลังมอนลงมือ ไม่ยืดเป็นเทิร์นหน้า', () => {
  const { A, m } = setup('dummy');
  engine.applyBuff(A, 'guard', 1, 1); engine.applyDebuff(m, 'weak', 1, 1);
  passTurn();
  assert.ok(!(A.statuses.guard > 0)); assert.ok(!(m.statuses.weak > 0));
  assert.equal(match.mobPhase, false); assert.equal(match.eosGrace, null);
});

test('อาร์มสตรอง: ท่าสวน 2 เทิร์น = คุ้มตามอน 2 ครั้ง แล้วหมด', () => {
  const { A, m } = setup('armstrong');
  m.pos = { x: 1, y: 1 }; m.statuses.rooted = 9; // มอนอยู่ไกล — ไม่ถูกใช้
  engine.useSkill('A', 'basic', [], {});
  passTurn(); assert.ok(A.armstrong.stance, 'เทิร์นที่ 2 ยังอยู่');
  passTurn(); assert.equal(A.armstrong.stance, null);
});

test('ดิเอโก้ไดโนเสาร์ คุมมอนได้: มอนตัวนั้นไปตีมอนตัวอื่นแทน', () => {
  const { A, m } = setup('diego_dino');
  const other = mobAt(14, 15, { atk: 1 }); other.statuses.stun = 2;
  m.statuses.dinoVirus = 3;
  engine.useSkill('A', 'secondary', [m.id], {});
  assert.equal(m.summon.charm.by, 'A');
  passTurn();
  assert.equal(A.hp, 10); assert.equal(other.hp, 28); assert.equal(m.summon.charm, null);
});

test('ลอว์ Mess: ดึงหัวใจมอนได้', () => {
  const { A, m } = setup('trafalgar_law');
  engine.useSkill('A', 'basic', [], { form: '5' });
  for (let i = 0; i < 20 && match.gameState !== 'ACTION' && pending; i++) { const f = pending; pending = null; f(); }
  A.skillPoints = 8;
  engine.useSkill('A', 'ultimate', [], { form: 'mess' });
  for (let i = 0; i < 20 && match.gameState !== 'ACTION' && pending; i++) { const f = pending; pending = null; f(); }
  engine.attackTarget('A', m.id);
  assert.ok((A.inventory || []).some((it) => it.type === 'lawHeart' && it.targetId === m.id));
});

test('คุรุมิ Yud Bet ใน Eos: มอนย้อนกลับมากับโลก ไม่หายทั้งแผนที่', () => {
  const { m } = setup('tokisaki_kurumi');
  m.pos = { x: 1, y: 1 }; m.statuses.rooted = 9; m.hp = 25;
  passTurn();
  for (let i = 0; i < 60 && match.gameState !== 'ACTION' && pending; i++) { const f = pending; pending = null; f(); }
  const to = match.roundNumber;
  m.hp = 3;
  H.tokisaki_kurumi.rewindWorld(engine, engine.players.A, to);
  const back = engine.players[m.id];
  assert.ok(back && back.alive && back.pos, 'มอนยังอยู่');
  assert.equal(back.hp, 25);
  assert.deepEqual(errs, []);
});

test('Nautilus/นอก Eos: จบเทิร์นไม่จดผลค้าง', () => {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = { ...blank('A', 'muimi', 1), teamId: null }; engine.players.C = { ...blank('C', 'muimi', 2), teamId: null };
  match.world = 'earth'; match.fodlan = null; engine.setGameMode('ffa'); engine.startMatch();
  engine.applyBuff(engine.players.A, 'guard', 1, 1);
  engine.endTurn ? engine.endTurn() : require('../server/phases/endTurn.js').endTurn();
  assert.equal(match.eosGrace, null);
  assert.ok(!(engine.players.A.statuses.guard > 0));
});
