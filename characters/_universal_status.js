// ============================================================
//  บัฟ & ดีบัฟพื้นฐาน (universal) — ระบบสถานะที่ตัวละครไหนก็ใช้ร่วมกันได้
//  ไฟล์นี้ไม่ใช่ "ตัวละคร" (จึงไม่มี id/ไม่ถูกลงทะเบียนใน CHAR_HOOKS) — รับ player object เป็นพารามิเตอร์ตรงๆ
//  ฟังก์ชันใส่/ล้าง/ถามสถานะไม่แตะ engine · ส่วน tick*/tickCurseOnSkill รับ engine มาลงดาเมจ/ฮีล/log ผ่าน engine.*
//  server/ (combat.js, phases/*.js, skills.js, view.js ฯลฯ) require ไฟล์นี้โดยตรง และ expose ผ่าน engine ให้ characters/*.js เรียกใช้ได้
//
//  บัฟ:   spellflow (กระแสเวท: ใช้สกิลเสียพลังงานลดลง N) / might (เสริมพลัง: ดาเมจที่ทำได้ +N)
//         guard (คุ้มครอง: ดาเมจที่ได้รับ -N) / resist (ต้านสถานะผิดปกติ: ล้าง+ต้านดีบัฟพื้นฐาน)
//         fortune (โชคลาภ: จั่วได้ไพ่ที่ดีที่สุด — ซ้อน 3)
//  ดีบัฟ: spellburden (ภาระเวท: ใช้สกิลเสียพลังงานเพิ่ม N ไม่เกิน 2 — ซ้อนได้สูงสุด 2) / weak (อ่อนแอ: ดาเมจที่ทำได้ -N)
//         fragile (เปราะบาง: ดาเมจที่ได้รับ +N) / sleep (หลับใหล) / stun (สตั้น)
//         nodraw (ห้ามจั่ว) / noskill (ห้ามใช้สกิล) / nohealing (ไร้ทางเยียวยา: ฟื้นเลือดจริงไม่ได้)
//         invert (ผกผัน: กลับด้านบัฟ/การฟื้นฟูทั้งหมด) / hburn (ลุกไหม้: ดาเมจ 1/เทิร์น สะสมได้ — ดู tickBurn)
//         hbleed (เลือดไหล: ดาเมจ 1/เทิร์น สะสมได้ เหมือนลุกไหม้ + ทำให้การฟื้นพลังชีวิตเหลือครึ่ง — ดู tickBleed/bleedHealPenalty)
//         chaa (สภาพชา: กดจั่วการ์ด 1 ครั้ง ได้ไพ่ 2 ใบ — จุดทำงานจริงอยู่ใน hit() ของ server/phases/draw.js)
//         curse (คำสาป: กดสกิลเมื่อไหร่เสียพลังชีวิต 1 หน่วย — 1 ครั้ง/เทิร์น ไม่กดสกิลก็หมดอายุไปเอง — ดู applyCurse/tickCurseOnSkill)
//  บัฟ (ต่อ): netramana (เนตรมณะ: โจมตีปกติมีโอกาสสังหารทันที NETRAMANA_KILL_CHANCE — ดู netramanaActive)
//  จำนวน (amount) ของสถานะเก็บแยกใน p.statusAmt[key] — p.statuses[key] เก็บจำนวนเทิร์น/ครั้งตามเดิม
//
//  evade (หลบหลีก): หลบได้ทุกครั้งที่ถูกโจมตีตลอดเทิร์น (ไม่มีการใช้หมดเมื่อถูกเลือกเป็นเป้า)
//  ไม่ซ้อนทับ — ได้ซ้ำขณะยังติดอยู่ = รีเฟรชกลับเป็น EVADE_TURNS (1) เทิร์น · % ใช้ค่ามากสุด
//  อยู่ 1 เทิร์นเสมอ หมดอายุตามลูปลดเทิร์นกลางของ endTurn เหมือนบัฟ 1 เทิร์นตัวอื่น (เช่น ยาต้านสถานะ)
//  ใส่ผ่าน applyEvade() เท่านั้น (applyBuff(p, "evade", ...) ก็ส่งต่อมาที่นี่ให้เอง)
// ============================================================

const SPELLBURDEN_MAX = 2; // ภาระเวท: ซ้อนทับได้สูงสุด 2 (เพิ่มค่าใช้พลังงานได้ไม่เกิน 2 หน่วย)

function statusAmtOf(p, key) {
  if (!p || ((p.statuses && p.statuses[key]) || 0) <= 0) return 0;
  return Math.max(0, (p.statusAmt && p.statusAmt[key]) || 0);
}

// ---------- ทะเบียนบัฟ (patch 4.5) ----------
//  คู่กับรายการดีบัฟ BASIC_DEBUFF_CLEAR — ใช้ปาด "บัฟล่าสุด" ทิ้ง (stripLatestBuff)
//  เก็บเฉพาะ "บัฟกลาง" ที่ใครก็ได้รับ — ไม่นับร่างแปลง/ฟอร์มประจำตัวของตัวละคร
//  เพราะพวกนั้นคือตัวตนของร่าง ไม่ใช่ของแถมที่ปาดทิ้งได้
const BUFF_KEYS = [
  "resist",    // ต้านสถานะผิดปกติ
  "guard",     // คุ้มครอง
  "fortune",   // โชคลาภ
  "mend",      // เยียวยา
  "spRegen",   // ฟื้นพลัง (ต้นเทิร์นแต้มสกิล +1 ทีละขั้น)
  "iceSurge",  // Ice Surge (Ice Spike — ระยะสกิลทั้งสนาม · หนามถูกลง 1 ไม่จำกัดครั้ง)
  "might",     // เสริมพลัง (พลังโจมตี +N)
  "empower",   // เสริมพลัง
  "evade",     // หลบหลีก
  "spellflow", // กระแสเวท (ค่าสกิลถูกลง)
  "freecast",  // การ์ดราชินี
  "awaken",    // ตื่นขึ้น
  "accurate",  // แม่นยำ: เจาะการหลบหลีกทุกแบบ
  "promo",
  "jutti",     // จุติ: ตายแล้วคืนชีพด้วยพลังชีวิต 1 ล้างดีบัฟทั้งหมด (combat.instantDeath · 1 ครั้งแล้วหาย)
  "immHigh",   // ภูมิสูง (Ophy — GRID_PLAN §7.43): คราบธาตุ −1 เทิร์น · ผลจากปฏิกิริยา −1 (server/element.js)
  "invis",     // ล่องหน (Ophy): ศัตรูมองไม่เห็น ยกเว้นยืนห่างไม่เกิน 2 ช่อง (server/visibility.js)
];
const BUFF_LABEL = {
  resist: "ต้านสถานะผิดปกติ", guard: "คุ้มครอง", fortune: "โชคลาภ", mend: "เยียวยา",
  might: "เสริมพลัง", empower: "เสริมพลัง", evade: "หลบหลีก", spellflow: "กระแสเวท",
  freecast: "การ์ดราชินี",
  awaken: "ตื่นขึ้น", accurate: "แม่นยำ", promo: "เปิดแต้ม", jutti: "จุติ",
  immHigh: "ภูมิสูง", invis: "ล่องหน",
};
// ตัวนับลำดับ — เดินหน้าอย่างเดียวทั้งเกม จึงเทียบข้ามผู้เล่นได้
let buffSeq = 0;

// ปาด "บัฟล่าสุด" ทิ้งหนึ่งตัว — คืน { key, label } หรือ null ถ้าไม่มีบัฟเลย
//  ลำดับตัดสิน: ตราเวลามากสุดก่อน -> เทิร์นเหลือมากสุด -> ชื่อคีย์ (กันผลสุ่มระหว่างเทสต์)
//  บัฟที่ตัวละครเขียน p.statuses ตรงๆ จะไม่มีตราเวลา ถือเป็น "เก่ากว่า" ตัวที่ผ่าน applyBuff เสมอ
function stripLatestBuff(p) {
  if (!p || !p.statuses) return null;
  let best = null;
  for (const k of BUFF_KEYS) {
    const turns = p.statuses[k] || 0;
    if (!(turns > 0)) continue;
    const at = (p.statusAt && p.statusAt[k]) || 0;
    if (!best || at > best.at
      || (at === best.at && (turns > best.turns || (turns === best.turns && k < best.key)))) {
      best = { key: k, at, turns };
    }
  }
  if (!best) return null;
  delete p.statuses[best.key];
  if (p.statusAmt) delete p.statusAmt[best.key];
  if (p.statusAt) delete p.statusAt[best.key];
  return { key: best.key, label: BUFF_LABEL[best.key] || best.key };
}

// ตัวฟัง "ดีบัฟติดตัว" (fn(p, key)) — เรียกเมื่อดีบัฟในรายการ BASIC_DEBUFF_CLEAR/SOFT_DEBUFF_STEP ติดจริงผ่าน applyBuff/applyDebuff/applyBurn/applyBleed
//  (Ophy: สสารวิญญาณ 85% · ไม่ครอบคลุมโค้ดที่เขียน p.statuses ตรงๆ)
const debuffListeners = [];
function onDebuffLanded(fn) { if (typeof fn === "function") debuffListeners.push(fn); }
function debuffLanded(p, key) { for (const fn of debuffListeners) { try { fn(p, key); } catch (_) { /* ตัวฟังพังไม่ล้มเกม */ } } }

function applyBuff(p, key, amount, turns) {
  // หลบหลีกมีกติกาของตัวเอง (1 เทิร์นเสมอ · ไม่ซ้อน) — ไม่ว่าผู้ให้จะส่งกี่เทิร์นมา
  if (key === "evade") { applyEvade(p, amount); return; }
  //  ประทับลำดับไว้ให้บัฟ (stripLatestBuff ต้องรู้ว่าเป้าหมายเพิ่งได้บัฟไหนมาล่าสุด)
  //  และดีบัฟที่ล้างได้ (ล้างดีบัฟ "ที่โดนล่าสุด" ของนกจาบยามเช้า โอเบรอนฤดูร้อน — cleanseLatestDebuff)
  if (BUFF_KEYS.includes(key) || BASIC_DEBUFF_CLEAR.includes(key) || SOFT_DEBUFF_STEP.includes(key)) {
    p.statusAt = p.statusAt || {};
    p.statusAt[key] = ++buffSeq;
  }
  p.statuses[key] = Math.max(p.statuses[key] || 0, turns || 1);
  if (amount != null) {
    p.statusAmt = p.statusAmt || {};
    p.statusAmt[key] = Math.max(p.statusAmt[key] || 0, amount);
  }
  if (BASIC_DEBUFF_CLEAR.includes(key) || SOFT_DEBUFF_STEP.includes(key)) debuffLanded(p, key);
}

// ต้านสถานะผิดปกติ: สถานะ resist ที่ตัวละคร/ไอเทม/ไพ่ฟ้าตั้งได้
function resistActive(p) {
  if (!p) return false;
  // โซ่ Soul Chain (server/soulChain.js): ต้นตออยู่นอกโซ่ = ทุกดีบัฟ/สถานะผิดปกติไม่ติด (จุดร่วมของทุกตัวใส่ดีบัฟ)
  if (require("../server/soulChain").blocks(p)) return true;
  return ((p.statuses && p.statuses.resist) || 0) > 0;
}

// ดีบัฟพื้นฐาน: ติดไม่เข้าถ้าเป้าหมายมี "ต้านสถานะผิดปกติ" — คืน false = โดนต้าน
function applyDebuff(p, key, amount, turns) {
  if (resistActive(p)) return false;
  applyBuff(p, key, amount, turns);
  return true;
}

// ตั้งเวลาสถานะแบบ "ไม่ต่ออายุ" (no-refresh): ถ้าสถานะยังติดอยู่ เวลาที่เหลือเดินต่อจากเดิม
//  ไม่รีเซ็ตกลับไปเต็ม — ตั้งเวลาให้เฉพาะตอนที่สถานะยังไม่ติดเท่านั้น
//  (low-level: ไม่เช็ค resist ให้ ผู้เรียกต้องเช็คเอง หรือใช้ตัวห่อด้านล่าง)
function setTurnsNoRefresh(p, key, turns) {
  if (!((p.statuses[key] || 0) > 0)) p.statuses[key] = turns || 1;
  return p.statuses[key];
}

// ภาระเวท (spellburden) — จุดเดียวที่ทุกตัวละครต้องใช้ใส่สถานะนี้ ห้ามเขียน p.statuses.spellburden ตรงๆ
//  กฎกลาง: จำนวนสะสม +1 ต่อครั้ง เพดาน SPELLBURDEN_MAX · ใช้ซ้ำใส่คนเดิมขณะยังติดอยู่ = "ไม่ต่ออายุ"
//  turns = จำนวนเทิร์นของแหล่งที่มา (แต่ละสกิลกำหนดเอง) ใช้เฉพาะตอนที่ยังไม่ติดสถานะ
//  คืน false = โดน "ต้านสถานะผิดปกติ" กันไว้ (ไม่ติดอะไรเลย)
function applySpellburden(p, turns) {
  if (resistActive(p)) return false;
  setTurnsNoRefresh(p, "spellburden", turns);
  p.statusAmt = p.statusAmt || {};
  p.statusAmt.spellburden = Math.min(SPELLBURDEN_MAX, (p.statusAmt.spellburden || 0) + 1);
  debuffLanded(p, "spellburden");
  return true;
}

// ดีบัฟพื้นฐานที่ "ต้านสถานะผิดปกติ" ล้างออกได้ทั้งหมด
//  — และเป็นรายการเดียวกับที่ cleanseOneStep() ไล่ล้างทีละขั้น · ดีบัฟที่จงใจ "ล้างไม่ได้" จึงต้องไม่อยู่ในนี้
const BASIC_DEBUFF_CLEAR = ["discord", "sleep", "stun", "nodraw", "noskill", "weak", "fragile", "spellburden", "oblada", "hburn", "hbleed", "frostbite", "invert", "nohealing", "manaSeal", "chaa", "blind",
  "manaLeech",
  "poison",       // พิษร้าย: ดีบัฟเต็มตัว ล้าง/ต้านได้ตามปกติ
  "immLow",       // ภูมิต่ำ (Ophy — GRID_PLAN §7.43): คราบธาตุ +2 เทิร์น · ผลจากปฏิกิริยา +1 (server/element.js)
  "chicken",      // ไก่ (น้ำยาแปลงร่างของ Ophy — server/morph.js): เดิน 3 · ไม่มีสกิล/สกิลติดตัว · ตีปกติ 1
  // patch 3.4.6: ดีบัฟที่ตกหล่นจากรายการเดิม — เดิมล้าง/ต้านไม่ได้ทั้งที่เป็นดีบัฟเต็มตัว
  "decay",        // ผุพัง: เกราะฟื้นไม่ได้
  "stagger",      // ชะงัก: ฟื้นแต้มสกิลไม่ได้ทุกช่องทาง
  "manaRupture",  // ระเบิดมานา: หมดเวลาแล้วระเบิดตามพลังงานที่บันทึกไว้
  "drunk",        // มึนเมา: สุ่มติดห้ามจั่ว/ห้ามสกิล/สตั้นเมื่อกดสกิลหรือจั่วไพ่
  "promo",        // เปิดแต้ม: แต้มการ์ดถูกเปิดให้ทุกคนเห็น
  "energy",       // เครื่องดื่มชูกำลัง: เสียพลัง 1 หน่วยต่อเทิร์น
  "numb",         // เหน็บชา: กดสกิลมีโอกาส 30% ไม่ทำงาน
  "slow",         // เชื่องช้า (Ice Spike — server/ice.js): ระยะเดิน −1
  "rooted",       // ถูกตรึง (คลื่นความมืดของกิระ): เดินไม่ได้ (ทำอย่างอื่นได้ตามปกติ)
  "oilSoaked",    // ชุ่มน้ำมัน (ดิเอโก้): โดนไม้ขีด = ระเบิด 3×3 รอบตัว
  "diegoNet",     // ติดตาข่าย (ดิเอโก้): ป้ายคู่กับถูกตรึง — โดนไม้ขีด = ลุกไหม้ 3
  "stirred",      // กระตุ้น (ปฏิกิริยาพิษ+สายฟ้า — server/element.js): ดาเมจต่อเทิร์นทุกแบบ ×2
  "kenzoCorrode", // การกัดกิน (เค็นโซ ซุกะ): พลังโจมตี −N สะสม — ล้าง = หายทั้งก้อน
  "noPassive",    // ลบสกิลติดตัว (server/passiveSeal.js — Rule Breaker ของชิโร่ระหว่าง UBW)
  "chaikaBlind",  // มองไม่เห็นไจกะ (The Blinder — characters/chaika.js): ไจกะและทีมหายจากสายตา
  "chaikaDelay"]; // ความเสียหายหน่วง (The Silencer — characters/chaika.js): ความเสียหายที่ได้รับไปลงต้นเทิร์นหน้า
// ดีบัฟที่ล้างได้ทีละขั้น (คำสาป / ช็อต): โดนล้าง = ลดลงทีละ 1 หน่วย ไม่หายทั้งหมด
const SOFT_DEBUFF_STEP = ["curse", "shock", "twilight"]; // twilight = สนธยา (โอเบรอน วอร์ติเกิร์น): สแตค ต้านไม่ได้ ล้างได้ทีละ 1

function cleanseDebuffs(p) {
  let purged = 0;
  for (const k of BASIC_DEBUFF_CLEAR) {
    if ((p.statuses[k] || 0) > 0) {
      delete p.statuses[k];
      if (p.statusAmt) delete p.statusAmt[k];
      purged++;
    }
  }
  for (const k of SOFT_DEBUFF_STEP) {
    if ((p.statuses[k] || 0) > 0) {
      p.statuses[k]--;
      if (p.statuses[k] <= 0) delete p.statuses[k];
      purged++;
    }
  }
  return purged;
}

// การเดินทาง (ป่าไม้ต้องสาป กลางคืน): ลุกไหม้/เลือดไหล/พิษร้าย มีโอกาสแรงขึ้น +1 ต่อการออกฤทธิ์
//  ฮุคอยู่ที่ engine (server/engine.js -> characters/_journey.js) — engine ปลอมในเทสต์ไม่มีฮุคนี้ = ไม่มีโบนัส
function dotFieldBonus(engine) {
  return (engine && typeof engine.journeyDotBonus === "function") ? (engine.journeyDotBonus() || 0) : 0;
}

// ---------- "พิษร้าย" (poison, สถานะ Universal patch 4.3) ----------
//  ดีบัฟสองทางพร้อมกัน: ต้นเทิร์นเสียพลังชีวิต 1 (ลดเกราะก่อน) และตลอดเวลาที่ติดอยู่
//  พลังโจมตีที่ทำได้ -1 (อ่านที่ computeAttackBase คู่กับ "อ่อนแอ")
//  ต่างจากลุกไหม้/เลือดไหลตรงที่เก็บเป็น "จำนวนเทิร์น" ไม่ใช่สแตค จึงลดเทิร์นเองตามลูปกลางของ endTurn
function applyPoison(p, turns) {
  if (resistActive(p)) return false;
  if (require("../server/element").typeBlocks(p, "poison")) return false; // ประเภท Zombie ไม่ติดพิษร้าย (GRID_PLAN §7.34)  // ต้านสถานะผิดปกติกันได้
  applyBuff(p, "poison", null, turns);
  return true;
}

// พลังโจมตีที่หายไปจากพิษ (อ่านที่ computeAttackBase คู่กับ "อ่อนแอ")
function poisonAtkPenalty(p) {
  if (poisonInverts(p)) return 0; // ราชาแห่งการจอมหลอกลวง (โอเบรอน วอร์ติเกิร์น): พิษกลับเป็นพลังโจมตี +1 (ฮุค damageBonus ของตัวนั้น)
  return (((p && p.statuses && p.statuses.poison) || 0) > 0) ? 1 : 0;
}

// พิษกลับผล (ฮุค poisonInverts(p) ของตัวละคร — โอเบรอน วอร์ติเกิร์น: ราชาแห่งการจอมหลอกลวง) — ต้นเทิร์นฟื้นแทนเสีย · พลังโจมตี +1 แทน −1
function poisonInverts(p) {
  if (!p || p.summon) return false;
  const hook = require("./index")[p.characterId];
  return !!(hook && typeof hook.poisonInverts === "function" && hook.poisonInverts(p));
}
// ติกต้นเทิร์น — ท่อตายชุดเดียวกับลุกไหม้/เลือดไหล
function tickPoison(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.poison) || 0) > 0)) return 0;
  if (poisonInverts(p)) {
    const got = engine.healHp(p, 1 + dotFieldBonus(engine));
    engine.log(`🧪 ${p.name} พิษร้ายกลับผล — ฟื้นพลังชีวิต +${got} และพลังโจมตี +1 (เหลืออีก ${p.statuses.poison} เทิร์น)`);
    return 0;
  }
  const dmg = 1 + dotFieldBonus(engine); // การเดินทาง (ป่าไม้ต้องสาป กลางคืน): 50% แรงขึ้น +1
  p._statusDamage = true;   // ดาเมจจากสถานะ ไม่ใช่จากสกิล/การโจมตี
  engine.dealMixed(p, dmg); // ลดเกราะก่อน หมดเกราะจึงเข้าเลือดจริง
  p._statusDamage = false;
  engine.log(`🧪 ${p.name} พิษร้ายออกฤทธิ์ — เสียหาย -${dmg}${dmg > 1 ? " (ป่าไม้ต้องสาป)" : ""} (ลดเกราะก่อน) และพลังโจมตี -1 (เหลืออีก ${p.statuses.poison} เทิร์น)`);
  if (p.alive && p.hp <= 0) {
    engine.instantDeath(p);
    if (!p.alive) engine.log(`💀 ${p.name} พิษร้ายกัดกินจนเลือดหมด ตกรอบ!`);
  }
  return 1;
}

// ---------- "ช็อต" (shock, สถานะ Universal patch 4.4) ----------
//  ดีบัฟแบบพิเศษ: ตัวมันเองไม่ทำอะไร แต่ทุกต้นเทิร์นที่มันยังติดอยู่ จะโรลใหม่ว่าปีนี้ไฟจะกำเริบหรือไม่
//  จุดที่ต่างจากดีบัฟทั่วไป: ผลของมันเกิด "ทีหลัง" ได้ ดังนั้นเป้าหมายที่เพิ่งได้
//  "ต้านสถานะผิดปกติ" หลังติดช็อตไปแล้ว ยังกันสตั้นได้กลางทาง — การเช็ค resist จึงอยู่ที่จังหวะโรล ไม่ใช่ตอนแปะ
//  อยู่ใน SOFT_DEBUFF_STEP: โดนล้างสถานะ = ลดทีละ 1 เทิร์น ไม่หายทั้งก้อน
const SHOCK_STUN_CHANCE = 15; // % ต่อเทิร์น
const SHOCK_STUN_TURNS = 1;   // โรลติดแล้วสตั้นกี่เทิร์น

function applyShock(p, turns) {
  if (resistActive(p)) return false;
  applyBuff(p, "shock", null, turns);
  return true;
}

// ต้นเทิร์น — ต้องเรียก "ก่อน" บล็อกเช็คสตั้นของ startRound() ไม่งั้นสตั้นจะเลื่อนไปมีผลเทิร์นถัดไป
function tickShock(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.shock) || 0) > 0)) return false;
  if (Math.random() * 100 >= SHOCK_STUN_CHANCE) return false;
  if (!applyDebuff(p, "stun", null, SHOCK_STUN_TURNS)) {
    engine.log(`⚡ ${p.name} กระแสไฟกำเริบ แต่ "ต้านสถานะผิดปกติ" กันสตั้นไว้ทัน`);
    return false;
  }
  engine.log(`⚡ ${p.name} ไฟฟ้าช็อตกำเริบ (${SHOCK_STUN_CHANCE}%) — ติดสตั้น ${SHOCK_STUN_TURNS} เทิร์น! (ช็อตเหลืออีก ${p.statuses.shock} เทิร์น)`);
  return true;
}

// ---------- "คำสาป" (curse, สถานะ Universal patch 4.2) ----------
//  ดีบัฟที่เอาคืนไม่ได้ด้วยการอยู่เฉยๆ: กดสกิลเมื่อไหร่เสียพลังชีวิต 1 หน่วย (ลดเกราะก่อน ถึงตายได้)
//  แต่ถ้าอดใจไม่กดสกิลเลย มันก็หมดอายุไปเองตามจำนวนเทิร์น — เป็นการบีบให้เลือก ไม่ใช่ดาเมจตายตัว
//  p.statuses.curse = จำนวนเทิร์นที่เหลือ (ลดเองทุกจบเทิร์นตามลูปกลาง)
//  อยู่ใน SOFT_DEBUFF_STEP: โดนล้างสถานะ = ลดทีละ 1 เทิร์น ไม่หายทั้งก้อน
function applyCurse(p, turns) {
  if (resistActive(p)) return false;  // ต้านสถานะผิดปกติกันได้
  applyBuff(p, "curse", null, turns);
  return true;
}

// เรียกจาก useSkill() ของ server/skills.js — หลังหักแต้มสกิลสำเร็จแล้ว
//  1 ครั้ง/เทิร์น: ตัวละครที่กดสกิลได้หลายช่องต่อเทิร์น (เช่น มุยมิ) จะเสียเลือดแค่หน่วยเดียว
function tickCurseOnSkill(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.curse) || 0) > 0)) return false;
  if (p.curseHitRound === engine.roundNumber) return false; // เทิร์นนี้กินไปแล้ว
  p.curseHitRound = engine.roundNumber;
  p._statusDamage = true;  // ดาเมจจากสถานะ ไม่ใช่จากสกิล/การโจมตี (แพทเทิร์นเดียวกับ tickBurn)
  engine.dealMixed(p, 1); // ไม่ทะลุเกราะ — ลดเกราะก่อน หมดเกราะจึงเข้าเลือดจริง
  engine.log(`🕸️ ${p.name} ต้องคำสาป — การใช้สกิลดึงเอาพลังชีวิตไป -1 (เหลืออีก ${p.statuses.curse} เทิร์น)`);
  p._statusDamage = false;
  if (p.alive && p.hp <= 0) {
    engine.instantDeath(p);
    if (!p.alive) engine.log(`💀 ${p.name} ต้องคำสาปจนเลือดหมด ตกรอบ!`);
  }
  return true;
}

// ---------- "เยียวยา" (mend, สถานะ Universal patch 3.4) ----------
//  บัฟฟื้นฟูต่อเนื่อง: ต้นเทิร์นฟื้นพลังชีวิตเท่ากับจำนวนหน่วยที่ระบุ (1 หน่วย = 1 พลังชีวิต)
//  statuses.mend = จำนวนครั้งที่เหลือ (สแตค — ไม่ลดตอนจบเทิร์น อยู่ใน NO_TICK_STATUS · ลดตอนติก)
//   → เยียวยา 2 = ฟื้น 2 ครั้ง (ต้นเทิร์นถัดไป 2 เทิร์น) ไม่ว่าจะได้มาตอนไหนของเทิร์น (ผู้ใช้สั่ง 2026-10-19 — เดิมลดตอนจบเทิร์นที่ได้มาด้วย จึงฟื้นขาดไป 1 ครั้ง)
//  "ซ้อนทับจำนวนเทิร์นได้ สูงสุด 5 เทิร์น" — ใส่ซ้ำคือ "บวกเทิร์นเข้าไป" (ไม่ใช่รีเฟรช) เพดาน MEND_MAX_TURNS
//  ส่วนจำนวนหน่วยไม่สะสม ใช้ค่ามากสุดที่เคยได้รับ (แพทเทิร์นเดียวกับ applyBuff ของสถานะ amount อื่น)
//  ตัวละครไหนก็ให้/ติดได้
const MEND_MAX_TURNS = 5;

function applyMend(p, amount, turns) {
  if (!p) return 0;
  const before = p.statuses.mend || 0;
  p.statuses.mend = Math.min(MEND_MAX_TURNS, before + Math.max(1, turns || 1));
  p.statusAmt = p.statusAmt || {};
  p.statusAmt.mend = Math.max(p.statusAmt.mend || 0, Math.max(1, amount || 1));
  return p.statuses.mend - before;
}

// ติกต้นเทิร์นของ "เยียวยา" — ฟื้นพลังชีวิตตามจำนวนหน่วย แล้วลดจำนวนครั้งที่เหลือ 1 (ลดแม้เลือดเต็ม)
//  ใช้ engine.healHp จึงเคารพ "ไร้ทางเยียวยา"/"ผกผัน"/เลือดไหล ครบเหมือนการฟื้นเลือดช่องทางอื่น
function tickMend(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.mend) || 0) > 0)) return 0;
  const amt = (statusAmtOf(p, "mend") || 1) * (engine.mendMultOf ? engine.mendMultOf(p) : 1); // มิโดริยะ One for All: ×2
  const got = engine.healHp(p, amt);
  p.statuses.mend -= 1;
  if (p.statuses.mend <= 0) delete p.statuses.mend;
  if (got > 0) engine.log(`💚 ${p.name} เยียวยา — ฟื้นพลังชีวิต +${got} (เหลืออีก ${p.statuses.mend || 0} ครั้ง)`);
  return got;
}

// "ฟื้นพลัง" (spRegen — ผู้ใช้สั่ง 2026-10-14 คู่กับ Ice Surge ของ Ice Spike): ต้นเทิร์นแต้มสกิล +1 ทีละขั้น
//  statuses.spRegen = ขั้นที่เหลือ (สแตค — ไม่ลดตอนจบเทิร์น อยู่ใน NO_TICK_STATUS · ลดตอนติก) · ได้ใหม่ = นับใหม่เป็นจำนวนขั้นนั้น (ไม่บวกเพิ่ม)
//  เป็นบัฟ (BUFF_KEYS — ปาด/ล้างได้ตามกติกากลาง) · ฟื้นผ่าน addSkill จึงเคารพผนึกพลังงาน/ชะงัก
function applySpRegen(p, stacks) {
  if (!p) return;
  applyBuff(p, "spRegen", null, Math.max(1, stacks | 0));
}
function tickSpRegen(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.spRegen) || 0) > 0)) return 0;
  const before = p.skillPoints;
  engine.addSkill(p, 1, "passive");
  p.statuses.spRegen -= 1;
  if (p.statuses.spRegen <= 0) delete p.statuses.spRegen;
  const got = p.skillPoints - before;
  engine.log(`🔷 ${p.name} ฟื้นพลัง — แต้มสกิล +${got} (เหลืออีก ${p.statuses.spRegen || 0} ขั้น)`);
  return got;
}

// "ตาบอด" (blind, สถานะ Universal patch 3.4): มองไม่เห็นอะไรเลยทั้งเทิร์น — ไพ่ แต้ม พลังงาน พลังชีวิต ของทุกคนรวมทั้งของตัวเอง
//  ตัวสถานะเป็นดีบัฟพื้นฐานธรรมดา (ต้าน/ล้างได้) — จุดทำงานจริงอยู่ที่ buildStateFor() ของ server/view.js
function blindActive(p) {
  return !!p && ((p.statuses && p.statuses.blind) || 0) > 0;
}

// ล้างดีบัฟทั้งหมดทีเดียว (รวมที่ปกติล้างทีละขั้น) — จุติ
function clearAllDebuffs(p) {
  for (const k of BASIC_DEBUFF_CLEAR.concat(SOFT_DEBUFF_STEP)) {
    if (p.statuses) delete p.statuses[k];
    if (p.statusAmt) delete p.statusAmt[k];
    if (p.statusAt) delete p.statusAt[k];
  }
}

// ล้างดีบัฟ "ที่โดนล่าสุด" 1 อย่าง — ลำดับตัดสินจากตราเวลา statusAt (applyBuff/applyDebuff/applyBleed ประทับให้)
//  ดีบัฟที่ตัวละครเขียน p.statuses ตรงๆ ไม่มีตราเวลา = ถือว่าเก่ากว่าตัวที่มีตรา · เสมอกัน -> เทิร์นเหลือมากกว่า -> ชื่อคีย์
//  ล้างทั้งก้อน ยกเว้นดีบัฟที่ "ล้างได้ทีละขั้น" (SOFT_DEBUFF_STEP: คำสาป/ช็อต) ลดลง 1
//  คืนคีย์ที่ถูกล้าง หรือ null ถ้าไม่มีดีบัฟที่ล้างได้เลย
function cleanseLatestDebuff(p) {
  if (!p || !p.statuses) return null;
  let best = null;
  for (const k of BASIC_DEBUFF_CLEAR.concat(SOFT_DEBUFF_STEP)) {
    const turns = p.statuses[k] || 0;
    if (!(turns > 0)) continue;
    const at = (p.statusAt && p.statusAt[k]) || 0;
    if (!best || at > best.at || (at === best.at && (turns > best.turns || (turns === best.turns && k < best.key)))) {
      best = { key: k, at, turns };
    }
  }
  if (!best) return null;
  const k = best.key;
  if (SOFT_DEBUFF_STEP.includes(k)) {
    p.statuses[k]--;
    if (p.statuses[k] > 0) return k;
  }
  delete p.statuses[k];
  if (p.statusAmt) delete p.statusAmt[k];
  if (p.statusAt) delete p.statusAt[k];
  return k;
}

// ล้างดีบัฟ "ทีละ 1 ขั้น" (patch 3.4.5) — ลดตัวนับของดีบัฟตัวแรกที่เจอลง 1 ไม่ใช่ลบทั้งสถานะทิ้ง
//  ตัวอย่างตามสเปค: "เลือดไหล 6" -> "เลือดไหล 5" · "ภาระเวท 5 เทิร์น" -> "ภาระเวท 4 เทิร์น"
//  ตัวนับใน p.statuses คือ "เทิร์นที่เหลือ" หรือ "จำนวนสแตค" แล้วแต่สถานะ — ลด 1 หมายถึงลดหน่วยนั้น
//  สถานะที่เหลือ 1 อยู่แล้วจะหายไปเลย (1 - 1 = 0) ซึ่งเป็นพฤติกรรมที่ถูกต้องทั้งสองความหมาย
//  คู่กับ cleanseDebuffs() ที่ล้างทีเดียวทั้งหมด · คืนจำนวนขั้นที่ล้างได้จริง (0 หรือ 1)
function cleanseOneStep(p) {
  if (!p || !p.statuses) return 0;
  for (const k of BASIC_DEBUFF_CLEAR.concat(SOFT_DEBUFF_STEP)) {
    if (!((p.statuses[k] || 0) > 0)) continue;
    p.statuses[k]--;
    if (p.statuses[k] <= 0) {
      delete p.statuses[k];
      if (p.statusAmt) delete p.statusAmt[k];
    }
    return 1;
  }
  return 0;
}

// "ไร้ทางเยียวยา" (สถานะ Universal): ฟื้นเลือดจริงไม่ได้
function noHealActive(p) {
  return !!p && ((p.statuses && p.statuses.nohealing) || 0) > 0;
}

// "ผกผัน" (สถานะ Universal patch 2.2.1): กลับด้านบัฟ/การฟื้นฟูทั้งหมด (ฟื้นเลือด/เกราะ -> เสียแทน, เพิ่มพลังโจมตี -> ลดแทน)
function invertActive(p) {
  return !!p && ((p.statuses && p.statuses.invert) || 0) > 0;
}

// "ลุกไหม้" (hburn, สถานะ Universal): ทำดาเมจ 1 หน่วยทุกต้นเทิร์น (ลดเกราะก่อน) แล้วลดจำนวนลง 1 — ตัวละครไหนก็ติด/ให้ติดได้
//  ⚠️ ฟังก์ชันนี้ต่างจากตัวอื่นในไฟล์นี้ตรงที่ต้องใช้ engine (ไม่ pure) เพราะต้องเรียก dealMixed/healHp/log ฯลฯ
//  ถ้าตัวละครเจ้าของสถานะ implement hburnImmune(p)/hburnHeals(p)/hburnLabel(p) ในไฟล์ตัวเอง
//  จะกันหรือฮีลแทนรับดาเมจได้ตามเงื่อนไขของตัวเอง — ค่าเริ่มต้นถ้าไม่ implement คือรับดาเมจตรงๆ
//  ตัวละครใหม่ในอนาคตที่อยากให้ลุกไหม้ทำงานพิเศษ แค่เพิ่ม 2 เมธอดนี้ในไฟล์ตัวเอง ไม่ต้องแก้ไฟล์นี้เลย
function tickBurn(engine, p) {
  if (!p || !p.alive || !(((p.statuses && p.statuses.hburn) || 0) > 0)) return;
  const hooks = engine.CHAR_HOOKS && engine.CHAR_HOOKS[p.characterId];
  const immune = !!(hooks && hooks.hburnImmune && hooks.hburnImmune(p));
  const heals = !!(hooks && hooks.hburnHeals && hooks.hburnHeals(p));
  const label = (hooks && hooks.hburnLabel && hooks.hburnLabel(p)) || "ลุกไหม้";
  if (immune) {
    engine.log(`🔥 ${p.name} ${label} — ไม่รับความเสียหาย (เหลืออีก ${p.statuses.hburn - 1} หน่วย)`);
  } else if (heals) {
    const heal = engine.healHp(p, 1);
    engine.log(`❤️‍🔥 ${p.name} ${label} — ลุกไหม้กลายเป็นการรักษา ฟื้นพลังชีวิต +${heal} (เหลืออีก ${p.statuses.hburn - 1} หน่วย)`);
  } else {
    // _statusDamage: บอกฮุคของตัวละครว่าก้อนนี้เป็น "ดาเมจจากสถานะ/ดีบัฟ" ไม่ใช่ดาเมจจากสกิลหรือการโจมตี
    const dmg = 1 + dotFieldBonus(engine); // การเดินทาง (ป่าไม้ต้องสาป กลางคืน): 50% แรงขึ้น +1
    p._statusDamage = true;
    p._dotKind = "burn"; // ประเภท Zombie (server/element.js typeAdjust): ลุกไหม้ ×2
    engine.dealMixed(p, dmg); // ลุกไหม้: ลดเกราะก่อน ถ้าไม่มีเกราะจึงเข้าเลือดจริง
    p._statusDamage = false;
    p._dotKind = null;
    engine.log(`🔥 ${p.name} ลุกไหม้ — เสียหาย -${dmg}${dmg > 1 ? " (ป่าไม้ต้องสาป)" : ""} (ลดเกราะก่อน) (เหลืออีก ${p.statuses.hburn - 1} หน่วย)`);
   
    if (p.alive && p.hp <= 0) {
      engine.instantDeath(p);
      if (!p.alive) engine.log(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`);
    }
  }
  p.statuses.hburn = Math.max(0, p.statuses.hburn - 1);
  if (p.statuses.hburn <= 0) delete p.statuses.hburn;
}
// ใส่ "ลุกไหม้" n หน่วย — คืนจำนวนที่ติดเพิ่มจริง, 0 = โดนต้านสถานะกันไว้
//  ไม่มีเพดาน (ผู้ใช้สั่งปลดทั้งเกม 2026-11-24 — เดิมสูงสุด 6)
const HBURN_MAX = Infinity;
function applyBurn(p, n) {
  if (!p || !(n > 0)) return 0;
  if (resistActive(p)) return 0;
  const before = (p.statuses.hburn || 0);
  p.statuses.hburn = Math.min(HBURN_MAX, before + n);
  p.statusAt = p.statusAt || {};
  p.statusAt.hburn = ++buffSeq; // ตราเวลาให้ "ล้างดีบัฟที่โดนล่าสุด" (cleanseLatestDebuff)
  debuffLanded(p, "hburn");
  return p.statuses.hburn - before;
}

// ---------- "เลือดไหล" (hbleed, สถานะ Universal patch 2.5) ----------
//  กลไกหลักเหมือน "ลุกไหม้" ทุกอย่าง: ทำดาเมจ 1 หน่วยทุกต้นเทิร์น (ลดเกราะก่อน) แล้วลดจำนวนลง 1
//  สะสมได้สูงสุด HBLEED_MAX · ต้านได้ด้วย "ต้านสถานะผิดปกติ" (อยู่ใน BASIC_DEBUFF_CLEAR) · ตัวละครไหนก็ติด/ให้ติดได้
//  ต่างจากลุกไหม้ตรงผลข้างเคียง: ระหว่างที่ยังเลือดไหลอยู่ "การฟื้นพลังชีวิตเหลือครึ่งเดียว"
//  (ยกเว้นการฟื้นทีละ 1 หน่วย ซึ่งไม่ถูกลด — ไม่งั้นการฟื้นรายเทิร์นของหลายตัวละครจะกลายเป็น 0 ไปเลย)
//  ฮุคเฉพาะตัวละครแบบเดียวกับลุกไหม้: hbleedImmune(p) / hbleedHeals(p) / hbleedLabel(p) / hbleedHarmless(p)
//   — hbleedHarmless คุมเฉพาะ "ผลข้างเคียงลดการฟื้นเลือด" แยกจาก hbleedHeals ที่คุมจังหวะติก
const HBLEED_MAX = 6;

function bleedActive(p) {
  return !!p && ((p.statuses && p.statuses.hbleed) || 0) > 0;
}

// ใส่ "เลือดไหล" n หน่วย (เพดาน HBLEED_MAX) — คืนจำนวนที่ติดเพิ่มจริง, 0 = โดนต้านสถานะกันไว้/เต็มเพดานแล้ว
function applyBleed(p, n) {
  if (!p || !(n > 0)) return 0;
  if (resistActive(p)) return 0;
  const before = (p.statuses.hbleed || 0);
  p.statuses.hbleed = Math.min(HBLEED_MAX, before + n);
  p.statusAt = p.statusAt || {};
  p.statusAt.hbleed = ++buffSeq; // ตราเวลาให้ "ล้างดีบัฟที่โดนล่าสุด" (cleanseLatestDebuff)
  if (p.statuses.hbleed > before) debuffLanded(p, "hbleed");
  return p.statuses.hbleed - before;
}

// จำนวนที่ฟื้นพลังชีวิตได้จริงหลังโดน "เลือดไหล" หักครึ่ง — ผู้เรียกคือ healHp() ใน server/combat.js
//  amount <= 1 ไม่ลด · ปัดลง แต่ไม่ต่ำกว่า 1 (ฟื้น 2-3 -> 1)
function bleedHealPenalty(engine, p, amount) {
  if (!bleedActive(p) || amount <= 1) return amount;
  const hooks = engine && engine.CHAR_HOOKS && engine.CHAR_HOOKS[p.characterId];
  if (hooks && hooks.hbleedHarmless && hooks.hbleedHarmless(p)) return amount;
  return Math.max(1, Math.floor(amount / 2));
}

// ติกต้นเทิร์นของ "เลือดไหล" — โครงเดียวกับ tickBurn ทุกประการ (ดูคอมเมนต์ด้านบนของ tickBurn)
function tickBleed(engine, p) {
  if (!p || !p.alive || !bleedActive(p)) return;
  const hooks = engine.CHAR_HOOKS && engine.CHAR_HOOKS[p.characterId];
  const immune = !!(hooks && hooks.hbleedImmune && hooks.hbleedImmune(p));
  const heals = !!(hooks && hooks.hbleedHeals && hooks.hbleedHeals(p));
  const label = (hooks && hooks.hbleedLabel && hooks.hbleedLabel(p)) || "เลือดไหล";
  if (immune) {
    engine.log(`🩸 ${p.name} ${label} — ไม่รับความเสียหาย (เหลืออีก ${p.statuses.hbleed - 1} หน่วย)`);
  } else if (heals) {
    const heal = engine.healHp(p, 1);
    engine.log(`❤️‍🩹 ${p.name} ${label} — เลือดไหลกลายเป็นการฟื้นฟู ฟื้นพลังชีวิต +${heal} (เหลืออีก ${p.statuses.hbleed - 1} หน่วย)`);
  } else {
    const dmg = 1 + dotFieldBonus(engine); // การเดินทาง (ป่าไม้ต้องสาป กลางคืน): 50% แรงขึ้น +1
    p._statusDamage = true;   // ดาเมจจากสถานะ ไม่ใช่จากสกิล/การโจมตี (ดูคอมเมนต์ใน tickBurn)
    engine.dealMixed(p, dmg); // เลือดไหล: ลดเกราะก่อน ถ้าไม่มีเกราะจึงเข้าเลือดจริง
    p._statusDamage = false;
    engine.log(`🩸 ${p.name} เลือดไหล — เสียหาย -${dmg}${dmg > 1 ? " (ป่าไม้ต้องสาป)" : ""} (ลดเกราะก่อน) (เหลืออีก ${p.statuses.hbleed - 1} หน่วย)`);
   
    if (p.alive && p.hp <= 0) {
      engine.instantDeath(p);
      if (!p.alive) engine.log(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`);
    }
  }
  p.statuses.hbleed = Math.max(0, p.statuses.hbleed - 1);
  if (p.statuses.hbleed <= 0) delete p.statuses.hbleed;
}

// "แม่นยำ" (accurate, บัฟ Universal): การโจมตี/ดาเมจของผู้ติดบัฟนี้เจาะการหลบหลีกทุกแบบ
//  (สถานะหลบหลีก · ด่านหลบของตัวละคร/สนาม) — โล่กันครั้งไม่ใช่การหลบ จึงยังกันได้
//  + แหล่งนอกสถานะ (ออร่า — ฮุค auraAccurate(p) ของตัวละคร · characters/index.js ลงทะเบียนผ่าน addAccurateSource · ยูนะ: ร้อนแรงดังไฟ)
const accurateSources = [];
function addAccurateSource(fn) { if (typeof fn === "function") accurateSources.push(fn); }
function accurateActive(p) {
  if (!p) return false;
  if (((p.statuses && p.statuses.accurate) || 0) > 0) return true;
  return accurateSources.some((fn) => { try { return !!fn(p); } catch { return false; } });
}

// "เหน็บชา" (numb, สถานะ Universal): กดสกิลแล้วมีโอกาส NUMB_FAIL_CHANCE ที่สกิลไม่ทำงาน
//  แต้มสกิลยังถูกหักตามเดิม — จุดโรลจริงอยู่ใน useSkill() ของ server/skills.js ถัดจากจุดหักแต้ม
//  ดีบัฟพื้นฐานธรรมดา: ลดเทิร์นตามลูปกลาง · ต้าน/ล้างได้ (อยู่ใน BASIC_DEBUFF_CLEAR)
const NUMB_FAIL_CHANCE = 0.30;
function numbFizzles(p) {
  return !!p && ((p.statuses && p.statuses.numb) || 0) > 0 && Math.random() < NUMB_FAIL_CHANCE;
}

// "เนตรมณะ" (netramana, สถานะ Universal patch 2.2.7):
//  ผู้ที่ติดบัฟนี้ โจมตีปกติแล้วมีโอกาสสังหารเป้าหมายทันที 20% — ตัวละครไหนก็ติด/ให้ติดได้
//  จุดโรลจริงอยู่ใน strike() ของ server/phases/attack.js (ต้องใช้ cutscene/lastAttack/เฟสโจมตี จึงเป็น pure predicate ที่นี่)
const NETRAMANA_KILL_CHANCE = 0.20;
function netramanaActive(p) {
  return !!p && ((p.statuses && p.statuses.netramana) || 0) > 0;
}

// ---------- "หลบหลีก" (evade, สถานะ Universal) ----------
//  ระหว่างที่ติดอยู่ ทุกการโจมตีที่หลบหลีกมีผล (ตีปกติ/ตีสวน/สกิลที่ตีด้วยพลังโจมตี) ทอยหลบตาม % ทุกครั้ง
//  ไม่มีอะไรถูกใช้หมดเมื่อถูกเลือกเป็นเป้า · "แม่นยำ" ของผู้ตียังเจาะได้ (จุดทอยอยู่ที่ server/phases/attack.js)
//  p.statuses.evade = เทิร์นที่เหลือ (= 1) · p.statusAmt.evade = % หลบ
const EVADE_TURNS = 1;

// ให้/รีเฟรช "หลบหลีก" — ไม่ซ้อน: ติดอยู่แล้วได้ซ้ำ = กลับเป็น EVADE_TURNS เทิร์น
//  pct ไม่ระบุ = 100% · ได้ % สูงกว่าเดิมใช้ค่าสูงกว่า ต่ำกว่าคงค่าเดิมไว้ · คืน % ที่มีผลหลังให้
function applyEvade(p, pct) {
  if (!p || !p.statuses) return 0;
  const want = Math.min(100, Math.max(1, Math.round(Number(pct)) || 100));
  const cur = (p.statuses.evade || 0) > 0 ? (statusAmtOf(p, "evade") || 100) : 0;
  p.statusAt = p.statusAt || {};
  p.statusAt.evade = ++buffSeq; // stripLatestBuff ต้องรู้ว่าเพิ่งได้บัฟนี้มาล่าสุด
  p.statuses.evade = EVADE_TURNS;
  p.statusAmt = p.statusAmt || {};
  p.statusAmt.evade = Math.max(cur, want);
  return p.statusAmt.evade;
}

// สถานะที่ "ไม่ลดเทิร์นเอง" — ลูปลดเทิร์นของ endTurn() (server/phases/endTurn.js) ข้ามคีย์ในชุดนี้
//  ต้องตรงกับ client/src/data/permanentStatus.js (tests/permanentStatus.test.js เทียบให้)
const NO_TICK_STATUS = new Set(["hburn", "hbleed", "fortune", "freecast", "empower", "spRegen", "mend", "rolandIce", "frostbite", "rolandUrging", "rolandScars", "rolandKiss", "rolandLies", "dinoVirus", "kenzoCorrode", "twilight", "obsHate"]); // frostbite = น้ำแข็งกัด (server/element.js tickFrost)

module.exports = {
  SPELLBURDEN_MAX,
  NO_TICK_STATUS,
  applySpRegen,
  tickSpRegen,
  statusAmtOf,
  applyBuff,
  BUFF_KEYS,
  accurateActive, addAccurateSource,
  onDebuffLanded,
  stripLatestBuff,
  applyDebuff,
  setTurnsNoRefresh,
  applySpellburden,
  resistActive,
  BASIC_DEBUFF_CLEAR,
  clearAllDebuffs,
  SOFT_DEBUFF_STEP,
  cleanseDebuffs,
  cleanseOneStep,
  cleanseLatestDebuff,
  applyPoison,
  poisonAtkPenalty, poisonInverts,
  tickPoison,
  SHOCK_STUN_CHANCE,
  SHOCK_STUN_TURNS,
  applyShock,
  tickShock,
  applyCurse,
  tickCurseOnSkill,
  MEND_MAX_TURNS,
  applyMend,
  tickMend,
  blindActive,
  noHealActive,
  invertActive,
  tickBurn,
  HBURN_MAX,
  applyBurn,
  HBLEED_MAX,
  bleedActive,
  applyBleed,
  bleedHealPenalty,
  tickBleed,
  NETRAMANA_KILL_CHANCE,
  netramanaActive,
  NUMB_FAIL_CHANCE,
  numbFizzles,
  EVADE_TURNS,
  applyEvade,
};
