// ธาตุของตัวละครที่เดิมไม่มีธาตุเลย (ผู้ใช้อนุมัติร่าง 2026-12-07 "ใส่ธาตุให้ครบ")
//  ไจโร ลม · ดิโอ มืด · Echo แสง · เฟิร์น แสง · อินุอิ สายฟ้า · โจรุโน่ แสง · อาร์มสตรอง หิน · Kim ลม · นารุโฮโดะ สายฟ้า · เฟรดดี้ มืด · ฟ็อกซี่ สายฟ้า · เคท มืด
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match');
const Element = require('../server/element');

const unit = (characterId, extra = {}) => ({ id: 'U', name: 'U', characterId, alive: true, statuses: {}, statusAmt: {}, cards: [], inventory: [], ...extra });
const atk = (p) => Element.attackElementOf(p);
const skill = (p, tier, opts) => Element.skillElementOf(p, tier, opts || {});

test.after(() => { engine.clearPhaseTimer(); });

test('ไจโร: วิชาลับไจโร + การหมุนที่สมบูรณ์แบบ = ลม · ตีปกติที่เสริมแล้ว = ลม · ตีปกติธรรมดาไม่มีธาตุ', () => {
  const p = unit('gyro_zeppeli');
  assert.equal(skill(p, 'secondary'), 'wind');
  assert.equal(skill(p, 'ultimate'), 'wind');
  assert.equal(skill(p, 'basic'), null);
  assert.equal(atk(p), null);
  p.gyro.empowered = true;
  assert.equal(atk(p), 'wind');
});

test('ดิโอ: Stand = มืด · ตีปกติระหว่างหยุดเวลา = มืด · Throwing knife ปกติ', () => {
  const p = unit('dio_brando');
  assert.equal(skill(p, 'secondary'), 'dark');
  assert.equal(skill(p, 'basic'), null);
  assert.equal(atk(p), null);
  p.dio.stopping = true;
  assert.equal(atk(p), 'dark');
});

test('Echo ร่างตัวเอง: ตีปกติ = แสง', () => {
  assert.equal(atk(unit('echo')), 'light');
});

test('เฟิร์น: ตีปกติ (Zoltraak) = แสง', () => {
  assert.equal(atk(unit('fern')), 'light');
});

test('อินุอิ: ยิง Faiz Phone (มีรหัส 103/106 + กระสุนพอ) = สายฟ้า · ไม่ได้ยิง = ไม่มีธาตุ', () => {
  const p = unit('inui_takumi');
  assert.equal(atk(p), null);
  p.inui.gun = '103'; p.inui.ammo = 4;
  assert.equal(atk(p), 'bolt');
});

test('โจรุโน่: Muda!!!!!!! = แสง (ท่าไม้ตาย + ตีปกติที่เสริมแล้ว)', () => {
  const p = unit('giorno_giovanna');
  assert.equal(skill(p, 'ultimate'), 'light');
  assert.equal(atk(p), null);
  p.giorno.muda = true;
  assert.equal(atk(p), 'light');
});

test('อาร์มสตรอง: ตีปกติตอนเปิด Nanomachines = หิน', () => {
  const p = unit('armstrong');
  assert.equal(atk(p), null);
  p.armstrong.nano = true;
  assert.equal(atk(p), 'rock');
});

test('Kim: ชักดาบ (ค่าเริ่มของสกิลพื้นฐาน) = ลม · ท่าอื่นไม่มีธาตุ', () => {
  const p = unit('bamboo_kim');
  assert.equal(skill(p, 'basic', { form: 'draw' }), 'wind');
  assert.equal(skill(p, 'basic', {}), 'wind');
  assert.equal(skill(p, 'ultimate'), null);
  assert.equal(atk(p), null);
});

test('เฟรดดี้: ตีปกติกลางคืน = มืด · กลางวันไม่มีธาตุ', () => {
  const p = unit('freddy_fazbear');
  const night = engine.isNightRound(engine.roundNumber);
  assert.equal(atk(p), night ? 'dark' : null);
});

test('ฟ็อกซี่: ขอสักทีนะ ที่หน้า = สายฟ้า', () => {
  assert.equal(skill(unit('foxy'), 'basic'), 'bolt');
});

test('เคท: ระบำเขม่า = มืด · เอมิลิโกะไม่ได้ธาตุนี้', () => {
  assert.equal(skill(unit('kate'), 'ultimate'), 'dark');
  assert.equal(skill(unit('emiliko'), 'ultimate'), null);
});

test('ตัวละครที่เล่นได้ทุกตัวมีธาตุอย่างน้อย 1 ทาง (ฮุคธาตุ หรือใส่ธาตุตรงในโค้ด)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const { CHARACTERS } = require('../characters');
  const EL = /"(fire|ice|bolt|water|wind|poison|light|dark|rock)"/;
  const none = [];
  for (const c of CHARACTERS.filter((x) => !x.hidden && !x.retired)) {
    const files = [c.id, c.id.replace(/_.*/, ''), 'kate_emiliko', 'kate_emiliko_combat']
      .map((n) => path.join(__dirname, '..', 'characters', `${n}.js`)).filter((f) => fs.existsSync(f));
    const own = files.filter((f) => fs.readFileSync(f, 'utf8').includes(`"${c.id}"`) || path.basename(f, '.js') === c.id);
    const src = own.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const court = c.id === 'naruhodo_ryuichi' && /withElement\("bolt"/.test(fs.readFileSync(path.join(__dirname, '..', 'server', 'court.js'), 'utf8'));
    if (!EL.test(src) && !court) none.push(c.id);
  }
  assert.deepEqual(none, [], 'ยังไม่มีธาตุ');
});

test('ดาเมจตีปกติของเฟิร์นติดคราบแสงที่เป้า', () => {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  const blank = (id, characterId, position) => ({ id, name: id, position, characterId, alive: true, connected: true, cards: [], statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null });
  engine.players.F = blank('F', 'fern', 1);
  engine.players.B = blank('B', 'dummy', 2);
  engine.setGameMode('ffa'); engine.startMatch(); engine.clearPhaseTimer();
  match.turnOrder = []; match.actorIndex = -1; match.parryAsk = null;
  const F = engine.players.F, B = engine.players.B;
  F.pos = { x: 3, y: 7 }; B.pos = { x: 5, y: 7 };
  for (const p of [F, B]) { p.statuses = {}; p.statusAmt = {}; p.hp = 30; p.armor = 0; p.takeCard = false; p.cards = [{ value: 3, color: 'red' }]; }
  engine.setActor('F');
  const rnd = Math.random;
  Math.random = () => 0.99; // ไม่หลบ
  try { engine.attackTarget('F', 'B', 0); } finally { Math.random = rnd; }
  engine.clearPhaseTimer();
  assert.ok(B.hp < 30, 'โดน');
  assert.ok((B.statuses.elLight || 0) > 0, 'ติดคราบแสง');
});
