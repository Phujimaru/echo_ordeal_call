// พุ่มบนแผนที่ทุกแบบติดพืช (ผู้ใช้ 2026-12-09 — server/flora.js plantUnder/mapBushAt/igniteWild · server/element.js)
//  พุ่มดอกไม้สูง/ป่าทึบ/ฯลฯ: ทุกคนที่ยืนมีคราบพืช 🌿 · เผาไหม้บนพุ่ม = ไฟลามพุ่มที่ติดกันเทิร์นละช่อง (ข้ามกับพุ่มของเซลินได้)
//  ช่องไหม้ 2 จบเทิร์น = พุ่มหาย (พื้นธรรมดา) · ของอื่นทับ = ไฟดับ · ดงหนอนท่อใต้น้ำไม่นับ
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const El = require('../server/element');
const Flora = require('../server/flora');
const Board = require('../server/board');
const action = require('../server/phases/action');

const blank = (id, position, teamId = null) => ({ id, name: id, position, characterId: 'dummy', alive: true, connected: true, cards: [], statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId });
// ภูมิภาค 2: พุ่มดอกไม้สูงแถว y = 4 x 4..9 (ต่อกัน) · (3,5)(4,5) · ช่อง (6,7) ไม่ใช่พุ่ม
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, , , team], i) => { engine.players[id] = blank(id, i + 1, team || null); });
  engine.setGameMode(mode); engine.startMatch(); engine.clearPhaseTimer();
  engine.setJourneyArea(1); engine.setRoundNumber(4); match.shopPos = null;
  action.placeOnBoard(2);
  El.resetFields();
  for (const [id, x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.statuses = {}; p.statusAmt = {}; p.hp = 10; p.armor = 0; p.shield = 0;
  }
  return engine.players;
}
const sp = (x, y) => Board.specialAt(engine.boardMap(), x, y);
const saved = { boardFx: engine.boardFx, sfx: engine.sfx };
test.before(() => { engine.boardFx = () => {}; engine.sfx = () => {}; });
test.after(() => { Object.assign(engine, saved); engine.clearPhaseTimer(); });

test('ยืนบนพุ่มแผนที่ = คราบพืชทุกคน (รวมเพื่อนร่วมทีม) · ลงจากพุ่ม = หาย · น้ำ = เบ่งบาน', () => {
  const P = setup([['A', 4, 4, 't1'], ['B', 5, 4, 't1'], ['C', 6, 7, 't2']], 'team');
  assert.equal(match.board.area, 2);
  assert.equal(sp(4, 4), 'flowers');
  assert.equal(El.floraAura(P.A), 'plant');
  assert.equal(El.floraAura(P.B), 'plant', 'เพื่อนร่วมทีมก็ได้');
  assert.equal(El.floraAura(P.C), null, 'ไม่ได้ยืนพุ่ม');
  assert.equal(El.pub(P.A), 'plant', 'client เห็นคราบ');
  const r = El.apply(P.A, 'water', P.C);
  assert.equal(r && r.key, 'bloom', 'คราบพืชจากพุ่ม + น้ำ = เบ่งบาน');
  P.A.pos = { x: 6, y: 7 };
  assert.equal(El.floraAura(P.A), null);
});

test('พุ่มของเซลินยังเป็นของศัตรูเท่านั้น · ป่าทึบก็นับ · ดงหนอนท่อใต้น้ำไม่นับ', () => {
  const P = setup([['A', 6, 7], ['B', 7, 7]]);
  Flora.lay(engine.boardMap(), [{ x: 6, y: 7 }, { x: 7, y: 7 }], 'A', 5, { made: true });
  assert.equal(El.floraAura(P.A), null, 'เจ้าของพุ่ม');
  assert.equal(El.floraAura(P.B), 'plant', 'ศัตรู');
  const info = Board.TERRAIN_INFO;
  assert.ok(info.forest.bush && !info.forest.noPlant);
  assert.ok(info.fd_nt_tubeworm.noPlant);
});

test('เผาไหม้บนพุ่มแผนที่: ไฟลามเทิร์นละช่อง · คนบนช่องที่ติดใหม่ลุกไหม้ · ไหม้ 2 เทิร์นแล้วพุ่มหาย', () => {
  const P = setup([['A', 2, 7], ['B', 4, 4], ['C', 6, 4], ['D', 8, 4]]);
  El.apply(P.B, 'water', P.A); // B ติดคราบน้ำจริง → ไฟลงเป็นระเหย ไม่ใช่เผาไหม้ — ล้างก่อน
  El.clearAura(P.B);
  const r = El.apply(P.B, 'fire', P.A);
  assert.equal(r && r.key, 'burning', 'คราบพืชจากพุ่ม + ไฟ = เผาไหม้');
  assert.ok(Flora.wildAt(4, 4), 'พุ่มใต้เป้าติดไฟ');
  assert.ok(Flora.publicInfo().some((f) => f.wild && f.fire && f.x === 4 && f.y === 4), 'client เห็นไฟ');
  // จบเทิร์น 1: (5,4) ติด
  require('../server/ice').onEndTurn();
  assert.ok(Flora.wildAt(5, 4), 'ลาม 1 ช่อง');
  assert.ok(!Flora.wildAt(6, 4), 'ไม่ลามเกินเทิร์นละช่อง');
  // จบเทิร์น 2: (4,4) ไหม้ครบ = หาย · (6,4) ติด → C ลุกไหม้
  const burnBefore = P.C.statuses.hburn || 0;
  require('../server/ice').onEndTurn();
  assert.equal(sp(4, 4), null, 'ไหม้หมด = พื้นธรรมดา');
  assert.ok(!Flora.mapBushAt(4, 4));
  assert.ok(Flora.wildAt(6, 4));
  assert.ok((P.C.statuses.hburn || 0) > burnBefore, 'คนบนช่องที่ติดใหม่ลุกไหม้');
  P.B.pos = { x: 4, y: 4 };
  assert.equal(El.floraAura(P.B), null, 'พุ่มหายแล้วไม่มีคราบพืช');
  // เปลี่ยนภูมิภาค = ล้าง
  action.placeOnBoard(2);
  assert.equal(sp(4, 4), 'flowers');
});

test('ไฟลามจากพุ่มเซลินเข้าพุ่มแผนที่ · ของอื่นทับช่องที่ไหม้ = ไฟดับ พุ่มไม่หาย', () => {
  setup([['A', 2, 7], ['B', 12, 12]]);
  // พุ่มเซลินที่ (4,3) ติดกับพุ่มแผนที่ (4,4)
  Flora.lay(engine.boardMap(), [{ x: 4, y: 3 }], 'A', 5, { made: true });
  Object.assign(match.board.flora[Board.key(4, 3)], { fire: true, fireBy: 'A' });
  El.tickFlowerFire();
  assert.ok(Flora.wildAt(4, 4), 'พุ่มเซลิน → พุ่มแผนที่');
  // น้ำแข็งทับ (ไม่ใช่พุ่มแล้ว) → จบเทิร์นไฟดับ
  (match.board.ice ||= {})[Board.key(4, 4)] = { left: 3, owner: 'A' };
  match.board.iceVer = (match.board.iceVer || 0) + 1;
  Flora.tick();
  assert.ok(!Flora.wildAt(4, 4), 'ไฟดับ');
  delete match.board.ice[Board.key(4, 4)];
  match.board.iceVer++;
  assert.equal(sp(4, 4), 'flowers', 'น้ำแข็งหาย พุ่มยังอยู่');
});
