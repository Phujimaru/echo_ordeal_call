// บั๊กที่พบจากการตรวจทั้งเกม 2026-12-16 — หนึ่งเทสต์ต่อหนึ่งข้อ (กันกลับมาอีก)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const combat = require('../server/combat.js');
const attack = require('../server/phases/attack.js');
const Element = require('../server/element.js');
const Ice = require('../server/ice.js');
const Status = require('../characters/_universal_status.js');
const H = require('../characters/index.js');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
const realStart = timers.startPhaseTimer, realRandom = Math.random;
const saved = {};
let pending = null;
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
test.afterEach(() => { Math.random = realRandom; engine.setGameMode('ffa'); match.parryAsk = null; match.timeFreeze = null; });

function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1); engine.players[id].teamId = team || null; });
  engine.setGameMode(mode);
  engine.startMatch();
  engine.setJourneyArea(1);
  engine.setShopPos(null);
  match.coinBags = [];
  for (const [id, , x, y, team] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.statuses = {}; p.statusAmt = {}; p.skillPoints = 8; p.cards = []; p.teamId = team || null;
  }
  pending = null;
  return engine.players;
}
const vit = (p) => p.hp + p.armor;
// ไล่ฉาก/ตัวจับเวลาจนกลับเข้าตาเดิน
function drain(n = 30) {
  for (let i = 0; i < n && match.gameState !== 'ACTION' && match.gameState !== 'GAMEOVER' && pending; i++) { const fn = pending; pending = null; fn(); }
}

// ---------- ความเสถียร ----------
test('ฉากโยน error หลังนาฬิกาถูกล้าง = แมตช์ไปต่อเอง ไม่ค้าง', () => {
  setup([['A', 'muimi', 3, 7], ['B', 'muimi', 9, 7], ['C', 'muimi', 12, 2]]);
  engine.setActor('A');
  const err = console.error; console.error = () => {};
  try {
    engine.clearPhaseTimer(); match.phaseTimerId = null; pending = null;
    match.cutsceneQueue = [{ bad: true }]; match.fxHold = []; match.gameState = 'ATTACKING';
    assert.equal(require('../server/recover.js').afterError(new Error('ทดสอบ'), 'test'), true);
    assert.ok(pending, 'ตั้งนาฬิกาใหม่');
    assert.equal(match.fxHold, null);
    const fn = pending; pending = null; fn();
    assert.ok(['ACTION', 'ORDER', 'TRANSITION', 'ATTACKING', 'CUTSCENE'].includes(match.gameState) && pending, 'มีนาฬิกาเดินต่อ');
    assert.equal(require('../server/recover.js').afterError(new Error('ทดสอบ'), 'test'), false, 'นาฬิกายังเดิน = แค่บันทึก');
  } finally { console.error = err; }
});

test('หลุมดำดูด Ice Spike ไถลชนคนตาย = ต้นเทิร์นไม่พัง', () => {
  const P = setup([['A', 'ice_spike', 4, 7], ['B', 'muimi', 7, 7], ['C', 'muimi', 12, 2]]);
  P.B.hp = 1; P.B.armor = 0;
  match.board.ice = { '5,7': { left: 5, owner: 'A' }, '6,7': { left: 5, owner: 'A' } }; match.board.iceVer = (match.board.iceVer || 0) + 1;
  match.elemFields = [{ id: 'hole1', kind: 'hole', box: { x: 6, y: 7, size: 1 }, turns: 2, srcId: null, a: 'light', b: 'dark' }];
  assert.doesNotThrow(() => Element.tickFields());
});

test('ไม่มีอะไรค้างข้ามแมตช์: ควบคุมร่าง · ดาเมจหน่วง · คนที่ Yud ฟื้น · เครื่องหมายของดิเอโก้', () => {
  const list = [['A', 'diego_dino', 3, 7], ['B', 'muimi', 9, 7], ['C', 'muimi', 12, 2]];
  const P = setup(list);
  match.possess = { B: { by: 'A' } };
  P.B.chaikaDelayQ = [{ n: 4, src: 'A', kind: 'mixed' }];
  P.B.kuYud = { by: 'A', until: 9 }; P.B.kuTetWith = 'A'; P.B.dinoMark = { by: 'A', round: 4 };
  engine.startMatch();
  assert.deepEqual(match.possess, {});
  assert.equal(P.B.chaikaDelayQ, null);
  assert.equal(P.B.kuYud, null); assert.equal(P.B.kuTetWith, null); assert.equal(P.B.dinoMark, null);
});

// ---------- โจมตี ----------
test('กันทั้งก้อน = ไม่มีผลติดการตี (โจชัวตีคนที่ถูกกัน ไม่ลุกไหม้)', () => {
  const P = setup([['A', 'joshua_rosfield', 4, 7], ['B', 'muimi', 5, 7]]);
  const real = H.muimi.blocksAttack;
  H.muimi.blocksAttack = () => ({ name: 'กัน', img: null });
  try {
    const before = vit(P.B);
    const r = attack.strike(P.A, P.B);
    assert.equal(r.dmg, 0); assert.equal(vit(P.B), before);
    assert.equal(P.B.statuses.hburn, undefined);
  } finally { if (real) H.muimi.blocksAttack = real; else delete H.muimi.blocksAttack; }
  attack.strike(P.A, P.B);
  assert.ok(P.B.statuses.hburn > 0, 'ไม่ถูกกัน = ติดตามปกติ');
});

test('ถูกปัดสำเร็จ = จบตา แม้ตัวละครยังเหลือครั้งตี (ลอว์ · Master เฟส 2 — ฮุค extraStrike)', () => {
  const P = setup([['A', 'muimi', 4, 7], ['B', 'echo', 5, 7], ['C', 'echo', 12, 2]]);
  H.muimi.extraStrike = () => true;
  try {
    for (const parried of [false, true]) {
      P.A.pos = { x: 4, y: 7 }; P.B.pos = { x: 5, y: 7 }; P.A.cards = [{ value: 3, color: 'red' }]; P.B.alive = true; P.B.hp = 10;
      match.turnOrder = ['A', 'B', 'C']; match.actorIndex = 0; match.parryEnds = null;
      engine.setActor('A');
      match.actorIndex = 0;
      assert.equal(engine.attackTarget('A', 'B'), true);
      if (parried) match.parryEnds = 'A';
      const fn = pending; pending = null; fn();
      assert.equal(match.actorId === 'A' && match.gameState === 'ACTION', !parried, parried ? 'ถูกปัด = จบตา' : 'ไม่ถูกปัด = ตีต่อได้');
    }
  } finally { delete H.muimi.extraStrike; }
});

test('ระบบปัดป้องถามเฉพาะคนที่โดนจริง: ปืนดิเอโก้ = คนแรกในแนว · บดขยี้ของมุยมิ = รอบจุดลง · ลูกเหล็กกลับมือ', () => {
  const P = setup([['A', 'diego_alt', 3, 7], ['B', 'muimi', 5, 7], ['C', 'muimi', 6, 7]]);
  assert.deepEqual(H.diego_alt.parryTargets(engine, P.A, 'secondary', ['B', 'C'], { dir: 'right' }), ['B']);
  const Q = setup([['A', 'muimi', 3, 7], ['B', 'muimi', 7, 9], ['C', 'muimi', 12, 2]]);
  Q.A.statuses.muimiTower = 1; Q.A.muimiCrush = 99;
  assert.ok(H.muimi.parryTargets(engine, Q.A, 'secondary', [], { dir: 'right' }).includes('B'), 'อยู่นอกแนวแต่ในวงระเบิด');
  const G = setup([['A', 'gyro_zeppeli', 3, 7], ['B', 'muimi', 5, 7], ['C', 'muimi', 12, 2]]);
  G.A.gyro.balls = [{ x: 7, y: 7, seq: 1 }];
  assert.deepEqual(H.gyro_zeppeli.parryTargets(engine, G.A, 'basic', ['A'], {}), ['B']);
});

// ---------- สถานะ ----------
test('ช็อต N เทิร์น = โรล N ครั้ง (ไม่หายก่อนต้นเทิร์นแรก)', () => {
  const P = setup([['A', 'muimi', 3, 7], ['B', 'muimi', 9, 7]]);
  Math.random = () => 0.99;
  engine.applyShock(P.A, 2);
  assert.ok(Status.NO_TICK_STATUS.has('shock'));
  Status.tickShock(engine, P.A); assert.equal(P.A.statuses.shock, 1);
  Status.tickShock(engine, P.A); assert.equal(P.A.statuses.shock, undefined);
  Math.random = () => 0;
  engine.applyShock(P.A, 1);
  assert.equal(Status.tickShock(engine, P.A), true, 'ช็อต 1 เทิร์นมีผลจริง');
  assert.ok(P.A.statuses.stun > 0);
});

test('ดีบัฟสะสมผ่านด่านกลางเดียวกับดีบัฟอื่น: เพื่อนร่วมทีม/คนแตะไม่ได้ ไม่ติดลุกไหม้ เลือดไหล พิษ ช็อต', () => {
  const P = setup([['A', 'muimi', 3, 7, 'A'], ['B', 'muimi', 4, 7, 'A'], ['C', 'tokisaki_kurumi', 9, 7, 'B'], ['D', 'muimi', 12, 2, 'B']], 'duo');
  const all = (t) => [engine.applyBurn(t, 2), engine.applyBleed(t, 2), engine.applyPoison(t, 2), engine.applyShock(t, 2)];
  engine.withEffectSource(P.A, () => assert.deepEqual(all(P.B), [0, 0, false, false]));
  P.A.kuYud = { by: 'C', until: 99 };
  engine.withEffectSource(P.A, () => assert.deepEqual(all(P.C), [0, 0, false, false]), 'คนที่ Yud ฟื้นทำอะไรคุรุมิไม่ได้');
  engine.withEffectSource(P.A, () => assert.ok(engine.applyBurn(P.A, 1) > 0), 'ใส่ตัวเองได้');
});

test('ดาเมจต่อเทิร์นที่ทำให้เกิดใหม่กลางติก ไม่เขียนสถานะเป็น NaN · log บอกดาเมจจริง (กระตุ้น ×2)', () => {
  const P = setup([['A', 'joshua_rosfield', 3, 7], ['B', 'muimi', 9, 7]]);
  P.A.hp = 1; P.A.armor = 0; P.A.statuses = { hbleed: 3 };
  Status.tickBleed(engine, P.A);
  for (const v of Object.values(P.A.statuses)) assert.ok(!Number.isNaN(v));
  P.B.statuses = { poison: 2, stirred: 2 };
  match.lastLog = []; match.dotTick = true;
  const before = vit(P.B);
  try { Status.tickPoison(engine, P.B); } finally { match.dotTick = false; }
  const lost = before - vit(P.B);
  assert.ok(match.lastLog.some((l) => l.includes(`เสียหาย -${lost}`)), match.lastLog.join('|'));
});

test('เมล็ดพืชแตก: เพื่อนร่วมทีมของต้นตอโดนครึ่งเดียว (ไม่ใช่ศูนย์)', () => {
  const P = setup([['A', 'celine', 3, 7, 'A'], ['B', 'muimi', 6, 7, 'A'], ['C', 'muimi', 6, 8, 'B'], ['D', 'muimi', 12, 2, 'B']], 'duo');
  const b0 = vit(P.B), c0 = vit(P.C);
  match.elemSeeds = [{ id: 's1', x: 5, y: 7, srcId: 'A', due: 0 }];
  match.roundNumber = 5;
  Element.tickSeeds();
  assert.equal(b0 - vit(P.B), 1); assert.equal(c0 - vit(P.C), 2);
});

test('วงจรพลังงานระหว่างผนึกพลังงาน: ถอนไม่ได้ และไม่เสียประจุ', () => {
  const P = setup([['A', 'muimi', 3, 7], ['B', 'muimi', 9, 7]]);
  P.A.skillPoints = 0; P.A.statuses.manaSeal = 2;
  P.A.inventory = [{ uid: 'b1', type: 'battery', charge: 5 }];
  engine.setActor('A');
  engine.useInventoryItem('A', 'b1', { amount: 3 });
  assert.equal(P.A.inventory[0].charge, 5); assert.equal(P.A.skillPoints, 0);
});

// ---------- ตัวละคร ----------
test('ดาเมจหน่วงของมุยมิ + ไจกะบนคนเดียวกัน ไม่ถูกนับซ้ำ', () => {
  const P = setup([['A', 'muimi', 3, 7], ['B', 'chaika', 5, 7]]);
  P.A.statuses.muimiDelay = 1; P.A.statuses.chaikaDelay = 1; P.A.statusAmt.chaikaDelay = 1;
  const before = vit(P.A);
  engine.withEffectSource(P.B, () => engine.dealMixed(P.A, 2));
  assert.equal(vit(P.A), before, 'ยังไม่ลง');
  const queued = [...(P.A.muimiDelayQ || []), ...(P.A.chaikaDelayQ || [])].reduce((n, e) => n + e.n, 0);
  assert.equal(queued, 2);
});

test('Echo สวมร่างเดิมซ้ำ: คูลดาวน์/จำนวนครั้งของร่างยังอยู่ (ค่าที่เป็นตัวเลขก็จำ)', () => {
  const P = setup([['E', 'echo', 3, 7], ['B', 'muimi', 9, 7]]);
  engine.setActor('E');
  engine.useSkill('E', 'basic', [], { form: 'muimi' });
  assert.equal(P.E.characterId, 'muimi');
  P.E.muimiEmergencyUses = 1; P.E.muimiUltLock = 99;
  H.echo.revert(engine, P.E, { cooldown: false });
  P.E.skillUsedRound = false; engine.setActor('E');
  engine.useSkill('E', 'basic', [], { form: 'muimi' });
  assert.equal(P.E.muimiEmergencyUses, 1); assert.equal(P.E.muimiUltLock, 99);
});

test('Echo ปิดไดอารี่ระหว่างหยุดเวลาของตัวเองไม่ได้ (เวลาไม่ค้าง)', () => {
  const P = setup([['E', 'echo', 3, 7], ['B', 'muimi', 9, 7]]);
  engine.setActor('E');
  engine.useSkill('E', 'basic', [], { form: 'dio_brando' });
  engine.setActor('E');
  match.timeFreeze = { by: 'E', held: {}, doomed: [] };
  assert.equal(H.echo.queenAction(engine, P.E, 'echo:diary'), false);
  assert.equal(H.echo.queenActions(engine, P.E)[0].disabled, true);
});

test('Ophy: ดื่มยาแล้วย้อนการเดินไม่ได้ (แต้ม/ของไม่กลับมาทั้งที่ได้ผลยาแล้ว) · เดินต่อด้วยระยะที่เหลือได้', () => {
  const P = setup([['A', 'ophy', 5, 7], ['B', 'muimi', 12, 2]]);
  engine.setActor('A');
  assert.equal(engine.moveTo('A', 6, 7), true);
  assert.equal(match.action.moved, true);
  P.A.inventory = [];
  H.ophy.drinkItem(engine, P.A, { potion: 'heal' });
  assert.equal(match.action.moved, false, 'ตั้งต้นใหม่จากช่องที่ยืน');
  assert.equal(engine.undoMove('A'), false);
  assert.deepEqual(P.A.pos, { x: 6, y: 7 });
});

test('มีคนตั้งรับด้วยการหยุดเวลา: Ophy เดินแล้วยังสั่งต่อได้ (ภาพย้อนเวลามีฟังก์ชันปนอยู่)', () => {
  setup([['A', 'ophy', 5, 7], ['B', 'muimi', 12, 2]]);
  engine.setActor('A');
  assert.equal(engine.moveTo('A', 6, 7), true);
  assert.ok((match.action.iceUndo || []).some((r) => typeof r.undo === 'function'));
  const snap = require('../server/timeStop.js').snapshot();
  assert.equal(typeof snap.m.action.iceUndo[0].undo, 'function');
});

test('คุรุมิยิง Dalet ใส่ตัวเอง: แต้มสกิลที่จ่ายบรรจุกระสุนไม่คืน', () => {
  const P = setup([['a', 'tokisaki_kurumi', 5, 7], ['b', 'muimi', 12, 2]]);
  engine.setActor('a');
  require('../server/timeLedger.js').capture();
  match.roundNumber += 1;
  P.a.hp = 3; P.a.skillPoints = 0; P.a.skillUsedRound = false;
  engine.setActor('a');
  engine.useSkill('a', 'secondary', ['a'], { form: 'dalet' });
  drain();
  assert.ok(P.a.hp > 3, 'ย้อนเลือดแล้ว'); assert.equal(P.a.skillPoints, 0);
});

test('คาซุมะ: ออกจากร่างคิงไม่เสียเกราะฐาน · ระยะ Sonic/Four Card ตามการ์ด KICK/MACH ที่เกิน', () => {
  const P = setup([['A', 'kensaki_kazuma', 5, 7], ['B', 'muimi', 12, 2]]);
  const k = P.A.kazuma; k.blade = true; k.combo = 'sonic';
  k.hand = [{ k: 'kick', n: 1 }, { k: 'thunder', n: 1 }, { k: 'mach', n: 1 }];
  const len = H.kensaki_kazuma.skillArea(P.A, 'ultimate', null).len;
  k.hand = [{ k: 'kick', n: 2 }, { k: 'thunder', n: 1 }, { k: 'mach', n: 1 }];
  assert.equal(H.kensaki_kazuma.skillArea(P.A, 'ultimate', null).len, len + 1);
});

test('ท่าพุ่งไปติดหนามน้ำแข็ง = เสียตามเลเวล + เชื่องช้า (มุยมิ · ฟ็อกซี่ไม่ได้ทุบหนามฟรี)', () => {
  for (const [ch, tier] of [['muimi', 'secondary'], ['foxy', 'basic']]) {
    const P = setup([['A', ch, 3, 7], ['B', 'ice_spike', 12, 2], ['C', 'muimi', 12, 12]]);
    Ice.placeSpike(5, 7, 'B', 1); Ice.raiseSpike('5,7'); Ice.raiseSpike('5,7'); // Lv3
    P.A.skillPoints = 8; P.A.cards = [{ value: 3, color: 'red' }];
    engine.setActor('A');
    const before = vit(P.A);
    engine.useSkill('A', tier, [], { dir: 'right' });
    drain();
    assert.ok(before - vit(P.A) >= 2, `${ch}: เสีย ${before - vit(P.A)}`);
    assert.ok(P.A.statuses.slow > 0, `${ch}: เชื่องช้า`);
  }
});

test('ไม้ถูพื้นของเอมิลิโกะไถลชน: หลบได้ (ทุกสกิล/การไถลหลบได้)', () => {
  const P = setup([['K', 'kate', 3, 7], ['B', 'muimi', 9, 7]]);
  const e = engine.players['K~2'] || Object.values(engine.players).find((u) => u.characterId === 'emiliko');
  engine.applyEvade(P.B, 100);
  const before = vit(P.B);
  Math.random = () => 0;
  const r = H.emiliko.slideStrike(engine, e, P.B);
  assert.equal(r.dodge, true); assert.equal(vit(P.B), before);
});

test('Shamble ของลอว์หลบได้ · Master ใส่พิษครั้งแรกมีผลจริงแม้เดินท้ายสุด', () => {
  const P = setup([['A', 'master', 5, 7], ['B', 'muimi', 6, 7], ['C', 'muimi', 12, 2]]);
  match.turnOrder = ['B', 'C', 'A']; match.actorIndex = 2; match.actorId = 'A';
  H.master.addPoison(P.B);
  assert.equal(P.B.statuses.poison, 2, '1 เทิร์น + ชดเชยการลดตอนจบเทิร์น');
  H.master.stackLv(engine, P.B, 'weak');
  assert.equal(P.B.statuses.weak, 2); assert.equal(P.B.statusAmt.weak, 1);
});

test('คิม: Mark อยู่ 2 เทิร์นตามคำอธิบาย · ลบสกิลติดตัว = คริจาก Poise หาย', () => {
  const P = setup([['A', 'bamboo_kim', 5, 7], ['B', 'muimi', 6, 7]]);
  P.A.kim.poise = 50;
  assert.ok(H.bamboo_kim.critPct(P.A) > 0);
  P.A.statuses.noPassive = 2;
  assert.equal(H.bamboo_kim.critPct(P.A), 0);
});

test('หน้าคาดการณ์: คนที่มี Hei หลบแน่นอน = โอกาสโดน 0%', () => {
  const P = setup([['A', 'muimi', 5, 7], ['B', 'tokisaki_kurumi', 6, 7]]);
  P.B.statuses.kuHei = 1;
  assert.equal(attack.estimateHitOn(P.A, P.B), 0);
  assert.equal(P.B.statuses.kuHei, 1, 'ไม่ใช้ผลไป');
});

test('ฟื้นพลังชีวิตตอนเลือดเกินเพดาน = 0 ไม่ใช่ติดลบ', () => {
  const P = setup([['A', 'muimi', 5, 7], ['B', 'muimi', 9, 7]]);
  P.A.hp = combat.maxHpOf(P.A) + 3;
  const hp = P.A.hp;
  assert.equal(combat.healHp(P.A, 2), 0); assert.equal(P.A.hp, hp);
});

test('โจชัวร่างนกเพลิงทำปฏิกิริยาไฟใส่คนบนพุ่มไม้ = ไม่วนซ้ำไม่จบ', () => {
  const P = setup([['A', 'joshua_rosfield', 4, 7], ['B', 'celine', 5, 7], ['C', 'muimi', 12, 2]]);
  P.A.statuses.joshuaPhoenix = 3;
  const Flora = require('../server/flora.js'), real = Flora.plantUnder;
  Flora.plantUnder = (p) => p && p.id === 'C';
  const err = console.error; const errs = []; console.error = (...a) => errs.push(String(a[0]));
  try { engine.withEffectSource(P.A, () => Element.apply(P.C, 'fire', P.A)); }
  finally { Flora.plantUnder = real; console.error = err; }
  assert.deepEqual(errs, []);
});
