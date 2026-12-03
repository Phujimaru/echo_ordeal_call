// โหมดทีม (duo/trio): เพื่อนร่วมทีมเห็นแต้มการ์ดกันตลอดเวลา — ศัตรูยังถูกซ่อน
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');

const mk = (id, pos, teamId) => ({ id, name: id, position: pos, characterId: 'dummy', alive: true, connected: true, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, inventory: [], teamId });
function setup(mode) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = mk('A', 1, 'A');
  engine.players.B = mk('B', 2, 'A');
  engine.players.C = mk('C', 3, 'B');
  engine.setGameMode(mode);
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  const score = (viewer, id) => engine.buildStateFor(viewer).players.find((p) => p.id === id).score;
  return score;
}
test.after(() => { engine.clearPhaseTimer(); engine.setGameMode('ffa'); for (const id of Object.keys(engine.players)) delete engine.players[id]; });

// ระบบการ์ดใหม่ (2026-12-03): ไม่มีช่วงจั่วแล้ว · แต้มรวม = ความเร็วที่ใช้จัดลำดับเดิน = ทุกคนเห็น (speed/score)
//  แต่ "ใบการ์ด" ในมือยังเห็นเฉพาะเจ้าของ (เพื่อนร่วมทีมเห็นแค่แต้ม)
for (const mode of ['ffa', 'duo', 'trio']) {
  test(`${mode}: เห็นความเร็วของทุกคน · เห็นใบการ์ดเฉพาะของตัวเอง`, () => {
    const score = setup(mode);
    const pub = (viewer, id) => engine.buildStateFor(viewer).players.find((p) => p.id === id);
    assert.equal(engine.gameState, 'ORDER');
    assert.notEqual(score('A', 'B'), null);
    assert.notEqual(score('A', 'C'), null);
    assert.equal(pub('A', 'C').speed, 4);
    assert.ok(Array.isArray(pub('A', 'A').cards));
    assert.equal(pub('A', 'B').cards, null);
    assert.equal(pub('C', 'A').cards, null);
  });
}
