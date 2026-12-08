// เทสต์รวมทุกตัวละคร × ระบบกลาง (ผู้ใช้ 2026-12-09 "เช็คว่าตัวละครทุกตัวทำงานกับระบบเกมปัจจุบันได้ไหม")
//  ทุกตัวที่เลือกเล่นได้: ตีปกติ (ไม่ปัด / ปัดสำเร็จ) · ใช้สกิลทุกช่องทุกตัวเลือก · ตาบอด · การ์ดประจำตา · เมล็ดพืชข้างเป้า
//  ด่านที่เช็คทุกครั้ง:
//   1. ไม่มี error หลุดออกมา (คำสั่ง / buildStateFor ของทุกคน)
//   2. เกมไม่ค้าง: ไล่ตัวจับเวลาไปเรื่อยๆ ต้องกลับเข้าตาเดิน (ACTION) หรือจบเกมได้เสมอ — สถานะอื่นที่ไม่มีตัวจับเวลารอ = ค้าง
//   3. ถูกปัดสำเร็จ = จบตาของผู้ตี (ผู้ใช้ 2026-12-08)
//   4. จบตาแล้ว = การ์ดประจำตาถูกทิ้ง (ไม่ค้างข้ามตา)
//  ตัวที่ตีปกติไม่ได้/สกิลกดไม่ได้ในสภาพนี้ = ข้ามได้ (เทสต์นี้จับ "พัง/ค้าง" ไม่ได้จับ "ใช้ไม่ได้")
process.env.JOURNEY_START_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const timers = require('../server/timers.js');
const Parry = require('../server/parry.js');
const El = require('../server/element.js');
const { CHARACTERS } = require('../characters.js');

const blank = (id, characterId, position) => ({
  id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: true, statuses: {}, statusAmt: {},
  seen: {}, cutsceneShown: {}, inventory: [], teamId: null,
});
const PLAYABLE = CHARACTERS.filter((c) => !c.hidden && !c.duoOnly && c.id !== 'master').map((c) => c.id);

const realStart = timers.startPhaseTimer;
const realRandom = Math.random;
let pending = [];
const saved = {};
const STUB = ['triggerCutscene', 'queueCutscene', 'skillFlash', 'notifyTransform', 'sfx', 'boardFx', 'boardFxTo'];
test.before(() => {
  for (const k of STUB) { saved[k] = engine[k]; engine[k] = () => {}; }
  timers.startPhaseTimer = (secs, fn) => { pending = [{ secs, fn }]; match.phaseTimerId = 1; };
});
test.after(() => {
  for (const k of STUB) engine[k] = saved[k];
  timers.startPhaseTimer = realStart;
  Math.random = realRandom;
  engine.clearPhaseTimer();
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});

function setup(ch) {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  engine.players.A = blank('A', ch, 1);
  engine.players.B = blank('B', 'muimi', 2);
  engine.players.C = blank('C', 'muimi', 3); // คนที่ 3 ไกลๆ — ตีคนเดียวตายไม่จบเกม
  engine.setGameMode('ffa');
  engine.startMatch();
  engine.setJourneyArea(1);
  pending = [];
  const { A, B, C } = engine.players;
  A.pos = { x: 4, y: 7 }; B.pos = { x: 5, y: 7 }; C.pos = { x: 13, y: 1 };
  for (const p of [A, B, C]) {
    p.skillPoints = 20; p.skillUsedRound = false; p.statuses = {}; p.statusAmt = {};
    p.hp = Math.max(p.hp || 0, 30); p.maxHp = Math.max(p.maxHp || 0, 30);
  }
  A.cards = [{ value: 3, color: 'red' }, { value: 4, color: 'blue' }, { value: 5, color: 'green' }];
  B.cards = [{ value: 9, color: 'red' }, { value: 2, color: 'blue' }];
  C.cards = [{ value: 2, color: 'red' }];
  match.elemSeeds = [];
  engine.setActor('A');
  return { A, B, C };
}
// ไล่ฉาก/ตัวจับเวลาจนกลับเข้าตาเดิน (หรือจบเกม) · หน้าต่างปัดที่ค้าง = ตอบตาม parryPick
function drain(tag, parryPick = -1) {
  for (let i = 0; i < 40; i++) {
    if (match.gameState === 'GAMEOVER') return;
    if (match.parryAsk) {
      for (const e of match.parryAsk.entries.filter((x) => x.pick === undefined)) Parry.answer(e.holderId, e.targetId, parryPick);
      continue;
    }
    if (match.gameState === 'ACTION') return;
    const t = pending.shift();
    assert.ok(t, `${tag}: ค้างที่ ${match.gameState} ไม่มีตัวจับเวลา`);
    t.fn();
  }
  assert.fail(`${tag}: วนเกิน 40 รอบไม่กลับเข้าตาเดิน (${match.gameState})`);
}
// ตาของ A จบไปแล้วหรือยัง (นับการตั้งคนเดินใหม่ — วนกลับมาที่ A ในลำดับก็นับว่าจบตาแล้ว)
function watchActor() {
  let val = match.actorId, moved = false;
  Object.defineProperty(match, 'actorId', { configurable: true, enumerable: true, get: () => val, set: (v) => { moved = true; val = v; } }); // nextActor ตั้งค่าใหม่ทุกครั้ง (คนเดิมได้เดินต่อในลำดับก็นับว่าจบตาแล้ว)
  return () => { Object.defineProperty(match, 'actorId', { configurable: true, enumerable: true, writable: true, value: val }); return moved; };
}
function views(tag) {
  for (const id of Object.keys(engine.players)) {
    if (engine.players[id].duoOf) continue;
    assert.doesNotThrow(() => engine.buildStateFor(id), `${tag}: buildStateFor(${id})`);
  }
}

for (const ch of PLAYABLE) {
  test(`${ch}: ตีปกติ (ไม่ปัด) — ไม่ค้าง · จบตาแล้วการ์ดประจำตาถูกทิ้ง`, () => {
    const { A } = setup(ch);
    Math.random = () => 0.99;
    let ok;
    assert.doesNotThrow(() => { ok = engine.attackTarget('A', 'B'); }, 'attackTarget');
    if (!ok) return;
    drain(`${ch} ตี`);
    views(`${ch} ตี`);
    // จบตาของฝ่าย A ทั้งหมด (ตัวละครคู่: ตัวที่สองเดินต่อในตาเดียวกัน — การ์ดประจำตาใช้ร่วมกันจนจบตาฝ่าย)
    const mine = (id) => id === 'A' || (engine.players[id] && engine.players[id].duoOf === 'A');
    for (let i = 0; i < 4 && mine(match.actorId) && match.gameState === 'ACTION'; i++) { engine.waitAction(match.actorId); drain(`${ch} ตี → จบตา`); }
    assert.ok(!match.turnCards || !match.turnCards.A, `${ch}: การ์ดประจำตาค้างข้ามตา`);
    assert.ok(!A.cards.some((c) => c && c.turnCard), `${ch}: ป้ายประจำตาค้างในมือ`);
  });

  test(`${ch}: ตีแล้วถูกปัดสำเร็จ = จบตา`, () => {
    setup(ch);
    Math.random = () => 0.99;
    let ok;
    assert.doesNotThrow(() => { ok = engine.attackTarget('A', 'B'); }, 'attackTarget');
    if (!ok || !match.parryAsk) return;
    const left = watchActor();
    drain(`${ch} ถูกปัด`, 0); // B ปัดด้วยใบ 9
    assert.ok(left(), `${ch}: ถูกปัดสำเร็จแล้วยังอยู่ในตา`);
  });

  test(`${ch}: ใช้สกิลทุกช่อง/ทุกตัวเลือก — ไม่ error ไม่ค้าง`, () => {
    for (const tier of ['basic', 'secondary', 'ultimate']) {
      setup(ch);
      const me = engine.buildStateFor('A').players.find((p) => p.id === 'A');
      const sk = me && me.character && me.character[tier];
      if (!sk) continue;
      const forms = Array.isArray(sk.choices) && sk.choices.length ? sk.choices.map((c) => c.key) : [undefined];
      for (const form of forms) {
        setup(ch);
        Math.random = () => 0.99;
        const { A, B } = engine.players;
        const tag = `${ch} ${tier}${form ? `:${form}` : ''}`;
        const opts = { form, tile: { ...B.pos }, dir: 'right', orient: 'h' };
        assert.doesNotThrow(() => engine.useSkill('A', tier, ['B'], opts), `${tag}: ใช้กับศัตรู`);
        drain(tag);
        views(tag);
        if (match.actorId === 'A' && match.gameState === 'ACTION' && A.alive) {
          setup(ch);
          assert.doesNotThrow(() => engine.useSkill('A', tier, ['A'], { ...opts, tile: { ...engine.players.A.pos } }), `${tag}: ใช้กับตัวเอง`);
          drain(`${tag} ตัวเอง`);
          views(`${tag} ตัวเอง`);
        }
      }
    }
  });

  test(`${ch}: ตาบอด — มือเป็นการ์ดคว่ำ · เลือกตีได้ · state ไม่พัง`, () => {
    const { A } = setup(ch);
    A.statuses.blind = 2;
    const me = engine.buildStateFor('A').players.find((p) => p.id === 'A');
    assert.ok(Array.isArray(me.cards) && me.cards.every((c) => c.hidden && c.value === undefined && c.color === undefined), `${ch}: ตาบอดยังเห็นการ์ด`);
    Math.random = () => 0.99;
    let ok;
    assert.doesNotThrow(() => { ok = engine.attackTarget('A', 'B', 1); }, 'attackTarget ตาบอด');
    if (ok) drain(`${ch} ตาบอดตี`);
    views(`${ch} ตาบอด`);
  });

  test(`${ch}: เมล็ดพืชข้างเป้า + ธาตุไฟ/สายฟ้า — ไม่ error ไม่ค้าง`, () => {
    for (const el of ['fire', 'bolt']) {
      const { A, B } = setup(ch);
      El.addSeed(B, A, { x: 6, y: 7 });
      assert.doesNotThrow(() => require('../server/combat').withEffectSource(A, () => El.apply(B, el, A)), `${ch} ${el}`);
      assert.equal(El.seedsPub().length, 0, `${ch} ${el}: เมล็ดไม่แตก`);
      drain(`${ch} เมล็ด ${el}`);
      views(`${ch} เมล็ด ${el}`);
    }
  });
}

// ปุ่มเฉพาะตัวบนกระดาน (charAction — Ophy ยิงยา · ไจกะ ฯลฯ): กดทุกปุ่มที่กดได้ ใส่ช่องของศัตรู · ถูกปัดสำเร็จ = จบตา
const PREP = {
  ophy: (A) => { A.ophy.store = Array(6).fill(null); A.ophy.store[0] = { k: 'base', n: 5 }; }, // เกมจริงเริ่ม 0 ขวด
};
for (const ch of PLAYABLE) {
  test(`${ch}: ปุ่มเฉพาะตัว (charAction) — ไม่ error ไม่ค้าง · ถูกปัดสำเร็จ = จบตา`, () => {
    const hooks = require('../characters/index');
    const probe = setup(ch);
    if (PREP[ch]) PREP[ch](probe.A);
    const me = engine.buildStateFor('A').players.find((p) => p.id === 'A');
    const acts = ((me && me.actions) || []).filter((x) => x && typeof x.key === 'string' && !x.disabled && !/^(echo|fd):|^shipCannon$/.test(x.key));
    for (const act of acts) {
      for (const parryPick of [-1, 0]) {
        const { A, B } = setup(ch);
        if (PREP[ch]) PREP[ch](A);
        Math.random = () => 0.99;
        const tile = Array.isArray(act.tiles) && act.tiles.length
          ? (act.tiles.find((t) => t.x === B.pos.x && t.y === B.pos.y) || act.tiles[0]) : { ...B.pos };
        const tag = `${ch} ${act.key}${parryPick === 0 ? ' (ถูกปัด)' : ''}`;
        const hook = hooks[A.characterId];
        const left = watchActor();
        assert.doesNotThrow(() => require('../server/combat').withEffectSource(A, () => hook.charAction(engine, A, act.key, { tile })), tag);
        const asked = !!match.parryAsk;
        const parried = asked && parryPick === 0;
        drain(tag, parryPick);
        const moved = left();
        views(tag);
        if (parried && match.lastLog.some((l) => l.includes('ปัดป้อง!'))) assert.ok(moved, `${tag}: ถูกปัดสำเร็จแล้วยังอยู่ในตา`);
      }
    }
  });
}
