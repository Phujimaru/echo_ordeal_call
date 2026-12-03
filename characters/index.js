// ============================================================
// Character hook bundle used by server/ as CHAR_HOOKS[characterId].
// ตัวละครใหม่ต้อง require แล้วต่อท้าย CHARACTER_MODULES ที่นี่
// ============================================================

const muimi = require("./muimi"); // มุยมิ — ระดับง่าย
const oberon_summer = require("./oberon_summer"); // โอเบรอน (ฤดูร้อน) — ระดับกลาง
const sliver_bullet = require("./sliver_bullet"); // นักบินปริศนา — ระดับง่าย · unique
const echo = require("./echo"); // Echo — พิเศษ (ขยายร่างบนกระดาน)
const sora_otosumi = require("./sora_otosumi"); // โซระ โอโตสุมิ — ระดับง่าย (แปลงร่าง My-Th)
const raido_hikaru = require("./raido_hikaru"); // ไรโด ฮิคารุ — ระดับกลาง (UltraLive / Ultraman Ginga)
const ice_spike = require("./ice_spike"); // Ice Spike — ระดับยาก (ธารน้ำแข็ง / ไถลชน / หนามน้ำแข็ง)
const { kate, emiliko } = require("./kate_emiliko"); // เคท & เอมิลิโกะ — ระดับยาก (ผู้เล่น 1 คนคุม 2 ตัว — server/duo.js)
const kira = require("./kira"); // กิระ (ราชาแมลงอวกาศ) — ระดับง่าย (สวมเกราะราชัน / คลื่นความมืด / อัฐิราชา)
const yuna = require("./yuna"); // เด็กสาวเสื้อคลุมขาว (ยูนะ) — พิเศษ (วงเพลง / ศพค้าง / ขี่ผู้เล่นอื่น — server/ride.js)
const gray = require("./gray"); // เกรย์ — ระดับกลาง (คนเฝ้าสุสาน / Grave / รองโกมิเนียต ชาร์จ 2 เทิร์น / เก็บศพ)
const gyro_zeppeli = require("./gyro_zeppeli"); // ไจโร เซปเปลี่ — ระดับยาก (ลูกเหล็ก 2 ลูก / ม้าวาลคิรี / สัดส่วนทองคำ)
const dio_brando = require("./dio_brando"); // ดิโอ บรันโด (Stardust Crusaders) — ระดับกลาง (Time Meter / BloodStack / Za warudo / Road Roller / Last Stand)
const diego_alt = require("./diego_alt"); // ดิเอโก้ แบรนโด (โลกคู่ขนาน) — ระดับยาก (คลังเครื่องมือ / ปืนลูกโม่ / เดอะเวิลด์ หยุดเวลา / ม้าซิลเวอร์ บูลเล็ต)
const fern = require("./fern"); // เฟิร์น — ระดับกลาง (Zoltraak แนวตรง / Energy 10 / ครั้งที่ 6 ทะลุเกราะ + รีเซ็ทคูลดาวน์ / ท่าไม้ตายซ่อนเร้นมานา)
const funny_valentine = require("./funny_valentine"); // ฟันนี่ วาเลนไทน์ — พิเศษ · unique (หลบสายตา ชั้นมิติ / ปืน / กระดานคู่ขนาน · ร่างแยก · ตัวที่เหมือนกัน — server/dimension.js + server/summon.js)
const celine = require("./celine"); // องค์หญิงดอกไม้ เซลิน — พิเศษ (คฑา 4 แบบ / อาวุธ 6 แบบ / พุ่มดอกไม้ server/flora.js / ราชาดอกไม้)
const ryougi = require("./ryougi"); // ผู้นำแห่งตระกูลเรียวกิ — มหันตภัย · unique (ฟันแนว 2 ช่อง / เนตรมณะ / ตัดผลสกิล server/sever.js / ช่องพัง terrain "chasm")
const emiya_shirou = require("./emiya_shirou"); // เอมิยะ ชิโร่ — ยาก (Trace On อาวุธ 5 แบบ / สกิลรองตามอาวุธ / Unlimited Blade Works)
const kensaki_kazuma = require("./kensaki_kazuma"); // เคนซากิ คาซุมะ — ยาก (ร่างมนุษย์/Blade / Blay Rouzer การ์ด 9 ใบ / Rouze ท่า Lightning)
const trafalgar_law = require("./trafalgar_law"); // ทราฟาก้า ลอว์ — พิเศษ · unique (Room / ศัลแพทย์ 4 แบบ / Gamma Knife · Mess / Counter Shock)
const yuki_makoto = require("./yuki_makoto"); // ยูกิ มาโคโตะ — เอาฮา (ไม่ตาย · เกิดใหม่เป็นประตู นับ 3 เทิร์น ระเบิดทั้งแผนที่ จบเกม)
const old_truck = require("./old_truck"); // รถบรรทุกเก่า → รถบรรทุก ⇄ ออพติมัส ไพร์ม — ปานกลาง (3 ร่าง · ผู้พิทักษ์ตีสวน · คลื่นครึ่งวง)
const arjuna = require("./arjuna"); // มหาเทพอรชุน — พิเศษ (จุติ · โบนัสตามชนิดดีบัฟ · แถบ 4 ช่องผ่าโลกทั้งแมพ)
const roland = require("./roland"); // โรลันด์ Black Silence — ยาก · unique (การ์ดอาวุธ 9 แบบ · Emotion · Furioso)
const giorno_giovanna = require("./giorno_giovanna"); // โจรุโน่ โจวาน่า — ปานกลาง (สะท้อน · ต้นไม้หลบ/ตรึง · Muda ฮีลแล้วสตั้น · ตีเพื่อน = ฮีล)
const emiya_kiritsugu = require("./emiya_kiritsugu"); // เอมิยะ คริซุงุ — กลาง (คลังแสง ควัน/กับดัก/ผ่าพันแผล · Time Alter = Clock Up · Thompson Contender · อดีนาลีน)
const kusakabe_shinra = require("./kusakabe_shinra"); // คุซาคาเบะ ชินระ — ยาก (เปลวเพลง · ฮีโร่เดินต่อ · พายุไฟ 3×3 · อุ่นเครื่อง / ลาทัมพุ่งสละไอเทม · มอดไหม้จากภายใน)
const midoriya_izuku = require("./midoriya_izuku"); // มิโดริยะ อิซึคุ — กลาง (Smash 5 แบบ ไม่ใช้แต้ม ดาเมจเข้าตัวเอง · กรวย/แนว · ผลักสุดระยะ · Full Cowl · One for All เยียวยา ×2 ลม→ไฟฟ้า)
const freddy_fazbear = require("./freddy_fazbear"); // เฟรดดี้ ฟาซแบร์ — เอาฮา (ไม่มีสกิล · กลางวันล่องหน + มินิเกมประตู · กลางคืนเดิน 9)
const master = require("./master"); // Master — Boss (2 เฟส Zombie/Holy · ลงจากฟ้า · อัญเชิญ · Twin Sword Slam / Knockdown Slash / Smite)
const Status = require("./_universal_status");

// ลำดับในรายการนี้ = ลำดับที่ engine กระจายฮุคแบบ broadcast (resetCombat / onRoundStartTick / onEndTurn / onDeath — combat.broadcastHook)
//  โอเบรอนมาก่อนมุยมิ และโซระมาก่อน Echo ตามลำดับที่ server/ เคยเรียกตรงๆ — ตัวใหม่ต่อท้ายได้เลย
const inui_takumi = require("./inui_takumi"); // อินุอิ ทาคุมิ — ปานกลาง (Faiz Phone · Start Up)
// ไรเดอร์ ZECT — ง่าย 4 ตัวแยกกัน (Henshin · CAST OFF/PUT ON · Clock Up server/clockUp.js · ท่าไม้ตายตามตัว — characters/_zect.js)
const daisuke = require("./daisuke");
const yaguruma = require("./yaguruma");
const kagami = require("./kagami");
const tsurugi = require("./tsurugi");
const gilgamesh_fake = require("./gilgamesh_fake"); // กิลกาเมช (Fake) — มหันตภัย · unique (EA · Gate of Babylon ปืนกลสมบัติ · Enuma Elish · กระเป๋า 50)
const kurenai_otoya = require("./kurenai_otoya");
const foxy = require("./foxy"); // ฟ็อกซี่ — เอาฮา (กลางวันเดิน 3 ตี 5 / กลางคืนเดิน 9 ตี 3 · ท่าพุ่ง 7×1 · แต้มสมอง — GRID_PLAN §7.37)
const naruhodo_ryuichi = require("./naruhodo_ryuichi"); // นารุโฮโดะ ริวอิจิ — พิเศษ (หลักฐาน/ข้อแก้ตัว · ศาล server/court.js · รอเดี๋ยว!!! แทรกตา)
const diego_dino = require("./diego_dino"); // ดิเอโก้ แบรนโด (อสูรกายดึกดำบรรพ์) — ยาก · โหมดของ diego_alt ในหน้าเลือกตัว (ไวรัสบรรพกาล / ร่างไดโนเสาร์ / ควบคุมร่าง server/possess.js)
const vergil = require("./vergil"); // เวอจิล — พิเศษ (ฟันรัวคอมโบ A+ · Doppelganger · Judgment Cut End ที่ 30 HIT — GRID_PLAN §7.40)
const armstrong = require("./armstrong"); // อาร์มสตรอง — กลาง (ขอสักหมัดเถอะ สวนกลับ/ช่วยเหลือ · Nanomachines เปิดปิด · QTE กดรัว ยืนวัดกันบลูกผู้ชาย/ไปคุยกับรากมะม่วง — GRID_PLAN §7.39)
const joshua_rosfield = require("./joshua_rosfield"); // โจชัว รอสฟิลด์ — Boss (เทพไฟ FFXVI · กรวยไฟ/พรของนกเพลิง/สวมร่างนกเพลิง · ลุกไหม้ = ฟื้น — GRID_PLAN §7.41)
const yugi_muto = require("./yugi_muto"); // ยูกิ มุโต้ — เอาฮา (เด็ค 40 ใบ เอ็กโซเดีย 5 + ไหจอมละโมบ 35 · ดรอว์/ทิ้ง · เปิดใช้ = ดรอว์ 2 / หลบแน่นอน · ครบ 5 ชิ้นชนะเกม)
const ophy = require("./ophy");
const chaika = require("./chaika"); // ไจกะ ทราบัน — กลาง (ตั้งปืนประจำตำแหน่ง · กระสุนเวทย์ 7 แบบ · ลังเพลิง · จ่ายด้วยเลือด — GRID_PLAN §7.48) // Ophy นักเล่นแร่แปรธาตุ — ยาก (กระเป๋าวิเศษ 6×3 · ปรุงยา 11 สูตร · ปืนยิงยา 3×3 · Lock in สวนกลับ · calculated — GRID_PLAN §7.43)
const aizen_makoto = require("./aizen_makoto"); // ไอเซ็น มาโคโตะ — ระดับง่าย (อัญเชิญไคจู 3×3 AI · เข้าสิงไคจู · อุลตร้าแมนออร์บ ดาร์ก)
const oberon_vortigern = require("./oberon_vortigern"); // โอเบรอน (วอร์ติเกิร์น) — ร่างที่สองของการ์ดโอเบรอน (Vesper · เคียวยมทูต · สนธยายามค่ำคืน สนามกลืนกิน 10×10 — GRID_PLAN §7.46)
const kenzo_suga = require("./kenzo_suga"); // เค็นโซ ซุกะ (Kamen Rider Bake) — ง่าย (Bake Magnum แปลงร่าง/คืนร่าง · การกัดกิน — GRID_PLAN §7.45)
const bamboo_kim = require("./bamboo_kim"); // Bamboo-hatted Kim — unique (Poise · ทอยลูกเต๋าแข่ง · ฟาดฟันลงตั้งท่า · Yield My Flesh — GRID_PLAN §7.47)
const magna = require("./magna"); // แม็กน่า สวิง — ยาก (OverHeat · บอลไฟ/ไม้เบสบอล · Soul Chain Deathmatch โซ่ server/soulChain.js · Finisher) // คุเรไน โอโตยะ — ยาก (ปากหวาน / ดนตรีในหัวใจ / Dark Kiva 3 ครั้ง · หลุมพราง · Wake Up)

const CHARACTER_MODULES = [
  oberon_summer,
  muimi,
  sliver_bullet,
  sora_otosumi,
  echo,
  raido_hikaru,
  ice_spike,
  kate,
  emiliko,
  kira,
  yuna,
  gray,
  gyro_zeppeli,
  diego_alt,
  fern,
  funny_valentine,
  celine,
  ryougi,
  emiya_shirou,
  kensaki_kazuma,
  trafalgar_law,
  yuki_makoto,
  old_truck,
  giorno_giovanna,
  arjuna,
  roland,
  inui_takumi,
  dio_brando,
  daisuke,
  yaguruma,
  kagami,
  tsurugi,
  kurenai_otoya,
  gilgamesh_fake,
  freddy_fazbear,
  emiya_kiritsugu,
  kusakabe_shinra,
  midoriya_izuku,
  master,
  magna,
  diego_dino,
  foxy,
  naruhodo_ryuichi,
  armstrong,
  vergil,
  joshua_rosfield,
  yugi_muto,
  ophy,
  aizen_makoto,
  kenzo_suga,
  oberon_vortigern,
  chaika,
  bamboo_kim,
];

const CHAR_HOOKS = {};
for (const mod of CHARACTER_MODULES) CHAR_HOOKS[mod.id] = mod;
// บอสของโหมด Moon Cell (characters/_hakuno.js) — ฮุครายตัว (CHAR_HOOKS[characterId]) ได้ แต่ไม่อยู่ใน MODULES (ไม่รับฮุคแบบกระจาย)
CHAR_HOOKS.kishinami_hakuno = require("./_hakuno");
// ตัวอัญเชิญของ Master (characters/_master_summon.js) — ฮุครายตัว ไม่อยู่ใน MODULES
CHAR_HOOKS.master_summon = require("./_master_summon");
// ไคจูของไอเซ็น มาโคโตะ (characters/_aizen_kaiju.js) — ฮุครายตัว ไม่อยู่ใน MODULES
CHAR_HOOKS.aizen_kaiju = require("./_aizen_kaiju");
// รายการตามลำดับ (ไม่ enumerable — CHAR_HOOKS ยังเป็นแผนที่ id → โมดูลล้วนๆ)
// "แม่นยำ" จากออร่า (ฮุค auraAccurate(p)) — _universal_status.accurateActive ถามทุกแหล่ง
for (const mod of CHARACTER_MODULES) if (typeof mod.auraAccurate === "function") Status.addAccurateSource((p) => mod.auraAccurate(p));
Object.defineProperty(CHAR_HOOKS, "MODULES", { value: Object.freeze(CHARACTER_MODULES.slice()) });

module.exports = CHAR_HOOKS;
