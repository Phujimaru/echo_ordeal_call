// engine — context object ที่ส่งให้ characters/*.js เรียกกลับเข้ามาใช้ state/ฟังก์ชันร่วม
const engine = {};
module.exports = { engine };

const { CHAR_BY_ID, POSITION_COLORS } = require("../characters");
const CHAR_HOOKS = require("../characters/index");
const {
  SPELLBURDEN_MAX, statusAmtOf, applyBuff: rawApplyBuff, stripLatestBuff, setTurnsNoRefresh,
  resistActive, BASIC_DEBUFF_CLEAR, SOFT_DEBUFF_STEP, cleanseDebuffs, cleanseOneStep,
  cleanseLatestDebuff, applyPoison, poisonAtkPenalty, tickPoison, applyShock,
  tickShock, applyCurse, tickCurseOnSkill, MEND_MAX_TURNS, applyMend, tickMend, blindActive,
  noHealActive, invertActive, HBLEED_MAX, bleedActive, applyBleed, applyBurn, EVADE_TURNS,
  applyEvade, accurateActive,
} = require("../characters/_universal_status");
const { NETRAMANA_KILL_CHANCE, netramanaActive, applySpRegen } = require("../characters/_universal_status");
const Journey = require("../characters/_journey");
const { io } = require("./app");
const {
  ATTACKFX_TIME, ACTION_TIME, GOLD_MAX, MAX_HP,
  TRANSFORMS,
} = require("./constants");
const match = require("./match");
const action = require("./phases/action");
const attack = require("./phases/attack");
const characterRules = require("./characterRules");
const combat = require("./combat");
const cutscene = require("./cutscene");
const dayNight = require("./dayNight");
const cardDeck = require("./deck");
const draw = require("./phases/draw");
const endTurnPhase = require("./phases/endTurn");
const lobby = require("./lobby");
const qteSystem = require("./qte");
const shop = require("./shop");
const skills = require("./skills");
const timers = require("./timers");
const view = require("./view");
const Ice = require("./ice");
const Board = require("./board");
const Duo = require("./duo");
const Sever = require("./sever");
const Soot = require("./soot");
const Ride = require("./ride");
const TimeStop = require("./timeStop");
const ClockUp = require("./clockUp");
const Dim = require("./dimension");
const Summon = require("./summon");
const Visibility = require("./visibility");

// ============================================================
//  engine — context object ที่ให้ characters/*.js เรียกกลับเข้ามาใช้ state/ฟังก์ชันร่วมของ server/
//  (สถานะแมตช์อยู่ใน match — ต้องผ่าน getter/setter เพราะส่งค่า primitive ตรงๆ ออกไปจะไม่ live-update)
// ============================================================
Object.defineProperties(engine, Object.getOwnPropertyDescriptors({
  fortuneTargetList: cardDeck.fortuneTargetList,
  players: match.players,
  CHAR_BY_ID,
  CHAR_HOOKS,
  POSITION_COLORS,
  ATTACKFX_TIME,
  ACTION_TIME,
  TRANSFORMS,
  SPELLBURDEN_MAX,
  MAX_HP,
  maxHpOf: combat.maxHpOf,
  maxArmorOf: combat.maxArmorOf,
  maxSkillOf: combat.maxSkillOf,
  addSkill: combat.addSkill,
  drawCardFor: cardDeck.drawCardFor,
  onCardDrawn: cardDeck.onCardDrawn,
  drawToScore: cardDeck.drawToScore,
  get centralDeck() { return match.centralDeck; },
  drawFromCentralDeck: cardDeck.drawFromCentralDeck, // ดึงการ์ดตามเงื่อนไข (predicate) ออกจากกองกลางจริง
  setCentralDeck(v) { match.centralDeck = v; },
  buildStateFor: view.buildStateFor, // เปิดให้เทสต์พิสูจน์ payload รายผู้ชมได้
  voidUltimateOnBust: combat.voidUltimateOnBust,
  hasQueuedCutscene() { return match.cutsceneQueue.length > 0; },
  startQte: qteSystem.startQte,           // ระบบ QTE กลาง (ดูหัวข้อ QTE ด้านบนของไฟล์)
  clearQte: qteSystem.clearQte,
  qteKey: qteSystem.qteKey,             // เปิดไว้ให้เทสต์กดปุ่มแทนผู้เล่นได้ (โค้ดจริงเรียกจาก socket handler)
  qtePending: qteSystem.qtePending,
  get gameState() { return match.gameState; },
  setGameState(v) { match.gameState = v; },
  get cutsceneInfo() { return match.cutsceneInfo; },
  get gameMode() { return match.gameMode; },
  setGameMode(v) { match.gameMode = v; },
  get world() { return match.world; }, // earth | colony | moon — การเดินทางปิดใน Colony / Moon Cell (characters/_journey.js active)
  resetModeVotes: lobby.resetModeVotes,
  voteGameMode: lobby.voteGameMode,
  validGameMode: lobby.validGameMode,
  modeOptionsFor: lobby.modeOptionsFor,
  remainingTeamWinInfo: lobby.remainingTeamWinInfo,
  get winningTeamId() { return match.winningTeamId; },
  teamModeActive: lobby.teamModeActive,
  isAlly: lobby.isAlly, // ซัพพอร์ต: ตัดสินว่ามอบผลดี/เลือกเป็นเป้าหมายได้ไหม (ไม่ใช้ sameTeam — ดูคอมเมนต์ที่ตัวฟังก์ชัน)
  sameTeam: combat.sameTeam,
  friendlyEffectBlocked: combat.friendlyEffectBlocked,
  withEffectSource: combat.withEffectSource,
  // ต้นตอของเอฟเฟกต์ที่กำลังทำงานอยู่ (ตั้งโดย withEffectSource) — hook ที่ต้องรู้ว่า "ใครเป็นคนทำ"
  //  ในจังหวะที่ไม่มีพารามิเตอร์ผู้กระทำส่งมาให้ (เช่น adjustIncomingDamage) อ่านตรงนี้
  get effectSourceId() { return match.effectSourceId; },
  get roundNumber() { return match.roundNumber; },
  // เวลาโลก · ผลภูมิภาค/กลางวันกลางคืนอ่านค่านี้
  get worldRound() { return match.roundNumber; },
  setRoundNumber(v) { match.roundNumber = v; },
  get cycleShift() { return match.cycleShift; },
  get legStart() { return match.legStart; }, // เวลาโลกที่ภูมิภาคปัจจุบันเริ่มนับ (Journey.legEnds/turnInArea)
  get journeyArea() { return match.journeyArea; },
  get journeyRoute() { return match.journeyRoute; },
  setJourneyArea(v) { match.journeyArea = v; }, // เทสต์ตั้งภูมิภาคเอง (เกมจริงสุ่มใน phases/endTurn.js)
  setCycleShift(v) { match.cycleShift = Number(v) || 0; }, // เทสต์ตั้งช่วงเวลาเองได้
  // กลางคืนบังคับ (เวลาโลก from..until รวมปลาย · null = ล้าง) — Wake Up 1 ของคุเรไน โอโตยะ · state.cycle อ่านผ่าน isNightRound
  setForcedNight(v) { match.forcedNight = v ? { from: v.from, until: v.until, by: v.by || null } : null; },
  get forcedNight() { return match.forcedNight; },
  forcedNightAt: dayNight.forcedNightAt,
  // ---------- กระดาน (GRID_PLAN.md) — เทสต์ขับตาเดินผ่านตรงนี้ ----------
  get board() { return match.board; },
  get turnOrder() { return match.turnOrder; },
  get actorId() { return match.actorId; },
  get action() { return match.action; },
  placeOnBoard: action.placeOnBoard,
  boardMap: action.boardMap,
  // ตัดผลสกิลที่ทำงานอยู่ (server/sever.js — รากฐานจิตของเรียวกิ): ฮุค severables + จดลำดับตอนเปิดผลด้วย severStamp()
  sever: Sever,
  severStamp: Sever.stamp,
  oberonField: require("./oberonField"), // สนธยายามค่ำคืน: สนามกลืนกิน 10×10 ของโอเบรอน (วอร์ติเกิร์น)
  ice: Ice, // ธารน้ำแข็ง / หนามน้ำแข็ง / ไถล / ผลัก / เชื่องช้า (server/ice.js — Ice Spike + น้ำแข็งภูมิภาค VI)
  tileArea: action.tileArea, // ช่องที่สกิลชนิด tile คลุม (ช่องเดียว / กรอบ square×square)
  boardUnits: action.boardUnits,
  sizeOf: action.sizeOf,
  // เปลี่ยนขนาดตัวบนกระดาน (Echo ขยายร่าง) — ผลักคนที่ขวาง · พังสิ่งกีดขวาง · ส่ง growFx (action.resizeUnit)
  resizeUnit: action.resizeUnit,
  // ระบบคู่ (server/duo.js — เคท & เอมิลิโกะ): สลับตัวที่คุม / ตัวที่จบตาแล้ว / ตัวอีกตัวของฝ่าย
  duo: { switchTo: Duo.switchTo, canSwitchTo: Duo.canSwitchTo, unitDone: Duo.unitDone, otherUnit: Duo.otherUnit, ownerOf: Duo.ownerOf, unitsOf: Duo.unitsOf, moved: Duo.moved, revived: Duo.revived },
  // ช่องนี้ไถลได้ไหม (น้ำแข็ง / พื้นเปียก) — Board.isIce บนแผนที่ปัจจุบัน
  isSlick(x, y) { return Board.isIce(action.boardMap(), x, y); },
  // ระบำเขม่า (server/soot.js — เคท): ม่านแดง 8×8 · ขัง · มองไม่เห็นข้ามม่าน · ดาเมจต้นเทิร์น
  soot: { inStormOf: Soot.ownStorm, ownStormOf: Soot.ownStormOf, stormOf: Soot.stormOf, trapOf: Soot.trapOf, cast: Soot.cast, strikeInside: Soot.strikeInside, storms: Soot.storms },
  joinOrder: action.joinOrder, // ฟื้นคืนชีพกลางตาเดินแล้วได้เดินเทิร์นนี้ (ยูนะ)
  corpseKept: Duo.corpseKept,   // ร่างนี้ยังอยู่บนกระดานไหม (ระบบคู่ / ศพค้าง — ฮุค keepsCorpses)
  // ขี่ผู้เล่นอื่น (server/ride.js): ขี่อยู่ไหม / ตัวที่ถูกขี่ / คนที่ขี่ / ช่องจุดกลาง (ขี่ = ช่องของตัวที่ถูกขี่)
  ride: { riding: Ride.riding, mountOf: Ride.mountOf, riderOf: Ride.riderOf, centerOf: Ride.centerOf, fall: Ride.fall },
  nearFreeTile: action.nearFreeTile, // ช่องว่างใกล้ pos ที่สุด (วงข้าวหลามตัดออกไป)
  boardBlocked: action.boardBlocked, // ช่องที่ยืน/ผ่านไม่ได้นอกจากสิ่งกีดขวาง (ร้านค้า/ร่าง · selfId = ม่านแดงที่ขัง)
  hopTiles: action.hopTiles,         // ร่างที่เดินข้ามได้ (Board.reachable opts.hop)
  // ชั้นมิติ (server/dimension.js — วาเลนไทน์): p.dim · ชั้นเดียวกันไหม · เดินทะลุ · เข้า/ออก (ออก = ช่องว่างใกล้สุดบนกระดานหลัก)
  dim: { layerOf: Dim.layerOf, same: Dim.same, ghost: Dim.ghost, enter: Dim.enter, leave: Dim.leave, membersOf: Dim.membersOf },
  // ยูนิตที่ถูกเรียก (server/summon.js — วาเลนไทน์): เรียก / เอาออกเงียบๆ / ของเจ้าของ / ตัวที่คุมได้
  summon: { spawn: Summon.spawn, remove: Summon.remove, ofOwner: Summon.ofOwner, controlledOf: Summon.controlledOf, CONTROL_SECONDS: Summon.CONTROL_SECONDS },
  get dotTick() { return !!match.dotTick; }, // ดาเมจต่อเทิร์น (DoT) ของสถานะต้นเทิร์นกำลังลง
  get cmdSeq() { return match.cmdSeq || 0; }, // เลขคำสั่งของผู้เล่น (TimeStop.guard) — แยก "การโจมตี 1 ครั้ง"
  breakObstacles: action.breakObstacles, // พังสิ่งกีดขวางชุดนี้ ["x,y"…] → คืนที่พังจริง [{ x, y, kind }] (ที่พังไม่ได้ข้าม)
  addChasm: action.addChasm, // ทำให้ช่องพัง ["x,y"…] (เรียวกิ — terrain "chasm" จนเปลี่ยนภูมิภาค) → คีย์ที่เพิ่งพัง
  stuck: action.stuck,                   // ติดสตั้น/หลับไหล (ขยับไม่ได้)
  attackBlocked: combat.attackBlocked,   // เป้ากันการโจมตีทั้งก้อน (ฮุค blocksAttack) → { name, img } | null
  tileFree: action.tileFree,             // ช่องนี้ยืนได้ไหม (ไม่ใช่สิ่งกีดขวาง/ร้านค้า/ไม่มีใคร)
  chargeTiles: action.chargeTiles,       // ช่องตามแนวพุ่งตรง (โซระ: Mouse Separade)
  areaTiles: action.areaTiles,           // ช่องที่สกิลพื้นที่คลุม (aoe / line — ตัวใหญ่ออกจากกลางด้านหน้า)
  // การพุ่งบนกระดาน — client เล่นแอนิเมชันตาม seq ใหม่ { id, path, wheel?, swap?: { id, from, to }, boom? }
  setDash(d) { match.dash = d ? { seq: ++match.dashSeq, ...d } : null; },
  movOf: action.movOf,
  setActionClock: (secs) => timers.startPhaseTimer(secs, action.actionTimeUp), // ตั้งเวลาตาเดินใหม่ทันที (อินุอิ: Start Up รอบที่ไม่มีคลิป)
  freshMove: action.freshMove,           // เริ่มนับเดินใหม่เต็มระยะจากช่องที่ยืน (อินุอิ: Start Up)
  rebaseMove: action.rebaseMove,         // ตาเดินเริ่มใหม่จากช่องที่ยืนด้วยระยะที่เหลือ (บานาจ: พุ่งหลังเดิน)
  tauntOf: action.tauntOf,               // ถูกล่อเป้าอยู่ไหม → Set ของตัวล่อ | null (โล่ผู้พิทักษ์ของบานาจ)
  baseMovOf: action.baseMovOf,
  rangeOf: action.rangeOf,
  beginOrder: action.beginOrder,
  canAct: action.canAct,
  moveTo: action.moveTo,
  undoMove: action.undoMove,
  attackTarget: action.attackTarget,
  waitAction: action.waitAction,
  finishActor: action.finishActor,
  hasActed: action.hasActed,
  skillStrike: attack.skillStrike,
  skillDodge: attack.skillDodge, // ทอยหลบสกิลดาเมจตายตัวที่หลบได้ (หลบหลีก + พุ่มดอกไม้สูง/ป่าทึบ · แม่นยำเจาะ) → true = หลบพ้น
  // เทสต์: ให้ผู้เล่นคนนี้อยู่ในตาเดินของตัวเองทันที (ข้ามช่วงจั่วไพ่/ลำดับเดิน) — ไม่ตั้งตัวจับเวลา
  setActor(id) {
    const p = match.players[id];
    match.gameState = "ACTION";
    match.actorId = id;
    match.action = { from: p && p.pos ? { ...p.pos } : null, moved: false, locked: false, path: null };
    // เวลาตาเดินที่เหลือ (ฉากคลิประหว่างตากลับมาด้วยเวลานี้ — cutscene.pausePlayingForCutscene) · เดิมได้จากตัวจับเวลาช่วงจั่ว 60 วิที่ค้างอยู่
    match.timeLeft = ACTION_TIME;
  },
  get court() { return require("./court"); }, // ศาล/บันทึกเหตุการณ์/รอเดี๋ยว!!! ของนารุโฮโดะ (server/court.js)
  get lastAttack() { return match.lastAttack; },
  setLastAttack(v) { match.lastAttack = v; },
  attackableTargets: attack.attackableTargets,
  pushCutsceneRaw(entry) { match.cutsceneQueue.push(entry); },
  log(msg) { match.lastLog.push(msg); },
  get lastLogLength() { return match.lastLog.length; },
  // ลำดับคำสั่งของผู้เล่น (TimeStop.guard) — ผลที่ลงทีหลังในฉากของคำสั่งเดียวกันได้เลขเดิม (เฟิร์น: แยก "การโจมตีครั้งเดียวกัน")
  get commandSeq() { return match.commandSeq || 0; },
  // การมองเห็น (server/visibility.js): ผู้ชม viewer มองไม่เห็น target ไหม (ระบบคู่มองร่วมกัน) · hiddenFromUnit = ตัวที่ลงมือเล็ง/ตี
  hiddenFrom(viewer, target) { return Visibility.hiddenFrom(viewer, target); },
  hiddenFromUnit(viewer, target) { return Visibility.hiddenFromUnit(viewer, target); },
  // เอฟเฟกต์บนกระดานที่ทุกคนเห็น (เช่น beamFx ลำแสง Beam Magnum) — client วาดเองตาม event
  // ระหว่างคิดผลตีปกติ (attack.boardAttack ตั้ง match.fxHold) = พักไว้ปล่อยตอนฉากตีเริ่ม (หลังคลิปก่อนฉาก — กฎผู้ใช้: ไม่มีเสียงซ้อนวีดีโอ)
  //  ยังคิดผลอยู่ (ก่อนส่งการ์ดฉากตี) = เข้า card.hitFx เล่นตรงจังหวะปะทะ (ปฏิกิริยาธาตุ/ตกรอบ เห็นตอนกระสุน/ดาบโดน — ไม่ไปเล่นใต้คลิป)
  boardFx(event, payload) {
    if (match.fxHold) { if (match.hitFxHold) match.hitFxHold.push({ event, payload }); else match.fxHold.push(["fx", event, payload]); return; }
    view.emitBoardFx(event, payload);
  }, // ม่านแดง: ตัดเหตุการณ์ที่ผู้ชมมองไม่เห็น (view.emitBoardFx)
  // เอฟเฟกต์ที่เกิดระหว่างลงผลตีปกติ: ผลลงก่อนฉากตี (และก่อนคลิปก่อนฉากตี) → รอเล่นตรงจังหวะปะทะ (card.hitFx — BoardStage) · นอกฉากตี = ส่งทันที
  boardFxAtHit(event, payload) {
    if (match.hitFxHold) match.hitFxHold.push({ event, payload });
    else engine.boardFx(event, payload);
  },
  boardFxTo(ids, event, payload) { for (const id of ids || []) io.to(id).emit(event, payload); }, // เฉพาะผู้ชมบางคน (ดิเอโก้: วางตาข่ายล่องหน — เจ้าของเห็น)
  // หยุดเวลา (server/timeStop.js): ตาเดินพิเศษ / ค้างการตาย+ค่าที่ผู้ชมเห็น / เวลาเดินต่อ
  timeStop: {
    queueExtra: TimeStop.queueExtra, extraKind: TimeStop.extraKind,
    interrupt: TimeStop.interrupt, denyPress: TimeStop.denyPress, freeze: TimeStop.freeze, unfreeze: TimeStop.unfreeze, frozen: TimeStop.frozen,
  },
  // Clock Up (server/clockUp.js — ไรเดอร์ ZECT / Faiz Start Up): ช่วงที่หลายคนขยับพร้อมกัน
  clockUp: {
    active: ClockUp.active, owns: ClockUp.owns, memberOf: ClockUp.memberOf, activeMember: ClockUp.activeMember,
    start: ClockUp.start, canEnter: ClockUp.canEnter, enter: ClockUp.enter, claim: ClockUp.claim, countHit: ClockUp.countHit,
    mash: ClockUp.mash, tick: ClockUp.tick,
  },
  // การ์ดสกิลเด้งบนกระดาน (ไม่หยุดเกม) — payload.sound = คีย์ใน client/src/audio.js ให้เล่นพร้อมการ์ด
  skillFlash(payload) { io.emit("skillFlash", payload); },
  // เสียงสั้นๆ ที่ทุกคนได้ยิน (ไม่มีป้าย) — onlyFor (ไม่บังคับ): array ของ playerId ที่ได้ยิน
  //  extra (ไม่บังคับ): ฟิลด์เพิ่มใน payload — { voice: playerId } = เสียงพากย์ (server/voice.js — client ตัดเสียงพากย์เก่าของคนนั้น)
  sfx(sound, onlyFor, extra) {
    if (!sound) return;
    if (match.fxHold) { // พักระหว่างคิดผลตีปกติ (ดู boardFx) — เสียงที่ทุกคนได้ยิน = เล่นตรงจังหวะปะทะ (client hitFx.sfx)
      if (match.hitFxHold && !Array.isArray(onlyFor)) match.hitFxHold.push({ event: "sfx", payload: extra ? { ...extra, sound } : { sound } });
      else match.fxHold.push(["sfx", sound, onlyFor, extra]);
      return;
    }
    const payload = extra ? { ...extra, sound } : { sound };
    if (Array.isArray(onlyFor)) { for (const id of onlyFor) io.to(id).emit("sfx", payload); return; }
    io.emit("sfx", payload);
  },
  // ผู้ลงมือของดาเมจก้อนนี้ติด "แม่นยำ" ไหม — ด่านหลบดาเมจจากสกิลของตัวละครใช้เช็ค
  sourceAccurate() { return !!match.effectSourceId && accurateActive(match.players[match.effectSourceId]); },
  accurateActive,
  journeyDotBonus() { return Journey.dotBonus(engine); },
  // อัตราคริเพิ่ม (%) ของผู้โจมตีจากสนาม (อาณาจักรน้ำแข็ง กลางวัน) — อ่านใน _universal_status.js
  critBonusFor(p) { return Journey.critBonus(engine) + combat.auraCritOf(p); }, // + ฮุค broadcast auraCrit (คุเรไน: ดนตรีในหัวใจ)
  journeyGiftItem: shop.journeyGiftItem,
  refreshShopForJourney: shop.refreshShopForJourney,
  restockShops: shop.restockAll, // รีสต็อกทุกร้านที่ตั้งอยู่ (กิลกาเมช ราชาที่แท้จริง: ทุก 2 เทิร์น) → มีร้านไหม // เทสต์: จำลองการขึ้นเทิร์นใหม่ของร้านค้า
  colorOf(p) { return lobby.colorOf(p); },
  nextTransformCounter() { return ++match.transformCounter; },
  startMatch: lobby.startMatch,
  endTurn: endTurnPhase.endTurn,
  // ท่าไม้ตาย Echo "ก่อกำเนิดใหม่": พักเกมเล่นฉาก (journeyScene mode "rebirth") → impact() → เปลี่ยนภูมิภาค + นับเวลาใหม่ → จบตา
  //  ใช้ได้เฉพาะใน applyInstantSkill (useSkill เห็นเฟส CUTSCENE แล้วแค่บรอดแคสต์) — phases/endTurn.js
  journeyRebirth: endTurnPhase.journeyRebirth,
  // ยูกิ มาโคโตะ — ระเบิดจบเกม: ผู้ชนะที่ระบุ (gameOver ข้ามกติกาทีม/คนสุดท้าย) · ฉากระเบิดของ client (state.yukiBoom)
  //  · พักจบเทิร์น (CUTSCENE ไม่มีคลิป) ให้ฉากเล่นจบก่อนสรุปผล — phases/endTurn.js
  declareWinner(p) { match.forcedWinnerId = p ? p.id : null; },
  setYukiBoom(b) { match.yukiBoom = b ? { seq: ++match.yukiBoomSeq, ...b } : null; },
  // มหาเทพอรชุน — ฉาก Mahapralaya ของ client (state.arjunaUlt) · keep = อัปเดตตัวเลขในฉากเดิม
  setArjunaUlt(u, keep) {
    // + ป้ายโปรไฟล์เจ้าหญิง Echo เมื่อคนกดคือ Echo ที่สวมร่างอรชุน (characters/echo.js recallOf)
    const recall = u ? require("../characters/index").echo.recallOf(match.players[u.by]) : null;
    match.arjunaUlt = u ? { seq: keep ? match.arjunaUltSeq : ++match.arjunaUltSeq, ...u, recall } : null;
  },
  arjunaUltOn() { return !!match.arjunaUlt; },
  voice(p, event) { return require("./voice").play(p, event); }, // เสียงพากย์เหตุการณ์เฉพาะตัว (อรชุน: จุติ/ตาย/สังหาร)
  inStrike() { return (match.strikeDepth || 0) > 0; }, // อยู่ระหว่างลงผลตีปกติไหม
  //  onStart = ทำตอนเริ่มพัก (หลังคลิปที่คิวไว้ในจบเทิร์นเล่นจบ — ยูกิ: คลิปท่าไม้ตาย → ระเบิด)
  holdEndTurn(secs, onStart) {
    match.endTurnHold = Math.max(match.endTurnHold || 0, secs || 0);
    if (onStart) (match.endTurnHoldStart ||= []).push(onStart);
  },
  doAttack: attack.doAttack,
  useSkill: skills.useSkill,
  hitArea: skills.hitArea, // ผลของสกิลโจมตีพื้นที่บนช่องที่โดนจริง (ฮุค ownsAreaHit — โซระ / เกรย์: รองโกมิเนียตโดนตอนยิง)
  alivePlayers: combat.alivePlayers,
  isNightRound: dayNight.isNightRound,
  GOLD_MAX,
  goldCapOf: shop.goldCapOf,
  addGold: shop.addGold,
  // ---------- ร้านค้ามายา (เปิดไว้ให้ tests/shop.test.js เรียกตรงๆ) ----------
  shopItemName: shop.shopItemName,
  grantInventoryItem: shop.grantInventoryItem,
  chargeBatteries: shop.chargeBatteries,
  cleansableOf: shop.cleansableOf,
  shopCatalog: shop.shopCatalog,
  openShop: shop.openShop,
  buyShopItem: shop.buyShopItem,
  useInventoryItem: shop.useInventoryItem,
  useDrawItem: shop.useDrawItem,
  hit: draw.hit,
  lock: draw.lock, // เปิดไพ่ (เทสต์ใช้ตรวจผลไพ่ครบชุดตอนเปิดไพ่)
  // ร้านค้าบนแผนที่ (server/shop.js — หลายร้าน 2×2): match.shops
  get shops() { return match.shops || []; },
  // ทางเข้ากันได้ของร้านเดียวแบบเดิม (เทสต์เก่า) — ดู match.js
  get shopPos() { return match.shopPos; },
  setShopPos(v) { match.shopPos = v; },
  get shopItems() { return match.shopItems; },
  setShopItems(v) { match.shopItems = v; },
  setShops(v) { match.shops = v; },
  shopAt: shop.shopAt,
  shopById: shop.shopById,
  openShopAt: shop.openShopAt,
  relocateShop: shop.relocateShop,
  tickMerchant: shop.tickMerchant,
  publicShops: shop.publicShops,
  // ร้านถูกพัง (ท่าไม้ตายเรียวกิ/อรชุน — GRID_PLAN §7.17): ร้านที่ครอบช่องใน keys หายไปจนถึงรอบปรากฏถัดไป · คืนร้านที่พัง
  razeShopsIn: shop.razeShopsIn,
  maybeMoveShop: shop.maybeMoveShop,
  shopTurnsLeft: shop.shopTurnsLeft,
  bagFull: shop.bagFull,
  dropItem: shop.dropItem,
  giveItem: shop.giveItem,
  swapItem: shop.swapItem,
  NETRAMANA_KILL_CHANCE,
  netramanaActive,
  statusAmtOf,
  calculateScore: cardDeck.calculateScore,
  scoreCap: cardDeck.scoreCap,
  applyBuff: rawApplyBuff,
  applyDebuff: combat.applyDebuff,
  applyPoison: (p, turns) => (combat.statusReflected(p, (src) => applyPoison(src, turns)) ? false : applyPoison(p, turns)), // "พิษร้าย" (สถานะ Universal): ดาเมจ 1/เทิร์น + พลังโจมตี -1 (เคารพต้านสถานะผิดปกติ)
  tickPoison,
  stripLatestBuff, // ปาดบัฟล่าสุดของเป้าหมายทิ้ง 1 ตัว — ทะเบียนบัฟอยู่ที่ _universal_status.js
  applyShock: (p, turns) => (combat.statusReflected(p, (src) => applyShock(src, turns)) ? false : applyShock(p, turns)), // "ช็อต" (สถานะ Universal): จุดเดียวที่ทุกตัวละครใช้ใส่สถานะนี้ (เคารพต้านสถานะผิดปกติ)
  tickShock,       // โรลต้นเทิร์น 15% -> สตั้น (เช็ค resist ตอนโรล ไม่ใช่ตอนแปะ)
  poisonAtkPenalty, // พลังโจมตีที่หายไปจากพิษ — computeAttackBase อ่านคู่กับ "อ่อนแอ"
  applyCurse,      // "คำสาป" (สถานะ Universal): จุดเดียวที่ทุกตัวละครใช้ใส่สถานะนี้ (เคารพต้านสถานะผิดปกติ)
  tickCurseOnSkill,
  MEND_MAX_TURNS,
  applySpRegen, // "ฟื้นพลัง" (สแตค): ต้นเทิร์นแต้มสกิล +1 ทีละขั้น — ได้ใหม่ = นับใหม่
  applyMend, // "เยียวยา" (สถานะ Universal): จุดเดียวที่ทุกตัวละครใช้ใส่สถานะนี้ (เคารพเพดานเทิร์น)
  tickMend,
  blindActive,
  // พลังโจมตีปกติที่ attacker จะฟาดใส่ target ได้ (ท่อเดียวกับ doAttack)
  attackPowerAgainst: attack.estimateAttackOn,
  setTurnsNoRefresh,
  applySpellburden: (p, turns) => (combat.statusReflected(p, (src) => combat.applySpellburden(src, turns)) ? false : combat.applySpellburden(p, turns)),
  cleanseDebuffs,
  cleanseOneStep,
  cleanseLatestDebuff,
  BASIC_DEBUFF_CLEAR,
  SOFT_DEBUFF_STEP,
  noHealActive,
  invertActive,
  HBLEED_MAX,
  bleedActive,
  applyBleed: (p, n) => (combat.statusReflected(p, (src) => applyBleed(src, n)) ? 0 : applyBleed(p, n)), // สะท้อนได้ (combat.statusReflected) · "เลือดไหล" (สถานะ Universal): จุดเดียวที่ทุกตัวละครใช้ใส่สถานะนี้ (เคารพต้านสถานะ + เพดาน)
  // "ลบสกิลติดตัว" (สถานะ Universal · server/passiveSeal.js): จุดเดียวที่ใส่สถานะนี้ — ดีบัฟปกติ (ต้าน/สะท้อน/ล้างได้) · คืน true = ติด
  applyPassiveSeal: (p, turns) => combat.applyDebuff(p, require("./passiveSeal").KEY, null, turns),
  passiveSealed: (p) => require("./passiveSeal").sealed(p),
  applyBurn: (p, n) => (combat.statusReflected(p, (src) => applyBurn(src, n)) ? 0 : applyBurn(p, n)), // สะท้อนได้ · "ลุกไหม้" (สถานะ Universal): จุดเดียวที่ทุกตัวละครใช้ใส่สถานะนี้ (เคารพต้านสถานะ + เพดาน)
  EVADE_TURNS,
  applyEvade, // "หลบหลีก" (สถานะ Universal): 1 เทิร์นเสมอ · ไม่ซ้อน (ได้ซ้ำ = รีเฟรช · % ใช้ค่ามากสุด)
  // ตัวคูณการฟื้นของ "เยียวยา" บนตัวเอง (ฮุค mendMult — มิโดริยะ One for All ×2) · characters/_universal_status.tickMend
  mendMultOf: (p) => { const h = p && CHAR_HOOKS[p.characterId]; const m = h && typeof h.mendMult === "function" ? Number(h.mendMult(p)) : 1; return m > 0 ? m : 1; },
  healHp: combat.healHp,
  healArmor: combat.healArmor,
  healOverflow: combat.healOverflow,
  loseHp: combat.loseHp,
  loseArmor: combat.loseArmor,
  dealDirect: combat.dealDirect,
  dealMixed: combat.dealMixed,
  dealArmorOnly: combat.dealArmorOnly,
  damageSoft: combat.damageSoft,
  instantDeath: combat.instantDeath,
  displayImg: view.displayImg,
  resistActive,
  resolveDamageAftermath: combat.resolveDamageAftermath,
  bustedOf: cardDeck.bustedOf,
  scoreOf: cardDeck.scoreOf,
  hasKillCapability: characterRules.hasKillCapability,
  queueCutscene: cutscene.queueCutscene,
  triggerCutscene: cutscene.triggerCutscene,
  notifyTransform: cutscene.notifyTransform,
  // ให้ผลของสกิลเกิดหลังคลิปที่คิวไว้จบ (ไม่มีคลิป = เกิดทันทีหลัง hook) — ใช้ได้เฉพาะใน applyInstantSkill
  deferAfterCutscene(fn) { match.afterCutscene.push(require("./element").capture(fn)); }, // จดธาตุของการกระทำไว้ลงหลังคลิป (server/element.js)
  // พักตาเดิน seconds วิ (เฟส ATTACKING — กระดานเล่นเอฟเฟกต์ ปิดการกด) แล้วค่อยเรียก fn — ใช้ในผลของสกิล (cutscene.runSkillFlow)
  //  opts.open = รอผู้เล่นตัดสิน: engine.releaseBeat() จบจังหวะก่อนหมดเวลา (ดิโอ: Last Stand)
  skillBeat(seconds, fn, opts) { match.skillBeats.push({ seconds, fn: require("./element").capture(fn), open: !!(opts && opts.open) }); },
  // ระบบธาตุ (server/element.js · GRID_PLAN §8.7): withElement(el, fn) = ดาเมจใน fn มีธาตุ el · elementApply(t, el, src) = ให้ธาตุไม่มีดาเมจ
  withElement(el, fn) { return require("./element").withElement(el, fn); },
  elementApply(t, el, source) { return require("./element").apply(t, el, source || null); },
  auraOf(p) { return require("./element").auraOf(p); },
  releaseBeat: cutscene.releaseBeat,
  // ขอให้เล่นฉากที่คิวไว้ (คลิป/ผลหลังคลิป/จังหวะพัก) ทันทีที่คำสั่ง/ฉากตีปัจจุบันจบ — สำหรับผลที่เกิดนอก useSkill ของตัวเอง (ดิโอ: Last Stand)
  wantFlow() { match.flowWanted = true; },
  // ฉากของสกิลนี้จบแล้วส่งต่อเป็นตาพิเศษกลางตาเดิน (ดิโอ: Za warudo ทำงานทันที)
  flowHandoff(id, kind) { match.flowHandoff = { id, kind }; },
  runCutsceneQueue: cutscene.runCutsceneQueue,
  pausePlayingForCutscene: cutscene.pausePlayingForCutscene,
  startPhaseTimer: timers.startPhaseTimer,
  clearPhaseTimer: timers.clearPhaseTimer,
  get timeLeft() { return match.timeLeft; },
  setTimeLeft(v) { match.timeLeft = Math.max(1, Number(v) || 1); },
  broadcastState: view.broadcastState,
  checkAllLocked: draw.checkAllLocked,
}));
