// แพ้ทางเผ่า × ธาตุ (characters/_race.js RACE_ELEMENTS → server/element.js typeAdjust · ผู้ใช้ 2026-12-06)
//  แพ้ทาง +1 · ต้าน −1 (เหลืออย่างน้อย 1) · ดาเมจต่อเทิร์นจากสถานะไม่โดน
const test = require("node:test");
const assert = require("node:assert");
const { engine } = require("../server.js");
const combat = require("../server/combat");
const Element = require("../server/element");
const Race = require("../characters/_race");
// ตัวละครทดสอบเผ่าปีศาจ (ไม่มีฮุค) — ตัวปีศาจที่เล่นได้เหลือแค่บอส Master ซึ่งมีธาตุ/ต้านของตัวเอง
Race.RACE_OF.test_demon = "demon";

test.after(() => {
  delete Race.RACE_OF.test_demon;
  engine.clearPhaseTimer(); for (const id of Object.keys(engine.players)) delete engine.players[id];
});

const mk = (id, characterId, extra = {}) => (engine.players[id] = {
  id, name: id, characterId, avatar: 0, ready: true, skillPoints: 0, alive: true, statuses: {}, statusAmt: {},
  cards: [], takeCard: false, inventory: [], cutsceneShown: {}, gold: 0, img: "", hp: 20, armor: 0, ...extra,
});
const hit = (src, p, el, n) => engine.withEffectSource(src, () => Element.withElement(el, () => combat.dealMixed(p, n)));

test("ตารางเผ่าครบ 8 เผ่า · ธาตุในตารางเป็นธาตุที่มีจริง", () => {
  for (const r of Race.RACES) assert.ok(Race.RACE_ELEMENTS[r.key], r.key);
  for (const [k, r] of Object.entries(Race.RACE_ELEMENTS)) {
    for (const el of [...r.weak, ...r.resist]) assert.ok(Element.ELEMENTS[el], `${k}: ${el}`);
  }
});

test("ปีศาจ: แสง +1 · ไฟ −1 · ต้านดาเมจ 1 เหลือ 1 · ธาตุอื่นปกติ", () => {
  const src = mk("rs1", "muimi");
  const v = mk("rv1", "test_demon");
  hit(src, v, "light", 2); assert.equal(v.hp, 17);
  hit(src, v, "fire", 3); assert.equal(v.hp, 15);
  hit(src, v, "fire", 1); assert.equal(v.hp, 14);
  hit(src, v, "water", 2); assert.equal(v.hp, 12);
});

test("มนุษย์ไม่มีแพ้/ต้าน", () => {
  const src = mk("rs2", "test_demon");
  const h = mk("rh2", "muimi");
  for (const el of Object.keys(Element.ELEMENTS)) {
    h.hp = 20;
    hit(src, h, el, 2);
    assert.equal(h.hp, 18, el);
  }
});

test("Echo สวมร่าง = เผ่าของร่างที่สวม (statId)", () => {
  const src = mk("rs3", "muimi");
  const e = mk("re3", "test_demon", { statId: "test_demon", baseId: "echo" });
  hit(src, e, "light", 1); assert.equal(e.hp, 18);
  const d = mk("rd3", "echo");
  hit(src, d, "dark", 1); assert.equal(d.hp, 18, "Echo ร่างจริง = เทพ แพ้มืด");
});

test("ดาเมจต่อเทิร์นจากสถานะไม่โดนแพ้ทาง", () => {
  const src = mk("rs4", "muimi");
  const u = mk("ru4", "kensaki_kazuma"); // อันเดด แพ้ไฟ (ดิโอมีกลางวันโดน +1 ของตัวเอง)
  u._statusDamage = true;
  hit(src, u, "fire", 1);
  u._statusDamage = false;
  assert.equal(u.hp, 19);
});
