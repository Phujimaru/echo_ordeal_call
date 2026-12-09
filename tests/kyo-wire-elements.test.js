// ลวดของเคียวอิจิโร่รับธาตุจากทุกทาง (ผู้ใช้ 2026-12-09 "โจมตี/สกิลที่มีธาตุใส่ลวดแล้วลวดไม่เปลี่ยน · Ophy ก็ด้วย")
//  ตีปกติที่มีธาตุ · ยาของ Ophy ตกวงที่มีลวด (ไม่มีคนในวง) · สกิลที่ใส่ธาตุเองในโมดูล (ไม่มีฮุค skillElement — server/element.js beginSkillTiles)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const combat = require('../server/combat.js');
const Element = require('../server/element.js');
const HOOKS = require('../characters/index.js');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: 'red' }, { value: 1, color: 'blue' }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
function setup(list) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch], i) => { engine.players[id] = blank(id, ch, i + 1); });
  engine.setGameMode('ffa');
  engine.startMatch(); require('./cardHelper').stockHands();
  engine.clearPhaseTimer();
  engine.setJourneyArea(1);
  engine.setCycleShift(0);
  engine.setRoundNumber(1);
  match.turnOrder = []; match.actorIndex = -1; match.parryAsk = null;
  engine.setShops([]); match.coinBags = [];
  if (match.board) { match.board.ice = {}; match.board.iceVer = (match.board.iceVer || 0) + 1; }
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.statuses = {}; p.statusAmt = {}; p.shield = 0; p.hp = 10; p.armor = 0; p.skillPoints = 10; p.skillUsedRound = false;
    if (p.ophy) { p.ophy.mats = Array(6).fill(null); p.ophy.store = Array(6).fill(null); p.ophy.store[0] = { k: 'base', n: 5 }; }
  }
  match.skillBeats = []; match.afterCutscene = []; match.cutsceneQueue.length = 0;
  return engine.players;
}
// ขึงลวดแนวนอนผ่านแถว y (ช่องกลาง x)
function wireH(id, x, y) {
  engine.setActor(id);
  engine.useSkill(id, 'secondary', [], { tiles: [{ x, y }, { x: x + 1, y }], tile: { x, y } });
  return engine.players[id].kyo.wires[engine.players[id].kyo.wires.length - 1];
}
const saved = { triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash, sfx: engine.sfx, pause: engine.pausePlayingForCutscene };
let rnd;
test.before(() => {
  engine.triggerCutscene = () => {}; engine.queueCutscene = () => {}; engine.skillFlash = () => {}; engine.sfx = () => {}; engine.pausePlayingForCutscene = () => {};
});
test.after(() => {
  Object.assign(engine, { triggerCutscene: saved.triggerCutscene, queueCutscene: saved.queueCutscene, skillFlash: saved.skillFlash, sfx: saved.sfx, pausePlayingForCutscene: saved.pause });
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
test.beforeEach(() => { rnd = Math.random; Math.random = () => 0.99; });
test.afterEach(() => { Math.random = rnd; Element.endSkillTiles(); engine.clearPhaseTimer(); match.skillBeats = []; });

test('ตีปกติที่มีธาตุใส่ลวด = ลวดติดธาตุนั้น (เซลิน ดาบเลวิล 🌿)', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['A', 'celine', 6, 6]]);
  const w = wireH('K', 6, 5);
  engine.setActor('A');
  assert.ok(engine.attackTarget('A', `kyoWire:K:${w.id}:6,5`));
  engine.clearPhaseTimer();
  assert.equal(w.el, 'plant');
  assert.deepEqual(P.K.kyo.bank, ['plant'], 'เข้าคลังธาตุ');
});

test('Ophy ยิงยาตกวงที่ลวดผ่าน (ไม่มีคนในวง) = ลวดติดธาตุยา + ฟันลวด 1 ครั้ง', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 11, 8], ['O', 'ophy', 4, 8]]);
  const w = wireH('K', 8, 8);
  assert.ok(w.tiles.some((t) => t.x === 7 && t.y === 8), 'ลวดผ่านวงที่จะยิง');
  engine.setActor('O');
  const ok = combat.withEffectSource(P.O, () => HOOKS.ophy.charAction(engine, P.O, 'ophy:throw', { tile: { x: 7, y: 8 }, cardIndex: 0 }));
  assert.equal(ok, true);
  for (let i = 0; i < 6 && match.skillBeats.length; i++) for (const b of match.skillBeats.splice(0)) combat.withEffectSource(P.O, b.fn);
  assert.equal(w.el, 'water', 'น้ำยาตั้งต้น = น้ำ');
  assert.equal(w.hits, 1, 'ยิงยาเป็นการโจมตี = ฟันลวด 1 ครั้ง');
});

test('สกิลที่ใส่ธาตุเองในโมดูล (ไม่มีฮุค skillElement): ธาตุแรกที่ผลใช้ = ลวดในพื้นที่ติดธาตุ · คนอื่นใช้ธาตุไม่นับ · จบตาแล้วเลิกจด', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['A', 'dummy', 2, 2], ['B', 'dummy', 11, 12]]);
  const w = wireH('K', 6, 5);
  // จำลองผลของสกิล A ที่คลุมช่อง (6,5) แล้วใส่ธาตุไฟเองหลังคลิป (ไม่มีคนในพื้นที่)
  Element.beginSkillTiles(P.A, [{ x: 6, y: 5 }, { x: 7, y: 5 }]);
  combat.withEffectSource(P.B, () => Element.withElement('bolt', () => {}));
  assert.equal(w.el, null, 'ธาตุของคนอื่นไม่นับ');
  combat.withEffectSource(P.A, () => Element.withElement('fire', () => {}));
  assert.equal(w.el, 'fire');
  combat.withEffectSource(P.A, () => Element.withElement('water', () => {}));
  assert.equal(w.el, 'fire', 'ครั้งเดียวต่อสกิล (ธาตุถัดไปของสกิลเดียวกันไม่ลงซ้ำ)');
  Element.beginSkillTiles(P.A, [{ x: 6, y: 5 }]);
  engine.setActor('A');
  engine.finishActor(); engine.clearPhaseTimer();
  combat.withEffectSource(P.A, () => Element.withElement('ice', () => {}));
  assert.equal(w.el, 'fire', 'จบตาแล้ว = เลิกจด');
});

test('ผ่าน useSkill จริง: สกิลพื้นที่ที่ไม่มีฮุค skillElement แต่ผลใส่ธาตุเอง = ลวดในพื้นที่ติดธาตุ', () => {
  const P = setup([['K', 'kyoichiro_yozakura', 6, 8], ['M', 'muimi', 6, 2]]);
  const w = wireH('K', 6, 5);
  const hook = HOOKS.muimi;
  const orig = { apply: hook.applyInstantSkill, el: hook.skillElement };
  hook.applyInstantSkill = (eng, p) => { eng.withElement('bolt', () => {}); return ''; }; // ใส่ธาตุเอง ไม่มีใครโดน
  hook.skillElement = () => null;
  try {
    engine.setActor('M');
    engine.useSkill('M', 'ultimate', [], { dir: 'down' });
  } finally { hook.applyInstantSkill = orig.apply; hook.skillElement = orig.el; }
  assert.equal(w.el, 'bolt');
});
