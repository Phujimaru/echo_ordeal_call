// เคียวอิจิโร่ โยซากุระ — อุ้งเท้าปีศาจ (พุ่ง 8 ทิศ 3 ครั้ง) · ไยแมงมุมเหล็ก (ลวดยืดหยุ่นดีดตั้งฉาก · ธาตุบนลวด · คลังธาตุ)
//  · ได้เวลาเลิกงานสักที (รวบลวด) · สายลับแรงค์ S+ (GRID_PLAN §7.49)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const K = require('../../characters/kyoichiro_yozakura.js');
const { CHAR_BY_ID } = require('../../characters.js');
const Board = require('../../server/board');
const match = require('../../server/match');

const realRandom = Math.random;
const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: 'red' }, { value: 1, color: 'blue' }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
// กรอบว่าง w×h (ไม่มีสิ่งกีดขวาง) → มุมบนซ้าย
function clearBox(w, h) {
  const map = engine.boardMap();
  for (let y = 1; y + h < map.rows; y++) {
    for (let x = 1; x + w < map.cols; x++) {
      let ok = true;
      for (let j = 0; j < h && ok; j++) for (let i = 0; i < w && ok; i++) if (map.terrain[Board.key(x + i, y + j)] || (map.special && map.special[Board.key(x + i, y + j)])) ok = false;
      if (ok) return { x, y };
    }
  }
  throw new Error('no clear box');
}
let B0 = null;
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
  engine.setShops([]); match.coinBags = []; // ร้าน/ถุงเหรียญสุ่มที่ไม่บังช่องที่เทสต์ใช้
  if (match.board) { match.board.ice = {}; match.board.iceVer = (match.board.iceVer || 0) + 1; } // น้ำแข็งจากเทสต์ก่อนหน้า
  B0 = { x: 0, y: 0 }; // แผนที่ภูมิภาค 1 (14×14) — แถว 2/5/8/13 โล่งทั้งแถว · คอลัมน์ 6 โล่งทั้งคอลัมน์
  for (const [id, , dx, dy] of list) {
    const p = engine.players[id];
    p.pos = { x: B0.x + dx, y: B0.y + dy }; p.shield = 0; p.statuses = {}; p.statusAmt = {}; p.hp = 10; p.armor = 0; p.skillPoints = 10; p.takeCard = false;
  }
  return engine.players;
}
const at = (dx, dy) => ({ x: B0.x + dx, y: B0.y + dy });
const vit = (p) => (p.hp || 0) + (p.armor || 0);
// ขึงลวดแนวนอนผ่านแถว dy (ช่องกลาง dx)
function wireH(id, dx, dy) {
  engine.setActor(id);
  engine.useSkill(id, 'secondary', [], { tiles: [at(dx, dy), at(dx + 1, dy)], tile: at(dx, dy) });
}

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, skillDodge: engine.skillDodge };
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = () => {};
  engine.skillFlash = () => {};
  engine.sfx = () => {};
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { Math.random = () => 0.99; engine.skillDodge = () => false; });
test.afterEach(() => { Math.random = realRandom; engine.skillDodge = saved.skillDodge; engine.setGameMode('ffa'); engine.setCycleShift(0); engine.setRoundNumber(1); engine.clearPhaseTimer(); });

test('ข้อมูล: ยาก · ค่าพื้นฐาน · ลวดบาดระยะ 2 · ราคา 1/1/2', () => {
  const ch = CHAR_BY_ID.kyoichiro_yozakura;
  assert.equal(ch.difficulty, 'hard');
  assert.deepEqual(ch.range, [1, 2]);
  assert.equal(ch.basic.cost, 1);
  assert.equal(ch.secondary.cost, 1);
  assert.equal(ch.ultimate.cost, 2);
  const P = setup([['K', 'kyoichiro_yozakura', 6, 5]]);
  assert.equal(engine.maxHpOf(P.K), 10);
  assert.equal(engine.maxArmorOf(P.K), 5);
});

test('อุ้งเท้าปีศาจ: 8 ทิศ 2 ช่อง · นับเดินใหม่ · 3 ครั้งแล้วหมด · คูลดาวน์ 2 เทิร์น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 5], ['E', 'dummy', 11, 12]]);
  assert.equal(K.dashTiles(engine, P.K).length, 8);
  engine.setActor('K');
  engine.moveTo('K', 6, 7);
  assert.ok(engine.action.moved);
  engine.useSkill('K', 'basic', [], { tile: { x: 8, y: 9 } });
  assert.deepEqual(P.K.pos, { x: 8, y: 9 }, 'ทแยง 2 ช่อง');
  assert.equal(engine.action.moved, false, 'นับเดินใหม่');
  assert.equal(engine.action.locked, false, 'ยังเดินได้');
  assert.equal(P.K.skillPoints, 9);
  engine.useSkill('K', 'basic', [], { tile: { x: 6, y: 9 } });
  engine.useSkill('K', 'basic', [], { tile: { x: 6, y: 7 } });
  assert.deepEqual(P.K.pos, { x: 6, y: 7 });
  engine.useSkill('K', 'basic', [], { tile: { x: 8, y: 7 } });
  assert.deepEqual(P.K.pos, { x: 6, y: 7 }, 'ครั้งที่ 4 ไม่ได้');
  assert.ok(!P.K.skillUsedRound, 'ไม่กินโควตา');
  engine.setRoundNumber(3);
  engine.setActor('K');
  engine.useSkill('K', 'basic', [], { tile: { x: 8, y: 7 } });
  assert.deepEqual(P.K.pos, { x: 6, y: 7 }, 'ยังติดคูลดาวน์');
  engine.setRoundNumber(4);
  engine.setActor('K');
  engine.useSkill('K', 'basic', [], { tile: { x: 8, y: 7 } });
  assert.deepEqual(P.K.pos, { x: 8, y: 7 }, 'ครบ 2 เทิร์นพุ่งได้อีก');
});

test('ไยแมงมุมเหล็ก: ลวดยาวถึงขอบ/สิ่งกีดขวาง · ผ่านคน · 3 ครั้งต่อเทิร์น · สูงสุด 6 เส้น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['E', 'dummy', 3, 5]]);
  wireH('K', 6, 5);
  const w = P.K.kyo.wires[0];
  assert.ok(w, 'วางแล้ว');
  assert.equal(w.tiles.length, 14, 'แถว 5 โล่งทั้งแถว = ยาวถึงขอบสองฝั่ง');
  assert.ok(w.tiles.some((t) => t.x === 3 && t.y === 5), 'ผ่านช่องที่มีคน');
  engine.useSkill('K', 'secondary', [], { tiles: [{ x: 6, y: 4 }, { x: 7, y: 3 }], tile: { x: 6, y: 4 } }); // ทแยง
  const d = P.K.kyo.wires[1];
  assert.ok(d && d.tiles.length < 14, 'ทแยงหยุดที่หิน');
  wireH('K', 6, 8);
  assert.equal(P.K.kyo.wires.length, 3, 'เส้นที่ 3 ในเทิร์นเดียววางได้');
  wireH('K', 6, 2);
  assert.equal(P.K.kyo.wires.length, 3, '3 ครั้งต่อเทิร์น (ผู้ใช้ 2026-12-09 — เดิม 2) · ครั้งที่ 4 วางไม่ได้');
  assert.ok(!P.K.skillUsedRound, 'ไม่กินโควตา');
  const aims = [[7, 6], [8, 6], [8, 4], [5, 7], [4, 6]];
  aims.forEach(([ax, ay], i) => { engine.setRoundNumber(2 + i); engine.setActor('K'); engine.useSkill('K', 'secondary', [], { tiles: [{ x: 6, y: 5 }, { x: ax, y: ay }], tile: { x: 6, y: 5 } }); });
  assert.equal(P.K.kyo.wires.length, 6, 'สูงสุด 6');
  assert.ok(!P.K.kyo.wires.includes(w), 'เส้นเก่าสุดหาย');
});

test('ไยแมงมุมเหล็ก: ขึงแล้วเดินต่อได้ระยะที่เหลือ (ผู้ใช้ 2026-12-09)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['E', 'dummy', 11, 12]]);
  engine.setActor('K');
  engine.moveTo('K', 6, 6); // เดิน 2 ช่องก่อน
  engine.useSkill('K', 'secondary', [], { tiles: [at(6, 8), at(7, 8)], tile: at(6, 8) }); // ไม่ setActor ใหม่ = ตาเดิมต่อ
  assert.equal(P.K.kyo.wires.length, 1);
  assert.ok(!engine.action.locked, 'ไม่ล็อกการเดิน');
  engine.moveTo('K', 6, 1); // ไกลกว่าระยะที่เหลือ (ต้องใช้ 5 จากช่องเริ่ม · ระยะ 4) = เดินไม่ได้
  assert.notDeepEqual(P.K.pos, { x: 6, y: 1 }, 'ระยะที่เหลือไม่ได้เต็มใหม่');
  engine.moveTo('K', 6, 4);
  assert.deepEqual(P.K.pos, { x: 6, y: 4 }, 'เดินต่ออีก 2 ช่องที่เหลือ');
});

test('ลวดดีด: ศัตรูฝ่าลวด → จบตาดีดตั้งฉากกลับ ไกลเท่าที่ฝ่า · ดาเมจ 1 · สายลับแรงค์ S+', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  P.K.hp = 8; P.K.skillPoints = 3; P.K.kyo.dash = [0, 9, 9];
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  engine.finishActor();
  engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, { x: 6, y: 3 }, 'ฝ่าลึก 2 → ดีดกลับไปอีกฝั่ง 2');
  assert.equal(vit(P.E), 9, 'ดาเมจดีด 1');
  assert.equal(P.K.hp, 9, 'ฟื้นพลังชีวิต 1');
  assert.equal(P.K.skillPoints, 4, 'แต้มสกิล +1');
  assert.equal(P.K.kyo.dash.filter((r) => r <= engine.roundNumber).length, 2, 'อุ้งเท้าปีศาจคืน 1 ครั้ง');
});

test('ลวดยืดตามหมาก: คนที่กำลังเดินฝ่าลวด → board.kyo.stretch บอกลวด + ฝั่งเริ่ม + ช่องที่จะกระเด็น (ตรงกับดีดจริง) · ผู้ชมที่มองไม่เห็นไม่ได้ข้อมูล', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  engine.setActor('E');
  const view = require('../../server/view');
  assert.equal(view.buildStateFor('K').board.kyo.stretch, null, 'ยังไม่ฝ่า = ไม่มีลวดยืด');
  engine.moveTo('E', 6, 7);
  const sx = view.buildStateFor('K').board.kyo.stretch;
  assert.equal(sx.id, 'E');
  assert.equal(sx.wires.length, 1);
  assert.equal(sx.wires[0].owner, 'K');
  assert.equal(sx.wires[0].side, -1, 'ฝั่งเริ่ม (บนเส้น y=5.5) = ลบ');
  assert.deepEqual(sx.land, { x: 6, y: 3 });
  // ล่องหน: ผู้ชมที่มองไม่เห็น E ไม่ได้ลวดยืด (ไม่งั้นลวดงอบอกตำแหน่ง)
  const Vis = require('../../server/visibility');
  const old = Vis.hiddenFrom;
  try {
    Vis.hiddenFrom = (viewer, t) => !!viewer && !!t && viewer.id === 'K' && t.id === 'E';
    assert.equal(view.buildStateFor('K').board.kyo.stretch, null);
  } finally { Vis.hiddenFrom = old; }
  engine.finishActor();
  engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, sx.land, 'ช่องในพรีวิว = ช่องที่ถูกดีดไปจริง');
});

test('ลวดล้อม: กระเด็นชนลวดเส้นอื่น = เด้งกลับ (แรงไม่ลด) จนระยะหมด · เด้งละ 1 · ลวดไม่สึก · พรีวิวตรงกับจริง (ผู้ใช้ 2026-12-09)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 6]]);
  const top = (wireH('K', 6, 5), P.K.kyo.wires[0]);
  const bot = (wireH('K', 6, 8), P.K.kyo.wires[1]);
  engine.setActor('E');
  P.E.kyoFrom = { x: 6, y: 6, round: engine.roundNumber }; // เริ่มตาในกรง
  P.E.pos = { x: 6, y: 12 }; // ฝ่าเส้นล่างลึก 4 → ระยะดีด 8
  const sx = require('../../server/view').buildStateFor('K').board.kyo.stretch;
  assert.equal(sx.bounces, 1, 'พรีวิวบอกจำนวนเด้ง');
  assert.deepEqual(sx.land, { x: 6, y: 6 });
  assert.ok(sx.legs.length >= 3, 'จุดหักเลี้ยว: เริ่ม → เด้ง → จบ');
  engine.finishActor(); engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, { x: 6, y: 6 }, 'ข้ามเส้นล่าง (ลวดที่ดีด) → ชนเส้นบนเด้งลง → หยุดในกรง');
  assert.equal(vit(P.E), 8, 'ดีด 1 + เด้ง 1');
  assert.equal(top.hits | 0, 0, 'ลวดไม่สึก');
  assert.equal(bot.hits | 0, 0);
  assert.equal(P.K.kyo.wires.length, 2);
});

test('ลวดล้อม: เด้งชนลวดธาตุ = ดาเมจเด้งเป็นธาตุของเส้นนั้น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 4, 7], ['E', 'dummy', 6, 6]]);
  wireH('K', 6, 5);
  wireH('K', 6, 8);
  P.K.kyo.wires[0].el = 'fire';
  engine.setActor('E');
  P.E.kyoFrom = { x: 6, y: 6, round: engine.roundNumber };
  P.E.pos = { x: 6, y: 12 };
  engine.finishActor(); engine.clearPhaseTimer();
  assert.ok(P.E.statuses.elFire > 0, 'เด้งชนลวดไฟ = ติดคราบไฟ');
});

test('ลวดดีด: หลบ = ลวดดีดกลับเฉยๆ ไม่พาใคร · ไม่ได้สายลับ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  engine.skillDodge = () => true;
  const sp = P.K.skillPoints;
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  engine.finishActor();
  engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, { x: 6, y: 7 });
  assert.equal(vit(P.E), 10);
  assert.equal(P.K.skillPoints, sp);
});

test('ลวดดีด: ชนคนระหว่างทาง = คนละ 1 · หยุดหน้า', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4], ['F', 'dummy', 6, 3]]);
  wireH('K', 3, 5);
  engine.setActor('E');
  engine.moveTo('E', 6, 8);
  engine.finishActor();
  engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, { x: 6, y: 4 }, 'หยุดหน้าคนที่ชน');
  assert.equal(vit(P.E), 8, 'ดีด 1 + ชน 1');
  assert.equal(vit(P.F), 9, 'คนที่ถูกชน 1');
});

test('ลวดดีด: ชนกันโดยทั้งคู่ติดคราบธาตุ = ปฏิกิริยา (ไฟ+น้ำ = ระเหย) · คราบทั้งคู่ถูกใช้', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4], ['F', 'dummy', 6, 3]]);
  wireH('K', 3, 5);
  P.K.kyo.wires[0].el = 'fire'; // ดีดด้วยลวดไฟ → คนที่กระเด็นติดคราบไฟ
  P.F.statuses.elWater = 2;
  engine.setActor('E');
  engine.moveTo('E', 6, 8);
  engine.finishActor();
  engine.clearPhaseTimer();
  assert.deepEqual(P.E.pos, { x: 6, y: 4 });
  assert.ok(vit(P.E) < 8, `คนที่กระเด็นโดนปฏิกิริยาเพิ่ม (${vit(P.E)})`);
  assert.ok(vit(P.F) < 9, `คนที่ถูกชนโดนปฏิกิริยาเพิ่ม (${vit(P.F)})`);
  assert.ok(!(P.F.statuses.elWater > 0), 'คราบน้ำถูกใช้');
  assert.ok(!(P.E.statuses.elFire > 0), 'คราบไฟถูกใช้');
});

test('ลวดดีด: ดีดเพื่อน/ตัวเองไปชน = เสียหายเฉพาะฝ่ายตรงข้าม', () => {
  const hook = require('../../characters/index').kyoichiro_yozakura;
  // ตัวเองถูกดีดไม่เสียหาย: ดูเทสต์โหมด · ที่นี่ = เพื่อนร่วมทีมกระเด็นชนศัตรู
  const Q = setup([['K', 'kyoichiro_yozakura', 1, 7], ['A', 'dummy', 6, 4], ['F', 'dummy', 6, 3]]);
  engine.setGameMode('duo');
  Q.K.teamId = 1; Q.A.teamId = 1; Q.F.teamId = 2;
  wireH('K', 3, 5);
  assert.ok(hook.charAction(engine, Q.K, 'kyo:mode'));
  engine.setActor('A');
  engine.moveTo('A', 6, 8);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.deepEqual(Q.A.pos, { x: 6, y: 4 }, 'เพื่อนกระเด็นหยุดหน้าศัตรู');
  assert.equal(vit(Q.A), 10, 'เพื่อนไม่เสียหาย');
  assert.equal(vit(Q.F), 9, 'ศัตรูที่ถูกชนโดน 1');
});

test('โหมด: ดักศัตรู = ตัวเองเดินผ่าน · ดีดทุกคน = ตัวเองถูกดีด ไม่เสียหาย', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 4], ['E', 'dummy', 11, 12]]);
  wireH('K', 3, 5);
  engine.setActor('K');
  engine.moveTo('K', 6, 7);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.deepEqual(P.K.pos, { x: 6, y: 7 }, 'ดักศัตรู = ไม่ดีดตัวเอง');
  const hook = require('../../characters/index').kyoichiro_yozakura;
  engine.setRoundNumber(2);
  engine.setActor('K');
  assert.ok(hook.charAction(engine, P.K, 'kyo:mode'));
  assert.equal(P.K.kyo.mode, 'all');
  engine.moveTo('K', 6, 4);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.deepEqual(P.K.pos, { x: 6, y: 6 }, 'ดีดกลับฝั่งเดิม');
  assert.equal(vit(P.K), 10);
});

test('ธาตุ: สกิลน้ำบนลวด = ลวดน้ำ + คลัง · ไฟโดนลวดน้ำ = ระเหยใส่ศัตรูบนเส้น · ลวดกลับไม่มีธาตุ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 9, 5]]);
  wireH('K', 3, 5);
  const w = P.K.kyo.wires[0];
  K.tilesTakeElement(engine, [{ x: 2, y: 5 }], 'water', null);
  assert.equal(w.el, 'water');
  assert.deepEqual(P.K.kyo.bank, ['water']);
  K.tilesTakeElement(engine, [{ x: 3, y: 5 }], 'fire', null);
  assert.equal(w.el, null);
  assert.equal(vit(P.E), 7, 'ระเหย +3');
});

test('ธาตุ: ฝ่าลวด = ลวดดูดคราบ (คนนั้นหายคราบ) · ลวดมีธาตุใส่ธาตุตอนดีด', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  const w = P.K.kyo.wires[0];
  P.E.statuses.elIce = 2;
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.equal(w.el, 'ice', 'ลวดได้คราบน้ำแข็ง');
  assert.ok(!(P.E.statuses.elIce > 0), 'คนหายคราบ (ลวดที่เพิ่งดูดไม่ใส่คืน)');
  assert.deepEqual(P.K.kyo.bank, ['ice']);
  engine.setRoundNumber(2);
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.ok((P.E.statuses.elIce || 0) > 0, 'ติดคราบน้ำแข็งจากลวด');
});

test('ปฏิกิริยาลามผ่านจุดไขว้เฉพาะเส้นที่มีธาตุ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 5, 8], ['E', 'dummy', 6, 10], ['F', 'dummy', 10, 5]]);
  engine.setActor('K');
  engine.useSkill('K', 'secondary', [], { tiles: [{ x: 6, y: 5 }, { x: 7, y: 5 }], tile: { x: 6, y: 5 } });
  engine.useSkill('K', 'secondary', [], { tiles: [{ x: 6, y: 5 }, { x: 6, y: 6 }], tile: { x: 6, y: 5 } });
  const [h, v] = P.K.kyo.wires;
  h.el = 'water'; v.el = 'water';
  K.tilesTakeElement(engine, [{ x: 1, y: 5 }], 'bolt', null);
  assert.equal(h.el, null);
  assert.equal(v.el, null);
  assert.ok(vit(P.F) < 10, 'คนบนเส้นแนวนอนโดน');
  assert.ok(vit(P.E) < 10, 'ลามไปเส้นแนวตั้ง');
});

test('ได้เวลาเลิกงานสักที: กวาดศัตรูระหว่างเส้นกับตัว → ลากมาข้างตัว · ดาเมจเส้นละ 1 · ลวดหายหมด', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'setImmediate', 'Date'] });
  try {
    const P = setup([['K', 'kyoichiro_yozakura', 6, 11], ['E', 'dummy', 6, 9], ['F', 'dummy', 6, 1]]);
    wireH('K', 6, 7);
    wireH('K', 6, 8);
    assert.equal(K.sweepPlan(engine, P.K).get('E').length, 2);
    assert.ok(!K.sweepPlan(engine, P.K).has('F'), 'อยู่อีกฝั่ง = ไม่โดน');
    engine.useSkill('K', 'ultimate', [], { tile: at(6, 11) }); // จุดรวบ = ช่องตัวเอง
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100);
    assert.equal(P.K.kyo.wires.length, 0);
    assert.ok(Board.dist(P.E.pos, P.K.pos) <= 2, 'ถูกลากมาข้างตัว');
    assert.equal(vit(P.E), 8, 'เส้นละ 1');
    assert.equal(vit(P.F), 10);
  } finally { t.mock.timers.reset(); }
});

test('ได้เวลาเลิกงานสักที: เลือกจุดรวบเอง (ระยะ 4) → กวาดคนระหว่างเส้นกับจุดนั้น ลากไปกองที่จุดรวบ ไม่ใช่ตัวเรา', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'setImmediate', 'Date'] });
  try {
    const P = setup([['K', 'kyoichiro_yozakura', 5, 9], ['E', 'dummy', 7, 6], ['F', 'dummy', 8, 9]]);
    wireH('K', 6, 7);
    wireH('K', 6, 8);
    const C = at(5, 5);
    assert.equal(K.sweepPlan(engine, P.K, C).get('E').length, 2, 'E อยู่ระหว่างลวดกับจุดรวบ');
    assert.ok(!K.sweepPlan(engine, P.K, C).has('F'), 'F อยู่ฝั่งตรงข้ามจุดรวบ = ไม่โดน');
    assert.ok(K.sweepPlan(engine, P.K).has('F'), 'ถ้ารวบเข้าตัว F จะโดน (ยืนยันว่าจุดรวบเปลี่ยนผล)');
    engine.setActor('K');
    assert.equal(engine.useSkill('K', 'ultimate', [], { tile: at(5, 0) }), undefined); // นอกระยะ 4 = ใช้ไม่ได้
    assert.equal(P.K.kyo.wires.length, 2, 'นอกระยะ = ลวดยังอยู่');
    engine.useSkill('K', 'ultimate', [], { tile: C });
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100);
    assert.equal(P.K.kyo.wires.length, 0);
    assert.deepEqual(P.E.pos, C, 'ถูกลากไปกองที่จุดรวบ');
    assert.deepEqual(P.K.pos, at(5, 9), 'ตัวเราไม่ขยับ');
    assert.equal(vit(P.E), 8);
    assert.equal(vit(P.F), 10);
  } finally { t.mock.timers.reset(); }
});

test('ท่าไม้ตายแบบหมัดลวด: รวบลวดเข้ามือแล้วต่อย 5×3 · ศัตรูเท่านั้น · ลวดละ 1 ตามลำดับพร้อมธาตุ (ต่างธาตุ = ปฏิกิริยา) · ลวดหายหมด', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'setImmediate', 'Date'] });
  try {
    const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['A', 'dummy', 6, 4], ['E', 'dummy', 5, 5], ['G', 'dummy', 11, 12]]);
    engine.setGameMode('duo');
    P.K.teamId = 1; P.A.teamId = 1; P.E.teamId = 2; P.G.teamId = 2;
    wireH('K', 6, 9);
    wireH('K', 6, 10);
    P.K.kyo.wires[0].el = 'fire'; P.K.kyo.wires[1].el = 'water';
    engine.setRoundNumber(2); engine.setActor('K');
    wireH('K', 6, 11); // เส้นที่ 3 ไม่มีธาตุ
    assert.equal(P.K.kyo.wires.length, 3);
    const pub = K.skillPub(P.K, 'ultimate');
    assert.deepEqual(pub.choices.map((c) => c.key), ['gather', 'fist']);
    assert.ok(pub.choices.every((c) => c.desc), 'ทุกตัวเลือกมีคำอธิบาย');
    engine.useSkill('K', 'ultimate', [], { form: 'fist', dir: 'up' });
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100);
    assert.equal(P.K.kyo.wires.length, 0, 'ลวดหายหมด');
    assert.equal(vit(P.A), 10, 'เพื่อนในพื้นที่ไม่โดน');
    assert.equal(vit(P.G), 10, 'ศัตรูนอกพื้นที่ไม่โดน');
    assert.ok(vit(P.E) < 7, `ศัตรูโดน 3 ครั้ง + ปฏิกิริยาไฟ→น้ำ (${vit(P.E)})`);
    assert.deepEqual(P.K.pos, at(6, 8), 'ตัวเราไม่ขยับ');
  } finally { t.mock.timers.reset(); }
});

test('หมัดลวด: ลวดไม่มีธาตุ = ดาเมจเท่าจำนวนเส้นพอดี · ไม่มีลวด = ใช้ไม่ได้', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'setImmediate', 'Date'] });
  try {
    const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['E', 'dummy', 6, 6]]);
    engine.setActor('K');
    engine.useSkill('K', 'ultimate', [], { form: 'fist', dir: 'up' });
    assert.equal(P.K.skillPoints, 10, 'ไม่มีลวด = ไม่เสียแต้ม');
    wireH('K', 6, 9);
    wireH('K', 6, 10);
    engine.setActor('K');
    engine.useSkill('K', 'ultimate', [], { form: 'fist', dir: 'up' });
    for (let i = 0; i < 80; i++) t.mock.timers.tick(100);
    assert.equal(vit(P.E), 8, 'ลวด 2 เส้น = 2');
  } finally { t.mock.timers.reset(); }
});

test('คลังธาตุ: ใส่ธาตุจากคลังให้ลวดในระยะเดิน (ปุ่ม HUD)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 3], ['E', 'dummy', 9, 5]]);
  wireH('K', 6, 5);
  const w = P.K.kyo.wires[0];
  P.K.kyo.bank = ['water', 'fire'];
  const hook = require('../../characters/index').kyoichiro_yozakura;
  const bank = hook.hudActions(engine, P.K).filter((a) => a.key.startsWith('kyo:bank:'));
  assert.equal(bank.length, 2);
  assert.ok(bank[0].tiles.length > 0);
  engine.setActor('K');
  assert.ok(hook.charAction(engine, P.K, 'kyo:bank:0', { tile: { x: 7, y: 5 } }));
  assert.equal(w.el, 'water');
  assert.deepEqual(P.K.kyo.bank, ['fire']);
  assert.ok(hook.charAction(engine, P.K, 'kyo:bank:0', { tile: { x: 7, y: 5 } }));
  assert.equal(w.el, null, 'ไฟโดนลวดน้ำ = ระเหย');
  assert.equal(vit(P.E), 7);
});

test('ตีลวด 2 ครั้ง = ขาด · ตีลวดได้เฉพาะศัตรูของเจ้าของ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 6]]);
  wireH('K', 3, 5);
  const w = P.K.kyo.wires[0];
  const id = `kyoWire:K:${w.id}:6,5`;
  engine.setActor('K');
  assert.ok(!engine.attackTarget('K', id), 'เจ้าของตีลวดตัวเองไม่ได้');
  engine.setActor('E');
  assert.ok(engine.attackTarget('E', id));
  engine.clearPhaseTimer();
  assert.equal(w.hits, 1);
  engine.setActor('E');
  engine.attackTarget('E', id);
  engine.clearPhaseTimer();
  assert.equal(P.K.kyo.wires.length, 0, 'ขาด');
});

// ผู้ใช้ 2026-12-09 "เช็คว่าลวดพังได้จริงจากหลายกรณี นับเป็นครั้ง ต้อง 2 ครั้ง" — ผ่านทางจริงของเกม (ตีปกติ · สกิลโจมตีพื้นที่ · Ice Spike ไถลชน) ผสมกัน
function wireCase(t, label, first, second) {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 6], ['M', 'muimi', 9, 8], ['I', 'ice_spike', 3, 8]]);
  wireH('K', 3, 5);
  const w = P.K.kyo.wires[0];
  const hit = { attack: () => { engine.setActor('E'); assert.ok(engine.attackTarget('E', `kyoWire:K:${w.id}:6,5`)); engine.clearPhaseTimer(); },
    skill: () => { engine.setActor('M'); P.M.skillUsedRound = undefined; P.M.skillPoints = 10; engine.useSkill('M', 'ultimate', [], { dir: 'up' }); engine.clearPhaseTimer(); },
    slide: () => { for (const y of [7, 6, 5, 4]) engine.ice.layIce(3, y, 'I'); P.I.pos = { x: 3, y: 7 };
      engine.ice.forcedSlides([{ id: 'I', from: { x: 3, y: 8 }, to: { x: 3, y: 7 }, dir: { x: 0, y: -1 } }], P.I); engine.clearPhaseTimer(); } };
  hit[first]();
  assert.equal(P.K.kyo.wires.length, 1, `${label}: ครั้งแรกยังไม่ขาด`);
  assert.equal(w.hits, 1, `${label}: นับ 1 ครั้ง`);
  hit[second]();
  assert.equal(P.K.kyo.wires.length, 0, `${label}: ครั้งที่ 2 = ขาด`);
}
test('ลวดขาดเมื่อโดน 2 ครั้งจากทางไหนก็ได้: ตีปกติ · สกิลโจมตีพื้นที่ · Ice Spike ไถลชน', (t) => {
  for (const [a, b] of [['attack', 'skill'], ['skill', 'slide'], ['slide', 'attack'], ['slide', 'slide']]) {
    wireCase(t, `${a}+${b}`, a, b);
    engine.setRoundNumber(1); engine.setGameMode('ffa');
  }
});

test('ลบสกิลติดตัว: ดีดศัตรูไม่ฟื้น · ปุ่มคลังใช้ไม่ได้', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  P.K.statuses.noPassive = 2; P.K.hp = 8; P.K.skillPoints = 3;
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.equal(P.K.hp, 8);
  assert.equal(P.K.skillPoints, 3);
  P.K.kyo.bank = ['fire'];
  const hook = require('../../characters/index').kyoichiro_yozakura;
  engine.setActor('K');
  assert.equal(hook.charAction(engine, P.K, 'kyo:bank:0', { tile: { x: 1, y: 5 } }), false);
});

test('ลวดหมดอายุ 5 เทิร์น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 11, 12]]);
  wireH('K', 3, 5);
  const hook = require('../../characters/index').kyoichiro_yozakura;
  for (let i = 0; i < 4; i++) hook.onEndTurn(engine);
  assert.equal(P.K.kyo.wires.length, 1);
  hook.onEndTurn(engine);
  assert.equal(P.K.kyo.wires.length, 0);
});

test('Ice Spike ไถลผ่านลวด = ฟันลวด 1 ครั้ง + ลวดติดน้ำแข็ง · คนที่ไถลแบบไม่ใช่การโจมตีไม่นับ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['I', 'ice_spike', 3, 4], ['D', 'dummy', 9, 4]]);
  wireH('K', 3, 5);
  const w = P.K.kyo.wires[0];
  const hook = require('../../characters/index').kyoichiro_yozakura;
  hook.onUnitSlid(engine, P.D, [{ x: 4, y: 5 }]);
  assert.equal(w.hits | 0, 0, 'ดัมมี่ไถลไม่ใช่การโจมตี');
  hook.onUnitSlid(engine, P.I, [{ x: 3, y: 5 }, { x: 3, y: 6 }]);
  assert.equal(w.hits, 1, 'Ice Spike ฟันลวด');
  assert.equal(w.el, 'ice', 'ลวดติดน้ำแข็ง');
});

test('Ice Spike: อุ้งเท้าปีศาจพุ่งลงน้ำแข็ง = ไถลต่อตามทิศ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 2, 5], ['E', 'dummy', 11, 12]]);
  for (const x of [4, 5, 6]) engine.ice.layIce(x, 5, 'E'); // ไถลต่อเมื่อช่องถัดไปเป็นน้ำแข็ง
  engine.setActor('K');
  engine.useSkill('K', 'basic', [], { tile: { x: 4, y: 5 } });
  assert.ok(P.K.pos.x === 6 && P.K.pos.y === 5, `ไถลต่อไปทางขวาจนสุดน้ำแข็ง (อยู่ที่ ${P.K.pos.x},${P.K.pos.y})`);
});

test('Ice Spike: ลวดดีดกระเด็นลงน้ำแข็ง = ไถลต่อ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 7], ['E', 'dummy', 6, 4]]);
  wireH('K', 3, 5);
  for (const y of [3, 2, 1]) engine.ice.layIce(6, y, 'K');
  engine.setActor('E');
  engine.moveTo('E', 6, 7);
  const sx = require('../../server/view').buildStateFor('K').board.kyo.stretch;
  assert.deepEqual(sx.land, { x: 6, y: 1 }, 'พรีวิวช่องกระเด็นนับไถลบนน้ำแข็งด้วย');
  assert.equal(sx.slid, true);
  engine.finishActor(); engine.clearPhaseTimer();
  assert.ok(P.E.pos.x === 6 && P.E.pos.y === 1, `กระเด็นลงน้ำแข็ง (6,3) แล้วไถลขึ้นต่อ (อยู่ที่ ${P.E.pos.x},${P.E.pos.y})`);
});
