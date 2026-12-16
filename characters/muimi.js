// ============================================================
// มุยมิ — เสบียงฉุกเฉิน / หายไปซะ / ดาบสะบั้นหอคอยสวรรค์ที่แท้จริง
//  ปรับปรุงใหญ่ (สเปกผู้ใช้ 2026-12-06 · GRID_PLAN §7.3):
//   พื้นฐาน  เสบียงฉุกเฉิน — ฟื้นเลือด 1 เกราะ 1 แต้ม 3 + ความเสียหายที่ได้รับจนจบเทิร์นที่กดเลื่อนไปลงต้นเทิร์นที่ 2 ถัดไป (แยกทีละก้อน)
//   รอง     หายไปซะ — พุ่ง 4 ช่องผ่านทุกคนไปยืนสุดทาง · เจอศัตรู = ตีด้วยพลังโจมตีปกติ แล้วจบตา · สะสม 3 ครั้ง คูลดาวน์แยกครั้งละ 3 เทิร์น
//   ท่าไม้ตาย ดาบสะบั้นหอคอยสวรรค์ที่แท้จริง — คลื่นดาบ 5×3 (🪨) + สถานะ "ดาบสะบั้นที่แท้จริง" ที่กินแต้มสกิล 2/เทิร์นจนแต้มไม่พอ
//            ระหว่างนั้น: โจมตี +2 (🔥) · ตีปกติ = ครึ่งวงรัศมี 2 · ตีแต่ละครั้งฟื้นเลือด 2 แต้ม 2 · ใช้แล้วจบตา · หมดแล้วคูลดาวน์ 10 เทิร์น
//   ติดตัว 1 ใจที่ไม่ยอมแพ้ — นอกดาบสะบั้น: ตีปกติฟื้นเลือด 1 แต้ม 1 และลดคูลดาวน์ท่าไม้ตาย 2 เทิร์น
//   ติดตัว 2 คมดาบแห่งการบดขยี้ — ระหว่างดาบสะบั้น พุ่ง 2 ครั้ง = ครั้งที่ 3 ระเบิดรอบตัวรัศมี 3 (🪨 · พลังโจมตี +3)
// ============================================================

const lazyRequire = require("../server/lazyRequire")(require);
const ID = "muimi";
const PassiveSeal = require("../server/passiveSeal");
const Board = require("../server/board");

const EMERGENCY_USES = 2; // ต้องตรงกับ basic.ammo ใน characters.js (เทสต์เช็คให้)
const EMERGENCY_HEAL = 1;
const EMERGENCY_ARMOR = 1;
const EMERGENCY_SP = 3;
const DELAY_TURNS = 2;    // ความเสียหายที่หน่วงไว้ลงต้นเทิร์นที่ (เทิร์นที่โดน + 2)
// หายไปซะ: สะสม charges ครั้ง · ใช้ 1 ครั้ง = ครั้งนั้นกลับมาหลังผ่านไป cd เทิร์นเต็ม (นับแยกทีละครั้ง — แบบเดียวกับล็อกท่าไม้ตาย)
const DASH = { name: "หายไปซะ", len: 4, charges: 3, cd: 3 }; // charges ต้องตรงกับ secondary.ammo ใน characters.js
const STEP_MS = 70;       // เวลาต่อช่องของแอนิเมชันพุ่ง (client setDash)
const HEART_HEAL = 1;     // ใจที่ไม่ยอมแพ้ (ติดตัว 1)
const HEART_SP = 1;
const HEART_CD = 2;
const TOWER_HEAL = 2;     // ตีปกติ/เปิดคลื่นระหว่าง "ดาบสะบั้นที่แท้จริง"
const TOWER_SP = 2;
const TOWER_ATK_BONUS = 2;
const TOWER_DRAIN = 2;    // แต้มสกิลที่กินต่อเทิร์น — ต้นเทิร์นแต้มไม่ถึง = ดาบสะบั้นหมด (กินแล้วเหลือ 0 พอดียังอยู่)
const TOWER_ARC = 2;      // ตีปกติระหว่างดาบสะบั้น = ครึ่งวงรัศมี 2 ทางทิศของเป้า
const RESIST_TURNS = 3;
const ARMOR_REGEN_EVERY = 3;
const WAVE_ATK_BONUS = 3; // คลื่นดาบ / ระเบิดบดขยี้: พลังโจมตี +3 (แทน +TOWER_ATK_BONUS ของตีปกติ)
const ULT_COOLDOWN_TURNS = 10;
const WAVE_AREA = { kind: "line", len: 5, width: 3, hostile: true }; // ต้องตรงกับ ultimate.area ใน characters.js
const CRUSH = { name: "คมดาบแห่งการบดขยี้", need: 2, range: 3 };

const IMG = {
  base: "/characters/muimi/muimi_profile.webp",       // ภาพประจำตัว (หน้าเลือกตัว · โปรไฟล์)
  ultimate: "/characters/muimi/muimi_profile_ub.webp", // โปรไฟล์ระหว่างดาบสะบั้นที่แท้จริง
  model: "/characters/muimi/muimi.webp",               // ตัวเต็มบนกระดาน
  modelUb: "/characters/muimi/muimi_model_ub.webp",    // ตัวเต็มบนกระดานระหว่างดาบสะบั้นที่แท้จริง
  skill1: "/characters/muimi/muimi_skill1.webp",
  skill2: "/characters/muimi/muimi_skill2_new.webp",
  skill3: "/characters/muimi/muimi_skill3_new.webp",
};
const SFX = { normal: "muimi_normal_hit", tower: "muimi_ub_hit" }; // คีย์ใน client/src/audio.js
const VOICE = ["muimi_voice_atk1", "muimi_voice_atk2"];

function matchOf() { return lazyRequire("../server/match"); }
function isMuimi(p) { return !!p && p.characterId === ID; }
function towerActive(p) { return isMuimi(p) && ((p.statuses && p.statuses.muimiTower) || 0) > 0; }
function delayOn(p) { return !!p && ((p.statuses && p.statuses.muimiDelay) || 0) > 0; }
const foe = (engine, p, t) => !!t && t.alive && !!t.pos && t.id !== p.id && !engine.sameTeam(p, t);

// ท่าไม้ตายถูกล็อกอยู่ไหม — p.muimiUltLock = เทิร์นสุดท้ายที่ยังใช้ไม่ได้ (ตั้งตอนดาบสะบั้นหมด / ถูกตัด)
function ultLocked(engine, p) { return (p.muimiUltLock || 0) >= engine.roundNumber; }
function lockUlt(engine, p) { p.muimiUltLock = Math.max(p.muimiUltLock || 0, engine.roundNumber + ULT_COOLDOWN_TURNS); }

// ---------- หายไปซะ: จำนวนสะสม ----------
//  p.muimiDash = [เทิร์นสุดท้ายที่ครั้งนั้นยังใช้ไม่ได้ …] ของครั้งที่ใช้ไปแล้ว — เก็บเป็นเลขเทิร์น จึงเดินเองแม้มุยมิทำอะไรไม่ได้
function dashBusy(engine, p) { return (p.muimiDash || []).filter((r) => r >= engine.roundNumber); }
function dashLeft(engine, p) { return Math.max(0, DASH.charges - dashBusy(engine, p).length); }
function dashCooldown(engine, p) {
  const busy = dashBusy(engine, p);
  return busy.length >= DASH.charges ? Math.min(...busy) - engine.roundNumber + 1 : 0;
}

// ---------- ดาบสะบั้นที่แท้จริง ----------
function endTower(engine, p, why) {
  if (!p.statuses || !p.statuses.muimiTower) return;
  delete p.statuses.muimiTower;
  if (p.seen) delete p.seen.muimiTower;
  p.muimiCrush = 0;
  lockUlt(engine, p);
  engine.log(`⏳ ${p.name} ดาบสะบั้นที่แท้จริง${why || "หมดแล้ว"} — ใช้ท่าไม้ตายซ้ำไม่ได้อีก ${ULT_COOLDOWN_TURNS} เทิร์น`);
}

// ผลเมื่อโจมตี 1 ครั้ง (ตีปกติโดน · พุ่งตีโดน · เปิดคลื่นดาบ) — คืน { mode, hp, sp, cd } ไว้ขึ้นป้าย
//  ระหว่างดาบสะบั้น = ผลของท่าไม้ตาย · นอกนั้น = สกิลติดตัว ใจที่ไม่ยอมแพ้ (ลบสกิลติดตัว = ไม่ทำงาน)
function strikeGain(engine, p) {
  if (!p.alive) return null;
  if (towerActive(p)) {
    const hp = engine.healHp(p, TOWER_HEAL);
    const before = p.skillPoints;
    engine.addSkill(p, TOWER_SP);
    const sp = p.skillPoints - before;
    engine.log(`⚔️ ${p.name} ดาบสะบั้นที่แท้จริง — ฟื้นพลังชีวิต +${hp} และแต้มสกิล +${sp}`);
    return { mode: "tower", hp, sp, cd: 0 };
  }
  if (!PassiveSeal.on(p)) return null;
  const hp = engine.healHp(p, HEART_HEAL);
  const before = p.skillPoints;
  engine.addSkill(p, HEART_SP);
  const sp = p.skillPoints - before;
  let cd = 0;
  if (ultLocked(engine, p)) {
    const was = p.muimiUltLock;
    p.muimiUltLock = Math.max(engine.roundNumber - 1, was - HEART_CD);
    cd = was - p.muimiUltLock;
  }
  engine.log(`💗 ${p.name} ใจที่ไม่ยอมแพ้ — ฟื้นพลังชีวิต +${hp} และแต้มสกิล +${sp}${cd ? ` · คูลดาวน์ท่าไม้ตาย -${cd}` : ""}`);
  return { mode: "heart", hp, sp, cd };
}

// คลื่นดาบ / ระเบิดที่กำลังลงผล — p.muimiWave = { bonus, striking } บนตัวมุยมิ (ไม่ใช้ตัวแปรระดับโมดูล: ค้างข้ามแมตช์/เทสต์ได้)
//  striking = ช่วงลูปฟันคน: ทุกเป้าใช้โบนัสคลื่นแทน TOWER_ATK_BONUS
//  หลังลูป = เฉพาะเป้าที่ไม่ใช่ผู้เล่น — หนามน้ำแข็งในแนว (skills.js ต่อคิวไว้หลังคลื่น แล้วคิดดาเมจผ่าน computeAttackBase) จึงแรงเท่าตีคน
//  ล้างทิ้งเมื่อชุดผลหลังคลิปจบ (microtask — ชุดผลรันต่อกันแบบ synchronous จึงไม่มีตีปกติแทรกได้)
function waveBonusAgainst(engine, attacker, target) {
  const wave = attacker.muimiWave;
  if (!wave) return null;
  const isPlayer = !!target && engine.players[target.id] === target;
  return wave.striking || !isPlayer ? wave.bonus : null;
}
// ฟันศัตรูทุกคนใน ids ด้วยพลังโจมตี + bonus (หลบได้ · เกราะรับก่อน · ไม่โดนเพื่อน) → { tried, hits }
function slashAll(engine, p, ids, name, bonus) {
  let tried = 0, hits = 0;
  const wave = { bonus, striking: true };
  p.muimiWave = wave;
  queueMicrotask(() => { if (p.muimiWave === wave) delete p.muimiWave; });
  try {
    for (const id of ids || []) {
      const t = engine.players[id];
      if (!foe(engine, p, t)) continue;
      tried++;
      const res = engine.skillStrike(p, t, name);
      if (res && !res.dodge && !res.blocked) hits++;
    }
  } finally {
    wave.striking = false;
  }
  return { tried, hits };
}
// คลื่นดาบแนว 5×3 ของท่าไม้ตาย — เอฟเฟกต์บนกระดาน (quakeFx: ของถล่มลงทุกช่องในแนว + พื้นระเบิด) + เสียงฟัน ลงพร้อมดาเมจ
function swordWave(engine, p, targets, dir) {
  if (p.pos) engine.boardFx("muimiFx", { kind: "burst", id: p.id, at: { ...p.pos } }); // คลื่นระเบิดรอบตัวตอนเปิดท่า
  if (p.pos && dir) engine.boardFx("quakeFx", { from: { ...p.pos }, dir, len: WAVE_AREA.len, width: WAVE_AREA.width, color: engine.colorOf(p) });
  const out = slashAll(engine, p, targets, "คลื่นดาบสะบั้น", WAVE_ATK_BONUS);
  engine.sfx(SFX.tower);
  return out;
}

// ---------- หายไปซะ: แผนการพุ่ง ----------
//  ผ่านทุกคน (ไม่ชน) ไปยืนช่องว่างไกลสุดในแนว · สิ่งกีดขวาง/ร้านค้า/ขอบแผนที่ = หยุดหน้า
//  met = ศัตรูในแนวก่อนถึงสิ่งกีดขวาง (เรียงใกล้ → ไกล) · contact = ช่องที่มุยมิอยู่ตอนเจอศัตรูคนแรก (จุดตั้งครึ่งวงระหว่างดาบสะบั้น)
function planDash(engine, p, dir) {
  const tiles = engine.chargeTiles(p, dir, DASH.len);
  const line = [];
  let blocked = false;
  for (const c of tiles) {
    if (c.obstacle || c.shop) { blocked = true; break; }
    line.push(c);
  }
  let landIdx = -1;
  line.forEach((c, i) => { if (!c.unitId) landIdx = i; });
  const path = [{ ...p.pos }, ...line.slice(0, landIdx + 1).map((c) => ({ x: c.x, y: c.y }))];
  const met = [];
  let contact = null;
  line.forEach((c, i) => {
    const u = c.unitId ? engine.players[c.unitId] : null;
    if (!foe(engine, p, u) || met.includes(u.id)) return;
    if (!contact) contact = i > 0 ? { x: line[i - 1].x, y: line[i - 1].y } : { ...p.pos };
    met.push(u.id);
  });
  // ลงติดสิ่งกีดขวางพอดี = อาจชนหนามน้ำแข็ง (dashBump เช็คเองว่าใช่หนามไหม)
  const v = Board.LINE_DIRS[dir];
  const spiked = blocked && landIdx === line.length - 1 ? { x: v[0], y: v[1] } : null;
  return { line, path, land: path[path.length - 1], met, contact, spiked };
}
function idsOnTiles(engine, tiles) {
  return Board.unitsOnTiles(engine.boardUnits(), tiles).map((u) => u.id);
}
// ใครโดนการพุ่ง: ระเบิดรอบจุดลง (บดขยี้) · ครึ่งวงจากจุดที่เจอศัตรู (ดาบสะบั้น) · ศัตรูในแนวที่พุ่งผ่าน — ใช้ทั้งตอนลงผลและตอนถามปัด
function dashVictims(engine, p, plan, dir, { tower, crush }) {
  const map = engine.boardMap();
  let tiles = [], ids = plan.met.slice();
  if (crush) {
    tiles = Board.aoeTiles(map, plan.land.x, plan.land.y, CRUSH.range, 1);
    ids = idsOnTiles(engine, tiles);
  } else if (tower && plan.contact) {
    tiles = Board.lineTiles(map, plan.contact.x, plan.contact.y, dir, 1, 1, 1, TOWER_ARC);
    ids = [...new Set([...ids, ...idsOnTiles(engine, tiles)])];
  }
  return { tiles, ids: ids.filter((id) => foe(engine, p, engine.players[id])) };
}
const crushReady = (p) => towerActive(p) && PassiveSeal.on(p) && (p.muimiCrush || 0) >= CRUSH.need;
function dash(engine, p, dir) {
  const tower = towerActive(p);
  // คมดาบแห่งการบดขยี้ (ติดตัว 2): ระหว่างดาบสะบั้น พุ่งครบ CRUSH.need ครั้งแล้ว ครั้งถัดไป = ระเบิดรอบตัว
  const crush = crushReady(p);
  (p.muimiDash = dashBusy(engine, p)).push(engine.roundNumber + DASH.cd);
  const from = { ...p.pos };
  const plan = planDash(engine, p, dir);
  if (plan.land.x !== from.x || plan.land.y !== from.y) {
    engine.rebaseMove(p);
    p.pos = { ...plan.land };
  }
  engine.setDash({ id: p.id, path: plan.path, style: "muimiDash" });
  if (tower && PassiveSeal.on(p)) p.muimiCrush = crush ? 0 : (p.muimiCrush || 0) + 1;
  // พื้นที่ที่โดน: ระเบิดรอบจุดลง · ครึ่งวงจากจุดที่เจอศัตรู หันตามทิศที่พุ่ง · ปกติ = เฉพาะศัตรูที่พุ่งผ่าน
  const { tiles, ids } = dashVictims(engine, p, plan, dir, { tower, crush });
  const name = crush ? CRUSH.name : DASH.name, bonus = crush ? WAVE_ATK_BONUS : 0;
  // ตีโดนใคร = จบตาเดิน (แบบตีปกติ) — ตัดสินตอนกด (endsTurnAfter) · ระหว่างดาบสะบั้นโบนัสโจมตีมาจาก damageBonus อยู่แล้ว
  p.muimiDashEnds = ids.length > 0;
  engine.hitArea(p, tiles.length ? tiles : plan.line.map((c) => ({ x: c.x, y: c.y })), ids);
  const secs = Math.max(0.35, (plan.path.length - 1) * STEP_MS / 1000 + 0.25);
  engine.skillBeat(secs, () => {
    if (!p.alive || !p.pos) return;
    if (plan.spiked) engine.ice.dashBump(p, plan.spiked); // พุ่งไปติดหนามน้ำแข็ง = หนามทำงาน (Ice Spike)
    if (!p.alive || !p.pos) return;
    if (crush) engine.boardFx("muimiFx", { kind: "spin", id: p.id, at: { ...p.pos }, r: CRUSH.range });
    else if (tower && plan.contact) engine.boardFx("muimiFx", { kind: "arc", id: p.id, at: { ...plan.contact }, dir, r: TOWER_ARC });
    else if (ids.length) engine.boardFx("muimiFx", { kind: "slash", id: p.id, hits: ids.map((id) => engine.players[id]).filter((t) => t && t.pos).map((t) => ({ ...t.pos })), dir });
    if (!ids.length) return;
    const res = crush ? slashAll(engine, p, ids, name, bonus) : (() => {
      let tried = 0, hits = 0;
      for (const id of ids) {
        const t = engine.players[id];
        if (!foe(engine, p, t)) continue;
        tried++;
        const r = engine.skillStrike(p, t, name);
        if (r && !r.dodge && !r.blocked) hits++;
      }
      return { tried, hits };
    })();
    engine.sfx(tower ? SFX.tower : SFX.normal);
    if (res.hits > 0) strikeGain(engine, p);
  });
  return crush ? ` — ${CRUSH.name}` : "";
}

// ---------- เสบียงฉุกเฉิน: ความเสียหายหน่วง ----------
function flushDelay(engine, p) {
  const q = p.muimiDelayQ;
  if (!q || !q.length) return;
  const due = q.filter((e) => e.due <= engine.roundNumber);
  if (!due.length) return;
  p.muimiDelayQ = q.filter((e) => e.due > engine.roundNumber);
  if (!p.muimiDelayQ.length) p.muimiDelayQ = null;
  if (!p.alive) return;
  // แยกทีละก้อน (ผู้ใช้: "โดนหลายครั้ง จะคิดแยกกัน") — เกราะ/โล่รับก่อนตามชนิดเดิมของก้อนนั้น
  {
    for (const e of due) {
      if (!p.alive) break;
      const src = (e.src && engine.players[e.src]) || null;
      const before = (p.hp || 0) + (p.armor || 0) + (p.shield || 0);
      engine.withEffectSource(src, () => engine.withElement(e.el, () => {
        engine.dealSettled(p, e.n, e.kind === "direct");
      }));
      const lost = Math.max(0, before - ((p.hp || 0) + (p.armor || 0) + (p.shield || 0)));
      engine.log(`🍖 ${p.name} ความเสียหายที่หน่วงไว้ลง -${lost}`);
      if (p.alive && p.hp <= 0) engine.instantDeath(p);
    }
  }
  if (!p.alive) p.pos = null;
}

module.exports = {
  id: ID,
  IMG,
  EMERGENCY_USES,
  EMERGENCY_HEAL,
  EMERGENCY_ARMOR,
  EMERGENCY_SP,
  DELAY_TURNS,
  DASH,
  CRUSH,
  HEART_HEAL,
  HEART_SP,
  HEART_CD,
  TOWER_HEAL,
  TOWER_SP,
  TOWER_DRAIN,
  TOWER_ARC,
  RESIST_TURNS,
  TOWER_ATK_BONUS,
  WAVE_ATK_BONUS,
  ULT_COOLDOWN_TURNS,
  ARMOR_REGEN_EVERY,
  WAVE_AREA,

  towerActive,
  dashLeft,
  planDash,

  resetCombat(p) {
    p.muimiEmergencyUses = EMERGENCY_USES;
    p.muimiEmergencyUsedRound = 0;
    p.muimiUltLock = 0;
    p.muimiTowerAt = 0; // ลำดับตอนได้ดาบสะบั้น (engine.severStamp — ตัดผลสกิล server/sever.js)
    p.muimiDash = [];
    p.muimiCrush = 0;   // ทักษะเหนือชั้น (ติดตัว 2)
    p.muimiHitSeq = 0;
    p.muimiDashEnds = false;
    p.muimiDelayQ = null;
    delete p.muimiWave;
  },

  // เนิฟ (ผู้ใช้สั่ง 2026-12-06): เกราะฟื้นทุก 3 เทิร์น (ปกติ 2) — ผลของด่านที่ปรับการฟื้นเกราะยังใช้ตามด่าน (Journey.armorRegenDue)
  armorRegenEvery(p) { return isMuimi(p) ? ARMOR_REGEN_EVERY : 0; },
  displayImg(p) { return towerActive(p) ? IMG.ultimate : null; },
  // ตัวเต็มบนกระดาน (view.js → players[].muimi · BoardStage standee) — ทุกคนเห็น
  muimiState(engine, p) {
    if (!isMuimi(p) || (p.summon && !p.summon.full)) return undefined;
    const tower = towerActive(p);
    return { standee: tower ? IMG.modelUb : IMG.model, tower, crush: tower ? p.muimiCrush || 0 : 0 };
  },
  // เสียงตีปกติ (attackSoundOf): ระหว่างดาบสะบั้น = เสียงฟันของท่าไม้ตาย
  attackSound(p) {
    if (!isMuimi(p)) return undefined;
    return towerActive(p) ? SFX.tower : SFX.normal;
  },
  // ท่าตีบนกระดาน (client muimiFx.js): ฟันเสี้ยวจันทร์ · ระหว่างดาบสะบั้น = กวาดครึ่งวง
  attackStyle(p) { return !isMuimi(p) ? null : towerActive(p) ? "muimiArc" : "muimiSlash"; },
  voiceLines(p) { return isMuimi(p) ? { strike: VOICE } : null; },

  // ---------- ระหว่างดาบสะบั้นที่แท้จริง: ตีปกติ = ครึ่งวงรัศมี 2 ธาตุไฟ ----------
  range(p) { return towerActive(p) ? [1, TOWER_ARC] : null; },
  strikeCone(p) { return towerActive(p) ? TOWER_ARC : 0; },
  strikeArc(p) { return towerActive(p); },
  attackElement(engine, p) { return towerActive(p) ? "fire" : null; },
  // คลื่นดาบ / ระเบิดบดขยี้ = หิน · พุ่งตีระหว่างดาบสะบั้น = ไฟ (ถามก่อนลงผล — ทักษะเหนือชั้นยังเป็นค่าก่อนกด)
  skillElement(engine, p, tier) {
    if (!isMuimi(p)) return null;
    if (tier === "ultimate") return "rock";
    if (tier === "secondary" && towerActive(p)) return PassiveSeal.on(p) && (p.muimiCrush || 0) >= CRUSH.need ? "rock" : "fire";
    return null;
  },

  skillPub(p, tier) {
    if (!isMuimi(p) || tier !== "secondary") return null;
    return { ammo: DASH.charges };
  },
  skillLocks(engine, p) {
    if (!isMuimi(p)) return undefined;
    return { secondary: { free: true, cd: dashCooldown(engine, p) } };
  },

  canUseSkill(engine, p, tier) {
    if (!isMuimi(p)) return true;
    if (tier === "basic") {
      return (p.muimiEmergencyUses || 0) > 0 && p.muimiEmergencyUsedRound !== engine.roundNumber;
    }
    if (tier === "secondary") return dashLeft(engine, p) > 0;
    if (tier === "ultimate") return !towerActive(p) && !ultLocked(engine, p);
    return true;
  },

  // เสบียงฉุกเฉิน + หายไปซะ ไม่นับโควตาสกิลหลัก — กดได้แม้ใช้สกิลอื่นไปแล้ว และกดแล้วยังใช้สกิลอื่นได้อีก
  //  (หายไปซะกดซ้ำได้จนหมดจำนวนสะสม · พุ่งตีโดน = จบตา)
  skipsTurnQuota(p, tier) { return isMuimi(p) && (tier === "basic" || tier === "secondary"); },
  ignoresTurnQuota(p, tier) { return isMuimi(p) && (tier === "basic" || tier === "secondary"); },
  // ท่าไม้ตายใช้แล้วจบตาเดินทันทีหลังคลื่นดาบลง (ผู้ใช้ยืนยัน 2026-12-06)
  endsTurn(engine, p, tier) { return isMuimi(p) && tier === "ultimate"; },
  endsTurnAfter(engine, p, tier) {
    if (!isMuimi(p) || tier !== "secondary") return false;
    const ends = !!p.muimiDashEnds;
    p.muimiDashEnds = false;
    return ends;
  },

  // ตัวเลขคูลดาวน์ที่แสดง (view.js muimiUltCd): 10 → 1 ในสิบเทิร์นถัดจากเทิร์นที่ดาบสะบั้นหมด แล้วกดได้เทิร์นต่อจากนั้น
  ultCooldownLeft(engine, p) {
    if (!isMuimi(p) || !ultLocked(engine, p)) return 0;
    return Math.min(ULT_COOLDOWN_TURNS, p.muimiUltLock - engine.roundNumber + 1);
  },

  // ระบบปัดป้องถามเฉพาะคนที่จะโดนจริง (บดขยี้โดนรอบจุดลง · คนหลังสิ่งกีดขวางไม่โดน)
  parryTargets(engine, p, tier, targets, opts = {}) {
    if (!isMuimi(p) || tier !== "secondary" || !opts.dir) return null;
    return dashVictims(engine, p, planDash(engine, p, opts.dir), opts.dir, { tower: towerActive(p), crush: crushReady(p) }).ids;
  },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    p.statuses ||= {};
    if (tier === "basic") {
      p.muimiEmergencyUses = Math.max(0, (p.muimiEmergencyUses || 0) - 1);
      p.muimiEmergencyUsedRound = engine.roundNumber;
      const hp = engine.healHp(p, EMERGENCY_HEAL);
      const armor = engine.healArmor(p, EMERGENCY_ARMOR) || 0;
      const before = p.skillPoints;
      engine.addSkill(p, EMERGENCY_SP);
      const sp = p.skillPoints - before;
      // หน่วงความเสียหายจนจบเทิร์นนี้ (สถานะ 1 เทิร์น — ลดตอนจบเทิร์น)
      p.statuses.muimiDelay = 1;
      engine.log(`🍖 ${p.name} ใช้เสบียงฉุกเฉิน — พลังชีวิต +${hp} · เกราะ +${armor} · แต้มสกิล +${sp} · หน่วงความเสียหายจนจบเทิร์น (เหลือ ${p.muimiEmergencyUses} ครั้ง)`);
      return ` — พลังชีวิต +${hp} · เกราะ +${armor} · แต้มสกิล +${sp}`;
    }
    if (tier === "secondary") return dash(engine, p, opts.dir);
    if (tier === "ultimate") {
      p.statuses.muimiTower = 1; // สแตค (NO_TICK_STATUS) — อยู่จนแต้มสกิลไม่พอให้กิน
      p.muimiTowerAt = engine.severStamp();
      p.muimiCrush = 0;
      // เขียน resist ตรงๆ (ไม่ผ่าน engine.applyBuff) โดยตั้งใจ: applyBuff ประทับ statusAt ทำให้ต้านสถานะนี้กลายเป็น
      //  "บัฟล่าสุด" ที่ stripLatestBuff ดึงทิ้งก่อน — พฤติกรรมเดิมถือว่าเก่ากว่าบัฟอื่นเสมอ
      p.statuses.resist = Math.max(p.statuses.resist || 0, RESIST_TURNS);
      p.transformAt = engine.nextTransformCounter();
      // วีดีโอ (ผู้ใช้สั่ง 2026-12-06): เล่นครั้งแรกของแมตช์ — หลังจากนั้นเป็นการ์ดแจ้งเตือน ไม่หยุดเกม
      p.cutsceneShown ||= {};
      if (!p.cutsceneShown.muimiUltimateFull) { p.cutsceneShown.muimiUltimateFull = true; engine.queueCutscene(p, "muimiUltimateFull"); }
      else engine.notifyTransform(p, "muimiUltimateShort");
      engine.log(`⚔️ ${p.name} ได้รับสถานะ “ดาบสะบั้นที่แท้จริง” และ “ต้านสถานะผิดปกติ” ${RESIST_TURNS} เทิร์น`);
      // คลื่นดาบแนว 5×3: ลงผล "หลังวีดีโอจบ" พร้อมเสียงฟัน · พลังโจมตี +WAVE_ATK_BONUS · เฉพาะศัตรู
      //  การเปิดคลื่นถือว่าได้โจมตีแล้ว = ฟื้นพลังชีวิต/แต้มสกิลของดาบสะบั้นเสมอ (ผู้ใช้สั่ง) · ถูกหลบหมดก็ยังได้สถานะ
      engine.deferAfterCutscene(() => {
        swordWave(engine, p, targets, opts.dir);
        strikeGain(engine, p);
      });
      return " — ได้รับสถานะ ดาบสะบั้นที่แท้จริง";
    }
    return "";
  },

  // ---------- จังหวะ ----------
  onRoundStartTick(engine, p) {
    if (p && p.muimiDelayQ && p.muimiDelayQ.length) flushDelay(engine, p);
    if (!p || !p.alive || !towerActive(p)) return;
    // ดาบสะบั้นที่แท้จริงกินแต้มสกิล TOWER_DRAIN ต่อเทิร์น — แต้มไม่ถึง = หมด (กินแล้วเหลือ 0 พอดียังอยู่)
    if ((p.skillPoints || 0) < TOWER_DRAIN) { endTower(engine, p, "หมดแล้ว (แต้มสกิลไม่พอ)"); return; }
    p.skillPoints -= TOWER_DRAIN;
    engine.log(`⚔️ ${p.name} ดาบสะบั้นที่แท้จริง — แต้มสกิล -${TOWER_DRAIN}`);
  },

  // ตกรอบ = ดาบสะบั้นที่แท้จริงหายไปเฉยๆ (สแตคไม่ลดเอง · ไม่ตั้งคูลดาวน์/ไม่บันทึก)
  onDeath(engine, p) {
    if (!isMuimi(p) || !p.statuses) return;
    delete p.statuses.muimiTower;
    p.muimiCrush = 0;
  },

  // ความเสียหายหน่วง (broadcast — ทุกความเสียหายที่ p ได้รับระหว่างสถานะของเสบียงฉุกเฉิน) → จดคิวไว้ที่ตัว คืนส่วนต่าง −n
  auraIncoming(engine, p, n, kind) {
    if (!(n > 0) || !delayOn(p)) return 0;
    const M = matchOf();
    (p.muimiDelayQ ||= []).push({
      n, src: M.effectSourceId || null, el: lazyRequire("../server/element").current(),
      kind: kind === "direct" ? "direct" : "mixed", due: engine.roundNumber + DELAY_TURNS,
    });
    return -n;
  },

  // ตัดผลสกิล (server/sever.js): ดาบสะบั้นที่แท้จริง — ถูกตัด = จบแบบหมดเอง → เข้าคูลดาวน์ (ต้านสถานะที่ได้พร้อมกันเป็นบัฟกลาง — ไม่แตะ)
  severables(engine, p) {
    if (!isMuimi(p) || !p.statuses || !towerActive(p)) return [];
    return [{
      key: "muimiTower", label: "ดาบสะบั้นที่แท้จริง", at: p.muimiTowerAt || 0,
      cancel() { endTower(engine, p, "ถูกตัด"); },
    }];
  },

  damageBonus(engine, attacker, target, ctx) {
    if (!isMuimi(attacker)) return 0;
    // คลื่นดาบ / ระเบิดบดขยี้: ไม่ใช่ตีปกติ จึงไม่ใส่ ctx.muimiTowerAtk (ป้ายนั้นใช้ในฉากตีปกติ)
    const wave = waveBonusAgainst(engine, attacker, target);
    if (wave != null) return wave;
    if (!towerActive(attacker)) return 0;
    ctx.muimiTowerAtk = TOWER_ATK_BONUS;
    return TOWER_ATK_BONUS;
  },

  // ตีปกติโดน (attack.strike เรียกต่อเป้า) — การตี 1 ครั้งที่โดนหลายคน (ครึ่งวง) ได้ผลครั้งเดียว (แยกครั้งด้วย engine.cmdSeq)
  onAttackLanded(engine, attacker) {
    if (!isMuimi(attacker)) return null;
    const seq = engine.cmdSeq;
    if (seq && attacker.muimiHitSeq === seq) return null;
    attacker.muimiHitSeq = seq;
    const g = strikeGain(engine, attacker);
    if (!g) return null;
    const tower = g.mode === "tower";
    return [{
      name: `${tower ? "ดาบสะบั้นที่แท้จริง" : "ใจที่ไม่ยอมแพ้"} — ฟื้นพลังชีวิต +${g.hp} · แต้มสกิล +${g.sp}${g.cd ? ` · คูลดาวน์ท่าไม้ตาย -${g.cd}` : ""}`,
      img: tower ? IMG.skill3 : IMG.base,
    }];
  },
  // ป้ายโบนัสพลังโจมตีระหว่างดาบสะบั้น (ctx.muimiTowerAtk จาก damageBonus)
  attackFxNames(attacker, ctx) { return ctx.muimiTowerAtk > 0 ? [`ดาบสะบั้นที่แท้จริง — พลังโจมตี +${ctx.muimiTowerAtk}`] : []; },
};
