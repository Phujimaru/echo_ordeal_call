// โทคิซากิ คุรุมิ (characters/tokisaki_kurumi.js · GRID_PLAN §7.50) — กระสุน 7+3 · ซาฟคิเอล 12 นัด · บันทึกย้อนหลัง (server/timeLedger.js)
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../../server.js");
const match = require("../../server/match");
const ku = require("../../characters/tokisaki_kurumi");
const cut = require("../../server/cutscene");
const combat = require("../../server/combat");
const Ledger = require("../../server/timeLedger");
const deck = require("../../server/deck");
const action = require("../../server/phases/action");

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
  match.cutsceneQueue.length = 0; match.afterCutscene = []; match.skillBeats = []; match.flowWanted = false; match.flowAbort = false;
  clips.length = 0;
  Ledger.clear();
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
  mk("a", "tokisaki_kurumi");
  mk("b", "dummy");
  mk("c", "dummy");
  engine.startMatch(); require("../cardHelper").stockHands();
  engine.clearPhaseTimer();
  const p = engine.players.a, t = engine.players.b, u = engine.players.c;
  p.skillPoints = points;
  p.kurumi.cds = { yudAleph: 0, yudBet: 0 }; // เริ่มเกมติดคูลดาวน์ 10 — เทสต์อื่นข้ามช่วงนั้น (เช็คแยกท้ายไฟล์)
  p.pos = { x: 6, y: 6 };
  t.pos = { x: 9, y: 6 };
  u.pos = { x: 6, y: 9 };
  for (const o of [t, u]) { o.hp = 20; o.armor = 0; }
  clear(8, 8, 10);
  engine.setActor("a");
  Math.random = () => 0.99; // ไม่หลบ/ไม่คริ
  return { p, t, u };
}
// จำลองต้นเทิร์นถัดไป: จดภาพ (แบบ dealRound) แล้วขึ้นเลขเทิร์น
function nextRound() {
  Ledger.capture();
  match.roundNumber++;
  for (const q of Object.values(engine.players)) q.skillUsedRound = false;
  engine.setActor("a");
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
const zaf = (key, targets = []) => engine.useSkill("a", "secondary", targets, { form: key });
const ready = (p) => { const r = match.roundNumber; return { n: p.kurumi.normal.filter((v) => v <= r).length, s: p.kurumi.special.filter((v) => v <= r).length }; };

// ---------------- ข้อมูล ----------------
test("ข้อมูล: พิเศษ · unique · ฝันร้าย · ยิงระยะ 1–5 · ธาตุมืด", () => {
  const { CHAR_BY_ID } = require("../../characters");
  const ch = CHAR_BY_ID.tokisaki_kurumi;
  assert.equal(ch.difficulty, "special");
  assert.equal(ch.unique, true);
  assert.deepEqual(ch.range, [1, 5]);
  assert.equal(require("../../characters/_race").raceOf("tokisaki_kurumi"), "nightmare");
  const { p } = setup();
  assert.equal(ku.attackElement(engine, p), "dark");
  assert.equal(ku.ZAFKIEL.length, 12);
});

// ---------------- กระสุน ----------------
test("ตีปกติใช้นัดปกติ 1 · คริใช้ 2 · ไม่ติดคริ = คริสะสม +10% · ติดคริ = รีเซ็ท", () => {
  const { p, t } = setup();
  engine.attackTarget("a", "b"); engine.clearPhaseTimer();
  assert.deepEqual(ready(p), { n: 6, s: 3 });
  assert.equal(p.kurumi.crit, 10);
  ku.onStrikeResolved(engine, p, t, { crit: true });
  assert.deepEqual(ready(p), { n: 4, s: 3 });
  assert.equal(p.kurumi.crit, 0);
});
test("นัดปกติหมด = ใช้นัดพิเศษ · หมดทั้งหมด = ตีไม่ได้ · เหลือนัดเดียว = คริไม่ติด", () => {
  const { p, t } = setup();
  p.kurumi.normal = p.kurumi.normal.map(() => 99);
  ku.onStrikeResolved(engine, p, t, { crit: false });
  assert.deepEqual(ready(p), { n: 0, s: 2 });
  ku.onStrikeResolved(engine, p, t, { crit: false });
  assert.ok(ku.critPct(p) < 0, "เหลือนัดเดียว คริไม่ติด");
  p.kurumi.special = p.kurumi.special.map(() => 99);
  assert.deepEqual(ku.range(p), [1, 0], "หมดทั้งหมด = ตีไม่ได้");
});
test("ตีปกติลดคูลดาวน์นัดพิเศษที่รอนานสุด 1 · นัดปกติคืนใน 4 เทิร์น", () => {
  const { p, t } = setup();
  const r = match.roundNumber;
  p.kurumi.special = [r + 3, r + 2, 0];
  ku.onStrikeResolved(engine, p, t, { crit: false });
  assert.deepEqual(p.kurumi.special, [r + 3, r + 1, 0]);
  assert.equal(p.kurumi.normal.filter((v) => v === r + 4).length, 1);
});
test("เติมกระสุน: นัดปกติ 1 แต้ม · นัดพิเศษ 3 แต้ม เทิร์นละ 1 นัด · นอกตาไม่ได้", () => {
  const { p } = setup({ points: 8 });
  const r = match.roundNumber;
  p.kurumi.normal[0] = r + 2;
  p.kurumi.special = [r + 3, r + 3, 0];
  assert.ok(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 0, y: 0 } }));
  assert.equal(p.skillPoints, 7);
  assert.ok(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 1, y: 0 } }));
  assert.equal(p.skillPoints, 4);
  assert.equal(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 1, y: 1 } }), false, "นัดพิเศษเทิร์นละ 1");
  engine.setActor("b");
  p.kurumi.normal[1] = r + 2;
  assert.equal(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 0, y: 1 } }), false);
});

test("กระสุนหมดเกลี้ยง + ใช้สกิลไปแล้ว: ช่องสกิลล็อก แต่ยังเติมด้วยแต้มได้ แล้วยิงได้ต่อ · หน้าปัดแยกล็อกสกิลออกจากปุ่มเติม", () => {
  const { p } = setup({ points: 4 });
  const r = match.roundNumber;
  p.kurumi.normal = p.kurumi.normal.map(() => r + 4);
  p.kurumi.special = [r + 5, r + 5, r + 5];
  p.skillUsedRound = true;
  assert.equal(ku.skillLocks(engine, p).secondary.locked, true);
  assert.deepEqual(ku.range(p), [1, 0]);
  assert.ok(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 0, y: 3 } }));
  assert.equal(p.skillPoints, 3);
  assert.ok(ku.range(p)[1] > 0, "มีนัดแล้ว = ตีได้");
  assert.ok(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 1, y: 2 } }));
  assert.equal(p.skillPoints, 0);
  assert.equal(ku.skillLocks(engine, p).secondary.locked, false);
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../client/src/screens/Game.jsx"), "utf8");
  assert.match(src, /canRefill=\{hudMode === "turn" && !canto/);
});

// ---------------- ซาฟคิเอล ----------------
test("ซาฟคิเอลใช้นัดพิเศษ 1 · 1 ครั้งต่อตาเดิน · นัดพิเศษหมด = ใช้ไม่ได้ · นอกระยะ 5 ไม่เสียนัด", () => {
  const { p, t } = setup();
  t.pos = { x: 12, y: 6 }; // ห่าง 6
  zaf("hei", ["b"]);
  assert.equal(ready(p).s, 3, "นอกระยะ");
  t.pos = { x: 11, y: 6 }; // ห่าง 5
  zaf("hei", ["b"]);
  assert.equal(ready(p).s, 2);
  zaf("hei", ["a"]);
  assert.equal(ready(p).s, 2, "ใช้ได้ 1 ครั้งต่อตา");
  p.skillUsedRound = false;
  p.kurumi.special = [99, 99, 99];
  zaf("hei", ["a"]);
  assert.ok(!(p.statuses.kuHei > 0));
});
test("I Aleph: ความเร็ว +3 และช่องเดิน +1 เริ่มเทิร์นถัดไป 2 เทิร์น (ไม่แตะไพ่ · เกิน 21 ได้)", () => {
  const { t } = setup();
  t.cards = [{ value: 10, color: "red" }, { value: 10, color: "blue" }];
  const shift = () => combat.sumHook("speedShift", engine, t);
  zaf("aleph", ["b"]);
  assert.equal(shift(), 0, "เทิร์นนี้ยังไม่มีผล");
  engine.endTurn(); engine.clearPhaseTimer(); nextRound();
  assert.equal(shift(), 3);
  assert.equal(t.cards.length, 2, "ไม่แตะไพ่");
  t.cards = [{ value: 10, color: "red" }, { value: 10, color: "blue" }, { value: 1, color: "green" }];
  assert.ok(deck.speedOf(t) >= 24, "เกิน 21 ได้");
  engine.setActor("b");
  assert.equal(action.movOf(t), 5);
  engine.endTurn(); engine.clearPhaseTimer(); nextRound();
  assert.equal(shift(), 3, "เทิร์นที่ 2 ยังมีผล");
  engine.endTurn(); engine.clearPhaseTimer(); nextRound();
  assert.equal(shift(), 0, "หมดหลัง 2 เทิร์น");
});
test("II Bet: ความเร็ว −3 / ช่องเดิน −1 ต่ำสุด 0 · ศัตรูหลบได้", () => {
  const { t } = setup();
  t.cards = [{ value: 2, color: "red" }];
  Math.random = () => 0; // หลบ? — ไม่มีหลบหลีก = ไม่หลบ
  zaf("bet", ["b"]);
  nextRound();
  assert.equal(deck.speedOf(t), 0);
});
test("III Gimmel: ดาเมจต่อเนื่องลงพร้อมกันรวมไม่เกิน 6 ครั้ง", () => {
  const { t } = setup();
  t.hp = 20; t.armor = 0;
  t.statuses.hburn = 4; t.statuses.hbleed = 4; t.statuses.poison = 3;
  zaf("gimmel", ["b"]);
  assert.equal(t.hp, 14);
});
test("IV Dalet: ย้อนทุกอย่างกลับเป็นต้นเทิร์นนี้ (เลือด เกราะ สถานะ ตำแหน่ง)", () => {
  const { t } = setup();
  t.hp = 10; t.armor = 3; t.statuses = {};
  nextRound();
  t.hp = 4; t.armor = 0; t.statuses.hburn = 3; t.pos = { x: 10, y: 6 };
  zaf("dalet", ["b"]);
  assert.equal(t.hp, 10); assert.equal(t.armor, 3);
  assert.ok(!t.statuses.hburn);
  assert.deepEqual(t.pos, { x: 9, y: 6 });
});
test("V Hei: พลังโจมตี +2 · หลบแน่นอน 1 ครั้ง", () => {
  const { p } = setup();
  zaf("hei", ["a"]);
  assert.equal(p.statusAmt.might, 2);
  assert.ok(ku.grantedDodge(engine, p));
  assert.equal(ku.grantedDodge(engine, p), null, "ครั้งเดียว");
});
test("VI Vav: เป้ากลับเป็นสภาพเมื่อ 1 เทิร์นก่อน · ช่องเดิมมีหนามน้ำแข็ง = ลงช่องว่างใกล้สุด (Ice Spike)", () => {
  const { t } = setup();
  t.hp = 10; t.inventory = [{ uid: "x1", type: "potion" }];
  nextRound(); // ภาพเทิร์น 1 = ต้นเทิร์นก่อนหน้า
  nextRound();
  t.hp = 4; t.inventory = []; t.pos = { x: 10, y: 7 };
  engine.ice.placeSpike(9, 6, "zz");
  zaf("vav", ["b"]);
  assert.equal(t.hp, 10);
  assert.equal(t.inventory.length, 1);
  assert.notDeepEqual(t.pos, { x: 9, y: 6 }, "ไม่ลงบนหนาม");
  assert.ok(Math.abs(t.pos.x - 9) + Math.abs(t.pos.y - 6) <= 2);
});
test("VII Zayin: ศัตรูที่ยังไม่เดินไปท้ายแถว · ปัดป้องครั้งถัดไปไม่ได้แล้วหลุด", () => {
  const { t } = setup();
  match.turnOrder = ["a", "b", "c"]; match.actorIndex = 0;
  zaf("zayin", ["b"]);
  assert.deepEqual(match.turnOrder, ["a", "c", "b"]);
  assert.ok(ku.parryLocked(engine, t));
  assert.ok(!ku.parryLocked(engine, t), "ครั้งที่สองปัดได้");
});
test("VIII Het: ร่างแยก 2 ตัว เลือด/เกราะครึ่ง · หายหลัง 3 เทิร์น · ร่างแยกคุรุมิใช้ Het ไม่ได้", () => {
  const { p } = setup();
  p.hp = 9; p.armor = 5;
  nextRound(); nextRound();
  zaf("het", ["a"]);
  const clones = Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet");
  assert.equal(clones.length, 2);
  assert.equal(clones[0].hp, 4, "9 ÷ 2 ปัดลง"); assert.equal(clones[0].armor, 2, "5 ÷ 2 ปัดลง");
  const c = clones[0];
  assert.equal(ku.canUseSkill(engine, c, "secondary", ["a"], { form: "het" }), false);
  for (let i = 0; i < 3; i++) { ku.onEndTurn(engine); match.roundNumber++; }
  assert.ok(!c.alive);
});
test("IX Tet: เชื่อม 2 เป้า — ใครเสียหาย อีกคนเสียเท่ากัน", () => {
  const { t, u } = setup();
  t.hp = 10; u.hp = 10; t.armor = 0; u.armor = 0;
  u.pos = { x: 6, y: 9 };
  zaf("tet", ["b", "c"]);
  engine.dealMixed(t, 3);
  assert.equal(t.hp, 7); assert.equal(u.hp, 7);
});
test("X Yud: เรียกคนตายกลับมา (เลือด 3 เกราะ 2 แต้ม 8) · ตีคุรุมิไม่ได้ · จบเทิร์นถัดไปตายอีกครั้ง", () => {
  const { p, t } = setup();
  engine.instantDeath(t); t.pos = null;
  assert.ok(!t.alive);
  zaf(`yud:b`);
  assert.ok(t.alive);
  assert.equal(t.hp, 3); assert.equal(t.armor, 2); assert.equal(t.skillPoints, 8);
  assert.ok(ku.blocksAttack(engine, p, t));
  ku.onEndTurn(engine);
  assert.ok(t.alive, "ยังอยู่เทิร์นนี้");
  match.roundNumber++;
  ku.onEndTurn(engine);
  assert.ok(!t.alive);
});
test("XI Yud Aleph: ทั้งโลกเดินหน้า 5 เทิร์น — ดาเมจต่อเนื่องลง · สถานะหมดตามเวลา · คูลดาวน์ 10", () => {
  const { p, t } = setup();
  const r = match.roundNumber;
  t.hp = 20; t.armor = 0; t.statuses.hburn = 3; t.statuses.might = 2;
  zaf("yudAleph");
  assert.deepEqual(clips, [ku.CUT.zafkiel]);
  runFlow();
  assert.equal(match.roundNumber, r + 5);
  assert.equal(t.hp, 17);
  assert.ok(!t.statuses.might);
  assert.equal(p.kurumi.cds.yudAleph, 10);
  assert.ok(match.kurumiMusic && match.kurumiMusic.until > Date.now(), "เพลงย้อน/ไปข้างหน้าเริ่ม");
});
test("XII Yud Bet: ทั้งเกมย้อน 5 เทิร์น — คนตายกลับมา · คูลดาวน์ 10 ไม่ย้อน", () => {
  const { p, t } = setup();
  for (let i = 0; i < 6; i++) nextRound();
  const r = match.roundNumber;
  engine.instantDeath(t); t.pos = null;
  p.skillUsedRound = false;
  const realDeal = require("../../server/phases/draw").dealRound;
  zaf("yudBet");
  runFlow();
  assert.equal(match.roundNumber, r - 5 - 1, "ภาพก่อนเริ่มเทิร์นปลายทาง (dealRound จะเริ่มเทิร์นนั้นต่อ)");
  assert.ok(engine.players.b.alive);
  assert.equal(engine.players.a.kurumi.cds.yudBet, 10);
  assert.ok(match.flowAbort);
  void realDeal;
});
test("ลบสกิลติดตัว = ใช้ซาฟคิเอลไม่ได้", () => {
  const { p } = setup();
  p.statuses.noPassive = 2;
  zaf("hei", ["a"]);
  assert.ok(!(p.statuses.kuHei > 0));
});
test("VIII Het: ร่างแยกถือมือในอดีตเอง — มือว่าง = ตีไม่ได้ · ร่างหลักได้การ์ด = ร่างแยกได้ด้วย", () => {
  const { p } = setup();
  p.cards = [{ value: 3, color: "red" }];
  nextRound();
  p.cards = [];
  nextRound();
  zaf("het", ["a"]);
  const clones = Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet");
  assert.equal(clones.length, 2);
  for (const c of clones) assert.ok(Array.isArray(c.cards));
  const empty = clones.find((c) => c.cards.length === 0);
  assert.ok(empty, "ร่างจากเทิร์นที่มือว่าง");
  assert.equal(deck.needsCardToStrike(empty), true, "ร่างแยกต้องใช้การ์ดตี");
  const before = clones.map((c) => c.cards.length);
  // ร่างหลักรับการ์ดตอนจบตา (deck.endOfOwnTurn) → ร่างแยกได้คนละ 1 ใบ
  p.cards = [];
  deck.endOfOwnTurn(p, true);
  clones.forEach((c, i) => assert.equal(c.cards.length, before[i] + 1));
});
test("VIII Het ใส่ศัตรู: ศัตรูได้ร่างแยกของตัวเอง (ศัตรูคุม)", () => {
  const { t } = setup();
  nextRound(); nextRound();
  zaf("het", ["b"]);
  const clones = Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet");
  assert.equal(clones.length, 2);
  for (const c of clones) assert.equal(c.summon.ownerId, t.id);
});

test("XI/XII: คูลดาวน์นับเฉพาะเทิร์นที่เล่นจริง — เดินหน้า/ย้อนเวลาไม่ลดคูลดาวน์อีกนัด · เดินหน้า = ทุกคนได้เหรียญ/แต้มของ 5 เทิร์น", () => {
  const { p, t } = setup({ points: 0 });
  p.kurumi.cds.yudBet = 10;
  const gold0 = p.gold || 0, tGold0 = t.gold || 0, sp0 = p.skillPoints;
  zaf("yudAleph");
  runFlow();
  assert.equal(p.kurumi.cds.yudBet, 10, "XII ไม่ลดตามการเดินหน้า");
  assert.equal(p.kurumi.cds.yudAleph, 10);
  assert.equal((p.gold || 0) - gold0, 10, "เหรียญ 2 × 5 เทิร์น");
  assert.equal((t.gold || 0) - tGold0, 10);
  assert.ok(p.skillPoints >= sp0 + 5, "แต้มสกิลของ 5 เทิร์น");
  engine.endTurn(); engine.clearPhaseTimer();
  assert.equal(p.kurumi.cds.yudBet, 9, "จบเทิร์นจริง = ลด 1");
  assert.equal(p.kurumi.cds.yudAleph, 9);
});

test("XI Yud Aleph: เติมนัดพิเศษไปแล้วเทิร์นนี้ เดินหน้าเวลาแล้วยังเติมซ้ำไม่ได้ · ใช้สกิลไปแล้วยังใช้ซ้ำไม่ได้", () => {
  const { p } = setup({ points: 8 });
  const r = match.roundNumber;
  p.kurumi.special = [r + 9, r + 9, 0];
  assert.ok(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 1, y: 0 } }));
  zaf("yudAleph");
  runFlow();
  p.kurumi.special = [match.roundNumber + 3, 0, 0];
  assert.equal(ku.charAction(engine, p, "kurumi:refill", { tile: { x: 1, y: 0 } }), false);
  zaf("hei", ["a"]);
  assert.ok(!(p.statuses.kuHei > 0), "โควตาสกิลเทิร์นนี้ใช้ไปแล้ว");
});

test("XII Yud Bet หลังเดินหน้าเวลา: เทิร์นปลายทางถูกข้ามไป = ย้อนไปภาพจริงล่าสุดก่อนหน้า (ไม่ใช่ต้นเทิร์นปัจจุบัน)", () => {
  const { p } = setup();
  nextRound(); // ภาพเทิร์น 1
  const r1 = match.roundNumber;
  zaf("yudAleph"); runFlow(); // ข้ามไป +5 (ไม่มีภาพของเทิร์นที่ข้าม)
  nextRound(); // ภาพเทิร์นปัจจุบัน
  p.skillUsedRound = false;
  zaf("yudBet"); runFlow();
  assert.equal(match.roundNumber, r1 - 1, "ภาพของเทิร์น " + r1 + " (ก่อน dealRound)");
});

test("VIII Het: มือการ์ดของร่างแยกค้างข้ามเทิร์น (ต้นเทิร์นไม่ล้างมือ) · ไม่ตี = ไม่เสียการ์ด", () => {
  const { p } = setup();
  p.cards = [{ value: 3, color: "red" }, { value: 4, color: "blue" }];
  nextRound(); nextRound();
  zaf("het", ["a"]);
  const c = Object.values(engine.players).find((u) => u.summon && u.summon.kind === "kurumiHet" && u.cards.length);
  assert.ok(c, "มีร่างแยกที่มีการ์ด");
  const n = c.cards.length;
  engine.endTurn(); engine.clearPhaseTimer();
  require("../../server/phases/draw").dealRound(); engine.clearPhaseTimer();
  assert.ok(c.cards.length >= n, "ต้นเทิร์นใหม่ไม่ล้างมือร่างแยก");
});
test("XI Yud Aleph ข้ามเส้นเปลี่ยนภูมิภาค (ทุก 6 เทิร์น) = สุ่มภูมิภาคใหม่ + วางแผนที่ใหม่ · ไม่ข้าม = ภูมิภาคเดิม", () => {
  const { p } = setup();
  engine.setJourneyArea(1);
  match.legStart = 1;
  match.journeyRoute = [1];
  match.roundNumber = 3; // ปลายภูมิภาคแรก = จบเทิร์น 6 → อยู่ในช่วง 3..7
  zaf("yudAleph");
  assert.notEqual(match.kurumiTime.toArea, 1, "ฉากรู้ปลายทางใหม่ตั้งแต่เริ่ม");
  const want = match.kurumiTime.toArea;
  runFlow();
  assert.equal(match.roundNumber, 8);
  assert.equal(match.journeyArea, want);
  assert.equal(match.board.area, want);
  assert.ok(p.pos, "ได้จุดเกิดบนแผนที่ใหม่");
  // ไม่ข้ามเส้น: เทิร์น 7 → 12 (ปลายภูมิภาคถัดไป = จบเทิร์น 12 · ช่วง 7..11 ไม่ถึง)
  p.skillUsedRound = false;
  p.kurumi.cds.yudAleph = 0;
  match.roundNumber = 7;
  const area = match.journeyArea;
  zaf("yudAleph");
  runFlow();
  assert.equal(match.journeyArea, area);
});
test("VIII Het: เจ้าของร่างแยกตาย (คนที่ถูกยิง Het ใส่) = ร่างแยกหายพร้อมเจ้าของ", () => {
  setup(); const P = engine.players;
  zaf("het", ["b"]);
  const mine = () => Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet" && u.alive && u.summon.ownerId === "b");
  assert.equal(mine().length, 2);
  engine.instantDeath(P.b);
  assert.equal(mine().length, 0);
});

// ---------------- เนิฟ/บัฟผู้ใช้ 2026-12-15 ----------------
const hets = () => Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet" && u.alive);
test("คูลดาวน์กระสุน: นัดพิเศษ 5 เทิร์น · นัดปกติ 4 เทิร์น", () => {
  const { p, t } = setup();
  const r = match.roundNumber;
  zaf("hei", ["a"]);
  assert.equal(Math.max(...p.kurumi.special), r + 5);
  ku.onStrikeResolved(engine, p, t, { crit: false });
  assert.equal(Math.max(...p.kurumi.normal), r + 4);
});
test("VIII Het: ร่างแยกบนสนามรวมไม่เกิน 4 ตัว · ครบแล้วกดไม่ได้ (ไม่เสียกระสุน)", () => {
  const { p } = setup();
  nextRound(); nextRound();
  zaf("het", ["a"]); p.skillUsedRound = false;
  zaf("het", ["b"]); p.skillUsedRound = false;
  assert.equal(hets().length, 4);
  const s = ready(p).s;
  zaf("het", ["c"]);
  assert.equal(hets().length, 4);
  assert.equal(ready(p).s, s);
  engine.summon.remove(hets()[0]);
  zaf("het", ["c"]);
  assert.equal(hets().length, 4, "เหลือที่ว่าง 1 = ได้ตัวเดียว");
});
test("VI Vav: ยิงเป้าเดิมซ้ำในเทิร์นเดียวกัน = ย้อนลึกขึ้นนัดละ 1 เทิร์น · เทิร์นใหม่นับใหม่", () => {
  const { p, t } = setup();
  for (const hp of [10, 9, 8, 7, 6]) { t.hp = hp; nextRound(); } // เลือดต้นเทิร์น r-4..r
  t.hp = 2;
  for (const want of [7, 8, 9, 10]) {
    p.skillUsedRound = false; p.kurumi.special = [0, 0, 0];
    zaf("vav", ["b"]);
    assert.equal(t.hp, want);
  }
  nextRound(); t.hp = 2; p.kurumi.special = [0, 0, 0];
  zaf("vav", ["b"]);
  assert.equal(t.hp, 6, "เทิร์นใหม่ = ย้อน 1 เทิร์น");
});
test("กระสุน Bet/Gimmel/Dalet/Vav/Zayin/Tet ศัตรูปัดป้องได้ (ปัดได้ = ไม่โดน + จบตา) · Aleph/Hei/Het ไม่ถามปัด · ไม่เสียการ์ดคุรุมิ", () => {
  const Parry = require("../../server/parry");
  const act = { bet: (t) => t.statuses.kuBet, gimmel: (t) => !t.statuses.hburn, dalet: (t) => t.hp !== 6, vav: (t) => t.hp !== 6, zayin: (t) => t.statuses.kuZayin, tet: (t) => t.statuses.kuTet };
  for (const key of Object.keys(act)) {
    const { p, t, u } = setup();
    t.hp = 15; nextRound(); nextRound();
    t.hp = 6; t.statuses = { hburn: 2 }; t.takeCard = true; u.takeCard = false; t.connected = true;
    t.cards = [{ value: 10, color: "red" }, { value: 2, color: "blue" }];
    p.cards = [{ value: 7, color: "green" }];
    Math.random = () => 0.5;
    zaf(key, key === "tet" ? ["b", "c"] : ["b"]);
    assert.ok(match.parryAsk, `${key}: ถามปัด`);
    assert.ok(match.parryAsk.value >= 1 && match.parryAsk.value <= 10);
    match.parryAsk.value = 3;
    Parry.answer("b", "b", 0);
    assert.ok(!act[key](t), `${key}: ปัดได้แล้วยังโดน`);
    assert.equal(t.cards.filter((c) => c.value === 10).length, 0, "ผู้ปัดเสียใบที่ใช้");
    assert.ok(p.cards.some((c) => c.value === 7), "คุรุมิไม่เสียการ์ด");
    assert.equal(ready(p).s, 2, `${key}: กระสุนถูกใช้ไปแล้ว`);
    engine.clearPhaseTimer();
  }
  for (const key of ["aleph", "hei", "het"]) {
    const { t } = setup(); t.takeCard = true; t.cards = [{ value: 10, color: "red" }];
    zaf(key, ["b"]);
    assert.ok(!match.parryAsk, `${key}: ไม่ถามปัด`);
  }
});
test("XII Yud Bet: มือการ์ดย้อน แต่กองกลางนับต่อจากเดิม · การ์ดทั้งเกมครบ 43 ไม่ซ้ำ", () => {
  const { p, t, u } = setup();
  deck.resetMatchDeck();
  for (const q of [p, t, u]) { q.cards = [deck.drawInitialCard(), deck.drawInitialCard()]; }
  const hand = p.cards.map(deck.cardKey).sort();
  nextRound();
  for (let i = 0; i < 3; i++) { deck.discardCard(p, 0); p.cards.push(deck.drawInitialCard()); }
  const central = match.centralDeck.map(deck.cardKey);
  nextRound();
  zaf("yudBet"); runFlow();
  assert.deepEqual(p.cards.map(deck.cardKey).sort(), hand, "มือกลับเป็นของเดิม");
  assert.ok(match.centralDeck.every((c) => central.includes(deck.cardKey(c))), "กองกลางไม่ได้ย้อน (ไม่มีใบที่จั่วไปแล้วกลับมา)");
  assert.ok(match.centralDeck.length >= central.length - hand.length && match.centralDeck.length <= central.length);
  const all = [...match.centralDeck, ...match.discardPile, ...p.cards, ...t.cards, ...u.cards].map(deck.cardKey);
  assert.equal(all.length, 43); assert.equal(new Set(all).size, 43);
});
test("การ์ดร่างแยก: สำเนามือในอดีตไม่ลงกองทิ้ง · ใบที่จั่วจริงกลับกองทิ้งตอนร่างหาย", () => {
  const { p } = setup();
  p.cards = [{ value: 3, color: "red" }];
  nextRound(); nextRound();
  zaf("het", ["a"]);
  const c = hets()[0];
  const real = deck.drawInitialCard(); c.cards.push(real);
  match.discardPile = [];
  engine.summon.remove(c);
  assert.deepEqual(match.discardPile.map(deck.cardKey), [deck.cardKey(real)]);
});
test("X Yud: คนที่ถูกฟื้น (ffa) ตี/เล็งสกิล/ทำร้าย/ใส่ดีบัฟคุรุมิและร่างแยกของเธอไม่ได้ · ตีคนอื่นได้", () => {
  const { p, t, u } = setup();
  nextRound(); nextRound();
  zaf("het", ["a"]); p.skillUsedRound = false;
  engine.instantDeath(t); t.pos = null;
  zaf("yud:b");
  assert.ok(t.alive);
  t.cards = [{ value: 3, color: "red" }];
  const clone = hets()[0];
  t.pos = { x: 11, y: 11 }; p.pos = { x: 11, y: 12 }; clone.pos = { x: 10, y: 11 }; u.pos = { x: 12, y: 11 };
  engine.setActor("b");
  const hp = p.hp + p.armor, chp = clone.hp + clone.armor;
  assert.equal(engine.attackTarget("b", "a"), false, "ตีคุรุมิ");
  assert.equal(engine.attackTarget("b", clone.id), false, "ตีร่างแยกคุรุมิ");
  assert.equal(action.resolveArea(t, { kind: "target", range: 5 }, ["a"]), null, "เล็งสกิล");
  combat.withEffectSource(t, () => { engine.dealMixed(p, 3); engine.dealDirect(p, 2); engine.dealMixed(clone, 2); engine.applyDebuff(p, "stun", 1, 2); });
  assert.equal(p.hp + p.armor, hp); assert.equal(clone.hp + clone.armor, chp);
  assert.ok(!p.statuses.stun);
  assert.deepEqual(engine.buildStateFor("b").players.find((q) => q.id === "b").cantTarget.sort(), ["a", ...hets().map((c) => c.id)].sort());
  const uh = u.hp;
  assert.ok(engine.attackTarget("b", "c"), "ตีคนอื่นได้"); engine.clearPhaseTimer();
  assert.ok(u.hp < uh);
});
test("X Yud (โหมดทีม): ศัตรูที่ถูกฟื้น คุรุมิคุม · ตีคุรุมิ/ทีมคุรุมิไม่ได้ · ตีทีมเดิมของตัวเองได้", () => {
  const { p, t, u } = setup();
  engine.setGameMode("duo");
  p.teamId = "t1"; t.teamId = "t2"; u.teamId = "t2";
  engine.instantDeath(t); t.pos = null;
  zaf("yud:b");
  assert.ok(t.alive);
  t.cards = [{ value: 3, color: "red" }];
  t.pos = { x: 11, y: 11 }; p.pos = { x: 11, y: 12 }; u.pos = { x: 12, y: 11 };
  engine.setActor("b");
  const Duo = require("../../server/duo");
  assert.equal(Duo.controlledId("a"), "b", "คุรุมิคุมตั้งแต่เทิร์นที่ฟื้น");
  assert.notEqual(Duo.controlledId("b"), "b", "เจ้าตัวสั่งไม่ได้");
  assert.equal(engine.attackTarget("b", "a"), false);
  const uh = u.hp;
  assert.ok(engine.attackTarget("b", "c"), "ตีเพื่อนทีมเดิมได้"); engine.clearPhaseTimer();
  assert.ok(u.hp < uh);
  engine.finishActor(); engine.clearPhaseTimer();
  match.roundNumber++; engine.setActor("b");
  assert.equal(Duo.controlledId("a"), "b", "เทิร์นถัดไปยังคุมอยู่");
});
test("ร่างแยกของ Ice Spike: ใช้สกิลวางหนามได้ · ไถลชนตอนเดินนับเป็นการตี 1 ครั้งของร่างแยก", () => {
  const Summon = require("../../server/summon");
  const { p, t } = setup();
  t.characterId = "ice_spike"; require("../../characters/ice_spike").resetCombat(t);
  nextRound(); nextRound();
  zaf("het", ["b"]);
  const c = hets()[0];
  assert.equal(c.characterId, "ice_spike");
  c.cards = [{ value: 3, color: "red" }];
  engine.setActor(c.id);
  t.skillPoints = 8;
  clear(8, 8, 10);
  engine.useSkill(c.id, "secondary", [], { tile: { x: c.pos.x, y: c.pos.y + 3 }, dir: "down" });
  assert.ok(t.skillPoints < 8, "จ่ายแต้มร่วมกับเจ้าของ");
  const ice = require("../../characters/ice_spike");
  assert.equal(Summon.strikesOut(c), false);
  ice.slideStrike(engine, c, p, 2, { walkBy: c.id });
  assert.equal(Summon.strikesOut(c), true);
  assert.deepEqual(ice.slideStrike(engine, c, p, 2, { walkBy: c.id }), { noHit: true });
});

test("XI/XII: เริ่มเกมติดคูลดาวน์ 10 — กดไม่ได้จนจบเทิร์นที่ 10 (ใช้ได้เทิร์น 11) · Echo สวมร่างกลางเกมนับจากต้นเกม", () => {
  const { p } = setup();
  ku.resetCombat(p);
  assert.deepEqual(p.kurumi.cds, { yudAleph: 10, yudBet: 10 });
  const can = (k) => ku.canUseSkill(engine, p, "secondary", [], { form: k });
  for (let i = 1; i <= 10; i++) {
    assert.ok(!can("yudAleph") && !can("yudBet"), `เทิร์น ${i} ยังกดไม่ได้`);
    assert.ok(ku.skillPub(p, "secondary").choices.filter((c) => c.key.startsWith("yud") && c.key !== "yud").every((c) => c.locked && c.cd === 11 - i), "หน้าปัดขึ้นเลขคูลดาวน์");
    ku.onEndTurn(engine);
  }
  assert.ok(can("yudAleph") && can("yudBet"), "เทิร์น 11 ใช้ได้");
  const echo = { id: "e", characterId: "tokisaki_kurumi", echoQ: { mimic: "tokisaki_kurumi" }, statuses: {} };
  match.roundNumber = 4; ku.resetCombat(echo);
  assert.deepEqual(echo.kurumi.cds, { yudAleph: 7, yudBet: 7 });
  match.roundNumber = 20; ku.resetCombat(echo);
  assert.deepEqual(echo.kurumi.cds, { yudAleph: 0, yudBet: 0 });
});
