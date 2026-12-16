// ทอยหลบ — ที่เดียวของเกม (ตีปกติ · สกิล · หน้าคาดการณ์ · ระบบปัดป้องที่ทอยล่วงหน้า)
//  ลำดับด่าน: หลบแน่นอนจากผลที่ได้รับ (ฮุค grantedDodge) → หลบหลีก (สถานะ) → หลบเฉพาะตัว → ช่องที่ยืน · "แม่นยำ" เจาะทุกด่าน
//  ทอยเฉพาะด่านที่มีผล (ด่านที่ไม่มีไม่แตะ Math.random) · ผลที่คืน: { kind, name, pct, icon?, img? } หรือ null = หลบไม่พ้น
Object.assign(module.exports, { chances, roll, skillDodge, skillDodgeRoll, stageDodge });

const { statusAmtOf, accurateActive } = require("../../characters/_universal_status");
const CHAR_HOOKS = require("../../characters/index");
const Board = require("../board");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const action = require("../phases/action");
const Charms = require("../charms");
const Flora = require("../flora");
const Parry = require("../parry");

// โอกาสหลบของแต่ละด่าน (%) — cover = ข้อมูลช่อง { name, icon, pct } | null
function chances(target) {
  const hook = CHAR_HOOKS[target.characterId];
  return {
    evade: ((target.statuses && target.statuses.evade) || 0) > 0 ? statusAmtOf(target, "evade") || 100 : 0,
    own: ((hook && hook.ownEvade && Number(hook.ownEvade(target))) || 0) + Charms.evadeBonus(target), // + เครื่องรางขนนก
    cover: coverOf(target),
  };
}
// พุ่มดอกไม้สูง/ป่าทึบที่เป้ายืน · ตัวใหญ่หลบไม่ได้ · พุ่มของเซลินไม่ให้หลบกับศัตรูของเธอ (ผู้ใช้ 2026-12-08)
function coverOf(target) {
  if (!target.pos || action.sizeOf(target) > 1 || Flora.hostileUnder(target)) return null;
  return Board.terrainEvade(action.boardMap(), target.pos.x, target.pos.y) || null;
}
// ทอยครบทุกด่าน · onMiss(pct) = เรียกเมื่อสถานะหลบหลีกทอยไม่พ้น (ตีปกติบันทึก log)
function roll(attacker, target, { accurate = accurateActive(attacker), onMiss = null } = {}) {
  if (accurate) return null;
  const granted = combat.firstHook("grantedDodge", engine, target, attacker); // โจรุโน่: จงกำเนิดใหม่ · โรลันด์ · คุรุมิ: Hei
  if (granted) return { kind: "granted", name: granted.name, img: granted.img || null, pct: 100 };
  const c = chances(target);
  const hit = (pct) => pct > 0 && Math.random() * 100 < pct;
  if (hit(c.evade)) return { kind: "evade", name: "หลบหลีก", pct: c.evade };
  if (c.evade > 0 && onMiss) onMiss(c.evade);
  if (hit(c.own)) return { kind: "own", name: "หลบหลีก", pct: c.own };
  if (c.cover && hit(c.cover.pct)) return { kind: "cover", name: c.cover.name, icon: c.cover.icon, pct: c.cover.pct };
  return null;
}

// สกิลที่หลบได้: true = ไม่โดนผลใดๆ ของสกิลนี้ (หลบพ้นหรือปัดด้วยการ์ดสำเร็จ) · บันทึก log ให้
//  ดาเมจสกิลทุกชนิดต้องผ่านตรงนี้ก่อนลงผล (กฎผู้ใช้ 2026-11-05 "ทุกสกิลหลบได้")
function skillDodge(attacker, target, reason) {
  combat.notifyAttacked(target, attacker, "skill"); // รวมหลบพ้น — ฮุค onAttacked ของเป้าก่อนทอย
  const pre = Parry.takeSkillDodge(attacker, target); // ทอยไว้แล้วก่อนถามปัด (true/false) · undefined = ยังไม่ทอย
  if (pre === true || Parry.skillParried(attacker, target, reason)) return true;
  return pre === false ? false : skillDodgeRoll(attacker, target, reason);
}
// ทอยอย่างเดียว (ระบบปัดป้องทอยล่วงหน้าก่อนถามปัด)
function skillDodgeRoll(attacker, target, reason) {
  const d = roll(attacker, target);
  if (!d) return false;
  match.lastLog.push(d.kind === "granted" ? `💨 ${target.name} ${d.name} — หลบ${reason} ได้`
    : d.kind === "cover" ? `${d.icon} ${target.name} หลบ${reason}ใน${d.name}ได้ (${d.pct}%)`
      : `💨 ${target.name} หลบ${reason} ได้ (${d.pct}%)`);
  return true;
}
// ของในด่าน (ปืนใหญ่ · ตอร์ปิโด · หิมะถล่ม · เสาล้ม … — ทางเดียวของทุกลูกเล่นด่าน)
//  by = ผู้เล่นที่ใช้ของชิ้นนั้น → นับเป็นการโจมตีของเขาเต็มตัว (ถูกโจมตี · หลบแน่นอนจากต้นไม้/Hei/Crystal · แม่นยำ · เครื่องราง)
//  ไม่มี by (ภัยของด่านเอง) → หลบหลีก/หลบเฉพาะตัว/ช่องกำบัง — ไม่กินผลหลบแน่นอน 1 ครั้งที่เก็บไว้กันคน
function stageDodge(target, { by = null, name = "กับดัก" } = {}) {
  if (!target || !target.alive) return false;
  if (by && by.id !== target.id) return skillDodge(by, target, name);
  const c = chances(target), hit = (pct) => pct > 0 && Math.random() * 100 < pct;
  if (!(hit(c.evade) || hit(c.own) || (c.cover && hit(c.cover.pct)))) return false;
  match.lastLog.push(`💨 ${target.name} หลบ${name}ได้`);
  return true;
}
