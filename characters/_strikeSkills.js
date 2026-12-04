// สกิลที่ทำความเสียหาย = ต้องทิ้งการ์ด 1 ใบ (ระบบการ์ดใหม่ — ผู้ใช้สั่ง 2026-12-03) · server/skills.js อ่านตารางนี้
//  ค่า: true/false หรือ (p, opts) => boolean · ทุกตัวละครที่เล่นได้ต้องมีครบ 3 ช่อง (tests/strike-skills.test.js)
//  นับเฉพาะความเสียหายตรงของสกิลนั้นเอง (โดนพื้นที่/ยิง/พุ่งชน — รวมท่าที่ยิงช้า เช่นชาร์จแล้วยิงเทิร์นหลัง)
//  ไม่นับ: ติดสถานะ/ดีบัฟล้วน · บัฟ · ฟื้นฟู · อัญเชิญ · วางของ/กับดักที่โดนทีหลัง · เดิน · แปลงร่าง · เสริมตีปกติครั้งถัดไป
//  ฟังก์ชันอ่านสถานะบน p แบบเดียวกับโค้ดตัวละคร (p.characterId เปลี่ยนตามร่างที่ Echo สวม — ตารางนี้จึงใช้กับ Echo ได้ด้วย)

// ร่าง/โหมดที่เปลี่ยนผลของช่องสกิล — require ฝั่ง server แบบ lazy (กัน require วน)
const clockOn = (p) => !!require("../server/clockUp").activeMember(p); // ไรเดอร์ ZECT: ระหว่าง Clock Up ท่าไม้ตาย = เสริมตีปกติครั้งถัดไป
const zectUlt = (p) => !clockOn(p);

function vergilCanHurt(p, targets) {
  const s = p.vergil;
  const round = require("../server/match").roundNumber;
  // ทิ้งการ์ดไม่เกิน 2 ใบต่อเทิร์น (ผู้ใช้ 2026-12-04: ฟันทุกครั้งกินการ์ด → คอมโบไม่ได้) · ครบแล้ว = ฟันต่อไม่ทิ้งการ์ด
  if (s && s.cardRound === round && (s.cardsUsed || 0) >= require("./vergil").CARD_MAX) return false;
  const ids = Array.isArray(targets) ? targets.filter((id) => id !== p.id) : [];
  if (!ids.length) return true; // ยังไม่รู้เป้า (พุ่งตามทิศ / ปุ่มบน HUD) = ถือว่าทำความเสียหายได้
  if (!s || s.dealtRound !== round || !s.dealt) return true;
  const cap = require("./vergil").CAP;
  return ids.some((id) => (s.dealt[id] || 0) < cap);
}

module.exports = {
  muimi: {
    basic: false, // เสบียงฉุกเฉิน — ฟื้นฟู
    secondary: (p) => ((p.statuses && p.statuses.muimiTower) || 0) > 0, // ระหว่างดาบสะบั้น = คลื่นดาบ · ปกติ = ได้ดาบเก่าๆ
    ultimate: true, // คลื่นดาบสะบั้น 4×3
  },
  oberon_summer: {
    basic: false, // ม่านแห่งราตรี — บัฟ + ฟื้นฟู
    secondary: false, // นกจาบยามเช้า — ฟื้นฟู (เสียเลือดต้นเทิร์นหน้าเป็นราคาของเป้า)
    ultimate: false, // จุดจบของความฝัน — บัฟแล้วสตั้น
  },
  oberon_vortigern: {
    basic: false, // ทำลายไอเทม — ฟื้นตัวเอง
    secondary: false, // เคียวยมทูต — เสริมตีปกติ
    ultimate: (p) => { // สนามของตัวเองเปิดอยู่ = Lie Like Vortigern (ศัตรูทั้งสนามเสียหาย) · ยังไม่เปิด = เปิดสนาม
      const F = require("../server/oberonField");
      return F.active() && F.casterId() === p.id;
    },
  },
  sliver_bullet: {
    basic: false, // เปลี่ยนชิ้นส่วน / โล่ดูดซับ (บานาจ)
    secondary: true, // Beam Magnum / ลำแสงบานาจ
    ultimate: (p) => !(p.sliver && p.sliver.form === "banagher"), // นักบิน: กล่องลาพลัสทับศัตรู -2 · บานาจ: ยูนิคอร์น (ฟันเนล = อัญเชิญ)
  },
  sora_otosumi: {
    basic: false, // แปลงร่าง / เปลี่ยน Frame
    secondary: false, // สลับอาวุธ My-Th Edge
    ultimate: (p) => !(p.sora && p.sora.myth && p.sora.frame === "tutle"), // Mouse/Fire/Eagle/Orca = พุ่งชน · Tutle = โยนกระดองครอบ (ตีปกติทีหลัง)
  },
  raido_hikaru: {
    basic: false, // UltraLive — เปลี่ยนร่าง (ขยายตัวทับศัตรู -1 เป็นผลข้างเคียงของการแปลงร่าง)
    secondary: false, // แปลงเป็นกิงกะ (เช่นเดียวกัน)
    ultimate: true, // Ginga Cross Shoot / Strium Ray
  },
  ice_spike: {
    basic: false, // ธารน้ำแข็ง
    secondary: false, // วางหนามน้ำแข็ง (ชนหนามทีหลัง)
    ultimate: false, // Ice Surge — บัฟสนาม
  },
  kira: {
    basic: false, // สลับร่าง
    secondary: true, // คลื่นความมืด
    ultimate: false, // อัฐิราชา — บัฟ
  },
  yuna: {
    basic: false, // ฟื้นคืนชีพ / หายตัว
    secondary: false, // บทเพลง — เพิ่ม/ลดความเสียหายที่ได้รับ ไม่ตีเอง
    ultimate: false, // ยูนะ ไอดอล — บัฟ
  },
  gray: {
    basic: false, // หลบหลีก + เยียวยา
    secondary: false, // จงบ้าคลั่ง — เสริมตีปกติ
    ultimate: true, // รองโกมิเนียต — ชาร์จแล้วยิงเทิร์นที่ 2 ถัดไป
  },
  gyro_zeppeli: {
    basic: true, // ลูกเหล็กวิ่งกลับ — ศัตรูบนเส้นเสียหาย 1
    secondary: true, // วิชาลับไจโร
    ultimate: false, // การหมุนที่สมบูรณ์แบบ — เสริมตีปกติครั้งถัดไป
  },
  diego_alt: {
    basic: (p, opts) => !!opts && (opts.form === "knife" || opts.form === "match"), // มีด = ดาเมจ · ไม้ขีดไฟ = ระเบิดน้ำมันได้ · ถังน้ำมัน/ตาข่าย/ปฐมพยาบาล = ไม่
    secondary: true, // ปืนลูกโม่
    ultimate: (p) => !!(p.diego && p.diego.stopping), // ในตาหยุดเวลา = เป็นไปดั่งกลอุบาย (พุ่งชน) · ปกติ = เดอะเวิลด์ (ตั้งท่า)
  },
  diego_dino: {
    basic: (p) => !!(p.dino && p.dino.form === "dino"), // ร่างไดโนเสาร์: ว๊ากกก (พุ่งชน) · ร่างคน: อย่ามาดูถูกกันนะ (ฟื้นฟู)
    secondary: (p) => !!(p.dino && p.dino.form === "dino"), // ร่างไดโนเสาร์: อ๊ากกก (กระโจน) · ร่างคน: เข้าร่วมเผ่าพันธุ์ (ควบคุมเป้า)
    ultimate: true, // ฝูงไดโนเสาร์ / ย่ำกระหม่อม
  },
  dio_brando: {
    basic: true, // Throwing knife
    secondary: true, // Stand (SHINEI! / MUDAMUDA)
    ultimate: (p) => !!(p.dio && p.dio.stopping), // ในร่างหยุดเวลา = Road Roller · ปกติ = เข้าร่างหยุดเวลา
  },
  funny_valentine: {
    basic: false, // หลบสายตา — เข้าอีกมิติ
    secondary: true, // ปืนแห่งสันติภาพ
    ultimate: false, // ธงชาติ: ตัวเหมือนชนทีหลัง / อัญเชิญ / สุ่มค่าใหม่
  },
  echo: {
    basic: false, // ไดอารี่ความทรงจำ — สวมร่าง
    secondary: false,
    ultimate: false,
  },
  kate: {
    basic: false, // กระจกเงา — สลับตัว / ฟื้นคืนชีพ
    secondary: false, // แส้ (ดึงพุ่ง ไม่มีดาเมจ) / ดาบเขม่า / ปีกเขม่า
    ultimate: true, // ระบำเขม่า — ศัตรูข้างในเสียหาย 1 ทันที
  },
  emiliko: {
    basic: false, // กระจกเงา
    secondary: false, // สลับอาวุธ
    ultimate: true, // ร่าเริงสุดๆ
  },
  fern: {
    basic: false, // ร่ายต่อเนื่อง — ตีปกติเพิ่ม
    secondary: false, // เพิ่มระยะ — ตีปกติครั้งถัดไป
    ultimate: false, // ซ่อนเร้นมานา
  },
  celine: {
    basic: false, // คฑา: เยียวยา/กีดกัน/เคลื่อนย้าย/รังสรรค์
    secondary: false, // เลือกอาวุธ
    ultimate: false, // ราชาดอกไม้ — บัฟ
  },
  ryougi: {
    basic: false, // เนตรมณะ / เยียวยา
    secondary: false, // รากฐานจิต — เสริมการโจมตีครั้งถัดไป
    ultimate: true, // ดับสิ้นซะ
  },
  emiya_shirou: {
    basic: false, // Trace On — สร้างอาวุธ
    secondary: (p) => { // Weapon Skill ตามอาวุธที่ถือ: Rule Breaker = Rho Aias (ป้องกัน) · ที่เหลือโจมตี
      const w = p.emiya && p.emiya.weapon;
      return !!w && w !== "rule";
    },
    ultimate: false, // Unlimited Blade Works — สนาม
  },
  kensaki_kazuma: {
    basic: false, // แปลงร่าง / Evolution
    secondary: false, // เลือกการ์ดใส่กอง
    ultimate: (p) => { // Rouze: Lightning Sonic / Four Card / Royal Straight Flush ตีทันที · สูตรอื่น/ไม่ครบสูตร = เสริมตีปกติครั้งถัดไป
      const c = p.kazuma && p.kazuma.combo;
      return c === "sonic" || c === "four" || c === "royal";
    },
  },
  inui_takumi: {
    basic: false, // Faiz Phone — แปลงร่าง/โหมดปืน/เติมกระสุน/Exceed Charge (เสริมตีปกติ)
    secondary: false, // สวมอุปกรณ์
    ultimate: false, // Start Up — ช่วงตีปกติ
  },
  trafalgar_law: {
    basic: false, // Room
    secondary: (p, opts) => !!opts && (opts.form === "takt" || opts.form === "throw"), // Takt / โยนสิ่งของ = ดาเมจ · Shambles/Shamble = สลับ
    ultimate: false, // Gamma Knife / Mess — เสริมตีปกติครั้งถัดไป
  },
  yuki_makoto: {
    basic: false,
    secondary: false,
    ultimate: true, // เกิดใหม่เป็นประตู — ครบ 3 เทิร์นระเบิดทั้งแผนที่
  },
  emiya_kiritsugu: {
    basic: false, // ระเบิดควัน / กับดักระเบิด (ศัตรูเหยียบทีหลัง) / พันแผล
    secondary: false, // Time Alter
    ultimate: (p) => !p.kiri || p.kiri.loaded !== false, // มีกระสุน = ยิง Thompson Contender · ไม่มี = เติมกระสุน
  },
  freddy_fazbear: {
    basic: false, // ไม่มีสกิล (มีแต่สกิลติดตัว)
    secondary: false,
    ultimate: false,
  },
  old_truck: {
    basic: false, // ร่างที่แท้จริง / เปลี่ยนร่าง
    secondary: false, // ผู้พิทักษ์ — ตั้งท่าสวนกลับ
    ultimate: true, // ฟันคลื่นครึ่งวง
  },
  giorno_giovanna: {
    basic: (p, opts) => !!opts && opts.form === "shot", // กระสุนแห่งชีวิต (ร่าง Requiem) · สละไอเทม = ฟื้นฟู
    secondary: false, // ต้นตอแห่งชีวิต (สะท้อน) / จงกำเนิดใหม่ (ต้นไม้ · ตรึง)
    ultimate: (p) => !!(p.giorno && p.giorno.requiem), // Requiem = พุ่งชน · ปกติ = Muda (เสริมตีปกติครั้งถัดไป)
  },
  roland: {
    basic: true, // BS Page — การ์ดอาวุธ
    secondary: false, // Emotion skill — บัฟ
    ultimate: true, // Furioso
  },
  arjuna: {
    basic: false, // ตะเกียงวิญญาณ
    secondary: false, // ขจัดสิ่งแปลกปลอม — เสริมตีปกติ
    ultimate: true, // Mahapralaya
  },
  daisuke: {
    basic: false, // CAST OFF / PUT ON
    secondary: false, // Clock Up
    ultimate: zectUlt, // Rider Shooting · ระหว่าง Clock Up = เสริมตีปกติ
  },
  yaguruma: {
    basic: false,
    secondary: false,
    ultimate: zectUlt, // Rider Sting · ระหว่าง Clock Up = เสริมตีปกติ
  },
  kagami: {
    basic: false,
    secondary: false,
    ultimate: false, // Rider Kick — ชาร์จแล้วเสริมตีปกติครั้งถัดไปเสมอ
  },
  tsurugi: {
    basic: false,
    secondary: false,
    ultimate: zectUlt, // Rider Slash (ทั้งครั้งแรกและครั้งสอง) · ระหว่าง Clock Up = เสริมตีปกติ
  },
  kurenai_otoya: {
    basic: false, // ปากหวาน / หลุมพราง
    secondary: false, // ดนตรีในหัวใจ / Wake Up
    ultimate: false, // แปลงร่าง Dark Kiva
  },
  gilgamesh_fake: {
    basic: false, // สลับมือเปล่า ⇄ ดาบ EA
    secondary: true, // เมตตาจากราชา — ยิงไอเทม
    ultimate: true, // Enuma Elish — ยิงต้นตาเดินถัดไป
  },
  kusakabe_shinra: {
    basic: false, // ฉันนี่แหละฮีโร่ — บัฟ
    secondary: true, // อุ้งเท้าปีศาจ
    ultimate: (p, opts) => String((opts && opts.form) || "").startsWith("latom:"), // ลาทัม = พุ่งชน · อุ่นเครื่องพอแล้ว = บัฟ
  },
  midoriya_izuku: {
    basic: true, // Smash ทุกแบบ
    secondary: false, // Full Cowl
    ultimate: false, // ไม่มี
  },
  master: {
    basic: true, // Twin Sword Slam
    secondary: true, // Knockdown Slash
    ultimate: true, // Smite
  },
  magna: {
    basic: false, // Fire Ball (สร้างบอลไฟ) / Fire Knuckle (ติดโซ่)
    secondary: (p) => !magnaChained(p), // Baseball bat · ติดโซ่ = Fire Boost (บัฟ)
    ultimate: (p) => magnaChained(p), // ติดโซ่ = Soul Chain Finisher (สวน/ดึงแล้วเสียหาย) · ปกติ = Deathmatch (เชื่อมโซ่ ไม่มีดาเมจ)
  },
  foxy: {
    basic: true, // ขอสักทีนะ ที่หน้า — พุ่งชน
    secondary: false,
    ultimate: false,
  },
  naruhodo_ryuichi: {
    basic: false, // แลกข้อมูล
    secondary: false, // สืบสวน
    ultimate: true, // เริ่มการไต่สวน — มีความผิด = จำเลย −9
  },
  armstrong: {
    basic: false, // ขอสักหมัดเถอะ — ตั้งท่าสวนกลับ
    secondary: false, // Nanomachines — บัฟ
    ultimate: true, // ไปคุยกับรากมะม่วง
  },
  // เวอจิล: ศัตรู 1 คนเสียจากเวอจิลได้ไม่เกิน 3 ต่อเทิร์น (characters/vergil.js CAP) — เป้าทุกตัวครบเพดานแล้ว = ทำความเสียหายไม่ได้ = ไม่กินการ์ด (ผู้ใช้ยืนยัน 2026-12-03)
  vergil: {
    basic: (p, opts, targets) => vergilCanHurt(p, targets), // ฟันโหมกระหน่ำ
    secondary: (p, opts, targets) => vergilCanHurt(p, targets), // ฟันขึ้น
    ultimate: (p, opts, targets) => vergilCanHurt(p, targets), // Doppelganger — พุ่งแล้วฟันโหมกระหน่ำ
  },
  joshua_rosfield: {
    basic: (p) => !(p.joshua && p.joshua.form === "bird"), // เพื่อปกป้องทุกคน (กรวย) · ร่างคืนชีพนกเพลิง (form bird) = เพลิงแห่งชีวิต (ฟื้นฟู)
    secondary: (p) => !!(p.joshua && p.joshua.form === "bird"), // ร่างคืนชีพนกเพลิง = เพลิงนรก · ปกติ = พรของนกเพลิง (ฟื้นฟู)
    ultimate: false, // สวมร่างนกเพลิง — ลุกไหม้ + คราบไฟ (สถานะ)
  },
  yugi_muto: {
    basic: false, // ดรอว์ / ทิ้งการ์ด
    secondary: false, // เปิดใช้การ์ด
    ultimate: false, // ไม่มี
  },
  ophy: {
    basic: false, // ปรุงยา (ผิดสูตรระเบิดเป็นอุบัติเหตุ)
    secondary: false, // Lock in — สวนกลับ
    ultimate: false, // calculated — ปลดยิงยา
  },
  aizen_makoto: {
    basic: (p) => !!(p.aizen && p.aizen.orb), // ร่าง Orb Dark = Dark Slash · ปกติ = อัญเชิญไคจู
    secondary: false, // เข้าสิงไคจู / Orb Calibur (เปลี่ยนธาตุ)
    ultimate: (p) => !!(p.aizen && p.aizen.orb), // ร่าง Orb Dark = Dark Origium Ray · ปกติ = แปลงร่าง
  },
  kenzo_suga: {
    basic: false, // Bake Magnum — แปลงร่าง/คืนร่าง
    secondary: false,
    ultimate: false,
  },
  chaika: {
    basic: false, // ประจำตำแหน่งกันโดะ — สลับท่า (ยิงด้วยตีปกติ)
    secondary: false, // ร่ายเวทย์ — บรรจุกระสุน (ยิงด้วยตีปกติ = ทิ้งการ์ดตอนยิง)
    ultimate: false, // ลังเพลิง — สร้างกระสุน
  },
  bamboo_kim: {
    basic: true, // ชักดาบ / แทงหมุด — พุ่งชนแล้วทอยแข่ง (แพ้ก็ยังทำดาเมจ)
    secondary: false, // ฟาดฟันลง — ตั้งท่าสวนกลับ
    ultimate: true, // เฉือนเนื้อหนังมังสา / ผ่าอัฐิศัตรู
  },
};

// แม็กน่า: ติดโซ่ Soul Chain อยู่ (แบบเดียวกับ chained() ใน characters/magna.js)
function magnaChained(p) {
  return !!(p.magna && p.magna.chainWith) && require("../server/soulChain").linked(p);
}
