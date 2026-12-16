// สูตรพลังโจมตี — ที่เดียวของเกม (ตีปกติ · สกิลที่ตีด้วยพลังโจมตี · ตีหนาม · หน้าคาดการณ์ ใช้ชุดนี้ร่วมกัน)
//   พลังพื้นฐาน (computeAttackBase) → ผกผัน (settledBase) → เสริมพลัง/อ่อนแอ (outgoing) → คุ้มครอง/ขัดแย้ง/เปราะบาง (incoming)
//   ไฟล์นี้คำนวณอย่างเดียว ไม่ทอยสุ่ม ไม่แตะสถานะ — ทอยหลบอยู่ที่ dodge.js · ลงผลอยู่ที่ strike.js
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  hookOf, hookValue, computeAttackBase, settledBase, outgoing, incoming, fixedStrikeOf,
  critPctOf, critMultOf, estimateAttackOn, estimateHitOn, estimateCritOf,
});

const CHAR_HOOKS = require("../../characters/index");
const { statusAmtOf, poisonAtkPenalty, invertActive, accurateActive } = require("../../characters/_universal_status");
const Journey = require("../../characters/_journey");
const Board = require("../board");
const { engine } = require("../engine");
const combat = require("../combat");
const action = require("../phases/action");
const Dodge = require("./dodge");
const Fodlan = require("../fodlan");
const Morph = require("../morph");

// โมดูลตัวละครของ p (ไม่มี = null) · ค่าจากฮุคแบบไม่มีพารามิเตอร์อื่น (ไม่มีฮุค/ไม่มีค่า = null)
function hookOf(p) { return (p && CHAR_HOOKS[p.characterId]) || null; }
function hookValue(p, name) {
  const hook = hookOf(p);
  return (hook && hook[name] && hook[name](p)) || null;
}

// พลังโจมตีพื้นฐาน + โบนัสทุกแหล่ง — คืนรายละเอียดไว้ทำป้ายฉากตีด้วย (ดู tests/computeAttackBase.test.js)
//  ตัวละครเติมของตัวเองผ่าน characters/<id>.js: attackBaseOverride() / damageBonus() (ฝากข้อมูลแสดงผลใน ctx ได้)
function computeAttackBase(eng, attacker, target) {
  const hookCtx = {};
  const hook = eng.CHAR_HOOKS && eng.CHAR_HOOKS[attacker.characterId];
  const baseHook = hook && hook.attackBaseOverride ? hook.attackBaseOverride(eng, attacker, target, hookCtx) : 1;
  const hookBonus = hook && hook.damageBonus ? hook.damageBonus(eng, attacker, target, hookCtx) || 0 : 0;
  const empowerAtk = (attacker.statuses.empower || 0) > 0;
  const cardAtkBonus = attacker.statusAmt.cardAtkBonus || 0; // ชุดการ์ดแดง
  const journeyAtkFx = Journey.attackBonus(eng); // ภูมิภาค (ป่าไม้ต้องสาปกลางวัน / จุดสิ้นสุดของโลกกลางคืน)
  // แท่นพลัง: ยืนแล้วพลังโจมตี +1 · ตัวใหญ่ไม่ได้โบนัสจากช่องที่ยืน
  const terrainAtk = attacker.pos && action.sizeOf(attacker) <= 1 ? Board.terrainAtk(action.boardMap(), attacker.pos.x, attacker.pos.y) : 0;
  const fodlanAtk = Fodlan.atkBonus(attacker, target); // ผลของด่าน (ถือศิลาตรา ฯลฯ)
  const base = baseHook + hookBonus + (journeyAtkFx ? journeyAtkFx.amount : 0) + terrainAtk + fodlanAtk + (empowerAtk ? 1 : 0) + cardAtkBonus;
  return { base, empowerAtk, cardAtkBonus, journeyAtkFx, terrainAtk, fodlanAtk, ...hookCtx };
}
// พลังพื้นฐานหลังผกผัน: โบนัสเหนือ 1 กลับเป็นลบ · empower = false: ไม่นับเสริมพลังครั้งถัดไป (ใช้กับตีปกติเท่านั้น)
function settledBase(attacker, ctx, { empower = true } = {}) {
  const base = ctx.base - (!empower && ctx.empowerAtk ? 1 : 0);
  return invertActive(attacker) ? Math.max(0, 1 - (base - 1)) : base;
}

// ตัวปรับฝั่งผู้ตี: เสริมพลัง +N · อ่อนแอ/พิษร้าย −N
function outgoing(attacker) {
  return { might: statusAmtOf(attacker, "might"), weak: statusAmtOf(attacker, "weak") + poisonAtkPenalty(attacker) };
}
// ตัวปรับฝั่งเป้า: คุ้มครอง −N (ไม่ต่ำกว่า 0) → ขัดแย้ง +1 → เปราะบาง +N
function incoming(target, dmg) {
  const st = target.statuses || {};
  const guard = (st.guard || 0) > 0 ? statusAmtOf(target, "guard") || 1 : 0;
  const discord = (st.discord || 0) > 0;
  const fragile = statusAmtOf(target, "fragile");
  return { dmg: Math.max(0, dmg - guard) + (discord ? 1 : 0) + fragile, guard, discord, fragile };
}

// ดาเมจตายตัวของตีปกติ — ไม่รับตัวปรับฝั่งผู้ตี ไม่ติดคริ (ฝั่งเป้ายังมีผล) · ไม่มี = null
//  ไก่ (น้ำยาแปลงร่างของ Ophy) ตีปกติ 1 · ฮุค fixedStrikeDamage(engine, ผู้ตี, เป้า, { counter, estimate })
function fixedStrikeOf(attacker, target, opts) {
  const morph = Morph.strikeDamage(attacker);
  if (morph != null) return morph;
  const hook = hookOf(attacker);
  const n = hook && hook.fixedStrikeDamage ? hook.fixedStrikeDamage(engine, attacker, target, opts) : null;
  return Number.isFinite(n) ? n : null;
}

// คริติคอล: อัตราเฉพาะตัว (%) รวมกับของสนามแล้วทอยครั้งเดียว (Journey.applyCrit) · ตัวคูณไม่ระบุ = ×2
function critPctOf(attacker) {
  const hook = hookOf(attacker);
  return ((hook && hook.critPct && hook.critPct(attacker)) || 0) + Fodlan.critPct(attacker);
}
function critMultOf(attacker) {
  const hook = hookOf(attacker);
  const m = hook && hook.critMult ? Number(hook.critMult(attacker)) : 0;
  return m > 1 ? m : 2;
}

// ---------- หน้าคาดการณ์ (ไม่สุ่ม ไม่แตะสถานะ) · โค้ดตัวละครพัง = null ----------
// พลังโจมตีที่ attacker จะฟาดใส่ target ก่อนหักเกราะ — ไม่นับผลที่ตัดสินตอนตีจริง (หลบ/คริ/กันทั้งก้อน)
function estimateAttackOn(attacker, target) {
  try {
    const hook = hookOf(attacker);
    const fixed = fixedStrikeOf(attacker, target, { estimate: true });
    if (fixed != null) return Math.max(0, fixed);
    const c = computeAttackBase(engine, attacker, target);
    const mult = (hook && hook.strikeMult && hook.strikeMult(attacker)) || 1;
    return Math.max(0, Math.min((c.base || 0) * mult, combat.damageCapOf(attacker, "strike")));
  } catch { return null; }
}
// โอกาสตีโดน (%): คูณโอกาสรอดของทุกด่านหลบ (Dodge.chances) กับการพลาดของสนาม · แม่นยำ = 100
function estimateHitOn(attacker, target) {
  try {
    if (accurateActive(attacker)) return 100;
    if (combat.firstHook("dodgeSure", engine, target)) return 0; // หลบได้แน่นอน — ไม่ใช้ผลไปจริง
    const pct = (v) => Math.min(100, Math.max(0, Number(v) || 0));
    const c = Dodge.chances(target);
    const gates = [c.evade, c.own, c.cover ? c.cover.pct : 0, Journey.attackMissPct(engine)];
    return Math.round(gates.reduce((hit, g) => hit * (100 - pct(g)) / 100, 100));
  } catch { return null; }
}
function estimateCritOf(attacker) {
  try {
    return Math.round(Math.min(100, Math.max(0, Journey.critBonus(engine) + critPctOf(attacker))));
  } catch { return null; }
}
