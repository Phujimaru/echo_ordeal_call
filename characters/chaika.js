// ============================================================
//  ไจกะ ทราบัน — มนุษย์ · กลาง · id "chaika" · สเปกผู้ใช้ 2026-12-03 (GRID_PLAN §7.48 · GAME_SYSTEM §70)
//
//  ค่าพื้นฐาน: เลือด 10 · เกราะ 5 · เดิน 3 · ตีปกติ (ยิง) เลือก 1 คน ระยะ 1–4 · ไม่มีธาตุ (กายภาพ) · กระสุนเวทย์ = เวท
//  สกิลพื้นฐาน ประจำตำแหน่งกันโดะ (0): สลับเปิด/ปิด · เปิด = เดินไม่ได้ · ตีปกติเป็นแนว 7×1 โดนศัตรูทุกคนในแนว
//   · ปิด = เดินต่อได้ (ระยะที่เหลือ ถ้าตานี้ยังไม่ได้ใช้สกิลอื่น) + คูลดาวน์ 1 เทิร์น · ไม่กินโควตาสกิล
//  สกิลรอง ร่ายเวทย์ (3): เลือกกระสุนจากลังเพลิง (หรือนัดสำรอง = 0 แต้ม) → ตีปกติครั้งถัดไป = ยิงกระสุนนั้น
//   · ยังไม่ยิง = ถอดไปเป็นนัดสำรองได้ (ปุ่ม HUD · ช่องสำรอง 1 นัด) · ระหว่างบรรจุอยู่ร่ายซ้ำไม่ได้
//  ท่าไม้ตาย ลังเพลิง (0): สร้างกระสุนที่ไม่มีในลัง 1 นัด = เสียเลือด 1 ทะลุเกราะ (เลือดเหลือ 1 สร้างไม่ได้)
//   · เริ่มเกมลังเต็มทั้ง 7 แบบ · แบบละ 1 นัด · ไม่กินโควตาสกิล ไม่ล็อกการเดิน
//  ติดตัว 1 เจ้าหญิงแห่งจักรวรรดิที่ล่มสลาย: แต้มไม่พอ = จ่ายส่วนต่างด้วยเกราะ→เลือด 1:1 (ห้ามจนตาย)
//   · ปุ่ม HUD "จ่ายด้วยเลือด" = จ่ายด้วยเลือดทั้งหมด · การ์ดราชินี: ร่ายเวทย์ฟรี และกระสุนไม่หายจากลัง
//  ติดตัว 2 กระสุนเวทย์ (ดาเมจ = ค่าของกระสุน + บัฟพลังโจมตี · ยิงแทนตีปกติ จบตา):
//   Ripper 🌑 3 + เลือดไหล 2 · Blinder ✨ เลือกจุดในระยะยิง ระเบิดข้าวหลามตัดรัศมี 4 ศัตรูในวงมองไม่เห็นไจกะ+ทีม 2 เทิร์น
//   Locator (ไม่มีธาตุ) ยิงขึ้นฟ้า: ทุกคนที่ซ่อน (ล่องหน/หายตัว/พุ่ม) เผยตัวจนจบเทิร์น · ล้างดีบัฟตัวเอง 2 ตัว · เลือด/เกราะกลับเป็นค่าต้นเทิร์น
//   Boiler 🔥💧 4: มีคราบอยู่ = ไฟลงพร้อมดาเมจ (ปฏิกิริยาก่อน) แล้วแปะน้ำทีหลัง · ไม่มีคราบ = แปะไฟ แล้วดาเมจเป็นน้ำ (ปฏิกิริยาพร้อมดาเมจ)
//   Slugger 🪨 ดาเมจตีปกติ + ผลักไปสุดระยะยิง · ชนก่อนถึง = เสียเพิ่มตามระยะที่ไถล (อย่างน้อย 1 · สูงสุด 4)
//   Commander 🌪️ 3 · กรอบกว้าง 3 ยาวตามระยะยิง (4×3 / ตั้งปืน 7×3) · ลมพัดพาคราบธาตุ
//   Intruder ☠️ 2 + ช็อต 1 + พิษร้าย 2 · ฟื้นเลือดตัวเอง 2 ต่อคนที่โดน (สูงสุด 4)
//   Blinder/Locator ไม่มีดาเมจ ไม่ทิ้งการ์ด แต่ยิงแล้วจบตา (ปุ่ม HUD "ยิง" แทนตีปกติระหว่างบรรจุ)
//  คลิปผู้ใช้: start = ตอนบรรจุครั้งแรกของเกม (Ripper/Boiler/Locator) · shoot = ก่อนฉากยิง · hit = หลังกระสุนโดนเป้า (Ripper/Blinder/Boiler/Intruder)
//   · ตั้งปืน = คลิป stance (ครั้งแรกของเกม) · การกระทำที่มีคลิปไม่มีเสียงเอฟเฟกต์ (กฎผู้ใช้ 2026-11-03)
//
//  Claude ตัดสินเอง (บอกผู้ใช้แล้ว): ตั้งปืน/ลังเพลิง/ถอดกระสุน ไม่กินโควตา · คูลดาวน์ตั้งปืน = ปลดเทิร์น N ตั้งใหม่ได้เทิร์น N+2 ·
//   ร่ายเวทย์ระหว่างบรรจุไม่ได้ · นัดสำรองมีช่องเดียว · Slugger ทิศผลัก = แกนหลักจากไจกะไปเป้า · ชนตอนท้ายเสียเพิ่มขั้นต่ำ 1 ·
//   Blinder หลบได้รายคน · ลบสกิลติดตัว = ไม่จ่ายด้วยเลือด และกระสุนเหลือแค่ดาเมจ/ธาตุ (ผลพิเศษไม่ทำงาน)
// ============================================================
const PassiveSeal = require("../server/passiveSeal");

const ID = "chaika";
const DIR = "/characters/chaika";

const RANGE = 4, STANCE_RANGE = 7, WIDE = 3;
const CRAFT_HP = 1;
const SECONDARY_COST = 3; // ราคาร่ายเวทย์ใน characters.js
const BLIND_RADIUS = 4, BLIND_TURNS = 2;
const BLEED = 2, SHOCK_TURNS = 1, POISON_TURNS = 2, HEAL_PER = 2, HEAL_MAX = 4;
const SLUG_MAX = 4;
const LOCATOR_CLEANSE = 2;
const BLAST_BEAT = 1.4;
const BLIND_BEAT = 1.1;   // Blinder: กระสุนโค้งลงแล้วแสงจ้าสุด → ตัดเข้าคลิป hit
const HIT_CUT_SEC = 1.4;  // ฉากยิงก่อนตัดเข้าคลิป hit (หลังกระสุนระเบิดที่เป้า)
const SHOT_FX_SEC = 2.2;
const AFTER_CLIP_FX_SEC = 1.6; // หลังคลิป hit: พักให้เอฟเฟกต์ปฏิกิริยา/ตกรอบเล่นก่อนไปตาถัดไป
const AFTER_CLIP_GAP = 0.2;     // รอให้ client ปิดคลิปก่อนส่งเอฟเฟกต์/เสียง
const SLUG_FX_SEC = 1.4;        // ผลัก Slugger (ไถล + ชน)  // ฉากยิงที่ไม่มีคลิป hit / ยิงพลาด — ให้เอฟเฟกต์เล่นจบ   // วินาที: กระสุนวิ่ง/ระเบิดบนกระดานก่อนผลลง (ยิงจากปุ่ม HUD)

const IMG = {
  base: `${DIR}/chaika.jpg`, cover: `${DIR}/chaika_model.webp`,
  basic: `${DIR}/skill1.jpg`, secondary: `${DIR}/skill2.webp`, ultimate: `${DIR}/chaika_model.webp`,
};
// กระสุน 7 แบบ · dmg null = ดาเมจตีปกติ · clip = คลิปที่มีจริง (ความยาวปัดขึ้น)
const BULLETS = {
  ripper: { name: "The Ripper", icon: "🌑", el: "dark", dmg: 3, clip: { start: 7, shoot: 7, hit: 5 } },
  blinder: { name: "The Blinder", icon: "✨", el: "light", dmg: 0, hud: "tile", clip: { shoot: 6, hit: 4 } },
  locator: { name: "The Locator", icon: "🎯", el: null, dmg: 0, hud: "self", clip: { start: 4, shoot: 9 } },
  boiler: { name: "The Boiler", icon: "♨️", el: "fire", dmg: 4, clip: { start: 6, shoot: 8, hit: 4 } },
  slugger: { name: "The Slugger", icon: "🪨", el: "rock", dmg: null, clip: { shoot: 8 } },
  commander: { name: "The Commander", icon: "🌪️", el: "wind", dmg: 3, clip: { shoot: 10 } },
  intruder: { name: "The Intruder", icon: "☠️", el: "poison", dmg: 2, clip: { shoot: 9, hit: 4 } },
};
const KEYS = Object.keys(BULLETS);
const DESC = {
  ripper: "ดาเมจ 3 · เลือดไหล 2",
  blinder: "เลือกจุดในระยะยิง · ข้าวหลามตัดรัศมี 4 · ศัตรูในวงมองไม่เห็นไจกะและทีม 2 เทิร์น",
  locator: "ยิงขึ้นฟ้า · ทุกคนที่ซ่อนเผยตัวจนจบเทิร์น · ล้างดีบัฟตัวเอง 2 · เลือด/เกราะกลับเป็นค่าต้นเทิร์น",
  boiler: "ดาเมจ 4 · ไฟแล้วน้ำ",
  slugger: "ผลักไปสุดระยะยิง · ชนก่อนถึง = เสียเพิ่มตามระยะไถล (สูงสุด 4)",
  commander: "ดาเมจ 3 · กรอบกว้าง 3 ยาวตามระยะยิง · พัดพาธาตุ",
  intruder: "ดาเมจ 2 · ช็อต 1 · พิษร้าย 2 · ฟื้นเลือด 2 ต่อคนที่โดน (สูงสุด 4)",
};
const CUT = { stance: "chaikaStance" };
const VIDEO = { stance: `${DIR}/stance.mp4` };
for (const k of KEYS) for (const part of Object.keys(BULLETS[k].clip)) {
  CUT[`${k}_${part}`] = `chaika_${k}_${part}`;
  VIDEO[`${k}_${part}`] = `${DIR}/${k}_${part}.mp4`;
}
const STYLE = { ripper: "chaikaRipper", boiler: "chaikaBoiler", slugger: "chaikaSlugger", commander: "chaikaCommander", intruder: "chaikaIntruder" };

const lazy = {};
const Board = () => lazy.board || (lazy.board = require("../server/board"));
const Element = () => lazy.el || (lazy.el = require("../server/element"));

const isChaika = (p) => !!p && p.characterId === ID && !p.summon;
const passiveOn = (p) => isChaika(p) && PassiveSeal.on(p);
const roundOf = (engine) => engine.roundNumber || 0;
// "N เทิร์น" ของสถานะที่ใส่ให้คนอื่น = นับแบบเกม: เป้าเดินไปแล้ว/กำลังเดินในเทิร์นนี้ = อยู่ถึงจบเทิร์นหน้า (แบบ Ophy · GRID_PLAN §7.4)
const turnsFor = (engine, t, n) => n + (engine.hasActed(t.id) || engine.actorId === t.id ? 1 : 0);
function fresh() {
  return {
    stance: null, stanceReady: 0, loaded: null, reserve: null,
    crate: Object.fromEntries(KEYS.map((k) => [k, true])),
    blood: false, flareRound: null, roundHp: null, roundArmor: null,
    hits: [], boilPre: false, firing: null,
  };
}
function st(p) { if (!p.chaika) p.chaika = fresh(); return p.chaika; }
const loadedKey = (p) => (isChaika(p) && p.chaika && p.chaika.loaded ? p.chaika.loaded.k : null);
const shotRange = (p) => (isChaika(p) && p.chaika && p.chaika.stance ? STANCE_RANGE : RANGE);
const dist = (a, b) => Math.abs(Board().wdx(a.x, b.x)) + Math.abs(b.y - a.y);

// คลิปเล่นครั้งเดียวต่อเกม (ผู้ใช้สั่ง 2026-12-03: ตั้งปืน + start ของกระสุน) — จดใน p.cutsceneShown ของระบบกลาง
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
  const want = st(p).blood ? cost : Math.max(0, cost - (p.skillPoints || 0));
  return want > 0 && bloodRoom(p) >= want ? want : 0;
}
const canPay = (p, cost) => (p.skillPoints || 0) >= cost || bloodNeed(p, cost) > 0;

// ---------- ยิงจากปุ่ม HUD (Blinder / Locator) ----------
function blinderTiles(engine, p) {
  if (!p.pos) return [];
  return Board().tilesInRange(engine.boardMap(), p.pos.x, p.pos.y, [0, shotRange(p)], engine.sizeOf(p));
}
function diamond(engine, c, r) {
  const map = engine.boardMap();
  const out = [];
  for (let dx = -r; dx <= r; dx++) for (let dy = -(r - Math.abs(dx)); dy <= r - Math.abs(dx); dy++) {
    const x = Board().wx(c.x + dx), y = c.y + dy;
    if (Board().inBounds(map, x, y)) out.push({ x, y });
  }
  return out;
}
function boardFx(engine, kind, extra) {
  const p = extra && extra.id ? engine.players[extra.id] : null;
  const at = extra && extra.at ? extra.at : p && p.pos ? { ...p.pos } : null;
  try { engine.boardFx("chaikaFx", { kind, ...extra, at }); } catch (_) { /* เทสต์ไม่มีห้อง */ }
}
function hudFire(engine, p, tile) {
  if (!engine.canAct(p)) return false;
  const s = st(p);
  const k = loadedKey(p);
  const b = k && BULLETS[k];
  if (!b || !b.hud) return false;
  if (b.hud === "tile" && (!tile || !blinderTiles(engine, p).some((t) => t.x === tile.x && t.y === tile.y))) return false;
  s.loaded = null;
  p.didAttackRound = true;
  if (engine.action) engine.action.locked = true;
  require("../server/visibility").onHostileAct(p, "strike");
  engine.log(`🔫 ${p.name} ยิง ${b.name}`);
  if (b.clip.shoot) engine.queueCutscene(p, CUT[`${k}_shoot`]);
  const center = b.hud === "tile" ? { x: tile.x, y: tile.y } : { ...p.pos };
  engine.deferAfterCutscene(() => {
    if (k === "blinder") {
      const tiles = diamond(engine, center, BLIND_RADIUS);
      boardFx(engine, "blinder", { id: p.id, from: p.pos ? { ...p.pos } : null, at: center, tiles, clip: true });
      // กระสุนถึง → คลิป hit → แล้วค่อยเกิดผล (ผู้ใช้สั่ง 2026-12-03) · ไม่มีใครโดน = ไม่มีคลิป ผลลงทันที
      engine.skillBeat(BLIND_BEAT, () => {
        const hit = rollBlinder(engine, p, tiles);
        if (hit.length && b.clip.hit) {
          engine.queueCutscene(p, CUT.blinder_hit);
          // หลังคลิป: ออกจากฉากคลิปก่อน (จังหวะพัก) แล้วผลลง + พักให้เห็นเอฟเฟกต์
          engine.deferAfterCutscene(() => engine.skillBeat(AFTER_CLIP_GAP, () => { landBlinder(engine, p, hit); engine.skillBeat(AFTER_CLIP_FX_SEC, () => {}); }));
        } else landBlinder(engine, p, hit);
      });
    } else {
      boardFx(engine, "locator", { id: p.id, at: center, clip: true });
      engine.skillBeat(BLAST_BEAT, () => landLocator(engine, p));
    }
  });
  engine.pausePlayingForCutscene(undefined, { endTurn: true });
  engine.broadcastState();
  return true;
}
// ตอนกระสุนระเบิด: ใครในวงบ้าง (ศัตรู) · ทอยหลบรายคน → คนที่โดน (ผลยังไม่ลง)
function rollBlinder(engine, p, tiles) {
  const keys = new Set(tiles.map((t) => `${t.x},${t.y}`));
  const B = Board();
  const victims = Object.values(engine.players).filter((t) => t.alive && t.pos && t.id !== p.id && !engine.sameTeam(p, t)
    && B.footprint(t.pos.x, t.pos.y, engine.sizeOf(t)).some((c) => keys.has(`${c.x},${c.y}`)));
  require("../server/visibility").onAreaHit(p, victims.map((t) => t.id));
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
  engine.log(`🎯 ${p.name} The Locator — ทุกคนที่ซ่อนเผยตัวจนจบเทิร์น${n ? ` · ล้างดีบัฟ ${n}` : ""}`);
}

// ---------- ผลหลังยิงด้วยตีปกติ ----------
function slugPush(engine, p, ids) {
  const ctx = engine.ice.begin();
  const R = shotRange(p);
  for (const id of ids) {
    const t = engine.players[id];
    if (!t || !t.alive || !t.pos || !p.pos) continue;
    const dx = Board().wdx(p.pos.x, t.pos.x), dy = t.pos.y - p.pos.y;
    const dir = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    if (!dir.x && !dir.y) continue;
    const n = R - dist(p.pos, t.pos);
    if (n <= 0) continue;
    const from = { ...t.pos };
    const mark = ctx.events.length;
    engine.ice.pushUnit(t, dir, ctx, n);
    const collide = ctx.events.slice(mark).some((e) => e.kind === "knock" && e.id === t.id && e.collide);
    if (!collide || !t.alive) continue;
    const slid = t.pos ? dist(from, t.pos) : 0;
    const extra = Math.min(SLUG_MAX, Math.max(1, slid));
    engine.dealMixed(t, extra, false);
    engine.log(`🪨 ${t.name} ชนสิ่งกีดขวาง — เสียเพิ่ม -${extra}`);
    if (t.alive && t.hp <= 0) engine.instantDeath(t);
    if (!t.alive) t.pos = null;
  }
  engine.ice.flush(ctx);
  return engine.ice.fxSeconds ? engine.ice.fxSeconds(ctx) : 0.6;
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

// ---------- ปุ่มหลายตัวเลือก ----------
function loadChoices(p) {
  const s = st(p);
  const q = ((p.statuses && p.statuses.freecast) || 0) > 0;
  return KEYS.map((k) => {
    const b = BULLETS[k];
    const reserve = s.reserve === k;
    // ราคาจริงสูตรเดียวกับที่ useSkill หัก (ภาษีกลางคืน/การเดินทาง/ภาระเวท) · นัดสำรอง/การ์ดราชินี = 0
    const cost = reserve || q ? 0 : require("../server/skills").skillCostOf(p, "secondary", SECONDARY_COST, { form: k });
    const have = !!s.crate[k] || reserve;
    return {
      key: k, name: b.name, icon: b.icon, desc: DESC[k], cost, free: false, // ร่ายเวทย์กินโควตาสกิลเสมอ (นัดสำรอง/การ์ดราชินีแค่ไม่เสียแต้ม)
      locked: !!s.loaded || !have, payable: cost > 0 && canPay(p, cost) || undefined,
      fresh: reserve || undefined,
    };
  });
}
function craftChoices(p) {
  const s = st(p);
  return KEYS.map((k) => ({
    key: k, name: BULLETS[k].name, icon: BULLETS[k].icon, desc: DESC[k], cost: 0,
    locked: !!s.crate[k] || (p.hp || 0) <= CRAFT_HP,
  }));
}

module.exports = {
  id: ID, IMG, VIDEO, CUT, BULLETS, KEYS,
  CLIP_SEC: Object.fromEntries([["stance", 5], ...KEYS.flatMap((k) => Object.entries(BULLETS[k].clip).map(([part, sec]) => [`${k}_${part}`, sec]))]),

  resetCombat(p) { if (isChaika(p)) p.chaika = fresh(); },

  // ---------- ระยะ/รูปการยิงปกติ ----------
  range(p) {
    if (!isChaika(p)) return null;
    const k = loadedKey(p);
    if (k && BULLETS[k].hud) return [1, 0]; // Blinder/Locator: ยิงจากปุ่ม HUD
    return [1, shotRange(p)];
  },
  attackLane(p) { return isChaika(p) && !!(p.chaika && p.chaika.stance) && loadedKey(p) !== "commander"; },
  strikeRect(p) { return isChaika(p) && loadedKey(p) === "commander" ? [shotRange(p), WIDE] : null; },
  movBlocked(engine, p) { return isChaika(p) && !!(p.chaika && p.chaika.stance); },

  attackBaseOverride(engine, a) {
    const k = loadedKey(a);
    return k && BULLETS[k].dmg != null ? BULLETS[k].dmg : 1;
  },
  attackElement(engine, p) {
    const k = loadedKey(p);
    if (!k) return null;
    if (k === "boiler") return p.chaika.boilPre ? "water" : "fire";
    return BULLETS[k].el;
  },
  // หลังด่านหลบ ก่อนดาเมจ = นับว่ากระสุนโดน (นัดสังหารด้วย — onStrikeLanded ไม่ถูกเรียกเมื่อเป้าตาย → คลิป hit/ฟื้นเลือดต้องนับตรงนี้)
  beforeStrikeHit(engine, a, t, { counter } = {}) {
    const k = loadedKey(a);
    if (counter || !k) return null;
    const s = st(a);
    s.hits.push(t.id);
    if (k !== "boiler") return null;
    s.boilPre = false;
    if (!passiveOn(a) || Element().auraOf(t)) return null;
    Element().apply(t, "fire", a); // ไม่มีคราบ: แปะไฟก่อน → ดาเมจเป็นน้ำ (ปฏิกิริยาพร้อมดาเมจ)
    s.boilPre = true;
    return null;
  },
  onStrikeLanded(engine, a, t, { counter } = {}) {
    const k = loadedKey(a);
    if (!k || counter) return null;
    const s = st(a);
    if (!passiveOn(a)) return [BULLETS[k].name];
    if (k === "ripper") engine.applyBleed(t, BLEED);
    else if (k === "boiler" && !s.boilPre && t.alive) engine.elementApply(t, "water", a);
    else if (k === "intruder") { engine.applyShock(t, turnsFor(engine, t, SHOCK_TURNS)); engine.applyPoison(t, turnsFor(engine, t, POISON_TURNS)); }
    s.boilPre = false;
    return [BULLETS[k].name];
  },
  afterBoardAttack(engine, a) {
    const k = loadedKey(a);
    if (!k) return null;
    const s = st(a);
    const ids = [...new Set(s.hits)];
    s.hits = [];
    s.loaded = null;
    s.firing = { k, hit: ids.length > 0 };
    engine.log(`🔫 ${a.name} ยิง ${BULLETS[k].name}`);
    // ผลหลังฉาก (ต่อจากคลิป hit ถ้ามี): ปล่อยเอฟเฟกต์ปะทะที่เลื่อนไว้ → ฟื้นเลือด (Intruder) / ผลัก (Slugger)
    //  ปล่อยหลังออกจากฉากคลิปแล้ว (AFTER_CLIP_GAP) — ส่งตอนคลิปยังค้างบนจอ = client ตัดเสียงทิ้ง (ตัวกันเสียงระหว่างคลิป)
    const on = passiveOn(a);
    return () => {
      const hasFx = !!(a.chaika && a.chaika.afterClipFx && a.chaika.afterClipFx.length);
      const push = on && k === "slugger" && ids.length > 0;
      setTimeout(() => engine.withEffectSource(a, () => {
        releaseHitFx(engine, a);
        if (on && k === "intruder" && ids.length) {
          const n = Math.min(HEAL_MAX, HEAL_PER * ids.length);
          engine.healHp(a, n);
          engine.log(`☠️ ${a.name} ฟื้นเลือด +${n}`);
        }
        if (push) slugPush(engine, a, ids);
        engine.broadcastState();
      }), AFTER_CLIP_GAP * 1000);
      return AFTER_CLIP_GAP + Math.max(hasFx ? AFTER_CLIP_FX_SEC : 0, push ? SLUG_FX_SEC : 0, 0.3);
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
  attackSound(p) { return loadedKey(p) ? "chaika_mute" : "chaika_shot"; }, // กระสุนมีคลิป = ไม่มีเสียงเอฟเฟกต์
  // ฉากยิงกระสุน: ซูม 0.48 + กระสุนวิ่งถึงเป้า ~0.5 + ระเบิด → มีคลิป hit = ตัดเข้าคลิปทันทีหลังระเบิด (ผู้ใช้ 2026-12-03 "เว้นนานเกิน")
  //  ไม่มีคลิป hit = รอเอฟเฟกต์จบ (ผลัก Slugger เล่นต่อหลังฉาก)
  attackFxTotal(engine, p) {
    const f = isChaika(p) && p.chaika && p.chaika.firing;
    if (!f) return 0;
    return f.hit && BULLETS[f.k].clip.hit ? HIT_CUT_SEC : SHOT_FX_SEC;
  },

  // ---------- สกิล ----------
  skillCost(p, tier, base, opts = {}) {
    if (!isChaika(p) || tier !== "secondary") return base;
    return opts && opts.form && st(p).reserve === opts.form ? 0 : base;
  },
  // นัดสำรอง = ฟรีจริง (ไม่คิดภาษีกลางคืน/การเดินทาง — สเปก "ยิงรอบหน้าไม่ใช้แต้ม")
  skillFree(p, tier, opts) { return isChaika(p) && tier === "secondary" && !!(opts && opts.form) && !!p.chaika && p.chaika.reserve === opts.form; },
  bloodPay(engine, p, tier, cost) { return bloodNeed(p, cost); },
  payBlood(engine, p, n) {
    for (let i = 0; i < n && p.alive; i++) {
      if ((p.armor || 0) > 0) engine.loseArmor(p); else engine.loseHp(p);
    }
    engine.log(`🩸 ${p.name} จ่ายด้วยเลือด ${n}`);
  },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isChaika(p)) return true;
    const s = st(p);
    const r = roundOf(engine);
    if (tier === "basic") return !!s.stance || r >= s.stanceReady;
    if (tier === "secondary") {
      const k = opts.form;
      if (!BULLETS[k] || s.loaded) return false;
      if (!s.crate[k] && s.reserve !== k) return false;
      // การ์ดราชินีจะถูกใช้กับร่ายเวทย์ครั้งนี้ (useSkill หัก freecast หลังด่านนี้) → กระสุนไม่หายจากลัง
      s.queenFree = s.reserve !== k && ((p.statuses && p.statuses.freecast) || 0) > 0 && passiveOn(p);
      return true;
    }
    if (tier === "ultimate") {
      const k = opts.form;
      return !!BULLETS[k] && !s.crate[k] && (p.hp || 0) > CRAFT_HP;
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
        s.stance = null;
        s.stanceReady = r + 2;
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
      engine.withEffectSource(null, () => engine.loseHp(p));
      boardFx(engine, "craft", { id: p.id, bullet: k });
      engine.log(`⚰️ ${p.name} สร้าง ${BULLETS[k].name} (เลือด -${CRAFT_HP})`);
      return ` — ${BULLETS[k].name}`;
    }
    return "";
  },
  skillSound() { return null; },
  skillPub(p, tier) {
    if (!isChaika(p)) return null;
    const s = st(p);
    if (tier === "basic") return s.stance ? { active: true } : null;
    if (tier === "secondary") return { choices: loadChoices(p) };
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
        ...(BULLETS[k].hud === "tile" ? { tiles: my ? blinderTiles(engine, p) : [], blast: BLIND_RADIUS } : {}),
        disabled: !my,
      });
    }
    if (k) out.push({ key: "chaika:unload", icon: "📦", name: "ถอดกระสุน", disabled: !my || !!s.reserve });
    if (passiveOn(p)) out.push({ key: "chaika:blood", icon: "🩸", name: "จ่ายด้วยเลือด", on: !!s.blood });
    return out;
  },
  charAction(engine, p, key, { tile } = {}) {
    if (!isChaika(p)) return false;
    const s = st(p);
    if (key === "chaika:fire") return hudFire(engine, p, tile);
    if (key === "chaika:blood") { s.blood = !s.blood; engine.broadcastState(); return true; }
    if (key === "chaika:unload") {
      if (!engine.canAct(p) || !s.loaded || s.reserve) return false;
      s.reserve = s.loaded.k;
      s.loaded = null;
      engine.log(`📦 ${p.name} ถอด ${BULLETS[s.reserve].name} เก็บเป็นนัดสำรอง`);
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
  exposesAll(engine) {
    const r = roundOf(engine);
    return Object.values(engine.players).some((q) => isChaika(q) && q.alive && q.chaika && q.chaika.flareRound === r);
  },

  // ---------- จังหวะ ----------
  onRoundStartTick(engine, p) {
    if (!isChaika(p)) return;
    const s = st(p);
    s.roundHp = p.hp;
    s.roundArmor = p.armor;
  },
  onDeath(engine, p) { if (isChaika(p) && p.chaika) { p.chaika.stance = null; p.chaika.loaded = null; } },

  severables(engine, p) {
    if (!isChaika(p) || !p.chaika) return [];
    const s = p.chaika, out = [];
    if (s.stance) out.push({ key: "chaikaStance", label: "ประจำตำแหน่งกันโดะ", at: s.stance.at || 0, cancel() { s.stance = null; s.stanceReady = roundOf(engine) + 2; } });
    if (s.loaded) out.push({ key: "chaikaLoaded", label: BULLETS[s.loaded.k].name, at: s.loaded.at || 0, cancel() { s.loaded = null; } });
    return out;
  },

  // ---------- ข้อมูลให้ client (players[].chaika) ----------
  chaikaState(engine, p, mine) {
    if (!isChaika(p) || !p.chaika) return undefined;
    const s = p.chaika;
    const pub = { stance: !!s.stance, loaded: s.loaded ? s.loaded.k : null };
    if (!mine) return pub;
    return { ...pub, reserve: s.reserve, crate: KEYS.filter((k) => s.crate[k]), blood: s.blood };
  },
};
