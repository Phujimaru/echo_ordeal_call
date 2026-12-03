// โหมด Colony (server/colony.js · GRID_PLAN §8.3): กระดานต่อวงรอบ · กำแพง/ประตู · ปิดผนึก · ระเบิด · อีเวนต์ · กระโดด · ลิฟต์
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const Board = require('../server/board.js');
const Colony = require('../server/colony.js');
const draw = require('../server/phases/draw.js');
const action = require('../server/phases/action.js');
const endTurnPhase = require('../server/phases/endTurn.js');
const Journey = require('../characters/_journey.js');

const realRandom = Math.random;
// 'dummy' = ตัวละครสมมติไม่มีฮุค
function setup(n = 3) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  for (let i = 0; i < n; i++) {
    engine.players['p' + i] = {
      id: 'p' + i, name: 'P' + i, position: i + 1, characterId: 'dummy', alive: true, connected: true,
      cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, inventory: [], teamId: null,
    };
  }
  engine.setGameMode('ffa');
  match.world = 'colony';
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  return engine.players;
}
const P = () => engine.players;
// แนวตั้งว่างยาว n ช่องในคอลัมน์ที่ไม่ใช่กระจก/ประตู (ไม่มีสิ่งกีดขวาง/ช่องพิเศษ) — ผังเป็นแบบสุ่มกำหนดค่า
function clearColumn(y0, n) {
  const map = action.boardMap();
  for (let x = 0; x < Board.COLONY.cols; x++) {
    if (Board.COLONY.glass.includes(x)) continue;
    let ok = true;
    for (let y = y0; y < y0 + n; y++) if (map.terrain[`${x},${y}`] || (map.special[`${x},${y}`] && !['belt', 'rail'].includes(map.special[`${x},${y}`]))) ok = false;
    if (ok) return x;
  }
  throw new Error("no clear column");
}
const put = (p, x, y) => { p.pos = { x, y }; };
// ไปต้นเทิร์น turn (อีเวนต์ของเทิร์นนั้นลงผล) — ข้ามฉาก
function startTurn(turn) {
  engine.setRoundNumber(turn - 1);
  match.colony.eventsRound = 0;
  draw.dealRound();
  engine.clearPhaseTimer();
}
// ให้ p เป็นคนที่กำลังเดิน (เฟส ACTION)
function actAs(p) {
  match.gameState = 'ACTION';
  engine.setActor(p.id);
}

test.afterEach(() => { Math.random = realRandom; engine.clearPhaseTimer(); });
test.after(() => {
  engine.clearPhaseTimer();
  match.world = 'earth'; match.colony = null; Board.setWrap(0);
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});

test('เริ่มแมตช์ในสนาม Colony: กระดาน 24×40 ต่อวงรอบ · ไม่มีการเดินทาง · จุดเกิดปล้องแรก', () => {
  setup(3);
  assert.equal(match.board.area, Board.COLONY_AREA);
  const map = action.boardMap();
  assert.equal(map.cols, 24); assert.equal(map.rows, 40); assert.equal(map.wrap, true);
  assert.equal(Board.wrapCols(), 24);
  assert.equal(Journey.active(engine), false, 'ไม่มีผลภูมิภาค/การเปลี่ยนภูมิภาค');
  for (const p of Object.values(P())) assert.ok(p.pos && p.pos.y <= 2, 'เกิดในแถว 0–2');
  assert.equal(match.colony.sealed, 0);
});

test('กระดานต่อวงรอบ: ระยะข้ามตะเข็บ · เดินข้ามตะเข็บ · กำแพงกั้นปล้องผ่านได้แค่ประตู', () => {
  setup(2);
  const map = action.boardMap();
  assert.equal(Board.dist({ x: 0, y: 5 }, { x: 23, y: 5 }), 1);
  assert.equal(Board.dist({ x: 2, y: 5 }, { x: 14, y: 5 }), 12, 'ฝั่งตรงข้าม = ครึ่งวง');
  const free = (x, y) => !map.terrain[`${x},${y}`] && !map.special[`${x},${y}`];
  const ry = [3, 4, 5, 6, 7, 8, 11, 12, 13, 14].find((y) => free(0, y) && free(23, y) && free(22, y));
  const me = { id: 'a', x: 0, y: ry, alive: true };
  const reach = Board.reachable(map, me, 2, [me]);
  assert.ok(reach.has(`23,${ry}`) && reach.has(`22,${ry}`), 'เดินไปทางซ้ายข้ามตะเข็บได้');
  // แถว 9 → 10: คอลัมน์ 2 ไม่ใช่ประตู (กำแพง) · คอลัมน์ 4 เป็นประตู
  assert.equal(Board.wallBlocks(map, 2, 9, 10), true);
  assert.equal(Board.wallBlocks(map, 4, 9, 10), false);
  const wallUnit = { id: 'w', x: 2, y: 9, alive: true };
  assert.ok(!Board.reachable(map, wallUnit, 1, [wallUnit]).has('2,10'), 'ทะลุกำแพงไม่ได้');
  const doorUnit = { id: 'd', x: 4, y: 9, alive: true };
  assert.ok(Board.reachable(map, doorUnit, 1, [doorUnit]).has('4,10'), 'ผ่านประตูได้');
  // พื้นที่สกิลข้ามตะเข็บ: ช่องคืนค่าในช่วง 0..23
  const tiles = Board.tilesInRange(map, 0, 20, [1, 1]);
  assert.ok(tiles.some((t) => t.x === 23 && t.y === 20));
  assert.ok(tiles.every((t) => t.x >= 0 && t.x < 24));
});

test('ปิดผนึกตอนจบเทิร์น 5: คนในปล้อง 1 ตายจริง (ฟื้นไม่ได้) · ปล้องที่ปิด = นอกกระดาน', () => {
  setup(3);
  const [a, b, c] = Object.values(P());
  put(a, 3, 4); put(b, 3, 12); put(c, 8, 30);
  engine.setRoundNumber(5);
  assert.ok(Colony.onEndTurn() > 0, "ปิดผนึก = พักให้ฉากเล่นจบ");
  assert.equal(a.alive, false); assert.equal(a.pos, null);
  assert.equal(b.alive, true); assert.equal(c.alive, true);
  assert.equal(match.colony.sealed, 1);
  const map = action.boardMap();
  assert.equal(map.minRow, 10);
  assert.equal(Board.inBounds(map, 3, 9), false);
  assert.equal(Board.inBounds(map, 3, 10), true);
  // จบเทิร์น 6 ไม่ปิดอะไร · จบเทิร์น 9 ปิดปล้อง 2
  engine.setRoundNumber(6); assert.equal(Colony.onEndTurn(), 0); assert.equal(match.colony.sealed, 1);
  engine.setRoundNumber(9); Colony.onEndTurn();
  assert.equal(match.colony.sealed, 2); assert.equal(b.alive, false);
});

test('ครบเทิร์น 18 = Colony ระเบิด: ทุกคนตาย → เสมอ', () => {
  setup(2);
  const [a, b] = Object.values(P());
  put(a, 1, 33); put(b, 9, 35);
  match.colony.sealed = 3;
  engine.setRoundNumber(Colony.BOOM);
  assert.ok(Colony.onEndTurn() > 0, "ระเบิด = พักให้ฉากเล่นจบ");
  assert.equal(a.alive, false); assert.equal(b.alive, false);
  assert.equal(endTurnPhase.gameOver(), true);
  assert.equal(match.gameState, 'GAMEOVER');
  assert.equal(match.winningTeamId, null);
  assert.ok(match.lastLog.some((l) => l.includes('เสมอ')));
});

test('อุกกาบาต: คนบนจุดตกถูกดูดออก · คนในรัศมีถูกดูดเข้าหารู 2 ช่อง · รูปิดตอนจบเทิร์นถัดไป', () => {
  setup(3);
  const [a, b, c] = Object.values(P());
  const x = clearColumn(2, 7);
  put(a, x, 3); put(b, x, 6); put(c, (x + 12) % 24, 15);
  match.colony.tele = [{ type: 'meteor', x, y: 3, at: 4, radius: 4 }];
  Math.random = () => 0.999;
  startTurn(4);
  assert.equal(a.alive, false, 'อยู่บนจุดตก = ถูกดูดออก');
  assert.equal(b.pos.y, 4, 'ห่าง 3 ช่อง → ถูกดูดเข้ามา 2 ช่อง');
  assert.equal(c.pos.y, 15, 'นอกรัศมีไม่ขยับ');
  assert.equal(match.colony.holes.length, 1);
  assert.equal(action.boardMap().terrain[`${x},3`], 'breach', 'รูเดิน/ยืนไม่ได้');
  // ต้นเทิร์นถัดไป: ดูดซ้ำ — ห่าง 1 → ถึงรู = ตาย
  match.colony.tele = [];
  startTurn(5);
  assert.equal(b.alive, false, 'ถูกดูดเข้ารอยรั่ว = ตายจริง');
  engine.setRoundNumber(5); Colony.onEndTurn();
  assert.equal(match.colony.holes.length, 0, 'ดูดครบ 2 เทิร์นแล้วปิด');
  assert.ok(match.colony.patched.includes(`${x},3`));
});

test('ลำแสง: ทุกคนในแถวเสีย 3 (ลดเกราะก่อน) + รอยรั่ว 1 จุดบนแถว', () => {
  setup(3);
  const [a, b, c] = Object.values(P());
  put(a, 2, 14); put(b, 13, 14); put(c, 5, 22);
  for (const p of [a, b, c]) { p.hp = 7; p.armor = 3; }
  match.colony.tele = [{ type: 'beam', y: 14, at: 4 }];
  startTurn(4);
  const ev = match.colony.scene.events.find((e) => e.type === 'beam');
  assert.deepEqual([...ev.hit].sort(), [a.id, b.id].sort(), 'ทุกคนในแถว (ทั้งวง) โดน');
  for (const p of [a, b]) if (p.alive) assert.ok(p.hp + p.armor <= 7, 'เสีย 3 (รอดแล้วอาจถูกดูดต่อ)');
  assert.equal(c.hp + c.armor, 10, 'คนละแถวไม่โดน');
  assert.equal(match.colony.holes.length, 1);
  assert.equal(match.colony.holes[0].cells[0][1], 14);
});

test('แคปซูลเสบียง: ลงจอด = ร้านเปิด 6 เทิร์น · ลงทับคน = เสีย 2 + ถูกดันออก · ครบเวลา = หายไป', () => {
  setup(2);
  const [a, b] = Object.values(P());
  put(a, 6, 15); put(b, 0, 1);
  a.hp = 7; a.armor = 0;
  match.colony.tele = [{ type: 'capsule', x: 6, y: 15, at: 3, final: false }];
  startTurn(3);
  assert.deepEqual(match.shopPos, { x: 6, y: 15 });
  assert.ok(match.shopItems.length > 0, 'มีของขาย');
  assert.equal(a.hp, 5);
  assert.ok(!(a.pos.x === 6 && a.pos.y === 15), 'ถูกดันออกจากจุดลงจอด');
  assert.equal(require('../server/shop.js').capsule().openedRound, 3);
  match.colony.tele = [];
  startTurn(9);
  assert.equal(match.shopPos, null, 'ครบ 6 เทิร์น = แคปซูลจากไป');
});

test('กระโดด: ไปฝั่งตรงข้าม สูงขึ้น 2 แถว · จบการเดิน · คูลดาวน์ 2 เทิร์น · ลงข้างศัตรู = กระทืบ 1', () => {
  setup(2);
  const [a, b] = Object.values(P());
  put(a, 3, 4); put(b, 3, 30);
  b.hp = 7; b.armor = 3;
  const land = Colony.jumpLanding(a); // ฝั่งตรงข้าม (x + 12) สูงขึ้น 2 แถว — ช่องไม่ว่าง = ช่องว่างใกล้สุด
  assert.ok(Math.abs(Board.wdx(3, land.x)) >= 10 && land.y >= 5);
  put(b, land.x, land.y + 1); // ติดจุดลงด้านล่าง
  actAs(a);
  assert.equal(Colony.canJump(a), true);
  assert.equal(Colony.jump(a.id), true);
  assert.deepEqual(a.pos, land);
  assert.equal(match.action.locked, true, 'จบการเดิน');
  assert.equal(b.armor, 2, 'กระทืบ 1 (ลดเกราะก่อน)');
  assert.equal(Colony.canJump(a), false, 'กระโดดซ้ำในตาเดียวกันไม่ได้');
  assert.equal(Colony.playerInfo(a).jumpCd, 2);
  // จบเทิร์น 2 ครั้ง → คูลดาวน์หมด
  engine.setRoundNumber(2); Colony.onEndTurn();
  engine.setRoundNumber(3); Colony.onEndTurn();
  actAs(a);
  assert.equal(Colony.canJump(a), true);
});

test('ลิฟต์แกนกลาง: จบตาบนช่องลิฟต์ = ดีดขึ้น 4 แถว', () => {
  setup(1);
  const [a] = Object.values(P());
  const [lx, ly] = Board.COLONY.lifts[0];
  put(a, lx, ly);
  action.tileEndEffect(a);
  assert.equal(a.pos.y, ly + 4);
});

test('โคโลนีหมุน (ทุก 3 เทิร์น): ทุกคนเลื่อนข้าง 1 ช่อง · พิกัดเกินขอบถูกจัดเข้าช่วง', () => {
  setup(2);
  const [a, b] = Object.values(P());
  put(a, 23, 3); put(b, 7, 3);
  match.colony.tele = [];
  startTurn(4);
  assert.deepEqual(a.pos, { x: 0, y: 3 }, 'ข้ามตะเข็บไปคอลัมน์ 0');
  assert.deepEqual(b.pos, { x: 8, y: 3 });
  put(a, 26, 3);
  Colony.normalize();
  assert.deepEqual(a.pos, { x: 2, y: 3 });
});

test('ตั้งเป้าเทิร์นหน้า: อุกกาบาตตั้งแต่เทิร์น 2 · ลำแสงเทิร์น 4 · แคปซูลในปล้องถัดขึ้นไป · ข้อมูลสาธารณะ', () => {
  setup(3);
  // เริ่มเกมแล้ว (ต้นเทิร์น 1) = ตั้งเป้าของเทิร์น 2 ไว้แล้ว
  const tele = match.colony.tele;
  assert.ok(tele.some((t) => t.type === 'meteor' && t.at === 2));
  const cap = tele.find((t) => t.type === 'capsule');
  assert.ok(cap && cap.y >= 10 && cap.y < 20, 'แคปซูลแรกลงปล้อง 2');
  startTurn(3);
  if (match.gameState === 'CUTSCENE') { draw.dealRound(); engine.clearPhaseTimer(); } // เทิร์น 3 มีรถราง = ฉาก → ข้ามฉากให้เลขเทิร์นขยับ
  assert.ok(match.colony.tele.some((t) => t.type === 'beam' && t.at === 4));
  const info = Colony.publicInfo();
  assert.equal(info.sealIn, 3, 'เทิร์น 3: ประตูปิดในอีก 3 เทิร์น (รวมเทิร์นนี้)');
  assert.deepEqual(info.doors, [0, 4, 8, 12, 16, 20]);
  assert.equal(info.countdown, null);
});

// ---------- ยกเครื่องเมือง 2026-11-09 (GRID_PLAN §8.3.1) ----------
test('สายพานทางด่วน: จบตาบนสายพาน = ถูกพาไป 3 ช่องตามทิศ', () => {
  setup(1);
  const [a] = Object.values(P());
  const map = action.boardMap();
  const y = Board.COLONY.belts[0], dir = map.flow[`5,${y}`];
  put(a, 5, y);
  action.tileEndEffect(a);
  assert.equal(a.pos.y, y);
  assert.equal(Board.wdx(5, a.pos.x), dir === 'left' ? -3 : 3);
});

test('ประตูวาร์ป: โผล่แท่นคู่ · คูลดาวน์ 2 เทิร์น', () => {
  setup(1);
  const [a] = Object.values(P());
  const [[x0, y0], [x1, y1]] = Board.COLONY.warps[0];
  put(a, x0, y0);
  action.tileEndEffect(a);
  assert.deepEqual(a.pos, { x: x1, y: y1 });
  action.tileEndEffect(a);
  assert.deepEqual(a.pos, { x: x1, y: y1 }, 'คูลดาวน์ = วาร์ปซ้ำไม่ได้');
  assert.equal(Colony.playerInfo(a).warpCd, 2);
});

test('หอสังเกตการณ์: ระยะตีปกติ +1 · เห็นเป้าเทิร์น +2 · คนอื่นเห็นแค่เทิร์นหน้า', () => {
  setup(2);
  const [a, b] = Object.values(P());
  const [wx, wy] = Board.COLONY.watch[0];
  put(a, wx + 3, wy); put(b, wx, wy + 5);
  const base = action.rangeOf(a);
  put(a, wx, wy);
  assert.equal(action.rangeOf(a)[1], base[1] + 1);
  const cur = match.roundNumber;
  match.colony.tele.push({ type: 'meteor', x: 1, y: 30, at: cur + 2, radius: 4 });
  assert.ok(!Colony.publicInfo().tele.some((t) => t.at === cur + 2), 'สาธารณะไม่เห็นเทิร์น +2');
  assert.ok(Colony.playerInfo(a).foresee.some((t) => t.y === 30));
  assert.equal(Colony.playerInfo(b).foresee, undefined);
});

test('ไฟดับทั้งปล้อง: ระยะตีปกติ/สกิล −1 ของคนในปล้อง (ไม่ต่ำกว่า 1) · แรงโน้มถ่วงดับ: เดิน +2', () => {
  setup(2);
  const [a, b] = Object.values(P());
  put(a, 6, 12); put(b, 6, 25);
  match.colony.blackout = { turn: match.roundNumber, sec: 1 };
  const r = action.rangeOf(a);
  assert.ok(r[1] >= 1 && r[1] >= r[0]);
  assert.equal(action.areaRange(a, { range: 3 }), 2);
  assert.equal(action.areaRange(b, { range: 3 }), 3, 'ปล้องอื่นไม่โดน');
  assert.equal(action.areaRange(a, { range: 1 }), 1, 'ไม่ต่ำกว่า 1');
  match.colony.blackout = null;
  const m0 = action.movOf(a);
  match.colony.gravity = match.roundNumber;
  assert.equal(action.movOf(a), m0 + 2);
  assert.equal(Colony.gravityOff(), true);
  match.colony.gravity = null;
});

test('รถราง: คนบนรางเสีย 2 + กระเด็นออกข้าง 1 · ตามตารางเทิร์น 3 / 7 / …', () => {
  setup(2);
  const [a, b] = Object.values(P());
  const rx = Board.COLONY.rails[0];
  put(a, rx, 12); put(b, rx + 5, 12);
  for (const p of [a, b]) { p.hp = 7; p.armor = 3; }
  match.colony.tele = [{ type: 'tram', x: rx, at: 3 }];
  startTurn(3);
  assert.equal(a.hp + a.armor, 8);
  assert.notEqual(a.pos.x, rx, 'กระเด็นออกจากราง');
  assert.equal(b.hp + b.armor, 10);
});

test('ป้อมปืน: จบเทิร์นยิงแนวที่หัน (คนแรก เสีย 1) แล้วหมุน · ตีครบ 3 ครั้ง = พัง ช่องว่าง', () => {
  setup(2);
  const [a, b] = Object.values(P());
  const t = match.colony.turrets[0];
  t.face = 'down';
  put(a, t.x, t.y + 2); put(b, t.x, t.y + 3);
  for (const p of [a, b]) { p.hp = 7; p.armor = 3; }
  engine.setRoundNumber(2); Colony.onEndTurn();
  assert.equal(a.hp + a.armor, 9, 'คนแรกในแนวโดน');
  assert.equal(b.hp + b.armor, 10, 'คนหลังไม่โดน');
  assert.equal(t.face, 'left', 'หมุนตามเข็ม');
  put(a, t.x, t.y + 1);
  actAs(a);
  assert.equal(Colony.canHitTurret(a, t.i), true);
  for (let i = 0; i < 3; i++) Colony.strikeTurret(a, t.i);
  assert.equal(Colony.turretAt(t.x, t.y), null);
  assert.ok(!action.boardMap().terrain[`${t.x},${t.y}`], 'พังแล้ว = ช่องว่าง');
});

test('แคปซูลเสบียง 3 แบบ: ยา + ช่าง ลงคู่ (ขายของตามร้าน) · พ่อค้าเร่อยู่ 2 เทิร์น', () => {
  setup(1);
  const [a] = Object.values(P());
  put(a, 0, 1);
  match.colony.tele = [
    { type: 'capsule', kind: 'apoth', x: 6, y: 15, at: 3, final: false },
    { type: 'capsule', kind: 'forge', x: 12, y: 16, at: 3, final: false },
    { type: 'capsule', kind: 'cara', x: 20, y: 25, at: 3, final: false },
  ];
  startTurn(3);
  const shop = require('../server/shop.js');
  assert.deepEqual(shop.capsules().map((c) => c.kind).sort(), ['apoth', 'cara', 'forge']);
  const forge = shop.capsules().find((c) => c.kind === 'forge');
  assert.ok(forge.items.every((it) => ['windBoots', 'battery', 'elemBomb'].includes(it.type)), 'โรงช่างขายของโรงช่าง');
  assert.equal(Colony.publicInfo().capsules.length, 3);
  match.colony.tele = [];
  startTurn(5);
  assert.ok(!shop.capsules().some((c) => c.kind === 'cara'), 'พ่อค้าเร่ครบ 2 เทิร์น = ไป');
  assert.ok(shop.capsules().some((c) => c.kind === 'apoth'));
});
