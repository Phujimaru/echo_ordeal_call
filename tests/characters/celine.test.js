// องค์หญิงดอกไม้ เซลิน (celine) — ความอ่อนโยน / ความแข็งกร้าว / สวนดอกไม้ของฉัน / เวลาน้ำชา / สวนดอกไม้ (GRID_PLAN §7.15)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const celine = require('../../characters/celine.js');
const { CHAR_BY_ID } = require('../../characters.js');
const Board = require('../../server/board.js');
const Flora = require('../../server/flora.js');
const action = require('../../server/phases/action.js');
const match = require('../../server/match.js');
const timers = require('../../server/timers.js');

const realRandom = Math.random;
const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
// แถว y = 7..8 ของภูมิภาค I โล่งตลอด x 0..13
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setRoundNumber(4);
  match.shopPos = null;
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillUsedRound = false; p.shield = 0; p.statuses = {}; p.statusAmt = {}; p.nightTaxTier = null;
    p.skillPoints = 8;
  }
  return engine.players;
}
const view = (viewerId, id) => engine.buildStateFor(viewerId).players.find((p) => p.id === id);
const special = (x, y) => engine.boardMap().special[Board.key(x, y)] || null;
const terrain = (x, y) => engine.boardMap().terrain[Board.key(x, y)] || null;
const tender = (id, form, targets = [], opts = {}) => engine.useSkill(id, 'basic', targets, { form, ...opts });
// ตีปกติแล้วจบฉากตีทันที (เก็บ callback ของตัวจับเวลาไว้เรียกเองจนหมด)
function strikeNow(id, targetId) {
  const orig = timers.startPhaseTimer;
  const fires = [];
  timers.startPhaseTimer = (s, fn) => { fires.push(fn); };
  try {
    const ok = engine.attackTarget(id, targetId);
    for (let i = 0; i < 6 && fires.length && match.actorId === id; i++) fires.shift()();
    return ok;
  } finally { timers.startPhaseTimer = orig; engine.clearPhaseTimer(); }
}

// ร่ายเวท (สกิลรอง — ผู้ใช้ 2026-12-09): ใช้แล้วไล่จังหวะพักจนกลับเข้าตาเดิน
function castNow(id, form, tile, rnd = 0.99) {
  const orig = timers.startPhaseTimer, fires = [];
  timers.startPhaseTimer = (s, fn) => { fires.push(fn); };
  const r0 = Math.random; Math.random = () => rnd;
  try {
    engine.useSkill(id, 'secondary', [], { form, tile });
    for (let i = 0; i < 8 && fires.length && match.gameState !== 'ACTION'; i++) fires.shift()();
  } finally { timers.startPhaseTimer = orig; Math.random = r0; engine.clearPhaseTimer(); }
}

const saved = {
  triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash,
  notifyTransform: engine.notifyTransform, sfx: engine.sfx, boardFx: engine.boardFx, boardFxTo: engine.boardFxTo,
};
const calls = { fx: [], sfx: [], notice: [] };
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
  engine.notifyTransform = (p, key) => calls.notice.push(key);
  engine.sfx = (s) => calls.sfx.push(s);
  engine.boardFx = (event, payload) => calls.fx.push({ event, payload });
  engine.boardFxTo = () => {};
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { for (const k of Object.keys(calls)) calls[k] = []; });
test.afterEach(() => { Math.random = realRandom; engine.setGameMode('ffa'); engine.setCycleShift(0); engine.clearPhaseTimer(); match.cutsceneQueue.length = 0; });
const fxOf = (kind) => calls.fx.filter((f) => f.event === 'celineFx' && f.payload.kind === kind).map((f) => f.payload);

test('สวนดอกไม้: ทุกช่องที่เดินผ่าน (รวมช่องออก/ปลาย) เป็นพุ่ม 5 เทิร์น · ย้อนการเดิน = หาย · เหยียบพุ่มเดิมไม่นับเวลาใหม่', () => {
  setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  assert.ok(engine.moveTo('C', 5, 7));
  for (let x = 2; x <= 5; x++) assert.equal(special(x, 7), 'bloom', `ช่อง ${x},7`);
  assert.equal(Flora.at(4, 7).left, celine.TRAIL_TURNS);
  assert.ok(fxOf('trail').length >= 1);
  assert.ok(engine.undoMove('C'));
  for (let x = 2; x <= 5; x++) assert.equal(special(x, 7), null, 'ย้อนการเดิน = พุ่มหาย');
  assert.ok(engine.moveTo('C', 4, 7));
  Flora.at(3, 7).left = 1;
  engine.finishActor();
  engine.setActor('C');
  assert.ok(engine.moveTo('C', 2, 7));
  assert.equal(Flora.at(3, 7).left, 1, 'เหยียบพุ่มเดิมไม่รีเซ็ตเวลา');
  engine.ice.onEndTurn();
  assert.equal(special(3, 7), null, 'ครบเวลา = หาย');
});

test('สวนดอกไม้: เดินด้วยคีย์บอร์ดทีละก้าว = เอฟเฟกต์พุ่มงอกเฉพาะช่องใหม่ (ไม่งอกซ้ำทั้งเส้นทุกก้าว) · พุ่มยังครบทั้งเส้น', () => {
  setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  celine.onActorStart(engine, engine.players.C);
  calls.fx = [];
  assert.ok(engine.moveTo('C', 3, 7, { step: true }));
  assert.ok(engine.moveTo('C', 4, 7, { step: true }));
  assert.ok(engine.moveTo('C', 5, 7, { step: true }));
  const trails = fxOf('trail').map((f) => f.tiles.map((t) => `${t.x},${t.y}`).join(' '));
  assert.deepEqual(trails, ['2,7 3,7', '4,7', '5,7']);
  for (let x = 2; x <= 5; x++) assert.equal(special(x, 7), 'bloom');
});

test('จุดด้อย: ยืนในพุ่มศัตรูยังเห็นเซลิน · ศัตรูของเซลินในพุ่มของเธอก็ซ่อนไม่ได้', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 8], ['B', 'dummy', 12, 8]]);
  Flora.lay(engine.boardMap(), [{ x: 2, y: 7 }, { x: 3, y: 8 }], 'C', 3, { made: true });
  assert.equal(engine.hiddenFrom(P.B, P.C), false, 'เซลินซ่อนในพุ่มไม่ได้');
  assert.equal(engine.hiddenFrom(P.B, P.A), false, 'ศัตรูของเซลินในพุ่มของเธอซ่อนไม่ได้ (ผู้ใช้ 2026-12-08)');
  assert.ok(view('C', 'C').celine.inBloom);
});

test('ความอ่อนโยน: รวมกดได้ 3 ครั้งต่อเทิร์น · ไม่กินโควตาสกิล · ใช้แล้วยังเดินได้', () => {
  const P = setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  for (let i = 0; i < 3; i++) tender('C', 'bloom', [], { tile: { x: 6 + i, y: 8 } });
  assert.equal(P.C.skillPoints, 5);
  tender('C', 'bloom', [], { tile: { x: 10, y: 8 } });
  assert.equal(P.C.skillPoints, 5, 'ครั้งที่ 4 ในเทิร์นเดียวกันกดไม่ได้');
  assert.equal(P.C.skillUsedRound, false, 'ไม่กินโควตาสกิล');
  assert.equal(engine.action.locked, false, 'ยังเดินได้');
  assert.ok(engine.moveTo('C', 4, 7));
  assert.equal(Flora.at(6, 8).made, true);
  assert.equal(Flora.at(6, 8).left, celine.BLOOM_TURNS);
});

test('คฑาแห่งการกีดกัน: กำแพง 3×1 / 1×3 · ผลักคนออกตามทิศ · โดนตีครั้งเดียวแตก · หายต้นตาเดินถัดไปของเซลิน · ครบ 2 ครั้ง = คูลดาวน์ 3', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 4, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  tender('C', 'wall', [], { tile: { x: 4, y: 7 }, orient: 'h' });
  assert.equal(P.C.skillPoints, 8, 'มีคนในแนว ไม่เลือกทิศ = กดไม่ได้');
  tender('C', 'wall', [], { tile: { x: 4, y: 7 }, orient: 'h', dir: 'left' });
  assert.equal(P.C.skillPoints, 8, 'แนวนอนผลักได้แค่ขึ้น/ลง');
  tender('C', 'wall', [], { tile: { x: 4, y: 7 }, orient: 'h', dir: 'up' });
  assert.equal(P.C.skillPoints, 6, 'กำแพง 2 แต้ม (ผู้ใช้ 2026-12-08 ลดจาก 3)');
  for (let x = 3; x <= 5; x++) assert.equal(terrain(x, 7), 'icewall');
  assert.deepEqual(P.A.pos, { x: 4, y: 6 }, 'ผลักขึ้น 1 ช่อง');
  assert.ok(engine.boardMap().terrain['4,7']);
  tender('C', 'wall', [], { tile: { x: 1, y: 8 }, orient: 'v' });
  for (let y = 7; y <= 9; y++) assert.equal(terrain(1, y), 'icewall');
  assert.equal(view('C', 'C').celine.wallCd, celine.WALL_CD);
  // ตีครั้งเดียวแตก (ผู้เล่นคนอื่นตีได้)
  engine.setActor('A');
  P.A.pos = { x: 4, y: 6 };
  assert.ok(strikeNow('A', 'spike:4,7'));
  assert.equal(terrain(4, 7), null, 'ตีครั้งเดียวแตก');
  assert.ok(fxOf('wallBreak').some((f) => f.why === 'hit'));
  // ต้นตาเดินถัดไปของเซลิน = หายหมด
  engine.setActor('C');
  celine.onActorStart(engine, P.C);
  assert.equal(terrain(3, 7), null);
  assert.equal(terrain(1, 8), null);
});

test('สวนดอกไม้: ถูกผลัก/กระเด็น/ดึง = ทางที่ถูกพาผ่านเกิดพุ่ม 5 เทิร์น · สลับตำแหน่ง (วาร์ป) ไม่เกิด · Ice Spike ถูกผลัก = เกิดธารน้ำแข็ง', () => {
  const P = setup([['C', 'celine', 2, 7], ['I', 'ice_spike', 2, 8], ['B', 'dummy', 12, 8]]);
  const ctx = engine.ice.begin();
  engine.ice.pushUnit(P.C, { x: 1, y: 0 }, ctx, 2);
  engine.ice.flush(ctx);
  assert.deepEqual(P.C.pos, { x: 4, y: 7 });
  for (let x = 2; x <= 4; x++) assert.equal(special(x, 7), 'bloom', `ช่อง ${x},7`);
  assert.equal(Flora.at(3, 7).left, 5);
  assert.ok(fxOf('trail').length >= 1);
  // ถูกย้ายด้วยแรงอื่นที่ส่งช่องเดิมมา (via)
  P.C.pos = { x: 6, y: 7 };
  engine.ice.forcedSlides([{ id: 'C', via: { x: 4, y: 7 }, to: { x: 6, y: 7 } }], P.B);
  assert.equal(special(5, 7), 'bloom');
  // วาร์ป (สลับตำแหน่ง) ไม่เกิดพุ่ม
  P.C.pos = { x: 9, y: 7 };
  engine.ice.forcedSlides([{ id: 'C', to: { x: 9, y: 7 }, warp: true }], P.B);
  assert.equal(special(9, 7), null);
  // Ice Spike ถูกผลัก = ทางเป็นธารน้ำแข็ง
  const ctx2 = engine.ice.begin();
  engine.ice.pushUnit(P.I, { x: 1, y: 0 }, ctx2, 1);
  assert.deepEqual(P.I.pos, { x: 3, y: 8 });
  assert.ok(engine.ice.iceAt(2, 8) && engine.ice.iceAt(3, 8), 'ช่องเดิม + ช่องที่ลงเป็นน้ำแข็ง');
  assert.ok(ctx2.events.some((e) => e.kind === 'lay' && e.by === 'I'));
  engine.ice.flush(ctx2);
});

test('คลิปคริก่อนฉากตี: สายดาบ / สายเวท · ไม่คริ = ไม่มีคลิป', () => {
  const P = setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  assert.equal(celine.preAttackClip(engine, P.C, { crit: false }), null);
  assert.equal(celine.preAttackClip(engine, P.C, { crit: true }), 'celineCritSword');
  P.C.celine.weapon = 'water'; // ค่าเก่าค้าง — ตีปกติยังเป็นดาบเสมอ (ผู้ใช้ 2026-12-09)
  assert.equal(celine.preAttackClip(engine, P.C, { crit: true }), 'celineCritSword');
  assert.equal(celine.preAttackClip(engine, P.B, { crit: true }), null);
  // เสียงพากย์ตอนตี: ไม่ติดคริ = เล่น · ติดคริ = ไม่เล่น (ไม่ทับคลิป)
  calls.sfx = [];
  celine.preAttackClip(engine, P.C, { crit: true });
  assert.ok(!calls.sfx.some((k) => String(k).startsWith('celine_v_strike')));
  celine.preAttackClip(engine, P.C, { crit: false });
  assert.ok(calls.sfx.some((k) => String(k).startsWith('celine_v_strike')));
  assert.deepEqual(celine.voiceLines(P.C).strike, [], 'Voice.play ตอนตีไม่เล่นเอง');
});

test('คฑาแห่งการรังสรรค์: ระยะครอบทุกแผนที่ (Nautilus 20×16 · Eos 32×32 — เดิม 26 ไปไม่ถึงมุมไกล)', () => {
  const r = celine.TENDER.bloom.area.range;
  assert.ok(r >= (20 - 1) + (16 - 1), 'Nautilus 20×16');
  assert.ok(r >= (32 - 1) + (32 - 1), 'Eos 32×32');
  const P = setup([['C', 'celine', 0, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  tender('C', 'bloom', [], { tile: { x: 13, y: 13 } }); // มุมล่างขวา ห่าง 19 ช่อง ((13,0) เป็นสิ่งกีดขวางของภูมิภาค I)
  assert.equal(special(13, 13), 'bloom', 'มุมไกลของแผนที่ 14×14');
  assert.equal(P.C.skillPoints, 7);
});

test('ทุ่งดอกไม้ = ธาตุพืช: ศัตรูบนพุ่มเซลินมีคราบพืชตลอด (ไม่ซ่อน/ไม่หลบ) · เพื่อนร่วมทีมไม่ติด · ไฟ = เผาไหม้', () => {
  const El = require('../../server/element');
  const P = setup([['C', 'celine', 2, 7, 'X'], ['M', 'dummy', 3, 8, 'X'], ['A', 'dummy', 5, 7, 'Y'], ['B', 'dummy', 12, 8, 'Y']], 'duo');
  Flora.lay(engine.boardMap(), [{ x: 3, y: 8 }, { x: 5, y: 7 }], 'C', 5, { made: true });
  assert.equal(El.pub(P.A), 'plant', 'ศัตรู = คราบพืช');
  assert.equal(El.pub(P.M), null, 'เพื่อน = ไม่ติด');
  assert.equal(engine.hiddenFrom(P.B, P.M), true, 'เพื่อนในพุ่มยังซ่อนได้');
  assert.equal(engine.hiddenFrom(P.M, P.A), false, 'ศัตรูในพุ่มซ่อนไม่ได้');
  assert.equal(view('C', 'A').statuses.elPlant, 1, 'client เห็นคราบพืช');
  const r = El.apply(P.A, 'fire', P.C);
  assert.equal(r.key, 'burning');
  assert.ok(Flora.at(5, 7).fire, 'เผาไหม้ = พุ่มที่ยืนติดไฟ (ลามทีละช่อง)');
});

test('ท่าไม้ตาย: ศัตรูบนพุ่มดอกไม้มีเมล็ดพืชงอกข้างตัวคนละ 1 · ศัตรูนอกพุ่มไม่มี', () => {
  const El = require('../../server/element');
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 5, 7], ['D', 'dummy', 9, 8], ['B', 'dummy', 12, 8]]);
  Flora.lay(engine.boardMap(), [{ x: 5, y: 7 }, { x: 9, y: 8 }], 'C', 5, { made: true });
  engine.setActor('C');
  P.C.skillPoints = 8;
  engine.useSkill('C', 'ultimate', []);
  const seeds = El.seedsPub();
  assert.equal(seeds.length, 2);
  for (const sd of seeds) assert.ok([[5, 7], [9, 8]].some(([x, y]) => Math.max(Math.abs(sd.x - x), Math.abs(sd.y - y)) === 1), 'ข้างตัวศัตรู');
});

// ---------- รอบปรับ 2026-12-08 (สเปกผู้ใช้) ----------
test('ข้อมูล: พิเศษ · 10/5 · เดิน 4 · ท่าไม้ตาย 4 แต้ม · ถือดาบเลวิล 🌿 ตอนเริ่ม · คำอธิบายไม่มีจังหวะไพ่', () => {
  const ch = CHAR_BY_ID.celine;
  assert.equal(ch.difficulty, 'special');
  assert.equal(ch.mov, 4);
  assert.deepEqual([ch.secondary.cost, ch.ultimate.cost], [1, 4]);
  for (const t of ['basic', 'secondary', 'ultimate']) assert.doesNotMatch(ch[t].desc, /ก่อนเปิดไพ่|ไพ่แตก/);
  const P = setup([['C', 'celine', 3, 7], ['B', 'dummy', 9, 7]]);
  assert.equal(P.C.hp, 10);
  assert.equal(P.C.celine.weapon, 'levinPlant');
  const v = view('C', 'C');
  assert.deepEqual(v.character.basic.choices.map((c) => c.key), ['heal', 'wall', 'swap', 'bloom']);
  assert.deepEqual(v.character.secondary.choices.map((c) => c.key), ['fire', 'water', 'thunder', 'wind']);
  assert.ok(v.character.basic.choices.every((c) => c.desc) && v.character.secondary.choices.every((c) => c.desc), 'ทุกตัวเลือกมีคำอธิบาย');
});

test('เยียวยา: 5 ครั้ง แต่ละครั้งคืนเองหลัง 5 เทิร์น · นอกระยะเดินไม่ได้ · ล้างดีบัฟ', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 6, 7], ['B', 'dummy', 12, 8]]);
  Math.random = () => 0.99;
  engine.setActor('C');
  P.A.hp = 3; P.A.statuses.weak = 2; P.A.statusAmt.weak = 1;
  tender('C', 'heal', ['B']);
  assert.equal(P.C.skillPoints, 8, 'นอกระยะ');
  tender('C', 'heal', ['A']);
  assert.equal(P.A.hp, 4);
  assert.ok(!(P.A.statuses.weak > 0));
  tender('C', 'heal', ['C']); tender('C', 'heal', ['C']);
  engine.setRoundNumber(5); engine.setActor('C'); P.C.skillPoints = 8;
  tender('C', 'heal', ['C']); tender('C', 'heal', ['C']);
  assert.equal(view('C', 'C').celine.healLeft, 0, 'ใช้ครบ 5');
  const sp = P.C.skillPoints;
  tender('C', 'heal', ['C']);
  assert.equal(P.C.skillPoints, sp, 'หมดชาร์จ');
  assert.equal(view('C', 'C').celine.healCd, 4, 'ครั้งแรก (เทิร์น 4) คืนเทิร์น 9');
  engine.setRoundNumber(9); engine.setActor('C');
  assert.equal(view('C', 'C').celine.healLeft, 3, 'คืน 3 ครั้งที่ใช้เทิร์น 4');
  tender('C', 'heal', ['C']);
  assert.equal(view('C', 'C').celine.healLeft, 2);
});

test('เคลื่อนย้าย: ปุ่มเดียว เลือก 2 คน · มีเซลิน = สลับกับเซลิน · ไม่มี = สลับสองคน · คูลดาวน์ 3 · ตัว 2×2 ไม่ได้', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 5, 7], ['D', 'dummy', 6, 8], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  tender('C', 'swap', ['C', 'B']);
  assert.deepEqual(P.C.pos, { x: 2, y: 7 }, 'B นอกระยะ 5');
  tender('C', 'swap', ['C', 'A']);
  assert.deepEqual(P.C.pos, { x: 5, y: 7 });
  assert.deepEqual(P.A.pos, { x: 2, y: 7 });
  tender('C', 'swap', ['A', 'D']);
  assert.deepEqual(P.A.pos, { x: 2, y: 7 }, 'คูลดาวน์');
  engine.setRoundNumber(7); engine.setActor('C');
  P.D.boardSize = 2;
  tender('C', 'swap', ['A', 'D']);
  assert.deepEqual(P.A.pos, { x: 2, y: 7 }, 'ตัว 2×2 ไม่ได้');
  P.D.boardSize = 1;
  tender('C', 'swap', ['A', 'D']);
  assert.deepEqual(P.A.pos, { x: 6, y: 8 });
  assert.deepEqual(P.D.pos, { x: 2, y: 7 });
});

test('ร่ายเวท (ผู้ใช้ 2026-12-09): ตีปกติ = ดาบเลวิล 🌿 เสมอ · เลือกช่องกลางในระยะ · 1 แต้ม · 2 ครั้งต่อเทิร์น · ธาตุ/ผลตามเวท', () => {
  const P = setup([['C', 'celine', 2, 7], ['B', 'dummy', 5, 7], ['Z', 'dummy', 12, 8]]);
  P.B.hp = 6; P.B.armor = 0; P.B.cards = [];
  engine.setActor('C');
  assert.equal(celine.attackElement(engine, P.C), 'plant');
  assert.deepEqual(celine.range(P.C), [1, 1]);
  assert.equal(celine.critPct(P.C), 20);
  assert.ok(celine.cantoMov(engine, P.C) > 0, 'ดาบเลวิลเดินต่อได้');
  castNow('C', 'fire', { x: 8, y: 7 });
  assert.equal(P.C.skillPoints, 8, 'นอกระยะ 5 = ร่ายไม่ได้');
  castNow('C', 'fire', { x: 7, y: 7 });
  assert.equal(P.C.skillPoints, 7, 'ห่าง 5 ร่ายได้ (ผู้ใช้ 2026-12-09)');
  P.C.skillPoints = 8; P.C.celine.castUsed = 0; P.B.hp = 6; delete P.B.statuses.hburn;
  castNow('C', 'fire', { x: 5, y: 7 });
  assert.equal(P.C.skillPoints, 7, '1 แต้ม');
  assert.equal(P.B.hp, 5, 'ดาเมจ 1');
  assert.ok(P.B.statuses.hburn > 0, 'เวทย์ไฟ = ลุกไหม้');
  castNow('C', 'thunder', { x: 5, y: 7 });
  assert.ok(P.B.statuses.shock > 0 || P.B.statuses.elBolt > 0 || match.lastLog.some((l) => /ระเบิด|ปะทุ/.test(l)), 'เวทย์ไฟฟ้าลง');
  const sp = P.C.skillPoints;
  castNow('C', 'water', { x: 5, y: 7 });
  assert.equal(P.C.skillPoints, sp, 'ครั้งที่ 3 ในเทิร์น = ไม่ได้');
  assert.equal(view('C', 'C').celine.castLeft, 0);
  assert.equal(match.actorId, 'C', 'ร่ายแล้วยังอยู่ในตา');
  assert.ok(!match.action.locked, 'ร่ายแล้วยังเดินได้');
});

test('ร่ายเวท: ข้าวหลามตัดรัศมีรอบช่องกลาง (ศัตรูโดน · เพื่อนไม่โดน · ทแยงห่าง 2 โดน) · เวทย์ลม ระยะ 5 รัศมี 2', () => {
  let P = setup([['C', 'celine', 2, 7, 'X'], ['A', 'dummy', 5, 7, 'Y'], ['N', 'dummy', 6, 7, 'Y'], ['S', 'dummy', 5, 8, 'Y'], ['M', 'dummy', 4, 7, 'X'], ['F', 'dummy', 6, 8, 'Y']], 'duo');
  for (const id of ['A', 'N', 'S', 'M', 'F']) { P[id].hp = 6; P[id].armor = 0; P[id].cards = []; }
  engine.setActor('C');
  castNow('C', 'fire', { x: 5, y: 7 });
  assert.equal(P.A.hp, 5);
  assert.equal(P.N.hp, 5, 'ขวาของช่องกลาง');
  assert.equal(P.S.hp, 5, 'ล่างของช่องกลาง');
  assert.equal(P.M.hp, 6, 'เพื่อนร่วมทีมไม่โดน');
  assert.equal(P.F.hp, 5, 'ทแยงห่าง 2 โดน (รัศมี 2 — ผู้ใช้ 2026-12-09)');
  P = setup([['C', 'celine', 0, 7], ['A', 'dummy', 5, 7], ['N', 'dummy', 6, 8], ['O', 'dummy', 8, 7], ['B', 'dummy', 13, 13]]);
  for (const id of ['A', 'N', 'O']) { P[id].hp = 6; P[id].armor = 0; P[id].cards = []; }
  engine.setActor('C');
  castNow('C', 'wind', { x: 5, y: 7 });
  assert.equal(P.A.hp, 5);
  assert.equal(P.N.hp, 5, 'ห่าง 2 โดน');
  assert.equal(P.O.hp, 6, 'ห่าง 3 ไม่โดน');
});

test('ราชินีดอกไม้: 4 แต้ม · 5 เทิร์น · คริ +30% · คริ ×2 (การรักษาติดคริได้) · ต้นเทิร์นแต้มสกิล +1 · กดเทิร์น N → ได้อีก N+8', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 4, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  P.C.skillPoints = 4;
  engine.useSkill('C', 'ultimate', []);
  assert.equal(P.C.skillPoints, 0);
  assert.equal(P.C.statuses.celineKing, 5);
  assert.equal(celine.critPct(P.C), 50, 'อาวุธ 20 + 30');
  assert.equal(celine.critMult(P.C), 2);
  Math.random = () => 0; // ติดคริ (รักษาตัวเอง — ไม่มีทอยหลบ)
  P.C.hp = 3; P.C.skillPoints = 8;
  engine.setRoundNumber(5); engine.setActor('C');
  tender('C', 'heal', ['C']);
  assert.equal(P.C.hp, 5, 'การรักษาคริ ×2');
  assert.equal(view('C', 'C').celine.ultCd, 0);
  delete P.C.statuses.celineKing; // บัฟหมดแล้ว
  engine.setRoundNumber(11);
  assert.equal(celine.skillLocks(engine, P.C).ultimate.cd, 1);
});

test('เวลาน้ำชา: ต้นเทิร์นในพุ่มติดกัน 2 เทิร์น = ฟื้น 1 · ติดคริได้ 20% (×2)', () => {
  const P = setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  Flora.lay(engine.boardMap(), [{ x: 2, y: 7 }], 'C', 5);
  P.C.hp = 5;
  Math.random = () => 0.99;
  celine.onRoundStartTick(engine, P.C); celine.onRoundStartTick(engine, P.C);
  assert.equal(P.C.hp, 6);
  Math.random = () => 0.1; // < 20% = คริ
  celine.onRoundStartTick(engine, P.C); celine.onRoundStartTick(engine, P.C);
  assert.equal(P.C.hp, 8, 'คริ ×2');
});

test('กำแพงน้ำแข็ง: เส้นตายสำรอง — เจ้าของไม่ได้เป็นเซลินแล้ว (Echo คืนร่าง) กำแพงก็หายตอนจบเทิร์นถัดไป', () => {
  const P = setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  tender('C', 'wall', [], { tile: { x: 4, y: 7 }, orient: 'h' });
  const n = engine.ice.wallsOf().length;
  assert.ok(n > 0);
  P.C.characterId = 'dummy'; // ไม่ใช่เซลินแล้ว — clearWalls ต้นตาเดินไม่ทำงาน
  engine.ice.onEndTurn();
  assert.equal(engine.ice.wallsOf().length, n, 'จบเทิร์นที่วาง = ยังอยู่');
  engine.setRoundNumber(5);
  engine.ice.onEndTurn();
  assert.equal(engine.ice.wallsOf().length, 0, 'จบเทิร์นถัดไป = หาย');
});

test('เพลงราชินีดอกไม้: ตาของเซลิน = Blossom · ตาคนอื่น = Calm (at เดียวกัน = เล่นต่อตำแหน่งเดิม) · เปิดใหม่ = at ใหม่ · หมดบัฟ/ตาย = ไม่มีเพลง', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 5, 7]]);
  engine.setActor('C');
  assert.equal(engine.buildStateFor('C').skillMusic, null);
  engine.useSkill('C', 'ultimate', []);
  const s1 = engine.buildStateFor('A');
  assert.equal(s1.skillMusic, 'celine_king_blossom');
  engine.setActor('A');
  const s2 = engine.buildStateFor('A');
  assert.equal(s2.skillMusic, 'celine_king_calm');
  assert.equal(s2.skillMusicSeq, s1.skillMusicSeq);
  const at1 = s1.skillMusicSeq;
  delete P.C.statuses.celineKing;
  assert.equal(engine.buildStateFor('A').skillMusic, null);
  P.C.celine.ultReady = 0; engine.setActor('C');
  engine.useSkill('C', 'ultimate', []);
  assert.notEqual(engine.buildStateFor('A').skillMusicSeq, at1);
  P.C.alive = false;
  assert.equal(engine.buildStateFor('A').skillMusic, null);
});

test('สวนดอกไม้: พุ่มตามเส้นทางสุดท้ายเท่านั้น · เปลี่ยนเส้นทาง = พุ่มเส้นเก่าหาย (เหี่ยว) · คีย์บอร์ดเลี้ยวเกินระยะ = ก้าวไม่ได้ (ผู้ใช้ 2026-12-08)', async () => {
  setup([['C', 'celine', 2, 7], ['B', 'dummy', 12, 3]]);
  engine.setActor('C');
  celine.onActorStart(engine, engine.players.C);
  for (const [x, y] of [[3, 7], [4, 7], [4, 8], [3, 8]]) assert.ok(engine.moveTo('C', x, y, { step: true }));
  // ก้าวที่ 5 ไป (2,8) = เกินระยะ 4 → เดิมกลายเป็นทางลัด 2,7→2,8 · ตอนนี้ก้าวไม่ได้
  assert.equal(engine.moveTo('C', 2, 8, { step: true }), false);
  assert.deepEqual(engine.players.C.pos, { x: 3, y: 8 });
  for (const [x, y] of [[2, 7], [3, 7], [4, 7], [4, 8], [3, 8]]) assert.equal(special(x, y), 'bloom', `${x},${y}`);
  // ถอยตามเส้นเดิมได้ = พุ่มช่องที่ถอยออกหาย
  assert.ok(engine.moveTo('C', 4, 8, { step: true }));
  assert.equal(special(3, 8), null);
  // คลิกช่องใหม่ = เส้นทางใหม่ · พุ่มเส้นเก่าหาย + เอฟเฟกต์เหี่ยว
  calls.fx = [];
  assert.ok(engine.moveTo('C', 2, 9));
  await Promise.resolve();
  assert.equal(special(4, 8), null);
  assert.equal(special(2, 9), 'bloom');
  assert.ok(fxOf('trailFade').length >= 1, 'พุ่มที่หาย = เหี่ยวหาย');
});

test('เร่งปฏิกิริยา: ร่ายเวทย์ไฟฟ้าติดคริ = โบนัส +2 คูณคริด้วย (ผู้ใช้ 2026-12-08) · ไม่ติดคริ = +2', () => {
  const run = (rnd) => {
    const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 7]]);
    P.A.hp = 10; P.A.shield = 0; P.A.cards = []; P.A.statuses.quicken = 2;
    engine.setActor('C');
    castNow('C', 'thunder', { x: 3, y: 7 }, rnd);
    return match.lastLog.filter((l) => /ทวีกระแส|เวทย์ไฟฟ้า → A/.test(l)).join(" | ");
  };
  const crit = run(0.05), plain = run(0.99);
  for (const s of ['ทวีกระแส! A -2', 'เวทย์ไฟฟ้า → A -1']) assert.ok(plain.includes(s), `ไม่คริ: 1 + 2 — ${plain}`);
  for (const s of ['ทวีกระแส คริติคอล ×2! A -4', 'เวทย์ไฟฟ้า → A -2']) assert.ok(crit.includes(s), `คริ ×2: 2 + 4 — ${crit}`);
});

test('เร่งปฏิกิริยา: ตีปกติที่ทำให้เกิด (เป้าติดคราบไฟฟ้า + ดาบ 🌿 ติดคริ) = ตี 2 + ปฏิกิริยา 2 (ไม่คูณคริ) (ผู้ใช้ 2026-12-08)', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 7]]);
  P.C.celine.weapon = 'levinPlant';
  P.A.cards = []; P.A.statuses.elBolt = 2;
  engine.setActor('C');
  const orig = Math.random;
  Math.random = () => 0.05;
  try { assert.ok(strikeNow('C', 'A')); } finally { Math.random = orig; }
  const log = match.lastLog.join(' | ');
  assert.ok(log.includes('เร่งปฏิกิริยา') && log.includes('A -2'), log);
  assert.ok(log.includes('C โจมตี A -2'), log);
  assert.ok(P.A.statuses.quicken > 0);
});

test('ร่ายเวท: ศัตรูในรัศมีถูกถามปัดด้วยการ์ดประจำตา (ปัดได้ = ไม่โดน)', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 5, 7], ['B', 'dummy', 6, 7]]);
  P.A.cards = [{ value: 9, color: 'red' }, { value: 9, color: 'blue' }]; P.A.takeCard = true;
  P.B.cards = [{ value: 9, color: 'red' }, { value: 9, color: 'blue' }]; P.B.takeCard = true;
  P.C.cards = [{ value: 2, color: 'red' }];
  engine.setActor('C');
  const orig = Math.random; Math.random = () => 0.99;
  try { engine.useSkill('C', 'secondary', [], { form: 'fire', tile: { x: 5, y: 7 } }); } finally { Math.random = orig; }
  const ask = match.parryAsk;
  assert.ok(ask, 'เปิดหน้าปัด');
  assert.deepEqual(ask.entries.map((e) => e.targetId).sort(), ['A', 'B']);
  match.parryAsk = null; engine.clearPhaseTimer();
});

test('บัฟ 2026-12-08: ดาบเลวิลตีโดน = พุ่มงอกใต้เป้า · เดินบนพุ่มไม่เสียก้าวเฉพาะราชินีดอกไม้ (กลับแบบแรกสุด)', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 7]]);
  P.A.cards = [];
  engine.setActor('C');
  const orig = Math.random; Math.random = () => 0.99;
  try { assert.ok(strikeNow('C', 'A')); } finally { Math.random = orig; }
  assert.equal(special(3, 7), 'bloom', 'พุ่มงอกใต้เป้า');
  assert.equal(require('../../server/element').floraAura(P.A), 'plant', 'เป้าบนพุ่ม = ติดพืช');
  assert.equal(celine.flowerWalk(P.C), false);
  P.C.statuses.celineKing = 3;
  assert.equal(celine.flowerWalk(P.C), true);
  assert.equal(celine.mov, undefined, 'ราชินีไม่ได้เดิน +1 แล้ว');
});

test('คอมโบพืช→น้ำ→ไฟฟ้า (ผู้ใช้ 2026-12-08): เมล็ดในระยะแตกพร้อมกันทุกเม็ด · ดาเมจรวมต่อเป้าต่อการตีไม่เกิน 6 แม้ติดคริ', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 7]]);
  const El = require('../../server/element');
  P.A.cards = []; P.A.hp = 30; P.A.maxHp = 30; P.A.shield = 0;
  const before = () => P.A.hp + (P.A.armor || 0) + (P.A.shield || 0);
  engine.setActor('C');
  P.C.cards = [{ value: 1, color: 'red' }, { value: 2, color: 'red' }];
  const orig = Math.random; Math.random = () => 0.99;
  try { assert.ok(strikeNow('C', 'A')); } finally { Math.random = orig; } // ดาบ 🌿 → พุ่มใต้เป้า
  engine.setActor('C');
  castNow('C', 'water', { x: 3, y: 7 }); // น้ำ + พืช (พุ่ม) = เบ่งบาน
  assert.equal(El.seedsPub().length, 2, 'เบ่งบาน 2 เมล็ด');
  const b = before();
  castNow('C', 'thunder', { x: 3, y: 7 }, 0.05); // ติดคริ
  assert.equal(El.seedsPub().length, 0, 'แตกพร้อมกันทุกเม็ด (ผู้ใช้ 2026-12-09)');
  assert.equal(b - before(), 6, 'เพดาน 6 ต่อการร่าย');
});

test('ไฟลามทุ่ง: ตอนติดไฟ + ทุกครั้งที่ลามมีเอฟเฟกต์ flowerFire ของช่องใหม่ + เสียงไฟลุก (ผู้ใช้ 2026-12-08)', () => {
  const El = require('../../server/element');
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 5, 7]]);
  Flora.lay(engine.boardMap(), [5, 6, 7].map((x) => ({ x, y: 7 })), 'C', 5, { made: true });
  calls.fx = []; calls.sfx = [];
  El.apply(P.A, 'fire', P.C);
  const fires = () => calls.fx.filter((f) => f.event === 'elemField' && f.payload.kind === 'flowerFire');
  assert.deepEqual(fires()[0].payload.tiles, [{ x: 5, y: 7 }], 'ติดไฟใต้เป้า');
  assert.ok(calls.sfx.includes('elem_burning'));
  calls.fx = []; calls.sfx = [];
  engine.ice.onEndTurn();
  assert.deepEqual(fires()[0].payload.tiles, [{ x: 6, y: 7 }], 'ลามไปช่องถัดไป');
  assert.ok(calls.sfx.includes('elem_burning'), 'ไฟลามมีเสียง');
  assert.ok(engine.buildStateFor('C').board.celine.flora.find((f) => f.x === 6 && f.y === 7).fire, 'client เห็นพุ่มติดไฟ');
});

test('ดาบ: ตีแล้วเดินต่อ (canto) ยังกดคทาและร่ายเวทได้ (ผู้ใช้ 2026-12-09 "ตีแล้วกดอะไรไม่ได้นอกจากเดิน")', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 3, 7]]);
  P.A.cards = [];
  engine.setActor('C');
  const orig = timers.startPhaseTimer;
  const fires = [];
  timers.startPhaseTimer = (s, fn) => { fires.push(fn); };
  try {
    assert.ok(engine.attackTarget('C', 'A'));
    for (let i = 0; i < 6 && fires.length && !(match.action && match.action.canto); i++) fires.shift()();
  } finally { timers.startPhaseTimer = orig; engine.clearPhaseTimer(); }
  assert.equal(match.actorId, 'C');
  assert.ok(match.action.canto, 'เข้าโหมดเดินต่อ');
  assert.equal(celine.cantoSkill(P.C, 'basic'), true);
  assert.equal(celine.cantoSkill(P.C, 'ultimate'), false);
  tender('C', 'bloom', [], { tile: { x: 6, y: 8 } });
  assert.equal(special(6, 8), 'bloom', 'คทารังสรรค์ใช้ได้ระหว่างเดินต่อ');
  const sp = P.C.skillPoints;
  castNow('C', 'thunder', { x: 3, y: 7 });
  assert.equal(P.C.skillPoints, sp - 1, 'ร่ายเวทได้ระหว่างเดินต่อ');
  assert.ok(match.action.canto && match.actorId === 'C', 'ยังอยู่ในตาเดินต่อ');
});

test('ทุกสกิลหลบได้ (2026-12-09): ศัตรูหลบคฑาเคลื่อนย้าย = ไม่สลับ · หลบกำแพง = ไม่ถูกผลัก ช่องนั้นไม่มีกำแพง', () => {
  const P = setup([['C', 'celine', 2, 7], ['A', 'dummy', 4, 7], ['B', 'dummy', 12, 8]]);
  engine.setActor('C');
  const orig = engine.skillDodge;
  const rolled = [];
  engine.skillDodge = (a, t) => { rolled.push(t.id); return true; };
  try {
    tender('C', 'swap', ['C', 'A']);
    assert.deepEqual(P.C.pos, { x: 2, y: 7 }, 'ไม่สลับ');
    assert.deepEqual(P.A.pos, { x: 4, y: 7 });
    assert.ok(rolled.includes('A'), 'ศัตรูได้ทอยหลบ');
    tender('C', 'wall', [], { tile: { x: 4, y: 7 }, orient: 'h', dir: 'up' });
    assert.deepEqual(P.A.pos, { x: 4, y: 7 }, 'หลบ = ไม่ถูกผลัก');
    assert.equal(terrain(4, 7), null, 'ช่องที่ยืนไม่มีกำแพง');
    assert.equal(terrain(3, 7), 'icewall');
  } finally { engine.skillDodge = orig; }
});
