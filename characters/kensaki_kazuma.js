// ============================================================
//  เคนซากิ คาซุมะ (Kamen Rider Blade) — ยาก · id "kensaki_kazuma"
//  กติกาที่ผู้ใช้ตัดสิน GRID_PLAN §7.19 (2026-10-25 — "ใช้ค่าที่แนะนำทุกข้อ") · เอฟเฟกต์ client/src/board/kazumaFx.js
//
//  ค่าพื้นฐาน 7/3/1 · เดิน 4 · ตีปกติระยะ [1, 2] (ผู้ใช้ปรับ 2026-10-25 — เดิม [1, 1])
//  ช่างหัวมันสิ (ติดตัว · ผู้ใช้เพิ่ม 2026-10-25): ร่าง Blade ตีปกติ 1 ครั้ง แต้มสกิล +1 (afterStrike) ·
//    ตีปกติที่ไม่มีผลการ์ดค้าง (ไม่ได้ Rouze — กองการ์ด/ท่าที่ผสมไว้แต่ยังไม่กดไม่นับ) คริ 50% (critPct) · ติดคริ = คลิป "มือเปล่าติดคริ" ก่อนฉากตีทุกครั้ง
//  แปลงร่าง/คืนร่าง (พื้นฐาน · 0 แต้ม · 1 ครั้งต่อเทิร์น · ไม่กินโควตา · กดแล้วยังเดินได้):
//    ร่าง Blade — จบเทิร์นแต้มสกิล +2 · ร่าง King +3 (ปกติ +1 · ฮุค skillRegen)
//    ร่างมนุษย์ (ค่าเริ่มต้น) — อยู่ร่างมนุษย์ครบ 2 เทิร์นติดกัน ฟื้นพลังชีวิต 2 (นับจบเทิร์น · แปลงร่าง = นับใหม่)
//  Blay Rouzer (รอง · ปุ่ม 9 การ์ด · ใบละ 2 แต้ม · เฉพาะร่าง Blade · ไม่กินโควตา · กดแล้วยังเดินได้):
//    เลือกได้ 3 ใบต่อเทิร์น · ในกองมีได้ไม่เกิน 3 ชนิด · ใบซ้ำซ้อนผลเป็นเท่า · กองค้างข้ามเทิร์นจนกด Rouze · ยกเลิกการ์ดไม่ได้
//    TACKLE กับ MAGNET อยู่กองเดียวกันไม่ได้ (ผลักออกแล้วดึงกลับหักล้างกัน)
//    ครบสูตรใหม่ = ทับท่าที่เซ็ตไว้ (ครบหลายสูตรพร้อมกัน = สูตรที่ใช้การ์ดมากกว่า) · เสียง: การ์ด → ชื่อท่าที่ผสมได้ (client เล่นต่อคิว)
//  Rouze (ท่าไม้ตาย · 0 แต้ม · กินโควตา · กดแล้วยังเดินได้ · ใช้การ์ดทั้งกอง):
//    ไม่ครบสูตร → การ์ดเสริมตีปกติครั้งถัดไปในตาเดินนี้ (SLASH พลังโจมตี +1 · BEAT ตีกว้าง +2 (1 ใบ = 3) · TACKLE ผลัก 1 ชนเสีย 1 ·
//      KICK ระยะตี +1 · THUNDER ช็อต 1 · MAGNET ดึงเข้าประชิด · TIME ตาเดินถัดไปของเป้า −10 วิ (เหลือไม่ต่ำกว่า 15) ·
//      MACH ระยะเดิน +1 ตาเดินนี้ · METAL กันการโจมตีทั้งก้อน 1 ครั้งจนจบเทิร์น) — ตีแล้วหรือจบตา = หาย
//    Lightning Blast (KICK + THUNDER) → ตีปกติครั้งถัดไปในตาเดินนี้: ระยะ 1–3 · 1 คน · ดาเมจ 2 ตายตัว + ช็อต 2
//    Lightning Slash (SLASH + THUNDER) → ตีปกติครั้งถัดไปในตาเดินนี้: แนว 3×1 โดนทุกคน · ดาเมจ 2 ตายตัว + ช็อต 1
//    Lightning Sonic (KICK + THUNDER + MACH) → ทันที: เลือกทิศ พุ่งไกลสุด 4 ช่อง หยุดหน้าศัตรูคนแรก · ดาเมจ 4 + ช็อต 1 ·
//      ศัตรูกระเด็น 2 ช่อง ชนเสียเพิ่ม 1
//    การ์ดที่เกินสูตร (ผู้ใช้ปรับ 2026-10-25): เสริมท่า Lightning เท่าผลปกติของการ์ดใบนั้น (SLASH ดาเมจ +1 · KICK ระยะ/ระยะพุ่ง +1 ·
//      BEAT กว้าง +2 · THUNDER ช็อต +1 · TACKLE ผลัก +1 · MAGNET ดึง · TIME −10 วิ · MACH เดิน +1 (Sonic: ระยะพุ่ง +1) · METAL กัน 1 ครั้ง)
//      เพดานดาเมจของท่า: 2 ใบ (Blast/Slash) ไม่เกิน 4 · 3 ใบ (Sonic) ไม่เกิน 5 (ชนจากการผลักไม่นับในเพดาน)
//    คลิปท่า Lightning เล่นตอนท่านั้นโดน (Blast/Slash = ก่อนฉากตีปกติที่ไม่หลบ · Sonic = ชนแล้วไม่หลบ → คลิปแล้วผลลง)
//
//  Claude ตัดสินเอง (GRID_PLAN §7.19): คืนร่างมนุษย์ = ผลการ์ดที่ Rouze ค้างไว้หาย (METAL ยังอยู่) · กองการ์ดไม่หายตอนคืนร่าง ·
//    Sonic หลบได้ (ทอยหลบแบบสกิล) · ดาเมจสกิลบวกเปราะบาง/คุ้มครองลดได้ · คริ 50% ใช้ได้ทั้งสองร่าง ·
//    รูปปุ่มท่าไม้ตาย = เฟรมจากคลิปของผู้ใช้ · คลิปแปลงร่างเต็มครั้งแรกต่อเกม (ผู้ใช้สั่ง "เล่นครั้งเดียว") ครั้งต่อไปการ์ดแจ้งเตือน ·
//    BEAT ในท่า Lightning = ตีกรอบแทนแนว · Sonic + BEAT = ทุกศัตรูในแถวขวางกว้าง 1+2n ที่ช่องชนโดนด้วย
//
//  King Form (ผู้ใช้ตัดสิน 2026-11-05 · GRID_PLAN §7.19.1): เลือกการ์ดสะสมอัตราผสาน 5 → Evolution 1 ครั้งต่อเกม (useSkill basic form "evolution")
//    ตอนแปลงพลังชีวิตฟื้นเต็ม · พลังโจมตี 2 · เพดานเกราะ +3 (เกราะปัจจุบันไม่เพิ่ม) · เดิน 3 · การ์ด 5 ใบ/เทิร์น ใบละ 1 แต้ม ไม่จำกัดชนิด · การ์ดเพิ่ม 7 ใบ · เพดาน Lightning +1
//    อยู่ 5 เทิร์น → คลิปคืนร่าง + ร่างมนุษย์ + ฟื้นพลังชีวิต 2 + สตั้นตัวเอง 1 เทิร์น
//    Straight Flush (SLASH BEAT TACKLE KICK THUNDER): คลิปตอนกด · ตีปกติครั้งถัดไปในตาเดินนี้ ×2 (เพดาน 6)
//    Four Card (THUNDER TORNADO FIRE BLIZZARD EVOLUTION): พุ่ง 5 ช่อง · ดิบ 2 ลดเกราะก่อน · ช็อต 1 ผลัก 1 ลุกไหม้ 2 เชื่องช้า 2 เลือดไหล 1
//    Royal Straight Flush (TIME FUSION ABSORB EVOLUTION CHANGE): คลื่นดาบ 4×3 · ดาเมจ 6 ลดเกราะก่อน · ทอยหลบรายคน · แล้วกลับร่าง Blade
// ============================================================
const lazyRequire = require("../server/lazyRequire")(require);
const Board = require("../server/board");
const PassiveSeal = require("../server/passiveSeal");

const ID = "kensaki_kazuma";
const DIR = "/characters/kensaki_kazuma";
const IMG = {
  base: `${DIR}/kazuma.webp`,
  blade: `${DIR}/kazuma_blade.webp`,
  beltOff: `${DIR}/kazuma_belt_off.webp`,
  beltOn: `${DIR}/kazuma_belt_on.webp`,
  card: (k) => `${DIR}/cards/kazuma_card_${k}.webp`,
  ult: (k) => `${DIR}/kazuma_ult_${k}.webp`,
  king: `${DIR}/kazuma_king.webp`,
};
const VIDEO = {
  crit: `${DIR}/kazuma_crit.mp4`,
  henshin: `${DIR}/kazuma_henshin.mp4`,
  combo: (k) => `${DIR}/kazuma_lightning_${k}.mp4`,
  king: `${DIR}/kazuma_king_henshin.mp4`,
  deform: `${DIR}/kazuma_king_deform.mp4`,
  straight: `${DIR}/kazuma_king_straight.mp4`,
  four: `${DIR}/kazuma_king_four.mp4`,
  royal: `${DIR}/kazuma_king_royal.mp4`,
};
const CUT = {
  crit: "kazumaCrit", henshin: "kazumaHenshin", blast: "kazumaBlast", slash: "kazumaSlash", sonic: "kazumaSonic",
  king: "kazumaKing", deform: "kazumaDeform", straight: "kazumaStraight", four: "kazumaFour", royal: "kazumaRoyal",
};
const PASSIVE = "ช่างหัวมันสิ";
const CRIT_PCT = 50;
const FX = "kazumaFx"; // socket event (client/src/board/kazumaFx.js)
const SFX = {
  card: (k) => `kazuma_card_${k}`, // รูดการ์ด → ชื่อการ์ด → รูดการ์ดผ่าน (ไฟล์เดียว · client เล่นต่อคิว)
  open: "kazuma_open",             // เปิดแผงการ์ด (client เล่นเองตอนกดปุ่มสกิลรอง)
  pass: "kazuma_pass",
  combo: (k) => `kazuma_lightning_${k}`,
  // เสียงเหตุการณ์บนกระดาน (สังเคราะห์ — .claude/plans/kazuma-sfx.py) · ตีปกติ kazuma_atk_* (attackSound)
  henshin: "kazuma_henshin_fx", unhenshin: "kazuma_unhenshin", rouze: "kazuma_rouze", metal: "kazuma_metal", heal: "kazuma_heal",
  dash: "kazuma_sonic_dash", sonicHit: "kazuma_sonic_hit", crash: "kazuma_crash", magnet: "kazuma_magnet",
  wave: "kazuma_king_wave", fourHit: "kazuma_king_four_hit",
};

const HP = 7;
const ARMOR = 3;
const MOV = 4;
const BASE_RANGE = [1, 2];  // ตีปกติไม่ใช้การ์ด (ผู้ใช้ปรับ 2026-10-25 — เดิม [1, 1])
const CARD_COST = 2;
const PICKS_PER_TURN = 3;
const MAX_TYPES = 3;
const BLADE_REGEN = 2;       // จบเทิร์น (ปกติ 1)
const STRIKE_SP = 1;
const HUMAN_TURNS = 2;     // ผู้ใช้ปรับ 2026-10-25 (เดิม 3)
const HUMAN_HEAL = 2;
const TIME_CUT = 10;
const TIME_MIN = 15;
const BLAST = { range: [1, 3], dmg: 2, shock: 2 };
const SLASH = { range: [1, 3], dmg: 2, shock: 1 };
const SONIC = { len: 4, dmg: 4, shock: 1, push: 2, crash: 1 };
const COMBO_CAP = { blast: 4, slash: 4, sonic: 5 }; // เพดานดาเมจของท่ารวมโบนัสการ์ดที่เกินสูตร (2 ใบ = 4 · 3 ใบ = 5)
const KING = { need: 5, turns: 5, picks: 5, cost: 1, armor: 3, mov: 3, atk: 1, heal: 2, stun: 1, capUp: 1, regen: 3 };
const STRAIGHT = { mult: 2, cap: 6 };
const FOUR = { len: 5, dmg: 2, shock: 1, push: 1, crash: 1, burn: 2, slow: 2, bleed: 1 };
const ROYAL = { len: 4, width: 3, dmg: 6 };
const KING_CRIT = 20; // ♠K ต่อใบ
const METAL_STATUS = "kazumaMetal"; // ป้ายสถานะ (เทิร์นที่เหลือ — ลดเองตอนจบเทิร์น) · ครั้งที่เหลือ = s.metal
// จังหวะพักให้กระดานเล่นเอฟเฟกต์ (ต้องไม่สั้นกว่า KAZUMA_FX ใน client/src/board/kazumaFx.js)
const DASH_STEP = 0.09;
const BEAT = { dashPad: 0.35, sonicHit: 0.7, wave: 0.95, fourHit: 0.6 };

const CARDS = {
  slash: { name: "SLASH", desc: "ตีปกติ พลังโจมตี +1" },
  beat: { name: "BEAT", desc: "ตีปกติกว้างขึ้นข้างละ 1 ช่อง" },
  tackle: { name: "TACKLE", desc: "ตีโดน ผลักเป้า 1 ช่อง · ชนเสียหายเพิ่ม 1" },
  kick: { name: "KICK", desc: "ระยะตี +1" },
  thunder: { name: "THUNDER", desc: "ตีโดน ติดช็อต 1 เทิร์น" },
  metal: { name: "METAL", desc: "กันการโจมตีของศัตรูทั้งก้อน 1 ครั้ง (จนจบเทิร์น)" },
  magnet: { name: "MAGNET", desc: "ตีโดน ดึงเป้าเข้าประชิด" },
  mach: { name: "MACH", desc: "ระยะเดิน +1 ตาเดินนี้" },
  time: { name: "TIME", desc: `ตีโดน ตาเดินถัดไปของเป้าเหลือเวลาน้อยลง ${TIME_CUT} วินาที` },
};
const CARD_KEYS = Object.keys(CARDS);
// การ์ดเฉพาะร่าง King (GRID_PLAN §7.19.1) · เสียง = รูด + ชื่อการ์ด (คีย์ kazuma_card_* ต่อคิวเหมือนการ์ดเดิม)
const KING_CARDS = {
  jack: { name: "FUSION", desc: "ตีโดน แต้มสกิล +1" },
  queen: { name: "ABSORB", desc: "ตีโดน ฟื้นเกราะ 1" },
  king: { name: "EVOLUTION", desc: `อัตราคริติคอล +${KING_CRIT}%` },
  ace: { name: "CHANGE", desc: "ตอน Rouze ล้างสถานะผิดปกติของตัวเอง 1 อย่าง" },
  fire: { name: "FIRE", desc: "ตีโดน ติดลุกไหม้ 1" },
  tornado: { name: "TORNADO", desc: "ตีโดน ตัวเองได้หลบหลีก 1 เทิร์น" },
  blizzard: { name: "BLIZZARD", desc: "ตีโดน ติดเชื่องช้า 1 เทิร์น" },
};
const KING_KEYS = Object.keys(KING_CARDS);
const ALL_CARDS = { ...CARDS, ...KING_CARDS };
const EXCLUSIVE = { tackle: "magnet", magnet: "tackle" };
const COMBOS = {
  royal: { name: "Royal Straight Flush", cards: ["time", "jack", "queen", "king", "ace"], img: IMG.ult("royal"), king: true,
    desc: `เลือกทิศ: คลื่นดาบ ${ROYAL.len}×${ROYAL.width} · ความเสียหาย ${ROYAL.dmg} (ลดเกราะก่อน · หลบได้) · แล้วกลับร่าง Blade` },
  straight: { name: "Straight Flush", cards: ["slash", "beat", "tackle", "kick", "thunder"], img: IMG.ult("straight"), king: true,
    desc: `ตีปกติครั้งถัดไปในตาเดินนี้ ความเสียหาย ×${STRAIGHT.mult} (ไม่เกิน ${STRAIGHT.cap})` },
  four: { name: "Four Card", cards: ["thunder", "tornado", "fire", "blizzard", "king"], img: IMG.ult("four"), king: true,
    desc: `เลือกทิศ: พุ่งไกลสุด ${FOUR.len} ช่อง หยุดหน้าศัตรูคนแรก · ความเสียหาย ${FOUR.dmg} ตายตัว (ลดเกราะก่อน · หลบได้) · ช็อต ${FOUR.shock} · ผลัก ${FOUR.push} · ลุกไหม้ ${FOUR.burn} · เชื่องช้า ${FOUR.slow} · เลือดไหล ${FOUR.bleed} เทิร์น` },
  sonic: { name: "Lightning Sonic", cards: ["kick", "thunder", "mach"], img: IMG.ult("sonic"),
    desc: `เลือกทิศ: พุ่งไกลสุด ${SONIC.len} ช่อง หยุดหน้าศัตรูคนแรก · ความเสียหาย ${SONIC.dmg} (ลดเกราะก่อน · หลบได้) + ช็อต ${SONIC.shock} เทิร์น · ศัตรูกระเด็น ${SONIC.push} ช่อง ชนเสียหายเพิ่ม ${SONIC.crash} · การ์ดที่เกินสูตรเสริมท่า (ดาเมจไม่เกิน ${COMBO_CAP.sonic})` },
  blast: { name: "Lightning Blast", cards: ["kick", "thunder"], img: IMG.ult("blast"),
    desc: `ตีปกติครั้งถัดไปในตาเดินนี้: ระยะ ${BLAST.range[0]}–${BLAST.range[1]} · ความเสียหาย ${BLAST.dmg} ตายตัว + ช็อต ${BLAST.shock} เทิร์น · การ์ดที่เกินสูตรเสริมท่า (ดาเมจไม่เกิน ${COMBO_CAP.blast})` },
  slash: { name: "Lightning Slash", cards: ["slash", "thunder"], img: IMG.ult("slash"),
    desc: `ตีปกติครั้งถัดไปในตาเดินนี้: แนว ${SLASH.range[1]}×1 โดนทุกคนในแนว · ความเสียหาย ${SLASH.dmg} ตายตัว + ช็อต ${SLASH.shock} เทิร์น · การ์ดที่เกินสูตรเสริมท่า (ดาเมจไม่เกิน ${COMBO_CAP.slash})` },
};
const COMBO_KEYS = Object.keys(COMBOS);
const LINE = Board.LINE_DIRS;

const isKazuma = (p) => !!p && p.characterId === ID && (!p.summon || p.summon.full);
const kingOn = (p) => isKazuma(p) && !!(p.kazuma && p.kazuma.king);
const comboCap = (p, c) => COMBO_CAP[c] + (kingOn(p) ? KING.capUp : 0);
// ฮุคที่ไม่ได้รับ engine อ่านเลขเทิร์นจาก engine กลาง (require ตอนเรียก — กันวน)
function eng() { return lazyRequire("../server/engine").engine; }
function fresh() {
  return {
    blade: false, formAt: 0, formRound: 0, // ร่าง Blade · ลำดับตอนแปลง (severables) · เทิร์นที่กดแปลง/คืนร่างล่าสุด
    humanTurns: 0,                         // จบเทิร์นในร่างมนุษย์ติดกันกี่เทิร์น
    hand: [],                              // กองการ์ด [{ k, n }] ตามลำดับชนิดที่ได้มา
    handAt: 0,
    combo: null, comboAt: 0,               // ท่าที่เซ็ตไว้ (ครบสูตรล่าสุด)
    pickRound: 0, picks: 0,                // เลือกการ์ดไปกี่ใบในเทิร์น pickRound
    armed: null,                           // ผลที่ Rouze แล้วรอตีปกติ { kind: "cards"|"blast"|"slash", cards, round, at }
    metal: 0, metalAt: 0, blockKey: null,  // METAL: กันได้อีกกี่ครั้ง · คีย์การโจมตีที่กำลังกัน
    fusion: 0, king: false, kingUsed: false, kingLeft: 0, kingAt: 0, // อัตราผสาน · ร่าง King (blade ยังเป็น true) · ใช้ไปแล้ว · เทิร์นที่เหลือ · ลำดับตอนแปลง
  };
}
function st(p) { return p.kazuma || (p.kazuma = fresh()); }
const bladeOn = (p) => isKazuma(p) && !!st(p).blade;
const countOf = (s, k) => { const h = s.hand.find((c) => c.k === k); return h ? h.n : 0; };
const handSize = (s) => s.hand.reduce((a, c) => a + c.n, 0);
const picksMax = (s) => (s.king ? KING.picks : PICKS_PER_TURN);
const picksLeft = (s, round) => (s.pickRound === round ? Math.max(0, picksMax(s) - s.picks) : picksMax(s));
const canEvolve = (s) => s.blade && !s.king && !s.kingUsed && s.fusion >= KING.need;
// ผลที่ Rouze ค้างไว้ของตาเดินนี้ (เทิร์นเดียวกัน · ร่าง Blade)
function armedOf(p) {
  if (!bladeOn(p)) return null;
  const a = st(p).armed;
  return a && a.round === eng().roundNumber ? a : null;
}
// การ์ดที่เสริมการตี: ไม่ครบสูตร = ทั้งกอง · ท่า Lightning = ใบที่เกินสูตร
const armedCards = (p) => { const a = armedOf(p); return a ? a.cards || {} : null; };
const cardN = (p, k) => { const c = armedCards(p); return (c && c[k]) || 0; };
const comboArmed = (p) => { const a = armedOf(p); return a && a.kind !== "cards" ? a.kind : null; };

function fx(engine, p, kind, extra) {
  engine.boardFx(FX, { kind, id: p.id, color: engine.colorOf(p), ...(p.pos ? { at: { ...p.pos } } : {}), size: engine.sizeOf(p), ...extra });
}
function attackKey(engine, src) {
  return `${src.id}|${engine.roundNumber}|${engine.actorId || ""}|${engine.commandSeq}`;
}
const vit = (t) => (t.hp || 0) + (t.armor || 0) + (t.shield || 0) + (t.tempHp || 0);
const guardOf = (engine, t) => ((t.statuses && t.statuses.guard) || 0) > 0 ? (engine.statusAmtOf(t, "guard") || 1) : 0;
// ดาเมจจากสกิล: คุ้มครองลด · เปราะบางเพิ่ม · เกราะก่อน · ตายได้ → ที่ลงจริง
function hurt(engine, p, t, n, reason) {
  t.wasAttacked = true;
  const dmg = Math.max(0, n - guardOf(engine, t)) + engine.statusAmtOf(t, "fragile");
  const before = vit(t);
  engine.dealMixed(t, dmg);
  engine.resolveDamageAftermath(t);
  const dealt = Math.max(0, before - vit(t));
  engine.log(`⚡ ${p.name} ${reason} → ${t.name} -${dealt} (ลดเกราะก่อน)`);
  if (!t.alive) { t.pos = null; engine.log(`💀 ${t.name} เลือดจริงหมด ตกรอบ!`); }
  return dealt;
}
function shock(engine, t, turns) {
  if (!t || !t.alive) return null;
  return engine.applyShock(t, turns) ? `ช็อต ${turns}` : "ช็อต — ต้านได้";
}

// ---------- ร่าง ----------
function setForm(engine, p, blade, why, quiet = false) {
  const s = st(p);
  if (s.blade === blade) return;
  s.blade = blade;
  s.humanTurns = 0;
  if (blade) s.formAt = engine.severStamp();
  else if (s.armed) { s.armed = null; engine.log(`🃏 ผลการ์ดที่ Rouze ไว้ของ ${p.name} หายไป`); }
  if (p.alive && p.pos) fx(engine, p, blade ? "henshin" : "unhenshin", { why });
  // quiet = กำลังจะมีคลิป · แปลงร่างครั้งแรกของเกมก็มีคลิป (ห้ามเสียงตัดหน้า) · ครั้งต่อไปไม่มีคลิป = เล่นเสียงนี้แทน
  const firstClip = blade && why === "skill" && !(p.cutsceneShown && p.cutsceneShown[CUT.henshin]);
  if (p.alive && !quiet && !firstClip) engine.sfx(blade ? SFX.henshin : SFX.unhenshin);
  // คลิปแปลงร่าง: เต็มครั้งแรกต่อเกม · ครั้งต่อไปการ์ดแจ้งเตือน (triggerCutscene)
  if (blade && why === "skill" && p.alive) engine.triggerCutscene(p, CUT.henshin);
  engine.log(blade ? `🪲 ${p.name} Turn Up — แปลงร่างเป็น Kamen Rider Blade` : `🔙 ${p.name} ${why === "sever" ? "ถูกตัดร่าง — " : ""}คืนร่างมนุษย์`);
}

// ---------- Blay Rouzer ----------
// สูตรที่ครบด้วยกองนี้ (สูตรของร่าง King ใช้ได้เฉพาะร่าง King)
const satisfied = (s) => COMBO_KEYS.filter((k) => (!COMBOS[k].king || s.king) && COMBOS[k].cards.every((c) => countOf(s, c) > 0));
const longest = (list) => [...list].sort((a, b) => COMBOS[b].cards.length - COMBOS[a].cards.length)[0] || null;
// การ์ดใบนี้เลือกได้ไหม (ไม่สนแต้ม/ตาเดิน) → null = ได้ · สตริง = เหตุผล (log/ทดสอบ)
function cardBlock(p, k, round) {
  const s = st(p);
  if (!ALL_CARDS[k]) return "card";
  if (!s.blade) return "human";
  if (KING_CARDS[k] && !s.king) return "king";
  if (picksLeft(s, round) <= 0) return "picks";
  if (!s.king && !countOf(s, k) && s.hand.length >= MAX_TYPES) return "types";
  if (EXCLUSIVE[k] && countOf(s, EXCLUSIVE[k]) > 0) return "exclusive";
  return null;
}
function pickCard(engine, p, k) {
  const s = st(p), r = engine.roundNumber;
  const had = new Set(satisfied(s));
  const cur = s.hand.find((c) => c.k === k);
  if (cur) cur.n += 1; else s.hand.push({ k, n: 1 });
  if (handSize(s) === 1) s.handAt = engine.severStamp();
  if (s.pickRound !== r) { s.pickRound = r; s.picks = 0; }
  s.picks += 1;
  if (!s.kingUsed) s.fusion = Math.min(KING.need, s.fusion + 1);
  // ครบสูตรใหม่ = ทับท่าที่เซ็ตไว้ · ครบหลายสูตรพร้อมกัน = สูตรที่ใช้การ์ดมากกว่า
  const fresh = satisfied(s).filter((c) => !had.has(c));
  if (fresh.length) {
    s.combo = longest(fresh);
    s.comboAt = engine.severStamp();
    engine.log(`⚡ ${p.name} ผสมการ์ดได้ ${COMBOS[s.combo].name}`);
  }
  fx(engine, p, "card", { card: k, combo: fresh.length ? s.combo : null });
  // เสียง: รูดการ์ด → ชื่อการ์ด → รูดผ่าน แล้วชื่อท่าที่ผสมได้ (client เล่นต่อคิว — audio.js SFX_QUEUED)
  engine.sfx(SFX.card(cardVoice(s, k)));
  if (fresh.length) engine.sfx(SFX.combo(s.combo));
  engine.log(`🃏 ${p.name} ${s.king ? "ร่างคิง" : "Blay Rouzer"} — ${ALL_CARDS[k].name} (${countOf(s, k)} ใบ)`);
}
// ร่าง King เรียกไพ่แบบโป๊กเกอร์: TIME = "Spade Ten" · THUNDER ในกองสี่ดอก = "Spade Card"
function cardVoice(s, k) {
  if (!s.king) return k;
  if (k === "time") return "ten";
  if (k === "thunder" && (countOf(s, "tornado") || countOf(s, "fire") || countOf(s, "blizzard"))) return "spade";
  return k;
}
function clearHand(s) {
  s.hand = [];
  s.combo = null;
  s.handAt = 0;
  s.comboAt = 0;
}

// ---------- King Form ----------
function evolve(engine, p) {
  const s = st(p);
  s.king = true;
  s.kingUsed = true;
  s.kingLeft = KING.turns;
  s.kingAt = engine.severStamp();
  engine.healHp(p, engine.maxHpOf(p) - p.hp); // เพดานเกราะเพิ่มจาก maxArmor แต่ส่วนต่างไม่ฟื้น
  engine.log(`👑 ${p.name} แปลงร่างเป็นร่างคิง`);
  engine.triggerCutscene(p, CUT.king);
  engine.deferAfterCutscene(() => { if (p.alive && p.pos) fx(engine, p, "kingOn", {}); });
}
// จบร่าง King: การ์ดเฉพาะร่างในกองหาย · ท่าที่ค้างคิดใหม่ · เกราะส่วนเกินหาย (toHuman = หมดเวลา)
function leaveKing(engine, p, toHuman, why) {
  const s = st(p);
  if (!s.king) return;
  s.king = false;
  s.kingLeft = 0;
  s.hand = s.hand.filter((c) => !KING_CARDS[c.k]);
  if (!s.hand.length) s.handAt = 0;
  const left = satisfied(s);
  if (!left.includes(s.combo)) { s.combo = longest(left); s.comboAt = s.combo ? engine.severStamp() : 0; }
  p.armor = Math.min(p.armor || 0, engine.maxArmorOf(p)); // เพดานจริงหลังออกจากร่าง
  if (toHuman) setForm(engine, p, false, why, true);
  else if (p.alive && p.pos) fx(engine, p, "kingOff", {});
}
// ครบ 5 เทิร์น: คลิปคืนร่าง · ร่างมนุษย์ · ฟื้นพลังชีวิต 2 · สตั้นตัวเอง 1 เทิร์น (ใส่ตอนจบเทิร์น = เต็มเทิร์นถัดไป)
function kingTimeUp(engine, p) {
  leaveKing(engine, p, true, "king");
  engine.queueCutscene(p, CUT.deform);
  const got = engine.healHp(p, KING.heal);
  if (!engine.applyDebuff(p, "stun", null, KING.stun)) p.statuses.stun = Math.max(p.statuses.stun || 0, KING.stun);
  engine.log(`🔙 ${p.name} ร่างคิงสิ้นสุด — ฟื้นพลังชีวิต ${got} · หมดแรง สตั้น ${KING.stun} เทิร์น`);
}

// ---------- Rouze ----------
// การ์ดที่เกินสูตรของท่าที่ผสมได้ { คีย์: จำนวน } · KICK/MACH ที่เกิน = ระยะพุ่งของ Sonic / Four Card เพิ่ม
function spares(s) {
  const extra = Object.fromEntries(s.hand.map((c) => [c.k, c.n]));
  if (s.combo) for (const k of COMBOS[s.combo].cards) { extra[k] -= 1; if (!(extra[k] > 0)) delete extra[k]; }
  return extra;
}
function longer(s) { const x = spares(s); return (x.kick || 0) + (x.mach || 0); }
function rouze(engine, p, targets, opts) {
  const s = st(p), r = engine.roundNumber;
  const combo = s.combo;
  const cards = Object.fromEntries(s.hand.map((c) => [c.k, c.n]));
  const extra = spares(s);
  clearHand(s);
  // ท่า Lightning: การ์ดที่เกินสูตร (หักสูตรออกชนิดละ 1 ใบ) เสริมท่าเท่าผลปกติ
  // CHANGE ลงทันที (ใบที่เป็นส่วนของสูตรไม่นับ) · METAL ลงทันที (อยู่จนจบเทิร์น) · ที่เหลือรอตีปกติ / เสริมท่า
  for (let i = 0; i < (extra.ace || 0); i++) {
    if (engine.cleanseLatestDebuff(p)) engine.log(`🃏 ${p.name} CHANGE — ล้างสถานะผิดปกติ 1 อย่าง`);
  }
  if (extra.metal) {
    s.metal = extra.metal;
    s.metalAt = engine.severStamp();
    p.statuses[METAL_STATUS] = 1;
    engine.log(`🛡️ ${p.name} METAL — กันการโจมตีได้ ${extra.metal} ครั้งจนจบเทิร์น`);
  }
  const rest = { ...extra };
  delete rest.metal;
  delete rest.ace;
  if (combo === "sonic") {
    s.armed = null;
    engine.withElement("bolt", () => sonic(engine, p, opts.dir, targets, rest)); // Lightning Sonic = สายฟ้า ⚡ (GRID_PLAN §8.7.1)
    return ` — ${COMBOS.sonic.name}`;
  }
  if (combo === "four") {
    s.armed = null;
    fourCard(engine, p, opts.dir, rest);
    return ` — ${COMBOS.four.name}`;
  }
  if (combo === "royal") {
    s.armed = null;
    royal(engine, p, opts.dir, targets);
    return ` — ${COMBOS.royal.name}`;
  }
  if (combo === "straight") {
    // คลิปตอนกด แล้วตีปกติครั้งถัดไปในตาเดินนี้ ×2
    s.armed = { kind: "straight", cards: rest, round: r, at: engine.severStamp() };
    engine.queueCutscene(p, CUT.straight);
    engine.deferAfterCutscene(() => { if (p.alive && p.pos) fx(engine, p, "straightOn", {}); });
    engine.log(`👑 ${p.name} ${COMBOS.straight.name} — ตีปกติครั้งถัดไป ความเสียหาย ×${STRAIGHT.mult}`);
    return ` — ${COMBOS.straight.name}`;
  }
  if (combo) {
    s.armed = { kind: combo, cards: rest, round: r, at: engine.severStamp() };
    fx(engine, p, "rouze", { combo, cards: rest });
    engine.log(`⚡ ${p.name} ${COMBOS[combo].name} — ตีปกติครั้งถัดไปเป็นท่านี้${Object.keys(rest).length ? ` (เสริม ${Object.entries(rest).map(([k, n]) => `${ALL_CARDS[k].name}${n > 1 ? ` ×${n}` : ""}`).join(" · ")})` : ""}`);
    return ` — ${COMBOS[combo].name}`;
  }
  s.armed = Object.keys(rest).length ? { kind: "cards", cards: rest, round: r, at: engine.severStamp() } : null;
  fx(engine, p, "rouze", { cards });
  engine.sfx(SFX.rouze);
  const names = Object.entries(cards).map(([k, n]) => `${ALL_CARDS[k].name}${n > 1 ? ` ×${n}` : ""}`).join(" · ");
  engine.log(`🃏 ${p.name} Rouze — ${names}`);
  return "";
}

// ---------- Lightning Sonic ----------
//  ไล่ช่องตามแนว: สิ่งกีดขวาง/ร้านค้า/เพื่อน = หยุดก่อนถึง · ศัตรู = ชน (หลบพ้น = หยุดหน้าเป้า ไม่โดน)
function planSonic(engine, p, dir, len = SONIC.len) {
  const tiles = engine.chargeTiles(p, dir, len);
  const passed = [];
  let hit = null, stopAt = null, spiked = false;
  for (const t of tiles) {
    if (t.obstacle || t.shop) { spiked = engine.ice.isSpikeKind(t.obstacle); break; } // ขวางด้วยหนามน้ำแข็ง = พุ่งชนหนาม (Ice Spike · dashBump)
    const o = t.unitId ? engine.players[t.unitId] : null;
    if (o) {
      if (o.alive && !engine.sameTeam(p, o)) { hit = o; stopAt = t; }
      break;
    }
    passed.push(t);
  }
  return { passed, hit, stopAt, spiked };
}
// ex = การ์ดที่เกินสูตร: KICK/MACH ระยะพุ่ง +1 · THUNDER ช็อต +1 · SLASH ดาเมจ +1 (ไม่เกิน 5) · BEAT แถวขวางกว้าง 1+2n ที่ช่องชน ·
//  TACKLE กระเด็น +1 · TIME −10 วิ
function sonic(engine, p, dir, targets, ex = {}) {
  if (!p.alive || !p.pos || !LINE[dir]) return;
  const start = { ...p.pos };
  const len = SONIC.len + (ex.kick || 0) + (ex.mach || 0);
  const dmg = Math.min(comboCap(p, "sonic"), SONIC.dmg + (ex.slash || 0));
  const { passed, hit, stopAt, spiked } = planSonic(engine, p, dir, len);
  const path = [start, ...passed.map((t) => ({ x: t.x, y: t.y }))];
  const land = path[path.length - 1];
  p.pos = { x: land.x, y: land.y };
  engine.setDash({ id: p.id, path, dir: { x: LINE[dir][0], y: LINE[dir][1] }, style: "kazumaSonic" });
  fx(engine, p, "sonicDash", { from: start, path, dir });
  engine.skillBeat(Math.max(0, path.length - 1) * DASH_STEP + BEAT.dashPad, () => {
    if (!p.alive) return;
    const crossed = stopAt ? [...passed, stopAt] : passed;
    lazyRequire("../server/skills").hitArea(p, crossed, hit ? [hit.id] : []);
    if (!hit || !hit.alive || !hit.pos) {
      engine.sfx(SFX.dash); // โดน = คลิปมีเสียงเอง ไม่เล่นเสียงตัดหน้า
      if (spiked) engine.ice.dashBump(p, { x: LINE[dir][0], y: LINE[dir][1] }); // หยุดเพราะหนามน้ำแข็ง = หนามทำงาน
      engine.log(`⚡ ${p.name} Lightning Sonic — ไม่โดนใคร`);
      return;
    }
    hit.wasAttacked = true;
    if (engine.skillDodge(p, hit, COMBOS.sonic.name)) {
      fx(engine, p, "sonicHit", { targetId: hit.id, to: { ...hit.pos }, dodge: true });
      engine.sfx(SFX.dash);
      return;
    }
    // โดน = คลิป Lightning Sonic แล้วผลลง
    engine.queueCutscene(p, CUT.sonic);
    engine.deferAfterCutscene(() => {
      if (!p.alive || !hit.alive || !hit.pos) return;
      const at = { ...hit.pos };
      // BEAT: ศัตรูในแถวขวางกว้าง 1+2n ที่ช่องชนโดนด้วย (ทอยหลบรายคน)
      const side = beatRow(engine, p, hit, dir, ex.beat || 0).filter((t) => !engine.skillDodge(p, t, COMBOS.sonic.name));
      const dealt = hurt(engine, p, hit, dmg, COMBOS.sonic.name);
      engine.sfx(SFX.sonicHit);
      for (const t of [hit, ...side]) {
        if (t !== hit) hurt(engine, p, t, dmg, `${COMBOS.sonic.name} (BEAT)`);
        if (!t.alive) continue;
        const sh = shock(engine, t, SONIC.shock + (ex.thunder || 0));
        if (sh) engine.log(`⚡ ${t.name} ${sh}`);
        if (ex.time) cutTime(engine, t, ex.time);
      }
      fx(engine, p, "sonicHit", { targetId: hit.id, to: hit.pos ? { ...hit.pos } : at, dmg: dealt, side: side.map((t) => t.id) });
      engine.skillBeat(BEAT.sonicHit, () => {
        if (!hit.alive || !hit.pos) return;
        const hold = pushTarget(engine, p, hit, { x: LINE[dir][0], y: LINE[dir][1] }, SONIC.push + (ex.tackle || 0), SONIC.crash, COMBOS.sonic.name);
        if (hold > 0) engine.skillBeat(hold, () => {});
      });
    });
  });
}

// ---------- Four Card ----------
//  พุ่งแบบ Lightning Sonic · โดน = คลิป แล้วผลลง · หลบได้ · ดิบ 2 = ตายตัว คุ้มครอง/เปราะบางไม่มีผล ลดเกราะก่อน · การ์ดที่เกินสูตรเพิ่มผล
function fourCard(engine, p, dir, ex = {}) {
  if (!p.alive || !p.pos || !LINE[dir]) return;
  const start = { ...p.pos };
  const len = FOUR.len + (ex.kick || 0) + (ex.mach || 0);
  const { passed, hit, stopAt, spiked } = planSonic(engine, p, dir, len);
  const path = [start, ...passed.map((t) => ({ x: t.x, y: t.y }))];
  const land = path[path.length - 1];
  p.pos = { x: land.x, y: land.y };
  engine.setDash({ id: p.id, path, dir: { x: LINE[dir][0], y: LINE[dir][1] }, style: "kazumaFour" });
  engine.skillBeat(Math.max(0, path.length - 1) * DASH_STEP + BEAT.dashPad, () => {
    if (!p.alive) return;
    const crossed = stopAt ? [...passed, stopAt] : passed;
    lazyRequire("../server/skills").hitArea(p, crossed, hit ? [hit.id] : []);
    if (!hit || !hit.alive || !hit.pos) {
      engine.sfx(SFX.dash);
      if (spiked) engine.ice.dashBump(p, { x: LINE[dir][0], y: LINE[dir][1] }); // หยุดเพราะหนามน้ำแข็ง = หนามทำงาน
      engine.log(`👑 ${p.name} Four Card — ไม่โดนใคร`);
      return;
    }
    hit.wasAttacked = true;
    if (engine.skillDodge(p, hit, COMBOS.four.name)) {
      fx(engine, p, "fourHit", { targetId: hit.id, to: { ...hit.pos }, dodge: true });
      engine.sfx(SFX.dash);
      return;
    }
    engine.queueCutscene(p, CUT.four);
    engine.deferAfterCutscene(() => {
      if (!p.alive || !hit.alive || !hit.pos) return;
      const at = { ...hit.pos }, before = vit(hit);
      engine.dealMixed(hit, FOUR.dmg);
      engine.resolveDamageAftermath(hit);
      const dealt = Math.max(0, before - vit(hit));
      engine.log(`👑 ${p.name} Four Card → ${hit.name} -${dealt} (ลดเกราะก่อน)`);
      if (!hit.alive) { hit.pos = null; engine.log(`💀 ${hit.name} เลือดจริงหมด ตกรอบ!`); }
      engine.sfx(SFX.fourHit);
      if (hit.alive) {
        const sh = shock(engine, hit, FOUR.shock + (ex.thunder || 0));
        if (sh) engine.log(`⚡ ${hit.name} ${sh}`);
        engine.applyBurn(hit, FOUR.burn + (ex.fire || 0));
        engine.ice.applySlow(hit, FOUR.slow + (ex.blizzard || 0));
        engine.applyBleed(hit, FOUR.bleed);
        if (ex.time) cutTime(engine, hit, ex.time);
      }
      fx(engine, p, "fourHit", { targetId: hit.id, to: hit.pos ? { ...hit.pos } : at, dmg: dealt });
      engine.skillBeat(BEAT.fourHit, () => {
        if (!hit.alive || !hit.pos) return;
        const hold = pushTarget(engine, p, hit, { x: LINE[dir][0], y: LINE[dir][1] }, FOUR.push + (ex.tackle || 0), FOUR.crash, COMBOS.four.name);
        if (hold > 0) engine.skillBeat(hold, () => {});
      });
    });
  });
}

// ---------- Royal Straight Flush ----------
//  ทอยหลบรายคนตอนกด · มีคนโดน = คลิป แล้วคลื่นดาบบนกระดาน → ดาเมจ · ทุกคนหลบ/ไม่มีเป้า = คลื่นอย่างเดียว · จบแล้วกลับร่าง Blade
function royal(engine, p, dir, targets) {
  if (!p.alive || !p.pos || !LINE[dir]) return;
  const foes = (targets || []).map((id) => engine.players[id]).filter((t) => t && t.alive && t.pos && !engine.sameTeam(p, t));
  const hits = [], missed = [];
  for (const t of foes) {
    t.wasAttacked = true;
    (engine.skillDodge(p, t, COMBOS.royal.name) ? missed : hits).push(t);
  }
  const tiles = Board.lineTiles(engine.boardMap(), p.pos.x, p.pos.y, dir, ROYAL.len, ROYAL.width, engine.sizeOf(p));
  const land = () => {
    if (!p.alive || !p.pos) return;
    fx(engine, p, "royalWave", { dir, tiles, hits: hits.map((t) => t.id), missed: missed.map((t) => t.id) });
    engine.sfx(SFX.wave);
    engine.skillBeat(BEAT.wave, () => {
      if (p.alive) lazyRequire("../server/skills").hitArea(p, tiles, foes.map((t) => t.id));
      for (const t of hits) if (t.alive && t.pos) hurt(engine, p, t, ROYAL.dmg, COMBOS.royal.name);
      if (!hits.length) engine.log(`👑 ${p.name} Royal Straight Flush — ไม่โดนใคร`);
      leaveKing(engine, p, false, "royal");
    });
  };
  if (hits.length) {
    engine.queueCutscene(p, CUT.royal);
    engine.deferAfterCutscene(land);
  } else land();
}

// ศัตรูอื่นในแถวขวางทิศพุ่ง กว้าง 1+2n รอบเป้าที่ชน
function beatRow(engine, p, hit, dir, n) {
  if (!(n > 0) || !hit.pos || !LINE[dir]) return [];
  const [dx, dy] = LINE[dir];
  const keys = new Set();
  for (let i = -n; i <= n; i++) if (i) keys.add(`${hit.pos.x + (dy ? i : 0)},${hit.pos.y + (dx ? i : 0)}`);
  return Object.values(engine.players).filter((o) => o && o.alive && o.pos && o.id !== p.id && o.id !== hit.id && !engine.sameTeam(p, o)
    && Board.footprint(o.pos.x, o.pos.y, engine.sizeOf(o)).some((c) => keys.has(`${c.x},${c.y}`)));
}
// TIME: ตาเดินถัดไปของเป้า −10 วิ ต่อใบ
function cutTime(engine, t, n) {
  t.kazumaTimeCut = (t.kazumaTimeCut || 0) + TIME_CUT * n;
}

// ---------- ผลัก / ดึง ----------
function awayDir(engine, from, t) {
  const n = engine.sizeOf(t);
  const cx = t.pos.x + (n - 1) / 2 - from.x, cy = t.pos.y + (n - 1) / 2 - from.y;
  if (Math.abs(cy) >= Math.abs(cx) && cy !== 0) return { x: 0, y: Math.sign(cy) };
  if (cx !== 0) return { x: Math.sign(cx), y: 0 };
  return { x: 0, y: 1 };
}
// ผลัก n ช่อง (engine.ice.pushUnit) · ชนสิ่งกีดขวาง/ขอบ/คน = เสียเพิ่ม crash (ลดเกราะก่อน) → วินาทีที่ต้องพักให้ภาพจบ
function pushTarget(engine, p, t, dir, n, crash, reason) {
  if (!t || !t.alive || !t.pos) return 0;
  const ctx = engine.ice.begin();
  engine.withEffectSource(p, () => engine.ice.pushUnit(t, dir, ctx, n));
  const hit = ctx.events.some((e) => e.kind === "knock" && e.id === t.id && e.collide);
  if (hit && crash > 0 && t.alive) {
    const at = t.pos ? { ...t.pos } : null;
    const before = vit(t);
    t.wasAttacked = true;
    engine.withEffectSource(p, () => { engine.dealMixed(t, crash); engine.resolveDamageAftermath(t); });
    const dealt = Math.max(0, before - vit(t));
    if (at) ctx.events.push({ kind: "crash", id: t.id, x: at.x, y: at.y, dmg: dealt, kill: !t.alive });
    engine.sfx(SFX.crash);
    engine.log(`💢 ${t.name} ถูก ${reason} กระแทกชน -${dealt} (ลดเกราะก่อน)`);
    if (!t.alive) { t.pos = null; engine.log(`💀 ${t.name} เลือดจริงหมด ตกรอบ!`); }
  }
  engine.ice.flush(ctx);
  return engine.ice.fxSeconds(ctx);
}
// MAGNET: ดึงเป้าเข้าช่องติดตัวที่ใกล้เป้าสุดซึ่งว่าง (แบบปืนของโซระ) · ตัวใหญ่ดึงไม่ได้
function pullTarget(engine, p, t) {
  if (!p.alive || !p.pos || !t.alive || !t.pos || engine.sizeOf(t) > 1) return 0;
  const dist = Math.abs(t.pos.x - p.pos.x) + Math.abs(t.pos.y - p.pos.y);
  if (dist <= 1) return 0;
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => ({ x: p.pos.x + dx, y: p.pos.y + dy }))
    .filter((c) => Math.abs(t.pos.x - c.x) + Math.abs(t.pos.y - c.y) < dist)
    .sort((a, b) => (Math.abs(t.pos.x - a.x) + Math.abs(t.pos.y - a.y)) - (Math.abs(t.pos.x - b.x) + Math.abs(t.pos.y - b.y)));
  const to = spots.find((c) => engine.tileFree(c.x, c.y, t.id));
  if (!to) { engine.log(`🧲 ${p.name} ดึง ${t.name} ไม่ได้ — ช่องข้างตัวไม่ว่าง`); return 0; }
  const from = { ...t.pos };
  engine.ice.revealPushed(t);
  t.pos = { x: to.x, y: to.y };
  engine.sfx(SFX.magnet);
  engine.log(`🧲 ${p.name} MAGNET — ดึง ${t.name} เข้าประชิด`);
  // ดึงลงน้ำแข็ง = ไถลต่อตามทิศที่ถูกดึง (แบบปืนดึงของโซระ)
  engine.ice.forcedSlides([{ id: t.id, from, to: { ...t.pos }, dir: { x: Math.sign(to.x - from.x), y: Math.sign(to.y - from.y) } }], p);
  return 0.5;
}

// ---------- ป้าย/ข้อมูลปุ่ม ----------
function cardChoices(p, round) {
  const s = st(p), cost = s.king ? KING.cost : CARD_COST;
  return (s.king ? [...CARD_KEYS, ...KING_KEYS] : CARD_KEYS).map((k) => {
    const c = ALL_CARDS[k];
    return {
      key: k, name: c.name, img: IMG.card(k), cost, area: { kind: "self" }, free: true,
      count: countOf(s, k), locked: !!cardBlock(p, k, round),
      desc: `${c.name} (${cost} แต้ม): ${c.desc}`,
    };
  });
}
function rouzeDesc(s) {
  if (s.combo) return `${COMBOS[s.combo].name}: ${COMBOS[s.combo].desc}`;
  if (!s.hand.length) return "ใช้การ์ดทั้งกองใน Blay Rouzer";
  return s.hand.map((c) => `${ALL_CARDS[c.k].name}${c.n > 1 ? ` ×${c.n}` : ""}`).join(" · ");
}

module.exports = {
  id: ID,
  IMG, VIDEO, CUT, PASSIVE, CRIT_PCT, BASE_RANGE, COMBO_CAP, FX, SFX, CARDS, CARD_KEYS, KING_CARDS, KING_KEYS, COMBOS, COMBO_KEYS, HP, ARMOR, MOV, CARD_COST, PICKS_PER_TURN, MAX_TYPES, BLADE_REGEN, STRIKE_SP,
  HUMAN_TURNS, HUMAN_HEAL, TIME_CUT, TIME_MIN, BLAST, SLASH, SONIC, METAL_STATUS, KING, STRAIGHT, FOUR, ROYAL, KING_CRIT,
  isKazuma, bladeOn, kingOn, planSonic,

  resetCombat(p) {
    p.kazumaTimeCut = 0; // TIME: วินาทีที่ตาเดินถัดไปของคนนี้ถูกหัก (ใครก็ติดได้)
    p.kazuma = isKazuma(p) ? fresh() : null;
  },
  maxHp() { return HP; },
  maxArmor(p) { return ARMOR + (kingOn(p) ? KING.armor : 0); },
  displayImg(p) { return kingOn(p) ? IMG.king : bladeOn(p) ? IMG.blade : null; },
  characterPub(engine, p) {
    if (kingOn(p)) return { name: "เบลด ร่างคิง", img: IMG.king };
    return bladeOn(p) ? { name: "Kamen Rider Blade", img: IMG.blade } : null;
  },
  skillRegen(p) { return kingOn(p) ? KING.regen : bladeOn(p) ? BLADE_REGEN : 1; },

  // ---------- เดิน / ตีปกติ (ผลจาก Rouze) ----------
  mov(p) { return isKazuma(p) ? (kingOn(p) ? KING.mov : MOV) + cardN(p, "mach") : null; },
  // ระยะตี: ไม่ใช้การ์ด [1, 2] · KICK +1 ต่อใบ · ท่า Lightning Blast/Slash [1, 3] + KICK ที่เกินสูตร
  range(p) {
    if (!isKazuma(p)) return null;
    const c = comboArmed(p), k = cardN(p, "kick");
    const base = c === "blast" ? BLAST.range : c === "slash" ? SLASH.range : BASE_RANGE;
    return [base[0], base[1] + k];
  },
  attackLane(p) { return comboArmed(p) === "slash" && !cardN(p, "beat"); },
  // BEAT: ตีกรอบ ลึกเท่าปลายระยะ กว้าง 1+2n (ท่า Lightning Slash + BEAT = กรอบแทนแนว)
  strikeRect(p) {
    const b = cardN(p, "beat");
    if (!b) return null;
    const r = module.exports.range(p);
    return [r[1], 1 + 2 * b];
  },
  // พลังโจมตีร่าง King 2 · ท่าตายตัว (Blast/Slash) ไม่ผ่านทางนี้
  damageBonus(engine, attacker) {
    const c = comboArmed(attacker);
    return c === "blast" || c === "slash" ? 0 : cardN(attacker, "slash") + (kingOn(attacker) ? KING.atk : 0);
  },
  // Straight Flush: ความเสียหาย ×2 หลังคริ (attack.strike · เพดาน damageCap)
  strikeMult(p) { return comboArmed(p) === "straight" ? STRAIGHT.mult : 1; },
  damageCap(engine, p, kind) { return kind === "strike" && comboArmed(p) === "straight" ? STRAIGHT.cap : null; },
  // ท่า Lightning: ดาเมจตายตัว + SLASH ที่เกินสูตร (เพดาน 4 / 5)
  fixedStrikeDamage(engine, attacker) {
    const c = comboArmed(attacker);
    if (c !== "blast" && c !== "slash") return null;
    return Math.min(comboCap(attacker, c), (c === "blast" ? BLAST.dmg : SLASH.dmg) + cardN(attacker, "slash"));
  },
  attackFxNames(attacker) {
    const c = comboArmed(attacker);
    const n = cardN(attacker, "slash");
    if (c) return [COMBOS[c].name];
    return n ? [`SLASH +${n}`] : [];
  },
  attackStyle(p) {
    if (!isKazuma(p)) return null;
    const c = comboArmed(p);
    if (c === "blast") return "kazumaBlast";
    if (c === "slash") return "kazumaSlash";
    if (c === "straight") return "kazumaStraight";
    return kingOn(p) ? "kazumaKing" : bladeOn(p) ? "kazumaBlade" : "kazumaPunch";
  },
  attackSound(p) {
    if (!isKazuma(p)) return undefined;
    const c = comboArmed(p);
    if (c) return `kazuma_atk_${c}`;
    return kingOn(p) ? "kazuma_atk_king" : bladeOn(p) ? "kazuma_atk_blade" : "kazuma_atk_punch";
  },
  // ช่างหัวมันสิ: ตีปกติที่ไม่มีผลการ์ดค้าง คริ 50% (ทั้งสองร่าง) · มีผลการ์ดค้าง = ♠K ใบละ 20% (ไม่บวกกับ 50%)
  critPct(p) {
    if (!isKazuma(p)) return 0;
    if (armedOf(p)) return cardN(p, "king") * KING_CRIT; // ผลการ์ด (ไม่ใช่สกิลติดตัว)
    return PassiveSeal.on(p) ? CRIT_PCT : 0; // ลบสกิลติดตัว (server/passiveSeal.js)
  },
  // คลิปก่อนฉากตี: ท่า Lightning ที่โดน (ไม่หลบ — Slash: คนไหนในแนวโดนก็นับ) · ไม่มีผลการ์ด + ติดคริ = "มือเปล่าติดคริ"
  preAttackClip(engine, attacker, card) {
    if (!isKazuma(attacker) || !card) return null;
    const c = comboArmed(attacker);
    if (c === "straight") return null; // คลิปเล่นตอนกดไปแล้ว
    if (c) return !card.dodge || (card.extra || []).some((e) => !e.dodge) ? CUT[c] : null;
    if (armedOf(attacker)) return null;
    return card.crit || (card.extra || []).some((e) => e.crit) ? CUT.crit : null;
  },
  // ธาตุของตีปกติที่ Rouze ไว้ (server/element.js · GRID_PLAN §8.7.1): Lightning Blast/Slash ⚡ · การ์ด THUNDER ⚡ / FIRE 🔥 / BLIZZARD ❄️ / TORNADO 🌪️
  //  หลายธาตุในชุดเดียว = ธาตุที่มีการ์ดมากสุด (เท่ากัน = ไฟ → น้ำแข็ง → สายฟ้า → ลม) · Straight Flush / Four Card / Royal = ปกติ (ผู้ใช้ตอบ)
  attackElement(engine, p) {
    const a = armedOf(p);
    if (!a) return null;
    if (a.kind === "blast" || a.kind === "slash") return "bolt";
    if (a.kind !== "cards") return null;
    const c = a.cards || {};
    let best = null, n = 0;
    for (const [card, el] of [["fire", "fire"], ["blizzard", "ice"], ["thunder", "bolt"], ["tornado", "wind"]]) if ((c[card] || 0) > n) { best = el; n = c[card]; }
    return best;
  },
  onStrikeLanded(engine, attacker, target) {
    if (!armedOf(attacker) || !target || engine.sameTeam(attacker, target)) return [];
    const out = [];
    const c = comboArmed(attacker);
    // การ์ดเฉพาะร่าง King ที่ลงกับตัวเอง
    const jack = cardN(attacker, "jack"), queen = cardN(attacker, "queen");
    if (jack > 0) { engine.addSkill(attacker, jack, "kazuma"); out.push(`แต้มสกิล +${jack}`); }
    if (queen > 0) {
      const got = engine.healArmor(attacker, queen);
      if (got > 0) out.push(`เกราะ +${got}`);
    }
    if (cardN(attacker, "tornado") > 0) { engine.applyBuff(attacker, "evade", 100, 1); out.push("หลบหลีก"); }
    if (!target.alive) return out;
    const burn = cardN(attacker, "fire"), slow = cardN(attacker, "blizzard");
    if (burn > 0 && engine.applyBurn(target, burn)) out.push(`ลุกไหม้ ${burn}`);
    if (slow > 0) { engine.ice.applySlow(target, slow); out.push(`เชื่องช้า ${slow}`); }
    const th = (c === "blast" ? BLAST.shock : c === "slash" ? SLASH.shock : 0) + cardN(attacker, "thunder");
    if (th > 0) { const sh = shock(engine, target, th); if (sh) out.push(sh); }
    const tm = cardN(attacker, "time");
    if (tm > 0) {
      cutTime(engine, target, tm);
      out.push(`TIME −${TIME_CUT * tm} วิ`);
    }
    return out;
  },
  // ตีจบ (เป้าหลักยังรอด · ไม่หลบ): TACKLE ผลัก / MAGNET ดึง — ก่อนจบตา
  afterBoardAttack(engine, attacker, target, res) {
    if (!armedCards(attacker) || !res || res.dodge || !target || !target.alive) return null;
    const tk = cardN(attacker, "tackle"), mg = cardN(attacker, "magnet");
    if (!tk && !mg) return null;
    return () => {
      if (!attacker.alive || !target.alive || !target.pos || !attacker.pos) return 0;
      if (tk) return pushTarget(engine, attacker, target, awayDir(engine, attacker.pos, target), tk, 1, "TACKLE");
      return pullTarget(engine, attacker, target);
    };
  },
  // ตีจบทุกแบบ: ผลการ์ดใช้แล้ว · ร่าง Blade แต้มสกิล +1
  afterStrike(engine, p) {
    if (!isKazuma(p)) return;
    const s = st(p);
    if (s.armed) s.armed = null;
    if (!s.blade || PassiveSeal.sealed(p)) return; // ลบสกิลติดตัว = ไม่ได้แต้ม
    const before = p.skillPoints || 0;
    engine.addSkill(p, STRIKE_SP, "kazuma");
    if ((p.skillPoints || 0) > before) engine.log(`🪲 ${p.name} Blade — ตีปกติ แต้มสกิล +${STRIKE_SP}`);
  },
  // จบตาเดินโดยไม่ได้ตี = ผลการ์ดที่ Rouze ไว้หาย
  onActorEnd(engine, p) {
    if (!isKazuma(p)) return;
    const s = st(p);
    if (s.armed) { s.armed = null; engine.log(`🃏 ผลการ์ดที่ Rouze ไว้ของ ${p.name} หายไป`); }
  },

  // ---------- METAL ----------
  onAttacked(engine, p, attacker) {
    if (!isKazuma(p) || !p.alive) return;
    const s = st(p), key = attackKey(engine, attacker);
    if (s.blockKey === key || !(s.metal > 0) || !((p.statuses[METAL_STATUS] || 0) > 0)) return;
    s.blockKey = key;
    s.metal -= 1;
    if (s.metal <= 0) delete p.statuses[METAL_STATUS];
    fx(engine, p, "metal", {});
    engine.sfx(SFX.metal);
    engine.log(`🛡️ ${p.name} METAL — กันการโจมตีของ ${attacker.name}`);
  },
  blocksAttack(engine, p, attacker) {
    if (!isKazuma(p) || st(p).blockKey !== attackKey(engine, attacker)) return null;
    return { name: "METAL", img: IMG.card("metal") };
  },

  // ---------- TIME: หักเวลาตาเดินถัดไปของใครก็ได้ (server/phases/action.js nextActor — ฮุค broadcast turnSeconds) ----------
  turnSeconds(engine, u, secs) {
    const cut = u && u.kazumaTimeCut;
    if (!(cut > 0)) return secs;
    u.kazumaTimeCut = 0;
    const left = Math.max(TIME_MIN, secs - cut);
    if (left < secs) engine.log(`⏱️ ${u.name} TIME — เวลาตาเดินเหลือ ${left} วินาที`);
    return Math.min(secs, left);
  },

  // ---------- สกิล ----------
  skillCost(p, tier, base) {
    if (!isKazuma(p)) return base;
    return tier === "secondary" ? (kingOn(p) ? KING.cost : CARD_COST) : tier === "ultimate" ? 0 : base;
  },
  skillArea(p, tier, area) {
    if (!isKazuma(p) || tier !== "ultimate") return area;
    const c = st(p).combo;
    if (c === "sonic") return { kind: "line", len: SONIC.len + longer(st(p)), width: 1, hostile: true };
    if (c === "four") return { kind: "line", len: FOUR.len + longer(st(p)), width: 1, hostile: true };
    if (c === "royal") return { kind: "line", len: ROYAL.len, width: ROYAL.width, hostile: true };
    return { kind: "self" };
  },
  skillPub(p, tier) {
    if (!isKazuma(p)) return null;
    const engine = eng(), s = st(p), r = engine.roundNumber;
    if (tier === "basic") {
      if (s.king) return { name: "ร่างคิง", img: IMG.king, desc: `เหลือ ${s.kingLeft} เทิร์น` };
      return s.blade
        ? { name: "คืนร่าง", img: IMG.beltOn, desc: "กลับเป็นร่างมนุษย์", flash: true }
        : { name: "แปลงร่าง", img: IMG.beltOff, desc: "เปลี่ยนร่างเป็น Kamen Rider Blade", flash: true };
    }
    if (tier === "secondary") return { choices: cardChoices(p, r) };
    if (tier === "ultimate") {
      const c = s.combo ? COMBOS[s.combo] : null;
      return { name: c ? c.name : "Rouze", img: c ? c.img : IMG.beltOn, desc: rouzeDesc(s), flash: true };
    }
    return null;
  },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isKazuma(p)) return true;
    const s = st(p), r = engine.roundNumber;
    if (!p.pos) return false;
    if (tier === "basic") {
      if (opts.form === "evolution") return canEvolve(s);
      return !s.king && s.formRound !== r;
    }
    if (tier === "secondary") return !cardBlock(p, opts.form, r);
    if (tier === "ultimate") {
      if (!s.blade || !s.hand.length) return false;
      if (s.combo === "sonic" || s.combo === "four" || s.combo === "royal") return !!LINE[opts.dir];
      return true;
    }
    return false;
  },
  // แปลงร่าง + เลือกการ์ด: ไม่กินโควตา · Rouze: กินโควตา · ทุกปุ่มกดแล้วยังเดินได้ (MACH ใช้ระยะเดินที่เพิ่มได้)
  skipsTurnQuota(p, tier) { return isKazuma(p) && (tier === "basic" || tier === "secondary"); },
  ignoresTurnQuota(p, tier) { return isKazuma(p) && (tier === "basic" || tier === "secondary"); },
  keepsMove(engine, p) { return isKazuma(p); },
  // Lightning Sonic: แนว 4×1 โดนจริงแค่ช่องที่พุ่งผ่าน + คนแรก — ลงผลพื้นที่เองตอนชน (hitArea)
  ownsAreaHit(p, tier) { return isKazuma(p) && tier === "ultimate" && ["sonic", "four", "royal"].includes(st(p).combo); },
  // Evolution: ไม่ขึ้นป้ายกลาง — เข้าฉากใส่การ์ดของ client แล้วคลิปต่อทันที
  silentFlash(p, tier, opts = {}) { return isKazuma(p) && tier === "basic" && opts.form === "evolution"; },
  skillSound(p, tier, opts = {}) {
    if (!isKazuma(p)) return null;
    // การ์ด: เสียงส่งเองใน pickCard (ต่อด้วยชื่อท่าที่ผสมได้) · Rouze: รูดผ่าน · ท่าของร่าง King มีคลิป = เงียบ (กฎห้ามเสียงตัดหน้า)
    if (tier === "ultimate") return ["sonic", "four", "royal", "straight"].includes(st(p).combo) ? null : SFX.pass;
    return null;
  },
  // Sonic / Four Card: โดนศัตรูคนแรกในแนว (Sonic + BEAT: แถวขวางรอบเป้าด้วย)
  parryTargets(engine, p, tier, targets, opts = {}) {
    if (!isKazuma(p) || tier !== "ultimate" || !opts.dir || !p.pos) return null;
    const s = st(p), base = { sonic: SONIC.len, four: FOUR.len }[s.combo];
    if (!base) return null;
    const { hit } = planSonic(engine, p, opts.dir, base + longer(s));
    if (!hit) return [];
    return [hit, ...(s.combo === "sonic" ? beatRow(engine, p, hit, opts.dir, spares(s).beat || 0) : [])].map((t) => t.id);
  },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isKazuma(p)) return "";
    const s = st(p), r = engine.roundNumber;
    if (tier === "basic") {
      if (opts.form === "evolution") { evolve(engine, p); return ""; }
      s.formRound = r;
      setForm(engine, p, !s.blade, "skill");
      return "";
    }
    if (tier === "secondary") {
      pickCard(engine, p, opts.form);
      return ` — ${ALL_CARDS[opts.form].name}`;
    }
    if (tier === "ultimate") return rouze(engine, p, [...(targets || [])], opts);
    return "";
  },

  // ---------- จังหวะเทิร์น ----------
  // ร่างมนุษย์: จบเทิร์นครบ 2 เทิร์นติดกัน = ฟื้นพลังชีวิต 2 · METAL ที่ไม่ได้ใช้หมดพร้อมป้าย (ลูปลดเทิร์นกลาง)
  onEndTurn(engine) {
    for (const p of Object.values(engine.players)) {
      if (!isKazuma(p)) continue;
      const s = st(p);
      if (!((p.statuses[METAL_STATUS] || 0) > 0)) s.metal = 0;
      if (p.alive && s.king) {
        s.kingLeft -= 1;
        if (s.kingLeft <= 0) kingTimeUp(engine, p);
        continue;
      }
      if (!p.alive || s.blade) continue;
      s.humanTurns += 1;
      if (s.humanTurns < HUMAN_TURNS) continue;
      s.humanTurns = 0;
      const got = engine.healHp(p, HUMAN_HEAL);
      if (p.pos) fx(engine, p, "heal", { amount: got });
      engine.sfx(SFX.heal);
      engine.log(`💚 ${p.name} ร่างมนุษย์ครบ ${HUMAN_TURNS} เทิร์น — ฟื้นพลังชีวิต ${got}`);
    }
  },
  onDeath(engine, p) {
    if (!isKazuma(p)) return;
    const s = st(p);
    s.armed = null;
    s.metal = 0;
    if (s.king) leaveKing(engine, p, false, "death");
  },

  // ---------- ผลสกิลที่ตัดได้ (server/sever.js) ----------
  //  ร่าง Blade → คืนร่างมนุษย์ · กองการ์ด → ทิ้งทั้งกอง (ไม่คืนแต้ม) · ผล Rouze ที่รอตี → หาย · METAL → หาย
  severables(engine, p) {
    if (!isKazuma(p) || !p.alive) return [];
    const s = st(p), out = [];
    if (s.king) out.push({ key: "king", label: "ร่างคิง", at: s.kingAt, cancel: () => leaveKing(engine, p, false, "sever") });
    if (s.blade && !s.king) out.push({ key: "blade", label: "Kamen Rider Blade", at: s.formAt, cancel: () => setForm(engine, p, false, "sever") });
    if (s.hand.length) {
      out.push({ key: "hand", label: s.combo ? COMBOS[s.combo].name : "Blay Rouzer", at: Math.max(s.handAt, s.comboAt),
        cancel: () => { clearHand(s); engine.log(`🃏 การ์ดใน Blay Rouzer ของ ${p.name} ถูกตัดทิ้ง`); } });
    }
    if (armedOf(p)) {
      const a = st(p).armed;
      out.push({ key: "armed", label: a.kind === "cards" ? "Rouze" : COMBOS[a.kind].name, at: a.at, cancel: () => { s.armed = null; } });
    }
    if (s.metal > 0 && (p.statuses[METAL_STATUS] || 0) > 0) {
      out.push({ key: "metal", label: "METAL", at: s.metalAt, cancel: () => { s.metal = 0; delete p.statuses[METAL_STATUS]; } });
    }
    return out;
  },

  // เพลงร่างคิง (ไฟล์จากผู้ใช้) เล่นตลอดช่วงอยู่ในร่าง
  skillMusic(engine, p) { return kingOn(p) && p.alive && engine.gameState !== "GAMEOVER" ? { music: "kazuma_king", at: st(p).kingAt } : null; },

  // ---------- ปุ่ม Evolution บน HUD (client เปิดฉากใส่การ์ด แล้วส่ง useSkill basic form "evolution") ----------
  hudActions(engine, p) {
    if (!isKazuma(p) || !canEvolve(st(p))) return [];
    return [{ key: "kazumaEvolution", icon: "♠", name: "แปลงร่างคิง" }];
  },

  // ---------- ข้อมูลให้ client ----------
  kazumaState(engine, p) {
    if (!isKazuma(p)) return undefined;
    const s = st(p), r = engine.roundNumber, a = armedOf(p);
    return {
      blade: s.blade, formUsed: s.formRound === r, humanTurns: s.humanTurns, humanNeed: HUMAN_TURNS,
      hand: s.hand.map((c) => ({ k: c.k, n: c.n })), combo: s.combo, picksLeft: picksLeft(s, r), picksMax: picksMax(s), maxTypes: MAX_TYPES,
      king: s.king, kingLeft: s.kingLeft, kingUsed: s.kingUsed, fusion: s.fusion, fusionNeed: KING.need, canEvolve: canEvolve(s),
      armed: a ? { kind: a.kind, cards: a.cards || null } : null, metal: (p.statuses[METAL_STATUS] || 0) > 0 ? s.metal : 0,
    };
  },
  skillLocks(engine, p) {
    if (!isKazuma(p)) return undefined;
    const s = st(p), r = engine.roundNumber;
    return {
      basic: { locked: s.king || s.formRound === r, free: true },
      secondary: { locked: !s.blade || picksLeft(s, r) <= 0, free: true },
      ultimate: { locked: !s.blade || !s.hand.length },
    };
  },
};
