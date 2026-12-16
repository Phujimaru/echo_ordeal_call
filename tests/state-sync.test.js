// ส่งสถานะเฉพาะส่วนที่เปลี่ยน (server/stateSync.js ↔ client/src/stateSync.js): ประกอบกลับได้เท่าก้อนเต็มเสมอ
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const Sync = require('../server/stateSync.js');

const plain = (o) => JSON.parse(JSON.stringify(o));
const fakeSocket = () => ({ data: {}, sent: [], emit(ev, v) { this.sent.push([ev, plain(v)]); } });
const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
const realStart = timers.startPhaseTimer;
let pending = null;
test.before(() => { timers.startPhaseTimer = (s, fn) => { pending = fn; match.phaseTimerId = 1; match.timeLeft = Math.ceil(s); }; });
test.after(() => { timers.startPhaseTimer = realStart; engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id]; });

test('เล่นจริงหลายตา: ฝั่งผู้เล่นประกอบสถานะได้ตรงกับก้อนเต็มทุกครั้ง · ก้อนต่อๆ ไปเล็กกว่ามาก', async () => {
  const { applyPatch } = await import('../client/src/stateSync.js');
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  ['kate', 'ophy', 'ice_spike'].forEach((c, i) => { engine.players[`p${i}`] = blank(`p${i}`, c, i + 1); });
  engine.setGameMode('ffa'); engine.startMatch(); engine.setJourneyArea(1);
  const s = fakeSocket(); Sync.enable(s);
  let client = null, full = 0, patches = 0, bytes = 0;
  const step = () => {
    const now = engine.buildStateFor('p0');
    s.sent.length = 0;
    Sync.send(s, now);
    for (const [ev, v] of s.sent) {
      if (ev === 'state') { client = v; full = JSON.stringify(v).length; } else { client = applyPatch(client, v); patches++; bytes += JSON.stringify(v).length; }
    }
    const { _seq, ...got } = client;
    assert.deepEqual(got, plain(now));
  };
  step();
  for (let i = 0; i < 60 && match.gameState !== 'GAMEOVER'; i++) {
    const p = match.players[match.actorId];
    if (match.gameState === 'ACTION' && p && p.pos && i % 3) engine.moveTo(p.id, p.pos.x + (i % 2 ? 1 : -1), p.pos.y);
    else if (match.gameState === 'ACTION' && p) engine.waitAction(p.id);
    else if (pending) { const fn = pending; pending = null; fn(); }
    step();
  }
  assert.ok(patches > 20);
  assert.ok(bytes / patches < full / 4, `เฉลี่ย ${Math.round(bytes / patches)} จาก ${full}`);
});

test('ไม่มีอะไรเปลี่ยน = ไม่ส่ง · ส่วนที่ไม่เปลี่ยนเป็นอ็อบเจกต์เดิม · ขอใหม่ = เต็มก้อน · เครื่องเก่า = เต็มก้อนเสมอ', async () => {
  const { applyPatch } = await import('../client/src/stateSync.js');
  const s = fakeSocket(); Sync.enable(s);
  const st = (hp, extra) => ({ gameState: 'ACTION', log: ['x'], ...extra, players: [{ id: 'a', hp }, { id: 'b', hp: 5 }] });
  Sync.send(s, st(5, { court: { on: 1 } }));
  Sync.send(s, st(5, { court: { on: 1 } }));
  assert.equal(s.sent.length, 1);
  const base = s.sent[0][1];
  Sync.send(s, st(4));
  const [ev, patch] = s.sent[1];
  assert.equal(ev, 'statePatch'); assert.equal(patch.b, base._seq);
  const next = applyPatch(base, patch);
  assert.equal(next.players[0].hp, 4); assert.equal('court' in next, false);
  assert.equal(next.players[1], base.players[1]); assert.equal(next.log, base.log);
  Sync.resync(s); Sync.send(s, st(4));
  assert.equal(s.sent[2][0], 'state'); assert.ok(s.sent[2][1]._seq > patch.n);
  const old = fakeSocket(); Sync.send(old, st(1)); Sync.send(old, st(1));
  assert.deepEqual(old.sent.map((x) => x[0]), ['state', 'state']);
});
