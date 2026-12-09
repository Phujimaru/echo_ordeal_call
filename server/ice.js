// ============================================================
//  น้ำแข็ง / หนามน้ำแข็ง / ไถล / ผลัก — ระบบกลางบนกระดาน (GRID_PLAN §7.9 · ผู้ใช้ตัดสิน 2026-10-12)
//  ใช้กับน้ำแข็งทุกแบบ (ภูมิภาค VI + ธารน้ำแข็งของ Ice Spike) — กติกาเส้นทางไถลล้วนอยู่ที่ Board.slideLine
//
//  ชั้นที่สร้างระหว่างเกม (หายเมื่อเปลี่ยนภูมิภาค — placeOnBoard ตั้ง match.board ใหม่):
//   match.board.ice    = { "x,y": { left, owner } }              ธารน้ำแข็ง (special "ice" ทับช่องพิเศษเดิม)
//   match.board.spikes = { "x,y": { lv, armor, left, owner } }   หนามน้ำแข็ง (สิ่งกีดขวาง terrain "icespike<lv>")
//   match.board.iceVer = เลขรุ่น (action.boardMap แคชตามนี้)
//  left = เทิร์นที่เหลือ (ลดตอนจบเทิร์น — onEndTurn · 0 = หาย)
//
//  การไถล (resolveEntry): ตัวที่เพิ่งเข้าช่องน้ำแข็ง (เดิน/ถูกผลัก) ไถลจนสุดแนว แล้วชนของที่ช่องถัดไป
//   - ชนคน: ผู้ไถลมีฮุค slideStrike (Ice Spike) + เป้าเป็นศัตรู = ฮุคลงดาเมจ · แล้วเป้ากระเด็นไปตามทิศ 1 ช่อง
//           ผู้ไถลอื่น = เป้า (ศัตรู) กระเด็น 1 ช่องไม่เสียเลือด · เพื่อนร่วมทีม = หยุดเฉยๆ · ตัวใหญ่ไม่กระเด็น
//   - ชนหนาม: เสียเท่า Lv (เกราะก่อน · ฆ่าได้) + เชื่องช้า · หนามลด 1 Lv — เจ้าของหนามชนเอง = ฮุค ownSpike (Ice Spike: แต้มสกิล +2)
//   - กระเด็น/ถูกผลักลงน้ำแข็ง = ไถลต่อในทิศที่ถูกผลัก (เป็นทอด ไม่เกิน MAX_CHAIN)
//   - แรงอื่นที่ย้ายตัวตรงๆ (Strium Ray / ปืนโซระดึง / ขยายร่างดันออก / น้ำวน / ถอยหลังตีสวน) ลงน้ำแข็ง = forcedSlides (ผู้ใช้ตัดสิน 2026-10-14)
//   - ถูกผลัก/ถูกชน = เผยตัว (revealPushed — ผู้ใช้ตัดสิน 2026-10-14) ก่อนเหตุการณ์ที่มีพิกัดถูกส่ง
//  ทุกเหตุการณ์บันทึกลง ctx.events แล้วส่ง socket "iceFx" { seq, events } ให้ client เล่นตามลำดับ
//  (server ลงผลทั้งหมดทันที — client ค้างตำแหน่งไว้เล่นแอนิเมชัน · รูปข้อมูล: .claude/plans/ice-spike-contract.md)
// ============================================================
Object.assign(module.exports, {
  overlayOf, hasOverlay, publicInfo, iceAt, spikeAt, spikeKeyOf, isSpikeKind,
  layIce, undoLay, placeSpike, raiseSpike, damageSpike, removeSpike, restoreSpike,
  begin, flush, fxSeconds, resolveEntry, pushUnit, forcedSlides, revealPushed, applySlow, slowed, slowAmt,
  canHitSpike, attackSpike, hitSpikesInArea, onEndTurn, trampleSpikes,
  noteHurt, flushBursts, canLay, canSpike, raiseAllSpikes,
  movCutImmune, bumpSpike, dashBump, shockWave, ownIceAt, ownSpikeAt, ownIceTiles, ownSpikeTiles, meltIce, breakSpike,
  wetAt, layWet, dryWet, layFlame, flameAt, placeWall, removeWall, wallsOf, isWallKind,
  predictSlideHits,
});

const CHAR_HOOKS = require("../characters/index");
const { statusAmtOf, poisonAtkPenalty, invertActive } = require("../characters/_universal_status");
const { ATTACKFX_TIME } = require("./constants");
const Board = require("./board");
const PassiveSeal = require("./passiveSeal"); // ลบสกิลติดตัว (Ice Spike)
const match = require("./match");
const { engine } = require("./engine");
const combat = require("./combat");
const timers = require("./timers");
const view = require("./view");
const Visibility = require("./visibility");
const action = require("./phases/action");
const attack = require("./phases/attack");
const Flora = require("./flora");

const ICE_TURNS = 6;               // ธารน้ำแข็งอยู่ 6 เทิร์น
const SPIKE_TURNS = 3;             // หนามน้ำแข็งอยู่ 3 เทิร์น (Lv ขึ้น = นับใหม่)
const SPIKE_ARMOR = [0, 1, 1, 1];  // เกราะตาม Lv — ทุก Lv = 1 (ผู้ใช้ปรับสมดุล 2026-10-14 · เดิม 1/2/2)
const SLOW_TURNS = 3;              // เชื่องช้า 3 เทิร์น (วางหนามทับคน)
const SPIKE_SLOW_TURNS = 1;        // ไถลชนหนาม / ตัวใหญ่เหยียบหนาม = เชื่องช้า 1 เทิร์น (ผู้ใช้ปรับสมดุล 2026-10-20 · เดิม 3)
const BURST_SLOW_TURNS = 1;        // ระเบิดติดตัว 3 = เชื่องช้า 1 เทิร์น (ผู้ใช้ปรับสมดุล 2026-10-20 · เดิม 3)
const BURST_PUSH = 2;              // ระเบิดติดตัว 3 ผลัก 2 ช่อง (ผู้ใช้ปรับสมดุล 2026-10-20 · เดิม 1)
const MAX_CHAIN = 12;              // กันไถล/กระเด็นเป็นทอดไม่รู้จบ

const K = Board.key;
const parseKey = (k) => { const [x, y] = k.split(",").map(Number); return { x, y }; };
const bumpVer = () => { match.board.iceVer = (match.board.iceVer || 0) + 1; };
const hookOf = (p) => (p && CHAR_HOOKS[p.characterId]) || null;
// terrain ของหนามน้ำแข็ง ("icespike<lv>")
function isSpikeKind(kind) { return typeof kind === "string" && kind.startsWith("icespike"); }
// กำแพงน้ำแข็งของเซลิน (terrain "icewall") — เก็บในชั้นหนาม { lv: 1, armor: 1, wall: true } เพื่อใช้ทางตีหนามร่วมกัน
//  ต่างจากหนาม: ไม่ขึ้น Lv (Ice Surge) · ไม่นับเวลา (เจ้าของถอนเองต้นตาเดินถัดไป) · ไถลชน = ชนสิ่งกีดขวางธรรมดา · ตัวใหญ่เหยียบไม่ได้
function isWallKind(kind) { return kind === "icewall"; }
// ช่องในกระดานที่ไม่ใช่สิ่งกีดขวาง (รวมหนาม) และไม่ใช่ร้านค้า — ที่วางน้ำแข็ง/หนาม/พื้นเปียกได้
//  bridge = ธารน้ำแข็งเท่านั้น: สิ่งกีดขวางที่ TERRAIN_INFO iceBridge (แม่น้ำ Fodlan ด่าน I — fd_river) วางได้ → กลายเป็นสะพานน้ำแข็ง (server/fodlan/stage1.js layer)
function openTile(x, y, bridge = false) {
  const map = action.boardMap();
  const t = Board.inBounds(map, x, y) ? map.terrain[K(x, y)] : null;
  if (!Board.inBounds(map, x, y) || (t && !(bridge && (Board.TERRAIN_INFO[t] || {}).iceBridge))) return false;
  return !require("./shop").shopAt(x, y);
}

// ---------- ชั้นบนแผนที่ ----------
//  พื้นเปียก (แจกันใส่น้ำของเอมิลิโกะ): match.board.wet = { "x,y": true } — ถาวรจนกว่าไม้ถูพื้นจะถูทับ (dryWet) / เปลี่ยนภูมิภาค
//   special "wet" (Board.TERRAIN_INFO slide) = ไถลแบบเดียวกับน้ำแข็งทุกอย่าง · น้ำแข็งทับอยู่ = เป็นน้ำแข็ง
function hasOverlay(b) {
  return !!b && ((b.ice && Object.keys(b.ice).length > 0) || (b.spikes && Object.keys(b.spikes).length > 0)
    || (b.wet && Object.keys(b.wet).length > 0) || (b.flame && Object.keys(b.flame).length > 0) || Flora.has(b));
}
// รวมชั้นเข้าแผนที่ (เรียกจาก action.boardMap — terrain ส่งมาเป็นสำเนาแล้ว)
function overlayOf(b, terrain, special) {
  const sp = { ...special };
  for (const k of Object.keys(b.wet || {})) if (!terrain[k] && sp[k] !== "ice") sp[k] = "wet";
  for (const k of Object.keys(b.ice || {})) if (!terrain[k]) sp[k] = "ice";
  for (const k of Object.keys(b.flame || {})) if (!terrain[k] && sp[k] !== "ice" && sp[k] !== "wet") sp[k] = "flame"; // พื้นไฟ (Judgment Bolt — server/whistle.js)
  for (const [k, s] of Object.entries(b.spikes || {})) terrain[k] = s.wall ? "icewall" : `icespike${s.lv}`;
  Flora.overlay(b, terrain, sp); // พุ่มดอกไม้ของเซลิน (server/flora.js) — ชั้นบนสุดของช่องพิเศษ
  return { terrain, special: sp };
}
// ข้อมูลส่ง client (view.boardPublic)
function publicInfo() {
  const b = match.board || {};
  return {
    ice: Object.entries(b.ice || {}).map(([k, r]) => ({ ...parseKey(k), left: r.left, owner: r.owner })),
    spikes: Object.entries(b.spikes || {}).map(([k, s]) => ({ ...parseKey(k), lv: s.lv, armor: s.armor, maxArmor: SPIKE_ARMOR[s.lv], left: s.left, owner: s.owner, ...(s.wall ? { wall: true } : {}), ...(s.look ? { look: s.look } : {}) })),
    wet: Object.keys(b.wet || {}).map(parseKey), // พื้นเปียก (เอมิลิโกะ)
  };
}
// พื้นไฟ (นกหวีดอัญเชิญ Judgment Bolt — server/whistle.js): match.board.flame = { "x,y": ownerId } — ถาวรจนเปลี่ยนภูมิภาค
//  special "flame" (จบตา = ลุกไหม้ · ทีมเจ้าของไม่โดน — whistle.flameEnd) · วางทับ = ของทีหลังชนะ (layIce/layWet ลบไฟช่องนั้น)
function flameAt(x, y) { return (match.board && match.board.flame && match.board.flame[K(x, y)]) || null; }
// turns = หายเองหลัง N จบเทิร์น (นกหวีด — ผู้ใช้สั่ง 2026-11-10 "พื้นจากนกหวีดอยู่แค่ 5 เทิร์น") · ไม่ใส่ = ถาวรจนเปลี่ยนภูมิภาค
function layFlame(tiles, owner, turns = 0) {
  if (!match.board || !Array.isArray(tiles)) return [];
  const map = action.boardMap();
  const out = [];
  for (const t of tiles) {
    if (!t || !openTile(t.x, t.y)) continue;
    const sp = Board.specialAt(map, t.x, t.y);
    if (sp === "ice" || sp === "wet") continue;
    const k = K(t.x, t.y);
    (match.board.flame ||= {})[k] = owner || true;
    if (turns > 0) (match.board.flameLeft ||= {})[k] = turns;
    else if (match.board.flameLeft) delete match.board.flameLeft[k];
    Flora.clear(k);
    out.push({ x: t.x, y: t.y });
  }
  if (out.length) bumpVer();
  return out;
}
function wetAt(x, y) { return !!(match.board && match.board.wet && match.board.wet[K(x, y)]); }
// ทำให้ช่องเปียก (ไม่ใช่สิ่งกีดขวาง/ร้านค้า/น้ำแข็ง/ในกระดาน) → ช่องที่เปียกใหม่จริง [{ x, y }]
function layWet(tiles, turns = 0) { // turns = หายเองหลัง N จบเทิร์น (นกหวีด) · ไม่ใส่ = ถาวร (เอมิลิโกะ)
  if (!match.board || !Array.isArray(tiles)) return [];
  const map = action.boardMap();
  const out = [];
  for (const t of tiles) {
    if (!t || !openTile(t.x, t.y) || Board.specialAt(map, t.x, t.y) === "ice") continue;
    const k = K(t.x, t.y);
    if ((match.board.wet ||= {})[k]) continue;
    match.board.wet[k] = true;
    if (turns > 0) (match.board.wetLeft ||= {})[k] = turns;
    if (match.board.flame) delete match.board.flame[k];
    Flora.clear(k); // วางทีหลังทับพุ่มดอกไม้
    out.push({ x: t.x, y: t.y });
  }
  if (out.length) bumpVer();
  return out;
}
// ไม้ถูพื้นถูทับ = แห้ง → ช่องที่แห้งจริง [{ x, y }]
function dryWet(tiles) {
  const b = match.board;
  if (!b || !b.wet || !Array.isArray(tiles)) return [];
  const out = [];
  for (const t of tiles) {
    const k = t && K(t.x, t.y);
    if (k && b.wet[k]) { delete b.wet[k]; if (b.wetLeft) delete b.wetLeft[k]; out.push({ x: t.x, y: t.y }); }
  }
  if (out.length) bumpVer();
  return out;
}
function iceAt(x, y) { return (match.board && match.board.ice && match.board.ice[K(x, y)]) || null; }
function spikeAt(x, y) { return (match.board && match.board.spikes && match.board.spikes[K(x, y)]) || null; }
// เป้าตีปกติ "spike:x,y" → key · ไม่มีหนามนั้น = null
function spikeKeyOf(targetId) {
  if (typeof targetId !== "string" || !targetId.startsWith("spike:")) return null;
  const k = targetId.slice(6);
  return match.board && match.board.spikes && match.board.spikes[k] ? k : null;
}

// วาง/ต่อเวลาธารน้ำแข็ง → บันทึกไว้ย้อน { k, prev } · วางไม่ได้ (สิ่งกีดขวาง/ร้านค้า/น้ำแข็งของแผนที่) = null
//  opts.perm = ไม่ละลาย (ถาวรจนเปลี่ยนภูมิภาค) · opts.turns = อยู่กี่จบเทิร์น (ไม่ใส่ = ICE_TURNS — Diamond Dust ของนกหวีด 5)
function layIce(x, y, owner, opts = {}) {
  if (!match.board || !openTile(x, y, true)) return null;
  const base = Board.mapOf(match.board.area);
  if (Board.specialAt(base, x, y) === "ice") return null; // น้ำแข็งถาวรของภูมิภาค VI อยู่แล้ว
  const k = K(x, y);
  const b = match.board;
  b.ice ||= {};
  const prev = b.ice[k] ? { ...b.ice[k] } : null;
  b.ice[k] = { left: opts.turns > 0 ? Math.max(opts.turns, prev && !prev.perm ? prev.left : 0) : ICE_TURNS, owner: owner || null, ...(opts.perm || (prev && prev.perm) ? { perm: true } : {}) };
  if (b.flame) delete b.flame[k];
  const flora = b.flora && b.flora[k] ? { ...b.flora[k] } : null;
  if (flora) Flora.clear(k); // วางทีหลังทับพุ่มดอกไม้ (ย้อนการเดิน = คืนพุ่ม)
  bumpVer();
  return flora ? { k, prev, flora } : { k, prev };
}
// วางธารน้ำแข็งที่ช่องนี้ได้ไหม (สกิล): ในกระดาน · ไม่ใช่สิ่งกีดขวาง/หนาม/ร้านค้า · ไม่ใช่น้ำแข็งถาวรของแผนที่
function canLay(x, y) {
  if (!match.board || !openTile(x, y, true)) return false;
  return Board.specialAt(Board.mapOf(match.board.area), x, y) !== "ice";
}
// วางหนามที่ช่องนี้ได้ไหม: ไม่ใช่สิ่งกีดขวาง/หนาม/ร้านค้า · มีคนยืน = ตัว 1×1 + ทิศผลัก dir ที่ช่องปลายว่าง
//  คืน { unit: ผู้เล่นที่ยืน | null } · ไม่ได้ = null
function canSpike(x, y, dir) {
  if (!match.board || !openTile(x, y)) return null;
  const u = Board.unitAt(action.boardUnits(), x, y);
  if (!u) return { unit: null };
  const v = Board.LINE_DIRS[dir];
  if (!v || Board.sizeOf(u) > 1) return null;
  if (!action.tileFree(x + v[0], y + v[1], u.id)) return null;
  return { unit: match.players[u.id] };
}
// หนามน้ำแข็งทุกอันบนสนาม +1 Lv (ของทุกเจ้าของ · Ice Surge) → [{ x, y, lv, from }] เฉพาะที่ขึ้นจริง (Lv3 อยู่แล้ว = นับเวลาใหม่แต่ไม่อยู่ในรายการ)
function raiseAllSpikes() {
  const out = [];
  for (const k of Object.keys((match.board && match.board.spikes) || {})) {
    const r = raiseSpike(k);
    if (r && r.lv > r.from) out.push(r);
  }
  return out;
}
// ย้อนการวาง (กดย้อนการเดิน) — ลำดับย้อนหลัง
//  บันทึกจากฮุค afterWalk ที่ไม่ใช่น้ำแข็ง = { undo: fn } (ไจโร: คืนสัดส่วนทองคำ) — เรียก fn
function undoLay(records) {
  if (!match.board || !Array.isArray(records) || !records.length) return;
  for (const r of [...records].reverse()) {
    if (!r) continue;
    if (typeof r.undo === "function") { r.undo(); continue; }
    if (r.prev) match.board.ice[r.k] = r.prev;
    else if (match.board.ice) delete match.board.ice[r.k];
    if (r.flora) (match.board.flora ||= {})[r.k] = r.flora;
  }
  bumpVer();
}

// วางหนาม Lv (ช่องว่างจากสิ่งกีดขวาง) · วางบนน้ำแข็ง = Lv +1 (ธารน้ำแข็งใต้หนามหายไป) → { x, y, lv, from: 0 }
function placeSpike(x, y, owner, lv = 1) {
  const b = match.board;
  const k = K(x, y);
  const map = action.boardMap();
  let level = lv;
  if (Board.specialAt(map, x, y) === "ice" && Board.isIce(map, x, y)) level += 1; // น้ำแข็งเท่านั้น (พื้นเปียกไม่นับ)
  if (b.ice && b.ice[k]) delete b.ice[k];
  Flora.clear(k);
  b.spikes ||= {};
  level = Math.min(3, level);
  b.spikes[k] = { lv: level, armor: SPIKE_ARMOR[level], left: SPIKE_TURNS, owner: owner || null };
  bumpVer();
  return { x, y, lv: level, from: 0 };
}
function raiseSpike(k, by = 1) {
  const s = match.board.spikes && match.board.spikes[k];
  if (!s || s.wall) return null;
  const from = s.lv;
  s.lv = Math.min(3, s.lv + by);
  s.armor = SPIKE_ARMOR[s.lv];
  s.left = SPIKE_TURNS;
  bumpVer();
  return { ...parseKey(k), lv: s.lv, from };
}
// ลด 1 Lv (Lv1 = หาย) → { x, y, lv (0 = หาย), from }
function lowerSpike(k) {
  const s = match.board.spikes && match.board.spikes[k];
  if (!s) return null;
  const from = s.lv;
  s.lv -= 1;
  if (s.lv <= 0) delete match.board.spikes[k];
  else s.armor = SPIKE_ARMOR[s.lv];
  bumpVer();
  if (s.wall && s.lv <= 0) wallBroken([parseKey(k)], s.owner, "hit", s.look);
  return { ...parseKey(k), lv: Math.max(0, s.lv), from };
}
function removeSpike(k) {
  if (!match.board || !match.board.spikes || !match.board.spikes[k]) return null;
  const s = match.board.spikes[k];
  delete match.board.spikes[k];
  bumpVer();
  return s;
}
function restoreSpike(k, rec) {
  if (!match.board || !rec) return;
  (match.board.spikes ||= {})[k] = rec;
  bumpVer();
}
// ดาเมจใส่หนาม: เกราะแตก = ลด 1 Lv (เกราะเต็มของ Lv ใหม่) · ดาเมจที่เหลือลงต่อ → [{ x, y, lv, from }] ทุกครั้งที่ลด
function damageSpike(k, n) {
  const out = [];
  let left = Math.max(0, n | 0);
  while (left > 0) {
    const s = match.board.spikes && match.board.spikes[k];
    if (!s) break;
    s.armor -= 1; left -= 1;
    if (s.armor <= 0) out.push(lowerSpike(k));
  }
  if (left !== n) bumpVer();
  return out;
}

// ---------- เชื่องช้า ----------
//  ระยะเดิน −1 (ไม่ซ้อน · ได้ใหม่ = นับใหม่ตาม turns — เหลือ 3 แล้วโดนผล 1 เทิร์น = เหลือ 1 · ผู้ใช้สั่ง 2026-11-08 "ไม่สะสม แค่นับใหม่")
//  คนที่เดินไปแล้วในเทิร์นนี้ (รวมคนที่กำลังเดิน) ได้ +1 = ครบ turns ตาเดินถัดไป
//  ฮุค movCutImmune(p) → true = ไม่ติด (Ice Spike: ไม่โดนผลลดระยะเดิน)
function applySlow(t, turns = SLOW_TURNS) {
  if (!t || !t.alive || movCutImmune(t)) return false;
  const acted = action.hasActed(t.id) || match.actorId === t.id;
  const n = turns + (acted ? 1 : 0);
  if (!combat.applyDebuff(t, "slow", 1, n)) return false;
  if (t.statuses && t.statuses.slow) t.statuses.slow = n; // applyBuff เก็บค่ามากสุด — เชื่องช้านับใหม่ตามผลล่าสุด
  return true;
}
// ไม่โดนผลลดระยะเดิน (ไพ่แตก/เชื่องช้า/โทษระยะเดิน/สภาพอากาศ) — ฮุคตัวละคร movCutImmune(p) · action.movOf ใช้ตัวเดียวกัน
function movCutImmune(p) {
  const hook = hookOf(p);
  return !!(hook && hook.movCutImmune && hook.movCutImmune(p));
}
function slowed(p) { return ((p && p.statuses && p.statuses.slow) || 0) > 0; }
// ระยะเดินที่เชื่องช้าหัก (Holy Crusader ของ Master ซ้อนได้ Lv2 — statusAmt.slow · ปกติ 1)
function slowAmt(p) { return slowed(p) ? Math.max(1, (p.statusAmt && p.statusAmt.slow) || 1) : 0; }

// ---------- เหตุการณ์ให้ client ----------
let fxSeq = 0;
function begin(extra = {}) { return { events: [], depth: 0, strikes: [], ...extra }; }
function flush(ctx) {
  if (!ctx || !ctx.events.length) return;
  engine.boardFx("iceFx", { seq: ++fxSeq, events: ctx.events });
}
// เวลาโดยประมาณที่ client เล่นเหตุการณ์ชุดนี้ (วินาที) — ใช้พักเกมตอนไถลชนจบตา
function fxSeconds(ctx) {
  let ms = 0;
  for (const e of (ctx && ctx.events) || []) {
    if (e.kind === "walk") ms += Math.max(0, e.path.length - 1) * 120;
    else if (e.kind === "slide") ms += Math.max(0, e.path.length - 1) * 70 + 120;
    else if (e.kind === "knock") ms += 260;
    else if (e.kind === "hit") ms += e.max ? 700 : 450;
    else if (e.kind === "spike" || e.kind === "bump" || e.kind === "crash" || e.kind === "trample") ms += 350;
    else if (e.kind === "surge") ms += 1200;
    else if (e.kind === "burst") ms += 600;
    else if (e.kind === "shock") ms += 520;
  }
  return Math.max(1.2, Math.min(8, ms / 1000 + 0.8));
}

// ---------- ไถล / ผลัก ----------
function units() { return action.boardUnits(); }
// ตัวที่ยืนอยู่บนช่องน้ำแข็ง (x, y) แล้ว ไถลต่อไปทาง dir (เพิ่งเดิน/ถูกผลักเข้ามา) → ลงผลทั้งหมด + เหตุการณ์ใน ctx
function resolveEntry(p, dir, ctx) {
  if (!p || !p.alive || !p.pos || action.sizeOf(p) > 1 || ctx.depth > MAX_CHAIN) return;
  const map = action.boardMap();
  if (!Board.slickFor(map, p.pos.x, p.pos.y, { swim: action.swims(p) })) return; // Orca Frame (โซระ): ว่ายบนพื้นเปียก ไม่ไถล
  ctx.depth++;
  const hook = hookOf(p);
  // ฮุค slidePierce(engine, p) → true = ไถลทะลุศัตรูทุกตัวในแนวจนสุดทาง (Ice Spike ใน Eos ตั้งแต่ LV.2) — ตัวที่ผ่านโดนชน (ไม่กระเด็น)
  const pierce = !!(hook && hook.slidePierce && hook.slidePierce(engine, p));
  const s = pierce ? pierceLine(map, p, dir, action.boardBlocked(p.id))
    : Board.slideLine(map, p.pos.x, p.pos.y, dir.x, dir.y, units(), p.id, action.boardBlocked(p.id));
  p.pos = { x: s.x, y: s.y };
  const n = s.tiles.length;
  ctx.events.push({ kind: "slide", id: p.id, path: s.tiles.map((t) => ({ x: t.x, y: t.y })), n, ...(pierce ? { pierce: true } : {}) });
  if (hook && hook.onSlide) combat.withEffectSource(p, () => hook.onSlide(engine, p, n, ctx));
  // ฮุค broadcast onUnitSlid(engine, ผู้ไถล, ช่องที่ไถลผ่าน, ctx) — ของบนพื้นของตัวละครรับการไถลผ่าน (ลวดของเคียวอิจิโร่: ไถลชนของ Ice Spike = ฟันลวด)
  if (n > 0) combat.broadcastHook("onUnitSlid", engine, p, s.tiles.map((t) => ({ x: t.x, y: t.y })), ctx);
  for (const q of s.passed || []) {
    if (!p.alive || ctx.haltBy === p.id) return; // ถูกปัดป้องแล้วไถลสะท้อนกลับ (Ice Spike) = ขาไปหยุด
    const u = match.players[q.id];
    if (u && u.alive && u.pos) impact(p, { kind: "unit", id: u.id, x: u.pos.x, y: u.pos.y }, dir, q.n, ctx, { pass: true });
  }
  if (ctx.haltBy === p.id) return;
  impact(p, s.hit, dir, n, ctx);
}
// ทำนายศัตรูที่การไถลจาก p ไปทาง dir จะชน (ไม่แตะ state) → [id] — ระบบปัดป้อง (server/parry.js) ถามก่อนไถลจริง
//  สูตรเดียวกับ resolveEntry (ไถลทะลุ = ทุกตัวที่ผ่าน + ตัวขวางปลายทาง · ปกติ = ตัวขวางปลายทาง) · ไม่นับการชนต่อทอด (ตัวที่กระเด็นไปชนคนอื่น)
function predictSlideHits(p, dir) {
  if (!p || !p.alive || !p.pos || action.sizeOf(p) > 1) return [];
  const map = action.boardMap();
  if (!Board.slickFor(map, p.pos.x, p.pos.y, { swim: action.swims(p) })) return [];
  const hook = hookOf(p);
  const pierce = !!(hook && hook.slidePierce && hook.slidePierce(engine, p));
  const s = pierce ? pierceLine(map, p, dir, action.boardBlocked(p.id))
    : Board.slideLine(map, p.pos.x, p.pos.y, dir.x, dir.y, units(), p.id, action.boardBlocked(p.id));
  const ids = (s.passed || []).map((q) => q.id);
  if (s.hit && s.hit.kind === "unit" && !ids.includes(s.hit.id)) ids.push(s.hit.id);
  return ids.filter((id) => { const u = match.players[id]; return u && u.alive && !combat.sameTeam(p, u); });
}
// ไถลทะลุ (ฮุค slidePierce): ไปตามน้ำแข็งจนสุดแนว ผ่านช่องที่ศัตรูยืน (ไม่ผ่านเพื่อน/สิ่งกีดขวาง/blocked) → หยุดบนช่องว่างช่องสุดท้าย
//  ศัตรูที่ยืนบนช่องปลายแนว (หยุดทับไม่ได้) = ตัวที่ "ขวางปลายทาง" (ชน + กระเด็น) · ไม่มี = ช่องถัดจากปลายแนวแบบ slideLine
//  passed = [{ id, n }] ตามลำดับ · n = จำนวนช่องที่ไถลมาถึงก่อนเข้าช่องของตัวนั้น (นับรวมช่องแรก)
function pierceLine(map, p, dir, blocked) {
  const us = units();
  const occ = (x, y) => { const u = Board.unitAt(us, x, y); return u && u.id !== p.id ? match.players[u.id] || null : null; };
  const tiles = [{ x: p.pos.x, y: p.pos.y }];
  const passed = [];
  let cx = p.pos.x, cy = p.pos.y;
  for (let i = 0; i < map.cols + map.rows; i++) {
    const nx = cx + dir.x, ny = cy + dir.y, k = K(nx, ny);
    if (!Board.inBounds(map, nx, ny) || !Board.isIce(map, nx, ny) || map.terrain[k] || (blocked && blocked.has(k)) || Board.wallBlocks(map, cx, cy, ny)) break;
    const u = occ(nx, ny);
    if (u && (combat.sameTeam(p, u) || !u.alive)) break;
    if (u && !passed.some((q) => q.id === u.id)) passed.push({ id: u.id, n: tiles.length });
    cx = nx; cy = ny;
    tiles.push({ x: cx, y: cy });
  }
  // ช่องปลายมีศัตรูยืน → ถอยกลับถึงช่องว่าง · ตัวที่ยืนช่องถัดไปจากจุดหยุด = ตัวขวางปลายทาง (ไม่นับว่าผ่าน)
  let hit = null;
  while (tiles.length > 1 && occ(cx, cy)) {
    const u = occ(cx, cy);
    tiles.pop();
    ({ x: cx, y: cy } = tiles[tiles.length - 1]);
    const i = passed.findIndex((q) => q.id === u.id);
    if (i >= 0) passed.splice(i, 1);
    hit = { kind: "unit", id: u.id, x: cx + dir.x, y: cy + dir.y }; // วนจนช่องว่าง → ตัวสุดท้ายที่ถอยผ่าน = ตัวใกล้จุดหยุดที่สุด
  }
  if (!hit) {
    const nx = cx + dir.x, ny = cy + dir.y;
    if (Board.inBounds(map, nx, ny)) {
      const u = Board.unitAt(us, nx, ny);
      if (u && u.id !== p.id) hit = { kind: "unit", id: u.id, x: nx, y: ny };
      else if (map.terrain[K(nx, ny)]) hit = { kind: "obstacle", terrain: map.terrain[K(nx, ny)], x: nx, y: ny };
      else if (Board.wallBlocks(map, cx, cy, ny)) hit = { kind: "obstacle", terrain: "bulkhead", x: nx, y: ny };
    }
  }
  return { x: cx, y: cy, tiles, hit, passed };
}
function impact(p, hit, dir, n, ctx, { pass = false } = {}) {
  if (!hit || !p.alive) return;
  if (hit.kind === "unit") {
    const u = match.players[hit.id];
    if (!u || !u.alive || !u.pos) return;
    revealPushed(u); // ถูกชน = เผยตัว (เหตุการณ์ชนมีพิกัด)
    const hook = hookOf(p);
    const enemy = !combat.sameTeam(p, u);
    if (!enemy) { if (!pass) ctx.events.push({ kind: "bump", id: u.id, by: p.id, x: hit.x, y: hit.y, ally: true }); return; }
    // ฮุค slideStrikes(p) = ไถลชนแล้วลงดาเมจไหมตอนนี้ (เอมิลิโกะ: ถือไม้ถูพื้นอยู่) · ไม่มี = ทุกครั้ง (Ice Spike)
    //  slideStrike คืน { attack: false } = ไม่นับเป็นการโจมตี (ไม่จบตา) · { knock: false } = เป้าไม่กระเด็น
    if (hook && hook.slideStrike && (!hook.slideStrikes || hook.slideStrikes(engine, p))) {
      const before = (u.hp || 0) + (u.armor || 0);
      let res = null;
      combat.withEffectSource(p, () => { res = hook.slideStrike(engine, p, u, n, ctx) || null; });
      // { noHit: true } = แค่ไถลไปหยุดหน้าเป้า (Ice Spike มือว่าง — ผู้ใช้ 2026-12-03): ไม่ใช่การโจมตี ไม่มีดาเมจ ไม่กระเด็น
      if (res && res.noHit) { if (!pass) ctx.events.push({ kind: "bump", id: u.id, by: p.id, x: hit.x, y: hit.y }); return; }
      const dmg = Math.max(0, before - ((u.hp || 0) + (u.armor || 0)));
      if (u.alive && u.hp <= 0) combat.instantDeath(u);
      const kill = !u.alive;
      ctx.events.push({ kind: "hit", id: u.id, by: p.id, x: hit.x, y: hit.y, dmg, kill, max: n >= (hook.STRIKE_MAX || 4), style: (res && res.style) || null });
      ctx.strikes.push({ by: p.id, target: u.id, dmg, attack: !(res && res.attack === false) });
      // ฮุค afterSlideStrike (Ice Spike ใน Eos: Shock Wave รอบเป้า — เป้าไม่โดน) — เล่นหลังภาพชน ก่อนเป้ากระเด็น
      if (hook.afterSlideStrike) combat.withEffectSource(p, () => hook.afterSlideStrike(engine, p, u, n, { x: hit.x, y: hit.y }, ctx));
      if (kill) { u.pos = null; match.lastLog.push(`💀 ${u.name} เลือดจริงหมด ตกรอบ!`); return; }
      if (pass || (res && res.knock === false)) return; // ไถลทะลุผ่าน = ไม่กระเด็น
    } else {
      if (pass) return;
      ctx.events.push({ kind: "bump", id: u.id, by: p.id, x: hit.x, y: hit.y });
    }
    pushUnit(u, dir, ctx);
    return;
  }
  if (hit.kind === "obstacle" && isSpikeKind(hit.terrain)) spikeImpact(p, K(hit.x, hit.y), ctx);
}
// ผู้ไถลชนหนาม: เสียเท่า Lv + เชื่องช้า · เจ้าของชนเอง = ฮุค ownSpike แทน · หนามลด 1 Lv
function spikeImpact(p, k, ctx) {
  const s = match.board.spikes && match.board.spikes[k];
  if (!s) return;
  const { x, y } = parseKey(k);
  const lv = s.lv;
  const owner = match.players[s.owner];
  const hook = hookOf(p);
  const own = s.owner === p.id && !!(hook && hook.ownSpike);
  const ev = { kind: "spike", x, y, by: p.id, lvFrom: lv, lvTo: Math.max(0, lv - 1), dmg: 0, kill: false, own };
  if (own) {
    ev.energy = combat.withEffectSource(p, () => hook.ownSpike(engine, p, ctx)) || 0;
    match.lastLog.push(`🧊 ${p.name} ไถลชนหนามน้ำแข็งของตัวเอง — แต้มสกิล +${ev.energy}`);
  } else {
    const before = (p.hp || 0) + (p.armor || 0);
    // ตายจากหนาม = เจ้าของหนามเป็นผู้สังหาร (onKill) — ไม่ใช่ผู้ไถลเอง/ผู้ผลัก (ต้นตอที่ครอบอยู่ข้างนอก)
    const deal = () => {
      combat.dealMixed(p, lv, false);
      ev.dmg = Math.max(0, before - ((p.hp || 0) + (p.armor || 0)));
      if (p.alive && p.hp <= 0) combat.instantDeath(p);
    };
    if (owner) combat.withEffectSource(owner, deal); else deal();
    p.wasAttacked = true;
    ev.kill = !p.alive;
    match.lastLog.push(`🧊 ${p.name} ไถลชนหนามน้ำแข็ง Lv.${lv} -${ev.dmg} (ลดเกราะก่อน)`);
  }
  lowerSpike(k);
  ctx.events.push(ev);
  if (ev.kill) { p.pos = null; match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`); }
  else if (!own && applySlow(p, SPIKE_SLOW_TURNS)) ctx.events.push({ kind: "slow", id: p.id });
  spikeShock(owner, { x, y }, lv, p, ctx);
}
// หนามทำงาน (ไถล/ผลัก/พุ่งชน/เหยียบ) → ฮุคเจ้าของหนาม spikeShock(engine, owner, at, lv, hitter, ctx) (Ice Spike ใน Eos: Shock Wave รอบหนาม)
function spikeShock(owner, at, lv, hitter, ctx) {
  const hook = hookOf(owner);
  if (hook && hook.spikeShock) combat.withEffectSource(owner, () => hook.spikeShock(engine, owner, at, lv, hitter, ctx));
}
// ตัว u ถูกพาไปทาง (x, y) แต่ชนสิ่งกีดขวางที่ช่องนั้น — เป็นหนามน้ำแข็ง (ไม่ใช่กำแพง) = หนามทำงานแบบไถลชน (spikeImpact)
//  ผู้ใช้สั่ง 2026-11-08: ไถล / ถูกผลัก / พุ่งชน / เหยียบ เข้ากับหนาม = ทำงานเหมือนกัน · ตัวใหญ่ใช้กติกาเหยียบ (trampleSpikes) แทน
//  คืน true = หนามทำงาน (ctx ได้เหตุการณ์ "spike")
function bumpSpike(u, x, y, ctx) {
  if (!u || !u.alive || !u.pos || action.sizeOf(u) > 1 || !match.board || !match.board.spikes) return false;
  const k = K(x, y);
  const s = match.board.spikes[k];
  if (!s || s.wall) return false;
  spikeImpact(u, k, ctx);
  return true;
}
// ท่าพุ่งของตัวละครหยุดเพราะหนามน้ำแข็งขวางช่องถัดไป (dir = { x, y } ทิศพุ่ง) → หนามทำงาน + ส่ง iceFx เอง
//  ผู้เรียกตัดสินว่าพุ่งถูกขวางจริง (ไม่ใช่หยุดเพราะครบระยะ) · ต้นแบบ: Lightning Sonic/Four Card (คาซุมะ) · พุ่งของ Requiem (โจรุโน่)
function dashBump(u, dir) {
  if (!u || !u.alive || !u.pos || !dir) return false;
  const ctx = begin();
  const hit = bumpSpike(u, u.pos.x + Math.sign(dir.x || 0), u.pos.y + Math.sign(dir.y || 0), ctx);
  if (hit) flush(ctx);
  return hit;
}
// ---------- ทำลายของตัวเอง (Ice Spike ปุ่มทำลายบน HUD — ผู้ใช้สั่ง 2026-11-08 · characters/ice_spike.js charAction) ----------
//  ธารน้ำแข็งที่ช่องนี้เป็นของ owner (ไม่ใช่น้ำแข็งถาวรของแผนที่) · ไม่มีหนามทับ
function ownIceAt(x, y, owner) {
  const r = iceAt(x, y);
  return !!r && r.owner === owner && !spikeAt(x, y);
}
function ownSpikeAt(x, y, owner) {
  const s = spikeAt(x, y);
  return !!s && !s.wall && s.owner === owner;
}
// ช่องทั้งหมดที่ owner ทำลายได้ → [{ x, y }]
function ownIceTiles(owner) {
  return Object.keys((match.board && match.board.ice) || {}).map(parseKey).filter((t) => ownIceAt(t.x, t.y, owner));
}
function ownSpikeTiles(owner) {
  return Object.keys((match.board && match.board.spikes) || {}).map(parseKey).filter((t) => ownSpikeAt(t.x, t.y, owner));
}
// ทำลายธารน้ำแข็ง → true = หาย
function meltIce(x, y) {
  const b = match.board, k = K(x, y);
  if (!b || !b.ice || !b.ice[k]) return false;
  delete b.ice[k];
  bumpVer();
  return true;
}
// ทำลายหนาม (ทุก Lv หายทันที) → { x, y, lv } | null
function breakSpike(x, y) {
  const s = removeSpike(K(x, y));
  return s ? { x, y, lv: s.lv } : null;
}

// ตัวใหญ่ (2×2 ขึ้นไป) เดินเหยียบหนาม (ผู้ใช้ปรับสมดุล 2026-10-20): หนามแตกทันทีทุก Lv · เสียเท่า Lv − 1 (0/1/2 · เกราะก่อน · ฆ่าได้ ·
//  เจ้าของหนามเป็นต้นตอ) + เชื่องช้า 1 เทิร์น · เดินต่อได้ (ไม่หยุดที่หนาม — ผู้เรียกจัดการตาเดินเอง: action.trampleAlong)
//  keys = ช่องหนามตามลำดับที่เหยียบ → เหตุการณ์ "trample" ใน ctx · คืน true = ยังมีชีวิต
function trampleSpikes(p, keys, ctx) {
  for (const k of keys) {
    if (!p.alive) break;
    const s = removeSpike(k);
    if (!s) continue;
    const { x, y } = parseKey(k);
    const owner = match.players[s.owner];
    const ev = { kind: "trample", x, y, by: p.id, lv: s.lv, dmg: 0, kill: false };
    const dmg = s.lv - 1;
    if (dmg > 0) {
      const before = (p.hp || 0) + (p.armor || 0);
      const deal = () => {
        combat.dealMixed(p, dmg, false);
        ev.dmg = Math.max(0, before - ((p.hp || 0) + (p.armor || 0)));
        if (p.alive && p.hp <= 0) combat.instantDeath(p);
      };
      if (owner) combat.withEffectSource(owner, deal); else deal();
      p.wasAttacked = true;
    }
    ev.kill = !p.alive;
    match.lastLog.push(`🧊 ${p.name} เหยียบหนามน้ำแข็ง Lv.${s.lv} — แตก${ev.dmg ? ` -${ev.dmg} (ลดเกราะก่อน)` : ""}`);
    ctx.events.push(ev);
    if (ev.kill) { p.pos = null; match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`); spikeShock(owner, { x, y }, s.lv, p, ctx); break; }
    if (applySlow(p, SPIKE_SLOW_TURNS)) ctx.events.push({ kind: "slow", id: p.id });
    spikeShock(owner, { x, y }, s.lv, p, ctx);
  }
  return p.alive;
}
// ผลัก n ช่อง (ค่าปกติ 1) ตามทิศ dir ({x, y} — ทแยงได้) ทีละช่อง → ลงน้ำแข็ง = ไถลต่อ (ช่องที่เหลือไม่ผลักต่อ)
//  ช่องถัดไปไม่ว่าง = หยุดช่องก่อนหน้า (เด้ง) · ตัวใหญ่ = ไม่ขยับ · คืน true = ขยับได้อย่างน้อย 1 ช่อง
function pushUnit(u, dir, ctx, n = 1) {
  if (!u || !u.alive || !u.pos) return false;
  revealPushed(u);
  const from = { ...u.pos };
  if (action.sizeOf(u) > 1) { ctx.events.push({ kind: "knock", id: u.id, from, to: from, collide: true }); return false; }
  let cur = from, steps = 0, blocked = false;
  while (steps < n) {
    const to = { x: cur.x + dir.x, y: cur.y + dir.y };
    if (!action.tileFree(to.x, to.y, u.id)) { blocked = true; break; }
    cur = to; steps++;
    if (Board.isIce(action.boardMap(), cur.x, cur.y)) break;
  }
  if (steps) { u.pos = { ...cur }; ctx.events.push({ kind: "knock", id: u.id, from, to: { ...cur } }); }
  if (blocked) {
    ctx.events.push({ kind: "knock", id: u.id, from: { ...cur }, to: { x: cur.x + dir.x, y: cur.y + dir.y }, collide: true });
    // ถูกผลักไปชนหนามน้ำแข็ง = หนามทำงานแบบไถลชน (ผู้ใช้สั่ง 2026-11-08)
    if (bumpSpike(u, cur.x + dir.x, cur.y + dir.y, ctx) && !u.alive) return steps > 0;
  }
  if (!steps) return false;
  const mark = ctx.events.length;
  resolveEntry(u, dir, ctx);
  forcedMoved([{ id: u.id, tiles: [...lineTiles(from, cur), ...slidPath(ctx, mark, u.id)] }], ctx);
  return true;
}
// ช่องตามแนวตรง/ทแยงจาก a ถึง b (รวมทั้งสองปลาย)
function lineTiles(a, b) {
  const out = [{ x: a.x, y: a.y }];
  const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  let x = a.x, y = a.y;
  for (let i = 0; i < 32 && (x !== b.x || y !== b.y); i++) {
    if (x !== b.x) x += dx;
    if (y !== b.y) y += dy;
    out.push({ x, y });
  }
  return out;
}
// ช่องที่ u ไถลผ่านในเหตุการณ์ตั้งแต่ index mark
function slidPath(ctx, mark, id) {
  return ctx.events.slice(mark).filter((e) => e.kind === "slide" && e.id === id).flatMap((e) => e.path.map((t) => ({ x: t.x, y: t.y })));
}
// ถูกผลัก/ดึง/ไถลไปลงช่องใหม่ (ทุกแรงที่ผ่าน pushUnit / forcedSlides) → ฮุค broadcast onForcedMove(engine, u, tiles, ctx)
//  list = [{ id, tiles }] · tiles = ช่องที่ถูกพาผ่าน (ช่องเดิม → ช่องที่ลง + ทางไถล · ไม่รู้ทาง = แค่ช่องที่ลง · วาร์ป = [])
//  ctx = ชุดเหตุการณ์ iceFx ที่ยังไม่ส่ง (pushUnit — ฮุคต่อเหตุการณ์ท้ายชุดได้) · null = ส่งไปแล้ว (ฮุคส่งของตัวเอง)
//  ดิเอโก้: ถูกผลักเข้าตาข่าย = ตาข่ายทำงาน · เซลิน/Ice Spike: ทางที่ถูกพาผ่านเกิดพุ่มดอกไม้/ธารน้ำแข็ง
function forcedMoved(list, ctx = null) {
  for (const item of list) {
    const id = typeof item === "string" ? item : item.id;
    const tiles = typeof item === "string" ? [] : item.tiles || [];
    const u = match.players[id];
    if (u && u.alive && u.pos) combat.broadcastHook("onForcedMove", engine, u, tiles, ctx);
  }
}
// ถูกแรงอื่นย้ายตัว (ตั้ง pos ตรงๆ ไปแล้ว) แล้วลงน้ำแข็ง = ไถลต่อตามทิศที่ถูกย้าย + ชนตามกติกาไถลทุกอย่าง (ผู้ใช้ตัดสิน 2026-10-14 "ไถลต่อตามสเปก")
//  moves = [{ id, from?, to, dir }] ตามลำดับที่ให้ไถล · to = ช่องที่ลง (ไม่อยู่ช่องนั้นแล้ว — ถูกชนกระเด็นไปก่อน/ตาย = ข้าม)
//   dir = ทิศที่ถูกย้าย ({x, y} ใช้แค่เครื่องหมาย · ทแยงได้) · ตัวใหญ่ไม่ไถล (กฎเดิม)
//   from = ช่องก่อนถูกย้าย → เหตุการณ์ knock (from → to) นำหน้าการไถล ให้ client เลื่อนจากช่องเดิมก่อน
//    (ผู้เรียกที่ส่ง state ช่องที่ลงไปแล้ว + เล่นฉากผลักเอง เช่น Strium Ray = ไม่ต้องใส่)
//  source = ผู้ผลัก (ต้นตอดาเมจ/เครดิตฆ่า · null = ธรรมชาติ เช่นน้ำวน) → ส่ง iceFx แล้วคืน ctx | null = ไม่มีใครไถล
function forcedSlides(moves, source = null) {
  const ctx = begin();
  const moved = [];
  for (const m of moves || []) {
    const u = m && match.players[m.id];
    // ทางที่ถูกพาผ่าน (ฮุค onForcedMove): m.path = ช่องที่ผ่านจริง · m.from / m.via (ช่องเดิมที่ไม่ต้องเล่นภาพ knock ซ้ำ) → แนวตรงถึงช่องที่ลง
    //  ไม่รู้ช่องเดิม = แค่ช่องที่ลง · m.warp = วาร์ป ไม่มีทาง · ทางไถลต่อท้ายด้านล่าง
    const origin = m && (m.from || m.via);
    const trail = !m || m.warp ? [] : Array.isArray(m.path) && m.path.length ? m.path.map((t) => ({ x: t.x, y: t.y }))
      : origin ? lineTiles(origin, m.to) : m.to ? [{ x: m.to.x, y: m.to.y }] : [];
    const entry = u && m.to ? { id: u.id, tiles: trail, warp: !!m.warp } : null;
    if (entry) moved.push(entry);
    if (!u || !u.alive || !u.pos || !m.to || !m.dir || action.sizeOf(u) > 1) continue;
    if (u.pos.x !== m.to.x || u.pos.y !== m.to.y) continue;
    const dir = { x: Math.sign(m.dir.x), y: Math.sign(m.dir.y) };
    if ((!dir.x && !dir.y) || !Board.isIce(action.boardMap(), u.pos.x, u.pos.y)) continue;
    revealPushed(u);
    if (m.from && (m.from.x !== u.pos.x || m.from.y !== u.pos.y)) ctx.events.push({ kind: "knock", id: u.id, from: { x: m.from.x, y: m.from.y }, to: { ...u.pos } });
    const mark = ctx.events.length;
    if (source) combat.withEffectSource(source, () => resolveEntry(u, dir, ctx));
    else resolveEntry(u, dir, ctx);
    if (!entry.warp) entry.tiles.push(...slidPath(ctx, mark, u.id));
  }
  const settle = () => { if (source) combat.withEffectSource(source, () => forcedMoved(moved)); else forcedMoved(moved); };
  if (!ctx.events.length) { settle(); return null; }
  flush(ctx);
  settle();
  return ctx;
}
// ถูกผลัก/ดึง/ชน = นับเป็นการชน (ซุ่มโจมตีแบบ FE): ล่องหน (ฮุค onReveal "bump") · ซ่อนในพุ่มหญ้า = โผล่จนจบเทิร์น
//  ผู้ใช้ตัดสิน 2026-10-14 "ถูกดัน = เผยตัว" — เรียกก่อนส่งเหตุการณ์ที่มีพิกัดของคนนั้น (growFx / iceFx) ไม่งั้นพิกัดหลุดตอนยังซ่อน
function revealPushed(u) {
  if (!u || !u.alive || !Visibility.concealed(u)) return;
  if (Visibility.inBush(u)) Visibility.exposeBush(u);
  Visibility.onBump(null, u);
}

// ---------- ตีหนาม (ทุกคนตีได้) ----------
function spikeUnit(k) {
  const s = match.board.spikes[k];
  const pos = parseKey(k);
  return {
    id: `spike:${k}`, name: s.look === "lawRock" ? "หนามหิน" : s.wall ? "กำแพงน้ำแข็ง" : `หนามน้ำแข็ง Lv.${s.lv}`, pos, boardSize: 1, alive: true,
    hp: 0, armor: s.armor, statuses: {}, statusAmt: {}, characterId: null, teamId: null, img: null, customColor: "#9fe3ff",
  };
}
function canHitSpike(p, k) {
  if (!k || !p || !p.pos || !match.board.spikes || !match.board.spikes[k]) return false;
  const t = parseKey(k);
  if (action.lanes(p)) return !!Board.laneOf(action.boardMap(), p.pos.x, p.pos.y, action.sizeOf(p), action.rangeOf(p), { x: t.x, y: t.y, size: 1 });
  return Board.inRange(action.rangeOf(p), Board.dist(action.boxOf(p), { x: t.x, y: t.y }));
}
// พลังโจมตีที่ลงหนาม: ท่อเดียวกับตีปกติ (เหมือนผนึก)
function spikeDamage(attacker, k, { normal = true } = {}) {
  const c = attack.computeAttackBase(engine, attacker, spikeUnit(k));
  let base = c.base - (!normal && c.empowerAtk ? 1 : 0);
  if (invertActive(attacker)) base = Math.max(0, 1 - (base - 1));
  let dmg = base + statusAmtOf(attacker, "might");
  dmg = Math.max(0, dmg - (statusAmtOf(attacker, "weak") + poisonAtkPenalty(attacker)));
  return { dmg, empower: normal && c.empowerAtk };
}
// ตีปกติใส่หนาม (action.attackTarget) → ฉากตี → done (จบตา)
function attackSpike(p, k, done) {
  const unit = spikeUnit(k);
  const at = parseKey(k);
  p.didAttackRound = true;
  const { dmg, empower } = spikeDamage(p, k);
  if (empower) {
    delete p.statuses.empower;
    match.lastLog.push(`💪 ${p.name} เสริมพลัง — การโจมตีนี้ +1 (บัฟหมดลง)`);
  }
  const downs = damageSpike(k, dmg);
  const broke = !spikeAt(at.x, at.y);
  match.lastLog.push(`${p.name} โจมตี${unit.name} -${dmg}${broke ? " — แตก!" : downs.length ? ` — ลดเหลือ Lv.${downs[downs.length - 1].lv}` : ""}`);
  const card = {
    id: ++match.attackSeq, ...attack.strikeCard(p, unit, { dmg, dodge: false, kill: broke, skills: [] }),
    targetImg: null, targetColor: "#9fe3ff", spike: { ...at }, spikeDowns: downs, counter: null, push: null,
  };
  card.fxMs = ATTACKFX_TIME * 1000;
  match.lastAttack = card;
  match.gameState = "ATTACKING";
  timers.startPhaseTimer(ATTACKFX_TIME, done);
  view.broadcastState();
}
// สกิลโจมตีพื้นที่ (area.hostile) ที่คลุมหนาม — ดาเมจ = พลังโจมตีของผู้ใช้ (ไม่รวมเสริมพลัง) ต่อหนาม
function hitSpikesInArea(p, tiles) {
  if (!match.board || !match.board.spikes || !Array.isArray(tiles) || !tiles.length) return;
  const ctx = begin();
  for (const t of tiles) {
    const k = K(t.x, t.y);
    if (!match.board.spikes[k]) continue;
    const { dmg } = spikeDamage(p, k, { normal: false });
    for (const d of damageSpike(k, dmg)) ctx.events.push({ kind: "spikeDown", ...d });
    match.lastLog.push(`${p.name} โจมตีหนามน้ำแข็งด้วยสกิล -${dmg}`);
  }
  flush(ctx);
}

// ---------- จบเทิร์น: นับเวลาน้ำแข็ง/หนาม ----------
function onEndTurn() {
  const b = match.board;
  if (!b) return;
  let changed = false;
  // นับลงอย่างเดียวแผนที่ไม่เปลี่ยน — bumpVer (ล้างแคช action.boardMap) เฉพาะตอนมีของหาย
  for (const [k, r] of Object.entries(b.ice || {})) { if (r.perm) continue; r.left -= 1; if (r.left <= 0) { delete b.ice[k]; changed = true; } }
  const gone = [];
  for (const [k, s] of Object.entries(b.spikes || {})) {
    if (s.wall) { if (Number.isFinite(s.until) && (match.roundNumber || 0) >= s.until) { delete b.spikes[k]; changed = true; gone.push({ ...parseKey(k), owner: s.owner, look: s.look }); } continue; }
    s.left -= 1; if (s.left <= 0) { delete b.spikes[k]; changed = true; }
  }
  for (const g of gone) wallBroken([{ x: g.x, y: g.y }], g.owner, "expire", g.look);
  // พื้นไฟ/พื้นเปียกของนกหวีดที่มีเวลา (flameLeft/wetLeft) — ช่องถูกของอื่นทับไปแล้ว = ล้างตัวนับทิ้ง
  for (const [layer, cnt] of [["flame", "flameLeft"], ["wet", "wetLeft"]]) {
    for (const [k, n] of Object.entries(b[cnt] || {})) {
      if (!b[layer] || !b[layer][k]) { delete b[cnt][k]; continue; }
      if (n - 1 <= 0) { delete b[layer][k]; delete b[cnt][k]; changed = true; } else b[cnt][k] = n - 1;
    }
  }
  if (changed) bumpVer();
  Flora.tick(); // พุ่มดอกไม้ของเซลิน
  require("./element").tickFlowerFire(); // ไฟลามพุ่มเทิร์นละช่อง (เผาไหม้ 🌿🔥)
}

// ---------- กำแพงน้ำแข็ง (เซลิน — คฑาแห่งการกีดกัน) ----------
//  วางที่ช่องว่างจากสิ่งกีดขวาง/ร้านค้า (ผู้เรียกผลักคนออกก่อน) · ทับธารน้ำแข็ง/พื้นเปียก/พุ่มดอกไม้ = ของเดิมหาย
//  look = หน้าตาที่ client วาดแทนกำแพงน้ำแข็ง (ลอว์ Takt: "lawRock" หนามหิน) — กติกาเดียวกันทุกอย่าง
// until = เส้นตายสำรอง (จบเทิร์นนั้นหายเอง — เซลิน: เทิร์นถัดไป · กันกำแพงค้างเมื่อเจ้าของไม่ได้เป็นเซลินแล้ว เช่น Echo คืนร่าง)
function placeWall(x, y, owner, look, until) {
  if (!match.board || !openTile(x, y)) return false;
  const b = match.board, k = K(x, y);
  if (b.ice) delete b.ice[k];
  if (b.wet) delete b.wet[k];
  Flora.clear(k);
  (b.spikes ||= {})[k] = { lv: 1, armor: 1, left: 1, owner: owner || null, wall: true, ...(look ? { look } : {}), ...(Number.isFinite(until) ? { until } : {}) };
  bumpVer();
  return true;
}
// ถอนกำแพง (ครบเวลา) → true = มีกำแพงหาย
function removeWall(k) {
  const s = match.board && match.board.spikes && match.board.spikes[k];
  if (!s || !s.wall) return false;
  delete match.board.spikes[k];
  bumpVer();
  return true;
}
function wallsOf(ownerId) {
  return Object.entries((match.board && match.board.spikes) || {}).filter(([, s]) => s.wall && (!ownerId || s.owner === ownerId)).map(([k]) => k);
}
// กำแพงแตก/หาย → เอฟเฟกต์ของเซลิน (client/src/board/celineFx.js)
function wallBroken(tiles, owner, why, look) {
  const o = owner && match.players[owner];
  if (look === "lawRock") { engine.boardFx("lawFx", { kind: "rockDown", id: owner || null, color: o ? engine.colorOf(o) : null, tiles, why }); engine.sfx("law_rock_down"); return; }
  engine.boardFx("celineFx", { kind: "wallBreak", id: owner || null, color: o ? engine.colorOf(o) : null, tiles, why });
  engine.sfx("celine_wall_break");
}

// ---------- ระเบิดรอบตัว (ติดตัว 3 ของ Ice Spike) ----------
//  ดาเมจที่ได้รับสะสมครบ 3 (ทุกแบบ รวมเกราะ · เกินทบรอบหน้า) → ศัตรู 8 ช่องรอบตัวถูกผลักออก 2 ช่อง + เชื่องช้า 1 เทิร์น
//  ไม่ระเบิดกลางท่อดาเมจ (ตำแหน่งคนกำลังถูกใช้อยู่ในฉากตี) — จดไว้แล้วระเบิดเมื่อจบท่อนั้น:
//   ระหว่างฉากตี (ATTACKING) = ตอนจบตา (action.finishActor) · อื่นๆ = หลังงานปัจจุบันจบ (setImmediate)
const BURST_AT = 3;
let flushQueued = false;
// ฮุคตัวละครเรียกเมื่อเสียพลังชีวิต/เกราะ 1 หน่วย (combat.loseHp/loseArmor → onDamageTaken)
function noteHurt(p, n = 1) {
  p.iceHurt = (p.iceHurt || 0) + n;
  if (p.iceHurt < BURST_AT || flushQueued) return;
  flushQueued = true;
  setImmediate(() => {
    flushQueued = false;
    if (match.gameState === "ATTACKING") return; // จบฉากแล้ว finishActor เรียก flushBursts เอง
    if (flushBursts()) view.broadcastState();
  });
}
// ระเบิดของทุก Ice Spike ที่สะสมครบ → true = มีอะไรเกิด
function flushBursts() {
  let any = false;
  for (const p of Object.values(match.players)) {
    if ((p.iceHurt || 0) < BURST_AT) continue;
    if (!p.alive || !p.pos) { p.iceHurt = 0; continue; }
    if (PassiveSeal.sealed(p)) continue; // ลบสกิลติดตัว (Ice Spike ติดตัว 3): ไม่ระเบิด · ค่าสะสมค้างไว้
    p.iceHurt -= BURST_AT;
    burstNow(p);
    any = true;
  }
  return any;
}
function burstNow(p) {
  // ฮุค burstSpec(engine, p) → { range, dmg } = ระเบิดแบบ Shock Wave (Ice Spike ใน Eos: ดาเมจ + ระยะแมนฮัตตันตาม LV · ผลัก 2 + เชื่องช้า 1)
  const hook = hookOf(p);
  const spec = hook && hook.burstSpec ? hook.burstSpec(engine, p) : null;
  if (spec) {
    const ctx = begin();
    ctx.events.push({ kind: "burst", id: p.id, x: p.pos.x, y: p.pos.y });
    const ev = shockWave(p, p.pos, { range: spec.range, square: !!spec.square, dmg: spec.dmg, push: BURST_PUSH, slow: BURST_SLOW_TURNS, label: spec.label }, ctx);
    match.lastLog.push(`❄️ ${p.name} สะสมความเสียหายครบ ${BURST_AT} — Shock Wave ระยะ ${spec.range} โดน ${ev.hits.length} ตัว`);
    flush(ctx);
    return;
  }
  const ctx = begin();
  ctx.events.push({ kind: "burst", id: p.id, x: p.pos.x, y: p.pos.y });
  const near = Object.values(match.players).filter((o) => o.alive && o.pos && o.id !== p.id && !combat.sameTeam(p, o) && (o.dim || null) === (p.dim || null) // ชั้นมิติ (server/dimension.js): คนละชั้นไม่โดน
    && Board.dist(action.boxOf(o), { x: p.pos.x - 1, y: p.pos.y - 1, size: 3 }) === 0);
  combat.withEffectSource(p, () => {
    for (const o of near) {
      const c = { x: o.pos.x + (action.sizeOf(o) - 1) / 2, y: o.pos.y + (action.sizeOf(o) - 1) / 2 };
      pushUnit(o, { x: Math.sign(c.x - p.pos.x), y: Math.sign(c.y - p.pos.y) }, ctx, BURST_PUSH);
      if (o.alive && applySlow(o, BURST_SLOW_TURNS)) ctx.events.push({ kind: "slow", id: o.id });
    }
  });
  match.lastLog.push(`❄️ ${p.name} สะสมความเสียหายครบ ${BURST_AT} — ระเบิดน้ำแข็งผลักศัตรูรอบตัว ${near.length} คน`);
  flush(ctx);
}

// ---------- Shock Wave (Ice Spike ในสนาม Eos — GRID_PLAN §7.9 "บัฟเฉพาะ Eos") ----------
//  คลื่นจากช่อง center ({ x, y, size? }) โดนศัตรูของ src ทุกตัวที่ระยะแมนฮัตตัน ≤ range (square = สี่เหลี่ยมจัตุรัส/เชบีเชฟ · ตัวใหญ่ = วัดจากขอบตัว) · ชั้นมิติเดียวกัน
//  o = { range, square, dmg, exclude: [id], push: n ช่อง (ทิศออกจาก center), slow: เทิร์น, label }
//  ดาเมจเกราะก่อน · ฆ่าได้ · หลบได้ (ทอยหลบสกิล — แม่นยำเจาะ) · หลบพ้น = ไม่โดนทั้งดาเมจ/ผลัก/เชื่องช้า
//  → เหตุการณ์ { kind: "shock", x, y, size, r, by, hits: [{ id, dmg, kill, dodge }] } (ตามด้วย knock/slide/slow ของคนที่ถูกผลัก)
// ระยะแบบสี่เหลี่ยมจัตุรัสระหว่างกล่อง (ช่องว่างแกน x/y ที่มากกว่า · ติดกัน/ทแยง = 1)
function sqDist(a, b) {
  const as = a.size || 1, bs = b.size || 1;
  const dx = Math.max(0, a.x - (b.x + bs - 1), b.x - (a.x + as - 1));
  const dy = Math.max(0, a.y - (b.y + bs - 1), b.y - (a.y + as - 1));
  return Math.max(dx, dy);
}
function shockWave(src, center, o, ctx) {
  const box = { x: center.x, y: center.y, size: center.size || 1 };
  const ev = { kind: "shock", x: box.x, y: box.y, size: box.size, r: o.range, ...(o.square ? { square: true } : {}), by: src.id, hits: [] };
  const far = (u) => (o.square ? sqDist(action.boxOf(u), box) : Board.dist(action.boxOf(u), box));
  ctx.events.push(ev);
  const skip = new Set([src.id, ...(o.exclude || [])]);
  const near = Object.values(match.players).filter((u) => u.alive && u.pos && !skip.has(u.id) && !combat.sameTeam(src, u)
    && (u.dim || null) === (src.dim || null) && far(u) <= o.range)
    .sort((a, b) => far(b) - far(a)); // ไกลก่อน — ผลักออกไม่ชนกันเอง
  const label = o.label || "Shock Wave";
  const mid = { x: box.x + (box.size - 1) / 2, y: box.y + (box.size - 1) / 2 };
  combat.withEffectSource(src, () => {
    for (const u of near) {
      if (!u.alive || !u.pos) continue;
      if (attack.skillDodge(src, u, ` ${label}`)) { ev.hits.push({ id: u.id, dmg: 0, dodge: true }); continue; }
      const before = (u.hp || 0) + (u.armor || 0);
      if (o.dmg > 0) {
        combat.dealMixed(u, o.dmg, false);
        if (u.alive && u.hp <= 0) combat.instantDeath(u);
      }
      u.wasAttacked = true;
      const hit = { id: u.id, dmg: Math.max(0, before - ((u.hp || 0) + (u.armor || 0))), kill: !u.alive };
      ev.hits.push(hit);
      match.lastLog.push(`❄️ ${src.name} ${label} — ${u.name} -${hit.dmg} (ลดเกราะก่อน)`);
      if (hit.kill) { u.pos = null; match.lastLog.push(`💀 ${u.name} เลือดจริงหมด ตกรอบ!`); continue; }
      if (o.push > 0) {
        const c = { x: u.pos.x + (action.sizeOf(u) - 1) / 2, y: u.pos.y + (action.sizeOf(u) - 1) / 2 };
        const d = { x: Math.sign(c.x - mid.x), y: Math.sign(c.y - mid.y) };
        if (d.x || d.y) pushUnit(u, d, ctx, o.push);
      }
      if (o.slow > 0 && u.alive && applySlow(u, o.slow)) ctx.events.push({ kind: "slow", id: u.id });
    }
  });
  return ev;
}
