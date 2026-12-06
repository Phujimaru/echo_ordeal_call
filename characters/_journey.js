// ============================================================
//  การเดินทาง (Journey) — ระบบสนามของโหมดสงครามทั่วไป (ffa / duo / trio)
//  ไฟล์นี้ไม่ใช่ตัวละคร (ไม่อยู่ใน CHAR_HOOKS) — โมดูลใน server/ require ตรง
//
//  เริ่มที่ภูมิภาค 1 เสมอ แล้วเปลี่ยนภูมิภาคทุก AREA_TURNS (6) เทิร์น — ภูมิภาคถัดไปสุ่มจากทั้ง REGIONS (ไม่ซ้ำที่อยู่ตอนนี้) ไปจนจบเกม
//  รวมด่าน (ผู้ใช้สั่ง 2026-12-06): ภูมิภาค = เลข area ของกระดาน — Origin 1–7 · ด่าน Fodlan 40–44 · Nautilus ชั้น 1–4 46–49 · ทะเลข้อมูล 51
//   ด่าน Fodlan/Nautilus ใช้กติกาของด่านนั้น (server/fodlan.js enterRegion) · ไม่มีผลกลางวัน/กลางคืนของ Origin · Nautilus ชั้น 5 (area 50) ถอดออก
//  แต่ละภูมิภาคมีผลประจำภูมิภาค (ทั้ง 6 เทิร์น) + ผลกลางวัน + ผลกลางคืน (กลางวัน/กลางคืนไม่ทับกัน)
//  ผลของภูมิภาค "แทน" กฎกลางวัน/กลางคืนเดิมทั้งหมด (โบนัสแต้มเช้าคู่ / ภาษีสกิลกลางคืน) —
//
//  ภูมิภาคปัจจุบัน = engine.journeyArea (สุ่มตอนข้ามภูมิภาค — phases/endTurn.js maybeJourneyAdvance)
//  กลางวัน/กลางคืนอ่านจาก engine.isNightRound() · เทิร์นในภูมิภาคนับจาก engine.legStart (ค่าเริ่ม 1)
// ============================================================

const AREA_TURNS = 6;  // = กลางวัน 3 + กลางคืน 3 (CYCLE_TURNS × 2 · เดิม 5) — ภูมิภาคใหม่เริ่มเทิร์น 7, 13, 19, … ตรงจังหวะร้านค้าปรากฏ (SHOP_INTERVAL_TURNS)
const AREA_COUNT = 7; // ภูมิภาคของ Origin เอง (AREAS) — กองสุ่มทั้งหมดอยู่ที่ REGIONS
const FODLAN_REGIONS = [40, 41, 42, 43, 44];
const NAUTILUS_REGIONS = [46, 47, 48, 49, 51]; // ชั้น 1–4 + ทะเลข้อมูล (ชั้น 5 ห้วงเหว 50 ถอดออก — ผู้ใช้ 2026-12-06)
const REGIONS = [1, 2, 3, 4, 5, 6, 7, ...FODLAN_REGIONS, ...NAUTILUS_REGIONS];
const isOrigin = (area) => Number(area) >= 1 && Number(area) <= AREA_COUNT;
const isRegion = (area) => REGIONS.includes(Number(area));

// ตัวเลขบาลานซ์ (ดูเหตุผลใน GAME_SYSTEM.md หัวข้อ "การเดินทาง")
const MEADOW_GIFT_PCT = 30;       // 2 กลางวัน: ได้ไอเทมฟรีตอนจบเทิร์น
const MEADOW_NIGHT_STOCK = 2;     // 2 กลางคืน: ร้านซื้อได้เพิ่มช่องละ +2 ชิ้น (เดิม "ช่องละ 3" — ร้านสุ่มจำนวนต่อช่องแล้ว 2026-11-08)
const FOREST_ATK_MISS_PCT = 40;   // 3 กลางวัน: โจมตีปกติพลาด
const FOREST_SKILL_MISS_PCT = 25; // 3 กลางวัน: สกิลที่เลือกศัตรูเป็นเป้าพลาด (คืนแต้ม)
const FOREST_DOT_PCT = 50;        // 3 กลางคืน: ลุกไหม้/เลือดไหล/พิษร้าย แรงขึ้น +1
const WHIRL_SHOP_MIN_PRICE = 5;   // 4 กลางวัน: ร้านขายเฉพาะของราคา 5 ขึ้นไป
const WHIRL_TOLL_PCT = 25;        // 4 กลางคืน: จบเทิร์นเสีย 2 เหรียญ
const WHIRL_TOLL_GOLD = 2;
const DESERT_REFUND = 2;          // 5 กลางคืน: ใช้สกิลได้แต้มคืน (ไม่เกินที่จ่ายจริง)
const ICE_CRIT_PCT = 20;          // 6 กลางวัน: โจมตีปกติคริติคอล ×2
const ICE_STUN_PCT = 15;          // 6 กลางคืน: จบเทิร์นติดสตั้น 1 เทิร์น
const END_DECAY_PCT = 50;         // 7 กลางวัน: จบเทิร์นติดผุพัง 1 เทิร์น

const AREAS = [
  {
    id: 1, name: "อาณาจักรแห่งจุดเริ่มต้น",
    passive: null,
    day: "จบเทิร์นเลขคู่ ได้แต้มสกิลเพิ่ม +1",
    night: "ทุกเทิร์นสุ่มสกิลพื้นฐานหรือสกิลรองของแต่ละคนให้ใช้แต้มเพิ่มขึ้น +1 (ไม่รวมท่าไม้ตาย)",
  },
  {
    id: 2, name: "สวนดอกไม้ทุ่งหญ้าแสนอบอุ่น",
    passive: null,
    day: `จบเทิร์นมีโอกาส ${MEADOW_GIFT_PCT}% ได้ไอเทมราคาไม่เกิน 5 เหรียญฟรี 1 ชิ้น`,
    night: `ร้านค้ามายาซื้อได้เพิ่มช่องละ +${MEADOW_NIGHT_STOCK} ชิ้น`,
  },
  {
    id: 3, name: "ป่าไม้ต้องสาป",
    passive: "ทุกสกิลใช้แต้มเพิ่มขึ้น +1 (เพดาน 8 แต้มเหมือนเดิม)",
    day: `โจมตีปกติพลาด ${FOREST_ATK_MISS_PCT}% แต่ถ้าโดนแรงขึ้น +1 · สกิลที่เลือกศัตรูเป็นเป้าหมายพลาด ${FOREST_SKILL_MISS_PCT}% (พลาดได้แต้มคืน) — "แม่นยำ" ไม่พลาด`,
    night: `ลุกไหม้ / เลือดไหล / พิษร้าย มีโอกาส ${FOREST_DOT_PCT}% แรงขึ้น +1 ทุกครั้งที่ออกฤทธิ์`,
  },
  {
    id: 4, name: "คลื่นวงวนน้ำ",
    passive: "จบเทิร์นได้เหรียญเพิ่ม +1",
    day: `ร้านค้ามายาขายเฉพาะสินค้าราคา ${WHIRL_SHOP_MIN_PRICE} เหรียญขึ้นไป`,
    night: `จบเทิร์นมีโอกาส ${WHIRL_TOLL_PCT}% เสีย ${WHIRL_TOLL_GOLD} เหรียญ — มีไม่พอจะเสียเท่าที่มีและโดนความเสียหาย 1`,
  },
  {
    id: 5, name: "ทะเลทรายไม่อาจหวนคืน",
    passive: "เกราะฟื้น +1 ทุกเทิร์น",
    day: "จบเทิร์นโดนความเสียหาย 1 (ลดเกราะก่อน)",
    night: `ใช้สกิลได้แต้มคืน ${DESERT_REFUND} (ไม่เกินแต้มที่จ่ายจริง)`,
  },
  {
    id: 6, name: "อาณาจักรน้ำแข็ง",
    passive: "เกราะฟื้น +1 ทุกเทิร์น",
    day: `โจมตีปกติมีโอกาส ${ICE_CRIT_PCT}% คริติคอล ×2 (ตัวละครที่มีอัตราคริอยู่แล้ว ได้อัตราคริเพิ่ม +${ICE_CRIT_PCT}% แทน — ยังคูณ ×2 เท่าเดิม)`,
    night: `จบเทิร์นมีโอกาส ${ICE_STUN_PCT}% ติดสตั้น 1 เทิร์น (ไม่โดนซ้ำเทิร์นติดกัน · ต้านสถานะกันได้)`,
  },
  {
    id: 7, name: "จุดสิ้นสุดของโลก",
    passive: "เกราะฟื้น +1 ทุกเทิร์น · จบเทิร์นได้แต้มสกิลเพิ่ม +1",
    day: `จบเทิร์นโดนความเสียหาย 1 (ลดเกราะก่อน) และมีโอกาส ${END_DECAY_PCT}% ติดผุพัง 1 เทิร์น`,
    night: "พลังโจมตีของทุกคน +1",
  },
];

const roll = (pct) => Math.random() * 100 < pct;

function active(engine) {
  // Fodlan (§8.5 — มีลำดับด่านของตัวเอง server/fodlan.js): ไม่มีการเดินทาง/ผลภูมิภาค
  if (engine.world === "fodlan" || engine.world === "eos" || engine.world === "nautilus") return false; // Eos (§8.6) · Nautilus (§8.9) เหมือน Fodlan
  return ["ffa", "duo", "trio"].includes(engine.gameMode);
}
function areaNow(engine) {
  const a = Number(engine.journeyArea);
  return isRegion(a) ? a : 1;
}
// จบเทิร์นนี้แล้วข้ามภูมิภาค — นับจาก legStart (เวลาโลกที่ภูมิภาคปัจจุบันเริ่มนับ · ค่าเริ่ม 1 = เทิร์นสุดท้าย 6, 12, 18, …)
function legEnds(round, legStart = 1) {
  const start = Number(legStart) || 1;
  return round >= start && (round - start + 1) % AREA_TURNS === 0;
}
// เทิร์นที่เท่าไรของภูมิภาคนี้ (1 = เทิร์นแรก … AREA_TURNS = เทิร์นสุดท้าย)
function turnInArea(round, legStart = 1) {
  const start = Number(legStart) || 1;
  return ((Math.max(start, round) - start) % AREA_TURNS) + 1;
}
// สุ่มภูมิภาคถัดไป: ทุกภูมิภาคใน REGIONS โอกาสเท่ากัน ไม่ซ้ำภูมิภาคที่อยู่ตอนนี้ (ผู้ใช้ 2026-12-06)
// dev: ECHO_DEV_ROUTE=47,1,51 = ภูมิภาคถัดไปตามลำดับนี้ (วนซ้ำ) — ทดสอบการเปลี่ยนสนามแต่ละแบบ · ไม่ตั้ง = สุ่ม
let devRouteAt = 0;
function devRouteNext() {
  const list = String(process.env.ECHO_DEV_ROUTE || "").split(",").map(Number).filter(isRegion);
  return list.length ? list[devRouteAt++ % list.length] : null;
}
function pickNextArea(from, random = Math.random) {
  const dev = devRouteNext();
  if (dev != null) return dev;
  const pool = REGIONS.filter((a) => a !== Number(from));
  return pool[Math.floor(random() * pool.length) % pool.length];
}
// ชื่อภูมิภาค (Origin = AREAS · ด่านอื่น = ชื่อด่านของ server/fodlan.js)
function nameOf(area) {
  if (isOrigin(area)) return AREAS[area - 1].name;
  const F = require("../server/fodlan");
  return F.STAGE_NAMES[F.stageOfArea(area)] || `ภูมิภาค ${area}`;
}
// ภูมิภาค/ช่วงเวลาของเทิร์นปัจจุบัน — null = ไม่ได้อยู่ในโหมดที่มีการเดินทาง
function current(engine) {
  if (!active(engine)) return null;
  if (require("../server/oberonField").active()) return null; // สนธยายามค่ำคืน: อยู่ในสนามของโอเบรอน ไม่ใช่ภูมิภาค — ผลภูมิภาคไม่เกิด
  const round = worldRoundOf(engine);
  return { area: areaNow(engine), night: !!engine.isNightRound(round) };
}
// เวลาโลก — engine จำลองในเทสต์ไม่มี worldRound = ใช้ roundNumber
function worldRoundOf(engine) {
  return Number.isFinite(engine.worldRound) ? engine.worldRound : engine.roundNumber;
}
function is(engine, area, half) {
  const c = current(engine);
  if (!c || c.area !== area) return false;
  if (half === "day") return !c.night;
  if (half === "night") return c.night;
  return true;
}

module.exports = {
  AREA_TURNS, AREA_COUNT, AREAS, REGIONS, FODLAN_REGIONS, NAUTILUS_REGIONS, isOrigin, isRegion, nameOf,
  MEADOW_GIFT_PCT, MEADOW_NIGHT_STOCK, FOREST_ATK_MISS_PCT, FOREST_SKILL_MISS_PCT, FOREST_DOT_PCT,
  WHIRL_SHOP_MIN_PRICE, WHIRL_TOLL_PCT, WHIRL_TOLL_GOLD, DESERT_REFUND, ICE_CRIT_PCT, ICE_STUN_PCT, END_DECAY_PCT,
  active, areaNow, legEnds, turnInArea, pickNextArea, current, is,

  // ---------- กฎวัน/คืนเดิมที่ภูมิภาคเข้ามาแทน ----------
  // ภาษีสกิลกลางคืน (สุ่มพื้นฐาน/รอง +1) — ในการเดินทางเหลือเฉพาะ 1 กลางคืน
  nightTaxOn(engine, legacyNight) {
    if (engine.world === "fodlan" || engine.world === "eos" || engine.world === "nautilus") return false; // Fodlan + Eos + Nautilus: กลางวัน/กลางคืนไม่มีผล (ผู้ใช้สั่ง)
    if (require("../server/oberonField").active()) return false; // สนธยายามค่ำคืน: ไม่ใช่กลางคืนของภูมิภาค
    return active(engine) ? is(engine, 1, "night") : legacyNight;
  },
  // แต้มสกิลโบนัสจบเทิร์น (ต่อคน) — ในการเดินทางแทนโบนัสเช้าคู่เดิมทั้งหมด
  skillBonus(engine, legacyMorning) {
    if (engine.world === "fodlan" || engine.world === "eos" || engine.world === "nautilus") return 0; // Fodlan + Eos + Nautilus: ไม่มีแต้มเช้า (ผู้ใช้สั่ง)
    if (!active(engine)) return legacyMorning ? 1 : 0;
    let n = 0;
    if (is(engine, 1, "day") && worldRoundOf(engine) % 2 === 0) n += 1;
    if (is(engine, 7)) n += 1;
    return n;
  },
  goldBonus(engine) { return is(engine, 4) ? 1 : 0; },
  // Origin 5-7: เกราะฟื้นทุกเทิร์น (ปกติฟื้นเฉพาะเทิร์นเลขคู่) — ด่าน Fodlan/Nautilus (area 40+) ไม่นับ
  //  every = รอบการฟื้นของตัวละคร (ฮุค armorRegenEvery — มุยมิ 3) · ผลของด่าน (ฟื้นทุกเทิร์น) ชนะรอบของตัวละคร
  armorRegenDue(engine, round, every = 2) {
    const c = current(engine);
    return (c && c.area >= 5 && isOrigin(c.area)) || round % Math.max(1, every | 0) === 0;
  },

  // ---------- ราคาสกิล (ต้องคิดเหมือนกันทั้ง useSkill() และ buildStateFor()) ----------
  // 3: ทุกสกิลแพงขึ้น +1 — สกิลราคา 0 (ปุ่มสลับโหมด/เลือกของ) ยังฟรีเหมือนเดิม
  skillTax(engine, baseCost) {
    return is(engine, 3) && baseCost > 0 ? 1 : 0;
  },
  // 3 กลางวัน: สกิลที่เลือกศัตรูเป็นเป้าหมายพลาด — คืน true = พลาด (ผู้เรียกคืนแต้มแล้วจบ)
  skillMisses(engine, p, targets) {
    if (!is(engine, 3, "day") || engine.accurateActive(p)) return false; // แม่นยำ = ไม่พลาด
    const foes = (Array.isArray(targets) ? targets : []).filter((t) => {
      const o = engine.players[t];
      return o && o.id !== p.id && o.alive && !engine.sameTeam(p, o);
    });
    return foes.length > 0 && roll(FOREST_SKILL_MISS_PCT);
  },
  // 5 กลางคืน: แต้มที่ได้คืนหลังใช้สกิลสำเร็จ
  skillRefund(engine, paid) {
    return is(engine, 5, "night") ? Math.min(DESERT_REFUND, Math.max(0, paid)) : 0;
  },

  // ---------- การโจมตีปกติ ----------
  // 3 กลางวัน: โจมตีพลาด — จบหมัดเหมือนด่านหลบหลีก (การ์ดสรุป dodge: true)
  // คืนการ์ดเหตุผล { name, img } ถ้าพลาด (คนเรียกใส่ลงฉากตีเอง) · ไม่พลาด = false
  tryAttackMiss(engine, attacker, target) {
    const pct = this.attackMissPct(engine);
    if (!pct || !roll(pct)) return false;
    target.wasAttacked = true;
    engine.log(`🌲 ป่าไม้ต้องสาป — ${attacker.name} โจมตี ${target.name} พลาดเป้า! (${FOREST_ATK_MISS_PCT}%)`);
    return { name: `ป่าไม้ต้องสาป — พลาดเป้า (${FOREST_ATK_MISS_PCT}%)`, img: null };
  },
  // โอกาสโจมตีปกติพลาดจากสนาม (%) ไม่ทอย — ใช้ทั้ง tryAttackMiss และหน้าต่างคาดการณ์ (estimateHitOn)
  attackMissPct(engine) {
    return is(engine, 3, "day") ? FOREST_ATK_MISS_PCT : 0;
  },
  // พลังโจมตีที่ภูมิภาคให้ (3 กลางวัน: ตีโดนแรงขึ้น +1 · 7 กลางคืน: ทุกคน +1)
  attackBonus(engine) {
    if (is(engine, 3, "day")) return { amount: 1, name: "ป่าไม้ต้องสาป — ตีโดนแรงขึ้น +1" };
    if (is(engine, 7, "night")) return { amount: 1, name: "จุดสิ้นสุดของโลก — พลังโจมตี +1" };
    return null;
  },
  // 6 กลางวัน: อัตราคริติคอลที่สนามให้ (%) — ตัวละครที่มีระบบคริเองอ่านผ่าน engine.critBonusFor(p)
  critBonus(engine) {
    return is(engine, 6, "day") ? ICE_CRIT_PCT : 0;
  },
  // 6 กลางวัน: คริติคอลของสนาม (โอกาส 20% ×2) — extraPct = อัตราคริจากบัฟอื่นที่ไม่ใช่สนาม รวมกันแล้วทอยครั้งเดียว
  //  mult = ตัวคูณเมื่อติด (ปกติ ×2 · เซลินระหว่างราชาดอกไม้ ×3 — ฮุค critMult)
  applyCrit(engine, attacker, dmg, fx, extraPct = 0, mult = 2) {
    if (!(dmg > 0)) return dmg;
    const pct = this.critBonus(engine) + extraPct;
    if (!pct || !roll(pct)) return dmg;
    fx.crit = true;
    fx.pct = pct;
    fx.mult = mult;
    return dmg * mult;
  },

  // ---------- 3 กลางคืน: ดาเมจสถานะต่อเนื่อง ----------
  dotBonus(engine) {
    return is(engine, 3, "night") && roll(FOREST_DOT_PCT) ? 1 : 0;
  },

  // ---------- ร้านค้ามายา ----------
  // 4 กลางวัน: ของราคาต่ำกว่า 5 ปิดขายชั่วคราว (ร้านขายของครบทุกชนิดแล้ว — 2026-11-08 · เดิมสุ่มใหม่จนได้ของแพง)
  shopClosed(engine, item) {
    return is(engine, 4, "day") && item.price < WHIRL_SHOP_MIN_PRICE;
  },
  // 2 กลางคืน: จำนวนที่ซื้อได้เพิ่มต่อช่อง
  shopStockBonus(engine) {
    return is(engine, 2, "night") ? MEADOW_NIGHT_STOCK : 0;
  },

  // ---------- ผลจบเทิร์น (เรียกหลังลูปลดเทิร์นสถานะ -> สตั้น/ผุพังที่ติดตรงนี้มีผลเต็มเทิร์นหน้า) ----------
  onEndTurn(engine) {
    const c = current(engine);
    if (!c) return;
    const alive = engine.alivePlayers().filter((p) => !p.summon); // ยูนิตที่ถูกเรียก (ร่างแยก/ตัวเหมือน) ไม่ใช่ผู้เล่น — ไม่เก็บของ/ไม่จ่ายค่าผ่านทาง
    if (c.area === 2 && !c.night) {
      for (const p of alive) {
        if (!roll(MEADOW_GIFT_PCT)) continue;
        const item = engine.grantInventoryItem(p, engine.journeyGiftItem());
        if (item) engine.log(`🌼 ${p.name} เก็บของในทุ่งดอกไม้ได้ — ${engine.shopItemName(item)} (ฟรี)`);
      }
    }
    if (c.area === 4 && c.night) {
      for (const p of alive) {
        if (!roll(WHIRL_TOLL_PCT)) continue;
        const gold = p.gold || 0;
        const lost = Math.min(gold, WHIRL_TOLL_GOLD);
        p.gold = gold - lost;
        if (lost >= WHIRL_TOLL_GOLD) {
          engine.log(`🌊 ${p.name} ถูกวังวนน้ำกลืนเหรียญไป -${lost}`);
        } else {
          engine.log(`🌊 ${p.name} ถูกวังวนน้ำกลืนเหรียญไป -${lost} แต่ไม่พอจ่าย — โดนความเสียหาย 1`);
          fieldDamage(engine, p);
        }
      }
    }
    if ((c.area === 5 || c.area === 7) && !c.night) {
      const icon = c.area === 5 ? "☀️ แดดทะเลทรายแผดเผา" : "🔥 เปลวไฟแห่งจุดจบแผดเผา";
      for (const p of alive) {
        engine.log(`${icon} ${p.name} — ความเสียหาย 1`);
        fieldDamage(engine, p);
        if (c.area === 7 && p.alive && roll(END_DECAY_PCT) && engine.applyDebuff(p, "decay", null, 1)) {
          engine.log(`🥀 ${p.name} ติดผุพัง 1 เทิร์น — เกราะไม่ฟื้น`);
        }
      }
    }
    if (c.area === 6 && c.night) {
      const round = engine.roundNumber;
      for (const p of alive) {
        if (p.journeyStunRound === round - 1) continue; // เพิ่งโดนแช่แข็งเมื่อเทิร์นที่แล้ว
        if (!roll(ICE_STUN_PCT)) continue;
        if (engine.applyDebuff(p, "stun", null, 1)) {
          p.journeyStunRound = round;
          engine.log(`❄️ ${p.name} ถูกความหนาวแช่แข็ง — ติดสตั้น 1 เทิร์น`);
        } else {
          engine.log(`❄️ ${p.name} ต้านทานความหนาวไว้ได้ (ต้านสถานะผิดปกติ)`);
        }
      }
    }
  },

  // ---------- ข้อมูลที่ส่งให้ client ----------
  publicInfo(engine, scene) {
    if (!active(engine)) return null;
    // ระหว่างฉากเดินทางไปภูมิภาคใหม่ (advance) ให้ client เห็นภูมิภาคปลายทางแล้ว (ฉากหลัง/เพลงเปลี่ยนใต้ฉากแผนที่)
    const round = scene && scene.active && scene.mode === "advance" ? worldRoundOf(engine) + 1 : worldRoundOf(engine);
    const area = areaNow(engine); // advance: ตั้งเป็นภูมิภาคปลายทางตั้งแต่เริ่มฉากแล้ว
    const night = !!engine.isNightRound(round);
    const a = isOrigin(area) ? AREAS[area - 1] : { name: nameOf(area), passive: null, day: null, night: null }; // ด่าน Fodlan/Nautilus: กติกาอยู่ที่ state.fodlan
    const turn = turnInArea(round, engine.legStart);
    return {
      area, night, name: a.name, passive: a.passive, day: a.day, nightDesc: a.night, origin: isOrigin(area),
      turnsLeft: AREA_TURNS - turn + 1, // เทิร์นที่เหลือในภูมิภาคนี้
      scene: scene ? {
        seq: scene.seq, active: !!scene.active, mode: scene.mode, area: scene.area, fromArea: scene.fromArea, route: scene.route || null,
      } : null,
    };
  },
};

// ความเสียหายจากสนาม 1 หน่วย (ลดเกราะก่อน) — ท่อตายชุดเดียวกับลุกไหม้/พิษร้าย
function fieldDamage(engine, p) {
  p._statusDamage = true; // ไม่ใช่ดาเมจจากสกิล/การโจมตี (ฮุคของตัวละครอ่านค่านี้ได้)
  engine.dealMixed(p, 1);
  p._statusDamage = false;
  if (p.alive && p.hp <= 0) {
    engine.instantDeath(p);
    if (!p.alive) engine.log(`💀 ${p.name} ไม่อาจเดินทางต่อได้อีก — ตกรอบ!`);
  }
}
