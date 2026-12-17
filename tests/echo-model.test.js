// เจ้าหญิง Echo ตัวเต็มบนกระดาน (characters/echo.js modelState · client board/standeeOf.js — ผู้ใช้ 2026-12-17)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const view = require('../server/view.js');
const echo = require('../characters/echo.js');
const P = (id, pos, characterId) => ({ id, name: id, position: pos, characterId, alive: true, connected: true, cards: [{ value: 1, color: 'red' }], statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null });
function setup(other = 'ice_spike') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.a = P('a', 1, 'echo'); engine.players.b = P('b', 2, other);
  engine.setGameMode('ffa'); engine.startMatch(); engine.clearPhaseTimer();
  return match.players;
}
const pub = (viewer, id) => view.buildStateFor(viewer).players.find((p) => p.id === id);
test.after(() => { engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id]; });

test('Echo ส่งภาพเต็มตัว · ตัวอื่นไม่ส่ง · สวมร่างใครก็ยังเป็นตัวเธอ · มืดบอด/มองไม่เห็น = ไม่ส่ง', async () => {
  const { standeeOf } = await import('../client/src/board/standeeOf.js');
  const M = setup();
  assert.equal(standeeOf(pub('b', 'a')), echo.MODEL.idle);
  assert.equal(pub('a', 'b').echoModel, undefined);
  for (const id of ['roland', 'chaika', 'muimi', 'foxy', 'bamboo_kim', 'celine', 'ophy', 'kyoichiro_yozakura', 'tokisaki_kurumi']) {
    setup();
    echo.mimic(engine, match.players.a, id);
    engine.clearPhaseTimer();
    assert.equal(standeeOf(pub('b', 'a')), echo.MODEL.idle, id);
  }
  setup().b.statuses.shadowMask = 2;
  assert.equal(standeeOf(pub('b', 'a')), null);
  assert.ok(!JSON.stringify(pub('b', 'a')).includes('model_idle'));
  assert.ok(M);
});
test('ร่างที่กลายเป็นสัตว์ทับตัวเธอ (นกเพลิงโจชัว · ไดโนเสาร์ · ยาแปลงร่าง) · โคลน = โทนเงา', async () => {
  const { standeeOf } = await import('../client/src/board/standeeOf.js');
  const e = { echoModel: echo.modelState({ characterId: 'echo' }) };
  assert.equal(standeeOf(e), echo.MODEL.idle);
  assert.notEqual(standeeOf({ ...e, joshua: { bird: true } }), echo.MODEL.idle);
  assert.equal(standeeOf({ ...e, dino: { standee: '/x.webp' } }), '/x.webp');
  assert.equal(standeeOf({ ...e, dino: { standee: null } }), echo.MODEL.idle);
  assert.notEqual(standeeOf({ ...e, morph: 'chicken' }), echo.MODEL.idle);
  assert.equal(echo.modelState({ characterId: 'emiliko', echoClone: true }).standee, echo.MODEL.shadow);
  assert.equal(echo.modelState({ characterId: 'muimi' }), null);
});
test('ท่าหลายเฟรม (2 แถว ซ้าย/ขวา ไม่กลับภาพ): เดินวน · โดนตี/หลบเล่นครั้งเดียว · ท่าตีไล่ตาม steps · ไฟล์ครบ · โคลนใช้ชุดเงา', async () => {
  const fs = require('node:fs'), path = require('node:path');
  const { poseFrame, standeePose } = await import('../client/src/board/standeePose.js');
  const s = echo.modelState({ characterId: 'echo' }), clone = echo.modelState({ characterId: 'muimi', echoClone: true });
  assert.equal(s.dual, true);
  assert.ok(!s.faceLeft);
  assert.ok(Object.values(clone.poses).every((u) => u.includes('_shadow')));
  const u = { standeeAnim: s, hitT: 5000, dodgeT: 9000 };
  assert.deepEqual([5000, 5300].map((n) => poseFrame(u, 'hit', n)), [0, 1]);
  assert.deepEqual([0, 150, 300, 450, 600].map((n) => poseFrame(u, 'move', n)), [0, 1, 2, 3, 0]);
  assert.equal(standeePose(u, 5100, false), 'hit');
  assert.equal(standeePose(u, 5600, false), null);
  // ท่าตี (กวาดมือ): ภาพเงื้อ → เริ่มกวาด → ฟัน (ค้างถึงหลังปะทะ 0.45) → คืนท่า
  const a = { standeeAnim: s, atkT: 1000 };
  assert.deepEqual([1000, 1200, 1400, 1500, 1800].map((n) => poseFrame(a, 'atk', n)), [0, 1, 2, 2, 3]);
  assert.equal(standeePose(a, 2000, false), 'atk');
  assert.equal(standeePose(a, 2101, false), null);
  const root = [path.join(__dirname, '../client/public'), 'C:/Echo/client/public'].find((r) => fs.existsSync(path.join(r, 'characters/echo/model_idle.webp')));
  if (root) for (const f of [s.standee, clone.standee, ...Object.values(s.poses), ...Object.values(clone.poses)]) assert.ok(fs.existsSync(path.join(root, f)), f);
});
test('กะพริบตาตอนยืน: หลับสั้นๆ เป็นระยะ ไม่ค้าง', async () => {
  const { blinkFrame, BLINK_EVERY } = await import('../client/src/board/standeePose.js');
  assert.equal(echo.modelState({ characterId: 'echo' }).blink, true);
  let shut = 0; for (let t = 0; t < BLINK_EVERY; t += 10) shut += blinkFrame('p1', t) * 10;
  assert.ok(shut >= 130 && shut <= 150, String(shut));
});
test('ท่าไดอารี่/ล้ม: สวมร่าง = castAt เปลี่ยน (โคลนไม่ส่ง) · เปิดไดอารี่ 4 จังหวะ · ล้ม = คุกเข่า → นั่ง', async () => {
  const { poseFrame, standeePose, standeeAnimOf } = await import('../client/src/board/standeePose.js');
  setup();
  const before = echo.modelState(match.players.a).castAt;
  echo.mimic(engine, match.players.a, 'roland');
  engine.clearPhaseTimer();
  const s = echo.modelState(match.players.a);
  assert.ok(s.castAt && s.castAt !== before);
  assert.equal(pub('b', 'a').echoModel.castAt, s.castAt);
  assert.equal(echo.modelState({ characterId: 'emiliko', echoClone: true, echoQ: { mimicAt: 9 } }).castAt, 0);
  const a = standeeAnimOf(s), u = { standeeAnim: a, castT: 1000, downT: 0 };
  assert.deepEqual([1000, 1500, 2000, 2700].map((n) => poseFrame(u, 'cast', n)), [0, 1, 2, 3]);
  assert.equal(standeePose(u, 1500, false), 'cast');
  assert.equal(standeePose(u, 1500, true), 'move', 'เดินระหว่างเปิดไดอารี่ = ท่าเดิน');
  assert.equal(standeePose({ ...u, hitT: 1400 }, 1500, false), 'hit');
  assert.equal(standeePose(u, 3001, false), null);
  const d = { standeeAnim: a, downT: 500, hitT: 490 };
  assert.equal(standeePose(d, 600, false), 'down');
  assert.deepEqual([500, 1000].map((n) => poseFrame(d, 'down', n)), [0, 1]);
});
test('ขยับต่อเนื่องระหว่างเฟรม: ไม่กระตุก (ต่างกันทีละนิดต่อ 16 ms) · เท้านิ่ง · จบท่ากลับที่เดิม', async () => {
  const { poseMotion, rowSway, standeeAnimOf } = await import('../client/src/board/standeePose.js');
  const a = standeeAnimOf(echo.modelState({ characterId: 'echo' }));
  assert.equal(a.sway, true);
  const T = { atk: 'atkT', hit: 'hitT', dodge: 'dodgeT', cast: 'castT', down: 'downT' };
  for (const [k, f] of Object.entries(T)) {
    const u = { id: 'p1', standeeAnim: a, [f]: 1000 }, ms = a.poseMs[k];
    let last = poseMotion(u, k, 1000);
    for (let t = 1016; t <= 1000 + ms; t += 16) {
      const m = poseMotion(u, k, t);
      for (const q of ['dx', 'dy', 'lean', 'sx', 'sy']) { assert.ok(Number.isFinite(m[q])); assert.ok(Math.abs(m[q] - last[q]) < 0.03, k + ' ' + q + ' ' + t); }
      last = m;
    }
    for (const q of ['dx', 'dy', 'lean']) assert.ok(Math.abs(last[q]) < 0.02, k + ' จบที่ ' + q + ' ' + last[q]);
  }
  for (let t = 0; t < 2000; t += 50) { assert.ok(rowSway(0.95, t, 0.02) === 0); assert.ok(Math.abs(rowSway(0.8, t, 0.02)) <= 0.02); }
});
