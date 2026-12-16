// ระบบธาตุฝั่ง client (ตรงกับ server/element.js · GRID_PLAN §8.7)
//  คราบ = สถานะ elFire / elIce / elBolt / elWater (ส่งมาใน statuses) · ตารางปฏิกิริยามุมขวาบน (ผู้ใช้สั่งให้มีคำบอกผล)
export const ELEMENTS = {
  fire: { icon: "🔥", name: "ไฟ", color: "#ff7a3d" },
  ice: { icon: "❄️", name: "น้ำแข็ง", color: "#8fd8ff" },
  bolt: { icon: "⚡", name: "สายฟ้า", color: "#ffd84a" },
  water: { icon: "💧", name: "น้ำ", color: "#4aa3ff" },
  wind: { icon: "🌪️", name: "ลม", color: "#7fe0b5" },
  // ธาตุใหม่ของ Master (GRID_PLAN §7.34)
  poison: { icon: "☠️", name: "พิษ", color: "#7ddc4a" },
  light: { icon: "✨", name: "แสง", color: "#ffe9a0" },
  dark: { icon: "🌑", name: "มืด", color: "#8a5cff" },
  rock: { icon: "🪨", name: "หิน", color: "#d6aa62" }, // ไม่ติดคราบ · ไม่อยู่ในระเบิดธาตุ
  plant: { icon: "🌿", name: "พืช", color: "#6ec846" }, // ธาตุพืช (ผู้ใช้ 2026-12-08 · แบบ Genshin) — อยู่ในระเบิดธาตุ (ผู้ใช้ 2026-12-08)
};
export const ELEMENT_KEYS = ["fire", "ice", "bolt", "water", "plant", "wind", "poison", "light", "dark"]; // ธาตุที่เลือกใส่ระเบิดธาตุได้
export const PANEL_KEYS = [...ELEMENT_KEYS, "rock"]; // ตารางปฏิกิริยามุมขวาบน (หินไม่อยู่ในระเบิดธาตุ)
export const AURA_STATUS = { elFire: "fire", elIce: "ice", elBolt: "bolt", elWater: "water", elPoison: "poison", elLight: "light", elDark: "dark", elPlant: "plant" };
// คราบธาตุของผู้เล่นจาก statuses (ไม่มี = null)
export function auraOf(p) {
  const st = p && p.statuses;
  if (!st) return null;
  for (const [k, el] of Object.entries(AURA_STATUS)) if ((st[k] || 0) > 0) return el;
  return null;
}
// ตารางปฏิกิริยา (ลำดับตามที่ผู้ใช้เห็นในแบบร่าง) · eff = [ข้อความ, ตัวเลขเน้น] สลับกัน
export const REACTIONS = [
  { key: "burst", a: "fire", b: "ice", name: "ปะทุ", eff: ["ดาเมจเพิ่ม ", "3", " · ศัตรูรอบข้างโดน ", "1"] },
  { key: "blast", a: "fire", b: "bolt", name: "ระเบิด", eff: ["ทุกคนรอบจุดโดน ", "2", " · กระเด็น ", "1", " ช่อง"] },
  { key: "vapor", a: "fire", b: "water", name: "ระเหย", eff: ["ดาเมจเพิ่ม ", "3"] },
  { key: "erode", a: "ice", b: "bolt", name: "กัดเซาะ", eff: ["ดาเมจเพิ่ม ", "1", " · เกราะแตกหมด"] },
  { key: "freeze", a: "ice", b: "water", name: "เยือกแข็ง", eff: ["น้ำแข็งกัด ", "2", " เทิร์น · เดินไม่ได้ ", "1", " เทิร์น"] },
  { key: "conduct", a: "bolt", b: "water", name: "นำไฟฟ้า", eff: ["ดาเมจเพิ่ม ", "2", " ทะลุเกราะ"] },
  { key: "swirl", a: "wind", b: null, name: "พัดพา", eff: ["กระจายธาตุบนตัวเป้าไปรอบตัว ", "2", " ช่อง · เป้าและคนที่โดนพัด เสียหาย ", "1"] },
  { key: "crystal", a: "rock", b: null, name: "ตกผลึก", eff: ["ถูกตรึง ", "1", " เทิร์น · ผู้โจมตีได้โล่ ", "2"] },
  // Master (GRID_PLAN §7.34 · ชื่อผู้ใช้อนุมัติ)
  { key: "fog", a: "poison", b: "fire", name: "หมอกพิษ", eff: ["หมอก 3×3 ", "3", " เทิร์น · ตาบอด · เสียหาย ", "1", "/เทิร์น"] },
  { key: "stir", a: "poison", b: "bolt", name: "กระตุ้น", eff: ["ดาเมจต่อเทิร์น ×", "2", " · ", "3", " เทิร์น"] },
  { key: "spread", a: "poison", b: "wind", name: "กระจายพิษ", eff: ["พิษร้ายติดศัตรูในกรอบ 5×5"] },
  { key: "hole", a: "light", b: "dark", name: "หลุมดำ", eff: ["ดูดเข้ากลาง ", "3", " เทิร์น · ระเบิด ", "3"] },
  { key: "glare", a: "light", b: "light", name: "แสงจ้า", eff: ["ตาบอด · ลบสกิลติดตัว ", "3", " เทิร์น"] },
  // ธาตุพืช 🌿 (server/element.js · แบบ Genshin · ผู้ใช้ 2026-12-08)
  { key: "bloom", a: "plant", b: "water", name: "เบ่งบาน", eff: ["เมล็ด 🌱 ", "2", " เมล็ด · แตกต้นเทิร์นที่ +", "3", " รอบตัวเสียหาย ", "2", " (ฝ่ายเราครึ่งเดียว) · คนละไม่เกิน ", "2", " เมล็ดต่อตา"] },
  { key: "burgeon", a: "plant", b: "fire", icons: "🌱🔥", name: "เบ่งบานเพลิง", eff: ["ไฟจุดเมล็ด (ห่าง ≤ ", "2", ") · ระเบิด ", "2", " รัศมี ", "2", " · คนละไม่เกิน ", "2", " เมล็ดต่อตา"] },
  { key: "hyperbloom", a: "plant", b: "bolt", icons: "🌱⚡", name: "เบ่งบานสะพรั่ง", eff: ["สายฟ้าจุดเมล็ด · พุ่งใส่ศัตรูใกล้สุด (ระยะ ", "5", ") ", "2", " · คนละไม่เกิน ", "2", " เมล็ดต่อตา"] },
  { key: "quicken", a: "plant", b: "bolt", name: "เร่งปฏิกิริยา", eff: ["ดาเมจ ", "+2", " ทันที · ติดสถานะ ", "2", " เทิร์น · โดน ⚡/🌿 ดาเมจเพิ่ม ", "2", " (ตีติดคริ = คูณคริ) · คนละ ", "1", " ครั้งต่อตา"] },
  { key: "burning", a: "plant", b: "fire", name: "เผาไหม้", eff: ["ลุกไหม้ ", "2", " รอบตัว · พุ่มใต้เป้าติดไฟ ลามเทิร์นละ ", "1", " ช่อง (คนบนช่องลุกไหม้ ", "1", ")"] },
];

// ธาตุของสกิลบนหน้าเลือกตัว (ผู้ใช้สั่ง 2026-11-14 "แสดงแค่ไอคอนธาตุ · อันไหนไม่มีไม่ต้องใส่") — ตาม GRID_PLAN §8.7.1
//  key = ช่องสกิลใน roster (passive…passive5 / basic / secondary / ultimate) · ไม่อยู่ในตาราง = ไม่มีธาตุ
const ALL_ICE = ["ice"];
export const SKILL_ELEMENTS = {
  ice_spike: { passive: ALL_ICE, passive2: ALL_ICE, passive3: ALL_ICE, basic: ALL_ICE, secondary: ALL_ICE, ultimate: ALL_ICE },
  emiliko: { secondary: ["water"] }, // ไม้ถูพื้น · แจกันใส่น้ำ
  celine: { passive2: ["plant"], basic: ["ice"], secondary: ["plant", "water", "fire", "bolt", "wind"] }, // พุ่ม = พืช · กำแพงน้ำแข็ง · ดาบเลวิล 4 ธาตุ + เวทย์ไฟ/น้ำ/ไฟฟ้า/ลม (2026-12-08)
  diego_alt: { basic: ["fire"] }, // ไม้ขีด · ระเบิดแอ่งน้ำมัน · กองไฟ
  kensaki_kazuma: { secondary: ["bolt", "fire", "ice", "wind"], ultimate: ["bolt", "fire", "ice", "wind"] }, // การ์ด THUNDER/FIRE/BLIZZARD/TORNADO · Lightning
  trafalgar_law: { ultimate: ["bolt"] }, // Gamma Knife
  roland: { secondary: ["ice"] }, // Emotion A Kiss
  master: { passive3: ["poison", "light"], basic: ["poison", "light"], secondary: ["wind", "light"], ultimate: ["bolt", "dark"] }, // เฟส 1 → เฟส 2
};

// แพ้ทาง/ต้านธาตุของแต่ละเผ่า — สำเนาของ characters/_race.js RACES + RACE_ELEMENTS (เทสต์ tests/race-table-client.test.js เทียบให้ตรง)
//  แพ้ทาง = โดนธาตุนั้นแรงขึ้น +1 · ต้าน = −1 (เหลืออย่างน้อย 1) · แท็บ "เผ่า" ในตารางปฏิกิริยาธาตุ (ผู้ใช้ 2026-12-07)
export const RACE_TABLE = [
  { key: "human", label: "มนุษย์", weak: [], resist: [] },
  { key: "demon", label: "ปีศาจ", weak: ["light", "ice"], resist: ["dark", "fire"] },
  { key: "undead", label: "อันเดด", weak: ["fire", "light"], resist: ["dark", "poison"] },
  { key: "divine", label: "เทพ", weak: ["dark", "poison"], resist: ["light", "wind"] },
  { key: "machine", label: "เครื่องจักร", weak: ["bolt", "water"], resist: ["ice", "poison"] },
  { key: "beast", label: "สัตว์อสูร", weak: ["fire", "poison"], resist: ["wind", "rock"] },
  { key: "spirit", label: "ภูต", weak: ["wind", "rock"], resist: ["water", "ice"] },
  { key: "dragon", label: "มังกร", weak: ["ice", "rock"], resist: ["fire", "bolt"] },
  { key: "nightmare", label: "ฝันร้าย", weak: ["light", "bolt"], resist: ["dark", "poison"] },
];
