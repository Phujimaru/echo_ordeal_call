// ปิดรอบ: ลดเทิร์นสถานะ, เหรียญ, ตัดสินจบเกม, ไปรอบถัดไป
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  gameOver,
  endTurn,
});

const lazyRequire = require("../lazyRequire")(require);
const CHAR_HOOKS = require("../../characters/index");
const { NO_TICK_STATUS, BASIC_DEBUFF_CLEAR, SOFT_DEBUFF_STEP } = require("../../characters/_universal_status");
const Journey = require("../../characters/_journey");
const { JOURNEY_ADVANCE_SECONDS, FODLAN_ADVANCE_SECONDS, TRANSITION_TIME, TEAM_IDS } = require("../constants");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const cutscene = require("../cutscene");
const dayNight = require("../dayNight");
const action = require("./action");
const draw = require("./draw");
const lobby = require("../lobby");
const shop = require("../shop");
const timers = require("../timers");
const view = require("../view");
const Ice = require("../ice");
const Duo = require("../duo");
const Soot = require("../soot");
const Summon = require("../summon");
const Fodlan = require("../fodlan");
const CharStats = require("../charStats");
const { io } = require("../app");

const EOS_MOB_CONTROL = new Set(["stun", "sleep", "rooted", "slow"]); // = server/fodlan/stage6.js MOB_CONTROL
const isDebuff = (k) => BASIC_DEBUFF_CLEAR.includes(k) || SOFT_DEBUFF_STEP.includes(k);
function endTurn() {
  timers.clearPhaseTimer();
  match.actorId = null;
  match.action = null;
  // เลือด/เกราะก่อนผลจบเทิร์น (ดาเมจภูมิภาค/ด่าน/สภาพอากาศ/ออร่า) → draw.js ใช้เป็นค่าต้นเทิร์น (ไจกะ The Locator คืนดาเมจช่วงเปลี่ยนเทิร์นทั้งหมด — ผู้ใช้ 2026-12-04)
  for (const p of Object.values(match.players)) if (p.alive) { p.preEndHp = p.hp; p.preEndArmor = p.armor; }

  const eosGrace = Fodlan.isEos() && Fodlan.active() ? {} : null; // ผลที่หมดเทิร์นนี้ แต่ตามอน Eos ยังไม่จบ (fodlan/eosMobTurn.js withGrace)
  for (const p of Object.values(match.players)) {
    for (const k of Object.keys(p.statuses || {})) {
      // สถานะที่ไม่ลดเทิร์นที่นี่ (NO_TICK_STATUS — characters/_universal_status.js):
      //  เลือดไหล/ลุกไหม้ ลดเองตอนต้นเทิร์นหลังสร้างผล · โชคลาภ คงอยู่จนจั่วครั้งถัดไป · เสริมพลัง คงอยู่จนได้โจมตี
      if (NO_TICK_STATUS.has(k)) continue;
      // หลับไหล: เทิร์นที่เพิ่งโดนกล่อม ยังไม่เริ่มนับ (เริ่มหลับจริงเทิร์นถัดไป)
      if (k === "sleep" && p.sleepFresh) { p.sleepFresh = false; continue; }
      // มอนเตอร์สนาม Eos เดินต้นเทิร์นถัดไป (ก่อนผู้เล่น) — สถานะคุมตัวลดหลังมอนได้ตาของตัวเองแทน (stage6 tickMobControl · ผู้ใช้แจ้ง 2026-11-11 "สตั้นมอนแค่ 1 เทิร์น ไม่มีประโยชน์")
      if (p.summon && p.summon.kind === "eosMob" && EOS_MOB_CONTROL.has(k)) continue;
      p.statuses[k]--;
      if (p.statuses[k] <= 0) {
        // ผู้เล่น = เฉพาะผลดี · มอน = ดีบัฟทั้งหมด
        if (eosGrace && (p.summon && p.summon.kind === "eosMob" ? isDebuff(k) : !isDebuff(k))) (eosGrace[p.id] ||= {})[k] = p.statusAmt ? p.statusAmt[k] : undefined;
        delete p.statuses[k];
        if (p.statusAmt) delete p.statusAmt[k]; // ล้างจำนวน (amount) ของสถานะพื้นฐานที่หมดอายุ (patch 2.0.8)
      }
    }
    for (const k of Object.keys(p.seen || {})) {
      if (!(p.statuses[k] > 0)) delete p.seen[k];
    }
    // เลือดชั่วคราว: หายเองเมื่อครบ 2 เทิร์น
    if ((p.tempHp || 0) > 0) {
      p.tempHpTurns--;
      if (p.tempHpTurns <= 0) { p.tempHp = 0; p.tempHpTurns = 0; }
    }
    p.armor = Math.min(p.armor, combat.maxArmorOf(p)); // กันเกราะเกินเพดาน
  }

  match.eosGrace = eosGrace;

  // จบเทิร์นรอบนั้น +1 — ช่วงกลางวันได้แต้มสกิลเพิ่มอีก +1 (ระบบกลางวัน/กลางคืน)
  //  การเดินทาง: โบนัสนี้มาจากภูมิภาคแทน (1 กลางวัน = จบเทิร์นเลขคู่ · 7 = ทุกเทิร์น) — Journey.skillBonus
  const dayBonus = Journey.skillBonus(engine, dayNight.morningBonusActive(match.roundNumber)); // patch 2.1.7: แจกเฉพาะเช้าที่ 2, 4, 6, ...
  //  ระบบคู่: แต้มใช้ร่วมกัน — ฟื้นครั้งเดียวต่อฝ่ายตามฮุค skillRegen (เคท & เอมิลิโกะ: 2)
  for (const p of Duo.cardHolders()) {
    const hook = CHAR_HOOKS[p.characterId];
    const regen = hook && hook.skillRegen ? hook.skillRegen(p) : 1;
    combat.addSkill(Duo.cardUnit(p), regen + dayBonus);
  }
  if (dayBonus) match.lastLog.push(Journey.active(engine)
    ? `🗺️ ${Journey.nameOf(Journey.areaNow(engine))} — ทุกคนได้แต้มสกิลเพิ่ม +${dayBonus}`
    : "☀️ จบเทิร์นช่วงกลางวัน — ทุกคนได้แต้มสกิลเพิ่ม +1");
  // เหรียญประจำเทิร์นย้ายไปจ่ายตามลำดับเดินตอนจัดลำดับ (phases/action.js beginOrder — ผู้ใช้ 2026-12-07: แรก 3 · ปกติ 2 · สุดท้าย/ไพ่แตก 1)
  //  เหลือแค่ผลภูมิภาค (Journey.goldBonus) ตอนจบเทิร์น · ระบบคู่: เหรียญร่วมกัน = ครั้งเดียวต่อฝ่าย
  const regionGold = Journey.goldBonus(engine);
  if (regionGold > 0) for (const p of Duo.cardHolders()) shop.addGold(p, regionGold);
  lazyRequire("../charms").onEndTurn(); // เครื่องรางโชคลาภ (เหรียญ +1) · เยียวยา (เลือดไม่ถึงครึ่ง ฟื้น 1)
  shop.chargeBatteries(); // วงจรพลังงาน: ถังในกระเป๋าชาร์จแต้มสกิล +1 (เพดาน 5)
  lazyRequire("../deck").onEndTurn(); // ระบบการ์ดใหม่: ชุดเหลือง (แต้มสกิล +1) / แดง / โบนัส 21 นับเวลาลง · ครบเวลา = การ์ดในชุดลงกองทิ้ง

  // การเดินทาง: ผลจบเทิร์นของภูมิภาค (ของฟรี / เสียเหรียญ / ความเสียหายจากสนาม / สตั้น / ผุพัง)
  //  อยู่หลังลูปลดเทิร์นสถานะ (สตั้น/ผุพังที่ติดตรงนี้จึงมีผลเต็มเทิร์นหน้า) และก่อนด่านกวาดคนตายด้านล่าง
  Journey.onEndTurn(engine);
  // ฮุคจบเทิร์นของทุกตัวละคร (หลังลูปลดเทิร์น — สตั้นที่ติดตรงนี้จึงเต็มเทิร์นถัดไป)
  //  โอเบรอน: สตั้นจากจุดจบของความฝัน + สกิลติดตัวหน้าไหว้หลังหลอก · โซระ: เพื่อคุณหนู (ร่างโซระครบ 3 เทิร์น ฟื้น 2)
  //  ไรโด ฮิคารุ: Strium Brace · ร่าง UltraLive/กิงกะหมดเวลา (คืนร่าง + คูลดาวน์) · เคมูล่องหน
  //  กิระ: บดขยี้ส่วนเกิน (ร่างกิระครบ 2 เทิร์น ฟื้น 2 + แต้ม 1) · ออร่าร่างราชา (ศัตรูประชิดเสียหาย 1)
  combat.broadcastHook("onEndTurn", engine);
  // น้ำแข็ง/หนามน้ำแข็ง (Ice Spike): นับเวลาที่เหลือ หมดแล้วหาย
  Ice.onEndTurn();
  // ระบำเขม่า (เคท): ม่านแดงนับเวลา หมดแล้วหาย
  Soot.onEndTurn();
  // ฉากที่ฮุคจบเทิร์นขอพัก (engine.holdEndTurn — ระเบิดของยูกิ มาโคโตะ)
  const hold = match.endTurnHold || 0;
  const holdStart = match.endTurnHoldStart || [];
  match.endTurnHold = 0;
  match.endTurnHoldStart = null;
  // Fodlan: สภาพอากาศนับเวลาลง
  Fodlan.onEndTurn();

  for (const p of Object.values(match.players)) {
    if (p.alive && p.hp <= 0) {
      combat.instantDeath(p);
      if (!p.alive) match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`);
    }
    if (!p.alive) p.pos = null; // คนตกรอบหายจากกระดาน
  }
  Summon.sweep(); // ยูนิตที่ถูกเรียก (server/summon.js) ที่ตาย/หมดเวลาแล้ว ลบระเบียน

  // เล่นฉากที่ค้างคิว (ถ้ามี) ให้จบก่อน แล้วค่อยสรุปจบเกม/ขึ้นรอบถัดไป
  cutscene.runCutsceneQueue(() => endTurnHoldThen(hold, holdStart, () => {
    if (gameOver()) return;
    // การเดินทาง: ข้ามเข้าภูมิภาคใหม่ -> ฉากแผนที่ก่อนแจกไพ่เทิร์นแรกของภูมิภาค
    if (maybeJourneyAdvance()) return;
    // Fodlan: ครบ 6 เทิร์นของด่าน → สุ่มด่านถัดไป → ฉากเปลี่ยนแผนที่ก่อนแจกไพ่ (server/fodlan.js)
    if (Fodlan.maybeAdvance(fodlanAdvanceTimer)) return;
    match.gameState = "TRANSITION";
    timers.startPhaseTimer(TRANSITION_TIME, draw.dealRound);
    view.broadcastState();
  }));
}
// ฉากตอนจบเทิร์น (engine.holdEndTurn) → พักเฟส CUTSCENE (ไม่มีคลิป) ให้ฉากของ client เล่นจบก่อน แล้วค่อยสรุปจบเกม/ขึ้นเทิร์นถัดไป
//  onStart = งานตอนเริ่มพัก (ยูกิ: ทุกคนตาย + ฉากระเบิด หลังคลิปท่าไม้ตาย)
function endTurnHoldThen(secs, onStart, next) {
  for (const fn of onStart) combat.runHook({ id: "endTurnHold", fn }, "fn");
  if (!(secs > 0)) { next(); return; }
  match.cutsceneInfo = null;
  match.gameState = "CUTSCENE";
  timers.startPhaseTimer(secs, next);
  view.broadcastState();
}

// เหลือทีมเดียว (duo/trio) หรือเหลือคนสุดท้าย (อิสระ) = จบเกม
function gameOver() {
  // สนาม Eos (GRID_PLAN §8.6): ชนะด้วยแต้มยึดเสาเท่านั้น (ตายแล้วฟื้น — ไม่ใช้กติกาคนสุดท้ายที่รอด)
  //  PVE (ผู้ใช้สั่ง 2026-11-10): แต้มรวมครบ = ผู้เล่นทุกคนชนะ · ผู้เล่นล้มหมดพร้อมกัน = แพ้ทุกคน
  if (Fodlan.isEos() && Fodlan.active() && !match.forcedWinnerId) {
    const res = Fodlan.eosOutcome();
    if (!res) return false;
    match.eosResult = res;
    match.winningTeamId = res === "win" ? TEAM_IDS[0] : null;
    match.lastLog.push(res === "win" ? "🏆 ปกป้อง Eos สำเร็จ — ผู้เล่นทุกคนชนะ!" : "🌑 ผู้เล่นล้มหมด — Eos ถูกความมืดกลืนกิน");
    recordCharStats(() => (res === "win" ? "win" : "loss"));
    timers.clearPhaseTimer();
    match.gameState = "GAMEOVER";
    match.timeLeft = 0;
    view.broadcastState();
    return true;
  }
  // ผู้ชนะที่ถูกกำหนด (ระเบิดของยูกิ มาโคโตะ — engine.declareWinner): ชนะคนเดียวทุกโหมด (ทีมได้ winningTeamId)
  const champ = match.forcedWinnerId && match.players[match.forcedWinnerId];
  if (champ) {
    match.winningTeamId = lobby.teamModeActive() ? champ.teamId || null : null;
    match.lastLog.push(`🏆 ${Duo.ownerOf(champ).name} คือผู้ชนะ!`);
    const champOwner = Duo.ownerOf(champ);
    recordCharStats((p) => (p === champOwner || (match.winningTeamId && p.teamId === match.winningTeamId) ? "win" : "loss"));
    timers.clearPhaseTimer();
    match.gameState = "GAMEOVER";
    match.timeLeft = 0;
    view.broadcastState();
    return true;
  }
  const stillAlive = combat.alivePlayers().filter((p) => !p.summon); // ยูนิตที่ถูกเรียก (server/summon.js) ไม่นับเป็นผู้รอด
  const total = Duo.sideCount(Object.values(match.players)) + (match.kickedSides || 0); // ระบบคู่: นับต่อฝ่าย (สองตัวของผู้เล่นคนเดียวกัน = 1) · + คนที่ถูกไล่ออก (socket.js kickPlayer)
  const sidesLeft = Duo.sideCount(stillAlive);
  const teamWin = lobby.remainingTeamWinInfo(stillAlive, total);
  if (teamWin.over) {
    match.winningTeamId = teamWin.teamId;
    if (match.winningTeamId) {
      const winners = [...new Set(stillAlive.filter((p) => p.teamId === match.winningTeamId).map((p) => Duo.ownerOf(p).name))].join(" & ");
      match.lastLog.push(`🏆 Team ${match.winningTeamId} (${winners}) ชนะ!`);
    } else {
      match.lastLog.push("ไม่มีทีมที่รอด — เสมอ");
    }
    recordCharStats((p) => (!match.winningTeamId ? "draw" : p.teamId === match.winningTeamId ? "win" : "loss"));
  } else if (!lobby.teamModeActive() && total >= 2 && sidesLeft <= 1) {
    match.winningTeamId = null;
    if (sidesLeft === 1) match.lastLog.push(`🏆 ${Duo.ownerOf(stillAlive[0]).name} คือผู้ชนะคนสุดท้าย!`);
    else match.lastLog.push("ไม่มีผู้รอด — เสมอ");
    const last = sidesLeft === 1 ? Duo.ownerOf(stillAlive[0]) : null;
    recordCharStats((p) => (!last ? "draw" : p === last ? "win" : "loss"));
  } else {
    return false;
  }
  timers.clearPhaseTimer();
  match.gameState = "GAMEOVER";
  match.timeLeft = 0;
  view.broadcastState();
  return true;
}

// สถิติตัวละครที่เครื่อง host (server/charStats.js): ครั้งเดียวต่อแมตช์ · resultOf(เจ้าของฝ่าย) → "win" | "loss" | "draw"
//  ผู้เล่นจริง = ไม่ใช่ยูนิตที่ถูกเรียก (บอส/ร่างแยก) และไม่ใช่ตัวที่สองของระบบคู่ · คนเดียว (ทดสอบ) ไม่นับ
function recordCharStats(resultOf) {
  if (match.statsRecorded) return;
  match.statsRecorded = true;
  const sides = Object.values(match.players).filter((p) => !p.summon && !p.duoOf);
  if (sides.length < 2) return;
  // เจ้าหญิง Echo ที่สวมร่างจากไดอารี่อยู่ตอนจบเกม = นับเป็น Echo (baseId)
  const entries = sides.map((p) => ({ characterId: CHAR_HOOKS.echo.baseId(p), result: resultOf(p), name: p.name, teamId: p.teamId || null }));
  const meta = { mode: match.gameMode, world: match.world || "earth", rounds: match.roundNumber || 0 };
  if (CharStats.recordMatch(entries, meta)) io.emit("charStats", CharStats.snapshot());
}

// การเดินทาง: เทิร์นหน้าเป็นภูมิภาคใหม่ (สุ่ม) -> พักเฟส CUTSCENE (ไม่มีคลิป) ให้ client เล่นฉากสุ่ม + เดินทางบนลูกโลก
function maybeJourneyAdvance() {
  if (!Journey.active(engine) || !Journey.legEnds(match.roundNumber, match.legStart)) return false;
  const from = Journey.areaNow(engine);
  const to = Journey.pickNextArea(from);
  const route = [...match.journeyRoute]; // เส้นทางที่ผ่านมา (ถึงต้นทาง) — ฉากวาดค้างไว้บนโลก
  match.journeyArea = to;
  match.journeyRoute.push(to);
  match.journeyScene = { seq: ++match.journeySceneSeq, active: true, mode: "advance", area: to, fromArea: from, route };
  match.lastLog.push(`🗺️ ออกเดินทางต่อ — มุ่งหน้าสู่${Journey.nameOf(to)}`);
  Fodlan.leaveRegion(); // ออกจากด่าน Fodlan/Nautilus (ฮุค leave ของด่าน · สภาพอากาศจบ)
  action.placeOnBoard(to); // แผนที่ใหม่ → ทุกคนกลับไปยืนจุดเกิด (GRID_PLAN §3)
  Fodlan.enterRegion(to); // ภูมิภาคที่เป็นด่าน Fodlan/Nautilus: เปิดกติกาของด่าน (ผู้ใช้ 2026-12-06 — รวมด่านเข้า Origin)
  match.cutsceneInfo = null;
  match.gameState = "CUTSCENE";
  timers.startPhaseTimer(JOURNEY_ADVANCE_SECONDS, () => { match.journeyScene.active = false; draw.dealRound(); });
  view.broadcastState();
  return true;
}

// Fodlan: พักเฟส CUTSCENE (ไม่มีคลิป) ให้ client เล่นฉากเปลี่ยนแผนที่ แล้วแจกไพ่เทิร์นแรกของด่านใหม่
function fodlanAdvanceTimer() {
  match.cutsceneInfo = null;
  match.gameState = "CUTSCENE";
  timers.startPhaseTimer(FODLAN_ADVANCE_SECONDS, () => { match.journeyScene.active = false; draw.dealRound(); });
  view.broadcastState();
}

