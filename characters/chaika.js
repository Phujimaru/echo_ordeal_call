// ============================================================
//  ไจกะ ทราบัน — มนุษย์ · กลาง · id "chaika" · สเปกผู้ใช้ 2026-12-03 + บัฟ 2026-12-04 (GRID_PLAN §7.48 · GAME_SYSTEM §70)
//
//  ค่าพื้นฐาน: เลือด 10 · เกราะ 5 · เดิน 3 · ตีปกติ (ยิง) เลือก 1 คน ระยะ 1–4 · ไม่มีธาตุ (กายภาพ) · กระสุนเวทย์ = เวท
//  สกิลพื้นฐาน ประจำตำแหน่งกันโดะ (0): สลับเปิด/ปิด · เปิด = เดินไม่ได้ · ระยะยิง 8 (บัฟ 2026-12-04 เดิม 7) · แต้มสกิลฟื้น +1/เทิร์น (โหมดเทพ +2 แทน)
//   · ยิงธรรมดา (ไม่มีกระสุน) = เป้าเดี่ยว ระยะ 8 + ฟื้นเลือด 1 (นอกตั้งปืนก็ฟื้น — 2026-12-04) · กระสุนแนว = เส้นยาว 8 เล็งได้รอบทิศ 360° ผ่านเป้า (กว้าง 3 = 8×3 หมุนตามมุม — ผู้ใช้ 2026-12-04)
//   · ปิด = เดินต่อได้ (ระยะที่เหลือ ถ้าตานี้ยังไม่ได้ใช้สกิลอื่น) + คูลดาวน์ 1 เทิร์น · ไม่กินโควตาสกิล
//  โหมดอาวุธสังหารเทพ (ปุ่ม HUD ระหว่างตั้งปืน · บัฟ 2026-12-04 — แทนปุ่มจ่ายด้วยเลือด): เปิด 3 แต้ม (จ่ายด้วยเกราะ/เลือดได้) · ปิด 0
//   · ปิด/ลุกจากตั้งปืน = คูลดาวน์ 3 เทิร์น · ระยะยิง = สุดแผนที่ (ยิงธรรมดา/กระสุนทุกแบบ) · บรรจุ Annihilator / Meraviglios ได้
//  สกิลรอง ร่ายเวทย์ (3): เลือกกระสุนจากลังเพลิง (หรือนัดสำรอง = 0 แต้ม) → ตีปกติครั้งถัดไป = ยิงกระสุนนั้น
//   · ยังไม่ยิง = ถอดไปเป็นนัดสำรองได้ (ปุ่ม HUD · ช่องสำรอง 1 นัด) · ระหว่างบรรจุอยู่ร่ายซ้ำไม่ได้
//  ท่าไม้ตาย ลังเพลิง (0): สร้างกระสุนที่ไม่มีในลัง 1 นัด = เสีย 1 ลงเกราะก่อน (บัฟ 2026-12-04 · ห้ามจนตาย)
//   · กระสุนเทพ (Annihilator/Meraviglios) สร้างไม่เสียอะไร แต่ยิงแล้วเสีย 3/5 ลงเกราะก่อน — ตายได้ (ตาย = คลิป death)
//   · เริ่มเกมลังเต็ม 14 แบบ (ไม่รวมกระสุนเทพ) · แบบละ 1 นัด · ไม่กินโควตาสกิล ไม่ล็อกการเดิน
//  ติดตัว 1 เจ้าหญิงแห่งจักรวรรดิที่ล่มสลาย: แต้มไม่พอ = จ่ายส่วนต่างด้วยเกราะ→เลือด 1:1 (ห้ามจนตาย)
//   · การ์ดราชินี: ร่ายเวทย์ฟรี และกระสุนไม่หายจากลัง
//  ติดตัว 2 กระสุนเวทย์ (ดาเมจ = ค่าของกระสุน + บัฟพลังโจมตี · ยิงแทนตีปกติ) — ตาราง BULLETS / DESC ด้านล่าง
//   · ยิงจากปุ่ม HUD (เลือกจุด/ตัวเอง): Blinder · Locator · Silencer · Concealer = ไม่จบตา เดินได้เต็มระยะใหม่ + ยิงต่อได้ + ใช้สกิลได้อีกครั้ง (คืนโควตา) ·
//     Tornado · Buster = จบตา (Buster ทิ้งการ์ด)
//  คลิปผู้ใช้: start = ตอนบรรจุครั้งแรกของเกม · shoot = ก่อนฉากยิง · hit = หลังกระสุนโดนเป้า · ตั้งปืน/เปลี่ยนโหมด = ครั้งแรกของเกม
//   · death = ตายจากดาเมจย้อนของกระสุนเทพ (เล่นก่อนหมากระเบิด/เสียงตาย — actorOutro) · การกระทำที่มีคลิปไม่มีเสียงเอฟเฟกต์ (กฎผู้ใช้ 2026-11-03)
//
//  Claude ตัดสินเอง (บอกผู้ใช้แล้ว): ตั้งปืน/ลังเพลิง/ถอดกระสุน/โหมดเทพ ไม่กินโควตา · คูลดาวน์ตั้งปืน = ปลดเทิร์น N ตั้งใหม่ได้เทิร์น N+2 ·
//   ร่ายเวทย์ระหว่างบรรจุไม่ได้ · นัดสำรองมีช่องเดียว · Slugger ทิศผลัก = แกนหลักจากไจกะไปเป้า · ชนตอนท้ายเสียเพิ่มขั้นต่ำ 1 ·
//   Blinder หลบได้รายคน · ลบสกิลติดตัว = ไม่จ่ายด้วยเลือด และกระสุนเหลือแค่ดาเมจ/ธาตุ (ผลพิเศษไม่ทำงาน) ·
//   บัฟ 2026-12-04: Burner นอกตั้งปืน = แนว 8×3 4 ทิศ · Tense Air ระยะถอยตอนตั้งปืน = ระยะยิง − ระยะถึงเป้า (≤ 8 · อย่างน้อย 1 · โหมดเทพ = สุดทาง) · Slugger โหมดเทพ = ผลักสุดทาง ·
//   Breaker น้ำแข็งตามแนวยิง (ช่องว่าง) · Buster กองเพลิง 3 เทิร์น (ระบบพื้นไฟกลาง ทีมไจกะไม่โดน) · Silencer หน่วงทุกความเสียหาย (รวมธาตุ) ไปลงต้นเทิร์นหน้า ·
//   Concealer = ล่องหน (invis) 2 เทิร์น + เยียวยา 1×2 · Slugger ใส่เพื่อน = ผลักไม่มีคลิป/ดาเมจ · ปิดโหมดเทพตอนบรรจุกระสุนเทพ = กระสุนกลับลัง
// ============================================================
const lazyRequire = require("../server/lazyRequire")(require);
const PassiveSeal = require("../server/passiveSeal");

const ID = "chaika";
const DIR = "/characters/chaika";

const RANGE = 4, STANCE_RANGE = 8, GOD_RANGE = 99, WIDE = 3;
const CRAFT_COST = 1;
const SECONDARY_COST = 3; // ราคาร่ายเวทย์ใน characters.js
const GOD_COST = 3, GOD_CD = 3, STANCE_CD = 1;
const BLIND_TURNS = 2, CONCEAL_TURNS = 2, CONCEAL_MEND = 2, DELAY_TURNS = 1;
const BLEED = 2, SHOCK_TURNS = 1, POISON_TURNS = 2, HEAL_PER = 2, HEAL_MAX = 4;
const BURNER_BURN = 4, BUSTER_BURN = 1, BUSTER_FLAME = 3;
const SLUG_MAX = 4, TENSE_BACK = 4, STANCE_HEAL = 1;
// บัฟ PVE (Eos — server/pveMode.js pveActive · ผู้ใช้สั่ง 2026-12-04 เทียบ Ice Spike): ดาเมจพื้นฐานต่อนัด (บัฟพลังโจมตียังบวกเพิ่ม)
//  ยิงธรรมดา/Slugger/Tense Air = plain · กระสุนไม่มีดาเมจไม่เปลี่ยน · ดาเมจย้อนกระสุนเทพ (3/5) ไม่เปลี่ยน · PVP ไม่เปลี่ยน
const PVE_DMG = { plain: 3, ripper: 10, boiler: 8, commander: 8, intruder: 6, buster: 8, annihilator: 20, meraviglios: 30 };
const PVE_SLUG_MAX = 8;
const pveOn = () => lazyRequire("../server/pveMode").pveActive();
// ดาเมจพื้นฐานของนัด k (null = ยิงธรรมดา)
function shotDmg(k) {
  const b = k ? BULLETS[k] : null;
  if (pveOn()) return k && PVE_DMG[k] != null ? PVE_DMG[k] : PVE_DMG.plain;
  return b && b.dmg != null ? b.dmg : 1;
}
const STANCE_REGEN = 1, GOD_REGEN = 2; // แต้มสกิลฟื้นเพิ่มต่อเทิร์นตอนตั้งปืน / โหมดอาวุธสังหารเทพ (ผู้ใช้ 2026-12-04 · ไม่ซ้อนกัน)
const LOCATOR_CLEANSE = 2;
const BLAST_BEAT = 1.4;
const BLIND_BEAT = 1.1;   // กระสุนจากปุ่ม HUD: กระสุนโค้ง/พุ่งถึงจุด → ตัดเข้าคลิป hit / ผลลง
const HIT_CUT_SEC = 1.4;  // ฉากยิงก่อนตัดเข้าคลิป hit (หลังกระสุนระเบิดที่เป้า)
const SHOT_FX_SEC = 2.2;
const BEAM_FX_SEC = 3.0;  // คลื่นลำแสงกระสุนเทพ
const AFTER_CLIP_FX_SEC = 1.6; // หลังคลิป hit: พักให้เอฟเฟกต์ปฏิกิริยา/ตกรอบเล่นก่อนไปตาถัดไป
const AFTER_CLIP_GAP = 0.2;     // รอให้ client ปิดคลิปก่อนส่งเอฟเฟกต์/เสียง
const SLUG_FX_SEC = 1.4;
const DEATH_GAP = 0.5, DEATH_HOLD = 2.4; // หลังคลิป death: รอคลิปปิด → ตาย (หมากระเบิด + เสียงตาย ~3.2 วิ) แล้วค่อยไปตาถัดไป        // ผลัก Slugger / ถอย Tense Air (ไถล + ชน)

const IMG = {
  base: `${DIR}/chaika.jpg`, cover: `${DIR}/chaika_model.webp`,
  basic: `${DIR}/skill1.jpg`, secondary: `${DIR}/skill2.webp`, secondaryGod: `${DIR}/skill2_god.jpg`, ultimate: `${DIR}/chaika_model.webp`,
};
// กระสุน · dmg null = ดาเมจตีปกติ · zero = ไม่มีดาเมจ (ธาตุ/ผลยังลง) · width = แนวกว้าง · hud = ยิงจากปุ่ม (tile/self) + r รัศมี ·
//  free = ยิงแล้วไม่จบตา · card = ปุ่ม HUD ที่ทิ้งการ์ด · two = [ธาตุแรก, ธาตุหลัง] · god = เฉพาะโหมดเทพ + self = ดาเมจย้อน · clip = วินาที (ปัดขึ้น)
const BULLETS = {
  ripper: { name: "The Ripper", icon: "🌑", el: "dark", dmg: 3, clip: { start: 7, shoot: 7, hit: 5 } },
  blinder: { name: "The Blinder", icon: "✨", el: "light", dmg: 0, hud: "tile", r: 4, free: true, clip: { shoot: 6, hit: 4 } },
  locator: { name: "The Locator", icon: "🎯", el: null, dmg: 0, hud: "self", free: true, clip: { start: 4, shoot: 9 } },
  boiler: { name: "The Boiler", icon: "♨️", el: "fire", dmg: 2, two: ["fire", "water"], clip: { start: 6, shoot: 8, hit: 4 } },
  slugger: { name: "The Slugger", icon: "🪨", el: "rock", dmg: null, ally: true, clip: { shoot: 8 } },
  commander: { name: "The Commander", icon: "🌪️", el: "wind", dmg: 3, width: WIDE, clip: { shoot: 10 } },
  intruder: { name: "The Intruder", icon: "☠️", el: "poison", dmg: 2, clip: { shoot: 9, hit: 4 } },
  breaker: { name: "The Breaker", icon: "🧊", el: "ice", dmg: 0, zero: true, clip: { shoot: 7 } },
  silencer: { name: "The Silencer", icon: "🔇", el: null, dmg: 0, hud: "tile", r: 4, free: true, clip: { shoot: 7 } },
  burner: { name: "The Burner", icon: "🔥", el: "fire", dmg: 0, zero: true, width: WIDE, len: 8, clip: { shoot: 7 } },
  tornado: { name: "The Tornado", icon: "🌀", el: "wind", dmg: 0, hud: "tile", r: 5, clip: { shoot: 5 } },
  tenseair: { name: "The Tense Air", icon: "💨", el: "wind", dmg: null, single: true, clip: { shoot: 6 } },
  buster: { name: "The Buster", icon: "💥", el: "fire", dmg: 2, hud: "tile", r: 3, card: true, clip: { shoot: 6 } },
  concealer: { name: "The Concealer", icon: "👻", el: null, dmg: 0, hud: "tile", r: 4, free: true, clip: { shoot: 8 } },
  annihilator: { name: "The Annihilator", icon: "⚡", el: "fire", dmg: 3, two: ["bolt", "fire"], god: true, width: WIDE, self: 3, clip: { start: 12, shoot: 11, hit: 3 } },
  meraviglios: { name: "The Meraviglios", icon: "🌗", el: "dark", dmg: 5, two: ["light", "dark"], god: true, width: WIDE, self: 5, clip: { start: 4, shoot: 11, hit: 5 } },
};
const KEYS = Object.keys(BULLETS);
const DESC = {
  ripper: "ดาเมจ 3 · เลือดไหล 2",
  blinder: "เลือกจุดในระยะยิง · ข้าวหลามตัดรัศมี 4 · ศัตรูในวงมองไม่เห็นไจกะและทีม 2 เทิร์น · ไม่จบตา",
  locator: "ยิงขึ้นฟ้า · ศัตรูที่ซ่อนเผยตัวจนจบเทิร์น · ล้างดีบัฟตัวเอง 2 · เลือด/เกราะกลับเป็นค่าต้นเทิร์น · ไม่จบตา",
  boiler: "ดาเมจ 2 · ไฟแล้วน้ำ",
  slugger: "ผลักไปสุดระยะยิง (โหมดเทพ = สุดทาง) · ชนก่อนถึง = เสียเพิ่มตามระยะไถล (สูงสุด 4) · ยิงเพื่อน = ผลักไม่มีดาเมจ",
  commander: "ดาเมจ 3 · กรอบกว้าง 3 ยาวตามระยะยิง · พัดพาธาตุ",
  intruder: "ดาเมจ 2 · ช็อต 1 · พิษร้าย 2 · ฟื้นเลือด 2 ต่อคนที่โดน (สูงสุด 4)",
  breaker: "ไม่มีดาเมจ · ทลายเกราะทั้งหมด · ธาตุน้ำแข็ง · พื้นตามแนวยิงเป็นน้ำแข็ง",
  silencer: "เลือกจุดในระยะยิง · ข้าวหลามตัดรัศมี 4 · ทุกคนในวงและไจกะ: ความเสียหายที่ได้รับเทิร์นนี้ไปลงต้นเทิร์นหน้า · ไม่จบตา",
  burner: "ไม่มีดาเมจ · แนว 8×3 · ธาตุไฟ · ลุกไหม้ 4",
  tornado: "เลือกจุดในระยะยิง · ศัตรูในรัศมี 5 ถูกดูดเข้าหาจุดกลาง · ธาตุลม",
  tenseair: "โดนเป้าเดียว · ผลักเป้าไปสุดระยะยิง · ไจกะถอยออกจากเป้า 4 ช่อง (ตั้งปืน = ระยะยิง − ระยะถึงเป้า · โหมดเทพ = สุดทาง)",
  buster: "เลือกจุดในระยะยิง · ข้าวหลามตัดรัศมี 3 · ดาเมจ 2 · ลุกไหม้ 1 · พื้นเป็นกองเพลิง 3 เทิร์น",
  concealer: "เลือกจุดในระยะยิง · ข้าวหลามตัดรัศมี 4 · ไจกะและเพื่อนในวงล่องหน 2 เทิร์น + เยียวยา 2 · ไม่จบตา",
  annihilator: "โหมดอาวุธสังหารเทพ · คลื่นแนวกว้าง 3 สุดแผนที่ · สายฟ้าแล้วไฟ · ดาเมจ 3 · ยิงแล้วไจกะเสีย 3",
  meraviglios: "โหมดอาวุธสังหารเทพ · คลื่นแนวกว้าง 3 สุดแผนที่ · แสงแล้วมืด · ดาเมจ 5 · ยิงแล้วไจกะเสีย 5",
};
const CUT = { stance: "chaikaStance", god: "chaika_godmode", death: "chaika_death" };
const VIDEO = { stance: `${DIR}/stance.mp4`, god: `${DIR}/godmode.mp4`, death: `${DIR}/death.mp4` };
const EXTRA_CLIP_SEC = { stance: 5, god: 18, death: 10 };
for (const k of KEYS) for (const part of Object.keys(BULLETS[k].clip)) {
  CUT[`${k}_${part}`] = `chaika_${k}_${part}`;
  VIDEO[`${k}_${part}`] = `${DIR}/${k}_${part}.mp4`;
}
// เสียงปะทะของกระสุนแต่ละแบบ (ไฟล์เสียงธาตุกลาง effect_sound/element) — ตีปกติใช้ผ่าน attackSound · ปุ่ม HUD ใช้ใน client chaikaFx.js (HUD_SFX)
const SHOT_SFX = {
  ripper: "elem_hole_blast", boiler: "elem_vapor", slugger: "elem_blast", commander: "elem_bomb_wind", intruder: "elem_erode",
  breaker: "elem_bomb_ice", burner: "elem_bomb_fire", tenseair: "elem_swirl", annihilator: "elem_bomb_bolt", meraviglios: "elem_glare",
};
const STYLE = {
  ripper: "chaikaRipper", boiler: "chaikaBoiler", slugger: "chaikaSlugger", commander: "chaikaCommander", intruder: "chaikaIntruder",
  breaker: "chaikaBreaker", burner: "chaikaBurner", tenseair: "chaikaTenseAir", annihilator: "chaikaAnnihilator", meraviglios: "chaikaMeraviglios",
};

const lazy = {};
const Board = () => lazy.board || (lazy.board = lazyRequire("../server/board"));
const Element = () => lazy.el || (lazy.el = lazyRequire("../server/element"));
const Deck = () => lazy.deck || (lazy.deck = lazyRequire("../server/deck"));
const match = () => lazy.match || (lazy.match = lazyRequire("../server/match"));

const isChaika = (p) => !!p && p.characterId === ID && (!p.summon || p.summon.full);
const passiveOn = (p) => isChaika(p) && PassiveSeal.on(p);
const roundOf = (engine) => engine.roundNumber || 0;
// "N เทิร์น" ของสถานะที่ใส่ให้คนอื่น = นับแบบเกม: เป้าเดินไปแล้ว/กำลังเดินในเทิร์นนี้ = อยู่ถึงจบเทิร์นหน้า (แบบ Ophy · GRID_PLAN §7.4)
const turnsFor = (engine, t, n) => n + (engine.hasActed(t.id) || engine.actorId === t.id ? 1 : 0);
function fresh() {
  return {
    stance: null, stanceReady: 0, god: null, godReady: 0, loaded: null, reserve: null,
    crate: Object.fromEntries(KEYS.map((k) => [k, !BULLETS[k].god])),
    flareRound: null, roundHp: null, roundArmor: null,
    hits: [], twoPre: false, firing: null, aim: null, recoilPending: null, deathPending: false,
  };
}
function st(p) { if (!p.chaika) p.chaika = fresh(); return p.chaika; }
const loadedKey = (p) => (isChaika(p) && p.chaika && p.chaika.loaded ? p.chaika.loaded.k : null);
const stanceOn = (p) => isChaika(p) && !!(p.chaika && p.chaika.stance);
const godOn = (p) => stanceOn(p) && !!p.chaika.god;
const shotRange = (p) => (godOn(p) ? GOD_RANGE : stanceOn(p) ? STANCE_RANGE : RANGE);
const dist = (a, b) => Math.abs(Board().wdx(a.x, b.x)) + Math.abs(b.y - a.y);

// แนวยิงของตีปกติ (action.strikeRay → Board.rayToward) · null = เป้าเดี่ยวตามระยะแมนฮัตตัน
function rayOf(p) {
  if (!isChaika(p)) return null;
  const k = loadedKey(p);
  if (!k) return null; // ยิงธรรมดา = เป้าเดี่ยวเสมอ (ตั้งปืนก็เป้าเดี่ยว ระยะ 8)
  const b = BULLETS[k];
  if (b.hud) return null;
  if (stanceOn(p)) return { len: godOn(p) ? GOD_RANGE : Math.max(STANCE_RANGE, b.len || 0), width: b.width || 1, diag: true };
  if (b.width) return { len: Math.max(RANGE, b.len || 0), width: b.width, diag: false };
  return null;
}

// คลิปเล่นครั้งเดียวต่อเกม (ผู้ใช้สั่ง 2026-12-03/04: ตั้งปืน + start ของกระสุน + เปลี่ยนโหมดปืน) — จดใน p.cutsceneShown ของระบบกลาง
//  (combat.resetCombat ล้างทุกต้นเกม = เกมใหม่เล่นอีก · respawnReset คงไว้ = ตายแล้วฟื้นไม่เล่นซ้ำ)
function onceClip(engine, p, key) {
  p.cutsceneShown = p.cutsceneShown || {};
  if (p.cutsceneShown[CUT[key]]) return false;
  p.cutsceneShown[CUT[key]] = true;
  engine.queueCutscene(p, CUT[key]);
  return true;
}

// ---------- จ่ายด้วยเลือด (ติดตัว 1) ----------
const bloodRoom = (p) => Math.max(0, (p.armor || 0) + (p.hp || 0) + (p.tempHp || 0) - 1); // ห้ามจ่ายจนตาย
function bloodNeed(p, cost) {
  if (!passiveOn(p) || !(cost > 0)) return 0;
  const want = Math.max(0, cost - (p.skillPoints || 0));
  return want > 0 && bloodRoom(p) >= want ? want : 0;
}
const canPay = (p, cost) => (p.skillPoints || 0) >= cost || bloodNeed(p, cost) > 0;
function payBloodN(engine, p, n) {
  for (let i = 0; i < n && p.alive; i++) {
    if ((p.armor || 0) > 0) engine.loseArmor(p); else engine.loseHp(p);
  }
  if (n > 0) engine.log(`🩸 ${p.name} จ่ายด้วยเลือด ${n}`);
}
const canCraft = (p, k) => !!BULLETS[k] && (BULLETS[k].god || (p.armor || 0) + (p.hp || 0) > CRAFT_COST);

// ---------- พื้นที่ ----------
function diamond(engine, c, r) {
  const map = engine.boardMap();
  const out = [];
  for (let dx = -r; dx <= r; dx++) for (let dy = -(r - Math.abs(dx)); dy <= r - Math.abs(dx); dy++) {
    const x = Board().wx(c.x + dx), y = c.y + dy;
    if (Board().inBounds(map, x, y)) out.push({ x, y });
  }
  return out;
}
function unitsIn(engine, tiles, pred = () => true) {
  const keys = new Set(tiles.map((t) => `${t.x},${t.y}`));
  const B = Board();
  return Object.values(engine.players).filter((t) => t.alive && t.pos && !t.pending && pred(t)
    && B.footprint(t.pos.x, t.pos.y, engine.sizeOf(t)).some((c) => keys.has(`${c.x},${c.y}`)));
}
function hudTiles(engine, p) {
  if (!p.pos) return [];
  return Board().tilesInRange(engine.boardMap(), p.pos.x, p.pos.y, [0, shotRange(p)], engine.sizeOf(p));
}
function boardFx(engine, kind, extra) {
  const p = extra && extra.id ? engine.players[extra.id] : null;
  const at = extra && extra.at ? extra.at : p && p.pos ? { ...p.pos } : null;
  try { engine.boardFx("chaikaFx", { kind, ...extra, at }); } catch (_) { /* เทสต์ไม่มีห้อง */ }
}
// เส้นช่องจาก a ถึง b (Bresenham — ไม่รวมช่อง a)
function pathTiles(a, b) {
  const out = [];
  const W = Board().wdx(a.x, b.x);
  let x = 0, y = 0;
  const tx = W, ty = b.y - a.y, sx = Math.sign(tx), sy = Math.sign(ty), ax = Math.abs(tx), ay = Math.abs(ty);
  let err = ax - ay;
  for (let i = 0; i < 64 && (x !== tx || y !== ty); i++) {
    const e2 = 2 * err;
    if (e2 > -ay) { err -= ay; x += sx; }
    if (e2 < ax) { err += ax; y += sy; }
    out.push({ x: Board().wx(a.x + x), y: a.y + y });
  }
  return out;
}

// ---------- ยิงจากปุ่ม HUD ----------
function hudFire(engine, p, tile, cardIndex, parryDone) {
  if (!engine.canAct(p)) return false;
  const s = st(p);
  const k = loadedKey(p);
  const b = k && BULLETS[k];
  if (!b || !b.hud) return false;
  if (b.hud === "tile" && (!tile || !hudTiles(engine, p).some((t) => t.x === tile.x && t.y === tile.y))) return false;
  const Summon = lazyRequire("../server/summon");
  if (b.card && Summon.strikesOut(p)) return false; // ร่างแยกจากอดีต (คุรุมิ Het): ยิงกระสุนที่ใช้การ์ด = การตีปกติ ได้ครั้งเดียว
  if (b.card) {
    if (Deck().needsCardToStrike(p) && !((Deck().holderOf(p).cards || []).length)) return false;
    // ปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้แจ้ง 2026-12-07 "หลายตัวยังไม่ได้เช็ค"): กระสุนที่ทิ้งการ์ด (Buster) = ศัตรูในวงถามปัดก่อนยิง
    //  ปัดได้ = ไม่โดน (landBuster → skillStrike → skillDodge) · ทุกศัตรูในวงปัดได้ = ไม่ทิ้งการ์ด
    if (!parryDone) {
      const Parry = lazyRequire("../server/parry");
      Parry.reset();
      const card = Parry.attackCardOf(p, Number.isInteger(cardIndex) ? cardIndex : null);
      const center0 = b.hud === "tile" ? { x: tile.x, y: tile.y } : { ...p.pos };
      const foes = unitsIn(engine, diamond(engine, center0, b.r), (t) => t.id !== p.id && !engine.sameTeam(p, t)).map((t) => t.id);
      if (foes.length && Parry.askAction(p, foes, card, ` ${b.name}`, (res) => hudFire(engine, p, tile, cardIndex, res))) return true;
    }
    if (!(parryDone && parryDone.keepCard)) Deck().discardForAttack(p, Number.isInteger(cardIndex) ? cardIndex : undefined, "attack");
  }
  if (b.card) Summon.useStrike(p);
  s.loaded = null;
  const keep = !!b.free;
  if (!keep) { p.didAttackRound = true; if (engine.action) engine.action.locked = true; }
  if (k !== "concealer" && k !== "locator") lazyRequire("../server/visibility").onHostileAct(p, "strike");
  engine.log(`🔫 ${p.name} ยิง ${b.name}`);
  if (b.clip.shoot) engine.queueCutscene(p, CUT[`${k}_shoot`]);
  const center = b.hud === "tile" ? { x: tile.x, y: tile.y } : { ...p.pos };
  const from = p.pos ? { ...p.pos } : null;
  const done = () => {
    // The Locator คืนการเดิน/โควตาสกิลได้ครั้งเดียวต่อเทิร์น — ไม่งั้นสร้าง+บรรจุด้วยเลือดแล้วยิงคืนเลือดวนได้ไม่จำกัด
    if (k === "locator") {
      const s = st(p), r = roundOf(engine);
      if (s.locatorRound === r) return;
      s.locatorRound = r;
    }
    // ไม่จบตา: เดินได้เต็มระยะใหม่จากช่องที่ยืน (ตั้งปืน = ยังเดินไม่ได้) · ยิงต่อได้ (ผู้ใช้เลือก 2026-12-04)
    if (keep && p.alive && engine.actorId === p.id && !stanceOn(p) && engine.freshMove) engine.freshMove(p);
    // ใช้สกิลได้อีกครั้ง (บรรจุ/ยิงกระสุนใหม่ — ผู้ใช้ 2026-12-04: ไม่ใช่แค่ยิงธรรมดา) = คืนโควตาสกิลของตานี้
    if (keep && p.alive && engine.actorId === p.id) p.skillUsedRound = false;
  };
  engine.deferAfterCutscene(() => {
    if (k === "blinder") {
      const tiles = diamond(engine, center, b.r);
      boardFx(engine, "blinder", { id: p.id, from, at: center, tiles, clip: true });
      // กระสุนถึง → คลิป hit → แล้วค่อยเกิดผล (ผู้ใช้สั่ง 2026-12-03) · ไม่มีใครโดน = ไม่มีคลิป ผลลงทันที
      engine.skillBeat(BLIND_BEAT, () => {
        const hit = rollBlinder(engine, p, tiles);
        if (hit.length && b.clip.hit) {
          engine.queueCutscene(p, CUT.blinder_hit);
          engine.deferAfterCutscene(() => engine.skillBeat(AFTER_CLIP_GAP, () => { landBlinder(engine, p, hit); done(); engine.skillBeat(AFTER_CLIP_FX_SEC, () => {}); }));
        } else { landBlinder(engine, p, hit); done(); }
      });
    } else if (k === "locator") {
      boardFx(engine, "locator", { id: p.id, at: center, clip: true });
      engine.skillBeat(BLAST_BEAT, () => { landLocator(engine, p); done(); });
    } else {
      const tiles = diamond(engine, center, b.r);
      boardFx(engine, k, { id: p.id, from, at: center, tiles, clip: true });
      engine.skillBeat(BLIND_BEAT, () => {
        if (k === "silencer") landSilencer(engine, p, tiles);
        else if (k === "concealer") landConcealer(engine, p, tiles);
        else if (k === "tornado") return landTornado(engine, p, center, tiles);
        else if (k === "buster") landBuster(engine, p, tiles);
        done();
        engine.skillBeat(1.0, () => {});
      });
    }
  });
  engine.pausePlayingForCutscene(undefined, { endTurn: !keep });
  engine.broadcastState();
  return true;
}
// ตอนกระสุนระเบิด: ใครในวงบ้าง (ศัตรู) · ทอยหลบรายคน → คนที่โดน (ผลยังไม่ลง)
function rollBlinder(engine, p, tiles) {
  const victims = unitsIn(engine, tiles, (t) => t.id !== p.id && !engine.sameTeam(p, t));
  lazyRequire("../server/visibility").onAreaHit(p, victims.map((t) => t.id));
  return victims.filter((t) => !engine.skillDodge(p, t, "The Blinder")).map((t) => t.id);
}
// ผลของ Blinder กับคนที่โดน (หลังคลิป hit): คราบแสง + มองไม่เห็นไจกะและทีม
function landBlinder(engine, p, ids) {
  const hit = [];
  for (const id of ids) {
    const t = engine.players[id];
    if (!t || !t.alive) continue;
    t.wasAttacked = true;
    engine.elementApply(t, "light", p);
    if (!passiveOn(p)) continue;
    if (engine.applyDebuff(t, "chaikaBlind", null, turnsFor(engine, t, BLIND_TURNS))) {
      t.chaikaBlindBy = p.id;
      hit.push(t.id);
      engine.log(`✨ ${t.name} มองไม่เห็น ${p.name} ${BLIND_TURNS} เทิร์น`);
    }
  }
  boardFx(engine, "blinderHit", { id: p.id, hits: hit });
  return hit;
}
function landLocator(engine, p) {
  const s = st(p);
  if (!passiveOn(p)) return;
  s.flareRound = roundOf(engine);
  let n = 0;
  for (let i = 0; i < LOCATOR_CLEANSE; i++) if (engine.cleanseLatestDebuff(p)) n++;
  if (s.roundHp != null && p.hp < s.roundHp) p.hp = Math.min(engine.maxHpOf(p), s.roundHp);
  if (s.roundArmor != null && p.armor < s.roundArmor) p.armor = Math.min(engine.maxArmorOf(p), s.roundArmor);
  boardFx(engine, "locatorFlare", { id: p.id, at: p.pos ? { ...p.pos } : null });
  engine.log(`🎯 ${p.name} The Locator — ศัตรูที่ซ่อนเผยตัวจนจบเทิร์น${n ? ` · ล้างดีบัฟ ${n}` : ""}`);
}
// Silencer: ทุกคนในวง (ศัตรูทอยหลบได้) + ไจกะเสมอ — ความเสียหายที่ได้รับจนจบเทิร์นนี้ไปลงต้นเทิร์นหน้า (auraIncoming → onRoundStartTick)
function landSilencer(engine, p, tiles) {
  const out = [];
  if (!passiveOn(p)) { boardFx(engine, "silencerHit", { id: p.id, hits: [] }); return out; }
  const all = unitsIn(engine, tiles);
  if (!all.includes(p)) all.push(p);
  lazyRequire("../server/visibility").onAreaHit(p, all.filter((t) => !engine.sameTeam(p, t) && t.id !== p.id).map((t) => t.id));
  for (const t of all) {
    if (!t.alive) continue;
    const foe = t.id !== p.id && !engine.sameTeam(p, t);
    if (foe && engine.skillDodge(p, t, "The Silencer")) continue;
    if (foe) { if (!engine.applyDebuff(t, "chaikaDelay", null, DELAY_TURNS)) continue; } else engine.applyBuff(t, "chaikaDelay", null, DELAY_TURNS);
    if (!((t.statuses && t.statuses.chaikaDelay) || 0)) continue;
    t.chaikaDelayRound = roundOf(engine);
    if (foe) t.wasAttacked = true;
    out.push(t.id);
  }
  if (out.length) engine.log(`🔇 The Silencer — ${out.map((id) => engine.players[id].name).join(", ")} ความเสียหายไปลงต้นเทิร์นหน้า`);
  boardFx(engine, "silencerHit", { id: p.id, hits: out });
  return out;
}
// Concealer: ไจกะ + เพื่อนในวง ล่องหน 2 เทิร์น + เยียวยา 2 (1/เทิร์น × 2)
function landConcealer(engine, p, tiles) {
  const out = [];
  if (passiveOn(p)) {
    const team = unitsIn(engine, tiles, (t) => t.id === p.id || engine.sameTeam(p, t));
    for (const t of team) {
      if (!t.alive) continue;
      engine.applyBuff(t, "invis", null, turnsFor(engine, t, CONCEAL_TURNS));
      engine.applyMend(t, 1, CONCEAL_MEND);
      out.push(t.id);
    }
    if (out.length) engine.log(`👻 The Concealer — ${out.map((id) => engine.players[id].name).join(", ")} ล่องหน ${CONCEAL_TURNS} เทิร์น · เยียวยา ${CONCEAL_MEND}`);
  }
  boardFx(engine, "concealerHit", { id: p.id, hits: out });
  return out;
}
// Tornado: ศัตรูในรัศมี 5 (ทอยหลบรายคน) ถูกดูดเข้าหาจุดกลางให้ใกล้ที่สุด (ใกล้ก่อน) · ติดธาตุลม
function landTornado(engine, p, center, tiles) {
  const foes = unitsIn(engine, tiles, (t) => t.id !== p.id && !engine.sameTeam(p, t));
  lazyRequire("../server/visibility").onAreaHit(p, foes.map((t) => t.id));
  const hit = foes.filter((t) => !engine.skillDodge(p, t, "The Tornado"))
    .sort((a, b) => dist(a.pos, center) - dist(b.pos, center));
  const ctx = engine.ice.begin();
  const pulled = [];
  for (const t of hit) {
    t.wasAttacked = true;
    if (!passiveOn(p)) continue;
    for (let i = 0; i < 12 && t.alive && t.pos; i++) {
      const dx = Board().wdx(t.pos.x, center.x), dy = center.y - t.pos.y;
      if (!dx && !dy) break;
      const axes = Math.abs(dx) >= Math.abs(dy) ? [{ x: Math.sign(dx), y: 0 }, { x: 0, y: Math.sign(dy) }] : [{ x: 0, y: Math.sign(dy) }, { x: Math.sign(dx), y: 0 }];
      let moved = false;
      for (const d of axes) {
        if (!d.x && !d.y) continue;
        const before = `${t.pos.x},${t.pos.y}`;
        engine.ice.pushUnit(t, d, ctx, 1);
        if (t.pos && `${t.pos.x},${t.pos.y}` !== before) { moved = true; break; }
      }
      if (!moved) break;
    }
    pulled.push(t.id);
  }
  engine.ice.flush(ctx);
  for (const t of hit) if (t.alive) engine.withEffectSource(p, () => engine.elementApply(t, "wind", p));
  boardFx(engine, "tornadoHit", { id: p.id, at: center, hits: pulled });
  if (pulled.length) engine.log(`🌀 The Tornado ดูด ${pulled.map((id) => engine.players[id].name).join(", ")}`);
  const secs = engine.ice.fxSeconds ? engine.ice.fxSeconds(ctx) : 0.8;
  engine.skillBeat(Math.max(0.8, secs), () => {});
  return pulled;
}
// Buster: ศัตรูในวง ดาเมจ 2 (+ บัฟพลังโจมตี · หลบได้) + ลุกไหม้ 1 · พื้นทั้งวงเป็นกองเพลิง 3 เทิร์น
function landBuster(engine, p, tiles) {
  const foes = unitsIn(engine, tiles, (t) => t.id !== p.id && !engine.sameTeam(p, t));
  lazyRequire("../server/visibility").onAreaHit(p, foes.map((t) => t.id));
  const hits = [];
  engine.withElement("fire", () => {
    for (const t of foes) {
      const r = engine.skillStrike(p, t, "The Buster", { bonus: shotDmg("buster") - 1 });
      hits.push({ id: t.id, dmg: r.dmg || 0, dodge: !!r.dodge });
      if (!r.dodge && !r.blocked && t.alive && passiveOn(p)) engine.applyBurn(t, BUSTER_BURN);
    }
  });
  const flame = passiveOn(p) ? engine.ice.layFlame(tiles, p.id, BUSTER_FLAME) : [];
  boardFx(engine, "busterHit", { id: p.id, hits, flame });
}

// ---------- ผลหลังยิงด้วยตีปกติ ----------
// ally = ผลักอย่างเดียวไม่มีดาเมจชน (Slugger ใส่เพื่อน · Tense Air ผลักศัตรู)
function slugPush(engine, p, ids, { ally = false } = {}) {
  const ctx = engine.ice.begin();
  // ระยะผลัก (ผู้ใช้ 2026-12-04: เดิมตัดที่ 12 − ระยะถึงเป้า → โหมดเทพไถลแค่ 7):
  //  โหมดเทพ = สุดทาง (ชนขอบ/สิ่งกีดขวาง · แผนที่วงรอบตัดครึ่งวงเหมือนแนวยิง) · ตั้งปืน = ถึงขอบระยะ 8 นับแบบเล็ง 360° (เชบีเชฟ) · ปกติ = ถึงขอบระยะ 4
  const god = godOn(p), stance = stanceOn(p), R = shotRange(p);
  for (const id of ids) {
    const t = engine.players[id];
    if (!t || !t.alive || !t.pos || !p.pos) continue;
    const dx = Board().wdx(p.pos.x, t.pos.x), dy = t.pos.y - p.pos.y;
    const dir = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    if (!dir.x && !dir.y) continue;
    const n = god ? Board().rayCap(GOD_RANGE) : R - (stance ? Math.max(Math.abs(dx), Math.abs(dy)) : dist(p.pos, t.pos));
    if (n <= 0) continue;
    const from = { ...t.pos };
    const mark = ctx.events.length;
    engine.ice.pushUnit(t, dir, ctx, n);
    if (ally) continue; // ยิงเพื่อน = ขนย้าย ไม่มีดาเมจ (ผู้ใช้ 2026-12-04)
    const collide = ctx.events.slice(mark).some((e) => e.kind === "knock" && e.id === t.id && e.collide);
    if (!collide || !t.alive) continue;
    const slid = t.pos ? dist(from, t.pos) : 0;
    const extra = Math.min(pveOn() ? PVE_SLUG_MAX : SLUG_MAX, Math.max(1, slid));
    engine.dealMixed(t, extra, false);
    engine.log(`🪨 ${t.name} ชนสิ่งกีดขวาง — เสียเพิ่ม -${extra}`);
    if (t.alive && t.hp <= 0) engine.instantDeath(t);
    if (!t.alive) t.pos = null;
  }
  engine.ice.flush(ctx);
  return engine.ice.fxSeconds ? engine.ice.fxSeconds(ctx) : 0.6;
}
// Tense Air: ไจกะถอยออกจากเป้า (แกนหลัก) — ปกติ 4 ช่อง · ตั้งปืน = ระยะยิง 8 − ระยะถึงเป้า (เล็ง 360° = เชบีเชฟ · อย่างน้อย 1)
//  โหมดเทพ = ถอยสุดทาง (ผู้ใช้ 2026-12-04: ระยะยิงสุดแผนที่ — เดิมยังตัดที่ 8)
function tenseBack(engine, p, aim) {
  if (!p.alive || !p.pos || !aim) return 0;
  const dx = Board().wdx(aim.x, p.pos.x), dy = p.pos.y - aim.y;
  const n = godOn(p) ? Board().rayCap(GOD_RANGE) : stanceOn(p) ? Math.max(1, STANCE_RANGE - Math.max(Math.abs(dx), Math.abs(dy))) : TENSE_BACK;
  const dir = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
  const ctx = engine.ice.begin();
  engine.ice.pushUnit(p, dir, ctx, n);
  engine.ice.flush(ctx);
  return engine.ice.fxSeconds ? engine.ice.fxSeconds(ctx) : 0.6;
}
// Breaker: พื้นตามแนวยิงเป็นน้ำแข็ง (ช่องว่าง)
function breakerIce(engine, p, tiles) {
  const ctx = engine.ice.begin ? engine.ice.begin() : null;
  const out = [];
  for (const t of tiles) {
    if (engine.ice.layIce(t.x, t.y, p.id)) out.push({ x: t.x, y: t.y });
  }
  if (ctx) engine.ice.flush(ctx);
  return out;
}

// เอฟเฟกต์/เสียงตอนปะทะที่เลื่อนไปหลังคลิป hit (preAttackClip) — ปล่อยแล้วพักฉากให้เห็น
function releaseHitFx(engine, a) {
  const list = (a.chaika && a.chaika.afterClipFx) || [];
  if (a.chaika) a.chaika.afterClipFx = null;
  for (const h of list) {
    if (h.event === "sfx") { const { sound, ...extra } = h.payload || {}; engine.sfx(sound, undefined, Object.keys(extra).length ? extra : undefined); }
    else engine.boardFx(h.event, h.payload);
  }
}

// ---------- ดาเมจหน่วง (Silencer) ----------
//  auraIncoming (broadcast — ทุกความเสียหายที่ p ได้รับ) → จดคิวไว้ที่ตัว แล้วคืนส่วนต่าง −n · ต้นเทิร์นหน้าลงทั้งก้อน (เกราะก่อน · ทะลุเกราะคงเดิม)
function delayed(p) { return !!(p && p.statuses && (p.statuses.chaikaDelay || 0) > 0); }
function flushDelay(engine, p) {
  const q = p.chaikaDelayQ;
  if (!q || !q.length) return;
  p.chaikaDelayQ = null;
  if (!p.alive) return;
  let total = 0, god = false;
  {
    for (const e of q) {
      if (!p.alive) break;
      const src = (e.src && engine.players[e.src]) || null;
      const before = (p.hp || 0) + (p.armor || 0) + (p.shield || 0);
      engine.withEffectSource(src, () => engine.withElement(e.el, () => {
        engine.dealSettled(p, e.n, e.kind === "direct");
      }));
      total += Math.max(0, before - ((p.hp || 0) + (p.armor || 0) + (p.shield || 0)));
      if (e.god) god = true;
    }
  }
  engine.log(`🔇 ${p.name} ความเสียหายที่หน่วงไว้ลง -${total}`);
  boardFx(engine, "delayBurst", { id: p.id, dmg: total });
  if (p.alive && p.hp <= 0) {
    if (god && isChaika(p) && p.chaika) {
      // แรงสะท้อนกระสุนเทพที่หน่วงไว้ฆ่าไจกะ: คลิป death เล่นก่อน (คิวต้นเทิร์น) แล้วค่อยตายตอนจัดลำดับเดิน (onOrderBegin)
      //  ระหว่างนี้ preventDeath กันตายจากผลต้นเทิร์นอื่น (ผู้ใช้ 2026-12-04: คลิป death ก่อนหมากระเบิด)
      p.chaika.deathPending = true;
      engine.queueCutscene(p, CUT.death);
      return;
    }
    engine.instantDeath(p);
  }
  if (!p.alive) p.pos = null;
}

// ---------- ปุ่มหลายตัวเลือก ----------
function loadChoices(p) {
  const s = st(p);
  const q = ((p.statuses && p.statuses.freecast) || 0) > 0;
  const god = godOn(p);
  return KEYS.map((k) => {
    const b = BULLETS[k];
    const reserve = s.reserve === k;
    // ราคาจริงสูตรเดียวกับที่ useSkill หัก (ภาษีกลางคืน/การเดินทาง/ภาระเวท) · นัดสำรอง/การ์ดราชินี = 0
    const cost = reserve || q ? 0 : lazyRequire("../server/skills").skillCostOf(p, "secondary", SECONDARY_COST, { form: k });
    const have = !!s.crate[k] || reserve;
    return {
      key: k, name: b.name, icon: b.icon, desc: DESC[k], cost, free: false, // ร่ายเวทย์กินโควตาสกิลเสมอ (นัดสำรอง/การ์ดราชินีแค่ไม่เสียแต้ม)
      locked: !!s.loaded || !have || (b.god && !god), payable: cost > 0 && canPay(p, cost) || undefined,
      fresh: reserve || undefined, god: b.god || undefined,
    };
  });
}
function craftChoices(p) {
  const s = st(p);
  return KEYS.map((k) => ({
    key: k, name: BULLETS[k].name, icon: BULLETS[k].icon, desc: DESC[k], cost: 0,
    locked: !!s.crate[k] || !canCraft(p, k), blood: BULLETS[k].god ? 0 : CRAFT_COST, god: BULLETS[k].god || undefined,
  }));
}
// ปิดโหมดเทพ (กดปิด / ลุกจากตั้งปืน / ถูกตัดผล) — คูลดาวน์ 3 เทิร์น · กระสุนเทพที่บรรจุอยู่กลับลัง
function godOff(engine, p) {
  const s = st(p);
  if (!s.god) return false;
  s.god = null;
  s.godReady = roundOf(engine) + GOD_CD + 1;
  const k = s.loaded && s.loaded.k;
  if (k && BULLETS[k].god) { s.crate[k] = true; s.loaded = null; }
  boardFx(engine, "godOff", { id: p.id });
  return true;
}

// ---------- ดาเมจย้อนของกระสุนเทพ ----------
//  ประเมินว่าถึงตาย (ไม่ได้ติดดาเมจหน่วงของ Silencer) → เลื่อนไปลงหลังคลิป death (actorOutro)
function recoilLethal(a, n) {
  if (delayed(a)) return false;
  return (a.hp || 0) + (a.armor || 0) + (a.shield || 0) + (a.tempHp || 0) <= n;
}
function applyRecoil(engine, a, k, { clipDone = false } = {}) {
  const b = BULLETS[k];
  const M = match();
  M.chaikaGodSelf = true;
  try { engine.withEffectSource(null, () => engine.dealMixed(a, b.self)); } finally { M.chaikaGodSelf = false; }
  engine.log(`💀 ${a.name} รับแรงสะท้อน ${b.name} -${b.self}`);
  if (!clipDone) boardFx(engine, "recoil", { id: a.id, bullet: k });
  if (a.alive && a.hp <= 0) {
    if (!clipDone) engine.queueCutscene(a, CUT.death); // ประเมินพลาด (เช่นเปราะบาง) = คลิปตามหลัง
    engine.instantDeath(a);
    if (!a.alive) a.pos = null;
  }
}

module.exports = {
  id: ID, IMG, VIDEO, CUT, BULLETS, KEYS, DESC, PVE_DMG, PVE_SLUG_MAX, shotDmg,
  CLIP_SEC: Object.fromEntries([...Object.entries(EXTRA_CLIP_SEC), ...KEYS.flatMap((k) => Object.entries(BULLETS[k].clip).map(([part, sec]) => [`${k}_${part}`, sec]))]),

  resetCombat(p) {
    p.chaikaDelayQ = null; // ความเสียหายหน่วง (ใครก็ติดได้) ไม่ค้างข้ามแมตช์
    if (isChaika(p)) p.chaika = fresh();
  },

  // ---------- ระยะ/รูปการยิงปกติ ----------
  range(p) {
    if (!isChaika(p)) return null;
    const k = loadedKey(p);
    if (k && BULLETS[k].hud) return [1, 0]; // กระสุนปุ่ม HUD: ยิงจากปุ่ม
    const ray = rayOf(p);
    if (ray) return [1, Math.min(GOD_RANGE, ray.len * 2)];
    return [1, shotRange(p)];
  },
  strikeRay(p) { return rayOf(p); },
  movBlocked(engine, p) { return stanceOn(p); },
  // Slugger ยิงเพื่อนได้ (ขนย้าย ไม่มีดาเมจ)
  strikesAllies(p) { return loadedKey(p) === "slugger" && passiveOn(p); },
  allyStrike(engine, p, t) {
    const s = st(p);
    s.loaded = null;
    engine.log(`🪨 ${p.name} ยิง The Slugger ใส่ ${t.name} — ผลัก`);
    boardFx(engine, "slugAlly", { id: p.id, to: t.pos ? { ...t.pos } : null, target: t.id });
    let secs = 0.6;
    engine.withEffectSource(p, () => { secs = slugPush(engine, p, [t.id], { ally: true }); });
    engine.broadcastState();
    return 1.2 + Math.max(0.6, secs);
  },

  attackBaseOverride(engine, a) {
    return shotDmg(loadedKey(a));
  },
  // ไม่มีดาเมจ (Breaker / Burner) = 0 ตายตัว ไม่รับบัฟ (ธาตุ/ผลลงใน beforeStrikeHit)
  fixedStrikeDamage(engine, a) {
    const k = loadedKey(a);
    return k && BULLETS[k].zero ? 0 : null;
  },
  attackElement(engine, p) {
    const k = loadedKey(p);
    if (!k) return null;
    const b = BULLETS[k];
    if (b.zero) return null;
    if (b.two) return p.chaika.twoPre ? b.two[1] : b.two[0];
    return b.el;
  },
  // หลังด่านหลบ ก่อนดาเมจ = นับว่ากระสุนโดน (นัดสังหารด้วย — onStrikeLanded ไม่ถูกเรียกเมื่อเป้าตาย → คลิป hit/ฟื้นเลือดต้องนับตรงนี้)
  beforeStrikeHit(engine, a, t, { counter } = {}) {
    const k = loadedKey(a);
    if (counter || !k) return null;
    const s = st(a);
    const b = BULLETS[k];
    s.hits.push(t.id);
    if (!s.aim && t.pos) s.aim = { ...t.pos };
    if (b.zero) {
      // Breaker: ทลายเกราะทั้งหมดก่อน แล้วติดน้ำแข็ง (ปฏิกิริยาทำดาเมจได้) · Burner: ไฟ + ลุกไหม้ 4
      if (k === "breaker" && passiveOn(a)) { let n = 0; while ((t.armor || 0) > 0 && n < 50) { engine.loseArmor(t); n++; } if (n) engine.log(`🧊 เกราะ ${t.name} แตก -${n}`); }
      engine.elementApply(t, b.el, a);
      if (k === "burner" && passiveOn(a) && t.alive) engine.applyBurn(t, BURNER_BURN);
      return null;
    }
    if (!b.two) return null;
    s.twoPre = false;
    if (!passiveOn(a) || Element().auraOf(t)) return null;
    Element().apply(t, b.two[0], a); // ไม่มีคราบ: แปะธาตุแรกก่อน → ดาเมจเป็นธาตุหลัง (ปฏิกิริยาพร้อมดาเมจ)
    s.twoPre = true;
    return null;
  },
  onStrikeLanded(engine, a, t, { counter } = {}) {
    const k = loadedKey(a);
    if (!k || counter) return null;
    const s = st(a);
    const b = BULLETS[k];
    if (!passiveOn(a)) return [b.name];
    if (k === "ripper") engine.applyBleed(t, BLEED);
    else if (b.two && !s.twoPre && t.alive) engine.elementApply(t, b.two[1], a); // มีคราบอยู่แล้ว: ธาตุแรกพร้อมดาเมจ → แปะธาตุหลังทีหลัง
    else if (k === "intruder") { engine.applyShock(t, turnsFor(engine, t, SHOCK_TURNS)); engine.applyPoison(t, turnsFor(engine, t, POISON_TURNS)); }
    s.twoPre = false;
    return [b.name];
  },
  afterBoardAttack(engine, a, target) {
    if (!isChaika(a)) return null;
    const k = loadedKey(a);
    const s = st(a);
    if (!k) {
      // ยิงธรรมดา (ไม่มีกระสุน) = ฟื้นเลือด 1 — ตั้งปืนหรือไม่ก็ได้ (ผู้ใช้ 2026-12-04 · เดิมเฉพาะตั้งปืน)
      if (!passiveOn(a)) return null; // ลบสกิลติดตัว
      return () => { if (a.alive) { engine.healHp(a, STANCE_HEAL); engine.log(`🎯 ${a.name} ฟื้นเลือด +${STANCE_HEAL}`); engine.broadcastState(); } return 0.3; };
    }
    const b = BULLETS[k];
    const ids = [...new Set(s.hits)];
    const aim = s.aim || (target && target.pos ? { ...target.pos } : null);
    s.hits = []; s.aim = null;
    const ray = rayOf(a);
    const lane = ray && aim && a.pos ? Board().rayToward(engine.boardMap(), a.pos.x, a.pos.y, engine.sizeOf(a), { x: aim.x, y: aim.y, size: 1 }, ray.len, ray.width, ray.diag) : null;
    const pathT = k === "breaker" && a.pos && aim ? (lane ? lane.tiles : pathTiles(a.pos, aim)) : null;
    s.loaded = null;
    s.firing = { k, hit: ids.length > 0 };
    engine.log(`🔫 ${a.name} ยิง ${b.name}`);
    // ผลหลังฉาก (ต่อจากคลิป hit ถ้ามี): ปล่อยเอฟเฟกต์ปะทะที่เลื่อนไว้ → ฟื้นเลือด (Intruder) / ผลัก (Slugger) / ถอย (Tense Air) /
    //  พื้นน้ำแข็ง (Breaker) / ดาเมจย้อน (กระสุนเทพ)
    //  ปล่อยหลังออกจากฉากคลิปแล้ว (AFTER_CLIP_GAP) — ส่งตอนคลิปยังค้างบนจอ = client ตัดเสียงทิ้ง (ตัวกันเสียงระหว่างคลิป)
    const on = passiveOn(a);
    return () => {
      const hasFx = !!(a.chaika && a.chaika.afterClipFx && a.chaika.afterClipFx.length);
      const push = on && k === "slugger" && ids.length > 0;
      const back = on && k === "tenseair" && ids.length > 0;
      setTimeout(() => engine.withEffectSource(a, () => {
        releaseHitFx(engine, a);
        if (on && k === "intruder" && ids.length) {
          const n = Math.min(HEAL_MAX, HEAL_PER * ids.length);
          engine.healHp(a, n);
          engine.log(`☠️ ${a.name} ฟื้นเลือด +${n}`);
        }
        if (push) slugPush(engine, a, ids);
        // Tense Air (ผู้ใช้ 2026-12-04): ผลักศัตรูที่โดนไปสุดระยะยิงแบบ Slugger (ไม่มีดาเมจชน) ก่อน แล้วไจกะถอย — ทุกโหมด (ปกติ/ตั้งปืน/เทพ)
        if (back) { slugPush(engine, a, ids, { ally: true }); tenseBack(engine, a, aim); }
        if (pathT && on) {
          const ice = breakerIce(engine, a, pathT);
          if (ice.length) boardFx(engine, "breakerIce", { id: a.id, tiles: ice });
        }
        if (b.self && a.alive) {
          // ดาเมจย้อนของกระสุนเทพ: ลงเกราะก่อน · ตายได้ → คลิป death ก่อนหมากระเบิด/เสียงตาย (ผู้ใช้ 2026-12-04)
          //  ถึงตายแน่ = เลื่อนดาเมจไปลงใน actorOutro หลังคลิป death เล่นจบ
          if (recoilLethal(a, b.self)) { st(a).recoilPending = { k, clip: false }; boardFx(engine, "recoil", { id: a.id, bullet: k }); }
          else applyRecoil(engine, a, k);
        }
        engine.broadcastState();
      }), AFTER_CLIP_GAP * 1000);
      // แรงสะท้อนถึงตาย: พักให้ปฏิกิริยา/เอฟเฟกต์แรงสะท้อนเล่นจบก่อนตัดเข้าคลิป death (ผู้ใช้ 2026-12-04: hit → ปฏิกิริยา → death)
      const lethal = !!(b.self && a.alive && recoilLethal(a, b.self));
      return AFTER_CLIP_GAP + Math.max(hasFx ? AFTER_CLIP_FX_SEC : 0, push || back ? SLUG_FX_SEC : 0, b.self ? 1.2 : 0, lethal ? 2.2 : 0, 0.3);
    };
  },
  preAttackClip(engine, a, card) {
    if (!isChaika(a)) return null;
    const s = st(a);
    const f = s.firing;
    s.firing = null;
    if (!f) return null;
    const b = BULLETS[f.k];
    if (f.hit && b.clip.hit) {
      engine.queueCutscene(a, CUT[`${f.k}_hit`]); // เล่นหลังฉากยิงบนกระดาน (คิวค้างต่อท้าย)
      // กระสุนถึง → คลิป hit → แล้วค่อยเกิดเอฟเฟกต์ (ผู้ใช้สั่ง 2026-12-03): เอฟเฟกต์/เสียงตอนปะทะ (ปฏิกิริยา · ติดคราบ · ตกรอบ)
      //  ย้ายจาก card.hitFx ไปปล่อยหลังคลิป (ผลหลังฉากของ afterBoardAttack — releaseHitFx)
      if (card && Array.isArray(card.hitFx) && card.hitFx.length) s.afterClipFx = card.hitFx.splice(0);
    }
    return b.clip.shoot ? CUT[`${f.k}_shoot`] : null;
  },
  attackStyle(p) {
    if (!isChaika(p)) return null;
    const k = loadedKey(p);
    return k ? STYLE[k] || "chaikaShot" : "chaikaShot";
  },
  // เสียงปะทะตามกระสุน (ผู้ใช้ 2026-12-04: ยิงแล้วไม่มีเสียง) — เล่นตอนฉากยิงบนกระดาน (หลังคลิป shoot · ก่อนคลิป hit)
  //  ตัวกันเสียงซ้อนคลิปของระบบกลาง (audio.js clipGate) ตัดเสียงทิ้งเองเมื่อคลิป hit เริ่ม · เสียงปล่อยกระสุน (chaika_shot) client เล่นตอนฉากเริ่ม
  attackSound(p) { const k = loadedKey(p); return k ? SHOT_SFX[k] || "chaika_shot" : "chaika_shot"; },
  // ฉากยิงกระสุน: ซูม 0.48 + กระสุนวิ่งถึงเป้า ~0.5 + ระเบิด → มีคลิป hit = ตัดเข้าคลิปทันทีหลังระเบิด (ผู้ใช้ 2026-12-03 "เว้นนานเกิน")
  //  ไม่มีคลิป hit = รอเอฟเฟกต์จบ (ผลัก Slugger เล่นต่อหลังฉาก) · กระสุนเทพ = คลื่นลำแสงยาว
  attackFxTotal(engine, p) {
    const f = isChaika(p) && p.chaika && p.chaika.firing;
    if (!f) return 0;
    if (f.hit && BULLETS[f.k].clip.hit) return BULLETS[f.k].god ? 2.0 : HIT_CUT_SEC;
    return BULLETS[f.k].god ? BEAM_FX_SEC : SHOT_FX_SEC;
  },

  // ---------- สกิล ----------
  skillCost(p, tier, base, opts = {}) {
    if (!isChaika(p) || tier !== "secondary") return base;
    return opts && opts.form && st(p).reserve === opts.form ? 0 : base;
  },
  // นัดสำรอง = ฟรีจริง (ไม่คิดภาษีกลางคืน/การเดินทาง — สเปก "ยิงรอบหน้าไม่ใช้แต้ม")
  skillFree(p, tier, opts) { return isChaika(p) && tier === "secondary" && !!(opts && opts.form) && !!p.chaika && p.chaika.reserve === opts.form; },
  // แต้มสกิลจบเทิร์น (endTurn): ปกติ 1 · ตั้งปืนอยู่ +1 · โหมดอาวุธสังหารเทพ +2 แทน (ผู้ใช้ 2026-12-04)
  skillRegen(p) { return 1 + (godOn(p) ? GOD_REGEN : stanceOn(p) ? STANCE_REGEN : 0); },
  bloodPay(engine, p, tier, cost) { return bloodNeed(p, cost); },
  payBlood(engine, p, n) { payBloodN(engine, p, n); },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isChaika(p)) return true;
    const s = st(p);
    const r = roundOf(engine);
    if (tier === "basic") return !!s.stance || r >= s.stanceReady;
    if (tier === "secondary") {
      const k = opts.form;
      if (!BULLETS[k] || s.loaded) return false;
      if (BULLETS[k].god && !godOn(p)) return false;
      if (!s.crate[k] && s.reserve !== k) return false;
      // การ์ดราชินีจะถูกใช้กับร่ายเวทย์ครั้งนี้ (useSkill หัก freecast หลังด่านนี้) → กระสุนไม่หายจากลัง
      s.queenFree = s.reserve !== k && ((p.statuses && p.statuses.freecast) || 0) > 0 && passiveOn(p);
      return true;
    }
    if (tier === "ultimate") {
      const k = opts.form;
      return !!BULLETS[k] && !s.crate[k] && canCraft(p, k);
    }
    return true;
  },
  skipsTurnQuota(p, tier) { return isChaika(p) && (tier === "basic" || tier === "ultimate"); },
  ignoresTurnQuota(p, tier) { return isChaika(p) && (tier === "basic" || tier === "ultimate"); },
  keepsMove(engine, p, tier) { return isChaika(p) && (tier === "ultimate" || (tier === "basic" && !!st(p).stance)); },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isChaika(p)) return "";
    const s = st(p);
    const r = roundOf(engine);
    if (tier === "basic") {
      if (s.stance) {
        godOff(engine, p); // ลุกจากตั้งปืน = ปิดโหมดเทพ + คูลดาวน์
        s.stance = null;
        s.stanceReady = r + STANCE_CD + 1;
        if (engine.actorId === p.id && engine.action && !p.skillUsedRound) { engine.rebaseMove(p); engine.action.locked = false; }
        boardFx(engine, "stanceOff", { id: p.id });
        return " — ปลด";
      }
      s.stance = { at: engine.severStamp(), round: r };
      const clip = onceClip(engine, p, "stance");
      boardFx(engine, "stanceOn", { id: p.id, clip });
      return "";
    }
    if (tier === "secondary") {
      const k = opts.form;
      const fromReserve = s.reserve === k;
      const queen = !fromReserve && !!s.queenFree;
      s.queenFree = false;
      if (fromReserve) s.reserve = null;
      else if (!queen) s.crate[k] = false; // การ์ดราชินี: กระสุนไม่หายจากลัง
      s.loaded = { k, at: engine.severStamp() };
      const clip = !!BULLETS[k].clip.start && onceClip(engine, p, `${k}_start`);
      boardFx(engine, "load", { id: p.id, bullet: k, clip });
      return ` — ${BULLETS[k].name}`;
    }
    if (tier === "ultimate") {
      const k = opts.form;
      s.crate[k] = true;
      if (!BULLETS[k].god) {
        // สร้างกระสุน = เสีย 1 ลงเกราะก่อน (บัฟ 2026-12-04 · เดิมทะลุเกราะ)
        engine.withEffectSource(null, () => { if ((p.armor || 0) > 0) engine.loseArmor(p); else engine.loseHp(p); });
      }
      boardFx(engine, "craft", { id: p.id, bullet: k });
      engine.log(`⚰️ ${p.name} สร้าง ${BULLETS[k].name}${BULLETS[k].god ? "" : ` (-${CRAFT_COST})`}`);
      return ` — ${BULLETS[k].name}`;
    }
    return "";
  },
  skillSound() { return null; },
  skillPub(p, tier) {
    if (!isChaika(p)) return null;
    const s = st(p);
    if (tier === "basic") return s.stance ? { active: true } : null;
    if (tier === "secondary") return { choices: loadChoices(p), ...(godOn(p) ? { img: IMG.secondaryGod } : {}) };
    if (tier === "ultimate") return { choices: craftChoices(p) };
    return null;
  },
  skillLocks(engine, p) {
    if (!isChaika(p)) return null;
    const s = st(p);
    const r = roundOf(engine);
    return {
      basic: { cd: s.stance ? 0 : Math.max(0, s.stanceReady - r), locked: !s.stance && r < s.stanceReady, free: true },
      secondary: { cd: 0, locked: !!s.loaded },
      ultimate: { cd: 0, locked: false, free: true },
    };
  },

  // ---------- ปุ่ม HUD ----------
  hudActions(engine, p) {
    if (!isChaika(p) || !p.alive) return [];
    const s = st(p);
    const out = [];
    const k = loadedKey(p);
    const my = engine.canAct(p);
    if (k && BULLETS[k].hud) {
      out.push({
        key: "chaika:fire", icon: BULLETS[k].icon, name: BULLETS[k].name,
        ...(BULLETS[k].hud === "tile" ? { tiles: my ? hudTiles(engine, p) : [], blast: BULLETS[k].r } : {}),
        disabled: !my,
      });
    }
    if (k) out.push({ key: "chaika:unload", icon: "📦", name: "ถอดกระสุน", disabled: !my || !!s.reserve });
    // โหมดอาวุธสังหารเทพ: ปุ่มโผล่เฉพาะตอนตั้งปืน (แทนปุ่มจ่ายด้วยเลือด — ผู้ใช้ 2026-12-04)
    if (s.stance) {
      const cd = s.god ? 0 : Math.max(0, s.godReady - roundOf(engine));
      out.push({
        key: "chaika:god", icon: "⚔️", name: "อาวุธสังหารเทพ", on: !!s.god, cd, cost: s.god ? 0 : GOD_COST,
        disabled: !my || (!s.god && (cd > 0 || !canPay(p, GOD_COST))),
      });
    }
    return out;
  },
  charAction(engine, p, key, { tile, cardIndex } = {}) {
    if (!isChaika(p)) return false;
    const s = st(p);
    if (key === "chaika:fire") return hudFire(engine, p, tile, cardIndex);
    if (key === "chaika:unload") {
      if (!engine.canAct(p) || !s.loaded || s.reserve) return false;
      s.reserve = s.loaded.k;
      s.loaded = null;
      engine.log(`📦 ${p.name} ถอด ${BULLETS[s.reserve].name} เก็บเป็นนัดสำรอง`);
      engine.broadcastState();
      return true;
    }
    if (key === "chaika:god") {
      if (!engine.canAct(p) || !s.stance) return false;
      if (s.god) {
        godOff(engine, p);
        engine.log(`⚔️ ${p.name} ปิดโหมดอาวุธสังหารเทพ`);
        engine.broadcastState();
        return true;
      }
      if (roundOf(engine) < s.godReady || !canPay(p, GOD_COST)) return false;
      const have = p.skillPoints || 0;
      const paySp = Math.min(have, GOD_COST);
      p.skillPoints = have - paySp;
      payBloodN(engine, p, GOD_COST - paySp);
      s.god = { at: engine.severStamp() };
      engine.log(`⚔️ ${p.name} เปลี่ยนเป็นอาวุธสังหารเทพ`);
      const clip = onceClip(engine, p, "god");
      boardFx(engine, "godOn", { id: p.id, clip });
      if (clip) engine.pausePlayingForCutscene(undefined, { endTurn: false });
      engine.broadcastState();
      return true;
    }
    return false;
  },

  // ---------- การมองเห็น ----------
  blindsViewer(engine, viewer, target) {
    if (!viewer || !((viewer.statuses && viewer.statuses.chaikaBlind) || 0)) return false;
    const src = engine.players[viewer.chaikaBlindBy];
    if (!src) return false;
    return target.id === src.id || engine.sameTeam(src, target);
  },
  // The Locator: เผยศัตรูที่ซ่อนจนจบเทิร์น — ไม่เผยไจกะเองและเพื่อนร่วมทีม (ผู้ใช้แจ้ง 2026-12-04: ล่องหนอยู่แล้วโดนเผยตัวเอง)
  exposesAll(engine, viewer, target) {
    const r = roundOf(engine);
    return Object.values(engine.players).some((q) => isChaika(q) && q.alive && q.chaika && q.chaika.flareRound === r
      && !(target && (target.id === q.id || engine.sameTeam(q, target))));
  },

  // ---------- ดาเมจหน่วง (broadcast — ใครก็ติดได้) ----------
  auraIncoming(engine, p, n, kind) {
    if (!(n > 0) || !delayed(p)) return 0;
    const M = match();
    const src = M.effectSourceId || null;
    (p.chaikaDelayQ ||= []).push({ n, src, el: Element().current(), kind: kind === "direct" ? "direct" : "mixed", god: !!M.chaikaGodSelf && isChaika(p) });
    return -n;
  },

  // ---------- จังหวะ ----------
  onRoundStartTick(engine, p) {
    // ค่าต้นเทิร์นของ The Locator = ก่อนดาเมจต้นเทิร์นทุกอย่าง (draw.js จด roundStartHp ก่อนฮุคนี้) — ดาเมจหน่วง Silencer / สถานะ / ฮุคต้นเทิร์นอื่น
    //  คืนได้ด้วย (ผู้ใช้แจ้ง 2026-12-04 — เดิมจดหลังดาเมจหน่วงลง)
    if (isChaika(p)) {
      const s = st(p);
      s.roundHp = p.roundStartHp != null ? p.roundStartHp : p.hp;
      s.roundArmor = p.roundStartArmor != null ? p.roundStartArmor : p.armor;
    }
    if (p && p.chaikaDelayQ && p.chaikaDelayQ.length) flushDelay(engine, p);
  },
  // ฉากก่อนจบตา: แรงสะท้อนกระสุนเทพที่ถึงตาย — รอบแรกคิวคลิป death · รอบถัดไป (หลังคลิปจบ) ลงดาเมจ → หมากระเบิด + เสียงตาย
  actorOutro(engine, p) {
    if (!isChaika(p) || !p.chaika || !p.chaika.recoilPending) return;
    const r = p.chaika.recoilPending;
    if (!r.clip) { r.clip = true; engine.queueCutscene(p, CUT.death); return; }
    // หลังคลิป death: ดาเมจลงทันที (ก่อนผลของช่อง — ช่องฟื้นฟูต้องไม่ช่วยให้รอด) แต่ยังไม่ตาย (preventDeath)
    p.chaika.recoilPending = null;
    p.chaika.deathPending = "outro";
    applyRecoil(engine, p, r.k, { clipDone: true });
    if (p.alive && p.hp > 0) p.chaika.deathPending = false; // ประเมินพลาด (รอดจริง) = ไม่ตาย
  },
  // ตายจริง 0.5 วิหลังคลิปปิด (พักฉาก ATTACKING) — ตายตอนคลิปยังค้าง = client ตัดเสียงตายทิ้ง (ตัวกันเสียงซ้อนคลิป GAME_SYSTEM §71)
  afterActorEnd(engine, p) {
    if (!isChaika(p) || !p.chaika || p.chaika.deathPending !== "outro") return 0;
    setTimeout(() => {
      if (!p.alive || !p.chaika || p.chaika.deathPending !== "outro") return;
      p.chaika.deathPending = false;
      engine.instantDeath(p);
      if (!p.alive) p.pos = null;
      engine.broadcastState();
    }, DEATH_GAP * 1000);
    return DEATH_GAP + DEATH_HOLD;
  },
  preventDeath(engine, p) { return isChaika(p) && !!(p.chaika && p.chaika.deathPending); },
  onOrderBegin(engine) {
    for (const p of Object.values(engine.players)) {
      if (!isChaika(p) || !p.chaika || !p.chaika.deathPending) continue;
      // คลิป death เล่นไปแล้ว = ตายแน่ (ผลต้นเทิร์นที่ฟื้นเลือดระหว่างรอ ไม่ช่วยให้รอด)
      p.chaika.deathPending = false;
      if (p.alive) { engine.instantDeath(p); if (!p.alive) p.pos = null; engine.broadcastState(); }
    }
  },
  onDeath(engine, p) {
    if (p) p.chaikaDelayQ = null;
    if (isChaika(p) && p.chaika) { p.chaika.stance = null; p.chaika.god = null; p.chaika.loaded = null; }
  },

  severables(engine, p) {
    if (!isChaika(p) || !p.chaika) return [];
    const s = p.chaika, out = [];
    if (s.stance) out.push({ key: "chaikaStance", label: "ประจำตำแหน่งกันโดะ", at: s.stance.at || 0, cancel() { godOff(engine, p); s.stance = null; s.stanceReady = roundOf(engine) + STANCE_CD + 1; } });
    if (s.god) out.push({ key: "chaikaGod", label: "อาวุธสังหารเทพ", at: s.god.at || 0, cancel() { godOff(engine, p); } });
    if (s.loaded) out.push({ key: "chaikaLoaded", label: BULLETS[s.loaded.k].name, at: s.loaded.at || 0, cancel() { s.loaded = null; } });
    return out;
  },

  // ---------- ข้อมูลให้ client (players[].chaika) ----------
  chaikaState(engine, p, mine) {
    if (!isChaika(p) || !p.chaika) return undefined;
    const s = p.chaika;
    const pub = { stance: !!s.stance, god: !!s.god, loaded: s.loaded ? s.loaded.k : null };
    if (!mine) return pub;
    return { ...pub, reserve: s.reserve, crate: KEYS.filter((k) => s.crate[k]), keys: KEYS };
  },
};
