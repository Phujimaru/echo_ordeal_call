// คุรุมิ — ไล่ตรวจกระสุนทุกนัดผ่านวงจรเกมจริง (ผู้ใช้ 2026-12-14: "เช็คบัคแต่ละกระสุนดีๆ")
//  ทุกนัด × (ffa · ทีม) × มี Ice Spike บนกระดาน: ใช้สกิล → ฉาก/ผลหลังฉาก → จบเทิร์น → เริ่มเทิร์นใหม่ 2 รอบ
//  ห้าม: ฮุคโยน error · ค่าเลือด/เกราะ/แต้มเป็น NaN หรือติดลบ · สองตัวยืนช่องเดียวกัน · ค้างในสถานะที่ไม่มีตัวจับเวลา
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../../server.js");
const match = require("../../server/match");
const ku = require("../../characters/tokisaki_kurumi");
const cut = require("../../server/cutscene");
const combat = require("../../server/combat");
const timers = require("../../server/timers");
const Ledger = require("../../server/timeLedger");
const draw = require("../../server/phases/draw");

let pending = [];
const real = {};
const errors = [];
test.before(() => {
  real.pause = cut.pausePlayingForCutscene; cut.pausePlayingForCutscene = () => {};
  real.epause = engine.pausePlayingForCutscene; engine.pausePlayingForCutscene = () => {};
  real.queue = engine.queueCutscene; engine.queueCutscene = () => {};
  real.flash = engine.skillFlash; engine.skillFlash = () => {};
  real.start = timers.startPhaseTimer; timers.startPhaseTimer = (secs, fn) => { pending = [{ secs, fn }]; match.phaseTimerId = 1; };
  real.err = console.error; console.error = (...a) => { errors.push(a.map(String).join(" ")); };
  real.random = Math.random;
});
test.after(() => {
  cut.pausePlayingForCutscene = real.pause; engine.pausePlayingForCutscene = real.epause; engine.queueCutscene = real.queue;
  engine.skillFlash = real.flash; timers.startPhaseTimer = real.start; console.error = real.err; Math.random = real.random;
});
test.afterEach(() => { engine.clearPhaseTimer(); pending = []; Math.random = real.random; engine.setGameMode("ffa"); Ledger.clear(); });

function mk(id, characterId, teamId) {
  engine.players[id] = {
    id, name: id, characterId, avatar: 0, ready: true, skillPoints: 8, alive: true, statuses: {}, statusAmt: {},
    cards: [{ value: 3, color: "red" }, { value: 2, color: "blue" }], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: "",
    connected: true, teamId: teamId || null,
  };
}
function setup(team) {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  mk("a", "tokisaki_kurumi", team ? "t1" : null);
  mk("b", "ice_spike", team ? "t2" : null);
  mk("c", "dummy", team ? "t1" : null);
  mk("d", "dummy", team ? "t2" : null);
  if (team) engine.setGameMode("duo");
  engine.startMatch();
  engine.players.a.kurumi.cds = { yudAleph: 0, yudBet: 0 }; // ข้ามคูลดาวน์ตอนเริ่มเกม
  engine.clearPhaseTimer(); pending = [];
  const map = engine.boardMap();
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { delete map.terrain[`${x},${y}`]; if (map.special) delete map.special[`${x},${y}`]; }
  const P = engine.players;
  P.a.pos = { x: 6, y: 6 }; P.b.pos = { x: 8, y: 6 }; P.c.pos = { x: 6, y: 8 }; P.d.pos = { x: 9, y: 7 };
  for (const u of Object.values(P)) { u.hp = Math.min(u.hp || 10, 10); u.armor = 2; }
  engine.ice.placeSpike(7, 6, "b");
  engine.ice.layIce(6, 7, "b");
  P.b.statuses.hburn = 2; P.b.statuses.poison = 2; P.d.statuses.hbleed = 2;
  return P;
}
function drain(tag) {
  for (let i = 0; i < 60; i++) {
    const after = match.afterCutscene.splice(0), beats = match.skillBeats.splice(0);
    for (const fn of after) combat.withEffectSource(engine.players.a, fn);
    for (const b of beats) combat.withEffectSource(engine.players.a, b.fn);
    if (after.length || beats.length) continue;
    if (match.gameState === "ACTION" || match.gameState === "GAMEOVER") return;
    if (match.parryAsk) { for (const e of match.parryAsk.entries.filter((x) => x.pick === undefined)) require("../../server/parry").answer(e.holderId, e.targetId, -1); continue; }
    const t = pending.shift();
    if (!t) return; // ไม่มีตัวจับเวลา + ไม่ใช่ ACTION = ผู้เรียกตรวจเอง
    t.fn();
  }
  assert.fail(`${tag}: วนเกิน 60 รอบ (${match.gameState})`);
}
function sane(tag) {
  const seen = new Map();
  for (const u of Object.values(engine.players)) {
    for (const k of ["hp", "armor", "skillPoints", "gold"]) {
      const v = u[k];
      assert.ok(v == null || (Number.isFinite(v) && v >= 0), `${tag}: ${u.id}.${k} = ${v}`);
    }
    if (u.alive && u.pos) {
      const key = `${u.pos.x},${u.pos.y}`;
      assert.ok(!seen.has(key), `${tag}: ${u.id} ยืนช่องเดียวกับ ${seen.get(key)} (${key})`);
      seen.set(key, u.id);
    }
  }
  const hookErr = errors.filter((e) => e.includes("[hook]"));
  assert.deepEqual(hookErr, [], `${tag}: ฮุคโยน error`);
}
function nextRoundReal() {
  engine.endTurn(); drain("endTurn");
  if (match.gameState !== "ACTION" && match.gameState !== "GAMEOVER") { draw.dealRound(); drain("dealRound"); }
}

const CASES = [
  ["aleph", (P) => [P.c.id]], ["bet", (P) => [P.b.id]], ["gimmel", (P) => [P.b.id]], ["dalet", (P) => [P.a.id]],
  ["hei", (P) => [P.a.id]], ["vav", (P) => [P.b.id]], ["zayin", (P) => [P.d.id]], ["het", (P) => [P.b.id]], ["het", (P) => [P.a.id]],
  ["tet", (P) => [P.a.id, P.b.id]], ["yud", () => []], ["yudAleph", () => []], ["yudBet", () => []],
];
for (const team of [false, true]) {
  for (const [key, tg] of CASES) {
    test(`audit ${team ? "ทีม" : "ffa"}: ${key} ${key === "het" ? tg({ a: { id: "a" }, b: { id: "b" } }).join() : ""} — ผ่านวงจรเกมจริงไม่พัง`, () => {
      errors.length = 0;
      Math.random = () => 0.99; // ไม่หลบ
      const P = setup(team);
      // ภาพย้อนหลัง 3 เทิร์นจริง
      for (let i = 0; i < 3; i++) { Ledger.capture(); match.roundNumber++; }
      engine.setActor("a");
      let form = key;
      if (key === "yud") { engine.instantDeath(P.d); P.d.pos = null; form = "yud:d"; }
      const before = { ...P.a.kurumi, special: [...P.a.kurumi.special] };
      engine.useSkill("a", "secondary", tg(P), { form });
      const r0 = match.roundNumber;
      drain(`${key} ใช้`);
      sane(`${key} หลังใช้`);
      // ผลต้องเกิดจริง
      const EFFECT = {
        aleph: () => P.c.statuses.kuAleph > 0, bet: () => P.b.statuses.kuBet > 0 || !P.b.alive,
        gimmel: () => !(P.b.statuses.hburn > 0) || !P.b.alive, dalet: () => true, hei: () => P.a.statuses.kuHei > 0 && P.a.statusAmt.might === 2,
        vav: () => true, zayin: () => P.d.statuses.kuZayin > 0,
        het: () => Object.values(engine.players).filter((u) => u.summon && u.summon.kind === "kurumiHet").length === 2,
        tet: () => P.a.statuses.kuTet > 0 && P.b.statuses.kuTet > 0, yud: () => P.d.alive && P.d.hp === 3,
        yudAleph: () => match.roundNumber === r0 + 5, yudBet: () => match.roundNumber < r0,
      };
      assert.ok(EFFECT[key](), `${key}: ผลไม่เกิด`);
      const spent = (P.a.kurumi || before).special.filter((v) => v > match.roundNumber).length;
      if (key !== "yudBet") assert.ok(spent >= 1 || key === "yudAleph", `${key}: ใช้นัดพิเศษ`);
      if (match.gameState === "ACTION" && match.actorId === "a") { engine.finishActor(); drain(`${key} จบตา`); }
      nextRoundReal(); sane(`${key} เทิร์นถัดไป`);
      nextRoundReal(); sane(`${key} อีกเทิร์น`);
      assert.ok(["ACTION", "GAMEOVER", "ORDER", "ATTACKING", "PLAYING", "TRANSITION", "CUTSCENE"].includes(match.gameState), `${key}: สถานะ ${match.gameState}`);
    });
  }
}

test("audit: ตีปกติทุกกรณีกระสุน (เต็ม · นัดปกติหมด · หมดทั้งหมด) + Ice Spike ข้างตัว — ไม่พัง", () => {
  errors.length = 0;
  Math.random = () => 0.99;
  const P = setup(false);
  engine.setActor("a");
  engine.attackTarget("a", "b"); drain("ตี 1"); sane("ตี 1");
  engine.setActor("a");
  P.a.kurumi.normal = P.a.kurumi.normal.map(() => 99);
  P.a.cards = [{ value: 5, color: "red" }, { value: 4, color: "blue" }];
  engine.attackTarget("a", "b"); drain("ตี 2"); sane("ตี 2");
  assert.ok(P.a.kurumi.special.some((v) => v > match.roundNumber), "นัดปกติหมด = ใช้นัดพิเศษ");
  engine.setActor("a");
  P.a.kurumi.special = P.a.kurumi.special.map(() => 99);
  const hp = P.b.hp + P.b.armor;
  engine.attackTarget("a", "b"); drain("ตี 3");
  assert.equal(P.b.hp + P.b.armor, hp, "หมดกระสุน = ตีไม่ได้");
});
