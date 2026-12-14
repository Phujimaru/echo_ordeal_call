// ============================================================
//  เผ่าพันธุ์ของตัวละคร (UPGRADE_PLAN.md "ประเภท (เผ่าพันธุ์)" · ตารางเผ่า × ธาตุ)
//  8 เผ่า: มนุษย์ · ปีศาจ · อันเดด · เทพ · เครื่องจักร · สัตว์อสูร · ภูต · มังกร
//  ผู้ใช้กำหนดเอง: ophy = มนุษย์ · ice_spike = ภูต · echo = เทพ · bamboo_kim = มนุษย์ · chaika = มนุษย์
//  ตัวที่เหลือ: Claude เสนอตามที่มาของตัวละคร (ผู้ใช้สั่ง 2026-12-03 "Claude เสนอเผ่าทุกตัว") — ผู้ใช้แก้ได้ที่ไฟล์นี้ไฟล์เดียว
//  ใช้จัดหมวดหน้าเลือกตัว + แพ้ทางธาตุ (RACE_ELEMENTS → server/element.js typeAdjust)
//  ไฟล์ข้อมูลล้วน (ไม่ require ไฟล์อื่น) — characters.js publicRoster ใส่ race ให้ client
// ============================================================

const RACES = [
  { key: "human", label: "มนุษย์" },
  { key: "demon", label: "ปีศาจ" },
  { key: "undead", label: "อันเดด" },
  { key: "divine", label: "เทพ" },
  { key: "machine", label: "เครื่องจักร" },
  { key: "beast", label: "สัตว์อสูร" },
  { key: "spirit", label: "ภูต" },
  { key: "dragon", label: "มังกร" },
  { key: "nightmare", label: "ฝันร้าย" }, // เผ่าที่ 9 (ผู้ใช้ 2026-12-14 — โทคิซากิ คุรุมิ)
];

const RACE_OF = {
  // ผู้ใช้กำหนด
  ophy: "human", ice_spike: "spirit", echo: "divine", bamboo_kim: "human", chaika: "human", tokisaki_kurumi: "nightmare",
  // มนุษย์
  muimi: "human",
  gyro_zeppeli: "human", diego_alt: "human", kate: "human", emiliko: "human", fern: "human",
  trafalgar_law: "human",
  giorno_giovanna: "human", roland: "human",
  midoriya_izuku: "human", naruhodo_ryuichi: "human", armstrong: "human",
  // ปีศาจ — บอส Master
  master: "demon",
  // อันเดด — แวมไพร์ / อันเดดแบบ Blade (คิงฟอร์ม) / ออร์ฟน็อค
  dio_brando: "undead", kensaki_kazuma: "undead",
  // เครื่องจักร — แอนิมาโทรนิกส์
  foxy: "machine",
  // ภูต — องค์หญิงดอกไม้ / ร่างเพลิงฟีนิกซ์
  celine: "spirit", joshua_rosfield: "spirit",
  // มังกร — อสูรกายดึกดำบรรพ์ (ไดโนเสาร์)
  diego_dino: "dragon",
};

const raceOf = (id) => RACE_OF[id] || "human";

// แพ้ทาง/ต้านธาตุของแต่ละเผ่า (UPGRADE_PLAN ตารางเผ่า × ธาตุ) — ผู้ใช้ 2026-12-06: ไม่ใช้ตัวคูณ %
//  แพ้ทาง (เดิม แพ้หนัก ×2 + แพ้ ×1.5 รวมกัน) = โดนแรงขึ้น +1 · ต้าน = −1 (เหลืออย่างน้อย 1)
//  เฉพาะการโจมตี/สกิล/ปฏิกิริยา — ดาเมจต่อเทิร์นจากสถานะไม่โดน · คอลัมน์ "ต้านสถานะ" ยังไม่ได้ต่อ (มีแค่ภูตต้านตรึง)
const RACE_ELEMENTS = {
  human: { weak: [], resist: [] },
  demon: { weak: ["light", "ice"], resist: ["dark", "fire"] },
  undead: { weak: ["fire", "light"], resist: ["dark", "poison"] },
  divine: { weak: ["dark", "poison"], resist: ["light", "wind"] },
  machine: { weak: ["bolt", "water"], resist: ["ice", "poison"] },
  beast: { weak: ["fire", "poison"], resist: ["wind", "rock"] },
  spirit: { weak: ["wind", "rock"], resist: ["water", "ice"] },
  dragon: { weak: ["ice", "rock"], resist: ["fire", "bolt"] },
  nightmare: { weak: ["light", "bolt"], resist: ["dark", "poison"] }, // ฝันร้าย (ผู้ใช้ 2026-12-14): แพ้ แสง/สายฟ้า · ต้าน มืด/พิษ
};

module.exports = { RACES, RACE_OF, raceOf, RACE_ELEMENTS };
