// เหรียญ + ร้านค้ามายา + ไอเทม
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  goldCapOf, addGold, shopCatalog, shopItemName, openShop, openShopAt, refreshShopForJourney, journeyGiftItem,
  shopDue, relocateShop, maybeMoveShop, shopTurnsLeft, shopTurnsLeftOf, bagFull, dropItem,
  shopAt, shopTiles, shopById, restockAll, bagSlotsOf, remoteShop, razeShopsIn, clearShops, publicShops, nearShopOf, tickMerchant,
  giveItem, swapItem, tradeMate,
  grantInventoryItem, asleep, viewShop, buyShopItem,
  cardLabel, useInventoryItem, useDrawItem, chargeBatteries, cleansableOf,
});

const lazyRequire = require("./lazyRequire")(require);
const CHAR_HOOKS = require("../characters/index");
const Journey = require("../characters/_journey");
const {
  BAG_SLOTS, BATTERY_MAX, BATTERY_REGEN, FORTUNE_MAX, GOLD_MAX, SHOP_ARMOR_AMOUNT, SHOP_ARMOR_PRICE, SHOP_BATTERY_PRICE,
  SHOP_CARD_COLOR_PRICE, SHOP_CARD_CUT_PRICE, SHOP_CLEANSE_PRICE, SHOP_FORTUNE_AMOUNT, SHOP_FORTUNE_PRICE, SHOP_INTERVAL_TURNS,
  SHOP_RESIST_PRICE, SHOP_RESIST_TURNS, SHOP_STOCK_MAX, SHOP_STOCK_MIN, SHOP_TORCH_PRICE, SHOP_GYSAHL_PRICE, SHOP_PILLAR_WARD_PRICE, SHOP_BARRICADE_PRICE, SHOP_EOS_REVIVE_PRICE, SHOP_O2_TANK_PRICE, SHOP_WHALE_BAIT_PRICE,
  SHOP_LIFE_CRYSTAL_PRICE, SHOP_ARMOR_CRYSTAL_PRICE, SHOP_WIND_BOOTS_PRICE, WIND_BOOTS_MOV, SHOP_ELEM_BOMB_PRICE, ELEM_BOMB_SIZE, SHOP_HASTE_PRICE, SHOP_PHOENIX_PRICE, SHOP_TELEGRAPH_PRICE,
} = require("./constants");
const Charms = require("./charms");
const { BASIC_DEBUFF_CLEAR, SOFT_DEBUFF_STEP } = require("../characters/_universal_status");
const Board = require("./board");
const cardDeck = require("./deck");
const Duo = require("./duo");
const ONE_PER_BAG = new Set(["phoenix"]); // ไอเทมที่ถือได้ทีละ 1 ชิ้นต่อกระเป๋า (ผู้ใช้ 2026-12-09: ขนนกฟีนิกซ์)
const match = require("./match");
const { engine } = require("./engine");
const action = require("./phases/action");
const combat = require("./combat");
const view = require("./view");

// เพดานเหรียญรายบุคคล
//  ฮุค goldCap(p) → เพดานเฉพาะตัว (กิลกาเมช: 999)
function goldCapOf(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  const cap = hook && hook.goldCap ? hook.goldCap(p) : null;
  return Number.isFinite(cap) ? cap : GOLD_MAX;
}
// จุดเดียวที่ "ได้รับเหรียญ" ผ่าน — คืนจำนวนที่เข้ากระเป๋าจริงหลังตัดตามเพดาน
function addGold(p, n) {
  if (!p || !(n > 0)) return 0;
  if (p.summon && p.summon.full && lazyRequire("./match").actorId !== p.id) return 0; // ร่างแยกเต็มตัว (คุรุมิ Het): ไม่ปั๊มเหรียญให้เจ้าของนอกตาตัวเอง
  const cap = goldCapOf(p);
  const before = p.gold || 0;
  if (before >= cap) return 0;
  p.gold = Math.min(cap, before + n);
  return p.gold - before;
}

// ---------- ร้านค้า 3 ร้าน (ผู้ใช้สั่ง 2026-11-08 · แผน .claude/plans/shop-three.md) ----------
//  match.shops = [{ id, kind, x, y, w, h, items, openedRound, leaves, razed }]  (x, y = มุมบนซ้าย · กว้าง w ตามแกน x · สูง h ตามแกน y)
//   apoth = ร้านยาเจริญชัย · forge = โรงช่างลุงเริง — ปรากฏพร้อมกันทุก SHOP_INTERVAL_TURNS เทิร์น คนละจุด (1×1)
//   cara = พ่อค้าเร่ (ร้านพิเศษ) — สุ่มโผล่ MERCHANT_PCT% ต่อเทิร์น อยู่ MERCHANT_TURNS เทิร์น · 2×1 · ของหายาก ช่องละ MERCHANT_STOCK ชิ้น
//  ขนาดร้าน (ผู้ใช้สั่ง 2026-11-09 — 2×2 ใหญ่เกิน): ร้านปกติ 1 ช่อง · ร้านพิเศษ 2×1 = SHOP_DIMS
//  ทุกร้านกินช่องทั้งก้อน · ซื้อได้เมื่อยืนติดขอบร้าน (ระยะ 1) · ร้านถูกพัง = หายจนถึงรอบปรากฏถัดไปของร้านนั้น
//  ของในร้าน: ชนิดละช่องเดียว ไม่ซ้ำ · สุ่มจำนวนที่ซื้อได้ต่อช่อง (ของกลาง ใครถึงก่อนได้ก่อน)
const SHOP_NAMES = { apoth: "ร้านยาเจริญชัย", forge: "โรงช่างลุงเริง", cara: "พ่อค้าเร่", nautilus: "นอติลุส" }; // nautilus = เรือ Nautilus (โหมด Nautilus — server/fodlan/nautilusShip.js: ร้าน = ตัวเรือ 6×2 ที่ท่าจอด)
// ปรับร้าน 2026-12-06 (ผู้ใช้): ร้านยา = ของใช้แล้วหมด (ยาเปลี่ยนสีการ์ดเลิกขาย · ยาเกราะ +2 · ยาเร่ง · รองเท้าวายุย้ายมา)
//  โรงช่าง = เครื่องราง (สุ่ม Charms.CHARM_OFFER แบบต่อรอบ — stockShop) + วงจรพลังงาน + ระเบิดธาตุ · พ่อค้าเร่ = ผลึก + ขนนกฟีนิกซ์
const SHOP_ITEMS = {
  apoth: ["fortune", "cardCut", "armor", "cleanse", "resist", "haste", "windBoots", "telegraph"],
  forge: ["battery", "elemBomb"],
  cara: ["lifeCrystal", "armorCrystal", "phoenix"],
};
const SHOP_DIMS = { apoth: [1, 1], forge: [1, 1], cara: [2, 1], nautilus: [6, 2] };
const MERCHANT_PCT = 25;
const MERCHANT_TURNS = 2;
const MERCHANT_STOCK = [1, 2];
function shopCatalog(kind) {
  const all = [
    { type: "fortune", price: SHOP_FORTUNE_PRICE },
    { type: "cardColor", price: SHOP_CARD_COLOR_PRICE },
    { type: "cardCut", price: SHOP_CARD_CUT_PRICE },
    { type: "armor", value: SHOP_ARMOR_AMOUNT, price: SHOP_ARMOR_PRICE },
    { type: "cleanse", price: SHOP_CLEANSE_PRICE },
    { type: "resist", price: SHOP_RESIST_PRICE },
    { type: "windBoots", price: SHOP_WIND_BOOTS_PRICE },
    { type: "battery", price: SHOP_BATTERY_PRICE },
    { type: "elemBomb", price: SHOP_ELEM_BOMB_PRICE },
    { type: "lifeCrystal", price: SHOP_LIFE_CRYSTAL_PRICE },
    { type: "armorCrystal", price: SHOP_ARMOR_CRYSTAL_PRICE },
    { type: "haste", price: SHOP_HASTE_PRICE },
    { type: "phoenix", price: SHOP_PHOENIX_PRICE },
    { type: "telegraph", price: SHOP_TELEGRAPH_PRICE },
  ];
  return SHOP_ITEMS[kind] ? all.filter((it) => SHOP_ITEMS[kind].includes(it.type)) : all; // ไม่ระบุ = ทุกอย่าง
}
// ราคาตั้งต้นของไอเทมตามชนิด (ของที่ได้ฟรีจากเหตุการณ์/รางวัลไม่มีราคาติดมา — ใช้คิดค่าที่ผูกกับราคา เช่น ลาทัมของชินระ)
function basePriceOf(type) {
  const it = shopCatalog().find((c) => c.type === type);
  return it ? it.price : 0;
}
const rollRange = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const rollStock = (kind) => rollRange(kind === "cara" ? MERCHANT_STOCK : [SHOP_STOCK_MIN, SHOP_STOCK_MAX]);
function shopItemName(item) {
  if (item.type === "cardColor") return "ยาเปลี่ยนสีการ์ด";
  if (item.type === "fortune") return "ยาโชคลาภ";
  if (item.type === "resist") return "ยาต้านสถานะ";
  if (item.type === "cardCut") return "กรรไกรตัดไพ่";
  if (item.type === "cleanse") return "ยาล้างสถานะ";
  if (item.type === "battery") return "วงจรพลังงาน";
  if (item.type === "lifeCrystal") return "ผลึกชีวิต";
  if (item.type === "armorCrystal") return "ผลึกเกราะ";
  if (item.type === "windBoots") return "รองเท้าวายุ";
  if (item.type === "elemBomb") return "ระเบิดธาตุ";
  if (item.type === "haste") return "ยาเร่ง";
  if (item.type === "phoenix") return "ขนนกฟีนิกซ์";
  if (item.type === "telegraph") return "โทรเลข";
  if (Charms.isCharm(item.type)) return Charms.CHARMS[item.type].name;
  if (item.type === "armor") return `ยาฟื้นเกราะ +${item.value}`;
  if (item.type === "kebread") return "ขนมปัง";
  if (item.type === "giornoArrow") return "ธนู Requiem";
  if (item.type === "lawHeart") return `หัวใจของ ${item.targetName || "?"}`;
  if (item.type === "ophyPotion") return lazyRequire("../characters/ophy").potionName(item.potion); // น้ำยาที่ Ophy มอบให้ (characters/ophy.js)
  if (item.type === "torch") return "คบเพลิง";
  if (item.type === "gysahl") return "ผักกิซาล";
  if (item.type === "pillarWard") return "เกราะเสา";
  if (item.type === "barricade") return "กำแพงไม้";
  if (item.type === "eosRevive") return "ขนนกคืนชีพ";
  if (item.type === "o2Tank") return "ถังออกซิเจนสำรอง"; // Nautilus: ร้านเรือ
  if (item.type === "whaleBait") return "เหยื่อล่อทาลัสซา"; // Nautilus: ร้านเรือ (ปาใส่ศัตรู — server/fodlan/nautilus.js)
  return "สินค้า";
}
function shopsList() { return match.shops || (match.shops = []); }
// รีสต็อกทุกร้านที่ตั้งอยู่ (ของใหม่ จำนวนสุ่มใหม่ · ไม่ย้ายจุด — ราชาที่แท้จริงของกิลกาเมช) → มีร้านให้รีสต็อกไหม
function restockAll() {
  const list = shopsList();
  for (const s of list) stockShop(s);
  refreshShopForJourney();
  return list.length > 0;
}
function shopById(id) { return shopsList().find((s) => s.id === id) || null; }
// ร้านที่ครอบช่อง (x, y) อยู่ (หรือ null)
// ขนาดร้าน [w, h] (ร้านเก่าที่มีแค่ size = สี่เหลี่ยมจัตุรัส)
function dimsOf(s) {
  if (s.w) return [s.w, s.h || 1];
  if (s.size) return [s.size, s.size];
  return SHOP_DIMS[s.kind] || [1, 1];
}
// ช่องทั้งหมดของสี่เหลี่ยม w×h ที่มุม (x, y)
function rectTiles(x, y, w, h) {
  const out = [];
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push({ x: x + dx, y: y + dy });
  return out;
}
function tilesOfShop(s) { const [w, h] = dimsOf(s); return rectTiles(s.x, s.y, w, h); }
// ระยะจากกล่อง (ตัวละคร {x, y, size}) ถึงร้าน = ระยะถึงช่องที่ใกล้สุดของร้าน
function distToTiles(box, tiles) { return Math.min(...tiles.map((t) => Board.dist(box, { x: t.x, y: t.y, size: 1 }))); }
function shopAt(x, y) {
  return shopsList().find((s) => tilesOfShop(s).some((t) => t.x === x && t.y === y)) || null;
}
// ทุกช่องที่ร้านกินอยู่ (Set ของ key "x,y")
function shopTiles() {
  const out = new Set();
  for (const s of shopsList()) for (const t of tilesOfShop(s)) out.add(Board.key(t.x, t.y));
  return out;
}
// สร้างของในร้าน (ชนิดละช่อง · สุ่มจำนวน)
function stockShop(s) {
  match.shopRoundSeq = (match.shopRoundSeq || 0) + 1;
  // ร้านเรือ Nautilus: ของทุกร้านอยู่บนเรือ แต่แยกแท็บตามร้านเดิม (ผู้ใช้ 2026-11-19: "กด tab เปลี่ยนร้านค้าได้ ไม่ใช่เอาทุกอย่างมาอัดไว้ร้านเดียว")
  //  it.tab = apoth / forge / cara (จำนวนในร้านสุ่มตามร้านนั้น) · ของเฉพาะเรือ (ถังออกซิเจน · เหยื่อล่อ) = tab "ship" (syncStageItems)
  const tabOf = (type) => (s.kind === "nautilus" ? (Charms.isCharm(type) ? "forge" : Object.keys(SHOP_ITEMS).find((k) => SHOP_ITEMS[k].includes(type)) || null) : null);
  // เครื่องราง: โรงช่าง (และแท็บโรงช่างของเรือ Nautilus) สุ่มแบบใหม่ทุกรอบที่ร้านปรากฏ · แบบละ 1 ชิ้น
  const charms = s.kind === "forge" || s.kind === "nautilus" ? Charms.rollOffer() : [];
  const sold = shopCatalog(s.kind).filter((it) => SHOP_ITEMS[s.kind] || Object.values(SHOP_ITEMS).some((l) => l.includes(it.type))); // เรือ Nautilus: เฉพาะของที่ร้านไหนสักร้านขายอยู่ (ยาเปลี่ยนสีการ์ดเลิกขาย)
  s.items = [...charms, ...sold].map((it, i) => { const tab = tabOf(it.type); return { id: `${s.id}_${match.shopRoundSeq}_${i}`, ...it, ...(tab ? { tab } : {}), stockBase: Charms.isCharm(it.type) ? 1 : rollStock(tab || s.kind), bought: 0, sold: false, soldTo: null }; });
  const mul = eosPriceMul();
  if (mul !== 1) for (const it of s.items) it.price = Math.ceil(it.price * mul); // Eos Lament: ร้านแพง ×1.5
}
function eosPriceMul() { try { return lazyRequire("./fodlan/stage6").eosPriceMul(); } catch { return 1; } }
// เปิดร้าน kind ที่จุด (x, y) — แทนร้าน kind เดิม (ถ้ามี)
//  (เดิมรับ size เป็นอาร์กิวเมนต์ที่ 4 — ยังรับได้ แต่ขนาดจริงมาจาก SHOP_DIMS)
function openShopAt(kind, x, y, extra = {}, legacyExtra) {
  if (typeof extra === "number") extra = legacyExtra || {};
  match.shops = shopsList().filter((s) => s.kind !== kind);
  const [w, h] = SHOP_DIMS[kind] || [1, 1];
  const s = { id: kind, kind, x, y, w, h, items: [], openedRound: match.roundNumber, razed: false, ...extra };
  stockShop(s);
  match.shops.push(s);
  refreshShopForJourney();
  match.lastLog.push(`🏪 ${SHOP_NAMES[kind] || "ร้านค้า"} · ปรากฏ`);
  return s;
}
// เข้ากันได้กับโค้ด/เทสต์เดิม: เปิดร้านยาเจริญชัยใหม่ที่จุดเดิม (หรือจุดแรกของแผนที่)
function openShop() {
  const cur = shopById("apoth");
  if (cur) { stockShop(cur); refreshShopForJourney(); return cur; }
  const spot = pickSpots(1)[0] || { x: 0, y: 0 };
  return openShopAt("apoth", spot.x, spot.y);
}
// คิดจำนวนที่ยังซื้อได้ของทุกช่องใหม่ "ทุกต้นเทิร์น" (เรียกจาก dealRound + ตอนร้านเปิด + หลังซื้อ) — ผลของภูมิภาคเปลี่ยนตามช่วงเวลา
//  · stockMax = stockBase + โบนัสภูมิภาค (ทุ่งดอกไม้ กลางคืน +2) · stock = ที่เหลือ · sold = หมด/ปิดขาย (client ใช้ตัดสินปุ่มซื้อ)
//  · closed = ปิดขายชั่วคราว (คลื่นวงวนน้ำ กลางวัน: ของราคาต่ำกว่า 5)
function refreshShopForJourney() {
  syncStageItems();
  for (const s of shopsList()) for (const it of s.items || []) {
    if (it.type === "o2Tank" || it.type === "whaleBait") { it.sold = false; continue; } // ถังออกซิเจนสำรอง (Nautilus): ซื้อได้ไม่จำกัด
    if (it.type === "torch" || it.type === "gysahl" || it.type === "pillarWard" || it.type === "barricade" || it.type === "eosRevive") { it.sold = false; continue; } // คบเพลิง (Fodlan ด่าน II) / ผักกิซาล (Eos): ซื้อได้ไม่จำกัด
    if (it.bought == null) it.bought = it.sold ? 1 : 0;
    if (it.stockBase == null) it.stockBase = 1;
    const limit = it.stockBase + Journey.shopStockBonus(engine);
    it.stockMax = limit;
    it.stock = Math.max(0, limit - it.bought);
    it.closed = Journey.shopClosed(engine, it);
    it.sold = it.closed || it.stock <= 0;
  }
}
// Fodlan ด่าน II เรเมียร์ (server/fodlan/stage2.js): คบเพลิงขายที่ร้านยาเจริญชัยเฉพาะตอนอยู่ด่านนี้ · ออกจากด่าน = เอาออก
function syncStageItems() {
  // Nautilus (GRID_PLAN §8.9): ถังออกซิเจนสำรองขายเฉพาะร้านเรือ Nautilus (ร้านนี้มีแค่ในโหมด Nautilus)
  for (const s of shopsList()) {
    if (s.kind !== "nautilus" || (s.items || []).some((it) => it.type === "o2Tank")) continue;
    s.items.unshift({ id: `${s.id}_o2_${match.shopRoundSeq}`, type: "o2Tank", tab: "ship", price: SHOP_O2_TANK_PRICE, sold: false, soldTo: null, bought: 0 });
  }
  for (const s of shopsList()) { // เหยื่อล่อทาลัสซา: เฉพาะเมื่อเปิดทาลัสซาในโหวต
    if (s.kind !== "nautilus" || match.nautilusWhale === false || (s.items || []).some((it) => it.type === "whaleBait")) continue;
    s.items.splice(1, 0, { id: `${s.id}_bait_${match.shopRoundSeq}`, type: "whaleBait", tab: "ship", price: SHOP_WHALE_BAIT_PRICE, sold: false, soldTo: null, bought: 0 });
  }
  const want = lazyRequire("./fodlan/stage2").torchOnSale();
  for (const s of shopsList()) {
    if (s.kind !== "apoth") continue;
    const has = (s.items || []).some((it) => it.type === "torch");
    if (want && !has) s.items.push({ id: `${s.id}_torch_${match.shopRoundSeq}`, type: "torch", price: SHOP_TORCH_PRICE, sold: false, soldTo: null, bought: 0 });
    else if (!want && has) s.items = s.items.filter((it) => it.type !== "torch");
  }
  // สนาม Eos (GRID_PLAN §8.6 L9): ผักกิซาลขายทุกร้าน
  const eos = lazyRequire("./fodlan/stage6").gysahlOnSale();
  for (const s of shopsList()) {
    const has = (s.items || []).some((it) => it.type === "gysahl");
    if (eos && !has) s.items.push({ id: `${s.id}_gysahl_${match.shopRoundSeq}`, type: "gysahl", price: Math.ceil(SHOP_GYSAHL_PRICE * eosPriceMul()), sold: false, soldTo: null, bought: 0 });
    else if (!eos && has) s.items = s.items.filter((it) => it.type !== "gysahl");
    // เกราะเสา (Eos PVE — ผู้ใช้สั่ง 2026-11-10)
    const hw = (s.items || []).some((it) => it.type === "pillarWard");
    if (eos && !hw) s.items.push({ id: `${s.id}_ward_${match.shopRoundSeq}`, type: "pillarWard", price: Math.ceil(SHOP_PILLAR_WARD_PRICE * eosPriceMul()), sold: false, soldTo: null, bought: 0 });
    else if (!eos && hw) s.items = s.items.filter((it) => it.type !== "pillarWard");
    const hb = (s.items || []).some((it) => it.type === "barricade");
    if (eos && !hb) s.items.push({ id: `${s.id}_wall_${match.shopRoundSeq}`, type: "barricade", price: Math.ceil(SHOP_BARRICADE_PRICE * eosPriceMul()), sold: false, soldTo: null, bought: 0 });
    else if (!eos && hb) s.items = s.items.filter((it) => it.type !== "barricade");
    // ขนนกคืนชีพ (Eos Lament — ผู้ใช้สั่ง 2026-11-14)
    const lam = eos && lazyRequire("./fodlan/stage6").reviveOnSale(), hr = (s.items || []).some((it) => it.type === "eosRevive");
    if (lam && !hr) s.items.push({ id: `${s.id}_revive_${match.shopRoundSeq}`, type: "eosRevive", price: Math.ceil(SHOP_EOS_REVIVE_PRICE * eosPriceMul()), sold: false, soldTo: null, bought: 0 });
    else if (!lam && hr) s.items = s.items.filter((it) => it.type !== "eosRevive");
  }
}
// การเดินทาง (ทุ่งดอกไม้ กลางวัน): ของฟรีราคาไม่เกิน 5 ที่ใช้ได้ทันที
function journeyGiftItem() {
  const pool = [
    { type: "armor", value: SHOP_ARMOR_AMOUNT, price: SHOP_ARMOR_PRICE },
    { type: "cleanse", price: SHOP_CLEANSE_PRICE },
    { type: "cardCut", price: SHOP_CARD_CUT_PRICE },
    { type: "cardColor", price: SHOP_CARD_COLOR_PRICE },
    { type: "fortune", price: SHOP_FORTUNE_PRICE },
    { type: "resist", price: SHOP_RESIST_PRICE },
  ].filter((it) => it.price <= 5);
  return { ...pool[Math.floor(Math.random() * pool.length)] };
}
// ---------- ที่ตั้งร้านบนแผนที่ (GRID_PLAN §8.1) ----------
//  จุดร้านค้า (map.shopSpots) = มุมบนซ้ายของร้าน · ใช้ได้เมื่อทุกช่องของร้านอยู่ในกระดาน ไม่มี terrain ไม่มีคนยืน (ทุกชั้นมิติ)
//  ไม่ทับร้านอื่น (เว้นห่างอย่างน้อย 1 ช่อง) · avoid = จุดเดิมของร้านนั้น (ไม่ซ้ำจุดเดิม) · dims = [w, h] ของร้านที่จะตั้ง
function spotFree(map, units, x, y, dims, others) {
  const tiles = rectTiles(x, y, dims[0], dims[1]);
  for (const t of tiles) {
    if (t.x < 0 || t.y < 0 || t.x >= map.cols || t.y >= map.rows) return false;
    if (map.terrain[Board.key(t.x, t.y)]) return false;
    if (units.some((u) => u.pos && Board.dist(Board.boxOf(u), { x: t.x, y: t.y, size: 1 }) === 0)) return false;
  }
  return others.every((o) => Math.min(...tiles.map((t) => distToTiles({ x: t.x, y: t.y, size: 1 }, tilesOfShop(o)))) >= 2);
}
function pickSpots(n, keep = [], avoid = [], dims = [1, 1]) {
  const map = action.boardMap();
  const units = Object.values(match.players).filter((p) => p.alive && p.pos);
  const out = [];
  const pool = (map.shopSpots || []).slice().sort(() => Math.random() - 0.5);
  for (const pass of [0, 1]) for (const s of pool) {
    if (out.length >= n) break;
    if (pass === 0 && avoid.some((a) => a && a.x === s.x && a.y === s.y)) continue; // รอบแรกเลี่ยงจุดเดิม · ไม่พอค่อยยอมใช้
    if (out.some((o) => o.x === s.x && o.y === s.y)) continue;
    if (spotFree(map, units, s.x, s.y, dims, [...keep, ...out.map((o) => ({ ...o, w: dims[0], h: dims[1] }))])) out.push({ x: s.x, y: s.y });
  }
  // จุดตั้งร้านของแผนที่ไม่พอ (เช่น ชั้นของด่านทับ) = หาช่องว่างขนาดร้านจากทั้งแผนที่ (ห่างจุดเกิดของผู้เล่นอย่างน้อย 2)
  if (out.length < n) {
    const cells = [];
    for (let y = 1; y < map.rows - dims[1]; y++) for (let x = 1; x < map.cols - dims[0]; x++) cells.push({ x, y });
    cells.sort(() => Math.random() - 0.5);
    for (const c of cells) {
      if (out.length >= n) break;
      if (units.some((u) => distToTiles(Board.boxOf(u), rectTiles(c.x, c.y, dims[0], dims[1])) < 2)) continue;
      if (spotFree(map, units, c.x, c.y, dims, [...keep, ...out.map((o) => ({ ...o, w: dims[0], h: dims[1] }))])) out.push(c);
    }
  }
  return out;
}
// ร้านยา + โรงช่าง: ปรากฏจุดใหม่พร้อมกัน (ต้นเกม / ครบ 6 เทิร์น / เปลี่ยนภูมิภาค)
function relocateShop() {
  const prev = shopsList().filter((s) => s.kind === "apoth" || s.kind === "forge").map((s) => ({ x: s.x, y: s.y }));
  const keep = shopsList().filter((s) => s.kind === "cara");
  match.shops = keep;
  match.shopCycleRound = match.roundNumber;
  const spots = pickSpots(2, keep, prev, SHOP_DIMS.apoth);
  if (spots[0]) openShopAt("apoth", spots[0].x, spots[0].y);
  if (spots[1]) openShopAt("forge", spots[1].x, spots[1].y);
}
function shopDue() {
  return match.shopCycleRound == null || match.roundNumber - match.shopCycleRound >= SHOP_INTERVAL_TURNS;
}
// พ่อค้าเร่: หมดเวลา = จากไป · ไม่มีอยู่ = สุ่มโผล่
function tickMerchant() {
  const now = match.roundNumber;
  const cur = shopById("cara");
  if (cur && now >= cur.leaves) { match.shops = shopsList().filter((s) => s !== cur); match.lastLog.push("🐎 พ่อค้าเร่จากไปแล้ว"); }
  // ครั้งเดียวต่อรอบภูมิภาค (6 เทิร์น — ผู้ใช้สั่ง 2026-11-09 เดิมโผล่ได้ซ้ำทุกครั้งที่จากไป): จำรอบร้านที่เคยมาแล้วไว้
  const cycle = match.shopCycleRound == null ? 0 : match.shopCycleRound;
  if (shopById("cara") || match.merchantCycle === cycle || Math.random() * 100 >= MERCHANT_PCT) return;
  const spot = pickSpots(1, shopsList(), [], SHOP_DIMS.cara)[0];
  if (spot) {
    openShopAt("cara", spot.x, spot.y, { leaves: now + MERCHANT_TURNS });
    match.merchantCycle = cycle;
  }
}
// ต้นเทิร์น (dealRound): ครบกำหนด = ร้านยา/โรงช่างปรากฏจุดใหม่ + ของใหม่ · พ่อค้าเร่สุ่มโผล่/จากไป · คิดผลของภูมิภาคใหม่
function maybeMoveShop() {
  if (ntShipShop()) { refreshShopForJourney(); return; } // Nautilus: ร้าน = เรือ Nautilus ที่ท่าจอดของชั้น (ไม่มีแผงร้าน ไม่ย้าย · ของใหม่ทุกชั้น)
  if (shopDue()) relocateShop();
  tickMerchant();
  refreshShopForJourney();
}
// Nautilus: ตั้งร้านเรือที่ท่าจอดของชั้นนี้ (มีอยู่แล้วที่ท่าเดิม = ไม่แตะ) → true = อยู่ในโหมด Nautilus
function ntShipShop() {
  const F = lazyRequire("./fodlan");
  if (!F.isNautilus() || !F.active()) return false;
  try { lazyRequire("./fodlan/nautilusShip").ensureShop(F.makeCtx()); } catch (err) { console.error("[shop] ร้านเรือ Nautilus:", err); }
  return true;
}
// อีกกี่เทิร์นร้านนี้อยู่ (นับเทิร์นนี้ด้วย — 1 = เทิร์นสุดท้าย)
function shopTurnsLeftOf(s) {
  if (!s) return 0;
  if (s.ship) return 0; // เรือ Nautilus: จอดทั้งชั้น ไม่มีนับถอยหลัง
  const now = match.roundNumber;
  if (s.kind === "cara") return Math.max(1, (s.leaves || now) - now);
  return Math.max(1, (match.shopCycleRound || now) + SHOP_INTERVAL_TURNS - now);
}
function shopTurnsLeft() { return shopTurnsLeftOf(shopById("apoth") || shopsList()[0]); }
// ร้านถูกพัง (ท่าไม้ตายเรียวกิ/อรชุน): ร้านที่ครอบช่องในพื้นที่หายไป (จนถึงรอบปรากฏถัดไป) — คืนร้านที่พัง
function razeShopsIn(keys) {
  const hit = shopsList().filter((s) => tilesOfShop(s).some((t) => keys.has(Board.key(t.x, t.y))));
  if (hit.length) match.shops = shopsList().filter((s) => !hit.includes(s));
  return hit;
}
function clearShops() { match.shops = []; match.shopCycleRound = null; match.merchantCycle = null; }
// สถานะที่ส่งให้ client (view.js)
function publicShops() {
  return shopsList().map((s) => {
    const [w, h] = dimsOf(s);
    return { id: s.id, kind: s.kind, name: SHOP_NAMES[s.kind] || "ร้านค้า", x: s.x, y: s.y, w, h, turnsLeft: shopTurnsLeftOf(s), items: s.items || [], ...(s.building ? { building: true, prop: s.prop || null } : {}) }; // building = ร้านคืออาคารบนแผนที่ (เรือ Nautilus) — client ไม่วาดแผงร้าน
  });
}
// ผู้เล่นยืนติดร้านนี้ไหม (ตัวใหญ่นับจากขอบตัว)
function nearShopOf(p, s) { if (!p || !p.pos || !s) return false; const d = distToTiles(Board.boxOf(p), tilesOfShop(s)); return d === 1 || (d === 0 && !!s.ship); } // ร้านเรือ Nautilus: คนขับยืนบนเรือ (ระยะ 0) ก็ซื้อได้

// ---------- กระเป๋า 5 ช่อง ----------
//  ขนมปังของเอมิลิโกะ (ของประจำตัว) ไม่กินช่อง · ฮุค bagSlots(p) → ความจุเฉพาะตัว (กิลกาเมช Gate of Babylon: 50)
function bagSlotsOf(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  const n = hook && hook.bagSlots ? hook.bagSlots(p) : null;
  if (Number.isFinite(n)) return n;
  return BAG_SLOTS;
}
// มีโทรเลขในกระเป๋า (ร้านยา — เปิดร้านจากระยะไกล)
function hasTelegraph(p) { return !!p && (p.inventory || []).some((it) => it && it.type === "telegraph"); }
function bagFull(p) {
  return (p.inventory || []).filter((it) => it.type !== "kebread").length >= bagSlotsOf(p);
}
// ซื้อ/เปิดดูร้านจากระยะไกลได้ (ฮุค remoteShop(p) — กิลกาเมช Gate of Babylon) · ไม่ต้องยืนติดร้าน · ไม่ล็อกการเดิน
function remoteShop(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  return !!(hook && hook.remoteShop && hook.remoteShop(p));
}
// ทิ้งของ: เฉพาะตาตัวเอง · ไม่นับเป็นการใช้ (ยังเดิน/ย้อนได้)
function dropItem(id, uid) {
  const p = match.players[id];
  if (!action.canAct(p)) return false;
  const idx = (p.inventory || []).findIndex((it) => it.uid === uid);
  if (idx < 0) return false;
  if (p.inventory[idx].type === "kebread" || p.inventory[idx].type === "giornoArrow") return false; // ขนมปังของเอมิลิโกะ/ธนู Requiem ทิ้งไม่ได้
  const [item] = p.inventory.splice(idx, 1);
  match.lastLog.push(`🗑️ ${p.name} ทิ้ง ${shopItemName(item)}`);
  // ของประจำตัวละคร (ลอว์: หัวใจ = คืนเจ้าของ) — ฮุค onDropItem ของเจ้าของกระเป๋า
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.onDropItem) combat.withEffectSource(p, () => combat.runHook(hook, "onDropItem", engine, p, item));
  view.broadcastState();
  return true;
}

// ---------- ให้/แลกของกับเพื่อนร่วมทีม (โหมดร่วมมือ duo/trio · ผู้ใช้สั่ง 2026-10-27) ----------
//  ตาตัวเอง · ยืนติดเพื่อน (ระยะ 1 · ชั้นมิติเดียวกัน) · ทันที ไม่ต้องรอเพื่อนยืนยัน · ไม่นับเป็นการใช้ (ยังเดิน/ตีได้)
//  ของประจำตัวละคร (ขนมปังเอมิลิโกะ · หัวใจของลอว์ · ธนู Requiem) ส่งต่อไม่ได้
const BOUND_ITEMS = ["kebread", "lawHeart", "giornoArrow"];
function tradeMate(p, mateId) {
  const m = match.players[mateId];
  if (!p || !m || p.id === m.id || !m.alive || !m.pos || !p.pos || m.summon) return null;
  if (Duo.sideKey(p) === Duo.sideKey(m)) return null; // สองตัวของระบบคู่ใช้กระเป๋าร่วมอยู่แล้ว
  if (!engine.isAlly(p, m)) return null;
  return Board.dist(Board.boxOf(p), Board.boxOf(m)) === 1 ? m : null;
}
const tradable = (it) => !!it && !BOUND_ITEMS.includes(it.type);
function tradeReady(id) {
  const p = match.players[id];
  if (!p || !p.alive || p.summon || !action.canAct(p) || asleep(p)) return null;
  return p;
}
function giveItem(id, uid, mateId) {
  const p = tradeReady(id);
  const m = p && tradeMate(p, mateId);
  if (!m) return false;
  const idx = (p.inventory || []).findIndex((it) => it.uid === uid);
  const item = idx >= 0 ? p.inventory[idx] : null;
  if (!tradable(item) || bagFull(m)) return false;
  if (ONE_PER_BAG.has(item.type) && (m.inventory || []).some((it) => it && it.type === item.type)) return false; // ขนนกฟีนิกซ์ 1 ชิ้นต่อกระเป๋า
  p.inventory.splice(idx, 1);
  (m.inventory = m.inventory || []).push(item);
  match.lastLog.push(`🎁 ${p.name} ให้ ${shopItemName(item)} กับ ${m.name}`);
  view.broadcastState();
  return true;
}
function swapItem(id, uid, mateId, theirUid) {
  const p = tradeReady(id);
  const m = p && tradeMate(p, mateId);
  if (!m) return false;
  const mine = (p.inventory || []).find((it) => it.uid === uid);
  const theirs = (m.inventory || []).find((it) => it.uid === theirUid);
  if (!tradable(mine) || !tradable(theirs)) return false;
  // ขนนกฟีนิกซ์ 1 ชิ้นต่อกระเป๋า: แลกแล้วฝั่งไหนจะมี 2 ชิ้น = แลกไม่ได้
  const dup = (bag, out, inn) => ONE_PER_BAG.has(inn.type) && inn.type !== out.type && (bag || []).some((it) => it && it !== out && it.type === inn.type);
  if (dup(p.inventory, mine, theirs) || dup(m.inventory, theirs, mine)) return false;
  p.inventory[p.inventory.indexOf(mine)] = theirs;
  m.inventory[m.inventory.indexOf(theirs)] = mine;
  match.lastLog.push(`🔄 ${p.name} แลก ${shopItemName(mine)} กับ ${shopItemName(theirs)} ของ ${m.name}`);
  view.broadcastState();
  return true;
}

// แจกไอเทมเข้าคลังโดยตรง (ไม่ผ่านร้านค้า/ไม่เสียเหรียญ) — ใช้กับเอฟเฟกต์ตัวละครที่ "ได้รับไอเทม +1 ชิ้น"
//  item = { type, value?, size? } รูปแบบเดียวกับของในร้าน — คืน item ที่เข้าคลังจริง · กระเป๋าเต็ม = ไม่ได้ (null)
function grantInventoryItem(p, item) {
  if (!p || !item || !item.type) return null;
  if (bagFull(p)) return null;
  p.inventory = p.inventory || [];
  const entry = { uid: `grant_${item.type}_${p.inventory.length}_${Date.now()}`, type: item.type, value: item.value, price: item.price || 0 };
  if (item.type === "battery") entry.charge = 0;
  p.inventory.push(entry);
  return entry;
}
// ซื้อสินค้า: ใครกดก่อนได้ก่อน (Node เป็น single-thread — ประมวลผลทีละ event จึงไม่มี race condition จริง)
// หลับไหล: "ออกการกระทำใดๆ ไม่ได้" — จั่ว/กดสกิลกันไว้ด้วย p.locked อยู่แล้ว
//  แต่ร้านค้า/ไอเทมไม่ได้ผูกกับ p.locked ทั้งหมด (บางชนิดกดใช้นอกเฟสจั่วได้) จึงต้องมีด่านของตัวเอง
function asleep(p) { return !!p && ((p.statuses && p.statuses.sleep) || 0) > 0; }

// เปิดดูร้าน (ตาของตัวเอง · ยืนติดร้าน) = เดินต่อไม่ได้แล้ว แม้ไม่ซื้อ (ผู้ใช้สั่ง 2026-10-24) — ยังตี/ใช้สกิลได้ เหมือนซื้อ
// ร้านที่ผู้เล่นยืนติด (shopId ไม่ระบุ = ร้านไหนก็ได้ที่ยืนติด — ทางเข้าเดิม)
const adjacentShop = (p, shopId) => (shopId ? [shopById(shopId)] : shopsList()).find((s) => nearShopOf(p, s)) || null;
function viewShop(id, shopId) {
  const p = match.players[id];
  if (!p || !p.alive || (p.summon && !p.summon.controlled)) return;
  if (!action.canAct(p)) return;
  if (remoteShop(p)) { if (!shopId || !shopById(shopId)) return; view.broadcastState(); return; } // ซื้อจากระยะไกล = ไม่ล็อกการเดิน
  // โทรเลข (ร้านยา · ผู้ใช้ 2026-12-07): ไม่ได้ยืนติดร้าน + มีโทรเลขในกระเป๋า = เปิดร้านนั้นจากระยะไกล · ล็อกการเดินเหมือนเปิดร้านจริง
  //  ไม่เสียโทรเลขตอนเปิดดู · ซื้อครั้งแรกของการเปิดครั้งนี้ = ใช้ 1 ใบ (buyShopItem) · เปิดใหม่ = นับใหม่
  const far = shopId ? shopById(shopId) : null;
  if (far && !nearShopOf(p, far) && hasTelegraph(p)) {
    match.action.telegraph = { shopId: far.id, paid: false };
    if (!match.action.locked) action.lockMove(p, "shop");
    match.lastLog.push(`📨 ${p.name} ส่งโทรเลขถึง${SHOP_NAMES[far.kind] || "ร้านค้า"}`);
    view.broadcastState();
    return;
  }
  if (match.action.locked) return;
  const sh = adjacentShop(p, shopId);
  if (!sh) return;
  action.lockMove(p, "shop");
  if (sh.ship) lazyRequire("./fodlan").emitFx("nt_shop_open", { id: p.id, shopId: sh.id }); // เรือ Nautilus: เปิดประตูเรือ (ภาพ client)
  view.broadcastState();
}
function buyShopItem(id, shopId, itemId, opts = {}) {
  if (itemId === undefined) { itemId = shopId; shopId = null; } // ทางเข้าเดิม buyShopItem(id, itemId) — หาร้านที่มีของชิ้นนี้
  const p = match.players[id];
  if (!p || !p.alive || (p.summon && !p.summon.controlled)) return; // ร่างแยกที่คุมได้ซื้อให้เจ้าของได้ (เหรียญ/กระเป๋าใช้ร่วม — ผู้ใช้สั่ง 2026-10-21) · ตัวเหมือนซื้อไม่ได้
  if (!action.canAct(p)) return; // ซื้อได้เฉพาะตาเดินของตัวเอง
  if (lazyRequire("./possess").blocksItems(p)) return; // ถูกควบคุมร่าง: ซื้อของไม่ได้ (server/possess.js)
  if (asleep(p)) return; // หลับไหล: ซื้อของไม่ได้
  const sh = shopId ? shopById(shopId) : shopsList().find((s) => (s.items || []).some((it) => it.id === itemId));
  const remote = remoteShop(p);
  // โทรเลข: เปิดร้านนี้ผ่านโทรเลขในตานี้ (viewShop) · ยังไม่จ่าย = ต้องมีโทรเลขเหลือ
  const tg = sh && !remote && !nearShopOf(p, sh) && match.action && match.action.telegraph && match.action.telegraph.shopId === sh.id ? match.action.telegraph : null;
  const tgPay = !!tg && !tg.paid;
  if (tgPay && !hasTelegraph(p)) return;
  if (!sh || (!remote && !tg && !nearShopOf(p, sh))) return; // ต้องยืนติดร้าน (ระยะ 1 จากขอบร้าน) — GRID_PLAN §8.1 · Gate of Babylon ซื้อจากไหนก็ได้ · โทรเลข
  const item = (sh.items || []).find((it) => it.id === itemId);
  if (!item || item.sold) return;
  const charm = Charms.isCharm(item.type);
  // กระเป๋าเต็ม (เครื่องรางไม่เข้ากระเป๋า) · จ่ายโทรเลขครั้งนี้ = ช่องว่างเพิ่ม 1
  if (!charm && (p.inventory || []).filter((it) => it.type !== "kebread").length - (tgPay ? 1 : 0) >= bagSlotsOf(p)) return;
  if ((p.gold || 0) < item.price) return;
  // ผ่านทุกด่านแล้ว (ด่านหลังจากนี้ = ของเฉพาะโหมด/เครื่องรางซ้ำ — ตรวจก่อนจ่ายด้านล่าง)
  const payTelegraph = () => {
    if (!tgPay) return;
    const i = (p.inventory || []).findIndex((it) => it && it.type === "telegraph");
    if (i >= 0) p.inventory.splice(i, 1);
    tg.paid = true;
    match.lastLog.push(`📨 ${p.name} ใช้โทรเลข 1 ใบ`);
  };
  // เครื่องราง: สวมทันที · แบบซ้ำสวมได้ (server/charms.js — noStack ผลเท่าเดิม) · ช่องเต็ม = ต้องเลือกอันที่จะทิ้ง (opts.replaceUid)
  if (charm) {
    if (p.summon) return;
    const got = Charms.equip(p, item.type, opts.replaceUid);
    if (!got) return;
    payTelegraph();
    item.bought = (item.bought || 0) + 1;
    item.soldTo = p.id;
    refreshShopForJourney();
    p.gold -= item.price;
    if (!remote) action.lockMove(p, "shop");
    match.lastLog.push(`🔮 ${p.name} สวม${got} จาก${SHOP_NAMES[sh.kind] || "ร้านค้า"} (-${item.price} เหรียญ)`);
    view.broadcastState();
    return;
  }
  p.inventory = p.inventory || [];
  if (item.type === "torch" && !lazyRequire("./fodlan/stage2").torchOnSale()) return; // คบเพลิง: ขายเฉพาะ Fodlan ด่าน II
  if ((item.type === "gysahl" || item.type === "pillarWard" || item.type === "barricade") && !lazyRequire("./fodlan/stage6").gysahlOnSale()) return; // ผักกิซาล / เกราะเสา: ขายเฉพาะ Eos
  if (item.type === "eosRevive" && !lazyRequire("./fodlan/stage6").reviveOnSale()) return; // ขนนกคืนชีพ: เฉพาะ Lament
  if ((item.type === "o2Tank" || item.type === "whaleBait") && !lazyRequire("./fodlan").isNautilus()) return; // ถังออกซิเจนสำรอง / เหยื่อล่อ: เฉพาะ Nautilus
  if (ONE_PER_BAG.has(item.type) && p.inventory.some((it) => it && it.type === item.type)) return; // ขนนกฟีนิกซ์: ซื้อได้ 1 ชิ้นต่อกระเป๋า (ผู้ใช้ 2026-12-09)
  payTelegraph();
  item.bought = (item.bought || 0) + 1; // ช่องละหลายชิ้น (refreshShopForJourney คิด stock/sold ใหม่)
  item.soldTo = p.id;
  refreshShopForJourney();
  p.gold -= item.price;
  if (!remote) action.lockMove(p, "shop"); // ซื้อแล้วเดินไม่ได้อีก (ยังตีได้) · ซื้อจากระยะไกล (Gate of Babylon) ยังเดินได้
  const entry = { uid: `${item.id}_${p.inventory.length}_${Date.now()}`, type: item.type, value: item.value, price: item.price };
  if (item.type === "battery") entry.charge = 0; // วงจรพลังงาน: ซื้อมาว่าง ชาร์จเองทุกจบเทิร์น
  p.inventory.push(entry);
  match.lastLog.push(`🛍️ ${p.name} ซื้อ ${shopItemName(item)} จาก${SHOP_NAMES[sh.kind] || "ร้านค้า"} (-${item.price} เหรียญ)`);
  view.broadcastState();
}
// ใช้ของในคลัง
function cardLabel(c) {
  if (!c) return "?";
  if (c.special) return { king: "ราชา", queen: "ราชินี", joker: "โจ๊กเกอร์" }[c.special] || c.special;
  return String(c.value);
}
// ใช้ไอเทมไม่ได้: ถูกควบคุมร่าง (server/possess.js) · ฮุค noItems(p) ของตัวละคร (ดิเอโก้ อสูรกายดึกดำบรรพ์: ร่างไดโนเสาร์)
function itemsBlocked(p) {
  if (lazyRequire("./possess").blocksItems(p)) return true;
  const hook = CHAR_HOOKS[p.characterId];
  return !!(hook && hook.noItems && hook.noItems(p));
}
function useInventoryItem(id, uid, opts = {}) {
  const p = match.players[id];
  if (!p || !p.alive || p.summon) return; // ยูนิตที่ถูกเรียก (ร่างแยก) ใช้ไอเทมไม่ได้
  if (!action.canAct(p)) return; // ใช้ของได้เฉพาะตาเดินของตัวเอง — ใช้แล้วเดินไม่ได้อีก (GRID_PLAN §8.1)
  if (itemsBlocked(p)) return; // ถูกควบคุมร่าง (server/possess.js) · ฮุค noItems (ดิเอโก้ร่างไดโนเสาร์)
  if (asleep(p)) return; // หลับไหล: ใช้ไอเทมไม่ได้เลย (ยาโชคลาภ/ต้านสถานะ/แต้มสกิล/เกราะ เดิมไม่เช็ค p.locked จึงรั่ว)
  const idx = (p.inventory || []).findIndex((it) => it.uid === uid);
  if (idx < 0) return;
  const item = p.inventory[idx];
  // ---------- ขนมปัง (ของประจำตัวเอมิลิโกะ · characters/kate_emiliko_combat.js): กินเอง / ป้อนเคทที่ยืนติดกัน ----------
  if (item.type === "kebread") {
    const hook = CHAR_HOOKS[p.characterId];
    if (!hook || !hook.useBread || !hook.useBread(engine, p, item, opts)) return;
    action.lockStrike(p); // กินเอง/ป้อนเคท = เอมิลิโกะเดินต่อและตีปกติไม่ได้ในตานี้ (ผู้ใช้สั่ง 2026-10-14)
    if (!(item.uses > 0)) p.inventory.splice(p.inventory.indexOf(item), 1);
    view.broadcastState();
    return;
  }
  // ---------- หัวใจ (ท่าไม้ตาย Mess ของลอว์ · characters/trafalgar_law.js): บีบ = ความเสียหายใส่เจ้าของหัวใจ ไม่ว่าอยู่ไกลแค่ไหน ----------
  //  ฮุค canUseCharItem(engine, p, item) ด่านก่อน → ใช้แล้วเดินไม่ได้อีก → useCharItem(engine, p, item, opts) ลงผล (หักครั้ง/เอาออกจากกระเป๋า/พักฉากเอง)
  if (item.type === "lawHeart" || item.type === "giornoArrow") { // ธนู Requiem: จบตา (characters/giorno_giovanna.js)
    const hook = CHAR_HOOKS[p.characterId];
    if (!hook || !hook.useCharItem || (hook.canUseCharItem && !hook.canUseCharItem(engine, p, item))) return;
    action.lockMove(p);
    hook.useCharItem(engine, p, item, opts);
    return;
  }
  // ---------- น้ำยาที่ Ophy มอบให้ (characters/ophy.js · GRID_PLAN §7.43): ดื่ม = ผลของน้ำยาลงที่ตัวเองเท่านั้น ----------
  //  ไอเทมทั่วไป (ล็อกการเดินแบบไอเทมอื่น) · น้ำยาวาร์ป: opts.tile = ช่องในระยะ 4 · ใช้ไม่ได้ = ไม่เสียของ
  if (item.type === "ophyPotion") {
    if (!lazyRequire("../characters/ophy").drinkItem(engine, p, item, opts)) return;
    action.lockMove(p);
    const at = p.inventory.indexOf(item);
    if (at >= 0) p.inventory.splice(at, 1);
    itemUsed(p, item);
    view.broadcastState();
    return;
  }
  // ---------- วงจรพลังงาน (ผู้ใช้สั่ง 2026-11-08): ถอนแต้มสกิลออกจากถังเท่าที่เลือก — ถังอยู่ในกระเป๋าต่อ ----------
  //  opts.amount = จำนวนที่ถอน (ตัดเหลือเท่าที่ถังมี และเท่าที่แต้มสกิลยังว่างถึงเพดาน) · ถอนไม่ได้เลย = ไม่มีผล ไม่ล็อกการเดิน
  if (item.type === "battery") {
    if (combat.skillGainBlocked(p, "item")) return; // ฟื้นแต้มไม่ได้ตอนนี้ (ตัวละคร/ผนึกพลังงาน/ชะงัก) = ถอนไม่ได้ ไม่เสียประจุ
    const room = Math.max(0, combat.maxSkillOf(p) - (p.skillPoints || 0));
    const want = Math.floor(Number(opts.amount));
    const n = Math.min(item.charge || 0, room, Number.isFinite(want) && want > 0 ? want : 0);
    if (n <= 0) return;
    item.charge -= n;
    combat.addSkill(p, n, "item");
    match.lastLog.push(`🔋 ${p.name} ถอนแต้มสกิล +${n} จากวงจรพลังงาน (เหลือ ${item.charge}/${BATTERY_MAX})`);
    action.lockMove(p);
    itemUsed(p, item);
    view.broadcastState();
    return;
  }
  // ---------- รองเท้าวายุ (ผู้ใช้สั่ง 2026-11-08): ระยะเดินตานี้ +2 · ใช้แล้วยังเดินได้ (ไม่ล็อกการเดิน) ----------
  //  ใช้ได้เมื่อยังเดินได้อยู่ (ยังไม่ได้ใช้สกิล/ไอเทม/ซื้อของ · ไม่ใช่เดินต่อหลังจบตา) · ใส่ซ้ำในตาเดียวกันได้ (ซ้อน)
  if (item.type === "windBoots") {
    const a = match.action;
    if (!a || a.locked || a.canto) return;
    a.movBonus = (a.movBonus || 0) + WIND_BOOTS_MOV;
    if (a.movLeft != null) a.movLeft += WIND_BOOTS_MOV; // ระบบคู่: ระยะที่เหลือหลังสลับตัว
    p.inventory.splice(idx, 1);
    match.lastLog.push(`👟 ${p.name} สวมรองเท้าวายุ — ระยะเดินตานี้ +${WIND_BOOTS_MOV}`);
    itemUsed(p, item);
    view.broadcastState();
    return;
  }
  // ---------- ระเบิดธาตุ (ผู้ใช้สั่ง 2026-11-14 · GRID_PLAN §8.7): โยนไปช่องในระยะเดินปกติ → วง 3×3 เป็นธาตุที่เลือก ----------
  //  opts.tile = ช่องกลาง · opts.element = fire/ice/bolt/water/wind · ไม่มีดาเมจ (ปฏิกิริยามีดาเมจได้) · ไม่โดนตัวเอง/เพื่อน · ทอยหลบรายตัว
  if (item.type === "elemBomb") {
    if (!throwElemBomb(p, opts.tile, opts.element)) return;
    action.lockMove(p);
    p.inventory.splice(p.inventory.indexOf(item), 1);
    itemUsed(p, item);
    view.broadcastState();
    return;
  }
  if (item.type === "haste") {
    // ยาเร่ง: ความเร็ว +5 ในลำดับเดินเทิร์นถัดไป (deck.speedOf) · ดื่มซ้ำในเทิร์นเดียวไม่ซ้อน
    const holder = Duo.ownerOf(p); // ลำดับเดินคิดที่ผู้ถือการ์ด (ระบบคู่: ตัวไหนดื่มก็ได้ผล)
    if (holder.hasteRound === match.roundNumber + 1) return;
    holder.hasteRound = match.roundNumber + 1;
    match.lastLog.push(`⏩ ${p.name} ดื่มยาเร่ง — เทิร์นหน้าความเร็ว +5`);
  } else if (item.type === "resist") {
    combat.applyBuff(p, "resist", null, SHOP_RESIST_TURNS);
    match.lastLog.push(`🛡️ ${p.name} ใช้ยาต้านสถานะ — ต้านสถานะผิดปกติ ${SHOP_RESIST_TURNS} เทิร์น จากคลัง`);
  } else if (item.type === "lifeCrystal") {
    // ผลึกชีวิต: พลังชีวิตสูงสุด +1 ถาวร (ทั้งแมตช์) แล้วฟื้น 1 (เคารพสถานะห้ามฟื้น)
    p.crystalHp = (p.crystalHp || 0) + 1;
    combat.healHp(p, 1);
    match.lastLog.push(`💗 ${p.name} ใช้ผลึกชีวิต — พลังชีวิตสูงสุด +1 (${combat.maxHpOf(p)})`);
  } else if (item.type === "armorCrystal") {
    // ผลึกเกราะ: เกราะสูงสุด +1 ถาวร (ทั้งแมตช์) แล้วฟื้นเกราะ 1
    p.crystalArmor = (p.crystalArmor || 0) + 1;
    combat.healArmor(p, 1);
    match.lastLog.push(`💠 ${p.name} ใช้ผลึกเกราะ — เกราะสูงสุด +1 (${combat.maxArmorOf(p)})`);
  } else if (item.type === "cleanse") {
    // ยาล้างสถานะ (ผู้ใช้สั่ง 2026-11-08): ผู้ใช้เลือกสถานะเอง (opts.status) · ลดทีละ 1 ขั้น (ค่าของสถานะ −1 · ถึง 0 = หาย)
    //  สถานะที่เลือกต้องเป็นดีบัฟที่ล้างได้และติดอยู่ (cleansableOf) — ไม่งั้นใช้ไม่ได้ ไม่เสียของ
    const k = String(opts.status || "");
    if (!cleansableOf(p).includes(k)) return;
    p.statuses[k]--;
    if (p.statuses[k] <= 0) {
      delete p.statuses[k];
      if (p.statusAmt) delete p.statusAmt[k];
      if (p.statusAt) delete p.statusAt[k];
    }
    match.lastLog.push(`💧 ${p.name} ใช้ยาล้างสถานะ — ล้างสถานะผิดปกติ 1 ขั้น`);
  } else if (item.type === "armor") {
    const healed = combat.healArmor(p, item.value);
    match.lastLog.push(`🔧 ${p.name} ใช้ยาฟื้นเกราะ +${healed} จากคลัง`);
  } else if (item.type === "torch") {
    // คบเพลิง (Fodlan ด่าน II — server/fodlan/stage2.js): ปักบนช่องที่ยืน · นอกด่าน/ช่องมีคบเพลิงแล้ว = ใช้ไม่ได้ ไม่เสียของ
    if (!lazyRequire("./fodlan/stage2").useTorch(p)) return;
  } else if (item.type === "gysahl") {
    // ผักกิซาล (Eos — server/fodlan/stage6.js): ล่อโชโกโบะของศัตรูในระยะ / เรียกโชโกโบะมาหา · ใช้ไม่ได้ = ไม่เสียของ
    const g = lazyRequire("./fodlan/stage6").useGysahl(p);
    if (!g) return;
    if (g === "ride") { p.inventory.splice(idx, 1); itemUsed(p, item); view.broadcastState(); return; } // เรียกแล้วขึ้นขี่ = ไม่ล็อกการเดิน
  } else if (item.type === "pillarWard") {
    // เกราะเสา (Eos — server/fodlan/eosEvents.js): ยืนติดเสาที่ยึดไว้ → โล่เสา +1 (สูงสุด 2) · ใช้ไม่ได้ = ไม่เสียของ
    if (!lazyRequire("./fodlan/stage6").useWard(p)) return;
  } else if (item.type === "eosRevive") {
    // ขนนกคืนชีพ (Eos Lament — server/fodlan/stage6.js): ยืนติดร่างเพื่อน → ฟื้นทันที ไม่นับการล้ม · ไม่มีร่างติดตัว = ไม่เสียของ
    if (!lazyRequire("./fodlan/stage6").useRevive(p)) return;
  } else if (item.type === "o2Tank") {
    // ถังออกซิเจนสำรอง (Nautilus — server/fodlan/nautilusO2.js): ออกซิเจน +5 · ถังเต็ม/นอกโหมด = ใช้ไม่ได้ ไม่เสียของ
    const F = lazyRequire("./fodlan");
    if (!F.isNautilus() || !F.active() || !lazyRequire("./fodlan/nautilusO2").useTank(F.makeCtx(), p)) return;
  } else if (item.type === "barricade") {
    // กำแพงไม้ (Eos — server/fodlan/eosPerks.js): ได้สิทธิ์วางกำแพง 1 ครั้ง (ปุ่ม "กำแพง") · ถือเต็ม 2 = ไม่เสียของ
    if (!lazyRequire("./fodlan/stage6").useBarricade(p)) return;
  } else {
    return;
  }
  action.lockMove(p);
  p.inventory.splice(idx, 1);
  itemUsed(p, item);
  view.broadcastState();
}
// ระเบิดธาตุ: ช่องกลางต้องอยู่ในระยะเดินปกติ (แมนฮัตตันจากขอบตัว) · ทุกช่องในกระดาน
function throwElemBomb(p, tile, element) {
  const Element = lazyRequire("./element");
  if (!p.pos || !tile || !Number.isFinite(tile.x) || !Number.isFinite(tile.y) || !Element.ELEMENTS[element]) return false;
  const map = action.boardMap();
  if (!Board.inBounds(map, tile.x, tile.y)) return false;
  const range = action.baseMovOf(p);
  if (Board.dist({ x: p.pos.x, y: p.pos.y, size: action.sizeOf(p) }, { x: tile.x, y: tile.y, size: 1 }) > range) return false;
  const h = Math.floor(ELEM_BOMB_SIZE / 2);
  const tiles = [];
  for (let dy = -h; dy < ELEM_BOMB_SIZE - h; dy++) for (let dx = -h; dx < ELEM_BOMB_SIZE - h; dx++) {
    const x = Board.wx(tile.x + dx), y = tile.y + dy;
    if (Board.inBounds(map, x, y)) tiles.push({ x, y });
  }
  const inBlast = (u) => Board.footprint(u.pos.x, u.pos.y, action.sizeOf(u)).some((c) => tiles.some((t) => t.x === c.x && t.y === c.y));
  const foes = Object.values(match.players).filter((u) => u.alive && u.pos && u.id !== p.id && !combat.sameTeam(p, u) && inBlast(u));
  const hits = foes.filter((u) => !lazyRequire("./phases/attack").skillDodge(p, u, "ระเบิดธาตุ"));
  const info = Element.ELEMENTS[element];
  engine.boardFx("elemBomb", { by: p.id, from: { ...p.pos }, to: { x: tile.x, y: tile.y }, el: element, tiles, hits: hits.map((u) => u.id) });
  engine.sfx(`elem_bomb_${element}`);
  match.lastLog.push(`💣 ${p.name} โยนระเบิดธาตุ${info.name} ${info.icon}${hits.length ? ` — โดน ${hits.map((u) => u.name).join(", ")}` : ""}`);
  Element.seedTileHit(tiles, element, p); // ธาตุพืช: ไฟ/สายฟ้าคลุมช่องเมล็ด = จุดเมล็ด
  combat.broadcastHook("onElementTiles", engine, tiles, element, p); // ของบนพื้นรับธาตุ (ลวดของเคียวอิจิโร่)
  if (element === "wind") {
    for (const u of hits) if (Element.auraOf(u) === "poison") Element.apply(u, "wind", p); // พิษ + ลม = กระจายพิษ
    Element.windBurst(hits, p);
  }
  else Element.withChainBlock(hits.map((u) => u.id), () => { for (const u of hits) Element.apply(u, element, p); }); // คนในวงไม่โดนลูกโซ่ซ้ำ
  for (const u of hits) if (!u.alive) u.pos = null;
  return true;
}
// ใช้ไอเทมจากกระเป๋าสำเร็จ → ฮุค onItemUsed(engine, p, item) ของตัวละครผู้ใช้ (ออพติมัส ไพร์ม: คริ +25% จนจบเทิร์น)
function itemUsed(p, item) {
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.onItemUsed) combat.runHook(hook, "onItemUsed", engine, p, item);
}
// ---------- ไอเทมการ์ด (ผู้ใช้สั่ง 2026-10-18) ----------
//  ยาโชคลาภ / ยาเปลี่ยนสีการ์ด / กรรไกรตัดไพ่ — ระบบการ์ดใหม่ (2026-12-03 · server/deck.js): ไม่มีช่วงจั่วแล้ว → ใช้ได้ในตาเดินของฝ่ายตัวเอง
//  ไม่ล็อกการเดิน · ระบบคู่: เจ้าของถือไพ่/กระเป๋า (กระเป๋าใช้ร่วมกัน — server/duo.js SHARED)
const CARD_COLOR_NAME = { red: "สีแดง", blue: "สีฟ้า", green: "สีเขียว", yellow: "สีเหลือง" };
function useDrawItem(id, uid, opts = {}) {
  const p = match.players[id];
  if (!p || !Duo.inGame(p)) return;
  const actor = match.players[match.actorId];
  // ตาเดินของฝ่ายนี้ (ตัวไหนของฝ่ายก็ได้) · ระหว่างฉาก/ตาคนอื่น = ไม่ได้
  if (match.gameState !== "ACTION" || !actor || Duo.sideKey(actor) !== Duo.sideKey(p) || !match.action || match.action.canto) return;
  const idx = (p.inventory || []).findIndex((it) => it.uid === uid);
  if (idx < 0) return;
  const item = p.inventory[idx];
  if (itemsBlocked(p)) return; // ฮุค noItems (ดิเอโก้ อสูรกายดึกดำบรรพ์: ร่างไดโนเสาร์)
  if (item.type === "fortune") {
    const drawer = Duo.cardUnit(p); // ตัวที่จั่วจริง (deck.takeCard) — ระบบคู่: เจ้าของล้มแล้ว = อีกตัว
    if ((drawer.statuses.fortune || 0) >= FORTUNE_MAX) return; // เต็มเพดานแล้ว ไม่เสียของ
    drawer.statuses.fortune = Math.min(FORTUNE_MAX, (drawer.statuses.fortune || 0) + SHOP_FORTUNE_AMOUNT);
    match.lastLog.push(`🍀 ${p.name} ใช้ยาโชคลาภ — ได้โชคลาภ +${SHOP_FORTUNE_AMOUNT}`);
  } else if (item.type === "cardCut") {
    // กรรไกรตัดไพ่ (เดิมคือยาลดไพ่ — ผู้ใช้สั่งคืน 2026-11-08): ตัดไพ่ใบล่าสุดในมือ คืนเข้ากองกลาง · ใช้ตอนไพ่แตกเพื่อกันแตกได้
    if (!(p.cards || []).length) return;
    const removed = cardDeck.discardCard(p, p.cards.length - 1);
    match.lastLog.push(`✂️ ${p.name} ใช้กรรไกรตัดไพ่ — ตัดไพ่ใบล่าสุด (${cardLabel(removed)}) ลงกองทิ้ง`);
  } else if (item.type === "cardColor") {
    const cardIndex = Number(opts.cardIndex);
    const target = Number.isInteger(cardIndex) ? (p.cards || [])[cardIndex] : null;
    // ต้องเป็นการ์ดเลข (ไม่ใช่การ์ดพิเศษ) + สีที่ถูกต้อง + ไม่ใช่สีเดิม
    //  การ์ดผี (เครื่องรางเงาสะท้อนไพ่ — c.ghost) เปลี่ยนสีไม่ได้: สีหายแล้ว ห้ามกลับเข้าชุดสี (บัค 2026-12-08)
    if (!target || target.special || target.ghost || target.white || !cardDeck.CARD_COLORS.includes(opts.color) || target.color === opts.color) return;
    const oldColor = target.color;
    if (!target.origColor) target.origColor = oldColor; // สีที่พิมพ์มา — ทิ้งแล้วกลับลงกองด้วยสีนี้ (deck.bare)
    target.color = opts.color;
    if (target.set) delete target.set; // การ์ดที่อยู่ในชุดเหลือง/แดง: เปลี่ยนสีแล้วหลุดชุด (deck.resolveHand ย้าย/ล้างชุดให้)
    cardDeck.resolveHand(p);
    match.lastLog.push(`🎨 ${p.name} ใช้ยาเปลี่ยนสีการ์ด — ไพ่ ${cardLabel(target)} จาก${CARD_COLOR_NAME[oldColor]}เป็น${CARD_COLOR_NAME[opts.color]}`);
  } else {
    return;
  }
  p.inventory.splice(idx, 1);
  view.broadcastState();
}
// วงจรพลังงาน: จบเทิร์นชาร์จ +BATTERY_REGEN ต่อถัง (เพดาน BATTERY_MAX) — เรียกจาก endTurn · ระบบคู่ใช้กระเป๋าร่วม = นับครั้งเดียวต่อฝ่าย
function chargeBatteries() {
  for (const p of Duo.cardHolders()) {
    for (const it of p.inventory || []) {
      if (it.type === "battery") it.charge = Math.min(BATTERY_MAX, (it.charge || 0) + BATTERY_REGEN);
    }
  }
}
// ดีบัฟที่ยาล้างสถานะล้างได้และกำลังติดอยู่ (คีย์ใน p.statuses) — ส่งให้เจ้าตัวเลือกในกระเป๋า (view.js cleansable)
function cleansableOf(p) {
  if (!p || !p.statuses) return [];
  return BASIC_DEBUFF_CLEAR.concat(SOFT_DEBUFF_STEP).filter((k) => (p.statuses[k] || 0) > 0);
}
Object.assign(module.exports, { hasTelegraph, basePriceOf, BOUND_ITEMS, SHOP_NAMES, SHOP_ITEMS, SHOP_DIMS, MERCHANT_PCT, MERCHANT_TURNS, tilesOfShop, throwElemBomb });
