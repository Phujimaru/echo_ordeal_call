// เจ้าหญิง Echo ผู้บรรยาย (client/src/narrator — ผู้ใช้สั่ง 2026-12-17)
const test = require('node:test');
const assert = require('node:assert/strict');
const load = async () => ({ ...(await import('../client/src/narrator/events.js')), createNarrator: await slowClock(), ...(await import('../client/src/narrator/lines.js')), ...(await import('../client/src/narrator/typing.js')) });
// นาฬิกาเดินทีละ 1 นาที = ไม่ติดช่วงเว้นระหว่างคำพูด (เทสต์จังหวะเวลาใช้ raw เอง)
async function slowClock() { const { createNarrator } = await import('../client/src/narrator/events.js'); return () => { const n = createNarrator(); let t = 0; return (s) => { const e = n(s, (t += 31000)); return e && e.kind === 'chat' ? null : e; }; }; } // ตัดบทคุยเล่นตอนเงียบออก
const P = (n, o = {}) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, alive: true, hp: 10, character: { id: 'muimi' }, ...(o[i] || {}) }));
const S = (o = {}) => ({ gameState: 'ACTION', gameMode: 'ffa', roundNumber: 1, cycle: 'day', journey: { area: 1 }, players: P(4), ...o });
const dead = (...ids) => Object.fromEntries(ids.map((i) => [i, { alive: false, hp: 0 }]));

test('ลำดับแมตช์: เปิด → คนแรกล้ม (ครั้งเดียว) → เหลือสองคน → ชนะ', async () => {
  const { createNarrator } = await load(); const n = createNarrator();
  assert.equal(n(S({ gameState: 'CHAR_SELECT' })), null);
  assert.equal(n(S({ gameState: 'CUTSCENE' })).kind, 'start');
  assert.equal(n(S()), null);
  assert.equal(n(S({ players: P(4, dead(1)) })).kind, 'firstDeath');
  assert.equal(n(S({ players: P(4, dead(1)) })), null);
  assert.equal(n(S({ players: P(4, dead(1, 2)) })).kind, 'lastTwo');
  const w = n(S({ gameState: 'GAMEOVER', players: P(4, dead(1, 2, 3)) }));
  assert.deepEqual([w.kind, w.name], ['win', 'P0']);
  assert.equal(n(S({ gameState: 'GAMEOVER', players: P(4, dead(1, 2, 3)) })), null);
  n(S({ gameState: 'CHAR_SELECT' })); n(S({ gameState: 'CUTSCENE' }));
  assert.equal(n(S({ gameState: 'GAMEOVER', players: P(4, dead(1, 2, 3)) })).kind, 'winStreak', 'ชนะสองรอบติด');
});
test('กลางคืน · เปลี่ยนภูมิภาคมาก่อนกลางคืน · ใต้ทะเล · ภูมิภาคที่ไม่มีบทเฉพาะ', async () => {
  const { createNarrator } = await load(); const n = createNarrator();
  n(S({ gameState: 'LOBBY' })); n(S());
  assert.equal(n(S({ cycle: 'night' })).kind, 'night');
  assert.equal(n(S({ cycle: 'night', journey: { area: 3 } })).kind, 'region3');
  assert.equal(n(S({ cycle: 'day', journey: { area: 47 } })).kind, 'region47');
  assert.equal(n(S({ cycle: 'day', journey: { area: 41 } })).kind, 'region41');
});
test('เข้ามากลางแมตช์ (รีเฟรช/ผู้ชม) = ไม่ย้อนพูดเรื่องเก่า', async () => {
  const { createNarrator } = await load(); const n = createNarrator();
  assert.equal(n(S({ players: P(4, dead(1, 2)), cycle: 'night' })), null);
  assert.equal(n(S({ players: P(4, dead(1, 2)), cycle: 'night' })), null);
  const m = createNarrator(); assert.equal(m(S({ gameState: 'GAMEOVER', players: P(4, dead(1, 2, 3)) })), null);
});
test('ทีม · Eos · Echo · เฉียดฉิว · ไม่มีผู้ชนะ · ร่างแยก/ตัวคู่ไม่นับเป็นผู้เล่น', async () => {
  const { createNarrator } = await load();
  const run = (over, pre = {}) => { const n = createNarrator(); n(S({ gameState: 'LOBBY' })); n(S(pre)); return n(S({ ...pre, gameState: 'GAMEOVER', ...over })); };
  assert.deepEqual([run({ winningTeamId: 'A' }, { gameMode: 'duo' }).kind, run({ winningTeamId: 'A' }, { gameMode: 'duo' }).team], ['winTeam', 'A']);
  assert.equal(run({ winningTeamId: 'A' }, { gameMode: 'eos' }).kind, 'winEos');
  assert.equal(run({ winningTeamId: null }, { gameMode: 'eos' }).kind, 'loseEos');
  assert.equal(run({ players: P(4, { 0: { hp: 1 }, ...dead(1, 2, 3) }) }).kind, 'winClose');
  assert.equal(run({ players: P(4, { 0: { character: { id: 'echo' } }, ...dead(1, 2, 3) }) }).kind, 'winEcho');
  assert.equal(run({ players: P(4, dead(0, 1, 2, 3)) }).kind, 'draw');
  const n = createNarrator(); n(S({ gameState: 'LOBBY' }));
  const extra = { id: 'x', name: 'x', alive: true, summon: { kind: 'clone' } };
  n(S({ players: [...P(4), extra] }));
  assert.equal(n(S({ players: [...P(4), { ...extra, alive: false }] })), null, 'ร่างแยกตาย ไม่ใช่คนแรกล้ม');
  const t = createNarrator(); t(S({ gameState: 'LOBBY' }));
  const team = (o) => P(4, { 0: { teamId: 'A', ...o[0] }, 1: { teamId: 'A', ...o[1] }, 2: { teamId: 'B', ...o[2] }, 3: { teamId: 'B', ...o[3] } });
  t(S({ gameMode: 'duo', players: team({}) }));
  t(S({ gameMode: 'duo', players: team({ 2: { alive: false } }) }));
  assert.equal(t(S({ gameMode: 'duo', players: team({ 1: { alive: false }, 2: { alive: false } }) })).kind, 'lastTwo');
});
test('ทุกหัวข้อมีประโยค ไม่เหลือช่องว่าง · ไม่ซ้ำจนครบกอง · ทุกเครื่องได้ลำดับเดียวกัน · ใช้ตัวแปรที่หัวข้อนั้นมีจริง', async () => {
  const { LINES, createPicker } = await load();
  const foeOk = new Set(['hit', 'crit', 'bigHit', 'dodge', 'parry', 'zeroHit']), nameOk = new Set([...foeOk, 'lowHp', 'skill', 'heal', 'buy', 'order', 'turn', 'card21', 'bust', 'joker', 'firstDeath', 'death', 'killStreak', 'revive', 'slow', 'rich', 'offline', 'back', 'win', 'winClose', 'winStreak', 'winEcho']);
  for (const [kind, pool] of Object.entries(LINES)) {
    assert.ok(pool.length >= 2, kind);
    for (const l of pool) { if (l.includes('{name}')) assert.ok(nameOk.has(kind), kind + l); if (l.includes('{foe}')) assert.ok(foeOk.has(kind), kind + l); if (l.includes('{team}')) assert.equal(kind, 'winTeam'); assert.ok(l.length <= 140, 'ยาวไป: ' + l); }
    const a = createPicker(), b = createPicker(), got = [];
    for (let i = 0; i < pool.length * 3; i++) { const x = a({ kind, seed: 's', name: 'ก', foe: 'ข', team: 'A' }); assert.equal(x, b({ kind, seed: 's', name: 'ก', foe: 'ข', team: 'A' })); assert.ok(!/[{}]/.test(x)); if (i) assert.notEqual(x, got[i - 1], kind); got.push(x); }
    assert.equal(new Set(got.slice(0, pool.length)).size, pool.length, kind);
  }
  assert.ok(createPicker()({ kind: 'win', seed: '1', name: '$&' }).includes('$&'));
  assert.ok(createPicker()({ kind: 'region50', seed: '1' }) && createPicker()({ kind: 'region99', seed: '1' }));
});
test('แซวการตี: คริ · แรง · หลบ · ปัด · ไม่เข้า · ไพ่ · เลือดน้อย — เรียกชื่อถูกคน', async () => {
  const { createNarrator } = await load();
  const pos = { pos: { x: 1, y: 1 } }, list = () => P(4, { 0: pos, 1: pos, 2: pos, 3: pos });
  const one = (o) => { const n = createNarrator(); n(S({ gameState: 'LOBBY' })); n(S({ players: list() })); return n(S({ players: list(), ...o })); };
  const hit = (o) => one({ gameState: 'ATTACKING', attack: { id: 9, byId: 'p0', targetId: 'p1', dmg: 2, ...o } });
  const is = (e, kind, name, foe) => assert.deepEqual([e && e.kind, e && e.name, e && e.foe], [kind, name, foe]);
  is(hit({ crit: true }), 'crit', 'P0', 'P1'); is(hit({ dmg: 6 }), 'bigHit', 'P0', 'P1'); is(hit({ dmg: 0 }), 'zeroHit', 'P0', 'P1');
  is(hit({ dodge: true, dmg: 0 }), 'dodge', 'P1', 'P0'); is(hit({ parry: true, dodge: true, dmg: 0 }), 'parry', 'P1', 'P0');
  is(hit({}), 'hit', 'P0', 'P1');
  is(one({ players: P(4, { 0: pos, 1: { ...pos, skillUsed: true }, 2: pos, 3: pos }) }), 'skill', 'P1', undefined);
  is(one({ gameState: 'ORDER', turnOrder: ['p2', 'p0'] }), 'order', 'P2', undefined);
  is(one({ actorId: 'p3' }), 'turn', 'P3', undefined);
  is(one({ cardFx: { seq: 3, id: 'p2', kind: 'bust' } }), 'bust', 'P2', undefined);
  is(one({ players: P(4, { 0: pos, 1: { ...pos, hp: 2 }, 2: pos, 3: pos }) }), 'lowHp', 'P1', undefined);
});
test('ข้อมูลลับ: คนที่มองไม่เห็น (ไม่มีตำแหน่ง) / ตาบอด = ไม่พูดถึง', async () => {
  const { createNarrator } = await load();
  const pos = { pos: { x: 1, y: 1 } };
  for (const [players, extra] of [[P(4, { 0: pos, 1: { pos: null }, 2: pos, 3: pos }), {}], [P(4, { 0: pos, 1: pos, 2: pos, 3: pos }), { masked: true }]]) {
    const n = createNarrator(); n(S({ gameState: 'LOBBY' })); n(S({ players, ...extra }));
    assert.equal(n(S({ ...extra, gameState: 'ATTACKING', players: players.map((p) => (p.id === 'p1' ? { ...p, hp: 1 } : p)), attack: { id: 4, byId: 'p0', targetId: 'p1', dmg: 9, crit: true } })), null);
  }
});
test('จังหวะเวลา (ผู้ใช้): ขึ้นตา = พูด 1 ครั้ง แล้วเว้น 30 วิในตาเดียวกัน · เรื่องใหญ่พูดได้เลย · เรื่องเด่นที่เกิดช่วงเว้นเก็บไว้พูดตาถัดไป', async () => {
  const { createNarrator } = await import('../client/src/narrator/events.js');
  const pos = { pos: { x: 1, y: 1 } }, pl = (o = {}) => P(5, Object.fromEntries([0, 1, 2, 3, 4].map((i) => [i, { ...pos, ...(o[i] || {}) }])));
  const n = createNarrator(); n(S({ gameState: 'LOBBY' }), 0);
  assert.equal(n(S({ gameState: 'CUTSCENE', players: pl() }), 1000).kind, 'start');
  const act = (id, t, o = {}) => n(S({ players: pl(), actorId: id, ...o }), t);
  assert.deepEqual([act('p0', 9000)].map((e) => [e.kind, e.name]), [['turn', 'P0']]);
  for (let t = 10000; t < 39000; t += 1000) assert.equal(act('p0', t), null, t + ' ยังไม่ครบ 30 วิ');
  assert.equal(act('p0', 39000).kind, 'slow');
  for (let t = 40000; t < 69000; t += 1000) assert.equal(act('p0', t), null);
  assert.equal(act('p0', 69000).kind, 'chat', 'ตาเดียวแซวคิดนานครั้งเดียว');
  assert.equal(act('p0', 75000, { gameState: 'ATTACKING', attack: { id: 1, byId: 'p0', targetId: 'p1', dmg: 4, crit: true } }), null);
  const c = act('p1', 80000); assert.deepEqual([c.kind, c.name, c.foe], ['crit', 'P0', 'P1'], 'คริช่วงเว้น → พูดตอนขึ้นตาถัดไปแทนคำทัก');
  assert.equal(act('p1', 81000), null);
  assert.equal(act('p1', 83000, { players: pl({ 2: { alive: false, hp: 0 } }) }).kind, 'firstDeath', 'เรื่องใหญ่ไม่ต้องรอ');
  assert.equal(act('p3', 86000, { players: pl({ 2: { alive: false, hp: 0 } }) }).kind, 'turn');
});
test('ล้มต่อๆ มา · ล้มพร้อมกัน · คนเดียวล้มหลายคน · ฟื้น · หลุด/กลับมา · เช้า', async () => {
  const { createNarrator } = await load();
  const pos = { pos: { x: 1, y: 1 } }, pl = (o = {}) => P(6, Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [i, { ...pos, ...(o[i] || {}) }])));
  const D = { alive: false, hp: 0, pos: null }, kill = (id, t) => ({ gameState: 'ATTACKING', attack: { id, byId: 'p0', targetId: t, dmg: 5, kill: true } });
  const n = createNarrator(); n(S({ gameState: 'LOBBY' })); n(S({ players: pl() }));
  assert.equal(n(S({ players: pl({ 1: D }), ...kill(1, 'p1') })).kind, 'firstDeath');
  const k = n(S({ players: pl({ 1: D, 2: D }), ...kill(2, 'p2') }));
  assert.deepEqual([k.kind, k.name], ['killStreak', 'P0']);
  const r = n(S({ players: pl({ 2: D }) })); assert.deepEqual([r.kind, r.name], ['revive', 'P1']);
  assert.equal(n(S({ players: pl({ 2: D, 1: D, 3: D }) })).kind, 'multiDeath');
  const off = n(S({ players: pl({ 2: D, 1: D, 3: D, 4: { connected: false } }) })); assert.deepEqual([off.kind, off.name], ['offline', 'P4']);
  assert.equal(n(S({ cycle: 'night', players: pl({ 2: D, 1: D, 3: D, 4: { connected: false } }) })).kind, 'night');
  assert.equal(n(S({ cycle: 'day', roundNumber: 4, players: pl({ 2: D, 1: D, 3: D, 4: { connected: false } }) })).kind, 'day');
});
test('จังหวะพิมพ์: สระบน/ล่างและวรรณยุกต์ไม่มีเสียงแยก · … หยุดนาน · รวมแล้วได้ประโยคเดิม', async () => {
  const { beats } = await load();
  const b = beats('นี่ นะ… จ้ะ');
  assert.equal(b.map((x) => x.c).join(''), 'นี่ นะ… จ้ะ');
  assert.equal(b[0].c, 'นี่');
  assert.equal(b.filter((x) => x.voice).length, 5 - 0);
  assert.ok(b.find((x) => x.c === '…').ms > 400 && !b.find((x) => x.c === '…').voice);
});
test('ชื่อผู้เล่นในประโยค: แยกเป็นก้อนพร้อมสี · ชื่อสั้นที่ซ้อนในชื่อยาวไม่ตัดผิด · รวมแล้วได้ประโยคเดิม', async () => {
  const { beats } = await load();
  const { markNames, runs } = await import('../client/src/narrator/typing.js');
  const text = 'บอท 12 ตี บอท 1 แล้ว บอท 12';
  const r = runs(markNames(beats(text), [{ name: 'บอท 1', color: '#111111' }, { name: 'บอท 12', color: '#222222' }]));
  assert.equal(r.map((x) => x.text).join(''), text);
  assert.deepEqual(r.filter((x) => x.who).map((x) => [x.text, x.who.color]), [['บอท 12', '#222222'], ['บอท 1', '#111111'], ['บอท 12', '#222222']]);
  assert.equal(runs(markNames(beats('ไม่มีชื่อ'), [])).length, 1);
});

test("ขนาดผู้บรรยายปรับได้ 70–150% ในเมนู: ค่าเกินช่วงถูกตัด · ทั้งกล่องปกติและฉากใหญ่คูณค่าเดียวกัน", () => {
  const fs = require("node:fs"), path = require("node:path"), R = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const pref = R("client/src/narrator/narratorPref.js");
  assert.match(pref, /NARRATOR_SCALE_MIN = 0\.7, NARRATOR_SCALE_MAX = 1\.5/);
  assert.match(pref, /--enr-scale/);
  assert.equal(R("client/src/narrator/narrator.css").split("* var(--enr-scale, 1))").length - 1, 2);
  assert.match(R("client/src/components/VolumeControl.jsx"), /ขนาดผู้บรรยาย/);
});
