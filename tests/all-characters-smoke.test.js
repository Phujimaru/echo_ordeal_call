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

// =====================================================================
//  ระบบการ์ด/ปัดป้องรายตัว (ผู้ใช้ 2026-12-09 "เพิ่มครบทั้ง 3 ข้อ")
//   1. ไม่ข้ามเงียบ: ตีปกติต้องตีได้ (ยกเว้นตัวที่ระยะตีปกติ = 0 ตามข้อมูล) · สกิลทำดาเมจทุกช่องต้องกดได้ (ยกเว้นตาราง NEEDS ที่บอกเหตุผล)
//      + ผลจริง: ตีโดน = เป้าเสียเลือด/เกราะ/ติดสถานะ · ตี/สกิลทำดาเมจ = จ่ายการ์ดประจำตา
//   2. สกิลทำดาเมจถูกปัดสำเร็จ: เป้าไม่โดน · ผู้ใช้ไม่เสียการ์ด · ผู้ปัดเสียใบที่ใช้ · จบตา
//   3. กติกา 7.3.0: แต้มเท่ากัน = ปัดพลาด (เสียการ์ด + โดน) · ตาเดียวใช้การ์ดใบเดียวทุกการโจมตี (สกิล + ตีปกติ เทียบใบเดียวกัน)
// =====================================================================
const deckMod = require('../server/deck.js');
const actionMod = require('../server/phases/action.js');

// เงื่อนไขก่อนใช้ของแต่ละตัว (ตั้งให้พร้อมแบบที่เกมจริงไปถึงได้)
const READY = {
  trafalgar_law: (A) => { engine.useSkill('A', 'basic', [], { form: '5', tile: { ...A.pos } }); drain('law room'); A.skillUsedRound = false; },
  gyro_zeppeli: (A) => { const hk = require('../characters/index').gyro_zeppeli; hk.canUseSkill(engine, A, 'basic'); if (A.gyro) A.gyro.golden = 99; },
  // ท่าไม้ตายรวบลวดต้องมีลวดก่อน — ขึงลวดผ่านช่องของเป้า (ไยแมงมุมเหล็กไม่กินโควตา)
  kyoichiro_yozakura: (A) => { const B = engine.players.B; engine.useSkill('A', 'secondary', [], { tiles: [{ ...B.pos }, { x: B.pos.x + 1, y: B.pos.y }], tile: { ...B.pos } }); drain('kyo wire'); A.skillUsedRound = false; },
};
// สกิลทำดาเมจที่สภาพทดสอบกดไม่ได้ — ต้องมีเงื่อนไขในเกมก่อน (ไม่ใช่บัค) · ตัวที่กดได้แล้วต้องเอาออกจากตาราง (เทสต์จะเตือน)
const NEEDS = {
  'gyro_zeppeli:basic': 'ต้องขว้างลูกเหล็กออกไปก่อน (เรียกกลับ)',
  'diego_dino:ultimate': 'ย่ำกระหม่อมต้องมีช่องลงที่ถูกเงื่อนไข',
  'roland:ultimate': 'Furioso ต้องสะสมไพ่ครบ 9 ชนิด',
  'midoriya_izuku:basic:throw': 'ต้องมีของให้ขว้างในกระเป๋า',
  'trafalgar_law:secondary:throw': 'ต้องตัดพื้นเป็นวัตถุลอยก่อน',
};
const strikeRangeZero = (A) => { const r = actionMod.rangeOf(A); return Array.isArray(r) && r[1] <= 0; };
function ready(ch) {
  const s = setup(ch);
  if (READY[ch]) READY[ch](s.A);
  match.lastLog.length = 0;
  return s;
}
const RAN = { strike: 0, skill: 0, parried: 0, tieStrike: 0, tieSkill: 0, oneCard: 0 }; // นับเคสที่เช็คจริง (กันผ่านเพราะข้ามหมด)
const vit = (u) => `${u.hp}/${u.armor || 0}/${JSON.stringify(u.statuses || {})}`;
const paidCard = (A, before) => !!deckMod.turnCardOf(A) || A.cards.length < before;
const logHas = (s) => match.lastLog.some((l) => l.includes(s));
// ตีลงจริง: เป้าเสียเลือด/เกราะ/ติดสถานะ หรือมีบันทึกการตีโดน (ตัวที่พลังโจมตี 0 ตามออกแบบ — ลอว์/โรลันด์)
const landed = (B, before) => vit(B) !== before || match.lastLog.some((l) => / โจมตี B -\d/.test(l));
function strikeForms(ch) {
  const s = ready(ch);
  const me = engine.buildStateFor('A').players.find((p) => p.id === 'A');
  const out = [];
  for (const tier of ['basic', 'secondary', 'ultimate']) {
    const sk = me && me.character && me.character[tier];
    if (!sk) continue;
    const forms = Array.isArray(sk.choices) && sk.choices.length ? sk.choices.map((c) => c.key) : [undefined];
    for (const form of forms) {
      const opts = { form, tile: { ...s.B.pos }, dir: 'right', orient: 'h' };
      if (deckMod.isStrikeSkill(s.A, tier, opts, ['B'])) out.push({ tier, form, key: `${ch}:${tier}${form ? `:${form}` : ''}` });
    }
  }
  return out;
}
const needKey = (k) => Object.keys(NEEDS).find((n) => k === n || k.startsWith(`${n}:`) || (k.split(':').length > 2 && n === k.split(':').slice(0, 3).join(':')));
// ใช้สกิลแล้วรอหน้าต่างปัด (ไม่ไล่ต่อ) → true = กดได้จริง
function castSkill(f, B) {
  const sp = engine.players.A.skillPoints;
  const opts = { form: f.form, tile: { ...B.pos }, dir: 'right', orient: 'h' };
  engine.useSkill('A', f.tier, ['B'], opts);
  return !!match.parryAsk || engine.players.A.skillPoints !== sp || engine.players.A.skillUsedRound;
}

for (const ch of PLAYABLE) {
  test(`${ch}: [การ์ด 1] ตีปกติลงผลจริง + จ่ายการ์ดประจำตา (ไม่ข้ามเงียบ)`, () => {
    const { A, B } = ready(ch);
    Math.random = () => 0.99;
    if (strikeRangeZero(A)) return; // ตีปกติไม่ได้ตามข้อมูลตัวละคร (ระยะ 0) — ใช้ปุ่มเฉพาะตัวแทน
    const before = vit(B), n = A.cards.length;
    const ok = engine.attackTarget('A', 'B');
    assert.ok(ok, `${ch}: ตีศัตรูที่ยืนประชิดไม่ได้`);
    drain(`${ch} ตี`, -1);
    assert.ok(landed(B, before), `${ch}: ตีแล้วไม่ลงผลกับเป้า`);
    RAN.strike++;
    if (match.actorId === 'A') assert.ok(paidCard(A, n), `${ch}: ตีแล้วไม่จ่ายการ์ด`);
  });

  test(`${ch}: [การ์ด 1] สกิลทำดาเมจทุกช่องกดได้ + จ่ายการ์ดประจำตา`, () => {
    const forms = strikeForms(ch);
    const stale = [];
    for (const f of forms) {
      const { A, B } = ready(ch);
      Math.random = () => 0.99;
      const n = A.cards.length;
      const used = castSkill(f, B);
      const need = needKey(f.key);
      if (!used) { assert.ok(need, `${f.key}: สกิลทำดาเมจกดไม่ได้ในสภาพปกติ — ถ้าต้องมีเงื่อนไขให้ใส่ READY/NEEDS พร้อมเหตุผล`); continue; }
      if (need && NEEDS[need]) stale.push(need);
      drain(`${f.key}`, -1);
      if (match.actorId === 'A' && match.gameState === 'ACTION') { assert.ok(paidCard(A, n), `${f.key}: สกิลทำดาเมจไม่จ่ายการ์ด`); RAN.skill++; }
    }
    assert.deepEqual(stale, [], `${ch}: สกิลใน NEEDS กดได้แล้ว — เอาออกจากตาราง`);
  });

  test(`${ch}: [การ์ด 2] สกิลทำดาเมจถูกปัดสำเร็จ — เป้าไม่โดน · ไม่เสียการ์ด · ผู้ปัดเสียใบ · จบตา`, () => {
    for (const f of strikeForms(ch)) {
      const { A, B } = ready(ch);
      Math.random = () => 0.99;
      const cards = A.cards.slice();
      const before = vit(B);
      if (!castSkill(f, B) || !match.parryAsk) continue;
      if (!match.parryAsk.entries.some((e) => e.targetId === 'B')) continue;
      const left = watchActor();
      const nine = B.cards[0];
      drain(`${f.key} ถูกปัด`, 0); // B ปัดด้วยใบ 9 (การ์ดผู้ใช้ 3)
      assert.ok(left(), `${f.key}: ถูกปัดสำเร็จแล้วยังอยู่ในตา`);
      assert.ok(logHas('ปัดป้อง!'), `${f.key}: ไม่มีบันทึกปัดป้อง`);
      assert.ok(!B.cards.includes(nine), `${f.key}: ผู้ปัดไม่เสียการ์ดใบที่ใช้`);
      assert.equal(B.hp + '/' + (B.armor || 0), before.split('/').slice(0, 2).join('/'), `${f.key}: ปัดได้แล้วยังเสียเลือด/เกราะ`);
      for (const c of cards) assert.ok(A.cards.includes(c), `${f.key}: ถูกปัดทุกเป้าแล้วผู้ใช้ยังเสียการ์ด ${c.value}`);
      RAN.parried++;
    }
  });

  test(`${ch}: [การ์ด 3] แต้มเท่ากัน = ปัดพลาด (เสียการ์ด + โดน)`, () => {
    const tries = [{ kind: 'strike' }, ...strikeForms(ch).slice(0, 1)];
    for (const f of tries) {
      const { A, B } = ready(ch);
      Math.random = () => 0.99;
      A.cards = [{ value: 5, color: 'red' }, { value: 6, color: 'blue' }]; // ผู้ตีใช้ใบน้อยสุด = 5
      B.cards = [{ value: 5, color: 'green' }, { value: 2, color: 'blue' }];
      const five = B.cards[0];
      const before = vit(B);
      const tag = `${ch} ${f.kind || f.key} เสมอ`;
      if (f.kind === 'strike') { if (strikeRangeZero(A) || !engine.attackTarget('A', 'B')) continue; }
      else if (!castSkill(f, B)) continue;
      if (!match.parryAsk || !match.parryAsk.entries.some((e) => e.targetId === 'B')) continue;
      assert.equal(match.parryAsk.value, 5, `${tag}: การ์ดผู้ตีไม่ใช่ใบ 5`);
      drain(tag, 0);
      assert.ok(!logHas('ปัดป้อง!'), `${tag}: แต้มเท่ากันแต่ปัดสำเร็จ`);
      assert.ok(logHas('ปัดพลาด'), `${tag}: ไม่มีบันทึกปัดพลาด`);
      assert.ok(!B.cards.includes(five), `${tag}: ปัดพลาดแล้วไม่เสียการ์ด`);
      if (f.kind === 'strike') assert.ok(landed(B, before), `${tag}: ปัดพลาดแล้วไม่โดน`);
      RAN[f.kind === 'strike' ? 'tieStrike' : 'tieSkill']++;
    }
  });

  test(`${ch}: [การ์ด 3] ตาเดียวใช้การ์ดใบเดียว — สกิลทำดาเมจแล้วตีปกติ เทียบใบเดียวกัน`, () => {
    for (const f of strikeForms(ch)) {
      const { A, B } = ready(ch);
      Math.random = () => 0.99;
      if (strikeRangeZero(A)) return;
      B.hp = B.maxHp = 99;
      const cards = A.cards.slice();
      if (!castSkill(f, B)) continue;
      drain(`${f.key} → ตี`, -1);
      if (match.actorId !== 'A' || match.gameState !== 'ACTION' || !B.alive) continue;
      const tc = deckMod.turnCardOf(A);
      if (!tc) continue; // สกิลนี้ไม่โดนใคร (ไม่จ่าย) — ข้อ 1 เช็คแยกแล้ว
      assert.equal(cards.filter((c) => A.cards.includes(c)).length, cards.length, `${f.key}: ใช้สกิลแล้วทิ้งการ์ดออกจากมือทันที (ต้องค้างเป็นการ์ดประจำตา)`);
      if (!engine.attackTarget('A', 'B')) continue; // ใช้สกิลนี้แล้วตีต่อไม่ได้ (ตามกติกาตัวละคร)
      if (match.parryAsk && match.parryAsk.entries.some((e) => e.targetId === 'B')) assert.equal(match.parryAsk.value, tc.value, `${f.key}: ตีครั้งที่สองไม่ได้เทียบการ์ดประจำตา`);
      drain(`${f.key} → ตี`, -1);
      assert.equal(A.cards.filter((c) => c && c.turnCard).length <= 1, true, `${f.key}: มีการ์ดประจำตาเกิน 1 ใบ`);
      const gone = cards.filter((c) => !A.cards.includes(c));
      assert.ok(gone.length <= 1, `${f.key}: ตาเดียวเสียการ์ด ${gone.length} ใบ`);
      RAN.oneCard++;
      return; // พอ 1 สกิลต่อตัว
    }
  });
}

// กันเทสต์ข้างบนผ่านเพราะข้ามหมด: จำนวนเคสที่เช็คจริงต้องไม่ต่ำกว่านี้ (ตัวเลขตอนเขียน 2026-12-09 — ลดตัวละคร/สกิลแล้วปรับลงได้)
test('[การ์ด] เคสที่เช็คจริงไม่หดหาย', () => {
  console.log('[การ์ด] เคสที่เช็คจริง', JSON.stringify(RAN));
  const MIN = { strike: 20, skill: 29, parried: 29, tieStrike: 20, tieSkill: 13, oneCard: 10 };
  for (const k of Object.keys(MIN)) assert.ok(RAN[k] >= MIN[k], `[การ์ด] ${k} เช็คจริงแค่ ${RAN[k]} (ต่ำกว่า ${MIN[k]})`);
});
