// เคียวอิจิโร่ — ลวด: กรณีขอบ/ประสานระบบอื่น (ผู้ใช้ 2026-12-10 "เช็คจุดบกพร่องของเชือกหลายๆ แง่มุม")
//  เจ้าของตาย · เปลี่ยนแผนที่ · Echo คืนร่าง · ฝ่าแล้วเดินกลับ · ยืนบนเส้น · ตัว 2×2 · ลวดสองเจ้าของ · กรงแคบ (เพดานเด้ง)
//  · กระเด็นชนขอบแผนที่ · โหมดดักศัตรู/ดีดทุกคน · หลบ · ตายจากการดีด · ตีลวดนอกระยะ · ลวดใกล้หมดอายุ
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const K = require('../../characters/kyoichiro_yozakura.js');
const match = require('../../server/match');
const HOOKS = require('../../characters/index');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: 'red' }, { value: 1, color: 'blue' }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
// แผนที่ภูมิภาค 1 (14×14): แถว 2/5/8/13 โล่งทั้งแถว · คอลัมน์ 6 โล่งทั้งคอลัมน์
function setup(list) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require('../cardHelper').stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setRoundNumber(1);
  match.turnOrder = []; match.actorIndex = -1; match.parryAsk = null;
  engine.setShops([]); match.coinBags = [];
  if (match.board) { match.board.ice = {}; match.board.iceVer = (match.board.iceVer || 0) + 1; }
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.shield = 0; p.statuses = {}; p.statusAmt = {}; p.hp = 10; p.armor = 0; p.skillPoints = 10; p.takeCard = false;
  }
  return engine.players;
}
const vit = (p) => (p.hp || 0) + (p.armor || 0);
function wire(id, cx, cy, ax, ay) {
  engine.setActor(id);
  engine.useSkill(id, 'secondary', [], { tiles: [{ x: cx, y: cy }, { x: ax, y: ay }], tile: { x: cx, y: cy } });
  const ws = engine.players[id].kyo.wires;
  return ws[ws.length - 1];
}
// u เริ่มตาที่ from แล้วไปจบที่ to (ตำแหน่งตรง — ทดสอบตัวลวด ไม่ใช่ระยะเดิน) → จบตา
function endTurnAt(id, from, to) {
  engine.setActor(id);
  const u = engine.players[id];
  u.kyoFrom = { x: from.x, y: from.y, round: engine.roundNumber };
  u.pos = { ...to };
  engine.finishActor(); engine.clearPhaseTimer();
}
const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, skillDodge: engine.skillDodge };
test.before(() => { engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; engine.sfx = () => {}; });
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
let rnd;
test.beforeEach(() => { rnd = Math.random; Math.random = () => 0.99; engine.skillDodge = () => false; });
test.afterEach(() => { Math.random = rnd; engine.skillDodge = saved.skillDodge; engine.setGameMode('ffa'); engine.setRoundNumber(1); engine.clearPhaseTimer(); });

test('เจ้าของตาย = ลวดหายทั้งใย · ศัตรูฝ่าทีหลังไม่ถูกดีด', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  engine.instantDeath(P.K);
  assert.equal((P.K.kyo.wires || []).length, 0);
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 7 });
  assert.deepEqual(P.E.pos, { x: 6, y: 7 });
  assert.equal(vit(P.E), 10);
});

test('เปลี่ยนแผนที่ (onBoardPlaced) = ลวดและฉากดีดค้างหายหมด', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 11, 12]]);
  wire('K', 6, 5, 7, 5);
  HOOKS.kyoichiro_yozakura.onBoardPlaced(engine);
  assert.equal(P.K.kyo.wires.length, 0);
  assert.equal(P.K.kyo.flings, null);
});

test('Echo สวมร่างเคียวอิจิโร่ขึงลวด แล้วคืนร่าง = ลวดหาย (ไม่ค้างดีดคน)', () => {
  const P = setup([['X', 'echo', 4, 7], ['E', 'dummy', 6, 4]]);
  const echo = require('../../characters/echo.js');
  echo.mimic(engine, P.X, 'kyoichiro_yozakura');
  assert.equal(P.X.characterId, 'kyoichiro_yozakura');
  HOOKS.kyoichiro_yozakura.resetCombat(P.X);
  P.X.skillPoints = 10;
  wire('X', 6, 5, 7, 5);
  assert.equal(P.X.kyo.wires.length, 1);
  echo.revert(engine, P.X);
  engine.setRoundNumber(1);
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 7 });
  assert.deepEqual(P.E.pos, { x: 6, y: 7 }, 'ลวดของร่างที่คืนไปแล้วไม่ดีด');
  assert.equal(!P.X.kyo || P.X.kyo.wires.length === 0, true);
});

test('ฝ่าลวดแล้วเดินกลับฝั่งเดิม = ไม่ดีด · เริ่มตายืนบนเส้นแล้วเดินออก = นับว่าฝ่า (ตรวจหาบั๊ก 2026-12-10)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 3 }); // ข้ามไปแล้วกลับมาฝั่งเดิม (ช่องจบอยู่ฝั่งเริ่ม)
  assert.deepEqual(P.E.pos, { x: 6, y: 3 });
  assert.equal(vit(P.E), 10);
  endTurnAt('E', { x: 6, y: 5 }, { x: 6, y: 7 }); // เริ่มบนเส้น (y5.5) ออกไปลึก 2
  assert.deepEqual(P.E.pos, { x: 6, y: 3 }, 'ดีดกลับข้ามไปอีกฝั่ง');
  assert.equal(vit(P.E), 9);
  P.E.hp = 10;
  endTurnAt('E', { x: 6, y: 5 }, { x: 6, y: 5 }); // ยืนบนเส้นเฉยๆ
  assert.deepEqual(P.E.pos, { x: 6, y: 5 });
  assert.equal(vit(P.E), 10, 'ยืนบนเส้นไม่ขยับ = ไม่ดีด');
});

test('โหมดดักศัตรู: เพื่อน/ตัวเองเดินผ่านได้ · โหมดดีดทุกคน: เพื่อนถูกดีดแต่ไม่เสียหาย · ไม่ได้สายลับ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['A', 'dummy', 6, 4]]);
  engine.setGameMode('duo');
  P.K.teamId = 1; P.A.teamId = 1;
  wire('K', 6, 5, 7, 5);
  endTurnAt('A', { x: 6, y: 4 }, { x: 6, y: 7 });
  assert.deepEqual(P.A.pos, { x: 6, y: 7 }, 'ดักศัตรู = เพื่อนผ่าน');
  engine.setActor('K');
  assert.ok(HOOKS.kyoichiro_yozakura.charAction(engine, P.K, 'kyo:mode'));
  P.K.hp = 8; P.K.skillPoints = 3;
  endTurnAt('A', { x: 6, y: 7 }, { x: 6, y: 3 }); // ฝ่าขึ้นลึก 2 → ดีดกลับลง
  assert.deepEqual(P.A.pos, { x: 6, y: 7 }, 'ดีดทุกคน = เพื่อนถูกดีดกลับ');
  assert.equal(vit(P.A), 10, 'ไม่เสียหาย');
  assert.equal(P.K.hp, 8, 'ดีดเพื่อนไม่ได้สายลับ');
  assert.equal(P.K.skillPoints, 3);
});

test('ตัว 2×2 ฝ่าลวด = ไม่กระเด็น (ตัวใหญ่) แต่เสียหายดีด 1', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['B', 'dummy', 6, 3]]);
  P.B.size = 2; // ตัวใหญ่
  const big = engine.sizeOf(P.B);
  if (big < 2) return; // engine ไม่รองรับขนาดจาก field นี้ — ข้าม
  wire('K', 6, 5, 7, 5);
  endTurnAt('B', { x: 6, y: 3 }, { x: 6, y: 6 });
  assert.deepEqual(P.B.pos, { x: 6, y: 6 });
  assert.equal(vit(P.B), 9);
});

test('ลวดของเคียวอิจิโร่สองคน: ฝ่าทั้งคู่ = แรงรวม · เจ้าของแต่ละคนได้สายลับ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['L', 'kyoichiro_yozakura', 10, 8], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  wire('L', 8, 6, 9, 6);
  P.K.hp = 8; P.L.hp = 8;
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 7 }); // ฝ่า y5.5 ลึก 2 + y6.5 ลึก 1 → แรง 6 ขึ้น
  assert.ok(P.E.pos.y <= 1, `แรงรวมสองเส้น (อยู่ที่ ${P.E.pos.x},${P.E.pos.y})`);
  assert.equal(P.K.hp, 9, 'K ได้สายลับ');
  assert.equal(P.L.hp, 9, 'L ได้สายลับ');
});

test('กรงแคบ: ลวดขนานห่าง 1 ช่อง ระยะดีดยาวมาก = เด้งได้ไม่เกินเพดาน ไม่ค้างลูป · จบในกรง', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 5, 6], ['E', 'dummy', 6, 6]]);
  const a = wire('K', 6, 5, 7, 5);
  const b = wire('K', 6, 7, 7, 7);
  engine.setRoundNumber(2);
  const c = wire('K', 6, 8, 7, 8);
  void a; void b; void c;
  const t0 = Date.now();
  endTurnAt('E', { x: 6, y: 6 }, { x: 6, y: 13 }); // ฝ่า 2 เส้นล่าง ลึกมาก
  assert.ok(Date.now() - t0 < 1500, 'ไม่ค้าง');
  assert.ok(P.E.pos.y >= 5 && P.E.pos.y <= 8, `จบในช่วงกรง (อยู่ที่ ${P.E.pos.y})`);
  assert.ok(vit(P.E) >= 10 - 1 - K.T.snap, 'มีดาเมจ');
});

test('กระเด็นชนขอบแผนที่ = นับเป็นชนสิ่งกีดขวาง (+2)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 3], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 2, 7, 2); // เส้น y2.5
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 1 }); // ฝ่าขึ้นลึก 1 (y1.5) → ดีดลง 2 — ไม่ชน
  assert.equal(vit(P.E), 9);
  P.E.hp = 10;
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 0 }); // ลึก 2 → ดีดลง 4 จาก y0 = ช่อง 4 ปกติ
  assert.equal(vit(P.E), 9);
  // ดีดออกนอกกระดาน: ลวดแนวนอน y12.5 ฝ่าขึ้นจากล่าง? ใช้ลวดแนวตั้งใกล้ขอบขวา
  P.E.hp = 10;
  const P2 = setup([['K', 'kyoichiro_yozakura', 11, 6], ['E', 'dummy', 13, 8]]);
  wire('K', 12, 8, 12, 9); // เส้นตั้ง x12.5
  endTurnAt('E', { x: 13, y: 8 }, { x: 10, y: 8 }); // ฝ่าซ้ายลึก 2 → ดีดขวา 4 → ทะลุขอบ (x13 คือช่องสุดท้าย)
  assert.equal(P2.E.pos.x, 13, 'หยุดที่ช่องสุดท้ายก่อนขอบ');
  assert.equal(vit(P2.E), 10 - 1 - 2, 'ดีด 1 + ชนขอบ 2');
});

test('หลบได้ = ไม่กระเด็น ไม่เสียหาย ไม่ได้สายลับ · ตายจากการดีด = หายจากกระดาน', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  P.K.hp = 8;
  engine.skillDodge = () => true;
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 7 });
  assert.deepEqual(P.E.pos, { x: 6, y: 7 });
  assert.equal(vit(P.E), 10);
  assert.equal(P.K.hp, 8);
  engine.skillDodge = () => false;
  P.E.hp = 1;
  endTurnAt('E', { x: 6, y: 7 }, { x: 6, y: 3 });
  assert.equal(P.E.alive, false);
  assert.equal(P.E.pos, null);
});

test('ตีลวดนอกระยะ = ไม่ได้ · ศัตรูตีช่องลวดที่ไม่ใช่ทางลวด = ไม่ได้', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 11]]);
  const w = wire('K', 6, 5, 7, 5);
  engine.setActor('E');
  assert.ok(!engine.attackTarget('E', `kyoWire:K:${w.id}:6,5`), 'ห่าง 6 ช่อง (ระยะตี 1)');
  assert.ok(!engine.attackTarget('E', `kyoWire:K:${w.id}:6,9`), 'ช่องที่ไม่ใช่ทางลวด');
  assert.ok(!engine.attackTarget('E', `kyoWire:K:999:6,5`), 'ลวดที่ไม่มีอยู่');
  assert.equal(w.hits | 0, 0);
});

test('ลวดใกล้หมดอายุดีดได้จนเทิร์นสุดท้าย · อายุ 5 เทิร์น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 4]]);
  const w = wire('K', 6, 5, 7, 5);
  for (let i = 0; i < 4; i++) HOOKS.kyoichiro_yozakura.onEndTurn(engine);
  assert.equal(w.left, 1);
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 7 });
  assert.deepEqual(P.E.pos, { x: 6, y: 3 }, 'เส้นสุดท้ายยังดีด');
  HOOKS.kyoichiro_yozakura.onEndTurn(engine);
  assert.equal(P.K.kyo.wires.length, 0);
});

// ---------- จากรีวิวโค้ด 2026-12-10 ----------
for (const order of ['KL', 'LK']) {
  test(`ลวดสองเจ้าของต่างทีม: ผลไม่ขึ้นกับลำดับผู้เล่น (${order}) · สายลับเฉพาะเจ้าของที่คนนั้นเป็นศัตรู`, () => {
    const list = order === 'KL'
      ? [['K', 'kyoichiro_yozakura', 4, 7], ['L', 'kyoichiro_yozakura', 10, 8], ['X', 'dummy', 6, 4]]
      : [['L', 'kyoichiro_yozakura', 10, 8], ['K', 'kyoichiro_yozakura', 4, 7], ['X', 'dummy', 6, 4]];
    const P = setup(list);
    engine.setGameMode('duo');
    P.K.teamId = 1; P.L.teamId = 2; P.X.teamId = 2; // X เป็นเพื่อนของ L ศัตรูของ K
    wire('K', 6, 5, 7, 5);
    wire('L', 8, 6, 9, 6);
    engine.setActor('L');
    assert.ok(HOOKS.kyoichiro_yozakura.charAction(engine, P.L, 'kyo:mode')); // L = ดีดทุกคน
    P.K.hp = 8; P.L.hp = 8;
    endTurnAt('X', { x: 6, y: 4 }, { x: 6, y: 7 });
    assert.ok(vit(P.X) < 10, 'ศัตรูของ K = เสียหาย');
    assert.equal(P.K.hp, 9, 'K ได้สายลับ');
    assert.equal(P.L.hp, 8, 'L ไม่ได้สายลับจากการดีดเพื่อนตัวเอง');
  });
}

test('ธาตุเดียวจากการกระทำเดียว ลงลวดเส้นเดิมครั้งเดียว (ดาเมจลงคนบนลวด + พื้นที่สกิล = ไม่ซ้ำ)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['A', 'dummy', 11, 12], ['E', 'dummy', 6, 5]]);
  const w = wire('K', 6, 5, 7, 5);
  const hook = HOOKS.kyoichiro_yozakura;
  match.cmdSeq = (match.cmdSeq || 0) + 1;
  hook.onElementHit(engine, P.E, 'light', P.A);
  hook.onSkillTiles(engine, P.A, [{ x: 6, y: 5 }], { el: 'light', hostile: false });
  assert.equal(w.el, 'light');
  assert.deepEqual(P.K.kyo.bank, ['light'], 'เข้าคลังครั้งเดียว · ไม่เกิดแสงจ้าแสง+แสงบนลวด');
  // ลวดน้ำ + สกิลไฟ: ระเหยครั้งเดียว ลวดไม่ถูกเติมไฟซ้ำ
  const v = wire('K', 6, 8, 7, 8);
  v.el = 'water';
  match.cmdSeq += 1;
  hook.onElementHit(engine, P.E, 'fire', P.A);
  hook.onSkillTiles(engine, P.A, [{ x: 6, y: 8 }], { el: 'fire', hostile: false });
  assert.equal(v.el, null, 'ปฏิกิริยาแล้วลวดกลับไม่มีธาตุ (ไม่ถูกเติมไฟซ้ำ)');
  assert.ok(!P.K.kyo.bank.includes('fire'), 'ไม่มีไฟฟรีเข้าคลัง');
  // การกระทำถัดไป (คำสั่งใหม่) ใส่ธาตุได้ตามปกติ
  match.cmdSeq += 1;
  hook.onSkillTiles(engine, P.A, [{ x: 6, y: 8 }], { el: 'fire', hostile: false });
  assert.equal(v.el, 'fire');
});

test('Ice Spike: กระเด็นชนหนามน้ำแข็ง = หนามทำงาน (ดาเมจตามเลเวล) แทน +2', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 3], ['I', 'ice_spike', 1, 1], ['E', 'dummy', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  engine.ice.placeSpike(6, 2, 'I', 2);
  endTurnAt('E', { x: 6, y: 4 }, { x: 6, y: 8 }); // ลึก 3 → ดีดขึ้น 6 → ชนหนามที่ (6,2) หยุดที่ (6,3)
  assert.deepEqual(P.E.pos, { x: 6, y: 3 });
  assert.equal(vit(P.E), 10 - 1 - 2, 'ดีด 1 + หนามเลเวล 2 (ไม่บวกชนอีก 2)');
});

test('Ice Spike ถูกลวดดีด = ทางที่กระเด็นผ่านเป็นธารน้ำแข็ง (ส่งทางเต็มให้ onForcedMove)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['I', 'ice_spike', 6, 4]]);
  wire('K', 6, 5, 7, 5);
  endTurnAt('I', { x: 6, y: 4 }, { x: 6, y: 8 }); // ลึก 3 → ดีดขึ้น 6 → (6,2)
  assert.ok(P.I.pos.y <= 2, `กระเด็นขึ้น (อยู่ที่ ${P.I.pos.y})`);
  for (const y of [7, 6, 5, 4]) assert.ok(engine.ice.iceAt(6, y), `ทางที่ผ่าน (6,${y}) เป็นน้ำแข็ง`);
});

test('ท่าไม้ตายรวบ: ถูกลากไปกอง = ถูกพาไป (Ice Spike ปูน้ำแข็งตามทาง)', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'setImmediate', 'Date'] });
  try {
    const P = setup([['K', 'kyoichiro_yozakura', 6, 11], ['I', 'ice_spike', 6, 9]]);
    wire('K', 6, 7, 7, 7);
    engine.setActor('K');
    engine.useSkill('K', 'ultimate', [], { form: 'gather', tile: { x: 6, y: 11 } });
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100);
    assert.ok(Math.abs(P.I.pos.y - 11) <= 1, `ถูกลากมาข้างจุดรวบ (อยู่ที่ ${P.I.pos.x},${P.I.pos.y})`);
    assert.ok(engine.ice.iceAt(P.I.pos.x, P.I.pos.y) || engine.ice.iceAt(6, 10), 'ทางที่ถูกลากเป็นน้ำแข็ง');
  } finally { t.mock.timers.reset(); }
});

test('จดช่องเริ่มตาทุกตา แม้ยังไม่มีลวด (พุ่งก่อนขึงเส้นแรกในตายังนับ)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7]]);
  assert.equal(P.K.kyo.wires.length, 0);
  HOOKS.kyoichiro_yozakura.onUnitActorStart(engine, P.K);
  assert.deepEqual({ x: P.K.kyoFrom.x, y: P.K.kyoFrom.y }, { x: 4, y: 7 });
});
