// ============================================================
//  ปืนใหญ่บนเรือกลางด่าน Origin IV "คลื่นวงวนน้ำ" (ผู้ใช้สั่ง 2026-12-03 "ให้เรือตรงกลางยิงปืนใหญ่ได้ คล้ายๆ ใน Fodlan")
//   ผู้ใช้เลือก: ผู้เล่นยิงเอง · ตัวเลขเดียวกับปืนใหญ่ซากเรือรบ Nautilus (server/fodlan/ntWreck.js)
//   เรือ = กลุ่มช่อง "wreck" ของผัง (2×2 กลางกระดาน · ช่องกีดขวางเท่าเดิม — client วาดเป็นเรือลำเดียว boardProps drawBigShip)
//   ยืนติดเรือ → ปุ่ม HUD "ยิงปืนใหญ่" ใช้แทนการตี → เลือกช่องในแนวยิง: แนวตรงออกจากกราบเรือ (ช่องเรือแต่ละช่อง × ทิศที่ไม่ใช่เรือ) ไกล CANNON_RANGE
//   ทุกคนในแนว (ยกเว้นคนยิง) ดาเมจ CANNON_DMG ลงเกราะก่อน + กระเด็น CANNON_PUSH ตามทิศ · หลบได้ (หลบหลีก/ช่องกำบัง — แบบ ntKit.dodges)
//   ปืนแต่ละกราบ (ทิศ) บรรจุใหม่ CANNON_CD เทิร์น · ภาพ/เสียง = socket "shipFx" { kind: "shipCannon" } (client board/shipFx.js)
// ============================================================
const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");
const Board = require("./board");
const combat = require("./combat");
const Status = require("../characters/_universal_status");
const { engine } = require("./engine");

const CANNON_DMG = 3, CANNON_RANGE = 7, CANNON_PUSH = 1, CANNON_CD = 2, CANNON_SECS = 2.2;
const SHIP_AREA = 4;
const KEY = "shipCannon";
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const K = (x, y) => `${x},${y}`;
const lazyAction = () => lazyRequire("./phases/action");

function map() { return lazyAction().boardMap(); }
function active() {
  return match.world === "earth" && !!match.board && match.board.area === SHIP_AREA && shipTiles().length > 0;
}
function shipTiles() {
  const m = match.board && lazyAction().boardMap();
  if (!m || !m.terrain) return [];
  return Object.entries(m.terrain).filter(([, k]) => k === "wreck").map(([k]) => { const [x, y] = k.split(",").map(Number); return { x, y }; });
}
const st = () => (match.originShip ||= { cd: {} });
const round = () => match.roundNumber || 0;
const dirKey = (d) => `${d.x},${d.y}`;
const ready = (d) => !(st().cd[dirKey(d)] > round());

function units() { return combat.alivePlayers().filter((p) => p.pos && !(p.summon && p.summon.whaleProxy)); }
function unitOn(x, y) { return Board.unitAt(lazyAction().boardUnits(), x, y); }
function adjacentShip(p) {
  if (!p || !p.pos) return false;
  const box = lazyAction().boxOf(p);
  return shipTiles().some((t) => Board.dist(box, t) === 1);
}
// แนวยิงทั้งหมดที่บรรจุพร้อม: [{ dir, from, tiles, end }]
function lines() {
  const m = map(), ship = new Set(shipTiles().map((t) => K(t.x, t.y))), out = [];
  for (const t of shipTiles()) for (const [dx, dy] of DIRS) {
    if (ship.has(K(t.x + dx, t.y + dy))) continue;
    const dir = { x: dx, y: dy };
    if (!ready(dir)) continue;
    const tiles = [];
    for (let i = 1; i <= CANNON_RANGE; i++) {
      const x = t.x + dx * i, y = t.y + dy * i;
      if (!Board.inBounds(m, x, y) || Board.isObstacle(m, x, y)) break;
      tiles.push({ x, y });
    }
    if (tiles.length) out.push({ dir, from: { x: t.x, y: t.y }, tiles, end: tiles[tiles.length - 1] });
  }
  return out;
}
function canStrike(p) { const a = match.action; return lazyAction().canAct(p) && !!a && !a.noStrike && !p.didAttackRound; }

// ทอยหลบ: หลบหลีก (สถานะ) แล้วช่องกำบัง — แบบเดียวกับลูกเล่นของ Fodlan (ntKit.dodges)
function dodges(p) {
  if (!p || !p.statuses) return false;
  if ((p.statuses.evade || 0) > 0) { const pct = Status.statusAmtOf ? Status.statusAmtOf(p, "evade") || 100 : 100; if (Math.random() * 100 < pct) return true; }
  const cover = Board.terrainEvade && p.pos ? Board.terrainEvade(map(), p.pos.x, p.pos.y) : null;
  return !!(cover && cover.pct > 0 && Math.random() * 100 < cover.pct);
}
function damage(p, n, by) {
  const before = p.hp + (p.armor || 0);
  combat.withEffectSource(by, () => combat.dealMixed(p, n));
  const dealt = Math.max(0, before - (p.hp + (p.armor || 0)));
  if (p.alive && p.hp <= 0) { combat.instantDeath(p); if (!p.alive) match.lastLog.push(`💀 ${p.name} เลือดจริงหมด ตกรอบ!`); }
  if (!p.alive) p.pos = null;
  return dealt;
}
function shove(p, d, n) {
  const m = map();
  for (let i = 0; i < n; i++) {
    const x = p.pos.x + d.x, y = p.pos.y + d.y;
    if (!Board.inBounds(m, x, y) || Board.isObstacle(m, x, y, lazyAction().boardBlocked(p.id)) || unitOn(x, y)) break;
    p.pos = { x, y };
  }
}

// ---------- ปุ่ม HUD (view.js actions) ----------
function hudAction(p) {
  if (!active() || !p || !p.alive || !p.pos || !adjacentShip(p)) return null;
  const tiles = lines().flatMap((l) => l.tiles);
  return { key: KEY, icon: "💣", name: "ยิงปืนใหญ่", disabled: !canStrike(p) || !tiles.length, tiles: tiles.map((t) => ({ x: t.x, y: t.y })) };
}
// socket charAction { key: "shipCannon", tile } → ยิงแนวที่มีช่องนั้น
function fire(id, tile) {
  const p = match.players[id];
  if (!active() || !p || !p.alive || !p.pos || !adjacentShip(p) || !canStrike(p) || !tile) return false;
  const l = lines().find((ln) => ln.tiles.some((t) => t.x === tile.x && t.y === tile.y));
  if (!l) return false;
  st().cd[dirKey(l.dir)] = round() + CANNON_CD;
  const onLine = new Set(l.tiles.map((t) => K(t.x, t.y)));
  // ไกลสุดก่อน (กระเด็นแล้วไม่ทับคนข้างหลัง)
  const victims = units().filter((u) => u.id !== p.id && onLine.has(K(u.pos.x, u.pos.y)))
    .sort((a, b) => (Math.abs(b.pos.x - l.from.x) + Math.abs(b.pos.y - l.from.y)) - (Math.abs(a.pos.x - l.from.x) + Math.abs(a.pos.y - l.from.y)));
  const hits = [], dodged = [];
  for (const u of victims) {
    if (dodges(u)) { dodged.push(u.id); match.lastLog.push(`💨 ${u.name} หลบลูกปืนใหญ่ได้`); continue; }
    const n = damage(u, CANNON_DMG, p);
    hits.push(u.id);
    match.lastLog.push(`💣 ลูกปืนใหญ่ → ${u.name} -${n}`);
    if (u.alive && u.pos) shove(u, l.dir, CANNON_PUSH);
  }
  match.lastLog.push(`💣 ${p.name} จุดปืนใหญ่บนเรือ`);
  engine.boardFx("shipFx", { kind: "shipCannon", from: { ...l.from }, dir: { ...l.dir }, to: { ...l.end }, hits, dodged });
  useStrike(p);
  return true;
}
// ใช้การตีของตานี้ (แบบ Fodlan ctx.useStrike): ล็อกตา → ให้ฉากเล่น → จบตา
function useStrike(p) {
  const action = lazyAction(), timers = lazyRequire("./timers"), view = lazyRequire("./view");
  timers.clearPhaseTimer();
  match.action.locked = true;
  p.didAttackRound = true;
  match.gameState = "ATTACKING";
  timers.startPhaseTimer(CANNON_SECS, () => {
    if (lazyRequire("./phases/endTurn").gameOver()) return;
    action.finishActor();
  });
  view.broadcastState();
}
function reset() { match.originShip = null; }
// ข้อมูลสาธารณะ (client วาดควันปืนที่กำลังบรรจุ): { cd: { "dx,dy": เทิร์นที่พร้อม } }
function publicInfo() { return active() && match.originShip ? { cd: { ...match.originShip.cd }, round: round() } : null; }

module.exports = { KEY, CANNON_DMG, CANNON_RANGE, CANNON_PUSH, CANNON_CD, active, shipTiles, lines, hudAction, fire, reset, publicInfo };
