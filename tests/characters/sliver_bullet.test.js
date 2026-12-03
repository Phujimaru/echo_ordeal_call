// นักบินปริศนา (sliver_bullet) — เปลี่ยนชิ้นส่วน / Beam Magnum / ซุ่มโจมตี (ล่องหน) บนกระดาน (GRID_PLAN §7.5)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../../server.js');
const pilot = require('../../characters/sliver_bullet.js');
const { CHAR_BY_ID } = require('../../characters.js');
const match = require('../../server/match.js');
const action = require('../../server/phases/action.js');
const Visibility = require('../../server/visibility.js');

const realRandom = Math.random;
const blank = (id, characterId, position, teamId = null) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId,
});
// list = [[id, characterId, x, y, teamId?], ...] — แถว y = 5 ของภูมิภาค I เป็นพื้นโล่งทั้งแถว
function setup(list, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  list.forEach(([id, ch, , , team], i) => { engine.players[id] = blank(id, ch, i + 1, team || null); });
  engine.setGameMode(mode);
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  for (const [id, , x, y] of list) {
    const p = engine.players[id];
    p.pos = { x, y }; p.skillPoints = 8; p.skillUsedRound = false; p.shield = 0;
    p.statuses = {}; p.statusAmt = {};
  }
  return engine.players;
}
const view = (viewerId, id) => engine.buildStateFor(viewerId).players.find((p) => p.id === id);

const saved = {
  triggerCutscene: engine.triggerCutscene, queueCutscene: engine.queueCutscene, skillFlash: engine.skillFlash,
  notifyTransform: engine.notifyTransform, sfx: engine.sfx, boardFx: engine.boardFx,
};
const calls = { queue: [], notice: [], sfx: [], fx: [] };
test.before(() => {
  engine.triggerCutscene = () => {};
  engine.queueCutscene = (p, key, onlyFor) => calls.queue.push({ key, onlyFor });
  engine.skillFlash = () => {};
  engine.notifyTransform = (p, key, onlyFor) => calls.notice.push({ key, onlyFor });
  engine.sfx = (sound, onlyFor) => calls.sfx.push({ sound, onlyFor });
  engine.boardFx = (event, payload) => calls.fx.push({ event, payload });
});
test.after(() => { Object.assign(engine, saved); for (const id of Object.keys(engine.players)) delete engine.players[id]; });
test.beforeEach(() => { for (const k of Object.keys(calls)) calls[k] = []; });
test.afterEach(() => { Math.random = realRandom; engine.setGameMode('ffa'); engine.clearPhaseTimer(); });

test('ข้อมูล: พลังชีวิต 5 · เกราะ 2 (+3/+2 ค่าสถานะเพิ่มทุกตัว = 8/4) · ท่าไม้ตายกล่องของลาพลัส · ตีปกติระยะ 1–4 · Beam Magnum แนว 8×1 (สกิลโจมตี) · unique', () => {
  const ch = CHAR_BY_ID.sliver_bullet;
  assert.equal(ch.ultimate.cost, 6);
  assert.equal(ch.ultimate.area.kind, 'tile');
  assert.equal(ch.unique, true);
  assert.deepEqual(ch.basic.area, { kind: 'self' });
  assert.deepEqual(ch.secondary.area, { kind: 'line', len: 8, width: 1, hostile: true });
  assert.deepEqual(ch.range, [1, 4]);
  assert.equal(pilot.attackBeam({ characterId: 'sliver_bullet' }), ch.range[1], 'ลำแสงตีปกติยาวเท่าระยะตี');
  assert.match(ch.secondary.desc, /8×1/);
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 5, 5], ['C', 'dummy', 9, 5]]);
  assert.equal(engine.maxHpOf(P.S), 8);
  assert.equal(engine.maxArmorOf(P.S), 4);
  assert.equal(P.S.hp, 8);
  assert.equal(P.S.armor, 4);
  assert.equal(P.S.sliver.arm, true, 'เริ่มเกมมีแขน');
  assert.equal(engine.maxHpOf(P.B), 10, 'ตัวอื่นยังเท่าเดิม');
});

test('ซุ่มโจมตี: ffa 3 คนขึ้นไป = เริ่มเกมล่องหน · ศัตรูได้ pos null และเล็ง/ตีไม่ได้ · ตัวเองเห็นแบบโปร่งแสง', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 6, 5], ['C', 'dummy', 9, 5]]);
  assert.equal(P.S.sliver.hidden, true);
  const fromB = view('B', 'S');
  assert.equal(fromB.pos, null);
  assert.equal(fromB.sliver, undefined, 'ศัตรูไม่รู้สถานะล่องหน/แขน');
  assert.equal(fromB.veiled, false);
  const self = view('S', 'S');
  assert.deepEqual(self.pos, { x: 5, y: 5 });
  assert.equal(self.sliver.hidden, true);
  assert.equal(self.veiled, true);
  engine.setActor('B');
  assert.equal(engine.attackTarget('B', 'S'), false, 'ตีคนที่มองไม่เห็นไม่ได้');
  assert.equal(engine.buildStateFor('B').forecast.S, undefined);
});

test('ซุ่มโจมตี: ffa เหลือ 2 คน / โหมด duo = ไม่ล่องหน · มีคนตายจนเหลือ 2 = ปรากฏตัว', () => {
  let P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 6, 5]]);
  assert.equal(P.S.sliver.hidden, false);
  P = setup([['S', 'sliver_bullet', 1, 5, 't1'], ['A', 'dummy', 3, 5, 't1'], ['B', 'dummy', 8, 5, 't2'], ['C', 'dummy', 10, 5, 't2']], 'duo');
  assert.equal(P.S.sliver.hidden, false, 'duo เพื่อนร่วมทีมมีแค่ 1');
  P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 7, 5], ['C', 'dummy', 9, 5]]);
  assert.equal(P.S.sliver.hidden, true);
  engine.instantDeath(P.C);
  assert.equal(P.S.sliver.hidden, false);
  assert.deepEqual(view('B', 'S').pos, { x: 5, y: 5 });
});

// ผู้ใช้ตัดสิน "ข้อมูลอื่นซ่อน": ศัตรูที่มองไม่เห็นไม่รู้เลือด/เกราะ/แต้ม/แขน/สถานะ — เปลี่ยนชิ้นส่วนลับๆ แล้วมุมมองศัตรูไม่ขยับ
test('ซุ่มโจมตี: ศัตรูไม่เห็นข้อมูลอื่น · เปลี่ยนชิ้นส่วนระหว่างล่องหน = มุมมองศัตรูไม่เปลี่ยน · เพื่อน/ตัวเองเห็นครบ · ปรากฏตัวแล้วเห็นครบ', () => {
  const P = setup([
    ['S', 'sliver_bullet', 1, 5, 't1'], ['A', 'dummy', 3, 5, 't1'], ['A2', 'dummy', 4, 5, 't1'],
    ['B', 'dummy', 8, 5, 't2'], ['C', 'dummy', 10, 5, 't2'], ['D', 'dummy', 12, 5, 't2'],
  ], 'trio');
  assert.equal(P.S.sliver.hidden, true, 'trio เพื่อน 2 คน = ล่องหน');
  P.S.hp = 2; P.S.statuses.regen = 2;
  engine.setActor('S');
  const enemyBefore = view('B', 'S');
  assert.equal(enemyBefore.pos, null);
  for (const k of ['hp', 'maxHp', 'armor', 'maxArmor', 'shield']) assert.equal(enemyBefore[k], null, k);
  assert.equal(enemyBefore.skillPoints, -1);
  assert.deepEqual(enemyBefore.statuses, {});
  assert.equal(enemyBefore.sliver, undefined);
  assert.equal(enemyBefore.skillLocks, undefined);
  assert.equal(enemyBefore.character.basic.cost, CHAR_BY_ID.sliver_bullet.basic.cost, 'ราคาตั้งต้น (ราคาจริงบอกว่ามีแขน)');
  const mateBefore = view('A', 'S');
  assert.equal(mateBefore.hp, 2);
  assert.equal(mateBefore.sliver.hidden, true);
  assert.equal(mateBefore.character.basic.cost, 3);
  engine.useSkill('S', 'basic');
  assert.equal(P.S.hp, 4);
  assert.deepEqual(view('B', 'S'), enemyBefore, 'ศัตรูไม่เห็นอะไรเปลี่ยน');
  assert.equal(view('A', 'S').hp, 4, 'เพื่อนร่วมทีมเห็น');
  assert.equal(view('A', 'S').skillPoints, 5);
  const self = view('S', 'S');
  assert.equal(self.hp, 4);
  assert.equal(self.skillPoints, 5);
  assert.equal(self.sliver.arm, true);
  assert.deepEqual(self.skillLocks.basic, { locked: false, free: true }, 'ไม่กินโควตา (client: giftFree)');
  // ยิง Beam Magnum = ปรากฏตัว → ศัตรูเห็นครบ
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  const enemyAfter = view('B', 'S');
  assert.deepEqual(enemyAfter.pos, { x: 1, y: 5 });
  assert.equal(enemyAfter.hp, 4);
  assert.equal(enemyAfter.skillPoints, 1);
  assert.equal(enemyAfter.sliver.arm, false);
  assert.equal(enemyAfter.statuses.regen, 2);
});

test('ซุ่มโจมตี: นักบินตายระหว่างล่องหน = เลิกล่องหนเงียบๆ (ไม่มีบันทึกปรากฏตัว)', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 7, 5], ['C', 'dummy', 9, 5]]);
  assert.equal(P.S.sliver.hidden, true);
  match.lastLog = [];
  engine.instantDeath(P.S);
  assert.equal(P.S.alive, false);
  assert.equal(P.S.sliver.hidden, false);
  assert.ok(!match.lastLog.some((l) => l.includes('ปรากฏตัวบนสนาม')), match.lastLog.join(' | '));
});

test('ซุ่มโจมตี: ตีปกติ = ปรากฏตัว 2 เทิร์น (เทิร์นนี้ + เทิร์นหน้า) แล้วล่องหนอีกครั้ง', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 6, 5], ['C', 'dummy', 9, 5]]);
  engine.setRoundNumber(3);
  engine.setActor('S');
  assert.equal(engine.attackTarget('S', 'B'), true);
  engine.clearPhaseTimer();
  assert.equal(P.S.sliver.hidden, false);
  assert.deepEqual(view('B', 'S').pos, { x: 5, y: 5 });
  assert.equal(view('B', 'S').sliver.revealLeft, 2);
  engine.setRoundNumber(4); pilot.refresh(engine);
  assert.equal(P.S.sliver.hidden, false, 'เทิร์นหน้ายังปรากฏ');
  assert.equal(view('B', 'S').sliver.revealLeft, 1);
  engine.setRoundNumber(5); pilot.refresh(engine);
  assert.equal(P.S.sliver.hidden, true, 'ครบ 2 เทิร์น = ล่องหนอีกครั้ง');
});

test('ซุ่มโจมตี: โดนสกิลโจมตีแบบพื้นที่ = ปรากฏ 2 เทิร์น · ปรากฏอยู่แล้วโดนอีก = ไม่นับเพิ่ม · ตีเองระหว่างปรากฏ = นับใหม่', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['M', 'muimi', 4, 5], ['C', 'dummy', 12, 5]]);
  engine.setRoundNumber(3);
  Math.random = () => 0.99; // ไม่หลบ
  engine.setActor('M');
  engine.useSkill('M', 'ultimate', [], { dir: 'right' });
  assert.equal(P.S.sliver.hidden, false, 'อยู่ในแนวคลื่นดาบ = ปรากฏตัว');
  assert.ok(P.S.hp + P.S.armor < 8 + 4, 'โดนดาเมจจริง');
  assert.equal(P.S.sliver.revealUntil, 4);
  // เทิร์นหน้า โดนอีก = ไม่ต่อเวลา
  engine.setRoundNumber(4);
  pilot.onReveal(engine, P.S, 'hit');
  assert.equal(P.S.sliver.revealUntil, 4);
  // ตีเองระหว่างปรากฏ = นับ 2 เทิร์นใหม่
  pilot.onReveal(engine, P.S, 'act');
  assert.equal(P.S.sliver.revealUntil, 5);
});

// บันทึก: ดาเมจลงก่อน แล้วค่อยปรากฏตัว (logCut ชี้หลังบรรทัดนั้น) — ผู้โจมตีต้องยังเห็นบรรทัดดาเมจของตัวเอง
test('ซุ่มโจมตี: สกิลพื้นที่โดนจนปรากฏตัว = ผู้ใช้ยังเห็นบรรทัดที่ตัวเองก่อในตานี้ · บรรทัดก่อนตานี้/คนอื่นยังถูกตัด', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['M', 'muimi', 4, 5], ['C', 'dummy', 12, 5]]);
  P.S.name = 'นักบินทดสอบ';
  engine.setRoundNumber(3);
  Math.random = () => 0.99; // ไม่หลบ
  match.lastLog = ['🛩️ นักบินทดสอบ แอบซ่อมเครื่องก่อนตาของมุยมิ'];
  match.turnOrder = ['M'];
  match.actorIndex = -1;
  action.nextActor(); // เริ่มตาของ M (จดจุดเริ่มตาในบันทึก)
  engine.clearPhaseTimer();
  assert.equal(match.actorId, 'M');
  engine.useSkill('M', 'ultimate', [], { dir: 'right' });
  assert.equal(P.S.sliver.hidden, false, 'ปรากฏตัว');
  const reveal = match.lastLog.findIndex((l) => l.includes('ปรากฏตัวบนสนาม'));
  const own = match.lastLog.slice(1, reveal).filter((l) => l.includes('นักบินทดสอบ'));
  assert.ok(own.length, 'มีบรรทัดดาเมจที่มีชื่อนักบินก่อนปรากฏตัว');
  const forM = Visibility.filterLog(match.lastLog, P.M);
  for (const l of own) assert.ok(forM.includes(l), `ผู้ใช้เห็น: ${l}`);
  assert.ok(!forM.includes(match.lastLog[0]), 'บรรทัดก่อนตาของผู้ใช้ยังถูกตัด');
  const forC = Visibility.filterLog(match.lastLog, P.C);
  for (const l of own) assert.ok(!forC.includes(l), `คนอื่นไม่เห็น: ${l}`);
  assert.ok(forC.includes(match.lastLog[reveal]), 'บรรทัดปรากฏตัวทุกคนเห็น');
});

test('ซุ่มโจมตี: ศัตรูเดินชน = หยุดก่อนถึง การเดินจบ (ยังตีได้) และนักบินปรากฏตัว', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 2, 5], ['C', 'dummy', 12, 12]]);
  engine.setActor('B');
  assert.equal(engine.moveTo('B', 6, 5), true, 'วางเส้นทางทะลุช่องที่มองไม่เห็นได้');
  assert.deepEqual(P.B.pos, { x: 4, y: 5 }, 'หยุดช่องก่อนชน');
  assert.equal(engine.action.locked, true, 'ย้อน/เดินต่อไม่ได้');
  assert.equal(engine.moveTo('B', 4, 6, { step: true }), false);
  assert.equal(P.S.sliver.hidden, false, 'ถูกพบ');
  assert.equal(engine.attackTarget('B', 'S'), true, 'ยังตีได้');
});

test('เปลี่ยนชิ้นส่วน: มีแขน 3 แต้ม ฟื้น 2 · ไม่มีแขน 2 แต้ม ได้แขน ฟื้น 1 · ไม่กินโควตา · ไม่ปรากฏตัว · คลิปครั้งแรกแล้วการ์ด+เสียง (เฉพาะตัวเองตอนล่องหน)', () => {
  const P = setup([['S', 'sliver_bullet', 5, 5], ['B', 'dummy', 8, 5], ['C', 'dummy', 12, 5]]);
  engine.setActor('S');
  assert.equal(view('S', 'S').character.basic.cost, 3);
  P.S.hp = 2;
  engine.useSkill('S', 'basic');
  assert.equal(P.S.skillPoints, 5);
  assert.equal(P.S.hp, 4);
  assert.equal(P.S.skillUsedRound, false, 'ไม่กินโควตา');
  assert.equal(P.S.sliver.hidden, true, 'ไม่ปรากฏตัว');
  assert.equal(engine.action.locked, true, 'ใช้สกิลแล้วเดินไม่ได้');
  assert.deepEqual(calls.queue, [{ key: 'sliverReload', onlyFor: ['S'] }]);
  P.S.sliver.arm = false;
  assert.equal(view('S', 'S').character.basic.cost, 2);
  engine.useSkill('S', 'basic');
  assert.equal(P.S.skillPoints, 3);
  assert.equal(P.S.hp, 5);
  assert.equal(P.S.sliver.arm, true);
  assert.equal(calls.queue.length, 1, 'คลิปเล่นครั้งเดียว');
  assert.deepEqual(calls.notice, [{ key: 'sliverReload', onlyFor: ['S'] }]);
  assert.deepEqual(calls.sfx, [{ sound: 'sliver_reload', onlyFor: ['S'] }]);
});

test('Beam Magnum: แนว 8×1 ทะลุศัตรูทุกคน ดาเมจ 4 (เกราะก่อน · ทอยหลบรายตัว) · เสียแขน · ปรากฏตัว · ไม่จบตา · ลำแสงบนกระดาน', () => {
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 4, 5], ['C', 'dummy', 9, 5], ['D', 'dummy', 10, 5]]);
  P.B.armor = 1; P.B.hp = 7;
  P.C.statuses.evade = 1; P.C.statusAmt.evade = 100; // หลบหลีก 100% = หลบพ้น
  Math.random = () => 0;
  engine.setActor('S');
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.S.skillPoints, 4);
  assert.equal(P.B.armor, 0);
  assert.equal(P.B.hp, 4, 'เกราะ 1 + เลือด 3');
  assert.equal(P.C.hp + P.C.armor, 15, 'หลบพ้น = ไม่โดน');
  assert.ok(!P.C.wasAttacked, 'หลบพ้น = ไม่มีผลโดนตี');
  assert.equal(P.D.hp + P.D.armor, 15, 'ช่องที่ 9 นอกแนว');
  assert.equal(P.S.sliver.arm, false);
  assert.equal(P.S.sliver.hidden, false);
  assert.equal(P.S.skillUsedRound, true);
  assert.deepEqual(calls.queue.map((c) => c.key), ['sliverBeam']);
  assert.deepEqual(calls.fx, [{ event: 'beamFx', payload: { from: { x: 1, y: 5 }, dir: 'right', len: 8, color: engine.colorOf(P.S) } }]);
  assert.deepEqual(calls.sfx.map((c) => c.sound), ['sliver_shot'], 'มีคลิปก็จบด้วยเสียงยิง');
  assert.equal(engine.gameState, 'ACTION', 'ไม่จบตา');
  assert.equal(engine.actorId, 'S');
  // ไม่มีแขน = กดไม่ได้ (ไม่เสียแต้ม) · ปุ่มล็อก
  P.S.skillUsedRound = false;
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.S.skillPoints, 4);
  assert.equal(view('S', 'S').skillLocks.secondary.locked, true);
  // ครั้งที่สอง: ไม่มีคลิป แต่ยังมีเสียงยิง + ลำแสง
  P.S.sliver.arm = true;
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(calls.queue.length, 1);
  assert.equal(calls.sfx.filter((c) => c.sound === 'sliver_shot').length, 2);
  assert.equal(calls.fx.length, 2);
});

test('Beam Magnum: ผู้ยิงติดแม่นยำ = ทะลุหลบหลีก 100%', () => {
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 4, 5], ['C', 'dummy', 12, 12]]);
  P.B.statuses.evade = 1; P.B.statusAmt.evade = 100;
  P.S.statuses.accurate = 1;
  Math.random = () => 0;
  engine.setActor('S');
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.B.hp + P.B.armor, 15 - 4);
});

test('Beam Magnum: ฆ่าได้ (หายจากกระดาน) · โหมดทีมไม่โดนเพื่อน · ไม่เลือกทิศ = กดไม่ได้', () => {
  let P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 3, 5], ['C', 'dummy', 12, 12]]);
  P.B.hp = 2; P.B.armor = 1;
  engine.setActor('S');
  engine.useSkill('S', 'secondary', []);
  assert.equal(P.S.skillPoints, 8, 'ไม่เลือกทิศ = ไม่เสียแต้ม');
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.B.alive, false);
  assert.equal(P.B.pos, null);
  P = setup([['S', 'sliver_bullet', 1, 5, 't1'], ['A', 'dummy', 3, 5, 't1'], ['B', 'dummy', 5, 5, 't2'], ['C', 'dummy', 12, 12, 't2']], 'duo');
  engine.setActor('S');
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.A.hp + P.A.armor, 15, 'เพื่อนไม่โดน');
  assert.equal(P.B.hp + P.B.armor, 11);
});

test('Beam Magnum: บันทึกดาเมจนับโล่ด้วย (ไม่ขึ้น -0)', () => {
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 3, 5], ['C', 'dummy', 5, 5]]);
  P.B.shield = 2;
  engine.setActor('S');
  match.lastLog = [];
  engine.useSkill('S', 'secondary', [], { dir: 'right' });
  assert.equal(P.B.shield, 0);
  assert.ok(match.lastLog.includes('💥 Beam Magnum → B -4 (ลดเกราะก่อน)'), match.lastLog.join(' | '));
  assert.ok(match.lastLog.includes('💥 Beam Magnum → C -4 (ลดเกราะก่อน)'), match.lastLog.join(' | '));
});

test('ตีปกติใช้เสียงยิงของนักบิน', () => {
  const attack = require('../../server/phases/attack.js');
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 2, 5]]);
  assert.equal(attack.attackSoundOf(P.S), 'sliver_shot');
});

test('ตีปกติ: ระยะ 1–4 ยิงจากที่ยืน (ห่าง 5 ตีไม่ได้) · ฉากตีเป็นลำแสงยาว 4 ช่อง', () => {
  const P = setup([['S', 'sliver_bullet', 1, 5], ['B', 'dummy', 5, 5], ['C', 'dummy', 6, 5]]);
  engine.setActor('S');
  engine.action.locked = true; // ล็อกการเดิน — ต้องตีจากช่องที่ยืนเท่านั้น
  assert.equal(engine.attackTarget('S', 'C'), false, 'ห่าง 5');
  assert.equal(engine.attackTarget('S', 'B'), true, 'ห่าง 4');
  engine.clearPhaseTimer();
  assert.equal(engine.lastAttack.byBeam, 4);
  assert.ok(P.B.hp + P.B.armor < 15);
  const D = setup([['D', 'dummy', 1, 5], ['E', 'dummy', 2, 5]]);
  engine.setActor('D');
  assert.equal(engine.attackTarget('D', 'E'), true);
  engine.clearPhaseTimer();
  assert.equal(engine.lastAttack.byBeam, 0, 'ตัวอื่นไม่มีลำแสง');
  assert.ok(D.E);
});
