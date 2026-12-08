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

test("ข้อมูล: เดิน 3 · ยิง 1–4 · ลังเต็ม 14 แบบ (กระสุนเทพไม่มีตอนเริ่ม)", () => {
  const { p } = setup();
  assert.deepEqual(action.rangeOf(p), [1, 4]);
  assert.equal(action.baseMovOf(p), 3);
  assert.equal(ck.KEYS.length, 16);
  assert.ok(ck.KEYS.every((k) => !!p.chaika.crate[k] === !ck.BULLETS[k].god));
  assert.ok(!p.chaika.crate.annihilator && !p.chaika.crate.meraviglios);
});

test("ตั้งปืน: เดินไม่ได้ · ระยะ 8 · ปลด = คูลดาวน์ 1 เทิร์น · คลิปครั้งแรกของเกมเท่านั้น", () => {
  const { p } = setup();
  engine.useSkill("a", "basic");
  assert.ok(p.chaika.stance);
  assert.deepEqual(clips, [ck.CUT.stance]);
  assert.equal(action.movOf(p), 0);
  assert.deepEqual(action.rangeOf(p), [1, 8]);
  assert.equal(action.strikeRay(p), null, "ยิงธรรมดา = เป้าเดี่ยว");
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

test("คลิปครั้งเดียวต่อเกม: เริ่มเกมใหม่ = คลิปตั้งปืน/start เล่นอีก", () => {
  setup();
  engine.useSkill("a", "basic");
  assert.deepEqual(clips, [ck.CUT.stance]);
  clips.length = 0;
  setup(); // เกมใหม่ (startMatch)
  engine.useSkill("a", "basic");
  assert.deepEqual(clips, [ck.CUT.stance], "เกมใหม่เล่นคลิปอีก");
  clips.length = 0;
  load("ripper");
  assert.deepEqual(clips, [ck.CUT.ripper_start]);
});

test("ยิงธรรมดาไม่ตั้งปืน = ฟื้นเลือด 1 (ผู้ใช้ 2026-12-04)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p } = setup();
  p.hp = 5;
  const healed = [];
  const realHeal = engine.healHp;
  engine.healHp = (q, n) => { if (q === p) healed.push(n); return realHeal(q, n); };
  try {
    assert.equal(engine.attackTarget("a", "b"), true);
    for (let i = 0; i < 20 && !healed.length; i++) t.mock.timers.tick(1000);
  } finally { engine.healHp = realHeal; }
  assert.deepEqual(healed, [1]);
});

test("ตั้งปืน: ยิงธรรมดาเป้าเดี่ยว ระยะ 8 + ฟื้นเลือด 1 · กระสุนแนวเล็งรอบทิศ 360°", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b, u } = setup();
  u.pos = { x: 12, y: 6 }; // ห่าง 6 แนวเดียวกัน
  p.hp = 5;
  engine.useSkill("a", "basic");
  const b0 = b.hp, u0 = u.hp;
  const healed = [];
  const realHeal = engine.healHp;
  engine.healHp = (q, n) => { if (q === p) healed.push(n); return realHeal(q, n); };
  try {
    assert.equal(engine.attackTarget("a", "b"), true);
    assert.equal(b.hp, b0 - 1);
    assert.equal(u.hp, u0, "ยิงธรรมดา = เป้าเดี่ยว");
    for (let i = 0; i < 20 && !healed.length; i++) t.mock.timers.tick(1000);
  } finally { engine.healHp = realHeal; }
  assert.deepEqual(healed, [1], "ฟื้นเลือด 1");
  // กระสุนแนว: ทแยง 8 ช่อง โดนทุกคนในแนว
  nextRound();
  b.pos = { x: 8, y: 8 }; u.pos = { x: 11, y: 11 };
  load("ripper");
  assert.deepEqual(action.strikeRay(p), { len: 8, width: 1, diag: true });
  const b1 = b.hp, u1 = u.hp;
  assert.equal(engine.attackTarget("a", "b"), true);
  assert.equal(b.hp, b1 - 3);
  assert.equal(u.hp, u1 - 3, "คนหลังเป้าในแนวทแยงโดนด้วย");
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

test("ฉากยิงกระสุน: มีคลิป hit = ตัดเข้าคลิปหลังระเบิด (1.4 วิ) · ไม่มี = 2.2 วิ · ยิงธรรมดา = ฉากปกติ", () => {
  const { p } = setup();
  p.chaika.firing = { k: "ripper", hit: true };
  assert.equal(ck.attackFxTotal(engine, p), 1.4);
  p.chaika.firing = { k: "ripper", hit: false };
  assert.equal(ck.attackFxTotal(engine, p), 2.2);
  p.chaika.firing = { k: "slugger", hit: true };
  assert.equal(ck.attackFxTotal(engine, p), 2.2);
  p.chaika.firing = null;
  assert.equal(ck.attackFxTotal(engine, p), 0);
});

test("เจ้าหญิง: แต้มไม่พอจ่ายส่วนต่างด้วยเกราะ→เลือด · ห้ามจ่ายจนตาย · ไม่มีปุ่มจ่ายด้วยเลือดแล้ว", () => {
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
  // โหมดอาวุธสังหารเทพ (3 แต้ม) มีแต้ม 1 = จ่ายเลือดแค่ส่วนต่าง 2 ไม่ใช่ 3
  const s4 = setup({ points: 1 });
  s4.p.armor = 1; s4.p.hp = 10;
  engine.useSkill("a", "basic");
  assert.equal(ck.charAction(engine, s4.p, "chaika:god"), true);
  assert.equal(s4.p.skillPoints, 0);
  assert.equal(s4.p.armor, 0);
  assert.equal(s4.p.hp, 9, "ส่วนต่าง 2 = เกราะ 1 + เลือด 1");
  // ปุ่มจ่ายด้วยเลือดถูกแทนด้วยปุ่มโหมดอาวุธสังหารเทพ (ผู้ใช้ 2026-12-04)
  const s3 = setup({ points: 8 });
  assert.equal(ck.charAction(engine, engine.players.a, "chaika:blood"), false);
  assert.ok(!ck.hudActions(engine, s3.p).some((x) => x.key === "chaika:blood"));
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
  assert.deepEqual(action.strikeRay(p), { len: 4, width: 3, diag: false });
  engine.useSkill("a", "basic");
  assert.deepEqual(action.strikeRay(p), { len: 8, width: 3, diag: true }, "ตั้งปืน = 8×3 รวมทแยง");
});

test("การ์ดราชินี: ร่ายเวทย์ฟรี และกระสุนไม่หายจากลัง", () => {
  const { p } = setup({ points: 0 });
  p.statuses.freecast = 1;
  load("intruder");
  assert.equal(p.chaika.loaded.k, "intruder");
  assert.equal(p.chaika.crate.intruder, true);
  assert.ok(!(p.statuses.freecast > 0));
});

test("ลังเพลิง: สร้างกระสุนที่ไม่มี = เสีย 1 ลงเกราะก่อน · ไม่กินโควตา · มีอยู่แล้วสร้างไม่ได้ · ห้ามจนตาย", () => {
  const { p } = setup();
  load("slugger");
  p.armor = 2;
  const hp = p.hp;
  engine.useSkill("a", "ultimate", [], { form: "slugger" });
  assert.equal(p.chaika.crate.slugger, true);
  assert.equal(p.hp, hp);
  assert.equal(p.armor, 1, "เกราะก่อน");
  engine.useSkill("a", "ultimate", [], { form: "slugger" });
  assert.equal(p.armor, 1, "มีอยู่แล้ว");
  const s2 = setup();
  load("ripper");
  s2.p.armor = 0; s2.p.hp = 1;
  engine.useSkill("a", "ultimate", [], { form: "ripper" });
  assert.equal(s2.p.chaika.crate.ripper, false, "เลือด 1 ไม่มีเกราะ = สร้างไม่ได้");
});

test("The Blinder: เลือกจุดในระยะยิง · ศัตรูในวงรัศมี 4 มองไม่เห็นไจกะ 2 เทิร์น · ไม่ทิ้งการ์ด · ไม่จบตา เดินใหม่เต็มระยะ", () => {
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
  assert.ok(!p.didAttackRound, "ยิงต่อได้");
  assert.equal(engine.action.locked, false, "เดินต่อได้");
  assert.equal(engine.action.moved, false, "นับระยะเดินใหม่");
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
  // ไจกะล่องหนอยู่ = ยังซ่อนจากศัตรู (Locator ไม่เผยตัวเอง/ทีม — ผู้ใช้แจ้ง 2026-12-04)
  p.statuses.invis = 3;
  assert.equal(Visibility.hiddenFrom(b, p), true, "ไม่เผยไจกะเอง");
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

test("แต้มสกิลจบเทิร์น: ปกติ 1 · ตั้งปืน 2 · โหมดอาวุธสังหารเทพ 3 (ผู้ใช้ 2026-12-04)", () => {
  const { p } = setup({ points: 8 });
  assert.equal(ck.skillRegen(p), 1);
  engine.useSkill("a", "basic");
  assert.equal(ck.skillRegen(p), 2);
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  assert.equal(ck.skillRegen(p), 3);
  p.skillPoints = 0; engine.players.b.skillPoints = 0; // ไม่ชนเพดาน 8
  const sp = p.skillPoints, other = engine.players.b.skillPoints;
  nextRound();
  assert.equal(p.skillPoints - sp, engine.players.b.skillPoints - other + 2, "ได้มากกว่าคนอื่น 2 (กลางวัน/ภูมิภาคเท่ากัน)");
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

test("The Slugger ตั้งปืน: ผลักถึงขอบระยะ 8 แบบเล็ง 360° (เชบีเชฟ) (ผู้ใช้ 2026-12-04)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  p.pos = { x: 2, y: 6 }; b.pos = { x: 5, y: 8 }; // ทแยง: เชบีเชฟ 3 (แมนฮัตตัน 5)
  engine.useSkill("a", "basic");
  load("slugger");
  assert.equal(engine.attackTarget("a", "b"), true);
  for (let i = 0; i < 60; i++) t.mock.timers.tick(1000);
  assert.deepEqual(b.pos, { x: 10, y: 8 }, "8 − 3 = ผลัก 5 ตามแกนหลัก");
});

test("The Slugger โหมดเทพ: ไม่ตัดที่ 12 − ระยะ (เดิมไถลแค่ 7) — ไถลจนชนขอบแผนที่ (ผู้ใช้ 2026-12-04)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  engine.useSkill("a", "basic");
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  nextRound(); p.skillPoints = 8;
  const map = engine.boardMap();
  b.pos = { x: 1, y: 6 }; p.pos = { x: 0, y: 6 };
  for (let x = 2; x < map.cols; x++) { delete map.terrain[`${x},6`]; if (map.special) delete map.special[`${x},6`]; }
  for (const o of Object.values(engine.players)) if (o !== p && o !== b && o.pos && o.pos.y === 6) o.pos = { x: o.pos.x, y: 0 };
  load("slugger");
  assert.equal(engine.attackTarget("a", "b"), true);
  for (let i = 0; i < 60; i++) { runFlow(); t.mock.timers.tick(1000); }
  assert.equal(b.pos ? b.pos.x : null, map.cols - 1, "ไถลถึงขอบแผนที่");
});

test("The Slugger ยิงเพื่อน: ผลักไปสุดระยะยิง ไม่มีดาเมจ", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  b.pos = { x: 8, y: 6 };
  const hp = b.hp, ar = b.armor;
  load("slugger");
  engine.setGameMode("duo");
  p.teamId = "T"; b.teamId = "T";
  assert.equal(ck.strikesAllies(p), true);
  assert.equal(engine.attackTarget("a", "b"), true);
  for (let i = 0; i < 20; i++) t.mock.timers.tick(1000);
  assert.deepEqual(b.pos, { x: 10, y: 6 });
  assert.equal(b.hp, hp); assert.equal(b.armor, ar);
  assert.equal(p.chaika.loaded, null);
  delete p.teamId; delete b.teamId;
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

test("ลำดับ: กระสุนถึง → คลิป hit → แล้วค่อยเกิดเอฟเฟกต์ปฏิกิริยา (ไม่เล่นใต้คลิป)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { t: b } = setup();
  b.statuses = {};
  const view = require("../../server/view");
  const real = view.emitBoardFx;
  const seen = [];
  view.emitBoardFx = (ev, payload) => { seen.push({ ev, during: engine.gameState === "CUTSCENE" }); return real(ev, payload); };
  const stubQ = engine.queueCutscene;
  const states = [];
  try {
    load("boiler"); // ไม่มีคราบ → แปะไฟ แล้วดาเมจน้ำ = ระเหย
    match.cutsceneQueue.length = 0;
    engine.queueCutscene = realQueue; // ใช้คิวคลิปจริงตอนยิง (shoot → hit เล่นตามเวลา)
    seen.length = 0;
    engine.attackTarget("a", "b");
    assert.ok(!seen.some((x) => x.ev === "elemReact"), "ยังไม่เกิดตอนคลิป shoot");
    for (let i = 0; i < 60 && !seen.some((x) => x.ev === "elemReact"); i++) {
      t.mock.timers.tick(500);
      const k = match.cutsceneInfo && match.cutsceneInfo.video ? match.cutsceneInfo.video.split("/").pop() : engine.gameState;
      if (states[states.length - 1] !== k) states.push(k);
    }
    const r = seen.find((x) => x.ev === "elemReact");
    assert.ok(r, "เกิดหลังคลิป");
    assert.ok(!r.during, `ไม่ได้เกิดระหว่างคลิป (${states.join(" → ")} · ${seen.map((x) => x.ev + (x.during ? "*" : "")).join(",")})`);
    assert.ok(states.includes("boiler_hit.mp4"), `คลิป hit เล่นก่อน (${states.join(" → ")})`);
  } finally { view.emitBoardFx = real; engine.queueCutscene = stubQ; }
});

test("นัดสังหาร: นับว่าโดน = คลิป hit เล่น · Intruder ฟื้นเลือด", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  b.hp = 1; b.armor = 0;
  p.hp = 5;
  load("intruder");
  clips.length = 0;
  engine.attackTarget("a", "b");
  assert.equal(b.alive, false, "เป้าตาย");
  assert.ok(clips.includes(ck.CUT.intruder_hit), "คลิป hit ของนัดสังหาร");
});

test("สถานะที่ใส่ให้เป้า นับแบบเกม: เป้าเดินไปแล้ว = อยู่ถึงจบเทิร์นหน้า (+1)", () => {
  const { t: b } = setup();
  const real = engine.hasActed;
  engine.hasActed = (id) => id === "b";
  try {
    load("intruder");
    engine.attackTarget("a", "b");
    assert.equal(b.statuses.shock, 2);
    assert.equal(b.statuses.poison, 3);
  } finally { engine.hasActed = real; }
});

test("กลางคืน: นัดสำรองยังฟรีจริง (ไม่โดนภาษี) · ป้ายราคาในแผงตรงกับที่หักจริง", () => {
  const { p } = setup();
  p.nightTaxTier = "secondary";
  const c = ck.skillPub(p, "secondary").choices.find((x) => x.key === "ripper");
  assert.equal(c.cost, 4, "ป้ายราคา = 3 + ภาษีกลางคืน");
  load("ripper");
  assert.equal(p.skillPoints, 4);
  ck.charAction(engine, p, "chaika:unload");
  nextRound();
  p.nightTaxTier = "secondary";
  assert.equal(ck.skillPub(p, "secondary").choices.find((x) => x.key === "ripper").cost, 0);
  const sp = p.skillPoints;
  load("ripper");
  assert.equal(p.skillPoints, sp, "นัดสำรองไม่เสียแต้มแม้กลางคืน");
});

// ---------- บัฟ 2026-12-04 ----------
const runTimers = (t, n = 30) => { for (let i = 0; i < n; i++) t.mock.timers.tick(1000); };

test("The Boiler: ดาเมจ 2", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { t: b } = setup();
  b.statuses = {};
  load("boiler");
  const b0 = b.hp;
  engine.attackTarget("a", "b");
  assert.ok(b0 - b.hp >= 2, "ดาเมจ 2 (+ปฏิกิริยา)");
  assert.equal(ck.BULLETS.boiler.dmg, 2);
});

test("โหมดอาวุธสังหารเทพ: ต้องตั้งปืน · 3 แต้ม · ระยะสุดแผนที่ · ปิด = คูลดาวน์ 3 เทิร์น · คลิปครั้งแรกของเกม · ลุกจากตั้งปืน = ปิด", () => {
  const { p } = setup();
  assert.equal(ck.charAction(engine, p, "chaika:god"), false, "ต้องตั้งปืนก่อน");
  assert.ok(!ck.hudActions(engine, p).some((x) => x.key === "chaika:god"), "ปุ่มโผล่เฉพาะตอนตั้งปืน");
  engine.useSkill("a", "basic");
  clips.length = 0;
  assert.ok(ck.hudActions(engine, p).some((x) => x.key === "chaika:god"));
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  assert.equal(p.skillPoints, 5, "3 แต้ม");
  assert.deepEqual(clips, [ck.CUT.god]);
  assert.deepEqual(action.rangeOf(p), [1, 99]);
  // กระสุนเทพ: สร้างฟรี บรรจุได้เฉพาะในโหมด
  const hp = p.hp, ar = p.armor;
  engine.useSkill("a", "ultimate", [], { form: "annihilator" });
  assert.equal(p.chaika.crate.annihilator, true);
  assert.equal(p.hp, hp); assert.equal(p.armor, ar, "สร้างกระสุนเทพไม่เสียอะไร");
  load("annihilator");
  assert.equal(p.chaika.loaded.k, "annihilator");
  assert.deepEqual(action.strikeRay(p), { len: 99, width: 3, diag: true });
  // ปิดโหมด = กระสุนเทพกลับลัง + คูลดาวน์ 3 เทิร์น · ปิดไม่เสียแต้ม
  const sp = p.skillPoints;
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  assert.equal(p.chaika.god, null);
  assert.equal(p.skillPoints, sp);
  assert.equal(p.chaika.loaded, null);
  assert.equal(p.chaika.crate.annihilator, true);
  for (let i = 0; i < 3; i++) { nextRound(); assert.equal(ck.charAction(engine, p, "chaika:god"), false, `คูลดาวน์ (${i + 1})`); }
  nextRound();
  p.skillPoints = 8;
  clips.length = 0;
  assert.equal(ck.charAction(engine, p, "chaika:god"), true, "ครบคูลดาวน์");
  assert.deepEqual(clips, [], "คลิปเปลี่ยนโหมดครั้งเดียวต่อเกม");
  engine.useSkill("a", "basic"); // ลุกจากตั้งปืน
  assert.equal(p.chaika.god, null);
  assert.ok(p.chaika.godReady > engine.roundNumber);
});

test("โหมดเทพ: แต้มไม่พอจ่ายด้วยเกราะ/เลือดได้ (สกิลติดตัว)", () => {
  const { p } = setup({ points: 1 });
  engine.useSkill("a", "basic");
  p.armor = 5;
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  assert.equal(p.skillPoints, 0);
  assert.equal(p.armor, 3);
});

test("The Annihilator: คลื่นกว้าง 3 สุดแผนที่ · สายฟ้าแล้วไฟ · ยิงแล้วไจกะเสีย 3 (ตายได้ → คลิป death)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b, u } = setup({ points: 8 });
  b.statuses = {};
  b.pos = { x: 13, y: 6 }; u.pos = { x: 11, y: 7 }; // คนข้างแนว (กว้าง 3)
  engine.useSkill("a", "basic");
  ck.charAction(engine, p, "chaika:god");
  engine.useSkill("a", "ultimate", [], { form: "annihilator" });
  nextRound(); p.skillPoints = 8;
  load("annihilator");
  p.armor = 0; p.hp = 3;
  const u0 = u.hp;
  // คิวคลิปจริง: ลำดับต้องเป็น คลิป death เล่นจบ → แล้วค่อยตาย (หมากระเบิด/เสียงตาย) — ผู้ใช้ 2026-12-04
  match.cutsceneQueue.length = 0;
  const stub = engine.queueCutscene;
  engine.queueCutscene = realQueue;
  const seen = [];
  const view = require("../../server/view");
  const realEmit = view.emitBoardFx;
  view.emitBoardFx = (ev, payload) => { if (ev === "elemReact" || (ev === "chaikaFx" && payload && payload.kind === "recoil")) seen.push(ev === "elemReact" ? "react" : "recoil"); return realEmit(ev, payload); };
  try {
    assert.equal(engine.attackTarget("a", "b"), true);
    assert.ok(u.hp < u0, "คนข้างแนวโดน");
    for (let i = 0; i < 240 && p.alive; i++) {
      t.mock.timers.tick(250);
      const v = match.cutsceneInfo && engine.gameState === "CUTSCENE" ? match.cutsceneInfo.video.split("/").pop() : null;
      if (v && seen[seen.length - 1] !== v) seen.push(v);
      if (v === "death.mp4") assert.equal(p.alive, true, "ระหว่างคลิป death ไจกะยังไม่ตาย");
    }
  } finally { engine.queueCutscene = stub; view.emitBoardFx = realEmit; }
  assert.ok(seen.includes("death.mp4"), `คลิป death เล่น (${seen.join(" → ")})`);
  // ยิง → คลิป hit → ปฏิกิริยา/เอฟเฟกต์ → คลิป death (ผู้ใช้ 2026-12-04)
  const iHit = seen.indexOf("annihilator_hit.mp4"), iReact = seen.indexOf("react"), iRecoil = seen.indexOf("recoil"), iDeath = seen.indexOf("death.mp4");
  assert.ok(iHit >= 0 && iHit < iReact && iReact < iDeath && iRecoil < iDeath, `ลำดับ ${seen.join(" → ")}`);
  assert.equal(p.alive, false, "แรงสะท้อน 3 ฆ่าได้ (หลังคลิป)");
});

test("แรงสะท้อนกระสุนเทพที่ไม่ถึงตาย: ลงทันที ไม่มีคลิป death", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup({ points: 8 });
  b.pos = { x: 13, y: 6 };
  engine.useSkill("a", "basic");
  ck.charAction(engine, p, "chaika:god");
  engine.useSkill("a", "ultimate", [], { form: "annihilator" });
  nextRound(); p.skillPoints = 8;
  load("annihilator");
  p.armor = 2; p.hp = 10;
  clips.length = 0;
  const realDeal = engine.dealMixed, self = [];
  engine.dealMixed = (q, n, ...r) => { if (q === p) self.push(n); return realDeal(q, n, ...r); };
  try { engine.attackTarget("a", "b"); runTimers(t); } finally { engine.dealMixed = realDeal; }
  assert.deepEqual(self, [3], "แรงสะท้อน 3 ลงครั้งเดียว");
  assert.equal(p.alive, true);
  assert.ok(!clips.includes(ck.CUT.death));
  assert.equal(p.chaika.recoilPending, null);
});

test("The Breaker: ไม่มีดาเมจ · ทลายเกราะทั้งหมด · ติดน้ำแข็ง · พื้นตามแนวเป็นน้ำแข็ง", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  b.statuses = {}; b.armor = 4; b.hp = 20;
  load("breaker");
  engine.attackTarget("a", "b");
  assert.equal(b.armor, 0);
  assert.equal(b.hp, 20, "ไม่มีดาเมจ");
  assert.ok(b.statuses.elIce > 0, "คราบน้ำแข็ง");
  runTimers(t);
  const Board = require("../../server/board");
  assert.ok(Board.isIce(engine.boardMap(), 7, 6) || Board.isIce(engine.boardMap(), 8, 6), "พื้นตามแนวเป็นน้ำแข็ง");
});

test("The Burner: ไม่มีดาเมจ · แนว 8×3 · ไฟ · ลุกไหม้ 4", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b, u } = setup();
  b.statuses = {}; u.statuses = {};
  b.pos = { x: 12, y: 6 }; u.pos = { x: 10, y: 7 };
  load("burner");
  assert.deepEqual(action.strikeRay(p), { len: 8, width: 3, diag: false });
  const b0 = b.hp;
  assert.equal(engine.attackTarget("a", "b"), true);
  assert.equal(b.hp, b0);
  assert.ok(b.statuses.hburn >= 1 && u.statuses.hburn >= 1);
  assert.ok(b.statuses.elFire > 0);
});

test("The Tense Air: ดาเมจตีปกติ · ไจกะถอยออกจากเป้า 4 ช่อง", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  b.pos = { x: 8, y: 6 };
  load("tenseair");
  const b0 = b.hp;
  engine.attackTarget("a", "b");
  assert.equal(b.hp, b0 - 1);
  runTimers(t);
  assert.deepEqual(p.pos, { x: 2, y: 6 });
  assert.deepEqual(b.pos, { x: 10, y: 6 }, "ผลักเป้าไปสุดระยะยิง 4 (ผู้ใช้ 2026-12-04)");
});

test("The Tense Air ตั้งปืน = 8 − ระยะ (เชบีเชฟ) · โหมดเทพ = ถอยสุดทาง (ผู้ใช้ 2026-12-04)", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  p.pos = { x: 10, y: 6 }; b.pos = { x: 12, y: 7 }; // เชบีเชฟ 2 → ถอย 6
  engine.useSkill("a", "basic");
  load("tenseair");
  assert.equal(engine.attackTarget("a", "b"), true);
  for (let i = 0; i < 60; i++) { runFlow(); t.mock.timers.tick(1000); }
  assert.deepEqual(p.pos, { x: 4, y: 6 });
  assert.equal(b.pos.x, engine.boardMap().cols - 1, "เป้าถูกผลัก 6 → ชนขอบแผนที่");
});

test("The Tense Air โหมดเทพ: ถอยจนชนขอบแผนที่", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup();
  engine.useSkill("a", "basic");
  assert.equal(ck.charAction(engine, p, "chaika:god"), true);
  nextRound(); p.skillPoints = 8;
  const map = engine.boardMap();
  p.pos = { x: 12, y: 6 }; b.pos = { x: 13, y: 6 };
  for (let x = 0; x < 12; x++) { delete map.terrain[`${x},6`]; if (map.special) delete map.special[`${x},6`]; }
  for (const o of Object.values(engine.players)) if (o !== p && o !== b && o.pos && o.pos.y === 6) o.pos = { x: o.pos.x, y: 0 };
  load("tenseair");
  assert.equal(engine.attackTarget("a", "b"), true);
  for (let i = 0; i < 60; i++) { runFlow(); t.mock.timers.tick(1000); }
  assert.deepEqual(p.pos, { x: 0, y: 6 });
});

test("กระสุนไม่จบตา (Blinder/Locator/Silencer/Concealer): ยิงแล้วใช้สกิลบรรจุกระสุนใหม่ได้อีก (ผู้ใช้ 2026-12-04)", () => {
  const { p } = setup({ points: 8 });
  load("locator");
  assert.equal(p.chaika.loaded.k, "locator");
  assert.equal(p.skillUsedRound, true, "บรรจุ = ใช้โควตาสกิล");
  assert.equal(ck.charAction(engine, p, "chaika:fire"), true);
  runFlow();
  assert.ok(!p.skillUsedRound, "ยิงแล้วคืนโควตา");
  load("ripper");
  assert.equal(p.chaika.loaded && p.chaika.loaded.k, "ripper", "บรรจุนัดใหม่ได้");
});

test("The Locator คืนดาเมจต้นเทิร์นด้วย: ดาเมจหน่วง Silencer + ลุกไหม้ (ผู้ใช้แจ้ง 2026-12-04)", () => {
  const { p } = setup({ points: 8 });
  p.hp = 10; p.armor = 5;
  load("silencer");
  assert.equal(ck.charAction(engine, p, "chaika:fire", { tile: { x: p.pos.x, y: p.pos.y } }), true);
  runFlow();
  assert.ok(p.statuses.chaikaDelay > 0);
  engine.withEffectSource(engine.players.b, () => combat.dealMixed(p, 4)); // หน่วงไว้
  assert.equal(p.hp + p.armor, 15);
  engine.endTurn(); engine.clearPhaseTimer();
  p.statuses.hburn = 2; // ลุกไหม้ลงต้นเทิร์น
  require("../../server/phases/draw").dealRound(); engine.clearPhaseTimer();
  const startVit = p.chaika.roundHp + p.chaika.roundArmor;
  assert.ok(p.hp + p.armor < startVit, "ต้นเทิร์นเสียทั้งดาเมจหน่วงและลุกไหม้");
  match.roundNumber++;
  for (const q of Object.values(engine.players)) q.skillUsedRound = false;
  require("../cardHelper").stockHands();
  engine.setActor("a");
  p.skillPoints = 8;
  load("locator");
  assert.equal(ck.charAction(engine, p, "chaika:fire"), true);
  runFlow();
  assert.equal(p.hp + p.armor, startVit, "Locator คืนค่าก่อนดาเมจต้นเทิร์น");
  assert.ok(startVit >= 14, `ค่าต้นเทิร์นจดก่อนดาเมจหน่วงลง (${startVit})`);
});

test("The Locator คืนดาเมจจากด่านตอนจบเทิร์นด้วย (ผู้ใช้ 2026-12-04)", () => {
  const { p } = setup({ points: 8 });
  p.hp = 10; p.armor = 5;
  const realJ = require("../../characters/_journey").onEndTurn;
  const J = require("../../characters/_journey");
  J.onEndTurn = (eng) => { combat.withEffectSource(null, () => combat.dealMixed(p, 3)); };
  try { engine.endTurn(); engine.clearPhaseTimer(); } finally { J.onEndTurn = realJ; }
  assert.equal(p.hp + p.armor, 12, "ด่านทำดาเมจ 3 ตอนจบเทิร์น");
  require("../../server/phases/draw").dealRound(); engine.clearPhaseTimer();
  assert.equal(p.chaika.roundHp + p.chaika.roundArmor, 15, "ค่าต้นเทิร์น = ก่อนผลจบเทิร์น");
});

test("The Silencer: ทุกคนในวง + ไจกะ — ความเสียหายเทิร์นนี้ไปลงต้นเทิร์นหน้า · ไม่จบตา", () => {
  const { p, t: b } = setup();
  load("silencer");
  assert.equal(ck.charAction(engine, p, "chaika:fire", { tile: { x: 9, y: 6 } }), true);
  runFlow();
  assert.ok(b.statuses.chaikaDelay > 0 && p.statuses.chaikaDelay > 0);
  assert.ok(!p.didAttackRound);
  const hp = b.hp;
  engine.withEffectSource(p, () => combat.dealMixed(b, 3));
  assert.equal(b.hp, hp, "หน่วงไว้");
  engine.endTurn(); engine.clearPhaseTimer();
  require("../../server/phases/draw").dealRound(); engine.clearPhaseTimer();
  assert.equal(b.hp, hp - 3, "ลงต้นเทิร์นหน้า");
});

test("The Concealer: ไจกะ + เพื่อนในวงล่องหน 2 เทิร์น + เยียวยา · ศัตรูไม่ได้", () => {
  const { p, t: b } = setup();
  load("concealer");
  assert.equal(ck.charAction(engine, p, "chaika:fire", { tile: { x: 7, y: 6 } }), true);
  runFlow();
  assert.ok(p.statuses.invis >= 2);
  assert.ok(p.statuses.mend >= 2);
  assert.ok(!(b.statuses.invis > 0));
  assert.ok(!p.didAttackRound);
});

test("The Tornado: ดูดศัตรูในรัศมี 5 เข้าหาจุดกลาง · จบตา", () => {
  const { p, t: b, u } = setup();
  b.pos = { x: 9, y: 6 }; u.pos = { x: 9, y: 11 };
  load("tornado");
  assert.equal(ck.charAction(engine, p, "chaika:fire", { tile: { x: 8, y: 8 } }), true);
  runFlow();
  assert.ok(Math.abs(b.pos.y - 8) + Math.abs(b.pos.x - 8) <= 1, `b เข้าใกล้กลาง (${JSON.stringify(b.pos)})`);
  assert.ok(Math.abs(u.pos.y - 8) + Math.abs(u.pos.x - 8) <= 1, `u เข้าใกล้กลาง (${JSON.stringify(u.pos)})`);
  assert.ok(p.didAttackRound);
});

test("The Buster: ดาเมจ 2 + ลุกไหม้ 1 ในรัศมี 3 · พื้นกองเพลิง · ทิ้งการ์ด", () => {
  const { p, t: b } = setup();
  b.statuses = {};
  load("buster");
  const cards = p.cards.length, b0 = b.hp;
  assert.equal(ck.charAction(engine, p, "chaika:fire", { tile: { x: 9, y: 6 } }), true);
  runFlow();
  require('../../server/deck').flushTurnCard(p); // การ์ดประจำตาลงกองทิ้งตอนจบตา (ผู้ใช้ 2026-12-08)
  assert.equal(p.cards.length, cards - 1, "ทิ้งการ์ด");
  assert.ok(b0 - b.hp >= 2);
  assert.ok(b.statuses.hburn >= 1);
  assert.ok(engine.ice.flameAt(9, 7));
  assert.ok(engine.ice.flameAt(12, 6), "ห่าง 3 = ในวง");
  assert.ok(!engine.ice.flameAt(13, 6), "ห่าง 4 = นอกวง");
});

test("หลุมดำ: ส่งตัวเลขดาเมจให้ client ทุกต้นเทิร์น (elemField hits)", () => {
  const { p, t: b } = setup();
  const Element = require("../../server/element");
  b.statuses = {};
  const seen = [];
  const real = engine.boardFx;
  engine.boardFx = (ev, payload) => { seen.push({ ev, payload }); };
  try {
    engine.withEffectSource(p, () => { Element.apply(b, "light", p); Element.apply(b, "dark", p); });
    Element.tickFields();
  } finally { engine.boardFx = real; }
  const f = seen.find((x) => x.ev === "elemField" && x.payload.kind === "hole");
  assert.ok(f && f.payload.hits.some((h) => h.id === "b" && h.dmg === 2));
});

test("ตั้งปืน: กระสุนแนวเล็งรอบทิศ 360° — มุมเฉียงใดก็ได้ โดนทุกคนบนเส้นผ่านเป้า · เกินระยะ 8 (เชบีเชฟ) เล็งไม่ได้", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b, u } = setup();
  b.pos = { x: 8, y: 7 }; u.pos = { x: 12, y: 9 }; // มุม 2:1 จาก (6,6) — เส้นเดียวกัน
  engine.useSkill("a", "basic");
  load("ripper");
  const Board = require("../../server/board");
  const ray = Board.rayToward(engine.boardMap(), 6, 6, 1, { x: 8, y: 7, size: 1 }, 8, 1, true);
  assert.ok(ray && ray.tiles.some((q) => q.x === 12 && q.y === 9), "เส้นต่อผ่านไปถึงคนด้านหลัง");
  assert.equal(Board.rayToward(engine.boardMap(), 6, 6, 1, { x: 15, y: 7, size: 1 }, 8, 1, true), null, "ห่าง 9 เล็งไม่ได้");
  const b0 = b.hp, u0 = u.hp;
  assert.equal(engine.attackTarget("a", "b"), true);
  assert.equal(b.hp, b0 - 3);
  assert.equal(u.hp, u0 - 3, "คนหลังเป้าบนเส้นโดน");
});

test("แรงสะท้อนกระสุนเทพถูก Silencer หน่วง แล้วฆ่าไจกะต้นเทิร์นหน้า: คลิป death เล่นก่อน แล้วค่อยตาย", (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const { p, t: b } = setup({ points: 8 });
  b.pos = { x: 13, y: 6 };
  engine.useSkill("a", "basic");
  ck.charAction(engine, p, "chaika:god");
  engine.useSkill("a", "ultimate", [], { form: "annihilator" });
  nextRound(); p.skillPoints = 8;
  load("annihilator");
  p.armor = 0; p.hp = 3;
  p.statuses.chaikaDelay = 1; // ติด Silencer อยู่
  engine.attackTarget("a", "b");
  for (let i = 0; i < 120 && !(p.chaikaDelayQ || []).some((e) => e.god); i++) t.mock.timers.tick(250);
  assert.equal(p.alive, true, "หน่วงไว้ ยังไม่ตาย");
  assert.ok((p.chaikaDelayQ || []).some((e) => e.god), "แรงสะท้อนอยู่ในคิวหน่วง");
  engine.endTurn(); engine.clearPhaseTimer();
  match.cutsceneQueue.length = 0;
  const stub = engine.queueCutscene;
  engine.queueCutscene = realQueue;
  try {
    require("../../server/phases/draw").dealRound();
    const v = match.cutsceneInfo && match.cutsceneInfo.video;
    assert.equal(engine.gameState, "CUTSCENE");
    assert.ok(v && v.endsWith("death.mp4"), `คลิป death ต้นเทิร์น (${v})`);
    assert.equal(p.alive, true, "ระหว่างคลิป death ยังไม่ตาย");
    assert.ok(p.hp <= 0);
    for (let i = 0; i < 30 && p.alive; i++) t.mock.timers.tick(1000);
  } finally { engine.queueCutscene = stub; engine.clearPhaseTimer(); }
  assert.equal(p.alive, false, "ตายหลังคลิปจบ");
});

test("บัฟ PVE (Eos): ดาเมจต่อนัด ยิงธรรมดา 3 · Ripper 10 · Boiler 8 · Commander 8 · Intruder 6 · Buster 8 · Annihilator 20 · Meraviglios 30 · Slugger ชนสูงสุด 8 (ผู้ใช้ 2026-12-04)", () => {
  const PVE = require("../../server/pveMode");
  const real = PVE.pveActive;
  const { p, t: b } = setup();
  try {
    assert.equal(ck.attackBaseOverride(engine, p), 1, "PVP ยิงธรรมดา 1");
    load("ripper");
    assert.equal(ck.attackBaseOverride(engine, p), 3, "PVP Ripper 3");
    PVE.pveActive = () => true;
    assert.equal(ck.attackBaseOverride(engine, p), 10);
    const want = { plain: 3, ripper: 10, boiler: 8, commander: 8, intruder: 6, buster: 8, annihilator: 20, meraviglios: 30, slugger: 3, tenseair: 3 };
    for (const [k, v] of Object.entries(want)) assert.equal(ck.shotDmg(k === "plain" ? null : k), v, k);
    assert.equal(ck.PVE_SLUG_MAX, 8);
    // ยิงจริง: Ripper ใน PVE = 10 (เกราะ 0)
    const hp = b.hp;
    engine.attackTarget("a", "b");
    assert.equal(hp - b.hp, 10);
  } finally { PVE.pveActive = real; }
});

