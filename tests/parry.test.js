// ระบบปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้สั่ง 2026-12-07)
//  โดนตีด้วยการ์ด X → เลือกการ์ดแต้มมากกว่า X ปัด = ไม่โดน · ผู้ปัดเสียการ์ด · ผู้ตีไม่เสีย · ทอยหลบก่อน · ใช้กับตีปกติและสกิลที่ทิ้งการ์ด
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const deck = require('../server/deck');
const Parry = require('../server/parry');
const combat = require('../server/combat');
const cut = require('../server/cutscene');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
function setup(list = [['A', 'dummy', 3, 7], ['B', 'dummy', 4, 7]]) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.clearPhaseTimer();
  match.turnOrder = []; match.actorIndex = -1;
  match.parryAsk = null; Parry.reset(); match.skillBeats = []; match.cutsceneQueue.length = 0;
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0; p.statuses = {}; p.statusAmt = {};
    p.hp = engine.maxHpOf(p); p.armor = 0; p.takeCard = true; p.autoTakeCard = false;
    p.cardSets = { red: 0, yellow: 0, b21: 0 };
  }
  match.discardPile = [];
  return engine.players;
}
const c = (value, color = 'red') => ({ value, color });
const idxOf = (p, v) => p.cards.findIndex((x) => x.value === v);

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash };
const savedPause = cut.pausePlayingForCutscene;
// จังหวะพักของสกิล (skillBeat) ค้างใน match.skillBeats ให้เทสต์รันเอง (แบบ tests/characters/midoriya_izuku.test.js)
const runBeats = (by) => { for (const b of match.skillBeats.splice(0)) combat.withEffectSource(by, b.fn); };
test.before(() => { engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; cut.pausePlayingForCutscene = () => {}; });
test.after(() => { Object.assign(engine, saved); cut.pausePlayingForCutscene = savedPause; engine.clearPhaseTimer(); match.parryAsk = null; for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.afterEach(() => { engine.clearPhaseTimer(); match.parryAsk = null; });

test('ตีปกติ: เป้ามีการ์ดแต้มสูงกว่า = หน้าต่างถามปัด · ปัดแล้วไม่โดน · ผู้ปัดเสียการ์ดใบนั้น · ผู้ตีไม่เสียการ์ด', () => {
  const { A, B } = setup();
  A.cards = [c(3), c(9, 'blue')];
  B.cards = [c(5, 'green'), c(2)];
  engine.setActor('A');
  const hp = B.hp;
  assert.equal(engine.attackTarget('A', 'B', 0), true);
  assert.ok(match.parryAsk, 'เปิดหน้าต่างปัด');
  assert.equal(match.parryAsk.value, 3);
  assert.deepEqual(match.parryAsk.entries.map((e) => e.holderId), ['B']);
  assert.equal(B.hp, hp, 'ยังไม่โดนระหว่างรอ');
  assert.equal(A.cards.length, 2, 'ยังไม่ทิ้งการ์ดผู้ตี');
  assert.equal(Parry.answer('B', 'B', idxOf(B, 5)), true);
  assert.equal(match.parryAsk, null);
  assert.equal(B.hp, hp, 'ปัดแล้วไม่โดน');
  assert.deepEqual(B.cards, [c(2)], 'ผู้ปัดเสียการ์ด 5');
  assert.deepEqual(A.cards, [c(3), c(9, 'blue')], 'ผู้ตีไม่เสียการ์ด');
});

test('ตีปกติ: ไม่ปัด (กดรับดาเมจ / หมดเวลา) = โดนตามปกติ · ผู้ตีทิ้งการ์ด', () => {
  const { A, B } = setup();
  A.cards = [c(3)];
  B.cards = [c(5, 'green')];
  engine.setActor('A');
  const hp = B.hp;
  engine.attackTarget('A', 'B', 0);
  assert.ok(match.parryAsk);
  Parry.answer('B', 'B', null);
  assert.ok(B.hp < hp, 'โดนดาเมจ');
  assert.deepEqual(B.cards, [c(5, 'green')], 'ไม่ปัด = การ์ดอยู่ครบ');
  require('../server/deck').flushTurnCard(A); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(A.cards, [], 'ผู้ตีทิ้งการ์ด');
  // หมดเวลา
  const s = setup();
  s.A.cards = [c(3)]; s.B.cards = [c(5)];
  engine.setActor('A');
  const hp2 = s.B.hp;
  engine.attackTarget('A', 'B', 0);
  Parry.resolve(); // ตัวจับเวลาหมด
  assert.ok(s.B.hp < hp2);
});

test('เลือกได้ทุกใบ (ผู้ใช้ 2026-12-07): ถามแม้ไม่มีใบที่สูงกว่า · ใบเท่ากัน/ต่ำกว่า = ปัดพลาด เสียการ์ด + โดนตามเดิม · ผู้ตีทิ้งการ์ด (ระบบต้านพลังถอดออก 2026-12-08)', () => {
  const { A, B } = setup();
  A.cards = [c(6)];
  B.cards = [c(6, 'blue'), c(4)];
  engine.setActor('A');
  const hp = B.hp;
  engine.attackTarget('A', 'B', 0);
  assert.ok(match.parryAsk, 'ไม่มีใบที่สูงกว่าก็ยังถาม (ป้ายรอไม่บอกใบ้)');
  assert.equal(Parry.answer('B', 'B', idxOf(B, 6)), true, 'ใบเท่ากันเลือกได้');
  assert.equal(match.parryAsk, null);
  assert.ok(B.hp < hp, 'แต้มเท่ากัน = ปัดพลาด โดนตามเดิม');
  assert.deepEqual(B.cards, [c(4)], 'ปัดพลาดก็เสียการ์ดใบนั้น');
  require('../server/deck').flushTurnCard(A); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(A.cards, [], 'ผู้ตีทิ้งการ์ดตามปกติ');
  const s = setup();
  s.A.cards = [c(6)]; s.B.cards = [c(4), c(8)];
  engine.setActor('A');
  const hp2 = s.B.hp;
  engine.attackTarget('A', 'B', 0);
  Parry.answer('B', 'B', idxOf(s.B, 4));
  assert.ok(s.B.hp < hp2, 'ใบ 4 ปัด 6 ไม่ได้');
  assert.deepEqual(s.B.cards, [c(8)]);
});

test('แต้มในมือรวม 1 (ใบ 1 ใบเดียว) = ไม่ถาม · ใบ 1 สองใบ (แต้ม 2) = ถาม (ผู้ใช้ 2026-12-07)', () => {
  const { A, B } = setup();
  A.cards = [c(3)];
  B.cards = [c(1)];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  assert.equal(match.parryAsk, null);
  const s = setup();
  s.A.cards = [c(3)]; s.B.cards = [c(1), c(1, 'blue')];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  assert.ok(match.parryAsk);
  Parry.answer('B', 'B', null);
});

test('ไม่ถือการ์ดธรรมดาเลย = ไม่ถาม', () => {
  const { A, B } = setup();
  A.cards = [c(3)];
  B.cards = [];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  assert.equal(match.parryAsk, null);
});

test('ทอยหลบก่อน: หลบพ้น = ไม่ถามปัด ไม่เสียการ์ด', () => {
  const { A, B } = setup();
  A.cards = [c(2)];
  B.cards = [c(9)];
  B.statuses.evade = 1; B.statusAmt.evade = 100;
  engine.setActor('A');
  const hp = B.hp;
  engine.attackTarget('A', 'B', 0);
  assert.equal(match.parryAsk, null);
  assert.equal(B.hp, hp, 'หลบพ้น');
  assert.deepEqual(B.cards, [c(9)]);
});

test('ระหว่างรอปัด: ผู้ตีกดตี/ใช้สกิลซ้ำไม่ได้ · ผู้ที่ไม่ใช่เจ้าของการ์ดตอบไม่ได้', () => {
  const { A, B } = setup([['A', 'dummy', 3, 7], ['B', 'dummy', 4, 7], ['C', 'dummy', 2, 7]]);
  A.cards = [c(3), c(3, 'blue')];
  B.cards = [c(7)];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  assert.ok(match.parryAsk);
  assert.equal(engine.attackTarget('A', 'B', 1), false);
  assert.equal(Parry.answer('C', 'B', 0), false, 'คนอื่นตอบแทนไม่ได้');
  assert.equal(Parry.answer('A', 'B', 0), false, 'ผู้ตีตอบแทนไม่ได้');
  Parry.answer('B', 'B', 0);
  assert.equal(match.parryAsk, null);
});

test('สกิลที่ทิ้งการ์ด: ถามปัดก่อนลงผล · ปัดแล้วไม่โดน · ผู้ใช้ไม่เสียการ์ด', () => {
  const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
  const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  M.cards = [c(2)];
  B.cards = [c(10, 'blue')];
  engine.setActor('M');
  const hp = B.hp;
  const sp = M.skillPoints;
  engine.useSkill('M', tier, ['B'], { dir: 'right', form: 'smash', cardIndex: 0 });
  assert.ok(match.parryAsk, 'เปิดหน้าต่างปัด');
  assert.equal(match.parryAsk.kind, 'skill');
  assert.equal(M.skillPoints, sp, 'ยังไม่หักแต้มระหว่างรอ');
  Parry.answer('B', 'B', 0);
  assert.equal(match.parryAsk, null);
  runBeats(M);
  assert.equal(B.hp, hp, 'ปัดแล้วไม่โดน');
  assert.deepEqual(B.cards, [], 'ผู้ปัดเสียการ์ด');
  assert.deepEqual(M.cards, [c(2)], 'ผู้ใช้สกิลไม่เสียการ์ด');
});

test('สกิลที่ทิ้งการ์ด: ไม่ปัด = โดนตามปกติ + ผู้ใช้ทิ้งการ์ด', () => {
  const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
  const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  M.cards = [c(2)];
  B.cards = [c(10, 'blue')];
  engine.setActor('M');
  const hp = B.hp;
  engine.useSkill('M', tier, ['B'], { dir: 'right', form: 'smash', cardIndex: 0 });
  assert.ok(match.parryAsk);
  Parry.answer('B', 'B', null);
  runBeats(M);
  assert.ok(B.hp < hp, 'โดน');
  require('../server/deck').flushTurnCard(M); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(M.cards, [], 'ทิ้งการ์ด');
  assert.deepEqual(B.cards, [c(10, 'blue')]);
});

test('state ฝั่ง client: parryAsk บอกแค่สีการ์ดผู้ตี (ไม่บอกแต้ม — ผู้ใช้ 2026-12-07) + ช่องของผู้ถือการ์ด', () => {
  const { A, B } = setup();
  A.cards = [c(4, 'yellow')];
  B.cards = [c(9)];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  const pub = Parry.publicAsk();
  assert.equal(pub.value, undefined, 'ไม่ส่งแต้ม');
  assert.equal(pub.color, 'yellow');
  assert.equal(pub.attackerId, 'A');
  assert.deepEqual(pub.entries, [{ targetId: 'B', holderId: 'B', done: false }]);
  Parry.answer('B', 'B', null);
});

test('ตีปกติโดนหลายคน (แนวยิงไจกะ — action.laneVictims): ถามทุกเป้าในแนว · ปัดได้เฉพาะคนที่สละการ์ด · คนอื่นโดนตามเดิม (บัคผู้ใช้ 2026-12-07)', () => {
  const { K, B, C } = setup([['K', 'chaika', 3, 7], ['B', 'dummy', 5, 7], ['C', 'dummy', 5, 8]]);
  K.chaika = K.chaika || {};
  K.chaika.loaded = { k: 'commander' };
  K.cards = [c(2)];
  B.cards = [c(9)];
  C.cards = [c(8, 'blue')];
  const lane = require('../server/phases/action').laneVictims(K, B);
  assert.ok(lane && lane.ids.includes('C'), 'C อยู่ในแนวยิง');
  engine.setActor('K');
  const hpB = B.hp, hpC = C.hp;
  assert.equal(engine.attackTarget('K', 'B', 0), true);
  assert.ok(match.parryAsk);
  assert.deepEqual(match.parryAsk.entries.map((e) => e.targetId).sort(), ['B', 'C'], 'ถามทั้งเป้าหลักและเป้าในแนว');
  Parry.answer('C', 'C', 0); // C ปัด (8 > 2)
  Parry.answer('B', 'B', null); // B รับดาเมจ
  assert.equal(match.parryAsk, null);
  assert.equal(C.hp, hpC, 'C ปัดได้ = ไม่โดน');
  assert.deepEqual(C.cards, [], 'C เสียการ์ด');
  assert.ok(B.hp < hpB, 'B ไม่ปัด = โดน');
  require('../server/deck').flushTurnCard(K); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(K.cards, [], 'ผู้ตีทิ้งการ์ด (ไม่ได้ปัดครบทุกเป้า)');
});

test('บอส Master (ไม่ถือการ์ด): สุ่มแต้มลับ 1–10 ต่อการโจมตี · ท่าหมู่ถามทุกเป้า · ใบที่สูงกว่าปัดได้ (ผู้ใช้ 2026-12-07)', () => {
  const rnd = Math.random;
  try {
    Math.random = () => 0.45; // แต้มสุ่ม = 1 + floor(0.45*10) = 5 · ไม่หลบ (ทอยหลบใช้ค่าเดียวกัน — เป้า dummy หลบต่ำ)
    const { M, B, C } = setup([['M', 'master', 3, 7], ['B', 'dummy', 4, 7], ['C', 'dummy', 5, 7]]);
    B.cards = [c(9)];
    C.cards = [c(3, 'blue')];
    engine.setActor('M');
    const hpB = B.hp, hpC = C.hp;
    engine.useSkill('M', 'basic', ['B'], { dir: 'right' });
    assert.ok(match.parryAsk, 'Master ใช้สกิลก็ถามปัด');
    assert.equal(match.parryAsk.value, 5, 'แต้มลับสุ่ม');
    assert.equal(Parry.publicAsk().value, undefined, 'ไม่ส่งแต้มให้ client');
    assert.deepEqual(match.parryAsk.entries.map((e) => e.targetId).sort(), ['B', 'C']);
    Parry.answer('B', 'B', 0); // 9 > 5 = ปัดได้
    Parry.answer('C', 'C', 0); // 3 < 5 = ปัดพลาด
    runBeats(M);
    for (const f of (match.afterCutscene || []).splice(0)) f();
    runBeats(M);
    assert.equal(B.hp, hpB, 'B ปัดได้');
    assert.deepEqual(B.cards, []);
    assert.ok(C.hp < hpC, 'C ปัดพลาด = โดน');
    assert.deepEqual(C.cards, [], 'C เสียการ์ด');
  } finally { Math.random = rnd; }
});

test('ท่าหมู่โดนหลายคน: ปัดได้เฉพาะคนที่สละการ์ด · คนที่ไม่ปัดโดนตามเดิม · ผู้ใช้ยังเสียการ์ด (ไม่ได้ปัดครบทุกเป้า) (ผู้ใช้ 2026-12-07)', () => {
  const { M, B, C } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7], ['C', 'dummy', 5, 7]]);
  const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  M.cards = [c(2)];
  B.cards = [c(9)];
  C.cards = [c(8, 'blue')];
  engine.setActor('M');
  const hpB = B.hp, hpC = C.hp;
  engine.useSkill('M', tier, ['B', 'C'], { dir: 'right', form: 'smash', cardIndex: 0 });
  assert.ok(match.parryAsk);
  assert.deepEqual(match.parryAsk.entries.map((e) => e.targetId).sort(), ['B', 'C'], 'ถามทุกเป้าพร้อมกัน');
  Parry.answer('B', 'B', 0); // B ปัด
  assert.ok(match.parryAsk, 'ยังรอ C');
  Parry.answer('C', 'C', null); // C ไม่ปัด
  assert.equal(match.parryAsk, null);
  runBeats(M);
  assert.equal(B.hp, hpB, 'B ปัดได้ = ไม่โดน');
  assert.deepEqual(B.cards, [], 'B เสียการ์ด');
  assert.ok(C.hp < hpC, 'C ไม่ปัด = โดน');
  assert.deepEqual(C.cards, [c(8, 'blue')], 'C การ์ดอยู่ครบ');
  require('../server/deck').flushTurnCard(M); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.deepEqual(M.cards, [], 'ผู้ใช้ทิ้งการ์ด (ไม่ได้ปัดครบทุกเป้า)');
});

test('บัค 2026-12-08: ปัดสกิลได้แล้ว มีคนกดตี/สกิลระหว่างจังหวะพัก = ผลปัดยังอยู่ (ไม่โดน)', () => {
  for (const evil of ['attack', 'skill']) {
    const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
    const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
    M.cards = [c(2)]; B.cards = [c(10, 'blue'), c(3)];
    engine.setActor('M');
    const hp = B.hp;
    engine.useSkill('M', tier, ['B'], { dir: 'right', form: 'smash', cardIndex: 0 });
    Parry.answer('B', 'B', 0);
    assert.ok(match.skillBeats.length > 0, 'มีผลที่รอจังหวะพัก');
    if (evil === 'attack') engine.attackTarget('B', 'M', 0); else engine.useSkill('B', 'basic', ['M'], {});
    runBeats(M);
    assert.equal(B.hp, hp, `${evil}: ปัดได้แล้วไม่โดน`);
  }
});

test('การ์ดประจำตา (ผู้ใช้ 2026-12-08): สกิลโจมตีแล้วตีปกติในตาเดียวกัน = ใช้การ์ดใบเดียว แต้มไม่เปลี่ยน · ทิ้งตอนจบตา', () => {
  const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
  const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  M.cards = [c(5), c(7, 'blue')]; B.cards = [];
  engine.setActor('M');
  engine.useSkill('M', tier, ['B'], { dir: 'right', form: 'smash', cardIndex: 1 });
  runBeats(M);
  assert.equal(M.cards.length, 2, 'การ์ดยังอยู่ในมือ');
  const tc = M.cards.find((x) => x.turnCard);
  assert.ok(tc && tc.value === 7, 'ใบที่เลือกเป็นใบประจำตา แต้มเท่าเดิม');
  assert.equal(deck.discardForAttack(M, 0), null, 'โจมตีครั้งต่อไปในตานี้ไม่จ่ายเพิ่ม');
  assert.equal(M.cards.length, 2);
  assert.equal(Parry.attackCardOf(M, 0).value, 7, 'ปัดเทียบกับใบประจำตา');
  deck.flushTurnCard(M);
  assert.deepEqual(M.cards, [c(5)], 'จบตา = ใบประจำตาลงกองทิ้ง');
});

test('ถูกปัดสำเร็จ = จบตา (ผู้ใช้ 2026-12-08) · ปัดได้ตั้งแต่ครั้งแรก = ผู้ตีไม่เสียการ์ด', () => {
  const { M, B } = setup([['M', 'midoriya_izuku', 3, 7], ['B', 'dummy', 4, 7]]);
  const tier = ['basic', 'secondary', 'ultimate'].find((t) => deck.isStrikeSkill(M, t));
  M.cards = [c(3)]; B.cards = [c(9, 'blue')];
  engine.setActor('M');
  engine.useSkill('M', tier, ['B'], { dir: 'right', form: 'smash', cardIndex: 0 });
  Parry.answer('B', 'B', 0);
  runBeats(M);
  assert.equal(match.parryEnds, 'M', 'ถูกปัด = ตั้งจบตา (เทสต์นี้ปิดฉากคลิป — skills.endsNow ส่ง endTurn ให้ pausePlayingForCutscene)');
  assert.deepEqual(M.cards, [c(3)], 'ปัดได้ทุกเป้าตั้งแต่ครั้งแรก = ไม่เสียการ์ด');
});

test('ถูกปัดสำเร็จ: สกิลที่ไม่มีฉากต่อ = จบตาทันที · ตีปกติของตัวที่เดินต่อได้ (canto) = ไม่ได้เดินต่อ', () => {
  const { C, B } = setup([['C', 'celine', 3, 7], ['B', 'dummy', 4, 7]]);
  C.celine && (C.celine.weapon = 'levinPlant');
  C.cards = [c(3)]; B.cards = [c(9, 'blue')];
  engine.setActor('C');
  engine.attackTarget('C', 'B', 0);
  Parry.answer('B', 'B', 0);
  engine.clearPhaseTimer();
  require('../server/phases/action').finishActor();
  assert.notEqual(match.actorId, 'C', 'ถูกปัด = ไม่เข้าเดินต่อ (canto) จบตาเลย');
});

test('ติดสตั้น / ถูกหยุดเวลา = ปัดไม่ได้ (ไม่ถาม · โดนตามปกติ) — ผู้ใช้ 2026-12-14', () => {
  const TS = require('../server/timeStop');
  // สตั้น
  let s = setup();
  s.A.cards = [c(3)]; s.B.cards = [c(9, 'green')];
  s.B.statuses.stun = 1;
  engine.setActor('A');
  let hp = s.B.hp;
  engine.attackTarget('A', 'B', 0);
  assert.equal(match.parryAsk, null, 'สตั้น = ไม่เปิดหน้าต่างปัด');
  assert.ok(s.B.hp < hp, 'โดนดาเมจ');
  assert.deepEqual(s.B.cards, [c(9, 'green')], 'การ์ดอยู่ครบ');
  // ถูกหยุดเวลา (A เป็นผู้หยุด)
  s = setup();
  s.A.cards = [c(3)]; s.B.cards = [c(9, 'green')];
  engine.setActor('A');
  TS.freeze('A');
  try {
    assert.equal(Parry.canParry(s.B, s.A, 3), null, 'ถูกหยุดเวลา = ปัดไม่ได้');
    assert.ok(Parry.canParry(s.A, s.B, 3), 'ผู้หยุดเวลายังปัดได้');
    engine.attackTarget('A', 'B', 0);
    assert.equal(match.parryAsk, null, 'ไม่เปิดหน้าต่างปัด');
  } finally { match.timeFreeze = null; }
  // หายสตั้นแล้ว = ปัดได้ตามเดิม
  s = setup();
  s.A.cards = [c(3)]; s.B.cards = [c(9, 'green')];
  engine.setActor('A');
  engine.attackTarget('A', 'B', 0);
  assert.ok(match.parryAsk, 'ไม่สตั้น = ถามปัด');
});
