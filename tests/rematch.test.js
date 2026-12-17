// เล่นอีกรอบ (server/lobby.js rematchVote): ผู้เล่นที่ยังต่ออยู่กดครบ = หน้าเลือกตัวโหมด/โลกเดิม (ตัวเดิมเลือกค้างไว้) → ยืนยันครบ = เริ่ม · คนที่หลุดถูกตัดออก
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const lobby = require('../server/lobby.js');
const CharSelect = require('../server/charSelect.js');

function setup(chars, mode = 'ffa') {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  chars.forEach((ch, i) => {
    engine.players['p' + i] = {
      id: 'p' + i, name: 'P' + i, position: i + 1, characterId: ch, alive: true, connected: true,
      cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
    };
  });
  engine.setGameMode(mode);
  engine.startMatch(); require("./cardHelper").stockHands();
  engine.clearPhaseTimer();
  match.gameState = 'GAMEOVER';
  return Object.values(engine.players);
}
test.after(() => { engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id]; });

test('กดครบทุกคน = เริ่มแมตช์ใหม่ · ยังไม่ครบ = รอ · กดซ้ำ = ยกเลิก', () => {
  setup(['muimi', 'fern', 'celine']);
  lobby.rematchVote('p0');
  lobby.rematchVote('p1');
  assert.equal(match.gameState, 'GAMEOVER');
  lobby.rematchVote('p1');
  assert.equal(match.players.p1.rematch, false);
  lobby.rematchVote('p1');
  lobby.rematchVote('p2');
  assert.equal(match.gameState, 'CHAR_SELECT');
  assert.deepEqual(Object.values(match.players).map((p) => p.pick.id), ['muimi', 'fern', 'celine'], 'ตัวเดิมเลือกค้างไว้');
  CharSelect.lock('p0', { characterId: 'muimi' });
  CharSelect.lock('p1', { characterId: 'ice_spike' });
  CharSelect.lock('p2', { characterId: 'celine' });
  engine.clearPhaseTimer();
  assert.ok(!['GAMEOVER', 'LOBBY', 'CHAR_SELECT'].includes(match.gameState));
  assert.equal(match.players.p1.characterId, 'ice_spike', 'เปลี่ยนตัวได้');
  assert.equal(match.gameMode, 'ffa');
  assert.ok(Object.values(match.players).every((p) => !p.rematch));
  assert.ok(Object.values(match.players).every((p) => p.alive && p.pos));
});

test('คนที่หลุดไม่ต้องกด และถูกตัดออกจากแมตช์ใหม่', () => {
  setup(['muimi', 'fern', 'celine']);
  match.players.p2.connected = false;
  lobby.rematchVote('p0');
  lobby.rematchVote('p1');
  engine.clearPhaseTimer();
  assert.equal(match.players.p2, undefined);
  assert.notEqual(match.gameState, 'LOBBY');
  assert.equal(Object.keys(match.players).length, 2);
});

test('นอกหน้าจบเกม = ไม่ทำอะไร', () => {
  setup(['muimi', 'fern']);
  match.gameState = 'ACTION';
  lobby.rematchVote('p0');
  assert.ok(!match.players.p0.rematch);
});

test('สรุปผลแมตช์: ดาเมจที่ทำ/รับ · ล้ม · สกิล — นับที่เจ้าของ · เริ่มแมตช์ใหม่ล้าง', () => {
  const Stats = require('../server/matchStats.js');
  const combat = require('../server/combat.js');
  setup(['muimi', 'fern']);
  match.gameState = 'ACTION';
  Stats.reset();
  const [a, b] = Object.values(match.players);
  match.effectSourceId = a.id;
  combat.loseHp(b); combat.loseHp(b);
  Stats.onSkill(a);
  combat.instantDeath(b);
  match.effectSourceId = null;
  const s = Stats.publicStats();
  assert.equal(s[a.id].dealt, 2);
  assert.equal(s[b.id].taken, 2);
  assert.equal(s[a.id].kills, 1);
  assert.equal(s[a.id].skills, 1);
  engine.startMatch(); require("./cardHelper").stockHands(); engine.clearPhaseTimer();
  assert.deepEqual(Stats.publicStats(), {});
});
