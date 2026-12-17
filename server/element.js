// ============================================================
//  ระบบธาตุ + ปฏิกิริยาธาตุ — ระบบกลาง (GRID_PLAN §8.7 · ผู้ใช้ตัดสิน 2026-11-14)
//
//  ธาตุ: fire 🔥 · ice ❄️ · bolt ⚡ · water 💧 · wind 🌪️ (ไม่มีธาตุ = ปกติ)
//  ธาตุผูกกับ "การกระทำ" ไม่ใช่ตัวละคร — ตัวเดียวมีได้หลายธาตุตามสกิล/ร่าง/อาวุธ
//
//  คราบธาตุ (aura) = สถานะ elFire / elIce / elBolt / elWater (ทีละ 1 ธาตุ · 2 = ค้างถึงจบเทิร์นถัดไป — ลูป endTurn ลดเอง)
//   ลมไม่ติดคราบ · ธาตุเดิมซ้ำ = ต่อเวลา · ธาตุต่าง = ปฏิกิริยา (คราบหาย · ผลลงพร้อมการตีครั้งนั้น)
//
//  การกระทำที่มีธาตุ:
//   - ท่อดาเมจ (combat.dealMixed / dealDirect / dealArmorOnly) เรียก afterHit(p) หลังดาเมจลง (> 0 หลังฮุคเป้า) —
//     ธาตุ = current(): withElement(el, fn) ที่ครอบอยู่ → ไม่มี = ฮุค defaultElement(engine, ต้นตอ) (Ice Spike: ทุกการกระทำ ❄️)
//   - ตีปกติ/ตีสวน: attack.strikeBody ครอบด้วยฮุค attackElement(engine, ผู้ตี, { counter, target })
//   - สกิล: skills.useSkill ครอบ applyInstantSkill + ผลหลังคลิปด้วยฮุค skillElement(engine, p, tier, opts)
//     (engine.deferAfterCutscene / skillBeat จดธาตุตอนคิวแล้วคืนตอนรัน)
//   - ของที่ไม่มีดาเมจ (ระเบิดธาตุ · พื้นธาตุ) เรียก apply(t, el, source) ตรง
//  ไม่ติดคราบ: ตัวเอง/เพื่อนร่วมทีมของต้นตอ · ยูนิต noStatus · ตาย/ไม่มีช่อง
//
//  ปฏิกิริยา (ดาเมจของปฏิกิริยาไม่มีธาตุ — ไม่ต่อลูกโซ่ · ต้นตอเดิม = ไม่โดนเพื่อน):
//   ปะทุ 🔥❄️ +3 + ศัตรูรอบตัว 8 ช่องโดน 1 · ระเบิด 🔥⚡ เป้า +2 + รอบตัว 2 + ผลักออก 1
//   ระเหย 🔥💧 +3 · กัดเซาะ ❄️⚡ +1 + เกราะแตกหมด · เยือกแข็ง ❄️💧 น้ำแข็งกัด 2 + เดินไม่ได้ 1
//   นำไฟฟ้า ⚡💧 +2 ทะลุเกราะ · พัดพา 🌪️+คราบ = คราบบนเป้าไปติดศัตรูรอบตัว 8 ช่อง (ติดอย่างเดียว · ต่อปฏิกิริยาได้ 1 ทอด)
//  หลายธาตุมาถึงคนเดียวพร้อมกัน (ลม): ลงทีละอันตามลำดับ 🔥 → ❄️ → ⚡ → 💧 (แบบ ก — ผู้ใช้ตอบ)
// ============================================================
// export ฟังก์ชันก่อน require (hoist) · ค่าคงที่ export ท้ายไฟล์
Object.assign(module.exports, {
  current, withElement, withChainBlock, capture, auraOf, floraAura, terrainAura, terrainAt, clearAura, afterHit, seedTouch, apply, react, windBurst, tickFrost, pub,
  attackElementOf, skillElementOf, takeReaction, beginSkillTiles, endSkillTiles,
  tickFields, resetFields, fieldsPub, typeOf, typeBlocks, typeAdjust, withReaction,
  withRing, reactShift, auraTurnsFor, seedsPub, tickSeeds, addSeed, seedTileHit, seedSpots, seedOf, strikeSeed, igniteFlowers, tickFlowerFire,
});

const lazyRequire = require("./lazyRequire")(require);
const CHAR_HOOKS = require("../characters/index");
const match = require("./match");
const Board = require("./board");

const ELEMENTS = {
  fire: { icon: "🔥", name: "ไฟ" },
  ice: { icon: "❄️", name: "น้ำแข็ง" },
  bolt: { icon: "⚡", name: "สายฟ้า" },
  water: { icon: "💧", name: "น้ำ" },
  wind: { icon: "🌪️", name: "ลม" },
  // ธาตุใหม่ของ Master (GRID_PLAN §7.34 · ผู้ใช้ 2026-11-15) — คู่กับธาตุเดิมที่ไม่ได้กำหนด = ไม่เกิดปฏิกิริยา (คราบใหม่แทนที่)
  poison: { icon: "☠️", name: "พิษ" },
  light: { icon: "✨", name: "แสง" },
  dark: { icon: "🌑", name: "มืด" },
  // ธาตุหินของไอเซ็น มาโคโตะ (เร็ดคิง · ผู้ใช้ 2026-11-24): แบบลม — ไม่ติดคราบ · เจอคราบใดก็ตาม = ตกผลึก (คราบหาย · ไม่มีดาเมจ · ถูกตรึง 1 เทิร์น)
  rock: { icon: "🪨", name: "หิน" },
  // ธาตุพืช (ผู้ใช้ 2026-12-08 — ปฏิกิริยาแบบ Genshin · GRID_PLAN §8.7.2): ติดคราบ · ลมพัดไม่ได้ · หินตกผลึกไม่ได้ · กับน้ำแข็ง/พิษ/แสง/มืด = ไม่เกิดปฏิกิริยา
  plant: { icon: "🌿", name: "พืช" },
};
const AURA_KEYS = { fire: "elFire", ice: "elIce", bolt: "elBolt", water: "elWater", poison: "elPoison", light: "elLight", dark: "elDark", plant: "elPlant" };
const ORDER = ["fire", "ice", "bolt", "water", "plant", "poison", "light", "dark"];
const CLASSIC = new Set(["fire", "ice", "bolt", "water"]); // พัดพาเดิม (ลม) ใช้กับ 4 ธาตุนี้เท่านั้น
const REACT_LOCK = 5; // หลุมดำ / แสงจ้า: โดนแล้วโดนปฏิกิริยาเดิมไม่ได้อีก 5 เทิร์น
const FOG_TURNS = 3, HOLE_TURNS = 3, STIR_TURNS = 3, GLARE_TURNS = 3;
const AURA_TURNS = 2; // ลูป endTurn ลดทุกจบเทิร์น = ค้างเทิร์นนี้ + เทิร์นถัดไป
const FROST_TURNS = 2; // เยือกแข็ง: น้ำแข็งกัด 2 เทิร์น
const ROOT_TURNS = 1; // เยือกแข็ง: เดินไม่ได้ 1 เทิร์น
const CRYSTAL_ROOT = 1; // ตกผลึก (หิน): ถูกตรึง 1 เทิร์น
// ลม/หินแรงขึ้น (ผู้ใช้ 2026-12-07 "ดูไร้ประโยชน์"): พัดพา = เป้า + ทุกคนที่โดนพัดไป เสียหาย 1 · กระจายรัศมี 2 (5×5)
//  ตกผลึก = ผู้โจมตีได้โล่ 2 (หายตอนต้นเทิร์นถัดไป — draw.js) — ตรึงเหมือนเดิม
const SWIRL_DMG = 1, SWIRL_RING = 2, CRYSTAL_SHIELD = 2;

const pairKey = (a, b) => [a, b].sort().join("+");
const REACTIONS = {
  [pairKey("fire", "ice")]: { key: "burst", name: "ปะทุ", bonus: 3, ring: 1 },
  [pairKey("fire", "bolt")]: { key: "blast", name: "ระเบิด", bonus: 2, ring: 2, push: 1 },
  [pairKey("fire", "water")]: { key: "vapor", name: "ระเหย", bonus: 3 },
  [pairKey("ice", "bolt")]: { key: "erode", name: "กัดเซาะ", bonus: 1, shatter: true },
  [pairKey("ice", "water")]: { key: "freeze", name: "เยือกแข็ง", frost: true },
  [pairKey("bolt", "water")]: { key: "conduct", name: "นำไฟฟ้า", bonus: 2, pierce: true },
  wind: { key: "swirl", name: "พัดพา" },
  rock: { key: "crystal", name: "ตกผลึก" }, // หิน + คราบใดก็ได้
  // ---- Master (GRID_PLAN §7.34 · ชื่อผู้ใช้อนุมัติ) ----
  [pairKey("poison", "fire")]: { key: "fog", name: "หมอกพิษ", special: true },
  [pairKey("poison", "bolt")]: { key: "stir", name: "กระตุ้น", special: true },
  poisonWind: { key: "spread", name: "กระจายพิษ", special: true },
  [pairKey("light", "dark")]: { key: "hole", name: "หลุมดำ", special: true, lock: true },
  [pairKey("light", "light")]: { key: "glare", name: "แสงจ้า", special: true, lock: true },
  // ---- ธาตุพืช 🌿 (แบบ Genshin · ผู้ใช้ 2026-12-08) ----
  [pairKey("plant", "water")]: { key: "bloom", name: "เบ่งบาน", special: true },
  [pairKey("plant", "bolt")]: { key: "quicken", name: "เร่งปฏิกิริยา", special: true },
  [pairKey("plant", "fire")]: { key: "burning", name: "เผาไหม้", special: true },
};

const combat = () => lazyRequire("./combat");
const action = () => lazyRequire("./phases/action");
const engine = () => lazyRequire("./engine").engine;

// ---------- ธาตุของการกระทำที่กำลังลงผล ----------
//  match.elemCtx: undefined = ไม่มีใครตั้ง (ใช้ defaultElement ของต้นตอ) · null = ตั้งว่าไม่มีธาตุ (ดาเมจของปฏิกิริยา)
function current() {
  if (match.elemCtx !== undefined) return match.elemCtx;
  const src = match.effectSourceId && match.players[match.effectSourceId];
  return src ? hookEl(src, "defaultElement") : null;
}
function withElement(el, fn) {
  const prev = match.elemCtx;
  match.elemCtx = ELEMENTS[el] ? el : null;
  if (match.elemCtx) noteSkillTilesEl(match.elemCtx, match.effectSourceId);
  try { return fn(); }
  finally { match.elemCtx = prev; }
}
// ---------- ธาตุลงพื้นที่ของสกิลที่ใส่ธาตุเอง (ไม่มีฮุค skillElement) ----------
//  ผู้ใช้ 2026-12-09 "สกิลธาตุ/ยาของ Ophy ใส่ลวดแล้วลวดไม่เปลี่ยน": useSkill จดช่องในพื้นที่ (beginSkillTiles) →
//  ธาตุแรกที่ผลของสกิลนั้นใช้ (withElement / apply ที่ต้นตอเป็นคนใช้ — รวมผลหลังคลิป/จังหวะพัก) = ธาตุลงช่องเหล่านั้น
//  → ฮุค broadcast onElementTiles(engine, ช่อง, ธาตุ, ต้นตอ) ครั้งเดียว (ลวดของเคียวอิจิโร่รับธาตุ) · ล้างเมื่อจบตา/ตีปกติ/ใช้สกิลใหม่
function beginSkillTiles(p, tiles) { match.elemTileCtx = p && Array.isArray(tiles) && tiles.length ? { pid: p.id, tiles: tiles.map((t) => ({ x: t.x, y: t.y })) } : null; }
function endSkillTiles() { match.elemTileCtx = null; }
function noteSkillTilesEl(el, sourceId) {
  const c = match.elemTileCtx;
  if (!c || !ELEMENTS[el] || !sourceId || sourceId !== c.pid) return;
  match.elemTileCtx = null; // ครั้งเดียวต่อสกิล (กันวนจากผลของลวดเอง)
  const src = match.players[sourceId] || null;
  combat().broadcastHook("onElementTiles", engine(), c.tiles, el, src);
}
// จดธาตุตอนคิวผล (หลังคลิป / จังหวะพัก) แล้วคืนตอนรัน — ไม่ได้ตั้งไว้ = fn เดิม
function capture(fn) {
  if (match.elemCtx === undefined || typeof fn !== "function") return fn;
  const el = match.elemCtx;
  return (...args) => withElement(el, () => fn(...args));
}
function hookEl(p, name, ...args) {
  const hook = p && CHAR_HOOKS[p.characterId];
  if (!hook || typeof hook[name] !== "function") return null;
  let el = null;
  try { el = hook[name](engine(), p, ...args); } catch (err) { console.error(`[hook] ${hook.id}.${name} โยน error:`, err); }
  return ELEMENTS[el] ? el : null;
}
function attackElementOf(p, opts = {}) { return hookEl(p, "attackElement", opts) || hookEl(p, "defaultElement"); }
function skillElementOf(p, tier, opts = {}) { return hookEl(p, "skillElement", tier, opts) || hookEl(p, "defaultElement"); }

// ---------- คราบ ----------
function auraOf(p) {
  const st = p && p.statuses;
  if (!st) return null;
  for (const el of ORDER) if ((st[AURA_KEYS[el]] || 0) > 0) return el;
  return null;
}
function clearAura(p) {
  if (!p || !p.statuses) return;
  for (const k of Object.values(AURA_KEYS)) { delete p.statuses[k]; if (p.statusAmt) delete p.statusAmt[k]; }
}
function setAura(p, el) {
  clearAura(p);
  p.statuses[AURA_KEYS[el]] = auraTurnsFor(p);
}
// เวลาคราบของ p: ภูมิต่ำ (immLow) +2 · ภูมิสูง (immHigh) −1 (สถานะ Universal — Ophy GRID_PLAN §7.43) · อย่างน้อย 1
function auraTurnsFor(p) {
  const st = (p && p.statuses) || {};
  return Math.max(1, AURA_TURNS + ((st.immLow || 0) > 0 ? 2 : 0) - ((st.immHigh || 0) > 0 ? 1 : 0));
}
// ส่วนต่างของ "ผลจากปฏิกิริยา" ที่ t ได้รับ (ดาเมจ +/− · สถานะ ±เทิร์น): ภูมิต่ำ +1 · ภูมิสูง −1 · ฮุคตัวละคร reactionShift(p) (Ophy ติดตัว: −1)
function reactShift(t) {
  if (!t || !t.statuses) return 0;
  let n = ((t.statuses.immLow || 0) > 0 ? 1 : 0) - ((t.statuses.immHigh || 0) > 0 ? 1 : 0);
  const h = CHAR_HOOKS[t.characterId];
  if (h && typeof h.reactionShift === "function") {
    try { n += Number(h.reactionShift(t)) || 0; } catch (err) { console.error(`[hook] ${h.id}.reactionShift โยน error:`, err); }
  }
  return n;
}
// เทิร์นของสถานะจากปฏิกิริยาที่ t ได้รับ (≤ 0 = ไม่ติด)
const rTurns = (t, n) => Math.max(0, n + reactShift(t));
function canTake(t, source, force) {
  if (!t || !t.alive || !t.pos || !t.statuses) return false;
  if (t.summon && t.summon.noStatus) return false;
  if (!force && source && (source.id === t.id || combat().sameTeam(source, t))) return false;
  return true;
}

// ---------- ป้ายปฏิกิริยาล่าสุดของการตี (ฉากตีปกติอ่านไปทำป้าย) ----------
function takeReaction() { const r = match.elemLast || null; match.elemLast = null; return r; }

// ท่อดาเมจที่ดาเมจเหลือ 0 (กันได้ทั้งก้อน/เพดาน): ไม่ติดคราบ แต่ไฟ/สายฟ้ายังจุดเมล็ดรอบตัวเป้า (ผู้ใช้ 2026-12-09 "อะไรก็ตามต้องทำปฏิกิริยาได้")
function seedTouch(p) {
  const el = current();
  if ((el !== "fire" && el !== "bolt") || !p || !p.pos) return;
  const source = match.effectSourceId && match.players[match.effectSourceId];
  if (source && (source.id === p.id || combat().sameTeam(source, p))) return;
  seedHit(p, el, source || null);
}
// ท่อดาเมจเรียกหลังดาเมจลง
function afterHit(p) {
  const el = current();
  if (!el) return null;
  const source = match.effectSourceId && match.players[match.effectSourceId];
  // ฮุค broadcast onElementHit(engine, เป้า, ธาตุ, ต้นตอ) — ดาเมจมีธาตุลงที่เป้า (ลวดของเคียวอิจิโร่ใต้ตัวเป้ารับธาตุ)
  if (p && p.pos) combat().broadcastHook("onElementHit", engine(), p, el, source || null);
  return apply(p, el, source || null);
}

// ธาตุ el ลงที่ t (ต้นตอ source) → ปฏิกิริยาที่เกิด | null
//  opts.noSwirl = คราบที่มาจากการพัด (ไม่พัดต่อ) · opts.force = ติดได้แม้เป็นตัวต้นตอเอง (Ophy: ยาที่ยิง/ดื่มโดนตัวเอง)
function apply(t, el, source, opts = {}) {
  if (source) noteSkillTilesEl(el, source.id);
  // ธาตุพืช: ไฟ/สายฟ้าลงข้างเมล็ดพืช = เบ่งบานเพลิง/สะพรั่ง — เช็คก่อน canTake (บัค 2026-12-09 "เมล็ดไม่ทำงานหลายครั้ง":
  //  ตีจนเป้าตาย/เป้าติดคราบไม่ได้ เดิมเมล็ดรอบตัวไม่แตก) · ศัตรูของผู้ตีเท่านั้น
  if ((el === "fire" || el === "bolt") && t && t.pos && !(source && (source.id === t.id || combat().sameTeam(source, t)))) seedHit(t, el, source);
  if (!ELEMENTS[el] || !canTake(t, source, opts.force)) return null;
  if (el === "wind") {
    const have = auraOf(t);
    // ลม/หินไม่ติดคราบ — ไม่เกิดปฏิกิริยาก็ยังเห็นว่าโดนธาตุ (ผู้ใช้ 2026-12-07 "ลมไม่ค่อยโชว์เอฟเฟกต์เท่ๆ") → client elTouch
    if (!have || opts.noSwirl) { if (!opts.noSwirl) fx("elemTouch", { id: t.id, el }); return null; }
    if (have === "poison") { clearAura(t); return react(t, "poison", "wind", source); } // กระจายพิษ
    if (!CLASSIC.has(have)) { fx("elemTouch", { id: t.id, el }); return null; } // ลม + แสง/มืด = ไม่เกิดปฏิกิริยา
    return windBurst([t], source);
  }
  if (el === "rock" && (auraOf(t) || floraAura(t)) === "plant") { fx("elemTouch", { id: t.id, el }); return null; } // หิน + พืช = ไม่ตกผลึก (แบบ Genshin)
  if (el === "rock") { // ตกผลึกก่อนเกิดปฏิกิริยาเสมอ (ไม่ติดคราบหิน · ไม่มีคราบ = ไม่มีผล)
    const have = auraOf(t);
    if (!have || opts.noSwirl) { if (!opts.noSwirl) fx("elemTouch", { id: t.id, el }); return null; }
    clearAura(t);
    return crystallize(t, have, source);
  }
  // ธาตุพืช: ไฟ/สายฟ้าลงข้างเมล็ดพืช = เบ่งบานเพลิง/สะพรั่ง · เป้าที่เร่งปฏิกิริยาอยู่โดนสายฟ้า/พืช = ทวีกระแส/แผ่ขยาย (ไม่ติดคราบ)
  if ((el === "bolt" || el === "plant") && quickened(t)) {
    if (catalyzed(t)) { fx("elemTouch", { id: t.id, el }); return null; } // ได้โบนัสไปแล้วตานี้
    return catalyze(t, el, source);
  }
  const real = auraOf(t), flora = floraAura(t);
  let have = real || flora;
  // บัค 2026-12-08 "เมล็ดไม่เกิด": ศัตรูบนพุ่มที่ติดคราบธาตุเดียวกับที่โดนอยู่แล้ว (เช่นโดนน้ำซ้ำ) เดิมแค่รีเฟรชคราบ
  //  → ยืนบนพุ่มดอกไม้ = ใช้คราบพืชจากพุ่มทำปฏิกิริยาแทน (น้ำซ้ำบนพุ่ม = เบ่งบาน · สายฟ้าซ้ำ = เร่งปฏิกิริยา · ไฟซ้ำ = เผาไหม้)
  if (flora && real && real === el && REACTIONS[pairKey(flora, el)]) have = flora;
  const r = have ? REACTIONS[pairKey(have, el)] : null;
  if (!have || !r || (have === el && el !== "light") || locked(t, r)) {
    setAura(t, el);
    fx("elemAura", { id: t.id, el });
    return null;
  }
  clearAura(t);
  return react(t, have, el, source);
}

// ---------- ปฏิกิริยา ----------
// คนที่โดนการกระทำเดียวกันอยู่แล้ว (พัดพา/ระเบิดธาตุหลายคน) — ลูกโซ่ไม่ลามเข้าไปซ้ำ (คนละครั้งต่อการกระทำ)
let chainBlock = new Set();
function withChainBlock(ids, fn) {
  const prev = chainBlock;
  chainBlock = new Set([...prev, ...ids]);
  try { return fn(); } finally { chainBlock = prev; }
}
//  chain = { from, step } = ปฏิกิริยาที่ลามมา (ลูกโซ่ — ผู้ใช้สั่ง 2026-11-14)
function react(t, a, b, source, chain = null) {
  const r = b === "wind" && a === "poison" ? REACTIONS.poisonWind : REACTIONS[pairKey(a, b)];
  if (!r) return null;
  if (r.special) { const o = reactSpecial(t, a, b, r, source); afterReaction(t, o || { key: r.key, name: r.name, a, b, id: t.id }, source); return o; }
  const C = combat();
  const at = t.pos ? { ...t.pos } : null;
  const ring = r.ring || r.push ? ringOf(t, source) : [];
  const lines = [];
  withReaction(a, b, () => withElement(null, () => {
    if (r.bonus) {
      const before = hpArm(t);
      if (r.pierce) C.dealDirect(t, r.bonus);
      else C.dealMixed(t, r.bonus);
      lines.push(`${t.name} -${Math.max(0, before - hpArm(t))}${r.pierce ? " (ทะลุเกราะ)" : ""}`);
    }
    if (r.shatter && t.alive && t.armor > 0) {
      const n = t.armor;
      while (t.armor > 0) C.loseArmor(t);
      lines.push(`เกราะ ${t.name} แตก -${n}`);
    }
    if (r.frost && t.alive) {
      const e = engine();
      const ft = rTurns(t, FROST_TURNS), rt = rTurns(t, ROOT_TURNS);
      if (ft > 0 && C.applyDebuff(t, "frostbite", 1, ft)) lines.push(`${t.name} น้ำแข็งกัด ${ft} เทิร์น`);
      if (rt > 0 && C.applyDebuff(t, "rooted", 1, rt + (e.hasActed(t.id) || e.actorId === t.id ? 1 : 0))) lines.push(`เดินไม่ได้ ${rt} เทิร์น`);
    }
    for (const u of ring) {
      if (!u.alive) continue;
      const before = hpArm(u);
      C.dealMixed(u, r.ring);
      lines.push(`${u.name} -${Math.max(0, before - hpArm(u))}`);
    }
    if (r.push && at) pushRing(at, t, ring, r.push);
    // ฮุค broadcast onReactionHit(engine, เป้า, { a, b, key, source }) — หลังดาเมจของปฏิกิริยา ก่อนตัดสินตาย (โจชัว: ไฟหล่อเลี้ยง ฟื้น 2)
    C.broadcastHook("onReactionHit", engine(), t, { a, b, key: r.key, source });
    for (const u of [t, ...ring]) killCheck(u, t);
  }));
  match.lastLog.push(`${chain ? "⛓️ " : ""}${ELEMENTS[a].icon}${ELEMENTS[b].icon} ${r.name}${chain ? " (ลูกโซ่)" : "!"} ${lines.join(" · ")}`.trim());
  const out = { key: r.key, name: r.name, a, b, id: t.id };
  if (!chain) match.elemLast = out;
  fx("elemReact", { key: r.key, name: r.name, a, b, id: t.id, at, ring: ring.map((u) => u.id), size: action().sizeOf(t), ...(ringR > 1 ? { wide: ringR } : {}), ...(chain ? { chainFrom: chain.from, step: chain.step } : {}) });
  if (!chain) sfx(r.key);
  // ลูกโซ่ (ผู้ใช้สั่ง 2026-11-14): ปฏิกิริยาเป้าเดียว (ระเหย/กัดเซาะ/เยือกแข็ง/นำไฟฟ้า) ลามไปศัตรูที่ยืนติดกันซึ่งมีคราบธาตุเดียวกับคราบที่ถูกใช้ (a)
  //  ลามต่อเป็นทอดๆ จนไม่มีคนติดคราบยืนติด · คนละครั้งต่อการตี · ผลเท่าปฏิกิริยาเดิม (ไม่รวมดาเมจของการตี)
  if (!chain && !r.ring && !r.push) {
    const seen = new Set([t.id, ...chainBlock]), hit = [];
    let frontier = [t], step = 0;
    while (frontier.length) {
      step++;
      const next = [];
      for (const f of frontier) {
        for (const u of ringOf(f, source)) {
          if (seen.has(u.id) || auraOf(u) !== a) continue;
          seen.add(u.id);
          clearAura(u);
          react(u, a, b, source, { from: f.id, step });
          hit.push(u);
          next.push(u);
        }
      }
      frontier = next;
    }
    for (const u of hit) if (!u.alive) u.pos = null;
    if (hit.length) out.chain = hit.length;
  }
  afterReaction(t, out, source);
  return out;
}
// ตกผลึก 🪨 (ธาตุหิน + คราบใดก็ได้): คราบหาย · ไม่มีดาเมจ · ถูกตรึง (rooted) 1 เทิร์น (ไม่ลามลูกโซ่)
function crystallize(t, a, source) {
  const r = REACTIONS.rock;
  const e = engine();
  const lines = [];
  const rt = rTurns(t, CRYSTAL_ROOT);
  if (rt > 0 && t.alive && combat().applyDebuff(t, "rooted", 1, rt + (e.hasActed(t.id) || e.actorId === t.id ? 1 : 0))) lines.push(`${t.name} ถูกตรึง ${rt} เทิร์น`);
  // ผลึกหินคุ้มกันผู้โจมตี: โล่ CRYSTAL_SHIELD (ผู้ใช้ 2026-12-07) — ไม่มีต้นตอ/ต้นตอตายแล้ว = ไม่มีโล่
  if (source && source.alive && source.id !== t.id) {
    source.shield = (source.shield || 0) + CRYSTAL_SHIELD;
    lines.push(`${source.name} ได้โล่ +${CRYSTAL_SHIELD}`);
  }
  match.lastLog.push(`${ELEMENTS[a].icon}🪨 ${r.name}! ${lines.join(" · ")}`.trim());
  const out = { key: r.key, name: r.name, a, b: "rock", id: t.id };
  match.elemLast = out;
  fx("elemReact", { key: r.key, name: r.name, a, b: "rock", id: t.id, at: t.pos ? { ...t.pos } : null, ring: [], size: action().sizeOf(t) });
  sfx("crystal"); // client audio.js elem_crystal (หินถล่ม)
  afterReaction(t, out, source);
  return out;
}
// ฮุค broadcast afterReaction(engine, เป้า, { ...ปฏิกิริยา, source }) — หลังปฏิกิริยาจบ (รวมลูกโซ่) · คราบของเป้าถูกใช้ไปแล้ว
//  โจชัว ร่างนกเพลิง: ติดคราบไฟต่อทันที (GRID_PLAN §7.41)
function afterReaction(t, info, source) {
  if (!t) return;
  combat().broadcastHook("afterReaction", engine(), t, { ...info, source: source || null });
}
const hpArm = (u) => (u.hp || 0) + (u.armor || 0) + (u.shield || 0);
function killCheck(u, main) {
  if (!u || !u.alive || u.hp > 0) return;
  combat().instantDeath(u);
  if (!u.alive) {
    match.lastLog.push(`💀 ${u.name} เลือดจริงหมด ตกรอบ!`);
    if (u !== main) u.pos = null; // เป้าหลัก: ผู้เรียก (strike/skillStrike) เก็บช่องเอง
  }
}

// ศัตรูของต้นตอที่ยืนรอบตัว t (8 ทิศรอบกล่องของ t · ตัวใหญ่นับทั้งกล่อง) — ไม่มีต้นตอ = ทุกคนยกเว้น t
//  withRing(r, fn): ขยายวงรอบตัวชั่วคราว (Ophy: ดื่มยาทำปฏิกิริยาเอง = 5×5 → r 2)
let ringR = 1;
function withRing(r, fn) {
  const prev = ringR;
  ringR = Math.max(1, r | 0);
  try { return fn(); } finally { ringR = prev; }
}
function ringOf(t, source) {
  if (!t || !t.pos) return [];
  const tb = { x: t.pos.x, y: t.pos.y, size: action().sizeOf(t) };
  return Object.values(match.players).filter((u) => u !== t && u.alive && u.pos && canTake(u, source) &&
    cheb(tb, { x: u.pos.x, y: u.pos.y, size: action().sizeOf(u) }) <= ringR);
}
// ช่องว่างระหว่างสองกล่องแบบเชบีเชฟ (0 = ทับ/ติดกัน)
function cheb(a, b) {
  const W = Board.wrapCols ? Board.wrapCols() : 0;
  let dx;
  if (W) {
    const f = ((b.x - a.x) % W + W) % W, r = ((a.x - b.x) % W + W) % W;
    dx = Math.min(Math.max(0, f - (a.size - 1)), Math.max(0, r - (b.size - 1)));
  } else dx = Math.max(0, a.x - (b.x + b.size - 1), b.x - (a.x + a.size - 1));
  const dy = Math.max(0, a.y - (b.y + b.size - 1), b.y - (a.y + a.size - 1));
  return Math.max(dx, dy);
}
// ผลักคนรอบวงออกจากจุดระเบิด n ช่อง (ทิศออกจากกลางตัวเป้า)
function pushRing(at, t, ring, n) {
  const Ice = lazyRequire("./ice");
  const ctx = Ice.begin();
  const s = action().sizeOf(t);
  const cx = at.x + (s - 1) / 2, cy = at.y + (s - 1) / 2;
  for (const u of ring) {
    if (!u.alive || !u.pos) continue;
    const us = action().sizeOf(u);
    const W = Board.wrapCols ? Board.wrapCols() : 0;
    let dx = u.pos.x + (us - 1) / 2 - cx;
    if (W) { dx = ((dx % W) + W) % W; if (dx > W / 2) dx -= W; }
    const dy = u.pos.y + (us - 1) / 2 - cy;
    const dir = { x: Math.sign(Math.round(dx * 2)), y: Math.sign(Math.round(dy * 2)) };
    if (!dir.x && !dir.y) continue;
    Ice.pushUnit(u, dir, ctx, n);
  }
  Ice.flush(ctx);
}

// ---------- พัดพา ----------
//  sources = คนที่โดนลมพร้อมกัน (ลมตีคนเดียว = [t] · ระเบิดลม = ศัตรูในวง)
//  ถ่ายภาพคราบก่อน → ศัตรูรอบตัวแต่ละคนได้ธาตุที่มาถึงทีละอันตามลำดับ ORDER (คราบใหม่ไม่ถูกพัดต่อ)
//   ผู้รับที่เป็นต้นลมด้วย: คราบเดิมยังอยู่ให้ธาตุที่มาถึงทำปฏิกิริยา (ตัวอย่างที่ผู้ใช้เลือก: ข 💧 โดน 🔥 = ระเหย แล้ว ❄️ ติดคราบ)
//   ต้นลมที่ไม่มีอะไรมาถึง = คราบหาย (ถูกพัดออกไปแล้ว)
function windBurst(sources, source) {
  const snap = [];
  for (const s of sources) {
    const el = auraOf(s);
    if (!el || !CLASSIC.has(el) || !canTake(s, source)) continue;
    snap.push({ from: s, el });
  }
  if (!snap.length) return null;
  const incoming = new Map(); // ผู้รับ → Set ธาตุ
  for (const { from, el } of snap) {
    if (!CLASSIC.has(el)) continue;
    for (const u of withRing(SWIRL_RING, () => ringOf(from, source))) {
      if (!incoming.has(u)) incoming.set(u, new Set());
      incoming.get(u).add(el);
    }
  }
  const got = [];
  withChainBlock([...incoming.keys(), ...snap.map((x) => x.from)].map((u) => u.id), () => {
    for (const [u, els] of incoming) {
      for (const el of ORDER) {
        if (!els.has(el) || !u.alive) continue;
        apply(u, el, source, { noSwirl: true });
        got.push(u);
      }
    }
  });
  for (const { from } of snap) if (!incoming.has(from)) clearAura(from);
  // ดาเมจของพัดพา: เป้า + ทุกคนที่โดนพัดไป คนละ SWIRL_DMG (เกราะรับก่อน · ไม่มีธาตุ · นับเป็นดาเมจปฏิกิริยา)
  const hurt = [...new Set([...snap.map((x) => x.from), ...incoming.keys()])];
  const dmgLines = [];
  withReaction("wind", snap[0].el, () => withElement(null, () => {
    const C = combat();
    for (const u of hurt) {
      if (!u.alive) continue;
      const before = hpArm(u);
      C.dealMixed(u, SWIRL_DMG);
      dmgLines.push(`${u.name} -${Math.max(0, before - hpArm(u))}`);
    }
    for (const u of hurt) killCheck(u, sources[0]);
  }));
  const main = sources[0];
  match.lastLog.push(`🌪️ พัดพา! ${snap.map((s) => `${ELEMENTS[s.el].icon} ${s.from.name}`).join(" · ")}${got.length ? ` → ${[...new Set(got)].map((u) => u.name).join(", ")}` : ""}${dmgLines.length ? ` · ${dmgLines.join(" · ")}` : ""}`);
  const out = { key: "swirl", name: REACTIONS.wind.name, a: "wind", b: snap[0].el, id: main.id };
  match.elemLast = out;
  fx("elemReact", { key: "swirl", name: out.name, a: "wind", b: snap[0].el, id: main.id, at: main.pos ? { ...main.pos } : null,
    from: snap.map((s) => ({ id: s.from.id, el: s.el })), els: [...new Set(snap.map((s) => s.el))], ring: [...incoming.keys()].map((u) => u.id), size: action().sizeOf(main) });
  sfx("swirl");
  return out;
}

// ---------- พื้นธาตุ: จบตาบนช่องธาตุ = ติดคราบ (ผู้ใช้ตอบ "ใช่" 2026-11-14) ----------
//  🔥 ลาวา · พื้นไฟ (นกหวีด/Eos) · กองไฟดิเอโก้ ❄️ น้ำแข็งลื่น · ธารน้ำแข็ง 💧 น้ำตื้น · น้ำวน · พื้นเปียก
//  พื้นที่มีเจ้าของ: เจ้าของ/ทีมเดียวกันไม่ติด · ต้นตอ = เจ้าของ (ปฏิกิริยาไม่โดนทีมเจ้าของ) · ตัวใหญ่ = ช่องแรกที่เจอตามลำดับ ไฟ → น้ำแข็ง → น้ำ
function terrainAt(x, y) {
  const Ice = lazyRequire("./ice");
  const map = action().boardMap();
  const sp = Board.specialAt(map, x, y);
  const k = Board.key(x, y);
  const owned = (o) => (o && typeof o === "object" ? o.owner : typeof o === "string" ? o : null) || null;
  const out = [];
  const flame = Ice.flameAt(x, y);
  const pyre = match.board && match.board.diego && match.board.diego.fire && match.board.diego.fire[k];
  if (sp === "lava" || sp === "flame" || flame || pyre) out.push({ el: "fire", owner: owned(pyre) || owned(flame) });
  const ice = Ice.iceAt(x, y);
  if (sp === "ice" || ice) out.push({ el: "ice", owner: owned(ice) });
  if (sp === "shallow" || sp === "whirl" || sp === "wet" || Ice.wetAt(x, y)) out.push({ el: "water", owner: null });
  return out;
}
function terrainAura(p) {
  if (!p || !p.alive || !p.pos) return null;
  const tiles = Board.footprint(p.pos.x, p.pos.y, action().sizeOf(p));
  const found = tiles.flatMap((t) => terrainAt(t.x, t.y));
  for (const el of ["fire", "ice", "water"]) {
    const hit = found.filter((f) => f.el === el);
    if (!hit.length) continue;
    const foe = hit.find((f) => !f.owner) || hit.find((f) => { const o = match.players[f.owner]; return !o || (o.id !== p.id && !combat().sameTeam(o, p)); });
    if (!foe) continue;
    const src = foe.owner && match.players[foe.owner];
    const run = () => apply(p, el, src || null);
    return src ? combat().withEffectSource(src, run) : run();
  }
  return null;
}

// ---------- น้ำแข็งกัด (สถานะ frostbite): ต้นเทิร์นเสีย 1 (เกราะก่อน) แล้วลดทีละ 1 — เรียกคู่กับ tickBurn ใน dealRound ----------
function tickFrost(e, p) {
  lazyRequire("../characters/_universal_status").tickDot(e, p, "frostbite", { icon: "🥶", name: "น้ำแข็งกัด", unit: "เทิร์น", dmg: 1 });
}

// ---------- ส่งให้ client ----------
function pub(p) { return auraOf(p) || floraAura(p); }
// ยืนบนพุ่มดอกไม้ของศัตรู (เซลิน) = มีคราบพืชตลอดที่ยืนอยู่ (ผู้ใช้ 2026-12-08) — ใช้เมื่อไม่มีคราบจริง · ปฏิกิริยาไม่ลบพุ่ม (เผาไหม้ไหม้พุ่มเอง)
//  + พุ่มบนแผนที่ทุกแบบ = ทุกคนที่ยืน (ผู้ใช้ 2026-12-09 — Flora.plantUnder)
function floraAura(p) { return p && p.statuses && lazyRequire("./flora").plantUnder(p) ? "plant" : null; }
function fx(event, payload) {
  try { engine().boardFx(event, payload); } catch (_) { /* เทสต์ไม่มีห้อง */ }
}
function sfx(key) {
  try { engine().sfx(`elem_${key}`); } catch (_) { /* เทสต์ */ }
}

// ============================================================
//  ปฏิกิริยาของธาตุใหม่ (Master — GRID_PLAN §7.34 · ชื่อ/ตัวเลขผู้ใช้ 2026-11-15)
//   หมอกพิษ ☠️🔥 หมอก 3×3 ที่เป้า 3 เทิร์น — คนในหมอกตาบอด + เสีย 1 ทุกต้นเทิร์น
//   กระตุ้น ☠️⚡ 3 เทิร์น ดาเมจต่อเทิร์นทุกแบบ ×2 (สถานะ stirred)
//   กระจายพิษ ☠️🌪️ พิษร้ายของเป้า (เทิร์นเท่าเดิม) ไปติดศัตรูในกรอบ 5×5 รอบเป้า
//   หลุมดำ ✨🌑 ที่เป้า 3 เทิร์น — ทุกต้นเทิร์นดูดคนในกรอบ 5×5 เข้ากลาง 1 ช่อง (ถูกดูด −1 · คนกลาง −2) · ครบแล้วระเบิด 3 ใน 3×3
//   แสงจ้า ✨✨ ตาบอด + ลบสกิลติดตัว 3 เทิร์น
//   หลุมดำ/แสงจ้า: เป้าที่โดนแล้วโดนปฏิกิริยาเดิมไม่ได้อีก 5 เทิร์น (ผู้ใช้: กันเฉพาะปฏิกิริยาเดิม)
// ============================================================
const FOG_RADIUS = 1, HOLE_RADIUS = 2, SPREAD_RADIUS = 2, HOLE_BLAST = 3, HOLE_BLAST_RADIUS = 1;

function locked(t, r) {
  if (!r || !r.lock || !t || !t.reactLock) return false;
  const until = t.reactLock[r.key];
  return until != null && (match.roundNumber || 0) < until;
}
function lockFor(t, r) {
  if (!r.lock || !t) return;
  t.reactLock = t.reactLock || {};
  t.reactLock[r.key] = (match.roundNumber || 0) + REACT_LOCK + 1;
}
function withReaction(a, b, fn) {
  const prev = match.reactEls;
  match.reactEls = [a, b];
  try { return fn(); } finally { match.reactEls = prev; }
}
// ศัตรูของต้นตอในกรอบ (2r+1)×(2r+1) รอบกล่อง box (นับทั้งกล่อง · ตัวใหญ่ทับช่องไหนก็นับ)
function unitsAround(box, r, source, { withMain = null } = {}) {
  return Object.values(match.players).filter((u) => u.alive && u.pos && (u === withMain || canTake(u, source)) &&
    cheb(box, { x: u.pos.x, y: u.pos.y, size: action().sizeOf(u) }) <= r);
}
const boxOfUnit = (t) => ({ x: t.pos.x, y: t.pos.y, size: action().sizeOf(t) });
function blindTurns(u, n) {
  const C = combat();
  return C.applyDebuff(u, "blind", 1, n);
}

function reactSpecial(t, a, b, r, source) {
  const C = combat();
  const at = t.pos ? { ...t.pos } : null;
  const size = action().sizeOf(t);
  const lines = [];
  let ring = [];
  withReaction(a, b, () => withElement(null, () => {
    if (r.key === "fog" && at) {
      const f = addField("fog", t, source, FOG_TURNS, a, b);
      ring = unitsAround(f.box, FOG_RADIUS, source, { withMain: t });
      for (const u of ring) if (rTurns(u, 1) > 0 && blindTurns(u, rTurns(u, 1))) lines.push(`${u.name} ตาบอด`);
      lines.unshift(`หมอกพิษ 3×3 ${FOG_TURNS} เทิร์น`);
    } else if (r.key === "stir") {
      const n = rTurns(t, STIR_TURNS);
      if (n > 0 && C.applyDebuff(t, "stirred", 1, n)) lines.push(`${t.name} ดาเมจต่อเทิร์น ×2 ${n} เทิร์น`);
    } else if (r.key === "spread" && at) {
      const turns = (t.statuses && t.statuses.poison) || 0;
      ring = unitsAround(boxOfUnit(t), SPREAD_RADIUS, source).filter((u) => u !== t);
      if (turns > 0) for (const u of ring) if (engine().applyPoison(u, turns)) lines.push(`${u.name} พิษร้าย ${turns} เทิร์น`);
    } else if (r.key === "hole" && at) {
      addField("hole", t, source, HOLE_TURNS, a, b);
      lines.push(`หลุมดำ ${HOLE_TURNS} เทิร์น`);
    } else if (r.key === "bloom" && at) {
      // เบ่งบาน 1 ครั้ง = 2 เมล็ด (ผู้ใช้ 2026-12-08): ช่องเป้า + ช่องว่างที่ติดกัน
      const spots = seedSpots(t, SEED_PER_BLOOM);
      const got = spots.length ? spots.map((sp) => addSeed(t, source, sp)) : [addSeed(t, source)];
      lines.push(`เมล็ดพืช 🌱 ×${got.length} แตกต้นเทิร์นที่ ${(match.roundNumber || 0) + SEED_TURNS}`);
      if (got.some((x) => x.evicted)) lines.push("เมล็ดเก่าสุดแตกทันที (เกิน 5)");
    } else if (r.key === "quicken") {
      const n = rTurns(t, QUICKEN_TURNS);
      if (n > 0 && C.applyDebuff(t, "quicken", 1, n)) lines.push(`${t.name} เร่งปฏิกิริยา ${n} เทิร์น`);
      // ตอนเกิดปฏิกิริยา = ดาเมจปฏิกิริยา +2 ทันที (ผู้ใช้ 2026-12-08 "ทางอ้อม") — ก้อนแยกจากการตี ไม่คูณคริ · ตีครั้งต่อไปค่อยเป็นทวีกระแส/แผ่ขยาย
      const before = hpArm(t);
      combat().dealMixed(t, CATALYZE_BONUS);
      killCheck(t, t);
      lines.push(`${t.name} -${Math.max(0, before - hpArm(t))}`);
    } else if (r.key === "burning" && at) {
      if (engine().applyBurn(t, BURNING_BURN)) lines.push(`${t.name} ลุกไหม้ ${BURNING_BURN}`);
      ring = unitsAround(boxOfUnit(t), 1, source).filter((u) => u !== t);
      for (const u of ring) if (engine().applyBurn(u, BURNING_BURN)) lines.push(`${u.name} ลุกไหม้ ${BURNING_BURN}`);
      // พุ่มใต้เป้าติดไฟ → ลามไปพุ่มที่ติดกันเทิร์นละ 1 ช่อง (tickFlowerFire) · ช่องที่ไหม้เวลาลด 2/เทิร์น (ผู้ใช้ 2026-12-08 — เดิมไหม้หมดทั้งผืนทันที)
      const lit = igniteFlowers(t, source);
      if (lit.length) lines.push(`พุ่มดอกไม้ติดไฟ ${lit.length} ช่อง (ลามเทิร์นละช่อง)`);
      if (lit.length) fx("elemField", { kind: "flowerFire", id: `ff${t.id}${match.roundNumber || 0}`, at, tiles: lit, ids: [] });
    } else if (r.key === "glare") {
      const n = rTurns(t, GLARE_TURNS);
      if (n > 0 && blindTurns(t, n)) lines.push(`${t.name} ตาบอด ${n} เทิร์น`);
      if (engine().applyPassiveSeal && engine().applyPassiveSeal(t, GLARE_TURNS) !== false) lines.push(`สกิลติดตัวใช้ไม่ได้ ${GLARE_TURNS} เทิร์น`);
    }
    lockFor(t, r);
  }));
  match.lastLog.push(`${ELEMENTS[a].icon}${ELEMENTS[b].icon} ${r.name}! ${lines.join(" · ")}`.trim());
  const out = { key: r.key, name: r.name, a, b, id: t.id };
  match.elemLast = out;
  fx("elemReact", { key: r.key, name: r.name, a, b, id: t.id, at, ring: ring.filter((u) => u !== t).map((u) => u.id), size });
  sfx(r.key);
  return out;
}

// ---------- พื้นที่ค้างของปฏิกิริยา (หมอกพิษ / หลุมดำ) — ลงผลต้นเทิร์น (phases/draw.js dealRound หลังลูปผู้เล่น) ----------
function addField(kind, t, source, turns, a, b) {
  match.elemFields = match.elemFields || [];
  const s = action().sizeOf(t);
  // กลางกรอบ = ช่องกลางตัวเป้า (ตัวใหญ่ = ช่องบนซ้ายของกลาง)
  const c = Math.floor((s - 1) / 2);
  const f = {
    id: `${kind}${match.elemFieldSeq = (match.elemFieldSeq || 0) + 1}`, kind,
    box: { x: t.pos.x + c, y: t.pos.y + c, size: 1 }, turns, srcId: source ? source.id : null, a, b,
  };
  match.elemFields.push(f);
  return f;
}
function resetFields() { match.elemFields = []; match.elemSeeds = []; match.elemSeedHits = null; }
function fieldsPub() {
  return (match.elemFields || []).map((f) => ({ id: f.id, kind: f.kind, x: f.box.x, y: f.box.y, turns: f.turns,
    r: f.kind === "fog" ? FOG_RADIUS : HOLE_RADIUS }));
}
function tickFields() {
  tickSeeds(); // เมล็ดพืช (เบ่งบาน) นับลง/แตก
  const list = match.elemFields || [];
  if (!list.length) return;
  const keep = [];
  for (const f of list) {
    const src = (f.srcId && match.players[f.srcId]) || null;
    const run = () => withReaction(f.a, f.b, () => withElement(null, () => tickField(f, src)));
    if (src) combat().withEffectSource(src, run); else run();
    f.turns--;
    if (f.turns > 0) { keep.push(f); continue; }
    if (f.kind === "hole") {
      const boom = () => withReaction(f.a, f.b, () => withElement(null, () => holeBlast(f, src)));
      if (src) combat().withEffectSource(src, boom); else boom();
    }
    fx("elemField", { kind: f.kind, id: f.id, at: { x: f.box.x, y: f.box.y }, end: true });
  }
  match.elemFields = keep;
}
function tickField(f, src) {
  const C = combat();
  if (f.kind === "fog") {
    const hit = unitsAround(f.box, FOG_RADIUS, src);
    const lines = [], hits = [];
    for (const u of hit) {
      const before = hpArm(u);
      C.dealMixed(u, 1);
      blindTurns(u, 1);
      const d = Math.max(0, before - hpArm(u));
      lines.push(`${u.name} -${d}`);
      hits.push({ id: u.id, dmg: d, at: u.pos ? { ...u.pos } : null });
      killCheck(u, null);
    }
    if (hit.length) match.lastLog.push(`☠️ หมอกพิษ ${lines.join(" · ")}`);
    fx("elemField", { kind: "fog", id: f.id, at: { x: f.box.x, y: f.box.y }, ids: hit.map((u) => u.id), hits });
    return;
  }
  if (f.kind === "hole") {
    const Ice = lazyRequire("./ice");
    const near = unitsAround(f.box, HOLE_RADIUS, src);
    const ctx = Ice.begin();
    const pulled = [];
    for (const u of near) {
      if (!u.alive || !u.pos) continue; // ตัวก่อนหน้าถูกดูดไถลมาชนตายไปแล้ว (Ice Spike)
      const ub = boxOfUnit(u);
      if (cheb(f.box, ub) === 0) continue; // ทับกลางอยู่แล้ว
      const us = ub.size, ucx = u.pos.x + (us - 1) / 2, ucy = u.pos.y + (us - 1) / 2;
      const dir = { x: Math.sign(f.box.x - ucx), y: Math.sign(f.box.y - ucy) };
      if (!dir.x && !dir.y) continue;
      Ice.pushUnit(u, dir, ctx, 1);
      pulled.push(u);
    }
    Ice.flush(ctx);
    const lines = [], hits = [];
    for (const u of near) {
      if (!u.alive || !u.pos) continue;
      const centre = cheb(f.box, boxOfUnit(u)) === 0;
      const before = hpArm(u);
      C.dealMixed(u, centre ? 2 : 1);
      const d = Math.max(0, before - hpArm(u));
      lines.push(`${u.name} -${d}`);
      hits.push({ id: u.id, dmg: d, at: u.pos ? { ...u.pos } : null });
      killCheck(u, null);
    }
    if (lines.length) match.lastLog.push(`🕳️ หลุมดำดูด ${lines.join(" · ")}`);
    // client (useBoardEventFx elemField): ตัวเลขดาเมจ + วงดูด — เดิมไม่มีตัวรับ ผู้เล่นเลยเห็นว่าหลุมดำไม่ทำดาเมจ (ผู้ใช้ 2026-12-04)
    fx("elemField", { kind: "hole", id: f.id, at: { x: f.box.x, y: f.box.y }, ids: near.map((u) => u.id), pulled: pulled.map((u) => u.id), hits });
  }
}
function holeBlast(f, src) {
  const C = combat();
  const hit = unitsAround(f.box, HOLE_BLAST_RADIUS, src);
  const lines = [], hits = [];
  for (const u of hit) {
    const before = hpArm(u);
    C.dealMixed(u, HOLE_BLAST);
    const d = Math.max(0, before - hpArm(u));
    lines.push(`${u.name} -${d}`);
    hits.push({ id: u.id, dmg: d, at: u.pos ? { ...u.pos } : null });
    killCheck(u, null);
  }
  match.lastLog.push(`💥 หลุมดำระเบิด${lines.length ? ` ${lines.join(" · ")}` : ""}`);
  fx("elemField", { kind: "holeBlast", id: f.id, at: { x: f.box.x, y: f.box.y }, ids: hit.map((u) => u.id), hits });
  sfx("hole_blast");
}

// ============================================================
//  ธาตุพืช 🌿 — ปฏิกิริยาแบบ Genshin (ผู้ใช้ 2026-12-08 · ตัวเลขผู้ใช้อนุมัติ · GRID_PLAN §8.7.2)
//   เบ่งบาน 🌿💧 เมล็ดพืช 🌱 ×2 ติดพื้น ข้างตัวเป้า (ช่องรอบตัว 8 ทิศ · ช่องว่างก่อน · รอบตัวเต็ม = ช่องเป้า — ผู้ใช้ 2026-12-08) → แตกต้นเทิร์นที่ +3 (ผู้ใช้ 2026-12-08 — +2 สั้นไป): เสียหาย 2 ทุกคนรอบตัว 1 ช่อง (รวมพวกเดียวกัน/คนสร้าง — แบบ Genshin)
//     บนแผนที่ได้สูงสุด 5 เมล็ด (เกิน = เมล็ดเก่าสุดแตกทันที)
//     จุดเมล็ด (ผู้ใช้ 2026-12-08): ไฟ/สายฟ้าลงคนที่อยู่ห่างเมล็ด ≤ 2 · หรือสกิล/ระเบิดธาตุไฟ/สายฟ้าที่พื้นที่คลุมช่องเมล็ด (seedTileHit)
//     เบ่งบานเพลิง: ไฟจุดเมล็ด = ระเบิดทันที เสียหาย 2 ทุกคนรัศมี 2
//     ตัวเอง/เพื่อนร่วมทีมของต้นตอ (คนสร้าง — แตกเอง · ผู้จุด — เบ่งบานเพลิง) เสียหายครึ่งเดียว ปัดลง (ผู้ใช้ 2026-12-08)
//     เบ่งบานสะพรั่ง: สายฟ้าจุดเมล็ด = เมล็ดพุ่งใส่ศัตรูของผู้จุดที่ใกล้สุดในระยะ 5 เสียหาย 2 (ไม่มีเป้า = ฝ่อ)
//   เร่งปฏิกิริยา 🌿⚡ ดาเมจปฏิกิริยา +2 ตอนเกิด (ไม่คูณคริ) + สถานะ quicken 2 เทิร์น: โดนสายฟ้า = ทวีกระแส +2 · โดนพืช = แผ่ขยาย +2 (ไม่ติดคราบ · ใช้ได้จนหมดเวลา)
//   เผาไหม้ 🌿🔥 เป้า + ศัตรูรอบตัว 1 ช่อง ลุกไหม้ 2 · เป้ายืนบนพุ่มดอกไม้ = ไฟลามพุ่มที่ต่อกัน (4 ทิศ) ศัตรูบนนั้นลุกไหม้ 1 พุ่มไหม้หาย
//   ดาเมจของปฏิกิริยาไม่มีธาตุ (ไม่จุดเมล็ดต่อ) · ฝั่ง client: state.elemSeeds · fx elemSeed / elemField flowerFire
// ============================================================
const SEED_TURNS = 3, SEED_PER_BLOOM = 2, SEED_MAX = 5, SEED_DMG = 2, SEED_R = 1, SEED_TRIGGER = 2;
const BURGEON_DMG = 2, BURGEON_R = 2, HYPER_DMG = 2, HYPER_RANGE = 5; // เบ่งบานเพลิง/สะพรั่ง 3 → 2 (ผู้ใช้ 2026-12-10)
const SEED_DMG_CAP = 5; // ดาเมจจากเมล็ดรวมสูงสุดต่อคนต่อตา (ผู้ใช้ 2026-12-17 — เดิม 5 ลูก = 10 ใส่ทุกคนที่ยืนติดกัน) · ฝ่ายเดียวกับต้นตอ = ครึ่งเดียว ปัดลง
const QUICKEN_TURNS = 2, CATALYZE_BONUS = 2;
const BURNING_BURN = 2, FLOWER_BURN = 1;

// ทวีกระแส/แผ่ขยาย: คนหนึ่งโดนได้ 1 ครั้งต่อตา — สถานะเร่งปฏิกิริยาไม่ถูกใช้หมดเหมือนคราบ เดิมทุกการโจมตีในตาเดียวได้โบนัสซ้ำไม่จำกัด (2026-12-17)
const catKey = () => `${match.roundNumber || 0}:${match.actorId || ""}`;
const catalyzed = (t) => !(t.summon && (t.summon.kind === "eosMob" || t.summon.whaleProxy)) && !!t.elemCat && t.elemCat === catKey();
const quickened = (t) => !!(t && t.statuses && (t.statuses.quicken || 0) > 0);
// ทวีกระแส (⚡) / แผ่ขยาย (🌿): ดาเมจเพิ่มบนเป้าที่เร่งปฏิกิริยาอยู่
function catalyze(t, el, source) {
  const key = el === "bolt" ? "aggravate" : "spread_plant";
  const name = el === "bolt" ? "ทวีกระแส" : "แผ่ขยาย";
  t.elemCat = catKey();
  const before = hpArm(t);
  const crit = match.elemCritMult > 1 ? match.elemCritMult : 1; // ตีปกติที่ติดคริ = โบนัสคูณคริด้วย (ผู้ใช้ 2026-12-08)
  withReaction(el, "plant", () => withElement(null, () => {
    combat().dealMixed(t, CATALYZE_BONUS * crit);
    killCheck(t, t);
  }));
  const d = Math.max(0, before - hpArm(t));
  match.lastLog.push(`${ELEMENTS[el].icon}🌿 ${name}${crit > 1 ? ` คริติคอล ×${crit}` : ""}! ${t.name} -${d}`);
  const out = { key, name, a: "plant", b: el, id: t.id };
  match.elemLast = out;
  fx("elemReact", { key, name, a: "plant", b: el, id: t.id, at: t.pos ? { ...t.pos } : null, ring: [], size: action().sizeOf(t) });
  sfx(key);
  afterReaction(t, out, source);
  return out;
}
// ---------- เมล็ดพืช ----------
// ช่องเมล็ด: รอบกล่องตัวเป้า 8 ทิศ · ในกระดาน · ไม่ใช่สิ่งกีดขวาง · ยังไม่มีเมล็ด · ช่องว่าง (ไม่มีคนยืน) ก่อน แล้วสุ่ม
function seedSpots(t, n) {
  // บัค 2026-12-08 (ผู้ใช้: "มีคนหรือสิ่งกีดขวางบางช่องแล้วเมล็ดไม่เกิด"): เดิมช่องว่างรอบตัวไม่พอ = วางทับช่องที่มีคนยืน (หมากบังจนมองไม่เห็น)
  //  → หาช่องว่างไล่วงออกไปทีละชั้น (รอบตัว 1 → 2 ช่อง) ก่อน · ไม่มีช่องว่างเลยค่อยวางใต้คน
  const map = action().boardMap(), sz = action().sizeOf(t);
  const taken = new Set((match.elemSeeds || []).map((x) => Board.key(x.x, x.y)));
  const occ = new Set();
  for (const u of Object.values(match.players)) if (u.alive && u.pos) for (const q of Board.footprint(u.pos.x, u.pos.y, action().sizeOf(u))) occ.add(Board.key(q.x, q.y));
  const pick = (arr) => arr.splice(Math.floor(Math.random() * arr.length), 1)[0];
  const out = [], busy = [], seen = new Set();
  // ไกลสุด SEED_TRIGGER ช่อง — เมล็ดต้องอยู่ในระยะที่ตีเป้าแล้วจุดได้ (บัค 2026-12-09: เดิมไกลถึง 3 แต่ระยะจุด 2 = ตีแล้วไม่แตก)
  for (let r = 1; r <= SEED_TRIGGER && out.length < n; r++) {
    const free = [];
    for (let y = t.pos.y - r; y <= t.pos.y + sz - 1 + r; y++) for (let x0 = t.pos.x - r; x0 <= t.pos.x + sz - 1 + r; x0++) {
      if (x0 >= t.pos.x && x0 < t.pos.x + sz && y >= t.pos.y && y < t.pos.y + sz) continue;
      const x = Board.wx ? Board.wx(x0) : x0, k = Board.key(x, y);
      if (seen.has(k)) continue;
      seen.add(k);
      if (!Board.inBounds(map, x, y) || map.terrain[k] || taken.has(k)) continue;
      (occ.has(k) ? (r === 1 ? busy : []) : free).push({ x, y });
    }
    while (out.length < n && free.length) out.push(pick(free));
  }
  while (out.length < n && busy.length) out.push(pick(busy));
  return out;
}
function addSeed(t, source, at = null) {
  match.elemSeeds = match.elemSeeds || [];
  const s = action().sizeOf(t), c = Math.floor((s - 1) / 2);
  const seed = { id: `seed${match.elemSeedSeq = (match.elemSeedSeq || 0) + 1}`, x: at ? at.x : t.pos.x + c, y: at ? at.y : t.pos.y + c, srcId: source ? source.id : null, turns: SEED_TURNS };
  match.elemSeeds.push(seed);
  fx("elemSeed", { kind: "spawn", id: seed.id, at: { x: seed.x, y: seed.y } });
  if (match.elemSeeds.length > SEED_MAX) {
    const old = match.elemSeeds.shift();
    seedBlast(old, "burst");
    return { ...seed, evicted: true };
  }
  return seed;
}
// เพดานเมล็ดต่อคน: ทุกลูกยังแตกพร้อมกัน แต่ดาเมจใส่คนเดิมรวมไม่เกิน SEED_DMG_CAP ใน "ตา" เดียวกัน (2 + 2 + 1)
//  ตา = ตาของคนที่กำลังเล่น (ตี + สกิล + เมล็ดล้น 5 รวมกัน) · แตกเองต้นเทิร์น = อีกหน้าต่างหนึ่ง · มอนสเตอร์/ปลาวาฬของสนามไม่มีเพดาน
let seedTick = false;
function seedHits() {
  const key = `${match.roundNumber || 0}:${seedTick ? "tick" : match.actorId || ""}`;
  if (!match.elemSeedHits || match.elemSeedHits.key !== key) match.elemSeedHits = { key, n: {} };
  return match.elemSeedHits.n;
}
const seedLeft = (u, own = false) => (u.summon && (u.summon.kind === "eosMob" || u.summon.whaleProxy) ? Infinity
  : Math.max(0, (own ? Math.floor(SEED_DMG_CAP / 2) : SEED_DMG_CAP) - (seedHits()[u.id] || 0)));
// ลงดาเมจเมล็ด 1 ลูก: ตัวเลขหลังบวกเพิ่ม (แพ้ทางธาตุ/เครื่องราง/ออร่า) ก็ไม่ทะลุส่วนที่เหลือ (combat.strikeBudget) · ดาเมจที่ถูกลด/กันยังนับเต็มลูก
function dealSeed(u, dmg, own = false) {
  const left = seedLeft(u, own), n = Math.min(dmg, left), used = seedHits();
  const b = match.seedBudget = { id: u.id, left, dealt: 0 };
  try { combat().dealMixed(u, n); } finally { match.seedBudget = null; used[u.id] = (used[u.id] || 0) + Math.max(n, b.dealt); }
}
const seedBox = (s) => ({ x: s.x, y: s.y, size: 1 });
// ทุกคน (รวมพวกเดียวกัน/คนสร้าง) ในรัศมี r รอบเมล็ด
const allAround = (s, r) => Object.values(match.players).filter((u) => u.alive && u.pos && !(u.summon && u.summon.noStatus) &&
  cheb(seedBox(s), { x: u.pos.x, y: u.pos.y, size: action().sizeOf(u) }) <= r);
// เมล็ดแตก/ระเบิด: kind "burst" (หมดเวลา · ดาเมจ 2 รัศมี 1) | "burgeon" (ไฟ · 2 รัศมี 2) — ต้นตอ = by (ผู้จุด) หรือคนสร้าง
function seedBlast(s, kind, by = null) {
  const src = by || (s.srcId && match.players[s.srcId]) || null;
  const dmg = kind === "burgeon" ? BURGEON_DMG : SEED_DMG, r = kind === "burgeon" ? BURGEON_R : SEED_R;
  const lines = [], hits = [];
  const run = () => withReaction("plant", kind === "burgeon" ? "fire" : "water", () => withElement(null, () => {
    for (const u of allAround(s, r)) {
      // ตัวเอง/เพื่อนร่วมทีมของต้นตอ = ครึ่งเดียว ปัดลง (ผู้ใช้ 2026-12-08)
      const own = !!src && (u.id === src.id || combat().sameTeam(src, u));
      const n = own ? Math.floor(dmg / 2) : dmg;
      if (n <= 0 || seedLeft(u, own) <= 0) continue;
      const before = hpArm(u);
      const land = () => { dealSeed(u, n, own); killCheck(u, null); };
      if (own && u.id !== src.id) combat().withEffectSource(null, land); // เพื่อนร่วมทีม: ท่อดาเมจกันยิงเพื่อนตามต้นตอ — ลงแบบไม่มีต้นตอ
      else land();
      const d = Math.max(0, before - hpArm(u));
      lines.push(`${u.name} -${d}`);
      hits.push({ id: u.id, dmg: d, at: u.pos ? { ...u.pos } : null });
    }
  }));
  if (src) combat().withEffectSource(src, run); else run();
  match.lastLog.push(`${kind === "burgeon" ? "🔥🌱 เบ่งบานเพลิง!" : "🌱 เมล็ดพืชแตก"}${lines.length ? ` ${lines.join(" · ")}` : ""}`);
  fx("elemSeed", { kind, id: s.id, at: { x: s.x, y: s.y }, r, hits });
  sfx(kind === "burgeon" ? "burgeon" : "seed_burst");
}
// เบ่งบานสะพรั่ง: เมล็ดพุ่งใส่ศัตรูของผู้จุดที่ใกล้สุด (ระยะ ≤ 5 นับแบบ Manhattan) · คนที่ครบเพดานแล้ว = พุ่งหาคนถัดไป
function hyperbloom(s, by) {
  const dist = (u) => Math.abs(u.pos.x - s.x) + Math.abs(u.pos.y - s.y);
  const foes = Object.values(match.players).filter((u) => u.alive && u.pos && canTake(u, by) && dist(u) <= HYPER_RANGE && seedLeft(u) > 0)
    .sort((a, b) => dist(a) - dist(b));
  const tgt = foes[0] || null;
  let d = 0;
  if (tgt) {
    const run = () => withReaction("plant", "bolt", () => withElement(null, () => {
      const before = hpArm(tgt);
      dealSeed(tgt, HYPER_DMG);
      d = Math.max(0, before - hpArm(tgt));
      killCheck(tgt, null);
    }));
    if (by) combat().withEffectSource(by, run); else run();
  }
  match.lastLog.push(`⚡🌱 เบ่งบานสะพรั่ง!${tgt ? ` ${tgt.name} -${d}` : " (ไม่มีศัตรูในระยะ)"}`);
  fx("elemSeed", { kind: "hyperbloom", id: s.id, at: { x: s.x, y: s.y }, to: tgt && tgt.pos ? { ...tgt.pos } : null, targetId: tgt ? tgt.id : null, hits: tgt ? [{ id: tgt.id, dmg: d, at: tgt.pos ? { ...tgt.pos } : null }] : [] });
  sfx("hyperbloom");
}
// ไฟ/สายฟ้าลงคน t → เมล็ดที่อยู่ห่าง t ≤ SEED_TRIGGER ช่องทำงาน (ดาเมจของปฏิกิริยาไม่มีธาตุ — ไม่จุดต่อ)
function seedHit(t, el, source) {
  const list = match.elemSeeds || [];
  if (!list.length || !t || !t.pos) return;
  const tb = { x: t.pos.x, y: t.pos.y, size: action().sizeOf(t) };
  // ทุกเม็ดในระยะแตกพร้อมกัน (ผู้ใช้ 2026-12-09 "เมล็ดต้องทำงานพร้อมกันทุกลูก" — 2026-12-08 เคยจำกัด 1 เม็ดต่อการตี)
  //  เซลินยังติดเพดานดาเมจรวมต่อเป้าต่อการตี (strikeTotalCap)
  triggerSeeds(list.filter((s) => cheb(seedBox(s), tb) <= SEED_TRIGGER), el, source);
}
// สกิล/ระเบิดธาตุไฟ/สายฟ้าที่พื้นที่คลุมช่องเมล็ด = จุดเมล็ดแม้ไม่มีคนยืน (skills.useSkill · shop.throwElemBomb)
function seedTileHit(tiles, el, source) {
  if ((el !== "fire" && el !== "bolt") || !Array.isArray(tiles) || !tiles.length) return;
  const ks = new Set(tiles.map((t) => Board.key(t.x, t.y)));
  triggerSeeds((match.elemSeeds || []).filter((s) => ks.has(Board.key(s.x, s.y))), el, source);
}
function triggerSeeds(near, el, source) {
  if (!near.length) return;
  match.elemSeeds = (match.elemSeeds || []).filter((s) => !near.includes(s));
  for (const s of near) {
    if (el === "fire") seedBlast(s, "burgeon", source);
    else hyperbloom(s, source);
  }
}
function tickSeeds() {
  const list = match.elemSeeds || [];
  if (!list.length) return;
  const keep = [], pop = [];
  for (const s of list) { s.turns -= 1; (s.turns > 0 ? keep : pop).push(s); }
  match.elemSeeds = keep;
  seedTick = true;
  try { for (const s of pop) seedBlast(s, "burst"); } finally { seedTick = false; }
}
// ตีปกติใส่เมล็ด ("seed:<id>" — ผู้ใช้ 2026-12-08: ตีใส่เมล็ดได้ ไม่ต้องพึ่งสกิลหมู่)
//  ระยะเหมือนตีคน · ไฟ = เบ่งบานเพลิง · สายฟ้า = เบ่งบานสะพรั่ง · ธาตุอื่น/ไม่มีธาตุ = เมล็ดแตกทันที (ตามกติกาแตกเอง) → วินาทีของฉาก | false
function seedOf(targetId) {
  if (typeof targetId !== "string" || !targetId.startsWith("seed:")) return null;
  const id = targetId.slice(5);
  return (match.elemSeeds || []).find((s) => s.id === id) || null;
}
function strikeSeed(p, s) {
  if (!p || !p.pos || !s) return false;
  const A = action();
  if (!Board.inRange(A.rangeOf(p), Board.dist(A.boxOf(p), { x: s.x, y: s.y, size: 1 }))) return false;
  match.elemSeeds = (match.elemSeeds || []).filter((x) => x !== s);
  const el = attackElementOf(p);
  match.lastLog.push(`${p.name} ตีเมล็ดพืช${el ? ` (${ELEMENTS[el].icon})` : ""}`);
  if (el === "fire") seedBlast(s, "burgeon", p);
  else if (el === "bolt") hyperbloom(s, p);
  else seedBlast(s, "burst");
  return 1.6;
}
function seedsPub() { return (match.elemSeeds || []).map((s) => ({ id: s.id, x: s.x, y: s.y, turns: s.turns })); }
// เผาไหม้บนพุ่มดอกไม้: ไฟลามพุ่มที่ต่อกัน 4 ทิศจากช่องที่เป้ายืน · ศัตรูบนพุ่มที่ไหม้ลุกไหม้ 1 · พุ่มหาย
// พุ่มใต้ตัวเป้าติดไฟ (เผาไหม้ 🌿🔥) → ช่องที่ติด [{ x, y }]
//  พุ่มบนแผนที่ (ไม่ใช่ของเซลิน) ติดไฟด้วย (ผู้ใช้ 2026-12-09 — Flora.igniteWild)
function igniteFlowers(t, source) {
  const b = match.board;
  if (!b) return [];
  const Flora = lazyRequire("./flora");
  const out = [];
  for (const c of Board.footprint(t.pos.x, t.pos.y, action().sizeOf(t))) {
    if (Flora.igniteWild(c.x, c.y, source ? source.id : null)) { out.push({ x: c.x, y: c.y }); continue; }
    const f = b.flora && b.flora[Board.key(c.x, c.y)];
    if (!f || f.fire) continue;
    f.fire = true; f.fireBy = source ? source.id : null;
    out.push({ x: c.x, y: c.y });
  }
  return out;
}
// จบเทิร์น (Ice.onEndTurn หลัง Flora.tick): ไฟลามจากช่องที่ไหม้อยู่ไปพุ่มที่ติดกัน 4 ทิศ ทีละ 1 ช่องต่อเทิร์น
//  คนบนช่องที่เพิ่งติดไฟ (ศัตรูของคนจุด) ลุกไหม้ FLOWER_BURN · ช่องที่ไหม้ลดเวลา 2/เทิร์น (Flora.tick)
//  พุ่มบนแผนที่ลามต่อกันกับพุ่มของเซลินได้ทั้งสองทาง (ผู้ใช้ 2026-12-09)
function tickFlowerFire() {
  const b = match.board;
  if (!b || (!b.flora && !b.wildFire)) return;
  const Flora = lazyRequire("./flora");
  const lit = [];
  const burning = [
    ...Object.entries(b.flora || {}).filter(([, f]) => f.fire).map(([k, f]) => [k, f.fireBy]),
    ...Object.entries(b.wildFire || {}).map(([k, w]) => [k, w.fireBy]),
  ];
  for (const [k, by] of burning) {
    const [x, y] = k.split(",").map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, nk = Board.key(nx, ny), n = b.flora && b.flora[nk];
      if (lit.some((l) => l.k === nk)) continue;
      if (n ? n.fire : (Flora.wildAt(nx, ny) || !Flora.mapBushAt(nx, ny))) continue;
      lit.push({ k: nk, x: nx, y: ny, by, wild: !n });
    }
  }
  if (!lit.length) return;
  const Status = lazyRequire("../characters/_universal_status");
  const hit = [];
  for (const l of lit) { if (l.wild) Flora.igniteWild(l.x, l.y, l.by); else Object.assign(b.flora[l.k], { fire: true, fireBy: l.by }); }
  for (const u of Object.values(match.players)) {
    if (!u.alive || !u.pos) continue;
    const on = lit.find((l) => Board.footprint(u.pos.x, u.pos.y, action().sizeOf(u)).some((c) => c.x === l.x && c.y === l.y));
    if (!on || !canTake(u, match.players[on.by] || null)) continue;
    if (Status.applyBurn(u, FLOWER_BURN)) hit.push(u);
  }
  match.lastLog.push(`🔥 ไฟลามพุ่มดอกไม้ ${lit.length} ช่อง${hit.length ? ` · ${hit.map((u) => u.name).join(", ")} ลุกไหม้ ${FLOWER_BURN}` : ""}`);
  sfx("burning"); // เสียงไฟลุก (ผู้ใช้ 2026-12-08 — ไฟลามต้องมีเสียงด้วย)
  fx("elemField", { kind: "flowerFire", id: `ff${match.roundNumber || 0}-${lit[0].k}`, at: { x: lit[0].x, y: lit[0].y }, tiles: lit.map((l) => ({ x: l.x, y: l.y })), ids: hit.map((u) => u.id) });
  // ไฟลามถึงช่องที่มีเมล็ด = เบ่งบานเพลิง (ผู้ใช้ 2026-12-09 — ไฟทุกแบบจุดเมล็ดได้) · ต้นตอ = คนจุดไฟ
  for (const l of lit) seedTileHit([l], "fire", match.players[l.by] || null);
}

// ============================================================
//  ประเภทตัวละคร (Master + ตัวอัญเชิญ — GRID_PLAN §7.34 · ผู้ใช้: ใส่เฉพาะ Master + ตัวอัญเชิญ)
//   แพ้ทาง/ต้าน = ±1 ไม่ใช่ตัวคูณ (ผู้ใช้ 2026-12-06): แพ้ทาง +1 · ต้าน −1 (เหลืออย่างน้อย 1) · ดาเมจต่อเทิร์นจากสถานะไม่โดน
//   Zombie: พิษ (ธาตุ + ปฏิกิริยา) −1 · ไม่ติดพิษร้าย · ไฟ (ธาตุ + ปฏิกิริยา) +1
//   Holy: แสง −1 · ไม่ติดอ่อนแอ/เชื่องช้า · มืด +1
//   Metal: น้ำแข็ง/สายฟ้า (ธาตุ + ปฏิกิริยา) −1 · ไฟ (ธาตุ + ปฏิกิริยา) +1
//   ตัวอื่น (ไม่มีประเภทข้างบน) = ตามเผ่า characters/_race.js RACE_ELEMENTS · ยูนิตที่ถูกเรียกไม่มีเผ่า
//   ปฏิกิริยาที่มีทั้งธาตุแรงขึ้นและอ่อนลง = นับธาตุที่โดนก่อน (คราบเดิม) ก่อน (ผู้ใช้)
//   ฮุคตัวละคร unitType(p) → "zombie" | "holy" | "metal" · ยูนิตที่ถูกเรียก summon.utype
// ============================================================
const TYPE_RULES = {
  zombie: { poison: -1, fire: 1 },
  holy: { light: -1, dark: 1 },
  metal: { ice: -1, bolt: -1, fire: 1 },
};
// เผ่าของตัวละคร → ตาราง ±1 แบบเดียวกับ TYPE_RULES (Echo สวมร่าง = เผ่าของร่างที่สวม · statId)
function raceRule(p) {
  if (!p || p.summon) return null;
  const Race = lazyRequire("../characters/_race");
  const r = Race.RACE_ELEMENTS[Race.raceOf(p.statId || p.characterId)];
  if (!r) return null;
  const rule = {};
  for (const el of r.weak) rule[el] = 1;
  for (const el of r.resist) rule[el] = -1;
  return rule;
}
// spirit = เผ่าภูต (UPGRADE_PLAN ตารางเผ่า: ต้านตรึง) — Ice Spike (ผู้ใช้ 2026-12-03 ข้อ 7 ข) · ยังไม่ลงตัวคูณธาตุของเผ่า
const TYPE_IMMUNE = { zombie: ["poison"], holy: ["weak", "slow"], spirit: ["rooted"] };
const TYPE_NAMES = { zombie: "Zombie", holy: "Holy", metal: "Metal", spirit: "ภูต" };
function typeOf(p) {
  if (!p) return null;
  if (p.summon && p.summon.utype) return p.summon.utype;
  const h = CHAR_HOOKS[p.characterId];
  if (!h || typeof h.unitType !== "function") return null;
  try { return h.unitType(p) || null; } catch (err) { console.error(`[hook] ${h.id}.unitType โยน error:`, err); return null; }
}
function typeBlocks(p, key) {
  const t = typeOf(p);
  return !!(t && TYPE_IMMUNE[t] && TYPE_IMMUNE[t].includes(key));
}
function typeAdjust(p, n) {
  if (!(n > 0) || !p) return n;
  let shift = 0;
  const t = typeOf(p), rule = (t && TYPE_RULES[t]) || raceRule(p);
  if (rule && !p._statusDamage) {
    if (match.reactEls) {
      const [a, b] = match.reactEls;
      const k = rule[a] != null ? a : rule[b] != null ? b : null;
      if (k) shift = rule[k];
    } else {
      const el = current();
      if (el && rule[el] != null) shift = rule[el];
    }
  }
  let out = shift > 0 ? n + shift : shift < 0 ? Math.max(1, n + shift) : n;
  if (p._statusDamage && ((p.statuses && p.statuses.stirred) || 0) > 0) out *= 2; // กระตุ้น: ดาเมจต่อเทิร์น ×2
  // ดาเมจของปฏิกิริยา ± ภูมิต่ำ/ภูมิสูง/ฮุค reactionShift (Ophy GRID_PLAN §7.43) — ลดถึง 0 ได้
  return match.reactEls && !p._statusDamage ? Math.max(0, out + reactShift(p)) : out;
}

Object.assign(module.exports, {
  ELEMENTS, AURA_KEYS, REACTIONS, ORDER, AURA_TURNS, FROST_TURNS, ROOT_TURNS,
  REACT_LOCK, TYPE_RULES, TYPE_IMMUNE, TYPE_NAMES, CLASSIC,
  SEED_TURNS, SEED_MAX, SEED_TRIGGER, SEED_DMG, SEED_DMG_CAP, BURGEON_DMG, BURGEON_R, HYPER_DMG, HYPER_RANGE, QUICKEN_TURNS, CATALYZE_BONUS, BURNING_BURN, FLOWER_BURN,
});
