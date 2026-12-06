// ============================================================
//  ข้อมูลแสดงผลของ 7 ภูมิภาคในระบบ "การเดินทาง" (Journey)
//  ภูมิภาคเปลี่ยนทุก 6 เทิร์น (ต้องตรง AREA_TURNS ใน characters/_journey.js): 1–6 = ภูมิภาค 1 เสมอ แล้วสุ่มจาก 2–7 (server ส่งมาใน state.journey)
//  ใช้ร่วมกันระหว่าง JourneyBackdrop / HUD / ฉากเดินทางบนลูกโลก (oc/intro: MatchIntro, RegionTravel)
//  icon = คีย์ตราสัญลักษณ์เดิม (ตอนนี้ไม่มีที่ใช้แล้ว เก็บไว้เผื่อ HUD)
// ============================================================

export const JOURNEY_AREAS = [
  { id: 1, name: "อาณาจักรแห่งจุดเริ่มต้น", short: "จุดเริ่มต้น", numeral: "I", color: "#e3bd5c", glow: "#ffe6a0", icon: "castle" },
  { id: 2, name: "สวนดอกไม้ทุ่งหญ้าแสนอบอุ่น", short: "ทุ่งดอกไม้", numeral: "II", color: "#f19ab9", glow: "#ffd3e3", icon: "flower" },
  { id: 3, name: "ป่าไม้ต้องสาป", short: "ป่าต้องสาป", numeral: "III", color: "#9dbb5e", glow: "#d6f29a", icon: "tree" },
  { id: 4, name: "คลื่นวงวนน้ำ", short: "วังวนน้ำ", numeral: "IV", color: "#46bfd6", glow: "#a8f1ff", icon: "whirl" },
  { id: 5, name: "ทะเลทรายไม่อาจหวนคืน", short: "ทะเลทราย", numeral: "V", color: "#f0a043", glow: "#ffd79a", icon: "sun" },
  { id: 6, name: "อาณาจักรน้ำแข็ง", short: "แดนน้ำแข็ง", numeral: "VI", color: "#9fd8f5", glow: "#e6f8ff", icon: "snow" },
  { id: 7, name: "จุดสิ้นสุดของโลก", short: "สุดขอบโลก", numeral: "VII", color: "#e0342f", glow: "#ff8a5c", icon: "flame" },
];

// รวมด่านเข้า Origin (ผู้ใช้สั่ง 2026-12-06 — characters/_journey.js REGIONS): ภูมิภาค = เลข area ของกระดาน
//  ด่าน Fodlan 40–44 · Nautilus ชั้น 1–4 46–49 · ทะเลข้อมูล 51 — ชื่อ/สีจาก fodlan/stages.js + nautilus/nautilusMeta.js
//  geo = ตำแหน่งบนลูกโลกของฉากเปลี่ยนภูมิภาค (RegionTravel): Fodlan รอบหมุดเดิม (68, −28) · Nautilus รอบหมุดเดิมกลางทะเล (−64, −18)
export const EXTRA_AREAS = [
  { id: 40, name: "แม่น้ำแอร์มิด", short: "แอร์มิด", numeral: "I", color: "#6fb8c9", glow: "#c8f0ff", geo: { lon: 58, lat: -18 }, stage: 1 },
  { id: 41, name: "เรเมียร์", short: "เรเมียร์", numeral: "II", color: "#8f7bd6", glow: "#d9ccff", geo: { lon: 76, lat: -20 }, stage: 2 },
  { id: 42, name: "ชายฝั่งเดอร์ดริว", short: "เดอร์ดริว", numeral: "III", color: "#e0703a", glow: "#ffc08a", geo: { lon: 82, lat: -34 }, stage: 3 },
  { id: 43, name: "เทือกเขาฟาร์กัส", short: "ฟาร์กัส", numeral: "IV", color: "#a9d4f0", glow: "#ffffff", geo: { lon: 64, lat: -40 }, stage: 4 },
  { id: 44, name: "หลุมศพศักดิ์สิทธิ์", short: "หลุมศพ", numeral: "V", color: "#4fe0a0", glow: "#b8ffd9", geo: { lon: 70, lat: -29 }, stage: 5 },
  { id: 46, name: "แนวปะการังแสงรำไร", short: "แนวปะการัง", numeral: "I", color: "#2fc4c0", glow: "#c8fff6", geo: { lon: -72, lat: -8 }, stage: 7 },
  { id: 47, name: "สุสานเรือรบ", short: "สุสานเรือรบ", numeral: "II", color: "#3f8fb8", glow: "#bfe6ff", geo: { lon: -58, lat: -12 }, stage: 8 },
  { id: 48, name: "หุบปล่องเพลิง", short: "ปล่องเพลิง", numeral: "III", color: "#e0662e", glow: "#ffc79a", geo: { lon: -54, lat: -26 }, stage: 9 },
  { id: 49, name: "นครบาดาลที่สาบสูญ", short: "นครบาดาล", numeral: "IV", color: "#36d6e6", glow: "#d2fbff", geo: { lon: -70, lat: -28 }, stage: 10 },
  { id: 51, name: "ทะเลข้อมูลจินตภาพ", short: "ทะเลข้อมูล", numeral: "∞", color: "#2fd8ea", glow: "#e2fdff", geo: { lon: -62, lat: -38 }, stage: 12 },
];
// ตำแหน่งบนลูกโลกของภูมิภาค Origin 1–7 (ต้องตรงกับ globe/globeCore.js REGION_GEO — ทวีปงอกรอบจุดเหล่านี้)
const ORIGIN_GEO = [
  { lon: 20, lat: 22 }, { lon: 72, lat: 38 }, { lon: 128, lat: -4 }, { lon: 186, lat: 16 },
  { lon: 242, lat: -22 }, { lon: 296, lat: 56 }, { lon: 330, lat: -46 },
];
export const ALL_AREAS = [...JOURNEY_AREAS.map((a, i) => ({ ...a, geo: ORIGIN_GEO[i] })), ...EXTRA_AREAS];
const BY_ID = new Map(ALL_AREAS.map((a) => [a.id, a]));

export const JOURNEY_AREA_COUNT = JOURNEY_AREAS.length;
export const JOURNEY_TURNS_PER_AREA = 6;

/** ภูมิภาคที่รู้จัก (Origin 1–7 · ด่านที่รวมเข้ามา 40+) — ไม่รู้จัก = 1 */
export function clampJourneyArea(area) {
  const a = Math.round(Number(area) || 1);
  return BY_ID.has(a) ? a : 1;
}

export function journeyArea(area) {
  return BY_ID.get(clampJourneyArea(area));
}
/** ภูมิภาค Origin เอง (มีฉากหลัง/สนามประลองของ Origin) */
export const isOriginArea = (area) => Number(area) >= 1 && Number(area) <= JOURNEY_AREA_COUNT;
/** { lon, lat } ของภูมิภาคบนลูกโลก */
export const areaGeo = (area) => journeyArea(area).geo;
