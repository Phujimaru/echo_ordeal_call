// โรลันด์ (Black Silence) — GRID_PLAN §7.25 · characters/roland.js
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../../server.js");
const roland = require("../../characters/roland");

const R = "r", E = "e";
const real = {};
const realRandom = Math.random;
let queue = [];
const runBeats = () => { while (queue.length) queue.shift()(); };

function player(id, characterId) {
  return { id, name: id, avatar: 0, color: "#fff", characterId, hp: 7, armor: 3, skillPoints: 0, alive: true, shield: 0, cards: [{ value: 1, color: "red" }, { value: 1, color: "blue" }], takeCard: false, statuses: {}, statusAmt: {}, inventory: [], gold: 0 };
}
function setup(far) {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  engine.players[R] = player(R, "roland");
  engine.players[E] = player(E, "dummy");
  engine.startMatch(); require("../cardHelper").stockHands(40, 0);
  engine.clearPhaseTimer();
  queue = [];
  const r = engine.players[R], e = engine.players[E];
  r.pos = { x: 4, y: 4 };
  e.pos = far ? { x: 4 + far, y: 4 } : { x: 5, y: 4 };
  r.statuses = {}; e.statuses = {}; r.statusAmt = {}; e.statusAmt = {};
  r.skillPoints = 5;
  r.hp = 6; r.armor = 4;
  e.hp = 7; e.armor = 3;
  engine.boardMap().terrain = {};
  engine.setActor(R);
  roland.RNG.die = () => 0; // ปิด Roll & Roll ในเทสต์ทั่วไป (เทสต์เฉพาะตั้งเอง)
  roland.RNG.pct = () => 100;
  return { r, e, s: r.roland };
}
const give = (s, k) => { s.seq += 1; const uid = `t${s.seq}`; s.hand = [{ uid, k }]; return uid; };
function use(k, s, targets, opts = {}) {
  engine.useSkill(R, "basic", targets, { form: give(s, k), ...opts });
  runBeats();
}

test.before(() => {
  for (const k of ["triggerCutscene", "queueCutscene", "skillBeat", "deferAfterCutscene"]) real[k] = engine[k];
  engine.skillBeat = (sec, fn) => queue.push(fn);
  engine.deferAfterCutscene = (fn) => queue.push(fn);
  engine.queueCutscene = () => {};
  engine.triggerCutscene = () => {};
});
test.after(() => { Object.assign(engine, real); engine.clearPhaseTimer(); });
const realRng = { ...roland.RNG };
test.afterEach(() => { engine.clearPhaseTimer(); Math.random = realRandom; Object.assign(roland.RNG, realRng); });

test("ค่าพื้นฐานและการ์ดเริ่มเกม", () => {
  const { r } = setup();
  assert.strictEqual(roland.HP, 10);
  assert.strictEqual(roland.ARMOR, 5);
  assert.strictEqual(engine.maxHpOf(r), 10, "ตามสเปก ไม่บวกโบนัสกลาง");
  assert.strictEqual(engine.maxArmorOf(r), 5);
  assert.strictEqual(engine.maxSkillOf(r), 5);
  r.roland.started = false; r.roland.hand = [];
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(r.roland.hand.length, 3);
});

test("จั่วเลือกแบบที่ยังไม่ได้ใช้ก่อน และการ์ดค้างข้ามเทิร์น", () => {
  const { r, s } = setup();
  s.started = true; s.hand = [];
  s.used = roland.CARD_KEYS.filter((k) => k !== "mook");
  roland.onRoundStartTick(engine, r);
  assert.deepStrictEqual(s.hand.map((c) => c.k), ["mook"]);
  roland.onEndTurn(engine);
  assert.strictEqual(s.hand.length, 1);
});

test("มือเก็บได้มากสุด 6 ใบ · จั่วเกินไม่ได้ ใบเดิมไม่หาย", () => {
  const { r, s } = setup();
  s.started = true;
  s.hand = [1, 2, 3, 4, 5].map((i) => ({ uid: `h${i}`, k: "ranga" }));
  s.bonusDraw = 3;
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(s.hand.length, roland.HAND_MAX);
  assert.deepStrictEqual(s.hand.slice(0, 5).map((c) => c.uid), ["h1", "h2", "h3", "h4", "h5"]);
  assert.strictEqual(s.bonusDraw, 0);
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(s.hand.length, 6);
});

test("BS Page ใช้ได้ 2 ครั้งต่อเทิร์น ไม่กินโควตา และได้ Furioso charge เฉพาะแบบใหม่", () => {
  const { r, e, s } = setup();
  use("ranga", s, [E]);
  use("ranga", s, [E]);
  assert.strictEqual(s.used.length, 1);
  assert.strictEqual(s.pages, 2);
  assert.ok(!r.skillUsedRound);
  const before = e.armor + e.hp;
  use("zelkova", s, [E]);
  assert.strictEqual(e.armor + e.hp, before, "ครั้งที่สามต้องไม่ทำงาน");
});

test("ห้ามสกิล: BS Page ยังใช้ได้ แต่ Emotion skill ไม่ได้", () => {
  const { r, e, s } = setup();
  r.statuses.noskill = 1;
  use("zelkova", s, [E]);
  assert.strictEqual(e.armor, 2);
  s.emotion = 5;
  engine.useSkill(R, "secondary", [], { form: "urging" });
  assert.ok(!s.egos.urging);
});

test("BS Page เปิดดูมือได้แม้ไม่มีเป้าในระยะ", () => {
  const { r, s } = setup(4);
  give(s, "allas");
  assert.strictEqual(roland.skillPub(r, "basic").browse, true);
});

test("นอกระยะกดไม่ได้และไม่เสียแต้ม", () => {
  const { r, s } = setup(2);
  use("allas", s, [E]);
  assert.strictEqual(r.skillPoints, 5);
  assert.strictEqual(s.hand.length, 1);
});

test("Allas: ราคา 2 · อ่อนแอ", () => {
  const { r, e, s } = setup();
  use("allas", s, [E]);
  assert.strictEqual(r.skillPoints, 3);
  assert.ok((e.statuses.weak || 0) > 0);
});

test("Zelkova: ดาเมจ 1 ครั้งเดียว + จั่วเพิ่มเทิร์นหน้า", () => {
  const { r, e, s } = setup();
  use("zelkova", s, [E]);
  assert.strictEqual(e.armor, 2);
  s.started = true;
  s.hand = [];
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(s.hand.length, 2);
});

test("Mook: แนว 2×1 · ทะลุเกราะ 1 + แต้มสกิล 3 · ต้นเทิร์นถัดไปจั่วเพิ่ม · Emotion Gauge +1", () => {
  const { r, e, s } = setup(2);
  r.skillPoints = 2;
  use("mook", s, [], { dir: "right" });
  assert.strictEqual(e.armor, 2);
  assert.strictEqual(e.hp, 6);
  assert.strictEqual(r.skillPoints, 3);
  assert.strictEqual(s.bonusDraw, 1);
  assert.strictEqual(s.gauge, 1);
});

test("Mook / Old Boys: ไม่เลือกทิศ หรือไม่มีศัตรูในแนว กดไม่ได้ ไม่เสียแต้ม", () => {
  const { r, s } = setup();
  use("mook", s, [E]);
  assert.strictEqual(r.skillPoints, 5);
  use("oldboys", s, [], { dir: "left" });
  assert.strictEqual(r.skillPoints, 5);
  assert.strictEqual(s.pages, 0);
});

test("Mook (สเปก 2026-12-14): โดนศัตรูคนแรกในแนวคนเดียว", () => {
  const { r, e, s } = setup();
  const f = engine.players.f = player("f", "dummy");
  f.pos = { x: 6, y: 4 }; f.statuses = {}; f.statusAmt = {}; f.hp = 7; f.armor = 3;
  r.skillPoints = 2;
  use("mook", s, [], { dir: "right" });
  delete engine.players.f;
  assert.strictEqual(e.armor + e.hp, 8);
  assert.strictEqual(f.armor + f.hp, 10);
  assert.strictEqual(r.skillPoints, 3);
});

test("Old Boys (สเปก 2026-12-14): ราคา 1 · แนว 3×1 พุ่งหาคนแรก · ดาเมจ 1 · เกราะ +1 · จั่วเพิ่ม · แต้มสกิล +2", () => {
  const { r, e, s } = setup(3);
  r.armor = 3; r.skillPoints = 1;
  use("oldboys", s, [], { dir: "right" });
  assert.deepStrictEqual(r.pos, { x: 6, y: 4 }, "พุ่งไปหยุดหน้าเป้า");
  assert.strictEqual(e.armor, 2);
  assert.strictEqual(r.armor, 4);
  assert.strictEqual(s.bonusDraw, 1);
  assert.strictEqual(r.skillPoints, 2, "1 − 1 + 2");
  assert.strictEqual(s.gauge, 1);
  assert.strictEqual(roland.CARDS.oldboys.cost, 1);
  assert.strictEqual(roland.CARDS.oldboys.area.kind, "line");
  assert.strictEqual(roland.CARDS.oldboys.area.len, 3);
  engine.setRoundNumber(engine.roundNumber + 1);
  r.skillPoints = 0;
  use("ranga", s, [E]);
  assert.strictEqual(r.skillPoints, 0, "ไม่มีโบนัสค้างไปเทิร์นหน้าแล้ว");
});

test("Old Boys: ไม่มีศัตรูในแนว 3 ช่องใช้ไม่ได้ ไม่เสียแต้ม", () => {
  const { r, s } = setup(4);
  use("oldboys", s, [], { dir: "right" });
  assert.strictEqual(r.skillPoints, 5);
  assert.strictEqual(s.pages, 0);
});

test("จั่วการ์ดไม่ซ้ำแบบที่อยู่ในมือ (ปรับ 2026-11-18)", () => {
  const { r, s } = setup();
  for (let round = 0; round < 40; round++) {
    s.started = false; s.hand = []; s.used = round % 2 ? [...roland.CARD_KEYS] : [];
    roland.onRoundStartTick(engine, r);
    s.bonusDraw = 5;
    roland.onRoundStartTick(engine, r);
    const kinds = s.hand.map((c) => c.k);
    assert.strictEqual(kinds.length, roland.HAND_MAX);
    assert.strictEqual(new Set(kinds).size, kinds.length, kinds.join(","));
  }
  s.hand = ["allas", "zelkova", "oldboys", "mook", "ranga"].map((k, i) => ({ uid: `x${i}`, k }));
  s.used = [];
  s.started = true; s.bonusDraw = 0;
  roland.onRoundStartTick(engine, r);
  assert.ok(["wheels", "crystal", "logic", "durandal"].includes(s.hand[5].k));
});

test("สนาม Eos: แต้มสกิลสูงสุด 8 · BS Page 5 ครั้งต่อเทิร์น (นอก Eos คง 5 / 2)", () => {
  const Fodlan = require("../../server/fodlan");
  const real = Fodlan.isEos;
  const { r, e, s } = setup();
  assert.strictEqual(engine.maxSkillOf(r), 5);
  Fodlan.isEos = () => true;
  try {
    assert.strictEqual(engine.maxSkillOf(r), 8);
    r.skillPoints = 8;
    e.hp = 30; e.armor = 0;
    for (let i = 0; i < 6; i++) use("ranga", s, [E]);
    assert.strictEqual(s.pages, 5, "ครั้งที่ 6 ไม่ทำงาน");
    assert.strictEqual(e.hp, 25);
    assert.strictEqual(roland.rolandState(engine, r).pagesMax, 5);
    assert.strictEqual(roland.skillLocks(engine, r).basic.locked, true);
  } finally { Fodlan.isEos = real; }
  assert.strictEqual(roland.rolandState(engine, r).pagesMax, 2);
});

test("Wheels: โดนในแนว 2×1 · ดาเมจ 2 · คนใกล้สุดสตั้น · เกราะ +1 · Emotion Gauge +2", () => {
  const { r, e, s } = setup();
  r.armor = 2;
  use("wheels", s, [], { dir: "right" });
  assert.strictEqual(e.armor, 1);
  assert.strictEqual(s.gauge, 2);
  assert.ok((e.statuses.stun || 0) > 0);
  assert.strictEqual(r.armor, 3);
});

test("Crystal: พุ่งถึงเป้าปลายระยะ ไม่ผลัก · หลบ 1 ครั้ง · สวนกลับกรอบ 3×3", () => {
  const { r, e, s } = setup(3);
  use("crystal", s, [], { dir: "right" });
  assert.deepStrictEqual(r.pos, { x: 6, y: 4 });
  assert.strictEqual(e.armor, 1);
  assert.deepStrictEqual(e.pos, { x: 7, y: 4 });
  assert.ok(roland.dodgeSure(engine, r));
  assert.ok(roland.grantedDodge(engine, r));
  assert.ok(!roland.grantedDodge(engine, r));
  assert.ok(roland.counters(r, null));
  assert.ok(roland.counterAnyRange(engine, r, { pos: { x: 7, y: 5 } }), "แนวทแยงในกรอบ 3×3");
  assert.ok(roland.counterAnyRange(engine, r, { pos: { x: 6, y: 5 } }));
  assert.ok(!roland.counterAnyRange(engine, r, { pos: { x: 8, y: 4 } }), "ห่าง 2 นอกกรอบ");
  assert.ok(!roland.counterAnyRange(engine, r, { pos: { x: 6, y: 6 } }));
});

test("Crystal: ไม่มีเป้าก็ใช้ได้ · พุ่งสุดแนว 4 ช่อง · ได้หลบ + สวนกลับ", () => {
  const { r, e, s } = setup(5);
  use("crystal", s, [], { dir: "right" });
  assert.strictEqual(r.skillPoints, 2);
  assert.deepStrictEqual(r.pos, { x: 8, y: 4 });
  assert.strictEqual(s.gauge, 2, "ไม่มีเป้าก็ได้เกจ");
  assert.strictEqual(e.armor + e.hp, 10);
  assert.ok(roland.dodgeSure(engine, r));
  assert.ok(roland.counters(r, null));
});

test("Crystal: ชนสิ่งกีดขวางหยุดหน้าสิ่งกีดขวาง · ไม่เลือกทิศกดไม่ได้", () => {
  const { r, s } = setup(5);
  engine.boardMap().terrain = { "6,4": "rock" };
  use("crystal", s, []);
  assert.strictEqual(r.skillPoints, 5);
  use("crystal", s, [], { dir: "right" });
  assert.deepStrictEqual(r.pos, { x: 5, y: 4 });
  assert.strictEqual(r.skillPoints, 2);
});

test("Atelier Logic: เลือกทิศ แนว 3×1 · ดาเมจ 2 · ประชิดผลัก 1 ช่องตามทิศ", () => {
  let c = setup(3);
  use("logic", c.s, [], { dir: "right" });
  assert.strictEqual(c.e.armor, 1);
  assert.strictEqual(c.e.pos.x, 7);
  c = setup();
  use("logic", c.s, [], { dir: "right" });
  assert.strictEqual(c.e.pos.x, 6);
  assert.strictEqual(c.e.armor, 1);
});

test("Atelier Logic: โดนศัตรูคนแรกในแนวคนเดียว · นอกแนวกดไม่ได้", () => {
  const { r, e, s } = setup();
  const f = engine.players.f = player("f", "dummy");
  f.pos = { x: 7, y: 4 }; f.statuses = {}; f.statusAmt = {}; f.hp = 7; f.armor = 3;
  use("logic", s, [], { dir: "right" });
  delete engine.players.f;
  assert.strictEqual(e.armor, 1);
  assert.strictEqual(f.armor + f.hp, 10);
  r.skillPoints = 5;
  use("logic", s, [], { dir: "up" });
  assert.strictEqual(r.skillPoints, 5);
  const c = setup(4);
  use("logic", c.s, [], { dir: "right" });
  assert.strictEqual(c.r.skillPoints, 5);
});

test("Durandal: ดาเมจ 1 สองครั้ง · ไม่มีเสริมพลัง", () => {
  const { r, e, s } = setup();
  use("durandal", s, [E]);
  assert.strictEqual(e.armor, 1);
  roland.onRoundStartTick(engine, r);
  assert.ok(!r.statuses.might);
});

test("Deep of Emotion: Gauge เต็ม 6 = Emotion Level +1 เกจกลับ 0 · ความจุแต้มสกิล +1 (มากสุด 4 ครั้ง)", () => {
  const { r, e, s } = setup();
  e.hp = 40; e.armor = 0;
  const play = (k) => { s.pages = 0; r.skillPoints = 5; use(k, s, [E]); };
  play("durandal"); play("durandal");
  assert.strictEqual(s.gauge, 4);
  assert.strictEqual(s.emotion, 0);
  play("durandal");
  assert.strictEqual(s.emotion, 1);
  assert.strictEqual(s.gauge, 0);
  assert.strictEqual(engine.maxSkillOf(r), 6);
  play("ranga");
  assert.strictEqual(s.gauge, 1, "การ์ดเกจ 1");
  s.gauge = 5;
  play("durandal");
  assert.strictEqual(s.gauge, 0, "ส่วนเกินหาย");
  assert.strictEqual(s.emotion, 2);
  s.emotion = 4; s.capUps = 4; s.gauge = 4;
  play("durandal");
  assert.strictEqual(s.emotion, 5);
  assert.strictEqual(engine.maxSkillOf(r), 9, "ความจุเพิ่มได้มากสุด 4 ครั้ง");
  s.gauge = 4;
  play("durandal");
  assert.strictEqual(s.emotion, 5, "Level สูงสุด 5");
  s.emotion = 0;
  assert.strictEqual(engine.maxSkillOf(r), 9, "ใช้ Emotion ไปแล้วความจุไม่ลด");
});

test("ตีปกติ/ตีสวนไม่ให้ Emotion Gauge (ได้จากการ์ดเท่านั้น)", () => {
  const { r, e, s } = setup();
  roland.onStrikeResolved(engine, r, e, { dmg: 1 }, { counter: true });
  roland.onStrikeResolved(engine, r, e, { dmg: 2 }, {});
  assert.strictEqual(s.gauge, 0);
  assert.strictEqual(s.emotion, 0);
});

test("Black Silence: ต้นเทิร์นฟื้นแต้มสกิล +1 ต่อความจุทุก 4 (มากสุด 2) · ต้นเกมไม่ฟื้น", () => {
  const { r, s } = setup();
  s.started = false; s.hand = []; r.skillPoints = 0;
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(r.skillPoints, 0);
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(r.skillPoints, 1, "ความจุ 5 → +1");
  s.capUps = 3; r.skillPoints = 0;
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(r.skillPoints, 2, "ความจุ 8 → +2");
  s.capUps = 4; r.skillPoints = 0;
  roland.onRoundStartTick(engine, r);
  assert.strictEqual(r.skillPoints, 2, "ความจุ 9 → มากสุด 2");
});

test("Roll & Roll: 4–6 แต้มสกิล +1 · 1–3 เกราะ +1 · ออก 1/6 โอกาส 20% ได้ BS Page เพิ่ม", () => {
  const { r, e, s } = setup();
  e.hp = 40; e.armor = 0;
  roland.RNG.die = () => 5;
  r.skillPoints = 5;
  use("ranga", s, [E]);
  assert.strictEqual(r.skillPoints, 5, "ranga ราคา 0 · ทอย 5 = +1 แต่เต็มแล้ว");
  r.skillPoints = 0;
  use("ranga", s, [E]);
  assert.strictEqual(r.skillPoints, 1);
  roland.RNG.die = () => 2;
  r.armor = 1; s.pages = 0;
  use("ranga", s, [E]);
  assert.strictEqual(r.armor, 2);
  // ออก 6 แต่ไม่ติด 20%
  s.pages = 0; roland.RNG.die = () => 6; roland.RNG.pct = () => 50;
  use("ranga", s, [E]); use("ranga", s, [E]);
  const hp = e.hp;
  use("ranga", s, [E]);
  assert.strictEqual(e.hp, hp, "ครั้งที่ 3 ไม่ทำงาน");
  // ออก 1 ติด 20% → ใช้ได้อีก 1 ครั้งในเทิร์นนี้
  engine.setRoundNumber(engine.roundNumber + 1);
  roland.RNG.die = () => 1; roland.RNG.pct = () => 10;
  use("ranga", s, [E]);
  roland.RNG.pct = () => 50;
  use("ranga", s, [E]);
  assert.strictEqual(roland.rolandState(engine, r).pagesMax, 3);
  const hp2 = e.hp;
  use("ranga", s, [E]);
  assert.strictEqual(e.hp, hp2 - 1, "ครั้งที่ 3 ใช้ได้");
  use("ranga", s, [E]);
  assert.strictEqual(e.hp, hp2 - 1, "ครั้งที่ 4 ไม่ได้");
  engine.setRoundNumber(engine.roundNumber + 1);
  assert.strictEqual(roland.rolandState(engine, r).pagesMax, 2, "โบนัสหมดเมื่อขึ้นเทิร์นใหม่");
  // ทุกสกิลทอย (Emotion skill)
  roland.RNG.die = () => 3; r.armor = 0; s.emotion = 2; r.skillPoints = 5;
  engine.useSkill(R, "secondary", [], { form: "lies" });
  assert.strictEqual(r.armor, 1);
});

test("ไอเทมเติมแต้มสกิลไม่ได้", () => {
  const { r } = setup();
  r.skillPoints = 0;
  engine.addSkill(r, 2, "item");
  assert.strictEqual(r.skillPoints, 0);
});

test("Emotion skill: Urging ราคา 3 · หัก Emotion · บัฟถาวร · คูลดาวน์รวม 5 · ถือได้หลายแบบ · เลือกซ้ำซ้อนผล", () => {
  const { r, s } = setup();
  s.emotion = 3; r.skillPoints = 5;
  engine.useSkill(R, "secondary", [], { form: "urging" });
  assert.strictEqual(r.skillPoints, 2);
  assert.strictEqual(s.emotion, 2);
  assert.strictEqual(engine.maxHpOf(r), 11);
  assert.ok(require("../../characters/_universal_status").NO_TICK_STATUS.has("rolandUrging"));
  r.skillUsedRound = false;
  engine.useSkill(R, "secondary", [], { form: "lies" });
  assert.ok(!s.egos.lies, "ติดคูลดาวน์รวม");
  const round = engine.roundNumber;
  engine.setRoundNumber(round + 5);
  r.skillUsedRound = false; s.emotion = 3; r.skillPoints = 5;
  const mov = roland.mov(r);
  engine.useSkill(R, "secondary", [], { form: "urging" });
  assert.strictEqual(s.emotion, 2, "แบบเดิมเลือกซ้ำได้");
  assert.strictEqual(s.egos.urging, 2);
  assert.strictEqual(r.statuses.rolandUrging, 2);
  assert.strictEqual(engine.maxHpOf(r), 12);
  assert.strictEqual(roland.mov(r), mov + 1);
  engine.setRoundNumber(round + 10);
  r.skillUsedRound = false; r.skillPoints = 5;
  engine.useSkill(R, "secondary", [], { form: "lies" });
  assert.ok(s.egos.lies && s.egos.urging);
  roland.onEndTurn(engine);
  assert.ok(s.egos.urging, "ไม่หมดเอง");
  r.statuses.rolandUrging = 0;
  r.hp = 12;
  roland.onEndTurn(engine);
  assert.ok(!s.egos.urging && s.egos.lies);
  assert.strictEqual(r.hp, 10, "บัฟหมด = เลือดกลับไม่เกิน 10");
});

test("Scars ซ้อน 2 ชั้น: ลดดาเมจ 2", () => {
  const { r, s } = setup();
  s.egos.scars = 2; r.statuses.rolandScars = 2;
  Math.random = () => 0.5;
  assert.strictEqual(roland.adjustIncomingDamage(engine, r, 3, true), 1);
});

test("Fervent Beats: ราคา 3 · พลังโจมตี +3 ใช้กับการ์ด · อมตะ · 3 เทิร์น · หมดลงตาย", () => {
  const { r, e, s } = setup();
  s.emotion = 5;
  engine.useSkill(R, "secondary", [], { form: "fervent" });
  assert.strictEqual(s.emotion, 0);
  assert.strictEqual(r.skillPoints, 2);
  assert.strictEqual(r.statuses.rolandFervent, 3);
  use("ranga", s, [E]);
  assert.strictEqual(e.armor + e.hp, 10 - 4);
  r.hp = 0;
  engine.instantDeath(r);
  assert.ok(r.alive);
  assert.strictEqual(r.hp, 1);
  r.statuses.rolandFervent = 0;
  roland.onEndTurn(engine);
  assert.ok(!r.alive);
});

test("Scars: ลดดาเมจ 1 · ติด 20% = 0", () => {
  const { r, s } = setup();
  s.egos.scars = 1; r.statuses.rolandScars = 1;
  Math.random = () => 0.5;
  assert.strictEqual(roland.adjustIncomingDamage(engine, r, 3, true), 2);
  Math.random = () => 0.1;
  assert.strictEqual(roland.adjustIncomingDamage(engine, r, 3, true), 0);
});

test("A Kiss: เศษน้ำแข็งครบ 4 สตั้น + ดาเมจจริง 2 (ไม่ผ่านเกราะ)", () => {
  const { r, e, s } = setup();
  s.egos.kiss = 1; r.statuses.rolandKiss = 1;
  e.statuses[roland.SHARD] = 2;
  use("ranga", s, [E]);
  assert.strictEqual(e.statuses[roland.SHARD], 3);
  assert.ok(!(e.statuses.stun > 0));
  s.pages = 0;
  use("ranga", s, [E]);
  assert.ok(!e.statuses[roland.SHARD]);
  assert.ok((e.statuses.stun || 0) > 0);
  assert.strictEqual(e.armor, 1, "การ์ด 2 ใบลงเกราะ");
  assert.strictEqual(e.hp, 5, "ดาเมจจริง 2 ลงเลือดตรง");
});

test("Lies: ราคาการ์ดสุ่ม 0–4", () => {
  const { r, s } = setup();
  s.emotion = 2;
  Math.random = () => 0;
  engine.useSkill(R, "secondary", [], { form: "lies" });
  r.skillPoints = 0;
  use("wheels", s, [], { dir: "right" });
  assert.strictEqual(s.pages, 1);
});

test("Furioso: ต้องครบ 9 แบบ · ดาเมจ 5 · เลือดไหล 2 · เปราะบาง · นับใหม่", () => {
  const { r, e, s } = setup(3);
  engine.useSkill(R, "ultimate", [], { dir: "right" });
  assert.strictEqual(r.skillPoints, 5);
  s.used = [...roland.CARD_KEYS];
  engine.useSkill(R, "ultimate", [], { dir: "right" });
  runBeats();
  assert.strictEqual(r.skillPoints, 2);
  assert.deepStrictEqual(r.pos, { x: 6, y: 4 });
  assert.strictEqual(e.armor + e.hp, 10 - 5);
  assert.strictEqual(e.statuses.hbleed, 2);
  assert.ok((e.statuses.fragile || 0) > 0);
  assert.strictEqual(s.used.length, 0);
});

test("Furioso คูลดาวน์ 4 เทิร์น", () => {
  const { r, s } = setup(3);
  s.used = [...roland.CARD_KEYS];
  engine.useSkill(R, "ultimate", [], { dir: "right" });
  runBeats();
  const round = engine.roundNumber;
  const again = () => { r.pos = { x: 4, y: 4 }; engine.players[E].pos = { x: 7, y: 4 }; r.skillPoints = 5; r.skillUsedRound = false; s.used = [...roland.CARD_KEYS]; engine.useSkill(R, "ultimate", [], { dir: "right" }); runBeats(); };
  engine.setRoundNumber(round + 3);
  again();
  assert.strictEqual(s.used.length, 9);
  engine.setRoundNumber(round + 4);
  again();
  assert.strictEqual(s.used.length, 0);
});

// กฎผู้ใช้ 2026-12-09: ทุกท่าพุ่งต้องคิดผลกับ Ice Spike
test("Ice Spike: หนามน้ำแข็งขวางแนว — Old Boys ใช้ไม่ได้ · Crystal พุ่งไปหยุดติดหนาม = หนามทำงาน (dashBump)", () => {
  const Ice = require("../../server/ice.js");
  const { r, s } = setup(4);
  Ice.placeSpike(6, 4, "nobody", 1);
  use("oldboys", s, [], { dir: "right" });
  assert.strictEqual(r.skillPoints, 5, "หนามบังเป้า = ไม่มีเป้า กดไม่ได้");
  assert.strictEqual(s.pages, 0);
  r.armor = 4; r.hp = 6;
  use("crystal", s, [], { dir: "right" });
  assert.deepStrictEqual(r.pos, { x: 5, y: 4 }, "หยุดหน้าหนาม");
  assert.strictEqual(r.armor + r.hp, 10 - 1, "ชนหนาม Lv1 เสีย 1");
  assert.ok(!Ice.spikeAt(6, 4), "หนาม Lv1 แตก");
});

// สไปรต์บนกระดาน (ผู้ใช้ส่ง 2026-12-14): ยืน / เดิน / ฟัน / หลบ / โดนตี
test("สไปรต์: rolandState ส่งภาพยืน + 4 ท่า · จุดเท้าทุกท่าอยู่ในภาพ · ไฟล์มีจริง · Echo สวมร่างไม่ได้สไปรต์", () => {
  const fs = require("fs"), path = require("path");
  const { r } = setup();
  const v = roland.rolandState(engine, r);
  assert.strictEqual(v.standee, roland.IMG.sprite.idle);
  assert.deepStrictEqual(Object.keys(v.poses).sort(), ["atk", "dodge", "hit", "move"]);
  assert.strictEqual(v.faceLeft, true);
  for (const k of ["idle", "move", "atk", "dodge", "hit"]) {
    const a = v.anchors[k];
    assert.ok(a > 0 && a < 1, `anchor ${k}`);
  }
  for (const k of Object.keys(v.feet || {})) assert.ok(v.feet[k] > 0.3 && v.feet[k] <= 1, `feet ${k}`);
  // ส่งผ่าน JSON ได้ (socket)
  assert.deepStrictEqual(JSON.parse(JSON.stringify(v)).poses, v.poses);
  const roots = [path.join(__dirname, "..", "..", "client", "public"), "C:/Echo/client/public"].filter((d) => fs.existsSync(path.join(d, "characters", "roland")));
  if (roots.length) for (const u of [v.standee, ...Object.values(v.poses)]) assert.ok(fs.existsSync(path.join(roots[0], u)), u);
  // Echo สวมร่างโรลันด์: ไม่ใช่ตัวจริง → ไม่มีข้อมูลโรลันด์ (คงภาพ Echo)
  assert.strictEqual(roland.rolandState(engine, { ...r, characterId: "echo" }), undefined);
});
