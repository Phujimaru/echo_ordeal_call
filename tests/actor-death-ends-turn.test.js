// ตายในตาตัวเอง = จบตาทันที ไม่รอเวลาหมด (ผู้ใช้แจ้ง 2026-12-04 — action.watchActorDeath)
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../server.js");
const match = require("../server/match");
const combat = require("../server/combat");

function setup() {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  const mk = (id) => {
    engine.players[id] = {
      id, name: id, characterId: "dummy", avatar: 0, ready: true, skillPoints: 0, alive: true, statuses: {}, statusAmt: {},
      cards: [{ value: 1, color: "red" }], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: "",
    };
  };
  mk("a"); mk("b"); mk("c");
  engine.startMatch();
  engine.clearPhaseTimer();
  engine.players.a.pos = { x: 2, y: 2 };
  engine.players.b.pos = { x: 8, y: 8 };
  engine.players.c.pos = { x: 2, y: 9 };
  engine.setActor("a");
}
const tick = () => new Promise((r) => setImmediate(r));

test.afterEach(() => { engine.clearPhaseTimer(); });

test("คนถือตาตายระหว่างตาเดิน (ไม่มีฉากค้าง) → จบตา ไปคนถัดไป", async () => {
  setup();
  assert.equal(match.actorId, "a");
  assert.equal(match.gameState, "ACTION");
  combat.withEffectSource(null, () => combat.instantDeath(engine.players.a));
  assert.equal(engine.players.a.alive, false);
  await tick();
  assert.notEqual(match.actorId, "a", "ตาเดินต้องย้ายไปคนอื่น");
});

test("คนอื่นตายระหว่างตาเดิน = ไม่จบตาคนถือตา", async () => {
  setup();
  combat.withEffectSource(engine.players.a, () => combat.instantDeath(engine.players.b));
  await tick();
  assert.equal(match.actorId, "a");
  assert.equal(match.gameState, "ACTION");
});
