// ข้อมูลไอเทมฝั่ง client (ชื่อ/ไอคอน/คำอธิบาย) — ต้องตรงกับ server/shop.js
import { POTIONS as OPHY_POTIONS, potImg as ophyPotImg } from "./ophy.js";
const SHOP_ITEM_INFO = {
  // ไอเทมช่วงจั่วไพ่ (ยาโชคลาภ · ยาเปลี่ยนสีการ์ด · กรรไกรตัดไพ่) — เปิดกระเป๋าใช้ช่วงจั่ว ก่อนกด "พอ" (ผู้ใช้สั่ง 2026-11-08) · ตาเดินกดใช้ไม่ได้
  cardColor: { icon: "🎨", label: () => "ยาเปลี่ยนสีการ์ด", short: "เปลี่ยนสีการ์ด 1 ใบ", desc: "ตาตัวเอง: เลือกการ์ดเลข 1 ใบในมือ แล้วเปลี่ยนเป็นสีที่ต้องการ" },
  fortune: { icon: "🍀", label: () => "ยาโชคลาภ", short: "รับการ์ดถัดไปได้ 19–21", desc: "ได้รับโชคลาภ +2 หน่วย — รับการ์ดครั้งถัดไปจะปรับใบที่ได้ให้แต้มรวมตกช่วง 19-21 แล้วหน่วยนั้นหายไป" },
  cardCut: { icon: "✂️", label: () => "กรรไกรตัดไพ่", short: "ตัดไพ่ใบล่าสุด", desc: "ตาตัวเอง: ตัดไพ่ใบล่าสุดในมือออก ลงกองทิ้ง" },
  resist: { icon: "🛡️", label: () => "ยาต้านสถานะ", short: "กันสถานะ 2 เทิร์น", desc: "ต้านสถานะผิดปกติทุกประเภท 2 เทิร์น (ป้องกันล่วงหน้าเท่านั้น ไม่ใช่ยารักษา)" },
  cleanse: { icon: "💧", label: () => "ยาล้างสถานะ", short: "ล้างสถานะ 1 ขั้น", desc: "เลือกสถานะผิดปกติ 1 อย่างบนตัว แล้วลดลง 1 ขั้น (หมดขั้น = หาย)" },
  // วงจรพลังงาน: ถังแต้มสกิล ชาร์จเอง +1/เทิร์น เก็บได้ 5 · ถอนเท่าที่เลือก (it.charge)
  battery: { icon: "🔋", label: () => "วงจรพลังงาน", shortOf: (it) => `แต้มสกิล ${it.charge ?? 0}/${BATTERY_MAX}`, desc: "ชาร์จแต้มสกิล +1 ทุกจบเทิร์น เก็บได้สูงสุด 5 · เลือกจำนวนที่จะถอนออกมาใช้ได้เอง" },
  // ผลึก (ถาวรทั้งแมตช์) / รองเท้าวายุ — ผู้ใช้สั่ง 2026-11-08
  lifeCrystal: { icon: "💗", label: () => "ผลึกชีวิต", short: "พลังชีวิตสูงสุด +1", desc: "พลังชีวิตสูงสุด +1 ถาวรทั้งแมตช์ และฟื้นพลังชีวิต 1" },
  armorCrystal: { icon: "💠", label: () => "ผลึกเกราะ", short: "เกราะสูงสุด +1", desc: "เกราะสูงสุด +1 ถาวรทั้งแมตช์ และฟื้นเกราะ 1" },
  windBoots: { icon: "👟", label: () => "รองเท้าวายุ", short: "เดิน +2 ตานี้", desc: "ระยะเดินตานี้ +2 · ใช้แล้วยังเดินได้ (ต้องใช้ก่อนใช้สกิล/ไอเทมอื่น/ซื้อของ)" },
  // ระเบิดธาตุ (โรงช่างลุงเริง · ผู้ใช้สั่ง 2026-11-14 · GRID_PLAN §8.7): เลือกธาตุตอนโยน · วง 3×3 · ระยะเดินปกติ
  elemBomb: { icon: "💣", label: () => "ระเบิดธาตุ", short: "3×3", desc: "" },
  armor: { icon: "🔧", label: (it) => `ยาฟื้นเกราะ +${it.value}`, short: "ฟื้นเกราะ", desc: "ฟื้นเกราะทันที" },
  // ร้านปรับ 2026-12-06: ยาเร่ง (ร้านยา) · ขนนกฟีนิกซ์ (พ่อค้าเร่ — อยู่ในกระเป๋า ทำงานเอง)
  haste: { icon: "⏩", label: () => "ยาเร่ง", short: "เทิร์นหน้าความเร็ว +5", desc: "ความเร็ว +5 ในลำดับเดินเทิร์นถัดไป" },
  telegraph: { icon: "📨", label: () => "โทรเลข", short: "เปิดร้านจากระยะไกล", desc: "เปิดร้านไหนก็ได้บนแผนที่ (เดินต่อไม่ได้เหมือนเปิดร้านจริง) · เปิดดูไม่เสีย · ซื้อครั้งแรกของการเปิด = ใช้ 1 ใบ" },
  phoenix: { icon: "🔥", label: () => "ขนนกฟีนิกซ์", short: "กันตาย 1 ครั้ง", desc: "อยู่ในกระเป๋า: ครั้งถัดไปที่ตาย รอดด้วยพลังชีวิต 1" },
  // เครื่องราง (server/charms.js): สวมทันที 2 ช่อง แยกจากกระเป๋า · ถาวรทั้งแมตช์
  charmTravel: { icon: "🧭", charm: true, label: () => "เครื่องรางนักเดินทาง", short: "ระยะเดิน +1", desc: "ระยะเดิน +1 ถาวร" },
  charmFeather: { icon: "🪶", charm: true, label: () => "เครื่องรางขนนก", short: "หลบหลีก +10%", desc: "หลบหลีกการโจมตีและสกิล +10%" },
  charmSwift: { icon: "⚡", charm: true, label: () => "เครื่องรางสายฟ้า", short: "ความเร็ว +3", desc: "ความเร็วในลำดับเดิน +3 ทุกเทิร์น" },
  charmThorn: { icon: "🌵", charm: true, label: () => "เครื่องรางหนาม", short: "โดนตีประชิด สะท้อน 1", desc: "ศัตรูตีปกติโดนจากระยะประชิด = ผู้ตีเสียหาย 1" },
  charmSoul: { icon: "👻", charm: true, label: () => "เครื่องรางวิญญาณ", short: "สังหาร ฟื้นพลังชีวิต 3", desc: "สังหารผู้เล่น = ฟื้นพลังชีวิต 3" },
  charmGuard: { icon: "🛡️", charm: true, label: () => "เครื่องรางโล่", short: "ครั้งแรกของเทิร์น −1", desc: "ความเสียหายครั้งแรกที่ได้รับจากศัตรูในแต่ละเทิร์น −1" },
  charmHunter: { icon: "🎯", charm: true, label: () => "เครื่องรางนักล่า", short: "ใส่เป้าเลือดไม่เกินครึ่ง +1", desc: "ทำความเสียหายใส่ศัตรูที่พลังชีวิตไม่เกินครึ่ง +1" },
  charmLuck: { icon: "🪙", charm: true, label: () => "เครื่องรางโชคลาภ", short: "จบเทิร์นเหรียญ +1", desc: "จบเทิร์นได้เหรียญ +1" },
  charmMend: { icon: "🌿", charm: true, label: () => "เครื่องรางเยียวยา", short: "เลือดไม่ถึงครึ่ง ฟื้น 1/เทิร์น", desc: "จบเทิร์นพลังชีวิตไม่ถึงครึ่ง = ฟื้นพลังชีวิต 1" },
  // คบเพลิง — ขายเฉพาะ Fodlan ด่าน II เรเมียร์ (server/fodlan/stage2.js · ป่าหมอก)
  torch: { icon: "🔥", label: () => "คบเพลิง", short: "มองทะลุหมอก 4 ช่อง", desc: "ปักบนช่องที่ยืน — ทุกคนมองทะลุหมอกรอบคบเพลิง 4 ช่อง (นับแบบการเดิน) จนเปลี่ยนแผนที่ · ศัตรูตีดับได้" },
  // ผักกิซาล — ขายเฉพาะสนาม Eos (server/fodlan/stage6.js useGysahl · GRID_PLAN §8.6)
  barricade: { icon: "🧱", label: () => "กำแพงไม้", short: "มอนผ่านไม่ได้ · ทน 3", desc: "วางช่องข้างตัว · มอนผ่านไม่ได้ · ทน 3 · ถือได้ 2" },
  eosRevive: { icon: "🪶", label: () => "ขนนกคืนชีพ", short: "ฟื้นเพื่อนที่ร่าง · ไม่นับการล้ม", desc: "ยืนติดร่างเพื่อน · ฟื้นทันที เลือดครึ่ง · ชีวิตทีมคืน 1" },
  pillarWard: { icon: "🛡️", label: () => "เกราะเสา", short: "โล่เสา +1 (สูงสุด 2)", desc: "ยืนติดเสาที่ยึด · โล่ +1 (สูงสุด 2) · รับการตีแทนรอย" },
  // ถังออกซิเจนสำรอง — ขายเฉพาะร้านเรือ Nautilus (server/fodlan/nautilusO2.js useTank · GRID_PLAN §8.9)
  o2Tank: { icon: "🫧", label: () => "ถังออกซิเจนสำรอง", short: "ออกซิเจน +5", desc: "" },
  whaleBait: { icon: "🥩", label: () => "เหยื่อล่อทาลัสซา", short: "ระยะ 4", desc: "" },
  gysahl: { icon: "🥬", label: () => "ผักกิซาล", short: "เรียกโชโกโบะ", desc: "โชโกโบะว่างมาข้างตัว · ศัตรูขี่ในระยะ 4 = ตกนก" },
  // ขนมปัง — ของประจำตัวเอมิลิโกะ (เคท & เอมิลิโกะ · ไม่กินช่องกระเป๋า · ทิ้งไม่ได้)
  kebread: { icon: "🍞", img: "/characters/kate_emiliko/bread.jpg", label: (it) => `ขนมปัง ×${it.uses ?? 0}`, short: "พลังชีวิต +2 · เกราะ +1 · ล้างดีบัฟ 1 ขั้น", desc: "เอมิลิโกะกินเอง หรือป้อนเคทที่ยืนติดกัน — ฟื้นพลังชีวิต 2 เกราะ 1 และล้างดีบัฟ 1 ขั้น · ใช้แล้วเอมิลิโกะเดินต่อและโจมตีไม่ได้ในตานี้" },
  // หัวใจ — ท่าไม้ตาย Mess ของทราฟาก้า ลอว์ (กินช่องกระเป๋า · ใช้ = บีบ · ทิ้ง = คืนเจ้าของ · ready = เทิร์นนี้ยังไม่ได้บีบดวงนี้)
  lawHeart: { icon: "🫀", label: (it) => `หัวใจ · ${it.targetName || "?"}`, shortOf: (it) => `ความเสียหาย 2 · ${it.uses ?? 0}/3`, desc: "บีบหัวใจ: เจ้าของหัวใจเสียหาย 2 (เกราะรับก่อน) ไม่ว่าอยู่ไกลแค่ไหน · ดวงละ 1 ครั้งต่อเทิร์น · ใช้แล้วเดินไม่ได้อีก" },
  // น้ำยาที่ Ophy มอบให้ (characters/ophy.js) — ดื่ม = ผลของน้ำยาที่ตัวเอง · น้ำยาวาร์ปเลือกช่องในระยะ 4
  ophyPotion: { icon: "🧪", imgOf: (it) => ophyPotImg(it.potion), label: (it) => (OPHY_POTIONS[it.potion] || { name: "น้ำยา" }).name, short: "ดื่ม", desc: "" },
  // ธนู Requiem — ของประจำโจรุโน่ (ใช้ = จบตาทันที · it.cd = คูลดาวน์หลังคืนร่าง)
  giornoArrow: { icon: "🏹", img: "/characters/giorno_giovanna/req_arrow.webp", label: () => "ธนู Requiem", short: "แปลงร่าง 50/50", descOf: (it) => `จบตาทันที · ตาถัดไปสุ่ม 50/50: แปลงร่าง Gold Experience Requiem 3 เทิร์น หรือตายทันที · คูลดาวน์ 5 เทิร์นหลังคืนร่าง${it.cd > 0 ? ` · เหลือคูลดาวน์ ${it.cd} เทิร์น` : ""}` },
};
export const DRAW_ITEM_TYPES = ["fortune", "cardColor", "cardCut"];
// ภาพเครื่องราง (SVG วาดเอง — client/src/assets/charms/<ชนิด>.svg · ผู้ใช้ 2026-12-06: ไม่ใช้ไอคอนสำเร็จรูป)
// + ภาพไอเทมทุกชิ้น (client/src/assets/items/<ชนิด>.svg) — ของที่มีภาพอยู่แล้ว (ขนมปัง/ธนู/น้ำยา Ophy) ใช้ภาพเดิม
const CHARM_ART = import.meta.glob(["../assets/charms/*.svg", "../assets/items/*.svg"], { eager: true, query: "?url", import: "default" });
for (const [p, url] of Object.entries(CHARM_ART)) {
  const type = p.split("/").pop().replace(".svg", "");
  const info = SHOP_ITEM_INFO[type];
  if (info && !info.img && !info.imgOf) info.img = url;
}
export const CHARM_SLOTS = 2; // ตรงกับ server/charms.js CHARM_SLOTS
export const isCharmType = (type) => !!(SHOP_ITEM_INFO[type] && SHOP_ITEM_INFO[type].charm);
export const BATTERY_MAX = 5; // ตรงกับ server/constants.js BATTERY_MAX

export function shopInfoOf(it) {
  const base = SHOP_ITEM_INFO[it.type] || { icon: "✦", label: () => "สินค้า", desc: "" };
  // imgOf/descOf/shortOf: ไอเทมที่หน้าตา/คำอธิบายขึ้นกับข้อมูลในตัวไอเทมเอง
  // short = คำอธิบายย่อ (ร้าน/กระเป๋าแบบใหม่ · กฎ "ไม่มีข้อความอธิบายยาว") · desc = ฉบับเต็ม (ชี้ค้างดูได้)
  return { ...base, img: base.imgOf ? base.imgOf(it) : base.img, desc: base.descOf ? base.descOf(it) : base.desc, short: base.shortOf ? base.shortOf(it) : (base.short || "") };
}
