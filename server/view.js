// สร้างสถานะที่ส่งให้ผู้เล่นแต่ละคน + broadcast
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  displayImg, buildStateFor, broadcastState, broadcastPositions, takenUniqueChars, emitBoardFx, emitVisible,
  spectatorState, spectatorCount, endSpectators,
});
// ---------- ผู้ชม (ผู้ใช้สั่ง 2026-11-09): socket ในห้อง "spectators" — ไม่มีระเบียนผู้เล่น ได้ state มุมมองคนนอก (ไม่เห็นไพ่ใคร) ----------
const SPECTATOR_ID = "__spectator__";
function spectatorCount() { const r = io.sockets.adapter.rooms.get("spectators"); return r ? r.size : 0; }
function spectatorState() { return { ...buildStateFor(SPECTATOR_ID), youId: null, controlId: null, spectator: true }; }
// กลับห้องรอ: ผู้ชมทุกคนออกจากโหมดผู้ชม (เข้าร่วมรอบใหม่ได้)
function endSpectators() {
  io.to("spectators").emit("spectateEnd");
  io.in("spectators").socketsLeave("spectators");
}

const { CHAR_BY_ID } = require("../characters");
const CHAR_HOOKS = require("../characters/index");
const { blindActive } = require("../characters/_universal_status");
const Journey = require("../characters/_journey");
const { io } = require("./app");
const { BAG_SLOTS, MAX_PLAYERS, TRANSFORMS } = require("./constants");
const match = require("./match");
const { engine } = require("./engine");
const combat = require("./combat");
const dayNight = require("./dayNight");
const cardDeck = require("./deck");
const action = require("./phases/action");
const attackPhase = require("./phases/attack");
const lobby = require("./lobby");
const shop = require("./shop");
const Visibility = require("./visibility");
const Ice = require("./ice");
const Duo = require("./duo");
const Soot = require("./soot");
const skills = require("./skills");
const Ride = require("./ride");
const TimeStop = require("./timeStop");
const ClockUp = require("./clockUp");
const Colony = require("./colony");
const Moon = require("./moonCell");
const Fodlan = require("./fodlan");
const Dim = require("./dimension");

// รูปที่แสดงบนสนาม: ร่างของตัวละคร (hook displayImg) > ภาพประจำตัว
// โซ่ Soul Chain (server/soulChain.js): ช่องสกิลที่เป็นสกิลเคลื่อนที่ = ล็อก (ทับ skillLocks ของตัวละคร)
function chainLocks(p, locks) {
  const Chain = require("./soulChain");
  const rot = require("./oberonField").rotTier(p); // เน่าเปื่อย (สนธยายามค่ำคืนของโอเบรอน): ช่องที่สุ่มได้เทิร์นนี้ = ล็อก
  if (rot) locks = { ...(locks || {}), [rot]: { ...((locks && locks[rot]) || {}), locked: true, rot: true } };
  if (!Chain.linked(p)) return locks;
  let out = locks;
  for (const tier of ["basic", "secondary", "ultimate"]) {
    if (!Chain.skillBlocked(p, tier, {})) continue;
    out = { ...(out || {}), [tier]: { ...((out && out[tier]) || {}), locked: true } };
  }
  return out;
}
function displayImg(p) {
  const morph = require("./morph").img(p); // ไก่ / นก (น้ำยาแปลงร่างของ Ophy) ทับทุกร่าง
  if (morph) return morph;
  const look = CHAR_HOOKS.echo.lookOf(p); // เจ้าหญิง Echo สวมร่าง = ภาพบนกระดานของ Echo เสมอ
  if (look) return look.boardImg;
  const hook = CHAR_HOOKS[p.characterId];
  const img = hook && hook.displayImg ? hook.displayImg(p) : null; // มุยมิ: ระหว่าง “ดาบสะบั้น” ใช้ภาพท่าไม้ตาย
  return img || p.img;
}
// เพลงสกิล: คนที่เปิดร่างล่าสุด — คืน { music, at } (at = ลำดับการเปิดร่าง ให้ client รู้ว่าเป็น "การเปิดครั้งใหม่"
//  -> เพลงต้องเริ่มใหม่จากต้น)
function activeSkillMusic() {
  // ช่วง Clock Up ที่มีไรเดอร์ ZECT: FULL FORCE ตลอดช่วง (server/clockUp.js) — เล่นต่อเนื่องเมื่อมีคนเข้าร่วม
  const clock = match.gameState !== "GAMEOVER" ? ClockUp.musicOf() : null;
  if (clock) return clock;
  // มุยมิ: เพลงประจำท่าไม้ตายเล่นค้างตลอดช่วง “ดาบสะบั้น”
  let best = null;
  for (const p of combat.alivePlayers()) {
    if (CHAR_HOOKS.muimi.towerActive(p)) {
      if (!best || (p.transformAt || 0) > best.at) best = { music: "muimi", at: p.transformAt || 0 };
    }
    // กิระ: เพลงอัฐิราชาเล่นค้างตลอด 3 เทิร์นของท่าไม้ตาย
    const kira = match.gameState !== "GAMEOVER" ? CHAR_HOOKS.kira.ultMusic(engine, p) : null; // กิระ: เพลงระหว่างอัฐิราชา · จบเกมแล้วกลับเพลงปกติ
    if (kira && (!best || kira.at > best.at)) best = kira;
  }
  // ฮุค skillMusic(engine, p) → { music, at } ของทุกโมดูล ถามกับทุกคนที่ยังอยู่ (ยูนะ: เพลงที่เปิด / ไอดอล / Longing ของคนที่ได้คำอวยพร)
  if (match.gameState !== "GAMEOVER") {
    for (const p of combat.alivePlayers()) {
      for (const mod of CHAR_HOOKS.MODULES) {
        if (typeof mod.skillMusic !== "function") continue;
        const r = combat.runHook(mod, "skillMusic", engine, p);
        if (r && r.music && (!best || (r.at || 0) > best.at)) best = { music: r.music, at: r.at || 0 };
      }
    }
  }
  // ระบำเขม่า (เคท): เพลง intro → loop ตลอดที่ม่านแดงยังอยู่ (client เล่น intro ครั้งเดียวต่อ seq แล้ววน loop)
  for (const s of Soot.storms()) {
    if (!best || (s.seq || 0) > best.at) best = { music: "kate_storm", at: s.seq || 0 };
  }
  return best;
}

// แผนที่ที่ client วาด (ค่าคงที่ต่อภูมิภาค — ส่งไปทั้งก้อนเพราะไม่ใหญ่: สิ่งกีดขวาง ~20 ช่อง + ช่องพิเศษ)
//  special = { "x,y": ชนิด } · flow = { "x,y": ทิศกระแสน้ำวน } · healKind = ชื่อจุดฟื้นฟูใน Board.TERRAIN_INFO
function boardPublic() {
  if (!match.board) return null;
  const m = action.boardMap();
  return {
    area: match.board.area, cols: m.cols, rows: m.rows, terrain: m.terrain, heal: [...m.heal],
    special: m.special || {}, flow: m.flow || {}, healKind: m.healKind || "heal",
    ...Ice.publicInfo(), // ธารน้ำแข็ง / หนามน้ำแข็ง / คุกน้ำแข็งที่รอช่วงที่ 2 (Ice Spike) / พื้นเปียก (เอมิลิโกะ)
    storms: Soot.publicInfo(), // ม่านแดง (ระบำเขม่า — เคท)
    elemFields: require("./element").fieldsPub(), // หมอกพิษ / หลุมดำ (ปฏิกิริยาธาตุของ Master — server/element.js)
    spawns: m.spawns, shopSpots: m.shopSpots,
    ...(match.world === "roadtrip" && match.roadtrip ? { rtRegion: match.roadtrip.region.id, rtNight: !!match.roadtrip.night } : {}), // Road Trip: ภูมิภาค/กลางคืน (client เปลี่ยนชุดสีพื้นเมื่อเปลี่ยน)
    // Colony (GRID_PLAN §8.3): กระดานต่อวงรอบ · กำแพงกั้นปล้อง + ประตู · แถวแรกที่ยังไม่ปิดผนึก · แถบกระจก
    ...(m.wrap ? { wrap: true, walls: m.walls, doors: m.doors, minRow: m.minRow | 0, glass: m.glass, section: m.section } : {}),
    ...boardExtras(), // ชั้นบนพื้นของตัวละคร (ฮุค boardPublic — ดิเอโก้: น้ำมัน/กองไฟ/ขี้เถ้า → diego)
  };
}
// ฮุค broadcast boardPublic(engine) → { คีย์: ข้อมูล } ที่ทุกคนเห็นบนกระดาน (ของในพื้นที่ที่ไม่ใช่ของผู้เล่นคนใดคนหนึ่ง)
function boardExtras() {
  const out = {};
  for (const mod of CHAR_HOOKS.MODULES) {
    if (typeof mod.boardPublic !== "function") continue;
    Object.assign(out, combat.runHook(mod, "boardPublic", engine) || {});
  }
  return out;
}

// คาดการณ์ผลการตีปกติของคนที่กำลังเดิน (หน้าต่างคาดการณ์แบบ Fire Emblem — GRID_PLAN §6)
//  { [targetId]: { dmg: เราตีเขา, back: เขาสวนเรา, hit, crit, backHit, backCrit } } — พลังโจมตีก่อนหักเกราะ/หลบ
//  + โอกาสโดน/คริติคอล (%) ทั้งสองฝั่ง (ไม่สุ่ม ไม่แตะสถานะ — attackPhase.estimateHitOn/estimateCritOf)
function forecastFor(viewer) {
  if (!viewer || !viewer.alive || match.gameState !== "ACTION" || match.actorId !== viewer.id) return null;
  const out = {};
  const hook = CHAR_HOOKS[viewer.characterId];
  for (const t of combat.alivePlayers()) {
    if (t.id === viewer.id || !t.pos || !Dim.same(viewer, t) || Visibility.hiddenFromUnit(viewer, t)) continue; // คนละชั้นมิติ = ไม่มีคาดการณ์
    if (combat.sameTeam(viewer, t)) {
      // ตีเพื่อนได้ (ฮุค allyHealOn — โจรุโน่): ฟื้นพลังชีวิตเท่าไร
      const heal = hook && hook.allyHealOn ? hook.allyHealOn(engine, viewer, t) : null;
      if (Number.isFinite(heal)) out[t.id] = { heal, dmg: 0, back: 0, hit: 100, crit: 0, backHit: 0, backCrit: 0 };
      continue;
    }
    out[t.id] = {
      dmg: attackPhase.estimateAttackOn(viewer, t), back: attackPhase.estimateAttackOn(t, viewer),
      // โอกาสโดน/คริติคอล (% จำนวนเต็ม 0–100) — back* = ฝั่งเป้าตีสวนกลับ (มีผลเฉพาะเป้าที่ตีสวนได้)
      hit: attackPhase.estimateHitOn(viewer, t), crit: attackPhase.estimateCritOf(viewer, t),
      backHit: attackPhase.estimateHitOn(t, viewer), backCrit: attackPhase.estimateCritOf(t, viewer),
    };
  }
  return out;
}

// ============================================================
//  ส่งสถานะ
// ============================================================
// สถานะที่ผู้เล่นคนอื่นเห็นได้ระหว่างช่วงจั่วการ์ด (patch 1.7.1): โชว์ให้ดูของกันและกันได้
//  ยกเว้นท่าไม้ตายหลังเปิดไพ่ที่เพิ่งกดรอไว้ในเทิร์นนี้ — เปิดเผยเมื่อทำงานแล้วเท่านั้น (กันสปอยล์)
function publicStatuses(p) {
  const out = {};
  for (const [k, v] of Object.entries(p.statuses || {})) {
    if (TRANSFORMS[k] && TRANSFORMS[k].afterReveal && !(p.seen && p.seen[k])) continue;
    out[k] = v;
  }
  return out;
}
// ช่วง Clock Up (server/clockUp.js): สมาชิกที่ไม่ได้ถือตาเห็นตาของตัวเอง (actorId/action/คาดการณ์/เวลา)
// Road Trip: มอนบนถนน (summon side "rtmob") — ข้อมูลการ์ดมอนตอนคลิก/ชี้ (ชนิด · พลังโจมตี · ระยะเดิน · บทบาท · หัวหน้า/บอส/ระยะบอส)
//  ทุกค่าเห็นได้บนกระดานอยู่แล้ว (ไม่มีข้อมูลซ่อน — แผนท่าบอสส่งผ่าน roadtrip.combat.warn ตามเดิม)
function rtMobView(p) {
  const s = p.summon;
  if (!s || s.side !== "rtmob") return {};
  return {
    side: "rtmob", mobType: s.mobType || null,
    rtMob: { atk: s.atk | 0, mov: s.mov == null ? null : s.mov | 0, role: s.boss ? null : s.role || "hunter", elite: !!s.elite, boss: !!s.boss, phase: s.boss ? s.phase || 1 : null, enraged: !!s.enraged, decoy: !!s.decoy, gold: s.gold | 0 },
  };
}
function buildStateFor(viewerId) {
  return ClockUp.asViewer(Duo.controlledId(viewerId) || viewerId, () => buildStateInner(viewerId));
}
function buildStateInner(viewerId) {
  // คัตซีนที่แทรกกลางช่วงจั่ว (ยังมีคนไม่กด "พอ") ยังห้ามเปิดแต้ม — คัตซีนหลังเปิดไพ่ทุกคนล็อกแล้ว
  const drawingCutscene = match.gameState === "CUTSCENE" && Duo.cardHolders().some((p) => !p.locked);
  const revealAll = !drawingCutscene && match.gameState !== "PLAYING" && match.gameState !== "LOBBY" && match.gameState !== "TEAM_MODE" && match.gameState !== "TEAM_SETUP";
  const nightNow = dayNight.isNightRound(match.roundNumber);
  const sm = require("./roadtrip").traveling() ? null : activeSkillMusic(); // Road Trip: ช่วงเดินทางไม่มีเพลงท่าไม้ตาย (สถานะค้างไว้แต่ไม่เล่น — กฎผู้ใช้ 2026-11-14)
  const viewer = match.players[viewerId];
  // ระบบคู่ (server/duo.js): ตัวที่ผู้เล่นคนนี้คุมอยู่ — แผงตัวเรา/ปุ่มสกิล/คาดการณ์ผลใช้ตัวนี้
  const controlId = viewer ? Duo.controlledId(viewerId) : null;
  const unit = (controlId && match.players[controlId]) || viewer;
  // สมุดการ์ดกองกลาง: การ์ดทั้ง 43 ใบตามลำดับคงที่ + ใบไหนถูกจั่วไปแล้วในรอบนี้ (centralDeck สับใหม่ทุกรอบ — สมุดนี้จึงนับเฉพาะรอบปัจจุบัน)
  const remainingCardKeys = new Set((match.centralDeck || []).map(cardDeck.cardKey));
  const deckLedger = cardDeck.canonicalDeckCards().map((c) => ({ ...c, drawn: !remainingCardKeys.has(cardDeck.cardKey(c)) }));
  // คนที่กำลังเดินซึ่งผู้ชมคนนี้มองไม่เห็น (ล่องหน/พุ่มหญ้า) — ไม่ส่งเส้นทาง/ช่องเริ่มตา (server/visibility.js)
  const actorUnseen = Visibility.hiddenFrom(viewer, match.players[match.actorId]);
  // "มืดบอด" (ติดตัวเคทในระบำเขม่า): ผู้ชมที่ติด (ตัวไหนของฝ่ายก็ได้) เห็นหมากคนอื่นเป็นสีขาว ไม่มีชื่อ/ภาพ/ลำดับเดิน
  const masked = !!viewer && match.gameState !== "GAMEOVER" && Duo.unitsOf(viewer).some((u) => u.alive && (u.statuses.shadowMask || 0) > 0);
  return {
    gameState: match.gameState,
    gameMode: match.gameMode,
    world: match.world, // earth | fodlan (GRID_PLAN §8.5) | colony (§8.3) | moon (§8.4)
    fodlan: Fodlan.publicInfo(), // Fodlan: ด่าน/สภาพอากาศ/เทิร์นที่เหลือ/ฉากเข้า-เปลี่ยนแผนที่ — null = ไม่ได้อยู่ใน Fodlan
    colony: Colony.publicInfo(), // Colony: ปล้อง/ประตู/เป้าอันตราย/รอยรั่ว/แคปซูล/ฉากต้นเทิร์น — null = ไม่ได้อยู่ใน Colony
    roadtrip: require("./roadtrip").publicInfo(viewerId), // Road Trip (GRID_PLAN §8.8 · contract §4) — null = ไม่ได้อยู่
    moon: Moon.publicInfo(), // Moon Cell (GRID_PLAN §8.4): ฮาคุโนะ/ฟื้นคืนชีพ/คำสาปที่เตือนไว้/ผลแพ้ชนะ/ฉากต้นเทิร์น — null = ไม่ได้อยู่
    teamSize: match.teamSize,
    teamCount: match.teamCount,
    teamOptions: lobby.currentTeamOptions(),
    modeOptions: lobby.modeOptionsFor(),
    modeVotes: lobby.modeVoteSummary(),
    winningTeamId: match.winningTeamId,
    timeLeft: match.timeLeft,
    roundNumber: match.roundNumber,
    deckEmpty: (match.centralDeck || []).length === 0 && (match.discardPile || []).length === 0,
    cycle: nightNow ? "night" : "day", // กลางวัน/กลางคืน
    oberonField: require("./oberonField").publicInfo(), // สนธยายามค่ำคืน — สนามกลืนกิน 10×10 ของโอเบรอน (client board/oberonFx.js)
    bloodMoon: dayNight.forcedNightAt(match.roundNumber), // กลางคืนบังคับจันทร์แดง (Wake Up 1 ของคุเรไน โอโตยะ — client otoyaFx.js)
    // การเดินทาง (ffa/duo/trio): ภูมิภาค + กลางวัน/กลางคืน + คำอธิบายผลสนาม + ฉากแผนที่ที่กำลังพักเกมรอ
    journey: Journey.publicInfo(engine, match.journeyScene),
    // หยุดเวลา (server/timeStop.js): ใครหยุดอยู่ — กระดานโทนซีเปีย · เลือด/สถานะของคนอื่นค้างค่าตอนเริ่มหยุด
    timeFreeze: TimeStop.frozen() ? { by: TimeStop.frozen().by } : null,
    clockUp: ClockUp.publicInfo(), // ช่วง Clock Up: สมาชิก (เวลา/การตี/Clock Over) + ชนกัน QTE กดรัว — client วาดเงาไล่ตาม + หน้าต่างกดรัว
    maxPlayers: MAX_PLAYERS,
    spectators: spectatorCount(), // จำนวนผู้ชม (ป้ายตาเปิดบนจอ)
    matchStats: match.gameState === "GAMEOVER" ? require("./matchStats").publicStats() : undefined, // สรุปผลแมตช์ (หน้าจบเกม)
    youId: viewerId,
    fodlanVision: require("./fodlan").vision(viewer) || undefined, // Fodlan หมอก: ช่องที่ฉันมองเห็น ("x,y") — client วาดหมอกนอกช่องเหล่านี้
    controlId, // ระบบคู่: ตัวที่คุมอยู่ (ตัวละครทั่วไป = youId)
    // ระบบคู่: ตาของฝ่ายคู่ที่กำลังเล่น — ตัวที่จบแล้ว (สลับกลับไม่ได้) · ตัวที่ยังไม่ได้เดิน
    duo: match.duo ? { ownerId: match.duo.ownerId, done: Object.keys(match.duo.done) } : null,
    // กระดาน (GRID_PLAN.md): แผนที่ของภูมิภาคปัจจุบัน + ลำดับเดิน + ตาเดินที่กำลังเล่น
    board: boardPublic(),
    dioDuel: CHAR_HOOKS.dio_brando.duelView(engine, [viewerId, controlId].filter(Boolean)), // Last Stand ของดิโอ (การ์ดอีกฝ่ายคว่ำจนเปิดพร้อมกัน)
    court: require("./court").view(viewerId, controlId), // ศาลของนารุโฮโดะ (server/court.js) — กรองต่อผู้ชม (คำให้การจริง/หลักฐาน/สิ่งที่เห็น)
    holdIt: require("./court").holdView(viewerId, controlId), // รอเดี๋ยว!!! ที่กำลังแทรกตา
    armQte: CHAR_HOOKS.armstrong.qteView(engine), // อาร์มสตรอง: หน้าต่างกดรัว (ยืนวัดกันบลูกผู้ชาย / ไปคุยกับรากมะม่วง)
    freddyDoor: CHAR_HOOKS.freddy_fazbear.doorView(engine, [viewerId, controlId].filter(Boolean)), // มินิเกมประตูของเฟรดดี้ (ประตูอีกฝ่ายซ่อนจนผลออก)
    freddyNear: CHAR_HOOKS.freddy_fazbear.nearView(engine, [controlId || viewerId].filter(Boolean)), // เพลงเฟรดดี้: ผู้ชมอยู่ใกล้ (กลางวัน)
    turnOrder: masked ? [] : match.turnOrder,
    actorIndex: masked ? -1 : match.actorIndex, // ตำแหน่งในลำดับของฝ่ายที่เดินล่าสุด (ตาพิเศษหยุดเวลา = ยังไม่เลื่อน) — คิว 2 คนถัดไปด้านขวา
    masked,
    forecast: forecastFor(unit), // คาดการณ์ผลตีปกติ (เฉพาะคนที่กำลังเดิน เห็นของตัวเอง)
    actorId: (match.gameState === "ACTION" || match.gameState === "ATTACKING") ? match.actorId : null,
    action: match.gameState === "ACTION" && match.action && !actorUnseen ? {
      from: match.action.from, moved: match.action.moved, locked: match.action.locked, path: match.action.path || null,
      canto: !!match.action.canto, // เดินต่อหลังจบตา (เอมิลิโกะ): ได้แค่เดิน/ย้อน/รอ
      noStrike: !!match.action.noStrike, // ตีปกติไม่ได้ในตานี้ (กินขนมปัง — action.lockStrike)
      // เดินต่อ/เดินใหม่จากจุดเริ่มตา: เส้นทางที่เดินมา (ลูกศรคีย์บอร์ด) + แผนที่ตอนเริ่มตา (ถอดน้ำแข็ง/ของพังจากการเดินตานี้)
      trail: match.action.trail || null, walkUndo: action.walkUndoPatch(),
    } : null,
    rideAsk: Ride.publicAsk(viewerId), // คำขอขี่ที่รอตอบ (คนขอ / เจ้าของตัวที่ถูกขอเห็น — server/ride.js)
    arjunaUlt: match.arjunaUlt, // ฉาก Mahapralaya ของอรชุน (client/src/board/ArjunaUlt.jsx)
    yukiBoom: match.yukiBoom, // ฉากระเบิดของยูกิ มาโคโตะ { seq, by, x, y, size } — ค้างถึง GAMEOVER (client กันเล่นซ้ำด้วย seq)
    skillMusic: sm ? sm.music : null,
    skillMusicSeq: sm ? sm.at : 0, // เปลี่ยน = การเปิดร่างครั้งใหม่ -> client เริ่มเพลงใหม่
    // onlyFor: คลิปที่เล่นให้เฉพาะบางคนดู — คนนอกลิสต์ได้ null (หน้าจอไม่เล่นวีดีโอ แต่ยังรอครบเวลาเท่ากัน)
    cutscene: (match.gameState === "CUTSCENE" && match.cutsceneInfo && (!match.cutsceneInfo.onlyFor || match.cutsceneInfo.onlyFor.includes(viewerId)))
      ? match.cutsceneInfo : null,
    // ฉากตีที่ผู้ชมมองไม่เห็นทั้งคนตีและเป้า (สู้กันในม่านแดง / พุ่มหญ้า) = ไม่ส่ง
    attack: match.gameState === "ATTACKING" && !attackUnseen(viewer, match.lastAttack) ? match.lastAttack : null,
    dash: match.dash, // การพุ่งล่าสุดบนกระดาน (โซระ: Mouse Separade) — client เล่นตาม seq ใหม่
    log: masked ? [] : ((match.gameState === "ORDER" || match.gameState === "TRANSITION" || match.gameState === "GAMEOVER") ? Visibility.filterLog(match.lastLog, viewer) : []),
    shops: shop.publicShops(), // ร้านค้าบนแผนที่ 2×2 (ร้านยาเจริญชัย / โรงช่างลุงเริง / พ่อค้าเร่ · Colony แคปซูล 1×1): { id, kind, name, x, y, size, turnsLeft, items }
    bagSlots: BAG_SLOTS,
    deckCount: (match.centralDeck || []).length, // ระบบการ์ดใหม่: ใบที่เหลือในกองกลาง · กองทิ้ง
    discardCount: (match.discardPile || []).length,
    cardAsk: match.cardAsk && match.gameState === "ATTACKING" ? { id: match.cardAsk.id, until: match.cardAsk.until } : null, // หน้าต่างถามรับการ์ดตอนจบตา (เจ้าของฝ่ายนั้นตอบ)
    cardFx: match.cardFx || null, // เหตุการณ์การ์ดล่าสุด { seq, id, kind: bust | 21 | king | queen | joker | red | blue | green | yellow }
    deckLedger, // สมุดการ์ด 43 ใบ + สถานะจั่วแล้ว/ยัง (ของรอบปัจจุบัน) — กดที่กองการ์ดกลางเพื่อดู
    // ยูนิตที่ถูกเรียก (server/summon.js) ที่ตาย/หมดเวลาแล้ว = ไม่ส่ง (ระเบียนรอลบตอนจบเทิร์น)
    players: Object.values(match.players).filter((p) => !(p.summon && !p.alive)).map((p) => {
      const mine = p.id === viewerId || Duo.sideKey(p) === viewerId; // ระบบคู่: ตัวที่สองก็เป็น "ของเรา"
      const show = mine || revealAll;
      // โหมดทีม (duo/trio): เพื่อนร่วมทีมเห็นแต้มการ์ดกันตลอดเวลา — ศัตรูยังถูกซ่อนตามปกติ
      const teamReveal = !!viewer && lobby.isAlly(viewer, p);
      // "ตาบอด" (สถานะ Universal patch 3.4): ผู้ที่ติดสถานะมองไม่เห็นอะไรเลย (บังเฉพาะผู้ชมคนที่ตาบอด)
      const blackout = !!viewer && blindActive(viewer);
      // "เปิดแต้ม" (promo, สถานะ Universal): แต้มการ์ดของคนติดสถานะถูกเปิดเผยให้ทุกคนเห็น
      const promoShow = (p.statuses.promo || 0) > 0;
      const ch = CHAR_BY_ID[p.characterId] || {};
      const hook = CHAR_HOOKS[p.characterId];
      // การมองเห็น: ผู้ชมคนนี้มองไม่เห็น p (ล่องหน/พุ่มหญ้า/ม่านแดง) = ไม่ส่งตำแหน่ง + ซ่อนข้อมูลอื่น (unseenPub)
      const unseen = Visibility.hiddenFrom(viewer, p);
      const secret = unseen && !mine;
      // ชื่อ/ปกตัวละครที่เปลี่ยนตามร่าง · เจ้าหญิง Echo สวมร่างจากไดอารี่ = หน้าตา Echo เสมอ (ผู้ใช้สั่ง — ปกไม่เปลี่ยนเด็ดขาด)
      const echoLook = CHAR_HOOKS.echo.lookOf(p);
      const charOver = echoLook || (!secret && hook && hook.characterPub ? hook.characterPub(engine, p) : null);
      const pub = (s) => (s ? { name: s.name, desc: s.desc, cost: s.cost, img: s.img, ammo: s.ammo, area: s.area || { kind: "self" } } : null);
      // ฮุค skillHidden(p, tier) → true = ไม่มีปุ่มช่องนี้ตามร่าง (รถบรรทุกเก่า: เห็นแค่ร่างที่แท้จริง · ร่างรถไม่มีสกิลรอง/ท่าไม้ตาย)
      const shown = (tierName) => !(!secret && hook && hook.skillHidden && hook.skillHidden(p, tierName));
      const basicPub = shown("basic") ? pub(ch.basic) : null;
      const secondaryPub = shown("secondary") ? pub(ch.secondary) : null;
      const ultimatePub = shown("ultimate") ? pub(ch.ultimate) : null;
      // ราคาบนปุ่ม = ราคาที่ useSkill() หักจริง (สูตรเดียวกัน — skills.skillCostOf: ฮุค skillCost · กลางคืน · การเดินทาง · กระแสเวท/ภาระเวท)
      //  คนที่มองไม่เห็น = ปุ่มตั้งต้นใน characters.js (ราคา/หน้าตาที่เปลี่ยนตามสถานะบอกใบ้ได้ — นักบิน: 3 แต้ม = มีแขน)
      const showCost = (pub, tierName) => (secret ? pub.cost : skills.skillCostOf(p, tierName, pub.cost));
      // พื้นที่ที่เปลี่ยนตามสถานะ (skillArea) — ต้องตรงกับ useSkill()
      if (!secret && hook && hook.skillArea) {
        for (const [s, tierName] of [[basicPub, "basic"], [secondaryPub, "secondary"], [ultimatePub, "ultimate"]]) {
          if (s) s.area = hook.skillArea(p, tierName, s.area) || s.area;
        }
      }
      // หน้าตาปุ่มที่เปลี่ยนตามสถานะ (ฮุค skillPub → ฟิลด์ที่ทับ — โซระ: รูปปุ่มแปลงร่าง / ชื่ออาวุธ)
      if (!secret && hook && hook.skillPub) {
        for (const [s, tierName] of [[basicPub, "basic"], [secondaryPub, "secondary"], [ultimatePub, "ultimate"]]) {
          if (s) Object.assign(s, hook.skillPub(p, tierName) || {});
        }
      }
      // ระยะสกิลที่ client วาด: range "mov" แปลงเป็นตัวเลขของผู้เล่นคนนี้
      //  รวมพื้นที่ของตัวเลือกในปุ่มหลายตัวเลือก (choices — เซลิน: คฑาแห่งการเยียวยา/กีดกัน ระยะเดิน)
      const movArea = (a) => (a && a.range === "mov" ? { ...a, range: action.areaRange(p, a) } : a);
      for (const s of [basicPub, secondaryPub, ultimatePub]) {
        if (!s) continue;
        s.area = movArea(s.area);
        if (Array.isArray(s.choices)) s.choices = s.choices.map((c) => (c && c.area && c.area.range === "mov" ? { ...c, area: movArea(c.area) } : c));
      }
      // โซ่ Soul Chain: ตัวเลือกที่เป็นสกิลเคลื่อนที่ = ล็อก (server/soulChain.js skillBlocked)
      if (!secret && require("./soulChain").linked(p)) {
        for (const [s, tierName] of [[basicPub, "basic"], [secondaryPub, "secondary"], [ultimatePub, "ultimate"]]) {
          if (s && Array.isArray(s.choices)) s.choices = s.choices.map((c) => (c && require("./soulChain").skillBlocked(p, tierName, { form: c.key }) ? { ...c, locked: true } : c));
        }
      }
      // ตัวเลือกเป็นความลับของเจ้าตัว (ยูกิ มุโต้: การ์ดบนมือ) — คนอื่นไม่ได้รับ choices
      if (!mine && hook && hook.privateChoices && hook.privateChoices(p)) {
        for (const s of [basicPub, secondaryPub, ultimatePub]) if (s) delete s.choices;
      }
      if (basicPub) basicPub.cost = showCost(basicPub, "basic");
      if (secondaryPub) secondaryPub.cost = showCost(secondaryPub, "secondary");
      if (ultimatePub) ultimatePub.cost = showCost(ultimatePub, "ultimate");
      const out = {
        id: p.id,
        name: p.name,
        // ระบบคู่: duoOf = ตัวที่สองของผู้เล่นคนนี้ (ไม่ใช่ผู้เล่นแยก — client ไม่นับในรายชื่อผู้เล่น) · duoWith = id ตัวที่สอง
        //  corpse = ช่องร่างของตัวที่ล้มขณะอีกตัวยังอยู่ (ขวางช่อง เดินข้ามได้)
        //  ร่างแยก (ยูนิตที่ถูกเรียกแบบคุมได้ — server/summon.js) ได้ duoOf = เจ้าของ ให้ client ใช้กลไกระบบคู่ (ไม่นับในรายชื่อ · ตัวที่คุม)
        duoOf: p.duoOf || (p.summon && p.summon.controlled ? p.summon.ownerId : null),
        // ชั้นมิติ (server/dimension.js): null = กระดานหลัก · คนคนละชั้นกับตัวที่คุม client วาดโปร่ง กดไม่ได้
        dim: p.dim || null,
        // ยูนิตที่ถูกเรียก: { kind: "clone" | "double", ownerId, look?, targetId?, until? }
        summon: p.summon ? { kind: p.summon.kind, ownerId: p.summon.ownerId, look: p.summon.look || null, targetId: p.summon.targetId || null, until: p.summon.until == null ? null : p.summon.until, ...rtMobView(p) } : null,
        duoWith: p.duoWith || null,
        corpse: Duo.corpseKept(p) ? Duo.corpseOf(p) : null, // + ศพค้าง (ยูนะ — ฮุค keepsCorpses)
        ride: p.alive && p.mountId && match.players[p.mountId] ? p.mountId : null, // ขี่ผู้เล่นอื่น (server/ride.js): id ตัวที่ถูกขี่ — วาดบนหลัง
        avatar: p.avatar,
        img: displayImg(p),
        position: p.position,
        color: lobby.colorOf(p),
        teamId: p.teamId || null,
        teamConfirmed: !!p.teamConfirmed,
        // คูลดาวน์/ล็อกรายช่องของตัวละคร (โอเบรอน) — client ใช้ทำปุ่มเทา + ตัวเลขคูลดาวน์
        skillLocks: chainLocks(p, CHAR_HOOKS[p.characterId] && CHAR_HOOKS[p.characterId].skillLocks
          ? CHAR_HOOKS[p.characterId].skillLocks(engine, p, viewer) : undefined), // viewer = ผู้ชม (ดิเอโก้: ซ่อนคูลดาวน์เดอะเวิลด์จากศัตรู)
        soulChain: require("./soulChain").publicOf(p), // โซ่ Soul Chain (server/soulChain.js): { with, by } — วาดโซ่ + คัดเป้าที่ตี/เล็งได้
        modeVote: p.modeVote || null,
        modeWorld: p.modeVote ? p.modeWorld || "earth" : null,
        eosDiff: p.modeVote ? p.eosDiff || null : null, // ความยากที่โหวต (สนาม Eos)
        rtDiff: p.modeVote ? p.rtDiff || null : null, // ความยากที่โหวต (Road Trip)
        ntWhale: p.modeVote && typeof p.ntWhale === "boolean" ? p.ntWhale : null, // Nautilus: เปิด/ปิดทาลัสซาที่โหวต
        colony: Colony.playerInfo(p), // Colony: { jumpCd }
        fodlan: Fodlan.playerInfo(p), // Fodlan: ความอบอุ่น · ศิลาตรา · ชีพจรเทพ … (server/fodlan/stageN.js playerInfo)
        iceHurt: CHAR_HOOKS.ice_spike && CHAR_HOOKS.ice_spike.isIceSpike(p) ? (p.iceHurt || 0) : undefined, // Ice Spike: ดาเมจสะสม (ครบ 3 = ระเบิด)
        iceLv: CHAR_HOOKS.ice_spike && CHAR_HOOKS.ice_spike.isIceSpike(p) ? CHAR_HOOKS.ice_spike.eosInfo() || undefined : undefined, // Ice Spike ในสนาม Eos: LV ปัจจุบัน + ค่าตาม LV
        locked: p.locked,
        busted: (show || promoShow || teamReveal) ? cardDeck.bustedOf(p) : false,
        result: p.result,
        cardCount: (p.cards || []).length,
        cards: blackout ? null : (mine ? p.cards : null),
        // ระบบการ์ดใหม่ (server/deck.js): ความเร็ว = แต้มรวม (Joker = 21 เทิร์นที่จอง) · ไพ่แตกรอสตัน · ปุ่มสลับรับการ์ด · ชุดสี
        speed: blackout ? null : cardDeck.speedOf(p),
        bustNext: !!p.bustPending,
        jokerNext: p.jokerRound != null && p.jokerRound > match.roundNumber,
        cardSets: p.cardSets ? { red: p.cardSets.red | 0, yellow: p.cardSets.yellow | 0, b21: p.cardSets.b21 | 0 } : null,
        takeCard: mine ? p.takeCard !== false : undefined,
        autoTake: mine ? !!p.autoTakeCard : undefined,
        canTake: mine ? cardDeck.canTake(p) : undefined,
        cardTaken: mine ? p.cardTakenRound === match.roundNumber : undefined,
        setOptions: mine ? cardDeck.setOptions(p) : undefined,
        holdsCards: cardDeck.holdsCards(p),
        strikeTiers: mine ? { basic: cardDeck.isStrikeSkill(p, "basic"), secondary: cardDeck.isStrikeSkill(p, "secondary"), ultimate: cardDeck.isStrikeSkill(p, "ultimate") } : undefined, // สกิลช่องไหนต้องทิ้งการ์ด (characters/_strikeSkills.js)
        score: blackout ? null : ((show || promoShow || teamReveal) ? cardDeck.scoreOf(p) : null),
        // ตาบอด: null = ซ่อนทั้งแถบ
        hp: blackout ? null : p.hp,
        maxHp: blackout ? null : combat.maxHpOf(p),
        armor: blackout ? null : p.armor,
        maxArmor: blackout ? null : combat.maxArmorOf(p),
        shield: blackout ? null : p.shield,
        tempHp: p.tempHp || 0, // เลือดชั่วคราว (healOverflow)
        skillPoints: blackout ? -1 : p.skillPoints, // ตาบอด: ซ่อนแต้มสกิลของทุกคน (-1 = ซ่อน)
        // QTE ที่กำลังเล่นอยู่ — ส่งให้ "เจ้าของคนเดียว" และส่งเฉพาะปุ่มตัวถัดไป
        //  (ส่งลำดับทั้งชุดไปให้ = เห็นล่วงหน้าทั้งเพลง หมดความหมายของ QTE)
        qte: mine && p.qte ? {
          key: p.qte.keys[p.qte.idx], idx: p.qte.idx, total: p.qte.keys.length,
          deadline: p.qte.deadline, perNoteMs: p.qte.perNoteMs,
        } : undefined,
        maxSkill: combat.maxSkillOf(p),
        gold: p.gold || 0, // ร้านค้ามายา (patch 2.2 full): เหรียญสะสม — ทุกคนเห็นของกันและกันได้
        goldMax: shop.goldCapOf(p), // เพดานเหรียญรายบุคคล
        cleansable: mine ? shop.cleansableOf(p) : undefined, // ยาล้างสถานะ: ดีบัฟที่เลือกล้างได้ (เจ้าตัวเท่านั้น)
        inventory: mine || teamReveal ? (p.inventory || []) : null, // ของในคลัง — เห็นของตัวเอง + เพื่อนร่วมทีม (ให้/แลกของ)
        whistle: mine && !p.summon ? require("./whistle").publicOf(p) : undefined, // นกหวีดอัญเชิญมนต์อสูรเทพ { cd, chance } (ช่องพิเศษที่ 6 ของกระเป๋า)
        muimiEmergencyUses: p.characterId === "muimi" ? (p.muimiEmergencyUses != null ? p.muimiEmergencyUses : CHAR_HOOKS.muimi.EMERGENCY_USES) : undefined,
        muimiEmergencyMax: p.characterId === "muimi" ? CHAR_HOOKS.muimi.EMERGENCY_USES : undefined,
        muimiEmergencyUsed: p.characterId === "muimi" ? p.muimiEmergencyUsedRound === match.roundNumber : undefined,
        muimiUltCd: mine && p.characterId === "muimi" ? CHAR_HOOKS.muimi.ultCooldownLeft(engine, p) : undefined,
        atCap: cardDeck.scoreOf(p) >= cardDeck.scoreCap(p), // แต้มเต็มเพดาน (21) -> ปิดปุ่มจั่ว รอเปิดไพ่เอง
        skillUsed: !!p.skillUsedRound,    // ใช้สกิลไปแล้วในเทิร์นนี้ (1 อันต่อเทิร์น)
        ready: !!p.ready,                 // ห้องรอ: กดพร้อมแล้วหรือยัง
        connected: p.connected !== false,
        rematch: !!p.rematch,             // หน้าจบเกม: กด "อีกรอบ" แล้ว (lobby.rematchVote)
        alive: p.alive,
        statuses: show ? { ...p.statuses } : publicStatuses(p),
        statusAmt: p.statusAmt || {}, // จำนวน (amount) ของบัฟ/ดีบัฟพื้นฐาน (patch 2.0.8)
        character: {
          id: ch.id,
          face: echoLook ? (CHAR_HOOKS.echo.isClone(p) ? "echoClone" : "echo") : undefined, // โคลน Echo = ภาพกลับด้าน // ครอปหน้าตามภาพ Echo (client charFace.js) — ตอนสวมร่าง id เป็นของตัวที่เลือก
          // ภาพประจำตัวละคร (ไม่ผูกกับร่าง/แฝดที่กำลังคุมอยู่) — ฉากเปิดตัวตอนแมตช์เริ่มใช้ภาพนี้
          img: (charOver && charOver.img) || ch.cover || ch.img, // ภาพปก (เคท & เอมิลิโกะ) — หน้าสรุป/ฉากเปิดแมตช์
          cover: (charOver && charOver.img) || ch.cover || null, // ภาพปก (ถ้ามี) — หน้าสรุปแต้มใช้แทนรูปบนกระดาน
          name: (charOver && charOver.name) || ch.name, // ฮุค characterPub (ยูนะ: ร้อนแรงดังไฟ = "ยูนะ" + ปกไอดอล)
          // characterPub คืน passive/passive2 ได้ (บานาจ ลิงซ์: ชุดสกิลติดตัวของร่าง)
          passive: charOver && charOver.passive !== undefined ? charOver.passive : ch.passive ? { name: ch.passive.name, desc: ch.passive.desc } : null,
          passive2: charOver && charOver.passive2 !== undefined ? charOver.passive2 : ch.passive2 ? { name: ch.passive2.name, desc: ch.passive2.desc } : null, // สกิลติดตัว 2 (มุยมิ) — ตัวอื่นเป็น null
          passive3: charOver && charOver.passive3 !== undefined ? charOver.passive3 : ch.passive3 ? { name: ch.passive3.name, desc: ch.passive3.desc } : null, // สกิลติดตัว 3 (Ice Spike · เจ้าหญิง Echo: ติดตัว 2 ของร่างที่สวม)
          passive4: ch.passive4 ? { name: ch.passive4.name, desc: ch.passive4.desc } : null, // สกิลติดตัว 4–5 (Ice Spike)
          passive5: ch.passive5 ? { name: ch.passive5.name, desc: ch.passive5.desc } : null,
          basic: basicPub,
          secondary: secondaryPub,
          ultimate: ultimatePub,
        },
        dmgHp: p.dmgHp, dmgArmor: p.dmgArmor, gainedSkill: p.gainedSkill,
        wasAttacked: p.wasAttacked,
        // กระดาน: ตำแหน่ง + ระยะเดิน (เทิร์นนี้ / ปกติสูงสุด) + ระยะตี — ทุกคนเห็น (ใช้วาดระยะอันตราย)
        pos: unseen ? null : (p.pos || null),
        size: action.sizeOf(p), // ตัวใหญ่ (Echo ขยายร่าง): กิน size×size ช่อง · pos = ช่องมุมบนซ้าย
        smash: action.smashes(p), // ตัวใหญ่ที่เดินพังสิ่งกีดขวางได้ (client คิดระยะเดินให้ตรง server)
        // หมากโปร่งแสง: ศัตรูบางคนมองไม่เห็นคนนี้อยู่ (ส่งเฉพาะผู้ชมที่ยังเห็น — ตัวเอง/เพื่อนร่วมทีม/คนในพุ่มเดียวกัน)
        veiled: !unseen && Visibility.concealed(p),
        sliver: hook && hook.publicState ? hook.publicState(engine, p, viewer) : undefined, // นักบินปริศนา: แขน / ล่องหน
        dio: hook && hook.dioState ? hook.dioState(engine, p) : undefined, // ดิโอ: Time Meter / BloodStack / ร่างหยุดเวลา / ปุ่มแทรกตา
        sora: hook && hook.soraState ? hook.soraState(engine, p) : undefined, // โซระ: ร่าง / อาวุธ / นับเทิร์นฟื้นฟู
        hikaru: hook && hook.hikaruState ? hook.hikaruState(engine, p) : undefined, // ไรโด ฮิคารุ: ร่าง / ปุ่มเลือกร่าง / Brace / คูลดาวน์
        shadow: hook && hook.shadowState ? hook.shadowState(engine, p) : undefined, // เคท & เอมิลิโกะ: อาวุธ / ดาบเขม่า / อยู่ในม่านแดง
        kira: hook && hook.kiraState ? hook.kiraState(engine, p) : undefined, // กิระ: ร่าง / นับเทิร์นร่างกิระ / อัฐิราชา
        otoya: CHAR_HOOKS.kurenai_otoya.unitMark(engine, p), // คุเรไน: สายดนตรี (ใครก็ได้) / ร่าง Dark Kiva / หลุมพราง / Wake Up 2 (เจ้าตัว)
        giorno: CHAR_HOOKS.giorno_giovanna.unitMark(engine, p), // โจรุโน่: ต้นไม้ (ใครก็ได้) / ต้นตอแห่งชีวิต / Muda / นับชีวิตทดแทน + คูลดาวน์ (เจ้าตัว)
        allyStrike: hook && hook.strikesAllies ? !!hook.strikesAllies(p) : undefined, // ตีปกติใส่เพื่อนร่วมทีมได้ (โจรุโน่: ฟื้นพลังชีวิต — action.strikeAlly)
        freddy: hook && hook.freddyState ? hook.freddyState(engine, p) : undefined,
        vgAir: p.vergilAir && p.statuses && p.statuses.rooted > 0 ? true : undefined, // ลอยจากฟันขึ้นของเวอจิล (vergilFx.js ยกหมาก)
        vergil: hook && hook.vergilState ? hook.vergilState(engine, p) : undefined, // เวอจิล: คอมโบ HIT / เวลาต่อคอมโบ (ms) / Doppelganger
        foxy: hook && hook.foxyState ? hook.foxyState(engine, p) : undefined, // ฟ็อกซี่: ภาพตัวบนกระดาน · กลางคืน · แต้มสมอง
        master: hook && hook.masterState ? hook.masterState(engine, p) : undefined, // Master / ตัวอัญเชิญ: ภาพตัวเต็ม · เฟส (masterFx.js) // เฟรดดี้: ภาพตัวบนกระดาน · กลางคืน
        oldTruck: hook && hook.oldTruckState ? hook.oldTruckState(engine, p) : undefined, // รถบรรทุกเก่า: ร่าง / ผู้พิทักษ์ / นับเทิร์นร่างรถ / คริ
        yuna: hook && hook.yunaState ? hook.yunaState(engine, p) : undefined, // ยูนะ: เพลง / วง / ไอดอล / เงาของเสียง / ขี่
        gray: hook && hook.grayState ? hook.grayState(engine, p) : undefined, // เกรย์: ศพที่เก็บ / จงบ้าคลั่ง / ชาร์จรองโกมิเนียต (แนวลำแสง)
        gyro: hook && hook.gyroState ? hook.gyroState(engine, p) : undefined, // ไจโร: ลูกเหล็ก (บนพื้น/ในมือ) / สัดส่วนทองคำ / ม้า / เสริมท่าไม้ตาย (GRID_PLAN §7.11 สัญญาข้อมูล)
        dino: hook && hook.dinoState ? hook.dinoState(engine, p, viewer) : undefined,
        aizen: hook && hook.aizenState ? hook.aizenState(engine, p) : undefined, // ไอเซ็น มาโคโตะ: ภาพหมากไคจู (ตัวที่เรียก/ร่างที่สิง) · ร่างออร์บ ดาร์ก · พลังชีวิตร่างไอเซ็นระหว่างสิง
        possessedBy: (() => { const e = require("./possess").live(p); return e ? e.by : null; })(), // ควบคุมร่าง (server/possess.js — เข้าร่วมเผ่าพันธุ์): ใครคุมตาเดินของคนนี้ (รอ/กำลังคุม) // ดิเอโก้ อสูรกายดึกดำบรรพ์: ร่าง / ความบ้าคลั่ง / คูลดาวน์ / ภาพหมาก — GRID_PLAN §7.36
        diego: hook && hook.diegoState ? hook.diegoState(engine, p, viewer) : undefined, // ดิเอโก้: เล่ห์เหลี่ยม / กระสุน / เดอะเวิลด์ / ม้า / ตาข่าย (เจ้าของเห็น) — GRID_PLAN §7.12
        valentine: hook && hook.valentineState ? hook.valentineState(engine, p) : undefined, // วาเลนไทน์: กระสุน / หลบสายตา / คูลดาวน์ท่าไม้ตาย / กระดานคู่ขนาน (ทุกคนเห็น — GRID_PLAN §7.13)
        fern: hook && hook.fernState ? hook.fernState(engine, p, viewer) : undefined, // เฟิร์น: ซ่อนเร้นมานา / นับ Zoltraak สู่ครั้งเสริมพลัง / เพิ่มระยะ / คูลดาวน์ทุกช่อง — GRID_PLAN §7.14
        shinra: hook && hook.shinraState ? hook.shinraState(engine, p, viewer) : undefined, // คุซาคาเบะ ชินระ: เปลวเพลง / ฮีโร่ / อุ่นเครื่อง / มอดไหม้จากภายใน / คูลดาวน์ลาทัม — GRID_PLAN §7.32
        joshua: hook && hook.joshuaState ? hook.joshuaState(engine, p) : undefined, // โจชัว: ร่างนกเพลิง (เทิร์นที่เหลือ) · คูลดาวน์ — GRID_PLAN §7.41
        midoriya: hook && hook.midoriyaState ? hook.midoriyaState(engine, p) : undefined, // มิโดริยะ: Full Cowl (เทิร์นที่เหลือ/คูลดาวน์) · คูลดาวน์ Smash แต่ละแบบ — GRID_PLAN §7.33
        naruhodo: hook && hook.naruhodoState ? hook.naruhodoState(engine, p, mine) : undefined, // นารุโฮโดะ: แฟ้มหลักฐาน · รอเดี๋ยว!!! · สืบสวน (เจ้าตัวเห็นเต็ม · คนอื่นเห็น holdReady)
        courtAlibi: mine && (p.courtAlibi || 0) > 0 ? p.courtAlibi : undefined, // ข้อแก้ตัวของศาลนารุโฮโดะ (เจ้าตัว)
        armstrong: hook && hook.armstrongState ? hook.armstrongState(engine, p) : undefined, // อาร์มสตรอง: นาโน / ท่าสวนที่ค้าง / คูลดาวน์บุหรี่ — GRID_PLAN §7.39
        magna: hook && hook.magnaState ? hook.magnaState(engine, p) : undefined, // แม็กน่า: OverHeat · บอลไฟ · Fire Knuckle/Boost · โซ่ — GRID_PLAN §7.35
        celine: hook && hook.celineState ? hook.celineState(engine, p) : undefined, // เซลิน: อาวุธ / ความอ่อนโยนที่เหลือ / คูลดาวน์คฑา / ราชาดอกไม้ — GRID_PLAN §7.15
        ryougi: hook && hook.ryougiState ? hook.ryougiState(engine, p) : undefined, // เรียวกิ: คูลดาวน์หยินหยาง/ท่าไม้ตาย · เนตรมณะ/รากฐานจิต/ซากุระ (เทิร์นที่เหลือ) — GRID_PLAN §7.17
        emiya: hook && hook.emiyaState ? hook.emiyaState(engine, p) : undefined, // ชิโร่: อาวุธ / เทิร์น+ครั้งที่เหลือ / คูลดาวน์ / UBW / ความจุที่เพิ่ม — GRID_PLAN §7.18
        kim: hook && hook.kimState ? hook.kimState(engine, p) : undefined, // Bamboo-hatted Kim: Poise · เหรียญ · ตั้งท่าฟาดฟันลง · Mark · เหลือศัตรูคนเดียว · ภาพท่าทางบนกระดาน — GRID_PLAN §7.47
        roland: hook && hook.rolandState ? hook.rolandState(engine, p) : undefined, // โรลันด์: Emotion / Furioso charge / BS Page ที่เหลือ
        zect: hook && hook.zectState ? hook.zectState(engine, p) : undefined, // ไรเดอร์ ZECT: ร่าง / ปุ่ม Clock Up นอกตา — GRID_PLAN §7.28
        kiritsugu: hook && hook.kiritsuguState ? hook.kiritsuguState(engine, p) : undefined, // เอมิยะ คริซุงุ: กระสุน Thompson / กับดัก / Time Alter / ปุ่มแทรกตา — GRID_PLAN §7.31
        obv: hook && hook.obvState ? hook.obvState(engine, p) : undefined, // โอเบรอน (วอร์ติเกิร์น): Vesper ใต้หมาก / เคียว / สนามของตัวเอง — GRID_PLAN §7.46
        kenzo: hook && hook.kenzoState ? hook.kenzoState(engine, p) : undefined, // เค็นโซ ซุกะ: ร่างไรเดอร์ / เคยเล่นคลิปแปลงร่าง — GRID_PLAN §7.45
        inui: hook && hook.inuiState ? hook.inuiState(engine, p) : undefined, // อินุอิ: เปิดกระเป๋า / ร่าง / กระสุน / อุปกรณ์ / Exceed / Start Up — GRID_PLAN §7.27
        kazuma: hook && hook.kazumaState ? hook.kazumaState(engine, p) : undefined, // คาซุมะ: ร่าง / กองการ์ด / ท่าที่เซ็ต / เลือกได้อีก / ผล Rouze ที่รอตี / METAL — GRID_PLAN §7.19
        chaika: hook && hook.chaikaState ? hook.chaikaState(engine, p, mine) : undefined, // ไจกะ: ตั้งปืน/กระสุนที่บรรจุ (ทุกคน) · ลังเพลิง/นัดสำรอง/จ่ายด้วยเลือด (เจ้าตัว) — GRID_PLAN §7.48
        ophy: hook && hook.ophyState ? hook.ophyState(engine, p, mine) : undefined, // Ophy: ยา 4 ขวดถัดไป/วัตถุดิบที่ตก/ช่องพลังงาน (ทุกคน) · กระเป๋าวิเศษทั้งใบ (เจ้าตัว) — GRID_PLAN §7.43
        yugi: hook && hook.yugiState ? hook.yugiState(engine, p, mine) || undefined : undefined, // ยูกิ มุโต้: มือ/เด็ค/ป้องกัน (เจ้าตัวเห็นการ์ด · คนอื่นเห็นจำนวน) — GRID_PLAN §7.42
        yuki: hook && hook.yukiState ? hook.yukiState(engine, p) || undefined : undefined, // ยูกิ มาโคโตะ: นับถอยหลังระเบิด { left, at } (มืดลง + ออร่ารวมที่ตัว — yukiFx.js) — GRID_PLAN §7.21
        law: hook && hook.lawState ? hook.lawState(engine, p) : undefined, // ลอว์: Room / ตีได้อีก / สกิลรองที่เหลือ / คูลดาวน์ / ท่าไม้ตายที่รอตี / Counter Shock — GRID_PLAN §7.20
        gil: hook && hook.gilState ? hook.gilState(engine, p) : undefined, // กิลกาเมช: EA / ความมั่งคั่ง / กระสุน / พายุ (ช่องที่เล็ง) / อาวุธที่ปักค้าง / ชาร์จ Enuma Elish — GRID_PLAN §7.30
        strikeArea: hook && hook.strikeArea ? !!hook.strikeArea(p) || undefined : undefined, // ตีปกติโดนศัตรูทุกตัวในระยะตีรอบตัว (ยังไม่มีตัวไหนใช้ — action.laneVictims)
        strikeRing: hook && hook.strikeRing ? !!hook.strikeRing(p) || undefined : undefined, // ตีปกติรอบตัว 8 ช่อง รวมทแยง (กิลกาเมช ถือ EA — action.laneVictims)
        bagSlots: shop.bagSlotsOf(p), // ความจุกระเป๋าเฉพาะตัว (กิลกาเมช Gate of Babylon: 50 · ปกติ BAG_SLOTS)
        remoteShop: shop.remoteShop(p) || undefined, // ซื้อจากร้านไหนก็ได้บนแผนที่ (กิลกาเมช Gate of Babylon)
        strikeZone: hook && hook.strikeZone ? hook.strikeZone(p) || undefined : undefined, // กรอบที่ตีปกติได้ { x0, y0, x1, y1 } (ลอว์: ตัวเองและเป้าต้องอยู่ใน Room)
        ryougiSlain: p.ryougiSlain || undefined, // ถูกเรียวกิสังหารทันที — ศพที่ค้างวาดเป็นกองเลือด (ryougiFx.js)
        stageNoSkill: Fodlan.noSkill(p) || require("./morph").noSkill(p) || undefined, // Eos: อยู่ในรถ = ใช้สกิลไม่ได้ (ปุ่มสกิลเทา) · ไก่/นก (server/morph.js)
        morph: require("./morph").of(p) || undefined, // ไก่ / นก (น้ำยาแปลงร่างของ Ophy) — BoardStage วาดภาพตัวเต็มแทนหมาก
        carWalk: Fodlan.carWalk(p) || undefined, // Eos: ขับรถ — ถนน/พื้นเรียบเท่านั้น (Rules.reachable opts.carWalk)
        flatWalk: Fodlan.flatWalk(p) || undefined, // Eos: ขี่โชโกโบะ — ป่าทึบ/น้ำตื้นกิน 1 ก้าว (Rules.reachable opts.flatWalk)
        swim: action.swims(p) || undefined, // ว่ายบนพื้นเปียก ไม่ไถล (โซระ Orca Frame — Rules opts.swim)
        flowerWalk: action.flowerWalk(p) || undefined, // เดินตามช่องดอกไม้ไม่เสียก้าว (ราชาดอกไม้ — Rules.reachable opts.flowerWalk)
        flies: action.flies(p) || undefined, // บินได้ (โล่บินได้ของบานาจ): เดินทะลุแบบ ghost + ไม่ขวางทางใคร
        leash: mine ? action.leashOf(p) || undefined : undefined, // สายจูง { x, y, r }: ช่องที่หยุดได้ต้องห่างจุดนี้ไม่เกิน r
        taunt: (() => { const t = action.tauntOf(p); return t ? [...t] : undefined; })(), // ถูกล่อเป้า: id ตัวล่อที่ต้องเล็ง
        // ปุ่มพิเศษบน HUD (ไม่ใช่ช่องสกิล — ฮุค hudActions) เห็นเจ้าตัว · กด = socket charAction { key } · มี tiles = เลือกช่องก่อน → { key, tile }
        actions: mine ? (() => { // + ปุ่มกระโดดของสนาม Colony (ทุกตัวละคร)
          const own = [...(hook && hook.hudActions ? hook.hudActions(engine, p) || [] : []), ...CHAR_HOOKS.echo.queenActions(engine, p)]; // + ไดอารี่คืนร่างของเจ้าหญิง Echo
          const cj = Colony.hudAction(p);
          const sc = require("./originShip").hudAction(p); // ด่าน Origin IV: ปืนใหญ่บนเรือกลางกระดาน (ยืนติดเรือ)
          const fd = Fodlan.hudActions(p); // Fodlan: ปุ่มกิมมิกของด่าน (ตกปลา · ขับเรือ · เครื่องยิงหิน · วางคบเพลิง … — key "fd:…")
          const all = [...own, ...(cj ? [cj] : []), ...(sc ? [sc] : []), ...fd];
          return all.length ? all : undefined;
        })() : undefined,
        //  ระยะเดินเทิร์นนี้หักไพ่แตก −1 → ส่งค่าจริงเฉพาะคนที่เห็นแต้มอยู่แล้ว ไม่งั้นค่า mov บอกใบ้ว่าไพ่แตกตั้งแต่ช่วงจั่ว
        mov: (show || promoShow || teamReveal) ? action.movOf(p) : action.baseMovOf(p),
        baseMov: action.baseMovOf(p), range: action.rangeOf(p),
        strikeRay: action.strikeRay(p) || undefined, // ตีปกติเป็นแนวยิง { len, width, diag } (ไจกะ ตั้งปืน — Board.rayToward)
        strikeCone: action.strikeCone(p) || undefined, // ตีปกติเป็นกรวยทางทิศของเป้า (โจชัว ร่างนกฟีนิกซ์ 3)
        strikeRect: action.strikeRect(p) || undefined, // ตีปกติเป็นกรอบ [ลึก, กว้าง] ทางทิศของเป้า (ชิโร่ Nine Lives Blade Works [2, 3])
        laneLen: action.laneLen(p) || undefined, // ความยาวแนวที่ฟันจริง (เรียวกิ 2 — เล็งประชิด โดนคนด้านหลังเป้าด้วย)
        lane: action.lanes(p), // ตีปกติแบบแนวตรง (ไรโด ฮิคารุ): true = แนวยาวตามระยะ (แบล็คคิง) · "face" = ทั้งด้านของตัว (กิงกะ)
        counter: action.counters(p), // ตีสวนได้ไหม (ตอนนี้ไม่มีใคร — เผื่อตัวละครสะท้อน)
      };
      // หยุดเวลา: คนอื่นแสดงเลือด/เกราะ/สถานะเท่าตอนเริ่มหยุด (ดาเมจลงจริงแล้ว — โชว์ตอนเวลาเดินต่อ)
      // ตัวที่เหมือนกัน (วาเลนไทน์): หน้าตา = เป้า (look)
      const look = p.summon && p.summon.look ? match.players[p.summon.look] : null;
      if (look) Object.assign(out, { name: look.name, img: displayImg(look), color: lobby.colorOf(look), character: { ...out.character, name: look.name, img: displayImg(look), cover: null } });
      const held = TimeStop.frozenView(p);
      if (held && !blackout) Object.assign(out, { hp: held.hp, armor: held.armor, shield: held.shield, tempHp: held.tempHp, statuses: show ? { ...held.statuses } : publicStatuses({ ...p, statuses: held.statuses }), statusAmt: held.statusAmt });
      return secret ? unseenPub(out, p) : out;
    }).map((o) => (masked && Duo.sideKey(match.players[o.id]) !== viewerId ? maskPub(o) : o)),
  };
}
// "มืดบอด": หมากของคนอื่นเหลือแค่ตำแหน่ง — สีขาว ไม่มีชื่อ/ภาพ/ตัวเลข
function maskPub(o) {
  return {
    ...o, masked: true, name: "", img: null, color: "#ffffff", teamId: null, position: null,
    hp: null, maxHp: null, armor: null, maxArmor: null, shield: null, skillPoints: -1, score: null, statuses: {}, statusAmt: {},
    character: { ...o.character, name: "", img: null }, duoOf: null, duoWith: null, sora: undefined, hikaru: undefined, echo: undefined, sliver: undefined, shadow: undefined, yuna: undefined, gray: undefined, gyro: undefined, diego: undefined, fern: undefined, valentine: undefined, celine: undefined, emiya: undefined, kazuma: undefined, inui: undefined, zect: undefined, roland: undefined, law: undefined, gil: undefined,
  };
}

// ผู้ชมมองไม่เห็นคนนี้ (ล่องหน/พุ่มหญ้า/ม่านแดง — ผู้ใช้ตัดสิน "ข้อมูลอื่นซ่อน"): ค่าที่เปลี่ยนได้ลับๆ ไม่ส่ง
//  (นักบินเปลี่ยนชิ้นส่วนระหว่างล่องหน = เลือด/แต้ม/แขนเปลี่ยน) · ค่าซ่อนเดียวกับ "ตาบอด"/"มืดบอด" ที่ client รับอยู่แล้ว
//  (null = แถบ "???" · skillPoints -1 · ข้อมูลเฉพาะตัวละคร undefined) · ภาพประจำตัวตั้งต้น (ไม่บอกร่าง)
//  ฮุค unseenLook(p) → { img, name } = หน้าตาที่คนมองไม่เห็นได้เห็นแทนภาพตั้งต้น (ไรเดอร์ ZECT: แปลงร่างแล้วเห็นร่าง Masked ไม่ใช่ภาพคน)
function unseenPub(o, p) {
  const hook = CHAR_HOOKS[p.characterId];
  // เจ้าหญิง Echo สวมร่างไรเดอร์ = ยังเป็นหน้าตา Echo (ไม่ใช่ร่าง Masked — ภาพไม่เปลี่ยนเด็ดขาด)
  const look = !CHAR_HOOKS.echo.mimicking(p) && hook && hook.unseenLook ? hook.unseenLook(p) : null;
  const character = look ? { ...o.character, img: look.img || o.character.img, cover: look.img || o.character.cover, name: look.name || o.character.name } : o.character;
  return {
    ...o, img: (look && look.img) || p.img, character, hp: null, maxHp: null, armor: null, maxArmor: null, shield: null, tempHp: 0, skillPoints: -1,
    statuses: {}, statusAmt: {}, skillLocks: undefined, iceHurt: undefined, iceLv: undefined,
    muimiEmergencyUses: undefined, muimiEmergencyUsed: undefined,
    sliver: undefined, echo: undefined, sora: undefined, hikaru: undefined, shadow: undefined, yuna: undefined, gray: undefined,
    // ไจโร: ลูกเหล็กบนพื้นยังเห็น (ไม่บอกตำแหน่งเจ้าของ) · ค่าอื่นซ่อน
    gyro: o.gyro ? { balls: o.gyro.balls, hand: null, golden: null, mounted: null, horseHp: null, horseCd: null, empowered: false, ultCd: null } : undefined,
    diego: undefined, celine: undefined, emiya: undefined, kazuma: undefined, inui: undefined, zect: undefined, law: undefined, giorno: undefined, otoya: undefined,
    // Ophy: วัตถุดิบที่ตก/ช่องพลังงานยังเห็น (อยู่บนพื้น) · ลำดับยาบนหัว/สถานะซ่อน
    ophy: o.ophy ? { queue: [], drops: o.ophy.drops, nodes: o.ophy.nodes } : undefined, morph: undefined, chaika: undefined,
    // กิลกาเมช: อาวุธที่ปักค้าง/ช่องที่สายฟ้าเล็ง/แนว Enuma Elish ยังเห็น (อยู่บนพื้น ไม่บอกตำแหน่งตัว) · ค่าอื่นซ่อน
    gil: o.gil ? { ea: false, wealth: null, wealthMax: o.gil.wealthMax, ammo: null, storm: o.gil.storm, warns: o.gil.warns, weapons: o.gil.weapons, charge: o.gil.charge ? { ...o.gil.charge } : null } : undefined,
    // เฟิร์น: คนที่มองไม่เห็นไม่รู้อะไรเลย (ไม่บอกว่าซ่อนเร้นอยู่ · ตัวนับ/คูลดาวน์ว่าง)
    fern: o.fern ? { conceal: false, count: null, need: null, empowered: false, boost: false, shieldCd: null, basicCd: null, boostCd: null, concealCd: null } : undefined,
    joshua: undefined, // โจชัว: มองไม่เห็น = ไม่รู้ร่างนกเพลิง/คูลดาวน์
    midoriya: undefined, // มิโดริยะ: มองไม่เห็น = ไม่รู้ Full Cowl/คูลดาวน์
    dino: undefined, // ดิเอโก้ อสูรกายดึกดำบรรพ์: มองไม่เห็น = ไม่รู้ร่าง/ความบ้าคลั่ง
    armstrong: undefined, // อาร์มสตรอง: มองไม่เห็น = ไม่รู้นาโน/ท่าสวน
    kim: undefined, // Bamboo-hatted Kim: มองไม่เห็น = ไม่รู้ Poise/เหรียญ/ท่า
    magna: undefined, // แม็กน่า: มองไม่เห็น = ไม่รู้ OverHeat/บอลไฟ
    shinra: o.shinra ? { ember: null, max: null, hero: 0, warm: 0, smolder: 0, latomCd: null } : undefined,
    actions: undefined,
  };
}
function broadcastState() {
  Colony.normalize(); // Colony: พิกัด x ทุกคนกลับเข้าช่วง 0..15 (กระดานต่อวงรอบ)
  for (const p of Object.values(match.players)) if (!p.duoOf && !p.summon) io.to(p.id).emit("state", buildStateFor(p.id)); // ตัวที่สองของระบบคู่ / ยูนิตที่ถูกเรียก ไม่มี socket
  if (spectatorCount() > 0) io.to("spectators").emit("state", spectatorState());
}
function broadcastPositions() {
  const taken = takenUniqueChars();
  const live = !lobby.pregameStateActive(); // แมตช์กำลังเล่นอยู่ = หน้าเลือกที่นั่งแสดงปุ่มชม
  for (const [sid, sock] of io.sockets.sockets) {
    sock.emit("positions", lobby.positionsFor(sid));
    sock.emit("takenChars", taken);
    sock.emit("matchLive", live);
  }
}
// ตัวละคร unique ที่มีคนเลือกไปแล้วในแมตช์นี้ (หน้าเลือกตัวละครใช้ปิดการ์ดไม่ให้เลือกซ้ำ)
function takenUniqueChars() {
  const ids = Object.values(match.players).filter((p) => !p.summon).flatMap((p) => [p.characterId, CHAR_HOOKS.echo.baseId(p)]); // + เจ้าหญิง Echo ที่สวมร่างอยู่
  const taken = new Set(ids.filter((id) => (CHAR_BY_ID[id] || {}).unique));
  // หมวด Boss (Master — GRID_PLAN §7.34): มีคนเลือกตัว Boss แล้ว = ตัว Boss ทุกตัวเลือกไม่ได้
  if (ids.some((id) => (CHAR_BY_ID[id] || {}).difficulty === "boss")) for (const c of Object.values(CHAR_BY_ID)) if (c.difficulty === "boss") taken.add(c.id);
  return [...taken];
}
// ผู้ชมมองไม่เห็นทั้งคนตีและเป้าของฉากตีนี้ (ม่านแดงของเคท — สู้กันข้างในคนนอกไม่เห็น)
function attackUnseen(viewer, card) {
  if (!viewer || !card || !card.byId || !card.targetId) return false;
  const by = match.players[card.byId], t = match.players[card.targetId];
  if (!by || !t) return false;
  return Visibility.hiddenFrom(viewer, by) && Visibility.hiddenFrom(viewer, t);
}

// ---------- เอฟเฟกต์บนกระดานที่ผู้ชมบางคนมองไม่เห็น (ม่านแดงของเคท — สู้กันข้างในคนนอกไม่เห็น) ----------
//  ไม่มีม่าน = ส่งทุกคนเหมือนเดิม · มีม่าน = ส่งรายผู้เล่น ตัดเหตุการณ์ที่มีคน/ช่องที่ผู้ชมคนนั้นมองไม่เห็น
const FX_POS_KEYS = ["at", "from", "to", "hitAt", "center"];
const FX_LIST_KEYS = ["path", "tiles"];
const FX_ID_KEYS = ["id", "by", "target"];
function fxHidden(viewer, ev) {
  if (!ev || typeof ev !== "object") return false;
  if (ev.kind === "storm") return false; // ร่ายม่าน — ทุกคนเห็นม่านปิดลง
  for (const k of FX_ID_KEYS) {
    const u = typeof ev[k] === "string" ? match.players[ev[k]] : null;
    if (u && Visibility.hiddenFrom(viewer, u)) return true;
  }
  if (Number.isFinite(ev.x) && Number.isFinite(ev.y) && Soot.tileHiddenFrom(viewer, ev)) return true;
  for (const k of FX_POS_KEYS) if (ev[k] && Soot.tileHiddenFrom(viewer, ev[k])) return true;
  for (const k of FX_LIST_KEYS) if (Array.isArray(ev[k]) && ev[k].some((t) => Soot.tileHiddenFrom(viewer, t))) return true;
  if (ev.carry && fxHidden(viewer, ev.carry)) return true;
  return false;
}
function fxFor(viewer, event, payload) {
  if (event === "iceFx") {
    const events = (payload.events || []).filter((e) => !fxHidden(viewer, e));
    return events.length ? { ...payload, events } : null;
  }
  if (event === "shadowFx" && payload && payload.kind === "stormTick") {
    const hits = (payload.hits || []).filter((h) => !fxHidden(viewer, h));
    return hits.length ? { ...payload, hits } : null;
  }
  return fxHidden(viewer, payload) ? null : payload;
}
function emitBoardFx(event, payload) {
  if (!(Soot.active() || Dim.active()) || (event !== "iceFx" && event !== "shadowFx")) { io.emit(event, payload); return; } // ม่านแดง / ชั้นมิติ = ตัดเหตุการณ์ที่ผู้ชมมองไม่เห็น
  for (const p of Object.values(match.players)) {
    if (p.duoOf || p.summon) continue;
    const out = fxFor(p, event, payload);
    if (out) io.to(p.id).emit(event, out);
  }
}
// ส่งเหตุการณ์ที่มีผู้กระทำ (ป้ายสกิล) — ผู้ชมที่มองไม่เห็นผู้กระทำ (อยู่ในม่านแดงคนละฝั่ง) ไม่ได้รับ
function emitVisible(event, payload, actor) {
  if (!(Soot.active() || Dim.active()) || !actor) { io.emit(event, payload); return; }
  for (const p of Object.values(match.players)) {
    if (p.duoOf || p.summon) continue;
    if (Visibility.hiddenFrom(p, actor)) continue;
    io.to(p.id).emit(event, payload);
  }
}

