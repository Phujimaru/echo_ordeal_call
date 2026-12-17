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
