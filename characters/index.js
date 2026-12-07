// ============================================================
// Character hook bundle used by server/ as CHAR_HOOKS[characterId].
// ตัวละครใหม่ต้อง require แล้วต่อท้าย CHARACTER_MODULES ที่นี่
// ============================================================

const muimi = require("./muimi"); // มุยมิ — ระดับง่าย
const oberon_summer = require("./oberon_summer"); // โอเบรอน (ฤดูร้อน) — ระดับกลาง
const echo = require("./echo"); // Echo — พิเศษ (ขยายร่างบนกระดาน)
const sora_otosumi = require("./sora_otosumi"); // โซระ โอโตสุมิ — ระดับง่าย (แปลงร่าง My-Th)
const ice_spike = require("./ice_spike"); // Ice Spike — ระดับยาก (ธารน้ำแข็ง / ไถลชน / หนามน้ำแข็ง)
const { kate, emiliko } = require("./kate_emiliko"); // เคท & เอมิลิโกะ — ระดับยาก (ผู้เล่น 1 คนคุม 2 ตัว — server/duo.js)
const gyro_zeppeli = require("./gyro_zeppeli"); // ไจโร เซปเปลี่ — ระดับยาก (ลูกเหล็ก 2 ลูก / ม้าวาลคิรี / สัดส่วนทองคำ)
const dio_brando = require("./dio_brando"); // ดิโอ บรันโด (Stardust Crusaders) — ระดับกลาง (Time Meter / BloodStack / Za warudo / Road Roller / Last Stand)
const diego_alt = require("./diego_alt"); // ดิเอโก้ แบรนโด (โลกคู่ขนาน) — ระดับยาก (คลังเครื่องมือ / ปืนลูกโม่ / เดอะเวิลด์ หยุดเวลา / ม้าซิลเวอร์ บูลเล็ต)
const fern = require("./fern"); // เฟิร์น — ระดับกลาง (Zoltraak แนวตรง / Energy 10 / ครั้งที่ 6 ทะลุเกราะ + รีเซ็ทคูลดาวน์ / ท่าไม้ตายซ่อนเร้นมานา)
const celine = require("./celine"); // องค์หญิงดอกไม้ เซลิน — พิเศษ (คฑา 4 แบบ / อาวุธ 6 แบบ / พุ่มดอกไม้ server/flora.js / ราชาดอกไม้)
const kensaki_kazuma = require("./kensaki_kazuma"); // เคนซากิ คาซุมะ — ยาก (ร่างมนุษย์/Blade / Blay Rouzer การ์ด 9 ใบ / Rouze ท่า Lightning)
const trafalgar_law = require("./trafalgar_law"); // ทราฟาก้า ลอว์ — พิเศษ · unique (Room / ศัลแพทย์ 4 แบบ / Gamma Knife · Mess / Counter Shock)
const roland = require("./roland"); // โรลันด์ Black Silence — ยาก · unique (การ์ดอาวุธ 9 แบบ · Emotion · Furioso)
const giorno_giovanna = require("./giorno_giovanna"); // โจรุโน่ โจวาน่า — ปานกลาง (สะท้อน · ต้นไม้หลบ/ตรึง · Muda ฮีลแล้วสตั้น · ตีเพื่อน = ฮีล)
const midoriya_izuku = require("./midoriya_izuku"); // มิโดริยะ อิซึคุ — กลาง (Smash 5 แบบ ไม่ใช้แต้ม ดาเมจเข้าตัวเอง · กรวย/แนว · ผลักสุดระยะ · Full Cowl · One for All เยียวยา ×2 ลม→ไฟฟ้า)
const freddy_fazbear = require("./freddy_fazbear"); // เฟรดดี้ ฟาซแบร์ — เอาฮา (ไม่มีสกิล · กลางวันล่องหน + มินิเกมประตู · กลางคืนเดิน 9)
const master = require("./master"); // Master — Boss (2 เฟส Zombie/Holy · ลงจากฟ้า · อัญเชิญ · Twin Sword Slam / Knockdown Slash / Smite)
const Status = require("./_universal_status");

// ลำดับในรายการนี้ = ลำดับที่ engine กระจายฮุคแบบ broadcast (resetCombat / onRoundStartTick / onEndTurn / onDeath — combat.broadcastHook)
//  โอเบรอนมาก่อนมุยมิ และโซระมาก่อน Echo ตามลำดับที่ server/ เคยเรียกตรงๆ — ตัวใหม่ต่อท้ายได้เลย
const inui_takumi = require("./inui_takumi"); // อินุอิ ทาคุมิ — ปานกลาง (Faiz Phone · Start Up)
const foxy = require("./foxy"); // ฟ็อกซี่ — เอาฮา (กลางวันเดิน 3 ตี 5 / กลางคืนเดิน 9 ตี 3 · ท่าพุ่ง 7×1 · แต้มสมอง — GRID_PLAN §7.37)
const naruhodo_ryuichi = require("./naruhodo_ryuichi"); // นารุโฮโดะ ริวอิจิ — พิเศษ (หลักฐาน/ข้อแก้ตัว · ศาล server/court.js · รอเดี๋ยว!!! แทรกตา)
const diego_dino = require("./diego_dino"); // ดิเอโก้ แบรนโด (อสูรกายดึกดำบรรพ์) — ยาก · โหมดของ diego_alt ในหน้าเลือกตัว (ไวรัสบรรพกาล / ร่างไดโนเสาร์ / ควบคุมร่าง server/possess.js)
const vergil = require("./vergil"); // เวอจิล — พิเศษ (ฟันรัวคอมโบ A+ · Doppelganger · Judgment Cut End ที่ 30 HIT — GRID_PLAN §7.40)
const armstrong = require("./armstrong"); // อาร์มสตรอง — กลาง (ขอสักหมัดเถอะ สวนกลับ/ช่วยเหลือ · Nanomachines เปิดปิด · QTE กดรัว ยืนวัดกันบลูกผู้ชาย/ไปคุยกับรากมะม่วง — GRID_PLAN §7.39)
const joshua_rosfield = require("./joshua_rosfield"); // โจชัว รอสฟิลด์ — Boss (เทพไฟ FFXVI · กรวยไฟ/พรของนกเพลิง/สวมร่างนกเพลิง · ลุกไหม้ = ฟื้น — GRID_PLAN §7.41)
const ophy = require("./ophy");
const chaika = require("./chaika"); // ไจกะ ทราบัน — กลาง (ตั้งปืนประจำตำแหน่ง · กระสุนเวทย์ 7 แบบ · ลังเพลิง · จ่ายด้วยเลือด — GRID_PLAN §7.48) // Ophy นักเล่นแร่แปรธาตุ — ยาก (กระเป๋าวิเศษ 6×3 · ปรุงยา 11 สูตร · ปืนยิงยา 3×3 · Lock in สวนกลับ · calculated — GRID_PLAN §7.43)
const oberon_vortigern = require("./oberon_vortigern"); // โอเบรอน (วอร์ติเกิร์น) — ร่างที่สองของการ์ดโอเบรอน (Vesper · เคียวยมทูต · สนธยายามค่ำคืน สนามกลืนกิน 10×10 — GRID_PLAN §7.46)
const bamboo_kim = require("./bamboo_kim"); // Bamboo-hatted Kim — unique (Poise · ทอยลูกเต๋าแข่ง · ฟาดฟันลงตั้งท่า · Yield My Flesh — GRID_PLAN §7.47)

const CHARACTER_MODULES = [
  oberon_summer,
  muimi,
  sora_otosumi,
  echo,
  ice_spike,
  kate,
  emiliko,
  gyro_zeppeli,
  diego_alt,
  fern,
  celine,
  kensaki_kazuma,
  trafalgar_law,
  giorno_giovanna,
  roland,
  inui_takumi,
  dio_brando,
  freddy_fazbear,
  midoriya_izuku,
  master,
  diego_dino,
  foxy,
  naruhodo_ryuichi,
  armstrong,
  vergil,
  joshua_rosfield,
  ophy,
  oberon_vortigern,
  chaika,
  bamboo_kim,
];

const CHAR_HOOKS = {};
for (const mod of CHARACTER_MODULES) CHAR_HOOKS[mod.id] = mod;
// ตัวอัญเชิญของ Master (characters/_master_summon.js) — ฮุครายตัว ไม่อยู่ใน MODULES
CHAR_HOOKS.master_summon = require("./_master_summon");
// รายการตามลำดับ (ไม่ enumerable — CHAR_HOOKS ยังเป็นแผนที่ id → โมดูลล้วนๆ)
// "แม่นยำ" จากออร่า (ฮุค auraAccurate(p)) — _universal_status.accurateActive ถามทุกแหล่ง
for (const mod of CHARACTER_MODULES) if (typeof mod.auraAccurate === "function") Status.addAccurateSource((p) => mod.auraAccurate(p));
Status.addAccurateSource((p) => require("../server/charms").aimActive(p)); // เครื่องรางเนตรเหยี่ยว: การกระทำแรกของเทิร์น
Object.defineProperty(CHAR_HOOKS, "MODULES", { value: Object.freeze(CHARACTER_MODULES.slice()) });

module.exports = CHAR_HOOKS;
