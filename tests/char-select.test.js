// เลือกตัวหลังเลือกโหมด (server/charSelect.js — ผู้ใช้สั่ง 2026-12-17)
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const lobby = require('../server/lobby.js');
const view = require('../server/view.js');
const { CHARACTERS, CHAR_BY_ID } = require('../characters');
const CS = require('../server/charSelect.js');
const { newPlayerRecord, dropPlayerNow } = require('../server/socket.js');

function room(n, mode = 'ffa', world = 'earth') {
  engine.clearPhaseTimer();
  for (const id of Object.keys(match.players)) delete match.players[id];
  for (let i = 0; i < n; i++) match.players['p' + i] = newPlayerRecord({ playerId: 'p' + i, sessionToken: 't' + i, socketId: null, name: 'P' + i, color: '#123456', pos: i + 1 });
  match.gameState = 'LOBBY';
  for (const p of Object.values(match.players)) p.ready = true;
  lobby.checkLobbyReady();
  assert.equal(match.gameState, 'TEAM_MODE');
  for (const id of Object.keys(match.players)) lobby.voteGameMode(id, mode, world);
  assert.equal(match.gameState, 'CHAR_SELECT');
  return match.players;
}
const seen = (viewer, id) => view.buildStateFor(viewer).players.find((p) => p.id === id);
const inMatch = () => !['LOBBY', 'TEAM_MODE', 'CHAR_SELECT'].includes(match.gameState);
test.afterEach(() => engine.clearPhaseTimer());
test.after(() => { engine.clearPhaseTimer(); for (const id of Object.keys(match.players)) delete match.players[id]; });

test('เข้าห้องโดยยังไม่มีตัวละคร: state ทุกหน้าก่อนเกมสร้างได้ · ยืนยันครบ = เริ่มทันทีด้วยตัวที่เลือก', () => {
  const P = room(2);
  assert.equal(P.p0.characterId, null);
  assert.ok(match.timeLeft > 0 && match.phaseTimerId, 'จับเวลา');
  CS.lock('p0', { characterId: 'ice_spike' });
  assert.equal(match.gameState, 'CHAR_SELECT');
  assert.equal(seen('p1', 'p0').pickLocked, true);
  CS.lock('p1', { characterId: 'muimi' });
  assert.ok(inMatch());
  assert.deepEqual([P.p0.characterId, P.p1.characterId], ['ice_spike', 'muimi']);
  assert.equal(P.p0.name, 'P0'); assert.equal(P.p0.customColor, '#123456'); assert.equal(P.p0.sessionToken, 't0');
  assert.ok(P.p0.alive && P.p0.pos && P.p0.hp > 0);
});

test('ความลับ: ffa ไม่เห็นตัวที่คนอื่นเลือก · duo เห็นเฉพาะเพื่อนร่วมทีม (สุ่มทีมก่อนเลือกตัว)', () => {
  room(2);
  CS.pick('p0', 'fern');
  assert.deepEqual(seen('p0', 'p0').pick, { id: 'fern', mode: null });
  assert.equal(seen('p1', 'p0').pick, null);
  const P = room(4, 'duo');
  const ids = Object.keys(P), mate = ids.find((id) => id !== 'p0' && P[id].teamId === P.p0.teamId), foe = ids.find((id) => P[id].teamId !== P.p0.teamId);
  CS.pick('p0', 'fern');
  assert.equal(seen(mate, 'p0').pick.id, 'fern');
  assert.equal(seen(foe, 'p0').pick, null);
  assert.ok(!JSON.stringify(seen(foe, 'p0')).includes('fern'), 'ไม่มีชื่อตัวหลุดไปทางไหนเลย');
  const teams = Object.fromEntries(ids.map((id) => [id, P[id].teamId]));
  for (const id of ids) CS.lock(id, { characterId: 'muimi' });
  assert.ok(inMatch());
  for (const id of ids) assert.equal(P[id].teamId, teams[id], 'ทีมไม่เปลี่ยน');
});

test('ตัว unique: ใครยืนยันก่อนได้ก่อน · ยกเลิกแล้วคนอื่นเลือกได้ · ยังไม่ยืนยัน = ไม่กันใคร', () => {
  const uniq = CHARACTERS.find((c) => c.unique && !c.locked && !c.hidden && c.difficulty !== 'boss').id;
  const P = room(3);
  CS.pick('p0', uniq);
  assert.deepEqual(CS.takenFor('p1'), []);
  assert.equal(CS.lock('p1', { characterId: uniq }), true);
  assert.deepEqual(view.buildStateFor('p0').takenChars, [uniq]);
  assert.equal(CS.lock('p0', { characterId: uniq }), false);
  assert.equal(P.p0.pickLocked, false);
  CS.lock('p1', { on: false });
  assert.equal(CS.lock('p0', { characterId: uniq }), true);
});

test('หมดเวลา: ตัวที่เลือกค้างไว้ = ใช้เลย · ไม่ได้เลือก/ถูกชิงไปแล้ว = สุ่มตัวปกติ', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const uniq = CHARACTERS.find((c) => c.unique && !c.locked && !c.hidden && c.difficulty !== 'boss').id;
  const P = room(4);
  CS.lock('p3', { characterId: uniq });
  CS.pick('p0', 'fern');
  CS.pick('p1', uniq);
  t.mock.timers.tick((match.timeLeft + 1) * 1000);
  assert.ok(inMatch());
  engine.clearPhaseTimer();
  t.mock.timers.reset();
  assert.equal(P.p0.characterId, 'fern');
  for (const id of ['p1', 'p2']) { const c = CHAR_BY_ID[P[id].characterId]; assert.ok(c && !c.unique && !c.hidden && c.difficulty !== 'boss', P[id].characterId); }
});

test('หลุดกันหมดตอนเลือกตัว: หมดเวลา = กลับห้องรอ ไม่เริ่มแมตช์ร้าง · ยังมีคนอยู่ = เริ่ม และเก็บที่คนหลุดไว้', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let P = room(2);
  P.p0.connected = P.p1.connected = false;
  t.mock.timers.tick((match.timeLeft + 1) * 1000);
  assert.equal(match.gameState, 'LOBBY');
  P = room(2);
  P.p1.connected = false;
  t.mock.timers.tick((match.timeLeft + 1) * 1000);
  assert.ok(inMatch());
  assert.equal(P.p1.connected, false);
  assert.ok(P.p1.pos);
  engine.clearPhaseTimer();
});

test('โหมดตัวละคร: โหมดที่เป็นตัวอื่น (ดิเอโก้ อสูรกาย) · โหมดไม่รู้จัก = โหมดแรก · id มั่ว/ตัวซ่อน = ไม่รับ', () => {
  const P = room(2);
  for (const bad of ['dummy_x', '__proto__', 'constructor', null, 5, 'emiliko']) assert.equal(CS.lock('p0', { characterId: bad }), false, String(bad));
  const d = CHAR_BY_ID.diego_alt, alt = d.modes.find((m) => m.char);
  CS.lock('p0', { characterId: 'diego_alt', mode: 'มั่ว' });
  assert.equal(P.p0.pick.mode, d.modes[0].key);
  CS.lock('p0', { on: false });
  CS.lock('p0', { characterId: 'diego_alt', mode: alt.key });
  CS.lock('p1', { characterId: 'ice_spike' });
  assert.equal(P.p0.characterId, alt.char);
  assert.deepEqual(P.p0.lastPick, { id: 'diego_alt', mode: alt.key }, 'อีกรอบ = การ์ดใบเดิม โหมดเดิม');
});

test('เปลี่ยนตัวระหว่างแมตช์: ข้อมูลของตัวก่อนไม่ตกค้าง · ปุ่มรับการ์ดอัตโนมัติคงไว้', () => {
  const P = room(2);
  CS.lock('p0', { characterId: 'celine' }); CS.lock('p1', { characterId: 'ice_spike' });
  engine.clearPhaseTimer();
  P.p0.autoTakeCard = true; P.p0.leftoverFromCeline = 1;
  match.gameState = 'GAMEOVER';
  lobby.rematchVote('p0'); lobby.rematchVote('p1');
  assert.equal(match.gameState, 'CHAR_SELECT');
  assert.equal(P.p0.pick.id, 'celine');
  CS.lock('p0', { characterId: 'roland' }); CS.lock('p1', { characterId: 'ice_spike' });
  engine.clearPhaseTimer();
  assert.equal(P.p0.characterId, 'roland');
  assert.equal(P.p0.leftoverFromCeline, undefined);
  assert.equal(P.p0.autoTakeCard, true);
  assert.ok(!seen('p0', 'p0').celine);
});

test('ย้อนกลับ = เลือกโหมดใหม่ นาฬิกาหยุด · คนออก/หลุดนาน = กลับห้องรอ · เล่นคนเดียวไม่จับเวลา', () => {
  const P = room(3);
  CS.back();
  assert.equal(match.gameState, 'TEAM_MODE');
  assert.equal(match.phaseTimerId, null);
  assert.equal(P.p0.pick, null);
  room(3);
  match.players.p2.connected = false;
  dropPlayerNow('p2');
  assert.equal(match.gameState, 'LOBBY');
  assert.equal(match.phaseTimerId, null);
  assert.equal(match.timeLeft, 0);
  assert.ok(Object.values(match.players).every((p) => !p.ready && !p.pick));
  room(1);
  assert.equal(match.phaseTimerId, null);
  CS.lock('p0', { characterId: 'muimi' });
  assert.ok(inMatch());
});
