// ธาตุพืช 🌿 — ปฏิกิริยาแบบ Genshin (ผู้ใช้ 2026-12-08 · server/element.js · GRID_PLAN §8.7.2)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const El = require('../server/element');
const Flora = require('../server/flora');
const Board = require('../server/board');

const blank = (id, position, teamId = null) => ({ id, name: id, position, characterId: 'dummy', alive: true, connected: true, cards: [], statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId });
// แถว y = 7..8 ของภูมิภาค I โล่ง
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, , , team], i) => { engine.players[id] = blank(id, i + 1, team || null); });
  engine.setGameMode(mode); engine.startMatch(); engine.clearPhaseTimer();
  engine.setJourneyArea(1); engine.setRoundNumber(4); match.shopPos = null;
  El.resetFields();
  for (const [id, x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.statuses = {}; p.statusAmt = {}; p.hp = 10; p.armor = 0; p.shield = 0;
  }
  return engine.players;
}
const saved = { boardFx: engine.boardFx, sfx: engine.sfx };
const fx = [];
test.before(() => { engine.boardFx = (e, p) => fx.push({ e, p }); engine.sfx = () => {}; });
test.after(() => { Object.assign(engine, saved); engine.clearPhaseTimer(); });
test.beforeEach(() => { fx.length = 0; });

test('คราบพืช: ติดได้ · ลมพัดไม่ได้ · หินตกผลึกไม่ได้ · น้ำแข็ง/พิษ/แสง/มืด = ไม่มีปฏิกิริยา (แทนคราบ)', () => {
  const P = setup([['A', 2, 7], ['B', 3, 7], ['C', 4, 7]]);
  assert.equal(El.apply(P.B, 'plant', P.A), null);
  assert.equal(El.auraOf(P.B), 'plant');
  assert.equal(El.apply(P.B, 'wind', P.A), null, 'ลมไม่พัดพืช');
  assert.equal(El.auraOf(P.B), 'plant');
  assert.equal(El.auraOf(P.C), null, 'ไม่กระจายไปคนข้างๆ');
  assert.equal(El.apply(P.B, 'rock', P.A), null, 'หินไม่ตกผลึกกับพืช');
  assert.equal(El.auraOf(P.B), 'plant');
  for (const el of ['ice', 'poison', 'light', 'dark']) {
    El.clearAura(P.B); El.apply(P.B, 'plant', P.A);
    assert.equal(El.apply(P.B, el, P.A), null, `${el} ไม่มีปฏิกิริยา`);
    assert.equal(El.auraOf(P.B), el);
  }
});

test('เบ่งบาน 🌿💧: เกิดเมล็ด (ไม่มีดาเมจทันที) → ต้นเทิร์นที่ +3 แตก เสียหาย 2 ทุกคนรอบตัว 1 ช่อง · คนสร้าง/ทีมเดียวกันครึ่งเดียว ปัดลง', () => {
  const P = setup([['A', 3, 7], ['B', 4, 7], ['C', 5, 8], ['F', 9, 7]]);
  El.apply(P.B, 'plant', P.A);
  const r = El.apply(P.B, 'water', P.A);
  assert.equal(r.key, 'bloom');
  assert.equal(P.B.hp, 10, 'ไม่มีดาเมจทันที');
  const seeds = El.seedsPub();
  assert.equal(seeds.length, 2, 'เบ่งบาน 1 ครั้ง = 2 เมล็ด');
  for (const sd of seeds) {
    assert.equal(sd.turns, 3);
    assert.equal(Math.max(Math.abs(sd.x - 4), Math.abs(sd.y - 7)), 1, 'ข้างตัวเป้า (ไม่ทับช่องเป้า)');
    assert.ok(!(sd.x === 3 && sd.y === 7), 'ช่องว่างก่อน — ไม่ทับคนสร้างที่ยืนติด');
  }
  El.resetFields(); El.addSeed(P.B, P.A); // ตรวจดาเมจด้วยเมล็ดเดียว
  El.tickFields(); El.tickFields();
  assert.equal(P.B.hp, 10, 'ยังไม่แตก (+1 · +2)');
  El.tickFields();
  assert.equal(El.seedsPub().length, 0);
  assert.equal(P.B.hp, 8, 'เป้า');
  assert.equal(P.A.hp, 9, 'คนสร้างยืนติด = ครึ่งเดียว (2 → 1)');
  assert.equal(P.C.hp, 8, 'ทแยงติดกันโดน');
  assert.equal(P.F.hp, 10, 'ไกลไม่โดน');
});

test('เมล็ดเกิน 5 = เมล็ดเก่าสุดแตกทันที', () => {
  const P = setup([['A', 0, 7], ['B', 6, 7]]);
  for (let i = 0; i < 6; i++) {
    P.B.pos = { x: 2 + i * 2 > 13 ? 13 : 2 + i * 2, y: i % 2 ? 8 : 7 };
    El.addSeed(P.B, P.A);
  }
  assert.equal(El.seedsPub().length, 5);
  assert.ok(fx.some((f) => f.e === 'elemSeed' && f.p.kind === 'burst'), 'เมล็ดแรกแตก');
});

test('เบ่งบานเพลิง: ไฟลงคนห่างเมล็ด ≤ 2 = ระเบิดทันที 2 รัศมี 2 (ผู้จุด/ทีมเดียวกันครึ่งเดียว)', () => {
  const P = setup([['A', 2, 7], ['B', 5, 7], ['C', 7, 8], ['D', 9, 7]]);
  El.addSeed(P.B, P.A); // เมล็ดเดียว (ตรวจตัวเลข)
  El.apply(P.B, 'fire', P.A);
  assert.equal(El.seedsPub().length, 0);
  assert.equal(P.B.hp, 8, 'เสียหาย 2 (ลดจาก 3 — ผู้ใช้ 2026-12-10)');
  assert.equal(P.C.hp, 8, 'ห่าง 2 ช่องโดน');
  assert.equal(P.D.hp, 10, 'ห่าง 4 ไม่โดน');
  assert.equal(P.A.hp, 10, 'ห่าง 3 ไม่โดน');
  // ผู้จุดยืนในรัศมี = ครึ่งเดียว ปัดลง 2 → 1
  El.clearAura(P.B); El.addSeed(P.B, P.A);
  P.A.pos = { x: 4, y: 7 }; P.A.hp = 10;
  El.apply(P.B, 'fire', P.A);
  assert.equal(P.A.hp, 9, 'ผู้จุด 2 → 1');
});

test('เบ่งบานสะพรั่ง: สายฟ้าลงคนข้างเมล็ด = พุ่งใส่ศัตรูของผู้จุดที่ใกล้สุดในระยะ 5 เสียหาย 2 · ไม่โดนพวกเดียวกัน', () => {
  const P = setup([['A', 2, 7, 'X'], ['M', 6, 8, 'X'], ['B', 5, 7, 'Y'], ['C', 9, 7, 'Y']], 'duo');
  El.addSeed(P.B, P.A); // เมล็ดเดียว (ตรวจตัวเลข)
  El.apply(P.B, 'bolt', P.A);
  assert.equal(El.seedsPub().length, 0);
  assert.equal(P.M.hp, 10, 'เพื่อนผู้จุดไม่โดน');
  assert.equal(P.B.hp, 8, 'ศัตรูใกล้สุด (เป้าเอง ห่าง 0) · เสียหาย 2');
  assert.equal(P.C.hp, 10);
});

test('เร่งปฏิกิริยา 🌿⚡ → ตอนเกิด +2 ทันที · สายฟ้า = ทวีกระแส +2 · พืช = แผ่ขยาย +2 · ใช้ได้ทุกตา · ไม่ติดคราบ · หมดเวลา = ไม่มีผล', () => {
  const P = setup([['A', 2, 7], ['B', 3, 7]]);
  El.apply(P.B, 'plant', P.A);
  const q = El.apply(P.B, 'bolt', P.A);
  assert.equal(q.key, 'quicken');
  assert.equal(P.B.hp, 8, 'ตอนเกิดปฏิกิริยา -2 (ผู้ใช้ 2026-12-08)');
  assert.equal(P.B.statuses.quicken, 2);
  assert.equal(El.apply(P.B, 'bolt', P.A).key, 'aggravate');
  assert.equal(P.B.hp, 6);
  match.actorId = 'ตาถัดไป'; // คนละ 1 ครั้งต่อตา
  assert.equal(El.apply(P.B, 'plant', P.A).key, 'spread_plant');
  assert.equal(P.B.hp, 4);
  assert.equal(El.auraOf(P.B), null, 'ไม่ติดคราบ');
  delete P.B.statuses.quicken;
  assert.equal(El.apply(P.B, 'bolt', P.A), null);
  assert.equal(P.B.hp, 4);
});

test('เผาไหม้ 🌿🔥: เป้า + ศัตรูรอบตัว ลุกไหม้ 2 · พุ่มใต้เป้าติดไฟ → ลามเทิร์นละ 1 ช่อง · ช่องไหม้ลดเวลา 2/เทิร์น (ผู้ใช้ 2026-12-08)', () => {
  const P = setup([['A', 0, 8], ['B', 4, 7], ['C', 5, 8], ['D', 6, 7]]);
  Flora.lay(engine.boardMap(), [4, 5, 6, 7, 8].map((x) => ({ x, y: 7 })), 'A', 5, { made: true });
  El.apply(P.B, 'plant', P.A);
  const r = El.apply(P.B, 'fire', P.A);
  assert.equal(r.key, 'burning');
  assert.equal(P.B.statuses.hburn, 2);
  assert.equal(P.C.statuses.hburn, 2, 'รอบตัว');
  assert.ok(Flora.at(4, 7).fire, 'พุ่มใต้เป้าติดไฟ');
  assert.ok(!Flora.at(5, 7).fire, 'ยังไม่ลามทันที');
  assert.ok(!P.D.statuses.hburn);
  engine.ice.onEndTurn(); // จบเทิร์น 1: (4,7) เวลา 5→3 · ลามไป (5,7)
  assert.equal(Flora.at(4, 7).left, 3);
  assert.ok(Flora.at(5, 7).fire && !Flora.at(6, 7).fire, 'ลามทีละช่อง');
  assert.equal(Flora.at(8, 7).left, 4, 'ช่องไม่ไหม้ลด 1');
  engine.ice.onEndTurn(); // จบเทิร์น 2: ลามไป (6,7) ที่ D ยืน
  assert.ok(Flora.at(6, 7).fire);
  assert.equal(P.D.statuses.hburn, 1, 'ไฟลามถึงตัว = ลุกไหม้ 1');
  engine.ice.onEndTurn(); // จบเทิร์น 3: (4,7) เวลา 1→-1 = หมด
  assert.equal(Flora.at(4, 7), null, 'ช่องไหม้หมดเร็ว');
  assert.ok(!P.A.statuses.hburn, 'ต้นตอไม่โดน');
});

test('state ฝั่ง client มี board.elemSeeds · เบ่งบาน 2 เมล็ด', () => {
  const P = setup([['A', 2, 7], ['B', 3, 7]]);
  El.apply(P.B, 'plant', P.A); El.apply(P.B, 'water', P.A);
  const st = engine.buildStateFor('A');
  assert.equal(st.board.elemSeeds.length, 2);
  assert.ok(Board.key(3, 7));
});

test('จุดเมล็ดด้วยระยะ 2 · ห่าง 3 ไม่จุด · สกิล/ระเบิดคลุมช่องเมล็ดจุดได้แม้ไม่มีคน', () => {
  const P = setup([['A', 0, 8], ['B', 4, 7], ['C', 7, 7], ['D', 6, 8]]);
  El.addSeed(P.B, P.A); // เมล็ดที่ (4,7)
  El.apply(P.C, 'fire', P.A); // ห่าง 3
  assert.equal(El.seedsPub().length, 1, 'ห่าง 3 ไม่จุด');
  El.clearAura(P.C);
  El.apply(P.D, 'bolt', P.A); // ห่าง 2 (เชบีเชฟ)
  assert.equal(El.seedsPub().length, 0, 'ห่าง 2 จุด');
  El.addSeed(P.B, P.A);
  P.B.pos = { x: 10, y: 7 };
  El.seedTileHit([{ x: 4, y: 7 }], 'water', P.A);
  assert.equal(El.seedsPub().length, 1, 'ธาตุอื่นไม่จุด');
  El.seedTileHit([{ x: 3, y: 7 }, { x: 4, y: 7 }], 'fire', P.A);
  assert.equal(El.seedsPub().length, 0, 'ไฟคลุมช่องเมล็ด = เบ่งบานเพลิง');
});

test('ตีปกติใส่เมล็ดได้ (ผู้ใช้ 2026-12-08): ระยะเหมือนตีคน · ไม่มีธาตุ = แตก · ไฟ (เซลินเวทย์ไฟ) = เบ่งบานเพลิง · นอกระยะตีไม่ได้', () => {
  let P = setup([['A', 2, 7], ['B', 4, 7], ['C', 12, 8]]);
  const s1 = El.addSeed(P.B, P.C, { x: 3, y: 7 });
  P.B.hp = 10; P.A.hp = 10;
  engine.setActor('A');
  assert.equal(engine.attackTarget('A', `seed:${s1.id}`), true);
  engine.clearPhaseTimer();
  assert.equal(El.seedsPub().length, 0, 'แตก');
  assert.equal(P.B.hp, 8, 'คนรอบเมล็ดโดน 2');
  // นอกระยะ
  P = setup([['A', 2, 7], ['B', 9, 7], ['C', 12, 8]]);
  const s2 = El.addSeed(P.B, P.C, { x: 8, y: 7 });
  engine.setActor('A');
  assert.equal(engine.attackTarget('A', `seed:${s2.id}`), false);
  assert.equal(El.seedsPub().length, 1);
  // เซลิน (ดาบเลวิล 🌿 ระยะ 1 — ผู้ใช้ 2026-12-09) ตีเมล็ดข้างตัว = ธาตุพืช = เมล็ดแตก (ดาเมจ 2 รัศมี 1)
  P = setup([['A', 2, 7], ['B', 4, 7], ['C', 12, 8]]);
  P.A.characterId = 'celine'; require('../characters/celine').resetCombat(P.A);
  const s3 = El.addSeed(P.B, P.C, { x: 3, y: 7 });
  P.B.hp = 10;
  engine.setActor('A');
  assert.equal(engine.attackTarget('A', `seed:${s3.id}`), true);
  engine.clearPhaseTimer();
  assert.equal(P.B.hp, 8, 'เมล็ดแตก 2 (ห่าง 1)');
});

test('บัค 2026-12-08 "เมล็ดไม่เกิด": ศัตรูบนพุ่มที่ติดคราบน้ำอยู่แล้ว โดนน้ำซ้ำ = เบ่งบาน (ใช้คราบพืชจากพุ่ม) · ไม่อยู่บนพุ่ม = แค่รีเฟรชคราบ', () => {
  const P = setup([['A', 0, 8], ['B', 4, 7], ['C', 8, 7]]);
  Flora.lay(engine.boardMap(), [{ x: 4, y: 7 }], 'A', 5, { made: true });
  El.apply(P.B, 'water', P.A);
  const r = El.apply(P.B, 'water', P.A);
  assert.equal(r && r.key, 'bloom', 'บนพุ่ม = เบ่งบาน');
  assert.ok(El.seedsPub().length >= 1, 'มีเมล็ด');
  El.apply(P.C, 'water', P.A);
  assert.equal(El.apply(P.C, 'water', P.A), null, 'นอกพุ่ม = ไม่มีปฏิกิริยา');
});

test('บัค 2026-12-08: รอบตัวเป้ามีคนยืนแน่น = เมล็ดไปช่องว่างวงถัดไป ไม่วางใต้หมาก', () => {
  const P = setup([['T', 4, 7], ['S', 3, 6], ['a', 4, 6], ['b', 5, 6], ['c', 3, 7], ['d', 5, 7], ['e', 3, 8], ['f', 4, 8], ['g', 5, 8]]);
  El.apply(P.T, 'plant', P.S);
  assert.equal(El.apply(P.T, 'water', P.S).key, 'bloom');
  const seeds = El.seedsPub();
  assert.equal(seeds.length, 2);
  const occ = new Set(Object.values(P).map((u) => `${u.pos.x},${u.pos.y}`));
  for (const s of seeds) assert.ok(!occ.has(`${s.x},${s.y}`), `เมล็ด ${s.x},${s.y} ไม่อยู่ใต้หมาก`);
});

test('เมล็ด (ผู้ใช้ 2026-12-09): ทุกเม็ดในระยะแตกพร้อมกัน · เกิดไม่ไกลเกินระยะจุด · ตีจนเป้าตายเมล็ดก็แตก', () => {
  const P = setup([['A', 2, 7], ['B', 5, 7], ['C', 12, 7]]);
  El.addSeed(P.B, P.A, { x: 4, y: 7 });
  El.addSeed(P.B, P.A, { x: 6, y: 8 });
  El.addSeed(P.B, P.A, { x: 5, y: 9 });
  El.apply(P.B, 'bolt', P.A);
  assert.equal(El.seedsPub().length, 0, 'แตกพร้อมกันทั้ง 3 เม็ด');
  // ช่องเกิดเมล็ด: ไม่เกิน 2 ช่องจากเป้าเสมอ (รอบตัวเต็ม = วางใต้คน แทนวงที่ 3)
  for (let i = 0; i < 20; i++) for (const s of El.seedSpots(P.B, 2)) assert.ok(Math.max(Math.abs(s.x - 5), Math.abs(s.y - 7)) <= 2);
  // เป้าตายก่อนธาตุลง = เมล็ดรอบตัวยังแตก
  El.addSeed(P.B, P.A, { x: 6, y: 7 });
  P.B.alive = false;
  El.apply(P.B, 'fire', P.A);
  assert.equal(El.seedsPub().length, 0, 'เป้าตายก็จุดเมล็ดได้');
});

test('เมล็ด: ดาเมจถูกกันเหลือ 0 ก็จุด · ไฟลามพุ่มถึงช่องเมล็ด = เบ่งบานเพลิง (ผู้ใช้ 2026-12-09)', () => {
  const combat = require('../server/combat');
  const P = setup([['A', 2, 7], ['B', 5, 7], ['C', 12, 7]]);
  El.addSeed(P.B, P.A, { x: 6, y: 7 });
  P.B.shield = 0;
  combat.withEffectSource(P.A, () => El.withElement('bolt', () => combat.dealMixed(P.B, 0)));
  assert.equal(El.seedsPub().length, 0, 'ดาเมจ 0 ก็จุด');
  // ฆ่าเป้าด้วยตีเกินเลือด
  El.addSeed(P.B, P.A, { x: 6, y: 8 });
  P.B.hp = 1; P.B.armor = 0;
  combat.withEffectSource(P.A, () => El.withElement('fire', () => combat.dealMixed(P.B, 5)));
  assert.equal(El.seedsPub().length, 0, 'ตีปิดจ๊อบก็จุด');
  // ไฟลามพุ่ม
  Flora.lay(engine.boardMap(), [8, 9, 10].map((x) => ({ x, y: 8 })), 'A', 5, { made: true });
  El.addSeed(P.C, P.A, { x: 9, y: 8 });
  match.board.flora[Board.key(8, 8)].fire = true; match.board.flora[Board.key(8, 8)].fireBy = 'A';
  El.tickFlowerFire();
  assert.equal(El.seedsPub().length, 0, 'ไฟลามถึงเมล็ด = แตก');
});

// ---------- เพดานต่อคน (ผู้ใช้ 2026-12-17: 5 ลูกฆ่าผู้เล่นที่ยืนติดกันได้) ----------
const C2 = require('../server/combat');
const five = (P) => [[5, 7], [5, 8], [4, 6], [5, 6], [3, 8]].forEach(([x, y]) => El.addSeed(P.B, P.A, { x, y }));

test('เพดานเมล็ด: 5 ลูกแตกพร้อมกันใส่คนยืนติดกัน (รวม Ice Spike) = คนละไม่เกิน 5 · ตาถัดไปนับใหม่', () => {
  const P = setup([['A', 1, 7], ['B', 4, 7], ['C', 4, 8]]);
  P.C.characterId = 'ice_spike'; match.actorId = 'A';
  P.A.pos = { x: 9, y: 8 };
  five(P);
  C2.withEffectSource(P.A, () => El.apply(P.B, 'fire', P.A));
  assert.equal(match.elemSeeds.length, 0, 'ทุกลูกยังแตกพร้อมกัน');
  assert.equal(El.SEED_DMG_CAP, 5);
  assert.equal(P.B.hp, 5, '2 + 2 + 1');
  assert.equal(P.C.hp, 5, 'Ice Spike: โบนัสแพ้ทางไม่ทำให้ทะลุเพดาน');
  El.addSeed(P.B, P.A, { x: 5, y: 7 });
  C2.withEffectSource(P.A, () => El.apply(P.B, 'fire', P.A));
  assert.equal(P.B.hp, 5, 'ตาเดิม ครบเพดานแล้ว');
  match.actorId = 'C';
  El.addSeed(P.B, P.A, { x: 5, y: 7 });
  C2.withEffectSource(P.A, () => El.apply(P.B, 'fire', P.A));
  assert.equal(P.B.hp, 3, 'ตาของคนถัดไป = นับใหม่');
});

test('เพดานเมล็ด: คนจุดเองเสียหายไม่เกิน 2 · มอนสเตอร์ Eos ไม่มีเพดาน', () => {
  const run = (prep) => {
    const P = setup([['A', 4, 8], ['B', 4, 7]]);
    match.actorId = 'A'; prep(P); five(P);
    C2.withEffectSource(P.A, () => El.apply(P.B, 'fire', P.A));
    return P;
  };
  let P = run(() => {});
  assert.equal(P.B.hp, 5);
  assert.equal(P.A.hp, 8, 'ครึ่งเดียว ปัดลง');
  P = run((q) => { q.B.hp = q.B.maxHp = 30; q.B.summon = { kind: 'eosMob' }; });
  assert.ok(P.B.hp <= 20, String(P.B.hp));
});

test('เพดานเมล็ด: สายฟ้าจุด 5 ลูก = คนแรกครบ 5 แล้วพุ่งหาคนถัดไป · น้ำหมู่ใส่คน 5 คนบนพืช เมล็ดล้นไม่ฆ่าใคร', () => {
  let P = setup([['A', 1, 7], ['B', 4, 7], ['C', 4, 8]]);
  match.actorId = 'A'; P.A.pos = { x: 9, y: 8 };
  five(P);
  C2.withEffectSource(P.A, () => El.apply(P.B, 'bolt', P.A));
  assert.deepEqual([P.B.hp, P.C.hp], [5, 6]);
  P = setup([['A', 1, 7], ['B', 4, 7], ['C', 5, 7], ['D', 4, 8], ['E', 5, 8], ['F', 6, 7]]);
  match.actorId = 'A';
  for (const id of 'BCDEF') P[id].statuses.elPlant = 2;
  C2.withEffectSource(P.A, () => { for (const id of 'BCDEF') El.apply(P[id], 'water', P.A); });
  for (const id of 'BCDEF') assert.ok(P[id].hp >= 5, id + ' ' + P[id].hp);
});

test('ทวีกระแส/แผ่ขยาย: คนละ 1 ครั้งต่อตา · ตาถัดไปได้อีก · มอนสเตอร์ Eos ไม่มีเพดาน', () => {
  const P = setup([['A', 1, 7], ['B', 4, 7]]);
  match.actorId = 'A';
  P.B.statuses.quicken = 2;
  const hit = (el) => C2.withEffectSource(P.A, () => El.apply(P.B, el, P.A));
  assert.equal(hit('bolt').key, 'aggravate'); assert.equal(hit('bolt'), null); assert.equal(hit('plant'), null);
  assert.equal(P.B.hp, 10 - El.CATALYZE_BONUS);
  match.actorId = 'B'; hit('plant');
  assert.equal(P.B.hp, 10 - 2 * El.CATALYZE_BONUS);
  P.B.summon = { kind: 'eosMob' }; hit('bolt'); hit('bolt');
  assert.ok(P.B.hp <= 10 - 4 * El.CATALYZE_BONUS + 0.001);
});
