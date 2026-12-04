// ============================================================
//  ข้อมูลตัวละคร + สกิล (data-driven ตาม ECHO spec ข้อ 4)
//  แก้/เพิ่มตัวละครที่ไฟล์นี้ไฟล์เดียว โดยไม่ต้องแตะ engine
//
//  โครงสกิล: { name, desc, cost, area, effect }
//    - basic / secondary / ultimate — ราคาตั้งรายสกิล (หลอดสกิลจุ 8 แต้ม)
//    - passive   ฟรี ทำงานเองตาม trigger
//  ตัวละคร: mov = ระยะเดิน · range = [ใกล้สุด, ไกลสุด] ของตีปกติ (GRID_PLAN.md §5–§6)
//  area = ระยะสกิลบนกระดาน (GRID_PLAN.md §7 — server/skills.js resolveArea ตรวจก่อนหักแต้ม)
//    { kind: "self" }                                ใช้กับตัวเอง (ไม่ระบุ area = self)
//    { kind: "target", range, self? }                เลือก 1 คนในระยะ (self = เลือกตัวเองได้)
//    { kind: "aoe", range, self? }                   ทุกคนในรัศมีรอบตัว (ข้าวหลามตัด)
//    { kind: "line", len, width }                    เลือกทิศ — แนวยาว len กว้าง width จากช่องติดตัว
//    hostile: true = สกิลโจมตี — โดนคนที่มองไม่เห็นในพื้นที่ด้วย และคนล่องหนที่โดนปรากฏตัว (server/visibility.js)
//      ไม่ใส่ = คนที่ผู้ใช้มองไม่เห็นหลุดจากพื้นที่ (บัฟ/ฟื้นฟู)
//    range: "mov" = เท่าระยะเดินปกติสูงสุดของผู้ใช้
//
//  effect รองรับ (ยิงใส่ตัวเองก่อนใน milestone นี้ — สกิลใส่คู่ต่อสู้ค่อยเพิ่มทีหลัง):
//    { type:"heal",   amount }  ฟื้นเลือดจริง (ไม่เกินสูงสุด)
//    { type:"armor",  amount }  รับเกราะ (ไม่เกินสูงสุด)
//    { type:"points", amount }  รับแต้มสกิล
//    { type:"shield", amount }  กันความเสียหายครั้งถัดไป N ครั้ง (รีเซ็ตต้นรอบ)
//    { type:"draw",   amount }  จั่วไพ่เพิ่ม (เสี่ยงแตก)
//    { type:"redraw" }          ทิ้งมือ จั่วใหม่ 2 ใบ
//    หรือใส่เป็น array ของ effect เพื่อรวมหลายอย่าง
//
//  passive.trigger: "roundStart" | "win" | "lose" | "attacked"
//
//  instant: true = ลงผลทันทีตอนกด (ในตาเดินของผู้ใช้) -> เด้งโชว์บนกระดานทันที
// ============================================================

const CHARACTERS = [
  {
    id: "muimi",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "มุยมิ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/muimi/muimi.webp",
    mov: 4,          // ระยะเดิน (GRID_PLAN §5)
    range: [1, 1],   // ระยะตีปกติ [ใกล้สุด, ไกลสุด] — ประชิด
    passive: {
      name: "ใจที่ไม่ยอมแพ้",
      desc: "ระหว่าง “ดาบสะบั้น” ตีปกติแต่ละครั้งยืดสถานะ +1 เทิร์น",
    },
    basic: {
      name: "เสบียงฉุกเฉิน",
      desc: "ไม่นับเป็นการใช้สกิล · 1 ครั้ง/เทิร์น รวม 2 ครั้งต่อเกม: ฟื้นพลังชีวิต 2 และแต้มสกิล 2",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/muimi/muimi_skill1.webp",
      ammo: 2,
      instant: true,
      effect: null,
    },
    secondary: {
      name: "ดาบสนิม",
      desc: "ได้ “ดาบเก่าๆ” 3 เทิร์น · ตีปกติฟื้นพลังชีวิต 1 และแต้มสกิล 1 · ระหว่าง “ดาบสะบั้น” (4 แต้ม): เลือกทิศ ปล่อยคลื่นดาบแนว 4×3 ใส่ศัตรูทุกคนในแนว เท่าพลังโจมตี +1 (เกราะรับก่อน · หลบได้ · ไม่ได้สถานะเพิ่ม)",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/muimi/muimi_skill2.png",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ดาบสะบั้นหอคอยสวรรค์",
      desc: "เลือกทิศ: ได้ “ดาบสะบั้น” 2 เทิร์น (โจมตีพื้นฐาน +1 · ตีปกติฟื้นพลังชีวิต 2) แล้วปล่อยคลื่นดาบแนว 4×3 ใส่ศัตรูทุกคนในแนว เท่าพลังโจมตี +3 (เกราะรับก่อน · หลบได้ · ไม่โดนเพื่อน) · ได้ต้านสถานะผิดปกติ 3 เทิร์น · ใช้แล้วจบตาเดินทันที · ใช้ไม่ได้ระหว่าง “ดาบเก่าๆ” · หมดแล้วรอ 3 เทิร์นถึงใช้ซ้ำได้",
      area: { kind: "line", len: 4, width: 3, hostile: true },
      cost: 8,
      img: "/characters/muimi/muimi_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โอเบรอน (ฤดูร้อน) — ระดับกลาง — ดู characters/oberon_summer.js ----------
    //  ภาพสกิลใช้ภาพตอนเช้าของโอเบรอนตัวเก่า (ภาพประจำตัวเป็นภาพใหม่)
    id: "oberon_summer",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "โอเบรอน", // การ์ดเดียวสองโหมด (ผู้ใช้สั่ง 2026-11-27 · แบบดิเอโก้) — โหมดบอกร่าง
    // วอร์ติเกิร์น = ตัวละคร oberon_vortigern (join สลับ characterId · GRID_PLAN §7.46) · ฤดูร้อนแต้มความเกลียดชังครบ 5 = ลอกคราบกลางเกมได้
    modes: [{ key: "summer", name: "ฤดูร้อน" }, { key: "vortigern", name: "วอร์ติเกิร์น", char: "oberon_vortigern" }],
    avatar: 0,
    difficulty: "medium",
    img: "/characters/oberon(summer)/oberon_summer.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "หน้าไหว้หลังหลอก",
      desc: "จบเทิร์นที่ไม่ถูกโจมตีเลย (ถูกเลือกเป็นเป้าก็นับ แม้หลบได้) ได้แต้มสกิล +1 และเหรียญ +1",
    },
    passive2: {
      name: "แต้มความเกลียดชัง",
      desc: "ถูกศัตรูโจมตี (ถูกเลือกเป็นเป้าก็นับ แม้หลบได้) +1 · ครบ 5 = ปุ่มลอกคราบเป็นโอเบรอน (วอร์ติเกิร์น) ถาวร · พลังชีวิต/เกราะคงสัดส่วน · สถานะเดิมหายหมด",
    },
    basic: {
      name: "ม่านแห่งราตรี",
      desc: "ทุกคนในระยะรอบตัวเท่าระยะเดิน (รวมตัวเอง) โจมตี +1 นาน 3 เทิร์น และฟื้นพลังชีวิต 1 · โหมด duo/trio เฉพาะตัวเองและเพื่อนร่วมทีม · กดซ้ำไม่ได้ระหว่างผลยังอยู่",
      area: { kind: "aoe", range: "mov", self: true },
      cost: 2,
      img: "/characters/oberon/oberon_skill1.jpg",
      instant: true,
      effect: null, // จัดการใน characters/oberon_summer.js
    },
    secondary: {
      name: "นกจาบยามเช้า",
      desc: "ยังใช้สกิลอื่นได้อีก 1 ครั้ง: 1 คนในระยะเดิน (รวมตัวเอง) ฟื้นพลังชีวิต 5 ได้ต้านสถานะผิดปกติ 2 เทิร์น และล้างสถานะผิดปกติล่าสุด 1 อย่าง · ต้นเทิร์นหน้าเป้าเสียพลังชีวิต 2 ไม่สนเกราะ (ต้านไม่ได้)",
      area: { kind: "target", range: "mov", self: true },
      cost: 4,
      img: "/characters/oberon/oberon_skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "จุดจบของความฝัน",
      desc: "คูลดาวน์ 5 เทิร์น: 1 คนในระยะเดิน (รวมตัวเอง) โจมตี +4 จนจบตาเดินถัดไปของเป้า · จากนั้นขึ้นเทิร์นใหม่เป้าสตั้น 3 เทิร์น (ต้านได้)",
      area: { kind: "target", range: "mov", self: true },
      cost: 4,
      img: "/characters/oberon/oberon_skill3_morning.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โอเบรอน (วอร์ติเกิร์น) — กลาง — ดู characters/oberon_vortigern.js (GRID_PLAN §7.46) ----------
    //  ไม่มีการ์ดแยก (modeOf → โหมดของ oberon_summer) · ยังขึ้นในสมุดไดอารี่ของ Echo · ค่าฐาน 7/3 ไม่บวกโบนัสกลาง
    //  ช่องไม้ตาย = สนธยายามค่ำคืน · ระหว่างสนามของตัวเองทับด้วย Lie Like Vortigern (skillPub)
    id: "oberon_vortigern",
    gender: "m",
    name: "โอเบรอน (วอร์ติเกิร์น)",
    modeOf: "oberon_summer",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/oberon_vortigern/oberon_vortigern.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Vesper",
      desc: "เริ่มเกมขี่ Vesper · ขึ้น/ลง (0 แต้ม · ไม่ล็อกการเดิน) · ขี่ = เดิน 6 · ตีระยะ 1–3 แบบขี่ชน + พิษร้าย 1 เทิร์น + ผุพัง 2 เทิร์น · Vesper พลังชีวิต 5 รับดาเมจก่อนเกราะ · ตาย = เรียกไม่ได้ 3 เทิร์น",
    },
    passive2: {
      name: "ราชาแห่งการจอมหลอกลวง",
      desc: "พิษร้ายที่ติดตัวเองกลับผล: ต้นเทิร์นฟื้นพลังชีวิตแทนเสีย · พลังโจมตี +1 แทน −1 · ในสนธยายามค่ำคืน พลังโจมตี +1",
    },
    basic: {
      name: "ก็แค่เศษขยะ",
      desc: "ทำลายไอเทมในกระเป๋า (1 ชิ้น / ทั้งหมด) · ต่อชิ้น: พลังชีวิต +2 · เกราะ +1 · แต้มสกิล +1",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/oberon_vortigern/skill1.jpg",
      instant: true,
      effect: null, // ตัวเลือกจากไอเทมในกระเป๋า (characters/oberon_vortigern.js skillPub)
    },
    secondary: {
      name: "ชีวิตพวกแกมีค่าพอไหม",
      desc: "3 เทิร์น ตีปกติเป็นเคียวยมทูต: ตีโดน = ดูดแต้มสกิล 1 (ขาดแต้มละ ความเสียหาย +1) · ไร้ทางเยียวยา 2 เทิร์น · ผนึกพลังงาน 1 เทิร์น · คูลดาวน์ไม้ตาย −1 · ในสนธยา: ดูด 2 · พลังโจมตี +1 · ไม่ลดคูลดาวน์",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/oberon_vortigern/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "สนธยายามค่ำคืน",
      desc: "กลืนทุกคนลงหลุม 10×10 นาน 5 เทิร์น · เวลาโลกหยุด · กลางคืน · แต้มสกิล +1/เทิร์น · ติดพิษร้ายตลอด · ศัตรู: สนธยา +1 ต้นเทิร์น (ต้านไม่ได้ · ล้างได้ทีละ 1 · 3 ขึ้นไป = อ่อนแอ 1) · เน่าเปื่อย: สุ่มล็อกสกิล 1 ช่องทุกเทิร์น · ตาย = สนามหาย · ใช้ Lie Like Vortigern ได้ (คูลดาวน์ 6 เทิร์น นับหลังสนามหมด)",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/oberon_vortigern/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- นักบินปริศนา (Silver Bullet) — ง่าย · unique — ดู characters/sliver_bullet.js ----------
    //  id สะกด "sliver_bullet" ตามโฟลเดอร์สื่อเดิม · พลังชีวิต 5 / เกราะ 2 (sliver_bullet.maxHp/maxArmor)
    //  basic.cost 2 = ราคาตอนไม่มีแขน · มีแขน = 3 (sliver_bullet.skillCost — useSkill/buildStateFor สูตรเดียวกัน)
    id: "sliver_bullet",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "นักบินปริศนา",
    avatar: 0,
    difficulty: "easy",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม
    img: "/characters/sliver_bullet/sliver_bullet_banagher.png",
    mov: 4,
    range: [1, 4],   // ตีปกติเป็นลำแสงไกลเท่าระยะเดิน (ผู้ใช้สั่ง 2026-10-09)
    passive: {
      name: "ซุ่มโจมตี",
      desc: "ผู้เล่นที่ยังรอด 3 คนขึ้นไป (โหมดทีม: เพื่อนร่วมทีม 2 คนขึ้นไป): ล่องหน ศัตรูมองไม่เห็นและเล็งไม่ได้ · ปรากฏตัว 2 เทิร์นเมื่อ ตีปกติ · ยิงปืน · ใช้ไอเทมใส่คนอื่น · Beam Magnum · อยู่ในพื้นที่สกิลโจมตีของศัตรู · ศัตรูเดินชน",
    },
    basic: {
      name: "เปลี่ยนชิ้นส่วน",
      desc: "ไม่นับเป็นการใช้สกิล · ไม่มีแขน (2 แต้ม): ได้แขนใหม่ · ฟื้นพลังชีวิต 1 · มีแขน (3 แต้ม): ฟื้นพลังชีวิต 2",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/sliver_bullet/sliver_bullet_skill1.png",
      instant: true,
      effect: null, // จัดการใน characters/sliver_bullet.js
    },
    secondary: {
      name: "Beam Magnum",
      desc: "ต้องมีแขน · เสียแขน: เลือกทิศ ยิงทะลุศัตรูทุกคนในแนว 8×1 ความเสียหาย 4 (เกราะรับก่อน)",
      area: { kind: "line", len: 8, width: 1, hostile: true },
      cost: 4,
      img: "/characters/sliver_bullet/sliver_bullet_skill2.webp",
      instant: true,
      effect: null,
    },
    // ท่าไม้ตาย (โหมดสายลับ — GRID_PLAN §7.5.1): ช่องวางกล่องที่วางได้ (area.tiles) ใส่ตอนส่ง state (ฮุค skillArea)
    ultimate: {
      name: "ผมจำเป็นต้องไปต่อ",
      desc: "ปรากฏตัว 2 เทิร์น: กล่องของลาพลัส 2×2 ตกลงช่องไหนก็ได้ทั้งสนาม (สิ่งกีดขวาง · พลังชีวิต 2 · เกราะ 1) · ทับผู้เล่นอื่น = ผลักออก + ศัตรูเสียหาย 2 (เกราะรับก่อน) · ยืนติดกล่องแล้วสวม = เป็นบานาจ ลิงซ์ถาวร (พลังชีวิตสูงสุด +2 ฟื้น 2 · เกราะสูงสุด +1 ฟื้น 2) · กล่องพังเรียกใหม่ได้",
      area: { kind: "tile", range: 30, place: "list", foot: 2, hostile: true },
      cost: 6,
      img: "/characters/sliver_bullet/laplace_box.jpg",
      instant: true,
      effect: null,
    },
    // สองโหมดในหน้าเลือกตัว (socket join { mode }) — ผู้กอบกู้เริ่มเกมเป็นร่าง banagher · สายลับ = ชุดด้านบน
    modes: [{ key: "sleeper", name: "สายลับ" }, { key: "savior", name: "ผู้กอบกู้", form: "banagher" }],
    // ร่างบานาจ ลิงซ์ (ชุดสกิลแยกขาดจากนักบิน — ผู้ใช้สั่ง) · ปุ่ม/ชื่อ/รูปทับผ่านฮุค skillPub / characterPub ของ characters/sliver_bullet.js
    forms: {
      banagher: {
        name: "บานาจ ลิงซ์",
        img: "/characters/sliver_bullet/banagher_unicorn.png",
        passive: {
          name: "NT-D ทำงาน",
          desc: "ปุ่มเปิด/ปิด (เทิร์นละครั้ง · ใช้แต้มสกิล 1 ตอนจบเทิร์น · แต้มไม่พอ = ปิดเอง): พลังโจมตี +1 · ระยะเดิน +1 · พุ่งเลือกทิศ 2 ช่องเทิร์นละครั้ง ก่อนหรือหลังเดินก็ได้ (ชนสิ่งกีดขวาง/คน = หยุดก่อนถึง)",
        },
        passive2: {
          name: "New Type Paradise",
          desc: "ระหว่างยูนิคอร์น!!!!: ได้ผลของ NT-D ทำงานโดยไม่ใช้แต้ม · โล่บินได้ 3 อัน (พลังชีวิต 1 · เกราะ 1 · บินทะลุสิ่งกีดขวาง ซ้อนช่องได้ ไม่ขวางทาง · อยู่ในระยะเดินของบานาจ · ตีปกติไม่ได้) จบตาเดินแล้วคุมทีละอัน · โล่ผู้พิทักษ์ (2 แต้ม · โล่ละครั้งต่อเทิร์น): ศัตรูในระยะ 2 รอบโล่เล็งได้เฉพาะโล่ ทั้งตีปกติและสกิล 1 เทิร์น · ท่าไม้ตายหมด = โล่หาย",
        },
        basic: {
          name: "โล่ดูดซับ",
          desc: "ดูดซับความเสียหายทุกแบบจนถึงตาเดินถัดไปของตัวเอง แล้วฟื้นพลังชีวิตเท่าที่ดูดซับ (สูงสุด 3) · กันการสังหารทันทีไม่ได้ (คูลดาวน์ 3 เทิร์นหลังหมดผล)",
          area: { kind: "self" },
          cost: 3,
          img: "/characters/sliver_bullet/banagher_skill1.jpg",
        },
        secondary: {
          name: "Beam Magnum",
          desc: "กระสุน 5 นัดต่อเกม · เลือกทิศ ยิงทะลุทุกคนในแนว 8×1 ความเสียหาย 3 (เกราะรับก่อน) + พังสิ่งกีดขวางที่โดน · ยิงแล้วต้องรีโหลด (0 แต้ม) เทิร์นถัดไป · ระหว่างยูนิคอร์น!!!!: 4 แต้ม ไม่ใช้กระสุน ไม่ต้องรีโหลด",
          area: { kind: "line", len: 8, width: 1, hostile: true },
          cost: 2,
          img: "/characters/sliver_bullet/sliver_bullet_skill2.webp",
        },
        ultimate: {
          name: "ยูนิคอร์น!!!!",
          desc: "5 เทิร์น: New Type Paradise ทำงาน (แทน NT-D ทำงาน) · Beam Magnum ไม่ใช้กระสุน ไม่ต้องรีโหลด ยิงได้แม้กระสุนหมด แต่ใช้ 4 แต้ม (คูลดาวน์ 5 เทิร์นหลังหมดผล)",
          area: { kind: "self" },
          cost: 6,
          img: "/characters/sliver_bullet/banagher_skill3.jpg",
        },
      },
    },
  },
  {
    // ---------- โซระ โอโตสุมิ — ระดับง่าย — ดู characters/sora_otosumi.js (GRID_PLAN §7.7) ----------
    //  ร่างโซระ ⇄ Kamen Rider My-Th · อาวุธมีด/ปืน (ปืน = ระยะตี [1, 3] ผ่านฮุค range) · ท่าไม้ตายพุ่งชนสลับที่
    id: "sora_otosumi",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "โซระ โอโตสุมิ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/sora_otosumi/sora.jpg",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "เพื่อคุณหนู",
      desc: "ร่างโซระ: อยู่ต่อเนื่องครบ 2 เทิร์น ฟื้นพลังชีวิต 2 (แปลงร่างแล้วนับใหม่) · ร่าง Kamen Rider My-Th: อัตราคริติคอล 20% (ตีปกติ)",
    },
    passive2: {
      name: "Kamen Rider My-Th",
      desc: "ร่าง My-Th และทุก Frame: พลังโจมตีพื้นฐาน +1 (โหมด PVE +2) · โหมด PVE: ท่าไม้ตายทุกท่า ความเสียหาย +6",
    },
    basic: {
      name: "แปลงร่าง",
      desc: "ไม่นับเป็นการใช้สกิล · เทิร์นละ 1 ครั้ง: สลับร่างโซระ ⇄ Kamen Rider My-Th · ร่าง My-Th / Frame: เลือกเปลี่ยน Frame กลับร่าง My-Th หรือคืนร่าง · Fire: ตีปกติและ Mouse Separade ติดลุกไหม้ 1 · จบเทิร์นเสียแต้มสกิล 1 · Eagle: ระยะเดิน +2 · Tutle: ระยะเดิน -1 · เกราะสูงสุด +3 · Orca: ระยะเดิน +1 (เริ่มบนพื้นเปียก +3) · เดินทิ้งพื้นเปียก 3 เทิร์น ไม่ลื่น · ปุ่มพิเศษ Orca Echo: 2 เทิร์นเห็นทุกคนที่ซ่อนอยู่ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/sora_otosumi/sora_skill1.jpg",
      instant: true,
      effect: null, // จัดการใน characters/sora_otosumi.js
    },
    secondary: {
      name: "My-Th Edge",
      desc: "ร่าง My-Th · ไม่นับเป็นการใช้สกิล · เทิร์นละ 1 ครั้ง: สลับอาวุธ · มีด: ตีปกติ +1 · ปืน: ระยะตี 3 ตีโดนแล้วดึงเป้าเข้าประชิด (ช่องไม่ว่าง = ไม่ดึง)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/sora_otosumi/sora_skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Mouse Separade",
      desc: "ร่าง My-Th · เลือกทิศ: พุ่งสุดแนว 4×1 พังสิ่งกีดขวางที่ผ่าน · ชนศัตรูคนแรกที่หลบไม่พ้น: ความเสียหาย 4 แล้วสลับที่ (เป้าไปช่องที่เราออกตัว) · ตัวใหญ่: ความเสียหาย 5 แล้วผลักถอย 2 ช่อง (กระแทกสิ่งกีดขวาง +1) · Eagle / Tutle / Orca Frame: เปลี่ยนเป็นท่าของร่างนั้น (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 6,
      img: "/characters/sora_otosumi/sora_skill3.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ไรโด ฮิคารุ — ระดับกลาง — ดู characters/raido_hikaru.js ----------
    //  ร่าง UltraLive 6 ร่าง (ระยะ/แนวตี/เกราะผ่านฮุค range/attackLane/maxArmor) · Ultraman Ginga ตัว 3×3
    //  ท่าไม้ตายสลับตามร่าง: Ginga Cross Shoot (4 แต้ม · 5×1) ⇄ Strium Ray (6 แต้ม · 5×3) — skillCost/skillArea/skillPub
    id: "raido_hikaru",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ไรโด ฮิคารุ",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/raido_hikaru/hikaru.jpg",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Strium Brace",
      desc: "ช่วงกลางวัน: แปลงร่างกิงกะ +1 ทันที · จบเทิร์นในร่างกิงกะ +1 · ครบ 5 (รวมทั้งเกม): กลายเป็นกิงกะสโตเรี่ยมทันที และ Ultraman Ginga ครั้งต่อไปเป็นสโตเรี่ยมเสมอ · สโตเรี่ยม: ตีปกติ +1 อีก และติดลุกไหม้ 1 · ท่าไม้ตายเป็น Strium Ray",
    },
    passive2: {
      name: "ร่าง UltraLive",
      desc: "ทุกร่าง: อยู่ 3 เทิร์นแล้วคืนร่างเอง · เกราะสูงสุด +2 · เข้าร่างฟื้นเกราะ 2 (ฟื้นอีกได้หลัง 5 เทิร์น) · เกราะลดเท่าไร ฟื้นพลังชีวิตเท่านั้น · แบล็คคิง: ตีปกติแนวตรงยาว 3 จากขอบตัว โดนทุกศัตรูในแนว · ทันเดอร์ดารัมเบีย: ตีปกติติดช็อต 1 เทิร์น · มนุษย์ดาวเคมู: ตีปกติติดพิษร้าย 1 เทิร์น · ไม่ถูกโจมตีและไม่เสียหาย 2 เทิร์นติด = ล่องหนเทิร์นถัดไป 1 เทิร์น · คิงแพนด้อน: ระยะตี 3 · ตีปกติติดลุกไหม้ 1 · ดอรากอรี่: ตีปกติติดเลือดไหล 1 · Ultraman Tiga: พลังโจมตี +1 · แม่นยำ",
    },
    basic: {
      name: "UltraLive",
      desc: "ไม่นับเป็นการใช้สกิล · เทิร์นละ 1 ครั้ง: เปลี่ยนเป็น 1 ใน 6 ร่าง (ตัว 3×3 · เดิน 3 พังสิ่งกีดขวางที่ผ่าน) หรือคืนร่าง · ร่างอยู่ 3 เทิร์นแล้วคืนร่างเอง · ร่างจบ (หมดเวลา / เปลี่ยนร่าง / คืนร่าง) = ร่างนั้นคูลดาวน์ 5 เทิร์น · ใช้ไม่ได้ระหว่างร่างกิงกะ",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/raido_hikaru/hikaru_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/raido_hikaru.js
    },
    secondary: {
      name: "Ultraman Ginga",
      desc: "ร่างปกติ: แปลงเป็น Ultraman Ginga 5 เทิร์น · ตัว 3×3 (ทับศัตรู = ผลักออก เสียหาย 1) · เดิน 3 พังสิ่งกีดขวางที่ผ่าน · ตีปกติ +1 โดนศัตรูทุกคนที่ติดตัวด้านที่ตี (1×3) · คูลดาวน์ 3 เทิร์น",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/raido_hikaru/hikaru_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Ginga Cross Shoot",
      desc: "ร่างกิงกะ · เลือกทิศ: ลำแสงแนว 5×1 ใส่ศัตรูทุกคนในแนว ความเสียหาย 2 (เกราะรับก่อน) · ลุกไหม้ 2",
      area: { kind: "line", len: 5, width: 1, hostile: true },
      cost: 4,
      img: "/characters/raido_hikaru/hikaru_skill3.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- Ice Spike — ระดับยาก — ดู characters/ice_spike.js + server/ice.js (GRID_PLAN §7.9) ----------
    //  ตีปกติไม่ได้ (range [1, 0] = ไม่มีช่องที่ตีถึง) · ดาเมจมาจากการไถลชนเท่านั้น
    //  สกิลชนิด tile = เลือกช่องบนกระดาน (place: ice / spike / any · square = กรอบรอบช่องที่เลือก)
    id: "ice_spike",
    gender: "n", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "Ice Spike",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/ice_spike/ice_spike.webp",
    mov: 3,
    range: [1, 0],
    passive: {
      name: "ฝีก้าวของธารน้ำแข็ง",
      desc: "ทุกช่องที่เดินหรือไถลผ่านกลายเป็นธารน้ำแข็ง 6 เทิร์น (เหยียบซ้ำ = นับใหม่) · เดินเข้าน้ำแข็ง = ไถลไปทิศเดิมจนสุดแนวแล้วหยุดเดิน · ตีปกติไม่ได้",
    },
    passive2: {
      name: "แรงปะทะเหมันต์",
      desc: "ไถลชนศัตรู: ความเสียหายเท่าจำนวนช่องที่ไถล (สูงสุด 3 · ไม่ติดคริติคอล ไม่รับบัฟพลังโจมตี) แล้วเป้ากระเด็นไปตามทิศ 1 ช่อง · ไถลชนตอนเดิน = นับเป็นการโจมตี ทิ้งการ์ด 1 ใบ จบตา · ไม่มีการ์ด = ไถลไปหยุดหน้าเป้า ไม่มีความเสียหาย ไม่กระเด็น",
    },
    passive3: {
      name: "การฟื้นฟูแห่งเหมันต์",
      desc: "ได้รับความเสียหายสะสมครบ 3 (รวมเกราะ): ผลักศัตรูทั้ง 8 ช่องรอบตัวออก 2 ช่อง และติดเชื่องช้า 1 เทิร์น · ไถลครั้งเดียว: ครบทุก 4 ช่อง ฟื้นพลังชีวิต 1 · ครบทุก 2 ช่อง แต้มสกิล 1",
    },
    passive4: {
      name: "ย่างก้าวเหนือหิมะ",
      desc: "ระยะเดิน 3 · ไม่ได้รับผลลดระยะเดินจากเชื่องช้า และผลลดระยะเดินอื่นๆ ทุกแบบ · ไม่ถูกตรึง (เผ่าภูต)",
    },
    passive5: {
      name: "ร่างแห่งเหมันต์",
      desc: "ไม่ได้รับผลจากน้ำแข็งกัดและสตั้นที่เกิดจากแผนที่",
    },
    basic: {
      name: "Glacial Path",
      desc: "ไม่จำกัดครั้ง · ใช้ก่อนเดินแล้วยังเดินได้: ธารน้ำแข็ง 1 ช่องในระยะ 8 (6 เทิร์น)",
      area: { kind: "tile", range: 8, place: "ice" },
      cost: 1,
      img: "/characters/ice_spike/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/ice_spike.js
    },
    secondary: {
      name: "หนามน้ำแข็ง",
      desc: "เทิร์นละ 2 ครั้ง · ใช้ก่อนเดินแล้วยังเดินได้: หนามน้ำแข็ง Lv1 1 ช่องในระยะ 8 (3 เทิร์น · เดินผ่านไม่ได้ · เกราะ 1 ทุก Lv · ตีแตก = ลด 1 Lv) · วางบนน้ำแข็ง = Lv2 · วางทับคน: ผลักไปทิศที่เลือก 1 ช่อง + เชื่องช้า 3 เทิร์น · ไถล/ถูกผลัก/พุ่งชนเข้าหนาม: เสียหายเท่า Lv + เชื่องช้า 1 เทิร์น หนามลด 1 Lv (หนามตัวเอง: แต้มสกิล +2 แทน) · ตัวใหญ่ 2×2 ขึ้นไปเหยียบหนาม: หนามแตก เสียหาย Lv − 1 + เชื่องช้า 1 เทิร์น · เชื่องช้าได้ใหม่ = นับใหม่ ไม่สะสม",
      area: { kind: "tile", range: 8, place: "spike", hostile: true },
      cost: 2,
      img: "/characters/ice_spike/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Ice Surge",
      desc: "ใช้ก่อนเดินแล้วยังเดินได้: หนามน้ำแข็งทุกอันบนสนาม +1 Lv · ได้ “Ice Surge” 3 เทิร์น (ธารน้ำแข็งและหนามน้ำแข็งระยะทั้งสนาม · หนามใช้แต้มลดลง 1 เทิร์นละ 6 ครั้ง) และ “ฟื้นพลัง” 3 ขั้น (ต้นเทิร์นแต้มสกิล +1) (คูลดาวน์ 6 เทิร์น)",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/ice_spike/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- กิระ (ราชาแมลงอวกาศ) — ระดับง่าย — ดู characters/kira.js ----------
    //  ร่างกิระ ⇄ ราชาแมลงอวกาศ (ตีปกติแนวตรง 4×1 ผ่านฮุค range/attackLane) · ท่าไม้ตายตายแล้วฟื้น (ฮุค preventDeath)
    id: "kira",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ราชาแมลงอวกาศ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/kira/kira.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "บดขยี้ส่วนเกิน",
      desc: "ร่างราชาแมลงอวกาศ: ตีปกติปาดคลื่นแนวตรง 4×1 จากตัว โดนศัตรูทุกคนในแนว · หมอกดำแดงรอบตัว: จบเทิร์น ศัตรูที่ประชิดตัวเสียหาย 1 (เกราะรับก่อน) · ร่างกิระ: อยู่ต่อเนื่องครบ 2 เทิร์น ฟื้นพลังชีวิต 2 และแต้มสกิล 1 (สลับร่างแล้วนับใหม่)",
    },
    basic: {
      name: "สวมเกราะราชัน",
      desc: "ไม่นับเป็นการใช้สกิล: สลับร่างกิระ ⇄ ราชาแมลงอวกาศ",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kira/kira_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/kira.js
    },
    secondary: {
      name: "คลื่นความมืด",
      desc: "เลือกทิศ: คลื่นแนว 4×3 ศัตรูทุกคนในแนวเสียหาย 1 (เกราะรับก่อน) · คนที่อยู่แถวข้างถูกบีบเข้าแถวกลาง (ช่องไม่ว่าง = ช่องว่างที่ใกล้สุด) และเดินไม่ได้ 1 เทิร์น (ต้านได้)",
      area: { kind: "line", len: 4, width: 3, hostile: true },
      cost: 4,
      img: "/characters/kira/kira_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "อัฐิราชา",
      desc: "3 เทิร์น (รวมเทิร์นนี้): ตายแล้วฟื้นทันทีด้วยพลังชีวิต 1 ไม่จำกัดครั้ง · พลังโจมตี +2 · ใช้ได้ 2 ครั้งต่อเกม",
      area: { kind: "self" },
      cost: 8,
      img: "/characters/kira/kira_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เด็กสาวเสื้อคลุมขาว (ยูนะ) — พิเศษ — ดู characters/yuna.js ----------
    //  วงเพลง = รัศมีระยะเดินรอบตัว (ตามตัวไป · ขี่อยู่ = รอบคนที่ถูกขี่) · duo/trio: บัฟพวกเรา ดีบัฟศัตรู · ffa: ผลดีทุกคน ผลเสียทุกคนยกเว้นยูนะ
    //  ศพค้างบนกระดานระหว่างที่ยูนะยังอยู่ (ฮุค keepsCorpses — server/duo.js) · ขี่ผู้เล่นอื่น (server/ride.js)
    id: "yuna",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เด็กสาวเสื้อคลุมขาว",
    avatar: 0,
    difficulty: "special",
    img: "/characters/yuna/yuna.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "เสียงอันไพเราะ",
      desc: "ผู้เล่นที่ตายทิ้งศพไว้บนกระดานจนกว่ายูนะจะตาย (ขวางทาง เดินข้ามได้) · ขี่ผู้เล่นที่อยู่ติดกันได้เมื่ออีกฝ่ายยินยอม: ยูนะถูกโจมตีไม่ได้ สกิลพื้นที่โดนแค่คนที่ถูกขี่ ขี่อยู่สร้างความเสียหายได้ไม่เกินครั้งละ 2 · เดินออก = ลง · คนที่ถูกขี่สั่งให้ลงได้ในตาของตัวเอง · ลงจากหลัง = ขี่ไม่ได้ 2 เทิร์น · คนที่ถูกขี่ถูกโจมตี = ยูนะร่วงลงข้างๆ และขี่ไม่ได้ 3 เทิร์น · ตายโดยยังไม่ใช้คำอวยพรสุดท้าย = คำอวยพรสุดท้ายทำงานกับตัวเอง",
    },
    basic: {
      name: "คำอวยพรสุดท้าย",
      desc: "1 ครั้งต่อเกม: เลือกศพในระยะเดิน ฟื้นคืนชีพด้วยพลังชีวิต 3 (ได้เดินเทิร์นนี้) · พลังโจมตี +1 และต้านสถานะ 3 เทิร์น · ใช้แล้วกลายเป็น “เป็นส่วนหนึ่งของเงา”",
      area: { kind: "tile", range: "mov", place: "corpse" },
      cost: 0,
      img: "/characters/yuna/yuna_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/yuna.js
    },
    secondary: {
      name: "บทเพลงแห่งชีวิต",
      desc: "เลือกเพลง (ไม่นับเป็นการใช้สกิล · ยังเดินได้ · ใช้ระหว่างร้อนแรงดังไฟไม่ได้) · เปิดเพลงเสียแต้มสกิลเทิร์นละ 2 (ไม่พอ = เพลงหยุด) · Delete: ศัตรูในวงได้รับความเสียหาย +1 · พวกเราในวงฟื้นแต้มสกิลเทิร์นละ +1 · Smile for You: พวกเราในวงได้รับความเสียหาย −1 · ฟื้นพลังชีวิตเทิร์นละ 1 · พักผ่อน: ปิดเพลง · ffa: ผลของวงลงทุกคนในวง (ยูนะไม่โดนผลเสีย)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/yuna/yuna_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ร้อนแรงดังไฟ",
      desc: "เปลี่ยนเป็นยูนะ ไอดอล 5 เทิร์น (รวมเทิร์นนี้ · ปิดบทเพลงแห่งชีวิต): ระยะตีเท่าระยะเดิน · พวกเราในวงพลังโจมตี +1 (ยูนะ +2) แม่นยำ และฟื้นแต้มสกิลเทิร์นละ +1 (ffa: ทุกคนในวง) · หมดแล้วคูลดาวน์ 3 เทิร์น",
      area: { kind: "self" },
      cost: 8,
      img: "/characters/yuna/yuna_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เกรย์ — ระดับกลาง — ดู characters/gray.js ----------
    //  ศพค้างบนกระดานระหว่างที่เกรย์ยังอยู่ (ฮุค keepsCorpses) · ตีปกติใส่ศพประชิด = เก็บศพ (action.attackTarget "corpse:<id>")
    //  ท่าไม้ตายชาร์จ 2 เทิร์น ยิงต้นตาเดินของเทิร์น N+2 (ฮุค onActorReady)
    id: "gray",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เกรย์",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/gray/gray.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "สัปเหร่อ",
      desc: "ผู้เล่นที่ตายทิ้งศพไว้บนสนาม · ตีปกติใส่ศพที่ประชิด = เก็บศพ (ฟื้นคืนชีพจากศพนั้นไม่ได้ · ศพเคท/เอมิลิโกะกลับมาเมื่อเปลี่ยนภูมิภาค): ฟื้นพลังชีวิต 2 · พลังโจมตี +1 ถาวร (สูงสุด +2) · รองโกมิเนียต +1 (สูงสุด 2 ศพ)",
    },
    basic: {
      name: "คนเฝ้าสุสาน",
      desc: "หลบหลีก 1 เทิร์น · เยียวยา (1) 2 เทิร์น (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/gray/gray_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/gray.js
    },
    secondary: {
      name: "Grave",
      desc: "ได้ “จงบ้าคลั่ง” 2 เทิร์น (รวมเทิร์นนี้): ระยะตีปกติ 2 ช่อง · อัตราคริติคอล +25% · ตีปกติติดถูกตรึง 1 เทิร์น (ต้านได้) (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/gray/gray_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "รองโกมิเนียต",
      desc: "เลือกทิศ: ชาร์จ (เดิน/ตีปกติ/ใช้สกิล/ยิงปืนไม่ได้ · จั่ว/ใช้ไอเทมได้) แนวยาวสุดสนาม กว้าง 7 · จบเทิร์นนี้: ศัตรูที่ยังอยู่ในแนวถูกตรึงจนถึงตอนยิง (ต้านได้) · ถึงตาตัวเองในเทิร์นที่ 2 ถัดไป: ยิง ศัตรูในแนวเสียหาย 5 +1 ต่อศพที่เก็บ (ไม่รับบัฟ · เกราะรับก่อน · หลบได้) · ตาย = ยกเลิก (คูลดาวน์ 3 เทิร์นหลังยิง)",
      area: { kind: "line", len: 14, width: 7, hostile: true },
      cost: 6,
      img: "/characters/gray/gray_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ไจโร เซปเปลี่ — ระดับยาก — ดู characters/gyro_zeppeli.js (GRID_PLAN §7.11) ----------
    //  พลังชีวิต 6 เกราะ 2 (ฮุค maxHp/maxArmor) · ขี่ม้า: เดิน 5 ตี [1, 5] (ฮุค mov/range) · ไม่มีลูกในมือ = ตีไม่ได้
    //  ม้า = ปุ่มพิเศษบน HUD (ฮุค hudActions / charAction) · สัดส่วนทองคำจากการเดิน (ฮุค afterWalk)
    id: "gyro_zeppeli",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ไจโร เซปเปลี่",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/gyro_zeppeli/gyro.webp",
    mov: 4,
    range: [1, 4],
    passive: {
      name: "การหมุนทองคำ",
      desc: "ลูกเหล็ก 2 ลูก: ตีปกติ/ตีสวนใช้ 1 ลูก (ไม่มีลูก = ตีไม่ได้) ลูกตกที่ช่องเป้า · ตีโดน = ผลักเป้า 1 ช่อง (ชน = ไม่ขยับ) · ขี่ม้าเดิน = สัดส่วนทองคำ + ช่วงเดินตรงที่ยาวที่สุดของตาเดิน (ไถลน้ำแข็งนับ · ถูกผลัก/ดึงไม่นับ) สูงสุด 30 · ใช้สกิลแล้วหักออก",
    },
    passive2: {
      name: "ม้าคู่ใจ วาลคิรี",
      desc: "ขึ้น/ลงม้า (0 แต้ม · ไม่ล็อกการเดิน): ขี่ม้า เดิน 5 ระยะตี 5 · ม้าพลังชีวิต 5 รับดาเมจก่อนเกราะ (ทะลุเกราะ = ทะลุม้า · ไม่ฟื้นเอง) · ม้าตาย = เรียกไม่ได้ 3 เทิร์น แล้วกลับมาเต็ม 5",
    },
    basic: {
      name: "กลับคืนเจ้าของ",
      desc: "ลูกเหล็กที่เก่าสุด 1 ลูกวิ่งกลับมาเป็นเส้นตรง (ทแยงได้): ศัตรูทุกคนบนเส้นเสียหาย 1 (เกราะรับก่อน) · ฟื้นพลังชีวิต 1 (เทิร์นละไม่เกิน 2) (กดซ้ำได้ · ไม่นับเป็นการใช้สกิล · ไม่ล็อกการเดิน)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/gyro_zeppeli/gyro_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/gyro_zeppeli.js
    },
    secondary: {
      name: "วิชาลับไจโร",
      desc: "สัดส่วนทองคำ 5 · ลูกในมือ 1 ลูก (ไม่เสียลูก) · เลือกทิศ แนว 8×1: ศัตรูทุกคนในแนวเสียหาย 1 ขาไป + 1 ขากลับ (เกราะรับก่อน) แล้วถูกดึงเข้าหา 4 ช่อง",
      area: { kind: "line", len: 8, width: 1, hostile: true },
      cost: 4,
      img: "/characters/gyro_zeppeli/gyro_skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "การหมุนที่สมบูรณ์แบบ",
      desc: "สัดส่วนทองคำ 20 · ลูกในมือ 2 ลูก · ขี่ม้า: ตีปกติครั้งถัดไปในตาเดินนี้ ตีโดน = เป้ากระเด็นจนสุดขอบสนาม (พังสิ่งกีดขวาง · ดันคนที่ขวางออกข้าง ศัตรูเสียหาย 1) ดาเมจเท่าช่องที่กระเด็น สูงสุด 6 (ไม่รับบัฟ) · ถูกตรึง 2 เทิร์น (ต้านได้) (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "self" },
      cost: 6,
      img: "/characters/gyro_zeppeli/gyro_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ดิเอโก้ แบรนโด (โลกคู่ขนาน) — ระดับยาก — ดู characters/diego_alt.js (GRID_PLAN §7.12) · หยุดเวลา server/timeStop.js ----------
    id: "diego_alt",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ดิเอโก้ แบรนโด", // หน้าเลือกตัวเหลือการ์ดเดียว (ผู้ใช้สั่ง 2026-11-18) · โหมดบอกร่าง
    // สองโหมดในหน้าเลือกตัว — อสูรกายดึกดำบรรพ์ = ตัวละคร diego_dino (join สลับ characterId · GRID_PLAN §7.36)
    modes: [{ key: "parallel", name: "โลกคู่ขนาน" }, { key: "primordial", name: "อสูรกายดึกดำบรรพ์", char: "diego_dino" }],
    avatar: 0,
    difficulty: "hard",
    img: "/characters/diego_alt/diego.png",
    mov: 4,
    range: [1, 2],
    passive: {
      name: "อัจฉริยะ จอมวางแผน",
      desc: "ใช้คลังเครื่องมือ = เล่ห์เหลี่ยม +1 · เครื่องมือทำงาน (ชุ่มน้ำมัน / ระเบิด / ตาข่ายดักติด / กองไฟเผาศัตรู) = เล่ห์เหลี่ยม +1 · สูงสุด 10 · ไม่โดนไฟ/ระเบิด/แอ่งน้ำมันของตัวเอง",
    },
    passive2: {
      name: "ม้าคู่ใจ ซิลเวอร์ บูลเล็ต",
      desc: "ขึ้น/ลงม้า (0 แต้ม · ไม่ล็อกการเดิน): ขี่ม้า เดิน 5 · ม้าพลังชีวิต 5 รับดาเมจก่อนเกราะ (ทะลุเกราะ = ทะลุม้า · ไม่ฟื้นเอง) · ม้าตาย = เรียกไม่ได้ 3 เทิร์น แล้วกลับมาเต็ม 5",
    },
    basic: {
      name: "คลังเครื่องมือ",
      desc: "เลือก 1 อย่าง: ถังน้ำมัน (2) · ไม้ขีดไฟ (1) · ตาข่ายดัก (2) · มีด (2) · เครื่องปฐมพยาบาล (0 · 2 ครั้งต่อเกม) (1 ครั้งต่อเทิร์น · ไม่นับเป็นการใช้สกิล)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/diego_alt/diego_skill1.jpg",
      instant: true,
      effect: null, // จัดการใน characters/diego_alt.js (ตัวเลือกจากฮุค skillPub)
    },
    secondary: {
      name: "ปืนลูกโม่",
      desc: "เลือกทิศ แนว 5×1: ศัตรูคนแรก ความเสียหาย 1 (เกราะรับก่อน) · ตาเดินละ 1 นัด · 4 นัด หมดแล้วรีโหลด 5 เทิร์น (ไม่นับเป็นการใช้สกิล)",
      area: { kind: "line", len: 5, width: 1, hostile: true },
      cost: 0,
      img: "/characters/diego_alt/diego_skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "เดอะเวิลด์",
      desc: "เล่ห์เหลี่ยม 5: ถูกศัตรูโจมตีโดนก่อนจบเทิร์นนี้ = การโจมตีนั้นถูกยกเลิกทั้งหมด แล้วหยุดเวลาแทรกตาเดินพิเศษทันที (จบแล้วกลับไปตาของผู้โจมตีต่อ) · ไม่ถูกโจมตี = หยุดเวลาต้นเทิร์นถัดไปก่อนทุกคน · ระหว่างหยุดเวลา: กดสกิลรวมกันได้ 3 ครั้ง (ตีปกติไม่ได้ · ใช้สกิลแล้วยังเดินได้) · มีด 1 แต้ม · ใช้เป็นไปดั่งกลอุบายได้ (ต้องขี่ม้า) · ดาเมจลงตอนเวลาเดินต่อ (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/diego_alt/diego_skill3.webp",
      instant: true,
      effect: null,
    },
  },
    // ---------- ดิเอโก้ แบรนโด (อสูรกายดึกดำบรรพ์) — ยาก — ดู characters/diego_dino.js (GRID_PLAN §7.36) ----------
  //  ไม่มีการ์ดแยกในหน้าเลือกตัว (modeOf → โหมดของ diego_alt) · ยังขึ้นในสมุดไดอารี่ของ Echo
  //  ปุ่มด้านล่าง = ร่างคน · ร่างไดโนเสาร์ทับด้วย skillPub/skillArea/skillCost (characters/diego_dino.js SKILLS.dino)
  {
    id: "diego_dino",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ดิเอโก้ แบรนโด (อสูรกายดึกดำบรรพ์)",
    modeOf: "diego_alt",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/diego_dino/cover.jpg",
    mov: 5,
    range: [1, 1],
    passive: {
      name: "ไวรัสบรรพกาล",
      desc: "ตีปกติเป็นธาตุพิษ · ตีปกติ/สกิลโดน = ไวรัสบรรพกาล +1 (ต้านได้ · สูงสุด 3) · ได้เพิ่มนับเวลาใหม่ · ไม่ได้เพิ่ม 3 เทิร์นลดลง 1",
    },
    passive2: {
      name: "นักล่าดึกดำบรรพ์",
      desc: "ไวรัสติด 1 หน่วย = ความบ้าคลั่ง +1 (สูงสุด 5) · ปุ่มการกลายพันธุ์ (เปิด/ปิดเทิร์นละครั้ง · แปลงต้องมีความบ้าคลั่ง 2): ร่างไดโนเสาร์ เดิน 6 · ต้นตาเดินใช้ความบ้าคลั่ง 1 (ไม่พอ = คืนร่าง) · เกราะสูงสุด +6 · แปลงร่างเกราะ +3 · ต้นเทิร์นเกราะ +1 · เกราะลด 1 = ฟื้นพลังชีวิต 1 · ใช้ไอเทม/ขี่ม้าไม่ได้",
    },
    passive3: {
      name: "ม้าซิลเวอร์ บูลเล็ต",
      desc: "ขึ้น/ลงม้า (0 แต้ม · ไม่ล็อกการเดิน): ขี่ม้า เดิน 6 · ม้าพลังชีวิต 5 รับดาเมจก่อนเกราะ (ทะลุเกราะ = ทะลุม้า · ไม่ฟื้นเอง) · ม้าตาย = เรียกไม่ได้ 3 เทิร์น แล้วกลับมาเต็ม 5 · ขี่ม้าอยู่ใช้ฉันจะฆ่าแกและการกลายพันธุ์ไม่ได้",
    },
    basic: {
      name: "อย่ามาดูถูกกันนะ",
      desc: "เกราะ −2 → ฟื้นพลังชีวิต 2 (เกราะไม่ถึง 2 = เกราะ +1 แทน) · 2 เทิร์น: ตีปกติ/สกิลโดน = ไวรัสบรรพกาล +2 ต่อครั้ง",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/diego_dino/skill1.jpg",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "เข้าร่วมเผ่าพันธุ์",
      desc: "ศัตรู 1 ตัวทั้งกระดานที่มีไวรัสบรรพกาล 3 (ไม่ใช่ยูนิตอัญเชิญ): ล้างไวรัส · ตาเดินถัดไปของเป้า ดิเอโก้ควบคุมแทน (เดิน/สกิล/ตีปกติ · ใช้ไอเทมไม่ได้ · เป้าเป็นฝ่ายเดียวกับดิเอโก้) จบตานั้นแล้วหมดผล",
      area: { kind: "target", range: 99, hostile: true },
      cost: 3,
      img: "/characters/diego_dino/skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ฉันจะฆ่าแก",
      desc: "ธาตุพิษ · เลือกทิศ แนว 4×1: ฝูงไดโนเสาร์ชนศัตรูคนแรก ความเสียหาย 1 + ถูกตรึงจนจบเทิร์นนี้ · ตีปกติใส่คนนั้น (ครั้งเดียว) = ความเสียหาย 3 + พิษร้าย 2 + เลือดไหล 1 แล้วปลดตรึง · ใช้แล้วยังเดินได้ · ขี่ม้าใช้ไม่ได้ (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 6,
      img: "/characters/diego_dino/skill3.jpg",
      instant: true,
      effect: null,
    },
  },
    // ---------- ดิโอ บรันโด (Stardust Crusaders) — กลาง · unique — ดู characters/dio_brando.js (GRID_PLAN §7.26) ----------
  {
    id: "dio_brando",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ดิโอ บรันโด",
    avatar: 0,
    difficulty: "medium",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม
    img: "/characters/dio_brando/dio_cover.webp",
    mov: 4,
    range: [1, 2],
    passive: {
      name: "Vampire",
      desc: "ตีปกติ/สกิลโดนศัตรู 1 คน = BloodStack +1 (ยกเว้น Throwing knife) + ฟื้นพลังชีวิต 1 · BloodStack 4: ฟื้นพลังชีวิต +1 · BloodStack 6: Time Meter จุ 8 · Za warudo คูลดาวน์ 3 + ทำงานทันที · BloodStack 8: ดาเมจสกิล +1 · กลางวันโดนดาเมจ +1 · กลางคืนต้านดาเมจ 1 (ไม่รวมดาเมจต่อเทิร์น)",
    },
    passive2: {
      name: "Last Stand",
      desc: "ถูกตีปกติ/สกิลถึงตาย = ดวลจั่วการ์ดกับผู้โจมตี 1 รอบ เป้า 21 (1 ครั้งต่อเกม): แพ้ = ตายทันที · ชนะ เสมอ หรือแตกทั้งคู่ = ดูดเลือด 2 ฟื้นด้วยพลังชีวิต 2 · Time Meter: ตีปกติ +1 · ใช้สกิล +1 · เริ่มเทิร์นคนแรก +2",
    },
    basic: {
      name: "Throwing knife",
      desc: "1 คนในแนวตรง 4 ทิศ ระยะ 4: ความเสียหาย 1 + เลือดไหล 1 (ไม่ทะลุสิ่งกีดขวาง · ไม่ได้ BloodStack · คูลดาวน์ 3 เทิร์น)",
      area: { kind: "target", range: 4, cells: [] }, // cells จริงคิดใน skillArea (หยุดที่สิ่งกีดขวาง)
      cost: 2,
      img: "/characters/dio_brando/dio_knife.jpg",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "Stand",
      desc: "เลือก 1 อย่าง · แนว 2×1: SHINEI! 2 ทะลุเกราะ + ไร้เยียวยา 2 เทิร์น · MUDAMUDAMUDA! 3 + ผุพัง 2 เทิร์น (แบบละคูลดาวน์ 2 เทิร์น)",
      area: { kind: "line", len: 2, width: 1, hostile: true },
      cost: 3,
      img: "/characters/dio_brando/dio_stand.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Za warudo!!!!!!",
      desc: "ใช้ Time Meter ทั้งหมด (1 หน่วย = 1 Action): เข้าร่างหยุดเวลาต้นเทิร์นถัดไปก่อนทุกคน · กดในตาคนอื่นได้ ทำงานทันที (เสียเพิ่ม 1) · ร่างหยุดเวลา: เดินฟรี · ตีปกติ 1 Action · มีด 1 Action (2 ครั้ง) · Stand 3 Action · Road Roller 3 Action · ดาเมจลงตอนเวลาเดินต่อ (คูลดาวน์ 4 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/dio_brando/dio_timestop.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ฟันนี่ วาเลนไทน์ — พิเศษ · unique — ดู characters/funny_valentine.js (GRID_PLAN §7.13) ----------
    //  ระบบกลาง: ชั้นมิติ server/dimension.js · ยูนิตที่ถูกเรียก server/summon.js · ฮุค afterActorEnd · target รูปเฉพาะ (cells)
    id: "funny_valentine",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ฟันนี่ วาเลนไทน์",
    avatar: 0,
    difficulty: "special",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม
    img: "/characters/funny_valentine/valentine.webp",
    mov: 4,
    range: [1, 2],
    passive: {
      name: "สันติภาพและความยุติธรรม",
      desc: "ทำความเสียหายใส่เป้า (ทุกรูปแบบ) = แต้มสกิล +1 ต่อการโจมตี 1 ครั้ง (ไม่นับจำนวนคนที่โดน · ยิงหลายนัดในการกดครั้งเดียว = +1) · ร่างแยกตีโดน / ตัวที่เหมือนกันชนเป้า ก็ได้",
    },
    basic: {
      name: "หลบสายตา",
      desc: "เข้าอีกมิติ 3 เทิร์น: ปักธงชาติที่ช่องที่เข้า (ผู้เล่นอื่นเห็นแค่ธง) · เดินทะลุทุกอย่าง ยกเว้นขอบกระดาน · ไม่โดนอะไร ทำอะไรใครไม่ได้ · แต้มสกิล +1 ต่อเทิร์น · ครบเวลา/กดอีกครั้ง (0 แต้ม) = โผล่ช่องที่ยืน (ไม่ว่าง = ช่องว่างใกล้สุด) · กดก่อนเดินยังเดินต่อได้ (คูลดาวน์ 3 เทิร์นนับจากตอนออก)",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/funny_valentine/funny_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/funny_valentine.js
    },
    secondary: {
      name: "ปืนแห่งสันติภาพ",
      desc: "3 นัด · เลือกยิง 1–3 นัด ทิศเดียวกัน แนว 5×1: ทุกนัดโดนศัตรูคนแรกในแนว ความเสียหาย 1 (เกราะรับก่อน · หลบได้) · ยิงหมด = รีโหลด 5 เทิร์น · กดได้หลายครั้ง (ไม่นับเป็นการใช้สกิล) · ยิงแล้วเดินไม่ได้",
      area: { kind: "line", len: 5, width: 1, hostile: true },
      cost: 0,
      img: "/characters/funny_valentine/funny_skill2.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ธงชาติแห่งสันติภาพ",
      desc: "เลือก 1 แบบ: จงปลาบปลื้ม (6) · แด่ตัวฉันทุกคน (6) · รู้จักตัวเองอย่างแท้จริง (4) · ความยุติธรรมไม่มีวันตาย (4) (คูลดาวน์แยกกันแบบละ 3 เทิร์น)",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/funny_valentine/funny_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เจ้าหญิง Echo — พิเศษ — ดู characters/echo.js (รื้อใหม่ทั้งตัว ผู้ใช้สั่ง 2026-11-10 · GRID_PLAN §7.6) ----------
    //  ค่าสถานะไม่ระบุ = ค่ากลาง (พลังชีวิต 7 / เกราะ 3 / พลังโจมตี 1) · ตัว 1×1 ตลอด
    //  ไดอารี่ความทรงจำ = เปลี่ยนเป็นสกิลของตัวละครอื่น (characterId สวมชั่วคราว) · ภาพปก/ภาพบนกระดานเป็น Echo เสมอ
    //  secondary/ultimate = ไม่มี (ได้จากตัวที่เลือกเท่านั้น)
    id: "echo",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เจ้าหญิง Echo",
    avatar: 0,
    difficulty: "special",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม
    img: "/characters/echo/echo_cover.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "ราชินีผู้อ่อนโยน",
      desc: "ต้นเทิร์นสุ่มได้ 1 อย่าง: แต้มสกิล +1 · เหรียญ +1 · พลังชีวิต +1",
    },
    basic: {
      name: "ไดอารี่ความทรงจำ",
      desc: "ไม่นับเป็นการใช้สกิล · เลือกตัวละคร 1 ตัว ได้สกิลพื้นฐาน สกิลรอง ท่าไม้ตาย และสกิลติดตัวของตัวนั้น (ตัวที่เล่นซ้ำไม่ได้และอยู่ในเกมแล้วเลือกไม่ได้) · พลังชีวิต เกราะ แต้มสกิลสูงสุด ยังเป็นของ Echo · หลังเปลี่ยนแล้วกดไดอารี่อีกครั้งเพื่อคืนร่าง (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/echo/echo_diary.webp",
      instant: true,
      effect: null, // จัดการใน characters/echo.js
    },
  },
  {
    // ---------- เคท & เอมิลิโกะ (Shadows House) — ระดับยาก — ดู characters/kate_emiliko.js + server/duo.js ----------
    //  ผู้เล่น 1 คนคุม 2 ตัว: เลือก "kate" แล้วเริ่มแมตช์ได้ตัวที่สอง (duo: "emiliko") เกิดข้างกัน
    //  พลังชีวิต 3 เกราะ 2 ต่อตัว · แต้มสกิล 16 ใช้ร่วมกัน ฟื้นเทิร์นละ 2 · ตกรอบเมื่อล้มทั้งคู่
    id: "kate",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เคท",
    rosterName: "เคท & เอมิลิโกะ", // ชื่อบนการ์ดเลือกตัวละคร (ในเกมแต่ละตัวใช้ name ของตัวเอง)
    duo: "emiliko",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/kate_emiliko/kate.webp",
    cover: "/characters/kate_emiliko/cover.jpg", // ภาพปก: หน้าเลือกตัวละคร + หน้าสรุป (ผู้ใช้สั่ง 2026-10-14) — ในเกมยังใช้ img
    mov: 4,
    range: [1, 1],
    passive: {
      name: "เงาในพายุเขม่า",
      desc: "เฉพาะเคท ในระบำเขม่า: เดิน 6 · ฟื้นแต้มสกิล +1 ทุกเทิร์น · ตีปกติทำให้เป้า “มืดบอด” จนระบำเขม่าหมด (หมากคนอื่นเป็นสีขาว ไม่มีชื่อ ภาพ และลำดับเดิน)",
    },
    passive2: {
      name: "เคท & เอมิลิโกะ",
      desc: "เกิดข้างกัน 2 ตัว (พลังชีวิต 5 เกราะ 4 ต่อตัว) · ตาเดินเดียวกันเดินได้ทั้งคู่ · ตกรอบเมื่อล้มทั้งคู่ · แต้มสกิล 16 เหรียญ กระเป๋า และไพ่ใช้ร่วมกัน · ฟื้นแต้มสกิลเทิร์นละ 2",
    },
    basic: {
      name: "กระจกเงา",
      desc: "ไม่นับเป็นการใช้สกิล · สลับไปคุมอีกตัว (ไม่จำกัดครั้ง · ตัวที่ตีหรือรอแล้วสลับกลับไม่ได้) · อีกตัวล้ม: กลายเป็น “ตื่นขึ้นอีกครั้ง” (6 แต้ม · ร่างอยู่ในระยะ 4) ฟื้นคืนชีพด้วยพลังชีวิต 3 ล้างทุกสถานะเดิม แล้วติดอ่อนแอ 1 เทิร์น · คุม เดิน โจมตีได้ตามปกติในตานี้",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kate_emiliko/mirror.jpg",
      instant: true,
      effect: null, // จัดการใน characters/kate_emiliko.js
    },
    secondary: {
      name: "เขม่าควัน",
      desc: "เลือกใช้: แส้เขม่า (2 แต้ม · ระยะ 3) เอมิลิโกะ = ดึงมาติดตัว แต้มสกิล +1 · ศัตรู = พุ่งเข้าประชิด ห้ามใช้สกิล 1 เทิร์น · ดาบเขม่า (0 แต้ม · ไม่นับเป็นการใช้สกิล) พลังโจมตี +1 ถือเอง (ตีปกติทำให้เป้ามืดบอด 1 เทิร์น) / ส่งให้เอมิลิโกะในระยะ 4 / เรียกคืน · ปีกเขม่า (3 แต้ม) เลือกทิศ บิน 4 ช่องข้ามทุกอย่าง (ลงไม่ได้ = บินต่อ) พาเอมิลิโกะที่ติดตัวไปด้วย · เอมิลิโกะที่ถูกดึง/พาบินยังคุมได้ตามปกติ (เดินไปแล้ว = เดินต่อไม่ได้)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kate_emiliko/whip.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ระบำเขม่า",
      desc: "เลือกจุดกลางในระยะเดิน: “ม่านแดง” พายุเขม่า 8×8 นาน 3 เทิร์น · ศัตรูข้างในเสียหาย 1 ทันทีและทุกเทิร์น (เกราะรับก่อน) · ขังทุกคนไว้ข้างใน (เคทกับเอมิลิโกะออกได้) · คนอื่นเดินเข้ามาแล้วย้อนการเดินไม่ได้ · คนข้างนอกกับข้างในมองไม่เห็นกัน · คูลดาวน์ 5 เทิร์น",
      area: { kind: "tile", range: "mov", square: 8, place: "any", hostile: true },
      cost: 6,
      img: "/characters/kate_emiliko/storm.avif",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เอมิลิโกะ — ตัวที่สองของ "kate" (ระบบคู่ · เลือกเองไม่ได้) ----------
    id: "emiliko",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เอมิลิโกะ",
    hidden: true,
    avatar: 0,
    difficulty: "hard",
    img: "/characters/kate_emiliko/emiliko.webp",
    mov: 3,
    range: [1, 1],
    passive: {
      name: "กำลังใจเต็มเปี่ยม",
      desc: "ตีปกติหรือรอแล้ว เดินต่อได้อีก 2 ช่อง (ทำอย่างอื่นไม่ได้ · พื้นเปียกไถลเกินได้) · ในระบำเขม่า: เดิน 4",
    },
    passive2: {
      name: "เคท & เอมิลิโกะ",
      desc: "เกิดข้างกัน 2 ตัว (พลังชีวิต 5 เกราะ 4 ต่อตัว) · ตาเดินเดียวกันเดินได้ทั้งคู่ · ตกรอบเมื่อล้มทั้งคู่ · แต้มสกิล 16 เหรียญ กระเป๋า และไพ่ใช้ร่วมกัน · ฟื้นแต้มสกิลเทิร์นละ 2",
    },
    basic: {
      name: "กระจกเงา",
      desc: "ไม่นับเป็นการใช้สกิล · สลับไปคุมอีกตัว (ไม่จำกัดครั้ง · ตัวที่ตีหรือรอแล้วสลับกลับไม่ได้) · อีกตัวล้ม: กลายเป็น “ตื่นขึ้นอีกครั้ง” (6 แต้ม · ร่างอยู่ในระยะ 4) ฟื้นคืนชีพด้วยพลังชีวิต 3 ล้างทุกสถานะเดิม แล้วติดอ่อนแอ 1 เทิร์น · คุม เดิน โจมตีได้ตามปกติในตานี้",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kate_emiliko/mirror.jpg",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "เครื่องมือทำความสะอาด",
      desc: "สลับอาวุธ (ไม่นับเป็นการใช้สกิล · ยังเดินได้): ไม้ถูพื้น เดินเข้าพื้นเปียกไถลจนสุดแนว ชนศัตรูเสียหาย 1 (บัฟไม่ได้) ทางที่ไถลผ่านแห้ง · แจกันใส่น้ำ ระยะตี 3 ตีปกติผลักเป้า 3 ช่อง ทางน้ำถึงเป้าและทางที่ถูกผลักเป็นพื้นเปียก (ตีแล้วสลับเป็นไม้ถูพื้นระหว่างเดินต่อได้) · เครื่องดูดฝุ่น (5 ครั้งต่อเกม · หมดแล้วกลับเป็นไม้ถูพื้น) ระยะตี 3 ความเสียหายเท่าระยะ สูงสุด 2 (บัฟไม่ได้) ดูดเป้ามาติดตัว · ดาบเขม่า (ได้จากเคท) พลังโจมตี +1",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kate_emiliko/tools.jpg",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ร่าเริงสุดๆ",
      desc: "เลือกทิศ แนว 4×3 ตามอาวุธที่ถือ (ความเสียหายตายตัว): ไม้ถูพื้น พุ่ง 4 ช่อง (ไม่ต้องมีน้ำ) ผลักทุกคนไปสุดแนว ความเสียหาย 2 (ชนเพิ่ม 1) + ห้ามใช้สกิล 1 เทิร์น พื้นเปียกในแนวแห้ง · แจกัน ความเสียหาย 2 ผลัก 3 ช่อง (ชนเพิ่ม 1) ทางที่ผลักและแนวเป็นพื้นเปียก · เครื่องดูดฝุ่น ความเสียหาย 3 ดูดเข้ามาประชิด (นับ 1 ครั้ง) · ดาบเขม่า ความเสียหาย 4",
      area: { kind: "line", len: 4, width: 3, hostile: true },
      cost: 4,
      img: "/characters/kate_emiliko/cheer.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เฟิร์น — ระดับกลาง — ดู characters/fern.js (GRID_PLAN §7.14 · รื้อใหม่ 2026-10-21) ----------
    //  พลังชีวิต 5 เกราะ 2 (ฮุค maxHp/maxArmor) · Energy = แต้มสกิล เพดาน 10 เริ่มเต็ม · ตีปกติแนวตรง 3 ช่อง (attackLane) · ไม่มีตีสวน
    id: "fern",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เฟิร์น",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/fern/fern.webp",
    mov: 3,
    range: [1, 3],
    passive: {
      name: "ผู้เชี่ยวชาญเวทมนต์พื้นฐาน",
      desc: "ศัตรูโจมตีใส่ = กันดาเมจของการโจมตีนั้นทั้งหมด 1 ครั้ง (ไม่นับว่าถูกโจมตี · คูลดาวน์ 3 เทิร์น) · ตี Zoltraak ครบ 4 ครั้ง → ครั้งที่ 5 ไม่ใช้ Energy · ทะลุเกราะ · รีเซ็ทคูลดาวน์ทุกสกิลและการกัน แล้วนับใหม่",
    },
    passive2: {
      name: "Zoltraak",
      desc: "Energy สูงสุด 10 (เริ่มเกมเต็ม · ฟื้นได้จากซ่อนเร้นมานาเท่านั้น) · ตีปกติ: ลำแสงแนวตรง 3 ช่อง ทะลุสิ่งกีดขวาง ศัตรูทุกคนในแนวเสียหาย 2 · ใช้ 1 Energy ต่อการตี (หมด = ตีไม่ได้)",
    },
    basic: {
      name: "ร่ายต่อเนื่อง",
      desc: "ตีปกติเพิ่ม 1 ครั้งในตาเดินนี้ (ตีครั้งแรกไม่จบตา) (ไม่นับโควตาสกิล · คูลดาวน์ 1 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/fern/fern_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/fern.js
    },
    secondary: {
      name: "เพิ่มระยะ",
      desc: "ตีปกติครั้งถัดไป 1 ครั้งเป็นลำแสงแนวตรง 6 ช่อง (ค้างจนกว่าจะตี) (ไม่นับโควตาสกิล · คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/fern/fern_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ซ่อนเร้นมานา",
      desc: "ล่องหน (ศัตรูในระยะ 2 มองเห็น · เดิน/จั่วได้) · Energy +4 แล้ว +2 ทุกต้นเทิร์น · ฟื้นพลังชีวิต 1 ทุก 2 เทิร์น · กดอีกครั้ง/ตี/ใช้สกิลอื่น = ออก · ถูกศัตรูโจมตี = ออก + สตั้นเทิร์นหน้า (ไม่นับโควตาสกิล · เริ่มเกมคูลดาวน์ 4 เทิร์น · คูลดาวน์ 4 เทิร์นหลังออก)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/fern/fern_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- องค์หญิงดอกไม้ เซลิน — พิเศษ — ดู characters/celine.js (GRID_PLAN §7.15) ----------
    //  พลังชีวิต 7 / เกราะ 3 (maxHp/maxArmor ในโมดูล) · พลังโจมตี 1 · ระยะตีตามอาวุธ (ดาบ [1,1] · เวท [1,3] — ฮุค range)
    id: "celine",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "องค์หญิงดอกไม้ เซลิน",
    avatar: 0,
    difficulty: "special",
    img: "/characters/celine/celine.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "เวลาน้ำชา",
      desc: "ซ่อนตัวในพุ่มไม่ได้ · ยืนในพุ่ม: คริ +20% · ต้นเทิร์นยืนในพุ่มติดกัน 2 เทิร์น = ฟื้นพลังชีวิต 1 (ไม่ติดคริ) · การรักษาและการโจมตีของความอ่อนโยน/ความแข็งกร้าวติดคริได้ (ยกเว้นกำแพง พุ่ม และการเคลื่อนย้าย)",
    },
    passive2: {
      name: "สวนดอกไม้",
      desc: "ทุกช่องที่เดินผ่านหรือถูกผลัก/กระเด็น/ดึงผ่าน (รวมช่องออกตัวและช่องปลาย) เกิดพุ่มดอกไม้ที่ซ่อนตัวได้ทันที อยู่ 5 เทิร์น (หลบหลีก +20% · เดิน 1 ก้าว) · เหยียบพุ่มเดิมไม่นับเวลาใหม่ · พุ่มและกำแพงวางทับช่องเดิม ผลของช่องเดิมหาย",
    },
    basic: {
      name: "ความอ่อนโยน",
      desc: "เลือก 1 คฑา: เยียวยา · กีดกัน · เคลื่อนย้าย · รังสรรค์ · รวมกันกดได้ 3 ครั้งต่อเทิร์น (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้)",
      area: { kind: "self" },
      cost: 0, // ราคาจริงตามคฑาที่เลือก (ตัวเลือกบอกเอง)
      img: "/characters/celine/celine_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/celine.js (ราคา/พื้นที่ตามคฑาที่เลือก — skillCost/skillArea)
    },
    secondary: {
      name: "ความแข็งกร้าว",
      desc: "เลือกอาวุธที่ถือ: ดาบเล็ก · ดาบมังกรแดง · ดาบใหญ่ (ประชิด · ตีแล้วกลับเป็นดาบเล็ก คูลดาวน์ 5 เทิร์น) · เวทย์ไฟ · เวทย์ลม · เวทย์ไฟฟ้า (ระยะ 3) · เปลี่ยนได้ไม่จำกัด (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/celine/celine_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "สวนดอกไม้ของฉัน",
      desc: "บัฟราชาดอกไม้ 5 เทิร์น: เดินตามช่องดอกไม้ได้ไม่เสียก้าว · อัตราคริ +50% · คริของการโจมตีและการรักษา ×3 · ต้นเทิร์นแต้มสกิล +1 · ใช้แล้วยังเดินได้ (คูลดาวน์ 3 เทิร์นหลังบัฟหมด)",
      area: { kind: "self" },
      cost: 6,
      img: "/characters/celine/celine_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ผู้นำแห่งตระกูลเรียวกิ (Kara no Kyoukai — ร่าง Mirai Fukuin) — มหันตภัย · unique — ดู characters/ryougi.js (GRID_PLAN §7.17) ----------
    //  ค่าฐาน 7/3/1 · ตีปกติฟันแนวตรง 2 ช่อง · ช่องพัง (terrain "chasm") · ตัดผลสกิล (server/sever.js)
    id: "ryougi",
    gender: "f", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ผู้นำแห่งตระกูลเรียวกิ",
    avatar: 0,
    difficulty: "calamity",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม (ผู้ใช้สั่ง 2026-10-22)
    img: "/characters/ryougi/ryougi.webp",
    mov: 4,
    range: [1, 2], // เล็งได้ห่าง 1–2 ช่อง · ฟันแนว 2 ช่องหน้าตัว ใครอยู่ในนั้นโดนหมด (ผู้ใช้ 2026-10-23)
    passive: {
      name: "mystical eye of death perception",
      desc: "ตีปกติฟันแนวตรง 2 ช่อง โดนศัตรูทุกคนในแนว · ตีปกติและสกิลโจมตีมีโอกาสสังหารทันที 5% · หลังปล่อยท่าไม้ตาย 3 เทิร์น (นับเทิร์นนี้): พลังโจมตี +1 และต้านสถานะผิดปกติ",
    },
    basic: {
      name: "หยินหยาง",
      desc: "เลือก 1 ใน 2 (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · เทิร์นเดียวกดได้ทั้ง 2 อย่าง): เนตรมณะ — ตีปกติและท่าไม้ตายสังหารทันทีเพิ่ม 20% 1 เทิร์น (คูลดาวน์ 10 เทิร์น · ตีปกติโดน −1 · ท่าไม้ตายโดน −2 ต่อคน) · เยียวยา — ต้นเทิร์นฟื้นพลังชีวิต 1 รวม 3 เทิร์น (คูลดาวน์ 5 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/ryougi/ryougi_skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/ryougi.js (ปุ่ม 2 ตัวเลือก — skillPub choices)
    },
    secondary: {
      name: "รากฐานจิต",
      desc: "ได้ “รากฐานจิต” 3 เทิร์น ใช้ได้ 1 ครั้ง: การโจมตีครั้งถัดไป (ตีปกติ/ท่าไม้ตาย) ศัตรูทุกคนที่โดนถูกลบบัฟล่าสุด 1 อย่าง และถูกปิดผลสกิลที่ทำงานอยู่อันล่าสุด 1 อย่าง (ร่างแปลงกลับร่างเดิม · ท่าที่รอทำงานถูกตัดจบ) · ถูกหลบ = ยังอยู่ · กดซ้ำไม่ได้ระหว่างที่ยังอยู่ · ใช้แล้วยังเดินได้",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/ryougi/ryougi_skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ดับสิ้นซะ",
      desc: "เลือกทิศ: พุ่งแนว 8×1 ไปลงช่องท้ายสุด ทุกอย่างในแนวพังรวมร้านค้า · ช่องที่พุ่งผ่านกลายเป็นช่องพัง เดิน/ยืนไม่ได้จนเปลี่ยนภูมิภาค · ศัตรูในแนวเสียหาย 3 (เกราะรับก่อน) และถูกขโมยแต้มสกิล 2 · แต้มไม่พอ ส่วนที่ขาดเป็นความเสียหายเพิ่ม · ทุกคนในแนวถูกผลักออกข้าง · ใช้แล้วเดินต่อไม่ได้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "line", len: 8, width: 1, hostile: true },
      cost: 6,
      img: "/characters/ryougi/ryougi_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เอมิยะ ชิโร่ (Fate/stay night [UBW]) — ยาก — ดู characters/emiya_shirou.js (GRID_PLAN §7.18) ----------
    //  พลังชีวิต 7 / เกราะ 3 (maxHp/maxArmor ในโมดูล) · พลังโจมตี 1 · แต้มสกิล 0/8 (ความจุเพิ่มได้ถึง 28 · สนาม Eos ไม่จำกัด — ฮุค maxSkill)
    //  ระยะ/ระยะเดิน/ท่าตีเปลี่ยนตามอาวุธที่ Trace On (ฮุค range / mov / attackLane / strikeRect / strikeRepeat)
    id: "emiya_shirou",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เอมิยะ ชิโร่",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/emiya_shirou/emiya.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Avalon Magecraft",
      desc: "ได้รับความเสียหาย: เยียวยา 1 นาน 2 เทิร์น (คูลดาวน์ 3 เทิร์น) · ใช้สกิลแต่ละครั้ง ความจุแต้มสกิล +2 (เพิ่มได้ไม่เกิน 20 · สนาม Eos ไม่จำกัด) · ไอเทมฟื้นแต้มสกิลได้ · ตีปกติขณะถืออาวุธ แต้มสกิล +1",
    },
    basic: {
      name: "Trace On",
      desc: "เลือกอาวุธ 1 ใน 5: Kanshou & Bakuya (1) · Hrunting & Caladbolg II (2) · Rule Breaker (3) · Nine Lives Blade Works (4) · Excalibur (5 · เฉพาะตอน Unlimited Blade Works · 1 ครั้งต่อเกม) · อาวุธอยู่ 5 เทิร์น ตีปกติ+สกิลรองรวม 3 ครั้งหาย (Excalibur อยู่ 2 เทิร์น ไม่นับครั้ง) · กดใหม่ = เปลี่ยนอาวุธ (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 0, // ราคาจริงตามอาวุธที่เลือก (ตัวเลือกบอกเอง — skillCost)
      img: "/characters/emiya_shirou/emiya_trace.webp",
      instant: true,
      effect: null, // จัดการใน characters/emiya_shirou.js (ปุ่ม 5 ตัวเลือก — skillPub choices)
    },
    secondary: {
      name: "Weapon Skill",
      desc: "สกิลของอาวุธที่ถืออยู่ (ไม่มีอาวุธ = ใช้ไม่ได้): Throwing Blade · Caladbolg II · Rho Aias · Ground Smash · Ex calibruuuu! (คูลดาวน์ร่วม 4 เทิร์น)",
      area: { kind: "self" }, // พื้นที่จริงตามอาวุธ (skillArea)
      cost: 0,
      img: "/characters/emiya_shirou/emiya_ws.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Unlimited Blade Works",
      desc: "ดึงทุกคนเข้าโลก Unlimited Blade Works 6 เทิร์น: ต้นเทิร์นแต้มสกิล +1 · คูลดาวน์สกิลรองลดเพิ่ม 1 ทุกเทิร์น · Trace On ไม่มีคูลดาวน์ · ระยะเดิน +1 (คูลดาวน์ 6 เทิร์นหลังจบ)",
      area: { kind: "field" },
      cost: 12,
      img: "/characters/emiya_shirou/emiya_ubw.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เคนซากิ คาซุมะ (Kamen Rider Blade) — ยาก — ดู characters/kensaki_kazuma.js (GRID_PLAN §7.19) ----------
    //  พลังชีวิต 7 / เกราะ 3 (maxHp/maxArmor ในโมดูล) · พลังโจมตี 1 · ร่างมนุษย์/ร่าง Blade · กองการ์ด Blay Rouzer → Rouze
    //  ระยะ/ระยะเดิน/ท่าตีเปลี่ยนตามผลการ์ดที่ Rouze ไว้ (ฮุค range / mov / strikeRect / attackLane / fixedStrikeDamage)
    id: "kensaki_kazuma",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เคนซากิ คาซุมะ",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/kensaki_kazuma/kazuma.webp",
    mov: 4,
    range: [1, 2], // ตีปกติไม่ใช้การ์ด (ผู้ใช้ปรับ 2026-10-25)
    passive: {
      name: "ช่างหัวมันสิ",
      desc: "ตีปกติระยะ 1–2 · ร่าง Blade ตีปกติ แต้มสกิล +1 · ตีปกติที่ไม่มีผลการ์ดจาก Rouze ค้างอยู่ อัตราคริติคอล 50%",
    },
    basic: {
      name: "แปลงร่าง",
      desc: "สลับร่าง: ร่าง Blade — จบเทิร์นแต้มสกิล +2 · ร่างมนุษย์ (เริ่มต้น) — อยู่ครบ 2 เทิร์นติดกัน ฟื้นพลังชีวิต 2 (1 ครั้งต่อเทิร์น · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้) · เลือกการ์ดครบ 9 ใบ: Evolution เข้าร่าง King Form 5 เทิร์น 1 ครั้งต่อเกม (พลังโจมตี 2 · เกราะ +3 · เดิน 3) ครบแล้วคืนร่างมนุษย์ ฟื้นพลังชีวิต 2 สตั้นตัวเอง 1 เทิร์น",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kensaki_kazuma/kazuma_belt_off.webp",
      instant: true,
      effect: null, // จัดการใน characters/kensaki_kazuma.js
    },
    secondary: {
      name: "Blay Rouzer",
      desc: "เฉพาะร่าง Blade: เลือกการ์ด 1 ใน 9 ใส่กอง (ใบละ 2 แต้ม · 3 ใบต่อเทิร์น · กองมีได้ไม่เกิน 3 ชนิด · ใบซ้ำซ้อนผล · TACKLE กับ MAGNET อยู่กองเดียวกันไม่ได้) · กองค้างข้ามเทิร์นจนกว่าจะ Rouze (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้) · ร่าง King: การ์ด 16 ใบ ใบละ 1 แต้ม 5 ใบต่อเทิร์น ไม่จำกัดชนิด",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/kensaki_kazuma/cards/kazuma_card_thunder.webp",
      instant: true,
      effect: null, // ปุ่ม 9 ตัวเลือก (skillPub choices)
    },
    ultimate: {
      name: "Rouze",
      desc: "ใช้การ์ดทั้งกอง: ครบสูตร = Lightning Blast (KICK + THUNDER) · Lightning Slash (SLASH + THUNDER) · Lightning Sonic (KICK + THUNDER + MACH) · การ์ดที่เกินสูตรเสริมท่าเท่าผลปกติ (ดาเมจท่า 2 ใบไม่เกิน 4 · ท่า 3 ใบไม่เกิน 5) · ไม่ครบสูตร = การ์ดเสริมตีปกติครั้งถัดไปในตาเดินนี้ (ใช้แล้วยังเดินได้) · ร่าง King: Straight Flush · Four Card · Royal Straight Flush",
      area: { kind: "self" }, // Lightning Sonic = แนว 4×1 (skillArea)
      cost: 0,
      img: "/characters/kensaki_kazuma/kazuma_belt_on.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- อินุอิ ทาคุมิ (Kamen Rider Faiz) — ปานกลาง — ดู characters/inui_takumi.js (GRID_PLAN §7.27) ----------
    //  พลังชีวิต 7 / เกราะ 3 · พลังโจมตี 1 · ช่อง basic เปลี่ยนจากกระเป๋าเป็น Faiz Phone (FaizPhone.jsx) · รอง/ท่าไม้ตายซ่อนจนกว่าจะเปิด/สวม axel_watch
    id: "inui_takumi",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "อินุอิ ทาคุมิ",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/inui_takumi/inui.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "ฉันก็เป็นมนุษย์",
      desc: "ตีโดนโดยไม่ได้สวม Faiz_nuckle / Faiz_pointer / axel_watch แต้มสกิล +1 · ไม่ได้แปลงร่างครบ 2 เทิร์นติดกัน ฟื้นพลังชีวิต 2",
    },
    basic: {
      name: "Faiz Phone",
      desc: "555 ENTER แปลงร่าง · 103 ENTER ตีระยะ 3 ใช้กระสุน 1 นัด · 106 ENTER ตีระยะ 3 คริติคอล 50% ใช้กระสุน 2 นัด · 279 ENTER เติมกระสุน 4 นัด (2 แต้ม) · วางสาย คืนร่าง · แปลงร่างและสวม Faiz_nuckle / Faiz_pointer: ENTER เข้า Exceed Charge (4 แต้ม) ระยะเดิน +2 ตีประชิดครั้งถัดไปในตานี้ ความเสียหาย 4 พร้อมผลของอุปกรณ์ · ระหว่าง Start Up ใช้ได้หลายครั้ง ครั้งละ 4 แต้ม (ไม่นับโควตาสกิล)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/inui_takumi/faiz_phone.webp",
      instant: true,
      effect: null, // รหัสจาก FaizPhone.jsx (useSkill form) · ก่อนเปิดกระเป๋า skillPub เป็นกระเป๋า SmartBrain
    },
    secondary: {
      name: "กระเป๋า SmartBrain",
      desc: "ต้องแปลงร่าง · สวม 1 ชิ้น เลือกซ้ำ = ถอด (ฟรี · ไม่นับโควตาสกิล)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/inui_takumi/smartbrain_case.webp",
      instant: true,
      effect: null, // ปุ่ม 3 ตัวเลือก (skillPub choices)
    },
    ultimate: {
      name: "Start Up",
      desc: "10 วินาที: ตีได้ 3 ครั้ง ระยะเดิน 7 ช่อง เติมใหม่ทุกครั้งที่ตี · สลับ Faiz_nuckle / Faiz_pointer ได้โดยไม่เสียเวลาคลิป ตีปกติความเสียหาย 1 พร้อมลุกไหม้ 1 / ถูกตรึง 1 เทิร์น · จบแล้วกลับร่าง Faiz คูลดาวน์ 3 เทิร์น",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/inui_takumi/start_up.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ทราฟาก้า ลอว์ (One Piece) — พิเศษ · unique — ดู characters/trafalgar_law.js (GRID_PLAN §7.20) ----------
    //  พลังชีวิต 7 / เกราะ 3 (maxHp/maxArmor ในโมดูล) · พลังโจมตี 0 เสมอ (fixedStrikeDamage)
    //  ระยะตีปกติ = ทั้ง Room เฉพาะตอนยืนใน Room (ฮุค range / strikeAllows / strikeZone) · นอก Room ตีไม่ได้
    id: "trafalgar_law",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ทราฟาก้า ลอว์",
    avatar: 0,
    difficulty: "special",
    unique: true, // ผู้ใช้สั่ง 2026-10-26
    img: "/characters/trafalgar_law/law.webp",
    mov: 4,
    range: [1, 0], // นอก Room ตีไม่ได้ (ในโมดูลเปลี่ยนตาม Room)
    passive: {
      name: "ศัลแพทย์แห่งความตาย",
      desc: "พลังโจมตี 0 · ตีปกติได้เฉพาะตอนยืนใน Room ระยะทั้ง Room 3 ครั้งต่อเทิร์น ตีแล้วไม่จบตา · ตีโดน = มาร์กจนจบตาเดิน · ตัดพื้นเป็นวัตถุลอย (นับเป็นการตี · สูงสุด 4 ก้อน) · ยืนใน Room ตอนจบเทิร์น แต้มสกิล +1 · ผู้เล่นที่ตายใน Room เหลือศพ · Counter Shock: ฟื้นศพที่ประชิดด้วยพลังชีวิต 1 (0 แต้ม · 3 ครั้งต่อเกม)",
    },
    basic: {
      name: "Room",
      desc: "เลือก 5×5 หรือ 9×9: กางรอบตัว อยู่กับที่จนกว่าจะกดปิด · ปิดแล้วคูลดาวน์ 5×5 = 1 เทิร์น · 9×9 = 3 เทิร์น · เปลี่ยนภูมิภาค = ปิดและเปิดใหม่ได้ทันที (ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/trafalgar_law/law_room.webp",
      instant: true,
      effect: null, // ปุ่ม 2 ตัวเลือก (skillPub choices) · เปิดอยู่ = ปิด Room
    },
    secondary: {
      name: "ศัลแพทย์",
      desc: "ต้องยืนใน Room · 2 ครั้งต่อเทิร์น (ไม่นับโควตาสกิล): Shambles (2) สลับที่ 2 อย่าง · Takt (1) หนามหิน ความเสียหาย 1 + ผลัก · โยนสิ่งของ (2) วัตถุลอยทั้งหมด ความเสียหาย 1 ต่อก้อน (คูลดาวน์ 3 เทิร์น) · Shamble (3) สลับพลังชีวิตและเกราะ 2 คน (2 ครั้งต่อเกม)",
      area: { kind: "self" }, // พื้นที่จริงตามตัวเลือก (skillArea)
      cost: 2,
      img: "/characters/trafalgar_law/law_surgeon.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Gamma Knife · Mess",
      desc: "ต้องยืนใน Room · เลือก 1 ใน 2 (4 แต้ม · คูลดาวน์แยกอันละ 3 เทิร์น · ใช้แล้วยังเดินได้): ตีปกติครั้งถัดไปในตาเดินนี้ต้องประชิด · Gamma Knife = ลุกไหม้ เลือดไหล พิษร้าย อย่างละ 1 เทิร์น สุ่ม 1 อย่างเป็น 2 · Mess = ดึงหัวใจเข้ากระเป๋า ใช้หัวใจ = ความเสียหาย 2 ไม่ว่าอยู่ไกลแค่ไหน 3 ครั้ง",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/trafalgar_law/law_ult.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ยูกิ มาโคโตะ (Persona 3) — เอาฮา — ดู characters/yuki_makoto.js (GRID_PLAN §7.21) ----------
    //  พลังชีวิต 3 / เกราะ 2 (maxHp/maxArmor ในโมดูล) · พลังโจมตี 1 · มีแค่ท่าไม้ตาย
    id: "yuki_makoto",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ยูกิ มาโคโตะ",
    avatar: 0,
    difficulty: "fun",
    img: "/characters/yuki_makoto/yuki_makoto.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "มิตรภาพ",
      desc: "ไม่สามารถถูกสังหารได้ · ไม่สามารถตายได้ · ตายลงฟื้นคืนชีพทันทีด้วยพลังชีวิตเต็ม เกราะเต็ม",
    },
    basic: null,
    secondary: null,
    ultimate: {
      name: "เกิดใหม่เป็นประตู",
      desc: "ตั้งท่าระเบิดตัวเอง 3 เทิร์น (นับเทิร์นนี้) ระหว่างนั้นยืนนิ่ง ข้ามตาเดิน · ครบเวลา: ระเบิดทั้งแผนที่ ทุกคนตายทันที ฟื้นไม่ได้ แล้วจบเกม ยูกิ มาโคโตะเป็นผู้ชนะ (ใช้แล้วจบตาเดิน)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/yuki_makoto/yuki_skill3.webp",
      instant: true,
      effect: null, // จัดการใน characters/yuki_makoto.js
    },
  },
  {
    // ---------- เอมิยะ คริซุงุ (Fate/Zero) — กลาง — ดู characters/emiya_kiritsugu.js (GRID_PLAN §7.31) ----------
    //  ไม่ระบุค่าพลัง → HP 7 / เกราะ 3 / โจมตี 1 · ความจุพลังชีวิตลดลงจาก Time Alter (ฮุค maxHp)
    //  ปุ่มทุกช่องเปลี่ยนตามตัวเลือก/สถานะ (skillPub choices · skillArea · skillCost) · Time Alter = ระบบ Clock Up (server/clockUp.js)
    id: "emiya_kiritsugu",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เอมิยะ คริซุงุ",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/emiya_kiritsugu/kiritsugu.webp",
    mov: 4,
    range: [1, 3], // ปืนกล Calico M950 (ผู้ใช้สั่ง 2026-11-11)
    passive: {
      name: "เวทย์ตะกั่ว",
      desc: "ตีปกติด้วยปืนกล Calico M950 ระยะ 1–3 · ตีปกตินอก Time Alter อัตราคริติคอล 50% · สนาม Eos: ติดคริติคอลได้ใน Time Alter ด้วย",
    },
    passive2: {
      name: "อดีนาลีน",
      desc: "ความเสียหายจากศัตรูที่ได้รับ ไม่ลงทันที — ลงในอีก 2 เทิร์นข้างหน้า (ต้นเทิร์น · เกราะรับก่อนตามปกติ) · ความเสียหายของแต่ละเทิร์นลงแยกกันคนละเทิร์น",
    },
    passive3: {
      name: "การเอาตัวรอดขั้นสุดยอด",
      desc: "ความเสียหายที่จะลงครั้งถัดไปถึงตาย: 50% ไม่ได้รับความเสียหายนั้น แล้วเปิด Double Accel ให้ฟรีในตาเดินถัดไป (1 ครั้งต่อเกม)",
    },
    basic: {
      name: "คลังแสง",
      desc: "ใช้ได้ 2 ครั้งต่อเทิร์น ไม่นับโควตาสกิล (สนาม Eos ไม่จำกัด) · เลือก 1 ใน 3: ระเบิดควัน (โยนรอบตัว 8 ช่อง → แตกเป็นม่านควันทันที 5 ช่องรูป + อยู่ 2 เทิร์น ซ่อนตัวได้ · ใช้แล้วยังเดินได้) · กับดักระเบิด (โยนรอบตัว 8 ช่อง ช่องที่ไม่มีศัตรู · ศัตรูเหยียบ = ระเบิด 3×3 ศัตรูทุกตัวในวงเสียหาย 3 · หลบได้ · วางได้ 3 อัน วางเพิ่ม = อันเก่าสุดหาย · สนาม Eos ไม่จำกัด) · ผ่าพันแผล (ฟื้นเกราะ 2)",
      area: { kind: "self" }, // พื้นที่จริงตามตัวเลือก (skillArea)
      cost: 2,
      img: "/characters/emiya_kiritsugu/kiri_arsenal.webp",
      instant: true,
      effect: null, // ปุ่ม 3 ตัวเลือก (skillPub choices)
    },
    secondary: {
      name: "Time Alter",
      desc: "เลือก 1 ใน 2 · กดแทรกตาคนอื่น/เข้าร่วม Clock Up ได้: Double Accel (ความจุพลังชีวิต −1 · ตี/ใช้สกิลได้ 2 ครั้ง) · Square Accel (ความจุพลังชีวิต −2 · ตี/ใช้สกิลได้ 4 ครั้ง) · เดิน 7 เติมใหม่ทุกครั้งที่ตี (ความจุพลังชีวิตต่ำสุด 1 — ลดไม่ได้แล้วยังใช้ได้ · คูลดาวน์ 1 เทิร์น) · สนาม Eos: พลังโจมตี +2 ระหว่างใช้",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/emiya_kiritsugu/kiri_alter.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Thompson Contender",
      desc: "ยิงแนว 6×1 โดนศัตรูคนแรก: ความเสียหายตามพลังโจมตี (หลบได้) + ห้ามใช้สกิล 3 เทิร์น + ผนึกพลังงาน 3 เทิร์น + ผุพัง 3 เทิร์น · ยิงไม่ใช้แต้ม · ยิงแล้วต้องเติมกระสุน (4 แต้ม) · 3 นัดต่อเกม · สนาม Eos: โดนทุกตัวในแนว + 50% สังหาร · ไม่สังหาร = พลังโจมตีครั้งนั้น +5 แล้วคริติคอล 50% ×2 (บอสไม่โดนสังหาร)",
      area: { kind: "line", len: 6, width: 1, hostile: true },
      cost: 0,
      img: "/characters/emiya_kiritsugu/kiri_thompson.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เฟรดดี้ ฟาซแบร์ (Five Nights at Freddy's) — เอาฮา — ดู characters/freddy_fazbear.js ----------
    //  ไม่มีสกิล · ค่าพลังไม่ระบุ → HP 7 / เกราะ 3 · พลังโจมตีตามช่วงเวลา (attackBaseOverride) · ระยะเดินตามช่วงเวลา (ฮุค mov)
    id: "freddy_fazbear",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "เฟรดดี้ ฟาซแบร์",
    avatar: 0,
    difficulty: "fun",
    img: "/characters/freddy_fazbear/freddy.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "ปี 1987",
      desc: "กลางวัน: ล่องหนตลอด · ไม่มีใครทำอะไรได้ · ระยะเดิน 4 · พลังโจมตี 4 · เข้าใกล้ศัตรู 3 ช่อง = มีเสียงเพลงให้คนใกล้ๆ ได้ยิน · ตีปกติ (ประชิด): เป้าหลบได้ = วาปออก · ไม่พ้น = มินิเกมประตู 10 วิ เป้าเลือกปิดประตู เฟรดดี้เข้าประตูสุ่ม — ปิดผิด = โดนตี แล้วเฟรดดี้วาปไปที่ใหม่ ~5 ช่อง · ปิดถูก = เฟรดดี้เสียหาย 3 แล้ววาปไปที่ใหม่ ~5 ช่อง · กลางคืน: เผยตัว · ระยะเดิน 9 · พลังโจมตี 3 · ตีปกติแล้วเดินต่อได้อีก 3 ช่อง · สังหารผู้เล่น: ฟื้นพลังชีวิต 2",
    },
    passive2: {
      name: "ร้านพิซซ่ายามค่ำคืน",
      desc: "สนาม Eos / Moon Cell: เป็นร่างกลางคืนตลอด · พลังโจมตี 6 · คริติคอล 50%",
    },
    basic: null,
    secondary: null,
    ultimate: null,
  },
  {
    // ---------- รถบรรทุกเก่า → รถบรรทุก ⇄ ออพติมัส ไพร์ม (Transformers ภาค 4–5) — ปานกลาง — ดู characters/old_truck.js ----------
    //  ไม่ระบุค่าพลัง → HP 7 / เกราะ 3 / โจมตี 1 · ระยะเดินตามร่าง 6 / 5 / 4 (ฮุค mov) · ปุ่มตามร่าง (skillHidden / skillPub)
    id: "old_truck",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "รถบรรทุกเก่า",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/old_truck/old_truck.webp",
    mov: 6,
    range: [1, 1],
    passive: {
      name: "ไพร์ม",
      desc: "ร่างรถบรรทุก/ออพติมัส ไพร์ม: ตีปกติ สวนกลับ และท่าไม้ตายที่โดน มีโอกาส 30% ฟื้นพลังชีวิต 1–2 · ใช้สกิลรอง ท่าไม้ตาย หรือไอเทม: ตีปกติคริติคอล +25% จนจบเทิร์น",
    },
    basic: {
      name: "ร่างที่แท้จริง",
      desc: "ลอกคราบเป็น “รถบรรทุก” ระยะเดิน 5 · ฟื้นพลังชีวิต 2 และเกราะ 1 (ครั้งเดียว · ไม่นับโควตาสกิล · ยังไม่เดิน = ยังเดินได้) · ปุ่มนี้กลายเป็น “เปลี่ยนร่าง”: สลับรถบรรทุก ⇄ ออพติมัส ไพร์ม (ระยะเดิน 4 · พลังโจมตี +1) 1 ครั้งต่อเทิร์น · จบเทิร์นในร่างรถบรรทุกครบ 3 เทิร์น ฟื้นพลังชีวิต 2",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/old_truck/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/old_truck.js
    },
    secondary: {
      name: "ผู้พิทักษ์",
      desc: "เฉพาะออพติมัส ไพร์ม: ตั้งท่าจนถึงตาเดินถัดไป · ถูกตีปกติ (ระยะเท่าไรก็ได้) = ฟันสวน ความเสียหาย 2 + เลือดไหล 2 เทิร์น (เกราะรับก่อน · หลบได้ · 1 ครั้ง) · สวนแล้วคูลดาวน์ 3 เทิร์น · ไม่ได้สวน = ไม่ติดคูลดาวน์",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/old_truck/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ข้าคือ...ออพติมัส ไพร์ม",
      desc: "เฉพาะออพติมัส ไพร์ม: เลือกทิศ ฟันคลื่นครึ่งวงรัศมี 2 ใส่ศัตรูทุกคนในวง ความเสียหาย 4 · ศัตรูคนที่ 2 ขึ้นไป +1 ต่อคน (สูงสุด 6 · ทุกคนเท่ากัน · เกราะรับก่อน · หลบได้)",
      area: { kind: "line", arc: 2, len: 2, width: 5, hostile: true },
      cost: 6,
      img: "/characters/old_truck/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โจรุโน่ โจวาน่า (JoJo ภาค 5 — Gold Experience) — ปานกลาง — ดู characters/giorno_giovanna.js ----------
    //  ไม่ระบุค่าพลัง → HP 7 / เกราะ 3 / โจมตี 1 · ระยะเดิน 4 · ประชิด · ปุ่มพื้นฐาน/รอง = หลายตัวเลือก (skillPub choices)
    id: "giorno_giovanna",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "โจรุโน่ โจวาน่า",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/giorno_giovanna/giorno.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Gold Experience",
      desc: "ตีปกติที่ไม่ได้เสริมด้วยสกิล มีโอกาสคริติคอล 50% · ตีปกติใส่เพื่อนร่วมทีมได้ = ฟื้นพลังชีวิต 1 แทนความเสียหาย · เริ่มเกมมีธนู Requiem ในกระเป๋า: ใช้แล้วจบตา ตาถัดไป 50% แปลงร่าง Gold Experience Requiem 3 เทิร์น / 50% ตายทันที",
    },
    passive2: {
      name: "เศษเดนมนุษย์อย่างแกน่ะ…",
      desc: "พลังชีวิตเหลือ 3 หรือต่ำกว่า: ตีปกติที่ไม่ได้เสริมด้วยสกิล มีโอกาส 50% สร้างความเสียหาย 5 (เกราะรับก่อน · ไม่คริ) · 1 ครั้งต่อเกม",
    },
    basic: {
      name: "ชีวิตทดแทน",
      desc: "สละไอเทมในกระเป๋า 1 ชิ้น (ยกเว้นช่องที่ 6) ฟื้นพลังชีวิต 1 · 2 ครั้งต่อเทิร์น (ไม่นับโควตาสกิล)",
      area: { kind: "self" },
      cost: 1,
      img: "/characters/giorno_giovanna/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/giorno_giovanna.js
    },
    secondary: {
      name: "จงกำเนิดชีวิตใหม่",
      desc: "เลือก 1 แบบ (คูลดาวน์แยกกัน 2 เทิร์น) · ต้นตอแห่งชีวิต (3): ถึงตาเดินถัดไป ศัตรูโจมตีโดน 1 ครั้ง = ไม่เสียหาย สะท้อนความเสียหายและดีบัฟกลับใส่ผู้โจมตี · จงกำเนิดใหม่ (2): 1 คนในระยะเดิน ตัวเอง/เพื่อน ลอยบนต้นไม้ หลบได้แน่นอน 1 ครั้ง เดินไม่ได้ ถึงตาเดินถัดไป · ศัตรู ถูกตรึง 1 เทิร์น",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/giorno_giovanna/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Muda!!!!!!!",
      desc: "ตีปกติครั้งถัดไป: ศัตรู ฟื้นพลังชีวิต 3 ล้างดีบัฟ 1 ติดเปราะบาง +1 2 เทิร์น และสตั้น 1 เทิร์น แล้วจึงรับความเสียหาย · เพื่อน ฟื้นพลังชีวิต 3 ล้างดีบัฟ 1",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/giorno_giovanna/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โรลันด์ (Black Silence) — ยาก — ดู characters/roland.js (GRID_PLAN §7.25) ----------
    //  พลังชีวิต 6 / เกราะ 4 / แต้มสกิล 5 · สนาม Eos 8 (maxHp/maxArmor/maxSkill ในโมดูล) · พลังโจมตี 0 (attackBaseOverride)
    id: "roland",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "โรลันด์",
    avatar: 0,
    difficulty: "hard",
    unique: true,
    img: "/characters/roland/roland.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Black Silence",
      desc: "พลังชีวิต 6 · เกราะ 4 · แต้มสกิลสูงสุด 5 (สนาม Eos 8) · พลังโจมตี 0 · ไอเทมเติมแต้มสกิลไม่ได้ · เริ่มเกมได้การ์ดอาวุธ 3 ใบ · ต้นเทิร์นจั่ว 1 ใบ · จั่วไม่ซ้ำแบบในมือ · สร้างความเสียหายครบ 4 ครั้ง Emotion +1 แต้มสกิล +1 และพลังชีวิต +1 · ใช้การ์ดแบบที่ยังไม่เคยใช้ Furioso charge +1 (ครบ 9 แบบ · ใช้ท่าไม้ตายแล้วนับใหม่)",
    },
    basic: {
      name: "BS Page",
      desc: "เลือกการ์ดอาวุธในมือ · เก็บได้มากสุด 6 ใบ · การ์ดไม่หมดอายุ · 2 ครั้งต่อเทิร์น (สนาม Eos 5 ครั้ง · ไม่นับโควตาสกิล) · ไม่มีคูลดาวน์ · ดาเมจ = ค่าบนการ์ด + พลังโจมตี · ใช้ได้แม้ติดห้ามสกิล",
      area: { kind: "self" }, // พื้นที่จริงตามการ์ด (skillArea)
      cost: 0,
      img: "/characters/roland/bs_page.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "Emotion skill",
      desc: "เลือกบัฟ 3 เทิร์น · ใช้แต้มสกิลและ Emotion · คูลดาวน์รวม 5 เทิร์น",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/roland/ego_page.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Furioso",
      desc: "ต้องมี Furioso charge 9 · คูลดาวน์ 4 เทิร์น · เลือกทิศ แนว 4×1 พุ่งหาศัตรูคนแรก · ดาเมจ 4 · เลือดไหล 2 · เปราะบาง 1 นาน 2 เทิร์น",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 3,
      img: "/characters/roland/furioso.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- มหาเทพอรชุน — พิเศษ — ดู characters/arjuna.js ----------
    //  ไม่ระบุค่าพลัง → HP 7 / เกราะ 3 / โจมตี 1 · ระยะเดิน 4 · ตีปกติระยะ 1–2 โดน 1 คน
    id: "arjuna",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "มหาเทพอรชุน",
    avatar: 0,
    difficulty: "special",
    img: "/characters/arjuna/arjuna.webp",
    mov: 4,
    range: [1, 2],
    passive: {
      name: "ความสมบูรณ์แบบ",
      desc: "ตีปกติสร้างความเสียหายไม่เกิน 4 · ท่าไม้ตายไม่เกิน 6 · ตีปกติโดนศัตรูที่มีดีบัฟ ได้แต้มสกิล 1 · จุติฟื้นคืนชีพ ได้แต้มสกิล 4",
    },
    basic: {
      name: "ตะเกียงวิญญาณ",
      desc: "ได้รับเยียวยา 3 เทิร์น และจุติ 3 เทิร์น: ตายแล้วคืนชีพด้วยพลังชีวิต 1 ล้างดีบัฟทั้งหมด บัฟยังอยู่ (1 ครั้ง) · คูลดาวน์ 3 เทิร์น",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/arjuna/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/arjuna.js
    },
    secondary: {
      name: "ขจัดสิ่งแปลกปลอม",
      desc: "5 เทิร์น: ตีปกติพลังโจมตี +1 · ตีปกติและท่าไม้ตาย ความเสียหายเพิ่มตามชนิดดีบัฟที่เป้าติดอยู่ (ไม่นับสแต็ก) · คูลดาวน์ 5 เทิร์น",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/arjuna/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Mahapralaya",
      desc: "เลือกแถบกว้าง 4 ยาวสุดแผนที่ แนวนอนหรือแนวตั้ง ตำแหน่งใดก็ได้ · คนในแถบติดเปราะบาง +1 1 เทิร์น แล้วรับความเสียหาย 3 (เพื่อนไม่โดน) · จากนั้นแถบกลายเป็นช่องพัง ทุกคนถูกผลักออกข้าง ร้านค้าในแถบหาย · คูลดาวน์ 5 เทิร์น",
      area: { kind: "tile", range: 99, place: "any", band: 4, hostile: true },
      cost: 6,
      img: "/characters/arjuna/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- คาซามะ ไดสุเกะ — ไรเดอร์ ZECT · ง่าย — ดู characters/daisuke.js + characters/_zect.js (GRID_PLAN §7.28) ----------
    //  เริ่มเกมยังไม่แปลงร่าง (ปุ่ม Henshin) · ระยะเดิน/เกราะสูงสุดตามร่าง (ฮุค mov/maxArmor)
    id: "daisuke",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "คาซามะ ไดสุเกะ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/daisuke/daisuke.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Zect",
      desc: "ระหว่าง Clock Up หลบหลีก 25% · ตีคนที่ Clock Up อยู่ด้วยกัน พลังโจมตี +1 · PUT ON ครบ 3 เทิร์นติดกัน ฟื้นพลังชีวิต 2",
    },
    basic: {
      name: "CAST OFF / PUT ON",
      desc: "ฟรี · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · กดระหว่าง Clock Up ไม่ได้: สลับร่าง · PUT ON: ระยะเดิน 3 เกราะสูงสุด 5 · CAST OFF: ระยะเดิน 5 เกราะสูงสุด 3 ไม่ฟื้น พลังโจมตี +1",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/daisuke/daisuke_skill1.png",
      instant: true,
      effect: null, // ก่อนแปลงร่าง skillPub = Henshin
    },
    secondary: {
      name: "Clock Up",
      desc: "เฉพาะ CAST OFF · กดได้ทั้งในตาตัวเองและแทรกตาคนอื่น: 1 ตาเดินเต็ม ระยะเดิน 7 ตีได้ 2 ครั้ง (ท่าไม้ตายนับ 1) เดินใหม่ทุกครั้งที่ตี · คนที่ Clock Up อยู่เข้าร่วมได้ ขยับพร้อมกัน · ชนกัน = กดรัวแข่ง ผู้ชนะตี 1 ครั้ง แล้วแยกห่าง 2 ช่อง · ตีครบ = Clock Over · แทรก/เข้าร่วมก่อนถึงคิว = เสียตาเดินเทิร์นนี้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/daisuke/daisuke_skill2.jpg",
      instant: true,
      effect: null, // server/clockUp.js
    },
    ultimate: {
      name: "Rider Shooting",
      desc: "เฉพาะ CAST OFF · เลือกทิศ: ยิงแนว 5×1 โดนศัตรูคนแรก · ล้างเกราะ 1 แล้วโจมตี +1 · ระหว่าง Clock Up: ตีปกติครั้งถัดไปล้างเกราะ 1 แล้วโจมตี +1 (ใช้แล้วยังเดินได้) (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "line", len: 5, width: 1, hostile: true },
      cost: 4,
      img: "/characters/daisuke/daisuke_skill3.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โซ ยากุรุมะ — ไรเดอร์ ZECT · ง่าย — ดู characters/yaguruma.js + characters/_zect.js (GRID_PLAN §7.28) ----------
    //  เริ่มเกมยังไม่แปลงร่าง (ปุ่ม Henshin) · ระยะเดิน/เกราะสูงสุดตามร่าง (ฮุค mov/maxArmor)
    id: "yaguruma",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "โซ ยากุรุมะ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/yaguruma/yaguruma.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Zect",
      desc: "ระหว่าง Clock Up หลบหลีก 25% · ตีคนที่ Clock Up อยู่ด้วยกัน พลังโจมตี +1 · PUT ON ครบ 3 เทิร์นติดกัน ฟื้นพลังชีวิต 2",
    },
    basic: {
      name: "CAST OFF / PUT ON",
      desc: "ฟรี · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · กดระหว่าง Clock Up ไม่ได้: สลับร่าง · PUT ON: ระยะเดิน 3 เกราะสูงสุด 5 · CAST OFF: ระยะเดิน 5 เกราะสูงสุด 3 ไม่ฟื้น พลังโจมตี +1",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/yaguruma/yaguruma_skill1.webp",
      instant: true,
      effect: null, // ก่อนแปลงร่าง skillPub = Henshin
    },
    secondary: {
      name: "Clock Up",
      desc: "เฉพาะ CAST OFF · กดได้ทั้งในตาตัวเองและแทรกตาคนอื่น: 1 ตาเดินเต็ม ระยะเดิน 7 ตีได้ 2 ครั้ง (ท่าไม้ตายนับ 1) เดินใหม่ทุกครั้งที่ตี · คนที่ Clock Up อยู่เข้าร่วมได้ ขยับพร้อมกัน · ชนกัน = กดรัวแข่ง ผู้ชนะตี 1 ครั้ง แล้วแยกห่าง 2 ช่อง · ตีครบ = Clock Over · แทรก/เข้าร่วมก่อนถึงคิว = เสียตาเดินเทิร์นนี้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/yaguruma/yaguruma_skill2.jpg",
      instant: true,
      effect: null, // server/clockUp.js
    },
    ultimate: {
      name: "Rider Sting",
      desc: "เฉพาะ CAST OFF · 1 คนในระยะ 1: ล้างต้านสถานะ แล้วโจมตี +1 · พิษร้าย 3 เทิร์น + ผุพัง 2 เทิร์น (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "target", range: 1, hostile: true },
      cost: 4,
      img: "/characters/yaguruma/yaguruma_skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- คากามิ อาราตะ — ไรเดอร์ ZECT · ง่าย — ดู characters/kagami.js + characters/_zect.js (GRID_PLAN §7.28) ----------
    //  เริ่มเกมยังไม่แปลงร่าง (ปุ่ม Henshin) · ระยะเดิน/เกราะสูงสุดตามร่าง (ฮุค mov/maxArmor)
    id: "kagami",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "คากามิ อาราตะ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/kagami/kagami.jpeg",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Zect",
      desc: "ระหว่าง Clock Up หลบหลีก 25% · ตีคนที่ Clock Up อยู่ด้วยกัน พลังโจมตี +1 · PUT ON ครบ 3 เทิร์นติดกัน ฟื้นพลังชีวิต 2",
    },
    basic: {
      name: "CAST OFF / PUT ON",
      desc: "ฟรี · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · กดระหว่าง Clock Up ไม่ได้: สลับร่าง · PUT ON: ระยะเดิน 3 เกราะสูงสุด 5 · CAST OFF: ระยะเดิน 5 เกราะสูงสุด 3 ไม่ฟื้น พลังโจมตี +1",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kagami/kagami_skill1.webp",
      instant: true,
      effect: null, // ก่อนแปลงร่าง skillPub = Henshin
    },
    secondary: {
      name: "Clock Up",
      desc: "เฉพาะ CAST OFF · กดได้ทั้งในตาตัวเองและแทรกตาคนอื่น: 1 ตาเดินเต็ม ระยะเดิน 7 ตีได้ 2 ครั้ง (ท่าไม้ตายนับ 1) เดินใหม่ทุกครั้งที่ตี · คนที่ Clock Up อยู่เข้าร่วมได้ ขยับพร้อมกัน · ชนกัน = กดรัวแข่ง ผู้ชนะตี 1 ครั้ง แล้วแยกห่าง 2 ช่อง · ตีครบ = Clock Over · แทรก/เข้าร่วมก่อนถึงคิว = เสียตาเดินเทิร์นนี้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/kagami/kagami_skill2.jpg",
      instant: true,
      effect: null, // server/clockUp.js
    },
    ultimate: {
      name: "Rider Kick",
      desc: "เฉพาะ CAST OFF · ชาร์จ 3 ครั้ง (1 / 1 / 3 แต้ม · ค้างข้ามเทิร์น · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้) → ตีปกติครั้งถัดไป +1 · ช็อต 5 เทิร์น + ชา 3 เทิร์น · เป้ามีต้านสถานะ: ไม่ติดอะไร แต่ทะลุเกราะ (รวมไม่เกิน 3) (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 1,
      img: "/characters/kagami/kagami_skill3.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- คามิชิโร่ ซึรุงิ — ไรเดอร์ ZECT · ง่าย — ดู characters/tsurugi.js + characters/_zect.js (GRID_PLAN §7.28) ----------
    //  เริ่มเกมยังไม่แปลงร่าง (ปุ่ม Henshin) · ระยะเดิน/เกราะสูงสุดตามร่าง (ฮุค mov/maxArmor)
    id: "tsurugi",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "คามิชิโร่ ซึรุงิ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/tsurugi/tsurugi.jpg",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Zect",
      desc: "ระหว่าง Clock Up หลบหลีก 25% · ตีคนที่ Clock Up อยู่ด้วยกัน พลังโจมตี +1 · PUT ON ครบ 3 เทิร์นติดกัน ฟื้นพลังชีวิต 2",
    },
    basic: {
      name: "CAST OFF / PUT ON",
      desc: "ฟรี · ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · กดระหว่าง Clock Up ไม่ได้: สลับร่าง · PUT ON: ระยะเดิน 3 เกราะสูงสุด 5 · CAST OFF: ระยะเดิน 5 เกราะสูงสุด 3 ไม่ฟื้น พลังโจมตี +1",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/tsurugi/tsurugi_skill1.webp",
      instant: true,
      effect: null, // ก่อนแปลงร่าง skillPub = Henshin
    },
    secondary: {
      name: "Clock Up",
      desc: "เฉพาะ CAST OFF · กดได้ทั้งในตาตัวเองและแทรกตาคนอื่น: 1 ตาเดินเต็ม ระยะเดิน 7 ตีได้ 2 ครั้ง (ท่าไม้ตายนับ 1) เดินใหม่ทุกครั้งที่ตี · คนที่ Clock Up อยู่เข้าร่วมได้ ขยับพร้อมกัน · ชนกัน = กดรัวแข่ง ผู้ชนะตี 1 ครั้ง แล้วแยกห่าง 2 ช่อง · ตีครบ = Clock Over · แทรก/เข้าร่วมก่อนถึงคิว = เสียตาเดินเทิร์นนี้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/tsurugi/tsurugi_skill2.jpg",
      instant: true,
      effect: null, // server/clockUp.js
    },
    ultimate: {
      name: "Rider Slash",
      desc: "เฉพาะ CAST OFF · ฟัน 2 ครั้ง 1 คนในระยะ 1 · ครั้งแรก: ลบบัฟล่าสุด แล้วโจมตีตามปกติ · ครั้งสอง (ฟรี · เลือกเป้าใหม่ได้): ดาเมจ 1 + พิษร้าย 3 เทิร์น · ฟันแล้วยังเดินได้ (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "target", range: 1, hostile: true },
      cost: 4,
      img: "/characters/tsurugi/tsurugi_skill3.jpg",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- คุเรไน โอโตยะ (Kamen Rider Kiva — Dark Kiva) — ยาก — ดู characters/kurenai_otoya.js · GRID_PLAN §7.29 ----------
    //  ค่าพื้นฐานตามค่าเริ่มต้น HP 7 / เกราะ 3 / โจมตี 1 · ระยะเดิน 4 · ประชิด · ร่าง Dark Kiva เปลี่ยนปุ่มพื้นฐาน/รอง (skillPub)
    id: "kurenai_otoya",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "คุเรไน โอโตยะ",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/kurenai_otoya/otoya.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "หนุ่มเจ้าเสน่ห์",
      desc: "ตีปกติใส่ตัวละครหญิง −1 · ตัวละครชาย/ไร้เพศ +1 · คืนร่างจากท่าไม้ตาย: เยียวยาตัวเองเท่ากับพลังชีวิตที่เสียจากการใช้สกิลระหว่างร่างนั้น",
    },
    passive2: {
      name: "ราชาผีดูดเลือด",
      desc: "เฉพาะร่าง Dark Kiva: ตีปกติโดน เป้าติดเลือดไหล 1 · กลางคืนได้รับความเสียหายเบาลง 1 · ร่างครั้งที่ 3 ตีปกติโดน ฟื้นพลังชีวิต 2 · เสียพลังชีวิตจากสกิลไม่ทำให้ตาย · เลือดไหลบนตัวเอง = ฟื้นพลังชีวิตแทน",
    },
    basic: {
      name: "ปากหวาน",
      desc: "ฟื้นพลังชีวิตตัวเอง 1 + จำนวนตัวละครหญิงที่อยู่ในเกม สูงสุด 3 (คูลดาวน์ 2 เทิร์น) · ร่าง Dark Kiva: กลายเป็น “หลุมพราง”",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/kurenai_otoya/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/kurenai_otoya.js
    },
    secondary: {
      name: "ดนตรีในหัวใจ",
      desc: "สีไวโอลินให้ 1 คนในระยะ 8 (duo/trio: เพื่อนร่วมทีม): พลังโจมตี +1 · เยียวยา 1/เทิร์น · คริติคอล +25% · แต้มสกิล +1/เทิร์น จนกว่าจะยกเลิก · ระหว่างนั้นเดิน ตี และใช้สกิลอื่นไม่ได้ · เป้าออกนอกระยะ/ตาย หรือตัวเองติดสตั้น = หยุด (หยุดแล้วคูลดาวน์ 3 เทิร์น) · ร่าง Dark Kiva: กลายเป็น “จงตื่นขึ้น ครั้งสุดท้าย”",
      area: { kind: "target", range: 8 },
      cost: 4,
      img: "/characters/kurenai_otoya/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ขอแรงหน่อยสิเจ้าค้างคาว",
      desc: "ไม่นับโควตาสกิล · ใช้แล้วยังเดินได้ · แปลงร่าง Dark Kiva 2 เทิร์น: พลังโจมตี +2 · ระยะเดิน +1 · หลุมพราง (เสียพลังชีวิต 1: ถึงตาเดินถัดไป ถูกโจมตี 1 ครั้ง = ไม่เสียหาย ถอย 2 ช่อง ผู้โจมตีถูกตรึง 1 เทิร์น) · จงตื่นขึ้น (เสียพลังชีวิต 1: Wake Up 1 กลางคืน 2 เทิร์น / Wake Up 2 กลางคืนเท่านั้น ตีครั้งถัดไปติดผุพัง 2 เทิร์น) · 3 ครั้งต่อเกม · คืนร่างครั้งที่ 3 แล้วเกมยังไม่จบ = ตาย",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kurenai_otoya/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- กิลกาเมช (Fake) — มหันตภัย · unique — ดู characters/gilgamesh_fake.js (GRID_PLAN §7.30) ----------
    id: "gilgamesh_fake",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "กิลกาเมช (Fake)",
    avatar: 0,
    difficulty: "calamity",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม (ผู้ใช้สั่ง 2026-11-09)
    img: "/characters/gilgamesh_fake/gilgamesh.webp",
    //  พลังชีวิต 8 / เกราะ 3 (ฮุค maxHp ในโมดูล — Claude) · พลังโจมตี 1
    mov: 4,
    range: [1, 1], // มือเปล่าประชิด · ถือ EA = รอบตัว 8 ช่อง (ฮุค range/strikeRing/strikeAllows)
    passive: {
      name: "ราชาที่แท้จริง",
      desc: "เริ่มเกม 100 เหรียญ (เพดาน 999) · ความมั่งคั่ง 0/30 · ร้านค้าทุกร้านรีสต็อกใหม่ทุก 2 เทิร์น",
    },
    passive2: {
      name: "Gate of Babylon",
      desc: "กระเป๋าเก็บได้ 50 ชิ้น · ซื้อของจากร้านไหนก็ได้บนแผนที่จากระยะไกล (เปิดจากกระเป๋า · ไม่ล็อกการเดิน)",
    },
    basic: {
      name: "จงเห่าหอนซะสิ เจ้าพันธุ์ทาง",
      desc: "สลับฟรีเทิร์นละครั้ง (ไม่นับเป็นการใช้สกิล): มือเปล่า = ถูกศัตรูโจมตี 30% ไอเทมในคลังโผล่มากันทั้งก้อนแล้วพัง + โซ่เอนคิดูตรึงผู้โจมตี 1 เทิร์น · ดาบ EA = ตีปกติโดนศัตรูทุกคนรอบตัว 8 ช่อง ดาเมจ 3 ผลักออก 1 แล้วเกิดพายุ: สายฟ้าแดงผ่าช่องที่ศัตรูยืนทุกจบเทิร์น ดาเมจ 2 จนกว่าจะเก็บดาบ",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/gilgamesh_fake/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/gilgamesh_fake.js (ปุ่ม 2 ตัวเลือก — skillPub choices)
    },
    secondary: {
      name: "เมตตาจากราชา",
      desc: "มือเปล่าเท่านั้น · ยิงไอเทมในคลังแบบปืนกล N นัด (1–14) ในกรอบ N×N รอบตัว (14 = ทั้งแผนที่) · แต่ละนัดเล็งศัตรูสุ่มในกรอบ ตกตรงตัว 45% ที่เหลือเฉไปรอบตัวเป้า ดาเมจ 1 (ลดเกราะก่อน) · โดนคนเดียวกันได้ไม่เกิน 3 นัดต่อชุด · ไอเทมที่ยิงหายไป · ความมั่งคั่ง +1 ต่อนัดที่โดน · โดน 3 นัดคุกเข่า (สตั้น 1 เทิร์น) · ใช้แล้วยังเดินได้แต่ตีปกติไม่ได้ในตานั้น · สนาม Eos: มีทั้งคลัง ตรงตัวทุกนัด ไม่มีเพดานต่อคน ความมั่งคั่ง +1 ทุกนัด ตีปกติต่อได้",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/gilgamesh_fake/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Enuma Elish",
      desc: "ใช้ความมั่งคั่ง 20 · ต้องถือ EA · เลือกทิศ: แนว 14×5 · ยิงต้นตาเดินถัดไปของกิล (ระหว่างรอเก็บดาบไม่ได้) · ได้แม่นยำ 1 เทิร์น · ศัตรูในแนวตายทันที · พื้นในแนวแตกหายไปจนเปลี่ยนภูมิภาค ร้านค้าในแนวหาย",
      area: { kind: "line", len: 14, width: 5, hostile: true },
      cost: 0,
      img: "/characters/gilgamesh_fake/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- คุซาคาเบะ ชินระ (Fire Force) — ยาก — ดู characters/kusakabe_shinra.js (GRID_PLAN §7.32) ----------
    //  ไม่ระบุค่าพลัง → HP 7 / เกราะ 3 / โจมตี 1 · พลังงานแยก "เปลวเพลง" (p.shinra.ember)
    //  พื้นฐาน/รอง = ปุ่ม 2 ตัวเลือก (จ่ายแต้มหรือเปลวเพลง) · ท่าไม้ตาย = เลือก อุ่นเครื่องพอแล้ว หรือ ลาทัม (ไอเทมที่สละ) — skillPub choices
    id: "kusakabe_shinra",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "คุซาคาเบะ ชินระ",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/kusakabe_shinra/shinra.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "นักผจญเพลิง รุ่นที่ 3",
      desc: "เปลวเพลง (แยกจากแต้มสกิล) เริ่มเกม 5/5 ฟื้น +1 ทุกต้นเทิร์น · ตีปกติธาตุไฟ ใช้เปลวเพลง 1 แต้ม ติดลุกไหม้ 1 (เปลวเพลงหมดยังตีได้ แต่ไม่ติดลุกไหม้) · ลุกไหม้บนตัวเองฟื้นพลังชีวิตแทนการเสียหาย",
    },
    basic: {
      name: "ฉันนี่แหละฮีโร่",
      desc: "3 แต้ม หรือ 2 เปลวเพลง · 3 เทิร์น: ระยะเดิน +2 · ใช้สกิลหรือไอเทมแล้วยังเดินต่อด้วยระยะที่เหลือได้",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/kusakabe_shinra/skill1.webp",
      instant: true,
      effect: null, // ปุ่ม 2 ตัวเลือก (skillPub choices)
    },
    secondary: {
      name: "อุ้งเท้าปีศาจ",
      desc: "4 แต้ม หรือ 3 เปลวเพลง · ธาตุไฟ · ศัตรูทุกคนรอบตัว 3×3 (8 ช่อง) เสียหาย 2 + พลังโจมตีที่เพิ่ม (ลดเกราะก่อน · หลบได้)",
      area: { kind: "aoe", range: 1, square: true, hostile: true },
      cost: 4,
      img: "/characters/kusakabe_shinra/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "เอาจริง",
      desc: "เลือก 1 ใน 2 · อุ่นเครื่องพอแล้ว (6 แต้ม): 5 เทิร์น เปลวเพลงสูงสุด 8 ฟื้นเพิ่ม +1 ต่อเทิร์น ตีปกติติดลุกไหม้ 2 · ฉันนี่แหละฮีโร่ ระยะเดิน +3 ใช้ 1 เปลวเพลง · อุ้งเท้าปีศาจ เสียหาย 3 + ลุกไหม้ 1 · ลาทัม ใช้ 2 เปลวเพลง พุ่ง 8 ช่อง ลุกไหม้ 3 · ติดลุกไหม้ตัวเอง 5 · ลาทัม (3 แต้ม + 4 เปลวเพลง · ธาตุไฟ): สละไอเทม 1 ชิ้น พุ่งแนว 6×1 ไปโผล่ปลายแนว ศัตรูที่พุ่งผ่านถูกล้างต้านสถานะ เสียหายเท่าราคาไอเทม + พลังโจมตีที่เพิ่ม (PVP สูงสุด 5) ติดลุกไหม้ 2 · ได้แม่นยำ 2 เทิร์นก่อนพุ่ง · เกิดปฏิกิริยา = มอดไหม้จากภายใน 2 เทิร์น (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" }, // พื้นที่จริงตามตัวเลือก (skillArea)
      cost: 6,
      img: "/characters/kusakabe_shinra/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- มิโดริยะ อิซึคุ (My Hero Academia) — กลาง — ดู characters/midoriya_izuku.js (GRID_PLAN §7.33) ----------
    //  ไม่ระบุค่าพลัง → ค่าตั้งต้น (HP 10 / เกราะ 5 รวมโบนัสกลาง) · พื้นฐาน = ปุ่ม 5 แบบ (skillPub choices) · ยังไม่มีท่าไม้ตาย
    id: "midoriya_izuku",
    gender: "m",
    name: "มิโดริยะ อิซึคุ",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/midoriya_izuku/midoriya.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "One for All",
      desc: "เยียวยาบนตัวเองฟื้น 2 เท่า · ระหว่าง Full Cowl การโจมตีทุกแบบ (ตีปกติและสกิล) เป็นธาตุลม แล้วติดคราบไฟฟ้าตาม (ไม่มีดาเมจเอง แต่ทำปฏิกิริยาได้)",
    },
    basic: {
      name: "Smash",
      desc: "ไม่ใช้แต้ม · ธาตุลม · เลือก 1 ใน 5 (คูลดาวน์แยกแบบละ 2 เทิร์น) · Smash: กรวย 5 ทุกคน 5 ตัวเอง 5 · ปาของ (สละไอเทม): แนว 7×1 เสียหาย 3 ตัวเอง 2 · Detroit: กรวย 6 ทุกคน 5 ตัวเอง 6 · Delaware: แนว 7×3 ทุกคน 3 ตัวเอง 3 · 1,000,000%: กรวย 7 ทุกคน 10 ตัวเอง 14 · ผลักศัตรูไปสุดระยะ · ตัวเองเสียหายหลังใช้ (ลดเกราะก่อน · ไม่พอ = ตาย) · PVE: Smash 12 ตัวเอง 2 คูลดาวน์ 1 · ปาของ 10 · Detroit 22 ทะลุเกราะ ผลักชนเพิ่ม 6 · Delaware 10 · 1,000,000% 60 ทะลุเกราะ · ระหว่าง Full Cowl +4",
      area: { kind: "line", len: 5, width: 1, cone: true, hostile: true }, // พื้นที่จริงตามตัวเลือก (skillArea)
      cost: 0,
      img: "/characters/midoriya_izuku/skill1.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "Full Cowl",
      desc: "5 เทิร์น: ดาเมจเข้าตัวเองของ Smash −2 (PVE −3) · เยียวยาตลอดผล · ล้างดีบัฟ 2 อันล่าสุด · ต้านสถานะ 3 เทิร์น (คูลดาวน์ 3 เทิร์นหลังหมดผล)",
      area: { kind: "self" },
      cost: 6,
      img: "/characters/midoriya_izuku/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: null,
  },
  {
    // ---------- Master (World Tower Defense) — Boss · unique — ดู characters/master.js (GRID_PLAN §7.34) ----------
    //  พลังชีวิต 25 · เกราะ 0 · พลังโจมตี 3 · ตัว 1×1 (Rebalance patch 1 2026-11-18) · เดิน 9 · ไม่มีแต้มสกิล (ทุกสกิลไม่ใช้แต้ม) · ตีปกติกวาดหน้าตัว กว้าง 5 (strikeRect)
    id: "master",
    gender: "m",
    name: "Master",
    avatar: 0,
    difficulty: "boss",
    unique: true,
    img: "/characters/master/master.webp",
    mov: 9,
    range: [1, 2],
    passive: {
      name: "Delay Arrival",
      desc: "ไม่อยู่บนกระดาน 2 เทิร์นแรก · ต้นเทิร์นที่ 3 ลงจากฟ้าที่จุดเกิดแบบสุ่ม แล้วคลื่นกระแทกผลักทุกคนทั้งสนามออกห่าง 1 ช่อง (ไม่มีดาเมจ)",
    },
    passive2: {
      name: "Card Restriction",
      desc: "จั่วไพ่ไม่ได้ · เดินลำดับสุดท้ายเสมอ (หลังคนไพ่แตก)",
    },
    passive3: {
      name: "Zombification/Holy Interval",
      desc: "เริ่มเป็น Zombie · ใช้สกิลได้ 2 ครั้งต่อเทิร์น · ตี/สกิลที่โดน = พิษร้าย +1 เทิร์น (สูงสุด 3) ธาตุพิษ · ทุก 5 เทิร์นนับจากที่ลง อัญเชิญ Undead 2 + Raider 1 (บนสนามไม่เกิน 10) · ดาเมจถึงตาย = เลือด 1 + สตั้นเทิร์นนั้น ตายไม่ได้จนฟื้น · ต้นเทิร์นหน้าฟื้น 12 + คลื่นกระแทก → Holy: ตีปกติ 2 ครั้ง · ตี/สกิลที่โดน = อ่อนแอ +1 Lv (Lv2 · 3 เทิร์น) ธาตุแสง · อัญเชิญ Blessed 2 + Holy Crusader 1 (ฟื้นครั้งเดียว)",
    },
    passive4: {
      name: "A fking boss!!",
      desc: "คนอื่นฮีลให้ไม่ได้ (ฮีลตัวเองได้) · เลือกได้ทีละตัวในหมวด Boss",
    },
    passive5: {
      name: "Otherly Worlder",
      desc: "Echo สวมร่างไม่ได้",
    },
    basic: {
      name: "Twin Sword Slam",
      desc: "ไม่ใช้แต้ม · เลือกทิศ: หนามระเบิดกรอบ 3×3 ไล่ 3 ทิศ (ตรง · เฉียงขึ้น · เฉียงลง) ยาวสุดแผนที่ ศัตรูทุกคนในกรอบเสียหาย 3 (คูลดาวน์ 2 เทิร์น) · Holy: กดได้ 2 ครั้งก่อนคูลดาวน์ · ติดเปราะบาง +1 Lv (Lv2 · 3 เทิร์น) · ครั้งที่ 3, 6, 9… กรอบ 5×5 + สตั้น 2 เทิร์น",
      area: { kind: "line", len: 99, boxes: [99, 99, 3], hostile: true },
      cost: 0,
      img: "/characters/master/twin_sword_slam.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "Knockdown Slash",
      desc: "ไม่ใช้แต้ม · ธาตุลม · เลือกทิศ: คลื่นดาบกว้าง 5 ยาวสุดแผนที่ ศัตรูทุกคนเสียหาย 4 + ผลักถอย 1 (คูลดาวน์ 3 เทิร์น) · Holy: กว้าง 7 · ฟาดซ้ำ 2 ครั้ง · ธาตุแสง",
      area: { kind: "line", len: 99, fan: 0, pad: 2, hostile: true },
      cost: 0,
      img: "/characters/master/knockdown_slash.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Smite",
      desc: "ไม่ใช้แต้ม · ธาตุสายฟ้า · ฟ้าผ่าศัตรูทุกคนในสนาม เสียหาย 2 + ช็อต 3 เทิร์น (หลบได้ทีละสาย · คูลดาวน์ 3 เทิร์น) · Holy: ผ่า 2 ครั้ง · ธาตุมืด",
      area: { kind: "field", hostile: true },
      cost: 0,
      img: "/characters/master/smite.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- แม็กน่า สวิง (Black Clover) — ยาก — ดู characters/magna.js (GRID_PLAN §7.35) ----------
    //  พลังชีวิต 7 / เกราะ 3 (+ โบนัสกลาง) · แต้ม 0/8 · OverHeat 0/8 · ติดโซ่ = ปุ่มทั้งสามช่องเปลี่ยน (skillPub/skillArea/skillCost)
    id: "magna",
    gender: "m",
    name: "แม็กน่า สวิง",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/magna/magna.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Soul vow Blazing",
      desc: "OverHeat 0–8 · สร้างความเสียหาย +1 ต่อการโจมตี · ไม่สร้างความเสียหาย 4 เทิร์น −1 ทุกเทิร์นจนกว่าจะสร้างความเสียหาย · 3+ ระยะตี +1 · 5+ สร้างความเสียหายมีโอกาส 25% ลุกไหม้ 1 (ติดโซ่ 50%) · 8 ความเสียหายที่ได้รับ −1 ต่อครั้ง · ธาตุไฟทุกการโจมตี",
    },
    basic: {
      name: "Fire Ball",
      desc: "ธาตุไฟ · สร้างบอลไฟ 1 ลูก (เก็บได้ 3) · ติดโซ่: Fire Knuckle (2 แต้ม · ไม่นับเป็นการใช้สกิล · ยังเดินได้): 4 เทิร์น ตีปกติติดลุกไหม้ 1 (คูลดาวน์ 5 เทิร์น)",
      area: { kind: "self" },
      cost: 1,
      img: "/characters/magna/fireball.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "Baseball bat",
      desc: "ธาตุไฟ · ลูกละ 1 แต้ม · เลือกทิศ แนว 4×1: ตีบอลไฟ 1–2 ลูกใส่ศัตรูคนแรกในแนว ลูกละ 1 (หลบได้แยกลูก · ลดเกราะก่อน) (คูลดาวน์ 2 เทิร์น) · ติดโซ่: Fire Boost (4 แต้ม · ยังเดินได้): 2 เทิร์น ตีปกติได้ 2 ครั้งต่อตาเดิน หลบหลีก 35% (คูลดาวน์ 4 เทิร์น)",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 1,
      img: "/characters/magna/bat.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Soul Chain Deathmatch",
      desc: "ธาตุไฟ · 5 แต้ม + บอลไฟ 1 · ไม่นับเป็นการใช้สกิล · ใช้แล้วยังเดินได้ · เลือกทิศ แนว 4×1: ปาบอลไฟใส่ศัตรูคนแรกในแนว (หลบได้) โดน = เชื่อมโซ่ 5 เทิร์น: ทุกคนมองเห็นทั้งคู่ (ล่องหน/พุ่มไม้ไม่ซ่อน) · แชร์แต้มสกิล · ห่างกันไม่เกิน 4 ช่อง · ใช้สกิลเคลื่อนที่ไม่ได้ · โจมตีและได้รับผลได้แค่จากกันเอง · ใช้ยาเปลี่ยนสีการ์ด/ยาโชคลาภ/กรรไกรตัดไพ่ไม่ได้ · ลดความเสียหายใส่กันได้ไม่ต่ำกว่า 1 (คูลดาวน์ 5 เทิร์นหลังโซ่หาย) · ติดโซ่: Soul Chain Finisher (4 แต้ม + OverHeat 8): คู่โซ่โจมตีใส่ = ยกเลิกแล้วสวน 3 · ไม่ถูกโจมตี = ต้นตาเดินถัดไปดึงมาติดตัว เสียหาย 3 ฟื้นพลังชีวิตเท่าจำนวนเทิร์นลุกไหม้บนเป้า · ติดตัว = ผลัก 5 ช่อง · โซ่ขาด",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 5,
      img: "/characters/magna/deathmatch.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ฟ็อกซี่ (Five Nights at Freddy's) — เอาฮา — ดู characters/foxy.js (GRID_PLAN §7.37) ----------
    //  HP 10 / เกราะ 5 (สเปก = ค่าฐานกลาง 7+3 / 3+2 ใน combat.STAT_BONUS) · ระยะเดิน/พลังโจมตีตามช่วงเวลา (ฮุค mov / attackBaseOverride)
    id: "foxy",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ฟ็อกซี่",
    avatar: 0,
    difficulty: "fun",
    img: "/characters/foxy/foxy.webp",
    mov: 3,
    range: [1, 1],
    passive: {
      name: "1987",
      desc: "กลางวัน: ระยะเดิน 3 · พลังโจมตี 5 · ศัตรูโจมตีโดนก่อนฟ็อกซี่ได้เดินในเทิร์นนั้น = เสียตาเดินเทิร์นนั้น · กลางคืน: ระยะเดิน 9 · พลังโจมตี 3 · ไม่มีโทษโดนตีก่อน · ซ่อนในความมืด: ศัตรูที่อยู่ไกลเกิน 3 ช่องมองไม่เห็น · ตีปกติ/ขอสักทีนะ ที่หน้า โดน = เป้าเชื่องช้า 2 เทิร์น · ขอสักทีนะ ที่หน้า โดน = แต้มสมอง +2 · แต้มสมองสูงสุด 3 (เริ่ม 0): ขอสักทีนะ ที่หน้า โดนเป้า +1 · เต็ม = การโจมตีปกติครั้งถัดไป (รวมขอสักทีนะ ที่หน้า) ทำให้เป้าสตั้น 1 เทิร์น และลบแต้มสกิลเป้า 3 · มีไม่พอ = ส่วนต่างเป็นความเสียหายเพิ่ม · สังหารผู้เล่น: ฟื้นพลังชีวิต 5 · สนาม Eos / Moon Cell / Road Trip: กลางคืนตลอด · Nautilus: กลางคืนถาวรตั้งแต่ชั้น 6",
    },
    basic: {
      name: "ขอสักทีนะ ที่หน้า",
      desc: "การโจมตีปกติอีกรูปแบบ · เลือกทิศ แนว 7×1: พุ่งเข้าใส่ศัตรูคนแรก (หลบได้ · หลบ = พุ่งผ่าน) โดน = ความเสียหายเท่าพลังโจมตี + แต้มสมอง 1 · ชนเพื่อน = หยุด · ไม่โดนแล้วชนสิ่งกีดขวาง/ขอบแผนที่ = หยุดตรงนั้น สตั้นตัวเอง 1 เทิร์น · จบตาเดิน (คูลดาวน์ 1 เทิร์น · กลางคืนไม่มีคูลดาวน์)",
      area: { kind: "line", len: 7, width: 1, hostile: true },
      cost: 2,
      img: "/characters/foxy/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/foxy.js
    },
    secondary: null,
    ultimate: null,
  },
  {
    // ---------- นารุโฮโดะ ริวอิจิ (Ace Attorney) — พิเศษ · unique — ดู characters/naruhodo_ryuichi.js + server/court.js (GRID_PLAN §7.38) ----------
    id: "naruhodo_ryuichi",
    gender: "m",
    name: "นารุโฮโดะ ริวอิจิ",
    avatar: 0,
    difficulty: "special",
    unique: true,
    img: "/characters/naruhodo_ryuichi/naruhodo.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "รอเดี๋ยว!!!",
      desc: "กดได้ตอนตาศัตรูที่อยู่ในระยะ 4 และมองเห็น: แทรกตาเขา 25 วิ เลือก 1 อย่าง — เดิน 2 ช่อง / เก็บหลักฐานของคนนั้น / คัดค้าน! (ใช้หลักฐานของคนนั้น 1 ชิ้น → เขาใช้สกิลและตีปกติไม่ได้จนจบตานั้น · เขาสวนด้วยข้อแก้ตัว = คัดค้านล้ม หลักฐานเสีย เกราะ −2) · ตาหน้าของตัวเองเดินไม่ได้ (คูลดาวน์ 3 เทิร์น) · แฟ้มหลักฐาน: ศัตรูลงมือในระยะ 6 ที่มองเห็น = หลักฐาน +1 (สูงสุด 5) · ไม่มีใครเห็น = ศัตรูได้ข้อแก้ตัว +1 (สูงสุด 3)",
    },
    basic: {
      name: "แลกข้อมูล",
      desc: "ไม่ใช้แต้ม · ต้องมีหลักฐานในแฟ้ม: ทิ้งหลักฐาน 1 ชิ้น (ใช้ในศาลไม่ได้อีก) แลก 1 อย่าง — แต้มสกิล +2 / พลังชีวิต +1 / คูลดาวน์ รอเดี๋ยว!!! −1 (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/naruhodo_ryuichi/skill1.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "สืบสวน",
      desc: "ศัตรู 1 คนในระยะ 4: หลักฐานของคนนั้น +1 ทันที · เห็นแม้ซ่อนตัว (ล่องหน/พุ่มไม้) และเห็นคูลดาวน์สกิลของเขาจนจบเทิร์นหน้า (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "target", range: 4, hostile: true },
      cost: 2,
      img: "/characters/naruhodo_ryuichi/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "เริ่มการไต่สวน",
      desc: "ศัตรู 1 คนในระยะ 5 (หลบได้): ขึ้นศาลทั้งเกม — จำเลยให้การ 3 ยก (ยกละ 4 ประโยค: ปลอม 2 จริง 2) ทนายซักค้าน/ยื่นหลักฐานได้ยกละ 2 ครั้ง ความน่าเชื่อถือฝ่ายละ 6 · มีความผิด = จำเลย −9 (ลดเกราะก่อน) + ตัวเองฟื้นพลังชีวิตเท่าความน่าเชื่อถือที่เหลือ · ไม่มีความผิด = ตัวเอง −5 (ลดเกราะก่อน) + สตั้น 1 เทิร์น · เสมอ = ไม่มีผล (คูลดาวน์ 2 เทิร์นหลังคดีจบ)",
      area: { kind: "target", range: 5, hostile: true },
      cost: 4,
      img: "/characters/naruhodo_ryuichi/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- อาร์มสตรอง — กลาง — ดู characters/armstrong.js (GRID_PLAN §7.39) ----------
    //  HP 10 / เกราะ 5 = ค่าฐานกลาง 7+3 / 3+2 (combat.STAT_BONUS)
    id: "armstrong",
    gender: "m",
    name: "อาร์มสตรอง",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/armstrong/armstrong.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "Nanomachines",
      desc: "ทำงานเมื่อเปิด NanoMachine ไง ไอ้ลูกชาย · เกราะ +1 ทุกต้นเทิร์น · เกราะลด 1 หน่วย (ทุกทาง) = ฟื้นพลังชีวิต 1 · เกราะสูงสุด +3 · ปิด = เกราะที่เกินหายไป",
    },
    passive2: {
      name: "ยืนวัดกันบลูกผู้ชาย",
      desc: "Nanomachines ทำงาน + เกราะ 5 ขึ้นไป: ผู้เล่นที่ทำให้อาร์มสตรองเสียหาย (ทุกการโจมตี) ได้กดรัว 5 วิ (Space/คลิก) · 10 ครั้ง = ความเสียหาย +1 (สูงสุด 3 · ไม่เกินเกราะที่มี) · ยูนิต AI ไม่มีการกดรัว",
    },
    passive3: {
      name: "ขอทำลายปอดแปบ",
      desc: "ปุ่มพิเศษ: แต้มสกิล +2 ทันที (ไม่นับเป็นการใช้สกิล · คูลดาวน์ 2 เทิร์น)",
    },
    basic: {
      name: "ขอสักหมัดเถอะ",
      desc: "คงอยู่ 2 เทิร์น ทำงาน 1 ครั้ง (ค้างอยู่ = กดซ้ำไม่ได้) · ถูกผู้อื่นทำให้เสียหาย = ยังรับความเสียหาย แล้วพุ่งไปต่อยผู้โจมตี 3 (หลบได้ · ลดเกราะก่อน) ผลักออก 5 ช่อง · ผู้เล่นอื่นในระยะ 4 ถูกโจมตี = กันการโจมตีนั้นทั้งหมด แล้วพุ่งไปต่อยผู้โจมตีแบบเดียวกัน (ไม่นับผลด่าน/สถานะผิดปกติ)",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/armstrong/skill1.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "NanoMachine ไง ไอ้ลูกชาย",
      desc: "เปิด/ปิด Nanomachines (1 ครั้งต่อเทิร์น · ไม่นับเป็นการใช้สกิล) · เปิดอยู่: พลังโจมตี +1 · ต้นเทิร์นใช้แต้มสกิล 1 (ไม่พอ = ปิดเอง)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/armstrong/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ไปคุยกับรากมะม่วง",
      desc: "ศัตรู 1 คนติดตัว (หลบได้): นั่งค่อมแล้วรัวหมัด กดรัว 10 วิ (Space/คลิก) · 20 ครั้ง = ความเสียหาย 1 (สูงสุด 6 · ลดเกราะก่อน) · โดน = ถูกตรึง 1 เทิร์น · ลบบัฟล่าสุด 1 · ผุพัง 3 เทิร์น · ใช้แล้วจบตาเดิน (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "target", range: 1, hostile: true },
      cost: 6,
      img: "/characters/armstrong/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เวอจิล (Devil May Cry) — พิเศษ (ไม่ unique) — ดู characters/vergil.js (GRID_PLAN §7.42) ----------
    //  HP 10 / เกราะ 5 = ค่าฐานกลาง 7+3 / 3+2 (combat.STAT_BONUS) · พลังโจมตี 1
    id: "vergil",
    gender: "m",
    name: "เวอจิล",
    avatar: 0,
    difficulty: "special",
    img: "/characters/vergil/vergil.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "คอมโบ A+",
      desc: "ฟันโหมกระหน่ำ/ฟันขึ้นกดได้ไม่จำกัดในตาเดิน (ไม่นับเป็นการใช้สกิล) · โดน = แต้มสกิลคืน 1 (โอกาส 20% ไม่ได้คืน) · นับ HIT ค้างข้ามเทิร์น · ต้องกดท่าถัดไปภายใน 3 วิ (10 HIT: 2 วิ · 20 HIT: 1.2 วิ) · ศัตรูหลบเพิ่ม 3/6/10/15% (1/10/20/26 HIT) · หมดเวลา/ถูกหลบ = คอมโบหลุด + จบตาเดิน · ท่าเดิม 3 ครั้งติด = ไม่นับ HIT · โดนศัตรูทำให้เสียหาย = คอมโบหลุด · เก็บดาบ = จบตาเดิน คอมโบไม่หลุด · ทุกการฟันความเสียหาย 1 เสมอ · ทุก 10 HIT ฟื้นพลังชีวิต 1 · กดตามลำดับ = ท่าคอมโบ 8 ท่า (📖 คู่มือ) · ศัตรู 1 คนเสียจากเวอจิลได้ไม่เกิน 3 ต่อเทิร์น · 30 HIT: Judgment Cut End เป้าที่กำลังคอมโบ ความเสียหาย 3 (หลบได้ · ไม่ติดเพดาน) แล้วคอมโบเป็น 0 + จบตาเดิน",
    },
    passive2: {
      name: "พายุไม่หยุด",
      desc: "เหลือผู้เล่นแค่เวอจิลกับอีก 1 คน: โดนศัตรูทำให้เสียหายแล้วคอมโบไม่หลุด · ต้นเทิร์นแต้มสกิล +2 และเกราะ +1",
    },
    basic: {
      name: "ฟันโหมกระหน่ำ",
      desc: "ศัตรู 1 คนติดตัว: ฟัน 3 ครั้ง ความเสียหายรวม 1 (หลบได้ · +3 HIT) · เป้าลอย = ฟันกลางอากาศ (เป้าลอยค้าง · จบตาเดินแล้วตบลงพื้น)",
      area: { kind: "target", range: 1, hostile: true },
      cost: 1,
      img: "/characters/vergil/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/vergil.js
    },
    secondary: {
      name: "ฟันขึ้น",
      desc: "ศัตรู 1 คนติดตัว: ความเสียหาย 1 (หลบได้ · +2 HIT) · เป้าลอย 1 เทิร์น (เดินไม่ได้) · เวอจิลลอยตามขึ้นไปฟันต่อกลางอากาศ",
      area: { kind: "target", range: 1, hostile: true },
      cost: 1,
      img: "/characters/vergil/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "Doppelganger",
      desc: "เลือกทิศ แนว 4×1: พุ่งไปข้างหน้า หยุดหน้าศัตรูคนแรกแล้วฟันโหมกระหน่ำเริ่มคอมโบ · 2 เทิร์น: ฟันโหมกระหน่ำ/ฟันขึ้นโดน = เงาฟันตามอีก 1 ครั้ง ความเสียหาย 1 (หลบได้ · +1 HIT) · เงากันคอมโบหลุด 3 ครั้ง (ถูกหลบ/หมดเวลา/โดนตี = คอมโบไม่หลุด ไม่จบตาเดิน)",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 4,
      img: "/characters/vergil/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- โจชัว รอสฟิลด์ (Final Fantasy XVI · เทพไฟ) — Boss — ดู characters/joshua_rosfield.js (GRID_PLAN §7.41) ----------
    //  พลังชีวิต 6 / เกราะ 2 ตามสเปก (ไม่มีโบนัสกลาง — combat.STAT_BONUS_OF) · ตีปกติฟันดาบระยะ 1–3 เป้าเดียว ไม่มีธาตุ
    //  สกิลติดตัว นกเพลิงอมตะ = ร่างนกฟีนิกซ์ (ชุดสกิลทับด้วย skillPub/skillArea/skillHidden ใน characters/joshua_rosfield.js)
    id: "joshua_rosfield",
    gender: "m",
    name: "โจชัว รอสฟิลด์",
    avatar: 0,
    difficulty: "boss",
    unique: true, // เลือกได้คนเดียวต่อเกม (ผู้ใช้ 2026-11-24)
    img: "/characters/joshua_rosfield/joshua.webp",
    mov: 4,
    range: [1, 3],
    passive: {
      name: "นกเพลิงอมตะ",
      desc: "ตายโดยไม่ติดคราบน้ำแข็ง/น้ำ = เกิดใหม่เป็นนกฟีนิกซ์ 1 ครั้ง: พลังชีวิต 20 เกราะ 0 · ล้างสถานะ · ตัว 3×3 บินข้ามทุกอย่าง ไม่โดนผลพื้น ผลักไม่ได้ · เดิน 5 · เผาสนาม (เปลี่ยนแผนที่เผาใหม่) · ตีปกติกรวย 3 ไฟ 2 + ลุกไหม้ 2 · ไม่ถือไพ่ ใช้ไอเทมไม่ได้ · จบเทิร์นแต้มสกิล +2 · ศัตรูโจมตีใส่ = ผู้โจมตีลุกไหม้ 1 · กันตาย 3 ครั้ง (พลังชีวิต 1 + สตั้น จนเทิร์นถัดไป · เทิร์นที่ฟื้นเดินลำดับแรก) · สกิล: เพลิงแห่งชีวิต (1–4 แต้ม ฟื้นตัวเอง) · เพลิงนรก (4 แต้ม · ทุกคนบนแผนที่รวมเพื่อน ไฟ 3 + ลุกไหม้ 3 · คูลดาวน์ 3 เทิร์น)",
    },
    passive2: {
      name: "ลูกชายคนเล็ก รอสฟิลด์",
      desc: "ลุกไหม้บนตัวเองฟื้นพลังชีวิต 1 แทนเสียหาย · ปฏิกิริยาที่มีไฟเกิดบนตัวเอง ยังรับความเสียหาย แล้วฟื้นพลังชีวิต 2 · ตีปกติโดน = เป้าติดลุกไหม้ 1",
    },
    basic: {
      name: "เพื่อปกป้องทุกคน",
      desc: "ธาตุไฟ · เลือกทิศ กรวย 4: ศัตรูทุกคนเสียหาย 1 (ร่างนกเพลิง 2 · หลบได้ · ลดเกราะก่อน) + ลุกไหม้ 2 (คูลดาวน์ 1 เทิร์น)",
      area: { kind: "line", len: 4, width: 1, cone: true, hostile: true },
      cost: 2,
      img: "/characters/joshua_rosfield/skill1.webp",
      instant: true,
      effect: null,
    },
    secondary: {
      name: "พรของนกเพลิง",
      desc: "เลือก 1–3 แต้ม (ร่างนกเพลิง 1–4): ตัวเองหรือ 1 คนในระยะ 3 ฟื้นพลังชีวิตเท่าแต้มที่ใช้ (คูลดาวน์ 1 เทิร์น)",
      area: { kind: "target", range: 3, self: true },
      cost: 1,
      img: "/characters/joshua_rosfield/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "สวมร่างนกเพลิง",
      desc: "ศัตรูทุกคนในระยะเดินรอบตัว ติดลุกไหม้ 2 + คราบไฟ (หลบได้) · 3 เทิร์น: การกระทำของตัวเองที่ทำให้เกิดปฏิกิริยา ติดคราบไฟใส่ผู้โดนต่อทันที · ศัตรูโจมตีใส่ = ผู้โจมตีติดลุกไหม้ 1 · เพื่อปกป้องทุกคนเสียหาย 2 · พรของนกเพลิงใช้ได้ถึง 4 แต้ม (ใช้แล้วยังใช้สกิลอื่นได้อีก 1 ครั้ง)",
      area: { kind: "aoe", range: "mov", hostile: true },
      cost: 4,
      img: "/characters/joshua_rosfield/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ยูกิ มุโต้ — เอาฮา — ดู characters/yugi_muto.js (GRID_PLAN §7.42) ----------
    //  สเปกไม่ระบุค่าพลัง → HP 10 / เกราะ 5 / โจมตี 1 (ค่าฐานกลาง) · ไม่มีท่าไม้ตาย
    id: "yugi_muto",
    gender: "m", // เพศ — ปากหวาน/หนุ่มเจ้าเสน่ห์ของคุเรไน โอโตยะ (characters/_gender.js)
    name: "ยูกิ มุโต้",
    avatar: 0,
    difficulty: "fun",
    img: "/characters/yugi_muto/yugi.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "เครื่องรางพันปี",
      desc: "มีเด็ค 40 ใบ: ชิ้นส่วนเอ็กโซเดีย 5 ใบ (หัว แขนขวา แขนซ้าย ขาขวา ขาซ้าย) + ไหจอมละโมบ 35 ใบ · เริ่มเกมสุ่มขึ้นมือ 5 ใบ · บนมือได้สูงสุด 7 ใบ · สกิลการ์ดใช้รวมกันได้ 5 ครั้งต่อเทิร์น (ไม่นับโควตาสกิล) · ชิ้นส่วนเอ็กโซเดียครบ 5 ชิ้นบนมือ = ชนะเกมทันที",
    },
    basic: {
      name: "ดรอว์ / ทิ้งการ์ดบนมือ",
      desc: "เลือก 1 แบบ · ดรอว์: สุ่มการ์ดจากเด็คขึ้นมือ 1 ใบ (มือเต็ม 7 ใบ = ดรอว์ไม่ได้) · ทิ้ง: เลือกการ์ดบนมือ 1 ใบกลับเข้าเด็ค",
      area: { kind: "self" },
      cost: 1,
      img: "/characters/yugi_muto/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/yugi_muto.js
    },
    secondary: {
      name: "ขอเปิดใช้งาน",
      desc: "เลือกการ์ดบนมือ 1 ใบ · ไหจอมละโมบ: ดรอว์ 2 ใบ (บนมือไม่เกิน 6 ใบ) · ชิ้นส่วนเอ็กโซเดีย: หลบการโจมตีแน่นอน 1 ครั้ง ภายใน 1 เทิร์น · การ์ดที่ใช้กลับเข้าเด็ค",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/yugi_muto/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: null,
  },
  {
    // ---------- Ophy นักเล่นแร่แปรธาตุ — ยาก — ดู characters/ophy.js (GRID_PLAN §7.43) ----------
    //  พลังชีวิต 13 / เกราะ 2 (maxHp/maxArmor ในโมดูล) · พลังงาน 0/8 · ตีปกติปกติไม่มี — ปุ่ม "ยิงยา" (hudActions) แทน
    id: "ophy",
    gender: "f",
    name: "Ophy",
    avatar: 0,
    difficulty: "hard",
    img: "/characters/ophy/ophy.webp",
    cover: "/characters/ophy/standee.webp",
    mov: 4,
    range: [1, 0],
    passive: {
      name: "อัจฉริยะแห่งการเล่นแร่แปรธาตุ",
      desc: "ผลจากปฏิกิริยาธาตุที่ได้รับ −1 (ดาเมจ −1 · สถานะ −1 เทิร์น) · ลุกไหม้/พิษร้าย/น้ำแข็งกัด/ช็อต ทำงาน = 40% ไม่ได้รับผล · Ophy ทำให้เกิดปฏิกิริยา = วัตถุดิบตก 3 ชิ้นในพื้นที่ปฏิกิริยา (อยู่ 3 เทิร์น · ไม่ทับยูนิต/สิ่งกีดขวาง/ของบนพื้น) · ยิงยาแล้วเกิดปฏิกิริยา = เดินพิเศษ 3 ช่อง (ไม่ซ้อน) · ติดคราบอยู่แล้วดื่มยาธาตุทำปฏิกิริยาเอง = ปฏิกิริยาขยาย 5×5 (โดนตัวเองด้วย) · เดินเก็บวัตถุดิบที่ตก = ชิ้นละพลังงาน +2 · วัตถุดิบ: 🌿 เดินทุก 3 ช่อง 85% 1–3 · การ์ดเขียว 1–2 · 🔮 ช่องพลังงานธาตุ 1 · การ์ดฟ้า 1–2 · 💎 สกิล/ยิงยา 45% 1 · การ์ดเหลือง 1 · การ์ดแดงครบ 2 ใบ 1 · 🧬 เสียหาย/ทำให้เสียหาย 85% 1 (สูงสุด 3/เทิร์น) · 💧 จบตาตามแต้มรวม 7–15 = 1 · 16–20 = 2 · 21 = 3 · 👻 ได้รับดีบัฟ 85% 1",
    },
    passive2: {
      name: "ปืนหย่ายย ยิงยา!",
      desc: "ปุ่มยิงยา: เลือกช่องในระยะ 3 · วง 3×3 (ช่องว่างก็ได้) · ใช้ยาในแถวเรียกใช้ตามลำดับ 1–6 แล้ววน (ช่องว่างข้าม) · แถวเรียกใช้ว่าง = น้ำยาตั้งต้น (เริ่มเกม 0 ขวด) · ไม่มีดาเมจ ได้แค่ผลของยา (โดนตัวเองถ้าอยู่ในวง · ศัตรูหลบได้) · ยิงแต่ละครั้งทิ้งการ์ด 1 ใบ (ไม่มีการ์ด = ยิงไม่ได้) · ยิงแล้วไม่จบตาแต่เดินต่อไม่ได้ · ตาละ 1 ครั้ง · ยา 4 ขวดถัดไปลอยบนหัว",
    },
    passive3: {
      name: "กระเป๋าวิเศษเอ๋ย บอกข้าเถิด",
      desc: "กระเป๋า 6×3: เรียกใช้ (ลำดับ 1–6) / กักตุน / วัตถุดิบ · ยาจุรวม 50 ขวด ช่องละ 5 (ยาที่ปรุงได้ซ้อนกองชื่อเดียวกันให้ครบ 5 ก่อน) · วัตถุดิบชื่อเดียวกันสูงสุด 15 · ลากสลับ/แบ่งจำนวน แล้วยืนยัน (คูลดาวน์ 1 เทิร์น) · ดื่มยา (สูงสุด 4 ครั้งต่อเทิร์น · ครั้งละพลังงาน 1) = ผลลงที่ตัวเอง ไม่จบตา ยังเดินได้ · ให้ยาเพื่อนที่ยืนติดกัน = ไอเทมในกระเป๋าเพื่อน",
    },
    basic: {
      name: "ปรุงยา Breeeeewing!",
      desc: "ใส่วัตถุดิบ/น้ำยา 3 อย่างลงหม้อ (สลับตำแหน่งได้) · ถูกสูตร = ได้น้ำยา (35% ไม่เสียของ · สำเร็จติดกันทุก 3 ขวด = ฟื้นพลัง 1 ขั้น) · ผิดสูตร = เสียของ 2 ใน 3 + ระเบิด 3×3 เสียหาย 1 (รวมตัวเอง) ผลักถอย 2 ช่อง + จบตาทันที (ไม่นับโควตาสกิล · ยังเดินได้)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/ophy/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/ophy.js
    },
    secondary: {
      name: "อย่ามากวนดี๊ ออกไป๊!!",
      desc: "Lock in 1 เทิร์น: ถูกเล็ง/โจมตี = โยนยาสวนกลับใส่ผู้กระทำตามลำดับยา (ไม่เกิน 2 ครั้งต่อเทิร์น · ยาหมดไม่โยน) · ครบ 1 เทิร์นโดยไม่เสียหาย = ได้น้ำยาสุ่ม 1 ขวด + วัตถุดิบสุ่ม 3–4 ชิ้น (คูลดาวน์ 2 เทิร์น)",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/ophy/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ทุกอย่างชั้นได้คำนวณไว้แล้ว!",
      desc: "calculated ตานี้: ยิงยาต่อเนื่องได้ไม่จำกัด · ครั้งแรกฟรี (ทิ้งการ์ด 1 ใบ) ครั้งต่อไปครั้งละ 2 พลังงาน (ตายตัว · ไม่ทิ้งการ์ด) · ยิงยาหรือใช้สกิลรองไปแล้วใช้ไม่ได้ (คูลดาวน์ 1 เทิร์น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/ophy/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- ไจกะ ทราบัน — กลาง · มนุษย์ — ดู characters/chaika.js (GRID_PLAN §7.48) ----------
    //  เลือด 10 / เกราะ 5 (ค่าพื้นฐาน) · เดิน 3 · ยิงปกติ 1–4 (ตั้งปืน: แนว 7×1) · กระสุนบรรจุ = ตีปกติครั้งถัดไป
    id: "chaika",
    gender: "f",
    name: "ไจกะ ทราบัน",
    avatar: 0,
    difficulty: "medium",
    img: "/characters/chaika/chaika.jpg",
    mov: 3,
    range: [1, 4],
    passive: {
      name: "เจ้าหญิงแห่งจักรวรรดิที่ล่มสลาย",
      desc: "แต้มสกิลไม่พอ = จ่ายส่วนต่างด้วยเกราะแล้วเลือด 1:1 (เลือดต้องเหลืออย่างน้อย 1) · ได้การ์ดราชินี = ร่ายเวทย์ครั้งถัดไปฟรี และกระสุนไม่หายจากลังเพลิง",
    },
    passive2: {
      name: "กระสุนเวทย์",
      desc: "ยิงธรรมดา (ไม่มีกระสุน) ฟื้นเลือด 1 · กระสุนยิงแทนตีปกติ · ดาเมจกระสุน + บัฟพลังโจมตี · Ripper 🌑 3 เลือดไหล 2 · Boiler 🔥💧 2 · Slugger 🪨 ผลักสุดระยะยิง (ยิงเพื่อนได้) · Commander 🌪️ 3 กว้าง 3 · Intruder ☠️ 2 ช็อต พิษร้าย ฟื้นเลือด · Breaker 🧊 ทลายเกราะ พื้นน้ำแข็ง · Burner 🔥 แนว 8×3 ลุกไหม้ 4 · Tense Air 💨 ผลักเป้าสุดระยะยิง + ถอยหลังยิง · เลือกจุด: Blinder ✨ · Locator 🎯 · Silencer 🔇 · Concealer 👻 (ไม่จบตา เดินใหม่เต็มระยะ) · Tornado 🌀 ดูดรัศมี 5 · Buster 💥 2 ลุกไหม้ กองเพลิง · โหมดเทพ: Annihilator ⚡ 3 · Meraviglios 🌗 5 (คลื่นกว้าง 3 สุดแผนที่ · ยิงแล้วเสีย 3/5 ตายได้) · PVE: ยิงธรรมดา/Slugger/Tense Air 3 · Ripper 10 · Boiler 8 · Commander 8 · Intruder 6 · Buster 8 · Slugger ชนสูงสุด 8 · Annihilator 20 · Meraviglios 30",
    },
    basic: {
      name: "ประจำตำแหน่งกันโดะ",
      desc: "เปิด: เดินไม่ได้ · ระยะยิง 8 · แต้มสกิล +1/เทิร์น · ยิงธรรมดาเป้าเดี่ยว · กระสุนแนวเล็งได้รอบทิศ 360° ยาว 8 · ปุ่มอาวุธสังหารเทพ (3 แต้ม · ระยะสุดแผนที่ · แต้มสกิล +2/เทิร์น · ปิด/ลุก = คูลดาวน์ 3 เทิร์น) · กดอีกครั้ง = ปลด เดินต่อได้ (คูลดาวน์ 1 เทิร์น) · ไม่นับโควตาสกิล",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/chaika/skill1.jpg",
      instant: true,
      effect: null, // จัดการใน characters/chaika.js
    },
    secondary: {
      name: "ร่ายเวทย์",
      desc: "บรรจุกระสุน 1 นัดจากลังเพลิง → ยิงปกติครั้งถัดไปเป็นกระสุนนั้น · ยังไม่ยิง = ถอดเก็บเป็นนัดสำรอง (บรรจุนัดสำรองใหม่ 0 แต้ม)",
      area: { kind: "self" },
      cost: 3,
      img: "/characters/chaika/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ลังเพลิง",
      desc: "สร้างกระสุนที่ไม่มีในลัง 1 นัด: เสีย 1 (เกราะก่อน · ห้ามจนตาย) · กระสุนเทพสร้างฟรี · แบบละ 1 นัด · เริ่มเกมครบ 14 แบบ · ไม่นับโควตาสกิล · ยังเดินได้",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/chaika/chaika_model.webp",
      instant: true,
      effect: null,
    },
  },
  // ไอเซ็น มาโคโตะ — ระดับง่าย (สเปกผู้ใช้ 2026-11-24 · GRID_PLAN §7.44 · characters/aizen_makoto.js)
  {
    id: "aizen_makoto",
    gender: "m",
    name: "ไอเซ็น มาโคโตะ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/aizen_makoto/aizen.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "แบบนี้ไม่เท่ ไม่คูล",
      desc: "ความเสียหายจากการโจมตีปกติที่ได้รับ −1 · ศัตรูทำให้เสียหายด้วยสกิล = แต้มสกิล +1 (ครั้งละ 1 ต่อการใช้สกิล) · ไม่ทำงานระหว่างสิงไคจู",
    },
    basic: {
      name: "จงมาออกมา!!!!!!!!!",
      desc: "อัญเชิญไคจู 1 ตัว เกิดสุ่มบนแผนที่ (ตัว 3×3 · เดิน 4 · พลังชีวิต 5 เกราะ 5 · บอทพุ่งตีศัตรูที่ใกล้สุด ไม่ตีเจ้าของ · ตามไปแผนที่ใหม่) · บนสนามได้ 2 ตัว ตัวเดิมซ้ำไม่ได้ · เร็ดคิง 🪨 ตี 2 กรอบ 3×3 · กริจิโอ โบน 🔥 ตี 1 กรวย 4 ลุกไหม้ 2 · เกลบาสซ่า 🌪️ ตี 2 กรอบ 4×3 ผลักถอยสุดกรอบ ชน +1 · กดตัวที่อยู่บนสนาม = เรียกกลับ (ไม่นับโควตาสกิล) · เรียกกลับ/ตาย = ตัวนั้นคูลดาวน์ 10 เทิร์น",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/aizen_makoto/skill1.webp",
      instant: true,
      effect: null, // จัดการใน characters/aizen_makoto.js
    },
    secondary: {
      name: "เริ่มบทเรียน",
      desc: "เข้าสิงไคจู 1 ตัวที่เรียกออกมา (ไม่จำกัดระยะ) — เดิน/ตี/พลังชีวิต/เกราะ เป็นของไคจู · ร่างไอเซ็นฟื้นพลังชีวิต 1 ต่อเทิร์น · กดอีกครั้ง (0 แต้ม · ไม่นับโควตาสกิล) = ลงจากร่าง · ร่างไคจูล้ม = ไอเซ็นหลุดออกมา ไคจูคูลดาวน์ 10 เทิร์น",
      area: { kind: "self" },
      cost: 2,
      img: "/characters/aizen_makoto/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "ฉันนี่แหละ คืออุลตร้าแมน",
      desc: "เก็บไคจูทั้งหมดกลับเข้าตัว (คูลดาวน์ 5 เทิร์น) แล้วแปลงร่างเป็นอุลตร้าแมนออร์บ ดาร์ก 5 เทิร์น: พลังชีวิตสูงสุด +3 เกราะ +2 (ฟื้นเต็ม · คืนร่างตัดส่วนเกิน) · พลังโจมตี +1 · ตัว 3×3 เดิน 5 · ตีปกติกวาด 3 ช่องหน้าตัว · แต้มสกิล +1 ต่อเทิร์น · ปุ่มสกิลเปลี่ยนเป็น Dark Slash / Orb Calibur / Dark Origium Ray",
      area: { kind: "self" },
      cost: 4,
      img: "/characters/aizen_makoto/skill3.webp",
      instant: true,
      effect: null,
    },
  },
  {
    // ---------- เค็นโซ ซุกะ (Kamen Rider Bake) — ง่าย — ดู characters/kenzo_suga.js (GRID_PLAN §7.45) ----------
    //  พลังชีวิต 10 / เกราะ 5 (ค่าตั้งต้น) · ปุ่มเดียว Bake Magnum (HUD ปืน client/src/screens/hud/BakeMagnum.jsx) · รอง/ท่าไม้ตายไม่มี
    id: "kenzo_suga",
    gender: "m",
    name: "เค็นโซ ซุกะ",
    avatar: 0,
    difficulty: "easy",
    img: "/characters/kenzo_suga/kenzo.webp",
    mov: 4,
    range: [1, 3],
    passive: {
      name: "นักวิทย์อัจฉริยะ",
      desc: "ร่าง Kamen Rider Bake ตีปกติโดน = การกัดกิน +1 (พลังโจมตี −1 ต่อหน่วย สะสมถาวร · ตีปกติและสกิล ไม่รวมปฏิกิริยา · ต้านได้ · ล้างได้)",
    },
    basic: {
      name: "Bake Magnum",
      desc: "แปลงร่าง Kamen Rider Bake / คืนร่างมนุษย์ (ฟรี · ไม่นับโควตาสกิล) · ร่างไรเดอร์: ตีปกติแล้ว 30% ได้ตีอีกครั้ง (เลือกเป้าใหม่ได้) · ตีโดน 30% ผุพัง 2 เทิร์น · ต้นเทิร์นเสียพลังชีวิต 1 (ทะลุเกราะ) · ร่างมนุษย์: แต้มสกิลไม่ฟื้น · ต้นเทิร์นใช้แต้มสกิล 1 ฟื้นพลังชีวิต 1 (ไม่มีแต้ม = ไม่ฟื้น)",
      area: { kind: "self" },
      cost: 0,
      img: "/characters/kenzo_suga/bake_magnum.webp",
      instant: true,
      effect: null, // form "henshin" / "revert" จาก BakeMagnum.jsx
    },
  },
  {
    // ---------- Bamboo-hatted Kim — unique — ดู characters/bamboo_kim.js (GRID_PLAN §7.47 · สเปกผู้ใช้ 2026-12-03) ----------
    //  พลังชีวิต 13 / เกราะ 2 / พลังโจมตี 2 (ในโมดูล) · แต้มสกิล 0/8 · Poise 0/50 · มนุษย์ · กายภาพ · ธาตุปกติ
    id: "bamboo_kim",
    gender: "m",
    name: "Bamboo-hatted Kim",
    avatar: 0,
    difficulty: "medium",
    unique: true, // เลือกได้แค่ 1 คนต่อเกม
    img: "/characters/bamboo_kim/kim.webp",
    mov: 4,
    range: [1, 1],
    passive: {
      name: "วิชาดาบแห่งมาตุภูมิ",
      desc: "Poise 0/50 (คริติคอล 2% ต่อหน่วย ทั้งตีปกติและสกิล) · ต้นเทิร์น Poise +2 · ใช้สกิลพื้นฐานครบ 2 ครั้ง = Poise ต่อเทิร์น +1 (สูงสุด 8) · ทุก 2 เทิร์น Poise −4–10 (สุ่ม) · สร้างความเสียหาย = ฟื้นพลังชีวิต 50% ของความเสียหาย (ปัดขึ้น) · เหลือศัตรูคนเดียว: พลังโจมตี +1 · คริติคอล 10% ดาเมจ +1 · สกิลรอง −1 แต้ม",
    },
    passive2: {
      name: "Yield My Flesh to Claim Their Bones",
      desc: "ครั้งเดียวต่อเกม: พลังชีวิตถึง 0 = ยกเลิกความเสียหายนั้น · พลังชีวิตไม่ต่ำกว่า 1 ตลอดเทิร์นนี้ · Poise 30 ขึ้นไป = เทิร์นถัดไปรับการ์ดไม่ได้แต่เดินลำดับแรก · รีเซ็ตคูลดาวน์ท่าไม้ตาย + ใช้ท่าไม้ตายฟรี 1 ครั้ง",
    },
    passive3: {
      name: "Roll & Roll",
      desc: "เริ่มเกมและทุกครั้งที่ใช้สกิล ทอยเหรียญ (หน้าเหรียญค้างจนทอยใหม่) · หัว: แต้มสกิล +1 · ลูกเต๋าของ Kim +3 · ก้อย: เกราะ +1 · Poise +3 · ทอยลูกเต๋าชนะ = ลบดีบัฟสุ่ม 1 อย่าง 1 ขั้น",
    },
    basic: {
      name: "ชักดาบ & แทงหมุด",
      desc: "ชักดาบ 2 แต้ม / แทงหมุด 3 แต้ม (คูลดาวน์แยก 3 เทิร์น) · Poise +5 / +7 · พุ่ง 4×1 ชนศัตรูคนแรก ทอยลูกเต๋า 20 หน้าแข่ง · ชนะ: ดาเมจตามพลังโจมตี · Poise +3 / +2 · เลือดออก 3 / 2 เทิร์น · แพ้: ดาเมจ −1 · Poise +2 / +0 · เลือดออก 1 เทิร์น",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 2,
      img: "/characters/bamboo_kim/skill1.webp",
      instant: true,
      effect: null, // form "draw" / "pin" — characters/bamboo_kim.js
    },
    secondary: {
      name: "ฟาดฟันลง",
      desc: "เลือกตัวเองหรือคนในกรอบ 5×5 · Poise +8 · ตั้งท่าถึงตาถัดไป (1 ครั้ง): ผู้ที่โจมตีเป้านั้นถูกดึงมาทอยลูกเต๋า 20 หน้าแข่ง · ชนะ: ไม่รับความเสียหาย · พุ่งไปฟันตามพลังโจมตี (คริติคอลได้) · เลือดออก 2 เทิร์น · แพ้: รับความเสียหายตามปกติ (คูลดาวน์ 3 เทิร์น)",
      area: { kind: "target", self: true, cells: [[-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, 0], [-1, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]] },
      cost: 5,
      img: "/characters/bamboo_kim/skill2.webp",
      instant: true,
      effect: null,
    },
    ultimate: {
      name: "เฉือนเนื้อหนังมังสาของตนเพื่อผ่าอัฐิศัตรู",
      desc: "พุ่ง 4×1 ชนศัตรูคนแรก ทอยลูกเต๋า 20 หน้าแข่ง (Poise ทุก 2 หน่วย = ลูกเต๋าของ Kim −1) · Mark Yield My Flesh 2 เทิร์น: โอกาสความเสียหายที่ได้รับเหลือ 1 = Poise × 2% (สูงสุด 80%) · ชนะ: เฉือนเนื้อหนังมังสาของตน ดาเมจตามพลังโจมตี · Poise +5 · เปราะบาง 4 เทิร์น · แพ้: ผ่าอัฐิศัตรู ดาเมจ +1 ทะลุเกราะ · Poise +4 · เลือดออก 2 เทิร์น · เหน็บชา 2 เทิร์น (คูลดาวน์ 5 เทิร์น)",
      area: { kind: "line", len: 4, width: 1, hostile: true },
      cost: 6,
      img: "/characters/bamboo_kim/skill3.webp",
      instant: true,
      effect: null,
    },
  },
];

const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

// สีประจำตำแหน่ง P1-P7 (ตามภาพดีไซน์)
const POSITION_COLORS = {
  1: "#9B4F96", // ม่วง
  2: "#9B2D3A", // แดงเลือดหมู
  3: "#3B82C4", // ฟ้า
  4: "#E5B33B", // เหลือง
  5: "#C0392B", // แดง
  6: "#2E9E4B", // เขียว
  7: "#E86A2B", // ส้ม (ช่องผู้เล่นที่ 7 — patch 2.8)
};

// เวอร์ชัน "สาธารณะ" ส่งให้ client (ตัด effect ภายในออก เหลือชื่อ/คำอธิบาย/ค่าใช้)
function publicRoster() {
  const pub = (s) => (s ? { name: s.name, desc: s.desc, cost: s.cost, img: s.img, ammo: s.ammo, area: s.area || { kind: "self" } } : null);
  return CHARACTERS.map((c) => ({
    id: c.id,
    name: c.rosterName || c.name, // เคท & เอมิลิโกะ: การ์ดเลือกตัวละครใช้ชื่อคู่
    avatar: c.avatar,
    img: c.cover || c.img, // ภาพปก (เคท & เอมิลิโกะ) ใช้แทนบนหน้าเลือกตัวละคร
    locked: !!c.locked,
    hidden: !!c.hidden || !!c.modeOf, // modeOf = โหมดของตัวอื่น (ดิเอโก้ อสูรกายดึกดำบรรพ์) — ไม่ขึ้นเป็นการ์ดแยก
    difficulty: c.difficulty || "easy", // ความยากเดิม (ยังใช้กติกาหมวด Boss ได้ทีละตัว) — หน้าเลือกตัวแบ่งตามเผ่าแล้ว
    race: require("./characters/_race").raceOf(c.id), // เผ่าพันธุ์ (characters/_race.js) — หน้าเลือกตัวแบ่งหมวดตามนี้ (ผู้ใช้ 2026-12-03)
    passive: c.passive ? { name: c.passive.name, desc: c.passive.desc } : null,
    passive2: c.passive2 ? { name: c.passive2.name, desc: c.passive2.desc } : null,
    passive3: c.passive3 ? { name: c.passive3.name, desc: c.passive3.desc } : null, // Ice Spike
    passive4: c.passive4 ? { name: c.passive4.name, desc: c.passive4.desc } : null, // Master
    passive5: c.passive5 ? { name: c.passive5.name, desc: c.passive5.desc } : null,
    basic: pub(c.basic),
    secondary: pub(c.secondary),
    ultimate: pub(c.ultimate),
    // โหมดในหน้าเลือกตัว (นักบินปริศนา: สายลับ/ผู้กอบกู้) — โหมดที่มีร่าง = ชื่อ/รูป/สกิลของร่างนั้นบนแผง
    modes: Array.isArray(c.modes) ? c.modes.map((m) => {
      // โหมดที่เป็นตัวละครอีกตัว (char — ดิเอโก้: อสูรกายดึกดำบรรพ์) = ชื่อการ์ดเดิม + ภาพ/สกิลของตัวนั้น
      const f = (m.char && CHAR_BY_ID[m.char] && { ...CHAR_BY_ID[m.char], name: c.rosterName || c.name, img: CHAR_BY_ID[m.char].cover || CHAR_BY_ID[m.char].img })
        || (m.form && c.forms && c.forms[m.form]);
      return {
        key: m.key, name: m.name,
        ...(f ? {
          charName: f.name, img: f.img,
          passive: f.passive ? { name: f.passive.name, desc: f.passive.desc } : null,
          passive2: f.passive2 ? { name: f.passive2.name, desc: f.passive2.desc } : null,
          passive3: f.passive3 ? { name: f.passive3.name, desc: f.passive3.desc } : null,
          basic: pub(f.basic), secondary: pub(f.secondary), ultimate: pub(f.ultimate),
        } : null),
      };
    }) : undefined,
  }));
}

module.exports = { CHARACTERS, CHAR_BY_ID, POSITION_COLORS, publicRoster };
