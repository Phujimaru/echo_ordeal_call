// ใช้สกิล (useSkill)
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  useSkill, skillCostOf, hitArea,
});

const lazyRequire = require("./lazyRequire")(require);
const Element = require("./element");
const { CHAR_BY_ID } = require("../characters");
const CHAR_HOOKS = require("../characters/index");
const {
  SPELLBURDEN_MAX, statusAmtOf, tickCurseOnSkill, numbFizzles,
} = require("../characters/_universal_status");
const Journey = require("../characters/_journey");
const { SKILL_COST_MAX } = require("./constants");
const match = require("./match");
const endTurnPhase = require("./phases/endTurn");
const { engine } = require("./engine");
const combat = require("./combat");
const cutscene = require("./cutscene");
const action = require("./phases/action");
const lobby = require("./lobby");
const view = require("./view");
const Visibility = require("./visibility");
const Ice = require("./ice");
const Voice = require("./voice");
const TimeStop = require("./timeStop");

// ราคาสกิล 1 ช่องก่อนการ์ดราชินี — ใช้ทั้งตอนหักแต้มจริง (useSkill) และป้ายราคาบนปุ่ม (view.buildStateFor) · base = ราคาตั้งต้นของช่อง
//  ฮุค skillCost: ราคาที่เปลี่ยนตามสถานะของตัวละคร (นักบินปริศนา: เปลี่ยนชิ้นส่วน 2/3 ตามแขน)
//  กลางคืน (patch 2.1.7): สกิลที่สุ่มโดนคืนนี้ (พื้นฐาน/รอง อย่างใดอย่างหนึ่ง) ใช้แต้มมากขึ้น +1 — ไม่มีผลกับท่าไม้ตาย
//  การเดินทาง (ป่าไม้ต้องสาป): ทุกสกิลแพงขึ้น +1 — สกิลราคา 0 ยังฟรี
//  กระแสเวท / ภาระเวท (สถานะพื้นฐาน patch 2.0.8): ใช้พลังงานลดลง/เพิ่มขึ้นตามจำนวนที่ระบุ
//  ตัวปรับราคาขาขึ้นทั้งหมด (กลางคืน + การเดินทาง + ภาระเวท) รวมกันแล้วดันราคาได้ไม่เกิน SKILL_COST_MAX
//   → สกิลที่ค่าใช้พลังงานถึงเพดานอยู่แล้ว (เช่นท่าไม้ตาย 8) จะไม่แพงขึ้นไปอีก
function skillCostOf(p, tier, base, opts) {
  const hook = CHAR_HOOKS[p.characterId];
  // ฮุค skillFree(p, tier, opts) → true = กดฟรีจริง ไม่คิดภาษีกลางคืน/การเดินทาง/ภาระเวท (เฟิร์น: ซ่อนเร้นมานา เข้า/ยกเลิก)
  if (hook && hook.skillFree && hook.skillFree(p, tier, opts)) return 0;
  const cost = hook && hook.skillCost ? hook.skillCost(p, tier, base, opts) : base;
  const nightTax = p.nightTaxTier === tier ? 1 : 0;
  const journeyTax = Journey.skillTax(engine, cost);
  const spellburden = Math.min(SPELLBURDEN_MAX, statusAmtOf(p, "spellburden"));
  // ราคาตั้งต้นที่เกินเพดานอยู่แล้ว (ท่าไม้ตาย UBW ของชิโร่ 12) คงราคาเดิม — ตัวปรับขาขึ้นแค่ดันไม่ได้
  return Math.min(Math.max(SKILL_COST_MAX, cost), Math.max(0, cost - statusAmtOf(p, "spellflow")) + nightTax + journeyTax + spellburden);
}

// หยุดเวลา (server/timeStop.js): คำสั่งของผู้เล่นในตาเดิน — จดจุดย้อนไว้ ถูกตัด = ย้อนทั้งก้อน
function useSkill(id, tier, targets, opts = {}) {
  if (match.parryAsk) return; // กำลังรอเป้าปัดป้อง (server/parry.js)
  if (!(opts && opts.parryDone)) lazyRequire("./parry").reset();
  return TimeStop.guard(() => runSkill(id, tier, targets, opts));
}
function runSkill(id, tier, targets, opts = {}) {
  const p = match.players[id];
  const rawTargets = targets; // ระบบปัดป้อง: รันสกิลใหม่ด้วยค่าที่ client ส่งมาเดิม
  if (!match.effectSourceId && p) return combat.withEffectSource(p, () => runSkill(id, tier, targets, opts));
  if (!p || !p.alive) return;
  if (p.summon && !p.summon.skills) return; // ยูนิตที่ถูกเรียก (ร่างแยก — server/summon.js) ใช้สกิลไม่ได้ · summon.skills = ใช้ได้ (ร่างแยกคุรุมิจาก Het: ซาฟคิเอล)
  if (!["basic", "secondary", "ultimate"].includes(tier)) return;
  const ch = CHAR_BY_ID[p.characterId];
  const skill = ch && ch[tier];
  if (!skill) return;
  const hook = CHAR_HOOKS[p.characterId];
  // ใช้สกิลได้เฉพาะตาเดินของตัวเอง (GRID_PLAN §7) — ใช้แล้วเดินไม่ได้อีก แต่ยังโจมตีได้
  //  ระหว่างเดินต่อหลังจบตา (canto) กดได้เฉพาะสกิลที่ฮุค cantoSkill อนุญาต (กระจกเงา)
  if (!action.canAct(p, { move: !!(hook && hook.cantoSkill && hook.cantoSkill(p, tier)) })) return;
  // ห้ามใช้สกิล: เทิร์นนี้ใช้สกิลไม่ได้ · ฮุค ignoresNoSkill(p, tier) = ช่องนี้ยังกดได้ (โรลันด์: BS Page)
  if ((p.statuses.noskill || 0) > 0 && !(hook && hook.ignoresNoSkill && hook.ignoresNoSkill(p, tier))) return;
  if (match.action && match.action.noSkill) return; // ถูกคัดค้าน! (รอเดี๋ยว!!! ของนารุโฮโดะ — server/court.js) / ตาแทรก / แพ้คดี
  if (lazyRequire("./fodlan").noSkill(p)) return; // สนาม Eos: อยู่ในรถ = ใช้สกิลไม่ได้
  if (lazyRequire("./morph").noSkill(p)) return; // ไก่ / นก (น้ำยาแปลงร่างของ Ophy — server/morph.js): ไม่มีสกิล

  // ราคาจริง (สูตรเดียวกับป้ายราคาบนปุ่ม — skillCostOf) · opts.form = ตัวเลือกที่กดจากปุ่มแบบหลายตัวเลือก (เคท: แส้/ดาบ/ปีก)
  let cost = skillCostOf(p, tier, skill.cost, opts);
  // การ์ดราชินี: ใช้สกิลไม่เสียแต้ม 1 ครั้ง — ใช้กับสกิลที่มีค่าใช้จ่ายเท่านั้น
  const blessFree = cost > 0 && (p.statuses.freecast || 0) > 0;
  if (blessFree) cost = 0;
  // จ่ายส่วนหนึ่ง/ทั้งหมดด้วยเลือด (ฮุค bloodPay(engine, p, tier, cost, opts) → จำนวนแต้มที่จ่ายด้วยเลือด · ไจกะ: เจ้าหญิงแห่งจักรวรรดิที่ล่มสลาย)
  //  หักจริงหลังผ่านทุกด่าน (payBlood) · ป่าพลาดเป้าคืนเฉพาะแต้ม
  const blood = cost > 0 && hook && hook.bloodPay ? Math.max(0, Math.min(cost, Number(hook.bloodPay(engine, p, tier, cost, opts)) || 0)) : 0;
  if (p.skillPoints < cost - blood) return;

  const st = skill.effect && !Array.isArray(skill.effect) && skill.effect.type === "status" ? skill.effect.status : null;

  // ระยะบนกระดาน (GRID_PLAN §7): เป้านอกระยะ/ไม่ได้เลือกทิศ = กดไม่ได้ · ได้รายชื่อผู้โดนจริงส่งต่อให้ hook
  //  skillArea = พื้นที่เปลี่ยนตามสถานะ (มุยมิ: ดาบสนิมระหว่างดาบสะบั้น = คลื่นดาบแนว) — ต้องตรงกับ buildStateFor
  const area = hook && hook.skillArea ? hook.skillArea(p, tier, skill.area, opts) : skill.area;
  targets = action.resolveArea(p, area, targets, opts.dir, opts.tile);
  if (!targets) return;
  // ฮุค skillTargets(engine, p, tier, targets, opts) → ผู้โดนจริงที่ตัวละครคิดเอง (ระบบปัดป้องถามรายคน — เคียวอิจิโร่: ลวดที่รวบกวาดใครบ้าง)
  if (hook && hook.skillTargets) targets = combat.runHook(hook, "skillTargets", engine, p, tier, targets, opts) || targets;
  // ฮุค ownsAreaHit = ช่องที่โดนจริงรู้ทีหลัง ตัวละครเรียก hitArea เอง (โซระ: Mouse Separade เฉพาะช่องที่พุ่งผ่านจนถึงจุดชน)
  const ownsAreaHit = !!(hook && hook.ownsAreaHit && hook.ownsAreaHit(p, tier, opts));
  // หนามน้ำแข็ง (Ice Spike): สกิลโจมตีพื้นที่ที่คลุมหนาม = ลงหนามด้วย (ยกเว้นสกิลชนิด tile ซึ่งจัดการหนามเอง)
  const spikeTiles = !ownsAreaHit && area && area.hostile && area.kind !== "tile" ? action.areaTiles(p, area, opts.dir, opts.tile) : [];

  // ด่านก่อนหักแต้มของตัวละคร (คูลดาวน์/โควตาเฉพาะตัว) — ไม่มีฮุค = ผ่าน
  //  opts = ตัวเลือกจาก client (ไรโด ฮิคารุ: opts.form = ร่างที่เลือกใน UltraLive)
  if (hook && hook.canUseSkill && !hook.canUseSkill(engine, p, tier, targets, opts)) return;
  // โควตาสกิลหลัก 1 อันต่อเทิร์น — ignoresTurnQuota = กดได้แม้ใช้โควตาไปแล้ว (มุยมิ: เสบียงฉุกเฉิน)
  //  skipsTurnQuota = กดแล้วไม่กินโควตา (มุยมิ: เสบียงฉุกเฉิน · โอเบรอน: นกจาบยามเช้า)
  const ignoresQuota = !!(hook && hook.ignoresTurnQuota && hook.ignoresTurnQuota(p, tier, opts));
  const skipsQuota = !!(hook && hook.skipsTurnQuota && hook.skipsTurnQuota(p, tier, opts));
  if (p.skillUsedRound && !ignoresQuota) return; // ใช้สกิลได้เพียง 1 อันต่อเทิร์น (ซ้ำ/ซ้อนไม่ได้)
  // ท่าไม้ตาย: กดซ้ำไม่ได้จนกว่าผลจะหมดเวลา
  if (tier === "ultimate" && st && (p.statuses[st] || 0) > 0) return;
  // ฮุค endsTurn = ใช้แล้วจบตาเดินทันที (หลังผลลงครบ) — ตีปกติ/ใช้ไอเทม/ใช้สกิลต่อไม่ได้ (มุยมิ: ท่าไม้ตาย)
  const endsTurn = !!(hook && hook.endsTurn && hook.endsTurn(engine, p, tier, opts));

  // ระบบการ์ดใหม่ (ผู้ใช้สั่ง 2026-12-03): สกิลที่ทำความเสียหาย (characters/_strikeSkills.js) = ทิ้งการ์ด 1 ใบ · มือว่าง = ใช้ไม่ได้
  //  opts.cardIndex = ใบที่เลือก (ไม่ส่ง = ใบแต้มน้อยสุด) · ยูนิตที่ไม่ถือการ์ดไม่ต้องทิ้ง
  if (!opts.parryDone) lazyRequire("./charms").aimStart(p); // เนตรเหยี่ยว: สกิลนี้ = การกระทำของเทิร์น (รันซ้ำหลังปัดไม่นับใหม่)
  const cardDeck = lazyRequire("./deck");
  const strikeCard = cardDeck.skillNeedsCard(p, tier, opts, targets);
  if (strikeCard && !((cardDeck.holderOf(p).cards || []).length)) return;
  // ระบบปัดป้องด้วยแต้มการ์ด (server/parry.js): เป้าศัตรูที่มีการ์ดแต้มสูงกว่า + หลบไม่พ้น = หน้าต่างถามปัดก่อนหักแต้ม
  //  ตัดสินแล้วรันสกิลนี้ใหม่ (opts.parryDone { parried, keepCard }) — เป้าที่ปัดได้ไม่โดนผล (attack.skillDodge) · ทุกเป้าปัดได้ = ไม่ทิ้งการ์ด
  // ผู้ใช้ไม่ถือการ์ด (บอส Master) ก็ถามปัด — แต้มลับสุ่ม (Parry.attackCardOf · ผู้ใช้ 2026-12-07)
  //  ฮุค parrySkill(p, tier, opts) → true = สกิลนี้ไม่ใช้การ์ดแต่เป้าศัตรูปัดได้ (แต้มลับสุ่ม — คุรุมิ: Bet/Gimmel/Dalet/Vav/Zayin/Tet)
  const noCard = !strikeCard && !!(hook && hook.parrySkill && hook.parrySkill(p, tier, opts));
  const parryable = strikeCard || noCard || (!cardDeck.needsCardToStrike(p) && cardDeck.isStrikeSkill(p, tier, opts, targets));
  // พื้นที่ทั้งกระดาน (field · hostile — Master: Smite) = ถามศัตรูทุกคนบนกระดาน (client ส่งเป้ามาไม่ครบ)
  const askIds = area && area.kind === "field" && area.hostile
    ? Object.values(match.players).filter((u) => u.alive && u.pos && u.id !== p.id && !combat.sameTeam(p, u)).map((u) => u.id)
    : (hook && hook.parryTargets && combat.runHook(hook, "parryTargets", engine, p, tier, targets, opts)) || targets; // ฮุค parryTargets → id คนที่จะโดนจริง (ท่าที่โดนแค่คนแรกในแนว / โดนนอกพื้นที่ที่เล็ง)
  if (parryable && !opts.parryDone && lazyRequire("./parry").askSkill(p, tier, askIds, noCard ? { ...opts, noCard: true } : opts, skill.name, (res) => {
    useSkill(id, tier, rawTargets, { ...opts, parryDone: res });
    if (match.gameState === "ACTION" && !match.phaseTimerId) action.resumeAction(); // เวลาตาเดินที่เหลือ (ไม่มีฉากต่อ)
    else view.broadcastState();
  })) return;

  p.skillPoints -= cost - blood;
  if (blood > 0) combat.withEffectSource(null, () => hook.payBlood(engine, p, blood, tier));
  if (strikeCard && !(opts.parryDone && opts.parryDone.keepCard)) {
    cardDeck.discardForAttack(p, Number.isInteger(opts.cardIndex) ? opts.cardIndex : undefined, "skill");
    if (hook && hook.onSkillCard) combat.withEffectSource(p, () => combat.runHook(hook, "onSkillCard", engine, p, tier)); // นับการ์ดที่ทิ้ง (เวอจิล: ไม่เกิน 2 ใบต่อเทิร์น)
  }
  // ใช้สกิลแล้วเดินไม่ได้อีก — ฮุค keepsMove = สกิลที่ใช้ก่อนเดินแล้วยังเดินได้ (Ice Spike: ธารน้ำแข็ง/หนามน้ำแข็ง ก่อนขยับ)
  if (!(hook && hook.keepsMove && hook.keepsMove(engine, p, tier, opts))) action.lockMove(p);
  if (blessFree) {
    p.statuses.freecast--;
    if (p.statuses.freecast <= 0) delete p.statuses.freecast;
    match.lastLog.push(`👸 ${p.name} การ์ดราชินี — ใช้สกิลนี้โดยไม่เสียแต้มสกิล`);
  }
  if (!skipsQuota) p.skillUsedRound = true;
  if (tier === "ultimate") p.ultRound = match.roundNumber;
  lazyRequire("./matchStats").onSkill(p); // สรุปผลแมตช์
  // "คำสาป" (สถานะ Universal): กดสกิลสำเร็จแล้ว = เสียพลังชีวิต 1 หน่วย (1 ครั้ง/เทิร์น)
  //  วางหลังหักแต้ม — กดไม่ผ่านเงื่อนไขด้านบนจะ return ไปก่อนถึงตรงนี้ คำสาปจึงไม่กินฟรี
  tickCurseOnSkill(engine, p);
  // คำสาปกินจนตกรอบ = สกิลไม่ทำงาน (ฮุคของตัวละครไม่ต้องรับมือผู้ใช้ที่ตายไปแล้ว)
  if (!p.alive) {
    if (endTurnPhase.gameOver()) return;
    view.broadcastState();
    return;
  }
  // "เหน็บชา" (สถานะ Universal): 30% สกิลไม่ทำงาน แต่แต้มสกิล/โควตาของเทิร์นถูกใช้ไปแล้วตามเดิม
  if (numbFizzles(p)) {
    match.lastLog.push(`🫨 ${p.name} เหน็บชา — ${skill.name} ไม่ทำงาน! (แต้มสกิลถูกหักไปแล้ว)`);
    view.emitVisible("skillFlash", { name: `${skill.name} — เหน็บชา สกิลไม่ทำงาน`, img: skill.img || null, by: p.name, color: lobby.colorOf(p) }, p);
    view.broadcastState();
    return;
  }
  // การเดินทาง (ป่าไม้ต้องสาป กลางวัน): สกิลที่เลือกศัตรูเป็นเป้าหมายพลาด 25% — คืนแต้ม (และการ์ดราชินี)
  //  แต่สิทธิ์ใช้สกิลของเทิร์นถูกใช้ไปแล้ว · แพทเทิร์นเดียวกับเหน็บชาด้านบน (ยังไม่มีผลใดลงไป)
  if (Journey.skillMisses(engine, p, targets)) {
    p.skillPoints += cost - blood;
    if (blessFree) p.statuses.freecast = (p.statuses.freecast || 0) + 1;
    match.lastLog.push(`🌲 ป่าไม้ต้องสาป — ${skill.name} ของ ${p.name} พลาดเป้า! (ได้แต้มสกิลคืน ${cost})`);
    view.emitVisible("skillFlash", { name: `${skill.name} — พลาดเป้า (ป่าไม้ต้องสาป)`, img: skill.img || null, by: p.name, color: lobby.colorOf(p) }, p);
    view.broadcastState();
    return;
  }
  // การเดินทาง (ทะเลทราย กลางคืน): ใช้สกิลได้แต้มคืน 2 — ไม่เกินที่จ่ายจริง (การ์ดราชินี/ราคา 0 จึงไม่ได้คืน)
  {
    const refund = combat.skillGainBlocked(p, "journey") ? 0 : Journey.skillRefund(engine, cost);
    if (refund > 0) {
      p.skillPoints = Math.min(combat.maxSkillOf(p), p.skillPoints + refund);
      match.lastLog.push(`🌙 ทะเลทรายยามค่ำคืน — ${p.name} ได้แต้มสกิลคืน +${refund}`);
    }
  }

  // Return to Zero (โจรุโน่ Requiem): ศัตรูกดท่าไม้ตาย = ย้อนทันที ไม่ต้องรอให้โดนตัว (ผู้ใช้สั่ง 2026-11-05)
  if (tier === "ultimate") for (const q of Object.values(match.players)) TimeStop.checkSure(q);

  // ผลของสกิลที่ตัวละครเขียนเองในโมดูล (effect: null ใน characters.js) — คืนข้อความต่อท้ายป้ายเด้ง
  let flashSuffix = "";
  // ชื่อ/รูปบนป้ายสกิล = หน้าตาปุ่มตอนกด เมื่อฮุค skillPub ตั้ง flash: true (ยูนะ: ปุ่มกลายเป็น "เป็นส่วนหนึ่งของเงา")
  //  อ่านก่อนลงผล (ผลเปลี่ยนหน้าตาปุ่มได้) · ไม่ตั้ง = ชื่อ/รูปใน characters.js ตามเดิม
  const pubNow = hook && hook.skillPub ? hook.skillPub(p, tier) || {} : {};
  const flashName = pubNow.flash && pubNow.name ? pubNow.name : skill.name;
  const flashImg = pubNow.flash && pubNow.img ? pubNow.img : skill.img || null;
  match.afterCutscene = []; // ผลที่ hook ขอให้เกิด "หลังคลิปจบ" (engine.deferAfterCutscene) — เช่นคลื่นดาบมุยมิ
  // ธาตุของสกิล (ฮุค skillElement · server/element.js) — ครอบผลทันที + ผลหลังคลิป/จังหวะพักที่คิวระหว่างนี้
  const skillEl = Element.skillElementOf(p, tier, opts || {});
  // สกิลที่ใส่ธาตุเองในโมดูล (ไม่มีฮุค skillElement): จดช่องในพื้นที่ไว้ — ธาตุแรกที่ผลใช้ = ธาตุลงช่องเหล่านั้น (ลวดของเคียวอิจิโร่ · server/element.js)
  Element.beginSkillTiles(skillEl ? null : p, area && area.kind !== "self" && area.kind !== "field" ? action.areaTiles(p, area, opts.dir, opts.tile) : []);
  if (hook && hook.applyInstantSkill) flashSuffix = (skillEl
    ? Element.withElement(skillEl, () => hook.applyInstantSkill(engine, p, tier, targets, opts))
    : hook.applyInstantSkill(engine, p, tier, targets, opts)) || "";
  // ธาตุพืช: สกิลไฟ/สายฟ้าที่พื้นที่คลุมช่องเมล็ดพืช = จุดเมล็ด (server/element.js seedTileHit — ผู้ใช้ 2026-12-08)
  //  ฮุค ownSeedHits(p, tier) → true = สกิลจุดเมล็ดเองตอนผลลง (เซลิน: ร่ายเวท — ให้อยู่ในเพดานดาเมจและลงพร้อมเวท)
  const ownSeeds = !!(hook && hook.ownSeedHits && hook.ownSeedHits(p, tier));
  if (!ownSeeds && (skillEl === "fire" || skillEl === "bolt")) Element.seedTileHit(action.areaTiles(p, area, opts.dir, opts.tile), skillEl, p);
  // ฮุค broadcast onSkillTiles(engine, p, tiles, { el, hostile }) = ช่องที่สกิลนี้คลุม (ของบนพื้นรับธาตุ/โดนตี — ลวดของเคียวอิจิโร่)
  if (area && (skillEl || area.hostile) && area.kind !== "self" && area.kind !== "field") {
    const skTiles = action.areaTiles(p, area, opts.dir, opts.tile);
    if (skTiles.length) combat.broadcastHook("onSkillTiles", engine, p, skTiles, { el: skillEl || null, hostile: !!area.hostile });
  }
  Voice.play(p, tier); // เสียงพากย์ตามช่องสกิล (server/voice.js — ไจโร: skill1/2 · ท่าไม้ตายสุ่ม 2 ไฟล์)
  // ฮุค endsTurnAfter = ผลที่ลงไปตัดสินว่าต้องจบตาเดิน (เวอจิล: คอมโบหลุด / Judgment Cut End) — ต่อจาก endsTurn ที่ถามก่อนหักแต้ม
  // ถูกปัดสำเร็จ (opts.parryDone.parried) = จบตา (ผู้ใช้ 2026-12-08)
  const parriedEnd = !!(opts.parryDone && Array.isArray(opts.parryDone.parried) && opts.parryDone.parried.length);
  const endsNow = endsTurn || parriedEnd || !!(hook && hook.endsTurnAfter && hook.endsTurnAfter(engine, p, tier, opts));
  const deferred = match.afterCutscene.splice(0);
  // การมองเห็น (server/visibility.js): ใช้สกิลใส่คนอื่นจากในพุ่มหญ้า = โผล่จนจบเทิร์น
  //  สกิลโจมตีแบบพื้นที่ (area.hostile) โดนคนล่องหน = ปรากฏตัว — หลังผลลง (หลังคลิปจบ)
  if (!ownsAreaHit && (targets || []).some((tid) => tid !== p.id)) Visibility.exposeBush(p);
  if (!ownsAreaHit && area && area.hostile) deferred.push(() => Visibility.onAreaHit(p, targets));
  if (spikeTiles.length) deferred.push(() => Ice.hitSpikesInArea(p, spikeTiles));
  // ธาตุพืช: สกิลไฟ/สายฟ้าที่ลงใส่เป้า (แม้ไม่มีดาเมจ/ดาเมจถูกกันหมด) = จุดเมล็ดรอบตัวเป้า — หลังผลลง (ผู้ใช้ 2026-12-09)
  if (!ownSeeds && (skillEl === "fire" || skillEl === "bolt")) deferred.push(() => { for (const tid of targets || []) { const t = match.players[tid]; if (t && tid !== p.id) Element.withElement(skillEl, () => Element.seedTouch(t)); } });
  const runDeferred = () => { for (const fn of deferred) combat.withEffectSource(p, fn); };

  lazyRequire("./court").noteAct(p, tier, flashName, targets); // บันทึกเหตุการณ์ของศาลนารุโฮโดะ (มีนารุโฮโดะในแมตช์เท่านั้น)

  // สกิลช่วงจั่วการ์ด (instant): เด้งโชว์ทันทีบนกระดานของทุกคน ไม่ต้องรอเปิดไพ่/ไม่ตัดจอดำ
  // silentFlash: สกิลที่มีคลิป/การ์ดแจ้งเตือนของตัวเอง (ต้องเงียบระหว่างล่องหน) — ไม่ขึ้นป้ายกลาง ไม่บันทึก roundSkills
  const silent = !!(hook && hook.silentFlash && hook.silentFlash(p, tier, opts));
  if (skill.instant && !silent) {
    const flashSound = hook && hook.skillSound ? hook.skillSound(p, tier, opts) : null; // เสียงประจำแต่ละช่อง (ถ้ามี)
    view.emitVisible("skillFlash", { name: flashName + flashSuffix, img: flashImg, by: p.name, color: lobby.colorOf(p), sound: flashSound }, p);
  }
  if (!silent) match.roundSkills.push({ playerId: id, tier, name: flashName, img: flashImg, status: st });

  // คัตซีนที่สกิลคิวไว้ (เช่นท่าไม้ตายของมุยมิ) — เล่นทันที แล้วกลับมาตาเดินต่อด้วยเวลาที่เหลือ (ผลที่รอลงหลังคลิป)
  if (match.cutsceneQueue.length) { cutscene.pausePlayingForCutscene(deferred.length ? runDeferred : undefined, { endTurn: endsNow }); return; }
  runDeferred();
  // ผลขอฉากต่อ (engine.skillBeat / คลิปที่คิวระหว่างผล) = พักตาเดินเล่นให้จบ แล้วกลับมาด้วยเวลาที่เหลือ
  if (match.skillBeats.length || match.cutsceneQueue.length) { cutscene.pausePlayingForCutscene(undefined, { endTurn: endsNow }); return; }
  // สกิลพักเกมเล่นฉากเองแล้ว (ตั้ง CUTSCENE + ตัวจับเวลาไว้เอง) = แค่บรอดแคสต์
  if (match.gameState === "CUTSCENE") { view.broadcastState(); return; }
  if (endTurnPhase.gameOver()) return; // สกิลฆ่าศัตรูคนสุดท้าย = จบเกมทันที
  if (endsNow) { action.finishActor(); return; }
  view.broadcastState();
}

// ผลของสกิลโจมตีพื้นที่ (area.hostile) บนช่อง/คนที่โดนจริง — สำหรับตัวละครที่มีฮุค ownsAreaHit (useSkill ข้ามผลชุดเดียวกันให้)
//  ids = คนบนช่องที่โดน (รวมคนที่มองไม่เห็น) · ใส่คนอื่นจากในพุ่ม = โผล่ · คนล่องหนปรากฏ · ลงหนามน้ำแข็ง
function hitArea(p, tiles, ids) {
  if ((ids || []).some((tid) => tid !== p.id)) Visibility.exposeBush(p);
  Visibility.onAreaHit(p, ids);
  Ice.hitSpikesInArea(p, tiles);
}
