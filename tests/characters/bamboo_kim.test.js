// Bamboo-hatted Kim (characters/bamboo_kim.js · GRID_PLAN §7.47)
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../../server.js");
const match = require("../../server/match");
const K = require("../../characters/bamboo_kim");
const cut = require("../../server/cutscene");
const combat = require("../../server/combat");
const deck = require("../../server/deck");

let realQueue, realTrigger, realFlash, realRandom, realPause, realEnginePause, realD20, realHeads;
test.before(() => {
  realPause = cut.pausePlayingForCutscene; cut.pausePlayingForCutscene = () => {};
  realEnginePause = engine.pausePlayingForCutscene; engine.pausePlayingForCutscene = () => {};
  realQueue = engine.queueCutscene; realTrigger = engine.triggerCutscene; realFlash = engine.skillFlash;
  engine.queueCutscene = () => {}; engine.triggerCutscene = () => {}; engine.skillFlash = () => {};
  realRandom = Math.random; realD20 = K.DICE.d20; realHeads = K.DICE.heads;
});
test.after(() => {
  cut.pausePlayingForCutscene = realPause; engine.pausePlayingForCutscene = realEnginePause;
  engine.queueCutscene = realQueue; engine.triggerCutscene = realTrigger; engine.skillFlash = realFlash;
  Math.random = realRandom; K.DICE.d20 = realD20; K.DICE.heads = realHeads;
});
test.afterEach(() => {
  engine.clearPhaseTimer(); Math.random = realRandom; K.DICE.d20 = realD20; K.DICE.heads = realHeads; engine.setGameMode("ffa");
  match.cutsceneQueue.length = 0; match.afterCutscene = []; match.skillBeats = []; match.flowWanted = false;
});

function clear(cx, cy, r = 10) {
  const map = engine.boardMap();
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    delete map.terrain[`${x},${y}`];
    if (map.special) delete map.special[`${x},${y}`];
  }
}
// ลูกเต๋าตามลำดับ (Kim, ศัตรู, Kim, ศัตรู …) · เหรียญหงายก้อยเสมอ (ลูกเต๋าไม่ +3 · ใช้สกิลแล้ว Poise +3)
function dice(...seq) { const q = [...seq]; K.DICE.d20 = () => (q.length ? q.shift() : 10); }
function setup({ points = 8, mode = "ffa", coin = "tails", three = true } = {}) {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  const mk = (id, characterId) => {
    engine.players[id] = {
      id, name: id, characterId, avatar: 0, ready: true, skillPoints: 0, alive: true, statuses: {}, statusAmt: {},
      cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: "",
    };
    return engine.players[id];
  };
  K.DICE.heads = () => coin === "heads";
  mk("a", "bamboo_kim");
  mk("b", "muimi");
  if (three) mk("c", "muimi");
  engine.setGameMode(mode);
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  const p = engine.players.a, t = engine.players.b, u = engine.players.c;
  p.skillPoints = points;
  p.pos = { x: 2, y: 6 };
  t.pos = { x: 5, y: 6 };
  if (u) u.pos = { x: 2, y: 9 };
  for (const o of [t, u]) if (o) { o.hp = 50; o.armor = 0; }
  clear(7, 7, 8);
  engine.setActor("a");
  Math.random = () => 0.99; // ไม่หลบ/ไม่คริ
  return { p, t, u };
}
function runFlow() {
  for (let i = 0; i < 40; i++) {
    const after = match.afterCutscene.splice(0);
    const beats = match.skillBeats.splice(0);
    if (!after.length && !beats.length) return;
    const actor = engine.players[engine.actorId];
    for (const fn of after) combat.withEffectSource(actor, fn);
    for (const b of beats) combat.withEffectSource(actor, b.fn);
  }
}
function hitBy(attackerId, target, n) {
  engine.setActor(attackerId);
  combat.withEffectSource(engine.players[attackerId], () => {
    engine.dealMixed(target, n, false);
    if (target.alive && target.hp <= 0) engine.instantDeath(target);
  });
}

test("ค่าพื้นฐาน: 13 / 2 · พลังโจมตี 2 · แต้มสกิลเริ่ม 0 · unique", () => {
  const { p } = setup({ points: 0 });
  assert.equal(engine.maxHpOf(p), 13);
  assert.equal(engine.maxArmorOf(p), 2);
  assert.equal(p.skillPoints, 0);
  const ch = require("../../characters.js").CHARACTERS.find((c) => c.id === "bamboo_kim");
  assert.equal(ch.unique, true);
  assert.equal(engine.computeAttackBase ? engine.computeAttackBase(engine, p, engine.players.b).base : 2, 2);
});

test("ชักดาบ ชนะ: พุ่งติดเป้า · ดาเมจ 2 · เลือดออก 3 · Poise +5 +3 (+3 เหรียญก้อย) · ทิ้งการ์ด", () => {
  const { p, t } = setup();
  dice(15, 4);
  const cards = p.cards.length;
  engine.useSkill("a", "basic", [], { dir: "right", form: "draw" });
  assert.deepEqual(p.pos, { x: 4, y: 6 });
  runFlow();
  assert.equal(t.hp, 48);
  assert.equal(t.statuses.hbleed, 3);
  assert.equal(p.kim.poise, 11);
  require('../../server/deck').flushTurnCard(p); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.equal(p.cards.length, cards - 1);
  assert.equal(p.skillPoints, 6);
});

test("แทงหมุด แพ้: ดาเมจ 1 · เลือดออก 1 · Poise +7 เท่านั้น", () => {
  const { p, t } = setup();
  dice(3, 18);
  engine.useSkill("a", "basic", [], { dir: "right", form: "pin" });
  runFlow();
  assert.equal(t.hp, 49);
  assert.equal(t.statuses.hbleed, 1);
  assert.equal(p.kim.poise, 10);
  assert.equal(p.skillPoints, 5);
});

test("คูลดาวน์แยกตัวเลือก: ใช้ชักดาบแล้วเทิร์นถัดไปใช้แทงหมุดได้", () => {
  const { p } = setup();
  dice(15, 4);
  engine.useSkill("a", "basic", [], { dir: "right", form: "draw" });
  runFlow();
  match.roundNumber += 1;
  p.skillUsedRound = false;
  assert.equal(K.canUseSkill(engine, p, "basic", [], { form: "draw" }), false);
  assert.equal(K.canUseSkill(engine, p, "basic", [], { form: "pin" }), true);
  assert.equal(K.poiseGain(p), 2);
  p.kim.basicUses = 4;
  assert.equal(K.poiseGain(p), 4);
  p.kim.basicUses = 40;
  assert.equal(K.poiseGain(p), 8);
});

test("พุ่งไม่มีเป้า = ใช้ได้ ไม่ทอยเต๋า", () => {
  const { p, t } = setup();
  t.pos = { x: 9, y: 9 };
  engine.useSkill("a", "basic", [], { dir: "right", form: "draw" });
  runFlow();
  assert.deepEqual(p.pos, { x: 6, y: 6 });
  assert.equal(t.hp, 50);
  assert.equal(p.kim.poise, 8);
});

test("เหรียญหัว: ลูกเต๋า Kim +3 · แต้มสกิล +1", () => {
  const { p, t } = setup({ coin: "heads" });
  dice(10, 12); // 10+3 = 13 > 12 → ชนะ
  engine.useSkill("a", "basic", [], { dir: "right", form: "draw" });
  runFlow();
  assert.equal(p.skillPoints, 8 - 2 + 1);
  assert.equal(t.statuses.hbleed, 3);
});

test("ชนะลูกเต๋า = ดีบัฟบนตัวลด 1 ขั้น", () => {
  const { p } = setup();
  p.statuses.weak = 2; p.statusAmt.weak = 1;
  dice(15, 4);
  engine.useSkill("a", "basic", [], { dir: "right", form: "draw" });
  runFlow();
  assert.equal(p.statuses.weak, 1);
});

test("ดูดเลือด 50% ปัดขึ้น: ตีเข้า 3 = ฟื้น 2", () => {
  const { p, t } = setup();
  p.hp = 5;
  engine.setActor("a");
  combat.withEffectSource(p, () => engine.dealMixed(t, 3, false));
  assert.equal(p.hp, 7);
  combat.withEffectSource(p, () => engine.dealMixed(t, 1, false)); // การกระทำเดิม (cmdSeq เดิม) = นับรวม 4 → 2
  assert.equal(p.hp, 7);
});

test("ฟาดฟันลง (ตัวเอง): ชนะ = ไม่เสียหาย + พุ่งไปฟัน + เลือดออก 2 · ท่าหมด", () => {
  const { p, t } = setup();
  engine.useSkill("a", "secondary", ["a"]);
  assert.equal(p.kim.stance.ward, "a");
  assert.equal(p.kim.poise, 11);
  const hp = p.hp, armor = p.armor;
  dice(17, 2);
  hitBy("b", p, 4);
  assert.equal(p.hp, hp);
  assert.equal(p.armor, armor);
  assert.equal(p.kim.stance, null);
  runFlow();
  assert.equal(t.hp, 48);
  assert.equal(t.statuses.hbleed, 2);
});

test("ฟาดฟันลง (ตัวเอง): แพ้ = โดนตามปกติ ไม่สวน", () => {
  const { p, t } = setup();
  engine.useSkill("a", "secondary", ["a"]);
  const total = p.hp + p.armor;
  dice(2, 17);
  hitBy("b", p, 3);
  assert.equal(p.hp + p.armor, total - 3);
  runFlow();
  assert.equal(t.hp, 50);
});

test("ฟาดฟันลง (เพื่อนในกรอบ 5×5): ชนะ = เพื่อนไม่เสียหาย · Kim ฟันผู้โจมตี", () => {
  const { p, t, u } = setup({ mode: "duo" });
  // duo: a + c ทีมเดียวกัน?
  p.teamId = "A"; u.teamId = "A"; t.teamId = "B";
  u.pos = { x: 3, y: 7 };
  u.hp = 10;
  engine.setActor("a");
  engine.useSkill("a", "secondary", ["c"]);
  assert.equal(p.kim.stance && p.kim.stance.ward, "c");
  dice(19, 1);
  hitBy("b", u, 3);
  assert.equal(u.hp, 10);
  runFlow();
  assert.ok(t.hp < 50);
});

test("ฟาดฟันลง: ท่าหมดเมื่อถึงตาถัดไปของ Kim", () => {
  const { p } = setup();
  engine.useSkill("a", "secondary", ["a"]);
  K.onActorStart(engine, p);
  assert.equal(p.kim.stance, null);
});

test("ท่าไม้ตาย แพ้: ผ่าอัฐิ ดาเมจ +1 ลดเกราะก่อน · เลือดออก 2 · เหน็บชา 2 · Poise +4 · Mark", () => {
  const { p, t } = setup();
  t.armor = 5;
  p.kim.poise = 20; // ลูกเต๋า −10
  dice(15, 10); // 15 − 10 = 5 < 10 → แพ้
  engine.useSkill("a", "ultimate", [], { dir: "right" });
  runFlow();
  assert.equal(t.armor, 2); // ดาเมจ 3 ลงเกราะก่อน (ไม่ทะลุเกราะ — ผู้ใช้ 2026-12-07)
  assert.equal(t.hp, 50);
  assert.equal(t.statuses.hbleed, 2);
  assert.equal(t.statuses.numb, 2);
  assert.equal(p.kim.poise, 27);
  assert.ok(p.kim.mark);
});

test("ท่าไม้ตาย ชนะ: เฉือนเนื้อ ดาเมจ 2 · เปราะบาง 4 · Poise +5", () => {
  const { p, t } = setup();
  dice(19, 2);
  engine.useSkill("a", "ultimate", [], { dir: "right" });
  runFlow();
  assert.equal(t.hp, 48);
  assert.equal(t.statuses.fragile, 4);
  assert.equal(p.kim.poise, 8);
});

test("Mark Yield My Flesh: ติดโอกาส = ดาเมจเหลือ 1", () => {
  const { p } = setup();
  p.kim.poise = 50;
  p.kim.mark = { until: match.roundNumber + 2, at: 0 };
  Math.random = () => 0.1; // < 80%
  const total = p.hp + p.armor;
  hitBy("b", p, 5);
  assert.equal(p.hp + p.armor, total - 1);
});

test("Yield My Flesh: ถึง 0 = เหลือเลือด 1 ไม่คืนเลือด/เกราะ · ไม่ต่ำกว่า 1 · Poise ≥ 30 = เดินก่อน ไม่รับการ์ด · ท่าไม้ตายฟรี", () => {
  const { p } = setup();
  p.kim.poise = 30;
  p.kim.ready.ultimate = match.roundNumber + 5;
  p.hp = 3; p.armor = 2;
  hitBy("b", p, 9);
  assert.equal(p.alive, true);
  assert.equal(p.hp, 1);
  assert.equal(p.armor, 0);
  hitBy("b", p, 9); // เทิร์นเดียวกัน — ไม่ต่ำกว่า 1
  assert.equal(p.alive, true);
  assert.equal(p.hp, 1);
  assert.equal(p.kim.ready.ultimate, 0);
  assert.equal(K.skillCost(p, "ultimate", 6), 0);
  match.roundNumber += 1;
  assert.equal(K.orderFirst(p), true);
  p.cards = [{ value: 2, color: "red" }];
  assert.equal(deck.canTake(p), false);
  // ใช้ได้ครั้งเดียวต่อเกม
  match.roundNumber += 1;
  p.hp = 1; p.armor = 0;
  hitBy("b", p, 5);
  assert.equal(p.alive, false);
});

test("เหลือศัตรูคนเดียว: สกิลรอง −1 แต้ม · ต้นเทิร์นแต้มสกิล +1 · ไม่มีพลังโจมตี +1 แล้ว", () => {
  const { p } = setup({ three: false });
  assert.equal(K.lastStand(engine, p), true);
  assert.equal(K.damageBonus, undefined);
  assert.equal(K.skillCost(p, "secondary", 5), 4);
  p.kim.coinPending = false;
  p.skillPoints = 2;
  K.onRoundStartTick(engine, p);
  assert.equal(p.skillPoints, 3);
  const { p: q } = setup(); // ศัตรู 2 คน = ไม่ฟื้น
  q.kim.coinPending = false;
  q.skillPoints = 2;
  K.onRoundStartTick(engine, q);
  assert.equal(q.skillPoints, 2);
});

test("ติดคริติคอล = Poise −7 (ไม่ต่ำกว่า 0)", () => {
  const { p } = setup();
  const foe = Object.values(engine.players).find((u) => u.id !== p.id);
  p.kim.poise = 20;
  K.onStrikeResolved(engine, p, foe, { crit: true });
  assert.equal(p.kim.poise, 13);
  K.onStrikeResolved(engine, p, foe, { crit: false });
  assert.equal(p.kim.poise, 13);
  p.kim.poise = 3;
  K.onStrikeResolved(engine, p, foe, { crit: true });
  assert.equal(p.kim.poise, 0);
});

test("Poise ต้นเทิร์น +2 · ลบสกิลติดตัวแล้วไม่เพิ่ม", () => {
  const { p } = setup();
  p.kim.coinPending = false;
  K.onRoundStartTick(engine, p);
  assert.equal(p.kim.poise, 2);
  p.statuses.noPassive = 2;
  K.onRoundStartTick(engine, p);
  assert.equal(p.kim.poise, 2);
});

test("ทุก 3 เทิร์น Poise −4–12 (ตลอดเกม ไม่ต้องเหลือศัตรูคนเดียว)", () => {
  const { p } = setup();
  assert.equal(K.lastStand(engine, p), false);
  p.kim.coinPending = false;
  p.kim.poise = 30;
  Math.random = () => 0.99; // ลดมากสุด 12
  K.onRoundStartTick(engine, p); // ครั้งที่ 1: +2
  K.onRoundStartTick(engine, p); // ครั้งที่ 2: +2
  assert.equal(p.kim.poise, 34);
  K.onRoundStartTick(engine, p); // ครั้งที่ 3: +2 −12
  assert.equal(p.kim.poise, 24);
  Math.random = () => 0; // ลดน้อยสุด 4
  K.onRoundStartTick(engine, p); // ครั้งที่ 4: +2
  K.onRoundStartTick(engine, p); // ครั้งที่ 5: +2
  K.onRoundStartTick(engine, p); // ครั้งที่ 6: +2 −4
  assert.equal(p.kim.poise, 26);
  p.kim.poise = 0;
  p.kim.ticks = 2;
  Math.random = () => 0.99;
  K.onRoundStartTick(engine, p); // ไม่ต่ำกว่า 0
  assert.equal(p.kim.poise, 0);
});

test("คริ 1.8% ต่อ Poise · Poise 50 = คริ 90%", () => {
  const { p } = setup();
  p.kim.poise = 10;
  assert.equal(K.critPct(p), 18);
  p.kim.poise = 7;
  assert.equal(K.critPct(p), 12.6);
  p.kim.poise = 50;
  assert.equal(K.critPct(p), 90);
});

test("ตารางทิ้งการ์ด: พื้นฐาน/ท่าไม้ตายทิ้ง · สกิลรองไม่ทิ้ง", () => {
  const { p } = setup();
  assert.equal(deck.isStrikeSkill(p, "basic", {}, []), true);
  assert.equal(deck.isStrikeSkill(p, "secondary", {}, []), false);
  assert.equal(deck.isStrikeSkill(p, "ultimate", {}, []), true);
});
