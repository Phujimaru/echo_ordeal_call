// ============================================================
//  เผ่าพันธุ์ของตัวละคร (UPGRADE_PLAN.md "ประเภท (เผ่าพันธุ์)" · ตารางเผ่า × ธาตุ)
//  8 เผ่า: มนุษย์ · ปีศาจ · อันเดด · เทพ · เครื่องจักร · สัตว์อสูร · ภูต · มังกร
//  ผู้ใช้กำหนดเอง: ophy = มนุษย์ · ice_spike = ภูต · echo = เทพ · bamboo_kim = มนุษย์ · chaika = มนุษย์
//  ตัวที่เหลือ: Claude เสนอตามที่มาของตัวละคร (ผู้ใช้สั่ง 2026-12-03 "Claude เสนอเผ่าทุกตัว") — ผู้ใช้แก้ได้ที่ไฟล์นี้ไฟล์เดียว
//  ตอนนี้ใช้จัดหมวดหน้าเลือกตัว (แทนระดับความยาก) · ระบบแพ้ทางธาตุยังไม่ได้ต่อเข้า engine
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
];

const RACE_OF = {
  // ผู้ใช้กำหนด
  ophy: "human", ice_spike: "spirit", echo: "divine", bamboo_kim: "human", chaika: "human",
  // มนุษย์
  muimi: "human", sora_otosumi: "human",
  gyro_zeppeli: "human", diego_alt: "human", kate: "human", emiliko: "human", fern: "human",
  trafalgar_law: "human",
  giorno_giovanna: "human", roland: "human",
  midoriya_izuku: "human", naruhodo_ryuichi: "human", armstrong: "human",
  // ปีศาจ — ครึ่งปีศาจ / ร่างกลืนกินของโอเบรอน / บอส Master
  vergil: "demon", oberon_vortigern: "demon", master: "demon",
  // อันเดด — แวมไพร์ / อันเดดแบบ Blade (คิงฟอร์ม) / ออร์ฟน็อค
  dio_brando: "undead", kensaki_kazuma: "undead", inui_takumi: "undead",
  // เครื่องจักร — แอนิมาโทรนิกส์
  freddy_fazbear: "machine", foxy: "machine",
  // ภูต — ราชาภูตโอเบรอน / องค์หญิงดอกไม้ / ร่างเพลิงฟีนิกซ์
  oberon_summer: "spirit", celine: "spirit", joshua_rosfield: "spirit",
  // มังกร — อสูรกายดึกดำบรรพ์ (ไดโนเสาร์)
  diego_dino: "dragon",
};

const raceOf = (id) => RACE_OF[id] || "human";

module.exports = { RACES, RACE_OF, raceOf };
