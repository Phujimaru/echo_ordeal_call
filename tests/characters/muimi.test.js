process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine, computeAttackBase, attackSoundOf } = require('../../server.js');
const { CHAR_BY_ID } = require('../../characters.js');
const muimi = require('../../characters/muimi.js');
const Ice = require('../../server/ice.js');
const match = require('../../server/match.js');

const originalFns = {
  queueCutscene: engine.queueCutscene,
  skillFlash: engine.skillFlash,
  broadcastState: engine.broadcastState,
  checkAllLocked: engine.checkAllLocked,
  triggerCutscene: engine.triggerCutscene,
};
const realRandom = Math.random;

let queued = [];

test.before(() => {
  engine.queueCutscene = (p, key) => { queued.push(key); };
  engine.skillFlash = () => {};
  engine.broadcastState = () => {};
  engine.checkAllLocked = () => {};
  engine.triggerCutscene = () => {};
});

test.after(() => {
  Object.assign(engine, originalFns);
  engine.setGameMode('ffa');
  engine.setGameState('LOBBY');
});

test.afterEach(() => {
  Math.random = realRandom;
  engine.clearPhaseTimer();
  engine.setGameMode('ffa');
  engine.setGameState('LOBBY');
});

function mk(id, characterId, position, teamId = null) {
  return {
    id, name: id, characterId, position, teamId, alive: true, connected: true,
    hp: 4, armor: 0, shield: 0, skillPoints: 4, statuses: {}, statusAmt: {},
    seen: {}, cutsceneShown: {}, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, inventory: [],
    locked: false, busted: false, result: null,
    dmgArmor: 0, dmgHp: 0, gainedSkill: 0, skillUsedRound: false,
    transformAt: 0,
  };
}

function setup() {
  for (const key of Object.keys(engine.players)) delete engine.players[key];
  queued = [];
  engine.setRoundNumber(3);
  const m = mk('M', 'muimi', 1);
  const a = mk('A', 'dummy', 2);
  const b = mk('B', 'dummy', 3);
  engine.players.M = m;
  engine.players.A = a;
  engine.players.B = b;
  muimi.resetCombat(m);
  return { m, a, b };
}

// บนกระดานจริง (startMatch) — list = [[id, characterId, x, y], ...] · ภูมิภาค I: แถว y 5..9 รอบ x 7 โล่ง
function boardSetup(list) {
  for (const key of Object.keys(engine.players)) delete engine.players[key];
  list.forEach(([id, ch], i) => { engine.players[id] = mk(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.hp = 5; p.armor = 0; p.shield = 0; p.skillPoints = 8; p.skillUsedRound = false;
    p.statuses = {}; p.statusAmt = {};
  }
  queued = [];
  return engine.players;
}
// หนามน้ำแข็ง Lv3 (เกราะ 1 ทุก Lv — Lv3 → Lv2 → Lv1) — คืนเกราะรวมที่เหลือทุกระดับ (ไม่เหลือ = 0)
function lv3Spike(x, y) {
  Ice.placeSpike(x, y, null, 1);
  Ice.raiseSpike(`${x},${y}`); Ice.raiseSpike(`${x},${y}`);
  assert.equal(Ice.spikeAt(x, y).lv, 3);
  return () => {
    const s = Ice.spikeAt(x, y);
    return s ? s.armor + (s.lv - 1) : 0;
  };
}
const LV3_TOTAL = 1 + 1 + 1; // Lv3 ต้องโดนรวม 3 ถึงหาย — ดาเมจที่เกินจากนี้วัดไม่ได้ (เทียบด้วย Math.min)

// ผลที่รอจังหวะพัก (engine.skillBeat — ท่าพุ่ง) ลงเมื่อเวลาจำลองเดิน
function beats(t) { t.mock.timers.tick(4000); }
function timers(t) { t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] }); }
// ขึ้นเทิร์นใหม่แบบย่อ: เลขเทิร์น +1 แล้วเรียกผลต้นเทิร์นของมุยมิ (ดาบสะบั้นกินแต้ม · ความเสียหายหน่วงลง)
function nextRound(p) {
  for (const k of Object.keys(p.statuses)) { if (k === 'muimiTower') continue; if (--p.statuses[k] <= 0) delete p.statuses[k]; }
  engine.setRoundNumber(engine.roundNumber + 1);
  muimi.onRoundStartTick(engine, p);
}

test('ข้อมูลตัวละคร: ง่าย · มนุษย์ · สกิลครบ · ค่าตรงกับโมดูล', () => {
  const c = CHAR_BY_ID.muimi;
  assert.equal(c.name, 'มุยมิ');
  assert.equal(c.difficulty, 'easy');
  assert.equal(require('../../characters/_race').raceOf('muimi'), 'human');
  assert.equal(c.basic.cost, 0);
  assert.equal(c.basic.ammo, muimi.EMERGENCY_USES);
  assert.equal(c.secondary.name, muimi.DASH.name);
  assert.equal(c.secondary.cost, 2);
  assert.equal(c.secondary.ammo, muimi.DASH.charges);
  assert.deepEqual(c.secondary.area, { kind: 'line', len: muimi.DASH.len, width: 1, hostile: true });
  assert.equal(c.ultimate.cost, 2);
  assert.deepEqual(c.ultimate.area, muimi.WAVE_AREA);
  assert.match(c.ultimate.desc, new RegExp(`คูลดาวน์ ${muimi.ULT_COOLDOWN_TURNS} เทิร์น`));
  assert.match(c.ultimate.desc, new RegExp(`โจมตีพื้นฐาน \\+${muimi.TOWER_ATK_BONUS}`));
  assert.match(c.basic.desc, new RegExp(`ฟื้นพลังชีวิต ${muimi.EMERGENCY_HEAL} เกราะ ${muimi.EMERGENCY_ARMOR} และแต้มสกิล ${muimi.EMERGENCY_SP}`));
  assert.ok(c.passive && c.passive2);
  assert.deepEqual(c.range, [1, 1]);
});

test('เสบียงฉุกเฉิน: เลือด 1 เกราะ 1 แต้ม 3 · เทิร์นละครั้ง รวม 2 ครั้ง · ไม่กินโควตาสกิล', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 11, 11]]);
  const m = P.M;
  m.hp = 2; m.armor = 1; m.skillPoints = 1;
  engine.setActor('M');
  engine.useSkill('M', 'basic');
  assert.equal(m.hp, 3);
  assert.equal(m.armor, 2);
  assert.equal(m.skillPoints, 4);
  assert.equal(m.skillUsedRound, false);
  assert.equal(m.muimiEmergencyUses, 1);
  assert.equal(m.statuses.muimiDelay, 1);
  engine.useSkill('M', 'basic');
  assert.equal(m.muimiEmergencyUses, 1, 'เทิร์นเดียวกันกดซ้ำไม่ได้');
  engine.setRoundNumber(engine.roundNumber + 1);
  engine.useSkill('M', 'basic');
  assert.equal(m.muimiEmergencyUses, 0);
  engine.setRoundNumber(engine.roundNumber + 1);
  assert.equal(muimi.canUseSkill(engine, m, 'basic'), false, 'ครบสองครั้งแล้วหมดทั้งเกม');
});

test('เสบียงฉุกเฉิน: ความเสียหายที่ได้รับจนจบเทิร์นเลื่อนไปลงต้นเทิร์นที่ 2 ถัดไป แยกทีละก้อน', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8], ['B', 'dummy', 8, 9]]);
  const m = P.M;
  m.hp = 5; m.armor = 0;
  engine.setActor('M');
  engine.useSkill('M', 'basic');
  const total = () => m.hp + m.armor;
  const hp0 = total();
  const r0 = engine.roundNumber;
  engine.setActor('A'); engine.attackTarget('A', 'M'); engine.clearPhaseTimer();
  engine.setActor('B'); engine.attackTarget('B', 'M'); engine.clearPhaseTimer();
  assert.equal(total(), hp0, 'ยังไม่เสียหายในเทิร์นที่กด');
  assert.equal(m.muimiDelayQ.length, 2, 'จดแยกทีละก้อน');
  assert.ok(m.muimiDelayQ.every((e) => e.due === r0 + muimi.DELAY_TURNS));
  nextRound(m);
  assert.equal(m.statuses.muimiDelay, undefined, 'สถานะหน่วงหมดตอนจบเทิร์นที่กด');
  assert.equal(total(), hp0, 'เทิร์นถัดไปยังไม่ลง');
  nextRound(m);
  assert.equal(total(), hp0 - 2, 'ต้นเทิร์นที่ 2 ถัดไปลงครบทั้งสองก้อน');
  assert.equal(m.muimiDelayQ, null);
});

test('ความเสียหายหลังสถานะหน่วงหมดลงตามปกติ', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8]]);
  const m = P.M;
  engine.setActor('M');
  engine.useSkill('M', 'basic');
  nextRound(m);
  const hp = m.hp + m.armor;
  engine.setActor('A'); engine.attackTarget('A', 'M'); engine.clearPhaseTimer();
  assert.equal(m.hp + m.armor, hp - 1);
});

test('หายไปซะ: พุ่ง 4 ช่อง ไม่เจอใคร = ไม่จบตา · กดซ้ำได้จนหมด 3 ครั้ง · แต่ละครั้งคูลดาวน์ 3 เทิร์นแยกกัน', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 3, 7], ['A', 'dummy', 12, 12]]);
  const m = P.M;
  m.skillPoints = 8;
  const r0 = engine.roundNumber;
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.deepEqual(m.pos, { x: 7, y: 7 });
  assert.equal(m.skillPoints, 6);
  assert.equal(m.skillUsedRound, false, 'ไม่กินโควตาสกิล');
  assert.equal(engine.actorId, 'M');
  assert.equal(engine.gameState, 'ACTION', 'ไม่เจอศัตรู = ไม่จบตา');
  assert.equal(muimi.dashLeft(engine, m), 2);
  engine.useSkill('M', 'secondary', [], { dir: 'left' });
  beats(t);
  assert.deepEqual(m.pos, { x: 3, y: 7 });
  engine.setRoundNumber(r0 + 1);
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.equal(muimi.dashLeft(engine, m), 0);
  assert.equal(muimi.canUseSkill(engine, m, 'secondary'), false, 'หมดจำนวนสะสม');
  assert.equal(muimi.skillLocks(engine, m).secondary.cd, 3);
  engine.setRoundNumber(r0 + muimi.DASH.cd);
  assert.equal(muimi.dashLeft(engine, m), 0, 'ครบ 3 เทิร์นเต็มก่อนถึงกลับมา');
  engine.setRoundNumber(r0 + muimi.DASH.cd + 1);
  assert.equal(muimi.dashLeft(engine, m), 2, 'สองครั้งแรก (ใช้เทิร์นเดียวกัน) กลับมาพร้อมกัน');
  engine.setRoundNumber(r0 + muimi.DASH.cd + 2);
  assert.equal(muimi.dashLeft(engine, m), 3);
});

test('หายไปซะ: พุ่งผ่านศัตรูไปยืนสุดทาง · ตีด้วยพลังโจมตีปกติ · ใจที่ไม่ยอมแพ้ทำงาน · จบตา', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 2, 7], ['A', 'dummy', 4, 7], ['B', 'dummy', 12, 12]]);
  const m = P.M;
  m.hp = 3; m.skillPoints = 4;
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  assert.deepEqual(m.pos, { x: 6, y: 7 }, 'ผ่านศัตรูไปยืนสุดทาง');
  assert.equal(P.A.hp, 5, 'รอแอนิเมชันพุ่ง');
  beats(t);
  assert.equal(P.A.hp, 4, 'พลังโจมตีปกติ 1');
  assert.ok(match.lastLog.some((l) => l.includes(`ใจที่ไม่ยอมแพ้ — ฟื้นพลังชีวิต +${muimi.HEART_HEAL} และแต้มสกิล +${muimi.HEART_SP}`)));
  assert.notEqual(engine.actorId === 'M' && engine.gameState === 'ACTION', true, 'ตีโดน = จบตา');
});

test('หายไปซะ: ศัตรูยืนช่องสุดท้าย = หยุดหน้า · เพื่อนร่วมทีมไม่โดน · มือว่างกดไม่ได้', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 3, 7], ['A', 'dummy', 7, 7], ['B', 'dummy', 12, 12]]);
  const m = P.M;
  m.cards = [];
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  assert.deepEqual(m.pos, { x: 3, y: 7 }, 'มือว่าง = ใช้ไม่ได้');
  m.cards = [{ value: 1, color: 'red' }];
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.deepEqual(m.pos, { x: 6, y: 7 });
  assert.equal(P.A.hp, 4);
  assert.equal(m.cards.length, 0, 'ทิ้งการ์ด 1 ใบ');
});

test('ท่าไม้ตาย: คลื่น 5×3 พลังโจมตี +3 · ได้ดาบสะบั้นที่แท้จริง + ต้านสถานะ · เปิดคลื่น = ฟื้น 2/2 · จบตา · คลิปครั้งแรกครั้งเดียว', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 4], ['B', 'dummy', 8, 8], ['C', 'dummy', 12, 12]]);
  const m = P.M;
  m.hp = 2; m.skillPoints = 4;
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], { dir: 'up' });
  assert.equal(P.A.hp, 5 - (1 + muimi.WAVE_ATK_BONUS), 'ช่องที่ 5 ของแนวยังโดน');
  assert.equal(P.B.hp, 5 - (1 + muimi.WAVE_ATK_BONUS), 'แนวกว้าง 3');
  assert.equal(P.C.hp, 5);
  assert.ok(muimi.towerActive(m));
  assert.ok(m.statuses.resist >= muimi.RESIST_TURNS - 1, 'ต้านสถานะ 3 เทิร์น (จบตาแล้วอาจขึ้นเทิร์นใหม่ = เหลือ 2)');
  assert.ok(match.lastLog.some((l) => l.includes(`ดาบสะบั้นที่แท้จริง — ฟื้นพลังชีวิต +${muimi.TOWER_HEAL} และแต้มสกิล +${muimi.TOWER_SP}`)), 'เปิดคลื่น = ได้โจมตีแล้ว');
  assert.deepEqual(queued, ['muimiUltimateFull']);
  assert.notEqual(engine.actorId === 'M' && engine.gameState === 'ACTION', true, 'ใช้แล้วจบตา');
  assert.equal(muimi.canUseSkill(engine, m, 'ultimate'), false, 'ระหว่างดาบสะบั้นกดซ้ำไม่ได้');
});

test('คลื่นดาบถูกหลบหมดก็ยังได้ดาบสะบั้นที่แท้จริง (ยกเลิกกติกาเสียท่า)', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8], ['B', 'dummy', 12, 12]]);
  P.A.statuses.evade = 2; P.A.statusAmt.evade = 100;
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], { dir: 'up' });
  assert.equal(P.A.hp, 5);
  assert.ok(muimi.towerActive(P.M));
  assert.equal(muimi.ultCooldownLeft(engine, P.M), 0);
});

test('ดาบสะบั้นที่แท้จริงกินแต้ม 2/เทิร์น: เหลือ 0 พอดียังอยู่ · แต้มไม่ถึง = หมด แล้วคูลดาวน์ 10 เทิร์น', () => {
  const { m } = setup();
  m.statuses.muimiTower = 1;
  m.skillPoints = 4;
  nextRound(m);
  assert.equal(m.skillPoints, 2);
  nextRound(m);
  assert.equal(m.skillPoints, 0);
  assert.ok(muimi.towerActive(m), 'กินแล้วเหลือ 0 พอดี = ยังไม่หมด');
  m.skillPoints = 1;
  nextRound(m);
  assert.equal(m.skillPoints, 1, 'แต้มไม่ถึงไม่ถูกกิน');
  assert.equal(muimi.towerActive(m), false);
  const r = engine.roundNumber;
  assert.equal(muimi.ultCooldownLeft(engine, m), muimi.ULT_COOLDOWN_TURNS);
  assert.equal(muimi.canUseSkill(engine, m, 'ultimate'), false);
  engine.setRoundNumber(r + muimi.ULT_COOLDOWN_TURNS);
  assert.equal(muimi.ultCooldownLeft(engine, m), 1);
  engine.setRoundNumber(r + muimi.ULT_COOLDOWN_TURNS + 1);
  assert.equal(muimi.canUseSkill(engine, m, 'ultimate'), true);
});

test('ดาบสะบั้นที่แท้จริงไม่นับถอยหลังเทิร์น (สแตค) — endTurn ไม่ลด', () => {
  const { NO_TICK_STATUS } = require('../../characters/_universal_status.js');
  assert.ok(NO_TICK_STATUS.has('muimiTower'));
});

test('ใจที่ไม่ยอมแพ้: ตีปกติโดน ฟื้น 1/1 และลดคูลดาวน์ท่าไม้ตาย 2 เทิร์น · ลบสกิลติดตัว = ไม่ทำงาน', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 8]]);
  const m = P.M;
  m.hp = 2; m.skillPoints = 0;
  m.muimiUltLock = engine.roundNumber + 5;
  engine.setActor('M');
  engine.attackTarget('M', 'A'); engine.clearPhaseTimer();
  assert.equal(P.A.hp, 4);
  assert.equal(m.hp, 3);
  assert.equal(m.skillPoints, 1);
  assert.equal(m.muimiUltLock, engine.roundNumber + 3);
  m.statuses.noPassive = 2;
  engine.setActor('M');
  engine.attackTarget('M', 'A'); engine.clearPhaseTimer();
  assert.equal(m.hp, 3, 'ลบสกิลติดตัว = ไม่ฟื้น');
  assert.equal(m.muimiUltLock, engine.roundNumber + 3);
});

test('ระหว่างดาบสะบั้นที่แท้จริง: ตีปกติ = ครึ่งวงรัศมี 2 ธาตุไฟ พลังโจมตี +2 · ฟื้น 2/2 ครั้งเดียวต่อการตี · ใจที่ไม่ยอมแพ้ไม่ทำงาน', () => {
  const P = boardSetup([['M', 'muimi', 7, 9], ['A', 'dummy', 7, 7], ['B', 'dummy', 8, 8], ['C', 'dummy', 7, 10], ['D', 'dummy', 5, 9]]);
  const m = P.M;
  m.statuses.muimiTower = 1;
  m.hp = 1; m.skillPoints = 0;
  m.muimiUltLock = 0;
  assert.deepEqual(muimi.range(m), [1, muimi.TOWER_ARC]);
  assert.equal(muimi.attackElement(engine, m), 'fire');
  assert.equal(computeAttackBase(engine, m, P.A).base, 1 + muimi.TOWER_ATK_BONUS);
  engine.setActor('M');
  assert.equal(engine.attackTarget('M', 'A'), true, 'เล็งเป้าห่าง 2 ได้');
  engine.clearPhaseTimer();
  assert.equal(P.A.hp, 5 - 3);
  assert.equal(P.B.hp, 5 - 3, 'ทุกคนในครึ่งวงโดน');
  assert.equal(P.D.hp, 5 - 3, 'แถวข้างตัวอยู่ในครึ่งวง');
  assert.equal(P.C.hp, 5, 'ข้างหลังไม่โดน');
  assert.equal(m.hp, 1 + muimi.TOWER_HEAL, 'ฟื้นครั้งเดียวแม้โดนหลายคน');
  assert.equal(m.skillPoints, muimi.TOWER_SP);
});

test('หายไปซะระหว่างดาบสะบั้น: ครึ่งวงรัศมี 2 จากจุดที่เจอศัตรู ตามทิศที่พุ่ง · สะสมทักษะเหนือชั้น', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 2, 7], ['A', 'dummy', 4, 7], ['B', 'dummy', 4, 8], ['C', 'dummy', 2, 5]]);
  const m = P.M;
  m.statuses.muimiTower = 1;
  m.skillPoints = 8; m.hp = 1;
  for (const k of ['A', 'B', 'C']) P[k].hp = 10;
  assert.equal(muimi.skillElement(engine, m, 'secondary'), 'fire');
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.deepEqual(m.pos, { x: 6, y: 7 });
  assert.equal(P.A.hp, 10 - 3, 'พลังโจมตี 1 + 2');
  assert.equal(P.B.hp, 10 - 3, 'ครึ่งวงจากจุดที่เจอศัตรู');
  assert.equal(P.C.hp, 10, 'ข้างหลังไม่โดน');
  assert.equal(m.muimiCrush, 1);
  assert.ok(match.lastLog.some((l) => l.includes(`ดาบสะบั้นที่แท้จริง — ฟื้นพลังชีวิต +${muimi.TOWER_HEAL}`)));
  m.muimiCrush = muimi.CRUSH.need;
  assert.equal(muimi.skillElement(engine, m, 'secondary'), 'rock', 'ครั้งถัดไป = ระเบิดธาตุหิน');
});

test('คมดาบแห่งการบดขยี้: ระเบิดรัศมี 3 รอบจุดลง โดนศัตรูทุกคน +3 · จบตา', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 2, 7], ['A', 'dummy', 8, 7], ['B', 'dummy', 6, 5], ['C', 'dummy', 10, 7]]);
  const m = P.M;
  m.statuses.muimiTower = 1;
  m.muimiCrush = muimi.CRUSH.need;
  for (const k of ['A', 'B', 'C']) P[k].hp = 10;
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.deepEqual(m.pos, { x: 6, y: 7 });
  assert.equal(m.muimiCrush, 0, 'ใช้แล้วเริ่มสะสมใหม่');
  assert.equal(P.A.hp, 10 - (1 + muimi.WAVE_ATK_BONUS));
  assert.equal(P.B.hp, 10 - (1 + muimi.WAVE_ATK_BONUS));
  assert.equal(P.C.hp, 10, 'ห่าง 4 ไม่โดน');
  assert.notEqual(engine.actorId === 'M' && engine.gameState === 'ACTION', true);
});

test('ลบสกิลติดตัว: ทักษะเหนือชั้นไม่สะสม', (t) => {
  timers(t);
  const P = boardSetup([['M', 'muimi', 3, 7], ['A', 'dummy', 12, 12]]);
  P.M.statuses.muimiTower = 1;
  P.M.statuses.noPassive = 2;
  engine.setActor('M');
  engine.useSkill('M', 'secondary', [], { dir: 'right' });
  beats(t);
  assert.equal(P.M.muimiCrush, 0);
});

test('ธาตุ: คลื่นดาบ = หิน · ตีปกตินอกดาบสะบั้น = ไม่มีธาตุ', () => {
  const { m } = setup();
  assert.equal(muimi.skillElement(engine, m, 'ultimate'), 'rock');
  assert.equal(muimi.attackElement(engine, m), null);
  assert.equal(muimi.skillElement(engine, m, 'secondary'), null);
});

test('ตัดผลสกิล: ดาบสะบั้นที่แท้จริงถูกตัด = หมด + คูลดาวน์', () => {
  const { m } = setup();
  m.statuses.muimiTower = 1;
  const list = muimi.severables(engine, m);
  assert.equal(list.length, 1);
  list[0].cancel();
  assert.equal(muimi.towerActive(m), false);
  assert.equal(muimi.ultCooldownLeft(engine, m), muimi.ULT_COOLDOWN_TURNS);
});

test('ภาพ/เสียง: โปรไฟล์และตัวเต็มเปลี่ยนตามดาบสะบั้น · เสียงตี · เสียงพากย์ · คลิป + เพลง', () => {
  const { m } = setup();
  assert.equal(muimi.displayImg(m), null);
  assert.equal(muimi.muimiState(engine, m).standee, muimi.IMG.model);
  assert.equal(attackSoundOf(m), 'muimi_normal_hit');
  m.statuses.muimiTower = 1;
  assert.equal(muimi.displayImg(m), muimi.IMG.ultimate);
  assert.equal(muimi.muimiState(engine, m).standee, muimi.IMG.modelUb);
  assert.equal(attackSoundOf(m), 'muimi_ub_hit');
  assert.equal(muimi.voiceLines(m).strike.length, 2);
  const T = engine.TRANSFORMS.muimiUltimateFull;
  assert.equal(T.music, 'muimi');
  assert.ok(T.seconds >= 17.67);
  assert.equal(engine.TRANSFORMS.muimiUltimateShort.video, undefined, 'ครั้งถัดไปเป็นการ์ดแจ้งเตือน ไม่มีคลิป');
});

test('ท่าไม้ตายครั้งที่สองของแมตช์ไม่เล่นคลิป', () => {
  const { m } = setup();
  const notified = [];
  const real = engine.notifyTransform;
  engine.notifyTransform = (p, key) => notified.push(key);
  try {
    muimi.applyInstantSkill(engine, m, 'ultimate', [], { dir: 'up' });
    delete m.statuses.muimiTower;
    muimi.applyInstantSkill(engine, m, 'ultimate', [], { dir: 'up' });
    assert.deepEqual(queued, ['muimiUltimateFull']);
    assert.deepEqual(notified, ['muimiUltimateShort']);
  } finally { engine.notifyTransform = real; }
});

test('เนิฟ: เกราะฟื้นทุก 3 เทิร์น (ปกติ 2) · ผลของด่านที่ฟื้นทุกเทิร์นยังใช้ตามด่าน', () => {
  const Journey = require('../../characters/_journey.js');
  const { m } = setup();
  assert.equal(muimi.armorRegenEvery(m), 3);
  assert.equal(muimi.armorRegenEvery(engine.players.A), 0, 'ตัวอื่นใช้ค่าปกติ');
  const plain = { journey: null, world: 'earth' };
  assert.equal(Journey.armorRegenDue(plain, 6, 3), true);
  assert.equal(Journey.armorRegenDue(plain, 4, 3), false, 'เทิร์นเลขคู่ที่ไม่ใช่ทุก 3 = ไม่ฟื้น');
  assert.equal(Journey.armorRegenDue(plain, 4), true, 'ตัวอื่นยังฟื้นทุก 2 เทิร์น');
});
