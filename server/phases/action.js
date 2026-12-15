// เฟสกระดาน (ระบบใหม่แบบ Fire Emblem — GRID_PLAN.md §4): ลำดับเดิน → ตาเดินของแต่ละคน
//  ORDER  = เปิดแต้มแล้วเรียงลำดับเดิน (แบนเนอร์ "ลำดับเดิน")
//  ACTION = ตาของ match.actorId: เดิน 1 ครั้ง (ย้อนได้) · สกิล/ไอเทม/ซื้อของ (ทำแล้วเดินไม่ได้อีก) · โจมตี/รอ = จบตา
//  ATTACKING = ฉากตี/ตีสวน/ถอย ของคนที่กำลังเดินอยู่ (จบฉากแล้วไปคนถัดไป)
//  กติกากระดานล้วน (เดิน/ระยะ/สวน/ถอย) อยู่ใน server/board.js — ไฟล์นี้แค่ต่อเข้ากับ match
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  placeOnBoard, expireChasm, boardMap, boardUnits, boardBlocked, movOf, baseMovOf, rangeOf, turnOrderOf,
  beginOrder, nextActor, canAct, lockMove, lockStrike, rebaseMove, moveTo, undoMove, attackTarget, useCardSet, setTakeCard, setAutoTakeCard, answerTakeCard, waitAction, finishActor, watchActorDeath,
  removeFromOrder, joinOrder, hasActed, areaRange, resolveArea, areaTiles, tileArea, counters, tileEndEffect,
  sizeOf, boxOf, resizeUnit, breakObstacles, addChasm, smashes, tileFree, chargeTiles, lanes, laneLen, strikeRect, strikeCone, strikeArc, strikeRay, canStrike, laneVictims,
  actionTimeUp, clockOf, freshMove, hopTiles, stuck, nearFreeTile, resumeAction, runExtras, resumeFrom,
  walkUndoPatch, startMap, flowerWalk, swims, flies, walksThrough, walkUnits, leashOf, tauntOf, tauntAllows,
});

const { CHAR_BY_ID } = require("../../characters");
const CHAR_HOOKS = require("../../characters/index");
const Status = require("../../characters/_universal_status");
const { ACTION_TIME, ORDER_TIME, GOLD_ORDER_FIRST, GOLD_ORDER_NORMAL, GOLD_ORDER_LAST, DEFAULT_MOV, DEFAULT_RANGE } = require("../constants");
const dayNight = require("../dayNight");
const CYCLE_SCENE_TIME = 3.7; // วินาที — ฉากกลางวัน/กลางคืน 3.5 วิ + เผื่อ
const Board = require("../board");
const match = require("../match");
const combat = require("../combat");
const cardDeck = require("../deck");
const attack = require("./attack");
const endTurnPhase = require("./endTurn");
const lobby = require("../lobby");
const shop = require("../shop");
const timers = require("../timers");
const view = require("../view");
const Visibility = require("../visibility");
const { engine } = require("../engine");
const Ice = require("../ice");
const Duo = require("../duo");
const Soot = require("../soot");
const Ride = require("../ride");
const Voice = require("../voice");
const TimeStop = require("../timeStop");
const Dim = require("../dimension");
const Summon = require("../summon");
const UnitAi = { order: () => require("../unitAi").order(), isAi: (u) => require("../unitAi").isAi(u), start: (u) => require("../unitAi").start(u) }; // ตัวอัญเชิญที่ AI คุม (require ตอนเรียก — กัน require วน)
const Fodlan = require("../fodlan");
const ClockUp = require("../clockUp");

// ---------- ตำแหน่งบนกระดาน ----------
//  สิ่งกีดขวางที่ถูกพังในภูมิภาคนี้ (Echo ตัวใหญ่เดินพัง) = match.board.broken ["x,y"…] — เปลี่ยนภูมิภาคแล้วกลับมาครบ
//  แผนที่ที่ใช้จริง = แผนที่ภูมิภาคหักช่องที่พังออก + ชั้นน้ำแข็ง/หนามที่สร้างระหว่างเกม (server/ice.js)
//  แคชตาม brokenVer + iceVer · client ได้ terrain/special ชุดนี้ไปวาด
function boardMap() {
  const b = match.board;
  const base = Board.mapOf(b ? b.area : 1);
  const fv = Fodlan.layerVer(); // Fodlan: ชั้นของด่าน (เรือ ไฟลาม สะพานน้ำแข็ง … — server/fodlan/stageN.js)
  if (!(b && b.broken && b.broken.length) && !Ice.hasOverlay(b) && !(b && b.chasm && b.chasm.length) && !fv) return base;
  const ver = `${b.brokenVer || 0}|${b.iceVer || 0}|${b.chasmVer || 0}|${fv}`;
  if (b.mapCache && b.mapCache.ver === ver && b.mapCache.base === base) return b.mapCache.map;
  const map = layeredMap(b, base);
  b.mapCache = { ver, base, map };
  return map;
}
// แผนที่ภูมิภาค base + ช่องที่พัง + ชั้นน้ำแข็ง/หนามของ b (ไม่แคช)
function layeredMap(b, base) {
  let terrain = { ...base.terrain }, special = base.special;
  if (b.broken && b.broken.length) for (const k of b.broken) delete terrain[k];
  if (Ice.hasOverlay(b)) ({ terrain, special } = Ice.overlayOf(b, terrain, special));
  // ช่องพัง (ท่าไม้ตายของเรียวกิ — GRID_PLAN §7.17): ทับทุกชั้น · ยืน/เดิน/วาร์ปลงไม่ได้ · อยู่จนเปลี่ยนภูมิภาค (placeOnBoard ล้าง match.board)
  let heal = base.heal;
  if (b.chasm && b.chasm.length) {
    if (special === base.special) special = { ...special };
    for (const k of b.chasm) { terrain[k] = "chasm"; delete special[k]; }
    heal = new Set([...base.heal].filter((k) => !b.chasm.includes(k)));
  }
  return Fodlan.mapLayer({ ...base, terrain, special, heal });
}
// ทำให้ช่องพัง (เดิน/ยืนไม่ได้จนเปลี่ยนภูมิภาค) → คีย์ที่เพิ่งพัง (ช่องที่พังอยู่แล้ว/นอกกระดานข้าม)
function addChasm(keys) {
  if (!match.board || !keys || !keys.length) return [];
  const map = Board.mapOf(match.board.area);
  const have = new Set(match.board.chasm || []);
  const out = [];
  for (const k of keys) {
    const [x, y] = k.split(",").map(Number);
    if (have.has(k) || !Board.inBounds(map, x, y)) continue;
    if (Fodlan.keepsTile(k)) continue; // ด่าน Fodlan กันช่องสำคัญไว้ (Eos: เสายึด)
    have.add(k);
    out.push(k);
  }
  if (!out.length) return out;
  const at = (match.board.chasmAt ||= {});
  for (const k of out) at[k] = match.roundNumber; // เทิร์นที่พัง (Eos คืนสภาพ — expireChasm)
  match.board.chasm = [...have];
  match.board.chasmVer = (match.board.chasmVer || 0) + 1;
  return out;
}
// ช่องพังที่อยู่มาครบ turns เทิร์น → คืนสภาพ (สนาม Eos — ผู้ใช้สั่ง 2026-11-12) · คืนคีย์ที่คืนสภาพ
function expireChasm(turns) {
  const b = match.board;
  if (!b || !b.chasm || !b.chasm.length || !(turns > 0)) return [];
  const at = b.chasmAt || {};
  const back = b.chasm.filter((k) => match.roundNumber - (at[k] ?? match.roundNumber) >= turns);
  if (!back.length) return back;
  b.chasm = b.chasm.filter((k) => !back.includes(k));
  for (const k of back) delete at[k];
  b.chasmVer = (b.chasmVer || 0) + 1;
  return back;
}
// พังสิ่งกีดขวางชุดนี้ (ช่องที่ไม่มีของข้าม) → คืนรายการ { x, y, kind } ที่พังจริง
function breakObstacles(keys) {
  if (!match.board || !keys || !keys.length) return [];
  const map = boardMap();
  const out = [];
  for (const k of keys) {
    const kind = map.terrain[k];
    if (!kind || Board.UNBREAKABLE.has(kind) || Fodlan.keepsTile(k)) continue; // เสายึด Eos ก็พังไม่ได้
    if (Ice.isSpikeKind(kind) || Ice.isWallKind(kind)) {
      // หนามน้ำแข็ง (Ice Spike) / กำแพงน้ำแข็ง (เซลิน): พังแล้วหายจากชั้นหนาม (เก็บไว้คืนตอนกดย้อนการเดิน)
      (match.board.smashedSpikes ||= {})[k] = Ice.removeSpike(k);
      const [x, y] = k.split(",").map(Number);
      out.push({ x, y, kind });
      continue;
    }
    (match.board.broken ||= []).push(k);
    const [x, y] = k.split(",").map(Number);
    out.push({ x, y, kind });
  }
  if (out.length) match.board.brokenVer = (match.board.brokenVer || 0) + 1;
  return out;
}
function restoreObstacles(keys) {
  if (!match.board || !keys || !keys.length) return;
  for (const k of keys) {
    const sp = match.board.smashedSpikes && match.board.smashedSpikes[k];
    if (sp) { Ice.restoreSpike(k, sp); delete match.board.smashedSpikes[k]; }
  }
  if (!match.board.broken) return;
  const drop = new Set(keys);
  match.board.broken = match.board.broken.filter((k) => !drop.has(k));
  match.board.brokenVer = (match.board.brokenVer || 0) + 1;
}
// ขนาดตัวบนกระดาน (ด้านละกี่ช่อง) — ตัวละครทั่วไป 1 · Echo ขยายร่างตั้ง p.boardSize ผ่าน resizeUnit
function sizeOf(p) {
  return Math.max(1, (p && p.boardSize) | 0);
}
function boxOf(p) {
  return Board.boxOf(p);
}
// ผู้เล่นที่ยังอยู่และยืนบนกระดาน ในรูปที่ board.js ใช้ ({ id, x, y, alive, teamId, size })
//  ชั้นมิติ (server/dimension.js): เฉพาะคนชั้นเดียวกับ ref (playerId / ผู้เล่น) · ไม่ส่ง = ชั้นของต้นตอ (effectSource) → คนที่กำลังเดิน → กระดานหลัก
//  ref = "*" = ทุกชั้น (หาช่องตั้งร้านค้า)
function boardUnits(ref) {
  const all = ref === "*";
  const layer = all ? null : Dim.refLayer(ref);
  return combat.alivePlayers()
    .filter((p) => p.pos && (all || Dim.layerOf(p) === layer))
    .map((p) => ({ id: p.id, x: p.pos.x, y: p.pos.y, alive: true, teamId: p.teamId || null, size: sizeOf(p) }));
}
// ช่องที่ยืน/เดินผ่าน/ถอยเข้าไม่ได้นอกจากสิ่งกีดขวางของแผนที่: แผงร้านค้ามายา (GRID_PLAN §8.1)
//  + ร่างของตัวที่ล้มในระบบคู่ (server/duo.js — เดินข้ามได้ผ่าน hopTiles แต่ยืน/ไถล/ถูกผลักเข้าไม่ได้)
//  selfId = ตัวที่กำลังขยับ: ถูกขังในม่านแดง (server/soot.js — ระบำเขม่า) = ช่องนอกม่านเข้าไม่ได้ด้วย (Set-like: .has)
function boardBlocked(selfId = null) {
  const corpses = Duo.corpseKeys();
  const trap = selfId ? Soot.blockedFor(match.players[selfId]) : null;
  const shopKeys = shop.shopTiles(); // ร้านค้า 2×2 (หลายร้าน) — กินช่องทั้งก้อน
  if (!shopKeys.size && !corpses.length && !trap) return null;
  const out = new Set(corpses);
  for (const k of shopKeys) out.add(k);
  return trap ? { has: (k) => out.has(k) || trap.has(k) } : out;
}
// เดินตามช่องดอกไม้ไม่เสียก้าว (Board.reachable opts.flowerWalk — ฮุค flowerWalk(p) · เซลิน: ราชาดอกไม้) · ถูกตรึง = ไม่ได้
function strictStep(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  return !!(hook && hook.strictStep && hook.strictStep(p));
}
function flowerWalk(p) {
  if (!p || (((p.statuses && p.statuses.rooted) || 0) > 0 && !require("../element").typeBlocks(p, "rooted"))) return false;
  const hook = CHAR_HOOKS[p.characterId];
  return !!(hook && hook.flowerWalk && hook.flowerWalk(p));
}
// ว่ายบนพื้นเปียก ไม่ไถล (Board opts.swim — ฮุค swims(p) · โซระ Orca Frame) · น้ำแข็งยังไถลตามปกติ
function swims(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  return !!(hook && hook.swims && hook.swims(p));
}
// ร่างที่เดินข้ามได้ (Board.reachable opts.hop) · ไม่มี = null
function hopTiles() {
  const keys = Duo.corpseKeys();
  return keys.length ? new Set(keys) : null;
}
// พวกเดียวกัน (โหมดทีม) — เดินผ่านกันได้ ตีกันไม่ได้
function unitAlly(a, b) {
  return combat.sameTeam(match.players[a.id], match.players[b.id]);
}
// บินได้ (ฮุค flies(p) — โล่บินได้ของบานาจ GRID_PLAN §7.5.1): เดินทะลุสิ่งกีดขวาง/คนแบบเดินทะลุ (Board.reachable ghost) หยุดซ้อนช่องได้
//  และไม่ขวางทางเดินของใคร (walkUnits ไม่นับ) — ยังถูกตี/โดนพื้นที่ได้ตามปกติ
function flies(p) {
  if (require("../morph").flies(p)) return true; // นก (น้ำยาแปลงร่างของ Ophy): บินข้ามสิ่งกีดขวาง
  const hook = p && CHAR_HOOKS[p.characterId];
  return !!(hook && hook.flies && hook.flies(p));
}
// เดินทะลุทุกอย่าง: ชั้นมิติหลบสายตา (Dim.ghost) หรือบินได้ — ไม่เหยียบน้ำแข็ง/กับดัก ไม่ชนใคร ไม่ได้ผลของช่อง
function walksThrough(p) {
  return Dim.ghost(p) || flies(p);
}
// คนที่ขวางทางเดิน (boardUnits ตัดตัวที่บินได้ออก)
function walkUnits(ref) {
  return boardUnits(ref).filter((u) => !flies(match.players[u.id]));
}
// สายจูง (ฮุค walkLeash(p) → { x, y, r }): ช่องที่หยุดได้ต้องห่างจุดนั้นไม่เกิน r (แมนฮัตตัน) · ไม่มี = null
function leashOf(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  const l = hook && hook.walkLeash ? hook.walkLeash(p) : null;
  return l && Number.isFinite(l.x) && Number.isFinite(l.y) && Number.isFinite(l.r) ? l : null;
}
function inLeash(leash, t) {
  return !leash || Math.abs(t.x - leash.x) + Math.abs(t.y - leash.y) <= leash.r;
}
// ถูกล่อเป้า (โล่ผู้พิทักษ์ของบานาจ): p.taunt = { ids, until } — จนจบเทิร์น until เล็งศัตรูได้เฉพาะ ids ที่ยังอยู่ (ตีปกติ + สกิลแบบ target)
//  → Set ของ id ที่ต้องเล็ง | null (ไม่ถูกล่อ / ตัวล่อหายหมด)
function tauntOf(p) {
  const t = p && p.taunt;
  if (!t || !(t.until >= match.roundNumber)) return null;
  const ids = (t.ids || []).filter((id) => { const u = match.players[id]; return u && u.alive && u.pos; });
  return ids.length ? new Set(ids) : null;
}
// เล็งเป้านี้ได้ไหมตามการล่อเป้า (เพื่อน/ตัวเอง = ได้เสมอ)
function tauntAllows(p, t) {
  // ฮุค broadcast cannotTarget(engine, p, t) → true = เล็งคนนี้ไม่ได้ (คุรุมิ Yud: คนที่ถูกเรียกกลับมาทำอะไรคุรุมิไม่ได้ — client: players[].cantTarget)
  if (t && p && t.id !== p.id && combat.firstHook("cannotTarget", engine, p, t)) return false;
  if (!t || t.id === p.id || combat.sameTeam(p, t)) return true;
  const set = tauntOf(p);
  return !set || set.has(t.id);
}
// ระยะเดินปกติสูงสุด (ก่อนหักโทษ) — บัฟของโอเบรอนใช้ค่านี้เป็นระยะส่ง (GRID_PLAN §5)
//  ตัวละครเปลี่ยนเองได้ผ่านฮุค mov(p) (ไจโร: ขี่ม้า) · ค่าตั้งต้นของเจ้าหญิง Echo ตอนเปลี่ยนสกิล = ของ Echo (statId)
function baseMovOf(p) {
  if (p.summon && Number.isFinite(p.summon.mov)) return p.summon.mov; // ยูนิตที่ถูกเรียก (server/summon.js)
  const morph = require("../morph").mov(p); // ไก่ 3 / นก 6 (น้ำยาแปลงร่างของ Ophy — server/morph.js)
  if (morph != null) return morph;
  const hook = CHAR_HOOKS[p.characterId];
  const own = hook && hook.mov ? hook.mov(p) : null;
  if (Number.isFinite(own)) return own;
  const ch = CHAR_BY_ID[CHAR_HOOKS.echo.statId(p)];
  return ch && Number.isFinite(ch.mov) ? ch.mov : DEFAULT_MOV;
}
// ระยะเดินเทิร์นนี้: ไพ่แตก −1 · เชื่องช้า −1 (Ice Spike — ไม่ซ้อน)
//  เดินต่อหลังจบตา (canto — ฮุค cantoMov · เอมิลิโกะ) = ค่าของฮุคตรงๆ
//  ระยะที่เหลือหลังเดินแล้วสลับตัวออก (action.movLeft — rebaseMove) = ไม่เกินค่านี้
function movOf(p) {
  if (((p && p.statuses && p.statuses.rooted) || 0) > 0 && !require("../element").typeBlocks(p, "rooted")) return 0; // ถูกตรึง (กิระ: คลื่นความมืด) · เผ่าภูตต้านตรึง (Ice Spike)
  if (p && combat.firstHook("movBlocked", engine, p)) return 0; // เดินไม่ได้จากผลของคนอื่น (โจรุโน่: ลอยบนต้นไม้)
  const a = match.action && match.actorId === p.id ? match.action : null;
  if (a && a.canto) return a.cantoMov || 0;
  // ช่วง Clock Up: ทุกการเดินได้ระยะเต็มจากช่องที่ยืน — ไม่หักโทษ ไม่สะสมระยะที่ใช้ไป (ผู้ใช้สั่ง 2026-11-07: ต้อง 7 เสมอ)
  if (ClockUp.owns() && ClockUp.activeMember(p)) return baseMovOf(p);
  // Fodlan: ผลของด่าน/สภาพอากาศ (ฝนฟ้าผ่า −1 — server/fodlan/stageN.js movMod)
  //  ฮุค movCutImmune (Ice Spike — ผู้ใช้สั่ง 2026-11-08): ไม่โดนผลลดระยะเดินทุกแบบ (ไพ่แตก/เชื่องช้า/โทษระยะเดิน/สภาพอากาศ) · ถูกตรึง/เดินไม่ได้ยังมีผล
  const fod = Fodlan.movMod(p);
  const n = Ice.movCutImmune(p) ? Math.max(0, baseMovOf(p) + Math.max(0, fod))
    : Math.max(0, baseMovOf(p) - Ice.slowAmt(p) - (walksThrough(p) ? 0 : movPenalty(p, a)) + fod);
  // รองเท้าวายุ (ไอเทมร้านค้า): ระยะเดินตานี้ +a.movBonus — บวกหลังหักโทษ (ใช้ตอนไม่มีระยะเลยก็ยังเดินได้ตามรองเท้า)
  // เครื่องรางนักเดินทาง (server/charms.js): ระยะเดิน +1 ถาวร — บวกหลังหักโทษเหมือนรองเท้า
  // ฮุค broadcast movShift(engine, p) → ช่องเดิน ± (คุรุมิ: Aleph +1 / Bet −1) · ต่ำสุด 0
  const total = Math.max(0, n + ((a && a.movBonus) || 0) + require("../charms").movBonus(p) + combat.sumHook("movShift", engine, p));
  return a && a.movLeft != null ? Math.min(total, a.movLeft) : total;
}
// โทษระยะเดินจากของบนกระดานของคนอื่น (ฮุค broadcast movPenalty(engine, p, from) → จำนวน · ดิเอโก้: เริ่มตาเดินบนน้ำมัน −1)
//  from = ช่องเริ่มตาเดิน (ไม่ได้อยู่ในตา = ช่องที่ยืน) · ซ้อนกับไพ่แตก/เชื่องช้าได้
function movPenalty(p, a) {
  const from = (a && a.from) || p.pos;
  if (!from) return 0;
  let n = 0;
  for (const mod of CHAR_HOOKS.MODULES) if (typeof mod.movPenalty === "function") n += Number(combat.runHook(mod, "movPenalty", engine, p, from)) || 0;
  return Math.max(0, n);
}
// ระบบคู่: ตัวที่คุมอยู่ (p · ตา = match.action) เดินแล้วกำลังสลับออก (กระจกเงา — Duo.switchTo)
//  → ตาที่เก็บไว้เริ่มใหม่จากช่องที่ยืน ด้วยระยะที่เหลือ (ผู้ใช้สั่ง 2026-10-18 — เดิมสลับออก = เดินต่อไม่ได้)
//  ย้อนได้แค่ถึงช่องที่สลับออก · ไถล/ชนจนหลุดระยะ = เหลือ 0
// ช่วง Clock Up: ตาเดินของสมาชิกเริ่มใหม่จากช่องที่ยืนเสมอ (ไม่ล็อกการเดิน ไม่ย้อนกลับจุดเริ่ม) — เรียกก่อน/หลังทุกการเดิน
function clockFresh(p) {
  const a = match.action;
  if (!a || !p || !p.pos || match.actorId !== p.id || a.canto || a.noStrike) return;
  if (!ClockUp.owns() || !ClockUp.activeMember(p) || (match.clockUp && match.clockUp.duel)) return;
  a.from = { ...p.pos };
  a.moved = false;
  a.locked = false;
  a.trail = null;
  a.smashed = null;
  a.iceUndo = null;
  a.ambush = null;
  delete a.movLeft;
}
function rebaseMove(p) {
  const a = match.action;
  if (!p || !p.pos || !a || !a.moved || match.actorId !== p.id) return;
  const all = walkUnits();
  const seen = all.filter((u) => !Visibility.hiddenFrom(p, match.players[u.id]));
  const budget = movOf(p);
  const reach = Board.reachable(startMap(), { id: p.id, ...a.from, size: sizeOf(p) }, budget, seen, { isAlly: unitAlly, blocked: boardBlocked(p.id), hop: hopTiles(), smash: smashes(p), ghost: walksThrough(p), flowerWalk: flowerWalk(p), swim: swims(p), flatWalk: Fodlan.flatWalk(p), carWalk: Fodlan.carWalk(p) });
  const node = reach.get(Board.key(p.pos.x, p.pos.y));
  const left = node ? Math.max(0, budget - node.d) : 0;
  if (a.canto) a.cantoMov = left;
  else a.movLeft = left;
  if (!a.eye) a.eye = { ...a.from }; // ช่องที่ใช้มองในระยะยังเป็นช่องเริ่มตาเดิม (Visibility.eyeOf)
  a.from = { ...p.pos };
  a.moved = false;
  a.path = null;
  a.trail = null;
  a.smashed = null;
  a.iceUndo = null;
  if (left <= 0) a.locked = true;
}
// ตีสวนได้ไหม (ผู้ใช้ตัดสิน 2026-10-09: เลิกตีสวนแบบ FE แล้ว — เก็บกลไกไว้ให้ตัวละคร "สะท้อน" ในอนาคต)
//  เปิดด้วยข้อมูลตัวละคร `counter: true` ใน characters.js หรือ p.counterBack (สถานะ/เทสต์)
//  ฮุค counters(p, card) → true = สวนได้ตอนนี้ (ออพติมัส ไพร์ม: ท่าตั้งรับผู้พิทักษ์ · card = การ์ดฉากตี)
function counters(p, card) {
  if (!p) return false;
  if (p.counterBack === true) return true;
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && typeof hook.counters === "function" && hook.counters(p, card || null)) return true;
  const ch = CHAR_BY_ID[p.characterId];
  return !!(ch && ch.counter);
}
// ระยะโจมตีปกติ [rmin, rmax] — ฮุค range(p) ของตัวละครแทนได้ (โซระ: ปืน)
function rangeOf(p) {
  if (Summon.strikesOut(p)) return [1, 0]; // ร่างแยกตีครบแล้ว (summon.strikes)
  if (p.summon && Array.isArray(p.summon.range)) return p.summon.range; // ยูนิตที่ถูกเรียก (server/summon.js)
  return Fodlan.rangeMod(p, baseRangeOf(p)); // Eos: Bow of the Clever +2
}
function baseRangeOf(p) {
  const morph = require("../morph").range(p); // ไก่ประชิด / นกตีไม่ได้ (server/morph.js)
  if (morph) return morph;
  const hook = CHAR_HOOKS[p.characterId];
  const own = hook && hook.range ? hook.range(p) : null;
  if (Array.isArray(own)) return own;
  const ch = CHAR_BY_ID[CHAR_HOOKS.echo.statId(p)];
  return ch && Array.isArray(ch.range) ? ch.range : DEFAULT_RANGE;
}
// ตีปกติแบบแนวตรง (ฮุค attackLane — ไรโด ฮิคารุ): ตีได้เฉพาะแนวตรงจากขอบตัว · ทุกคนในแนวโดน
//  คืน false | true (แนวตรงยาวตามระยะ — แบล็คคิง) | "face" (ทั้งด้านของตัวที่เป้าอยู่ — กิงกะ)
function lanes(p) {
  const hook = CHAR_HOOKS[p.characterId];
  const mode = hook && hook.attackLane ? hook.attackLane(p) : false;
  return mode === "face" ? "face" : !!mode;
}
// ความยาวแนวที่ฟันจริงของตีปกติแบบแนวตรง (ฮุค laneLen — เรียวกิ 2: เล็งประชิดแต่โดนคนด้านหลังเป้าด้วย) · 0 = ปลายระยะตี
function laneLen(p) {
  const hook = CHAR_HOOKS[p.characterId];
  const n = hook && hook.laneLen ? Number(hook.laneLen(p)) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
}
// กรวยของ strikeCone เป็นครึ่งวงรัศมีเท่ากันแทน (ฮุค strikeArc(p) → true — มุยมิ: ดาบสะบั้นที่แท้จริง ครึ่งวง 2)
function strikeArc(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  return !!(hook && hook.strikeArc && hook.strikeArc(p));
}
// ตีปกติเป็นกรอบทางทิศของเป้า (ฮุค strikeRect(p) → [ลึก, กว้าง] — ชิโร่ Nine Lives Blade Works [2, 3]) · null = ไม่ใช่
//  เล็งตามระยะแมนฮัตตันปกติ (rangeOf) · ทุกศัตรูในกรอบโดน (laneVictims) — ไม่ใช้ร่วมกับ attackLane
function strikeRect(p) {
  const hook = CHAR_HOOKS[p.characterId];
  const r = hook && hook.strikeRect ? hook.strikeRect(p) : null;
  return Array.isArray(r) && r[0] > 0 && r[1] > 0 ? r : null;
}
// ตีปกติเป็นกรวยทางทิศของเป้า (ฮุค strikeCone(p) → ความยาว — โจชัว ร่างนกฟีนิกซ์ 3) · 0 = ไม่ใช่ · ใช้แทน strikeRect
function strikeCone(p) {
  const hook = CHAR_HOOKS[p.characterId];
  const n = hook && hook.strikeCone ? Number(hook.strikeCone(p)) : 0;
  return Number.isFinite(n) && n > 0 ? n : 0;
}
// ตีปกติเป็นแนวยิง 4/8 ทิศ (ฮุค strikeRay(p) → { len, width, diag } — ไจกะ ตั้งปืน · Board.rayToward) · null = ไม่ใช่
//  ใช้แทน attackLane/strikeRect/strikeCone · ระยะแมนฮัตตันไม่ถูกเช็ค (แนวเป็นตัวตัดสิน)
function strikeRay(p) {
  const hook = p && CHAR_HOOKS[p.characterId];
  const r = hook && hook.strikeRay ? hook.strikeRay(p) : null;
  return r && r.len > 0 ? { len: r.len | 0, width: Math.max(1, r.width | 0), diag: !!r.diag } : null;
}
// เป้าอยู่ในระยะตีปกติจากช่องที่ยืนไหม (แนวตรง = ต้องอยู่ในแนว · ปกติ = ระยะแมนฮัตตัน)
function canStrike(p, target) {
  if (!p || !p.pos || !target || !target.pos) return false;
  if (Summon.strikesOut(p)) return false; // ร่างแยกตีครบแล้ว (summon.strikes)
  if (!tauntAllows(p, target)) return false; // ถูกล่อเป้า: ตีได้เฉพาะตัวล่อ
  // ฮุค strikeAllows(p, target) → false = ตีเป้านี้ไม่ได้ (ลอว์: ตัวเองและเป้าต้องอยู่ใน Room — client ใช้ players[].strikeZone คัดเหมือนกัน)
  const zoneHook = CHAR_HOOKS[p.characterId];
  if (zoneHook && zoneHook.strikeAllows && !zoneHook.strikeAllows(p, target)) return false;
  if (Fodlan.shields(p, target)) return false; // สนาม Eos: โดมกำแพงเวท (server/fodlan/stage6.js)
  const ray = strikeRay(p);
  if (ray) return !!Board.rayToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), ray.len, ray.width, ray.diag);
  if (lanes(p)) return !!Board.laneOf(boardMap(), p.pos.x, p.pos.y, sizeOf(p), rangeOf(p), boxOf(target), lanes(p) === "face");
  // ตีเป็นกรอบ: เป้าต้องอยู่ในกรอบ (Master กว้าง 4 ลึก 1 — เป้าห่าง 2 ช่องตรงหน้า = กรอบไม่ครอบ จะโดนคนเดียว · ผู้ใช้ 2026-11-16 "ต้องโดนทุกคนในแนว")
  const cone = strikeCone(p);
  if (cone && !Board.coneToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), cone, strikeArc(p))) return false;
  const rect = strikeRect(p);
  if (rect && !Board.rectToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), rect[0], rect[1])) return false;
  return Board.inRange(rangeOf(p), Board.dist(boxOf(p), boxOf(target)));
}
// ตีแนวตรงแล้วโดนใครอีกบ้างนอกจากเป้าหลัก (ศัตรูในแนวเดียวกัน รวมคนที่มองไม่เห็น) → { ids, tiles }
function laneVictims(p, target) {
  if (!p.pos || !target || !target.pos) return null;
  // ตีรอบตัว 8 ช่อง (ฮุค strikeRing + ringTiles — กิลกาเมช ถือ EA): ศัตรูทุกคนรอบตัวโดนด้วย
  const ringHook = CHAR_HOOKS[p.characterId];
  // ตีกระจาย/รัศมีรอบเป้า (ฮุค strikeSplash(engine, p, target) → { tiles, needHit } — เซลิน: สื่อเวทย์ 4 ทิศ · เวทย์ลมรัศมี 3)
  //  needHit = เป้ารองโดนเฉพาะเมื่อเป้าหลักโดน (attack.boardAttack ข้ามเมื่อหลบ/ปัด)
  const splash = ringHook && ringHook.strikeSplash ? combat.runHook(ringHook, "strikeSplash", engine, p, target) : null;
  if (splash && Array.isArray(splash.tiles)) {
    const map = boardMap(), tiles = splash.tiles.filter((t) => Board.inBounds(map, t.x, t.y));
    const ids = Board.unitsOnTiles(boardUnits(), tiles).map((u) => u.id)
      .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
    return { ids, tiles: tiles.map((t) => ({ x: t.x, y: t.y })), needHit: !!splash.needHit };
  }
  if (ringHook && ringHook.strikeRing && ringHook.strikeRing(p) && ringHook.ringTiles) {
    const tiles = ringHook.ringTiles(engine, p);
    const ids = Board.unitsOnTiles(boardUnits(), tiles).map((u) => u.id)
      .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
    return { ids, tiles: tiles.map((t) => ({ x: t.x, y: t.y })) };
  }
  // แนวยิง (ฮุค strikeRay — ไจกะ): ศัตรูทุกคนในแนวทางทิศของเป้า
  const ray = strikeRay(p);
  if (ray) {
    const r = Board.rayToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), ray.len, ray.width, ray.diag);
    if (!r) return null;
    const ids = Board.unitsOnTiles(boardUnits(), r.tiles).map((u) => u.id)
      .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
    return { ids, tiles: r.tiles.map((t) => ({ x: t.x, y: t.y })) };
  }
  // ตีโดนทุกศัตรูในระยะตีรอบตัว (ฮุค strikeArea — ระยะแมนฮัตตันจากกรอบตัว · ไม่สนสิ่งกีดขวาง · ยังไม่มีตัวไหนใช้)
  if (ringHook && ringHook.strikeArea && ringHook.strikeArea(p)) {
    const tiles = Board.tilesInRange(boardMap(), p.pos.x, p.pos.y, rangeOf(p), sizeOf(p));
    const ids = Board.unitsOnTiles(boardUnits(), tiles).map((u) => u.id)
      .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
    return { ids, tiles: tiles.map((t) => ({ x: t.x, y: t.y })) };
  }
  // ตีเป็นกรวย (ฮุค strikeCone): ศัตรูทุกคนในกรวยทางทิศของเป้า
  const coneLen = !lanes(p) && strikeCone(p);
  if (coneLen) {
    const cone = Board.coneToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), coneLen, strikeArc(p));
    if (!cone) return null;
    const ids = Board.unitsOnTiles(boardUnits(), cone.tiles).map((u) => u.id)
      .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
    return { ids, tiles: cone.tiles };
  }
  const rect = !lanes(p) && strikeRect(p);
  if (!lanes(p) && !rect) return null;
  const lane = rect ? Board.rectToward(boardMap(), p.pos.x, p.pos.y, sizeOf(p), boxOf(target), rect[0], rect[1]) : Board.laneOf(boardMap(), p.pos.x, p.pos.y, sizeOf(p), rangeOf(p), boxOf(target), lanes(p) === "face", laneLen(p));
  if (!lane) return null;
  const ids = Board.unitsOnTiles(boardUnits(), lane.tiles).map((u) => u.id)
    .filter((id) => id !== p.id && id !== target.id && !combat.sameTeam(p, match.players[id]));
  return { ids, tiles: lane.tiles.map((t) => ({ x: t.x, y: t.y })) };
}
// ตัวใหญ่ตั้งแต่ขนาดนี้ เดิน/ขยายตัวพังสิ่งกีดขวางได้ (ผู้ใช้ตัดสิน: 3×3)
function smashes(p) {
  const hook = CHAR_HOOKS[p.characterId];
  return !!(hook && hook.smashes && hook.smashes(p));
}
// เริ่มเกม/เปลี่ยนภูมิภาค: ตั้งแผนที่แล้วแจกจุดเกิดให้ทุกคนที่ยังอยู่ (คนตกรอบไม่มีที่ยืน)
//  ร้านค้าถูกยกออก — ต้นเทิร์นถัดไป (dealRound) สุ่มจุดใหม่บนแผนที่นี้พร้อมของใหม่ (GRID_PLAN §3)
//  ตัวใหญ่: วางใกล้จุดเกิดของตัวเองให้ทั้งตัวลงได้โดยไม่ทับใคร (พังสิ่งกีดขวางได้ = พังของใต้ตัว)
function placeOnBoard(area) {
  require("../element").resetFields(); // หมอกพิษ / หลุมดำ หายเมื่อเปลี่ยนแผนที่
  Ride.clearAll(); // ขี่ผู้เล่นอื่น: เปลี่ยนภูมิภาค = ลงจากหลังทุกคน (ได้จุดเกิดของตัวเอง)
  Summon.removeAll({ keepOnMap: true }); // ยูนิตที่ถูกเรียก (server/summon.js) หายหมด — ยกเว้นตัวที่ตั้ง keepOnMap (ตัวอัญเชิญของ Master: เจ้าของวางใหม่ใน onBoardPlaced)
  Dim.resetAll(); // ชั้นมิติ (server/dimension.js): ทุกคนกลับกระดานหลัก
  match.board = { area };
  Board.setWrap(0); // แผนที่ภูมิภาค/ด่านไม่ต่อวงรอบ (dist/covers ใช้ค่านี้)
  require("../coinBags").clear(); // ถุงเหรียญของภูมิภาคเดิมหาย
  shop.clearShops(); // ยกร้านออก — ต้นเทิร์นถัดไป (maybeMoveShop) ร้านปรากฏบนแผนที่ใหม่
  const map = boardMap();
  const alive = combat.alivePlayers();
  // ระบบคู่: จุดเกิดแจกต่อฝ่าย (ตัวแรกที่ยังอยู่) · อีกตัวลงช่องว่างติดกัน
  //  ยูนิตที่ถูกเรียกที่ตามมาแผนที่ใหม่ (keepOnMap) ไม่รับจุดเกิด — เจ้าของวางเองใน onBoardPlaced
  const leads = alive.filter((p) => !p.summon && Duo.unitsOf(p).find((u) => u.alive) === p);
  const spawns = Board.assignSpawns(map, leads.map((p) => ({ id: p.id, teamId: p.teamId || null })), { teamMode: lobby.teamModeActive() });
  for (const p of Object.values(match.players)) p.pos = p.alive && spawns[p.id] ? { ...spawns[p.id] } : null;
  for (const p of alive) {
    if (p.pos) continue;
    const lead = Duo.unitsOf(p).find((u) => u.alive && u.pos);
    if (lead) p.pos = nearFreeTile(lead.pos);
  }
  Duo.placeCorpses((x, y) => tileFree(x, y));
  for (const p of alive) {
    if (!p.pos || sizeOf(p) <= 1) continue;
    const near = { ...p.pos };
    p.pos = null; // ไม่นับตัวเองตอนหาที่
    const spot = Board.placeBig(boardMap(), sizeOf(p), near, boardUnits(), { selfId: p.id, smash: smashes(p) });
    if (!spot) { p.boardSize = 1; p.pos = near; continue; } // ไม่มีที่พอ (ไม่ควรเกิด) = ลงจุดเกิดแบบตัวเล็ก
    breakObstacles(spot.rubble);
    p.pos = { x: spot.x, y: spot.y };
  }
  // ฮุค broadcast onBoardPlaced(engine): แผนที่ใหม่ (เริ่มเกม/เปลี่ยนภูมิภาค) — ไจโร: ลูกเหล็กบนพื้นกลับมือ
  combat.broadcastHook("onBoardPlaced", engine);
}
// ช่องว่างที่ใกล้ pos ที่สุด (ไล่วงข้าวหลามตัดออกไป) — ไม่มีเลย = null
function nearFreeTile(pos, selfId = null) {
  for (let r = 1; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      const w = r - Math.abs(dy);
      for (const dx of w ? [-w, w] : [0]) if (tileFree(pos.x + dx, pos.y + dy, selfId)) return { x: pos.x + dx, y: pos.y + dy };
    }
  }
  return null;
}
// เปลี่ยนขนาดตัวบนกระดาน (Echo ขยายร่าง/คืนร่าง) → คืนขนาดที่เป็นจริง
//  หดตัว: ยืนกลางตัวเดิม · ขยายตัว: มุมใหม่ครอบตัวเดิม (Board.growPlan) — คนในช่องที่ขยายทับถูกผลักออกไปช่องว่างใกล้สุด
//   ศัตรูที่ถูกผลักเสียพลังชีวิต 1 (ลดเกราะก่อน · ผู้ใช้สั่ง) · เพื่อนร่วมทีมถูกผลักเฉยๆ · พังสิ่งกีดขวางใต้ตัวใหม่ได้ถ้า smashes
//   ไม่มีที่ให้ขยาย (ร้านค้า/ขอบกระดานขวาง) = ค้างขนาดเดิมไว้ก่อน (ผู้เรียกลองใหม่ทีหลัง)
//   คนที่ถูกผลักเผยตัวก่อนส่ง growFx (Ice.revealPushed) · ถูกผลักลงน้ำแข็ง = ไถลต่อ (Ice.forcedSlides — iceFx ตามหลัง)
//  ส่ง boardFx "growFx" ให้ client เล่นเอฟเฟกต์ (ขนาดเดิม → ใหม่ · คนที่ถูกผลัก · ของที่พัง)
function resizeUnit(p, newSize) {
  const from = sizeOf(p);
  newSize = Math.max(1, newSize | 0);
  if (!p || !p.alive || !p.pos || newSize === from) { if (p && !p.pos) p.boardSize = newSize; return sizeOf(p); }
  const map = boardMap();
  const fromPos = { ...p.pos };
  if (newSize < from) {
    const off = Math.floor((from - newSize) / 2);
    p.pos = { x: p.pos.x + off, y: p.pos.y + off };
    p.boardSize = newSize;
    engine.boardFx("growFx", { id: p.id, from, to: newSize, at: { ...p.pos }, prev: fromPos, pushed: [], smashed: [] });
    return newSize;
  }
  const plan = Board.growPlan(map, { id: p.id, x: p.pos.x, y: p.pos.y, size: from }, newSize, boardUnits(p),
    { blocked: boardBlocked(p.id), smash: smashes({ ...p, boardSize: newSize }) }); // ฮุค smashes ตรวจขนาดเอง (3×3 ขึ้นไป)
  if (!plan) return from;
  const smashed = breakObstacles(plan.rubble);
  p.pos = { x: plan.x, y: plan.y };
  p.boardSize = newSize;
  const box = { x: plan.x, y: plan.y, size: newSize };
  const pushed = [];
  const slides = [];
  combat.withEffectSource(p, () => {
    for (const id of plan.displaced) {
      const o = match.players[id];
      if (!o || !o.alive || !o.pos) continue;
      Ice.revealPushed(o); // ถูกดัน = เผยตัว ก่อน growFx ส่งพิกัด (ผู้ใช้ตัดสิน 2026-10-14)
      const before = { ...o.pos };
      const to = Board.pushOutTile(boardMap(), before, box, boardUnits(o).filter((u) => u.id !== o.id), { selfId: o.id, blocked: boardBlocked(o.id) });
      if (to) {
        o.pos = { x: to.x, y: to.y };
        slides.push({ id: o.id, from: before, to: { ...o.pos }, dir: { x: to.x - before.x, y: to.y - before.y } });
      }
      const enemy = !combat.sameTeam(p, o);
      let dealt = 0;
      if (enemy) {
        const vit = (o.hp || 0) + (o.armor || 0);
        o.wasAttacked = true;
        combat.dealMixed(o, 1, false);
        dealt = Math.max(0, vit - ((o.hp || 0) + (o.armor || 0)));
        if (o.alive && o.hp <= 0) combat.instantDeath(o);
      }
      match.lastLog.push(`💢 ${o.name} ถูก ${p.name} ที่ขยายร่างผลักออก${enemy ? ` -${dealt} (ลดเกราะก่อน)` : ""}`);
      if (!o.alive) { o.pos = null; match.lastLog.push(`💀 ${o.name} เลือดจริงหมด ตกรอบ!`); }
      pushed.push({ id: o.id, from: before, to: o.pos ? { ...o.pos } : null, dmg: dealt });
    }
  });
  engine.boardFx("growFx", { id: p.id, from, to: newSize, at: { ...p.pos }, prev: fromPos, pushed, smashed });
  Ice.forcedSlides(slides, p); // ถูกดันลงน้ำแข็ง = ไถลต่อตามทิศที่ถูกดัน + ชนตามกติกาไถล (iceFx ตามหลัง growFx)
  return newSize;
}

// ช่องนี้ยืนได้ไหม: ในกระดาน ไม่ใช่สิ่งกีดขวาง/ร้านค้า และไม่มีใครยืน (ยกเว้น selfId)
//  ชั้นมิติ: นับเฉพาะคนชั้นเดียวกับ selfId (ไม่ส่ง = ชั้นตั้งต้นของ boardUnits)
function tileFree(x, y, selfId = null) {
  return Board.freeTile(boardMap(), x, y, boardUnits(selfId || undefined), selfId, boardBlocked(selfId));
}
// ช่องตามแนวพุ่งตรงจากตัว (โซระ: Mouse Separade) ทีละช่องไม่เกิน len · ตัดที่ขอบกระดาน
//  ต่อช่อง { x, y, obstacle: ชนิดสิ่งกีดขวาง | null, wall: พังไม่ได้ (UNBREAKABLE), shop, unitId: คนที่ยืน (ไม่นับตัวเอง · รวมคนที่มองไม่เห็น) }
function chargeTiles(p, dir, len) {
  const v = Board.LINE_DIRS[dir];
  if (!v || !p || !p.pos) return [];
  const map = boardMap(), units = boardUnits().filter((u) => u.id !== p.id), blocked = boardBlocked();
  const out = [];
  for (let i = 1; i <= len; i++) {
    const x = p.pos.x + v[0] * i, y = p.pos.y + v[1] * i;
    if (!Board.inBounds(map, x, y)) break;
    const k = Board.key(x, y), obstacle = map.terrain[k] || null;
    const u = Board.unitAt(units, x, y);
    out.push({ x, y, obstacle, wall: !!obstacle && Board.UNBREAKABLE.has(obstacle), shop: !!(blocked && blocked.has(k)), unitId: u ? u.id : null });
  }
  return out;
}

// ระยะของสกิล (area.range) — "mov" = ระยะเดินปกติสูงสุดของผู้ใช้ (บัฟของโอเบรอน — ผู้ใช้ตัดสิน)
function areaRange(p, area) {
  if (!area) return 0;
  return area.range === "mov" ? baseMovOf(p) : Number(area.range) || 0;
}
// ตรวจระยะสกิลบนกระดาน แล้วคืนรายชื่อผู้โดน (playerId[]) ที่ส่งต่อให้ hook ของตัวละคร — null = ใช้ไม่ได้
//  self: ไม่สนเป้า · target: เป้า 1 คนในระยะ (self = เลือกตัวเองได้) · aoe: ทุกคนในรัศมี (self = รวมตัวเอง)
//  line: เลือกทิศ (dir) — ทุกคนในแนว len×width · การคัดเพื่อน/ศัตรูเป็นหน้าที่ของ hook (บางท่าใช้กับศัตรูได้)
//  การมองเห็น (server/visibility.js): เล็งคนที่มองไม่เห็นไม่ได้ · พื้นที่ที่ไม่ใช่สกิลโจมตี (ไม่มี area.hostile) ไม่โดนคนที่มองไม่เห็น
function resolveArea(p, area, targets, dir, tile) {
  const kind = (area && area.kind) || "self";
  if (kind === "self" || kind === "field") return Array.isArray(targets) ? targets : [];
  if (!p.pos) return null;
  const range = areaRange(p, area);
  // tile (Ice Spike): เลือกช่องบนกระดานในระยะ (รวมช่องที่ยืน) → คนที่ยืนบนช่องนั้น / ในกรอบ square×square รอบช่องนั้น
  if (kind === "tile") {
    const t = tileOf(tile);
    if (!t || !Board.inBounds(boardMap(), t.x, t.y) || Board.dist(boxOf(p), t) > range) return null;
    return Board.unitsOnTiles(boardUnits(), tileArea(area, t)).map((u) => u.id);
  }
  if (kind === "target") {
    // count > 1 = เลือกหลายคน (ต่างกันทุกคน · ทุกคนผ่านกติกาเดียวกัน — เซลิน: คฑาแห่งการเคลื่อนย้ายแบบจับคู่ 2 คน)
    const n = Math.max(1, area.count | 0);
    const list = Array.isArray(targets) ? targets.slice(0, n) : [];
    if (list.length !== n || new Set(list).size !== n) return null;
    const out = [];
    for (const id of list) {
      const ok = targetOk(p, area, range, match.players[id]);
      if (!ok) return null;
      out.push(id);
    }
    return out;
  }
  const units = area.hostile ? boardUnits() : boardUnits().filter((u) => !Visibility.hiddenFromUnit(p, match.players[u.id]));
  if (kind === "aoe") {
    const ids = Board.unitsOnTiles(units, Board.aoeTiles(boardMap(), p.pos.x, p.pos.y, range, sizeOf(p), !!area.square)).map((u) => u.id);
    return area.self ? [p.id, ...ids] : ids;
  }
  if (kind === "line") {
    if (!Board.LINE_DIRS[dir]) return null;
    const tiles = Board.lineTiles(boardMap(), p.pos.x, p.pos.y, dir, area.len || 1, area.width || 1, sizeOf(p), area.arc || 0, !!area.cone, Number.isFinite(area.fan) ? area.fan : -1, area.pad | 0, Array.isArray(area.boxes) ? area.boxes : null);
    return Board.unitsOnTiles(units, tiles).map((u) => u.id).filter((id) => id !== p.id);
  }
  return null;
}
// เป้า 1 คนของ area target ผ่านไหม (ระยะ · มองเห็น · ชั้นมิติ · ตัวเอง)
function targetOk(p, area, range, t) {
  if (!t || !t.alive || !t.pos) return false;
  if (t.id === p.id) return !!area.self;
  if (!Dim.same(p, t)) return false; // ชั้นมิติ: เล็งคนคนละชั้นไม่ได้
  if (Visibility.hiddenFromUnit(p, t)) return false;
  if (!tauntAllows(p, t)) return false; // ถูกล่อเป้า: เล็งศัตรูได้เฉพาะตัวล่อ
  if (Fodlan.shields(p, t)) return false; // สนาม Eos: โดมกำแพงเวท
  // รูปเฉพาะ (area.cells = [[dx, dy], …] นับจากช่องของผู้ใช้) — เป้าต้องทับช่องตามรูป แทนการนับระยะ
  if (Array.isArray(area.cells)) return cellsHit(p, area.cells, t);
  return Board.dist(boxOf(p), boxOf(t)) <= range;
}
// เป้า t ทับช่องตามรูป cells ([[dx, dy], …] นับจากช่องของ p) ไหม
function cellsHit(p, cells, t) {
  const want = new Set(cells.filter((c) => Array.isArray(c)).map(([dx, dy]) => Board.key(p.pos.x + dx, p.pos.y + dy)));
  return Board.footprint(t.pos.x, t.pos.y, sizeOf(t)).some((c) => want.has(Board.key(c.x, c.y)));
}
// ช่องที่เลือก (socket ส่ง { x, y }) → { x, y } จำนวนเต็ม · ไม่ถูกต้อง = null
function tileOf(tile) {
  if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.y)) return null;
  return { x: tile.x, y: tile.y };
}
// ช่องที่สกิล tile คลุม: ช่องเดียว หรือกรอบ square×square รอบช่องกลาง (ตัดขอบกระดาน)
//  ขนาดคู่ (ระบำเขม่า 8×8) = ช่องที่เลือกอยู่กลางค่อนซ้ายบน (−n/2 … +n/2−1)
//  rect: [w, h] = สี่เหลี่ยม w×h กลางช่องที่เลือก (เซลิน: กำแพงน้ำแข็ง 3×1 / 1×3)
function tileArea(area, t) {
  if (area && area.band) return Board.bandTiles(boardMap(), t.x, t.y, area.orient, area.band); // Mahapralaya: แถบเต็มแผนที่
  if (area && area.blast > 0) return Board.tilesInRange(boardMap(), t.x, t.y, [0, area.blast], 1); // ข้าวหลามตัดรัศมี blast รอบช่องที่เลือก (เซลิน: ร่ายเวท)
  const rect = area && Array.isArray(area.rect) ? area.rect : null;
  const w = rect ? Math.max(1, rect[0] | 0) : Math.max(1, (area && area.square) | 0);
  const h = rect ? Math.max(1, rect[1] | 0) : w;
  const lx = Math.floor(w / 2), ly = Math.floor(h / 2), map = boardMap(), out = [];
  for (let y = t.y - ly; y <= t.y + h - 1 - ly; y++) for (let x = t.x - lx; x <= t.x + w - 1 - lx; x++) if (Board.inBounds(map, x, y)) out.push({ x, y });
  return out;
}
// ช่องที่สกิลพื้นที่คลุม (aoe / line / tile) — ใช้ลงผลกับหนามน้ำแข็ง · ชนิดอื่น = []
function areaTiles(p, area, dir, tile) {
  const kind = (area && area.kind) || "self";
  if (kind === "tile") { const t = tileOf(tile); return t ? tileArea(area, t) : []; }
  if (!p || !p.pos) return [];
  if (kind === "aoe") return Board.aoeTiles(boardMap(), p.pos.x, p.pos.y, areaRange(p, area), sizeOf(p), !!area.square);
  if (kind === "line" && Board.LINE_DIRS[dir]) return Board.lineTiles(boardMap(), p.pos.x, p.pos.y, dir, area.len || 1, area.width || 1, sizeOf(p), area.arc || 0, !!area.cone, Number.isFinite(area.fan) ? area.fan : -1, area.pad | 0, Array.isArray(area.boxes) ? area.boxes : null);
  return [];
}

// ---------- ลำดับเดิน ----------
// ระบบการ์ดใหม่ (server/deck.js): ความเร็ว (แต้มรวมในมือ · Joker = 21) มากเดินก่อน · เท่ากัน = การ์ดในมือน้อยใบกว่าก่อน · ยังเท่า = สุ่ม
//  (ไพ่แตกไม่ไปท้ายแถวแล้ว — แตกแล้วสตันทั้งเทิร์นถัดไปแทน)
//  ฮุค orderLast(p) → true = เดินท้ายสุดเสมอ (Master: ไม่ถือการ์ด — GRID_PLAN §7.34)
function turnOrderOf(players, rng = Math.random) {
  // ฮุค orderFirst(p) → true = เดินลำดับแรกเสมอ (ก่อนทุกคน — โจชัว นกฟีนิกซ์: เทิร์นที่ฟื้นจากกันตาย) · มาก่อน orderLast
  const lastOf = (p) => { const h = CHAR_HOOKS[p.characterId]; return h && h.orderFirst && combat.runHook(h, "orderFirst", p) ? -1 : h && h.orderLast && combat.runHook(h, "orderLast", p) ? 1 : 0; };
  const rows = players.map((p) => ({ p, last: lastOf(p), speed: cardDeck.speedOf(p), n: (p.cards || []).length, r: rng() }));
  rows.sort((a, b) => (a.last - b.last) || (b.speed - a.speed) || (a.n - b.n) || (a.r - b.r));
  return rows.map((row) => row.p.id);
}
function beginOrder() {
  timers.clearPhaseTimer();
  // ระบบคู่: ลำดับเดินต่อผู้เล่น (ไพ่ของเจ้าของ) — ฝ่ายที่ยังมีตัวบนกระดาน
  //  ขี่ผู้เล่นอื่น (server/ride.js): ตัวที่ขี่ไม่อยู่บนกระดาน (pos = null) แต่ยังได้ตาเดิน
  const alive = Duo.cardHolders().filter((p) => Duo.unitsOf(p).some((u) => u.alive && (u.pos || Ride.riding(u))));
  const order = turnOrderOf(alive);
  // ยูนิตที่ AI คุม (server/unitAi.js — ตัวอัญเชิญของ Master): เดินหลังผู้เล่นทุกคน
  match.turnOrder = [...order, ...UnitAi.order()];
  match.actorIndex = -1;
  match.actorId = null;
  match.action = null;
  match.duo = null;
  // เหรียญตามลำดับเดิน (ผู้ใช้ 2026-12-07): คนแรก 3 · ปกติ 2 · คนสุดท้ายหรือไพ่แตก (สตันเทิร์นนี้ — deck.roundStartFor) 1
  //  นับเฉพาะผู้เล่น (ยูนิต AI ไม่ได้) · ระบบคู่ = ต่อฝ่าย (order เป็นผู้ถือการ์ด) · คนเดียวในลำดับ = คนแรก
  const paid = [];
  order.forEach((id, i) => {
    const p = match.players[id];
    if (!p) return;
    const bust = p.bustStunRound === match.roundNumber;
    const g = bust || (order.length > 1 && i === order.length - 1) ? GOLD_ORDER_LAST : i === 0 ? GOLD_ORDER_FIRST : GOLD_ORDER_NORMAL;
    const got = shop.addGold(p, g);
    paid.push(`${p.name} +${got == null ? g : got}${bust ? " (ไพ่แตก)" : ""}`);
  });
  if (paid.length) match.lastLog.push(`🪙 เหรียญตามลำดับเดิน — ${paid.join(" · ")}`);
  // ฮุค broadcast onOrderBegin(engine): ลำดับเดินเทิร์นนี้เรียงแล้ว (ดิเอโก้: เดอะเวิลด์ที่ไม่ถูกตี = ตาหยุดเวลาก่อนทุกคน — TimeStop.queueExtra)
  combat.broadcastHook("onOrderBegin", engine);
  match.gameState = "ORDER";
  // กลางวัน/กลางคืนสลับเทิร์นนี้: client เล่นฉากกลางวัน/กลางคืนก่อนฉากลำดับเดิน (ผู้ใช้ 2026-12-07 — เทิร์น → กลางวัน/กลางคืน → ตาใคร)
  //  → ยืดช่วง ORDER เท่าฉากนั้น (client screens/Game.jsx SCENE_MS.cycle)
  const r = match.roundNumber;
  match.orderCycleFlip = r > 1 && dayNight.isNightRound(r) !== dayNight.isNightRound(r - 1);
  timers.startPhaseTimer(ORDER_TIME + (match.orderCycleFlip ? CYCLE_SCENE_TIME : 0), nextActor);
  view.broadcastState();
}
// เวลาต่อตาเดิน — เครื่องมือ dev: ECHO_DEV_ACTION_TIME=300 ยืดเวลาไว้ทดสอบ (ไม่ตั้ง = ACTION_TIME)
const OFFLINE_TURN_SECONDS = 5; // ตาเดินของผู้เล่นที่หลุดอยู่ (ผู้ใช้สั่ง 2026-11-09 — คนออกกลางทางทำเกมเดินต่อลำบาก)
function actionSeconds() {
  const n = Math.floor(Number(process.env.ECHO_DEV_ACTION_TIME));
  return Number.isFinite(n) && n > 0 ? n : ACTION_TIME;
}
// เวลาตาเดินของ u หลังฮุค broadcast turnSeconds(engine, u, secs) → วินาทีใหม่ (คาซุมะ TIME: ตาเดินถัดไปของเป้า −10 วิ)
//  เรียกตอนตาเริ่มจริงเท่านั้น (ฮุคใช้ผลที่ค้างไว้หมดในครั้งนี้) · ตาของยูนิตที่ถูกเรียกไม่ผ่านที่นี่
function turnSecondsOf(u, secs) {
  for (const mod of CHAR_HOOKS.MODULES) {
    if (typeof mod.turnSeconds !== "function") continue;
    const n = combat.runHook(mod, "turnSeconds", engine, u, secs);
    if (Number.isFinite(n) && n > 0) secs = n;
  }
  return secs;
}
// ไปคนถัดไปในลำดับ · หมดแถว = จบเทิร์น
function nextActor() {
  timers.clearPhaseTimer();
  match.fxHold = null; // กันค้าง: เสียง/เอฟเฟกต์ที่พักระหว่างคิดผลตีปกติ (attack.flushFxHold) ต้องไม่พักข้ามตาเดิน
  // ศัตรูคนสุดท้ายตายกลางเทิร์น = จบเกมทันที ไม่ต้องรอคนที่เหลือเดิน (ผู้ใช้ตัดสิน 2026-10-09)
  if (endTurnPhase.gameOver()) return;
  TimeStop.clearMark();
  // ตาเดินพิเศษที่รอคิว (หยุดเวลา — server/timeStop.js) เล่นก่อนเลื่อนลำดับ · จบแล้วกลับมาที่นี่ต่อ
  if (runExtras()) return;
  for (;;) {
    match.actorIndex++;
    const id = match.turnOrder[match.actorIndex];
    if (id === undefined) {
      match.actorId = null;
      match.action = null;
      endTurnPhase.endTurn();
      return;
    }
    const owner = match.players[id];
    if (!owner) continue;
    // ระบบคู่ (server/duo.js): ตาของผู้เล่น = ทุกตัวของฝ่าย (ตัวละครทั่วไปมีตัวเดียว)
    //  ขี่ผู้เล่นอื่น: ตาของตัวเอง = ลงมายืนช่องของตัวที่ถูกขี่ชั่วคราว (Ride.seat — จบตาขึ้นหลังต่อ)
    for (const u of Duo.unitsOf(owner)) Ride.seat(u);
    // + ยูนิตที่ถูกเรียกแบบคุมได้ (ร่างแยก — server/summon.js) เดินต่อจากเจ้าของ
    let units = Duo.turnUnits(owner).filter((u) => u.alive && u.pos);
    if (!units.length) continue;
    Visibility.markTurn(id); // บรรทัดที่ฝ่ายนี้ก่อในตานี้ (filterLog — คนล่องหนที่ถูกโจมตีพื้นที่จนปรากฏตัว)
    // ผลต้นตาเดิน (ถึงคิวแล้ว — รวมคนที่ถูกข้ามตาเพราะสตั้น) · Ice Spike: คุกน้ำแข็งช่วงที่ 2
    for (const u of units) {
      combat.broadcastHook("onUnitActorStart", engine, u); // ถึงตาของ u ไม่ว่าตัวละครไหน (โจรุโน่: คนวนตาย)
      const startHook = CHAR_HOOKS[u.characterId];
      if (startHook && startHook.onActorStart && u.alive && u.pos) combat.withEffectSource(u, () => startHook.onActorStart(engine, u));
    }
    if (endTurnPhase.gameOver()) return;
    units = units.filter((u) => u.alive && u.pos);
    // สตั้น / หลับไหล: ข้ามทั้งตา (เดินก็ไม่ได้) · เทิร์นที่เพิ่งโดนกล่อม (sleepFresh) ยังขยับได้
    for (const u of units) if (stuck(u)) match.lastLog.push(`😵 ${u.name} ขยับไม่ได้ — ข้ามตาเดิน`);
    units = units.filter((u) => !stuck(u));
    // ฮุค skipsTurn(engine, u) → true = ข้ามตาเดินทั้งตา (โมดูลบันทึกเอง — ยูกิ มาโคโตะ: ยืนนิ่งระหว่างนับถอยหลังระเบิด)
    // Clock Up (server/clockUp.js): แทรก/เข้าร่วมก่อนถึงคิว = เสียตาเดินปกติของเทิร์นนี้
    for (const u of units) if (ClockUp.skipsRound(u)) match.lastLog.push(`⏱️ ${u.name} ใช้ตาเดินเทิร์นนี้ไปกับ Clock Up แล้ว`);
    units = units.filter((u) => !ClockUp.skipsRound(u));
    units = units.filter((u) => {
      const skipHook = CHAR_HOOKS[u.characterId];
      return !(skipHook && skipHook.skipsTurn && combat.runHook(skipHook, "skipsTurn", engine, u));
    });
    // ถูกข้ามทั้งตา (สตัน/หลับ/Clock Up/ฮุค skipsTurn) = ยังถามรับการ์ดตอนถึงคิว (ผู้ใช้สั่ง 2026-12-03 "ถามเหมือนปกติ")
    //  ตอบแล้ว resolveCardAsk → nextActor ไปคนถัดไปต่อ
    if (!units.length) {
      match.actorId = null;
      match.action = null;
      match.duo = null;
      if (askTakeCard(owner)) return;
      continue;
    }
    let secs = units[0].summon ? Summon.CONTROL_SECONDS : turnSecondsOf(units[0], actionSeconds());
    // ผู้เล่นหลุดอยู่ (socket.js — รอกลับเข้าเกมได้ตลอด) = ตาเดินสั้นลง ไม่ต้องรอเต็มเวลา · บอส AI / ยูนิตที่ถูกเรียกไม่นับ
    if (owner.connected === false && !owner.summon) secs = Math.min(secs, OFFLINE_TURN_SECONDS);
    if (owner.duoWith || units.length > 1 || units[0] !== owner) Duo.startTurn(owner, units);
    else {
      match.duo = null;
      match.actorId = id;
      match.action = { from: { ...owner.pos }, moved: false, locked: false };
    }
    match.gameState = "ACTION";
    timers.startPhaseTimer(secs, actionTimeUp);
    TimeStop.mark(secs); // จุดย้อนของตานี้ (ฉากต้นตาเดินที่โจมตีคนที่ตั้งรับด้วยการหยุดเวลา)
    for (const u of units) Voice.play(u, "turn"); // เสียงพากย์ต้นตาเดิน (server/voice.js — ไจโร: start_1/2)
    // ฮุค onActorReady: ตาเริ่มแล้ว (ACTION + นาฬิกา) — ฉากต้นตาเดินพักตาไว้เล่นคลิป/เอฟเฟกต์ได้ (engine.pausePlayingForCutscene
    //  → กลับมาตาเดินด้วยเวลาที่เหลือ) · เกรย์: ปล่อยรองโกมิเนียตที่ชาร์จไว้
    for (const u of units) {
      const readyHook = CHAR_HOOKS[u.characterId];
      if (readyHook && readyHook.onActorReady && u.alive && u.pos) combat.withEffectSource(u, () => readyHook.onActorReady(engine, u));
    }
    if (match.gameState !== "ACTION") return; // ฉากต้นตาเดินพักตาไว้แล้ว (บรอดแคสต์เอง)
    view.broadcastState();
    if (UnitAi.isAi(units[0])) UnitAi.start(units[0]); // ตัวอัญเชิญที่ AI คุม (server/unitAi.js)
    return;
  }
}
// ตาเดินพิเศษ (TimeStop.queueExtra — ดิเอโก้: หยุดเวลา): ตาใหม่เต็มๆ ของ ex.id โดยไม่เลื่อนลำดับเดิน · เล่นไม่ได้ (ตาย/ไม่อยู่บนกระดาน/ติดสตั้น) = false
//  ฮุค onExtraTurn(engine, p, kind) หลังตั้งตา+นาฬิกา (พักตาเล่นฉากได้แบบ onActorReady)
function runExtras() {
  for (let ex = TimeStop.takeExtra(); ex; ex = TimeStop.takeExtra()) if (startExtra(ex)) return true;
  return false;
}
//  ex.resume = ตาของคนที่ถูกแทรก (counter) — จบตาพิเศษแล้วกลับไปเล่นต่อ (resumeFrom) แทนการเลื่อนคิว
function startExtra(ex) {
  const p = match.players[ex.id];
  if (!p || !p.alive || !p.pos || stuck(p) || p.duoWith || p.duoOf || (p.summon && !(p.summon.full && p.summon.controlled))) {
    if (ex.resume) { resumeFrom(ex.resume); return true; }
    return false;
  }
  // ร่างแยกเต็มตัว (summon.full — คุรุมิ Het): ตาพิเศษของร่างแยกตัวเดียว เจ้าของคุม (Duo.controlledId อ่าน match.duo)
  match.duo = p.summon ? { ownerId: Duo.sideKey(p), acts: {}, done: Object.fromEntries(Duo.turnUnits(match.players[Duo.sideKey(p)]).map((u) => [u.id, true])) } : null;
  match.actorId = p.id;
  match.action = { from: { ...p.pos }, moved: false, locked: false, extra: ex.kind, resume: ex.resume || null };
  match.gameState = "ACTION";
  if (ex.kind === "clockUp") ClockUp.beginExtra(p); // Clock Up แทรกตา: ช่วงเริ่มพร้อมตาพิเศษ (นาฬิกาเดินทีละวิ)
  const secs = turnSecondsOf(p, actionSeconds());
  timers.startPhaseTimer(secs, actionTimeUp);
  TimeStop.mark(secs);
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.onExtraTurn) combat.withEffectSource(p, () => combat.runHook(hook, "onExtraTurn", engine, p, ex.kind));
  if (match.gameState !== "ACTION") return true; // ฉากต้นตาพักไว้แล้ว (บรอดแคสต์เอง)
  view.broadcastState();
  return true;
}
// กลับเข้าตาที่ถูกแทรก (ตาพิเศษ counter จบ): ตา/ระบบคู่/เวลาที่เหลือเดิม · ระหว่างนั้นถูกย้ายตำแหน่ง = เดินต่อไม่ได้แล้ว
//  ตายระหว่างตาที่แทรก = จบตานั้น (finishActor)
function resumeFrom(r) {
  if (endTurnPhase.gameOver()) return;
  match.actorId = r.actorId;
  match.action = r.action;
  match.duo = r.duo;
  const p = match.players[r.actorId];
  if (!p || !p.alive || !p.pos || !match.action) {
    if (match.action) match.action.expired = true;
    finishActor();
    return;
  }
  const a = match.action;
  if (r.at && (p.pos.x !== r.at.x || p.pos.y !== r.at.y)) {
    a.from = { ...p.pos }; a.moved = false; a.path = null; a.trail = null; a.locked = true;
  }
  match.gameState = "ACTION";
  timers.startPhaseTimer(r.left || actionSeconds(), actionTimeUp);
  match.tsTurn = r.turn || null; // จุดย้อนทั้งตา (Return to Zero) = ต้นตาของคนนี้ ไม่ใช่ต้นตาพิเศษที่เพิ่งจบ
  TimeStop.mark();
  view.broadcastState();
}
// ผู้เล่นออกจากเกมกลางเทิร์น: ถ้าเป็นคนที่กำลังเดิน ข้ามไปคนถัดไปเลย
//  (กำลังเล่นฉากตีอยู่ = ปล่อยให้ตัวจับเวลาของฉากพาไปคนถัดไปเอง ไม่งั้นข้ามสองคน)
function removeFromOrder(playerId) {
  const mine = match.actorId === playerId || (match.duo && match.duo.ownerId === playerId);
  if (mine && match.gameState === "ACTION") { match.duo = null; nextActor(); }
}
// ฟื้นคืนชีพกลางตาเดินแล้วได้เดินเทิร์นนี้ (ยูนะ: คำอวยพรสุดท้าย — ผู้ใช้ตัดสิน 2026-10-18)
//  ยังไม่ถึงคิว = รอคิวเดิม · ไม่มีชื่อในลำดับ/เดินไปแล้ว = ต่อท้ายแถว (ย้ายออกจากที่เดิม — actorIndex เลื่อนตาม)
function joinOrder(id) {
  const p = match.players[id];
  if (!p || match.gameState === "PLAYING" || match.gameState === "ORDER") return; // ช่วงจั่ว/ลำดับเดิน = ได้คิวตามไพ่อยู่แล้ว
  const side = Duo.sideKey(p) || id;
  const idx = match.turnOrder.indexOf(side);
  if (idx > match.actorIndex) return;
  if (idx === match.actorIndex && (match.actorId === id || (match.duo && match.duo.ownerId === side))) return; // ฝ่ายนี้กำลังเดินอยู่
  if (idx >= 0) { match.turnOrder.splice(idx, 1); match.actorIndex--; }
  match.turnOrder.push(side);
}
// ติดสตั้น / หลับไหล (เทิร์นที่เพิ่งโดนกล่อมยังขยับได้) = ข้ามตา
function stuck(p) {
  return ((p.statuses.stun || 0) > 0) || ((p.statuses.sleep || 0) > 0 && !p.sleepFresh);
}
// หมดเวลาตาเดิน (ตัวจับเวลาของเฟส ACTION) — ระบบคู่: จบตาของทั้งฝ่ายทันที · ไม่ได้เดินต่อ (canto)
function actionTimeUp() {
  if (ClockUp.owns()) { ClockUp.tick(); return; } // ช่วง Clock Up: ครบ 1 วิ — ลดเวลาของสมาชิกทุกคน
  if (match.action) match.action.expired = true;
  finishActor();
}

// เดินไปแล้วในเทิร์นนี้ไหม (ตาของคนนี้ผ่านไปแล้ว — ไม่นับคนที่กำลังเดินอยู่)
//  ระบบคู่: นับตามลำดับของเจ้าของ · ตาของฝ่ายนี้กำลังเล่น = ตัวที่จบแล้ว (ตี/รอ) นับว่าเดินแล้ว
function hasActed(id) {
  //  มีชื่อตัวเองในลำดับ (ยูนิตที่ AI คุม — server/unitAi.js) = ใช้ id ตรงๆ
  const side = match.turnOrder.includes(id) ? id : (Duo.sideKey(match.players[id]) || id);
  const idx = match.turnOrder.indexOf(side);
  if (idx < 0) return false;
  if (idx === match.actorIndex && match.actorId === id) return false;
  if (idx === match.actorIndex && match.duo && match.duo.ownerId === side) return !!match.duo.done[id];
  return idx <= match.actorIndex;
}

// ---------- ตาเดิน ----------
// เป็นตาของคนนี้และกดอะไรได้อยู่ไหม (ระหว่างฉากตี/คัตซีน = ไม่ได้)
//  เดินต่อหลังจบตา (canto — เอมิลิโกะ): ได้แค่เดิน/ย้อน/รอ (move: true) · อย่างอื่นกดไม่ได้
function canAct(p, { move = false } = {}) {
  if (!p || !p.alive || match.gameState !== "ACTION" || match.actorId !== p.id || !match.action) return false;
  if (match.action.holdIt) return false; // ตาแทรก รอเดี๋ยว!!! (server/court.js): กดได้เฉพาะ holdItAct
  return move || !match.action.canto;
}
// ใช้สกิล/ไอเทม/ซื้อของแล้ว เดินไม่ได้อีก (ยังโจมตีปกติได้) — GRID_PLAN §4 กฎพื้นฐาน
//  kind = "shop" (เปิดร้าน/ซื้อของ) · ไม่ระบุ = ใช้สกิล/ไอเทม
//  ฮุค keepsWalking(engine, p, kind) → true = ไม่หยุดเดิน: เดินต่อจากช่องที่ยืนด้วยระยะที่เหลือ (rebaseMove — คุซาคาเบะ ชินระ: ฉันนี่แหละฮีโร่)
function lockMove(p, kind) {
  if (ClockUp.owns() && ClockUp.activeMember(p)) return; // ช่วง Clock Up: ใช้สกิล/ไอเทมแล้วยังเดินได้เต็มระยะ
  if (!canAct(p)) return;
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.keepsWalking && combat.runHook(hook, "keepsWalking", engine, p, kind || null) && !match.action.canto && !match.action.noStrike) {
    rebaseMove(p);
    return;
  }
  match.action.locked = true;
}
// เดินไม่ได้ ตีปกติไม่ได้ และไม่ได้เดินต่อหลังจบตา (ยังใช้สกิล/รอได้) — ขนมปังของเอมิลิโกะ
function lockStrike(p) {
  if (!canAct(p)) return;
  match.action.locked = true;
  match.action.noStrike = true;
}
// แผนที่ตอนเริ่มตาเดินนี้ = แผนที่ตอนนี้ถอดผลการเดินของตานี้ออก (ธารน้ำแข็งที่ Ice Spike เดินสร้าง · ของที่ตัวใหญ่เดินพัง)
//  เส้นทาง/ระยะเดินจากจุดเริ่มตาคิดบนแผนที่นี้เสมอ — ไม่งั้นทางที่เพิ่งเดินกลายเป็นน้ำแข็ง/ทางโล่งแล้วคิดผิด
//  walkUndoPatch ส่งให้ client ด้วย (state.action.walkUndo) ให้ไฮไลต์/เดินด้วยคีย์บอร์ดคิดตรงกับ server
function walkUndoPatch() {
  const a = match.action;
  if (!a || !match.board || (!(a.iceUndo && a.iceUndo.length) && !(a.smashed && a.smashed.length))) return null;
  const base = Board.mapOf(match.board.area);
  const special = {}, terrain = {}, seenK = new Set();
  for (const r of a.iceUndo || []) {
    if (!r || !r.k || seenK.has(r.k)) continue; // บันทึกที่ไม่ใช่ช่องน้ำแข็ง (r.undo — ไจโร: สัดส่วนทองคำ) ไม่แตะแผนที่
    seenK.add(r.k);
    if (!r.prev) special[r.k] = base.special[r.k] || null; // บันทึกแรกของช่อง = สภาพก่อนตานี้
  }
  const spikes = match.board.smashedSpikes || {};
  for (const k of a.smashed || []) terrain[k] = spikes[k] ? (spikes[k].wall ? "icewall" : `icespike${spikes[k].lv}`) : base.terrain[k] || null;
  return { terrain, special };
}
function startMap() {
  return Board.patchMap(boardMap(), walkUndoPatch());
}
// วางเส้นทางเดินจากจุดเริ่มตา (action.from) ถึง (x, y) → path (ช่องเริ่ม → ปลาย) · ไม่ได้ = null
//  คลิก = ทางที่ก้าวน้อยสุด · step (คีย์บอร์ด) = ลูกศรแบบ FE ต่อจากเส้นทางที่เดินมา (Board.stepPath)
//  คิดจากเท่าที่ผู้เดินมองเห็น — คนที่มองไม่เห็น (ล่องหน/พุ่มหญ้า) ไม่ขวางตอนวางเส้นทาง แต่ชนจริงตอนเดิน (moveTo)
//  ตัวใหญ่: คีย์ของระยะเดิน = ช่องมุมบนซ้าย · ตั้งแต่ 3×3 เดินพังสิ่งกีดขวางได้ (smash)
function planWalk(p, x, y, step) {
  const a = match.action, map = startMap();
  const seen = walkUnits().filter((u) => !Visibility.hiddenFrom(p, match.players[u.id]));
  const unit = { id: p.id, x: a.from.x, y: a.from.y, size: sizeOf(p) };
  const opts = { isAlly: unitAlly, blocked: boardBlocked(p.id), hop: hopTiles(), smash: smashes(p), ghost: walksThrough(p), flowerWalk: flowerWalk(p), swim: swims(p), flatWalk: Fodlan.flatWalk(p), carWalk: Fodlan.carWalk(p) };
  if (!inLeash(leashOf(p), { x, y })) return null; // สายจูง (โล่บินได้): ปลายทางต้องอยู่ในระยะ
  const last = a.trail && a.trail[a.trail.length - 1];
  const trail = last && last.x === p.pos.x && last.y === p.pos.y ? a.trail : null; // เส้นทางที่ไม่ได้จบที่ช่องที่ยืน (ถูกย้ายด้วยสกิล) = เริ่มนับใหม่
  if (step) {
    const sp = Board.stepPath(map, unit, movOf(p), seen, trail, { x, y }, opts);
    // ฮุค strictStep (เซลิน — พุ่มตามเส้นทาง): ก้าวต้องต่อจากเส้นเดิมหรือถอยตามเส้นเดิมเท่านั้น · ทางลัดที่คิดใหม่ = ก้าวไม่ได้
    if (sp && trail && strictStep(p)) {
      const same = (a, b) => a.x === b.x && a.y === b.y;
      const ext = sp.length === trail.length + 1 && trail.every((t, i) => same(t, sp[i]));
      const back = sp.length <= trail.length && sp.every((t, i) => same(t, trail[i]));
      if (!ext && !back) return null;
    }
    return sp;
  }
  const reach = Board.reachable(map, unit, movOf(p), seen, opts);
  const node = reach.get(Board.key(x, y));
  return node ? Board.pathTo(reach, x, y) : null;
}
// เดิน (ตาของตัวเอง · ยังไม่ล็อก): ทุกครั้งคิดเส้นทางใหม่จาก "จุดเริ่มตา" — เดินแล้วคลิก/กดใหม่ได้เรื่อยๆ จนกว่าจะล็อก (ใช้สกิล/ไอเทม/ซื้อ/ตี)
//  คลิก = ไปช่องนั้นด้วยทางที่ก้าวน้อยสุด (เดินไปแล้ว = เริ่มใหม่จากจุดเริ่มตา)
//  step = เดินทีละช่องด้วยคีย์บอร์ด (W A S D) แบบลูกศร FE — ตัวละครเดินตามทันที · กลับมาจุดเริ่ม (คลิกหรือก้าว) = ย้อนการเดิน
function moveTo(id, x, y, opts = {}) {
  return TimeStop.guard(() => walkTo(id, x, y, opts));
}
function walkTo(id, x, y, { step = false, cardIndex } = {}) {
  if (match.parryAsk) return false; // กำลังรอเป้าปัดป้อง (server/parry.js — ไถลชนของ Ice Spike)
  const p = match.players[id];
  // ช่วง Clock Up (เรียลไทม์): เดินต่อจากช่องที่ยืนด้วยระยะเต็มเสมอ — ไม่ย้อนกลับไปเริ่มที่จุดเริ่มตา (ภาพไม่วาร์ปกลับ)
  if (canAct(p, { move: true })) clockFresh(p);
  if (!canAct(p, { move: true }) || match.action.locked) return false;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (step && Board.dist(p.pos, { x, y }) !== 1) return false;
  const act = match.action, origin = act.from;
  if (x === origin.x && y === origin.y) return act.moved ? undoMove(id) : false;
  if (!step && x === p.pos.x && y === p.pos.y) return false; // คลิกช่องที่ยืนอยู่
  const path = planWalk(p, x, y, step);
  if (!path) return false;
  if (path.length < 2) return act.moved ? undoMove(id) : false;
  const prev = { x: p.pos.x, y: p.pos.y };
  // ผลการเดินที่แสดงอยู่แล้ว (เดินซ้ำทางเดิม = ไม่เล่นเอฟเฟกต์ซ้ำ) → ถอดการเดินเดิมออกก่อนเดินทางใหม่จากจุดเริ่ม
  const had = { ice: new Set((act.iceUndo || []).filter(Boolean).map((r) => r.k)), smashed: new Set(act.smashed || []) };
  if (act.moved) rewindWalk(p);
  // ขี่อยู่ (server/ride.js): เดินออกจากช่องของตัวที่ถูกขี่ = ลงจากหลัง (ย้อนการเดินกลับช่องเดิม = ขึ้นกลับ — rewindWalk)
  if (p.mountId) { act.dismount = p.mountId; p.mountId = null; }
  const s = sizeOf(p);
  const map = boardMap();
  const all = walkUnits();
  const seen = all.filter((u) => !Visibility.hiddenFrom(p, match.players[u.id]));
  // ภาพเดิน: คลิก = ทั้งเส้นทางจากจุดเริ่มตา · คีย์บอร์ด = ก้าวนี้ก้าวเดียว (จากช่องที่ยืน)
  const animOf = (walked) => {
    const end = walked[walked.length - 1];
    if (!step) return walked.length > 1 ? walked : null;
    return end.x === prev.x && end.y === prev.y ? null : [prev, { x: end.x, y: end.y }];
  };
  // น้ำแข็ง (GRID_PLAN §7.9): ช่องน้ำแข็งช่องแรกที่เดินเข้า = จุดเริ่มไถล — เดินจริงแค่ถึงช่องนั้น ที่เหลือคิดใหม่ด้วยตำแหน่งจริงของทุกคน
  //  เดินทะลุ (ชั้นมิติ — Dim.ghost) ไม่เหยียบน้ำแข็ง/กับดัก ไม่ชนใคร
  const ghost = walksThrough(p);
  const swim = { swim: swims(p) }; // Orca Frame: พื้นเปียกไม่ไถล
  const entry = s <= 1 && !ghost ? path.findIndex((t, i) => i > 0 && Board.slickFor(map, t.x, t.y, swim)) : -1;
  const walk = entry > 0 ? path.slice(0, entry + 1) : path;
  const bodyAt = (t) => ({ x: t.x, y: t.y, size: s });
  // ซุ่มโจมตีแบบ Fire Emblem: เดินชนคนที่มองไม่เห็น = หยุดช่องก่อนหน้า (ถอยไปช่องว่างช่องล่าสุดถ้าช่องนั้นมีเพื่อนยืน)
  //  การเดินของตานี้จบทันที (ย้อน/เดินต่อไม่ได้) แต่ยังโจมตี/ใช้สกิลได้ · คนล่องหนที่ถูกชนปรากฏตัว (Visibility.onBump)
  const hiddenAt = (t) => all.find((u) => u.id !== p.id && !seen.includes(u) && Board.dist(bodyAt(t), u) === 0);
  const bumpIdx = ghost ? -1 : walk.findIndex((t, i) => i > 0 && hiddenAt(t));
  // กับดักบนทางเดิน (ฮุค broadcast walkTrap — ดิเอโก้: ตาข่ายล่องหน): เหยียบช่องแรกที่มีกับดัก = หยุดตรงนั้น การเดินของตานี้จบ
  //  (ย้อน/เดินต่อไม่ได้ · ยังโจมตี/ใช้สกิลได้) แล้วกับดักทำงาน (spring — ดึง/ตรึงเอง) · ก่อนชนคนที่มองไม่เห็นเท่านั้น
  const trap = s <= 1 && !ghost ? walkTrapOf(p, walk) : null;
  if (trap && (bumpIdx < 0 || trap.index < bumpIdx)) {
    const walked = walk.slice(0, trap.index + 1);
    p.pos = { x: walked[walked.length - 1].x, y: walked[walked.length - 1].y };
    smashAlong(p, walked, had.smashed);
    act.path = animOf(walked);
    afterWalk(p, walked, null, act.path, had.ice);
    act.moved = true;
    act.trail = walked;
    act.locked = true;
    combat.runHook(trap.mod, "springTrap", engine, p, trap.tile, trap.info);
    clockFresh(p);
    view.broadcastState();
    return true;
  }
  if (bumpIdx > 0) {
    const hidden = hiddenAt(walk[bumpIdx]);
    let stop = bumpIdx - 1;
    while (stop > 0 && all.some((u) => u.id !== p.id && Board.dist(bodyAt(walk[stop]), u) === 0)) stop--;
    const walked = walk.slice(0, stop + 1);
    p.pos = { x: walked[walked.length - 1].x, y: walked[walked.length - 1].y };
    smashAlong(p, walked, had.smashed);
    act.path = animOf(walked);
    afterWalk(p, walked, null, act.path, had.ice);
    act.moved = walked.length > 1;
    act.trail = walked;
    act.locked = true;
    act.ambush = { x: walk[bumpIdx].x, y: walk[bumpIdx].y };
    if (act.dismount && p.pos.x === act.from.x && p.pos.y === act.from.y) { p.mountId = act.dismount; act.dismount = null; } // ชนตั้งแต่ก้าวแรก = ยังอยู่บนหลัง
    Visibility.onBump(p, match.players[hidden.id]);
    trampleAlong(p, walked, act.path);
    clockFresh(p);
    view.broadcastState();
    return true;
  }
  const end = walk[walk.length - 1];
  act.path = animOf(walk);
  act.trail = walk;
  p.pos = { x: end.x, y: end.y };
  smashAlong(p, walk, had.smashed);
  act.moved = true;
  if (Soot.sealsWalk(p, act.from)) act.locked = true; // เดินเข้าม่านแดงของฝ่ายอื่น (ระบำเขม่า) = ย้อน/เดินต่อไม่ได้
  if (entry <= 0) {
    afterWalk(p, walk, null, act.path, had.ice);
    trampleAlong(p, walk, act.path);
    clockFresh(p);
    if (ClockUp.owns() && ClockUp.walked(p, act.path)) return true; // Clock Up: ภาพเดินพร้อมกัน + เดินไปติดสมาชิกฝั่งตรงข้าม = ชนกันทันที
    view.broadcastState();
    return true;
  }
  // ระบบปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้ 2026-12-07): ไถลชนที่ทิ้งการ์ด (ฮุค slideUsesCard — Ice Spike) = ศัตรูที่จะโดนชนปัดได้
  //  หยุดรอบนช่องน้ำแข็งแรก (เดินมาถึงแล้ว) → ตัดสินแล้วไถลต่อ (slideFrom)
  const a = walk[walk.length - 2];
  const dir = { x: end.x - a.x, y: end.y - a.y };
  const sHook = CHAR_HOOKS[p.characterId];
  if (sHook && sHook.slideUsesCard && sHook.slideUsesCard(engine, p) && cardDeck.needsCardToStrike(p) && (cardDeck.holderOf(p).cards || []).length) {
    const Parry = require("../parry");
    Parry.reset();
    const ids = Ice.predictSlideHits(p, dir);
    act.locked = true;
    if (ids.length && Parry.askAction(p, ids, Parry.attackCardOf(p, Number.isInteger(cardIndex) ? cardIndex : null), "ไถลชน",
      (res) => slideFrom(p, walk, dir, had, cardIndex, res))) return true;
  }
  return slideFrom(p, walk, dir, had, cardIndex, null);
}
// ไถลต่อจากช่องน้ำแข็งแรกของการเดิน (walkTo) — parryDone = ผลปัดป้อง { parried, keepCard } (ไม่ถาม = null)
function slideFrom(p, walk, dir, had, cardIndex, parryDone) {
  const act = match.action;
  if (!act || !p.alive || !p.pos) { finishActor(); return true; }
  // ไถล → จบการเดิน (ย้อน/เดินต่อไม่ได้ · ยังใช้สกิล/โจมตีได้) · ไถลชนศัตรูด้วยฮุค slideStrike (Ice Spike) = นับเป็นการโจมตี จบตา
  //  walkBy = ไถลจากการเดินในตาตัวเอง (Ice Spike: ไถลชนแบบนี้ต้องทิ้งการ์ด · cardIndex = ใบที่เลือก — ผู้ใช้ 2026-12-03)
  const ctx = Ice.begin({ walkBy: p.id, cardIndex, parryDone, slideDir: dir });
  ctx.events.push({ kind: "walk", id: p.id, path: act.path.map((t) => ({ x: t.x, y: t.y })) });
  combat.withEffectSource(p, () => Ice.resolveEntry(p, dir, ctx));
  act.locked = true;
  act.slid = true;
  // เส้นทางของตานี้ = เดิน + ไถลของตัวเอง (ฉากบนกระดานเล่นตาม iceFx · path ไว้ให้ส่วนอื่นอ่าน)
  const own = ctx.events.find((e) => e.kind === "slide" && e.id === p.id);
  if (own) act.path = [...act.path, ...own.path.slice(1)];
  afterWalk(p, walk, ctx, null, had.ice);
  Ice.flush(ctx);
  const struck = ctx.strikes.some((h) => h.by === p.id && h.attack !== false); // ไม้ถูพื้น (เอมิลิโกะ) ไม่นับเป็นการโจมตี
  if (struck || !p.alive) {
    if (struck) { p.didAttackRound = true; Visibility.onHostileAct(p, "slide"); }
    timers.clearPhaseTimer();
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(Ice.fxSeconds(ctx), finishActor);
  } else clockFresh(p);
  view.broadcastState();
  return true;
}
// หลังเดิน: ฮุค afterWalk ของตัวละคร (Ice Spike: ทุกช่องที่เดิน/ไถลผ่านกลายเป็นธารน้ำแข็ง) — คืนบันทึกไว้ย้อน
//  ctx = เหตุการณ์ไถลของการเดินนี้ (ไม่ไถล = null → ส่ง iceFx แยกเฉพาะผลของฮุค · anim = ภาพเดินของเหตุการณ์ walk)
//  hadIce = ช่องที่การเดินก่อนหน้าในตานี้ทำเป็นน้ำแข็งไว้แล้ว (ยังเห็นอยู่บนจอ) — ไม่เล่นภาพวางน้ำแข็งซ้ำ
function afterWalk(p, walk, ctx, anim, hadIce) {
  if (p.alive) combat.broadcastHook("onUnitWalked", engine, p);
  // ถุงเหรียญ (server/coinBags.js): เดินผ่าน/ไถลผ่าน = เก็บ · ย้อนการเดินได้ = คืน
  {
    const slidAll = ctx ? ctx.events.filter((e) => e.kind === "slide" && e.id === p.id).flatMap((e) => e.path) : [];
    const rec = require("../coinBags").collectAlong(p, [...walk, ...slidAll]);
    if (rec && !match.action.locked) match.action.iceUndo = [...(match.action.iceUndo || []), rec];
  } // ฮุค broadcast: ใครก็ได้เดิน/ก้าว (คุเรไน: ดนตรีในหัวใจ หลุดเมื่อเป้าออกนอกระยะ)
  const hook = CHAR_HOOKS[p.characterId];
  if (!hook || !hook.afterWalk || !p.alive) return;
  const own = ctx ? ctx : Ice.begin();
  // ไม่ไถล: ฉากเดินเล่นผ่าน iceFx ด้วย (client ค้างตำแหน่งคนในชุดเหตุการณ์ไว้ — ต้องมี walk ให้เดินจริง)
  if (!ctx && anim && anim.length > 1) own.events.push({ kind: "walk", id: p.id, path: anim.map((t) => ({ x: t.x, y: t.y })) });
  const slid = ctx ? ctx.events.filter((e) => e.kind === "slide" && e.id === p.id).flatMap((e) => e.path) : [];
  const recs = hook.afterWalk(engine, p, [...walk, ...slid], own) || [];
  if (hadIce && hadIce.size) {
    for (const e of own.events) if (e.kind === "lay") e.tiles = e.tiles.filter((t) => !hadIce.has(Board.key(t.x, t.y)));
    own.events = own.events.filter((e) => e.kind !== "lay" || e.tiles.length);
  }
  if (!match.action.locked) match.action.iceUndo = [...(match.action.iceUndo || []), ...recs];
  if (!ctx) Ice.flush(own);
}
// ตัวใหญ่เดินพังสิ่งกีดขวาง: ของที่ตัวทับตลอดเส้นทางพังหมด (จำไว้ใน action.smashed — กดย้อนแล้วกลับมาครบ)
//  ส่ง boardFx "smashFx" ให้ client เล่นของแตก (ช่อง + ชนิดของ + ลำดับก้าว) · had = ช่องที่พังไปแล้วในตานี้ (ไม่เล่น/ไม่จดซ้ำ)
function smashAlong(p, path, had) {
  if (!smashes(p) || !path || path.length < 2) return;
  const s = sizeOf(p), map = boardMap(), keys = [], step = {};
  path.forEach((t, i) => {
    for (const f of Board.footprint(t.x, t.y, s)) {
      const k = Board.key(f.x, f.y);
      if (map.terrain[k] && !Ice.isSpikeKind(map.terrain[k]) && !(k in step)) { keys.push(k); step[k] = i; } // หนามน้ำแข็ง = เหยียบ (trampleAlong)
    }
  });
  const broke = breakObstacles(keys);
  if (!broke.length) return;
  match.action.smashed = [...(match.action.smashed || []), ...broke.map((b) => Board.key(b.x, b.y))];
  const fresh = had ? broke.filter((b) => !had.has(Board.key(b.x, b.y))) : broke;
  if (!fresh.length) return;
  match.lastLog.push(`💥 ${p.name} เดินพังสิ่งกีดขวาง ${fresh.length} ช่อง`);
  engine.boardFx("smashFx", { id: p.id, tiles: fresh.map((b) => ({ ...b, step: step[Board.key(b.x, b.y)] })) });
}
// ตัวใหญ่ (2×2 ขึ้นไป) เดินเหยียบหนามน้ำแข็ง (ผู้ใช้ปรับสมดุล 2026-10-20): หนามแตก + ดาเมจ/เชื่องช้า (Ice.trampleSpikes) · เดินต่อได้ไม่หยุดที่หนาม
//  ผลลงจริงย้อนไม่ได้ → ตาเดินเริ่มใหม่จากช่องที่ยืนด้วยระยะที่เหลือ (rebaseMove — ย้อนได้แค่ถึงช่องนี้) ก่อนติดเชื่องช้า (ไม่ตัดระยะของตานี้)
//  ฉาก iceFx: เดินถึงหนาม → หนามแตก → เดินต่อ (anim = ภาพเดินของการเดินนี้ · ต้องเป็นท้ายของ walked ไม่งั้นเดินจบก่อนแล้วแตกทีเดียว)
//  ตายกลางทาง = จบตา (เหมือนไถลชนตาย) · คืน true = มีหนามถูกเหยียบ
function trampleAlong(p, walked, anim) {
  if (sizeOf(p) <= 1 || !walked || walked.length < 2 || !match.board || !match.board.spikes) return false;
  const s = sizeOf(p), steps = [], seenK = new Set();
  walked.forEach((t, i) => {
    if (!i) return;
    const keys = [];
    for (const f of Board.footprint(t.x, t.y, s)) {
      const k = Board.key(f.x, f.y);
      if (!seenK.has(k) && Ice.spikeAt(f.x, f.y)) { seenK.add(k); keys.push(k); }
    }
    if (keys.length) steps.push({ i, keys });
  });
  if (!steps.length) return false;
  if (!match.action.locked) rebaseMove(p);
  const path = anim && anim.length > 1 ? anim : null;
  const off = path ? walked.length - path.length : 0;
  const suffix = !!path && off >= 0 && path.every((t, j) => t.x === walked[off + j].x && t.y === walked[off + j].y);
  const ctx = Ice.begin();
  if (path && !suffix) ctx.events.push({ kind: "walk", id: p.id, path: path.map((t) => ({ x: t.x, y: t.y })) });
  let last = 0;
  for (const st of steps) {
    const ai = st.i - off;
    if (suffix && ai > last) { ctx.events.push({ kind: "walk", id: p.id, path: path.slice(last, ai + 1).map((t) => ({ x: t.x, y: t.y })) }); last = ai; }
    if (!Ice.trampleSpikes(p, st.keys, ctx)) break;
  }
  if (suffix && p.alive && last < path.length - 1) ctx.events.push({ kind: "walk", id: p.id, path: path.slice(last).map((t) => ({ x: t.x, y: t.y })) });
  Ice.flush(ctx);
  if (!p.alive) {
    timers.clearPhaseTimer();
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(Ice.fxSeconds(ctx), finishActor);
  }
  return true;
}
// ช่องแรกบนทางเดิน (ไม่นับช่องเริ่ม) ที่มีกับดักของโมดูลไหน (ฮุค walkTrap(engine, p, tile) → ข้อมูลกับดัก | null) → { index, tile, mod, info } | null
function walkTrapOf(p, walk) {
  for (let i = 1; i < walk.length; i++) {
    for (const mod of CHAR_HOOKS.MODULES) {
      if (typeof mod.walkTrap !== "function" || typeof mod.springTrap !== "function") continue;
      const info = combat.runHook(mod, "walkTrap", engine, p, { x: walk[i].x, y: walk[i].y });
      if (info) return { index: i, tile: { x: walk[i].x, y: walk[i].y }, mod, info };
    }
  }
  return null;
}
// ถอดการเดินของตานี้ออกทั้งหมด: กลับจุดเริ่มตา · ของที่เดินพังกลับมาครบ · ธารน้ำแข็งที่ Ice Spike เดินสร้างหาย
// full = ย้อนการเดินทั้งตา (กดย้อน / กลับจุดเริ่ม) · ไม่ full = ถอดเพื่อเดินเส้นใหม่ — บันทึก stay (พุ่มรอยเท้าเซลิน: ผู้ใช้ 2026-12-08
//  "พุ่มอยู่ทุกช่องที่เคยเหยียบ") ไม่ถูกถอด เก็บไว้ย้อนตอน full
function rewindWalk(p, full = false) {
  const a = match.action;
  p.pos = { x: a.from.x, y: a.from.y };
  if (a.dismount) {
    const m = match.players[a.dismount];
    if (m && m.alive && m.pos && m.pos.x === a.from.x && m.pos.y === a.from.y) p.mountId = m.id;
    a.dismount = null;
  }
  restoreObstacles(a.smashed);
  a.smashed = null;
  const stay = full ? [] : (a.iceUndo || []).filter((r) => r && r.stay);
  Ice.undoLay((a.iceUndo || []).filter((r) => full || !(r && r.stay)));
  a.iceUndo = stay.length ? stay : null;
  a.moved = false;
  a.path = null;
  a.trail = null;
}
// ย้อนกลับช่องเดิม — ได้จนกว่าจะใช้สกิล/ไอเทม/ซื้อของ/โจมตี
function undoMove(id) {
  const p = match.players[id];
  if (!canAct(p, { move: true }) || !match.action.moved || match.action.locked) return false;
  rewindWalk(p, true);
  view.broadcastState();
  return true;
}
// โจมตีปกติ: เป้าต้องอยู่ในระยะจากช่องที่ยืน · ตีแล้วจบตา (หลังฉากตี/สวน/ถอย)
// ระบบการ์ดใหม่: โจมตีปกติ = ทิ้งการ์ด 1 ใบที่เลือก (cardIndex · ไม่ส่ง = ใบแต้มน้อยสุด) · มือว่าง = ตีไม่ได้
//  ยูนิตที่ไม่ถือการ์ด (ยูนิตที่ถูกเรียก · Master) ไม่ต้องทิ้ง · ตัวที่สองของระบบคู่ทิ้งจากมือร่วมของเจ้าของ
//  ทิ้งตอนการตีเริ่มจริง (strikeTarget คืน true) — ถ้าฉากตีจบตาไปก่อน (finishActor) ทิ้งให้ที่นั่นก่อนรับการ์ด (flushStrikeCard)
function attackTarget(id, targetId, cardIndex) {
  require("../element").endSkillTiles(); // ตีปกติ = ไม่ใช่ผลของสกิลก่อนหน้า
  const p = match.players[id];
  if (match.parryAsk) return false; // กำลังรอเป้าปัดป้อง (server/parry.js)
  require("../parry").reset();
  if (p && cardDeck.needsCardToStrike(p) && !((cardDeck.holderOf(p).cards || []).length)) return false;
  match.strikeCard = p && cardDeck.needsCardToStrike(p) ? { id: p.id, index: Number.isInteger(cardIndex) ? cardIndex : null } : null;
  let ok = false;
  try { ok = TimeStop.guard(() => strikeTarget(id, targetId)); } finally {
    if (ok) flushStrikeCard();
    match.strikeCard = null;
  }
  if (ok) view.broadcastState();
  return ok;
}
function flushStrikeCard() {
  const sc = match.strikeCard;
  if (!sc) return;
  match.strikeCard = null;
  const u = match.players[sc.id];
  if (u) cardDeck.discardForAttack(u, sc.index);
}
// ชุดการ์ดสีเดียวกัน 3 ใบ (server/deck.js useColorSet): กดได้เฉพาะตาตัวเอง · ไม่นับเป็นการใช้สกิล · ไม่ล็อกการเดิน
function useCardSet(id, color, indices) {
  const p = match.players[id];
  const unit = p && match.actorId && Duo.sideKey(match.players[match.actorId]) === Duo.sideKey(p) ? match.players[match.actorId] : p;
  if (!canAct(unit, { move: true }) || (match.action && match.action.canto)) return false;
  const holder = cardDeck.holderOf(unit);
  if (!holder || !cardDeck.useColorSet(holder, color, indices)) return false;
  view.broadcastState();
  return true;
}
// ปุ่มสลับ "รับการ์ดตอนจบตา" — กดได้ทุกเมื่อ (ค่าค้างไว้จนกว่าจะเปลี่ยน)
function setTakeCard(id, on) {
  const p = match.players[id];
  const holder = p && cardDeck.holderOf(p);
  if (!holder) return false;
  holder.takeCard = !!on;
  view.broadcastState();
  return true;
}
// ปุ่ม "รับการ์ดอัตโนมัติ" (ผู้ใช้ 2026-12-04) — เปิดไว้ = จบตาแล้วรับการ์ดทันทีไม่ขึ้นหน้าต่างถาม · ค่าค้างข้ามแมตช์ (clearHand ไม่ล้าง)
//  กดระหว่างหน้าต่างถามของตัวเองขึ้นอยู่ = รับใบนั้นเลย
function setAutoTakeCard(id, on) {
  const p = match.players[id];
  const holder = p && cardDeck.holderOf(p);
  if (!holder) return false;
  holder.autoTakeCard = !!on;
  if (on && match.cardAsk && match.cardAsk.id === holder.id) return resolveCardAsk(true, holder.id);
  view.broadcastState();
  return true;
}
function strikeTarget(id, targetId) {
  const p = match.players[id];
  if (match.action && match.action.noStrike) return false; // lockStrike (ขนมปังของเอมิลิโกะ)
  if (Summon.strikesOut(p)) return false; // ร่างแยกตีครบแล้ว (summon.strikes)
  // ตีจบแล้ว (ก่อนจบตา): ฮุค afterStrike — เอมิลิโกะ: เครื่องดูดฝุ่นหัก 1 ครั้ง
  const done = () => {
    if (runWantedFlow(done)) return; // ฉากที่ขอไว้ระหว่างตี (ดิโอ: Last Stand)
    const hook = CHAR_HOOKS[p.characterId];
    Summon.useStrike(p); // ร่างแยก: นับครั้งตี (หลบ/ปัดก็นับ)
    if (hook && hook.afterStrike) combat.withEffectSource(p, () => hook.afterStrike(engine, p));
    // Clock Up (server/clockUp.js): สมาชิกตียังไม่ครบ = เดินใหม่เต็มระยะแล้วกลับเข้าตา · ครบ = Clock Over
    const cu = ClockUp.afterStrike(p);
    if (cu === true) {
      if (endTurnPhase.gameOver()) return;
      Ice.flushBursts();
      resumeAction();
      return;
    }
    if (cu === false) { finishActor(); return; }
    // ฮุค extraStrike(engine, p) → true = ตีครั้งนี้ไม่จบตา (ใช้ครั้งที่ตุนไว้ — เฟิร์น: ร่ายต่อเนื่อง) → กลับเข้าตาเดินด้วยเวลาที่เหลือ
    //  (เดินยังล็อก · รอ/หมดเวลา = จบตาตามปกติ)
    if (p.alive && p.pos && match.action && match.actorId === p.id && match.gameState !== "GAMEOVER" && !Summon.strikesOut(p) && hook && hook.extraStrike
      && combat.withEffectSource(p, () => combat.runHook(hook, "extraStrike", engine, p))) {
      if (endTurnPhase.gameOver()) return;
      Ice.flushBursts();
      resumeAction();
      return;
    }
    finishActor();
  };
  // หนามน้ำแข็ง ("spike:x,y" — Ice Spike): ทุกคนตีได้ · ระยะเหมือนตีคน
  const spikeK = Ice.spikeKeyOf(targetId);
  if (spikeK) {
    if (!canAct(p) || !Ice.canHitSpike(p, spikeK)) return false;
    timers.clearPhaseTimer();
    match.action.locked = true;
    Visibility.onHostileAct(p, "strike");
    const [sx, sy] = spikeK.split(",").map(Number);
    strikeObject(p, { x: sx, y: sy });
    Ice.attackSpike(p, spikeK, done);
    return true;
  }
  // ของบนกระดานของด่าน Fodlan ("fd:…" — เสาเวทมืด / ต้นไม้แห้ง / กองหิมะ …): ระยะเหมือนตีคน · ผลอยู่ที่ server/fodlan/stageN.js strikeObject
  if (typeof targetId === "string" && targetId.startsWith("fd:")) {
    const obj = Fodlan.objects().find((o) => o.id === targetId);
    if (!canAct(p) || !obj) return false;
    const secs = combat.withEffectSource(p, () => Fodlan.strikeObject(p, targetId));
    if (secs === false) return false;
    timers.clearPhaseTimer();
    match.action.locked = true;
    p.didAttackRound = true;
    Visibility.onHostileAct(p, "strike");
    strikeObject(p, { x: obj.x, y: obj.y });
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(secs, done);
    view.broadcastState();
    return true;
  }
  // ของบนกระดานของตัวละคร (ฮุค broadcast strikeBoardObject(engine, p, targetId) → วินาทีของฉาก — ลวดของเคียวอิจิโร่ "kyoWire:…")
  //  ฮุคเช็คระยะ/ฝ่ายเอง · ไม่ใช่ของตัวเอง = คืน undefined
  if (typeof targetId === "string" && !match.players[targetId] && !targetId.startsWith("seed:") && canAct(p) && !(match.action && match.action.noStrike)) {
    const secs = combat.withEffectSource(p, () => combat.firstHook("strikeBoardObject", engine, p, targetId));
    if (Number(secs) > 0) {
      timers.clearPhaseTimer();
      match.action.locked = true;
      p.didAttackRound = true;
      Visibility.onHostileAct(p, "strike");
      const [, , , xy] = targetId.split(":");
      const [ox, oy] = String(xy || "").split(",").map(Number);
      if (Number.isFinite(ox) && Number.isFinite(oy)) strikeObject(p, { x: ox, y: oy });
      match.gameState = "ATTACKING";
      timers.startPhaseTimer(secs, done);
      view.broadcastState();
      return true;
    }
  }
  // เมล็ดพืช 🌱 ("seed:<id>" — ธาตุพืช · ผู้ใช้ 2026-12-08): ทุกคนตีได้ · ระยะเหมือนตีคน · ธาตุของการตีตัดสินผล (server/element.js strikeSeed)
  const seed = require("../element").seedOf(targetId);
  if (seed) {
    if (!canAct(p) || (match.action && match.action.noStrike)) return false;
    const secs = combat.withEffectSource(p, () => require("../element").strikeSeed(p, seed));
    if (secs === false) return false;
    timers.clearPhaseTimer();
    match.action.locked = true;
    p.didAttackRound = true;
    Visibility.onHostileAct(p, "strike");
    strikeObject(p, { x: seed.x, y: seed.y });
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(secs, done);
    view.broadcastState();
    return true;
  }
  // ศพ ("corpse:<id>" — เกรย์: สัปเหร่อ): ตีปกติใส่ศพที่ประชิด = เก็บศพ · ฮุค canReapCorpse / reapCorpse (คืนวินาทีของฉาก)
  const dead = typeof targetId === "string" && targetId.startsWith("corpse:") ? match.players[targetId.slice(7)] : null;
  if (dead) {
    const hook = CHAR_HOOKS[p.characterId];
    if (!canAct(p) || (match.action && match.action.noStrike) || !hook || !hook.canReapCorpse || !hook.canReapCorpse(engine, p, dead)) return false;
    timers.clearPhaseTimer();
    match.action.locked = true;
    p.didAttackRound = true;
    const secs = combat.withEffectSource(p, () => hook.reapCorpse(engine, p, dead));
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(Number(secs) > 0 ? secs : 1, done);
    view.broadcastState();
    return true;
  }
  const target = match.players[targetId];
  if (!canAct(p) || !target || !target.alive || !target.pos || target.id === p.id) return false;
  if (combat.sameTeam(p, target)) return strikeAlly(p, target, done);
  if (!Dim.same(p, target)) return false; // ชั้นมิติ (server/dimension.js): คนละชั้นตีกันไม่ได้
  if (Visibility.hiddenFromUnit(p, target)) return false; // มองไม่เห็น = ตีไม่ได้ (ม่านแดง: นับจากตาของตัวที่ตีเอง)
  if (!canStrike(p, target)) return false;
  // Clock Up: สมาชิกที่ยังไม่จบตีกันเอง = หมากพุ่งชน → QTE กดรัว (server/clockUp.js)
  if (ClockUp.duelWanted(p, target)) { Visibility.onHostileAct(p, "strike", target); return ClockUp.startDuel(p, target, done); }
  timers.clearPhaseTimer();
  match.action.locked = true;
  require("../court").noteAct(p, "attack", "ตีปกติ", [target.id]); // บันทึกเหตุการณ์ของศาลนารุโฮโดะ (มีนารุโฮโดะในแมตช์เท่านั้น)
  Visibility.onHostileAct(p, "strike", target); // ตีจากในพุ่ม = โผล่จนจบเทิร์น · นักบินปริศนาปรากฏตัว
  // ฮุค interceptStrike(engine, p, target) → { after } = รับช่วงการตีนี้ (เฟรดดี้: มินิเกมประตู) — ฉากที่ฮุคคิวไว้ (skillBeat) เล่นก่อน
  //  after() คืน "strike" = ตีลงต่อโดยข้ามด่านหลบ (match.strikeSure) · ตัวเลข = วินาทีพักฉากก่อนจบตา
  require("../charms").aimStart(p); // เนตรเหยี่ยว: ตีครั้งนี้ = การกระทำของเทิร์น (ก่อนทอยหลบ/ถามปัด)
  const icHook = CHAR_HOOKS[p.characterId];
  const ic = icHook && icHook.interceptStrike ? combat.withEffectSource(p, () => combat.runHook(icHook, "interceptStrike", engine, p, target)) : null;
  if (ic && typeof ic.after === "function") {
    p.didAttackRound = true;
    require("../cutscene").runSkillFlow(() => {
      if (endTurnPhase.gameOver()) return;
      const r = combat.withEffectSource(p, ic.after);
      if (r === "strike" && p.alive && p.pos && target.alive && target.pos) {
        match.strikeSure = p.id;
        try { attack.boardAttack(p, target, done); } finally { match.strikeSure = null; }
        return;
      }
      if (endTurnPhase.gameOver()) return;
      match.gameState = "ATTACKING";
      timers.startPhaseTimer(Number(r) > 0 ? Number(r) : 0.6, done);
      view.broadcastState();
    });
    return true;
  }
  // ระบบปัดป้องด้วยแต้มการ์ด (server/parry.js): เป้ามีการ์ดแต้มสูงกว่า + หลบไม่พ้น = หน้าต่างถามปัด → ตีลงหลังตัดสิน
  if (require("../parry").askStrike(p, target, () => {
    if (!p.alive || !p.pos || !target.alive || !target.pos) { finishActor(); return; }
    TimeStop.guard(() => attack.boardAttack(p, target, done));
    view.broadcastState();
  })) return true;
  attack.boardAttack(p, target, done);
  return true;
}
// ตีปกติใส่เพื่อนร่วมทีม (ฮุค strikesAllies(p) + allyStrike(engine, p, เพื่อน) → วินาทีของฉาก — โจรุโน่ Gold Experience: ฟื้นพลังชีวิตแทนความเสียหาย)
//  ระยะ/มองเห็น/ชั้นมิติเหมือนตีศัตรู · ไม่มีตีสวน/ถอย · จบตา · คลิปที่ฮุคคิวไว้เล่นหลังฉาก
function strikeAlly(p, target, done) {
  const hook = CHAR_HOOKS[p.characterId];
  if (!hook || !hook.strikesAllies || !hook.strikesAllies(p) || !hook.allyStrike) return false;
  if (!Dim.same(p, target) || Visibility.hiddenFromUnit(p, target) || !canStrike(p, target)) return false;
  timers.clearPhaseTimer();
  match.action.locked = true;
  p.didAttackRound = true;
  const secs = Number(combat.withEffectSource(p, () => combat.runHook(hook, "allyStrike", engine, p, target))) || 0;
  match.gameState = "ATTACKING";
  timers.startPhaseTimer(secs > 0 ? secs : 1, () => require("../cutscene").runCutsceneQueue(done));
  view.broadcastState();
  return true;
}
// ตีปกติใส่ของบนกระดาน (หนามน้ำแข็ง) — ฮุค onStrikeObject(engine, p, at) ก่อนลงผล (ไจโร: ใช้ลูกเหล็ก ลูกตกช่องนั้น)
function strikeObject(p, at) {
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.onStrikeObject) combat.withEffectSource(p, () => combat.runHook(hook, "onStrikeObject", engine, p, { x: at.x, y: at.y }));
}
// "รอ" = จบตาโดยไม่โจมตี
function waitAction(id) {
  const p = match.players[id];
  if (!canAct(p, { move: true })) return false;
  finishActor();
  return true;
}
// จบตาของคนที่กำลังเดิน: ผลของช่อง (จุดฟื้นฟู / ช่องพิเศษ) แล้วไปคนถัดไป
//  ระบบคู่ (server/duo.js): ตัวนี้จบ → ยังมีอีกตัว = สลับไปคุมต่อด้วยเวลาที่เหลือ · หมดเวลา = จบทั้งฝ่าย
//  เดินต่อหลังจบตา (ฮุค cantoMov — เอมิลิโกะ): ตี/รอแล้วได้เดินอีก N ช่องก่อนจบจริง (หมดเวลา = ไม่ได้)
// คนถือตาตายระหว่างตาเดินของตัวเอง (ผู้ใช้แจ้ง 2026-12-04: ตายในตาตัวเองแล้วเกมไม่จบเทิร์น — รอจนเวลาหมด)
//  combat.instantDeath / summon.onDeath เรียก → หลังงานปัจจุบันจบ (setImmediate) ถ้ายังอยู่ในตาเดิน (ACTION) ไม่มีฉากค้าง = จบตาเลย
//  มีฉาก (CUTSCENE/ATTACKING) = ไม่ยุ่ง — ทางกลับจากฉาก (cutscene.js resumeAction · strikeTarget done) จบตาให้เองแล้ว
function watchActorDeath(p) {
  if (!p || match.actorId !== p.id || match.gameState !== "ACTION") return;
  const id = p.id, round = match.roundNumber;
  setImmediate(() => {
    const u = match.players[id];
    if (!u || u.alive || match.actorId !== id || match.roundNumber !== round) return;
    if (match.gameState !== "ACTION" || !match.action || match.flowWanted || match.cutsceneQueue.length || match.skillBeats.length) return;
    finishActor();
  });
}
function finishActor() {
  require("../element").endSkillTiles(); // ธาตุลงพื้นที่สกิล: หมดตา = เลิกจด
  if (runWantedFlow(finishActor)) return; // ฉากที่ขอไว้ (ดิโอ: Last Stand) เล่นก่อนจบตา
  const expired = !!(match.action && match.action.expired);
  timers.clearPhaseTimer();
  Ice.flushBursts(); // ระเบิดติดตัว 3 ของ Ice Spike ที่ค้างไว้ระหว่างฉากตี
  const p = match.players[match.actorId];
  // ผลจบตาลงไปแล้ว (เรียกซ้ำหลังพักฉากของฮุค afterActorEnd) = ข้ามไปเลือกตัว/คนถัดไป
  if (!(match.action && match.action.endDone)) {
    // ฮุค actorOutro(engine, p): ฉากก่อนจบตา — คิวคลิปแล้วเล่นให้จบค่อยจบตาจริง (อินุอิ: Time Out) · ฮุคต้องคิวครั้งเดียว
    const outroHook = p && CHAR_HOOKS[p.characterId];
    if (p && p.alive && outroHook && outroHook.actorOutro) {
      combat.withEffectSource(p, () => combat.runHook(outroHook, "actorOutro", engine, p));
      if (match.cutsceneQueue.length && match.gameState !== "GAMEOVER") { require("../cutscene").runCutsceneQueue(finishActor); return; }
    }
    // ช่วง Clock Up: จบเฉพาะสมาชิกคนนี้ — ส่งตาให้คนต่อไป · ทุกคนจบ = ช่วงจบแล้วกลับมาจบตาของเจ้าของตาที่นี่
    if (ClockUp.owns() && ClockUp.memberFinish(p, expired)) return;
    if (!expired && match.parryEnds !== (p && p.id) && startCanto(p)) return; // ถูกปัดสำเร็จ = จบตา ไม่เดินต่อ
    // ตาเดินพิเศษ: ฮุค extraTurnOutro(engine, p, kind) → วินาทีพักฉากก่อนจบตาจริง (ดิเอโก้: เวลาเดินต่อ — ดาเมจที่ค้างลงพร้อมกัน) · ครั้งเดียวต่อตา
    if (p && match.action && match.action.extra && !match.action.outro) {
      match.action.outro = true;
      const hook = CHAR_HOOKS[p.characterId];
      const secs = hook && hook.extraTurnOutro ? Number(combat.withEffectSource(p, () => combat.runHook(hook, "extraTurnOutro", engine, p, match.action.extra))) : 0;
      if (secs > 0 && match.gameState !== "GAMEOVER") {
        match.gameState = "ATTACKING";
        timers.startPhaseTimer(secs, finishActor);
        view.broadcastState();
        return;
      }
    }
    const endHook = p && CHAR_HOOKS[p.characterId];
    // ฮุค onActorEnd(engine, p): ตาเดินของตัวนี้จบจริง (หลังเดินต่อ/ก่อนผลของช่อง) — ไจโร: เสริมท่าไม้ตายที่ไม่ได้ใช้หมดลง
    if (endHook && endHook.onActorEnd) combat.withEffectSource(p, () => combat.runHook(endHook, "onActorEnd", engine, p));
    Ride.cancelAsk(); // คำขอขี่ที่ยังไม่ได้ตอบหมดอายุพร้อมตา
    if (p && match.action && match.action.dismount && !Ride.riding(p)) Ride.dismounted(p, "walk"); // เดินลงจากหลังตานี้ (ไม่ได้ย้อนกลับ)
    if (Ride.riding(p)) Ride.unseat(p); // ขี่อยู่ = ไม่ได้ยืนบนช่อง (ไม่ได้ผลของช่อง) · ขึ้นหลังต่อ
    else if (!walksThrough(p)) endUnitTile(p); // เดินทะลุ (ชั้นมิติ — หลบสายตา) = ไม่ได้ผลของช่อง
    // ฮุค broadcast afterActorEnd(engine, p) → วินาที: ตาเดินของใครก็ได้จบ (หลังผลของช่อง ก่อนไปตัว/คนถัดไป)
    //  > 0 = ค้างฉาก ATTACKING เท่านั้นแล้วมาต่อที่นี่ (วาเลนไทน์: ตัวที่เหมือนกันวิ่งเข้าหา + ชน) · ผลจบตาไม่ลงซ้ำ (endDone)
    const hold = afterActorEnd(p);
    if (!match.action) match.action = { from: p && p.pos ? { ...p.pos } : null, moved: false, locked: true, expired };
    match.action.endDone = true;
    if (hold > 0 && match.gameState !== "GAMEOVER") {
      match.gameState = "ATTACKING";
      timers.startPhaseTimer(hold, finishActor);
      view.broadcastState();
      return;
    }
  }
  // ยูนิตที่ถูกเรียกแบบคุมได้ (ร่างแยก — server/summon.js) ที่ยังไม่ได้เดิน = ตาของฝ่ายนี้เล่นต่อแบบระบบคู่ (เรียกกลางตา → ตาเดียวกัน)
  if (!match.duo && p && !p.summon && Duo.turnUnits(p).length > 1 && match.gameState !== "GAMEOVER") {
    match.duo = { ownerId: Duo.sideKey(p), acts: {}, done: {} };
  }
  if (match.duo) {
    if (endTurnPhase.gameOver()) return;
    Duo.unitDone(p);
    // หมดเวลา = จบทั้งฝ่าย · ยกเว้นร่างแยก (ยูนิตที่ถูกเรียก) ที่ยังมีเวลาของตัวเอง
    const next = Duo.nextUnit({ summonsOnly: expired });
    if (next) {
      Duo.switchTo(next);
      resumeAction(next.summon ? Summon.CONTROL_SECONDS : undefined);
      return;
    }
    // หมดเวลา: ตัวที่สลับออกไปก่อนแล้วยังไม่จบ ได้ผลของช่องที่ยืนด้วย
    const owner = match.players[match.duo.ownerId];
    if (expired) for (const u of Duo.unitsOf(owner)) if (!match.duo.done[u.id] && (!p || u.id !== p.id)) endUnitTile(u);
    match.duo = null;
  }
  const resume = match.action && match.action.resume;
  match.action = null;
  flushStrikeCard(); // การตีที่จบตาก่อน attackTarget คืนค่า — ทิ้งการ์ดก่อนรับใบใหม่
  if (p) cardDeck.flushTurnCard(p); // การ์ดประจำตาลงกองทิ้ง (ผู้ใช้ 2026-12-08)
  match.parryEnds = null;
  require("../parry").reset(); // ผลปัดป้องของตานี้หมดไป
  if (resume) { resumeFrom(resume); return; } // ตาพิเศษที่แทรกกลางตาคนอื่น = กลับไปตานั้นต่อ
  // ระบบการ์ดใหม่: จบตาของฝ่ายนี้ = ถามรับการ์ด (askTakeCard — ครั้งเดียวต่อเทิร์น · ตาพิเศษที่แทรกไม่นับ)
  const sideOwner = match.players[match.turnOrder[match.actorIndex]];
  if (sideOwner && match.gameState !== "GAMEOVER" && askTakeCard(sideOwner)) return;
  nextActor();
}
// ---------- ถามรับการ์ดตอนจบตา (ผู้ใช้สั่ง 2026-12-03 แทนปุ่มสลับ รับ/ไม่รับ) ----------
//  หน้าต่างถาม 8 วิ (CARD_ASK_SECONDS) · หมดเวลา = ไม่รับ · มือว่าง = รับเลยไม่ถาม (มือว่างตี/ใช้สกิลทำความเสียหายไม่ได้ — กันค้าง)
//  ถามทั้งตอนจบตาเอง (finishActor) และตอนถูกข้ามตา (nextActor — สตัน/หลับ/Clock Up/skipsTurn)
//  ไม่ถาม (ไปคนถัดไปเลย): ไม่ถือการ์ด · รับไปแล้วเทิร์นนี้ · รับไม่ได้ (21 / ห้ามจั่ว) · หลุดอยู่ (= ไม่รับ เว้นมือว่าง) · takeCard === false (เทสต์/ไม่มีคนกด)
//  ระหว่างถาม: gameState "ATTACKING" (กดอะไรบนกระดานไม่ได้) + match.cardAsk { id, until } · socket answerTakeCard → resolveCardAsk
const CARD_ASK_SECONDS = 8;
function askTakeCard(owner) {
  if (!owner || !Duo.inGame(owner) || !cardDeck.holdsCards(owner)) return false;
  if (owner.cardTakenRound === match.roundNumber) return false;
  if (endTurnPhase.gameOver()) return true; // ศัตรูหมดแล้ว = จบเกม (gameOver ตั้ง GAMEOVER เอง) — ไม่ต้องถาม
  if (!cardDeck.canTake(owner)) { owner.cardTakenRound = match.roundNumber; return false; }
  if (!(owner.cards || []).length) { cardDeck.endOfOwnTurn(owner, true); return false; }
  if (owner.takeCard === false || owner.connected === false) { owner.cardTakenRound = match.roundNumber; return false; }
  if (owner.autoTakeCard) { cardDeck.endOfOwnTurn(owner, true); return false; } // ปุ่มรับการ์ดอัตโนมัติ (ผู้ใช้ 2026-12-04) = รับเลยไม่ถาม
  timers.clearPhaseTimer();
  match.cardAsk = { id: owner.id, until: Date.now() + CARD_ASK_SECONDS * 1000 };
  match.gameState = "ATTACKING";
  timers.startPhaseTimer(CARD_ASK_SECONDS, () => resolveCardAsk(false));
  view.broadcastState();
  return true;
}
function resolveCardAsk(take, byId) {
  const ask = match.cardAsk;
  if (!ask) return false;
  if (byId != null && byId !== ask.id) return false;
  match.cardAsk = null;
  timers.clearPhaseTimer();
  const owner = match.players[ask.id];
  if (owner && match.gameState !== "GAMEOVER") cardDeck.endOfOwnTurn(owner, !!take);
  if (match.gameState === "GAMEOVER") return true;
  nextActor();
  return true;
}
function answerTakeCard(id, take) {
  const p = match.players[id];
  return resolveCardAsk(take === true, p ? Duo.ownerOf(p).id : id);
}
// engine.wantFlow(): มีฉากรอเล่น (คลิป/ผลหลังคลิป/จังหวะพัก) → เล่นให้จบแล้วเรียก next · ไม่มี = false
function runWantedFlow(next) {
  if (!match.flowWanted || match.gameState === "GAMEOVER") return false;
  timers.clearPhaseTimer();
  require("../cutscene").runSkillFlow(next);
  return true;
}
// ฮุค broadcast afterActorEnd(engine, p) ของทุกโมดูล → วินาทีพักฉากรวม (ค่ามากสุด) · ฮุคลงผลเอง
function afterActorEnd(p) {
  if (!p) return 0;
  let hold = 0;
  const called = new Set();
  for (const mod of CHAR_HOOKS.MODULES) {
    if (typeof mod.afterActorEnd !== "function" || called.has(mod.afterActorEnd)) continue;
    called.add(mod.afterActorEnd);
    hold = Math.max(hold, Number(combat.runHook(mod, "afterActorEnd", engine, p)) || 0);
  }
  return hold;
}
// เวลาตาเดินตอนกลับจากฉาก: ฮุค clockSeconds(engine, p, เวลาที่เหลือ) → วินาที (อินุอิ: Start Up นับเฉพาะเวลาที่กดได้) · ไม่มี = fallback
function clockOf(p, fallback) {
  const hook = p && CHAR_HOOKS[p.characterId];
  const n = hook && hook.clockSeconds ? Number(combat.runHook(hook, "clockSeconds", engine, p, match.actionLeft || 0)) : 0;
  return n > 0 ? n : fallback;
}
// เริ่มนับเดินใหม่เต็มระยะจากช่องที่ยืน ย้อนกลับจุดเดิมไม่ได้ (อินุอิ: Start Up เติมระยะเดินทุกครั้งที่ตี)
function freshMove(p) {
  const a = match.action;
  if (!a || !p || !p.pos || match.actorId !== p.id) return;
  a.from = { ...p.pos };
  a.moved = false;
  a.locked = false;
  a.path = null;
  a.trail = null;
  a.smashed = null;
  a.iceUndo = null;
  delete a.movLeft;
}
// กลับเข้าตาเดิน (ระบบคู่สลับตัว / เดินต่อหลังจบตา) ด้วยเวลาที่เหลือของตานี้
//  (match.actionLeft = เวลาที่เหลือตอนตาถูกพัก — timers.clearPhaseTimer จดไว้ระหว่างเฟส ACTION)
//  secs = เวลาของตัวที่คุมต่อ (ร่างแยก — Summon.CONTROL_SECONDS) · ไม่ส่ง = เวลาที่เหลือ
function resumeAction(secs) {
  match.gameState = "ACTION";
  timers.startPhaseTimer(secs > 0 ? secs : clockOf(match.players[match.actorId], Math.max(3, match.actionLeft || 0)), actionTimeUp);
  view.broadcastState();
}
// เดินต่อหลังจบตา (canto): ฮุค cantoMov(engine, p) → ระยะ · ครั้งเดียวต่อตา · ทำได้แค่เดิน/ย้อน/รอ
function startCanto(p) {
  if (!p || !p.alive || !p.pos || !match.action || match.action.canto || match.action.noStrike) return false;
  const hook = CHAR_HOOKS[p.characterId];
  const n = hook && hook.cantoMov ? hook.cantoMov(engine, p) : 0;
  if (!(n > 0)) return false;
  if (endTurnPhase.gameOver()) return true;
  match.action = { from: { ...p.pos }, moved: false, locked: false, canto: true, cantoMov: n };
  resumeAction();
  return true;
}
// ผลของช่องที่ยืนตอนจบตาของตัวนี้ (จุดฟื้นฟู / ช่องพิเศษ)
function endUnitTile(p) {
  const map = boardMap();
  // ฮุค groundImmune(p) → true = ไม่โดนผลของพื้นตอนจบตา (จุดฟื้นฟู/ลาวา/หนาม/พื้นไฟ/น้ำวน/คราบธาตุจากพื้น — โจชัว ร่างนกฟีนิกซ์บินอยู่)
  const gh = p && CHAR_HOOKS[p.characterId];
  if (gh && gh.groundImmune && gh.groundImmune(p)) {
    if (p.alive && p.pos) Fodlan.onUnitEnd(p);
    return;
  }
  // ตัวใหญ่: ช่องไหนของตัวทับจุดฟื้นฟูก็ได้ (ฟื้นครั้งเดียว)
  if (p && p.alive && p.pos && Board.footprint(p.pos.x, p.pos.y, sizeOf(p)).some((t) => Board.isHeal(map, t.x, t.y)) && combat.healHp(p, 1) > 0) {
    const heal = Board.TERRAIN_INFO[map.healKind || "heal"];
    match.lastLog.push(`${heal.icon} ${p.name} ยืนบน${heal.name} — ฟื้นพลังชีวิต +1`);
  }
  if (p && p.alive && p.pos) tileEndEffect(p);
  if (p && p.alive && p.pos) require("../element").terrainAura(p); // พื้นธาตุ (server/element.js · GRID_PLAN §8.7): จบตาบนพื้นไฟ/น้ำแข็ง/น้ำ = ติดคราบ
  if (p && p.alive && p.pos) Fodlan.onUnitEnd(p); // Fodlan: ยึดธง · ยืนบนไฟ · นั่งบัลลังก์ … (server/fodlan/stageN.js)
}
// ผลของช่องพิเศษตอนจบตาบนช่องนั้น (GRID_PLAN §3.1) — กติกาอยู่ที่ Board.endTurnTile · ที่นี่แค่ลงผลกับผู้เล่น
//  หนามพิษ = ติดพิษร้าย · ลาวา = เสีย 1 (ลดเกราะก่อน) · น้ำวน = โดนดัน 1 ช่องตามกระแส (ผลของช่องใหม่ไม่ทำงานซ้ำในตานี้ · ลงน้ำแข็ง = ไถลต่อ)
//  ตัวใหญ่: ทับหนามพิษ/ลาวาช่องไหนก็โดน (ครั้งเดียวต่อจบตา · ลาวาก่อน) · น้ำวนดันตัวใหญ่ไม่ได้
function tileEndEffect(p) {
  let fx;
  if (sizeOf(p) > 1) {
    const map = boardMap();
    const kinds = Board.footprint(p.pos.x, p.pos.y, sizeOf(p)).map((t) => Board.endTurnTile(map, t.x, t.y, []) || null).filter(Boolean);
    fx = kinds.find((f) => f.kind === "lava") || kinds.find((f) => f.kind === "thorns") || kinds.find((f) => f.kind === "flame") || null;
  } else {
    fx = Board.endTurnTile(boardMap(), p.pos.x, p.pos.y, boardUnits(), { selfId: p.id, blocked: boardBlocked(p.id) });
  }
  if (!fx) return null;
  const info = Board.TERRAIN_INFO[fx.kind];
  if (fx.kind === "thorns") {
    // ติดตอนจบตา → endTurn ของเทิร์นนี้ลดเทิร์นสถานะไป 1 ทันที จึงตั้งเผื่อ +1
    //  = พิษมีผลเต็มๆ 1 เทิร์นถัดไป (ต้นเทิร์นเสีย 1 · พลังโจมตี −1 ตลอดเทิร์นนั้น)
    if (Status.applyPoison(p, fx.turns + 1)) match.lastLog.push(`${info.icon} ${p.name} จบตาบน${info.name} — ติดพิษร้าย ${fx.turns} เทิร์น`);
    else match.lastLog.push(`${info.icon} ${p.name} จบตาบน${info.name} — แต่ต้านสถานะผิดปกติไว้ได้`);
  } else if (fx.kind === "lava") {
    combat.dealMixed(p, fx.dmg, true);
    match.lastLog.push(`${info.icon} ${p.name} จบตาบน${info.name} — เสียหาย -${fx.dmg} (ลดเกราะก่อน)`);
    if (p.alive && p.hp <= 0) {
      combat.instantDeath(p);
      if (!p.alive) match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`);
    }
    if (!p.alive) p.pos = null; // คนตกรอบหายจากกระดาน
  } else if (fx.kind === "flame") {
    // พื้นไฟของนกหวีดอัญเชิญ (Judgment Bolt — server/whistle.js): ทีมผู้เป่าไม่โดน
    const r = require("../whistle").flameEnd(p, fx);
    if (r === null) return null;
    match.lastLog.push(r ? `${info.icon} ${p.name} จบตาบน${info.name} — ติดลุกไหม้ ${fx.turns} เทิร์น` : `${info.icon} ${p.name} จบตาบน${info.name} — แต่ต้านสถานะผิดปกติไว้ได้`);
  } else if (fx.kind === "whirl") {
    if (fx.to) {
      const from = { ...p.pos };
      p.pos = { x: fx.to.x, y: fx.to.y };
      match.lastLog.push(`${info.icon} ${p.name} โดน${info.name}ดันไป 1 ช่อง`);
      // ดันลงน้ำแข็ง = ไถลต่อตามกระแส + ชนตามกติกาไถล (ไม่มีผู้ผลัก — ชนหนามยังนับเจ้าของหนาม)
      const v = Board.LINE_DIRS[fx.dir];
      Ice.forcedSlides([{ id: p.id, from, to: { ...p.pos }, dir: { x: v[0], y: v[1] } }]);
    } else {
      match.lastLog.push(`${info.icon} ${p.name} อยู่ใน${info.name} แต่ช่องข้างหน้าไม่ว่าง — ไม่ขยับ`);
    }
  }
  return fx;
}
