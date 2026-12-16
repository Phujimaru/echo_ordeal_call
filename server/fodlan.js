// ============================================================
//  โหมด Fodlan (GRID_PLAN §8.5) — ตัวคุมกลางฝั่ง server ของสนามทวีป Fodlan
//  ด่าน I–V = area 40–44 (server/board.js FODLAN_AREA) · ใช้ร่วมกับโหมด ffa / duo / trio ชุดเดิม
//
//  วงจร (match.fodlan):
//   เริ่มแมตช์ = ด่าน I เสมอ (ผู้ใช้ล็อก) · ด่านละ 6 เทิร์นเท่าการเดินทางของ Origin (Journey.legEnds) → ต้นเทิร์น 7, 13, … สุ่มด่านถัดไป 2–5 ไม่ซ้ำด่านเดิม
//   สภาพอากาศ: ไม่เกิดตอนเข้าด่าน · จบเทิร์น 2 ของการมาเยือนเป็นต้นไปสุ่ม 50% ทุกจบเทิร์น → เกิดเร็วสุดเทิร์น 3 (ผู้ใช้สั่ง 2026-11-02 — เกิดทันทีรับมือไม่ทัน)
//     อยู่ 3 เทิร์น · เกิดได้ครั้งเดียวต่อการมาเยือน (วนกลับมาด่านเดิมสุ่มใหม่)
//     ชนิดตามด่าน: I ฝนฟ้าผ่า · II ไอพิษ · III ซึนามิ · IV พายุหิมะ · V ออร่า (แสงเขียวเรือง — ใต้ดินไม่มีอากาศ)
//   กลางวัน/กลางคืน: ยังสลับทุก 3 เทิร์นแต่ไม่มีผล (Journey.nightTaxOn / skillBonus คืน 0 ในโลกนี้)
//  ฉากเปลี่ยนด่านใช้ match.journeyScene ชุดเดียวกับการเดินทาง (mode "start" / "advance") แต่ส่งผ่าน publicInfo ของโหมดนี้
//
//  Nautilus (GRID_PLAN §8.9 · world "nautilus") = ด่าน 7–11 ของตัวคุมนี้ (area 46–50): ชั้นใต้ทะเล 5 ชั้น ลำดับตายตัว (ไม่สุ่ม)
//   เริ่มด่าน 7 เสมอ → ต้นเทิร์น 7 / 13 / 19 / 25 ดิ่งลงชั้นถัดไป (stage + 1) → ด่าน 11 อยู่จนมีผู้ชนะ (ไม่เปลี่ยนอีก)
//   สภาพอากาศ: กติกาเดียวกับ Fodlan (50% · เร็วสุดเทิร์น 3 ของชั้น · 3 เทิร์น · ครั้งเดียวต่อชั้น) · ชนิดสุ่มจากชุดของชั้น (nautilusLayer.WEATHER_POOLS)
//   ของกลางของชั้น = server/fodlan/nautilusLayer.js
//  รวมด่านเข้า Origin (ผู้ใช้สั่ง 2026-12-06): โลก earth ใช้ด่าน Fodlan 1–5 + Nautilus ชั้น 1–4 + ทะเลข้อมูล เป็น "ภูมิภาค" ของการเดินทาง
//   (characters/_journey.js REGIONS · สุ่ม/ข้ามภูมิภาคที่ phases/endTurn.js maybeJourneyAdvance → enterRegion/leaveRegion ของไฟล์นี้)
//   hosted() = ด่านของตัวคุมนี้ถูกยืมโดยการเดินทาง · active() เป็นจริงเฉพาะตอนกระดานเป็นด่านของตัวคุม (ภูมิภาค Origin = ไม่ทำงาน)
//   ระบบใต้ทะเล (ออกซิเจน · ทาลัสซา · เรือ) มีเฉพาะตอนอยู่ภูมิภาค Nautilus — เข้าใหม่ = เริ่มใหม่ (ถังเต็ม · ทาลัสซาเลือดเต็ม โผล่เทิร์นที่ 4 ของการมาเยือน)
//   ความมืดของชั้นใต้ทะเลถอดออกทั้งหมด (ผู้ใช้ 2026-12-06)
//  กติกาของแต่ละด่าน (กิมมิก + ผลของสภาพอากาศ) อยู่ที่ server/fodlan/stageN.js · ผังกระดาน server/fodlan/mapN.js
//   ฮุคทั้งหมดและที่มาของแต่ละจุด: server/fodlan/README.md · ไฟล์นี้แค่ส่งต่อเข้าโมดูลของด่านปัจจุบัน
//   สถานะของการมาเยือนแต่ละครั้ง = match.fodlan.s (ล้างทุกครั้งที่เข้าด่าน) · st.weather = สภาพอากาศของครั้งนี้ (อ่านอย่างเดียว)
// ============================================================
Object.assign(module.exports, {
  inWorld, hosted, isEos, isNautilus, active, start, reset, stageNow, areaOf, stageOfArea, enterRegion, leaveRegion, weatherNow, startWeather, maybeAdvance, onEndTurn, publicInfo,
  mapLayer, keepsTile, incomingDamage, rangeMod, critPct, strikePierces, onStrikeLanded, layerVer, preRound, onUnitEnd, hudActions, charAction, objects, strikeObject, canHitObject,
  movMod, flatWalk, carWalk, carSeats, carDriver, noSkill, onKill, eosWinner, eosOutcome, shields, absorbDamage, atkBonus, preventDeath, hides, vision, playerInfo, makeCtx, stageState, maxHpBonus,
  emitFx,
});

const lazyRequire = require("./lazyRequire")(require);
const Board = require("./board");
const Nt = require("./fodlan/nautilusLayer");
const NtMode = require("./fodlan/nautilus"); // ของกลางทั้งโหมด Nautilus: ทาลัสซา · เรือ · ถังออกซิเจน (เรียกเพิ่มจากฮุคของชั้น)
const Journey = require("../characters/_journey");
const Status = require("../characters/_universal_status");
const match = require("./match");
const { engine } = require("./engine");
const combat = require("./combat");
const action = require("./phases/action");
const timers = require("./timers");
const view = require("./view");

const STAGES = 5;
const WEATHER_TURNS = 3;
const WEATHER_PCT = 50;
const WEATHER_FROM = 3; // เทิร์นแรกของการมาเยือนที่สภาพอากาศเกิดได้
const WEATHER_KINDS = { 1: "storm", 2: "miasma", 3: "tsunami", 4: "blizzard", 5: "aura" };
const STAGE_NAMES = { 1: "แม่น้ำแอร์มิด", 2: "เรเมียร์", 3: "ชายฝั่งเดอร์ดริว", 4: "เทือกเขาฟาร์กัส", 5: "หลุมศพศักดิ์สิทธิ์", 6: "Eos", 7: "แนวปะการังแสงรำไร", 8: "สุสานเรือรบ", 9: "หุบปล่องเพลิง", 10: "นครบาดาลที่สาบสูญ", 11: "ห้วงเหวไร้แสง", 12: "ทะเลข้อมูลจินตภาพ" };
const WEATHER_NAMES = { ...Nt.WEATHER_NAMES, storm: "ฝนฟ้าผ่า", miasma: "ไอพิษ", tsunami: "คลื่นซึนามิ", blizzard: "พายุหิมะ", aura: "แสงเขียวเรือง", eos_storm: "ฝนฟ้าคะนอง", eos_fog: "หมอก", eos_sand: "พายุทราย", eos_snow: "พายุหิมะ", eos_magnet: "พายุแม่เหล็ก" };
// สนาม Eos (GRID_PLAN §8.6) = "ด่าน 6" ของตัวคุมนี้ในโลก "eos": แผนที่เดียวทั้งแมตช์ (ไม่หมุนด่าน)
//  สภาพอากาศเกิดซ้ำได้ — สงบแล้วพัก EOS_WX_GAP เทิร์นก่อนสุ่มใหม่ · ชนิดสุ่มเท่ากัน
const EOS_STAGE = 6;
const EOS_WEATHER = ["eos_storm", "eos_fog", "eos_sand", "eos_snow", "eos_magnet"]; // ขั้น 5 (L21): พายุทรายเฉพาะทะเลทราย Leide · พายุหิมะ (ผู้ใช้สั่ง 2026-11-10)
const EOS_WX_GAP = 2;
const FX_KEEP = 24; // เหตุการณ์ล่าสุดที่ส่งให้ client เล่นฉาก (seq เพิ่มเรื่อยๆ — client เล่นเฉพาะ seq ที่ยังไม่เคยเห็น)
// seq ของเหตุการณ์: เพิ่มอย่างเดียวตลอดอายุ server (ห้ามนับใหม่ต่อด่าน/แมตช์ — client จำ seq ที่เห็นแล้วข้ามแมตช์ → เอฟเฟคด่านถัดไปไม่ขึ้น)
//  เริ่มจากเวลาตอนเปิด server = รีสตาร์ท server แล้วยังมากกว่าเลขเดิมที่ client จำไว้
let FX_SEQ = Date.now();
Object.assign(module.exports, { STAGES, EOS_STAGE, EOS_WEATHER, EOS_WX_GAP, WEATHER_KINDS, WEATHER_TURNS, WEATHER_PCT, WEATHER_FROM, STAGE_NAMES, WEATHER_NAMES });

// โมดูลกติกาของแต่ละด่าน (โหลดตอนใช้ — ไฟล์ด่าน require ของใน server/ ได้โดยไม่วนตอนโหลด)
const MODS = {};
function modOf(stage) {
  if (!MODS[stage]) {
    try { MODS[stage] = require(`./fodlan/stage${stage}`); } catch (err) { console.error(`[fodlan] โหลด stage${stage} ไม่ได้:`, err); MODS[stage] = {}; }
  }
  return MODS[stage];
}

function inWorld() { return match.world === "fodlan" || match.world === "eos" || match.world === "nautilus"; }
// การเดินทางของ Origin ยืมด่านของตัวคุมนี้อยู่ (match.fodlan ถูกสร้างตอนเข้าภูมิภาค Fodlan/Nautilus ครั้งแรก — enterRegion)
function hosted() { return !inWorld() && !!match.fodlan && !!match.fodlan.hosted; }
function isEos() { return match.world === "eos"; }
function isNautilus() { return match.world === "nautilus" || (hosted() && !!match.board && Board.isNautilusArea(match.board.area)); }
function active() { return (inWorld() || hosted()) && !!match.fodlan && !!match.board && (Board.isFodlanArea(match.board.area) || Board.isEosArea(match.board.area) || Board.isNautilusArea(match.board.area)); }
function areaOf(stage) { return Board.FODLAN_AREA + stage - 1; }
function stageOfArea(area) { return Number(area) - Board.FODLAN_AREA + 1; }
function stageNow() { return match.fodlan ? match.fodlan.stage : 1; }
function weatherNow() { const w = match.fodlan && match.fodlan.weather; return w && w.left > 0 ? w : null; }
function stageState() { return match.fodlan ? match.fodlan.s : null; }

// สุ่มสภาพอากาศ (random ส่งเข้ามาได้ — เทสต์): ทุกจบเทิร์นตั้งแต่เทิร์น WEATHER_FROM − 1 ที่ยังไม่เคยเกิดในการมาเยือนนี้
function rollWeather(stage, random = Math.random) {
  if (random() * 100 >= WEATHER_PCT) return null;
  const kind = weatherKindOf(stage, random);
  return kind ? { kind, left: WEATHER_TURNS } : null;
}
// ชนิดสภาพอากาศของด่าน: Fodlan = ด่านละชนิดเดียว · Nautilus = สุ่มจากชุดของชั้น
function weatherKindOf(stage, random = Math.random) {
  const pool = Nt.WEATHER_POOLS[stage];
  if (pool && !pool.length) return null; // Nautilus ชั้น 6: ไม่มีสภาพอากาศ
  if (pool) return pool[Math.floor(random() * pool.length) % pool.length];
  return WEATHER_KINDS[stage];
}
function reset() {
  const first = isEos() ? EOS_STAGE : isNautilus() ? Nt.FIRST_STAGE : 1;
  match.fodlan = { stage: first, route: [first], weather: null, s: null };
}

// ---------- เครื่องมือกลางที่ส่งให้โมดูลด่าน ----------
//  ทุกฮุคได้ ctx ตัวเดียวกัน (สร้างใหม่ทุกครั้ง — ถูก) · ดู server/fodlan/README.md
function makeCtx() {
  const st = stageState();
  const ctx = {
    match, engine, Board, action, combat, Status, view, timers, Visibility: lazyRequire("./visibility"),
    stage: stageNow(),
    weather: weatherNow(),
    rng: Math.random,
    log(msg) { match.lastLog.push(msg); },
    map() { return action.boardMap(); },
    units() { return action.boardUnits(); },
    alive() { return combat.alivePlayers().filter((p) => p.pos && !(p.summon && p.summon.whaleProxy)); }, // ตัวแทนลำตัวทาลัสซาไม่ใช่ผู้เล่น
    unitAt(x, y) { return Board.unitAt(action.boardUnits(), x, y); },
    free(x, y, selfId = null) {
      const map = action.boardMap();
      return Board.inBounds(map, x, y) && !Board.isObstacle(map, x, y, action.boardBlocked(selfId)) && !Board.unitAt(action.boardUnits().filter((u) => u.id !== selfId), x, y);
    },
    key: Board.key,
    // ชั้นแผนที่เปลี่ยน (เรือขยับ ไฟลาม …) → แผนที่ที่แคชไว้ใช้ไม่ได้แล้ว
    bump() { if (st) st.ver = (st.ver || 0) + 1; },
    // ความเสียหายจากสนาม (ลดเกราะก่อน · pierce = ทะลุเกราะ) แล้วตัดสินตาย — คืนความเสียหายที่ลงจริง
    damage(p, n, { pierce = false } = {}) {
      if (!p || !p.alive || !(n > 0)) return 0;
      const before = p.hp + (p.armor || 0);
      if (pierce) combat.dealDirect(p, n);
      else combat.dealMixed(p, n);
      const dealt = Math.max(0, before - (p.hp + (p.armor || 0)));
      ctx.settle(p);
      return dealt;
    },
    // มอนสเตอร์ m ตี/ยิง/ปล่อยท่าใส่ t — ทางเดียวของทุกการโจมตีของมอน (ผู้ใช้แจ้ง 2026-12-17: ใน Eos สกิลตั้งรับ/หลบไม่ทำงาน)
    //  ผ่านด่านเดียวกับถูกผู้เล่นโจมตี: ถูกโจมตี (onAttacked) → ทอยหลบ → กัน/สะท้อน → ดาเมจ · หลบพ้น = คืน 0 + ctx.dodged = true (ไม่ติดผลพ่วง)
    mobHit(m, t, n, name = "การโจมตี") {
      ctx.dodged = false;
      if (!t || !t.alive || !(n > 0)) return 0;
      // ช่วงตามอน: นับแยกเป็นการโจมตีทีละครั้ง (ผลแบบ "1 ครั้ง" ใช้กับมอนตัวเดียว) · นอกช่วง (ระเบิดตอนตาย) = อยู่ในคำสั่งของผู้เล่น
      if (match.mobPhase) { match.cmdSeq = (match.cmdSeq || 0) + 1; match.commandSeq = (match.commandSeq || 0) + 1; }
      return combat.withEffectSource(m, () => {
        if (lazyRequire("./strike/dodge").skillDodge(m, t, name)) { ctx.dodged = true; return 0; }
        // เสริมพลัง/อ่อนแอ/พิษร้ายของมอน · คุ้มครอง/ขัดแย้ง/เปราะบางของผู้โดน (สูตรเดียวกับการตีของผู้เล่น — strike/formula.js)
        const F = lazyRequire("./strike/formula"), { might, weak } = F.outgoing(m);
        return ctx.damage(t, F.incoming(t, Math.max(0, n + might - weak)).dmg);
      });
    },
    settle(p) {
      if (p && p.alive && p.hp <= 0) {
        combat.instantDeath(p);
        if (!p.alive) match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`);
      }
      if (p && !p.alive) p.pos = null;
    },
    burn(p, n = 1) { return p && p.alive ? Status.applyBurn(p, n) : false; },
    // ระยะตีปกติของ p ถึงช่อง (x, y) ไหม (ของบนกระดาน — แบบหนามน้ำแข็ง)
    inStrikeRange(p, x, y) {
      if (!p || !p.pos) return false;
      if (action.lanes(p)) return !!Board.laneOf(action.boardMap(), p.pos.x, p.pos.y, action.sizeOf(p), action.rangeOf(p), { x, y, size: 1 });
      return Board.inRange(action.rangeOf(p), Board.dist(action.boxOf(p), { x, y }));
    },
    adjacent(p, x, y) { return !!(p && p.pos) && Board.dist(action.boxOf(p), { x, y }) === 1; },
    // ใช้การตีของตานี้ทำอย่างอื่น (ตกปลา · ยิงเครื่องยิงหิน …) → พักให้ฉากเล่น secs วินาที แล้วจบตา (after = ทำก่อนจบตา)
    useStrike(p, secs = 1, after = null) {
      timers.clearPhaseTimer();
      match.action.locked = true;
      p.didAttackRound = true;
      match.gameState = "ATTACKING";
      timers.startPhaseTimer(Number(secs) > 0 ? secs : 1, () => {
        if (after) after();
        if (lazyRequire("./phases/endTurn").gameOver()) return;
        action.finishActor();
      });
      view.broadcastState();
      return true;
    },
    // เหตุการณ์ให้ client เล่นฉาก (state.fodlan.board.fx) — { kind, …ข้อมูล } · คืน seq
    fx(kind, data = {}) {
      if (!st) return 0;
      st.fxSeq = ++FX_SEQ;
      (st.fx ||= []).push({ seq: st.fxSeq, kind, round: match.roundNumber, ...data });
      if (st.fx.length > FX_KEEP) st.fx.splice(0, st.fx.length - FX_KEEP);
      return st.fxSeq;
    },
    // ช่องว่างทั้งหมดบนกระดาน (เดินได้ ไม่มีคน) — ใช้สุ่มเป้าฟ้าผ่า/ธนู
    floorTiles({ includeUnits = true } = {}) {
      const map = action.boardMap();
      const out = [];
      for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
        if (Board.isObstacle(map, x, y)) continue;
        if (!includeUnits && Board.unitAt(action.boardUnits(), x, y)) continue;
        out.push({ x, y });
      }
      return out;
    },
    pick(list, n) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, Math.max(0, n));
    },
  };
  return ctx;
}
// เรียกฮุค name ของด่านปัจจุบัน (ไม่มี/ไม่ได้อยู่ในด่าน = fallback) — error ในฮุคห้ามทำเกมพัง
// เป้าตั้งรับด้วยการหยุดเวลา/ย้อนตา (ดิเอโก้ · โจรุโน่ Requiem) ตอนโดนของในด่าน = ตัดคำสั่งนั้นทั้งก้อน — ปล่อยให้ TimeStop.guard รับ
const COMMANDS = new Set(["charAction", "strikeObject"]);
const cutsCommand = (name, err) => COMMANDS.has(name) && lazyRequire("./timeStop").isInterrupt(err);
function call(name, fallback, ...args) {
  if (!active()) return fallback;
  const mod = modOf(stageNow());
  const fn = mod && mod[name];
  if (typeof fn !== "function") return fallback;
  try { return fn(makeCtx(), stageState(), ...args); }
  catch (err) { if (cutsCommand(name, err)) throw err; console.error(`[fodlan] stage${stageNow()}.${name} โยน error — ข้าม:`, err); return fallback; }
}
// ผลค้างทั้งแมตช์ (ข้ามด่าน — ชีพจรเทพ / ศิลาตราที่ถือ / ร่างอสูร ของด่าน V): โมดูลด่าน export `persist: { ฮุค(ctx, st, …) }`
//  ถามทุกด่านที่มีฮุคนั้น ไม่ว่าตอนนี้อยู่ด่านไหน · st = สถานะของด่านนั้นถ้ากำลังอยู่ด่านนั้น ไม่งั้น null · เก็บสถานะเองที่ match.fodlan
//  คืนผลของทุกด่านเป็น array
//  การเดินทาง (hosted): ผลค้างทำงานทุกภูมิภาค รวม Origin (ชีพจรเทพของบัลลังก์ — ฟื้นได้ครั้งเดียวต่อเกม)
function persistAll(name, ...args) {
  if (!active() && !hosted()) return [];
  const out = [];
  for (const s of isEos() ? [EOS_STAGE] : hosted() ? [1, 2, 3, 4, 5] : isNautilus() ? NT_STAGES : [1, 2, 3, 4, 5]) {
    const mod = modOf(s), fn = mod.persist && mod.persist[name];
    if (typeof fn !== "function") continue;
    try { out.push(fn(makeCtx(), s === stageNow() ? stageState() : null, ...args)); }
    catch (err) { console.error(`[fodlan] stage${s}.persist.${name} โยน error — ข้าม:`, err); }
  }
  return out;
}
const NT_STAGES = Array.from({ length: Nt.LAYERS }, (_, i) => Nt.FIRST_STAGE + i);
// Nautilus: ของกลางทั้งโหมด (server/fodlan/nautilus.js) — เรียกเพิ่มจากฮุคของชั้น เฉพาะโลก nautilus · error ห้ามทำเกมพัง
function ntCall(name, fallback, ...args) {
  if (!isNautilus() || !active()) return fallback;
  const fn = NtMode[name];
  if (typeof fn !== "function") return fallback;
  try { return fn(makeCtx(), ...args); }
  catch (err) { if (cutsCommand(name, err)) throw err; console.error(`[fodlan] nautilus.${name} โยน error — ข้าม:`, err); return fallback; }
}
// เหตุการณ์ให้ client จากนอกไฟล์ด่าน (shop.viewShop: เปิดร้านเรือ Nautilus)
function emitFx(kind, data = {}) { return active() ? makeCtx().fx(kind, data) : 0; }
const sumOf = (list) => list.reduce((a, v) => a + (Number(v) || 0), 0);

// เข้าด่าน (เริ่มแมตช์ / เปลี่ยนด่าน): สถานะใหม่ของการมาเยือน → ฮุค enter
function enterStage() {
  match.fodlan.s = { ver: 0, fx: [], fxSeq: 0, weather: match.fodlan.weather, wxDone: !!match.fodlan.weather };
  call("enter", undefined);
  ntCall("enter", undefined); // Nautilus: ร้านเรือย้ายมาท่าจอดของชั้นนี้ · ตอร์ปิโดคืน · ทาลัสซาตามลงมา
}

// เริ่มแมตช์ในสนาม Fodlan (lobby.startMatch)
function start() {
  reset();
  // Nautilus: ถังออกซิเจนเต็ม · ทาลัสซา (เลือด 30 + 5 ต่อผู้เล่นจริง — ไม่นับตัวที่สองของระบบคู่/ยูนิตที่ถูกเรียก) · เรือรีเซ็ต
  if (isNautilus()) {
    const real = Object.values(match.players).filter((p) => p && !p.summon && !p.duoOf).length;
    try { NtMode.reset(makeCtx(), real); } catch (err) { console.error("[fodlan] nautilus.reset โยน error:", err); }
  }
  // Nautilus เริ่มกลางเกม (dev: ECHO_DEV_START_ROUND) = ชั้นที่ตรงกับเทิร์นนั้น (ทุก 6 เทิร์นลึกลง 1 ชั้น)
  if (isNautilus() && match.roundNumber > 0) {
    // ชั้น 5 อยู่ 3 เทิร์น (25–27) → ชั้น 6 ตั้งแต่เทิร์น 28
    const r = match.roundNumber, five = Nt.FIRST_STAGE + 4;
    const s = r >= (five - Nt.FIRST_STAGE) * Journey.AREA_TURNS + Nt.LAYER_TURNS[five] ? Nt.DATA_STAGE : Math.min(five, Nt.FIRST_STAGE + Math.floor(r / Journey.AREA_TURNS));
    match.fodlan.stage = s;
    match.fodlan.route = NT_STAGES.filter((n) => n <= s);
  }
  action.placeOnBoard(areaOf(stageNow()));
  enterStage();
  // dev: ECHO_DEV_EOS_WEATHER=eos_storm|eos_fog|eos_sand|eos_snow = สนาม Eos เริ่มพร้อมสภาพอากาศนั้น (ดูภาพ/เสียง)
  const devWx = process.env.ECHO_DEV_EOS_WEATHER;
  if (isEos() && EOS_WEATHER.includes(devWx)) startWeather(devWx);
}
// ---------- การเดินทางของ Origin ยืมด่าน (ผู้ใช้สั่ง 2026-12-06) ----------
// ออกจากภูมิภาค (ก่อน placeOnBoard ของภูมิภาคใหม่): ฮุค leave ของด่านที่กำลังออก (หลุมศพ: ศิลาตราหาย) · สภาพอากาศจบ
function leaveRegion() {
  if (!hosted() || !active()) return;
  call("leave", undefined);
  match.fodlan.weather = null;
  match.fodlan.s = null;
}
// เข้าภูมิภาค area (หลัง placeOnBoard): ด่าน Fodlan/Nautilus = สถานะใหม่ของการมาเยือน · ภูมิภาค Origin = ไม่ทำอะไร
//  Nautilus: ระบบใต้ทะเลเริ่มใหม่ทุกครั้งที่ลงทะเล — ถังเต็ม · เรือรีเซ็ต · ทาลัสซาเลือดเต็ม โผล่เทิร์นที่ 4 ของการมาเยือน (ต้นกลางคืน · เดิมเทิร์น 10 = เทิร์นที่ 4 ของชั้น 2)
function enterRegion(area) {
  if (inWorld()) return;
  if (!(Board.isFodlanArea(area) || Board.isNautilusArea(area))) return;
  const stage = stageOfArea(area);
  if (!match.fodlan) match.fodlan = { hosted: true, stage, route: [], weather: null, s: null };
  const f = match.fodlan;
  f.stage = stage;
  f.route.push(stage);
  f.weather = null;
  if (Board.isNautilusArea(area)) {
    const real = Object.values(match.players).filter((p) => p && !p.summon && !p.duoOf).length;
    try { NtMode.reset(makeCtx(), real); } catch (err) { console.error("[fodlan] nautilus.reset โยน error:", err); }
    if (f.whale) f.whale.nextAt = match.roundNumber + 1 + WHALE_FROM_TURN - 1;
  }
  enterStage();
}
const WHALE_FROM_TURN = 4;

// ด่านถัดไป: 2–5 ไม่ซ้ำด่านที่อยู่ตอนนี้ (ด่าน I เป็นจุดเริ่มต้นเท่านั้น — แบบการเดินทางของ Origin)
function pickNext(from, random = Math.random) {
  const pool = [];
  for (let s = 2; s <= STAGES; s++) if (s !== from) pool.push(s);
  return pool[Math.floor(random() * pool.length)];
}

// จบเทิร์น: ฮุคของด่าน → สภาพอากาศนับเวลาลง → ยังไม่เคยเกิดในการมาเยือนนี้ = สุ่มใหม่สำหรับเทิร์นหน้า
//  (เรียกก่อน maybeAdvance — เทิร์นสุดท้ายของด่านไม่สุ่ม เพราะด่านใหม่สุ่มเอง) · เกิดแล้ว 1 ครั้ง = รอด่านถัดไป
function onEndTurn(random = Math.random) {
  if (!active()) return;
  call("onEndTurn", undefined);
  persistAll("onEndTurn");
  ntCall("onEndTurn", undefined); // Nautilus: ถังออกซิเจนลดตามความลึก · หมด = เสียหาย 1
  const w = match.fodlan.weather;
  if (w && w.left > 0) {
    w.left -= 1;
    if (w.left <= 0) {
      match.lastLog.push(`🌤️ ${WEATHER_NAMES[w.kind]} สงบลงแล้ว`);
      if (match.fodlan.s) match.fodlan.s.wxEnded = match.roundNumber;
      call("weatherEnd", undefined);
      return; // เทิร์นที่เพิ่งสงบไม่สุ่มใหม่
    }
  }
  const st = stageState();
  const round = match.roundNumber;
  if (isEos()) {
    // Eos: ไม่มีอากาศอยู่ + ผ่านเทิร์นแรก + พักครบหลังครั้งก่อนสงบ → สุ่ม
    if (!st || weatherNow() || round < WEATHER_FROM - 1 || (st.wxEnded && round - st.wxEnded < EOS_WX_GAP)) return;
    if (random() * 100 < WEATHER_PCT) startWeather(EOS_WEATHER[Math.floor(random() * EOS_WEATHER.length) % EOS_WEATHER.length]);
    return;
  }
  if (!st || st.wxDone || Journey.legEnds(round, match.legStart) || Journey.turnInArea(round, match.legStart) < WEATHER_FROM - 1) return;
  const roll = rollWeather(match.fodlan.stage, random);
  if (roll) startWeather(roll.kind);
}
// สภาพอากาศของด่านปัจจุบันเริ่มตอนนี้ (อยู่ WEATHER_TURNS เทิร์น) → ฮุค weatherStart ของด่าน (กองไฟดับ …) · เทสต์เรียกตรงได้
function startWeather(kind = null) {
  const st = stageState();
  if (!active() || !st) return;
  const nw = { kind: kind || (isEos() ? EOS_WEATHER[0] : weatherKindOf(match.fodlan.stage)), left: WEATHER_TURNS };
  match.fodlan.weather = nw;
  st.weather = nw;
  st.wxDone = true;
  match.lastLog.push(`⛈️ เกิด${WEATHER_NAMES[nw.kind]}! (${WEATHER_TURNS} เทิร์น)`);
  call("weatherStart", undefined);
}

// Nautilus: ชั้นถัดไปตายตัว (ลึกลงทีละชั้น) · ชั้นสุดท้าย = null (อยู่จนมีผู้ชนะ)
function nautilusNext(from) { return from >= Nt.FIRST_STAGE && from < Nt.LAST_STAGE ? from + 1 : null; }
// จบด่าน (ครบ 6 เทิร์น) → สุ่มด่านถัดไป → พักเกม CUTSCENE ให้ client เล่นฉากเปลี่ยนแผนที่ (fodlan/FodlanTravel.jsx)
//  คืน true = จัดการแล้ว (ผู้เรียกหยุด) · startTimer = พักเฟสแล้วแจกไพ่ (phases/endTurn.js)
function maybeAdvance(startTimer, random = Math.random) {
  if (isEos() || hosted() || !active()) return false; // การเดินทางของ Origin ข้ามภูมิภาคเอง (phases/endTurn.js maybeJourneyAdvance)
  const st = match.fodlan;
  const from = st.stage;
  // Nautilus ชั้น 5: ครบ 3 เทิร์นแล้วกลายร่าง (Nt.LAYER_TURNS) · ชั้นอื่นครบ 6 เทิร์นตามการเดินทาง
  const short = isNautilus() && Nt.LAYER_TURNS[from];
  if (short ? Journey.turnInArea(match.roundNumber, match.legStart) < short : !Journey.legEnds(match.roundNumber, match.legStart)) return false;
  const to = isNautilus() ? nautilusNext(from) : pickNext(from, random);
  if (to == null) return false; // Nautilus ชั้นสุดท้าย: อยู่ต่อจนจบเกม
  call("leave", undefined); // ฮุคของด่านที่กำลังออก (หลุมศพ: ศิลาตราหาย)
  const route = [...st.route];
  st.stage = to;
  st.route.push(to);
  st.weather = null; // สภาพอากาศของด่านใหม่สุ่มตอนจบเทิร์น (onEndTurn)
  match.journeyScene = { seq: ++match.journeySceneSeq, active: true, mode: "advance", area: to, fromArea: from, route };
  if (short) match.legStart = match.roundNumber + 1; // ชั้นที่จบก่อนครบ 6: ชั้นใหม่นับเทิร์นใหม่จากเทิร์นหน้า
  match.lastLog.push(isNautilus() && to === Nt.DATA_STAGE ? `🔷 ห้วงเหวถูกกลืนเป็นข้อมูล — ${STAGE_NAMES[to]}` : isNautilus() ? `🌊 ดิ่งลงสู่${STAGE_NAMES[to]} (${Nt.DEPTHS[to]} ม.)` : `🗺️ ออกเดินทางต่อ — มุ่งหน้าสู่ด่าน ${to} ${STAGE_NAMES[to]}`);
  action.placeOnBoard(areaOf(to)); // แผนที่ใหม่ → ทุกคนกลับไปยืนจุดเกิด
  enterStage();
  startTimer();
  return true;
}

// ---------- จุดเสียบเข้า engine (ดูตารางใน server/fodlan/README.md) ----------
// ชั้นแผนที่ของด่าน (action.boardMap → layeredMap) — คืน map ใหม่ (ไม่มีฮุค = เดิม)
// ช่องที่ท่าทำลายพื้นที่ (engine.addChasm) พังไม่ได้ — true = กันไว้
// ดาเมจที่ยูนิตของด่านได้รับ (combat.adjustIncomingDamage — Eos: ทหารโล่ตีจากหน้าเหลือ 1)
function incomingDamage(p, n, src, kind) {
  if (p && p.summon && p.summon.whaleProxy) return Number(ntCall("proxyHit", 0, p, n, src, kind)) || 0; // ตัวแทนลำตัวทาลัสซา → ทาลัสซาเสียแทน
  const r = call("incoming", n, p, n, src, kind); return Number.isFinite(r) ? r : n;
}
// อาวุธจักรพรรดิ (Eos): ระยะตีปกติ · คริ · ทะลุเกราะ · ผลเมื่อตีปกติลง
function rangeMod(p, r) { const v = call("rangeMod", r, p, r); return Array.isArray(v) ? v : r; }
function critPct(p) { return Number(call("critPct", 0, p)) || 0; }
function strikePierces(p, t) { return !!call("strikePierces", false, p, t); }
function onStrikeLanded(p, t) { return call("onStrikeLanded", null, p, t); }
function keepsTile(k) { return !!call("keepsTile", false, k) || !!ntCall("keepsTile", false, k); }
function mapLayer(map) {
  if (!stageState()) return map; // กำลังเข้าด่าน — สถานะของด่านยังไม่ถูกสร้าง
  const m = call("layer", map, map) || map;
  return ntCall("layer", m, m) || m; // Nautilus: เรือ + ลำตัวทาลัสซาทับชั้นของด่าน
}
function layerVer() {
  if (!active()) return "";
  const st = stageState();
  const extra = call("layerVer", "");
  const nt = ntCall("layerVer", "");
  return `f${stageNow()}.${st ? st.ver || 0 : 0}${extra ? `.${extra}` : ""}${nt ? `.${nt}` : ""}`;
}
// ต้นเทิร์น (phases/draw.js dealRound — ก่อนแจกไพ่): เหตุการณ์ของด่าน · คืน true = พักเกมให้เล่นฉากแล้ว (resume ต่อเมื่อครบเวลา)
function preRound(resume) {
  if (!active()) return false;
  const st = stageState();
  const turn = match.roundNumber + 1;
  if (!st || st.preRoundDone === turn) return false;
  st.preRoundDone = turn;
  match.tsSnap = null; // เหตุการณ์ต้นเทิร์น/ตามอน ไม่ใช่ตาของใคร — ไม่มีอะไรให้ย้อน
  // Nautilus: เหตุการณ์ของชั้น + ทาลัสซา (ยิงท่าที่เตือน/ว่าย/โผล่/จากไป) รวมกัน ไม่เกิน 10 วินาที
  const secs = (Number(call("preRound", 0)) || 0) + (Number(ntCall("preRound", 0)) || 0);
  const flow = match.flowWanted || match.afterCutscene.length || match.skillBeats.length; // สวนกลับที่คิวไว้ระหว่างตามอน (คิม · อาร์มสตรอง)
  if (!(secs > 0) && !flow) return false;
  match.cutsceneInfo = null;
  match.gameState = "CUTSCENE";
  timers.startPhaseTimer(Math.min(10, Math.max(0.1, secs)), flow ? () => lazyRequire("./cutscene").runSkillFlow(resume) : resume);
  view.broadcastState();
  return true;
}
function onUnitEnd(p) { call("onUnitEnd", undefined, p); ntCall("onUnitEnd", undefined, p); }
// ปุ่ม HUD ของเจ้าตัว (view.js) — key ขึ้นต้น "fd:" เสมอ
function hudActions(p) {
  if (!active() || !p || !p.alive || !p.pos) return [];
  const list = [...(call("hudActions", [], p) || []), ...(ntCall("hudActions", [], p) || [])]; // Nautilus: ปุ่มเรือ (ยืนติดเรือ)
  return list.filter((a) => a && typeof a.key === "string" && a.key.startsWith("fd:"));
}
// socket charAction (key "fd:…") → ฮุคของด่าน · ฮุคบรอดแคสต์เองหรือคืน true แล้วที่นี่บรอดแคสต์ให้
function charAction(id, key, tile) {
  const p = match.players[id];
  const vote = typeof key === "string" && key.startsWith("fd:perk:"); // โหวตการ์ดทีม Eos: คนที่ล้มอยู่ก็โหวตได้ (ผู้ใช้ 2026-11-14 — เดิมโหวตไม่ได้แต่ระบบรอ)
  if (!active() || !p || (!p.alive && !vote)) return false;
  // ของในด่าน = คำสั่งของผู้เล่นเหมือนตี/สกิล (นับการโจมตีแยกครั้ง · เป้าหยุดเวลา/ย้อนตาได้)
  const ok = lazyRequire("./timeStop").guard(() => combat.withEffectSource(p, () => (NtMode.ownsAction(key) ? ntCall("charAction", false, p, key, tile) : call("charAction", false, p, key, tile))));
  if (ok) view.broadcastState(); // ทุกช่วง (โหวตการ์ดทีม Eos กดได้ตอนจั่วการ์ดด้วย — เดิมเฉพาะ ACTION = หน้าจอไม่อัปเดต)
  return !!ok;
}
// ของบนกระดานของด่าน (ตีได้ = strike: true) — id "fd:…"
function objects() { return [...(call("objects", []) || []), ...(ntCall("objects", []) || [])]; } // + ลำตัวทาลัสซา (Nautilus)
function objectOf(id) { return objects().find((o) => o && o.id === id) || null; }
function canHitObject(p, id) {
  const o = objectOf(id);
  return !!(o && o.strike && action.canAct(p) && makeCtx().inStrikeRange(p, o.x, o.y));
}
// ตีปกติใส่ของของด่าน → วินาทีของฉาก (false = ตีไม่ได้) · action.strikeTarget จัดการล็อกตา/จบตา
function strikeObject(p, id) {
  if (!canHitObject(p, id)) return false;
  const secs = NtMode.ownsObject(id) ? ntCall("strikeObject", false, p, id) : call("strikeObject", false, p, id);
  return secs === false ? false : Math.max(0.6, Number(secs) || 1);
}
function movMod(p) { return Number(call("movMod", 0, p)) || 0; }
// เดินผ่านช่องที่กินหลายก้าวได้ 1 ก้าว (Board.reachable opts.flatWalk — Eos: ขี่โชโกโบะ)
function flatWalk(p) { return !!call("flatWalk", false, p); }
// ขับรถอยู่ (สนาม Eos): ไปได้แค่ถนน/พื้นเรียบ — Board.reachable opts.carWalk (ป่าทึบ น้ำตื้น น้ำแข็ง ช่องโชโกโบะ = เข้าไม่ได้)
function carWalk(p) { return active() && !!call("carWalk", false, p); }
// ระบบขี่ (server/ride.js): t ขับรถอยู่ = จำนวนที่นั่งผู้โดยสาร · carDriver = ตัวที่ถูกขี่เป็นรถ (ถูกตีแล้วผู้โดยสารไม่ร่วง)
function carSeats(p, t) { return active() ? Number(call("carSeats", 0, p, t)) || 0 : 0; }
function carDriver(p) { return active() && !!call("carDriver", false, p); }
// ใช้สกิลไม่ได้ตอนนี้ (Eos: อยู่ในรถ) — server/skills.js runSkill · client ปุ่มสกิลเทา (view players[].stageNoSkill)
function noSkill(p) { return active() && !!call("noSkill", false, p); }
// มีคนตาย (combat.instantDeath) — ต้นตอ = match.effectSourceId · Eos: ปิดค่าหัวผู้เล่น
function onKill(victim, killerId) { if (active()) call("onKill", undefined, victim, killerId); }
// สนาม Eos: ฝ่ายที่ครบแต้มยึดเสา → id ผู้เล่นของฝ่ายนั้น (phases/endTurn.js gameOver) · null = ยังไม่มี
// เป้านี้ถูกป้องกันจากผู้ตีคนนี้ไหม (Eos: โดมกำแพงเวท — ตีจากนอกโดมเข้าไปไม่ได้) → action.canStrike / targetOk
function shields(attacker, target) { return !!call("shields", false, attacker, target); }
// ดาเมจ 1 หน่วยของ p ถูกพาหนะของด่านรับแทนไหม (combat.layerAbsorb — สนาม Eos: รถ/โชโกโบะ)
function absorbDamage(p) { return !!call("absorbDamage", false, p); }
function eosWinner() { return isEos() ? call("winner", null) || null : null; }
// Eos PVE (GRID_PLAN §8.6 · ผู้ใช้สั่ง 2026-11-10): "win" แต้มรวมครบ · "lose" ผู้เล่นล้มหมดพร้อมกัน · null = ยังไม่จบ
function eosOutcome() { return isEos() ? call("outcome", null) || null : null; }
function atkBonus(p, target = null) { return (Number(call("atkBonus", 0, p, target)) || 0) + sumOf(persistAll("atkBonus", p)); } // target = เป้าของการตีปกติ (Eos ท่าร่วม)
function preventDeath(p) { return !!call("preventDeath", false, p) || persistAll("preventDeath", p).some(Boolean); }
// เลือดสูงสุดเพิ่ม (combat.maxHpOf) — ร่างอสูรศิลาตรา +5
function maxHpBonus(p) { return p && !p.summon ? sumOf(persistAll("maxHpBonus", p)) : 0; }
// การมองเห็นที่ด่านจำกัด (หมอกเรเมียร์ · พายุแนวปะการัง) · Nautilus: ยืนในลำแสงไฟฉายเรือ = ทุกคนเห็น · ช่องในลำแสงต่อเข้ากับช่องที่มองเห็น
//  ความมืดของชั้นใต้ทะเล 3–5 ถอดออกแล้ว (ผู้ใช้ 2026-12-06 — ntVents/ntCity ไม่ส่งฮุค vision/hides ให้ stage9/10)
function hides(viewer, target) { return !!call("hides", false, viewer, target) && !ntCall("lit", false, target); }
function vision(viewer) {
  const v = call("vision", null, viewer);
  if (!Array.isArray(v)) return null;
  const lit = ntCall("litKeys", []) || [];
  return lit.length ? [...new Set([...v, ...lit])] : v;
}
function playerInfo(p) {
  if (!active()) return undefined;
  const own = call("playerInfo", undefined, p) || undefined;
  const extra = [...persistAll("playerInfo", p), ntCall("playerInfo", undefined, p)].filter(Boolean); // ผลค้างข้ามด่าน → ต่อ badges · Nautilus: ถังออกซิเจน { o2, o2Max }
  if (!extra.length) return own;
  const out = { ...(own || {}) };
  for (const e of extra) for (const [k, v] of Object.entries(e)) {
    if (k === "badges") out.badges = [...(out.badges || []), ...(Array.isArray(v) ? v : [])];
    else if (!(k in out)) out[k] = v;
  }
  return out;
}

// ข้อมูลที่ส่งให้ client (state.fodlan) — null = ไม่ได้อยู่ในสนาม Fodlan
function publicInfo() {
  if (!match.fodlan || (!inWorld() && !(hosted() && active()))) return null; // การเดินทาง: เฉพาะตอนอยู่ภูมิภาคที่เป็นด่านของตัวคุมนี้
  const st = match.fodlan;
  const scene = hosted() ? null : match.journeyScene; // การเดินทาง: ฉากข้ามภูมิภาคส่งทาง state.journey (ฉากของ Origin)
  const w = weatherNow();
  // การเดินทาง: ระหว่างฉากข้ามภูมิภาค (advance) นับเป็นเทิร์นแรกของภูมิภาคใหม่แล้ว (แบบ Journey.publicInfo)
  const js = match.journeyScene;
  const round = match.roundNumber + (hosted() && js && js.active && js.mode === "advance" ? 1 : 0);
  const s = st.s;
  const ntLast = isNautilus() && !hosted() && nautilusNext(st.stage) == null; // Nautilus ชั้นสุดท้าย: ไม่มีนับถอยหลัง (การเดินทาง: ทะเลข้อมูลอยู่ 6 เทิร์นเหมือนภูมิภาคอื่น)
  return {
    stage: st.stage,
    name: STAGE_NAMES[st.stage],
    nautilus: isNautilus() || undefined,
    depth: isNautilus() ? Nt.DEPTHS[st.stage] : undefined,
    whaleEnabled: isNautilus() ? match.nautilusWhale !== false : undefined, // ทาลัสซาเปิด/ปิด (โหวต) — ขั้น 2 ข้ามอีเวนต์/ฉากข่มขวัญ/เพลงปลาวาฬเมื่อปิด
    weather: w ? { kind: w.kind, left: w.left } : null,
    turnsLeft: ntLast ? null : ((isNautilus() && !hosted() && Nt.LAYER_TURNS[st.stage]) || Journey.AREA_TURNS) - Journey.turnInArea(round, match.legStart) + 1,
    hosted: hosted() || undefined, // ภูมิภาคของการเดินทาง Origin (client: ฉาก/เพลงตาม state.journey)
    route: [...st.route],
    scene: scene ? { seq: scene.seq, active: !!scene.active, mode: scene.mode, stage: scene.area, fromStage: scene.fromArea } : null,
    // ของด่านปัจจุบัน: ข้อมูลวาด (ฮุค publicInfo) + ของที่ตีได้ + เหตุการณ์ล่าสุด
    board: active() && s ? {
      ...(() => { const b = call("publicInfo", {}) || {}; return isNautilus() ? { ...b, ...(ntCall("publicInfo", {}, b) || {}) } : b; })(), // Nautilus: + whale · ship · ช่องเตือนทาลัสซาใน warn
      objects: objects().map((o) => ({ ...o })),
      fx: (s.fx || []).slice(),
    } : null,
  };
}
