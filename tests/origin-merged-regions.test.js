// รวมด่าน Fodlan + Nautilus เข้า Origin (ผู้ใช้สั่ง 2026-12-06 — characters/_journey.js REGIONS · server/fodlan.js enterRegion/leaveRegion)
process.env.JOURNEY_START_SECONDS = '0';
process.env.JOURNEY_ADVANCE_SECONDS = '0';
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const Journey = require('../characters/_journey.js');
const Fodlan = require('../server/fodlan.js');
const Board = require('../server/board.js');
const match = require('../server/match.js');

const realRandom = Math.random;
test.afterEach(() => { Math.random = realRandom; engine.clearPhaseTimer(); });
test.after(() => { engine.setGameState('LOBBY'); match.world = 'earth'; });

function setup() {
  for (const id of Object.keys(engine.players)) delete engine.players[id];
  for (let i = 0; i < 3; i++) {
    engine.players['p' + i] = {
      id: 'p' + i, name: 'P' + i, position: i + 1, characterId: 'dummy', alive: true, connected: true,
      cards: [{ value: 1, color: 'red' }, { value: 1, color: 'blue' }], takeCard: false, statuses: {}, statusAmt: {}, seen: {}, inventory: [], teamId: null,
    };
  }
  match.world = 'earth';
  engine.setGameMode('ffa');
  engine.startMatch(); require('./cardHelper').stockHands();
  engine.clearPhaseTimer();
  return engine.players;
}
// ข้ามภูมิภาคตอนจบเทิร์นสุดท้ายของภูมิภาค (6, 12, …) ไปที่ area ที่บังคับ
function advanceTo(area) {
  const from = Journey.areaNow(engine);
  const pool = Journey.REGIONS.filter((a) => a !== from);
  const i = pool.indexOf(area);
  assert.ok(i >= 0, `${area} อยู่ในกองสุ่ม`);
  const round = Math.ceil((engine.roundNumber + 1) / Journey.AREA_TURNS) * Journey.AREA_TURNS;
  engine.setRoundNumber(round);
  engine.setGameState('ATTACKING');
  Math.random = () => (i + 0.5) / pool.length;
  engine.endTurn();
  Math.random = realRandom;
  engine.clearPhaseTimer();
  assert.equal(engine.journeyArea, area);
  assert.equal(match.board.area, area);
}

test('เริ่มเกม Origin: ภูมิภาค 1 · ตัวคุมด่านยังไม่ทำงาน · state.fodlan = null', () => {
  setup();
  assert.equal(engine.journeyArea, 1);
  assert.equal(Fodlan.active(), false);
  assert.equal(Fodlan.publicInfo(), null);
});

test('เข้าด่าน Fodlan เป็นภูมิภาค: กติกาด่านทำงาน · ไม่มีผลกลางวัน/กลางคืนของ Origin · ฉากข้ามภูมิภาคเป็นของ Origin · ออกแล้วตัวคุมหยุด', () => {
  setup();
  advanceTo(41); // เรเมียร์
  assert.ok(Fodlan.hosted());
  assert.ok(Fodlan.active());
  assert.equal(Fodlan.stageNow(), 2);
  assert.equal(Fodlan.isNautilus(), false);
  const st = engine.buildStateFor('p0');
  assert.equal(st.journey.area, 41);
  assert.equal(st.journey.name, Fodlan.STAGE_NAMES[2]);
  assert.equal(st.journey.origin, false);
  assert.equal(st.journey.scene.mode, 'advance');
  assert.equal(st.fodlan.stage, 2);
  assert.equal(st.fodlan.scene, null, 'ไม่ใช้ฉากเปลี่ยนด่านของ Fodlan');
  assert.equal(st.fodlan.turnsLeft, Journey.AREA_TURNS);
  assert.equal(Journey.skillBonus(engine, false), 0);
  assert.equal(Journey.nightTaxOn(engine, true), false);
  assert.equal(Journey.armorRegenDue(engine, 13), false, 'area 41 ไม่ใช่ทะเลทราย/น้ำแข็ง/จุดจบ');
  advanceTo(3);
  assert.equal(Fodlan.active(), false);
  assert.equal(Fodlan.publicInfo(), null);
});

test('เข้า Nautilus ชั้น 2: ออกซิเจนเต็ม · เรือจอด · ทาลัสซาเลือดเต็มโผล่เทิร์นที่ 4 ของการมาเยือน · ไม่มีความมืด', () => {
  const P = setup();
  advanceTo(47);
  assert.ok(Fodlan.isNautilus());
  assert.equal(Fodlan.stageNow(), 8);
  const w = match.fodlan.whale;
  assert.ok(w && w.hp === w.hpMax);
  assert.equal(w.nextAt, engine.roundNumber + 4, 'โผล่เทิร์นที่ 4 ของการมาเยือน');
  const info = Fodlan.publicInfo();
  assert.equal(info.board.wreck.dark, 0);
  assert.ok(info.board.ship);
  assert.equal(Fodlan.playerInfo(P.p0).o2, 10);
  // ออกจากทะเล = ระบบใต้ทะเลหาย
  advanceTo(2);
  assert.equal(Fodlan.isNautilus(), false);
  assert.deepEqual(Fodlan.hudActions(P.p0), []);
  // ลงทะเลอีกครั้ง = เริ่มใหม่ (ถังเต็ม)
  advanceTo(48);
  assert.equal(Fodlan.playerInfo(P.p0).o2, 10);
  assert.equal(Fodlan.vision(P.p0), null, 'ปล่องเพลิงไม่มีความมืด');
});

test('ทะเลข้อมูลเป็นภูมิภาคปกติ: อยู่ 6 เทิร์นแล้วข้ามต่อ · ไม่มีออกซิเจน', () => {
  const P = setup();
  advanceTo(51);
  assert.equal(Fodlan.stageNow(), 12);
  assert.equal(Fodlan.playerInfo(P.p0) && Fodlan.playerInfo(P.p0).o2, undefined);
  assert.equal(Fodlan.publicInfo().turnsLeft, Journey.AREA_TURNS);
  advanceTo(5);
  assert.equal(engine.journeyArea, 5);
});
