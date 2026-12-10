// ลวดของเคียวอิจิโร่ขึงมุมต่างๆ (X · เฉียง · กรง) ต้องทำงานครบทุกเส้นที่ฝ่าจริง (ผู้ใช้ 2026-12-10 "วางเป็น X แล้วดันตัวเอง/ศัตรู ลวดไม่ทำงานครบทุกเส้น บางเส้นหลุด")
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const K = require('../characters/kyoichiro_yozakura.js');
const HOOK = require('../characters/index').kyoichiro_yozakura;
const Board = require('../server/board');
const match = require('../server/match');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: 'red' }, { value: 1, color: 'blue' }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
const map = Board.mapOf(1), orig = { terrain: map.terrain, special: map.special, heal: map.heal };
// กระดานโล่งล้วน (ไม่มีหิน/ช่องพิเศษ) — ทดสอบเรขาคณิตลวดล้วนๆ
function setup(list, rocks = []) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require('./cardHelper').stockHands();
  engine.clearPhaseTimer();
  engine.setRoundNumber(1);
  match.turnOrder = []; match.actorIndex = -1; match.parryAsk = null; match.coinBags = [];
  engine.setShops([]);
  match.board = { area: 1, ice: {}, iceVer: 1 };
  const terrain = {}; for (const [x, y] of rocks) terrain[`${x},${y}`] = 'rock';
  map.terrain = terrain; map.special = {}; map.heal = new Set();
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.shield = 0; p.statuses = {}; p.statusAmt = {}; p.hp = 10; p.armor = 10; p.skillPoints = 10; p.takeCard = false; p.kyoFrom = null; p.kyoOn = null;
  }
  return engine.players;
}
const boardOk = () => !Object.keys(engine.boardMap().terrain).length;
// ลวดผ่านกลางช่อง (cx,cy) มุม deg
function wire(P, cx, cy, deg, ax, ay) {
  const a = (deg * Math.PI) / 180;
  const g = K.traceWire(engine, cx, cy, ax == null ? cx + Math.cos(a) * 50 : ax, ay == null ? cy + Math.sin(a) * 50 : ay);
  const w = { id: ++P.K.kyo.seq, ...g, el: null, hits: 0, left: 5 };
  P.K.kyo.wires.push(w);
  return w;
}
// u เดินตามทาง tiles จริง (ช่องติดกัน) แล้วจบตา → พรีวิวก่อนจบ
function walk(id, tiles) {
  const u = engine.players[id];
  u.pos = { x: tiles[0][0], y: tiles[0][1] };
  engine.setActor(id);
  u.kyoFrom = { x: u.pos.x, y: u.pos.y, round: engine.roundNumber };
  const t = tiles.map(([x, y]) => ({ x, y }));
  u.pos = { ...t[t.length - 1] };
  Object.assign(match.action, { from: { ...t[0] }, trail: t, path: t, moved: t.length > 1 });
  const sx = HOOK.boardPublic(engine).kyo.stretch;
  engine.finishActor(); engine.clearPhaseTimer();
  return sx;
}
const C = (p) => ({ x: p.pos.x + 0.5, y: p.pos.y + 0.5 });
const down = (x, y0, y1) => { const out = []; for (let y = y0; y0 < y1 ? y <= y1 : y >= y1; y += y0 < y1 ? 1 : -1) out.push([x, y]); return out; };
const across = (y, x0, x1) => down(y, x0, x1).map(([a, b]) => [b, a]);

const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, skillDodge: engine.skillDodge };
test.before(() => { engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; engine.sfx = () => {}; });
test.after(() => { Object.assign(engine, saved); Object.assign(map, orig); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { engine.skillDodge = () => false; });
test.afterEach(() => { engine.skillDodge = saved.skillDodge; engine.clearPhaseTimer(); match.board = null; engine.setRoundNumber(1); });

for (const who of ['E', 'K']) {
  for (const gap of [20, 40, 60, 90]) {
    test(`X มุม ${gap}° (${who === 'K' ? 'ดันตัวเอง' : 'ดันศัตรู'}): เดินผ่ากลาง 4 ทิศ = ทำงานครบ 2 เส้น และถูกดีดกลับพ้นทั้งสองเส้น`, () => {
      for (const route of [down(7, 5, 9), down(7, 9, 5), across(7, 5, 9), across(7, 9, 5)]) {
        const P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['E', 'dummy', 12, 1]]);
        assert.ok(boardOk(), 'กระดานโล่ง');
        P.K.kyo.mode = 'all';
        const ws = [wire(P, 7, 7, -gap / 2), wire(P, 7, 7, gap / 2)];
        const start = { x: route[0][0] + 0.5, y: route[0][1] + 0.5 };
        const sx = walk(who, route);
        assert.equal(sx && sx.wires.length, 2, `ทาง ${JSON.stringify(route[0])}→${JSON.stringify(route[route.length - 1])} ทำงาน 2 เส้น`);
        const u = engine.players[who];
        for (const w of ws) assert.equal(Math.sign(K.sideOf(w, C(u))), Math.sign(K.sideOf(w, start)), `กลับฝั่งเริ่ม (อยู่ที่ ${u.pos.x},${u.pos.y})`);
        assert.deepEqual(u.pos, sx.land, 'ตรงกับพรีวิว');
      }
    });
  }
}

test('ลวดเฉียงมุมแปลก ฝ่าตื้นๆ (ไม่ถึง 0.25 ช่อง) ก็ดีดกลับพ้นเส้น', () => {
  let n = 0;
  for (let deg = 3; deg < 180; deg += 7) {
    for (const route of [down(7, 5, 8), down(6, 9, 6), across(8, 4, 8)]) {
      const P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['E', 'dummy', 12, 1]]);
      const w = wire(P, 7, 7, deg);
      const s = K.sideOf(w, { x: route[0][0] + 0.5, y: route[0][1] + 0.5 }), e = K.sideOf(w, { x: route[route.length - 1][0] + 0.5, y: route[route.length - 1][1] + 0.5 });
      if (Math.abs(s) < 0.06 || Math.abs(e) < 0.06 || Math.sign(s) === Math.sign(e)) continue;
      n++;
      const sx = walk('E', route);
      assert.ok(sx, `มุม ${deg}° ต้องทำงาน (ฝ่าลึก ${Math.abs(e).toFixed(2)})`);
      assert.equal(Math.sign(K.sideOf(w, C(P.E))), Math.sign(s), `มุม ${deg}° กลับฝั่งเริ่ม`);
    }
  }
  assert.ok(n > 15, `มีกรณีพอ (${n})`);
});

test('นับตามทางที่เดินจริง: ลวดสั้นติดหิน — เดินผ่านเส้น = ดีด · เดินอ้อมหลังหิน = ไม่ดีด', () => {
  const rocks = [[5, 7], [9, 7]];
  let P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['E', 'dummy', 12, 1]], rocks);
  const w = wire(P, 7, 7, 0); // ลวดยาวแค่ช่อง 6–8
  assert.ok(w.tb - w.ta < 4);
  // ผ่านเส้นที่ช่อง 8 แล้วเลี้ยวไปหลังหิน (เส้นตรงเริ่ม→จบ ตัดนอกช่วงลวด)
  let sx = walk('E', [[8, 5], [8, 6], [8, 7], [8, 8], [9, 8], [10, 8], [11, 8]]);
  assert.ok(sx, 'เดินทะลุลวดจริง = ทำงาน');
  P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['E', 'dummy', 12, 1]], rocks);
  wire(P, 7, 7, 0);
  sx = walk('E', [[7, 6], [8, 6], [9, 6], [10, 6], [10, 7], [10, 8], [9, 8], [8, 8], [7, 8]]);
  assert.equal(sx, null, 'อ้อมหลังหิน ไม่ได้ผ่านลวด = ไม่ทำงาน');
  assert.deepEqual(P.E.pos, { x: 7, y: 8 });
});

test('หยุดบนเส้นพอดี: เดินกลับฝั่งเดิม = ไม่ดีด · เดินทะลุ = ดีดกลับ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['E', 'dummy', 12, 1]]);
  const w = wire(P, 7, 7, 0);
  walk('E', down(7, 5, 7));
  assert.deepEqual(P.E.pos, { x: 7, y: 7 }, 'หยุดบนเส้น = ยังไม่ดีด');
  walk('E', down(7, 7, 5));
  assert.deepEqual(P.E.pos, { x: 7, y: 5 }, 'กลับฝั่งเดิม = ไม่ดีด');
  walk('E', down(7, 5, 7));
  walk('E', down(7, 7, 9));
  assert.equal(Math.sign(K.sideOf(w, C(P.E))), -1, 'ทะลุไปอีกฝั่ง = ดีดกลับฝั่งที่มา');
});

test('ขึงลวดระหว่างตาตัวเอง: นับตั้งแต่ช่องที่ยืนตอนขึง (เดินกลับมาทะลุเส้นที่เพิ่งขึง = ดีด)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 7, 9], ['E', 'dummy', 12, 1]]);
  P.K.kyo.mode = 'all';
  engine.setActor('K');
  P.K.kyoFrom = { x: 7, y: 9, round: 1 };
  assert.ok(engine.moveTo('K', 7, 6));
  engine.useSkill('K', 'secondary', [], { tiles: [{ x: 7, y: 8 }, { x: 8, y: 8 }], tile: { x: 7, y: 8 } });
  assert.equal(P.K.kyo.wires.length, 1);
  assert.equal(HOOK.boardPublic(engine).kyo.stretch, null, 'ขึงข้างหลังหลังเดินผ่านแล้ว = ยังไม่ได้ฝ่า');
  engine.useSkill('K', 'basic', [], { tile: { x: 7, y: 4 } }); // พุ่งขึ้น
  assert.equal(HOOK.boardPublic(engine).kyo.stretch, null);
  engine.useSkill('K', 'basic', [], { tile: { x: 7, y: 6 } }); // พุ่งกลับลง
  assert.ok(engine.moveTo('K', 7, 9), 'เดินกลับลงทะลุเส้น');
  const sx = HOOK.boardPublic(engine).kyo.stretch;
  assert.ok(sx, 'ทะลุเส้นที่ขึงในตานี้ = ทำงาน');
  engine.finishActor(); engine.clearPhaseTimer();
  assert.ok(P.K.pos.y < 8, `ถูกดีดกลับขึ้น (อยู่ที่ ${P.K.pos.y})`);
});

test('กรงลวดเฉียง: เด้งแล้วลงช่องในกรงเสมอ (ไม่หลุดไปช่องที่กลางช่องอยู่นอกลวด)', () => {
  let bounced = 0;
  for (let tilt = 0; tilt < 90; tilt += 9) {
    const P = setup([['K', 'kyoichiro_yozakura', 0, 0], ['E', 'dummy', 12, 1]]);
    // กรงสี่เหลี่ยมหมุนมุม tilt รอบ (7,7)
    const ws = [[7, 4, tilt], [7, 10, tilt], [4, 7, tilt + 90], [10, 7, tilt + 90]].map(([x, y, d]) => wire(P, x, y, d));
    const route = down(7, 7, 11);
    const s = { x: 7.5, y: 7.5 };
    const sx = walk('E', route);
    if (!sx) continue;
    if (sx.bounces) bounced++;
    for (const w of ws) if (sx.wires.some((r) => r.id === w.id) || sx.bounces) assert.equal(Math.sign(K.sideOf(w, C(P.E))), Math.sign(K.sideOf(w, s)), `เอียง ${tilt}° อยู่ในกรง (${P.E.pos.x},${P.E.pos.y})`);
  }
  void bounced;
});

test('Ice Spike: ฝ่า X แล้วถูกดีด = ทางที่กระเด็นเป็นน้ำแข็ง และกลับพ้นทั้งสองเส้น', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 1, 1], ['I', 'ice_spike', 12, 1]]);
  const ws = [wire(P, 7, 7, -30), wire(P, 7, 7, 30)];
  const sx = walk('I', down(7, 5, 9));
  assert.equal(sx.wires.length, 2);
  for (const w of ws) assert.equal(Math.sign(K.sideOf(w, C(P.I))), Math.sign(K.sideOf(w, { x: 7.5, y: 5.5 })));
  assert.ok(engine.ice.iceAt(7, 8) && engine.ice.iceAt(7, 7), 'ทางที่กระเด็นผ่านเป็นน้ำแข็ง');
});
