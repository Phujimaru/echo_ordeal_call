// ถุงเหรียญบนกระดาน (ผู้ใช้สั่ง 2026-12-06 — แหล่งเหรียญระหว่างเกม · ตัวเลข Claude ตั้ง)
//  ต้นเทิร์น (phases/draw.js dealRound หลังร้านค้า): ถุงปรากฏ COIN_SPAWN ถุง (บนกระดานไม่เกิน COIN_MAX) · ถุงละ COIN_GOLD เหรียญ
//  เฉพาะโหมดการเดินทาง (ffa/duo/trio — Journey.active) · ช่องพื้นธรรมดา ไม่มีคน/ร้าน · ห่างทุกคนอย่างน้อย 2 ช่อง
//  เก็บ = เดินผ่านหรือหยุดบนช่อง (เดินในตาตัวเอง · phases/action.js afterWalk) · ย้อนการเดิน = ถุงกลับที่เดิม เหรียญคืน
//  เปลี่ยนภูมิภาค (placeOnBoard) = ถุงหายหมด · ระบบคู่: เหรียญเข้ากระเป๋าเงินร่วมของเจ้าของ
// export ก่อน require
Object.assign(module.exports, { spawnRound, collectAlong, clear, publicBags });

const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");

const COIN_GOLD = 3;
const COIN_SPAWN = 2;
const COIN_MAX = 4;
const MIN_DIST = 2;

function bags() { return Array.isArray(match.coinBags) ? match.coinBags : (match.coinBags = []); }
function clear() { match.coinBags = []; }

function spawnRound() {
  const { engine } = lazyRequire("./engine");
  if (!lazyRequire("../characters/_journey").active(engine)) return;
  const action = lazyRequire("./phases/action");
  const Board = lazyRequire("./board");
  const shop = lazyRequire("./shop");
  const map = action.boardMap && action.boardMap();
  if (!map) return;
  const list = bags();
  const want = Math.min(COIN_SPAWN, COIN_MAX - list.length);
  if (want <= 0) return;
  const units = Object.values(match.players).filter((u) => u.alive && u.pos);
  const shopKeys = shop.shopTiles();
  const cells = [];
  for (let y = 0; y < map.rows; y++) for (let x = 0; x < map.cols; x++) {
    const k = Board.key(x, y);
    if (map.terrain[k] || (map.special && map.special[k]) || shopKeys.has(k)) continue;
    if (match.board && match.board.ice && match.board.ice[k]) continue;
    if (list.some((b) => b.x === x && b.y === y)) continue;
    if (units.some((u) => Board.dist(Board.boxOf(u), { x, y, size: 1 }) < MIN_DIST)) continue;
    cells.push({ x, y });
  }
  for (let i = 0; i < want && cells.length; i++) {
    const [c] = cells.splice(Math.floor(Math.random() * cells.length), 1);
    match.coinSeq = (match.coinSeq || 0) + 1;
    list.push({ id: match.coinSeq, x: c.x, y: c.y, gold: COIN_GOLD });
  }
}

// เดินในตาตัวเอง (tiles = ทุกช่องที่ตัวผ่าน รวมไถล) → เก็บถุง · คืนบันทึกย้อน { undo } หรือ null
function collectAlong(p, tiles) {
  const list = bags();
  if (!list.length || !p || !p.alive || p.summon || !Array.isArray(tiles) || !tiles.length) return null;
  const Board = lazyRequire("./board");
  const action = lazyRequire("./phases/action");
  const keys = new Set(tiles.flatMap((t) => Board.footprint(t.x, t.y, action.sizeOf(p)).map((c) => Board.key(c.x, c.y))));
  const got = list.filter((b) => keys.has(Board.key(b.x, b.y)));
  if (!got.length) return null;
  const shop = lazyRequire("./shop");
  const owner = lazyRequire("./duo").ownerOf(p);
  const before = owner.gold || 0;
  const total = got.reduce((n, b) => n + b.gold, 0);
  const added = shop.addGold(owner, total);
  match.coinBags = list.filter((b) => !got.includes(b));
  match.lastLog.push(`💰 ${p.name} เก็บถุงเหรียญ +${added}`);
  return { undo() { owner.gold = before; match.coinBags = [...bags(), ...got]; } };
}

function publicBags() { return bags().map((b) => ({ id: b.id, x: b.x, y: b.y, gold: b.gold })); }
