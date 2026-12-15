// ============================================================
//  องค์หญิงดอกไม้ เซลิน (Céline — Fire Emblem Engage) — ระดับพิเศษ · id "celine" · กติกาที่ผู้ใช้ตัดสิน GRID_PLAN §7.15
//
//  ค่าพื้นฐาน: พลังชีวิต 10 · เกราะ 5 (ค่าจริงในเกม · ไม่บวกโบนัสกลาง) · พลังโจมตี 1 · เดิน 4 · แต้มสกิลสูงสุด 8 (ค่ากลาง)
//  จุดด้อย: ซ่อนตัวในพุ่มไม่ได้เลย (ฮุค bushExposed — server/visibility.js) · คนอื่นในพุ่มใช้กติกาพุ่มกลางตามเดิม
//  พุ่มดอกไม้ของเซลิน = ชั้นพื้น server/flora.js (special "bloom": หลบหลีก +20% · ซ่อนตัว · เดิน 1 ก้าว) — วางทับช่องเดิม ผลช่องเดิมหาย
//
//  ความอ่อนโยน (พื้นฐาน · ปุ่มหลายตัวเลือก): รวมกันกดได้ 3 ครั้งต่อเทิร์น · ไม่กินโควตาสกิล · ใช้แล้วยังเดินได้
//    คฑาแห่งการเยียวยา (1 · 1 คนในระยะเดิน รวมตัวเอง · ศัตรูได้): เป้า +1 + ล้างดีบัฟ 1 · เซลิน +1 + ล้างดีบัฟ 1 (เลือกตัวเอง = ชุดเดียว)
//      มี 5 ครั้ง แต่ละครั้งที่ใช้คืนเองหลัง 5 เทิร์น (healCharges · ผู้ใช้ 2026-12-08)
//    คฑาแห่งการกีดกัน (2 · ช่องกลางในระยะเดิน): กำแพงน้ำแข็ง 3×1 / 1×3 (orient) — อยู่จนต้นตาเดินถัดไปของเซลิน · โดนโจมตีครั้งเดียวแตก
//      (ชั้นหนามของ server/ice.js — wall: true · ทางตีหนามเดิม) · วางทับคน = ผลัก 1 ช่องตามทิศที่เลือก (ตั้งฉากกับกำแพง) · ใช้ครบ 2 ครั้ง → คูลดาวน์ 3
//    คฑาแห่งการเคลื่อนย้าย (2 · ระยะ 5 · คูลดาวน์ 3): สลับเซลินกับเป้า 1 คน หรือจับคู่ 2 คนสลับกัน · ตัว 2×2 ขึ้นไป/ขี่-ถูกขี่ไม่ได้
//    คฑาแห่งการรังสรรค์ (1 · ทั้งแผนที่): พุ่มดอกไม้ 1 ช่อง อยู่ 5 เทิร์น
//  ความแข็งกร้าว (รอง · 0 แต้ม · ไม่จำกัด · ไม่กินโควตา · ไม่ล็อกการเดิน): เลือกอาวุธที่ถือ (เริ่มเกม ดาบเล็ก)
//    ดาบ (ประชิด): ดาบเล็ก หลบหลีกเฉพาะตัว 5% + ตี/รอแล้วเดินต่อได้อีกรอบ (canto — ทำได้แค่เดิน/รอ) · ดาบมังกรแดง คริ 50% ·
//      ดาบใหญ่ พลังโจมตี +1 + ผลัก 1 ช่อง · ตีแล้วกลับเป็นดาบเล็ก + ดาบใหญ่คูลดาวน์ 5 (ผู้ใช้สั่ง 2026-10-24 · ตีที่ปลดเป็นดาบเล็กไม่ได้เดินต่อ)
//    สื่อเวทย์ (ระยะ 1–3): ไฟ ลุกไหม้ 1 · น้ำ ธาตุน้ำ (แทนลม 2026-12-08) · ไฟฟ้า ช็อต 2 เทิร์น
//  สวนดอกไม้ของฉัน (ท่าไม้ตาย · 6 · กินโควตา · ใช้แล้วยังเดินได้): บัฟราชินีดอกไม้ 5 เทิร์น (statuses.celineKing · บัฟ 2026-10-21 — เดิม 3)
//    — เดินตามช่องดอกไม้ไม่เสียก้าว (Board opts.flowerWalk) · อัตราคริ +50% · คริของตีปกติ/ฟื้นฟู ×3 · ต้นเทิร์นแต้มสกิล +1
//    · กดเทิร์น N → กดได้อีก N+8 (คูลดาวน์ 3 นับหลังบัฟหมด)
//  เวลาน้ำชา (ติดตัว · เนิฟ 2026-10-22): ต้นเทิร์นยืนในพุ่ม (ของใครก็ได้) ติดกัน 2 เทิร์น = ฟื้น 1 แล้วนับใหม่ · ออกจากพุ่ม = นับใหม่
//    · การรักษานี้ติดคริไม่ได้ · ในพุ่มคริ +20%
//    ติดคริได้ทุกอย่างของความอ่อนโยน/ความแข็งกร้าว ยกเว้นกำแพง พุ่ม และการเคลื่อนย้าย (ผู้ใช้ตัดสิน) — ฟื้นฟูคริ = ×2 (×3 ราชินีดอกไม้)
//  สวนดอกไม้ (ติดตัว 2): ทุกช่องที่เดินผ่าน (รวมช่องออกตัว/ปลาย) เกิดพุ่มใต้เท้า 5 เทิร์น (afterWalk — ย้อนการเดินได้ · บัฟ 2026-10-22 เดิม 3)
//    · ถูกผลัก/กระเด็น/ดึงก็เกิดตามทางที่ถูกพาผ่าน (onForcedMove — ผู้ใช้สั่ง 2026-10-22) · สลับตำแหน่ง (วาร์ป) ไม่เกิด
//    · เหยียบพุ่มเดิมไม่นับเวลาใหม่
//  ลบสกิลติดตัว (server/passiveSeal.js): ซ่อนในพุ่มได้ตามกติกากลาง · ไม่มีคริในพุ่ม · การรักษาของคฑาไม่ติดคริ · เวลาน้ำชาไม่นับ/ไม่ฟื้น
//    · เดิน/ถูกผลักไม่เกิดพุ่ม · คริของอาวุธ (ดาบมังกรแดง) / ราชินีดอกไม้ ของตีปกติยังอยู่ (ผลอาวุธ/ท่าไม้ตาย)
//  เสียงพากย์ตอนตี: เล่นเองตอนเริ่มฉากตี (preAttackClip) — ติดคริ = ไม่เล่น (คลิปคริมีเสียงของตัวเอง — ผู้ใช้สั่ง 2026-10-22)
//  ตีปกติติดคริ = คลิปคริตามสายอาวุธก่อนฉากตีทุกครั้ง (ฮุค preAttackClip — server/phases/attack.js)
//  เอฟเฟกต์: engine.boardFx("celineFx", …) ตามสัญญา .claude/plans/celine-contract.md §5
// ============================================================
const Board = require("../server/board");
const Flora = require("../server/flora");
const PassiveSeal = require("../server/passiveSeal");

const ID = "celine";
const DIR = "/characters/celine";
const IMG = {
  base: `${DIR}/celine.webp`,
  skill1: `${DIR}/celine_skill1.webp`,
  skill2: `${DIR}/celine_skill2.webp`,
  skill3: `${DIR}/celine_skill3.webp`,
};
const ICON = (k) => `${DIR}/icons/${k}.svg`;
const VIDEO = { critSword: `${DIR}/celine_crit_sword.mp4`, critMage: `${DIR}/celine_crit_mage.mp4` };
const CUT = { critSword: "celineCritSword", critMage: "celineCritMage", ult: "celineUlt" };
const FX = "celineFx"; // socket event (client/src/board/celineFx.js)
// เสียงพากย์ตามเหตุการณ์ (server/voice.js — client/public/characters/celine/voice/)
const VOICE = {
  turn: ["celine_v_turn1", "celine_v_turn3", "celine_v_turn4", "celine_v_turn5"],
  strike: [], // เล่นเองใน preAttackClip (ติดคริ = เงียบ ไม่ทับคลิป)
  struck: ["celine_v_struck1", "celine_v_struck2", "celine_v_struck3"],
  // turn2 ตัดออก 2026-12-08 (ผู้ใช้: เป็นเสียงผู้ชาย) — ไฟล์ยังอยู่ในโฟลเดอร์ voice
  basic: ["celine_v_tender1", "celine_v_tender2", "celine_v_tender3"],
  secondary: ["celine_v_weapon1", "celine_v_weapon2"],
  ultimate: ["celine_v_ult1", "celine_v_ult2"],
};
const STRIKE_VOICE = ["celine_v_strike1", "celine_v_strike2", "celine_v_strike3", "celine_v_strike4", "celine_v_strike5"];

const HP = 10; // ค่าจริงในเกม (ผู้ใช้สั่ง 2026-12-08) — ไม่รับโบนัสกลาง +3/+2 (server/combat.js STAT_BONUS_OF.celine)
const ARMOR = 5;
const TENDER_PER_TURN = 3;
const HEAL_AMT = 1;
const HEAL_LIMIT = 5; // = HEAL_CHARGES (ผู้ใช้ 2026-12-08)
const HEAL_CD = 5;
const WALL_LIMIT = 2;
const WALL_CD = 3;
const WALL_LEN = 3;
const SWAP_RANGE = 5;
const SWAP_CD = 3;
const GREAT_CD = 5; // (เลิกใช้ — ดาบใหญ่ถอดออก 2026-12-08)     // ดาบใหญ่: ตีแล้วกลับเป็นดาบเล็ก + คูลดาวน์ (ผู้ใช้สั่ง 2026-10-24)
const BLOOM_TURNS = 5;  // คฑาแห่งการรังสรรค์
const TRAIL_TURNS = 5;  // รอยเท้า (สวนดอกไม้ · บัฟ 2026-10-22 เดิม 3)
const ULT_TURNS = 5;     // บัฟ 2026-10-21 (เดิม 3)
const ULT_CD = ULT_TURNS + 3; // กดเทิร์น N → กดได้อีก N+8 (คูลดาวน์ 3 นับหลังบัฟหมด — ผู้ใช้ตัดสิน 2026-10-21)
const KING_CRIT = 30;   // ราชินีดอกไม้: อัตราคริ +30% (ผู้ใช้ 2026-12-08 · เดิม 50)
const KING_SP = 1;      // ราชินีดอกไม้: ต้นเทิร์นแต้มสกิล +1
const STRIKE_CAP = 6;   // เพดานดาเมจต่อเป้าต่อการตี 1 ครั้ง (รวมปฏิกิริยา · คริ)
const BUSH_CRIT = 0; // ยืนในพุ่มคริ +20% ถอดออก 2026-12-08 (ผู้ใช้)
const WEAPON_CRIT = 20; // อัตราคริประจำดาบเลวิล/สื่อเวทย์ทุกแบบ (ผู้ใช้ 2026-12-08) — เวลาน้ำชาใช้อัตราเดียวกัน
const HEAL_CHARGES = 5; // คฑาแห่งการเยียวยา: 5 ครั้ง แต่ละครั้งคืนเองหลัง 5 เทิร์น (ผู้ใช้ 2026-12-08)
const WIND_RANGE = 5, WIND_RADIUS = 3; // เวทย์ลม: ระยะ 5 · ศัตรูทุกคนในรัศมี 3 รอบเป้า (กรอบ 7×7)
const TEA_HEAL = 1;
const TEA_TURNS = 2;    // ต้นเทิร์นยืนในพุ่มติดกันกี่เทิร์นถึงฟื้น (เนิฟ 2026-10-22)
const KING = "celineKing";

// ความแข็งกร้าว (ผู้ใช้ 2026-12-08): ดาบเลวิล (เลือกธาตุตอนถือ 🌿/💧/🔥/⚡) + สื่อเวทย์ไฟ/น้ำ/ไฟฟ้า/ลม · ถอดดาบเล็ก/ดาบมังกรแดง/ดาบใหญ่
//  ทุกอาวุธคริ 20% · สื่อเวทย์ไฟ/น้ำ/ไฟฟ้าโดนเป้า = กระจายไปช่องบน/ล่าง/ซ้าย/ขวาของเป้า (ศัตรูบนนั้นโดนเต็ม) · เวทย์ลม = ศัตรูทุกคนในรัศมี 3 รอบเป้า
const LEVIN_DESC = "ประชิด · คริ 20% · ตีโดน = พุ่มดอกไม้งอกใต้เป้า · ตีหรือรอแล้วเดินต่อได้อีกรอบ (ทำได้แค่เดินกับรอ)";
const MAGIC_DESC = "ระยะ 3 · คริ 20% · โดนเป้า = กระจายไปช่องบน/ล่าง/ซ้าย/ขวาของเป้า (ศัตรูโดนเต็ม)";
const WEAPONS = {
  levinPlant: { name: "ดาบเลวิล 🌿", short: "เลวิล 🌿", cls: "sword", canto: true, crit: WEAPON_CRIT, el: "plant", desc: `${LEVIN_DESC} · ธาตุพืช` },
  levinWater: { name: "ดาบเลวิล 💧", short: "เลวิล 💧", cls: "sword", canto: true, crit: WEAPON_CRIT, el: "water", desc: `${LEVIN_DESC} · ธาตุน้ำ` },
  levinFire: { name: "ดาบเลวิล 🔥", short: "เลวิล 🔥", cls: "sword", canto: true, crit: WEAPON_CRIT, el: "fire", desc: `${LEVIN_DESC} · ธาตุไฟ` },
  levinBolt: { name: "ดาบเลวิล ⚡", short: "เลวิล ⚡", cls: "sword", canto: true, crit: WEAPON_CRIT, el: "bolt", desc: `${LEVIN_DESC} · ธาตุสายฟ้า` },
  fire: { name: "เวทย์ไฟ", cls: "magic", crit: WEAPON_CRIT, el: "fire", burn: 1, splash: true, desc: `${MAGIC_DESC} · ลุกไหม้ 1 · ธาตุไฟ` },
  water: { name: "เวทย์น้ำ", cls: "magic", crit: WEAPON_CRIT, el: "water", splash: true, desc: `${MAGIC_DESC} · ธาตุน้ำ (ศัตรูบนพุ่มดอกไม้ = เบ่งบาน)` },
  thunder: { name: "เวทย์ไฟฟ้า", cls: "magic", crit: WEAPON_CRIT, el: "bolt", shock: 2, splash: true, desc: `${MAGIC_DESC} · ช็อต 2 เทิร์น · ธาตุสายฟ้า` },
  wind: { name: "เวทย์ลม", cls: "wind", crit: WEAPON_CRIT, el: "wind", desc: `ระยะ ${WIND_RANGE} · คริ 20% · ศัตรูทุกคนในรัศมี ${WIND_RADIUS} รอบเป้าโดนด้วย · ธาตุลม` },
};
const WEAPON_KEYS = Object.keys(WEAPONS);
// ร่ายเวท (ความแข็งกร้าว — ผู้ใช้ 2026-12-09): ตีปกติ = ดาบเลวิล 🌿 ตายตัว · สื่อเวทย์ย้ายมาเป็นสกิลรอง
//  เลือกช่องกลางในระยะ → ศัตรูในข้าวหลามตัดรัศมี (แบบ Buster ของไจกะ) โดนดาเมจ 1 + ผลของธาตุ · ทอยหลบรายคน · ปัดได้
//  1 แต้ม · 2 ครั้งต่อเทิร์น · ไม่กินโควตา · ร่ายแล้วยังตี/เดินได้ · เพดานดาเมจต่อเป้าต่อการร่าย = STRIKE_CAP
//  ระยะ/รัศมี: ไฟ น้ำ ไฟฟ้า ระยะ 5 รัศมี 2 (ผู้ใช้ 2026-12-09) · ลม ระยะ 5 รัศมี 2
const MAGIC = {
  fire: { ...WEAPONS.fire, range: 5, blast: 2 },
  water: { ...WEAPONS.water, range: 5, blast: 2 },
  thunder: { ...WEAPONS.thunder, range: 5, blast: 2 },
  wind: { ...WEAPONS.wind, range: WIND_RANGE, blast: 2 },
};
const MAGIC_KEYS = Object.keys(MAGIC);
const CAST_COST = 1, CAST_LIMIT = 2, CAST_DMG = 1;
const CAST_BEAT = 0.6; // วิ: เวทลอยถึงช่องกลาง (celineFx fire/water/thunder/wind ปะทะที่ ~50%)
const castLeft = (engine, p) => { const s = st(p); return s.castRound === engine.roundNumber ? Math.max(0, CAST_LIMIT - (s.castUsed || 0)) : CAST_LIMIT; };
const castArea = (m) => ({ kind: "tile", range: m.range, blast: m.blast, place: "any", hostile: true });
const RANGE = { sword: [1, 1], magic: [1, 3], wind: [1, WIND_RANGE] };
const STYLE = { levinPlant: "celineLevinPlant", levinWater: "celineLevinWater", levinFire: "celineLevinFire", levinBolt: "celineLevinBolt", fire: "celineFire", water: "celineWater", thunder: "celineThunder", wind: "celineWind" };
const SOUND = { levinPlant: "dagger", levinWater: "dagger", levinFire: "dagger", levinBolt: "dagger", fire: "fire", water: "water", thunder: "thunder", wind: "wind" };

const MOV_AREA = "mov";
// คฑาแห่งการรังสรรค์ "ที่ไหนก็ได้บนแผนที่": ระยะต้องเกินระยะไกลสุดของทุกแผนที่ (นับแบบ Manhattan) — 14×14 = 26 · Nautilus 20×16 = 34 · Eos 32×32 = 62
//  เดิม 26 ไปไม่ถึงมุมไกลของแผนที่ใหญ่ (แก้ 2026-12-08) · client ป้าย "ทั้งสนาม" เมื่อ ≥ 26
const WHOLE_MAP = 99;
const TENDER = {
  heal: { name: "คฑาแห่งการเยียวยา", short: "เยียวยา", cost: 1, // ลดราคา 2→1 (ผู้ใช้ 2026-12-08 — แต้มตึง)
    area: { kind: "target", range: MOV_AREA, self: true },
    desc: `1 คนในระยะเดิน (รวมตัวเอง · ศัตรูได้): ฟื้นพลังชีวิต ${HEAL_AMT} + ล้างดีบัฟ 1 อย่าง · เซลินได้ด้วย (เลือกตัวเอง = ครั้งเดียว) · ติดคริได้ (มี ${HEAL_CHARGES} ครั้ง แต่ละครั้งคืนเองหลัง ${HEAL_CD} เทิร์น)` },
  wall: { name: "คฑาแห่งการกีดกัน", short: "กีดกัน", cost: 2, // 3→2 (ผู้ใช้ 2026-12-08)
    area: { kind: "tile", range: MOV_AREA, place: "wall", rect: [WALL_LEN, 1] },
    desc: `กำแพงน้ำแข็ง 3×1 หมุนได้ ช่องกลางในระยะเดิน: กันทางเดินจนตาเดินถัดไปของเซลิน · โดนโจมตีครั้งเดียวแตก · วางทับคน = ผลัก 1 ช่อง (ใช้ครบ ${WALL_LIMIT} ครั้ง คูลดาวน์ ${WALL_CD} เทิร์น)` },
  // เคลื่อนย้าย (ผู้ใช้ 2026-12-08 รวมสลับตัวเอง + จับคู่เป็นอันเดียว): เลือก 2 คน · เลือกเซลินเป็น 1 ใน 2 = สลับกับเซลิน
  swap: { name: "คฑาแห่งการเคลื่อนย้าย", short: "เคลื่อนย้าย", cost: 2, // 3→2 (ผู้ใช้ 2026-12-08)
    area: { kind: "target", range: SWAP_RANGE, count: 2, self: true },
    desc: `เลือก 2 คนในระยะ ${SWAP_RANGE} (เลือกตัวเองได้) แล้วสลับตำแหน่งกัน · ตัว 2×2 ขึ้นไปไม่ได้ (คูลดาวน์ ${SWAP_CD} เทิร์น)` },
  bloom: { name: "คฑาแห่งการรังสรรค์", short: "รังสรรค์", cost: 1, area: { kind: "tile", range: WHOLE_MAP, place: "bloom" },
    desc: `พุ่มดอกไม้ 1 ช่องที่ไหนก็ได้บนแผนที่ อยู่ ${BLOOM_TURNS} เทิร์น` },
};
const TENDER_KEYS = Object.keys(TENDER);
const ICON_OF = { heal: "heal", wall: "wall", swap: "swap", bloom: "bloom" };
const ORIENTS = { h: [WALL_LEN, 1], v: [1, WALL_LEN] };
const PUSH_DIRS = { h: ["up", "down"], v: ["left", "right"] };

const isCeline = (p) => !!p && p.characterId === ID && (!p.summon || p.summon.full);
// ฮุคที่ไม่ได้รับ engine อ่านเลขเทิร์นจาก engine กลาง (require ตอนเรียก — กันวน)
function eng() { return require("../server/engine").engine; }
function fresh() {
  return {
    weapon: "levinPlant",
    tenderRound: 0, tenderUsed: 0, // ความอ่อนโยนที่กดในเทิร์น tenderRound
    healCount: 0, healReady: 0, healCharges: [], // เยียวยา: เทิร์นที่แต่ละครั้งที่ใช้ไปจะคืน (ผู้ใช้ 2026-12-08)
    wallCount: 0, wallReady: 0,
    swapReady: 0,
    ultReady: 0,
    teaStreak: 0,                  // เวลาน้ำชา: ต้นเทิร์นที่ยืนในพุ่มติดกัน (ครบ TEA_TURNS = ฟื้น)
    kingSever: 0,                  // ลำดับตอนได้ราชินีดอกไม้ (engine.severStamp — ฮุค severables)
  };
}
function st(p) { return p.celine || (p.celine = fresh()); }
const cdLeft = (ready, round) => Math.max(0, (ready || 0) - round);
const weaponOf = () => WEAPONS.levinPlant; // ตีปกติ = ดาบเลวิล 🌿 เสมอ (ผู้ใช้ 2026-12-09 — สื่อเวทย์ย้ายเป็นสกิลรอง "ร่ายเวท")
// เยียวยา: ครั้งที่ยังใช้ไม่ได้ (ยังไม่คืน) · ครั้งถัดไปคืนอีกกี่เทิร์น
const healBusy = (s, r) => (s.healCharges || []).filter((t) => t > r);
const healLeft = (s, r) => HEAL_CHARGES - healBusy(s, r).length;
const healWait = (s, r) => (healLeft(s, r) > 0 ? 0 : Math.min(...healBusy(s, r)) - r);
const kingOn = (p) => isCeline(p) && ((p.statuses && p.statuses[KING]) || 0) > 0;
function tenderLeft(engine, p) {
  const s = st(p);
  return TENDER_PER_TURN - (s.tenderRound === engine.roundNumber ? s.tenderUsed : 0);
}
function fx(engine, p, kind, extra) {
  engine.boardFx(FX, { kind, id: p.id, color: engine.colorOf(p), ...(p.pos ? { at: { ...p.pos } } : {}), ...extra });
}
// ยืนในพุ่ม (แผนที่รวมชั้น — พุ่มดอกไม้ของเซลิน/ภูมิภาค II/ป่าทึบ) · ตัวใหญ่ไม่นับ
function inBloom(engine, p) {
  if (!p || !p.alive || !p.pos || engine.sizeOf(p) > 1) return false;
  return Board.bushPatchOf(engine.boardMap(), p.pos.x, p.pos.y) !== null;
}
// อัตราคริของเซลิน (%) ไม่รวมคริสนาม: อาวุธ 20 · ราชินีดอกไม้ +30 (ผู้ใช้ 2026-12-08)
function ownCrit(engine, p) {
  return (weaponOf(p).crit || 0) + (kingOn(p) ? KING_CRIT : 0);
}
// ทอยคริของการรักษา (อัตราเดียวกับตีปกติ: สนาม + เฉพาะตัว) → ตัวคูณ (1 = ไม่ติด)
function healCrit(engine, p) {
  if (PassiveSeal.sealed(p)) return 1; // ลบสกิลติดตัว = การรักษาไม่ติดคริ
  const pct = (engine.critBonusFor(p) || 0) + ownCrit(engine, p);
  if (!(pct > 0) || Math.random() * 100 >= pct) return 1;
  return 2; // คริ ×2 ตามปกติ (×3 ของราชินีดอกไม้ถอดออก 2026-12-08)
}
const LINE = Board.LINE_DIRS;
const dirVec = (d) => (LINE[d] ? { x: LINE[d][0], y: LINE[d][1] } : null);
// ทิศผลักออกจากเซลิน (แกนที่ห่างมากกว่า · เท่ากัน = แกนตั้ง) — ตัวใหญ่วัดจากกลางตัว
function awayDir(engine, from, t) {
  const s = engine.sizeOf(t);
  const cx = t.pos.x + (s - 1) / 2 - from.x, cy = t.pos.y + (s - 1) / 2 - from.y;
  if (Math.abs(cy) >= Math.abs(cx) && cy !== 0) return { x: 0, y: Math.sign(cy) };
  if (cx !== 0) return { x: Math.sign(cx), y: 0 };
  return { x: 0, y: 1 };
}
const mounted = (engine, u) => !!(u && (u.mountId || engine.ride.riderOf(u)));
// ย้ายได้ด้วยคฑาแห่งการเคลื่อนย้าย: ยังอยู่บนกระดาน · ตัว 1×1 · ไม่ได้ขี่/ถูกขี่
const movable = (engine, u) => !!u && u.alive && !!u.pos && engine.sizeOf(u) <= 1 && !mounted(engine, u);

// ---------- ร่ายเวท (ความแข็งกร้าว) ----------
function castDesc(k) {
  const m = MAGIC[k];
  const extra = m.burn ? ` · ลุกไหม้ ${m.burn}` : m.shock ? ` · ช็อต ${m.shock} เทิร์น` : "";
  return `เลือกช่องกลางในระยะ${m.range === "mov" ? "เดิน" : ` ${m.range}`} · ศัตรูในรัศมี ${m.blast} ดาเมจ ${CAST_DMG}${extra} · ธาตุ${{ fire: "ไฟ", water: "น้ำ", bolt: "สายฟ้า", wind: "ลม" }[m.el] || ""} · คริ ${WEAPON_CRIT}% · ${CAST_COST} แต้ม · ${CAST_LIMIT} ครั้งต่อเทิร์น (ไม่นับโควตา · ร่ายแล้วยังตี/เดินได้)`;
}
function castTiles(engine, m, tile) {
  return require("../server/board").tilesInRange(engine.boardMap(), tile.x, tile.y, [0, m.blast], 1);
}
function cast(engine, p, form, tile) {
  const m = MAGIC[form], s = st(p), r = engine.roundNumber;
  if (!m || !tile) return;
  if (s.castRound !== r) { s.castRound = r; s.castUsed = 0; }
  s.castUsed += 1;
  const tiles = castTiles(engine, m, tile);
  const keys = new Set(tiles.map((t) => `${t.x},${t.y}`));
  fx(engine, p, "cast", { form, style: STYLE[form], to: { x: tile.x, y: tile.y }, tiles });
  engine.sfx(`celine_atk_${SOUND[form]}`);
  engine.skillBeat(CAST_BEAT, () => {
    const Board = require("../server/board");
    const foes = Object.values(engine.players).filter((u) => u.alive && u.pos && u.id !== p.id && !engine.sameTeam(p, u)
      && Board.footprint(u.pos.x, u.pos.y, engine.sizeOf(u)).some((c) => keys.has(`${c.x},${c.y}`)));
    // คริของการร่าย: คริสนาม + 20% + ราชินีดอกไม้ (ทอยครั้งเดียวต่อการร่าย) · ปฏิกิริยาคูณคริด้วย (เหมือนตีปกติ)
    const pct = (engine.critBonusFor(p) || 0) + ownCrit(engine, p);
    const mult = pct > 0 && Math.random() * 100 < pct ? 2 : 1;
    const M = engine.match || require("../server/match");
    M.strikeCap = { cap: STRIKE_CAP, used: {} };
    M.elemCritMult = mult;
    const hit = [];
    try {
      for (const u of foes) {
        const res = engine.skillStrike(p, u, ` ${m.name}`, { bonus: CAST_DMG - 1, critMult: mult });
        if (res.dodge || res.blocked) continue;
        hit.push(u);
        if (u.alive && m.burn && engine.applyBurn(u, m.burn) > 0) fx(engine, p, "burn", { targetId: u.id, at: u.pos ? { ...u.pos } : null, sound: "celine_fire_hit" });
        if (u.alive && m.shock && engine.applyShock(u, m.shock)) fx(engine, p, "shock", { targetId: u.id, at: u.pos ? { ...u.pos } : null, sound: "celine_thunder_hit" });
      }
      // เมล็ดพืชบนช่องในรัศมี (ไม่มีคนยืน) — ไฟ/สายฟ้าจุด · อยู่ในเพดานดาเมจของการร่ายนี้
      if (m.el === "fire" || m.el === "bolt") engine.withEffectSource(p, () => require("../server/element").withElement(m.el, () => require("../server/element").seedTileHit(tiles, m.el, p)));
    } finally { M.strikeCap = null; M.elemCritMult = 1; }
    engine.log(`🔮 ${p.name} ร่าย${m.name}${mult > 1 ? " (คริติคอล)" : ""}${hit.length ? ` — โดน ${hit.map((u) => u.name).join(", ")}` : ""}`);
  });
}

// ---------- คฑาแห่งการเยียวยา ----------
function heal(engine, p, t) {
  const s = st(p), r = engine.roundNumber;
  const mult = healCrit(engine, p);
  const amt = HEAL_AMT * mult;
  const self = t.id === p.id;
  const got = engine.withEffectSource(p, () => engine.healHp(t, amt)) || 0;
  const cleansed = engine.cleanseLatestDebuff(t);
  let selfGot = 0, selfCleansed = null;
  if (!self) {
    selfGot = engine.healHp(p, amt) || 0;
    selfCleansed = engine.cleanseLatestDebuff(p);
  }
  s.healCharges = [...healBusy(s, r), r + HEAL_CD]; // ครั้งนี้คืนหลัง 5 เทิร์น (แยกกันทีละครั้ง)
  const critTxt = mult > 1 ? ` (คริติคอล ×${mult})` : "";
  engine.log(`🌸 ${p.name} คฑาแห่งการเยียวยา → ${t.name} พลังชีวิต +${got}${self ? "" : ` · ${p.name} +${selfGot}`}${critTxt}`);
  fx(engine, p, "heal", { targetId: t.id, from: p.pos ? { ...p.pos } : null, to: t.pos ? { ...t.pos } : null, amt: got, selfAmt: selfGot, crit: mult > 1, mult, self, cleansed: !!cleansed, selfCleansed: !!selfCleansed });
  engine.sfx(mult > 1 ? "celine_heal_crit" : "celine_heal");
}

// ---------- คฑาแห่งการกีดกัน ----------
// แผนวางกำแพง: ช่องที่วางได้ + คนที่ต้องผลัก (ทิศ dir) → { tiles, pushes: [unit] } | null (วางไม่ได้)
function wallPlan(engine, p, tile, orient, dir) {
  const rect = ORIENTS[orient];
  if (!rect || !tile) return null;
  const tiles = engine.tileArea({ kind: "tile", rect }, tile);
  const map = engine.boardMap();
  const open = tiles.filter((t) => !map.terrain[Board.key(t.x, t.y)] && !engine.shopAt(t.x, t.y));
  if (!open.length) return null;
  const onWall = new Set(open.map((t) => Board.key(t.x, t.y)));
  const units = engine.boardUnits().filter((u) => Board.footprint(u.x, u.y, u.size || 1).some((c) => onWall.has(Board.key(c.x, c.y))));
  if (!units.length) return { tiles: open, pushes: [] };
  if (!PUSH_DIRS[orient].includes(dir)) return null;
  const v = dirVec(dir);
  const pushes = [];
  const seenBy = (u) => !engine.hiddenFromUnit(p, engine.players[u.id]);
  for (const u of units) {
    const o = engine.players[u.id];
    if (!o) return null;
    const big = (u.size || 1) > 1;
    const dest = { x: u.x + v.x, y: u.y + v.y };
    const ok = !big && !onWall.has(Board.key(dest.x, dest.y)) && engine.tileFree(dest.x, dest.y, u.id) && !mounted(engine, o);
    if (ok) { pushes.push(o); continue; }
    if (seenBy(u)) return null; // คนที่มองเห็นผลักไม่ได้ = เลือกทิศนี้ไม่ได้
    onWall.delete(Board.key(u.x, u.y)); // คนที่มองไม่เห็นผลักไม่ได้ = ช่องนั้นไม่มีกำแพง (ไม่บอกใบ้)
  }
  const left = open.filter((t) => onWall.has(Board.key(t.x, t.y)));
  return left.length ? { tiles: left, pushes } : null;
}
function wall(engine, p, tile, orient, dir) {
  const s = st(p), r = engine.roundNumber;
  const plan = wallPlan(engine, p, tile, orient, dir);
  if (!plan) return;
  // ทุกสกิลหลบได้ (กฎผู้ใช้ 2026-11-05 · แก้ 2026-12-09): ศัตรูที่จะถูกผลักทอยหลบ — หลบพ้น = ไม่ถูกผลัก ช่องนั้นไม่มีกำแพง ไม่ติดน้ำแข็ง
  plan.pushes = plan.pushes.filter((u) => !(foeOf(engine, p, u) && engine.skillDodge(p, u, " คฑาแห่งการกีดกัน")));
  const ctx = engine.ice.begin();
  const v = dirVec(dir);
  engine.withEffectSource(p, () => { for (const u of plan.pushes) engine.ice.pushUnit(u, v, ctx, 1); });
  for (const u of plan.pushes) engine.elementApply(u, "ice", p); // กำแพงน้ำแข็ง = ธาตุน้ำแข็ง ❄️ กับศัตรูที่ถูกผลัก (GRID_PLAN §8.7.1 · ไม่มีดาเมจ)
  // เส้นตายสำรอง: จบเทิร์นถัดไปหายเอง (ปกติหายตอนต้นตาเดินถัดไปของเซลินก่อน — clearWalls)
  const placed = plan.tiles.filter((t) => engine.tileFree(t.x, t.y) && engine.ice.placeWall(t.x, t.y, p.id, undefined, r + 1));
  s.wallCount += 1;
  if (s.wallCount >= WALL_LIMIT) { s.wallCount = 0; s.wallReady = r + WALL_CD; }
  fx(engine, p, "wall", { tiles: placed, orient });
  engine.sfx("celine_wall");
  engine.ice.flush(ctx);
  engine.log(`🧊 ${p.name} คฑาแห่งการกีดกัน — กำแพงน้ำแข็ง ${placed.length} ช่อง${plan.pushes.length ? ` · ผลัก ${plan.pushes.map((u) => u.name).join(", ")}` : ""}`);
}
// ต้นตาเดินถัดไปของเจ้าของ / ตกรอบ = กำแพงหาย
function clearWalls(engine, p, why) {
  const keys = engine.ice.wallsOf(p.id);
  const tiles = [];
  for (const k of keys) if (engine.ice.removeWall(k)) { const [x, y] = k.split(",").map(Number); tiles.push({ x, y }); }
  if (tiles.length) {
    fx(engine, p, "wallBreak", { tiles, why });
    engine.sfx("celine_wall_break");
  }
}

// ---------- คฑาแห่งการเคลื่อนย้าย ----------
// ศัตรูของเซลิน (ทอยหลบคฑาที่มีผลกับตัว)
const foeOf = (engine, p, u) => !!u && u.id !== p.id && !engine.sameTeam(p, u);
function swapUnits(engine, p, a, b, mode) {
  const s = st(p);
  // ทุกสกิลหลบได้ (กฎผู้ใช้ 2026-11-05 · แก้ 2026-12-09): ศัตรูที่ถูกสลับทอยหลบ — หลบพ้น = ไม่สลับ (ใช้คฑาไปแล้ว คูลดาวน์ตามปกติ)
  const dodged = [a, b].find((u) => foeOf(engine, p, u) && engine.skillDodge(p, u, " คฑาแห่งการเคลื่อนย้าย"));
  if (dodged) {
    s.swapReady = engine.roundNumber + SWAP_CD;
    engine.log(`🦋 ${p.name} คฑาแห่งการเคลื่อนย้าย — ${dodged.name} หลบได้ ไม่สลับตำแหน่ง`);
    return;
  }
  const pa = { ...a.pos }, pb = { ...b.pos };
  a.pos = { ...pb };
  b.pos = { ...pa };
  s.swapReady = engine.roundNumber + SWAP_CD;
  // เซลินย้ายตัวเอง: เดินยังไม่ได้ = เริ่มเดินจากช่องใหม่ · เดินไปแล้ว = การเดินของตานี้จบ (รอยเท้าคงไว้)
  const act = engine.action;
  if (act && engine.actorId === p.id && (a.id === p.id || b.id === p.id)) {
    if (act.moved) Object.assign(act, { locked: true, iceUndo: null });
    else Object.assign(act, { from: { ...p.pos }, path: null, trail: null });
  }
  fx(engine, p, "swap", { mode, a: { id: a.id, from: pa, to: { ...a.pos } }, b: { id: b.id, from: pb, to: { ...b.pos } } });
  engine.sfx("celine_swap");
  // ถูกย้าย = กับดักบนพื้นทำงาน (ตาข่ายของดิเอโก้) · ไม่ไถลบนน้ำแข็ง (วาร์ป — ไม่ส่งทิศ)
  engine.ice.forcedSlides([{ id: a.id, to: { ...a.pos }, warp: true }, { id: b.id, to: { ...b.pos }, warp: true }], p);
  engine.log(`🦋 ${p.name} คฑาแห่งการเคลื่อนย้าย — ${a.name} ⇄ ${b.name}`);
}

// พุ่มรอยเท้าที่ถูกถอด (ย้อน/เปลี่ยนเส้นทาง): รวบช่องที่หายจริงหลังจบคำสั่งนี้ (microtask — การเดินเส้นใหม่ปลูกกลับไปแล้วไม่นับ)
function queueFade(engine, p, r) {
  const s = st(p);
  const q = s.fadeQ || (s.fadeQ = []);
  q.push(r);
  if (q.length > 1) return;
  Promise.resolve().then(() => {
    const list = s.fadeQ || [];
    s.fadeQ = [];
    const gone = list.filter((x) => !Flora.at(x.x, x.y));
    if (s.trailShown) for (const x of gone) s.trailShown.delete(x.k); // เดินกลับมาช่องนี้ = งอกใหม่ให้เห็น
    if (gone.length) fx(engine, p, "trailFade", { tiles: gone.map((x) => ({ x: x.x, y: x.y })) });
  });
}
// ---------- คฑาแห่งการรังสรรค์ / สวนดอกไม้ ----------
function bloomAt(engine, p, tile) {
  const recs = Flora.lay(engine.boardMap(), [tile], p.id, BLOOM_TURNS, { made: true });
  if (!recs.length) return;
  fx(engine, p, "bloom", { tiles: recs.map((r) => ({ x: r.x, y: r.y })), made: true });
  engine.sfx("celine_bloom");
  engine.log(`🌷 ${p.name} คฑาแห่งการรังสรรค์ — พุ่มดอกไม้ (${BLOOM_TURNS} เทิร์น)`);
}


module.exports = {
  id: ID,
  IMG, ICON, VIDEO, CUT, FX, VOICE, HP, ARMOR, TENDER, TENDER_KEYS, TENDER_PER_TURN, WEAPONS, WEAPON_KEYS, STYLE,
  HEAL_AMT, HEAL_LIMIT, HEAL_CHARGES, WEAPON_CRIT, WIND_RANGE, WIND_RADIUS, HEAL_CD, WALL_LIMIT, WALL_CD, SWAP_RANGE, SWAP_CD, GREAT_CD, BLOOM_TURNS, TRAIL_TURNS, ULT_TURNS, ULT_CD, BUSH_CRIT, KING, KING_CRIT, KING_SP,
  isCeline, kingOn, inBloom, wallPlan,

  resetCombat(p) { p.celine = isCeline(p) ? fresh() : null; },
  maxHp() { return HP; },
  maxArmor() { return ARMOR; },
  voiceLines(p) { return isCeline(p) ? VOICE : null; },

  // ---------- การมองเห็น / การเดิน ----------
  bushExposed(p) { return isCeline(p) && PassiveSeal.on(p); }, // ลบสกิลติดตัว = จุดด้อยหายชั่วคราว
  // เดินบนพุ่มไม่เสียก้าวเฉพาะราชินีดอกไม้ (ผู้ใช้ 2026-12-08 "กลับแบบแรกสุด" — ยกเลิกเดินฟรีตลอด + ราชินีเดิน +1)
  flowerWalk(p) { return kingOn(p); },
  // เพลงราชินีดอกไม้ (ผู้ใช้ 2026-12-08): ตาของเซลินเอง = Blossom (ลุ้นระทึก) · นอกตา = Calm — เพลงเดียวกัน ยาวเท่ากัน
  //  client สลับแล้วเล่นต่อจากตำแหน่งเดิม (audio.js MUSIC_POSITION_GROUPS)
  skillMusic(engine, p) {
    if (!kingOn(p) || !p.alive) return null;
    return { music: engine.actorId === p.id ? "celine_king_blossom" : "celine_king_calm", at: (p.celine && p.celine.kingAt) || 0 };
  },
  // ทุกช่องที่เดิน/ไถลผ่านเกิดพุ่ม (เหยียบพุ่มเดิมไม่นับเวลาใหม่) — บันทึก { k, undo } ไว้ย้อนการเดิน
  afterWalk(engine, p, tiles) {
    if (!isCeline(p) || !p.alive || PassiveSeal.sealed(p)) return []; // ลบสกิลติดตัว = ไม่เกิดพุ่ม
    const recs = Flora.lay(engine.boardMap(), tiles, p.id, TRAIL_TURNS, { keep: true });
    if (!recs.length) return [];
    // เดินใหม่ทุกก้าว (คีย์บอร์ด) server ถอดพุ่มของตานี้แล้วปลูกใหม่ทั้งเส้น — เอฟเฟกต์งอกเฉพาะช่องที่ยังไม่เคยงอกในตานี้
    //  (ไม่งั้นพุ่มทั้งเส้นหายแล้วงอกใหม่ทุกก้าว) · ล้างตอนเริ่มตาเดิน
    const s = st(p);
    const shown = s.trailShown || (s.trailShown = new Set());
    const fresh = recs.filter((r) => !shown.has(r.k));
    for (const r of fresh) shown.add(r.k);
    if (fresh.length) {
      fx(engine, p, "trail", { tiles: fresh.map((r) => ({ x: r.x, y: r.y })) });
      engine.sfx("celine_trail");
    }
    // พุ่มอยู่ตามเส้นทางสุดท้ายเท่านั้น (ผู้ใช้ 2026-12-08 "กลับแบบแรก" — แบบค้างทุกช่องเดินวนปูทั้งแผนที่ได้)
    //  เปลี่ยนเส้นทาง/ย้อน = พุ่มของเส้นเก่าค่อยๆ เหี่ยวหาย (fx trailFade) ไม่หายวับ
    return recs.map((r) => ({ k: r.k, undo: () => { Flora.undo([r]); queueFade(engine, p, r); } }));
  },
  // เดินคีย์บอร์ดทีละก้าว: ก้าวที่ทำให้เส้นทางถูกคิดใหม่เป็นทางลัด (เลี้ยวจนเกินระยะ) = ก้าวไม่ได้ — พุ่มไม่กระโดดหายยกแถบ
  strictStep(p) { return isCeline(p); },
  // ดาบเล็ก: ตี/รอแล้วเดินต่อได้อีกรอบเต็มระยะ · ระหว่างเดินต่อกดคทา (พื้นฐาน) และเปลี่ยนอาวุธ (รอง) ได้
  //  (ผู้ใช้ 2026-12-09 แจ้งบัค "ตีแล้วกดอะไรไม่ได้นอกจากเดิน" — เดิมเดินกับรออย่างเดียว)
  cantoSkill(p, tier) { return isCeline(p) && (tier === "basic" || tier === "secondary"); },
  cantoMov(engine, p) {
    if (!isCeline(p) || !weaponOf(p).canto) return 0;
    return engine.movOf(p);
  },

  // ---------- ตีปกติ ----------
  // ธาตุ (server/element.js · GRID_PLAN §8.7.1): เวทย์ไฟ 🔥 · เวทย์น้ำ 💧 (แทนเวทย์ลม 2026-12-08) · เวทย์ไฟฟ้า ⚡ · ดาบทุกเล่มปกติ (ผู้ใช้ตอบ)
  attackElement(engine, p) { return isCeline(p) ? weaponOf(p).el || null : null; },
  range(p) { return isCeline(p) ? RANGE[weaponOf(p).cls] : null; },
  critPct(p) { return isCeline(p) ? ownCrit(eng(), p) : 0; },
  critMult() { return 2; },
  // ตี 1 ครั้งทำดาเมจใส่เป้าเดียวรวมปฏิกิริยา/เมล็ดได้ไม่เกิน 6 (ผู้ใช้ 2026-12-08)
  strikeTotalCap(p) { return isCeline(p) ? STRIKE_CAP : null; },
  ownEvade() { return 0; },
  damageBonus(engine, attacker) { return isCeline(attacker) ? weaponOf(attacker).atk || 0 : 0; },
  attackStyle(p) { return isCeline(p) ? STYLE.levinPlant : null; },
  attackSound(p) { return isCeline(p) ? `celine_atk_${SOUND.levinPlant}` : undefined; },
  // ร่ายเวท = ธาตุของเวทที่เลือก (ครอบผลทันที + จังหวะพัก — skills.useSkill)
  ownSeedHits(p, tier) { return isCeline(p) && tier === "secondary"; }, // ร่ายเวทจุดเมล็ดเองตอนเวทลง (ในเพดาน 6)
  skillElement(engine, p, tier, opts = {}) { return isCeline(p) && tier === "secondary" && MAGIC[opts.form] ? MAGIC[opts.form].el || null : null; },
  attackFxNames(attacker) {
    if (!isCeline(attacker)) return [];
    const w = weaponOf(attacker);
    return w.atk ? [`${w.name} +${w.atk}`] : [];
  },
  // ตีปกติหลายเป้า (ฮุค strikeSplash — action.laneVictims): สื่อเวทย์ไฟ/น้ำ/ไฟฟ้า = 4 ช่องบน/ล่าง/ซ้าย/ขวาของเป้า (ต้องโดนเป้าก่อน)
  //  เวทย์ลม = ศัตรูทุกคนในรัศมี 3 รอบเป้า (กรอบ 7×7) · ทุกเป้ารองผ่านท่อตีปกติเต็ม (หลบ/คริ/ธาตุ/ผล)
  strikeSplash(engine, p, target) {
    if (!isCeline(p) || !target || !target.pos) return null;
    const w = weaponOf(p), sz = engine.sizeOf(target), out = [];
    if (w.cls === "wind") {
      for (let y = target.pos.y - WIND_RADIUS; y < target.pos.y + sz + WIND_RADIUS; y++) for (let x = target.pos.x - WIND_RADIUS; x < target.pos.x + sz + WIND_RADIUS; x++) out.push({ x, y });
      return { tiles: out, needHit: false };
    }
    if (!w.splash) return null;
    for (let i = 0; i < sz; i++) {
      out.push({ x: target.pos.x + i, y: target.pos.y - 1 }, { x: target.pos.x + i, y: target.pos.y + sz });
      out.push({ x: target.pos.x - 1, y: target.pos.y + i }, { x: target.pos.x + sz, y: target.pos.y + i });
    }
    return { tiles: out, needHit: true };
  },
  // ผลติดลงตอน resolve (ก่อนฉากตีเล่น) — เสียงส่งใน payload ให้ client เล่นตอนภาพถึงจังหวะปะทะ
  onStrikeLanded(engine, attacker, target) {
    if (!isCeline(attacker) || !target || !target.alive) return [];
    const w = weaponOf(attacker), out = [];
    // ดาบเลวิลตีโดน = พุ่มรอยเท้างอกใต้เป้า (ผู้ใช้ 2026-12-08) → เป้าติดพืชทันที ตีครั้งต่อไป/เวทย์เกิดปฏิกิริยาได้เอง
    if (w.cls === "sword" && target.pos && !PassiveSeal.sealed(attacker)) {
      const tiles = require("../server/board").footprint(target.pos.x, target.pos.y, engine.sizeOf ? engine.sizeOf(target) : 1);
      const recs = Flora.lay(engine.boardMap(), tiles, attacker.id, TRAIL_TURNS, { keep: true });
      if (recs.length) { out.push("พุ่มดอกไม้งอกใต้เป้า"); fx(engine, attacker, "trail", { tiles: recs.map((r) => ({ x: r.x, y: r.y })) }); }
    }
    if (w.burn && engine.applyBurn(target, w.burn) > 0) {
      out.push(`ลุกไหม้ ${w.burn}`);
      fx(engine, attacker, "burn", { targetId: target.id, at: target.pos ? { ...target.pos } : null, sound: "celine_fire_hit" });
    }
    if (w.shock && engine.applyShock(target, w.shock)) {
      out.push(`ช็อต ${w.shock}`);
      fx(engine, attacker, "shock", { targetId: target.id, at: target.pos ? { ...target.pos } : null, sound: "celine_thunder_hit" });
    }
    return out;
  },
  // ตีปกติติดคริ = คลิปคริก่อนฉากตี (สายดาบ / สายเวท) · ไม่ติด = เสียงพากย์ตอนตี (ติดคริไม่เล่น — ไม่ทับเสียงคลิป)
  preAttackClip(engine, attacker, card) {
    if (!isCeline(attacker) || !card) return null;
    const crit = !!card.crit || (card.extra || []).some((e) => e.crit);
    if (!crit) {
      engine.sfx(STRIKE_VOICE[Math.floor(Math.random() * STRIKE_VOICE.length)], null, { voice: attacker.id });
      return null;
    }
    return weaponOf(attacker).cls === "magic" ? CUT.critMage : CUT.critSword;
  },

  // ---------- สกิล ----------
  skillCost(p, tier, base, opts = {}) {
    if (!isCeline(p)) return base;
    if (tier === "basic") { const t = TENDER[opts.form]; return t ? t.cost : base; }
    if (tier === "secondary") return CAST_COST;
    return base;
  },
  skillArea(p, tier, area, opts = {}) {
    if (!isCeline(p)) return area;
    if (tier === "basic") {
      const t = TENDER[opts.form];
      if (!t) return area;
      if (opts.form === "wall") return { ...t.area, rect: ORIENTS[opts.orient] || ORIENTS.h };
      return t.area;
    }
    if (tier === "secondary" && MAGIC[opts.form]) return castArea(MAGIC[opts.form]);
    return area;
  },
  skillPub(p, tier) {
    if (!isCeline(p)) return null;
    const engine = eng(), s = st(p), r = engine.roundNumber, left = tenderLeft(engine, p);
    if (tier === "basic") {
      const cd = { heal: healWait(s, r), wall: cdLeft(s.wallReady, r), swap: cdLeft(s.swapReady, r), bloom: 0 };
      const count = { heal: healLeft(s, r), wall: WALL_LIMIT - s.wallCount };
      return {
        choices: TENDER_KEYS.map((k) => ({
          key: k, name: TENDER[k].short, img: ICON(ICON_OF[k]), desc: `${TENDER[k].name}: ${TENDER[k].desc}`, area: TENDER[k].area, cost: TENDER[k].cost,
          cd: cd[k], ...(count[k] != null ? { left: count[k] } : {}), locked: left <= 0 || cd[k] > 0,
          free: true, // ไม่กินโควตาสกิล — client ไม่ล็อกตัวเลือกหลังใช้ท่าไม้ตาย
        })),
      };
    }
    if (tier === "secondary") {
      return {
        choices: MAGIC_KEYS.map((k) => {
          const m = MAGIC[k], left = castLeft(engine, p);
          return {
            key: k, name: m.name, img: ICON(k), desc: castDesc(k), area: castArea(m), cost: CAST_COST,
            cd: 0, left, locked: left <= 0, free: true,
          };
        }),
      };
    }
    return null;
  },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isCeline(p)) return true;
    const s = st(p), r = engine.roundNumber;
    if (!p.pos) return false;
    if (tier === "basic") {
      if (!TENDER[opts.form] || tenderLeft(engine, p) <= 0) return false;
      if (opts.form === "heal") {
        const t = engine.players[(targets || [])[0]];
        return healLeft(s, r) > 0 && !!t && t.alive;
      }
      if (opts.form === "wall") return cdLeft(s.wallReady, r) === 0 && !!wallPlan(engine, p, opts.tile, opts.orient || "h", opts.dir);
      if (opts.form === "swap") {
        const [a, b] = (targets || []).map((id) => engine.players[id]);
        return cdLeft(s.swapReady, r) === 0 && !!a && !!b && a.id !== b.id && movable(engine, a) && movable(engine, b);
      }
      if (opts.form === "bloom") return !!opts.tile && Flora.canBloom(engine.boardMap(), opts.tile.x, opts.tile.y);
      return false;
    }
    if (tier === "secondary") return !!MAGIC[opts.form] && castLeft(engine, p) > 0 && !!opts.tile;
    if (tier === "ultimate") return !kingOn(p) && cdLeft(s.ultReady, r) === 0;
    return false;
  },
  // ความอ่อนโยน/ความแข็งกร้าว: ไม่กินโควตาสกิล · ทุกช่องใช้แล้วยังเดินได้ (ท่าไม้ตายกินโควตา)
  skipsTurnQuota(p, tier) { return isCeline(p) && (tier === "basic" || tier === "secondary"); },
  ignoresTurnQuota(p, tier) { return isCeline(p) && (tier === "basic" || tier === "secondary"); },
  keepsMove(engine, p) { return isCeline(p); },
  // ร่ายเวท: ไม่ขึ้นป้ายกลาง (ฉากเวทบนกระดานบอกแทน)
  silentFlash(p, tier) { return isCeline(p) && tier === "secondary"; },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isCeline(p)) return "";
    const s = st(p), r = engine.roundNumber;
    if (tier === "basic") {
      if (s.tenderRound !== r) { s.tenderRound = r; s.tenderUsed = 0; }
      s.tenderUsed += 1;
      const form = opts.form;
      if (form === "heal") heal(engine, p, engine.players[targets[0]]);
      else if (form === "wall") wall(engine, p, opts.tile, opts.orient || "h", opts.dir);
      else if (form === "swap") {
        const [a, b] = targets.map((id) => engine.players[id]);
        const self = a.id === p.id || b.id === p.id;
        if (self) swapUnits(engine, p, p, a.id === p.id ? b : a, "swap"); else swapUnits(engine, p, a, b, "pair");
      }
      else if (form === "bloom") bloomAt(engine, p, opts.tile);
      return ` — ${TENDER[form].name}`;
    }
    if (tier === "secondary") {
      cast(engine, p, opts.form, opts.tile);
      return ` — ${MAGIC[opts.form].name}`;
    }
    if (tier === "ultimate") {
      p.statuses[KING] = ULT_TURNS;
      p.statusAt = p.statusAt || {};
      s.ultReady = r + ULT_CD;
      s.kingSever = engine.severStamp();
      s.kingAt = engine.severStamp(); // ลำดับการเปิดราชินีดอกไม้ = เพลงเริ่มจากต้น (skillMusic)
      fx(engine, p, "ult", {});
      engine.sfx("celine_ult");
      engine.notifyTransform(p, CUT.ult);
      engine.log(`👑 ${p.name} สวนดอกไม้ของฉัน — ราชินีดอกไม้ ${ULT_TURNS} เทิร์น`);
      // ทุ่งดอกไม้เป็นสนามรบ (ผู้ใช้ 2026-12-08): ศัตรูบนพุ่มดอกไม้ของเซลิน (มีคราบพืชอยู่แล้ว) มีเมล็ดพืชงอกข้างตัวคนละ 1
      const El = require("../server/element");
      const foes = Object.values(engine.players).filter((u) => u.alive && u.pos && u.id !== p.id && !require("../server/combat").sameTeam(p, u) && Flora.hostileUnder(u));
      for (const u of foes) { const sp = El.seedSpots(u, 1)[0]; El.addSeed(u, p, sp || null); }
      if (foes.length) engine.log(`🌱 ทุ่งดอกไม้เบ่งบาน — เมล็ดพืชงอกข้าง ${foes.map((u) => u.name).join(", ")}`);
      return "";
    }
    return "";
  },

  // ---------- จังหวะเทิร์น/ตาเดิน ----------
  // เวลาน้ำชา: ต้นเทิร์นยังยืนในพุ่ม = ฟื้น 1
  //  ราชินีดอกไม้: ต้นเทิร์นแต้มสกิล +1 (ระหว่างบัฟ)
  onRoundStartTick(engine, p) {
    if (!isCeline(p) || !p.alive) return;
    if (kingOn(p)) {
      const before = p.skillPoints || 0;
      engine.addSkill(p, KING_SP, "passive");
      const got = (p.skillPoints || 0) - before;
      if (got > 0) engine.log(`👑 ${p.name} ราชินีดอกไม้ — แต้มสกิล +${got}`);
    }
    // เวลาน้ำชา: ต้นเทิร์นยืนในพุ่มติดกัน 2 เทิร์น = ฟื้น 1 (ไม่ติดคริ) แล้วนับใหม่ · ลบสกิลติดตัว = ไม่นับ/ไม่ฟื้น (ค่าที่นับไว้คงเดิม)
    if (PassiveSeal.sealed(p)) return;
    const s = st(p);
    if (!inBloom(engine, p)) { s.teaStreak = 0; return; }
    s.teaStreak += 1;
    if (s.teaStreak >= TEA_TURNS) { s.teaStreak = 0; teaTime(engine, p); }
  },
  onActorStart(engine, p) {
    if (!isCeline(p)) return;
    clearWalls(engine, p, "expire");
    st(p).trailShown = null;
  },
  // จบตาโดยไม่ได้ยืนในพุ่ม = เวลาน้ำชานับใหม่
  onActorEnd(engine, p) {
    if (!isCeline(p) || !p.alive) return;
    if (!inBloom(engine, p)) st(p).teaStreak = 0;
  },
  // ถูกผลัก/กระเด็น/ดึง: ทางที่ถูกพาผ่านเกิดพุ่ม (ย้อนไม่ได้ · วาร์ปไม่เกิด) — ระบบกลาง Ice.forcedMoved
  onForcedMove(engine, u, tiles) {
    if (!isCeline(u) || !u.alive || !Array.isArray(tiles) || !tiles.length || PassiveSeal.sealed(u)) return; // ลบสกิลติดตัว
    const recs = Flora.lay(engine.boardMap(), tiles, u.id, TRAIL_TURNS, { keep: true });
    if (!recs.length) return;
    fx(engine, u, "trail", { tiles: recs.map((r) => ({ x: r.x, y: r.y })) });
    engine.sfx("celine_trail");
  },
  onDeath(engine, p) {
    if (!isCeline(p)) return;
    clearWalls(engine, p, "expire");
  },

  // ---------- ผลสกิลที่ตัดได้ (server/sever.js) ----------
  //  ราชินีดอกไม้ → หมดทันที · คูลดาวน์ 3 เทิร์นนับหลังบัฟหมดแบบหมดเวลาเทิร์นนี้ (กดได้อีกเทิร์นนี้ + 4)
  //  อาวุธที่ถือ/พุ่มดอกไม้/กำแพงน้ำแข็ง = ของบนกระดานหรือการเลือกอาวุธ ไม่ใช่ผลบนตัวที่ค้างอยู่
  severables(engine, p) {
    if (!kingOn(p) || !p.alive) return [];
    const s = st(p);
    return [{
      key: "king", label: "ราชินีดอกไม้", at: s.kingSever,
      cancel: () => {
        delete p.statuses[KING];
        if (p.statusAmt) delete p.statusAmt[KING];
        s.ultReady = Math.min(s.ultReady, engine.roundNumber + 1 + (ULT_CD - ULT_TURNS));
        engine.log(`👑 ราชินีดอกไม้ของ ${p.name} หมดลง`);
      },
    }];
  },

  // ---------- ข้อมูลให้ client (สัญญา §2–§3) ----------
  celineState(engine, p) {
    if (!isCeline(p)) return undefined;
    const s = st(p), r = engine.roundNumber, w = weaponOf(p);
    return {
      weapon: "levinPlant", weaponClass: w.cls, tenderLeft: tenderLeft(engine, p), castLeft: castLeft(engine, p),
      healCount: HEAL_CHARGES - healLeft(s, r), healLeft: healLeft(s, r), healCd: healWait(s, r),
      wallCount: s.wallCount, wallCd: cdLeft(s.wallReady, r),
      swapCd: cdLeft(s.swapReady, r), ultCd: kingOn(p) ? 0 : cdLeft(s.ultReady, r),
      king: kingOn(p) ? p.statuses[KING] : 0, inBloom: inBloom(engine, p), tea: s.teaStreak, teaNeed: TEA_TURNS,
    };
  },
  skillLocks(engine, p) {
    if (!isCeline(p)) return undefined;
    const s = st(p), r = engine.roundNumber;
    return {
      basic: { cd: 0, locked: tenderLeft(engine, p) <= 0, free: true },
      secondary: { cd: 0, locked: false, free: true },
      ultimate: { cd: kingOn(p) ? 0 : cdLeft(s.ultReady, r), locked: kingOn(p) },
    };
  },
  boardPublic(engine) {
    const flora = Flora.publicInfo();
    const walls = engine.ice.wallsOf().map((k) => { const [x, y] = k.split(",").map(Number); const w = engine.board.spikes[k]; return { x, y, owner: w.owner }; });
    return flora.length || walls.length ? { celine: { flora, walls } } : {};
  },
};

// เวลาน้ำชา: ฟื้น 1 (ติดคริไม่ได้ — เนิฟ 2026-10-22)
function teaTime(engine, p) {
  const mult = healCrit(engine, p); // ติดคริได้ (ผู้ใช้ 2026-12-08 · อัตราปกติ 20%)
  const got = engine.healHp(p, TEA_HEAL * mult) || 0;
  if (got <= 0) return;
  engine.log(`🫖 ${p.name} เวลาน้ำชา — พลังชีวิต +${got}${mult > 1 ? " (คริติคอล)" : ""}`);
  if (p.pos) fx(engine, p, "tea", { amt: got, crit: mult > 1 });
  engine.sfx("celine_tea");
}
