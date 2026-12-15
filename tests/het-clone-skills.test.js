// ร่างแยก Het ของคุรุมิ = ตัวละครเต็มตัว (ผู้ใช้ 2026-12-15 "ทำให้ร่างแยกใช้สกิลได้") — ทุกตัวละคร × ทุกช่องสกิล × ทุกตัวเลือก + ปุ่มเฉพาะตัว + ตีปกติ
//  ยิง Het ใส่ศัตรูที่เล่นตัวละครนั้น → เจ้าของคุมร่างแยก → ใช้สกิล → จบเทิร์น 2 รอบ → ร่างแยกหมดอายุ · ห้าม error / ค้าง / ฮุคโยน
process.env.JOURNEY_START_SECONDS = "0";
const test = require("node:test");
const assert = require("node:assert/strict");
const { engine } = require("../server.js");
const match = require("../server/match");
const timers = require("../server/timers");
const Parry = require("../server/parry");
const Ledger = require("../server/timeLedger");
const combat = require("../server/combat");
const Duo = require("../server/duo");
const action = require("../server/phases/action");
const HOOKS = require("../characters/index");
const { CHARACTERS } = require("../characters.js");

const IDS = CHARACTERS.filter((c) => !c.duoOnly).map((c) => c.id); // รวม master / emiliko
let pending = [];
const saved = {}, errors = [];
const STUB = ["triggerCutscene", "queueCutscene", "skillFlash", "notifyTransform", "sfx", "boardFx", "boardFxTo"];
const realStart = timers.startPhaseTimer, realRandom = Math.random, realErr = console.error;
test.before(() => {
  for (const k of STUB) { saved[k] = engine[k]; engine[k] = () => {}; }
  timers.startPhaseTimer = (secs, fn) => { pending = [fn]; match.phaseTimerId = 1; };
  console.error = (...a) => errors.push(a.map((x) => (x && x.stack) || String(x)).join(" "));
});
test.after(() => {
  for (const k of STUB) engine[k] = saved[k];
  timers.startPhaseTimer = realStart; Math.random = realRandom; console.error = realErr;
  engine.clearPhaseTimer(); Ledger.clear();
  for (const id of Object.keys(engine.players)) delete engine.players[id];
});
const blank = (id, characterId, position) => ({ id, name: id, position, characterId, alive: true, connected: true, cards: [], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, cutsceneShown: {}, inventory: [], teamId: null });
function drain(tag) {
  for (let i = 0; i < 80; i++) {
    if (match.gameState === "GAMEOVER") return;
    if (match.parryAsk) { for (const e of match.parryAsk.entries.filter((x) => x.pick === undefined)) Parry.answer(e.holderId, e.targetId, -1); continue; }
    if (match.gameState === "ACTION") return;
    const f = pending.shift();
    assert.ok(f, `${tag}: ค้างที่ ${match.gameState}`);
    f();
  }
  assert.fail(`${tag}: วนเกิน (${match.gameState})`);
}
function views(tag) {
  for (const id of Object.keys(engine.players)) {
    if (engine.players[id].duoOf || engine.players[id].summon) continue;
    assert.doesNotThrow(() => engine.buildStateFor(id), `${tag}: buildStateFor(${id})`);
  }
  assert.deepEqual(errors, [], `${tag}: ฮุคโยน error`);
}
// T = คนที่ถูกยิง Het (เจ้าของร่างแยก) · K = คุรุมิ · B = เป้า · C = ไกลๆ
function setup(ch) {
  errors.length = 0; pending = []; Ledger.clear(); match.summonSeq = 0;
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  const host = ch === "emiliko" ? "kate" : ch;
  engine.players.K = blank("K", "tokisaki_kurumi", 1);
  engine.players.T = blank("T", host, 2);
  engine.players.B = blank("B", "dummy", 3);
  engine.players.C = blank("C", "dummy", 4);
  engine.setGameMode("ffa");
  engine.startMatch();
  engine.setJourneyArea(1);
  pending = [];
  const map = engine.boardMap();
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { delete map.terrain[`${x},${y}`]; if (map.special) delete map.special[`${x},${y}`]; }
  const P = engine.players;
  const mate = P.T.duoWith && P[P.T.duoWith];
  P.K.pos = { x: 4, y: 9 }; P.T.pos = { x: 4, y: 6 }; P.B.pos = { x: 10, y: 6 }; P.C.pos = { x: 14, y: 14 };
  if (mate) mate.pos = { x: 3, y: 6 };
  for (const u of Object.values(P)) { u.hp = 30; u.statuses = {}; u.statusAmt = {}; u.skillUsedRound = false; }
  for (const id of ["K", "T", "B", "C"]) { P[id].skillPoints = 8; P[id].gold = 10; P[id].cards = [{ value: 3, color: "red" }, { value: 4, color: "blue" }]; }
  match.roundNumber = 3;
  Ledger.capture(); match.roundNumber++; Ledger.capture(); match.roundNumber++; Ledger.capture(); match.roundNumber++;
  const target = ch === "emiliko" ? mate : P.T;
  Math.random = () => 0.99;
  engine.setActor("K");
  engine.useSkill("K", "secondary", [target.id], { form: "het" });
  drain(`${ch} het`);
  const clones = Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet" && u.alive);
  assert.equal(clones.length, 2, `${ch}: ได้ร่างแยก 2 ตัว`);
  return { P, target, c: clones[0], clones };
}
// เข้าตาของร่างแยก c (เจ้าของคุม) ยืนติด B
function control(c) {
  const owner = engine.players[Duo.sideKey(c)];
  if (c.gyro) c.gyro.golden = 99; // ไจโร: สกิลใช้ทองคำที่สะสม
  match.turnOrder = [owner.id, "B", "C"]; match.actorIndex = 0;
  match.duo = { ownerId: owner.id, acts: {}, done: Object.fromEntries(Duo.turnUnits(owner).map((u) => [u.id, u.id !== c.id])) };
  engine.clearPhaseTimer(); pending = [];
  match.actorId = c.id; match.gameState = "ACTION";
  const b = engine.players.B.pos;
  c.pos = { x: b.x - 1, y: b.y };
  c.statuses = {}; owner.skillPoints = combat.maxSkillOf(owner);
  match.action = { from: { ...c.pos }, moved: false, locked: false };
  return owner;
}
function finishRounds(tag) {
  for (let i = 0; i < 40 && match.gameState !== "GAMEOVER" && match.roundNumber < 10; i++) {
    if (match.gameState === "ACTION") action.waitAction(match.actorId);
    drain(tag);
  }
  views(`${tag} จบ`);
  assert.equal(Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet" && u.alive).length, 0, `${tag}: ร่างแยกหมดอายุแล้วยังอยู่`);
}
const ran = {};
for (const ch of IDS) {
  test(`ร่างแยกของ ${ch}: ใช้สกิลทุกช่องทุกตัวเลือก ไม่ error ไม่ค้าง`, () => {
    const probe = setup(ch); control(probe.c); views(`${ch} มีร่างแยก`);
    const mine = engine.buildStateFor(Duo.sideKey(probe.c)).players.find((p) => p.id === probe.c.id);
    const list = [];
    for (const tier of ["basic", "secondary", "ultimate"]) {
      const sk = mine.character && mine.character[tier];
      if (!sk) continue;
      for (const form of Array.isArray(sk.choices) && sk.choices.length ? sk.choices.map((x) => x.key) : [undefined]) list.push({ tier, form });
    }
    ran[ch] = 0;
    for (const { tier, form } of list) {
      for (const who of ["B", "self"]) {
        const { c } = setup(ch); const owner = control(c);
        const tag = `${ch} ${tier}${form ? `:${form}` : ""} → ${who}`;
        const to = who === "self" ? c : engine.players.B;
        const before = JSON.stringify(c);
        assert.ok(owner.alive);
        engine.useSkill(c.id, tier, [to.id], { form, tile: { ...to.pos }, tiles: [{ ...to.pos }, { x: to.pos.x + 1, y: to.pos.y }], dir: "right", orient: "h" });
        if (JSON.stringify(c) !== before || match.gameState !== "ACTION") ran[ch]++;
        drain(tag); views(tag);
        finishRounds(tag);
      }
    }
  });
  test(`ร่างแยกของ ${ch}: ตีปกติได้ครั้งเดียวตลอดอายุร่าง + ปุ่มเฉพาะตัวไม่ error`, () => {
    const { c } = setup(ch); control(c);
    if (action.rangeOf(c)[1] > 0 && engine.attackTarget(c.id, "B")) {
      drain(`${ch} ตี`); views(`${ch} ตี`);
      if (c.alive) { control(c); assert.equal(engine.attackTarget(c.id, "B"), false, `${ch}: ตีครั้งที่ 2 ได้`); }
    }
    const { c: d } = setup(ch); const owner = control(d);
    const me = engine.buildStateFor(owner.id).players.find((p) => p.id === d.id);
    for (const act of (me.actions || []).filter((x) => x && !x.disabled && !/^fd:|^shipCannon$/.test(x.key))) {
      const { c: e } = setup(ch); control(e);
      const hook = /^echo:/.test(act.key) ? null : HOOKS[e.characterId];
      if (!hook || !hook.charAction) continue;
      const tile = Array.isArray(act.tiles) && act.tiles.length ? act.tiles[0] : { ...engine.players.B.pos };
      combat.withEffectSource(e, () => hook.charAction(engine, e, act.key, { tile }));
      drain(`${ch} ${act.key}`); views(`${ch} ${act.key}`);
      finishRounds(`${ch} ${act.key}`);
    }
  });
}
test("ร่างแยกใช้สกิลได้จริงอย่างน้อย 1 อย่างทุกตัวละคร", () => {
  const none = Object.entries(ran).filter(([, n]) => !n).map(([id]) => id);
  assert.deepEqual(none, []);
});
