// ============================================================
//  พุ่มดอกไม้ของเซลิน — ชั้นบนแผนที่ที่สร้างระหว่างเกม (GRID_PLAN §7.15 · ผู้ใช้ตัดสิน 2026-10-21)
//   match.board.flora = { "x,y": { owner, left, made } }  → special "bloom" (Board.TERRAIN_INFO: หลบหลีก +20% · ซ่อนตัว · ดอกไม้)
//   left = เทิร์นที่เหลือ (ลดตอนจบเทิร์น — Ice.onEndTurn เรียก tick · 0 = หาย) · made = เกิดจากคฑาแห่งการรังสรรค์ (5) · ไม่ใช่ = รอยเท้า (3)
//  วางทับ: ของที่วางทีหลังแทนของเดิม — พุ่มลบธารน้ำแข็ง/พื้นเปียกที่ช่องนั้น · น้ำแข็ง/พื้นเปียก/หนาม/กำแพงที่วางทีหลังลบพุ่ม (server/ice.js)
//   ช่องพิเศษของแผนที่ (ลาวา/หนามพิษ ฯลฯ) ถูกพุ่มบังไว้จนพุ่มหาย (Ice.overlayOf — พุ่มทับเป็นชั้นสุดท้ายของ special)
//  เปลี่ยนภูมิภาค = หายหมด (placeOnBoard ตั้ง match.board ใหม่) · เลขรุ่นแผนที่ใช้ match.board.iceVer ร่วมกับชั้นน้ำแข็ง
// ============================================================
Object.assign(module.exports, { at, has, canBloom, lay, undo, clear, tick, overlay, publicInfo, hostileUnder, plantUnder, mapBushAt, wildAt, igniteWild });
//  พุ่มบนแผนที่ทุกแบบ (TERRAIN_INFO bush — พุ่มดอกไม้สูง/ป่าทึบ/ฯลฯ · ผู้ใช้ 2026-12-09): ทุกคนที่ยืนมีคราบพืช 🌿 · ไฟ (เผาไหม้) ลามได้
//   match.board.wildFire = { "x,y": { left, fireBy } } พุ่มแผนที่ที่ไหม้อยู่ · ไหม้ครบ WILD_BURN_TURNS = match.board.burnt["x,y"] (พุ่มหาย เหลือพื้นธรรมดา)
//   น้ำแข็ง/พื้นเปียก/ของอื่นทับช่องที่ไหม้ = ไฟดับ พุ่มไม่หาย (Ice.overlay บังพุ่มไว้) · เปลี่ยนภูมิภาค = ล้าง (match.board ใหม่)

const lazyRequire = require("./lazyRequire")(require);
const Board = require("./board");
const match = require("./match");

const K = Board.key;
const parseKey = (k) => { const [x, y] = k.split(",").map(Number); return { x, y }; };
const bumpVer = () => { match.board.iceVer = (match.board.iceVer || 0) + 1; };

function at(x, y) { return (match.board && match.board.flora && match.board.flora[K(x, y)]) || null; }
// p ยืนบนพุ่มของศัตรู (เจ้าของพุ่มไม่ใช่ตัวเอง/ทีมเดียวกัน) → true — ผู้ใช้ 2026-12-08:
//  ศัตรูบนพุ่มของเซลิน = มีคราบพืชตลอดที่ยืนอยู่ (server/element.js floraAura) · ไม่ได้ซ่อนตัว/หลบหลีกจากพุ่ม (visibility.inBush · attack cover)
function hostileUnder(p) {
  if (!p || !p.alive || !p.pos || !match.board || !match.board.flora) return false;
  const size = (p.boardSize | 0) > 1 ? p.boardSize | 0 : 1;
  const sameTeam = lazyRequire("./combat").sameTeam;
  return Board.footprint(p.pos.x, p.pos.y, size).some((c) => {
    const f = at(c.x, c.y);
    if (!f || !f.owner || f.owner === p.id) return false;
    const o = match.players[f.owner];
    return !o || !sameTeam(o, p);
  });
}
// คราบพืชจากพุ่มที่ยืน: พุ่มของเซลิน = เฉพาะศัตรูของเจ้าของ (hostileUnder) · พุ่มบนแผนที่ = ทุกคน
function plantUnder(p) {
  if (!p || !p.alive || !p.pos || !match.board) return false;
  if (hostileUnder(p)) return true;
  const size = (p.boardSize | 0) > 1 ? p.boardSize | 0 : 1;
  return Board.footprint(p.pos.x, p.pos.y, size).some((c) => mapBushAt(c.x, c.y));
}
// ช่องนี้เป็นพุ่มของแผนที่ที่ยังไม่ไหม้หมด (ไม่นับพุ่มของเซลิน · ช่องที่ถูกน้ำแข็ง/พื้นเปียกทับ = ไม่ใช่พุ่มแล้ว)
function mapBushAt(x, y) {
  const b = match.board;
  if (!b || at(x, y)) return false;
  if (b.burnt && b.burnt[K(x, y)]) return false;
  const info = Board.TERRAIN_INFO[Board.specialAt(lazyRequire("./phases/action").boardMap(), x, y)];
  return !!(info && info.bush && !info.noPlant);
}
function wildAt(x, y) { return (match.board && match.board.wildFire && match.board.wildFire[K(x, y)]) || null; }
const WILD_BURN_TURNS = 2;
// จุดไฟพุ่มแผนที่ช่องนี้ → true = ติดใหม่
function igniteWild(x, y, by) {
  const b = match.board;
  if (!b || wildAt(x, y) || !mapBushAt(x, y)) return false;
  (b.wildFire ||= {})[K(x, y)] = { left: WILD_BURN_TURNS, fireBy: by || null };
  return true;
}
function has(b) { return !!(b && ((b.flora && Object.keys(b.flora).length) || (b.burnt && Object.keys(b.burnt).length))); }
// ปลูกพุ่มที่ช่องนี้ได้ไหม: ในกระดาน · ไม่ใช่สิ่งกีดขวาง (รวมหนาม/กำแพง) · ไม่ใช่ร้านค้า (มีคนยืนได้)
function canBloom(map, x, y) {
  if (!match.board || !Board.inBounds(map, x, y) || map.terrain[K(x, y)]) return false;
  return !lazyRequire("./shop").shopAt(x, y);
}
// ปลูกพุ่ม → บันทึกที่ปลูกจริง [{ k, x, y, prev: { flora, ice, wet } }] (ไว้ย้อน)
//  keep = ช่องที่มีพุ่มอยู่แล้วไม่แตะ (รอยเท้า: เหยียบพุ่มเดิมไม่รีเซ็ตเวลา) · ไม่ keep = ปลูกทับนับเวลาใหม่ (คฑาแห่งการรังสรรค์)
function lay(map, tiles, owner, turns, { made = false, keep = false } = {}) {
  const b = match.board;
  if (!b || !Array.isArray(tiles)) return [];
  const out = [];
  const seen = new Set();
  for (const t of tiles) {
    if (!t) continue;
    const k = K(t.x, t.y);
    if (seen.has(k) || !canBloom(map, t.x, t.y)) continue;
    seen.add(k);
    b.flora ||= {};
    if (keep && b.flora[k]) continue;
    const prev = {
      flora: b.flora[k] ? { ...b.flora[k] } : null,
      ice: b.ice && b.ice[k] ? { ...b.ice[k] } : null,
      wet: !!(b.wet && b.wet[k]),
    };
    if (b.ice) delete b.ice[k];
    if (b.wet) delete b.wet[k];
    b.flora[k] = { owner: owner || null, left: turns, made: !!made };
    out.push({ k, x: t.x, y: t.y, prev });
  }
  if (out.length) bumpVer();
  return out;
}
// ย้อนการปลูก (กดย้อนการเดิน) — ลำดับย้อนหลัง
function undo(recs) {
  const b = match.board;
  if (!b || !Array.isArray(recs) || !recs.length) return;
  for (const r of [...recs].reverse()) {
    if (!r || !r.k) continue;
    if (r.prev && r.prev.flora) (b.flora ||= {})[r.k] = r.prev.flora;
    else if (b.flora) delete b.flora[r.k];
    if (r.prev && r.prev.ice) (b.ice ||= {})[r.k] = r.prev.ice;
    if (r.prev && r.prev.wet) (b.wet ||= {})[r.k] = true;
  }
  bumpVer();
}
// ถอนพุ่มช่องนี้ (ของอื่นวางทับ) → true = มีพุ่มหายไป
function clear(k) {
  const b = match.board;
  if (!b || !b.flora || !b.flora[k]) return false;
  delete b.flora[k];
  bumpVer();
  return true;
}
// จบเทิร์น: นับเวลาลง → ช่องที่หาย [{ x, y }]
function tick() {
  const b = match.board;
  if (!b) return [];
  const gone = [];
  for (const [k, f] of Object.entries(b.flora || {})) {
    f.left -= f.fire ? 2 : 1; // ติดไฟ (เผาไหม้) = หมดเร็ว 2/เทิร์น (ผู้ใช้ 2026-12-08)
    if (f.left <= 0) { delete b.flora[k]; gone.push(parseKey(k)); }
  }
  // พุ่มแผนที่ที่ไหม้: ครบเวลา = หาย · ช่องที่ไม่ใช่พุ่มแล้ว (ของอื่นทับ) = ไฟดับ
  let burnt = false;
  for (const [k, w] of Object.entries(b.wildFire || {})) {
    const c = parseKey(k);
    if (!mapBushAt(c.x, c.y)) { delete b.wildFire[k]; continue; }
    w.left -= 1;
    if (w.left <= 0) { delete b.wildFire[k]; (b.burnt ||= {})[k] = true; burnt = true; }
  }
  if (gone.length || burnt) bumpVer();
  return gone;
}
// รวมเข้าแผนที่ (Ice.overlayOf เรียกเป็นชั้นสุดท้าย) — ช่องที่เป็นสิ่งกีดขวางอยู่ไม่ทับ
function overlay(b, terrain, special) {
  for (const k of Object.keys(b.burnt || {})) { const info = Board.TERRAIN_INFO[special[k]]; if (info && info.bush && special[k] !== "bloom") delete special[k]; } // พุ่มแผนที่ไหม้หมด
  for (const k of Object.keys(b.flora || {})) if (!terrain[k]) special[k] = "bloom";
}
function publicInfo() {
  const b = match.board || {};
  return [
    ...Object.entries(b.flora || {}).map(([k, f]) => ({ ...parseKey(k), left: f.left, made: !!f.made, owner: f.owner, fire: !!f.fire })),
    ...Object.entries(b.wildFire || {}).map(([k, w]) => ({ ...parseKey(k), left: w.left, fire: true, wild: true })), // พุ่มแผนที่ที่ไหม้ (client วาดแค่ไฟ)
  ];
}
