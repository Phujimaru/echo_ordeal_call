// state จำลองของระบบกระดาน (GRID_PLAN.md) สำหรับหน้า dev ?hud=1&game=1 — รูปเดียวกับ server/view.js buildStateFor
//  buildMockState(opts) = สร้าง state ตามฉาก · simulateEmit(state, ev, payload) = จำลองผลของ socket.emit บางตัว
//  ไฟล์นี้เป็นฟังก์ชันล้วน (ไม่แตะ React/socket) — แผนที่/ระยะ/ถอยใช้ boardRules.js ตัวเดียวกับ server
import * as Rules from "../../board/boardRules.js";

// ---------- ข้อมูลคงที่ (คัดจาก characters.js / characters/_journey.js / server/constants.js) ----------
const KE = "/characters/kate_emiliko";
const IMG = {
  muimi: "/characters/muimi/muimi.webp",
  oberon_summer: "/characters/oberon(summer)/oberon_summer.webp",
  kate: `${KE}/kate.webp`,
  emiliko: `${KE}/emiliko.webp`,
};
const SKILL_COST_MAX = 8;
const BASE_MOV = 4; // มุยมิ/โอเบรอน เดิน 4 (GRID_PLAN §5)

// รูปสาธารณะของตัวละคร (เหมือน pub() ใน view.js — range "mov" แปลงเป็นตัวเลขแล้ว)
const CHARS = {
  muimi: {
    id: "muimi", name: "มุยมิ", img: IMG.muimi,
    passive: { name: "ใจที่ไม่ยอมแพ้", desc: "ระหว่าง “ดาบสะบั้น” ตีปกติแต่ละครั้งยืดสถานะ +1 เทิร์น" },
    passive2: null,
    basic: {
      name: "เสบียงฉุกเฉิน", cost: 0, ammo: 2, img: "/characters/muimi/muimi_skill1.webp", area: { kind: "self" },
      desc: "ไม่นับเป็นการใช้สกิล · 1 ครั้ง/เทิร์น รวม 2 ครั้งต่อเกม: ฟื้นพลังชีวิต 2 และแต้มสกิล 2",
    },
    secondary: {
      name: "ดาบสนิม", cost: 4, img: "/characters/muimi/muimi_skill2.png", area: { kind: "self" },
      desc: "ได้ “ดาบเก่าๆ” 3 เทิร์น · ตีปกติฟื้นพลังชีวิต 1 และแต้มสกิล 1 · ใช้ไม่ได้ระหว่าง “ดาบสะบั้น”",
    },
    ultimate: {
      name: "ดาบสะบั้นหอคอยสวรรค์", cost: 8, img: "/characters/muimi/muimi_skill3.webp", area: { kind: "line", len: 4, width: 3 },
      desc: "เลือกทิศ: ได้ “ดาบสะบั้น” 2 เทิร์น (โจมตีพื้นฐาน +1 · ตีปกติฟื้นพลังชีวิต 2) แล้วปล่อยคลื่นดาบแนว 4×3 ใส่ศัตรูทุกคนในแนว เท่าพลังโจมตี +3 (เกราะรับก่อน · หลบได้ · ไม่โดนเพื่อน) · ได้ต้านสถานะผิดปกติ 3 เทิร์น · ใช้ไม่ได้ระหว่าง “ดาบเก่าๆ” · หมดแล้วรอ 3 เทิร์นถึงใช้ซ้ำได้",
    },
  },
  oberon_summer: {
    id: "oberon_summer", name: "โอเบรอน (ฤดูร้อน)", img: IMG.oberon_summer,
    passive: { name: "หน้าไหว้หลังหลอก", desc: "จบเทิร์นที่ไม่ถูกโจมตีเลย (ถูกเลือกเป็นเป้าก็นับ แม้หลบได้) ได้แต้มสกิล +1 และเหรียญ +1" },
    passive2: null,
    basic: {
      name: "ม่านแห่งราตรี", cost: 2, img: "/characters/oberon/oberon_skill1.jpg", area: { kind: "aoe", range: BASE_MOV, self: true },
      desc: "ทุกคนในระยะรอบตัวเท่าระยะเดิน (รวมตัวเอง) โจมตี +1 นาน 3 เทิร์น และฟื้นพลังชีวิต 1 · โหมด duo/trio เฉพาะตัวเองและเพื่อนร่วมทีม · กดซ้ำไม่ได้ระหว่างผลยังอยู่",
    },
    secondary: {
      name: "นกจาบยามเช้า", cost: 4, img: "/characters/oberon/oberon_skill2.jpg", area: { kind: "target", range: BASE_MOV, self: true },
      desc: "ยังใช้สกิลอื่นได้อีก 1 ครั้ง: 1 คนในระยะเดิน (รวมตัวเอง) ฟื้นพลังชีวิต 5 ได้ต้านสถานะผิดปกติ 2 เทิร์น และล้างสถานะผิดปกติล่าสุด 1 อย่าง · ต้นเทิร์นหน้าเป้าเสียพลังชีวิต 2 ไม่สนเกราะ (ต้านไม่ได้)",
    },
    ultimate: {
      name: "จุดจบของความฝัน", cost: 4, img: "/characters/oberon/oberon_skill3_morning.webp", area: { kind: "target", range: BASE_MOV, self: true },
      desc: "คูลดาวน์ 5 เทิร์น: 1 คนในระยะเดิน (รวมตัวเอง) โจมตี +4 จนจบตาเดินถัดไปของเป้า · จากนั้นขึ้นเทิร์นใหม่เป้าสตั้น 3 เทิร์น (ต้านได้)",
    },
  },
};

// ระบบคู่ (?duo=1): เรา = เคท + ตัวที่สอง เอมิลิโกะ (characters/kate_emiliko.js — ปุ่มรองแบบหลายตัวเลือก)
const MIRROR = { name: "กระจกเงา", cost: 0, img: `${KE}/mirror.jpg`, area: { kind: "self" }, desc: "" };
const REVIVE = { name: "ตื่นขึ้นอีกครั้ง", cost: 6, img: `${KE}/revive.jpg`, area: { kind: "self" }, desc: "" };
CHARS.kate = {
  id: "kate", name: "เคท", img: IMG.kate, passive: { name: "เงาในพายุเขม่า", desc: "" }, passive2: { name: "เคท & เอมิลิโกะ", desc: "" },
  basic: MIRROR,
  secondary: {
    name: "เขม่าควัน", cost: 0, img: `${KE}/whip.jpg`, area: { kind: "self" }, desc: "",
    choices: [
      { key: "whip", name: "แส้เขม่า", img: `${KE}/whip.jpg`, cost: 2, area: { kind: "target", range: 3 } },
      { key: "hold", name: "ดาบเขม่า", img: `${KE}/sword.png`, cost: 0, area: { kind: "self" } },
      { key: "give", name: "ส่งดาบเขม่า", img: `${KE}/sword.png`, cost: 0, area: { kind: "target", range: 4 } },
      { key: "wings", name: "ปีกเขม่า", img: `${KE}/wings.jpg`, cost: 4, area: { kind: "line", len: 4, width: 1 } },
    ],
  },
  ultimate: { name: "ระบำเขม่า", cost: 6, img: `${KE}/storm.avif`, area: { kind: "tile", range: 4, place: "any" }, desc: "" },
};
const WEAPON_CHOICES = [
  { key: "mop", name: "ไม้ถูพื้น", img: `${KE}/mop.jpg`, desc: "เดินเข้าพื้นเปียก ไถลจนสุดแนว ชนศัตรูเสียหาย 2 · ทางที่ไถลผ่านแห้ง" },
  { key: "vase", name: "แจกันใส่น้ำ", img: `${KE}/vase.jpg`, desc: "ตีปกติผลักเป้า 3 ช่อง (ชนเสียหาย 1) · ทางที่ถูกผลักเป็นพื้นเปียก" },
  { key: "vacuum", name: "เครื่องดูดฝุ่น", img: `${KE}/vacuum.jpg`, desc: "ระยะตี 3 · ความเสียหายเท่าระยะ (บัฟไม่ได้) · ดูดเป้ามาติดตัว · 5 ครั้งต่อเกม หมดแล้วกลับเป็นไม้ถูพื้น", left: 5 },
];
CHARS.emiliko = {
  id: "emiliko", name: "เอมิลิโกะ", img: IMG.emiliko, passive: { name: "กำลังใจเต็มเปี่ยม", desc: "" }, passive2: { name: "เคท & เอมิลิโกะ", desc: "" },
  basic: MIRROR,
  secondary: {
    name: "เครื่องมือทำความสะอาด", cost: 0, img: `${KE}/tools.jpg`, area: { kind: "self" }, desc: "",
    choices: WEAPON_CHOICES.map((w) => ({ ...w, cost: 0, area: { kind: "self" }, active: w.key === "mop" })),
  },
  ultimate: { name: "ร่าเริงสุดๆ", cost: 6, img: `${KE}/cheer.jpg`, area: { kind: "line", len: 4, width: 3 }, desc: "" },
};

// ฟันนี่ วาเลนไทน์ (GRID_PLAN §7.13 · ?scn=valentine / valclone) — ปุ่มสกิลใช้ภาพปกจนกว่าผู้ใช้ส่งไอคอน
IMG.funny_valentine = "/characters/funny_valentine/valentine.webp";
// "รู้จักตัวเองอย่างแท้จริง": กรอบ 3×3 เริ่มช่องติดตัว ทั้ง 4 ทิศ (รวมกัน) — รูปเดียวกับ area.cells ที่ server ส่ง
const KNOW_CELLS = (() => {
  const out = new Map();
  for (const [ax, ay] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    for (let i = 1; i <= 3; i++) for (let j = -1; j <= 1; j++) {
      const dx = ax ? ax * i : j, dy = ay ? ay * i : j;
      out.set(`${dx},${dy}`, [dx, dy]);
    }
  }
  return [...out.values()];
})();
const VAL_GUN = { kind: "line", len: 5, width: 1 };
const VAL_BASIC = { name: "หลบสายตา", cost: 4, img: IMG.funny_valentine, area: { kind: "self" }, desc: "" };
CHARS.funny_valentine = {
  id: "funny_valentine", name: "ฟันนี่ วาเลนไทน์", img: IMG.funny_valentine,
  passive: { name: "สันติภาพและความยุติธรรม", desc: "" }, passive2: null,
  basic: VAL_BASIC,
  secondary: {
    name: "ปืนแห่งสันติภาพ", cost: 0, img: IMG.funny_valentine, area: VAL_GUN, desc: "",
    choices: [1, 2, 3].map((n) => ({ key: `s${n}`, name: `${n} นัด`, img: IMG.funny_valentine, cost: 0, area: VAL_GUN, desc: `ยิงแนว 5 ช่อง ${n} นัด โดนคนแรกในแนว นัดละ 1` })),
  },
  ultimate: {
    name: "ธงชาติแห่งสันติภาพ", cost: 4, img: IMG.funny_valentine, area: { kind: "self" }, desc: "",
    choices: [
      { key: "parallel", name: "จงปลาบปลื้ม", img: IMG.funny_valentine, cost: 6, area: { kind: "line", len: 4, width: 3 }, desc: "ศัตรูในแนว 4×3 กับตัวเองไปกระดานคู่ขนาน · ศัตรูแต่ละคนได้ตัวที่เหมือนกัน ชนกัน = เสีย 4" },
      { key: "selves", name: "แด่ตัวฉันทุกคน", img: IMG.funny_valentine, cost: 6, area: { kind: "self" }, desc: "เรียกวาเลนไทน์อีก 3 ตัว เลือด 1 เกราะ 1 ตีปกติ 1 · อยู่ 2 เทิร์น" },
      { key: "know", name: "รู้จักตัวเองอย่างแท้จริง", img: IMG.funny_valentine, cost: 4, area: { kind: "target", cells: KNOW_CELLS }, desc: "ตัวที่เหมือนศัตรู 1 คนโผล่ ชนกัน = ดาเมจ 2 ทะลุเกราะ" },
      { key: "justice", name: "ความยุติธรรมไม่มีวันตาย", img: IMG.funny_valentine, cost: 4, area: { kind: "self" }, desc: "สุ่มพลังชีวิต 2–4 เกราะ 1–3 แต้มสกิล 2–5 · ล้างสถานะทั้งหมด" },
    ],
  },
};

// การเดินทาง 7 ภูมิภาค (characters/_journey.js AREAS)
const AREAS = [
  { name: "อาณาจักรแห่งจุดเริ่มต้น", passive: null, day: "จบเทิร์นเลขคู่ ได้แต้มสกิลเพิ่ม +1", night: "ทุกเทิร์นสุ่มสกิลพื้นฐานหรือสกิลรองของแต่ละคนให้ใช้แต้มเพิ่มขึ้น +1 (ไม่รวมท่าไม้ตาย)" },
  { name: "สวนดอกไม้ทุ่งหญ้าแสนอบอุ่น", passive: null, day: "จบเทิร์นมีโอกาส 30% ได้ไอเทมราคาไม่เกิน 5 เหรียญฟรี 1 ชิ้น", night: "ร้านค้ามายาซื้อได้ช่องละ 3 ชิ้น" },
  { name: "ป่าไม้ต้องสาป", passive: "ทุกสกิลใช้แต้มเพิ่มขึ้น +1 (เพดาน 8 แต้มเหมือนเดิม)", day: "โจมตีปกติพลาด 40% แต่ถ้าโดนแรงขึ้น +1 · สกิลที่เลือกศัตรูเป็นเป้าหมายพลาด 25% (พลาดได้แต้มคืน) — \"แม่นยำ\" ไม่พลาด", night: "ลุกไหม้ / เลือดไหล / พิษร้าย มีโอกาส 50% แรงขึ้น +1 ทุกครั้งที่ออกฤทธิ์" },
  { name: "คลื่นวงวนน้ำ", passive: "จบเทิร์นได้เหรียญเพิ่ม +1", day: "ร้านค้ามายาสุ่มเฉพาะสินค้าราคา 5 เหรียญขึ้นไป", night: "จบเทิร์นมีโอกาส 25% เสีย 2 เหรียญ — มีไม่พอจะเสียเท่าที่มีและโดนความเสียหาย 1" },
  { name: "ทะเลทรายไม่อาจหวนคืน", passive: "เกราะฟื้น +1 ทุกเทิร์น", day: "จบเทิร์นโดนความเสียหาย 1 (ลดเกราะก่อน)", night: "ใช้สกิลได้แต้มคืน 2 (ไม่เกินแต้มที่จ่ายจริง)" },
  { name: "อาณาจักรน้ำแข็ง", passive: "เกราะฟื้น +1 ทุกเทิร์น", day: "โจมตีปกติมีโอกาส 20% คริติคอล ×2 (ตัวละครที่มีอัตราคริอยู่แล้ว ได้อัตราคริเพิ่ม +20% แทน — ยังคูณ ×2 เท่าเดิม)", night: "จบเทิร์นมีโอกาส 15% ติดสตั้น 1 เทิร์น (ไม่โดนซ้ำเทิร์นติดกัน · ต้านสถานะกันได้)" },
  { name: "จุดสิ้นสุดของโลก", passive: "เกราะฟื้น +1 ทุกเทิร์น · จบเทิร์นได้แต้มสกิลเพิ่ม +1", day: "จบเทิร์นโดนความเสียหาย 1 (ลดเกราะก่อน) และมีโอกาส 50% ติดผุพัง 1 เทิร์น", night: "พลังโจมตีของทุกคน +1" },
];

// สีประจำตำแหน่ง (characters.js POSITION_COLORS)
const POSITION_COLORS = { 1: "#9B4F96", 2: "#9B2D3A", 3: "#3B82C4", 4: "#E5B33B", 5: "#C0392B", 6: "#2E9E4B", 7: "#E86A2B" };

// ผู้เล่น 5 คน (p0 = เรา) — ตำแหน่งอยู่บนช่องพื้นของแผนที่ภูมิภาค I (ไม่ทับสิ่งกีดขวาง/จุดฟื้นฟู)
//  ทีม (โหมด duo): A = เรา + ต้นกล้า · B = ฟ้าใส + มิวมิว · C = บอส
const ROSTER = [
  { id: "p0", name: "เรา", char: "muimi", position: 1, pos: { x: 5, y: 7 }, hp: 5, armor: 2, sp: 5, gold: 9, team: "A",
    cards: [{ value: 2, color: "red" }, { value: 1, color: "blue" }, { value: 3, color: "red" }, { value: 4, color: "blue" }, { value: 6, color: "red" }, { value: 3, color: "blue" }], score: 19, statuses: { atkUp: 2 }, statusAmt: { atkUp: 1 } },
  { id: "p1", name: "ฟ้าใส", char: "oberon_summer", position: 2, pos: { x: 9, y: 7 }, hp: 6, armor: 1, sp: 3, gold: 6, team: "B",
    cards: [{ value: 10, color: "green" }, { value: 9, color: "yellow" }], score: 19, statuses: { burn: 1, elWater: 2 }, statusAmt: {} }, // คราบน้ำ (ระบบธาตุ — ดูเอฟเฟกต์บนหมาก)
  { id: "p2", name: "ต้นกล้า", char: "muimi", position: 3, pos: { x: 3, y: 4 }, hp: 7, armor: 3, sp: 2, gold: 4, team: "A",
    cards: [{ value: 6, color: "yellow" }, { value: 8, color: "red" }], score: 14, statuses: {}, statusAmt: {} },
  { id: "p3", name: "มิวมิว", char: "oberon_summer", position: 4, pos: { x: 12, y: 9 }, hp: 3, armor: 0, sp: 7, gold: 12, team: "B",
    cards: [{ value: 10, color: "blue" }, { value: 3, color: "green" }, { value: 8, color: "blue" }], score: 21, statuses: { poison: 2, elFire: 2 }, statusAmt: {} }, // คราบไฟ
  { id: "p4", name: "บอส", char: "muimi", position: 5, pos: { x: 10, y: 4 }, hp: 4, armor: 2, sp: 1, gold: 2, team: "C",
    cards: [{ value: 4, color: "red" }, { value: 8, color: "green" }], score: 12, statuses: {}, statusAmt: {} },
];
const ME = "p0";
// ระบบการ์ดใหม่ (server/deck.js): ชุดสีของแต่ละคน { red, yellow, b21 } (เทิร์นที่เหลือ) · บอส = ไพ่แตกเทิร์นก่อน (สตันเทิร์นนี้)
const CARD_SETS = { p0: { red: 2, yellow: 0, b21: 1 }, p3: { red: 0, yellow: 0, b21: 2 } };
const STUNNED = new Set(["p4"]);
const CAP = 21;
const sumOf = (cards) => (cards || []).reduce((n, c) => n + (c.value || 0), 0);
// ชุดสีที่กดได้ (deck.setOptions): สีที่มีการ์ดไม่ติดชุด ≥ 3 ใบ · แดง/เหลืองที่ทำงานอยู่ = กดซ้ำไม่ได้
function setOptionsOf(cards, sets) {
  return ["red", "blue", "green", "yellow"].filter((color) => {
    if ((color === "red" || color === "yellow") && (sets[color] || 0) > 0) return false;
    return (cards || []).filter((c) => c.color === color && !c.set).length >= 3;
  });
}
// มือเปลี่ยนแล้วคำนวณช่องที่ server ส่งใหม่ (view.js): ความเร็ว · รับได้ไหม · ชุดสีที่กดได้
export function syncHand(p) {
  if (!p || !Array.isArray(p.cards)) return p;
  const sets = p.cardSets || (p.cardSets = { red: 0, yellow: 0, b21: 0 });
  for (const color of ["red", "yellow"]) {
    if (sets[color] > 0 && p.cards.filter((c) => c.set === color).length < 3) { sets[color] = 0; for (const c of p.cards) if (c.set === color) delete c.set; }
  }
  p.cardCount = p.cards.length;
  p.score = sumOf(p.cards);
  p.speed = p.score;
  p.canTake = p.score < CAP;
  p.setOptions = setOptionsOf(p.cards, sets);
  return p;
}

// ร้านค้ามายา: ของทุกชนิดช่องละ 1 · จำนวนที่ซื้อได้ต่อช่อง 2–5 (รูปเดียวกับ server/shop.js openShop + id/stock/sold)
// ร้าน 3 ร้าน (state.shops) — ของตามชนิดร้าน · SOLD = "kind:i" ที่ขายหมดแล้ว (ซื้อครบ stockBase)
const SHOP_ROLL = {
  apoth: [
    { type: "fortune", price: 5, stockBase: 3 },
    { type: "cardColor", price: 5, stockBase: 2 },
    { type: "cardCut", price: 5, stockBase: 4 },
    { type: "armor", value: 1, price: 3, stockBase: 5 },
    { type: "cleanse", price: 3, stockBase: 3 },
    { type: "resist", price: 5, stockBase: 2 },
  ],
  forge: [
    { type: "windBoots", price: 4, stockBase: 4 },
    { type: "battery", price: 15, stockBase: 2 },
  ],
  cara: [
    { type: "lifeCrystal", price: 15, stockBase: 2 },
    { type: "armorCrystal", price: 15, stockBase: 3 },
  ],
};
const SOLD = new Set(["apoth:1"]);
const SHOP_DIM = { apoth: [1, 1], forge: [1, 1], cara: [2, 1], capsule: [1, 1] }; // ร้านปกติ 1×1 · พ่อค้าเร่ 2×1 (server/shop.js SHOP_DIMS)

// กระเป๋าของเรา (5 ช่อง — รูปเดียวกับ p.inventory ใน server/shop.js)
const MY_BAG = [
  { uid: "inv_battery", type: "battery", price: 15, charge: 3 },
  { uid: "inv_resist", type: "resist", price: 5 },
  { uid: "inv_armor", type: "armor", value: 1, price: 3 },
  { uid: "inv_color", type: "cardColor", price: 5 }, // ไอเทมช่วงจั่ว (เปิดกระเป๋าใช้ช่วงจั่ว)
  { uid: "inv_cut", type: "cardCut", price: 5 },
  { uid: "inv_bomb", type: "elemBomb", price: 5 }, // ระเบิดธาตุ (GRID_PLAN §8.7)
];

// ---------- ฉาก ----------
// key ใน URL (?scn=) → คำอธิบายบนแถบ dev
export const SCENARIOS = [
  { id: "order", label: "ลำดับเดิน" },
  { id: "my", label: "ตาเรา (ยังไม่เดิน)" },
  { id: "moved", label: "ตาเรา (เดินแล้ว)" },
  { id: "other", label: "ตาคนอื่น" },
  { id: "attack", label: "ตี + สวน + ถอย" },
  { id: "collide", label: "ตี + สวน + ชน" },
  { id: "valentine", label: "วาเลนไทน์ หลบสายตา" },
  { id: "valclone", label: "วาเลนไทน์ ร่างแยก" },
];

let attackSeq = 0;

const clone = (o) => (typeof structuredClone === "function" ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
const samePos = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
const teamMode = (s) => s.gameMode === "duo" || s.gameMode === "trio";
const isAlly = (s, a, b) => teamMode(s) && !!a.teamId && a.teamId === b.teamId;

// แผนที่แบบที่ boardPublic() ส่ง (heal เป็น array) — ภูมิภาคที่ยังไม่มีแผนที่ใช้ของภูมิภาค I ไปก่อน (mapOf)
function boardPublic(area) {
  const m = Rules.mapOf(area);
  return { area, cols: m.cols, rows: m.rows, terrain: m.terrain, heal: [...m.heal], spawns: m.spawns, shopSpots: m.shopSpots };
}

// เทิร์นที่ตรงกับภูมิภาค + กลางวัน/กลางคืน (ภูมิภาคละ 6 เทิร์น · สลับวัน/คืนทุก 3 เทิร์น) — [กลางวัน, กลางคืน]
const ROUND_FOR = { 1: [2, 5], 2: [8, 11], 3: [14, 17], 4: [20, 23], 5: [26, 29], 6: [32, 35], 7: [38, 41] };
function roundFor(area, night) {
  return ROUND_FOR[area][night ? 1 : 0];
}

// พลังโจมตีปกติแบบคร่าวๆ (ฐาน 1 + โจมตีขึ้น) — ใช้แทน estimateAttackOn ของ server
function atkOf(p) {
  return 1 + ((p.statuses && p.statuses.atkUp > 0) ? (p.statusAmt.atkUp || 1) : 0);
}

// คาดการณ์ผลการตีปกติของคนที่กำลังเดิน (view.js forecastFor — เห็นเฉพาะเจ้าของตา)
function forecastFor(s, viewerId) {
  const viewer = s.players.find((p) => p.id === viewerId);
  if (!viewer || !viewer.alive || s.gameState !== "ACTION" || s.actorId !== viewer.id) return null;
  const out = {};
  for (const t of s.players) {
    if (t.id === viewer.id || !t.alive || !t.pos || isAlly(s, viewer, t) || (t.dim || null) !== (viewer.dim || null)) continue;
    out[t.id] = { dmg: atkOf(viewer), back: atkOf(t) };
  }
  return out;
}

// ref = คนที่เดิน: นับเฉพาะคนชั้นมิติเดียวกัน (วาเลนไทน์ — action.boardUnits)
function units(s, ref) {
  const dim = ref ? ref.dim || null : null;
  return s.players.filter((p) => p.alive && p.pos && (p.dim || null) === dim)
    .map((p) => ({ id: p.id, x: p.pos.x, y: p.pos.y, alive: true, teamId: p.summon && p.summon.kind === "double" ? null : p.teamId || null }));
}
function shopTiles(sh) {
  const w = sh.w || sh.size || 1, h = sh.h || sh.size || 1, out = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push({ x: sh.x + dx, y: sh.y + dy });
  return out;
}
// ระยะจากกล่อง a ถึงร้าน = ระยะถึงช่องที่ใกล้สุดของร้าน
const shopGap = (a, sh) => Math.min(...shopTiles(sh).map((t) => Rules.dist(a, { ...t, size: 1 })));
function blockedOf(s) {
  if (!s.shops || !s.shops.length) return null;
  return new Set(s.shops.flatMap((sh) => shopTiles(sh).map((t) => Rules.key(t.x, t.y))));
}
// หาที่ตั้งร้าน w×h: พื้นว่างครบทุกช่อง (ไม่มีสิ่งกีดขวาง/จุดฟื้นฟู/คนยืน) ไม่ทับร้านอื่น (เว้น 1 ช่อง) · near = ต้องติดกล่องนี้ (ระยะ 1)
function fitShop(s, taken, near, [W, H] = [1, 1]) {
  const map = Rules.mapOf(s.board.area);
  const ok = (x, y) => {
    for (let dy = 0; dy < H; dy++) for (let dx = 0; dx < W; dx++) {
      const tx = x + dx, ty = y + dy;
      if (!Rules.inBounds(map, tx, ty) || Rules.isObstacle(map, tx, ty) || Rules.isHeal(map, tx, ty)) return false;
      if (s.players.some((p) => p.alive && p.pos && Rules.covers({ ...p.pos, size: p.size || 1 }, tx, ty))) return false;
    }
    const me = { x, y, w: W, h: H };
    return taken.every((o) => Math.min(...shopTiles(me).map((t) => shopGap({ ...t, size: 1 }, o))) >= 2);
  };
  const cand = [...(map.shopSpots || [])];
  for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) cand.push({ x, y });
  return cand.find((c) => ok(c.x, c.y) && (!near || shopGap(near, { x: c.x, y: c.y, w: W, h: H }) === 1)) || null;
}
function mockShops(s, round, nearMe, nearKind = "apoth") {
  const out = [];
  // ร้านเรือ Nautilus (?shop=1&shopKind=nautilus): ร้านเดียว ของทุกร้านติดแท็บ (server/shop.js) + ของเฉพาะเรือ
  if (nearKind === "nautilus") {
    const pos = fitShop(s, out, nearMe, [1, 1]) || fitShop(s, out, null, [1, 1]);
    if (!pos) return out;
    const ship = [{ type: "o2Tank", price: 3, stockBase: 3, tab: "ship" }, { type: "whaleBait", price: 4, stockBase: 2, tab: "ship" }];
    const all = [...ship, ...["apoth", "forge", "cara"].flatMap((t) => SHOP_ROLL[t].map((it) => ({ ...it, tab: t })))];
    out.push({ id: "nautilus", kind: "nautilus", name: "นอติลุส", x: pos.x, y: pos.y, w: 1, h: 1, turnsLeft: 0, building: true,
      items: all.map((it, i) => ({ id: `nautilus_${i}`, type: it.type, tab: it.tab, price: it.price, ...(it.value != null ? { value: it.value } : {}), stock: it.stockBase, stockMax: it.stockBase, sold: false, closed: false })) });
    return out;
  }
  const kinds = nearKind === "capsule" ? ["capsule", "apoth", "forge", "cara"] : ["apoth", "forge", "cara"];
  for (const kind of kinds) {
    const dim = SHOP_DIM[kind] || [1, 1];
    const pos = fitShop(s, out, kind === nearKind ? nearMe : null, dim) || fitShop(s, out, null, dim);
    if (!pos) continue;
    const id = `shop_${kind}_${Math.ceil(round / 5)}`;
    out.push({
      id, kind, x: pos.x, y: pos.y, w: dim[0], h: dim[1], turnsLeft: 5 - ((round - 1) % 5),
      items: (SHOP_ROLL[kind] || [...SHOP_ROLL.apoth, ...SHOP_ROLL.forge, ...SHOP_ROLL.cara]).map((it, i) => {
        const sold = SOLD.has(`${kind}:${i}`);
        return { id: `${id}_${i}`, type: it.type, price: it.price, ...(it.value != null ? { value: it.value } : {}), stock: sold ? 0 : it.stockBase, stockMax: it.stockBase, sold, closed: false };
      }),
    });
  }
  return out;
}

// ช่องว่างติดตัวเรา (ไว้วางร้าน "ติดเรา") — ลองล่าง/ซ้าย/ขวา/บน
function freeNeighbor(s, pos) {
  const map = Rules.mapOf(s.board.area);
  for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
    const x = pos.x + dx, y = pos.y + dy;
    if (Rules.isObstacle(map, x, y) || Rules.isHeal(map, x, y)) continue;
    if (s.players.some((p) => p.alive && samePos(p.pos, { x, y }))) continue;
    return { x, y };
  }
  return null;
}

// ผู้เล่น 1 คนในรูปของ view.js
function playerPublic(r, o) {
  const mine = r.id === ME;
  const revealAll = true; // ระบบการ์ดใหม่: ไม่มีช่วงจั่ว — ความเร็วเห็นทุกคน
  const teamReveal = o.team && r.team === "A"; // เพื่อนร่วมทีมเห็นแต้มกันตลอด
  const show = mine || revealAll || teamReveal;
  const ch = clone(CHARS[r.char]);
  // ภาษีราคาสกิล: ป่าไม้ต้องสาป +1 ทุกสกิล · ภูมิภาค I กลางคืนสุ่มสกิลพื้นฐาน/รอง +1 (ให้เราโดนสกิลรอง — ป้ายแดงบนปุ่ม)
  for (const tier of ["basic", "secondary", "ultimate"]) {
    let c = ch[tier].cost;
    if (o.area === 3) c += 1;
    if (o.area === 1 && o.night && tier === "secondary") c += 1;
    ch[tier].cost = Math.min(SKILL_COST_MAX, c);
  }
  const bust = false; // ไพ่แตกทันทีตอนเกิน 21 — มือที่ค้างเกินไม่มีแล้ว
  const sets = clone(CARD_SETS[r.id] || { red: 0, yellow: 0, b21: 0 });
  const myCards = clone(r.cards);
  for (const color of ["red", "yellow"]) {
    if (!mine || !(sets[color] > 0)) continue;
    let k = 0;
    for (const c of myCards) if (k < 3 && c.color === color) { c.set = color; k++; }
    if (k < 3) sets[color] = 0;
  }
  return {
    id: r.id, name: r.name, avatar: 0, img: IMG[r.char], position: r.position,
    color: POSITION_COLORS[r.position], teamId: o.team ? r.team : null, teamConfirmed: !!o.team,
    skillLocks: undefined, modeVote: null,
    locked: true,
    busted: show ? bust : false,
    result: null,
    cardCount: r.cards.length,
    cards: mine ? myCards : null,
    score: show ? r.score : null,
    // ระบบการ์ดใหม่ (view.js): ความเร็ว · ไพ่แตกรอสตัน · Joker · ชุดสี · ปุ่มรับการ์ด (ของเราเท่านั้น)
    speed: r.score,
    bustNext: false,
    jokerNext: false,
    cardSets: sets,
    holdsCards: true,
    takeCard: mine ? true : undefined,
    canTake: mine ? r.score < CAP : undefined,
    cardTaken: mine ? false : undefined,
    setOptions: mine ? setOptionsOf(myCards, sets) : undefined,
    strikeTiers: mine ? { basic: false, secondary: false, ultimate: true } : undefined,
    hp: r.hp, maxHp: 7, armor: r.armor, maxArmor: 3,
    shield: 0, tempHp: 0, skillPoints: r.sp, qte: undefined, maxSkill: 8,
    gold: r.gold, goldMax: 30,
    inventory: mine ? clone(MY_BAG) : null,
    // ?acts=N = ปุ่มพิเศษ N อัน (ดูการจัดวางปุ่มคำสั่ง)
    actions: mine && typeof location !== "undefined" && Number(new URLSearchParams(location.search).get("acts")) > 0 ? [["fd:mount", "🐤", "ขี่"], ["fd:seize", "🔷", "ยึด"], ["fd:lights", "💡", "สาดไฟ (อีก 3)"], ["fd:fix", "🔧", "ซ่อมรถ"], ["fd:supply", "📦", "ขนของ"]].slice(0, Number(new URLSearchParams(location.search).get("acts"))).map(([key, icon, name]) => ({ key, icon, name })) : undefined,
    muimiEmergencyUses: r.char === "muimi" ? 2 : undefined,
    muimiEmergencyMax: r.char === "muimi" ? 2 : undefined,
    muimiEmergencyUsed: r.char === "muimi" ? false : undefined,
    muimiUltCd: mine ? 0 : undefined,
    atCap: r.score >= 21,
    skillUsed: false, ready: false, connected: true, alive: true,
    statuses: { ...r.statuses, ...(STUNNED.has(r.id) ? { stun: 1 } : {}) }, statusAmt: { ...r.statusAmt },
    character: ch,
    dmgHp: 0, dmgArmor: 0, gainedSkill: 0, wasAttacked: false,
    pos: { ...r.pos }, mov: BASE_MOV, baseMov: BASE_MOV, range: [1, 1],
  };
}

// ลำดับเดิน (ระบบการ์ดใหม่ — action.turnOrderOf): ความเร็วมากก่อน · เท่ากัน = การ์ดน้อยใบกว่าก่อน
function orderOf(players) {
  return [...players].filter((p) => !p.duoOf && !p.summon).sort((a, b) => (b.speed || 0) - (a.speed || 0) || (a.cardCount || 0) - (b.cardCount || 0)).map((p) => p.id);
}

// สมุดการ์ด 43 ใบ + ใบไหนถูกจั่วไปแล้ว (= การ์ดในมือทุกคน)
function ledger() {
  const drawn = new Set(ROSTER.flatMap((r) => r.cards.map((c) => `${c.value}-${c.color}`)));
  const out = [];
  for (let v = 1; v <= 10; v++) for (const color of ["red", "blue", "green", "yellow"]) out.push({ value: v, color, drawn: drawn.has(`${v}-${color}`) });
  out.push({ special: "king", drawn: false }, { special: "queen", drawn: false }, { special: "joker", drawn: false });
  return out;
}

// ระบบคู่ (?duo=1): ตัวที่สอง "p0~duo" (เอมิลิโกะ) ข้างเรา + พื้นเปียก 3 ช่อง · corpse=1 = เคทล้ม (ร่างค้าง · คุมเอมิลิโกะ)
//  masked=1 = เราติด "มืดบอด" (หมากคนอื่นขาวล้วน · ไม่มีลำดับเดิน)
function addDuo(s, opts) {
  const me = s.players.find((p) => p.id === ME);
  const map = Rules.mapOf(s.board.area);
  const free = (x, y) => !Rules.isObstacle(map, x, y) && !Rules.isHeal(map, x, y) && !s.players.some((p) => samePos(p.pos, { x, y }));
  const at = freeNeighbor(s, me.pos) || { x: me.pos.x, y: me.pos.y + 1 };
  const emi = {
    ...clone(me), id: `${ME}~duo`, name: "เอมิลิโกะ", img: IMG.emiliko, duoOf: ME, duoWith: null,
    character: clone(CHARS.emiliko), pos: at, hp: 3, maxHp: 3, armor: 2, maxArmor: 2, mov: 3, baseMov: 3, locked: true, statuses: {}, statusAmt: {},
  };
  me.duoWith = emi.id;
  me.hp = 3; me.maxHp = 3; me.maxArmor = 2; me.maxSkill = 16; me.skillPoints = 10;
  emi.maxSkill = 16; emi.skillPoints = 10;
  s.players.splice(1, 0, emi);
  s.controlId = ME;
  // พื้นเปียก: แถวว่าง 3 ช่องใต้/เหนือเรา
  const wet = [];
  for (const dy of [2, -2, 3, -3]) {
    const y = me.pos.y + dy, row = [-1, 0, 1].map((dx) => ({ x: me.pos.x + dx, y }));
    if (row.every((t) => free(t.x, t.y))) { wet.push(...row); break; }
  }
  s.board.special = { ...(s.board.special || {}) };
  for (const t of wet) s.board.special[Rules.key(t.x, t.y)] = "wet";
  s.board.wet = wet;
  if (opts.corpse) {
    me.corpse = { ...me.pos }; me.alive = false; me.pos = null; me.hp = 0; me.armor = 0;
    emi.character.basic = REVIVE;
    s.controlId = emi.id;
  }
  if (opts.masked) {
    s.masked = true;
    for (const p of s.players) if (p.id !== ME && p.duoOf !== ME) Object.assign(p, { masked: true, name: "", img: null, color: "#ffffff" });
  }
}

// วาเลนไทน์ (?scn=valentine / valclone): เรา = วาเลนไทน์ (ตีปกติ [1, 2]) · ตัวที่เหมือนกันของบอส (กระดานหลัก) · มิวมิว + ตัวที่เหมือนกันอยู่กระดานคู่ขนาน
//  valentine = อยู่ในมิติหลบสายตา (ธงปักที่ช่องที่เข้า · ทุกคนเป็นภาพโปร่ง · เดินทะลุ) · valclone = คุมร่างแยกตัวที่ 2 (ตัวจริง + ร่างแรกเดินแล้ว)
function addValentine(s, scn) {
  const byId = (id) => s.players.find((p) => p.id === id);
  const me = byId(ME), boss = byId("p4"), miu = byId("p3");
  Object.assign(me, { range: [1, 2], hp: 6, maxHp: 7, armor: 3, maxArmor: 3, skillPoints: 6, dim: null, summon: null, muimiEmergencyUses: undefined, muimiEmergencyMax: undefined, muimiEmergencyUsed: undefined });
  me.valentine = { ammo: 2, ammoMax: 3, reloadCd: 0, veil: null, veilCd: 0, ultCd: { parallel: 2, selves: 0, know: 0, justice: 0 }, parallel: null };
  const ult = me.character.ultimate;
  for (const c of ult.choices) { const cd = me.valentine.ultCd[c.key] || 0; if (cd > 0) Object.assign(c, { locked: true, left: cd }); }
  me.character.secondary.choices = me.character.secondary.choices.map((c, i) => (i + 1 > me.valentine.ammo ? { ...c, locked: true } : c));
  s.board.valentine = { flags: [] };
  const lookLike = (t, id, at, dim) => ({
    ...clone(t), id, cards: null, cardCount: 0, score: null, inventory: null, skillLocks: undefined, teamId: null, duoOf: undefined,
    hp: 3, maxHp: 3, armor: 2, maxArmor: 2, mov: 5, baseMov: 5, range: [1, 1], statuses: {}, statusAmt: {}, pos: at, dim: dim || null,
    summon: { kind: "double", ownerId: ME, look: t.id, targetId: t.id },
  });
  // บอส (กระดานหลัก) มีตัวที่เหมือนกันห่าง 2 ช่อง · มิวมิว + ตัวเหมือนอยู่กระดานคู่ขนาน
  boss.pos = { x: 9, y: 10 };
  const par = `par:${ME}:1`;
  miu.dim = par;
  s.players.push(lookLike(boss, `${ME}~s4`, { x: 7, y: 8 }));
  s.players.push(lookLike(miu, `${ME}~s5`, { x: 12, y: 7 }, par));
  if (scn === "valentine") {
    s.board.valentine.flags.push({ x: me.pos.x, y: me.pos.y, ownerId: ME });
    me.dim = `veil:${ME}`;
    me.valentine.veil = { left: 2 };
    me.character.basic = { ...VAL_BASIC, cost: 0, active: true };
    // ในมิติ: ใช้ได้แค่ เดิน / กดออก / ความยุติธรรมไม่มีวันตาย (server ล็อกปืน + ท่าไม้ตายแบบอื่น)
    me.skillLocks = { basic: { free: true }, secondary: { locked: true } };
    for (const c of ult.choices) if (c.key !== "justice") c.locked = true;
    return;
  }
  // ร่างแยก 3 ตัวรอบตัวจริง: ตัวจริง + ร่างแรกเดินแล้ว · คุมร่างที่ 2 (ไม่มีสกิล/ไอเทม · แต้มสกิลร่วม)
  me.valentine.ultCd.selves = 3;
  for (const c of ult.choices) if (c.key === "selves") Object.assign(c, { locked: true, left: 3 });
  const spots = [{ x: 6, y: 9 }, { x: 4, y: 7 }, { x: 6, y: 8 }];
  spots.forEach((at, i) => {
    s.players.splice(1 + i, 0, {
      ...clone(me), id: `${ME}~s${i + 1}`, duoOf: ME, cards: null, cardCount: 0, valentine: undefined,
      hp: 1, maxHp: 1, armor: 1, maxArmor: 1, pos: at, dim: null, statuses: {}, statusAmt: {},
      summon: { kind: "clone", ownerId: ME, until: s.roundNumber + 1 },
      skillLocks: { basic: { locked: true }, secondary: { locked: true }, ultimate: { locked: true } },
    });
  });
}

// ตั้งตาเดินให้ actorId (ACTION ยังไม่เดิน)
function startTurn(s, actorId) {
  const a = s.players.find((p) => p.id === actorId);
  s.gameState = "ACTION";
  s.actorId = actorId;
  s.duo = a.duoOf || a.duoWith ? { ownerId: a.duoOf || a.id, done: [] } : null;
  s.action = { from: { ...a.pos }, moved: false, locked: false, path: null };
  s.attack = null;
  s.log = [];
  s.timeLeft = 60;
  s.forecast = forecastFor(s, s.controlId || s.youId);
  return s;
}

// ลงความเสียหาย: เกราะรับก่อน แล้วค่อยพลังชีวิต (dealMixed)
function dealMixed(p, n) {
  const a = Math.min(p.armor, n);
  p.armor -= a;
  p.hp = Math.max(0, p.hp - (n - a));
  if (p.hp <= 0) { p.alive = false; p.pos = null; }
}
function strikeCard(by, target, dmg) {
  return {
    byId: by.id, targetId: target.id, byName: by.name, byImg: by.img, byColor: by.color,
    byAttackSound: by.character.id === "muimi" ? "muimi_normal_hit" : undefined,
    targetName: target.name, targetImg: target.img, targetColor: target.color,
    dmg, dodge: false, kill: !target.alive, skills: [],
  };
}

// ฉากตี (ATTACKING) แบบ server/phases/attack.js boardAttack: ตี → สวน (ถ้าตีถึง) → ผู้ตีถอย 1 ช่อง (ชน = เสียเพิ่ม 1)
export function simulateAttack(prev, byId, targetId) {
  const s = clone(prev);
  const by = s.players.find((p) => p.id === byId);
  const target = s.players.find((p) => p.id === targetId);
  if (!by || !target || !by.pos || !target.pos) return prev;
  const fc = forecastFor({ ...s, gameState: "ACTION", actorId: byId }, byId) || {};
  const est = fc[targetId] || { dmg: atkOf(by), back: atkOf(target) };
  const dmg = est.dmg;
  dealMixed(target, dmg);
  const card = { id: ++attackSeq, ...strikeCard(by, target, dmg), counter: null, push: null };
  const map = Rules.mapOf(s.board.area);
  if (by.alive && target.alive && Rules.canCounter(target.range, by.pos, target.pos)) {
    dealMixed(by, est.back);
    card.counter = strikeCard(target, by, est.back);
    if (by.alive) {
      const push = Rules.pushback(map, by.pos, target.pos, units(s), { selfId: by.id, blocked: blockedOf(s) });
      card.push = { from: { ...by.pos }, to: { x: push.x, y: push.y }, collide: push.collide };
      if (push.moved) by.pos = { x: push.x, y: push.y };
      else dealMixed(by, 1);
    }
  }
  card.fxMs = (3 + (card.counter ? 2 : 0)) * 1000;
  s.gameState = "ATTACKING";
  s.actorId = byId;
  s.action = null;
  s.forecast = null;
  s.attack = card;
  s.timeLeft = card.fxMs / 1000;
  return s;
}

// ตาถัดไปตามลำดับเดิน (ข้ามคนตกรอบ) — หมดแถว = กลับไปช่วงจั่วเทิร์นใหม่
export function nextTurn(prev) {
  const s = clone(prev);
  const order = s.turnOrder || [];
  let i = order.indexOf(s.actorId);
  for (let n = 0; n < order.length; n++) {
    i += 1;
    if (i >= order.length) break;
    const p = s.players.find((x) => x.id === order[i]);
    if (p && p.alive && p.pos) return startTurn(s, p.id);
  }
  // ระบบการ์ดใหม่: ไม่มีช่วงจั่ว — เทิร์นใหม่ = ลำดับเดิน (ORDER) แล้วเริ่มตาแรกเลย (หน้า preview ข้ามฉากลำดับ)
  s.roundNumber += 1;
  s.attack = null;
  for (const p of s.players) {
    if (p.cardSets && p.cardSets.yellow > 0) p.skillPoints = Math.min(p.maxSkill || 8, (p.skillPoints || 0) + 1);
    for (const k of ["red", "yellow", "b21"]) if (p.cardSets && p.cardSets[k] > 0) p.cardSets[k] -= 1;
    if (p.cardSets) for (const color of ["red", "yellow"]) if (!p.cardSets[color] && p.cards) p.cards = p.cards.filter((c) => c.set !== color);
    if (p.statuses && p.statuses.stun) delete p.statuses.stun;
    // ไพ่แตกเทิร์นก่อน: ได้การ์ด 1 ใบ + สตันทั้งเทิร์นนี้ (deck.roundStartFor)
    if (p.bustNext && Array.isArray(p.cards)) {
      p.bustNext = false;
      const c = s.deckLedger.find((x) => !x.drawn && !x.special);
      if (c) { c.drawn = true; p.cards.push({ value: c.value, color: c.color }); }
      p.statuses = { ...(p.statuses || {}), stun: 1 };
    }
    if (p.cards) syncHand(p);
    if (p.cardTaken !== undefined) p.cardTaken = false;
    p.mov = p.baseMov;
  }
  s.turnOrder = orderOf(s.players);
  const first = s.turnOrder.map((id) => s.players.find((x) => x.id === id)).find((p) => p && p.alive && p.pos);
  return first ? startTurn(s, first.id) : s;
}

// dev: ?ntarea=46..51 = กระดานชั้นของ Nautilus (51 = ชั้น 6 ทะเลข้อมูล) · &attr=alpha..zeta · ปลาวาฬร่างข้อมูล + เรือ — ตัวละครย้ายไปจุดเกิดของแผนที่นั้น
function ntArea(s) {
  if (typeof location === "undefined") return;
  const q = new URLSearchParams(location.search), area = Number(q.get("ntarea"));
  if (!(area >= 46 && area <= 51)) return;
  const stage = area - 39, b = boardPublic(area), sp = [...(b.spawns || [])];
  if (stage === 12) b.terrain = { ...b.terrain, "9,10": "fd_nt_stone", "11,10": "fd_nt_stone", "10,9": "fd_nt_stone" };
  s.board = b; s.world = "nautilus"; s.shops = []; // Nautilus: ร้านอยู่ในเรือ (แท็บ) — หน้าทดลองไม่วางร้านบนกระดาน
  s.players.forEach((p, i) => { if (p.pos && sp[i]) p.pos = { x: sp[i].x ?? sp[i][0], y: sp[i].y ?? sp[i][1] }; });
  if (stage === 12) { const t = s.players.find((p) => p.pos && p.id !== "p0"); if (t) t.pos = { x: 10, y: 10 }; }
  const SYM = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", zeta: "ζ" }, attr = SYM[q.get("attr")] ? q.get("attr") : "zeta";
  const ripples = stage === 12 ? [[{ x: 6, y: 2 }, { x: 17, y: 12 }], [{ x: 16, y: 2 }, { x: 2, y: 12 }], [{ x: 2, y: 6 }, { x: 17, y: 6 }]] : [];
  s.fodlan = {
    stage, name: stage === 12 ? "ทะเลข้อมูลจินตภาพ" : "Nautilus", nautilus: true, depth: -10000, turnsLeft: null, weather: null,
    board: {
      layer: stage - 6, ship: { x: 7, y: 0, w: 6, h: 2, light: null, cd: {}, driver: null, torpedoUsed: [] },
      whale: { enabled: true, on: true, dead: false, hp: 50, hpMax: 60, s: 6, pos: null, pending: [], warn: [], appearSeq: 1, data: stage === 12 },
      ...(stage === 12 ? { imaginary: { attr, sym: SYM[attr], ripples, round: 30, stones: [{ x: 9, y: 10, by: "p1", until: 31 }, { x: 11, y: 10, by: "p1", until: 30 }, { x: 10, y: 9, by: "p2", until: 31 }], next: null } } : {}),
      fx: [],
    },
  };
}

// opts = { scn, area (1..7), night, team, shopNear }
export function buildMockState(opts) {
  const scn = SCENARIOS.some((x) => x.id === opts.scn) ? opts.scn : "my";
  const area = Math.min(7, Math.max(1, Number(opts.area) || 1));
  const night = !!opts.night;
  const gameState = scn === "order" ? "ORDER" : "ACTION";
  const o = { gameState, area, night, team: !!opts.team };
  const a = AREAS[area - 1];
  const valScn = scn === "valentine" || scn === "valclone";
  const roster = opts.duo ? ROSTER.map((r) => (r.id === ME ? { ...r, char: "kate" } : r))
    : valScn ? ROSTER.map((r) => (r.id === ME ? { ...r, char: "funny_valentine" } : r)) : ROSTER;
  const players = roster.map((r) => playerPublic(r, o));
  // ร้านตั้งครั้งแรกเทิร์น 1 ย้ายทุก 6 เทิร์น
  const round = roundFor(area, night);
  const s = {
    gameState,
    gameMode: o.team ? "duo" : "ffa",
    teamSize: o.team ? 2 : null,
    teamCount: o.team ? 3 : null,
    teamOptions: [], modeOptions: [], modeVotes: {},
    winningTeamId: null,
    timeLeft: gameState === "ORDER" ? 2 : 48,
    roundNumber: round,
    deckEmpty: false,
    deckCount: 43 - ROSTER.reduce((n, r) => n + r.cards.length, 0) - 6,
    discardCount: 6,
    cardFx: null,
    cycle: night ? "night" : "day",
    journey: {
      area, night, name: a.name, passive: a.passive, day: a.day, nightDesc: a.night,
      turnsLeft: area < 7 ? 6 - ((round - 1) % 6) : null,
      scene: null,
    },
    maxPlayers: 7,
    youId: ME,
    board: boardPublic(area),
    turnOrder: orderOf(players),
    forecast: null,
    actorId: null,
    action: null,
    skillMusic: null, skillMusicSeq: 0,
    cutscene: null,
    attack: null,
    log: [],
    shops: [],
    bagSlots: 5,
    deckLedger: ledger(),
    players,
  };
  const byId = (id) => s.players.find((p) => p.id === id);
  if (opts.duo) addDuo(s, opts);
  else if (valScn) addValentine(s, scn);
  // ?magna=N (&cool=1 &sealed=1): แถบ OverHeat ของแม็กน่า (hud/MagnaHud.jsx) บนตัวเรา
  if (typeof location !== "undefined") {
    const mq = new URLSearchParams(location.search);
    if (mq.has("magna")) {
      const me = s.players.find((p) => p.id === ME);
      if (me) me.magna = { heat: Number(mq.get("magna")) || 0, balls: 2, cool: mq.get("cool") === "1", sealed: mq.get("sealed") === "1" };
    }
  }
  if (gameState === "ORDER") {
    const names = s.turnOrder.map((id) => byId(id).name);
    s.log = [
      `⚡ ความเร็ว: ${s.players.map((p) => `${p.name} ${p.speed}`).join(" · ")}`,
      `🟥 ${byId("p0").name} การ์ดแดง: โจมตี +1`,
      `🧭 ลำดับเดิน: ${names.join(" → ")}`,
      `🪙 ทุกคนได้เหรียญ +1 · ${names[0]} เดินลำดับแรก +2`,
      `💫 ${byId("p4").name} ไพ่แตกเทิร์นก่อน — สตันเทิร์นนี้`,
    ];
  }
  // เรา = ลำดับ 2 (ฟ้าใส 19 แต้มเดินก่อน) · ตาคนอื่น = ตาของฟ้าใส
  if (scn === "my" || scn === "moved" || scn === "attack" || scn === "collide") startTurn(s, s.controlId || ME);
  if (scn === "other") startTurn(s, "p1");
  if (scn === "valentine") startTurn(s, ME);
  if (scn === "valclone") {
    s.controlId = `${ME}~s2`;
    startTurn(s, s.controlId);
    s.duo = { ownerId: ME, done: [ME, `${ME}~s1`] };
  }
  const me = byId(ME);
  if (scn === "moved" || scn === "attack") {
    // เดินจาก (5,7) ผ่านวงเวทไป (8,7) — ติดฟ้าใสที่ (9,7)
    s.action.path = [{ x: 5, y: 7 }, { x: 6, y: 7 }, { x: 7, y: 7 }, { x: 8, y: 7 }];
    s.action.moved = true;
    me.pos = { x: 8, y: 7 };
  }
  if (scn === "collide") {
    // ยืนใต้เสาคริสตัล (9,4) แล้วตีบอสที่อยู่ข้างล่าง → ถอยขึ้นไปชนเสา
    me.pos = { x: 9, y: 5 };
    byId("p4").pos = { x: 9, y: 6 };
    s.action.from = { ...me.pos };
  }
  if (s.masked) s.turnOrder = [];
  s.shops = mockShops(s, round, opts.shopNear && me.pos ? { ...me.pos, size: me.size || 1 } : null, opts.shopKind || "apoth");
  if (s.gameState === "ACTION") s.forecast = forecastFor(s, s.controlId || s.youId);
  if (scn === "attack") {
    // ป้ายโบนัสในฉากตี (AttackTags) — ตัวอย่างผลทั้งสองฝั่งแบบที่ server strike() ใส่ใน skills
    const r = simulateAttack(s, ME, "p1");
    r.attack.crit = true;
    r.attack.skills = [
      { name: "คริติคอล ×2 (20%)", side: "atk" }, { name: "แท่นพลัง +1", side: "atk" }, { name: "My-Th Edge มีด +1", side: "atk" },
      { name: "คุ้มครอง (ความเสียหายลด 1)", side: "def" },
    ];
    return r;
  }
  if (scn === "collide") return simulateAttack(s, ME, "p4");
  ntArea(s);
  return s;
}

// จำลองผลของ socket.emit — คืน state ใหม่ ({ state, after }) หรือ null ถ้าไม่รู้จักเหตุการณ์นี้
//  after = "attack" เมื่อเกิดฉากตีจากการกด (หน้า preview ใช้นับเวลาแล้วไปตาถัดไป)
export function simulateEmit(prev, ev, payload = {}) {
  const ctl = prev.controlId || prev.youId; // ระบบคู่: ตัวที่คุมอยู่ (ไพ่ยังอยู่กับ youId)
  const myTurn = prev.gameState === "ACTION" && prev.actorId === ctl && !!prev.action;
  const s = clone(prev);
  const me = s.players.find((p) => p.id === (ev === "useDrawItem" || ev === "setTakeCard" || ev === "useCardSet" ? s.youId : ctl));
  const map = Rules.mapOf(s.board.area);
  const lockMove = () => { if (s.action) s.action.locked = true; };
  switch (ev) {
    case "useDrawItem": { // ไอเทมการ์ด (server/shop.js useDrawItem — ตาเดินของฝ่ายเรา)
      const it = myTurn && !(prev.action && prev.action.canto) && (me.inventory || []).find((x) => x.uid === payload.uid);
      if (!it) return { state: prev };
      if (it.type === "fortune") {
        if ((me.statuses.fortune || 0) >= 3) return { state: prev };
        me.statuses.fortune = Math.min(3, (me.statuses.fortune || 0) + 2);
      } else if (it.type === "cardColor") {
        const c = me.cards[payload.cardIndex];
        if (!c || c.special || c.color === payload.color) return { state: prev };
        c.color = payload.color;
        delete c.set;
      } else if (it.type === "cardCut") {
        if (!me.cards.length) return { state: prev };
        me.cards.pop();
        s.discardCount = (s.discardCount || 0) + 1;
      } else return { state: prev };
      me.inventory = me.inventory.filter((x) => x.uid !== payload.uid);
      syncHand(me);
      return { state: s };
    }
    case "setTakeCard": // ปุ่มสลับ รับ / ไม่รับ (กดได้ทุกเมื่อ)
      me.takeCard = payload.on === true;
      return { state: s };
    case "useCardSet": { // ชุดสี 3 ใบ (deck.useColorSet) — ตาตัวเองเท่านั้น
      if (!myTurn || !(me.setOptions || []).includes(payload.color)) return { state: prev };
      const idx = Array.isArray(payload.indices) ? [...new Set(payload.indices)] : [];
      if (idx.length !== 3 || !idx.every((i) => me.cards[i] && me.cards[i].color === payload.color && !me.cards[i].set)) return { state: prev };
      const sets = me.cardSets || (me.cardSets = { red: 0, yellow: 0, b21: 0 });
      if (payload.color === "red" || payload.color === "yellow") {
        sets[payload.color] = 3;
        for (const i of idx) me.cards[i].set = payload.color;
      } else {
        if (payload.color === "green") me.hp = Math.min(me.maxHp, me.hp + 1);
        me.cards = me.cards.filter((_, i) => !idx.includes(i));
        s.discardCount = (s.discardCount || 0) + 3;
      }
      s.cardFx = { seq: ((prev.cardFx && prev.cardFx.seq) || 0) + 1, id: me.id, kind: payload.color };
      syncHand(me);
      return { state: s };
    }
    case "move": {
      // step = เดินทีละช่องด้วย W A S D (เหมือน server/phases/action.js moveTo)
      const step = payload.step === true;
      if (!myTurn || prev.action.locked || (prev.action.moved && !step)) return { state: prev };
      if (step && Rules.dist(me.pos, payload) !== 1) return { state: prev };
      // หลบสายตา (วาเลนไทน์): เดินทะลุ — แผนที่โล่ง เหลือแค่ขอบกระดาน
      const veil = !!(me.valentine && me.valentine.veil);
      const reach = Rules.reachable(veil ? { ...map, terrain: {}, special: {} } : map, { id: me.id, ...s.action.from }, me.mov, units(s, me), { isAlly: (a, b) => teamMode(s) && a.teamId && a.teamId === b.teamId, blocked: veil ? null : blockedOf(s), ghost: veil });
      const node = reach.get(Rules.key(payload.x, payload.y));
      if (!node) return { state: prev };
      if (node.d === 0) {
        if (!step || !prev.action.moved) return { state: prev };
        me.pos = { ...s.action.from }; s.action.moved = false; s.action.path = null;
        return { state: s };
      }
      s.action.path = step ? [{ ...me.pos }, { x: payload.x, y: payload.y }] : Rules.pathTo(reach, payload.x, payload.y);
      me.pos = { x: payload.x, y: payload.y };
      s.action.moved = true;
      return { state: s };
    }
    case "undoMove":
      if (!myTurn || !prev.action.moved || prev.action.locked) return { state: prev };
      me.pos = { ...s.action.from };
      s.action.moved = false;
      s.action.path = null;
      return { state: s };
    case "endAction": {
      if (!myTurn) return { state: prev };
      // ร่างแยก (วาเลนไทน์ · ระบบคู่): ไปร่างถัดไปที่ยังไม่เดิน · ครบ = ตาถัดไปของลำดับ
      if (s.duo && me.summon) {
        s.duo.done = [...(s.duo.done || []), me.id];
        const next = s.players.find((p) => p.duoOf === s.duo.ownerId && p.alive && p.pos && !s.duo.done.includes(p.id));
        if (next) { s.controlId = next.id; s.actorId = next.id; s.action = { from: { ...next.pos }, moved: false, locked: false, path: null }; return { state: s }; }
        s.controlId = s.duo.ownerId; s.actorId = s.duo.ownerId; s.duo = null;
      }
      // จบตา: รับการ์ดตามปุ่มสลับ (deck.endOfOwnTurn) — สุ่มจากสมุดการ์ดที่ยังอยู่ในกองกลาง · เกิน 21 = แตก · ถึง 21 = โบนัส
      const owner = s.players.find((p) => p.id === s.youId);
      if (owner && owner.takeCard !== false && owner.canTake && !owner.cardTaken && Array.isArray(owner.cards)) {
        const pool = s.deckLedger.filter((c) => !c.drawn && !c.special);
        const c = pool[Math.floor(Math.random() * pool.length)];
        if (c) {
          c.drawn = true;
          owner.cards.push({ value: c.value, color: c.color });
          s.deckCount = Math.max(0, (s.deckCount || 0) - 1);
          const sum = sumOf(owner.cards);
          const seq = ((prev.cardFx && prev.cardFx.seq) || 0) + 1;
          if (sum > CAP) {
            s.discardCount = (s.discardCount || 0) + owner.cards.length;
            owner.cards = [];
            owner.bustNext = true;
            owner.cardSets = { red: 0, yellow: 0, b21: owner.cardSets ? owner.cardSets.b21 : 0 };
            s.cardFx = { seq, id: owner.id, kind: "bust" };
          } else if (sum === CAP) {
            owner.cardSets = { ...(owner.cardSets || {}), b21: 2 };
            s.cardFx = { seq, id: owner.id, kind: "21" };
          }
          syncHand(owner);
        }
        owner.cardTaken = true;
      }
      return { state: nextTurn(s) };
    }
    case "attack": {
      if (!myTurn) return { state: prev };
      const t = s.players.find((p) => p.id === payload.targetId);
      if (!t || !t.alive || !t.pos || isAlly(s, me, t) || !Rules.inRange(me.range, Rules.dist(me.pos, t.pos))) return { state: prev };
      const owner = s.players.find((p) => p.id === s.youId);
      if (!me.summon && owner && Array.isArray(owner.cards)) {
        if (!owner.cards.length) return { state: prev }; // มือว่าง = ตีไม่ได้
        const i = Number.isInteger(payload.cardIndex) && owner.cards[payload.cardIndex] ? payload.cardIndex : 0;
        owner.cards.splice(i, 1);
        s.discardCount = (s.discardCount || 0) + 1;
        syncHand(owner);
      }
      return { state: simulateAttack(s, me.id, t.id), after: "attack" };
    }
    case "useSkill": {
      if (!myTurn) return { state: prev };
      const sk = me.character[payload.tier];
      if (!sk || me.skillPoints < sk.cost) return { state: prev };
      // วาเลนไทน์: ปุ่มหลบสายตาระหว่างอยู่ในมิติ = ออก (0 แต้ม · ไม่กินโควตา)
      if (sk.active && me.valentine && me.valentine.veil) {
        me.dim = null; me.valentine.veil = null; me.valentine.veilCd = 3;
        me.character.basic = { ...VAL_BASIC }; me.skillLocks = undefined;
        for (const c of me.character.ultimate.choices || []) c.locked = (me.valentine.ultCd[c.key] || 0) > 0;
        if (s.board.valentine) s.board.valentine.flags = s.board.valentine.flags.filter((f) => f.ownerId !== me.id);
        return { state: s };
      }
      if (me.summon) return { state: prev }; // ร่างแยกไม่มีสกิล
      // ระบบคู่: กระจกเงา = สลับตัว (ไม่กินโควตา ไม่ล็อกเดิน) · ปุ่มหลายตัวเลือก = form
      const mate = s.players.find((p) => p.id !== me.id && (p.duoOf === me.id || p.id === me.duoOf));
      if (payload.tier === "basic" && sk.name === MIRROR.name && mate && mate.alive) {
        if (s.action && s.action.moved) s.action.locked = true;
        s.controlId = mate.id;
        s.actorId = mate.id;
        s.action = { from: { ...mate.pos }, moved: false, locked: false, path: null };
        return { state: s };
      }
      if (payload.form && sk.choices) {
        const c = sk.choices.find((x) => x.key === payload.form);
        if (!c || me.skillPoints < c.cost) return { state: prev };
        if (me.character.id === "emiliko") { for (const x of sk.choices) x.active = x.key === payload.form; return { state: s }; }
        me.skillPoints -= c.cost;
        if (mate) mate.skillPoints = me.skillPoints;
        if (c.cost > 0) { me.skillUsed = true; lockMove(); }
        return { state: s };
      }
      me.skillPoints -= sk.cost;
      if (payload.tier !== "basic") me.skillUsed = true;
      // สกิลที่ทิ้งการ์ด (strikeTiers): ทิ้งใบที่เลือก
      if (me.strikeTiers && me.strikeTiers[payload.tier] && Array.isArray(me.cards) && me.cards.length) {
        const i = Number.isInteger(payload.cardIndex) && me.cards[payload.cardIndex] ? payload.cardIndex : 0;
        me.cards.splice(i, 1);
        s.discardCount = (s.discardCount || 0) + 1;
        syncHand(me);
      }
      lockMove();
      return { state: s };
    }
    case "buyShopItem": {
      if (!myTurn) return { state: prev };
      const sh = (s.shops || []).find((x) => x.id === payload.shopId);
      const it = sh ? sh.items.find((x) => x.id === payload.itemId) : null;
      if (!it || it.sold || it.closed || me.gold < it.price || me.inventory.filter((x) => x.type !== "kebread").length >= s.bagSlots) return { state: prev };
      if (!Rules.nearShop({ ...me.pos, size: me.size || 1 }, sh)) return { state: prev };
      it.stock = Math.max(0, (it.stock ?? 1) - 1);
      it.sold = it.stock <= 0;
      me.gold -= it.price;
      me.inventory.push({ uid: `${it.id}_${me.inventory.length}_${it.bought}`, type: it.type, value: it.value, price: it.price, ...(it.type === "battery" ? { charge: 0 } : {}) });
      lockMove();
      return { state: s };
    }
    case "dropItem":
      if (!myTurn) return { state: prev };
      me.inventory = me.inventory.filter((x) => x.uid !== payload.uid);
      return { state: s };
    case "useInventoryItem": {
      if (!myTurn) return { state: prev };
      const it = me.inventory.find((x) => x.uid === payload.uid);
      if (!it) return { state: prev };
      if (it.type === "battery") { // วงจรพลังงาน: ถอนตามจำนวน ถังอยู่ต่อ
        const n = Math.min(it.charge || 0, Math.max(0, (me.maxSkill || 8) - me.skillPoints), payload.amount | 0);
        if (n <= 0) return { state: prev };
        it.charge -= n; me.skillPoints += n;
        lockMove();
        return { state: s };
      }
      me.inventory = me.inventory.filter((x) => x.uid !== payload.uid);
      lockMove();
      return { state: s };
    }
    default:
      return null;
  }
}
