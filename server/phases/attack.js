// การโจมตีปกติ: คำนวณดาเมจ (strike) + ลำดับบนกระดาน ตี → ตีสวน → ถอย (boardAttack)
//  ใครเรียกได้ตอนไหน (ตาเดิน/ระยะ) ตัดสินที่ phases/action.js — ไฟล์นี้แค่ลงผล
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  attackableTargets, attackSoundOf, computeAttackBase, strikeCard,
  estimateAttackOn, estimateHitOn, estimateCritOf, strike, skillStrike, skillDodge, doAttack, boardAttack,
  strikeDodgeRoll, skillDodgeRoll, accurateOf: (a) => accurateActive(a), // ระบบ parry (server/parry.js) ทอยหลบล่วงหน้า
});

const Element = require("../element");
const CHAR_HOOKS = require("../../characters/index");
const {
  statusAmtOf, poisonAtkPenalty, invertActive, accurateActive,
} = require("../../characters/_universal_status");
const { NETRAMANA_KILL_CHANCE, netramanaActive } = require("../../characters/_universal_status");
const Journey = require("../../characters/_journey");
const { ATTACKFX_TIME } = require("../constants");
const Board = require("../board");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const cutscene = require("../cutscene");
const action = require("./action");
const lobby = require("../lobby");
const timers = require("../timers");
const view = require("../view");
const Visibility = require("../visibility");
const Ice = require("../ice");
const Ride = require("../ride");
const Voice = require("../voice");

function attackableTargets(atkId) {
  const attacker = match.players[atkId];
  return combat.alivePlayers().filter((p) => p.id !== atkId && !combat.sameTeam(attacker, p));
}

// เสียงโจมตีปกติเฉพาะตัวละคร (คีย์ใน client/src/audio.js) — undefined = ใช้เสียง "attack" กลาง
function attackSoundOf(attacker) {
  if (!attacker) return undefined;
  const hook = CHAR_HOOKS[attacker.characterId];
  return hook && hook.attackSound ? hook.attackSound(attacker) : undefined; // มุยมิ (ดาบสะบั้น) · นักบินปริศนา · โซระ (มีด/ปืน)
}
// อัตราคริติคอลเฉพาะตัว (%) ของผู้ตี (ฮุค critPct — โซระ: ร่าง My-Th 20%) — รวมกับคริของสนามแล้วทอยครั้งเดียว
function ownCritPct(attacker) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  return ((hook && hook.critPct && hook.critPct(attacker)) || 0) + combat.auraCritOf(attacker) + require("../fodlan").critPct(attacker); // + Eos: Swords of the Wanderer // + คริจากผลของคนอื่น (ฮุค broadcast auraCrit — คุเรไน: ดนตรีในหัวใจ)
}
// ตัวคูณคริติคอลของผู้ตี (ฮุค critMult — เซลิน: ราชาดอกไม้ ×3) · ไม่มี = ×2
function critMultOf(attacker) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  const m = hook && hook.critMult ? Number(hook.critMult(attacker)) : 0;
  return m > 1 ? m : 2;
}
// หลบหลีกเฉพาะตัวของเป้า (%) (ฮุค ownEvade — เซลิน: ดาบเล็ก 5%) — ทอยแยกหลังสถานะหลบหลีก ก่อนช่องพุ่ม · แม่นยำเจาะได้
function ownEvadeOf(target) {
  const hook = target && CHAR_HOOKS[target.characterId];
  // + เครื่องรางขนนก (server/charms.js) หลบ +10%
  return ((hook && hook.ownEvade && Number(hook.ownEvade(target))) || 0) + require("../charms").evadeBonus(target);
}
// ลำแสงตีปกติ (ฮุค attackBeam ของตัวละคร) — ความยาวลำแสงเป็นช่อง · 0 = ตีแบบปกติ (พุ่งชน/ฟัน)
function attackBeamOf(attacker) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  return (hook && hook.attackBeam && hook.attackBeam(attacker)) || 0;
}

// ค่าจากฮุคแบบไม่มีพารามิเตอร์อื่น (ไม่มีฮุค/ไม่มีค่า = null)
function hookOf(attacker, name) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  return (hook && hook[name] && hook[name](attacker)) || null;
}

// ท่าตีปกติเฉพาะตัว (ฮุค attackStyle — Echo: คลื่นเสียง / ผมฟาด / ปาหิน ตามร่างและระยะ) · null = ตีแบบปกติ (พุ่งชน)
function attackStyleOf(attacker, target) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  if (!hook || !hook.attackStyle || !attacker.pos || !target || !target.pos) return null;
  return hook.attackStyle(attacker, Board.dist(Board.boxOf(attacker), Board.boxOf(target))) || null;
}

// สูตรคำนวณพลังโจมตีพื้นฐาน — ดึงออกมาจาก doAttack() ให้ทดสอบแยกได้ (ดู tests/computeAttackBase.test.js)
//  ตัวละครเติมพลังโจมตีของตัวเองผ่าน characters/<id>.js's damageBonus()/attackBaseOverride()
//  (ใส่ข้อมูลไว้แสดงผลใน ctx ได้ เช่น ctx.muimiTowerAtk)
function computeAttackBase(engine, attacker, target) {
  const hookCtx = {};
  const hook = engine.CHAR_HOOKS && engine.CHAR_HOOKS[attacker.characterId];
  const baseHook = (hook && hook.attackBaseOverride) ? hook.attackBaseOverride(engine, attacker, target, hookCtx) : 1;
  const hookBonus = (hook && hook.damageBonus) ? (hook.damageBonus(engine, attacker, target, hookCtx) || 0) : 0;

  const empowerAtk = (attacker.statuses.empower || 0) > 0;
  const cardAtkBonus = attacker.statusAmt.cardAtkBonus || 0; // การ์ดแดงครบ 3 ใบตอนเปิดไพ่

  // การเดินทาง: ป่าไม้ต้องสาป กลางวัน (ตีโดนแรงขึ้น +1) / จุดสิ้นสุดของโลก กลางคืน (ทุกคน +1) — ผลสนาม ungated
  const journeyAtkFx = Journey.attackBonus(engine);
  const journeyAtk = journeyAtkFx ? journeyAtkFx.amount : 0;
  // ช่องพิเศษ (GRID_PLAN §3.1): ยืนบนแท่นพลัง พลังโจมตี +1 — ungated ใครยืนก็ได้
  //  ตัวใหญ่ (Echo ขยายร่าง) ไม่ได้โบนัสจากช่องที่ยืน
  const terrainAtk = attacker.pos && action.sizeOf(attacker) <= 1 ? Board.terrainAtk(action.boardMap(), attacker.pos.x, attacker.pos.y) : 0;
  // ออร่าพลังโจมตีจากคนอื่น/ตัวเอง (ฮุค auraAtk(engine, attacker) → { amount, name } — ยูนะ: ร้อนแรงดังไฟ / คำอวยพรสุดท้าย) — ungated
  const auraAtkFx = [];
  for (const mod of CHAR_HOOKS.MODULES) {
    if (typeof mod.auraAtk !== "function") continue;
    const r = combat.runHook(mod, "auraAtk", engine, attacker);
    if (r && r.amount) auraAtkFx.push(r);
  }
  const auraAtk = auraAtkFx.reduce((n, r) => n + r.amount, 0);
  // Fodlan: ผลของด่าน (ถือศิลาตรา +1 — server/fodlan/stage5.js atkBonus) — ungated
  const fodlanAtk = require("../fodlan").atkBonus(attacker, target);
  const base = baseHook + hookBonus + journeyAtk + terrainAtk + auraAtk + fodlanAtk + (empowerAtk ? 1 : 0) + cardAtkBonus;
  return {
    base,
    empowerAtk, cardAtkBonus, journeyAtkFx, terrainAtk, auraAtkFx, fodlanAtk,
    ...hookCtx,
  };
}

// ทอยหลบจากช่องที่เป้ายืน (พุ่มดอกไม้สูง/ป่าทึบ — GRID_PLAN §3.1) → หลบพ้น = ข้อมูลช่อง { name, icon, pct } · ไม่พ้น/ไม่มี = null
//  ทอยเฉพาะตอนเป้ายืนบนช่องที่หลบได้ (ช่องอื่นไม่แตะ Math.random) · ผู้เรียกเช็ค "แม่นยำ" เอง
function terrainCoverDodge(target) {
  if (!target || !target.pos || action.sizeOf(target) > 1) return null; // ตัวใหญ่หลบในพุ่มไม่ได้
  if (require("../flora").hostileUnder(target)) return null; // พุ่มของเซลินไม่ให้หลบหลีกกับศัตรูของเธอ (ผู้ใช้ 2026-12-08)
  const cover = Board.terrainEvade(action.boardMap(), target.pos.x, target.pos.y);
  return cover && Math.random() * 100 < cover.pct ? cover : null;
}

// ประเมินพลังโจมตีปกติที่ attacker จะฟาดใส่ target ได้ (engine.attackPowerAgainst)
//  อ่านจากท่อเดียวกับการโจมตีจริง (computeAttackBase) แต่เป็นแค่ "ค่าประเมิน" — โบนัสที่ตัดสินตอนตีจริง
//  (สังหารทันที/หลบหลีก/ลดดาเมจฝั่งรับ) ไม่ถูกนับ · ห่อ try/catch กันโค้ดตัวละครพัง
function estimateAttackOn(attacker, target) {
  try {
    const hook = CHAR_HOOKS[attacker.characterId];
    const morphHit = require("../morph").strikeDamage(attacker); // ไก่ (น้ำยาแปลงร่างของ Ophy): ตีปกติ 1 ตายตัว
    const fixed = morphHit != null ? morphHit : hook && hook.fixedStrikeDamage ? hook.fixedStrikeDamage(engine, attacker, target, { estimate: true }) : null;
    if (Number.isFinite(fixed)) return Math.max(0, fixed);
    const c = computeAttackBase(engine, attacker, target);
    const mult = (hook && hook.strikeMult && hook.strikeMult(attacker)) || 1;
    return Math.max(0, Math.min((c.base || 0) * mult, combat.damageCapOf(attacker, "strike"))); // เพดานของผู้ตี (ยูนะขี่อยู่ ≤ 2 · อรชุน ≤ 4)
  } catch { return null; }
}

// ประเมินโอกาสตีปกติ "โดน" (%) — อ่านด่านพลาดเดียวกับ strike() ตามลำดับ แต่ไม่ทอย/ไม่แตะสถานะ
//  แม่นยำ = 100 (เจาะการหลบหลีกทุกแบบ) · ไม่งั้นคูณโอกาสรอดแต่ละด่าน:
//  หลบหลีกของเป้า (statusAmt หรือ 100%) × ช่องที่เป้ายืน (พุ่มดอกไม้สูง/ป่าทึบ) × ป่าไม้ต้องสาปกลางวัน
//  ไม่นับเนตรมณะ (สังหารทันทีไม่ใช่การพลาด) · คืนจำนวนเต็ม 0–100 · พัง = null
function estimateHitOn(attacker, target) {
  try {
    if (accurateActive(attacker)) return 100;
    if (combat.firstHook("dodgeSure", engine, target)) return 0; // หลบได้แน่นอน (โจรุโน่: จงกำเนิดใหม่) — ไม่ใช้ผล
    const pct = (v) => Math.min(100, Math.max(0, Number(v) || 0));
    const evadePct = (target.statuses.evade || 0) > 0 ? pct(statusAmtOf(target, "evade") || 100) : 0;
    const cover = target.pos && action.sizeOf(target) <= 1 && !require("../flora").hostileUnder(target) ? Board.terrainEvade(action.boardMap(), target.pos.x, target.pos.y) : null;
    const coverPct = cover ? pct(cover.pct) : 0;
    const missPct = pct(Journey.attackMissPct(engine));
    const ownPct = pct(ownEvadeOf(target));
    const hit = (100 - evadePct) * (100 - ownPct) * (100 - coverPct) * (100 - missPct) / 1000000;
    return Math.round(hit);
  } catch { return null; }
}

// ประเมินโอกาสคริติคอล (%) ของตีปกติ — อัตราเดียวกับที่ Journey.applyCrit ใช้ใน strike() (สนาม + คริเฉพาะตัว)
//  ไม่ทอย · คืนจำนวนเต็ม 0–100 · พัง = null
function estimateCritOf(attacker, target) {
  try {
    return Math.round(Math.min(100, Math.max(0, Journey.critBonus(engine) + ownCritPct(attacker))));
  } catch { return null; }
}

// เสียงพากย์ในการตีปกติ: ตีบนกระดาน = รอเล่นตอนฉากตีเริ่ม (หลังคลิปก่อนฉากตี — กฎผู้ใช้ 2026-11-03 ห้ามเสียงตัดหน้า/ซ้อนวีดีโอ)
//  match.voiceHold ตั้งที่ boardAttack · ปล่อยใน playAttackCard (show) · ตีแบบไม่มีกระดาน (doAttack) = เล่นทันที
function voiceAt(p, event) {
  if (match.voiceHold) match.voiceHold.push([p, event]);
  else Voice.play(p, event);
}
function flushVoices() {
  const list = match.voiceHold || [];
  match.voiceHold = null;
  for (const [p, event] of list) Voice.play(p, event);
  flushFxHold();
}
// เสียง/เอฟเฟกต์บนกระดานที่เกิดระหว่างคิดผลตีปกติ (ปฏิกิริยาธาตุ · ตกรอบ ฯลฯ) — พักไว้ตั้งแต่ boardAttack ปล่อยตอนฉากตีเริ่ม (show)
//  มีคลิปก่อนฉาก (preAttackClip — ไจกะ: shoot) = ปล่อยหลังคลิปจบ ไม่ซ้อนวีดีโอ (กฎผู้ใช้ 2026-11-03 · ย้ำ 2026-12-03)
function flushFxHold() {
  const list = match.fxHold || [];
  match.fxHold = null;
  for (const [kind, a, b, c] of list) {
    if (kind === "sfx") engine.sfx(a, b, c);
    else engine.boardFx(a, b);
  }
}
// ลงผลการตีปกติ 1 ครั้ง (ใช้ทั้งตีและตีสวน) — คืน { dmg, dodge, kill, skills }
//  ไม่แตะ gameState/ตัวจับเวลา (คนเรียกจัดฉากเอง) · counter = ตีสวน (ข้อความ log ต่างกันเท่านั้น)
function strike(attacker, target, { counter = false } = {}) {
  if (!match.effectSourceId) return combat.withEffectSource(attacker, () => strike(attacker, target, { counter }));
  // ในฉากตีปกติ (combat.reflectBack: สะท้อนแสดงเป็นป้ายฉากตี · ผู้ตีที่ตายล้างช่องหลังฉาก)
  match.strikeDepth = (match.strikeDepth || 0) + 1;
  try { return strikeBody(attacker, target, counter); }
  finally { match.strikeDepth--; }
}
// ทอยด่านหลบของตีปกติ (หลบแน่นอนจากผลคนอื่น → หลบหลีก → หลบเฉพาะตัว → ช่องพิเศษ) → ผลฉากหลบ หรือ null = หลบไม่พ้น
//  แยกออกมาให้ระบบ parry (server/parry.js) ทอยก่อนถามปัด — ผลเก็บไว้ใช้ตอนตีจริง (Parry.takeDodge) ไม่ทอยซ้ำ
function strikeDodgeRoll(attacker, target, verb, accurate) {
  // หลบได้แน่นอนจากผลของคนอื่น (broadcast grantedDodge(engine, เป้า, ผู้ตี) → { name, img } — โจรุโน่: จงกำเนิดใหม่ 1 ครั้ง) · แม่นยำเจาะได้
  const granted = !accurate && combat.firstHook("grantedDodge", engine, target, attacker);
  if (granted) {
    match.lastLog.push(`💨 ${target.name} ${granted.name} — หลบการ${verb}ของ ${attacker.name}`);
    return { dmg: 0, dodge: true, kill: false, skills: [{ name: granted.name, img: granted.img || null, by: target.name, color: lobby.colorOf(target), side: "def" }] };
  }
  // หลบหลีก (สถานะ Universal): หลบการโดนโจมตีตาม % ที่ระบุ (ไม่ระบุ = 100%)
  //  ทอยทุกครั้งที่ถูกโจมตีตลอดเทิร์นที่ติดอยู่ — ไม่มีอะไรถูกใช้หมด (หมดอายุตามเทิร์นที่ endTurn)
  if (!accurate && (target.statuses.evade || 0) > 0) {
    const evadePct = statusAmtOf(target, "evade") || 100;
    if (Math.random() * 100 < evadePct) {
      match.lastLog.push(`💨 หลบหลีก! ${target.name} หลบการ${verb}ของ ${attacker.name} ได้ (${evadePct}%)`);
      return {
        dmg: 0, dodge: true, kill: false,
        skills: [{ name: `หลบหลีก (${evadePct}%)`, img: null, by: target.name, color: lobby.colorOf(target), side: "def" }],
      };
    }
    match.lastLog.push(`💨 ${target.name} พยายามหลบ (${evadePct}%) แต่ไม่พ้น — การโจมตีดำเนินต่อ`);
  }
  // หลบหลีกเฉพาะตัว (ฮุค ownEvade — เซลิน: ดาบเล็ก 5%) · ทอยเฉพาะตัวที่มี (ไม่แตะ Math.random ของคนอื่น)
  const ownEvade = accurate ? 0 : ownEvadeOf(target);
  if (ownEvade > 0 && Math.random() * 100 < ownEvade) {
    match.lastLog.push(`💨 ${target.name} หลบการ${verb}ของ ${attacker.name} ได้ (${ownEvade}%)`);
    return {
      dmg: 0, dodge: true, kill: false,
      skills: [{ name: `หลบหลีก ${ownEvade}%`, img: null, by: target.name, color: lobby.colorOf(target), side: "def" }],
    };
  }
  // ช่องพิเศษ (GRID_PLAN §3.1): เป้ายืนในพุ่มดอกไม้สูง/ป่าทึบ หลบได้อีก 20% (ทอยแยกหลังสถานะหลบหลีก · แม่นยำเจาะได้)
  const cover = !accurate && terrainCoverDodge(target);
  if (cover) {
    match.lastLog.push(`${cover.icon} ${target.name} หลบการ${verb}ของ ${attacker.name} ใน${cover.name}ได้ (${cover.pct}%)`);
    return {
      dmg: 0, dodge: true, kill: false,
      skills: [{ name: `${cover.name} — หลบหลีก ${cover.pct}%`, img: null, by: target.name, color: lobby.colorOf(target), side: "def" }],
    };
  }

  return null;
}
function strikeBody(attacker, target, counter) {
  const verb = counter ? "ตีสวน" : "โจมตี";
  attacker.didAttackRound = true;
  voiceAt(attacker, "strike"); // เสียงพากย์ตอนตี (server/voice.js — ไจโร: hit_1–3)
  Ride.onAttacked(target, attacker); // ถูกตีปกติ (รวมหลบพ้น) = คนที่ขี่อยู่บนหลังร่วง (server/ride.js)
  combat.notifyAttacked(target, attacker, "strike"); // ฮุคของเป้า onAttacked (เฟิร์น: กันการโจมตี / หลุดซ่อนเร้นมานา) — ก่อนทอยหลบ
  // "แม่นยำ" (บัฟ Universal): เจาะการหลบหลีกทุกแบบของเป้าหมาย (โล่กันครั้งยังกันได้ตามปกติ)
  //  match.strikeSure = ผู้ตีที่ผ่านด่านหลบมาแล้ว (เฟรดดี้: ชนะมินิเกมประตู) — ข้ามทุกด่านหลบเหมือนแม่นยำ
  const accurate = accurateActive(attacker) || (!counter && match.strikeSure === attacker.id);

  // ทอยหลบ — ระบบ parry ทอยไว้ก่อนถามปัดแล้ว = ใช้ผลนั้น (server/parry.js) · ไม่งั้นทอยตอนนี้
  const preDodge = counter ? undefined : require("../parry").takeDodge(attacker, target);
  const dodged = preDodge !== undefined ? preDodge : strikeDodgeRoll(attacker, target, verb, accurate);
  if (dodged) { target.wasAttacked = true; return dodged; } // patch 2.1.3.5: ถูกโจมตีไม่ได้แต้มสกิลอีกต่อไป (แม้หลบพ้น)
  // ปัดป้องด้วยการ์ด (server/parry.js): เป้าปัดการกระทำนี้แล้ว = ไม่โดนผลใดๆ ของการตี (ทุกฮิตของการกระทำนี้) · ตีสวนไม่ถูกปัด
  const parried = counter ? null : require("../parry").strikeParried(attacker, target);
  if (parried) { target.wasAttacked = true; return parried; }

  // ผลก่อนการตีลง (ฮุค beforeStrikeHit ของผู้ตี — เรียวกิ: รากฐานจิตลบบัฟ/ตัดผลสกิลของเป้าก่อนดาเมจ/สังหาร) → ชื่อป้ายฉากตี
  const preHook = CHAR_HOOKS[attacker.characterId];
  const preFx = preHook && preHook.beforeStrikeHit ? combat.runHook(preHook, "beforeStrikeHit", engine, attacker, target, { counter }) || [] : [];
  const preSkills = preFx.map((name) => ({ name, img: view.displayImg(attacker), by: attacker.name, color: lobby.colorOf(attacker), side: "atk" }));

  // ---------- "เนตรมณะ" (สถานะ Universal patch 2.2.7) + โอกาสสังหารทันทีเฉพาะตัวละคร (ฮุค killChance) ----------
  //  ติดเนตรมณะ = ทอยครั้งเดียวด้วยโอกาสรวม (เรียวกิ: 20% + 5% = 25% — ผู้ใช้สั่ง "ต้องรวมกัน") · ไม่ติด = ทอยตามฮุค (Echo 10 ระดับ 5%)
  const hookKill = CHAR_HOOKS[attacker.characterId] && CHAR_HOOKS[attacker.characterId].killChance
    ? CHAR_HOOKS[attacker.characterId].killChance(attacker) : 0;
  const netra = netramanaActive(attacker);
  const killPct = (netra ? NETRAMANA_KILL_CHANCE : 0) + (hookKill > 0 ? hookKill : 0);
  if (killPct > 0 && Math.random() < killPct) {
    const at = target.pos ? { ...target.pos } : null;
    combat.instantDeath(target);
    target.wasAttacked = true;
    const pctTxt = `${Math.round(killPct * 100)}%`;
    if (netra) {
      if (!target.alive) match.lastLog.push(`👁️✨💀 เนตรมณะ — ${attacker.name} มองทะลุความตายของ ${target.name} (โอกาส ${pctTxt}) — สังหารทันที!`);
      else match.lastLog.push(`👁️✨💀 เนตรมณะ — ${attacker.name} มองทะลุความตายของ ${target.name} — แต่ ${target.name} รอดไปได้!`);
    } else {
      match.lastLog.push(!target.alive
        ? `💀 ${attacker.name} สังหาร ${target.name} ทันที (โอกาส ${pctTxt})`
        : `💀 ${attacker.name} พยายามสังหาร ${target.name} ทันที — แต่ ${target.name} รอดไปได้!`);
    }
    // ฉากสังหารเฉพาะตัว (ฮุค onInstaKill — เรียวกิ: ร่างแยกสองซีก → กองเลือด) · at = ช่องของเป้าก่อนตาย
    if (!target.alive && preHook && preHook.onInstaKill) combat.runHook(preHook, "onInstaKill", engine, attacker, target, at, "strike");
    return {
      dmg: 0, dodge: false, kill: !target.alive,
      skills: [...preSkills, { name: netra ? "เนตรมณะ — สังหารทันที" : `สังหารทันที (${pctTxt})`, img: null, by: attacker.name, color: lobby.colorOf(attacker), side: "atk" }],
    };
  }

  // การเดินทาง (ป่าไม้ต้องสาป กลางวัน): โจมตีพลาด 40% — ฝั่งผู้ตีพลาดเอง แต่ "แม่นยำ" ก็เจาะได้เหมือนด่านหลบ
  const miss = !accurate && Journey.tryAttackMiss(engine, attacker, target);
  if (miss) return { dmg: 0, dodge: true, kill: false, skills: [...preSkills, { ...miss, by: attacker.name, color: lobby.colorOf(attacker), side: "atk" }] };

  const atkCtx = computeAttackBase(engine, attacker, target);
  let { base } = atkCtx;
  const { empowerAtk, cardAtkBonus, journeyAtkFx, terrainAtk, muimiTowerAtk, auraAtkFx } = atkCtx;
  // ผกผัน (สถานะ Universal patch 2.2.1): โบนัสพลังโจมตีที่ควรได้ กลับกลายเป็นลดพลังโจมตีแทน (คำนวณรอบเพดานฐาน 1 หน่วย)
  if (invertActive(attacker)) base = Math.max(0, 1 - (base - 1));
  // ดาเมจตายตัวของตีปกติ (ฮุค fixedStrikeDamage — เอมิลิโกะ เครื่องดูดฝุ่น: เท่าระยะ) = ไม่รับบัฟ/ดีบัฟฝั่งผู้ตี ไม่ติดคริติคอล
  //  (คุ้มครอง/ขัดแย้ง/เปราะบางของเป้ายังมีผล)
  const fixedHook = CHAR_HOOKS[attacker.characterId];
  const morphHit = require("../morph").strikeDamage(attacker); // ไก่ (น้ำยาแปลงร่างของ Ophy — server/morph.js): ตีปกติ 1 ตายตัว
  const fixed = morphHit != null ? morphHit : fixedHook && fixedHook.fixedStrikeDamage ? fixedHook.fixedStrikeDamage(engine, attacker, target, { counter }) : null; // counter = ตีสวน (ออพติมัส ไพร์ม: ฟันสวน 2)
  const isFixed = Number.isFinite(fixed);
  let dmg = isFixed ? fixed : base;
  // เสริมพลัง / อ่อนแอ (สถานะพื้นฐาน patch 2.0.8): เพิ่ม/ลดดาเมจที่ทำได้ตามจำนวนที่ระบุ
  const mightAtk = isFixed ? 0 : statusAmtOf(attacker, "might");
  if (mightAtk > 0) dmg += mightAtk;
  //  "พิษร้าย" หักพลังโจมตีเหมือน "อ่อนแอ" — ซ้อนกันได้ จึงรวมกันก่อนหักทีเดียว
  const weakAtk = isFixed ? 0 : statusAmtOf(attacker, "weak") + poisonAtkPenalty(attacker);
  if (weakAtk > 0) dmg = Math.max(0, dmg - weakAtk);
  dmg = Math.max(0, dmg); // พลังโจมตีติดลบ (การกัดกินของเค็นโซ — ออร่าค่าลบ) = 0 ไม่ใช่ดาเมจติดลบ
  // คุ้มครอง (สถานะพื้นฐาน): ความเสียหายที่ได้รับลดลงตามจำนวนที่ระบุ (ไม่ระบุ = 1)
  const guardAmt = (target.statuses.guard || 0) > 0 ? (statusAmtOf(target, "guard") || 1) : 0;
  if (guardAmt > 0) dmg = Math.max(0, dmg - guardAmt);
  // ขัดแย้ง (discord, สถานะพื้นฐาน): ความเสียหายที่ได้รับ +1
  const discord = (target.statuses.discord || 0) > 0;
  if (discord) dmg += 1;
  // เปราะบาง (สถานะพื้นฐาน patch 2.0.8): ความเสียหายที่ได้รับเพิ่มตามจำนวนที่ระบุ
  const fragileAmt = statusAmtOf(target, "fragile");
  if (fragileAmt > 0) dmg += fragileAmt;
  // การเดินทาง (อาณาจักรน้ำแข็ง กลางวัน): คริติคอล 20% ×2
  const journeyCritFx = {};
  if (!isFixed) dmg = Journey.applyCrit(engine, attacker, dmg, journeyCritFx, ownCritPct(attacker), critMultOf(attacker));
  // ตัวคูณดาเมจตีปกติครั้งนี้ (ฮุค strikeMult — คาซุมะ: Straight Flush ×2) · ใช้หลังคริ ก่อนเพดาน
  if (!isFixed && fixedHook && fixedHook.strikeMult) dmg *= fixedHook.strikeMult(attacker) || 1;
  // เพดานความเสียหายของผู้ตี (ฮุค damageCap — ยูนะขี่อยู่ไม่เกิน 2) — ท่อดาเมจตัดซ้ำหลังออร่าอีกชั้น
  dmg = Math.min(dmg, combat.damageCapOf(attacker, "strike"));
  // เป้ากันการโจมตีครั้งนี้ทั้งก้อน (ฮุค blocksAttack — เฟิร์น: ผู้เชี่ยวชาญเวทมนต์พื้นฐาน) = ฉากตีขึ้น 0 + ป้ายฝั่งป้องกัน
  const blockFx = combat.attackBlocked(target, attacker);
  if (blockFx) dmg = 0;
  // ตีปกติทะลุเกราะ (ฮุค strikePierces(engine, ผู้ตี, เป้า) → true — เฟิร์น: Zoltraak ครั้งที่ 6 · ทุกคนในแนว) = ข้ามเกราะเข้าเลือด (โล่ยังกัน)
  const pierceHook = CHAR_HOOKS[attacker.characterId];
  const pierce = !!(pierceHook && pierceHook.strikePierces && combat.runHook(pierceHook, "strikePierces", engine, attacker, target)) || require("../fodlan").strikePierces(attacker, target); // Eos: Katana of the Warrior

  const shieldBefore = target.shield;
  match.lastReflect = null;
  // ธาตุของตีปกติ/ตีสวน (ฮุค attackElement · server/element.js) — คราบ/ปฏิกิริยาลงในท่อดาเมจ
  const strikeEl = Element.attackElementOf(attacker, { counter, target });
  match.elemLast = null;
  // ตีครั้งนี้ติดคริ = โบนัสปฏิกิริยาเร่ง (ทวีกระแส/แผ่ขยาย +2) คูณคริด้วย (ผู้ใช้ 2026-12-08 — element.catalyze อ่าน match.elemCritMult)
  match.elemCritMult = journeyCritFx.crit ? (journeyCritFx.mult || 2) : 1;
  const capN = fixedHook && fixedHook.strikeTotalCap ? fixedHook.strikeTotalCap(attacker) : null;
  match.strikeCap = Number.isFinite(capN) ? { cap: capN, used: {} } : null;
  try {
    Element.withElement(strikeEl, () => {
      if (pierce) combat.dealDirect(target, dmg, true);
      else combat.dealMixed(target, dmg, true); // กฎปกติ: ลดเกราะก่อน ถ้าไม่มีเกราะจึงเข้าเลือดจริง
    });
  } finally { match.elemCritMult = 1; match.strikeCap = null; }
  const reaction = Element.takeReaction();
  // เป้าสะท้อนความเสียหายกลับ (combat.reflectBack — โจรุโน่: ต้นตอแห่งชีวิต) = ฉากตีขึ้น 0 + ป้ายฝั่งป้องกัน
  const reflected = match.lastReflect && match.lastReflect.byId === target.id ? match.lastReflect : null;
  match.lastReflect = null;
  if (reflected) dmg = 0;
  // มุยมิ: ดาบสะบั้นที่แท้จริง / ใจที่ไม่ยอมแพ้ ฟื้นฟูเมื่อโจมตีปกติ (การตี 1 ครั้งได้ครั้งเดียว)
  const muimiAttackFx = CHAR_HOOKS.muimi.onAttackLanded(engine, attacker);
  // เสริมพลัง (empower): ใช้แล้วหมดไปทันทีเมื่อได้โจมตี
  if (empowerAtk) {
    delete attacker.statuses.empower;
    match.lastLog.push(`💪 ${attacker.name} เสริมพลัง — การโจมตีนี้ +1 (บัฟหมดลง)`);
  }
  target.wasAttacked = true;
  voiceAt(target, "struck"); // เสียงพากย์ตอนโดนตี (ไจโร: hitby_1 · โจรุโน่)
  match.lastLog.push(`${attacker.name} ${verb} ${target.name} -${dmg} (${pierce ? "ทะลุเกราะ" : "ลดเกราะก่อน"})`);
  // ผลเมื่อตีปกติลงเฉพาะตัวละคร (ฮุค onStrikeLanded — ไรโด ฮิคารุ: ติดสถานะตามร่าง) → ชื่อป้ายในฉากตี
  const landedHook = CHAR_HOOKS[attacker.characterId];
  const landedRaw = landedHook && landedHook.onStrikeLanded && target.alive ? landedHook.onStrikeLanded(engine, attacker, target, { counter }) : null;
  // ชื่อป้ายต้องเป็น array — สตริงเดี่ยว (โอเบรอน 6.6.1) ถูก client แตกเป็นตัวอักษรทีละแถว
  const landedFx = Array.isArray(landedRaw) ? landedRaw : typeof landedRaw === "string" && landedRaw ? [landedRaw] : [];
  if (!counter && dmg > 0 && attacker.pos && target.pos) require("../charms").onStrikeHit(attacker, target, Board.dist(Board.boxOf(attacker), Board.boxOf(target))); // เครื่องรางหนาม: โดนตีประชิด = ผู้ตีเสียหาย 1
  if (!counter && target.alive) require("../fodlan").onStrikeLanded(attacker, target); // Eos: อาวุธจักรพรรดิ (ฟื้นเกราะ/ผลัก/สตั้น/แทงทะลุ …)
  // เลือดหมดจากการตี = ตกรอบทันที (เดิมกวาดตอนจบเทิร์น — บนกระดานคนตายต้องหายจากช่องก่อนตีสวน/คนถัดไป)
  if (target.alive && target.hp <= 0) {
    combat.instantDeath(target);
    if (!target.alive) match.lastLog.push(`💀 ${target.name} เลือดจริงหมด ตกรอบ!`);
  }

  // สกิลที่มีผลกับการโจมตีครั้งนี้ (โชว์ใต้อนิเมชัน แยกฝั่งชัดเจน: atk = ฝั่งโจมตี | def = ฝั่งป้องกัน)
  const fxSkills = [];
  const addFx = (x, side) => { if (x) fxSkills.push({ ...x, side }); };
  const atkFx = (name, img = view.displayImg(attacker)) => addFx({ name, img, by: attacker.name, color: lobby.colorOf(attacker) }, "atk");
  const defFx = (name, img = view.displayImg(target)) => addFx({ name, img, by: target.name, color: lobby.colorOf(target) }, "def");
  if (journeyAtkFx) atkFx(journeyAtkFx.name, null);
  if (terrainAtk > 0) atkFx(`แท่นพลัง +${terrainAtk}`, null);
  for (const r of auraAtkFx || []) atkFx(r.name, r.img || null);
  // ป้ายโบนัสเฉพาะตัวของผู้ตี (ฮุค attackFxNames — โซระ: มีด +1)
  {
    const hook = CHAR_HOOKS[attacker.characterId];
    if (hook && hook.attackFxNames) for (const name of hook.attackFxNames(attacker, atkCtx)) atkFx(name);
  }
  for (const name of landedFx) atkFx(name);
  if (reaction) atkFx(`${Element.ELEMENTS[reaction.a].icon}${Element.ELEMENTS[reaction.b].icon} ${reaction.name}`, null);
  if (journeyCritFx.crit) atkFx(`คริติคอล ×${journeyCritFx.mult || 2} (${journeyCritFx.pct}%)`, null);
  if (accurate) atkFx("แม่นยำ — เจาะการหลบหลีก");
  if (empowerAtk) atkFx("เสริมพลัง +1");
  if (cardAtkBonus > 0) atkFx(`การ์ดแดงครบ 3 ใบ +${cardAtkBonus}`); // ระบบกองการ์ดกลาง
  if (mightAtk > 0) atkFx(`เสริมพลัง +${mightAtk}`);
  if (weakAtk > 0) atkFx(`อ่อนแอ -${weakAtk}`);
  if (muimiTowerAtk > 0) atkFx(`ดาบสะบั้นที่แท้จริง — พลังโจมตี +${muimiTowerAtk}`, CHAR_HOOKS.muimi.IMG.skill3);
  if (muimiAttackFx) atkFx(
    muimiAttackFx.mode === "tower"
      ? `ดาบสะบั้นที่แท้จริง — ฟื้นพลังชีวิต +${muimiAttackFx.hp} · แต้มสกิล +${muimiAttackFx.sp}`
      : `ใจที่ไม่ยอมแพ้ — ฟื้นพลังชีวิต +${muimiAttackFx.hp} · แต้มสกิล +${muimiAttackFx.sp}${muimiAttackFx.cd ? ` · คูลดาวน์ท่าไม้ตาย -${muimiAttackFx.cd}` : ""}`,
    muimiAttackFx.mode === "tower" ? CHAR_HOOKS.muimi.IMG.skill3 : CHAR_HOOKS.muimi.IMG.base,
  );
  if (blockFx) defFx(blockFx.name, blockFx.img || view.displayImg(target));
  if (reflected) defFx(`${reflected.name} — สะท้อน ${reflected.n}`, reflected.img || view.displayImg(target));
  if (shieldBefore > target.shield) defFx("โล่ป้องกัน (กันความเสียหาย)", null);
  if (guardAmt > 0) defFx(`คุ้มครอง (ความเสียหายลด ${guardAmt})`);
  if (discord) defFx("ขัดแย้ง (+1 ดาเมจ)");
  if (fragileAmt > 0) defFx(`เปราะบาง (+${fragileAmt} ดาเมจ)`);

  return { dmg, dodge: false, kill: !target.alive, crit: !!journeyCritFx.crit, skills: [...preSkills, ...fxSkills] };
}

// ดาเมจจากสกิลที่ "ตีด้วยพลังโจมตี" (เช่นคลื่นดาบของมุยมิ) — ไม่ทะลุอะไรเลย (GRID_PLAN §7.3):
//  หลบหลีกหลบได้ (แม่นยำเจาะได้) · คุ้มครองลด · ขัดแย้ง/เปราะบางเพิ่ม · เกราะ/โล่รับก่อน (dealMixed)
//  ต่างจากตีปกติ: ไม่นับเป็นการโจมตีปกติ (ไม่ตีสวน · ไม่ใช้เสริมพลัง · ไม่ติดผลตีปกติของตัวละคร · ไม่มีเนตรมณะ/ป่าพลาดเป้า)
//  opts.bonus = ดาเมจเพิ่มตามท่า (โรลันด์: ค่าบนการ์ด) · opts.sure = ผ่านด่านหลบมาแล้ว · คืน { dmg, dodge, kill }
function skillStrike(attacker, target, reason, opts = {}) {
  target.wasAttacked = true; // โดนสกิลแบบตีนับว่าถูกโจมตี (แม้หลบพ้น — แบบเดียวกับตีปกติ)
  if (!opts.sure && skillDodge(attacker, target, reason)) return { dmg: 0, dodge: true, kill: false };
  // เป้ากันการโจมตีนี้ทั้งก้อน (ฮุค blocksAttack — เฟิร์น: ผู้เชี่ยวชาญเวทมนต์พื้นฐาน)
  const blockFx = combat.attackBlocked(target, attacker);
  if (blockFx) {
    match.lastLog.push(`🛡️ ${target.name} ${blockFx.name} — กัน${reason}ของ ${attacker.name}`);
    return { dmg: 0, dodge: false, kill: false, blocked: true };
  }
  const atkCtx = computeAttackBase(engine, attacker, target);
  let base = atkCtx.base - (atkCtx.empowerAtk ? 1 : 0); // เสริมพลังใช้กับตีปกติเท่านั้น
  if (invertActive(attacker)) base = Math.max(0, 1 - (base - 1));
  let dmg = base + (opts.bonus || 0) + statusAmtOf(attacker, "might");
  // คริติคอลของสกิล (opts.critMult — ผู้เรียกทอยเอง): คูณหลังโบนัสท่า (เช่น กิมหมวกไผ่)
  if (opts.critMult > 1) { dmg *= opts.critMult; match.lastLog.push(`💥 ${reason} คริติคอล ×${opts.critMult}`); }
  dmg = Math.max(0, dmg - (statusAmtOf(attacker, "weak") + poisonAtkPenalty(attacker)));
  const guardAmt = (target.statuses.guard || 0) > 0 ? (statusAmtOf(target, "guard") || 1) : 0;
  dmg = Math.max(0, dmg - guardAmt);
  if ((target.statuses.discord || 0) > 0) dmg += 1;
  dmg += statusAmtOf(target, "fragile");
  dmg = Math.min(dmg, combat.damageCapOf(attacker)); // เพดานของผู้ลงมือ (อรชุน: ท่าไม้ตาย ≤ 6)
  if (opts.pierce) combat.dealDirect(target, dmg, true); else combat.dealMixed(target, dmg, true); // opts.pierce = ทะลุเกราะ (ลงเลือดตรง · โล่ยังรับ)
  match.lastLog.push(`${attacker.name} ${reason} → ${target.name} -${dmg} (ลดเกราะก่อน)`);
  if (target.alive && target.hp <= 0) {
    combat.instantDeath(target);
    if (!target.alive) match.lastLog.push(`💀 ${target.name} เลือดจริงหมด ตกรอบ!`);
  }
  if (!target.alive) target.pos = null;
  return { dmg, dodge: false, kill: !target.alive };
}

// ทอยหลบสกิลที่หลบได้: หลบหลีก (สถานะ) แล้วช่องที่ยืน (พุ่มดอกไม้สูง/ป่าทึบ) · แม่นยำเจาะได้ → true = หลบพ้น (บันทึก log ให้)
//  skillStrike ใช้ · ดาเมจสกิลตายตัวที่สเปกบอกว่า "หลบได้" เรียกตรง (engine.skillDodge — โซระ: Mouse Separade)
function skillDodge(attacker, target, reason) {
  combat.notifyAttacked(target, attacker, "skill"); // ถูกสกิลโจมตี (รวมหลบพ้น) — ฮุคของเป้า onAttacked ก่อนทอยหลบ
  // ระบบ parry (server/parry.js): ทอยหลบไว้ก่อนถามปัดแล้ว = ใช้ผลนั้น · ปัดสกิลนี้แล้ว = ไม่โดน (นับเหมือนหลบพ้น — ไม่โดนดาเมจ/ผลัก/สถานะ)
  const Parry = require("../parry");
  const pre = Parry.takeSkillDodge(attacker, target);
  if (pre === true) return true;
  if (Parry.skillParried(attacker, target, reason)) return true;
  if (pre === false) return false;
  return skillDodgeRoll(attacker, target, reason);
}
// ทอยด่านหลบของสกิล (ไม่รวม notifyAttacked) — skillDodge ใช้ · ระบบ parry ทอยล่วงหน้าก่อนถามปัด
function skillDodgeRoll(attacker, target, reason) {
  if (accurateActive(attacker)) return false;
  const granted = combat.firstHook("grantedDodge", engine, target, attacker); // จงกำเนิดใหม่ (โจรุโน่)
  if (granted) {
    match.lastLog.push(`💨 ${target.name} ${granted.name} — หลบ${reason} ได้`);
    return true;
  }
  if ((target.statuses.evade || 0) > 0) {
    const evadePct = statusAmtOf(target, "evade") || 100;
    if (Math.random() * 100 < evadePct) {
      match.lastLog.push(`💨 ${target.name} หลบ${reason} ได้ (${evadePct}%)`);
      return true;
    }
  }
  const own = ownEvadeOf(target); // หลบหลีกเฉพาะตัว (เซลิน: ดาบเล็ก 5%)
  if (own > 0 && Math.random() * 100 < own) {
    match.lastLog.push(`💨 ${target.name} หลบ${reason} ได้ (${own}%)`);
    return true;
  }
  const cover = terrainCoverDodge(target); // พุ่มดอกไม้สูง/ป่าทึบ +20%
  if (cover) {
    match.lastLog.push(`${cover.icon} ${target.name} หลบ${reason}ใน${cover.name}ได้ (${cover.pct}%)`);
    return true;
  }
  return false;
}

// การ์ดฉากตี 1 จังหวะ (ตี หรือ ตีสวน) — client วาดใครตีใคร + เหตุผลดาเมจ
function strikeCard(attacker, target, res) {
  return {
    byId: attacker.id, targetId: target.id,
    byName: attacker.name, byImg: view.displayImg(attacker), byColor: lobby.colorOf(attacker),
    byBeam: attackBeamOf(attacker), // ตีปกติเป็นลำแสง (ความยาวเป็นช่อง · 0 = ไม่มี) — นักบินปริศนา · โซระ (ปืน)
    byBeamTone: hookOf(attacker, "attackBeamTone"), // สีลำแสง "blue" (โซระ) · null = ขาวแดงเดิม
    byHitFx: hookOf(attacker, "attackHitFx"), // เอฟเฟกต์จังหวะปะทะ "mythSlash" (โซระ มีด) · null = แสงแตกเดิม
    byStyle: attackStyleOf(attacker, target), // ท่าตีเฉพาะตัว "echo" | "hair" | "rock" (Echo) — null = พุ่งชน · ก่อน byAttackSound: เกรย์สุ่มอาวุธที่นี่แล้วเสียงตามอาวุธ
    byAttackSound: attackSoundOf(attacker), // เสียงโจมตีปกติเฉพาะตัว
    byTailSound: hookOf(attacker, "attackTailSound") || null, // เสียงต่อท้ายเสียงตี { key, after (ms หลังปะทะ) } — โซระ Fire Frame: ไฟลุก
    byDeferDmg: !!hookOf(attacker, "deferStrikeDamage"), // ดาเมจไม่ลงตอนปะทะ (ไจโรตีเสริม: ลงตอนชนขอบ) — ไม่ขึ้นเลขที่ปะทะ
    bySize: action.sizeOf(attacker), // ขนาดตัวผู้ตี (ตัวใหญ่ — เอฟเฟกต์เริ่มจากตัวทั้งก้อน)
    targetName: target.name, targetImg: view.displayImg(target), targetColor: lobby.colorOf(target),
    dmg: res.dmg, dodge: !!res.dodge, parry: !!res.parry, kill: !!res.kill, crit: !!res.crit, skills: res.skills || [], // parry = ถูกปัดป้อง (server/parry.js — ฉากปัดแทนฉากหลบ) // crit = คริติคอลติด (ฉากบนกระดานขึ้นป้าย)
  };
}

// ตี 1 ครั้งแบบไม่มีกระดาน (ไม่มีตีสวน/ถอย/ฉาก) — engine.doAttack ให้เทสต์ท่อดาเมจ + โค้ดตัวละครเรียกใช้
//  ตั้ง lastAttack ไว้ให้อ่านผล · ไม่แตะ gameState/ตัวจับเวลา
function doAttack(byId, targetId) {
  const attacker = match.players[byId];
  const target = match.players[targetId];
  if (!attacker || !attacker.alive || !target || !target.alive || target.id === attacker.id || combat.sameTeam(attacker, target)) return null;
  const res = strike(attacker, target);
  match.lastAttack = { id: ++match.attackSeq, ...strikeCard(attacker, target, res), fxMs: ATTACKFX_TIME * 1000 };
  return res;
}

// โจมตีบนกระดาน (GRID_PLAN §6): ตี → ถ้าเป้ายังรอดและตีถึงเรา = ตีสวน → ผู้ตีถอย 1 ช่อง (ชนของ = เสีย 1)
//  จบฉาก (ATTACKING) แล้วเรียก done (= จบตาของผู้ตี)
//  ฮุค afterBoardAttack(engine, attacker, target, res) → ฟังก์ชันที่ทำหลังฉากตีจบ ก่อนจบตา (โซระ ปืน: ดึงเป้าเข้าประชิด)
//  ตีแนวตรง (action.lanes — ไรโด ฮิคารุ): ศัตรูคนอื่นในแนวเดียวกันโดนตีปกติด้วย (card.extra) · ตีสวนได้แค่เป้าหลัก
//  ฟังก์ชันจาก afterBoardAttack คืนตัวเลข = พักฉาก (ATTACKING) อีกกี่วินาทีก่อนจบตา
//   หรือ { hold, land } = พัก hold วินาทีแล้วเรียก land() ก่อนจบตา (ไจโร: เป้ากระเด็นถึงขอบแล้วค่อยเสียดาเมจ)
//  ฮุค onStrikeResolved(engine, ผู้ตี, เป้า, res, { counter }) = หลังตีปกติ/ตีสวน 1 ครั้ง (ก่อนถอย/ผลัก · เป้ายังอยู่ช่องเดิม)
//   — ไจโร: ใช้ลูกเหล็ก (ลูกตกช่องเป้า) · ส่ง gyroFx "throw"
function boardAttack(attacker, target, done) {
  match.voiceHold = [];
  match.fxHold = []; // เสียง/เอฟเฟกต์ระหว่างคิดผล — ปล่อยใน show() (flushVoices)
  match.hitFxHold = []; // เอฟเฟกต์ที่รอจังหวะปะทะ (engine.boardFxAtHit) — ส่งไปกับการ์ด (card.hitFx)
  const lane = action.laneVictims(attacker, target);
  const first = strike(attacker, target);
  const card = { id: ++match.attackSeq, ...strikeCard(attacker, target, first), counter: null, push: null };
  strikeResolved(attacker, target, first, false);
  // ตีซ้ำเป้าเดิมในการตีครั้งเดียว (ฮุค strikeRepeat(p) → จำนวนฮิตเพิ่ม — ชิโร่ Kanshou & Bakuya: 2 ฮิต แบบอาวุธ Brave)
  //  แต่ละฮิตผ่าน strike() เต็มท่อ (หลบ/คริ/ผลตีโดน) · เป้าตาย/ผู้ตีตาย = หยุด · card.repeat = ผลของฮิตเพิ่ม (client เล่นต่อจากฮิตแรก)
  const repeat = Number(hookOf(attacker, "strikeRepeat")) || 0;
  if (repeat > 0) {
    card.repeat = [];
    for (let i = 0; i < repeat && target.alive && attacker.alive; i++) {
      const r = strike(attacker, target);
      card.repeat.push({ dmg: r.dmg, dodge: !!r.dodge, parry: !!r.parry, kill: !!r.kill, crit: !!r.crit, skills: r.skills || [] });
      strikeResolved(attacker, target, r, false);
    }
  }
  if (lane && !(lane.needHit && (first.dodge || first.parry))) { // needHit (strikeSplash — เซลินสื่อเวทย์): เป้าหลักหลบ/ปัด = ไม่กระจาย
    card.byLane = lane.tiles;
    card.extra = [];
    for (const id of lane.ids) {
      const o = match.players[id];
      if (!o || !o.alive || !attacker.alive) continue;
      const r = strike(attacker, o);
      card.extra.push({ targetId: o.id, targetName: o.name, dmg: r.dmg, dodge: !!r.dodge, parry: !!r.parry, kill: !!r.kill, crit: !!r.crit });
      // เป้ารองในแนวที่ปัดได้ (server/parry.js askStrike ถามทุกเป้าในแนว) — เอฟเฟกต์ปัดบนกระดานตอนปะทะ (เป้าหลักใช้ธง parry ในการ์ด)
      if (r.parry && o.pos) require("../engine").engine.boardFxAtHit("parryFx", { x: o.pos.x, y: o.pos.y, size: action.sizeOf(o), color: lobby.colorOf(o) });
    }
    Visibility.onAreaHit(attacker, lane.ids); // คนล่องหนในแนวโดน = ปรากฏตัว
  }
  const slide = counterAndPush(attacker, target, card);
  const hook = CHAR_HOOKS[attacker.characterId];
  const after = hook && hook.afterBoardAttack ? hook.afterBoardAttack(engine, attacker, target, first) : null;
  const finish = after ? () => {
    const r = combat.withEffectSource(attacker, after);
    const hold = r && typeof r === "object" ? r.hold : r;
    const land = r && typeof r === "object" && typeof r.land === "function" ? () => combat.withEffectSource(attacker, r.land) : null;
    if (!(Number(hold) > 0) || match.gameState === "GAMEOVER") { if (land && match.gameState !== "GAMEOVER") land(); done(); return; }
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(Number(hold), () => { if (land && match.gameState !== "GAMEOVER") land(); done(); });
    view.broadcastState();
  } : done;
  playAttackCard(card, attacker, target, slideThen(slide, target, finish));
}
function strikeResolved(attacker, target, res, counter) {
  const hook = CHAR_HOOKS[attacker.characterId];
  if (hook && hook.onStrikeResolved) combat.withEffectSource(attacker, () => combat.runHook(hook, "onStrikeResolved", engine, attacker, target, res, { counter }));
}
// ถอยลงน้ำแข็ง: ไถลต่อหลังฉากตีจบ (ก่อนผลหลังฉากตี/จบตา) — ชนตามกติกาไถลทุกอย่าง · ต้นตอ = คนที่ตีสวน
function slideThen(slide, by, done) {
  if (!slide) return done;
  return () => { Ice.forcedSlides([slide], by); done(); };
}
// เป้ารอด + มีความสามารถตีสวน (action.counters — ตอนนี้ไม่มีตัวละครไหนมี) + ผู้ตีอยู่ในระยะตีของเป้า
//  → ตีสวน 1 ครั้ง แล้วผู้ตีถอย 1 ช่อง (ถอยไม่ได้ = ชน เสียเพิ่ม 1) — เขียนผลลง card
//  คืน { id, to, dir } = ถอยลงน้ำแข็ง (ไถลต่อหลังฉากตี — slideThen) | null
//  ฮุค counterAnyRange(engine, ผู้สวน, ผู้ตี) → true = สวนได้ไม่ว่าผู้ตีอยู่ห่างแค่ไหน (ออพติมัส ไพร์ม: ผู้พิทักษ์)
function counterAndPush(attacker, target, card) {
  let slide = null;
  const reachHook = CHAR_HOOKS[target.characterId];
  const anyRange = () => !!(reachHook && reachHook.counterAnyRange && combat.runHook(reachHook, "counterAnyRange", engine, target, attacker));
  if (!match.timeFreeze && action.counters(target, card) && attacker.alive && target.alive && attacker.pos && target.pos && (attacker.dim || null) === (target.dim || null) && (anyRange() || Board.canCounter(action.rangeOf(target), attacker.pos, target.pos))) {
    const back = strike(target, attacker, { counter: true });
    card.counter = strikeCard(target, attacker, back);
    strikeResolved(target, attacker, back, true);
    // ฮุค counterPush(engine, ผู้สวน, ผู้ตี, res) → { push } = ผู้สวนกำหนดการถอยเอง แทนการถอยปกติ (ไม่ถอยซ้อน)
    //  ไจโร: ลูกเหล็กผลักผู้ตี 1 ช่อง (push = ตีสวนโดน) · ชนอะไร = ไม่ขยับ ไม่เสียเพิ่ม · ไม่มีฮุค/null = ถอยปกติ (ชน −1)
    const cHook = CHAR_HOOKS[target.characterId];
    const own = cHook && cHook.counterPush ? combat.runHook(cHook, "counterPush", engine, target, attacker, back) || null : null;
    if (attacker.alive && (!own || own.push)) {
      const push = Board.pushback(action.boardMap(), attacker.pos, target.pos, action.boardUnits(), { selfId: attacker.id, blocked: action.boardBlocked(attacker.id) });
      // ฉากตีเลื่อนแค่ช่องที่ถอยไป 1 ช่อง (push.via = ช่องน้ำแข็งแรกที่ถอยลง) · ไถลต่อ + ชนตามกติกาไถล = หลังฉากตี (Ice.forcedSlides
      //  — ผู้ใช้ตัดสิน 2026-10-14 "ไถลต่อตามสเปก") · card.push.via = null เสมอ (การไถลเล่นทาง iceFx)
      const to = push.via ? { ...push.via } : { x: push.x, y: push.y };
      const from = { ...attacker.pos };
      card.push = { from, to, collide: push.collide, via: null };
      if (push.moved) {
        attacker.pos = { ...to };
        match.lastLog.push(`↩️ ${attacker.name} ถอย ${Math.abs(Board.wdx(from.x, to.x)) + Math.abs(to.y - from.y)} ช่อง`);
        slide = { id: attacker.id, to: { ...to }, dir: { x: to.x - from.x, y: to.y - from.y } };
      } else if (own) {
        card.push = null; // ผลักของผู้สวนชนอะไร = ไม่ขยับ ไม่เสียเพิ่ม
      } else {
        combat.dealMixed(attacker, 1, true);
        match.lastLog.push(`💥 ${attacker.name} ถอยชนสิ่งกีดขวาง — เสียเพิ่ม -1`);
        if (attacker.alive && attacker.hp <= 0) {
          combat.instantDeath(attacker);
          if (!attacker.alive) match.lastLog.push(`💀 ${attacker.name} เลือดจริงหมด ตกรอบ!`);
        }
      }
    }
    // ฮุค afterCounterPush(engine, ผู้สวน, ผู้ตี, res) = หลังผลัก/ถอยของการสวน (ขยับหรือไม่ก็ตาม) — ไจโร: ลูกตกช่องที่ผู้ตีถูกผลักไป
    if (cHook && cHook.afterCounterPush) combat.withEffectSource(target, () => combat.runHook(cHook, "afterCounterPush", engine, target, attacker, back));
  }
  return slide;
}
// เล่นฉากตี (ATTACKING) แล้วเรียก done — คนตกรอบหายจากกระดานก่อน
function playAttackCard(card, attacker, target, done) {
  // คนตกรอบหายจากกระดาน
  for (const p of [attacker, target]) if (!p.alive) p.pos = null;
  for (const e of card.extra || []) { const o = match.players[e.targetId]; if (o && !o.alive) o.pos = null; }
  // มีข้อมูลสกิลให้อ่าน / มีตีสวน -> ยืดเวลาฉากให้อ่านทัน · คัตซีนที่ค้างคิวเล่นต่อหลังฉากตี
  //  ฮุค attackFxExtra(p) → วินาทีที่ท่าตีของตัวนี้ยาวกว่าปกติ (เฟิร์น: ร่าย/ชาร์จ Zoltraak ก่อนลำแสงปะทะ)
  const aHook = CHAR_HOOKS[attacker.characterId];
  const extraFx = aHook && aHook.attackFxExtra ? Number(combat.runHook(aHook, "attackFxExtra", attacker)) || 0 : 0;
  //  ฮุค attackFxTotal(engine, p, card) → วินาทีของฉากทั้งก้อน (แทนสูตรปกติ · ไม่มีตีสวน) — ไจกะ: ตัดเข้าคลิป hit ทันทีหลังกระสุนระเบิด
  const ownTotal = aHook && aHook.attackFxTotal && !card.counter ? Number(combat.runHook(aHook, "attackFxTotal", engine, attacker, card)) || 0 : 0;
  const fxSeconds = ownTotal > 0 ? ownTotal : ATTACKFX_TIME + (card.skills.length ? 2 : 0) + (card.counter ? 2 : 0) + extraFx + (card.repeat ? 0.5 * card.repeat.length : 0); // ตีซ้ำ (strikeRepeat) +0.5 วิ/ฮิต
  card.fxMs = fxSeconds * 1000;
  card.hitFx = match.hitFxHold || [];
  match.hitFxHold = null;
  const show = () => {
    flushVoices();
    match.lastAttack = card;
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(fxSeconds, () => cutscene.runCutsceneQueue(done));
    view.broadcastState();
  };
  // คลิปก่อนฉากตี (ฮุค preAttackClip(engine, ผู้ตี, card) → คีย์คัตซีน — เซลิน: ตีปกติติดคริ = คลิปคริตามสายอาวุธ)
  //  เล่นก่อนคัตซีนอื่นที่ค้างคิว (คัตซีนเดิมยังเล่นหลังฉากตีตามปกติ)
  //  ฮุค counterClip(engine, ผู้สวน, card) → คีย์คัตซีน = คลิปตอนตีสวนเกิดจริง (ต่อจากคลิปผู้ตี — ออพติมัส ไพร์ม: ผู้พิทักษ์)
  const clips = [[attacker, clipBefore(attacker, card)], [target, card.counter ? counterClip(target, card) : null]].filter(([, k]) => k);
  if (!clips.length) { show(); return; }
  const held = match.cutsceneQueue.splice(0);
  //  คีย์เป็น { key, onlyFor } ได้ = คลิปที่เห็นเฉพาะบางคน (เฟรดดี้: จัมป์สแกร์ไม่เล่นบนจอของเฟรดดี้เอง)
  //  คืน array = หลายคลิปต่อกัน (ไจกะ: shoot ก่อนฉาก)
  for (const [p, k] of clips) for (const c of [].concat(k)) cutscene.queueCutscene(p, typeof c === "object" ? c.key : c, typeof c === "object" ? c.onlyFor : undefined);
  if (!match.cutsceneQueue.length) { match.cutsceneQueue.push(...held); show(); return; }
  cutscene.runCutsceneQueue(() => { match.cutsceneQueue.push(...held); show(); });
}
function clipBefore(attacker, card) {
  const hook = attacker && CHAR_HOOKS[attacker.characterId];
  if (!hook || typeof hook.preAttackClip !== "function") return null;
  return combat.runHook(hook, "preAttackClip", engine, attacker, card) || null;
}
function counterClip(target, card) {
  const hook = target && CHAR_HOOKS[target.characterId];
  if (!hook || typeof hook.counterClip !== "function") return null;
  return combat.runHook(hook, "counterClip", engine, target, card) || null;
}
