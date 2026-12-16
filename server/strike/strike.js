// ลงผลการโจมตี 1 ครั้ง — ตีปกติ/ตีสวน (strike) และสกิลที่ตีด้วยพลังโจมตี (skillStrike)
//  ขั้นของ strike: รับรู้ว่าถูกโจมตี → ด่านไม่โดน (หลบ · ปัด · สนามทำให้พลาด) → คิดดาเมจ → ลงดาเมจ → ผลหลังโดน → ป้ายฉากตี
//   การโจมตีที่ถูกกันทั้งก้อน (combat.attackBlocked) = ดาเมจ 0 และผลติดการตีทุกอย่างไม่ทำงาน
//  ไม่แตะ gameState/ตัวจับเวลา — ฉากอยู่ที่ scene.js · สูตรอยู่ที่ formula.js · ทอยหลบอยู่ที่ dodge.js
Object.assign(module.exports, { strike, strikeDodgeRoll, skillStrike });

const { accurateActive } = require("../../characters/_universal_status");
const Journey = require("../../characters/_journey");
const Board = require("../board");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const lobby = require("../lobby");
const view = require("../view");
const Element = require("../element");
const Parry = require("../parry");
const Ride = require("../ride");
const Charms = require("../charms");
const Fodlan = require("../fodlan");
const Formula = require("./formula");
const Dodge = require("./dodge");
const { voiceAt } = require("./hold");

const { hookOf } = Formula;

// ป้ายในฉากตี: side "atk" = ฝั่งผู้ตี · "def" = ฝั่งเป้า
const label = (p, side, name, img = null) => ({ name, img, by: p.name, color: lobby.colorOf(p), side });
// ผลของการตีที่ไม่โดน
const missed = (skills) => ({ dmg: 0, dodge: true, kill: false, skills });
// เลือดหมด = ตกรอบทันที (บนกระดานคนตายต้องหายจากช่องก่อนตีสวน/คนถัดไป)
function killIfDown(target) {
  if (!target.alive || target.hp > 0) return;
  combat.instantDeath(target);
  if (!target.alive) match.lastLog.push(`💀 ${target.name} เลือดจริงหมด ตกรอบ!`);
}

// ---------- ตีปกติ / ตีสวน ----------
// คืน { dmg, dodge, kill, crit, skills } (+ parry เมื่อถูกปัด) · counter = ตีสวน (ปัดไม่ได้ · ข้อความ log ต่างกัน)
function strike(attacker, target, { counter = false } = {}) {
  if (!match.effectSourceId) return combat.withEffectSource(attacker, () => strike(attacker, target, { counter }));
  match.strikeDepth = (match.strikeDepth || 0) + 1; // อยู่ในฉากตีปกติ (combat.reflectBack แสดงเป็นป้าย · ล้างช่องคนตายหลังฉาก)
  try { return resolveStrike(attacker, target, counter); }
  finally { match.strikeDepth--; }
}
function resolveStrike(attacker, target, counter) {
  const verb = counter ? "ตีสวน" : "โจมตี";
  attacker.didAttackRound = true;
  voiceAt(attacker, "strike");
  Ride.onAttacked(target, attacker); // ถูกตี (รวมหลบพ้น) = คนที่ขี่อยู่บนหลังร่วง
  combat.notifyAttacked(target, attacker, "strike"); // ฮุค onAttacked ของเป้า — ก่อนทอยหลบ
  const accurate = accurateActive(attacker);
  const out = avoidStrike(attacker, target, { verb, counter, accurate });
  target.wasAttacked = true; // นับว่าถูกโจมตีแม้ไม่โดน
  if (out) return out;

  const block = combat.attackBlocked(target, attacker);
  // ผลก่อนการตีลง (ฮุค beforeStrikeHit ของผู้ตี) → ชื่อป้าย
  const hook = hookOf(attacker);
  const pre = !block && hook && hook.beforeStrikeHit ? combat.runHook(hook, "beforeStrikeHit", engine, attacker, target, { counter }) || [] : [];
  const preLabels = pre.map((name) => label(attacker, "atk", name, view.displayImg(attacker)));
  const miss = !accurate && Journey.tryAttackMiss(engine, attacker, target); // ป่าไม้ต้องสาปกลางวัน
  if (miss) return missed([...preLabels, { ...miss, by: attacker.name, color: lobby.colorOf(attacker), side: "atk" }]);

  const hit = strikeDamage(attacker, target, counter);
  if (block) hit.dmg = 0;
  Object.assign(hit, landStrike(attacker, target, hit, counter));
  const onHit = afterStrikeHit(attacker, target, hit, { counter, verb, block });
  return {
    dmg: hit.dmg, dodge: false, kill: !target.alive, crit: hit.crit,
    skills: [...preLabels, ...strikeLabels(attacker, target, { ...hit, ...onHit, accurate, block })],
  };
}

// ด่านไม่โดน: หลบ (ระบบปัดป้องทอยไว้ก่อนแล้ว = ใช้ผลนั้น) → ปัดด้วยการ์ด · null = โดน
function avoidStrike(attacker, target, { verb, counter, accurate }) {
  const pre = counter ? undefined : Parry.takeDodge(attacker, target);
  const dodged = pre !== undefined ? pre : strikeDodgeRoll(attacker, target, verb, accurate);
  return dodged || (counter ? null : Parry.strikeParried(attacker, target));
}
function strikeDodgeRoll(attacker, target, verb, accurate) {
  const of = `การ${verb}ของ ${attacker.name}`;
  const d = Dodge.roll(attacker, target, {
    accurate, onMiss: (pct) => match.lastLog.push(`💨 ${target.name} พยายามหลบ (${pct}%) แต่ไม่พ้น — การโจมตีดำเนินต่อ`),
  });
  if (!d) return null;
  const [log, name] = {
    granted: [`💨 ${target.name} ${d.name} — หลบ${of}`, d.name],
    evade: [`💨 หลบหลีก! ${target.name} หลบ${of} ได้ (${d.pct}%)`, `หลบหลีก (${d.pct}%)`],
    own: [`💨 ${target.name} หลบ${of} ได้ (${d.pct}%)`, `หลบหลีก ${d.pct}%`],
    cover: [`${d.icon} ${target.name} หลบ${of} ใน${d.name}ได้ (${d.pct}%)`, `${d.name} — หลบหลีก ${d.pct}%`],
  }[d.kind];
  match.lastLog.push(log);
  return missed([label(target, "def", name, d.img || null)]);
}

// คิดดาเมจของการตี (ยังไม่ลง)
function strikeDamage(attacker, target, counter) {
  const hook = hookOf(attacker);
  const ctx = Formula.computeAttackBase(engine, attacker, target);
  const fixed = Formula.fixedStrikeOf(attacker, target, { counter });
  const isFixed = fixed != null;
  const { might, weak } = isFixed ? { might: 0, weak: 0 } : Formula.outgoing(attacker);
  let dmg = isFixed ? fixed : Formula.settledBase(attacker, ctx);
  dmg = Math.max(0, dmg + might - weak);
  const inc = Formula.incoming(target, dmg);
  dmg = inc.dmg;
  const critFx = {};
  if (!isFixed) {
    dmg = Journey.applyCrit(engine, attacker, dmg, critFx, Formula.critPctOf(attacker), Formula.critMultOf(attacker));
    if (hook && hook.strikeMult) dmg *= hook.strikeMult(attacker) || 1; // หลังคริ ก่อนเพดาน (คาซุมะ: Straight Flush ×2)
  }
  return {
    ctx, might, weak, guard: inc.guard, discord: inc.discord, fragile: inc.fragile, critFx, crit: !!critFx.crit,
    dmg: Math.min(dmg, combat.damageCapOf(attacker, "strike")), // ท่อดาเมจตัดซ้ำหลังออร่าอีกชั้น
    // ทะลุเกราะ (โล่ยังกัน): ฮุค strikePierces ของผู้ตี · Eos: Katana of the Warrior
    pierce: !!(hook && hook.strikePierces && combat.runHook(hook, "strikePierces", engine, attacker, target)) || Fodlan.strikePierces(attacker, target),
  };
}

// ลงดาเมจ 1 ก้อน + ธาตุของการตี → { dmg, shielded, reaction, reflected }
function landStrike(attacker, target, { dmg, pierce, crit, critFx }, counter) {
  const hook = hookOf(attacker);
  const shield = target.shield;
  const cap = hook && hook.strikeTotalCap ? hook.strikeTotalCap(attacker) : null; // เพดานดาเมจรวมต่อเป้าของการตีครั้งนี้
  match.lastReflect = null;
  match.elemLast = null;
  match.elemCritMult = crit ? critFx.mult || 2 : 1; // โบนัสปฏิกิริยาเร่งคูณคริด้วย (ผู้ใช้ 2026-12-08)
  match.strikeCap = Number.isFinite(cap) ? { cap, used: {} } : null;
  try {
    Element.withElement(Element.attackElementOf(attacker, { counter, target }), () => {
      if (pierce) combat.dealDirect(target, dmg, true);
      else combat.dealMixed(target, dmg, true);
    });
  } finally { match.elemCritMult = 1; match.strikeCap = null; }
  const reaction = Element.takeReaction();
  const reflected = match.lastReflect && match.lastReflect.byId === target.id ? match.lastReflect : null; // โจรุโน่: ต้นตอแห่งชีวิต
  match.lastReflect = null;
  return { dmg: reflected ? 0 : dmg, shielded: shield > target.shield, reaction, reflected };
}

// ผลหลังการตีโดน → ป้ายที่ได้จากฮุค
function afterStrikeHit(attacker, target, { dmg, pierce, ctx }, { counter, verb, block }) {
  const hook = block ? null : hookOf(attacker); // กันทั้งก้อน = ไม่มีผลติดการตีใดๆ
  // รางวัลของผู้ตี (ฮุค onAttackLanded(engine, ผู้ตี) → [{ name, img }] — มุยมิ: ฟื้นฟูเมื่อตีโดน)
  const gains = (hook && hook.onAttackLanded && combat.runHook(hook, "onAttackLanded", engine, attacker)) || [];
  if (ctx.empowerAtk) {
    delete attacker.statuses.empower;
    match.lastLog.push(`💪 ${attacker.name} เสริมพลัง — การโจมตีนี้ +1 (บัฟหมดลง)`);
  }
  voiceAt(target, "struck");
  match.lastLog.push(`${attacker.name} ${verb} ${target.name} -${dmg} (${pierce ? "ทะลุเกราะ" : "ลดเกราะก่อน"})`);
  // ผลติดการตี (ฮุค onStrikeLanded) → ชื่อป้าย (array หรือสตริงเดี่ยว)
  const raw = hook && hook.onStrikeLanded && target.alive ? hook.onStrikeLanded(engine, attacker, target, { counter }) : null;
  const landed = Array.isArray(raw) ? raw : typeof raw === "string" && raw ? [raw] : [];
  if (!counter && !block) {
    if (dmg > 0 && attacker.pos && target.pos) Charms.onStrikeHit(attacker, target, Board.dist(Board.boxOf(attacker), Board.boxOf(target))); // เครื่องรางหนาม
    if (target.alive) Fodlan.onStrikeLanded(attacker, target); // Eos: อาวุธจักรพรรดิ
  }
  killIfDown(target);
  return { gains, landed };
}

// ป้ายใต้ฉากตี: อะไรทำให้ดาเมจเป็นเท่านี้ (ฝั่งผู้ตีก่อน แล้วฝั่งเป้า)
function strikeLabels(attacker, target, h) {
  const out = [];
  const aImg = view.displayImg(attacker), dImg = view.displayImg(target);
  const atk = (name, img = aImg) => out.push(label(attacker, "atk", name, img));
  const def = (name, img = dImg) => out.push(label(target, "def", name, img));
  const { ctx } = h;
  const hook = hookOf(attacker);
  if (ctx.journeyAtkFx) atk(ctx.journeyAtkFx.name, null);
  if (ctx.terrainAtk > 0) atk(`แท่นพลัง +${ctx.terrainAtk}`, null);
  if (hook && hook.attackFxNames) for (const name of hook.attackFxNames(attacker, ctx)) atk(name);
  for (const name of h.landed) atk(name);
  if (h.reaction) atk(`${Element.ELEMENTS[h.reaction.a].icon}${Element.ELEMENTS[h.reaction.b].icon} ${h.reaction.name}`, null);
  if (h.crit) atk(`คริติคอล ×${h.critFx.mult || 2} (${h.critFx.pct}%)`, null);
  if (h.accurate) atk("แม่นยำ — เจาะการหลบหลีก");
  if (ctx.empowerAtk) atk("เสริมพลัง +1");
  if (ctx.cardAtkBonus > 0) atk(`การ์ดแดงครบ 3 ใบ +${ctx.cardAtkBonus}`);
  if (h.might > 0) atk(`เสริมพลัง +${h.might}`);
  if (h.weak > 0) atk(`อ่อนแอ -${h.weak}`);
  for (const g of h.gains) atk(g.name, g.img || aImg);
  if (h.block) def(h.block.name, h.block.img || dImg);
  if (h.reflected) def(`${h.reflected.name} — สะท้อน ${h.reflected.n}`, h.reflected.img || dImg);
  if (h.shielded) def("โล่ป้องกัน (กันความเสียหาย)", null);
  if (h.guard > 0) def(`คุ้มครอง (ความเสียหายลด ${h.guard})`);
  if (h.discord) def("ขัดแย้ง (+1 ดาเมจ)");
  if (h.fragile > 0) def(`เปราะบาง (+${h.fragile} ดาเมจ)`);
  return out;
}

// ---------- สกิลที่ "ตีด้วยพลังโจมตี" (เช่นคลื่นดาบของมุยมิ) ----------
//  ต่างจากตีปกติ: ไม่ตีสวน · ไม่ใช้เสริมพลังครั้งถัดไป · ไม่ติดผลติดการตีของตัวละคร · สนามไม่ทำให้พลาด
//  opts: bonus = ดาเมจเพิ่มตามท่า · critMult = ตัวคูณคริ (ผู้เรียกทอยเอง) · pierce = ทะลุเกราะ · sure = ผ่านด่านหลบมาแล้ว
function skillStrike(attacker, target, reason, opts = {}) {
  target.wasAttacked = true;
  if (!opts.sure && Dodge.skillDodge(attacker, target, reason)) return { dmg: 0, dodge: true, kill: false };
  const block = combat.attackBlocked(target, attacker);
  if (block) {
    match.lastLog.push(`🛡️ ${target.name} ${block.name} — กัน${reason}ของ ${attacker.name}`);
    return { dmg: 0, dodge: false, kill: false, blocked: true };
  }
  const ctx = Formula.computeAttackBase(engine, attacker, target);
  const { might, weak } = Formula.outgoing(attacker);
  let dmg = Formula.settledBase(attacker, ctx, { empower: false }) + (opts.bonus || 0) + might;
  if (opts.critMult > 1) { dmg *= opts.critMult; match.lastLog.push(`💥 ${reason} คริติคอล ×${opts.critMult}`); }
  dmg = Math.min(Formula.incoming(target, Math.max(0, dmg - weak)).dmg, combat.damageCapOf(attacker));
  if (opts.pierce) combat.dealDirect(target, dmg, true);
  else combat.dealMixed(target, dmg, true);
  match.lastLog.push(`${attacker.name} ${reason} → ${target.name} -${dmg} (${opts.pierce ? "ทะลุเกราะ" : "ลดเกราะก่อน"})`);
  killIfDown(target);
  if (!target.alive) target.pos = null;
  return { dmg, dodge: false, kill: !target.alive };
}
