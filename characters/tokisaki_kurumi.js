// ============================================================
//  โทคิซากิ คุรุมิ (โลกเบื้องหลัง) — ฝันร้าย · พิเศษ · unique · id "tokisaki_kurumi" · สเปกผู้ใช้ 2026-12-14 (GRID_PLAN §7.50 · GAME_SYSTEM §74)
//
//  ค่าพื้นฐาน: เลือด 10 · เกราะ 5 · พลังโจมตี 1 · เดิน 4 · ยิงปกติ 1 คนระยะ 1–5 · ธาตุมืด 🌑 ทุกนัดที่ยิงใส่ศัตรู
//  กระสุน 10 นัด: นัดปกติ 7 (คูลดาวน์นัดละ 4 เทิร์น) + นัดพิเศษ 3 (คูลดาวน์นัดละ 5 เทิร์น)
//   · ตีปกติใช้นัดปกติ 1 · ติดคริใช้ 2 · ไม่พอ = หยิบนัดพิเศษแทน · ไม่มีกระสุน = ตีไม่ได้ · เหลือนัดเดียว = คริไม่ติด
//   · ตีไม่ติดคริ = คริสะสม +10% (ข้ามเทิร์น) · ติดคริ = กลับเป็น 0 · ตีปกติ 1 ครั้ง = คูลดาวน์นัดพิเศษที่รอนานสุด −1
//   · เติมด้วยแต้มสกิลในตาตัวเอง (ปุ่มบนหน้าปัด): นัดปกติ 1 แต้ม/นัด · นัดพิเศษ 3 แต้ม (เทิร์นละ 1 นัด)
//  สกิลติดตัว ซาฟคิเอล = ช่องสกิลรอง 12 ตัวเลือก (หน้าปัดนาฬิกา hud/KurumiDial.jsx แทนช่องหกเหลี่ยม) · 1 นัดพิเศษต่อครั้ง · 1 ครั้งต่อตาเดิน (โควตาสกิล)
//   ตารางผลอยู่ที่ ZAFKIEL ด้านล่าง · ระยะ 5 · ศัตรูทอยหลบได้ (กฎผู้ใช้ — ทุกสกิลหลบได้) · ตัวเอง/เพื่อนไม่ต้องทอย
//  Yud Aleph / Yud Bet: คลิปซาฟคิเอล → ฉากหมุนเวลา (เลขเทิร์นนับขึ้น/ลง + เพลงผู้ใช้เล่นจนจบ ไม่วน) → ผล
//
//  Claude ตัดสินเอง (บอกผู้ใช้แล้ว): "1 เทิร์นที่แล้ว" = สภาพตอนเริ่มเทิร์นก่อนหน้า (server/timeLedger.js) ·
//   Vav ย้อนคุรุมิเอง = ไม่ย้อนกระสุน/คูลดาวน์ของเธอ · ช่องเดิมมีคนอยู่ = ช่องว่างที่ใกล้สุด ·
//   ร่างแยก Het ใช้สกิลได้ทุกตัวละคร (ผู้ใช้ 2026-12-15 · characters/_pastClone.js) แต้มสกิลร่วมกับเจ้าของ · ร่างแยกคุรุมิใช้ซาฟคิเอลได้ (ยกเว้น Het / Yud Aleph / Yud Bet) ·
//   ร่างแยกไม่ต้องใช้การ์ดตอนตี (แบบยูนิตที่ถูกเรียกทุกตัว) · คนที่ Yud เรียกมาอยู่ถึงจบเทิร์นถัดไป แล้วตายอีกครั้ง (ข้ามจุติ) ·
//   Yud Bet ย้อนทั้งแมตช์ยกเว้นยูนิตที่ถูกเรียก (หายหมด) · ลบสกิลติดตัว = ใช้ซาฟคิเอลไม่ได้ + คริไม่สะสม
// ============================================================
//  สื่อ: ภาพ/คลิป/เพลง/เสียงพากย์จากผู้ใช้ (Downloads/kurumi(fake)) · เพลงย้อน/ไปข้างหน้า −10.6 LUFS (เท่าต้นฉบับ + limiter · ห้ามกดลง — ผู้ใช้ 2026-12-15 เสียงเบา) · พากย์ดันขึ้นเป็น −9/−10 LUFS
//   CREDITS เสียงนาฬิกา (Mixkit License — ใช้ฟรี ไม่ต้องให้เครดิต · ผู้ใช้อนุญาตให้โหลด 2026-12-14 · −16 LUFS · ยังไม่มีคนฟัง):
//   kurumi_tick = "Clock ticker single" #1061 · kurumi_refill = "Watch clock knob spin" #1064 · kurumi_bell = "Classic clock gong" #1066 ·
//   kurumi_forward / kurumi_rewind = "Big old clock ticking" #1070 เร่ง ×2 (rewind = เล่นถอยหลัง)
const lazyRequire = require("../server/lazyRequire")(require);
const PassiveSeal = require("../server/passiveSeal");

const ID = "tokisaki_kurumi";
const DIR = "/characters/tokisaki_kurumi";
const RANGE = 5;
const NORMAL_N = 7, SPECIAL_N = 3;
const NORMAL_CD = 4, SPECIAL_CD = 5, BIG_CD = 10; // เนิฟผู้ใช้ 2026-12-15 (เดิม 2 / 3)
const CRIT_STEP = 10;
const REFILL_NORMAL = 1, REFILL_SPECIAL = 3;
const PTS = 3, MOV = 1, BUFF_TURNS = 2;
const GIMMEL_MAX = 6;
const HEI_ATK = 2, HEI_ATK_TURNS = 3, HEI_DODGE_TURNS = 2;
const HET_TURNS = 3;
const HET_MAX = 4;      // ร่างแยกบนสนามรวมทุกเจ้าของไม่เกิน 4 ตัว (เนิฟผู้ใช้ 2026-12-15)
const HET_STRIKES = 1;  // ตีปกติได้ 1 ครั้งตลอดอายุร่าง — ไม่ใช้ก็เก็บไว้ได้จนร่างหาย (เนิฟผู้ใช้ 2026-12-15)
const YUD_HP = 3, YUD_ARMOR = 2, YUD_SP = 8;
const TIME_JUMP = 5;
const GOLD_PER_TURN = 2; // Yud Aleph: เหรียญต่อเทิร์นที่ข้าม = GOLD_ORDER_NORMAL (server/constants.js — require ตอนโหลดไม่ได้ เพราะวนกลับมาที่นี่)
const TIME_SCENE_SEC = 9;    // ฉากเปลี่ยนเส้นเวลาบนลูกโลก (Yud Aleph / Yud Bet) — client KurumiTimeTravel (ผู้ใช้ 2026-12-14: ให้เห็นโลกหมุนย้อน/เส้นไหลย้อน)
const TIME_APPLY_SEC = 4.5;  // จังหวะที่โลกเปลี่ยนจริง — ระหว่างลูกโลกบังกระดาน (กระดานลงใหม่ตอนท้ายฉากจึงเห็นผลแล้ว)
const MUSIC_SEC = 135.7;     // เพลงผู้ใช้ "เพลงเล่นระหว่างการย้อนและไปข้างหน้า" (เล่นครั้งเดียวจนจบ)

const IMG = {
  base: `${DIR}/kurumi.jpg`, model: `${DIR}/kurumi_fight.webp`, clone: `${DIR}/kurumi_clone.webp`, dial: `${DIR}/zafkiel.webp`,
};
const CUT = { zafkiel: "kurumi_zafkiel" };
const SFX = {
  shot: "kurumi_shot", zafkiel: "kurumi_zafkiel_voice", struck: "kurumi_struck",
  tick: "kurumi_tick", refill: "kurumi_refill", bullet: "kurumi_bullet",
};

// ---------- กระสุนซาฟคิเอล 12 แบบ ----------
//  area = พื้นที่ของตัวเลือก (ระยะ 5) · foe = ยิงใส่ศัตรูได้ (ทอยหลบ + ธาตุมืด) · tone = สีเอฟเฟกต์ (ดำ-แดงเป็นหลัก)
const TGT = (o = {}) => ({ kind: "target", range: RANGE, ...o });
const ZAFKIEL = [
  { key: "aleph", n: "I", name: "Aleph", th: "อเลฟ", area: TGT({ self: true }), desc: `แต้มทิพ +${PTS} (ความเร็ว ไม่แตะไพ่) · ช่องเดิน +${MOV} · ${BUFF_TURNS} เทิร์น เริ่มเทิร์นถัดไป · 1 คนในระยะ ${RANGE} (รวมตัวเอง)` },
  { key: "bet", n: "II", name: "Bet", th: "เบท", area: TGT({ hostile: true }), desc: `แต้มทิพ −${PTS} · ช่องเดิน −${MOV} (ต่ำสุด 0) · ${BUFF_TURNS} เทิร์น เริ่มเทิร์นถัดไป · 1 คนในระยะ ${RANGE}` },
  { key: "gimmel", n: "III", name: "Gimmel", th: "กิมเมล", area: TGT({ self: true, hostile: true }), desc: `ดาเมจต่อเนื่องทุกสถานะของเป้า (ลุกไหม้ เลือดไหล น้ำแข็งกัด พิษร้าย) ลงพร้อมกันทันที รวมไม่เกิน ${GIMMEL_MAX} ครั้ง · 1 คนในระยะ ${RANGE}` },
  { key: "dalet", n: "IV", name: "Dalet", th: "ดาเลธ", area: TGT({ self: true, hostile: true }), desc: `เป้ากลับเป็นสภาพตอนต้นเทิร์นนี้ทั้งหมด (เลือด เกราะ สถานะ ไอเทม แต้ม ตำแหน่ง) · 1 คนในระยะ ${RANGE} (รวมตัวเอง)` },
  { key: "hei", n: "V", name: "Hei", th: "เฮย์", area: TGT({ self: true }), desc: `พลังโจมตี +${HEI_ATK} (${HEI_ATK_TURNS} เทิร์น) · หลบได้แน่นอน 1 ครั้ง (${HEI_DODGE_TURNS} เทิร์น) · 1 คนในระยะ ${RANGE} (รวมตัวเอง)` },
  { key: "vav", n: "VI", name: "Vav", th: "วาว", area: TGT({ self: true, hostile: true }), desc: `เป้ากลับเป็นสภาพเมื่อ 1 เทิร์นก่อนทั้งหมด (เลือด เกราะ สถานะ ไอเทม แต้ม ตำแหน่ง) · ยิงเป้าเดิมซ้ำในเทิร์นเดียวกัน ย้อนลึกขึ้นนัดละ 1 เทิร์น · ท่าสวนกลับที่ยังไม่มีในตอนนั้นใช้ไม่ได้ · 1 คนในระยะ ${RANGE}` },
  { key: "zayin", n: "VII", name: "Zayin", th: "ซายิน", area: TGT({ hostile: true }), desc: `หยุดเวลาเป้าเทิร์นนี้: เดินลำดับท้ายสุด · ปัดป้องการโจมตีครั้งถัดไปไม่ได้ (ถูกโจมตีแล้วหลุด แต่ยังเดินท้ายสุด) · 1 คนในระยะ ${RANGE}` },
  { key: "het", n: "VIII", name: "Het", th: "เฮท", area: TGT({ self: true, hostile: true }), desc: `เรียกร่างแยกจากอดีตของเป้า 2 ตัว (สภาพเมื่อ 1 และ 2 เทิร์นก่อน · เลือด/เกราะครึ่งหนึ่ง ปัดลง · คงสถานะและมือการ์ดเดิม) · ใช้สกิลได้ · ตีปกติได้ ${HET_STRIKES} ครั้ง (เก็บไว้ได้จนร่างหาย) · บนสนามไม่เกิน ${HET_MAX} ตัว · เจ้าของร่างคุม เดินต่อจากร่างหลักทีละตัว · อยู่ ${HET_TURNS} เทิร์น · 1 คนในระยะ ${RANGE} (รวมตัวเอง · ศัตรูหลบได้)` },
  { key: "tet", n: "IX", name: "Tet", th: "เทท", area: TGT({ self: true, hostile: true, count: 2 }), desc: `เชื่อม 2 เป้า (เป็นตัวเองได้): ใครเสียหายเท่าไร อีกคนเสียเท่ากัน · 1 เทิร์น · ระยะ ${RANGE}` },
  { key: "yud", n: "X", name: "Yud", th: "ยุด", area: { kind: "self" }, desc: `เรียกคนที่ตกรอบกลับมาข้างตัว 1 เทิร์น (เลือด ${YUD_HP} · เกราะ ${YUD_ARMOR} · แต้มสกิล ${YUD_SP}) · ทำอะไรคุรุมิไม่ได้ · ศัตรูที่เรียกมา (โหมดทีม) คุรุมิคุม · จบเทิร์นถัดไปตายอีกครั้ง` },
  { key: "yudAleph", n: "XI", name: "Yud Aleph", th: "ยุด อเลฟ", area: { kind: "self" }, desc: `ทั้งโลกเดินหน้า ${TIME_JUMP} เทิร์นทันที: สถานะ/ดาเมจต่อเนื่องลงครบ · บัฟ/ดีบัฟหมดตามเวลา · ทุกคนได้เหรียญ ${GOLD_PER_TURN}/แต้มสกิลของทุกเทิร์นที่ข้าม · คูลดาวน์ ร้าน กลางวัน/กลางคืน เดินหน้า · คูลดาวน์ ${BIG_CD} เทิร์น (นับเทิร์นจริง · เริ่มเกมติดคูลดาวน์)` },
  { key: "yudBet", n: "XII", name: "Yud Bet", th: "ยุด เบท", area: { kind: "self" }, desc: `ทั้งเกมย้อนกลับไป ${TIME_JUMP} เทิร์นก่อน (คนที่ตกรอบช่วงนั้นกลับมา) · คูลดาวน์ ${BIG_CD} เทิร์น (ไม่ย้อน · เริ่มเกมติดคูลดาวน์)` },
];
const BY_KEY = Object.fromEntries(ZAFKIEL.map((z) => [z.key, z]));
const PARRY_BULLETS = new Set(["bet", "gimmel", "dalet", "vav", "zayin", "tet"]); // ศัตรูปัดป้องได้ (ผู้ใช้ 2026-12-15) — ไม่ใช้การ์ด = แต้มลับสุ่ม
const CLONE_BANNED = new Set(["het", "yudAleph", "yudBet"]); // ร่างแยกคุรุมิใช้ไม่ได้

// ---------- โมดูลที่ require ตอนเรียก (กัน require วน) ----------
const lazy = {};
const match = () => lazy.match || (lazy.match = lazyRequire("../server/match"));
const Ledger = () => lazy.ledger || (lazy.ledger = lazyRequire("../server/timeLedger"));
const TimeStop = () => lazy.ts || (lazy.ts = lazyRequire("../server/timeStop"));
const Action = () => lazy.action || (lazy.action = lazyRequire("../server/phases/action"));
const Universal = () => lazy.uni || (lazy.uni = lazyRequire("./_universal_status"));
const Deck = () => lazy.deck || (lazy.deck = lazyRequire("../server/deck"));

const isKurumi = (p) => !!p && p.characterId === ID;
const passiveOn = (p) => isKurumi(p) && PassiveSeal.on(p);
const roundOf = (engine) => engine.roundNumber || 0;
const isFoe = (engine, p, t) => !!t && t.id !== p.id && !engine.sameTeam(p, t);

function fresh() {
  return {
    normal: Array(NORMAL_N).fill(0), special: Array(SPECIAL_N).fill(0), // เลขเทิร์นที่นัดพร้อม (0 = พร้อม)
    cds: { yudAleph: BIG_CD, yudBet: BIG_CD }, // เริ่มเกมติดคูลดาวน์เต็ม — ใช้ได้ตั้งแต่เทิร์น 11 (ผู้ใช้ 2026-12-17) · เทิร์นที่เหลือ (นับเฉพาะเทิร์นที่เล่นจริง — onEndTurn · ไม่เลื่อนตามการย้อน/เดินหน้าเวลา · ผู้ใช้ 2026-12-14)
    crit: 0, refillRound: -1, // เทิร์นที่เติมนัดพิเศษไปแล้ว
  };
}
function st(p) { if (!p.kurumi) p.kurumi = fresh(); return p.kurumi; }
const readyN = (arr, r) => arr.filter((v) => v <= r).length;
const leftOf = (v, r) => Math.max(0, v - r);
function bulletsReady(engine, p) {
  const s = st(p), r = roundOf(engine);
  return { normal: readyN(s.normal, r), special: readyN(s.special, r) };
}
// ใช้กระสุน 1 นัดจากแถว (นัดที่พร้อม) → คืน true ถ้ามี
function spend(arr, r, cd) {
  const i = arr.findIndex((v) => v <= r);
  if (i < 0) return false;
  arr[i] = r + cd;
  return true;
}

// ---------- ผลที่ติดบนเป้า ----------
//  kuAleph / kuBet: สถานะ 3 เทิร์น (ลดตอนจบเทิร์น) แต่มีผลตั้งแต่เทิร์นถัดไป 2 เทิร์น (t.kuFrom[key] = เทิร์นเริ่มผล) — ผู้ใช้ 2026-12-14
function fxOn(engine, t, key) {
  if (!t || !t.statuses || !((t.statuses[key] || 0) > 0)) return false;
  const from = t.kuFrom && t.kuFrom[key];
  return !from || roundOf(engine) >= from;
}
function stampFrom(engine, t, key) { (t.kuFrom ||= {})[key] = roundOf(engine) + 1; }

// ---------- เอฟเฟกต์บนกระดาน ----------
function boardFx(engine, kind, extra) { engine.boardFx("kurumiFx", { kind, ...extra }); }

// ---------- ศัตรูทอยหลบ (เพื่อน/ตัวเองไม่ทอย) + ธาตุมืด ----------
function lands(engine, p, t, z) {
  if (!t || !t.alive) return false;
  if (!isFoe(engine, p, t)) return true;
  if (engine.skillDodge(p, t, ` ${z.name}`)) return false;
  engine.elementApply(t, "dark", p);
  return true;
}

// ---------- ดาเมจต่อเนื่องลงพร้อมกัน (Gimmel · Yud Aleph) ----------
//  คืนจำนวนครั้งที่ลง · max = เพดานรวม (Infinity = ลงครบทุกสถานะ)
//  once = เดินหน้าเวลา (Yud Aleph): ลงสถานะละ 1 ครั้งต่อเทิร์นที่ข้าม · พิษร้ายไม่หักเทิร์นที่นี่ (advanceWorld หักพร้อมสถานะอื่นแล้ว)
function burstDots(engine, t, max = GIMMEL_MAX, once = false) {
  const U = Universal();
  const Element = lazyRequire("../server/element");
  let n = 0;
  const on = (k) => t.alive && ((t.statuses[k] || 0) > 0);
  let guard = 0;
  while (t.alive && n < max && guard++ < 40) {
    let any = false;
    if (on("hburn") && n < max) { U.tickBurn(engine, t); n++; any = true; }
    if (on("hbleed") && n < max) { U.tickBleed(engine, t); n++; any = true; }
    if (on("frostbite") && n < max) { Element.tickFrost(engine, t); n++; any = true; }
    if (on("poison") && n < max) {
      U.tickPoison(engine, t); n++; any = true;
      if (!once && t.statuses.poison > 0) { t.statuses.poison--; if (t.statuses.poison <= 0) delete t.statuses.poison; }
    }
    if (!any || once) break;
  }
  if (t.alive && t.hp <= 0) engine.instantDeath(t);
  if (!t.alive) t.pos = null;
  return n;
}

// ---------- ย้อนระเบียนผู้เล่นคนเดียว (Vav) ----------
const KEEP_FIELDS = new Set(["kuVav", "id", "name", "socketId", "connected", "sessionToken", "teamId", "teamConfirmed", "position", "customColor",
  "avatar", "summon", "cutsceneShown", "skillUsedRound", "ready", "modeVote", "kurumi", "alive", "result", "takeCard", "statsKey"]);
function rewindOne(engine, t, past) {
  const at = past.pos ? { ...past.pos } : null;
  for (const [k, v] of Object.entries(past)) {
    // ตัวนับประจำเทิร์น (…Round — รับการ์ดแล้ว/ตีแล้ว/ใช้สกิลแล้วเทิร์นนี้) คงค่าปัจจุบัน: ย้อนแล้วต้องไม่ได้ทำซ้ำในเทิร์นเดียว
    if (KEEP_FIELDS.has(k) || /Round$/.test(k)) continue;
    if (k === "skillPoints" && t.kurumi) continue; // กระสุนของคุรุมิไม่ย้อน — แต้มที่จ่ายบรรจุไปแล้วจึงไม่คืน
    try { t[k] = v; } catch (_) { /* getter-only (ร่างแยก) */ }
  }
  t.pos = null;
  // ช่องเดิมมีคน/สิ่งกีดขวาง (หนามน้ำแข็ง/กำแพง) = ช่องว่างที่ใกล้สุด
  const spot = at || null;
  const to = spot && engine.tileFree(spot.x, spot.y, t.id) ? spot : spot ? engine.nearFreeTile(spot, t.id) : null;
  t.pos = to ? { x: to.x, y: to.y } : at;
  t.hp = Math.min(t.hp, engine.maxHpOf(t));
  if (!(t.hp > 0)) t.hp = 1;
  Deck().reconcile(); // มือย้อนกลับ แต่กองกลางนับต่อจากเดิม (ผู้ใช้ 2026-12-15)
  // ย้อนคนที่กำลังเดินอยู่ (คุรุมิยิงตัวเอง): จุดเริ่มตา = ช่องใหม่ (ปุ่มย้อนการเดินไม่พากลับช่องก่อนย้อนเวลา)
  const M = match();
  if (M.actorId === t.id && M.action && t.pos) { M.action.from = { ...t.pos }; M.action.path = []; M.action.moved = 0; }
}

// ---------- ร่างแยก Het ----------
function hetClones(engine, p, t) {
  const r = roundOf(engine);
  const made = [];
  for (const back of [1, 2]) {
    if (clonesOf(engine).length >= HET_MAX) break;
    const past = pastOf(t.id, r - back) || structuredClone({ hp: t.hp, armor: t.armor, statuses: t.statuses, statusAmt: t.statusAmt || {}, kurumi: t.kurumi, cards: t.cards || [] }); // ยังไม่มีบันทึก (ต้นเกม) = สภาพตอนนี้
    const near = engine.nearFreeTile(t.pos, null);
    if (!near) break;
    const kurumiClone = isKurumi(t);
    const c = engine.summon.spawn(t, {
      kind: "kurumiHet", controlled: true,
      hp: Math.max(1, Math.floor((past.hp || 1) / 2)), // หารครึ่งปัดลง (ผู้ใช้ 2026-12-15) · ต่ำสุด 1
      armor: Math.floor((past.armor || 0) / 2),
      characterId: past.characterId || t.characterId, // ตัวละครเต็มตัว: สกิล/ระยะ/ระยะเดินจากฮุคของตัวละครนั้น (ผู้ใช้ 2026-12-15 — เดิมเดิน+ตีอย่างเดียว)
      name: `${t.name} (อดีต ${back})`, img: kurumiClone ? IMG.clone : (t.img || null), look: kurumiClone ? null : t.id,
      until: r + HET_TURNS - 1, pos: { x: near.x, y: near.y },
      data: { skills: true, full: true, strikes: HET_STRIKES, het: true, back, by: p.id, ownHand: true },
    });
    // มือการ์ดแยกของร่างแยก = มือในอดีต (ผู้ใช้ 2026-12-14) — ตีต้องใช้การ์ด · หมดมือ = ตีไม่ได้ · copy = สำเนา ไม่ลงกองทิ้ง
    const hand = (Array.isArray(past.cards) ? past.cards : []).filter((x) => x && !x.special).map((x) => ({ value: x.value, color: x.color, copy: true }));
    lazyRequire("./_pastClone").copyPast(c, past); // สถานะเฉพาะตัว (คูลดาวน์/กระสุน/ร่าง) ตามภาพในอดีต
    Object.defineProperty(c, "cards", { value: hand, writable: true, enumerable: true, configurable: true });
    c.statuses = structuredClone(past.statuses || {});
    c.statusAmt = structuredClone(past.statusAmt || {});
    if (kurumiClone) c.kurumi = past.kurumi ? structuredClone(past.kurumi) : fresh();
    made.push(c);
  }
  return made;
}
// ภาพของผู้เล่นตอนเริ่มเทิร์น round — เทิร์นนั้นไม่มีบันทึก (ถูกข้ามด้วย Yud Aleph) = ภาพล่าสุดก่อนหน้า · oldest = ไม่มีก็ใช้ภาพเก่าสุด
function pastOf(id, round, oldest = false) {
  const rs = Ledger().rounds().filter((x) => Ledger().playerAt(id, x));
  const before = rs.filter((x) => x <= round);
  const pick = before.length ? Math.max(...before) : oldest && rs.length ? Math.min(...rs) : null;
  return pick == null ? null : Ledger().playerAt(id, pick);
}
function clonesOf(engine, ownerId) {
  return Object.values(engine.players).filter((u) => u.summon && u.alive && u.summon.kind === "kurumiHet" && (!ownerId || u.summon.ownerId === ownerId));
}

// ---------- Tet เชื่อมความเสียหาย ----------
let sharing = false;
function tetPartner(engine, p) {
  if (!p || !((p.statuses && p.statuses.kuTet) || 0) || !p.kuTetWith) return null;
  const o = engine.players[p.kuTetWith];
  return o && o.alive && o.kuTetWith === p.id && ((o.statuses.kuTet || 0) > 0) ? o : null;
}

// src (หรือเจ้าของของร่างแยก src) ถูกคุรุมิเรียกกลับมาด้วย Yud และ t เป็นคุรุมิคนนั้น/ร่างแยกของเธอ
function yudOwned(src, t) {
  if (!src || !t || !isKurumi(t)) return false;
  const own = (u) => (u.summon ? match().players[u.summon.ownerId] || u : u);
  const s = own(src), k = own(t);
  return !!(s.kuYud && s.kuYud.by === k.id);
}

// ---------- Yud เรียกคนตาย ----------
function deadList(engine, p) {
  return Object.values(engine.players).filter((d) => !d.alive && !d.summon && d.id !== p.id && !d.duoOf && d.connected !== false);
}
function revive(engine, p, d) {
  const to = p.pos ? engine.nearFreeTile(p.pos, d.id) : null;
  if (!to) return false;
  const r = roundOf(engine);
  d.alive = true; d.result = null; d.locked = false;
  d.hp = YUD_HP; d.armor = YUD_ARMOR; d.shield = 0; d.tempHp = 0; d.tempHpTurns = 0;
  d.statuses = {}; d.statusAmt = {}; d.corpse = null; d.corpseKeeper = null; d.mountId = null; d.wasAttacked = false;
  d.skillPoints = YUD_SP;
  d.pos = { x: to.x, y: to.y };
  d.boardSize = 1;
  const dh = lazyRequire("./index")[d.characterId];
  if (dh && dh.onRevived) dh.onRevived(engine, d); // ร่างใหญ่ตายไปแล้ว = ฟื้นร่างปกติ (โจชัว)
  d.kuYud = { by: p.summon ? p.summon.ownerId : p.id, until: r + 1, at: engine.severStamp() };
  Deck().ensureHand(d);
  // ศัตรูที่เรียกมาในโหมดทีม = คุรุมิคุม (server/possess.js — เป้าเป็นฝ่ายผู้คุมจนตายอีกครั้ง)
  if (engine.teamModeActive() && !engine.sameTeam(p, d)) lazyRequire("../server/possess").mark(d, p, r + 1, r); // ตั้งแต่ตาแรกหลังฟื้น
  engine.joinOrder(d.id);
  return true;
}
function yudDie(engine, d) {
  if (!d || !d.kuYud) return;
  d.kuYud = null;
  lazyRequire("../server/possess").clear(d.id);
  if (!d.alive) return;
  engine.instantDeath(d, "absolute");
  d.pos = null;
  engine.log(`⏳ ${d.name} เวลาที่ยืมมาหมดลง — กลับสู่ความตาย`);
}

// ---------- Yud Aleph / Yud Bet ----------
function fixRoundFields(engine, oldR, newR) {
  for (const p of Object.values(engine.players)) {
    for (const k of Object.keys(p)) {
      if (!/Round$/.test(k) || k === "roundStartHp") continue;
      if (p[k] === oldR) p[k] = newR;
    }
    if (p.kurumi && p.kurumi.refillRound === oldR) p.kurumi.refillRound = newR; // เติมนัดพิเศษไปแล้วเทิร์นนี้ = ยังนับว่าเติมแล้ว
  }
}
function advanceWorld(engine, n) {
  const M = match();
  const U = Universal();
  const Ice = lazyRequire("../server/ice");
  const Soot = lazyRequire("../server/soot");
  const from = M.roundNumber;
  for (let i = 0; i < n; i++) {
    for (const t of Object.values(M.players)) {
      if (!t.alive) continue;
      burstDots(engine, t, Infinity, true);
      if (!t.alive) continue;
      for (const k of Object.keys(t.statuses || {})) {
        if (U.NO_TICK_STATUS.has(k)) continue;
        t.statuses[k]--;
        if (t.statuses[k] <= 0) { delete t.statuses[k]; if (t.statusAmt) delete t.statusAmt[k]; }
      }
      if ((t.tempHp || 0) > 0) { t.tempHpTurns--; if (t.tempHpTurns <= 0) { t.tempHp = 0; t.tempHpTurns = 0; } }
    }
    // รายได้ของเทิร์นที่ข้ามไป (ผู้ใช้ 2026-12-14: เดินหน้าแล้วต้องได้เงิน): เหรียญลำดับปกติ + แต้มสกิลจบเทิร์น ต่อฝ่าย
    for (const h of lazyRequire("../server/duo").cardHolders()) {
      lazyRequire("../server/shop").addGold(h, GOLD_PER_TURN);
      const hk = lazyRequire("./index")[h.characterId];
      engine.addSkill(lazyRequire("../server/duo").cardUnit(h), hk && hk.skillRegen ? hk.skillRegen(h) : 1);
    }
    Ice.onEndTurn();
    Soot.onEndTurn();
    M.roundNumber++;
  }
  fixRoundFields(engine, from, M.roundNumber);
  // เปลี่ยนภูมิภาคที่ข้ามไป (สุ่มไว้ตอนเริ่มฉาก — timeScene) · แบบเดียวกับ endTurn.maybeJourneyAdvance แต่ไม่มีฉากของตัวเอง (ฉากลูกโลกของคุรุมิแทน)
  const jr = M.kurumiJourney;
  M.kurumiJourney = null;
  if (jr && jr.to) {
    const J = lazyRequire("./_journey");
    const Fodlan = lazyRequire("../server/fodlan");
    const fromArea = J.areaNow(engine);
    M.journeyArea = jr.to;
    (M.journeyRoute ||= []).push(jr.to);
    Fodlan.leaveRegion();
    Action().placeOnBoard(jr.to);
    Fodlan.enterRegion(jr.to);
    // ตาเดินที่ค้างอยู่: จุดเริ่มตา = ช่องเกิดใหม่ (ย้อนการเดินไม่พาไปพิกัดของแผนที่เดิม)
    const actor = M.players[M.actorId];
    if (M.action && actor && actor.pos) { M.action.from = { ...actor.pos }; M.action.path = []; M.action.moved = 0; }
    engine.log(`🗺️ เวลาเดินหน้า — ${J.nameOf(fromArea)} → ${J.nameOf(jr.to)}`);
  }
  for (const t of Object.values(M.players)) {
    if (t.alive && t.hp <= 0) engine.instantDeath(t);
    if (!t.alive) t.pos = null;
  }
}
// ภาพที่ Yud Bet จะย้อนไปถึง (เทิร์นแรกที่มีบันทึก ≥ to)
//  ไม่มีภาพของเทิร์นนั้น (ถูกข้ามด้วย Yud Aleph / ต้นเกม) = ภาพจริงล่าสุดก่อนหน้า · ไม่มีเลย = ภาพเก่าสุดที่มี
function rewindEntry(to) {
  const rs = Ledger().rounds();
  const before = rs.filter((x) => x <= to);
  const pick = before.length ? Math.max(...before) : rs.length ? Math.min(...rs) : null;
  return pick == null ? null : Ledger().entryAt(pick);
}
function timeScene(engine, p, mode, from, to) {
  const M = match();
  // ภูมิภาคต้น/ปลาย + ทางที่ทุกคนไหลกลับ (ย้อน: ตำแหน่งตอนนี้ → ตำแหน่งในภาพอดีต) — ให้ client วาดโลกหมุน/เส้นหด/เส้นบนกระดาน
  let toArea = M.journeyArea || 1, moves = [], toRound = to;
  // เดินหน้า: ข้ามเส้นเปลี่ยนภูมิภาค (ทุก 6 เทิร์น) = สุ่มภูมิภาคใหม่ตอนนี้ ให้ฉากลูกโลกบินไปลงที่นั่น (ผู้ใช้ 2026-12-14: ไปอนาคตแล้วไม่สุ่มด่าน)
  M.kurumiJourney = null;
  if (mode === "forward") {
    const J = lazyRequire("./_journey");
    if (J.active(engine) && [...Array(TIME_JUMP).keys()].some((i) => J.legEnds(from + i, M.legStart))) {
      const next = J.pickNextArea(J.areaNow(engine));
      M.kurumiJourney = { to: next };
      toArea = next;
    }
  }
  if (mode === "rewind") {
    const e = rewindEntry(to);
    if (e) {
      toRound = e.round;
      toArea = e.snap.m.journeyArea || toArea;
      for (const [id, past] of Object.entries(e.snap.players)) {
        const u = M.players[id];
        if (!u || u.summon || !past.pos || !past.alive) continue;
        const now = u.alive && u.pos ? u.pos : null;
        if (now && toArea === (M.journeyArea || 1) && now.x === past.pos.x && now.y === past.pos.y) continue;
        if (now && toArea === (M.journeyArea || 1)) moves.push({ id, from: { ...now }, to: { ...past.pos } });
      }
    }
  }
  M.kurumiTime = { seq: (M.kurumiTimeSeq = (M.kurumiTimeSeq || 0) + 1), mode, from, to: toRound, by: p.id, secs: TIME_SCENE_SEC, fromArea: M.journeyArea || 1, toArea, moves };
  M.kurumiMusic = { seq: M.kurumiTime.seq, until: Date.now() + MUSIC_SEC * 1000 };
}

// ---------- ปุ่มหลายตัวเลือก ----------
function choicesOf(engine, p) {
  const s = st(p), r = roundOf(engine);
  const special = readyN(s.special, r);
  const dead = deadList(engine, p);
  return ZAFKIEL.map((z) => {
    const cd = z.key === "yudAleph" || z.key === "yudBet" ? Math.max(0, s.cds[z.key] || 0) : 0;
    const banned = p.summon && CLONE_BANNED.has(z.key);
    const locked = !passiveOn(p) || !special || cd > 0 || banned || (z.key === "yud" && !dead.length) || (z.key === "het" && clonesOf(engine).length >= HET_MAX);
    return {
      key: z.key, n: z.n, name: z.name, th: z.th, desc: z.desc, area: z.area, cost: 0, cd, locked, free: false,
      ...(z.key === "yud" ? { dead: dead.map((d) => ({ id: d.id, name: d.name })) } : {}),
    };
  });
}
const formKey = (form) => (typeof form === "string" ? form.split(":")[0] : null);

module.exports = {
  id: ID, IMG, CUT, SFX, ZAFKIEL, RANGE, NORMAL_CD, SPECIAL_CD, BIG_CD, TIME_SCENE_SEC, MUSIC_SEC,
  burstDots, fresh,

  resetCombat(p) {
    // ผลของคุรุมิที่ติดบนคนอื่น ไม่ค้างข้ามแมตช์ (คนที่ Yud ฟื้นตายซ้ำในแมตช์ถัดไป)
    p.kuYud = null; p.kuTetWith = null; p.kuVav = null; p.kuFrom = null;
    if (isKurumi(p) && !p.summon) {
      p.kurumi = fresh();
      // Echo สวมร่างกลางเกม: นับจากต้นเกมเหมือนคุรุมิตัวจริง (สวมเทิร์น 4 = เหลือ 7) ไม่เริ่มนับ 10 ใหม่
      if (require("./echo").baseId(p) === "echo") {
        const left = Math.max(0, BIG_CD - Math.max(0, (match().roundNumber || 1) - 1));
        p.kurumi.cds = { yudAleph: left, yudBet: left };
      }
    }
  },

  // ---------- เผ่า (characters/_race.js nightmare) · ธาตุมืด ----------
  attackElement(engine, p) { return isKurumi(p) ? "dark" : null; },

  // ---------- กระสุน: ตีปกติ ----------
  range(p) {
    if (!isKurumi(p)) return null;
    const { engine } = lazyRequire("../server/engine");
    const b = bulletsReady(engine, p);
    return b.normal + b.special > 0 ? [1, RANGE] : [1, 0];
  },
  critPct(p) {
    if (!isKurumi(p)) return 0;
    const { engine } = lazyRequire("../server/engine");
    const b = bulletsReady(engine, p);
    if (b.normal + b.special < 2) return -1000; // กระสุนเหลือนัดเดียว = คริไม่ติด
    return PassiveSeal.on(p) ? st(p).crit || 0 : 0;
  },
  attackSound(p) { return isKurumi(p) ? SFX.shot : null; },
  attackStyle(p) { return isKurumi(p) ? "kurumiShot" : null; },
  onStrikeResolved(engine, a, t, res) {
    if (!isKurumi(a)) return;
    const s = st(a), r = roundOf(engine);
    const need = res && res.crit ? 2 : 1;
    for (let i = 0; i < need; i++) if (!spend(s.normal, r, NORMAL_CD)) spend(s.special, r, SPECIAL_CD);
    if (passiveOn(a)) s.crit = res && res.crit ? 0 : (s.crit || 0) + CRIT_STEP;
    // ตีปกติ 1 ครั้ง = คูลดาวน์นัดพิเศษที่รอนานสุด −1
    let oldest = -1;
    s.special.forEach((v, i) => { if (v > r && (oldest < 0 || v < s.special[oldest])) oldest = i; });
    if (oldest >= 0) s.special[oldest] -= 1;
  },
  voiceLines(p) { return isKurumi(p) && !p.summon ? { struck: [SFX.struck] } : null; },

  // ---------- ซาฟคิเอล ----------
  skillPub(p, tier) {
    if (!isKurumi(p) || tier !== "secondary") return null;
    const { engine } = lazyRequire("../server/engine");
    return { choices: choicesOf(engine, p) };
  },
  skillArea(p, tier, area, opts = {}) {
    if (!isKurumi(p) || tier !== "secondary") return area;
    const z = BY_KEY[formKey(opts && opts.form)];
    return z ? z.area : area;
  },
  skillHidden(p, tier) { return isKurumi(p) && tier !== "secondary"; },
  skillSound() { return null; },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isKurumi(p)) return true;
    if (tier !== "secondary" || !passiveOn(p)) return false;
    const key = formKey(opts.form);
    const z = BY_KEY[key];
    if (!z) return false;
    const s = st(p), r = roundOf(engine);
    if (!readyN(s.special, r)) return false;
    if (p.summon && CLONE_BANNED.has(key)) return false;
    if ((key === "yudAleph" || key === "yudBet") && (s.cds[key] || 0) > 0) return false;
    const ts = (targets || []).map((id) => engine.players[id]).filter(Boolean);
    if (key === "het") return ts.length === 1 && !ts[0].summon && clonesOf(engine).length < HET_MAX; // ใครก็ได้ (ผู้ใช้ 2026-12-14: ยิงศัตรูได้ — ศัตรูคุมร่างแยกของตัวเอง)
    if (key === "tet") return ts.length === 2 && ts[0].id !== ts[1].id;
    if (key === "zayin" || key === "bet") return ts.length === 1 && ts[0].id !== p.id;
    if (key === "yud") {
      const id = String(opts.form).split(":")[1];
      return !!deadList(engine, p).find((d) => d.id === id) && !!p.pos;
    }
    if (z.area.kind === "target") return ts.length >= 1;
    return true;
  },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isKurumi(p) || tier !== "secondary") return "";
    const key = formKey(opts.form);
    const z = BY_KEY[key];
    if (!z) return "";
    const s = st(p), r = roundOf(engine);
    spend(s.special, r, SPECIAL_CD);
    const ts = (targets || []).map((id) => engine.players[id]).filter(Boolean);
    const big = key === "yudAleph" || key === "yudBet";
    // เสียงเปิดซาฟคิเอล — นัดที่มีคลิป (Yud Aleph/Bet) ไม่มีเสียงตัดหน้า (กฎผู้ใช้ 2026-11-03)
    //  เสียงโจมตีปกติ (ไฟล์ผู้ใช้) เล่นทุกครั้งที่ยิง รวมนัดซาฟคิเอล (ผู้ใช้ 2026-12-14) — คิวต่อจากเสียงเปิด (client SFX_QUEUED "kurumi_")
    //  เสียงยิง/เปิดซาฟคิเอล/ติ๊ก เล่นฝั่ง client ตามจังหวะไฟปากกระบอกของแต่ละนัด (kurumiFx.js kurumiEventFx — เสียงยิงก่อนเสียงอื่น · ผู้ใช้ 2026-12-14)
    boardFx(engine, "fire", { id: p.id, bullet: key, n: z.n, to: ts.map((t) => t.id), at: p.pos ? { ...p.pos } : null, clip: big });
    const hit = [];
    const flash = (msg) => engine.log(`🕰️ ${p.name} ซาฟคิเอล ${z.n} ${z.name} — ${msg}`);

    if (key === "aleph" || key === "bet") {
      const fx = key === "aleph" ? "kuAleph" : "kuBet";
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        if (key === "aleph") engine.applyBuff(t, fx, PTS, BUFF_TURNS + 1);
        else if (!engine.applyDebuff(t, fx, PTS, BUFF_TURNS + 1)) continue;
        stampFrom(engine, t, fx);
        hit.push(t.id);
      }
      flash(hit.length ? `${ts.map((t) => t.name).join(", ")} ${key === "aleph" ? "เร่ง" : "หน่วง"}เวลา (เทิร์นหน้า)` : "พลาด");
    } else if (key === "gimmel") {
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        const n = engine.withEffectSource(p, () => burstDots(engine, t, GIMMEL_MAX));
        hit.push(t.id);
        flash(`${t.name} สถานะต่อเนื่องลงพร้อมกัน ${n} ครั้ง`);
      }
    } else if (key === "dalet") {
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        // ผู้ใช้ 2026-12-14: ย้อน "ทุกอย่าง" กลับเป็นต้นเทิร์นนี้ (ภาพ TimeLedger ของเทิร์นนี้) — ไม่มีบันทึก = เลือด/เกราะต้นเทิร์น
        const past = Ledger().playerAt(t.id, r);
        if (past && !t.summon) rewindOne(engine, t, past);
        else {
          const hp0 = t.roundStartHp, ar0 = t.roundStartArmor;
          if (hp0 != null && t.hp < hp0) t.hp = Math.min(engine.maxHpOf(t), hp0);
          if (ar0 != null && t.armor < ar0) t.armor = Math.min(engine.maxArmorOf(t), ar0);
        }
        hit.push(t.id);
        flash(`${t.name} ย้อนกลับไปต้นเทิร์นนี้`);
      }
    } else if (key === "hei") {
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        engine.applyBuff(t, "might", HEI_ATK, HEI_ATK_TURNS);
        engine.applyBuff(t, "kuHei", 1, HEI_DODGE_TURNS);
        hit.push(t.id);
      }
      flash(`${ts.map((t) => t.name).join(", ")} พลังโจมตี +${HEI_ATK} · หลบ 1 ครั้ง`);
    } else if (key === "vav") {
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        // ยิงซ้ำเป้าเดิมในเทิร์นเดียวกัน (ร่างหลัก + ร่างแยก) = ย้อนลึกขึ้นนัดละ 1 เทิร์น (ผู้ใช้ 2026-12-15)
        const n = t.kuVav && t.kuVav.round === r ? t.kuVav.n + 1 : 1;
        const past = t.summon ? null : pastOf(t.id, r - n, n > 1);
        if (!past || !past.alive || !past.pos) { flash(`${t.name} ไม่มีอดีตให้ย้อน`); continue; }
        rewindOne(engine, t, past);
        t.kuVav = { round: r, n };
        hit.push(t.id);
        flash(`${t.name} ย้อนกลับไปเมื่อ ${n} เทิร์นก่อน`);
      }
    } else if (key === "zayin") {
      for (const t of ts) {
        if (!lands(engine, p, t, z)) continue;
        engine.applyDebuff(t, "kuZayin", 1, 1);
        if (!((t.statuses.kuZayin || 0) > 0)) continue; // ต้านสถานะ
        const M = match();
        const side = lazyRequire("../server/duo").sideKey(t) || t.id;
        const idx = M.turnOrder.indexOf(side);
        if (idx > M.actorIndex) { M.turnOrder.splice(idx, 1); M.turnOrder.push(side); }
        if (lazyRequire("../server/pveMode").isPveMob(t)) t.summon.haltRound = r; // มอน Eos ไม่มีลำดับเดิน: หยุดเวลา = ข้ามตามอนของเทิร์นนี้
        hit.push(t.id);
        flash(`${t.name} เวลาหยุดนิ่ง — เดินท้ายสุด`);
      }
    } else if (key === "het") {
      const t = ts[0];
      if (!lands(engine, p, t, z)) { flash(`${t.name} หลบได้`); return ` — ${z.n} ${z.name}`; }
      const made = hetClones(engine, p, t);
      hit.push(t.id);
      flash(`ร่างแยกจากอดีตของ ${t.name} ${made.length} ตัว`);
      boardFx(engine, "het", { id: p.id, owner: t.id, clones: made.map((c) => ({ id: c.id, at: c.pos })) });
    } else if (key === "tet") {
      const ok = ts.filter((t) => lands(engine, p, t, z));
      if (ok.length === 2) {
        for (const t of ok) engine.applyBuff(t, "kuTet", 1, 1);
        ok[0].kuTetWith = ok[1].id; ok[1].kuTetWith = ok[0].id;
        hit.push(ok[0].id, ok[1].id);
        flash(`${ok[0].name} ⛓ ${ok[1].name} เชื่อมความเสียหาย`);
      } else flash("ไม่สำเร็จ — กระสุนพลาด");
    } else if (key === "yud") {
      const id = String(opts.form).split(":")[1];
      const d = engine.players[id];
      if (d && revive(engine, p, d)) {
        hit.push(d.id);
        flash(`${d.name} กลับจากความตาย 1 เทิร์น`);
        boardFx(engine, "yud", { id: p.id, target: d.id, at: d.pos ? { ...d.pos } : null });
      }
    } else if (big) {
      const forward = key === "yudAleph";
      const to = forward ? r + TIME_JUMP : Math.max(1, r - TIME_JUMP);
      engine.queueCutscene(p, CUT.zafkiel);
      engine.deferAfterCutscene(() => { timeScene(engine, p, forward ? "forward" : "rewind", r, to); engine.broadcastState(); });
      // โลกเปลี่ยนกลางฉาก (ลูกโลกบังกระดานอยู่) → ที่เหลือของฉาก = กระดานลงใหม่พร้อมผล
      engine.skillBeat(TIME_APPLY_SEC, () => {
        if (forward) {
          advanceWorld(engine, TIME_JUMP);
          st(p).cds.yudAleph = BIG_CD;
          engine.log(`🕰️ ${p.name} ซาฟคิเอล XI Yud Aleph — เวลาทั้งโลกเดินหน้า ${TIME_JUMP} เทิร์น (เทิร์น ${r} → ${roundOf(engine)})`);
          engine.skillBeat(TIME_SCENE_SEC - TIME_APPLY_SEC, () => { match().kurumiTime = null; });
        } else {
          rewindWorld(engine, p, to, TIME_SCENE_SEC - TIME_APPLY_SEC);
        }
      });
      flash(forward ? "เวลาทั้งโลกกำลังเดินหน้า" : "เวลาทั้งโลกกำลังย้อนกลับ");
    }
    return ` — ${z.n} ${z.name}`;
  },
  parrySkill(p, tier, opts) { return isKurumi(p) && tier === "secondary" && PARRY_BULLETS.has(formKey(opts && opts.form)); },
  skillLocks(engine, p) {
    if (!isKurumi(p)) return null;
    return { secondary: { cd: 0, locked: !passiveOn(p) || !readyN(st(p).special, roundOf(engine)) } };
  },
  kurumiState(engine, p, mine) {
    if (!isKurumi(p)) return undefined;
    const s = st(p), r = roundOf(engine);
    return {
      normal: s.normal.map((v) => leftOf(v, r)), special: s.special.map((v) => leftOf(v, r)),
      cds: { yudAleph: Math.max(0, s.cds.yudAleph || 0), yudBet: Math.max(0, s.cds.yudBet || 0) },
      crit: mine ? s.crit || 0 : undefined, refilled: s.refillRound === r, clone: !!p.summon,
      // ภาพตัวเต็มแทนหมาก (ผู้ใช้ 2026-12-14): ร่างหลัก = ท่าต่อสู้ · ร่างแยก Het = ท่ายกกระโปรง · Echo สวมร่าง = null (คงภาพ Echo)
      standee: p.summon ? IMG.clone : lazyRequire("./index").echo.baseId(p) === "echo" ? null : IMG.model,
    };
  },

  // ---------- เติมกระสุนด้วยแต้มสกิล (ปุ่มบนหน้าปัด) ----------
  charAction(engine, p, key, { tile } = {}) {
    if (!isKurumi(p) || key !== "kurumi:refill") return false;
    if (!engine.canAct(p)) return false;
    const s = st(p), r = roundOf(engine);
    const kind = tile && tile.x === 1 ? "special" : "normal"; // client ส่ง { x: 0|1 (ชนิด), y: ช่อง }
    const arr = s[kind];
    const i = tile && Number.isInteger(tile.y) ? tile.y : arr.findIndex((v) => v > r);
    if (!(i >= 0 && i < arr.length) || arr[i] <= r) return false;
    const cost = kind === "special" ? REFILL_SPECIAL : REFILL_NORMAL;
    if ((p.skillPoints || 0) < cost) return false;
    if (kind === "special" && s.refillRound === r) return false;
    p.skillPoints -= cost;
    arr[i] = 0;
    if (kind === "special") s.refillRound = r;
    engine.sfx(SFX.refill);
    engine.log(`🔫 ${p.name} เติมนัด${kind === "special" ? "พิเศษ" : "ปกติ"} (−${cost} แต้ม)`);
    engine.broadcastState();
    return true;
  },

  // ---------- ผลบนเป้า (ฮุค broadcast) ----------
  speedShift(engine, p) {
    let n = 0;
    if (fxOn(engine, p, "kuAleph")) n += PTS;
    if (fxOn(engine, p, "kuBet")) n -= PTS;
    return n;
  },
  movShift(engine, p) {
    let n = 0;
    if (fxOn(engine, p, "kuAleph")) n += MOV;
    if (fxOn(engine, p, "kuBet")) n -= MOV;
    return n;
  },
  parryLocked(engine, t) {
    if (!t || !((t.statuses && t.statuses.kuZayin) || 0)) return false;
    delete t.statuses.kuZayin; // ปัดไม่ได้ครั้งนี้ — ถูกโจมตีแล้วหลุด (ยังเดินท้ายสุด)
    return true;
  },
  onDamageDealt(engine, src, t) {
    if (t && t.statuses && (t.statuses.kuZayin || 0) > 0 && src && src.id !== t.id) delete t.statuses.kuZayin;
  },
  dodgeSure(engine, t) { return ((t && t.statuses && t.statuses.kuHei) || 0) > 0; }, // หน้าคาดการณ์: หลบแน่นอน (ไม่ใช้ผล)
  grantedDodge(engine, t) {
    if (!t || !((t.statuses && t.statuses.kuHei) || 0)) return null;
    delete t.statuses.kuHei;
    if (t.statusAmt) delete t.statusAmt.kuHei;
    return { name: "Hei (เฮย์)", img: IMG.dial };
  },
  onUnitDamaged(engine, p) {
    if (sharing) return;
    const o = tetPartner(engine, p);
    if (!o) return;
    sharing = true;
    try {
      o._statusDamage = !!p._statusDamage;
      // แบ่งเท่ากันเป๊ะ: ไม่มีธาตุของการตี (ปฏิกิริยาซ้ำ) · ต้นตอที่เป็นพวกเดียวกับอีกคน = ลงแบบไม่มีต้นตอ
      const src = match().effectSourceId && engine.players[match().effectSourceId];
      engine.withEffectSource(src && !engine.sameTeam(src, o) ? src : null, () => engine.withElement(null, () => engine.dealMixed(o, 1)));
      o._statusDamage = false;
      if (o.alive && o.hp <= 0) { engine.instantDeath(o); if (!o.alive) o.pos = null; }
    } finally { sharing = false; }
  },
  // คนที่ Yud เรียกมา: เล็ง/ทำร้าย/ใส่ดีบัฟคุรุมิ (และร่างแยกของเธอ) ไม่ได้ทุกทาง · ตีคนอื่นได้ตามปกติ (ผู้ใช้ 2026-12-15)
  cannotTarget(engine, p, t) { return yudOwned(p, t); },
  untouchable(engine, p) { return yudOwned(match().effectSourceId && engine.players[match().effectSourceId], p); },
  blocksAttack(engine, p, attacker) {
    if (!isKurumi(p) || !attacker || !attacker.kuYud || attacker.kuYud.by !== p.id) return null;
    return { name: "Yud (ยุด)", img: IMG.dial };
  },
  adjustIncomingDamage(engine, p, n) {
    if (!isKurumi(p)) return n;
    const src = match().effectSourceId && engine.players[match().effectSourceId];
    if (src && src.kuYud && src.kuYud.by === p.id) return 0;
    return n;
  },

  // ---------- จบเทิร์น: ร่างแยกหมดเวลา · คนที่ยืมเวลามาตายอีกครั้ง ----------
  onEndTurn(engine) {
    const r = roundOf(engine);
    for (const u of Object.values(engine.players)) {
      if (!isKurumi(u) || !u.kurumi) continue;
      for (const k of ["yudAleph", "yudBet"]) if ((u.kurumi.cds[k] || 0) > 0) u.kurumi.cds[k]--;
    }
    for (const c of clonesOf(engine)) if (c.summon.until != null && r >= c.summon.until) engine.summon.remove(c);
    for (const d of Object.values(engine.players)) if (d.kuYud && r >= d.kuYud.until) yudDie(engine, d);
    for (const t of Object.values(engine.players)) if (t.kuTetWith && !((t.statuses && t.statuses.kuTet) || 0)) t.kuTetWith = null;
  },
  onDeath(engine, p) {
    if (!p || p.summon) return;
    // เจ้าของร่างแยก Het ตาย (คุรุมิเอง หรือคนที่ถูกยิง Het ใส่) = ร่างแยกของคนนั้นหายพร้อมกัน (ผู้ใช้ 2026-12-14)
    //  คนที่ยืมเวลามา (Yud) อยู่ต่อจนหมดเวลาของตัวเอง
    for (const c of clonesOf(engine, p.id)) engine.summon.remove(c);
  },

  // ---------- เพลงย้อน/ไปข้างหน้า (เล่นครั้งเดียวจนจบ · ทับเพลงตัวละครอื่น) ----------
  skillMusic(engine, p) {
    const m = match().kurumiMusic;
    if (!m || Date.now() > m.until) return null;
    return { music: "kurumi_time", at: 1e15 + m.seq };
  },

  // ---------- ผลที่ตัดได้ (รากฐานจิตของเรียวกิ · Echo คืนร่าง) ----------
  severables(engine, p) {
    if (!isKurumi(p)) return [];
    const out = [];
    for (const c of clonesOf(engine).filter((u) => u.summon.by === p.id)) {
      out.push({ key: `het:${c.id}`, label: `Het — ${c.name}`, at: 0, cancel() { engine.summon.remove(c); } });
    }
    for (const d of Object.values(engine.players)) {
      if (d.kuYud && d.kuYud.by === p.id) out.push({ key: `yud:${d.id}`, label: `Yud — ${d.name}`, at: d.kuYud.at || 0, cancel() { yudDie(engine, d); } });
    }
    return out;
  },
};

// ---------- Yud Bet: ย้อนทั้งแมตช์ ----------
//  ภาพของเทิร์น to (TimeLedger — จดก่อน roundNumber++) → restore → เริ่มเทิร์น to ใหม่ (dealRound) · ตาเดิมไม่กลับมา (match.flowAbort)
function rewindWorld(engine, p, to, waitSec = 0.4) {
  const M = match();
  const e = rewindEntry(to);
  const from = roundOf(engine);
  if (!e) { engine.log(`🕰️ ${p.name} Yud Bet — ไม่มีอดีตให้ย้อน`); return; }
  const deckNow = { centralDeck: M.centralDeck, discardPile: M.discardPile }; // กองกลางไม่ย้อน — นับต่อจากตอนนี้ (ผู้ใช้ 2026-12-15)
  const timeSeq = M.kurumiTimeSeq, music = M.kurumiMusic, scene = M.kurumiTime;
  // คูลดาวน์ XI/XII ของคุรุมิทุกตัวไม่ย้อน (นับเฉพาะเทิร์นที่เล่นจริง)
  const keepCds = {};
  for (const u of Object.values(M.players)) if (isKurumi(u) && !u.summon && u.kurumi) keepCds[u.id] = { ...u.kurumi.cds };
  // ยูนิตที่ถูกเรียกหายหมด (ระเบียนร่างแยกมี getter ร่วมกับเจ้าของ — ย้อนตรงๆ ไม่ได้)
  for (const u of Object.values(M.players)) if (u.summon) delete M.players[u.id];
  const snap = TimeStop().clonePlain(e.snap);
  // ยูนิตของสนาม (มอน Eos · วาฬ) ย้อนกลับมาด้วย — เดิมหายทั้งแผนที่
  for (const [id, s] of Object.entries(snap.players)) if (s.summon && (s.summon.kind === "eosMob" || s.summon.whaleProxy)) M.players[id] = { connected: true, socketId: null, sessionToken: null, ...s };
  TimeStop().restore(snap);
  Object.assign(M, deckNow);
  Deck().reconcile();
  M.kurumiTimeSeq = timeSeq; M.kurumiMusic = music; M.kurumiTime = scene;
  // คูลดาวน์ Yud Bet ไม่ย้อน: ${BIG_CD} เทิร์นนับจากเทิร์นที่ย้อนไปถึง
  for (const [id, cds] of Object.entries(keepCds)) if (M.players[id] && isKurumi(M.players[id])) st(M.players[id]).cds = cds;
  if (M.players[p.id] && isKurumi(M.players[p.id])) st(M.players[p.id]).cds.yudBet = BIG_CD;
  engine.log(`🕰️ ${p.name} ย้อนจากเทิร์น ${from}`);
  lazyRequire("../server/possess").clearAll();
  engine.log(`🕰️ ${p.name} ซาฟคิเอล XII Yud Bet — ทั้งโลกย้อนกลับไปเทิร์น ${e.round}`);
  M.flowAbort = true;
  M.gameState = "TRANSITION";
  const timers = lazyRequire("../server/timers"); // เรียกผ่านโมดูล (เทสต์แทนตัวจับเวลาได้)
  timers.clearPhaseTimer();
  timers.startPhaseTimer(Math.max(0.4, waitSec), () => { match().kurumiTime = null; lazyRequire("../server/phases/draw").dealRound(); }); // รอฉากลูกโลกจบก่อนเริ่มเทิร์น · ตัวจับเวลาของเฟส (ล้างได้ · ไม่ค้างในเทสต์)
}
module.exports.rewindWorld = rewindWorld;
module.exports.advanceWorld = advanceWorld;
