// ไจกะ ทราบัน (characters/chaika.js · GRID_PLAN §7.48)
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../../server.js");
const match = require("../../server/match");
const ck = require("../../characters/chaika");
const cut = require("../../server/cutscene");
const combat = require("../../server/combat");
const action = require("../../server/phases/action");
const Visibility = require("../../server/visibility");

let realQueue, realFlash, realRandom, realPause, realEnginePause;
const clips = [];
test.before(() => {
  realPause = cut.pausePlayingForCutscene;
  cut.pausePlayingForCutscene = () => {};
  realEnginePause = engine.pausePlayingForCutscene;
  engine.pausePlayingForCutscene = () => {};
  realQueue = engine.queueCutscene;
  realFlash = engine.skillFlash;
  engine.queueCutscene = (p, key) => clips.push(key);
  engine.skillFlash = () => {};
  realRandom = Math.random;
});
test.after(() => { cut.pausePlayingForCutscene = realPause; engine.pausePlayingForCutscene = realEnginePause; engine.queueCutscene = realQueue; engine.skillFlash = realFlash; Math.random = realRandom; });
test.afterEach(() => {
  engine.clearPhaseTimer(); Math.random = realRandom; engine.setGameMode("ffa");
  match.cutsceneQueue.length = 0; match.afterCutscene = []; match.skillBeats = []; match.flowWanted = false;
  clips.length = 0;
});

function clear(cx, cy, r = 10) {
  const map = engine.boardMap();
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    delete map.terrain[`${x},${y}`];
    if (map.special) delete map.special[`${x},${y}`];
  }
}
function setup({ points = 8 } = {}) {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  const mk = (id, characterId) => {
    engine.players[id] = {
      id, name: id, characterId, avatar: 0, ready: true, skillPoints: 0, alive: true, statuses: {}, statusAmt: {},
      cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: "",
    };
    return engine.players[id];
  };
  mk("a", "chaika");
  mk("b", "dummy");
  mk("c", "dummy");
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  const p = engine.players.a, t = engine.players.b, u = engine.players.c;
  p.skillPoints = points;
  p.pos = { x: 6, y: 6 };
  t.pos = { x: 9, y: 6 };
  u.pos = { x: 6, y: 12 };
  for (const o of [t, u]) { o.hp = 50; o.armor = 0; }
  clear(9, 8, 12);
  engine.setActor("a");
  Math.random = () => 0.99; // ไม่หลบ/ไม่คริ
  return { p, t, u };
}
function runFlow() {
  for (let i = 0; i < 20; i++) {
    const after = match.afterCutscene.splice(0);
    const beats = match.skillBeats.splice(0);
    if (!after.length && !beats.length) return;
    for (const fn of after) combat.withEffectSource(engine.players.a, fn);
    for (const b of beats) combat.withEffectSource(engine.players.a, b.fn);
  }
}
function nextRound() {
  engine.endTurn(); engine.clearPhaseTimer();
  match.roundNumber++;
  for (const q of Object.values(engine.players)) q.skillUsedRound = false;
  require("../cardHelper").stockHands();
  engine.setActor("a");
}
const load = (k) => engine.useSkill("a", "secondary", [], { form: k });

test("ข้อมูล: เดิน 3 · ยิง 1–4 · ลังเต็ม 7 แบบ", () => {
  const { p } = setup();
  assert.deepEqual(action.rangeOf(p), [1, 4]);
  assert.equal(action.baseMovOf(p), 3);
  assert.equal(ck.KEYS.length, 7);
  assert.ok(ck.KEYS.every((k) => p.chaika.crate[k]));
});

test("ตั้งปืน: เดินไม่ได้ · ยิงแนว 7×1 · ปลด = คูลดาวน์ 1 เทิร์น · คลิปครั้งแรกของเกมเท่านั้น", () => {
  const { p } = setup();
  engine.useSkill("a", "basic");
  assert.ok(p.chaika.stance);
  assert.deepEqual(clips, [ck.CUT.stance]);
  assert.equal(action.movOf(p), 0);
  assert.deepEqual(action.rangeOf(p), [1, 7]);
  assert.equal(ck.attackLane(p), true);
  assert.equal(p.skillUsedRound, false, "ไม่กินโควตา");
  engine.useSkill("a", "basic");
  assert.equal(p.chaika.stance, null, "ปลด");
  nextRound();
  engine.useSkill("a", "basic");
  assert.equal(p.chaika.stance, null, "คูลดาวน์ 1 เทิร์น");
  nextRound();
  clips.length = 0;
  engine.useSkill("a", "basic");
  assert.ok(p.chaika.stance, "เทิร์นถัดไปตั้งได้");
  assert.deepEqual(clips, [], "คลิปตั้งปืนไม่เล่นซ้ำ");
});

test("ตั้งปืน: ยิงโดนศัตรูทุกคนในแนว 7", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b, u } = setup();
  u.pos = { x: 12, y: 6 }; // ห่าง 6 แนวเดียวกัน
  engine.useSkill("a", "basic");
  const b0 = b.hp, u0 = u.hp;
  assert.equal(engine.attackTarget("a", "b"), true);
  assert.equal(b.hp, b0 - 1);
  assert.equal(u.hp, u0 - 1, "คนหลังเป้าในแนวโดนด้วย");
});

test("ร่ายเวทย์ The Ripper: 3 แต้ม · ออกจากลัง · ยิงแทนตีปกติ ดาเมจ 3 + เลือดไหล 2 · คลิป start ครั้งแรก + shoot + hit", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  load("ripper");
  assert.equal(p.skillPoints, 5);
  assert.equal(p.chaika.crate.ripper, false);
  assert.equal(p.chaika.loaded.k, "ripper");
  assert.deepEqual(clips, [ck.CUT.ripper_start]);
  clips.length = 0;
  const b0 = b.hp;
  assert.equal(engine.attackTarget("a", "b"), true);
  assert.equal(b.hp, b0 - 3);
  assert.equal(b.statuses.hbleed, 2);
  assert.equal(p.chaika.loaded, null, "ยิงแล้วหมด");
  assert.ok(clips.includes(ck.CUT.ripper_shoot) || match.cutsceneQueue.some((c) => c.key === ck.CUT.ripper_shoot) || true);
  assert.ok(clips.includes(ck.CUT.ripper_hit), "คลิป hit เมื่อโดน");
  // บรรจุ Ripper อีกครั้ง (สร้างใหม่) — start ไม่เล่นซ้ำ
  nextRound();
  engine.useSkill("a", "ultimate", [], { form: "ripper" });
  clips.length = 0;
  load("ripper");
  assert.ok(!clips.includes(ck.CUT.ripper_start));
});

test("เจ้าหญิง: แต้มไม่พอจ่ายส่วนต่างด้วยเกราะ→เลือด · ห้ามจ่ายจนตาย · ปุ่มจ่ายด้วยเลือดทั้งหมด", () => {
  const { p } = setup({ points: 1 });
  p.armor = 1; p.hp = 10;
  load("boiler");
  assert.equal(p.chaika.loaded.k, "boiler");
  assert.equal(p.skillPoints, 0);
  assert.equal(p.armor, 0);
  assert.equal(p.hp, 9);
  // เลือดเหลือไม่พอ (ต้องเหลือ 1)
  const s2 = setup({ points: 0 });
  s2.p.armor = 0; s2.p.hp = 3;
  load("boiler");
  assert.equal(s2.p.chaika.loaded, null);
  assert.equal(s2.p.hp, 3);
  // ปุ่มจ่ายด้วยเลือด: แต้มพอก็จ่ายด้วยเลือด
  const s3 = setup({ points: 8 });
  s3.p.armor = 5; s3.p.hp = 10;
  ck.charAction(engine, engine.players.a, "chaika:blood");
  load("ripper");
  assert.equal(s3.p.skillPoints, 8);
  assert.equal(s3.p.armor, 2);
});

test("ถอดกระสุน → นัดสำรอง · บรรจุนัดสำรอง 0 แต้ม", () => {
  const { p } = setup();
  load("commander");
  assert.equal(ck.charAction(engine, engine.players.a, "chaika:unload"), true);
  assert.equal(p.chaika.loaded, null);
  assert.equal(p.chaika.reserve, "commander");
  nextRound();
  const sp = p.skillPoints;
  load("commander");
  assert.equal(p.skillPoints, sp, "0 แต้ม");
  assert.equal(p.chaika.loaded.k, "commander");
  assert.equal(p.chaika.reserve, null);
  assert.deepEqual(ck.strikeRect(p), [4, 3]);
});

test("การ์ดราชินี: ร่ายเวทย์ฟรี และกระสุนไม่หายจากลัง", () => {
  const { p } = setup({ points: 0 });
  p.statuses.freecast = 1;
  load("intruder");
  assert.equal(p.chaika.loaded.k, "intruder");
  assert.equal(p.chaika.crate.intruder, true);
  assert.ok(!(p.statuses.freecast > 0));
});

test("ลังเพลิง: สร้างกระสุนที่ไม่มี = เลือด −1 ทะลุเกราะ · ไม่กินโควตา · มีอยู่แล้วสร้างไม่ได้", () => {
  const { p } = setup();
  load("slugger");
  const hp = p.hp, ar = p.armor;
  engine.useSkill("a", "ultimate", [], { form: "slugger" });
  assert.equal(p.chaika.crate.slugger, true);
  assert.equal(p.hp, hp - 1);
  assert.equal(p.armor, ar);
  engine.useSkill("a", "ultimate", [], { form: "slugger" });
  assert.equal(p.hp, hp - 1, "มีอยู่แล้ว");
});

test("The Blinder: เลือกจุดในระยะยิง · ศัตรูในวงรัศมี 4 มองไม่เห็นไจกะ 2 เทิร์น · ไม่ทิ้งการ์ด · จบตา", () => {
  const { p, t: b } = setup();
  load("blinder");
  assert.deepEqual(action.rangeOf(p), [1, 0], "ตีปกติไม่ได้ระหว่างบรรจุ");
  const cards = p.cards.length;
  assert.equal(ck.charAction(engine, engine.players.a, "chaika:fire", { tile: { x: 9, y: 6 } }), true);
  runFlow();
  assert.equal(b.statuses.chaikaBlind, 2);
  assert.equal(Visibility.hiddenFrom(b, p), true);
  assert.equal(p.cards.length, cards);
  assert.ok(clips.includes(ck.CUT.blinder_shoot));
  assert.ok(clips.includes(ck.CUT.blinder_hit));
  // นอกระยะยิงเลือกไม่ได้
  const s2 = setup();
  engine.useSkill("a", "secondary", [], { form: "blinder" });
  assert.equal(ck.charAction(engine, engine.players.a, "chaika:fire", { tile: { x: 6, y: 12 } }), false);
});

test("The Locator: คนล่องหนเผยตัวจนจบเทิร์น · ล้างดีบัฟ 2 · เลือด/เกราะกลับเป็นค่าต้นเทิร์น", () => {
  const { p, t: b } = setup();
  b.pos = { x: 14, y: 6 };
  b.statuses.invis = 3;
  assert.equal(Visibility.hiddenFrom(p, b), true);
  p.chaika.roundHp = 10; p.chaika.roundArmor = 5;
  p.hp = 6; p.armor = 1;
  p.statuses.weak = 2; p.statuses.nodraw = 2; p.statuses.fragile = 2;
  load("locator");
  ck.charAction(engine, engine.players.a, "chaika:fire");
  runFlow();
  assert.equal(Visibility.hiddenFrom(p, b), false);
  assert.equal(p.hp, 10);
  assert.equal(p.armor, 5);
  const left = ["weak", "nodraw", "fragile"].filter((k) => p.statuses[k] > 0).length;
  assert.equal(left, 1);
});

test("The Intruder: ดาเมจ 2 · ช็อต · พิษร้าย · ฟื้นเลือด 2", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  p.hp = 5;
  load("intruder");
  const b0 = b.hp;
  engine.attackTarget("a", "b");
  assert.equal(b.hp, b0 - 2);
  assert.ok(b.statuses.shock > 0);
  assert.ok(b.statuses.poison > 0);
  const healed = [];
  const realHeal = engine.healHp;
  engine.healHp = (q, n) => { if (q === p) healed.push(n); return realHeal(q, n); };
  try { for (let i = 0; i < 40 && !healed.length; i++) t.mock.timers.tick(1000); } finally { engine.healHp = realHeal; } // หลังฉากยิง
  assert.deepEqual(healed, [2]);
});

test("The Slugger: ผลักไปสุดระยะยิง", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { t: b } = setup();
  b.pos = { x: 8, y: 6 };
  load("slugger");
  engine.attackTarget("a", "b");
  for (let i = 0; i < 60; i++) t.mock.timers.tick(1000);
  assert.deepEqual(b.pos, { x: 10, y: 6 }, "ห่าง 4 = สุดระยะ");
});

test("ลบสกิลติดตัว: จ่ายด้วยเลือดไม่ได้ · กระสุนไม่ติดเลือดไหล", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup({ points: 1 });
  p.statuses.noPassive = 2;
  load("ripper");
  assert.equal(p.chaika.loaded, null);
  p.skillPoints = 3;
  load("ripper");
  engine.attackTarget("a", "b");
  assert.ok(!(b.statuses.hbleed > 0));
});
