// เครื่องราง — ของติดตัวถาวร 2 ช่องแยกจากกระเป๋า (ผู้ใช้สั่ง 2026-12-06 · ตัวเลข Claude ตั้ง)
//  ขายที่โรงช่างลุงเริง: สุ่มมา CHARM_OFFER แบบจาก CHARMS ทุกรอบที่ร้านปรากฏ (server/shop.js stockShop)
//  p.charms = [{ uid, type }] · ซื้อแล้วสวมทันที (ไม่เข้ากระเป๋า) · ช่องเต็ม = ต้องเลือกอันที่จะทิ้ง (opts.replaceUid) · แบบซ้ำสวมได้ (ผลบวก · noStack = ผลเท่าเดิม)
//  ต่อยูนิต (ระบบคู่: ตัวที่ซื้อ) · Echo สวมร่างยังใส่อยู่ (อยู่ที่ตัวผู้เล่น) · ล้างตอนเริ่มแมตช์ (combat.resetCombat) · ฟื้นแบบเกิดใหม่ = คงไว้
// export ก่อน require (ไฟล์ใน server/ require วนกัน)
Object.assign(module.exports, {
  charmsOf, has, equip, rollOffer, noStack,
  movBonus, evadeBonus, aimStart, aimActive, cardBonus, twinReady, useTwin, adjustDamage, onKill, onStrikeHit, onEndTurn, publicOf,
});

const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");

const CHARM_SLOTS = 2;
const CHARM_OFFER = 3; // จำนวนแบบที่โรงช่างสุ่มมาขายต่อรอบ
// ชนิด → ชื่อ/ราคา/ค่า (คำอธิบายฝั่ง client อยู่ที่ client/src/data/shop.js)
//  ชื่อใหม่ 2026-12-07 (ผู้ใช้: "คิดชื่อดีๆ บางอันไม่เท่") — คีย์ชนิด (charmTravel ฯลฯ) คงเดิม
const CHARMS = {
  charmTravel: { name: "รอยเท้าพเนจร", price: 8, mov: 1 },
  charmFeather: { name: "ขนนกวายุ", price: 6, evade: 10 },
  charmSwift: { name: "ไพ่ลับในแขนเสื้อ", price: 6, cards: 3, noStack: true }, // แต้มการ์ด +3 (เกิน 21 ได้ถึง CARD_BONUS_CAP · ไพ่แตก/21 นับเฉพาะการ์ดจริง — ผู้ใช้ 2026-12-07)
  charmThorn: { name: "หนามกุหลาบทมิฬ", price: 7, thorn: 1 },
  charmSoul: { name: "ถ้วยโลหิต", price: 7, killHeal: 3 },
  charmGuard: { name: "ตราผู้พิทักษ์", price: 8, guard: 1 },
  charmHunter: { name: "เขี้ยวนักล่า", price: 8, hunt: 1 },
  charmLuck: { name: "เหรียญแห่งโชคชะตา", price: 6, gold: 1 },
  charmMend: { name: "น้ำตานางไม้", price: 7, mend: 1 },
  // การ์ดใบแรกที่ใช้ในแต่ละเทิร์น (ตี/สกิล/ปัด) ไม่หาย แต่สีหาย (เข้าชุดสีไม่ได้ · ยังนับแต้ม/ปัดได้) · ใช้ใบนั้นอีกครั้ง = หาย (ผู้ใช้ 2026-12-07 · ราคา Claude ตั้ง)
  charmTwin: { name: "เงาสะท้อนไพ่", price: 9, twin: 1, noStack: true },
  // แม่นยำ (บัฟ Universal) กับการกระทำแรก (ตีปกติ/สกิล) ในตาเดินของตัวเองแต่ละเทิร์น (ผู้ใช้ 2026-12-07 · ชื่อ/ราคา Claude ตั้ง)
  charmAim: { name: "เนตรเหยี่ยว", price: 8, aim: 1, noStack: true },
};
const isCharm = (type) => Object.prototype.hasOwnProperty.call(CHARMS, type);
function noStack(type) { return !!(CHARMS[type] && CHARMS[type].noStack); }
function charmsOf(p) { return (p && Array.isArray(p.charms)) ? p.charms : []; }
function has(p, type) { return charmsOf(p).some((c) => c.type === type); }
// แบบเดียวกันสวมซ้อนได้ (ผู้ใช้ 2026-12-07) — ผลบวกกัน ยกเว้นแบบ noStack (ไพ่ลับในแขนเสื้อ · เงาสะท้อนไพ่) ใส่ 2 อันผลเท่าเดิม
const sum = (p, key) => {
  const seen = new Set();
  let n = 0;
  for (const c of charmsOf(p)) {
    const d = CHARMS[c.type];
    if (!d || !d[key]) continue;
    if (d.noStack) { if (seen.has(c.type)) continue; seen.add(c.type); }
    n += d[key];
  }
  return n;
};
const combat = () => lazyRequire("./combat");

// สวม: คืนข้อความ log หรือ null (สวมไม่ได้) · ช่องเต็ม = replaceUid ต้องชี้เครื่องรางที่สวมอยู่
function equip(p, type, replaceUid) {
  if (!p || !isCharm(type)) return null;
  const list = (p.charms = charmsOf(p).slice());
  let dropped = null;
  if (list.length >= CHARM_SLOTS) {
    const i = list.findIndex((c) => c.uid === replaceUid);
    if (i < 0) return null;
    [dropped] = list.splice(i, 1);
  }
  match.charmSeq = (match.charmSeq || 0) + 1;
  list.push({ uid: `charm_${match.charmSeq}`, type });
  p.charms = list;
  return dropped ? `${CHARMS[type].name} (แทน ${CHARMS[dropped.type].name})` : CHARMS[type].name;
}
// สุ่มแบบที่โรงช่างจะขายรอบนี้
function rollOffer() {
  const keys = Object.keys(CHARMS);
  for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
  return keys.slice(0, CHARM_OFFER).map((type) => ({ type, price: CHARMS[type].price }));
}

// ---------- ผลของเครื่องราง (ระบบกลางเรียก) ----------
// ระยะเดิน (phases/action.js movOf)
function movBonus(p) { return sum(p, "mov"); }
// หลบหลีก % (phases/attack.js ownEvadeOf — ตีปกติและสกิล)
function evadeBonus(p) { return sum(p, "evade"); }
// เนตรเหยี่ยว: การกระทำแรก (ตีปกติ — action.strikeTarget / สกิล — skills.runSkill) ของเทิร์น ติดแม่นยำ
//  aimStart เรียกตอนเริ่มการกระทำ (ก่อนทอยหลบ/ถามปัด · สกิลที่รันซ้ำหลังปัดไม่เรียกซ้ำ) — ครั้งแรกของเทิร์น = live · ครั้งถัดไป = ดับ
//  aimActive = แหล่ง "แม่นยำ" (characters/index.js → _universal_status.accurateActive) · เฉพาะตาเดินของตัวเอง (ตีสวนตาคนอื่นไม่ติด)
function aimStart(p) {
  if (!p || !(sum(p, "aim") > 0)) return;
  if (p.charmAimRound === match.roundNumber) { p.charmAimLive = false; return; }
  p.charmAimRound = match.roundNumber;
  p.charmAimLive = true;
}
function aimActive(p) {
  return !!p && !!p.charmAimLive && p.charmAimRound === match.roundNumber && match.actorId === p.id && sum(p, "aim") > 0;
}
// เงาสะท้อนไพ่: ยังใช้สิทธิ์เทิร์นนี้ได้ไหม (เครื่องรางอยู่ที่ยูนิตที่ใช้การ์ดหรือผู้ถือมือ · นับต่อผู้ถือมือ)
function twinReady(u, h) { return !!h && (sum(u, "twin") > 0 || sum(h, "twin") > 0) && h.twinRound !== match.roundNumber; }
function useTwin(h) { if (h) h.twinRound = match.roundNumber; }
// แต้มการ์ดพิเศษ (ไพ่ลับในแขนเสื้อ · deck.cardPointsOf — แต้มที่ใช้จัดลำดับเดิน · เพดาน deck.CARD_BONUS_CAP)
//  ระบบคู่: ลำดับเดินคิดที่ผู้ถือการ์ด — ตัวไหนของฝ่ายสวมก็ได้ผล (ไม่ซ้อน)
function cardBonus(p) { return p ? Math.max(0, ...lazyRequire("./duo").unitsOf(p).map((u) => sum(u, "cards"))) : 0; }
// ความเสียหายที่ p ได้รับจากต้นตอศัตรู (combat.adjustIncomingDamage) — ไม่ใช่ดาเมจต่อเทิร์นจากสถานะ
//  นักล่า: ผู้ทำเสียหายใส่เป้าที่พลังชีวิตไม่เกินครึ่ง +1 · โล่: ครั้งแรกของแต่ละเทิร์นที่โดนศัตรู −1 (ลดถึง 0 ได้)
function adjustDamage(p, n) {
  if (!(n > 0) || !p || p._statusDamage) return n;
  const src = match.effectSourceId && match.players[match.effectSourceId];
  if (!src || src.id === p.id || combat().sameTeam(src, p)) return n;
  let out = n;
  if (sum(src, "hunt") > 0 && (p.hp || 0) <= Math.floor(combat().maxHpOf(p) / 2)) out += sum(src, "hunt");
  if (sum(p, "guard") > 0 && p.charmGuardRound !== match.roundNumber) {
    p.charmGuardRound = match.roundNumber;
    out = Math.max(0, out - sum(p, "guard"));
    match.lastLog.push(`🛡️ ${p.name} ตราผู้พิทักษ์ — ความเสียหาย −${sum(p, "guard")}`);
  }
  return out;
}
// สังหารผู้เล่น (combat.instantDeath) → วิญญาณ: ผู้สังหารฟื้นพลังชีวิต
function onKill(killer) {
  const n = sum(killer, "killHeal");
  if (!n || !killer.alive) return;
  const got = combat().healHp(killer, n);
  if (got > 0) match.lastLog.push(`👻 ${killer.name} ถ้วยโลหิต — ฟื้นพลังชีวิต +${got}`);
}
// ตีปกติโดนเป้า (phases/attack.js strikeBody) → หนาม: เป้าที่สวมหนามโดนตีจากระยะประชิด = ผู้ตีเสียหาย 1 (ลดเกราะก่อน)
function onStrikeHit(attacker, target, dist) {
  const n = sum(target, "thorn");
  if (!n || dist !== 1 || !attacker.alive || combat().sameTeam(attacker, target)) return;
  combat().withEffectSource(target, () => combat().dealMixed(attacker, n));
  match.lastLog.push(`🌵 ${attacker.name} โดนหนามกุหลาบทมิฬของ ${target.name} -${n}`);
  if (attacker.alive && attacker.hp <= 0) {
    combat().instantDeath(attacker);
    if (!attacker.alive) match.lastLog.push(`💀 ${attacker.name} เลือดจริงหมด ตกรอบ!`);
  }
}
// จบเทิร์น (phases/endTurn.js): โชคลาภ เหรียญ +1 · เยียวยา พลังชีวิตไม่ถึงครึ่ง ฟื้น 1
function onEndTurn() {
  const shop = lazyRequire("./shop");
  const Duo = lazyRequire("./duo");
  for (const p of Object.values(match.players)) {
    if (!p.alive || p.summon || !charmsOf(p).length) continue;
    const g = sum(p, "gold");
    if (g) shop.addGold(Duo.ownerOf(p), g);
    const m = sum(p, "mend");
    if (m && (p.hp || 0) < combat().maxHpOf(p) / 2) {
      const got = combat().healHp(p, m);
      if (got > 0) match.lastLog.push(`🌿 ${p.name} น้ำตานางไม้ — ฟื้นพลังชีวิต +${got}`);
    }
  }
}
// ส่งให้ client (ทุกคนเห็นเครื่องรางของทุกคน — ข้อมูลสำคัญต่อการตัดสินใจ)
function publicOf(p) { return charmsOf(p).map((c) => ({ uid: c.uid, type: c.type })); }
Object.assign(module.exports, { CHARMS, CHARM_SLOTS, CHARM_OFFER, isCharm });
