// ⚠️ ไฟล์นี้สร้างอัตโนมัติจาก server/board.js — ห้ามแก้ตรงนี้ (แก้ที่ server แล้วรัน node scripts/gen-board-rules.js)
// ============================================================
//  กระดานเดินได้ (ระบบใหม่แบบ Fire Emblem — ดู GRID_PLAN.md)
//  ไฟล์นี้เป็นฟังก์ชันล้วน: ไม่อ่าน/เขียน match ไม่ require โมดูลอื่นใน server/
//  ทุกฟังก์ชันรับข้อมูลที่ต้องใช้ทางพารามิเตอร์ → เทสต์ได้ตรงๆ และเรียกจากเฟสไหนก็ได้
//
//  พิกัด: x = คอลัมน์ 0..COLS-1 (ซ้าย→ขวา) · y = แถว 0..ROWS-1 (ไกล→ใกล้กล้อง)
//  ระยะทุกอย่างนับแบบแมนฮัตตัน (|dx| + |dy|) ไม่มีแนวทแยง — เดิน ตี สกิล ตีหมู่ ใช้การนับเดียวกัน
//  unit = { id, x, y, alive, teamId?, size? } — ผู้เล่นบนกระดาน (ข้อมูลอื่นไม่จำเป็นสำหรับไฟล์นี้)
//  ตัวใหญ่ (size = N → กิน N×N ช่อง · Echo ขยายร่าง): (x, y) = ช่องมุมบนซ้าย · ระยะนับจากขอบตัวที่ใกล้สุด (dist)
//   ช่องไหนของตัวก็โดนตี/โดนพื้นที่สกิลได้ · เดินแบบตัวใหญ่ใน reachableBig
// ============================================================

const COLS = 14; // กระดานจัตุรัส 14×14 ทุกภูมิภาค (ผู้ใช้ตัดสิน 2026-10-09)
const ROWS = 14;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// ทิศของสกิลแนว (line): ชื่อ → เวกเตอร์ (y ลบ = ไปทางไกลกล้อง)
const LINE_DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const key = (x, y) => `${x},${y}`;
// ---------- กระดานต่อวงรอบ (โหมด Colony — GRID_PLAN §8.3) ----------
//  แผนที่ที่ map.wrap = true: คอลัมน์ต่อกันเป็นวง (x = -1 คือ cols-1) · ระยะ/เดิน/พื้นที่สกิลนับแบบวงรอบ
//  WRAP = จำนวนคอลัมน์ของกระดานที่ใช้อยู่ (0 = กระดานธรรมดา) — engine ตั้งตอนวางกระดาน (setWrap) เพราะ dist/covers ไม่ได้รับ map
//  พิกัด x ที่ฟังก์ชันในไฟล์นี้คืนออกไป ถูกจัดเข้าช่วง 0..cols-1 เสมอ (wx) · ค้นช่อง/คนด้วย x นอกช่วงได้ (จัดให้เอง)
//  กำแพงกั้นปล้อง: map.walls = แถว r ที่เดินจาก r ไป r+1 ไม่ได้ ยกเว้นคอลัมน์ประตู map.doors (ตัวใหญ่ 2×2+ ผ่านได้ — ตัวใหญ่เบียดได้)
//  ปล้องที่ปิดผนึกแล้ว: map.minRow = แถวแรกที่ยังอยู่ในกระดาน (แถวต่ำกว่า = นอกกระดาน)
let WRAP = 0;
function setWrap(cols) { WRAP = Math.max(0, cols | 0); }
// ฟังก์ชันที่รับ map ตั้ง WRAP ตามแผนที่นั้นเอง (เทสต์/โค้ดที่สลับแผนที่ไปมาได้ผลถูก)
function syncWrap(map) { const w = map && map.wrap ? map.cols : 0; if (w !== WRAP) WRAP = w; }
const wrapCols = () => WRAP;
const wx = (x) => (WRAP ? ((x % WRAP) + WRAP) % WRAP : x);
// ส่วนต่างคอลัมน์ a → b ที่สั้นสุด (กระดานธรรมดา = b − a)
const wdx = (a, b) => { if (!WRAP) return b - a; let d = ((b - a) % WRAP + WRAP) % WRAP; if (d > WRAP / 2) d -= WRAP; return d; };
const tk = (x, y) => key(wx(x), y);
// ก้าว (x, y) → (x, ny) ข้ามกำแพงกั้นปล้องไหม (ประตู = ผ่านได้)
function wallBlocks(map, x, y, ny) {
  if (!map.walls || ny === y) return false;
  const lo = Math.min(y, ny);
  return map.walls.includes(lo) && !(map.doors || []).includes(wx(x));
}
// สิ่งกีดขวางที่พังไม่ได้ (ตัวใหญ่เดิน/ขยายทับไม่ได้)
const UNBREAKABLE = new Set(["chasm", "breach"]); // breach = รอยรั่วของ Colony (server/colony.js) // chasm = ช่องพังของเรียวกิ (GRID_PLAN §7.17) — ตัวใหญ่เดินพังไม่ได้

// ---------- ช่องพิเศษ (GRID_PLAN §3.1 — แนว Fire Emblem) ----------
//  ยืน/เดินผ่านได้ทุกชนิด (ต่างจากสิ่งกีดขวาง) · ไม่มีผลกับระยะตี/สกิล
//  name/icon/desc = ป้ายข้อมูลช่องบนหน้าจอ · ตัวเลขกติกา:
//   cost  = ก้าวที่ใช้เดินเข้าช่องนี้ (ไม่ระบุ = 1)
//   evade = ยืนอยู่แล้วหลบหลีกการโจมตีปกติ/ตีสวน/สกิลที่ตีด้วยพลังโจมตี +N% (แม่นยำเจาะได้ — phases/attack.js)
//   stop  = เดินเข้าแล้วหยุดทันที (ก้าวที่เหลือหายหมด) · slide = เดินเข้าแล้วไถลไปทิศเดิมจนสุดแนวน้ำแข็ง (จบการเดิน — slideLine)
//   atk   = ยืนอยู่แล้วพลังโจมตี +N (computeAttackBase) · end = ผลตอนจบตาบนช่องนี้ (endTurnTile)
//   bush  = พุ่มหญ้า: ยืนอยู่แล้วศัตรูมองไม่เห็น ยกเว้นคนที่ยืนในพุ่มผืนเดียวกัน (bushPatchOf — server/visibility.js)
//   flower = ช่องดอกไม้ — เดินตามได้ไม่เสียก้าวเมื่อ opts.flowerWalk (ท่าไม้ตายเซลิน "ราชาดอกไม้" — stepCost)
//  heal / oasis = จุดฟื้นฟู (map.heal) — ชื่อตามภูมิภาค (map.healKind)
const TERRAIN_INFO = {
  heal: { name: "วงเวทฟื้นฟู", icon: "✨", desc: "จบตา ฟื้นพลังชีวิต +1" },
  oasis: { name: "โอเอซิส", icon: "🌴", desc: "จบตา ฟื้นพลังชีวิต +1" },
  flowers: { name: "พุ่มดอกไม้สูง", icon: "🌸", desc: "เดิน 2 ก้าว · หลบหลีก +20% · ซ่อนตัว", cost: 2, evade: 20, bush: true, flower: true },
  bloom: { name: "พุ่มดอกไม้", icon: "🌷", desc: "หลบหลีก +20% · ซ่อนตัว", evade: 20, bush: true, flower: true }, // เซลิน (ชั้นทับช่องเดิม — server/flora.js)
  smoke: { name: "ม่านควัน", icon: "💨", desc: "ซ่อนตัว", bush: true }, // เอมิยะ คริซุงุ: ระเบิดควัน (match.board.smoke — Ice.overlayOf)
  forest: { name: "ป่าทึบ", icon: "🌲", desc: "เดิน 2 ก้าว · หลบหลีก +20% · ซ่อนตัว", cost: 2, evade: 20, bush: true },
  thorns: { name: "หนามพิษ", icon: "🥀", desc: "จบตา ติดพิษร้าย 1 เทิร์น", end: "thorns", poison: 1 },
  shallow: { name: "น้ำตื้น", icon: "💧", desc: "เดิน 2 ก้าว", cost: 2 },
  whirl: { name: "น้ำวน", icon: "🌀", desc: "จบตา ถูกดัน 1 ช่องตามกระแส", end: "whirl" },
  quicksand: { name: "ทรายดูด", icon: "⏳", desc: "เดินเข้าแล้วหยุด", stop: true },
  ice: { name: "น้ำแข็งลื่น", icon: "🧊", desc: "ไถลจนสุดแนว", slide: true },
  wet: { name: "พื้นเปียก", icon: "💦", desc: "ไถลจนสุดแนว", slide: true }, // แจกันใส่น้ำของเอมิลิโกะ (server/wet.js) — กติกาไถลเดียวกับน้ำแข็ง
  lava: { name: "ลาวา", icon: "🌋", desc: "จบตา เสียหาย 1", end: "lava", dmg: 1 },
  flame: { name: "พื้นไฟ", icon: "🔥", desc: "จบตา ติดลุกไหม้ 2", end: "flame", burn: 2 }, // Judgment Bolt ของนกหวีดอัญเชิญ (server/whistle.js) — ทีมผู้เป่าไม่โดน
  power: { name: "แท่นพลัง", icon: "🔮", desc: "พลังโจมตี +1", atk: 1 },
  lift: { name: "ลิฟต์แกนกลาง", icon: "⏫", desc: "จบตา ดีดขึ้น 4 แถว", end: "lift" }, // Colony (GRID_PLAN §8.3)
  // Colony ยกเครื่อง 2026-11-09 (GRID_PLAN §8.3.1) — ไม่มี desc (กฎห้ามข้อความอธิบายใน UI)
  belt: { name: "สายพานทางด่วน", icon: "⏩", end: "belt" },      // จบตา = ถูกพาไป 3 ช่องตามทิศ (map.flow)
  rail: { name: "รางรถราง", icon: "🛤️" },                       // เดินได้ปกติ · รถรางวิ่งตามรางเป็นอีเวนต์ (server/colony.js)
  warp: { name: "ประตูวาร์ป", icon: "🌀", end: "warp" },          // จบตา = โผล่แท่นคู่ (คูลดาวน์รายคน)
  watch: { name: "หอสังเกตการณ์", icon: "🔭" },                   // ยืนอยู่ = ระยะตีปกติ +1 · เห็นเป้าอีเวนต์ล่วงหน้า 2 เทิร์น
  fountain: { name: "น้ำพุ", icon: "⛲" },                        // จุดฟื้นฟูของ Colony (map.heal · healKind) — จบตา เลือด +1
};

// ---------- แผนที่รายภูมิภาค ----------
//  terrain = สิ่งกีดขวาง (ชนิดใช้แค่ตอนวาด — กติกาเหมือนกันหมด: เดินผ่าน/ยืนไม่ได้ ไม่บังการตี)
//  special = ช่องพิเศษ { ชนิด: [[x, y]…] } (กติกาตาม TERRAIN_INFO) · น้ำวนใส่ทิศกระแส [x, y, "up"|"down"|"left"|"right"]
//    → map.special = { "x,y": ชนิด } · map.flow = { "x,y": ทิศ }
//  heal = จุดฟื้นฟู (จบตาบนช่องนี้ เลือด +1) · healKind = ชื่อจุดฟื้นฟูใน TERRAIN_INFO (ทะเลทราย = โอเอซิส)
//  spawns = จุดเกิด 7 จุด · shopSpots = จุดที่ร้านค้ามายาสุ่มไปตั้ง (พื้นธรรมดาเท่านั้น)
function buildMap({ area, name, terrain, special = {}, heal, healKind = "heal", spawns, shopSpots, cols = COLS, rows = ROWS }) {
  const t = {};
  for (const [kind, list] of Object.entries(terrain)) for (const [x, y] of list) t[key(x, y)] = kind;
  const sp = {}, flow = {};
  for (const [kind, list] of Object.entries(special)) {
    for (const [x, y, dir] of list) {
      sp[key(x, y)] = kind;
      if (dir) flow[key(x, y)] = dir;
    }
  }
  return {
    area, name, cols, rows,
    terrain: t,
    special: sp,
    flow,
    heal: new Set(heal.map(([x, y]) => key(x, y))),
    healKind,
    spawns: spawns.map(([x, y]) => ({ x, y })),
    shopSpots: shopSpots.map(([x, y]) => ({ x, y })),
  };
}

// ผังทุกภูมิภาค 14×14 (ผู้ใช้ตัดสิน 2026-10-09 — กระดานจัตุรัส) · ASCII ดู GRID_PLAN §3.2
//  จุดเกิด 7 จุดรอบขอบ (บน 2 · ซ้าย 1 · ขวา 1 · ล่าง 3) · จุดร้านค้า 4–6 จุด
//  ช่องอันตราย (หนามพิษ/น้ำวน/ทรายดูด/ลาวา) วางขวาง "ทางหลัก" จากจุดเกิดไปจุดสำคัญ (กลางแผนที่ จุดฟื้นฟู แท่นพลัง จุดร้านค้า)
//  → เลือกเอาว่าจะเดินลุยแล้วเสี่ยงโดนผล หรืออ้อมไกลขึ้น 2+ ก้าว · ทางไม่ผ่านช่องอันตรายระหว่างจุดเกิดทุกคู่ยังมีเสมอ (tests/terrain.test.js)
// I อาณาจักรแห่งจุดเริ่มต้น: ปราสาทอยู่หลังกระดาน (ขอบ y = 0) · ธง 2 ผืนหน้าประตูปราสาท · วงเวทกลาง 4 ช่อง = จุดฟื้นฟู
//   เสาคริสตัล 4 ต้นรอบลานวงเวท · ต้นไม้/พุ่มไม้ = สิ่งกีดขวาง
// II ทุ่งดอกไม้: ดงดอกไม้ล้อมลานกลาง (จุดร้านค้ากลาง) เป็นวง — เข้าลานต้องลุยดอกไม้ (ก้าว 2) · รั้วแบ่งเลนซ้าย/ขวา · กังหันลม 2 ต้น
// III ป่าไม้ต้องสาป: แนวหนามพิษหนา 1–2 ช่องล้อมลานกลาง (จุดร้านค้ากลาง) · ช่องเข้าที่ปลอดภัยเป็นป่าทึบ (ก้าว 2) 4 ทาง
//   ป่าทึบเป็นหย่อมตามขอบ
// IV คลื่นวงวนน้ำ: แม่น้ำกว้าง 2 ช่องพาดกลางแผนที่ (แถว 6–7) เป็นน้ำวนทั้งสาย กระแสไหลจากสองฝั่งเข้าหาซากเรือกลางแผนที่
//   → จบตาในแม่น้ำโดนดูดเข้าหาซากเรือ · ข้ามแบบไม่เสี่ยงต้องอ้อมไปท่าน้ำตื้น (ก้าว 2) ที่คอลัมน์ 2 และ 11
// V ทะเลทราย: วิหารร้างกลางแผนที่ล้อมโอเอซิส 4 ช่อง · ประตูบน/ล่างเป็นทรายดูด 2 ชั้น ประตูซ้าย/ขวาเป็นพื้น
//   แต่หน้าประตูข้างมีแนวทรายดูดตั้งขวาง (อ้อมหัว/ท้ายแนว)
// VI อาณาจักรน้ำแข็ง: แนวน้ำแข็งกว้าง 1 ช่อง ยาว 4–5 ช่อง กระจายทั่วแผนที่ (ไถลจนสุดแนว) · กลางแผนที่เป็นกังหัน 4 แนวชนก้อนน้ำแข็ง 2 ก้อน
//   แนวมุมชนต้นสน/หิน/ก้อนน้ำแข็ง หรือไถลออกไปถึงขอบกระดาน · ทุกช่องน้ำแข็งเป็นจุดหยุดได้ (เข้าจากด้านข้าง)
// VII จุดสิ้นสุดของโลก: ธารลาวา 4 สายไหลจากขอบ (แนวทแยง) ลงบ่อลาวากลางแผนที่ → แบ่งแผนที่เป็น 4 ฝั่ง ข้ามได้ทางสะพานสายละ 1 จุด
//   แท่นพลัง 2 ช่องกลางแท่นบูชา (ล้อมลาวา ช่องเข้าซ้าย/ขวา) + ริมขอบ 2 ช่อง
const MAPS = {
  1: buildMap({
    area: 1,
    name: "อาณาจักรแห่งจุดเริ่มต้น",
    terrain: {
      tree: [[0, 0], [13, 0], [1, 1], [12, 1], [2, 6], [11, 6], [0, 11], [13, 11], [1, 12], [12, 12]],
      pillar: [[4, 4], [9, 4], [4, 9], [9, 9]],
      banner: [[5, 1], [8, 1]],
      hedge: [[3, 3], [10, 3], [3, 10], [10, 10]],
    },
    heal: [[6, 6], [7, 6], [6, 7], [7, 7]],
    spawns: [[4, 0], [9, 0], [0, 6], [13, 6], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[6, 2], [1, 3], [12, 3], [1, 10], [12, 10], [7, 11]],
  }),
  2: buildMap({
    area: 2,
    name: "ทุ่งดอกไม้",
    terrain: {
      rock: [[0, 0], [13, 0], [2, 6], [11, 6], [2, 7], [11, 7], [0, 12], [13, 12]],
      windmill: [[1, 1], [12, 1]],
      fence: [[1, 3], [2, 3], [3, 3], [10, 3], [11, 3], [12, 3], [1, 10], [2, 10], [3, 10], [10, 10], [11, 10], [12, 10]],
    },
    special: {
      flowers: [[6, 1], [7, 1], [6, 2], [7, 2], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [3, 5], [4, 5], [9, 5], [10, 5], [4, 6], [9, 6], [4, 7], [9, 7], [3, 8], [4, 8], [9, 8], [10, 8], [4, 9], [5, 9], [6, 9], [7, 9], [8, 9], [9, 9], [1, 11], [2, 11], [11, 11], [12, 11], [2, 12], [3, 12], [10, 12], [11, 12]],
    },
    heal: [],
    spawns: [[4, 0], [9, 0], [0, 6], [13, 6], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[2, 2], [11, 2], [6, 6], [5, 11], [8, 11]],
  }),
  3: buildMap({
    area: 3,
    name: "ป่าไม้ต้องสาป",
    terrain: {
      deadtree: [[0, 0], [13, 0], [2, 3], [3, 3], [10, 3], [11, 3], [2, 10], [3, 10], [10, 10], [11, 10], [0, 13], [13, 13]],
      stump: [[2, 5], [11, 5]],
      rock: [[5, 12], [8, 12]],
    },
    special: {
      forest: [[6, 0], [7, 0], [1, 1], [2, 1], [6, 1], [7, 1], [11, 1], [12, 1], [1, 2], [2, 2], [11, 2], [12, 2], [7, 3], [7, 4], [1, 5], [12, 5], [4, 7], [9, 7], [1, 8], [12, 8], [6, 9], [6, 10], [1, 11], [2, 11], [11, 11], [12, 11], [1, 12], [2, 12], [6, 12], [7, 12], [11, 12], [12, 12]],
      thorns: [[5, 3], [6, 3], [8, 3], [4, 4], [5, 4], [6, 4], [8, 4], [9, 4], [4, 5], [9, 5], [4, 6], [9, 6], [4, 8], [9, 8], [4, 9], [5, 9], [7, 9], [8, 9], [9, 9], [5, 10], [7, 10], [8, 10]],
    },
    heal: [],
    spawns: [[3, 0], [10, 0], [0, 6], [13, 6], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[4, 2], [9, 2], [6, 6], [4, 11], [9, 11]],
  }),
  4: buildMap({
    area: 4,
    name: "คลื่นวงวนน้ำ",
    terrain: {
      reef: [[0, 0], [13, 0], [0, 13], [13, 13]],
      rock: [[4, 2], [5, 2], [8, 2], [9, 2], [4, 11], [5, 11], [8, 11], [9, 11]],
      wreck: [[6, 6], [7, 6], [6, 7], [7, 7]],
    },
    special: {
      shallow: [[1, 1], [2, 1], [11, 1], [12, 1], [1, 2], [12, 2], [3, 5], [6, 5], [7, 5], [10, 5], [2, 6], [11, 6], [2, 7], [11, 7], [3, 8], [6, 8], [7, 8], [10, 8], [1, 11], [12, 11], [1, 12], [2, 12], [11, 12], [12, 12]],
      whirl: [[0, 6, "right"], [1, 6, "right"], [3, 6, "right"], [4, 6, "right"], [5, 6, "right"], [8, 6, "left"], [9, 6, "left"], [10, 6, "left"], [12, 6, "left"], [13, 6, "left"], [0, 7, "right"], [1, 7, "right"], [3, 7, "right"], [4, 7, "right"], [5, 7, "right"], [8, 7, "left"], [9, 7, "left"], [10, 7, "left"], [12, 7, "left"], [13, 7, "left"]],
    },
    heal: [],
    spawns: [[4, 0], [9, 0], [0, 4], [13, 4], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[2, 3], [11, 3], [6, 4], [7, 9], [2, 10], [11, 10]],
  }),
  5: buildMap({
    area: 5,
    name: "ทะเลทราย",
    healKind: "oasis",
    terrain: {
      cactus: [[1, 1], [12, 12]],
      dune: [[1, 3], [2, 3], [11, 10], [12, 10]],
      ruin: [[4, 4], [5, 4], [8, 4], [9, 4], [4, 5], [9, 5], [9, 6], [4, 7], [4, 8], [9, 8], [4, 9], [5, 9], [8, 9], [9, 9]],
    },
    special: {
      quicksand: [[6, 3], [7, 3], [2, 4], [6, 4], [7, 4], [2, 5], [2, 6], [11, 6], [2, 7], [11, 7], [11, 8], [6, 9], [7, 9], [11, 9], [6, 10], [7, 10]],
    },
    heal: [[6, 6], [7, 6], [6, 7], [7, 7]],
    spawns: [[4, 0], [9, 0], [0, 5], [13, 8], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[2, 2], [11, 2], [8, 5], [5, 8], [2, 11], [11, 11]],
  }),
  6: buildMap({
    area: 6,
    name: "อาณาจักรน้ำแข็ง",
    terrain: {
      pine: [[0, 0], [1, 0], [12, 0], [13, 0], [0, 1], [13, 1], [0, 12], [13, 12], [0, 13], [1, 13], [12, 13], [13, 13]],
      rock: [[11, 5], [2, 8]],
      iceblock: [[5, 1], [7, 6], [6, 7], [8, 12]],
    },
    special: {
      ice: [[11, 0], [1, 1], [2, 1], [3, 1], [4, 1], [11, 1], [7, 2], [11, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [7, 3], [11, 3], [7, 4], [11, 4], [7, 5], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 7], [8, 7], [9, 7], [10, 7], [11, 7], [6, 8], [2, 9], [6, 9], [2, 10], [6, 10], [9, 10], [10, 10], [11, 10], [12, 10], [13, 10], [2, 11], [6, 11], [2, 12], [9, 12], [10, 12], [11, 12], [12, 12], [2, 13]],
    },
    heal: [],
    spawns: [[4, 0], [9, 0], [0, 6], [13, 6], [3, 13], [6, 13], [10, 13]],
    shopSpots: [[9, 3], [3, 4], [10, 9], [4, 10]],
  }),
  7: buildMap({
    area: 7,
    name: "จุดสิ้นสุดของโลก",
    terrain: {
      crystal: [[0, 0], [13, 0], [0, 13], [13, 13]],
      ruin: [[2, 1], [11, 1], [2, 12], [11, 12]],
      obelisk: [[5, 2], [8, 2], [3, 6], [10, 7], [5, 11], [8, 11]],
    },
    special: {
      lava: [[0, 2], [1, 2], [12, 2], [13, 2], [11, 3], [12, 3], [2, 4], [3, 4], [3, 5], [4, 5], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [5, 6], [8, 7], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [10, 9], [11, 9], [1, 10], [2, 10], [0, 11], [1, 11], [12, 11], [13, 11]],
      power: [[12, 5], [6, 6], [7, 7], [1, 8]],
    },
    heal: [],
    spawns: [[4, 0], [9, 0], [0, 6], [13, 7], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[6, 3], [11, 6], [2, 7], [7, 10]],
  }),
};

// ---------- Colony (GRID_PLAN §8.3) ----------
//  ผิวด้านในของกระบอก คลี่เป็น 16 คอลัมน์ (ต่อวงรอบ) × 40 แถว · ปล้องละ 10 แถว (0–9 · 10–19 · 20–29 · ปล้องสุดท้าย 30–39)
//  กำแพงกั้นปล้องอยู่ระหว่างแถว 9|10 · 19|20 · 29|30 ประตู 6 บาน (คอลัมน์ 0 · 4 · 8 · 12 · 16 · 20)
//  แถบกระจก (คอลัมน์ 2 · 10 · 18) = พื้นธรรมดา (ใช้แค่ตอนวาด) · ลิฟต์ 9 จุด (จบตา = ดีดขึ้น 4 แถว)
//  เขตตามปล้อง (ผู้ใช้สั่ง: สภาพแวดล้อมจำลองจากโลก): บ้านพัก · ป่า + บึง (น้ำตื้น) · ใจกลางเมือง (ตึก) · สวนชมวิว (ต้นไม้ + สระ)
//  ผังสุ่มแบบกำหนดค่า (seed คงที่ — ต้นแบบ .claude/plans/colony.html genMap) · จุดเกิด 7 จุดแถว 1 กระจายรอบวง
const COLONY_AREA = 20;
// 24 คอลัมน์ (ผู้ใช้สั่ง 2026-11-09 "ขยายพื้นที่รอบวงให้กว้างขึ้น" — เดิม 16) · ประตู 6 · กระจก 3 · ลิฟต์ 9
//  ยกเครื่องเป็นเมือง (ผู้ใช้สั่ง 2026-11-09 — GRID_PLAN §8.3.1): ถนนสายพานรอบวงปล้องละ 1 เส้น · รางรถราง 2 สาย (คอลัมน์ประตู 4 · 16 — วิ่งทะลุทุกปล้อง)
//   แท่นวาร์ปคู่ปล้องละ 1 คู่ (ห่างครึ่งวง) · หอสังเกตการณ์ปล้องละ 1 · น้ำพุ (จุดฟื้นฟู) · ป้อมปืนรักษาการณ์ (ปล้อง 2–4)
const COLONY = { cols: 24, rows: 40, section: 10, walls: [9, 19, 29], doors: [0, 4, 8, 12, 16, 20], glass: [2, 10, 18],
  lifts: [[3, 7], [11, 7], [19, 7], [6, 17], [14, 17], [22, 17], [9, 27], [17, 27], [1, 27]],
  belts: [4, 14, 24, 34],            // แถวสายพาน (ทั้งวง) · ทิศสลับ ขวา/ซ้าย
  rails: [4, 16],                    // คอลัมน์รางรถราง (ตรงประตู — รถวิ่งทะลุกำแพงกั้นปล้อง)
  warps: [[[7, 6], [19, 6]], [[1, 16], [13, 16]], [[7, 26], [19, 26]], [[1, 36], [13, 36]]],
  watch: [[14, 8], [9, 12], [21, 22], [11, 32]],
  turrets: [[17, 12], [6, 22], [13, 28], [21, 33]],
  fountains: [[13, 6], [20, 12], [11, 21], [5, 32], [17, 37]],
};
function buildColonyMap() {
  let s = 11;
  const R = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const C = COLONY.cols, SEC = COLONY.section;
  const m = (x) => ((x % C) + C) % C;
  const used = {}; // key → ชนิด
  const keep = new Set();
  const spawns = [1, 5, 8, 12, 15, 19, 22].map((x, i) => ({ x, y: i % 2 ? 2 : 1 }));
  for (const sp of spawns) for (const d of [[0, 0], [1, 0], [-1, 0], [0, 1]]) keep.add(key(m(sp.x + d[0]), sp.y + d[1]));
  for (const [x, y] of COLONY.lifts) for (const d of [0, 3, 4, 5]) keep.add(key(x, y + d));
  for (const y of COLONY.belts) for (let x = 0; x < C; x++) keep.add(key(x, y));
  for (const x of COLONY.rails) for (let y = 0; y < COLONY.rows; y++) keep.add(key(x, y));
  // ช่องลูกเล่น + รอบตัว 1 ช่อง เว้นว่าง (เดินเข้าถึงได้เสมอ)
  const feats = [...COLONY.warps.flat(), ...COLONY.watch, ...COLONY.fountains, ...COLONY.turrets];
  for (const [x, y] of feats) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) keep.add(key(m(x + dx), y + dy));
  const free = (x, y, sec) => !COLONY.glass.includes(x) && !used[key(x, y)] && !keep.has(key(x, y)) && !(sec === 0 && y <= 2) && y % SEC !== SEC - 1 && y % SEC !== 0;
  const place = (sec, n, kind, shapes) => {
    let placed = 0, guard = 0;
    while (placed < n && guard++ < 1200) {
      const x = Math.floor(R() * C), y = sec * SEC + 1 + Math.floor(R() * (SEC - 2));
      const sh = shapes[Math.floor(R() * shapes.length)];
      const cells = sh.map(([dx, dy]) => [m(x + dx), y + dy]);
      if (!cells.every(([cx, cy]) => free(cx, cy, sec))) continue;
      for (const [cx, cy] of cells) used[key(cx, cy)] = kind;
      placed++;
    }
  };
  const pond = (sec, w, h) => {
    for (let g = 0; g < 300; g++) {
      const x = Math.floor(R() * C), y = sec * SEC + 1 + Math.floor(R() * (SEC - 2 - h));
      const cells = [];
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (!((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) || w < 3) cells.push([m(x + i), y + j]);
      if (!cells.every(([cx, cy]) => free(cx, cy, sec))) continue;
      for (const [cx, cy] of cells) used[key(cx, cy)] = "water";
      return;
    }
  };
  const ONE = [[0, 0]], H2 = [[0, 0], [1, 0]], V2 = [[0, 0], [0, 1]], SQ = [[0, 0], [1, 0], [0, 1], [1, 1]];
  // ปล้อง 1 ย่านบ้านพัก · ปล้อง 2 ป่า + บึง · ปล้อง 3 ใจกลางเมือง (ตึกเป็นบล็อก) · ปล้อง 4 สวนชมวิว (ทะเลสาบ)
  place(0, 15, "house", [ONE, H2, ONE, V2]); place(0, 4, "tree", [ONE]);
  pond(1, 4, 3); pond(1, 3, 2); place(1, 20, "tree", [ONE, ONE, V2]);
  place(2, 5, "tower", [SQ]); place(2, 9, "tower", [ONE, V2, H2]); place(2, 4, "tree", [ONE]);
  pond(3, 5, 3); pond(3, 3, 2); place(3, 12, "tree", [ONE]); place(3, 3, "house", [ONE]);
  const terrain = {}, special = {}, flow = {};
  for (const [k, kind] of Object.entries(used)) { if (kind === "water") special[k] = "shallow"; else terrain[k] = kind; }
  for (const [x, y] of COLONY.lifts) special[key(x, y)] = "lift";
  COLONY.belts.forEach((y, i) => { for (let x = 0; x < C; x++) { if (COLONY.rails.includes(x)) continue; special[key(x, y)] = "belt"; flow[key(x, y)] = i % 2 ? "left" : "right"; } });
  for (const x of COLONY.rails) for (let y = 0; y < COLONY.rows; y++) if (!special[key(x, y)]) special[key(x, y)] = "rail";
  for (const pair of COLONY.warps) for (const [x, y] of pair) special[key(x, y)] = "warp";
  for (const [x, y] of COLONY.watch) special[key(x, y)] = "watch";
  for (const [x, y] of COLONY.turrets) terrain[key(x, y)] = "turret";
  return {
    area: COLONY_AREA, name: "Colony", cols: C, rows: COLONY.rows, wrap: true, minRow: 0,
    walls: COLONY.walls, doors: COLONY.doors, glass: COLONY.glass, section: SEC,
    terrain, special, flow, heal: new Set(COLONY.fountains.map(([x, y]) => key(x, y))), healKind: "fountain",
    spawns,
    shopSpots: [], // ร้านค้า = แคปซูลเสบียง 3 แบบ (server/colony.js) ไม่ใช้จุดร้านค้า
  };
}
MAPS[COLONY_AREA] = buildColonyMap();
const isColonyArea = (area) => Number(area) === COLONY_AREA;

// ---------- Moon Cell — Raid Boss (GRID_PLAN §8.4) ----------
//  ลานโรงเรียน 20×20 (ผู้ใช้สั่ง: มีโรงเรียน + ต้นซากุระ กลีบโปรยตลอด) · อาคารเรียนเต็มแถวบนสุด (y = 0)
//  Moon Cell ตัวใหญ่ 3×3 (ผู้ใช้สั่ง — เดิม 2×2) ลอยหน้าอาคารกลางกระดาน (คอลัมน์ 8–10 · แถว 1–3) · ฮาคุโนะ 2 ตัวยืนหน้า Moon Cell ซ้าย/ขวา · ผู้เล่นเกิดขอบใต้ (แถว 18–19)
//  ต้นซากุระ/ม้านั่ง = สิ่งกีดขวางประปราย (ไม่ปิดทางจากจุดเกิดถึง Moon Cell)
const MOON_AREA = 30;
const MOON = { cols: 20, rows: 20, cell: { x: 8, y: 1 }, cellSize: 3, bosses: [{ x: 6, y: 3 }, { x: 13, y: 3 }] };
MAPS[MOON_AREA] = buildMap({
  area: MOON_AREA,
  name: "Moon Cell",
  cols: MOON.cols, rows: MOON.rows,
  terrain: {
    school: Array.from({ length: 20 }, (_, x) => [x, 0]),
    sakura: [[4, 2], [15, 2], [5, 6], [14, 6], [3, 8], [16, 8], [7, 11], [12, 11], [2, 14], [17, 14], [4, 16], [15, 16]],
    bench: [[9, 7], [10, 7], [9, 14], [10, 14]],
  },
  heal: [],
  spawns: [[3, 18], [6, 19], [8, 18], [10, 19], [12, 18], [14, 19], [17, 18]],
  shopSpots: [[1, 11], [18, 11], [9, 17]],
});
const isMoonArea = (area) => Number(area) === MOON_AREA;

// ---------- Fodlan (GRID_PLAN §8.5) ----------
//  area 40–44 = ด่าน I–V · ⚠️ ตอนนี้ยังเป็นแผนที่ชั่วคราว (ยืมผังภูมิภาคเดิมที่บรรยากาศใกล้กัน) — ผังจริง + กิมมิกทีละด่านเป็นขั้นถัดไป
//   I แม่น้ำแอร์มิด ← IV วังวนน้ำ · II เรเมียร์ ← III ป่าต้องสาป · III ชายฝั่งเดอร์ดริว ← VII สุดขอบโลก · IV เทือกเขาฟาร์กัส ← VI แดนน้ำแข็ง · V หลุมศพ ← I
//  ผังจริง + ชนิดช่องใหม่ของแต่ละด่านอยู่ที่ server/fodlan/mapN.js (ข้อมูลล้วน — map: null = ยังใช้ผังชั่วคราว)
const FODLAN_AREA = 40;
const FODLAN_STAGES = 5;
const FODLAN_NAMES = ["แม่น้ำแอร์มิด", "เรเมียร์", "ชายฝั่งเดอร์ดริว", "เทือกเขาฟาร์กัส", "หลุมศพศักดิ์สิทธิ์"];
//  require ต้องเขียนเป็นสตริงตรงๆ — scripts/gen-board-rules.js ฝังเนื้อไฟล์แทน require ตอนสร้าง client/src/board/boardRules.js
const FODLAN_DEFS = [(() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ด่าน 1 ของโหมด Fodlan "แม่น้ำแอร์มิด" — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage1.js)
//  ป่าธรรมดา + แม่น้ำใหญ่ไหลจากตะวันตกไปตะวันออก (กว้าง 3 ช่อง คดลงกลางแผนที่แล้วขึ้น) แบ่งกระดานเป็นฝั่งเหนือ/ใต้
//  ข้ามแม่น้ำได้ 2 ทางเท่านั้น (ผู้ใช้ตัดสิน): เรือลำใหญ่ 2×3 (ของกลาง ขับไปตามแม่น้ำ) · น้ำแข็ง (Ice Spike) บนแม่น้ำ = สะพาน
//  ผัง (x = 0..13 ซ้าย→ขวา · y = 0..13 เหนือ→ใต้):
//   ~ แม่น้ำ (fd_river — สิ่งกีดขวาง)  # สน (fd_riverpine)  o ต้นไม้ใบกว้าง (fd_riveroak)  L คันโยก (fd_lever)
//   f ป่าทึบ (forest — ซ่อนตัว)  D ท่าเรือ (พื้นธรรมดา — วาดจาก publicInfo)  S จุดเกิด  $ จุดร้านค้า
//  เรือจอดเทียบท่า (มุมบนซ้ายของเรือ 3 กว้าง × 2 สูง): ฝั่งเหนือ (9, 5) · ฝั่งใต้ (3, 6) — ช่องเรือในผังเป็นแม่น้ำ (ชั้น layer ของ stage1.js เปิดให้เดินได้)
const ROWS = [
  "#..o..S......#", // y0
  ".S....ff.#.So.", // y1
  "...$..ff..$..f", // y2
  ".~...o......ff", // y3
  "~~~.#...LDDD~~", // y4  ท่าเรือฝั่งเหนือ + คันโยก
  "~~~~~~...~~~~~", // y5
  "~~~~~~~~~~~~~~", // y6
  "...~~~~~~~~~~.", // y7
  "#.LDDD~~~.....", // y8  ท่าเรือฝั่งใต้ + คันโยก
  "ff....~~......", // y9
  "..o$ff.$..ff.S", // y10
  "....ff..#.f...", // y11
  ".S....o..S.$o.", // y12
  "o....S.......#", // y13
];
const at = (ch) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (c === ch) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    terrain: { fd_river: at("~"), fd_riverpine: at("#"), fd_riveroak: at("o"), fd_lever: at("L") },
    special: { forest: at("f") },
    heal: [],
    spawns: at("S"),
    shopSpots: at("$"),
  },
  // iceBridge = สิ่งกีดขวางที่วางธารน้ำแข็งทับได้ (server/ice.js canLay/layIce) → กลายเป็นสะพานน้ำแข็ง (ชั้น layer ของ stage1.js)
  TERRAIN: {
    fd_river: { name: "แม่น้ำ", icon: "🌊", desc: "แม่น้ำ", iceBridge: true },
  },
  // ท่าเรือ 2 ฝั่ง: ช่องท่า (D) · คันโยก (L) · มุมบนซ้ายของเรือตอนจอด (เรือ 3×2)
  BOAT_W: 3,
  BOAT_H: 2,
  DOCKS: [
    { side: "n", tiles: [[9, 4], [10, 4], [11, 4]], lever: [8, 4], anchor: [9, 5] },
    { side: "s", tiles: [[3, 8], [4, 8], [5, 8]], lever: [2, 8], anchor: [3, 6] },
  ],
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ด่าน 2 ของโหมด Fodlan — เรเมียร์ (ป่าหมอก) · ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md)
//  ป่าสนดำทึบในหมอก · ทางเดินดินคดเคี้ยวผ่านดงสน · หย่อมป่าทึบ (forest — ซ่อนตัว/เดิน 2 ก้าว) ตามทาง
//  # = ต้นสนดำ (fd_pine) · o = หินตะไคร่ (fd_rock) · f = ป่าทึบ · . = พื้น
//  S = จุดเกิด · $ = จุดร้านค้า · P = เสาเวทมืด (ตั้งตอนเข้าด่าน — server/fodlan/stage2.js) · C = กล่องเสบียงจุดแรก
//  ⚠️ P/C เป็นพื้นธรรมดาในผัง (ของบนกระดานลงผ่านชั้น layer ของ stage2.js)
const ROWS = [
  "##f.S.##f.S.f#",
  "#ff...o#f...ff",
  "f..#..#..#..o.",
  "..##.P..ff#...",
  ".f#..f##...C#.",
  ".f..ff#..$..f.",
  "S..#...f#.#..S",
  "f.$#.#.ff....f",
  "..C..#P.##.$..",
  "o#ff...#..f#..",
  "..f.##..#.ff.#",
  ".#.$..f..P..f.",
  "f..#f.C.#...#.",
  "##S..#.S..#S.#",
];
const at = (ch) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (c === ch) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    terrain: { fd_pine: at("#"), fd_rock: at("o") },
    special: { forest: at("f") },
    heal: [],
    spawns: at("S"),
    shopSpots: at("$"),
  },
  TERRAIN: {},
  // ของบนกระดานตอนเข้าด่าน (server/fodlan/stage2.js) — เสาเวทมืด 3 ต้น · กล่องเสบียง 3 กล่อง
  PILLARS: at("P"),
  CRATES: at("C"),
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ด่าน 3 ของโหมด Fodlan "ชายฝั่งเดอร์ดริว" — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage3.js)
//  สมรภูมิใหญ่ริมหาดตอนพลบค่ำ: ทะเลตามขอบ y = 0 (+ แหลมน้ำแถว 1) · หาดทราย แถว 1–3 (พื้นธรรมดา — ทรายเป็นแค่ภาพ) · สนามรบด้านใน
//   ที่กั้นไม้หนา (แนวละ 2 ช่อง) · กองไฟ 4 กอง · เครื่องยิงหิน 2 เครื่อง (ปีกซ้าย/ขวา) · หญ้าแห้ง 4 หย่อม (ติดไฟได้) · ธงทัพกลางสนาม
//  ผัง (x = 0..13 ซ้าย→ขวา · y = 0..13 ทะเล→ใน):  ~ ทะเล  # ที่กั้น  F กองไฟ  C เครื่องยิงหิน  g หญ้าแห้ง  ! ธง  P จุดเกิด  $ จุดร้านค้า
//   y0  ~~~~~~~~~~~~~~
//   y1  ~~....~~....~~
//   y2  ..P........P..
//   y3  ......$.......
//   y4  .##..F..F..##.
//   y5  ...gg....gg...
//   y6  .C.ggg..ggg.C.
//   y7  P..$..!...$..P
//   y8  ..##......##..
//   y9  ....gg..gg....
//   y10 .F..gg.$gg..F.
//   y11 ...##....##...
//   y12 .$..........$.
//   y13 ..P...P....P..
const SEA = [];
for (let x = 0; x < 14; x++) SEA.push([x, 0]);
for (const x of [0, 1, 6, 7, 12, 13]) SEA.push([x, 1]);

module.exports = {
  map: {
    terrain: {
      fd_sea: SEA,
      fd_barricade: [[1, 4], [2, 4], [11, 4], [12, 4], [2, 8], [3, 8], [10, 8], [11, 8], [3, 11], [4, 11], [9, 11], [10, 11]],
      fd_bonfire: [[5, 4], [8, 4], [1, 10], [12, 10]],
      fd_catapult: [[1, 6], [12, 6]],
    },
    special: {
      fd_grass: [
        [3, 5], [4, 5], [3, 6], [4, 6], [5, 6],
        [9, 5], [10, 5], [8, 6], [9, 6], [10, 6],
        [4, 9], [5, 9], [4, 10], [5, 10],
        [8, 9], [9, 9], [8, 10], [9, 10],
      ],
      fd_flag: [[6, 7]],
    },
    heal: [],
    spawns: [[2, 2], [11, 2], [0, 7], [13, 7], [2, 13], [6, 13], [11, 13]],
    shopSpots: [[6, 3], [3, 7], [10, 7], [7, 10], [1, 12], [12, 12]],
  },
  TERRAIN: {
    // สิ่งกีดขวาง (ป้ายชื่อ/ไอคอน — เดิน/ยืนไม่ได้)
    fd_sea: { name: "ทะเล", icon: "🌊" },
    fd_barricade: { name: "ที่กั้นไม้", icon: "🪵" },
    fd_bonfire: { name: "กองไฟ", icon: "🔥" },
    fd_catapult: { name: "เครื่องยิงหิน", icon: "🪨" },
    // ช่องพิเศษ (เดินได้) — ผลอยู่ที่ server/fodlan/stage3.js · fd_fire / fd_ash = ชั้นที่เกิดระหว่างเกม (layer)
    fd_grass: { name: "หญ้าแห้ง", icon: "🌾", desc: "ติดไฟได้" },
    fd_flag: { name: "ธงทัพ", icon: "🚩", desc: "จบตา ยึดธง · ฝ่ายที่ยึดไม่โดนห่าธนู" },
    fd_fire: { name: "ไฟลุก", icon: "🔥", desc: "จบตา เสียหาย 1 + ลุกไหม้ 1" },
    fd_ash: { name: "เถ้าถ่าน", icon: "🌫️", desc: "ไหม้หมดแล้ว" },
  },
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ด่าน 4 ของโหมด Fodlan — เทือกเขาฟาร์กัส (ข้อมูลล้วน · ดู server/fodlan/README.md)
//  ที่ราบบนเขาหิมะ: หน้าผาสูงตลอดขอบไกล (y = 0) · กองหิมะ 3 กองชิดหน้าผา (ตีแล้วหิมะถล่มลงมาตามแนว — server/fodlan/stage4.js)
//  ต้นไม้แห้ง 4 ต้น (ตีแล้วได้ฟืน) · สน/หินหิมะกระจายตามขอบ · แอ่งน้ำแข็งใหญ่จุดเดียว 3×4 (ผู้ใช้สั่ง) มีหินน้ำแข็งก้อนเดียวกลางแอ่ง
//   (ช่องน้ำแข็งทุกช่องจึงหยุดได้ — ทะเลสาบโล่งทั้งผืนช่องกลางจะเป็นแค่ทางไถลผ่าน)
//  กองไฟ 2 กองสุ่มที่ตั้งทุกครั้งที่เข้าด่าน (ชั้นของด่าน — ไม่อยู่ในผังนี้)
//
//        x 0 1 2 3 4 5 6 7 8 9 0 1 2 3
//  y  0    C C C C C C C C C C C C C C      C หน้าผา · S กองหิมะ · D ต้นไม้แห้ง · P สน · R หินหิมะ · B หินน้ำแข็ง
//     1    P P S . @ . . S . @ . S P P      i น้ำแข็ง · @ จุดเกิด · $ จุดร้านค้า
//     2    . . . . . . . . . . . . . .
//     3    . . . . D . $ . . . D . . .
//     4    . R . . . . . . . . . . R .
//     5    . . $ . . R . . . . . . . .
//     6    @ . . . . . . . . . . . . @
//     7    . . . R . . . . i i i . . .
//     8    . . . . . D . . i B i . $ .
//     9    P . . . . . . . i B i . . .
//    10    . P . . . $ . . i i i . . P
//    11    . . D . R . . . . . . . P .
//    12    . . . . . . . . . $ . . . .
//    13    . . @ . . . . @ . . . @ . .
module.exports = {
  map: {
    terrain: {
      fd_snowcliff: Array.from({ length: 14 }, (_, x) => [x, 0]),
      fd_snowpile: [[2, 1], [7, 1], [11, 1]],
      fd_deadwood: [[4, 3], [10, 3], [5, 8], [2, 11]],
      fd_snowpine: [[0, 1], [1, 1], [12, 1], [13, 1], [0, 9], [1, 10], [13, 10], [12, 11]],
      fd_snowrock: [[1, 4], [12, 4], [5, 5], [3, 7], [4, 11]],
      fd_frostrock: [[9, 8], [9, 9]],
    },
    special: {
      ice: [[8, 7], [9, 7], [10, 7], [8, 8], [10, 8], [8, 9], [10, 9], [8, 10], [9, 10], [10, 10]],
    },
    heal: [],
    spawns: [[4, 1], [9, 1], [0, 6], [13, 6], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[6, 3], [2, 5], [12, 8], [5, 10], [9, 12]],
  },
  TERRAIN: {},
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ด่าน 5 ของโหมด Fodlan — หลุมศพศักดิ์สิทธิ์ (area 44) · ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md)
//  ห้องโถงหินยาวใต้อาราม: ขอบไกล (y = 0) = แท่นขั้นบันได + บัลลังก์ผู้ให้กำเนิด (2 ช่องกลาง) · ทางเดินกลาง x 4–9 ทอดยาวมาถึงทางเข้า (y = 13)
//  บัลลังก์หินเรียงสองแถวขนาบทางเดิน (x 3 / 10 — หันเข้าทางเดิน) · เสาหินแถวนอก (x 1 / 12) · แท่นศิลาตรา 4 แท่นกลางทางเดิน
//   y\x 0 1 2 3 4 5 6 7 8 9 10 11 12 13
//    0  . . . . . . . . . . .  .  .  .
//    1  . I . . . . H H . . .  .  I  .      H = บัลลังก์ผู้ให้กำเนิด (เดินได้)
//    2  . . $ . . . . . . . .  $  .  .      I = เสาหิน · T = บัลลังก์หิน (สิ่งกีดขวาง)
//    3  . . . T . . . . . . T  .  .  .      C = แท่นศิลาตรา (เดินได้) · S = จุดเกิด · $ = จุดร้านค้า
//    4  S I . . . . . . . . .  .  I  S
//    5  . . . T . C . . C . T  .  .  .
//    6  . . . . . . . $ . . .  .  .  .
//    7  . I . T . . . . . . T  .  I  .
//    8  . . . . . . . . . . .  .  .  .
//    9  . . . T . C . . C . T  .  .  .
//   10  S I . . . . $ . . . .  .  I  S
//   11  . . . T . . . . . . T  $  .  .
//   12  . . . . . . . . . . .  .  .  .
//   13  . . S . . . . S . . .  S  .  .
module.exports = {
  map: {
    terrain: {
      fd_throne: [[3, 3], [3, 5], [3, 7], [3, 9], [3, 11], [10, 3], [10, 5], [10, 7], [10, 9], [10, 11]],
      fd_tombpillar: [[1, 1], [1, 4], [1, 7], [1, 10], [12, 1], [12, 4], [12, 7], [12, 10]],
    },
    special: {
      fd_holythrone: [[6, 1], [7, 1]],
      fd_crestpad: [[5, 5], [8, 5], [5, 9], [8, 9]],
    },
    heal: [],
    spawns: [[0, 4], [13, 4], [0, 10], [13, 10], [2, 13], [7, 13], [11, 13]],
    shopSpots: [[2, 2], [11, 2], [7, 6], [6, 10], [11, 11]],
  },
  TERRAIN: {
    fd_holythrone: { name: "บัลลังก์ผู้ให้กำเนิด", icon: "👑", desc: "จบตา ได้ชีพจรเทพ (ครั้งเดียวต่อแมตช์)" },
    fd_crestpad: { name: "แท่นศิลาตรา", icon: "💠", desc: "แสงเขียวเรือง แต้มสกิล +1" },
  },
};
  return module.exports; })()];
[4, 3, 7, 6, 1].forEach((src, i) => {
  const def = FODLAN_DEFS[i];
  Object.assign(TERRAIN_INFO, def.TERRAIN || {});
  MAPS[FODLAN_AREA + i] = def.map
    ? buildMap({ ...def.map, area: FODLAN_AREA + i, name: FODLAN_NAMES[i] })
    : { ...MAPS[src], area: FODLAN_AREA + i, name: FODLAN_NAMES[i] };
});
const isFodlanArea = (area) => Number(area) >= FODLAN_AREA && Number(area) < FODLAN_AREA + FODLAN_STAGES;

// ---------- Eos (GRID_PLAN §8.6) ----------
//  area 45 = สนาม Eos แผนที่เดียว 32×32 (ตัวคุมกลางใช้ของ Fodlan เป็น "ด่าน 6" — server/fodlan.js · กติกา server/fodlan/stage6.js)
const EOS_AREA = FODLAN_AREA + FODLAN_STAGES;
const EOS_DEF = (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // สนาม Eos (GRID_PLAN §8.6 — เดิมชื่อ Lucid) — ผังกระดาน 32×32 + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage6.js)
//  Eos ใช้ตัวคุมกลางของ Fodlan เป็น "ด่าน 6" ของโลก "eos" (server/fodlan.js) — ไม่หมุนด่าน แผนที่เดียวทั้งแมตช์
//  ผังสร้างด้วย value noise ตามภูมิศาสตร์ Lucis ใน FFXV (ผู้ใช้สั่ง 2026-11-09 — ต้องเป็นสภาพแวดล้อมที่สมจริง ไม่ใช่บล็อกสี่เหลี่ยม)
//   เหนือ = นครหลวง Insomnia (กำแพง ตึกหลายขนาด ไฟถนน) · ตะวันตก = Cleigne (ทะเลสาบ + คอกโชโกโบะริมทะเลสาบ) · กลาง-ตะวันออก = Duscae (ป่า + คอกโชโกโบะ Wiz)
//   ตะวันออกเฉียงใต้ = Leide (ทะเลทราย + อู่ Hammerhead) · ตะวันตกเฉียงใต้ = เมืองน้ำ Altissia ริมทะเล (คลองโค้ง สะพาน)
//   ถนนกว้าง 2 ช่อง (ขั้นบันไดตามแนวทแยง = 3) คดเคี้ยวเป็นวงรอบกลางแผนที่ + ทางแยกไปทั้ง 3 เมือง (รถ 2×2 วิ่งถึงกันหมด — tests/eos.test.js)
//   สคริปต์สร้าง: Claude (value noise · seed คงที่) — แก้ผังด้วยมือได้ แต่ต้องรันเทสต์ Eos ทุกครั้ง
//  ผัง (x = 0..31 ซ้าย→ขวา · y = 0..31 เหนือ→ใต้):
//   . หญ้า  = ถนน (fd_eos_road)  p ลานเมือง (fd_eos_plaza)  d ทราย (fd_eos_sand)  b สะพาน (fd_eos_bridge)  k คอกโชโกโบะ (fd_eos_stable)
//   U ป้อมปืนบนกำแพง Insomnia (ขั้น 3)  V คันโยกสะพาน Altissia  Q แท่นโดม Insomnia  Z แผงไฟเมือง  (สิ่งกีดขวาง — ขั้น 2 ปั่นป่วน)
//   F ป่าทึบ (fd_eos_forest — กติกาเท่า forest)  s น้ำตื้น (fd_eos_shallow — กติกาเท่า shallow)  X เสายึดพื้นที่
//   B ตึก  W กำแพงเมือง  L เสาไฟถนน  T ต้นไม้  R หิน  ~ น้ำลึก  c คลอง  P ปั๊มน้ำมัน  G อู่ซ่อมรถ  (สิ่งกีดขวาง)
const ROWS = [
  "T..B.BT.WBBBBBp==pBBBBBW..T..ss~", // y0
  "...BpB..WBBBppL==LppBBBW....sss~", // y1
  ".L.p.p..WpppQpp==ppppBBW.L..ss..", // y2 (ลานรอบเสา Insomnia — ผู้ใช้: เสาโดนตึกบัง)
  "...p.p..WBpppBp==ppXppBW....p.T.", // y3
  "..======ppppLpp==ppLpppp===.....", // y4
  "B..=..pBWBBpppp==ppppBBW..=..L..", // y5
  "B..=.pppWpppBBp==pBpZppWT.=.....", // y6
  "T..=..LTWWppppL==LppppWW..=..T..", // y7
  ".T.=.....WWpWUW==WUWpWW..L=.....", // y8
  "...=...==============.....=...T.", // y9
  "...========================.....", // y10
  "...======.DpBp...TF========F....", // y11
  "...==~~~s..kk....TFFFTTF=====...", // y12
  "..===~~~~ssk..LTT...F.HFU=====..", // y13
  "..===~~~~~~s....TT...FTT..F===..", // y14
  "..==~~~~~~~sppp...FkkTTX....==..", // y15
  "..==~~~~~~~spUp.F.FkkTTFFF..==..", // y16
  ".===~~~~~~sXppp...T..TFFFTF===..", // y17
  ".===ss~~ssspppp.F..T..FT.FF===..", // y18
  ".==.ssssss.pppp.FFFFTFFFTFF==...", // y19
  ".===............FFFFF......==..d", // y20
  ".======.......=======..ddd===ddd", // y21
  "..===========================ddd", // y22
  ".....===========...=========dddd", // y23
  ".....===...........dddd====pppBB", // y24
  ".ZUpL===ppLpV.....ddddpp====pDBB", // y25
  ".Bppcp=pBpbpL.....ddddpUp====pGG", // y26
  "~~pXcpppppccp.....RddXpppp===pGG", // y27 (ลานริมทะเลรอบเสา Altissia — PVE 2026-11-10)
  "~~pp~bpppppcb....dddddLpppp===pL", // y28
  "~~~~~cpppppcp....dddddpBBpp===pU", // y29
  "~~~~~~cpSpcBB....ddddddppZpP==pL", // y30
  "~~~~~~~~ppcpp...ddd..dddLpppPppp", // y31
];
const COLS = 32;
// ขั้น 4 (เดินทาง + เก็บของ — GRID_PLAN §8.6 · ตำแหน่ง Claude เลือก): รางรถไฟพาดแผนที่แถว y = 20 (ตัดผ่านป่า = ป่าโล่งตามราง · ทางข้ามถนนคงถนนไว้)
const RAIL_Y = 20;
const STATIONS = [[2, 19], [29, 19]];                // ชานชาลา ตะวันตก (Cleigne) · ตะวันออก (Leide) — ยืนตอนรถไฟผ่าน = ไปอีกฝั่ง
const TUNNELS = [[[6, 4], [0, 18]], [[14, 12], [20, 31]]]; // ปากอุโมงค์เป็นคู่: เนินเขาเหนือ ↔ ริมทะเลสาบ · ทุ่ง Duscae ↔ ทะเลทรายใต้
const DOCKS = [[5, 26], [12, 28], [9, 31]];          // ท่าเรือกอนโดลา Altissia (ลานริมคลอง)
const CAMPS = [[1, 13], [29, 12], [15, 24], [4, 6], [30, 6]]; // จุดตั้งแคมป์ (หินเรืองแสง) · 2 จุดหลังเพิ่ม 2026-11-12 (ป่าเหนือฝั่งตะวันตก/ตะวันออก)
const FISH = [[12, 14], [10, 19], [12, 16]];         // จุดตกปลาริมทะเลสาบ Cleigne
// อาวุธจักรพรรดิ 13 แห่ง (ผู้ใช้สั่ง 2026-11-12 — เดิม 3) · ลำดับ = eosArms.ARMS · ตำแหน่ง Claude เลือก (กระจายทั่วแผนที่)
const TOMBS = [[1, 6], [30, 6], [18, 30], [18, 12], [2, 23], [24, 1], [25, 16], [7, 2], [23, 9], [17, 23], [19, 18], [14, 15], [28, 10]];           // สุสานราชวงศ์ (สิ่งกีดขวาง — ยืนติดแล้วเปิด)
// รถรางเชื่อมทุกโซน (ผู้ใช้สั่ง 2026-11-11 "รถรางรถไฟสาย ที่เชื่อมสถานีแต่ละเมือง" — ตำแหน่ง Claude เลือก ใกล้เสาโซนละ 1 ป้าย)
//  ลำดับ = วงรอบของสาย (client วาดรางระหว่างป้ายที่ติดกัน — client/src/board/fodlan/stage6.js TRAM_STOPS ต้องตรงกัน)
const TRAMS = [
  { zone: "insomnia", at: [17, 4] }, { zone: "duscae", at: [27, 15] }, { zone: "hammerhead", at: [25, 27] },
  { zone: "altissia", at: [4, 24] }, { zone: "lake", at: [12, 19] },
];
// ป้อมปืนประจำเสา (ผู้ใช้สั่ง 2026-11-11 — "U" นอก Insomnia ข้างเสาโซนละ 1 ป้อม): ยิงเองต้นเทิร์นเมื่อเสาโซนนั้นถูกยึด · ยืนติดยิงเองได้ · มอนทุบพังได้ ซ่อม/ก่อใหม่ได้
const at = (ch) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (c === ch) out.push([x, y]); }));
  return out;
};
const not = (list, drop) => list.filter(([x, y]) => !drop.some(([a, b]) => a === x && b === y));
const RAIL = Array.from({ length: COLS }, (_, x) => [x, RAIL_Y]);
const P4 = [...STATIONS, ...TUNNELS.flat(), ...DOCKS, ...CAMPS, ...FISH, ...TRAMS.map((t) => t.at)];

module.exports = {
  map: {
    cols: COLS,
    rows: ROWS.length,
    terrain: {
      fd_eos_bldg: at("B"), fd_eos_wall: at("W"), fd_eos_lamp: at("L"), fd_eos_tree: at("T"), fd_eos_rock: at("R"),
      fd_eos_water: at("~"), fd_eos_canal: at("c"), fd_eos_pump: at("P"), fd_eos_garage: at("G"),
      fd_eos_pillar: at("X"), // = PILLARS ด้านล่าง
      fd_eos_lever: at("V"), fd_eos_domecore: at("Q"), fd_eos_switch: at("Z"), fd_eos_turret: at("U"),
      fd_eos_tomb: TOMBS,
      // ของประจำเมือง (2026-11-12 — server/fodlan/eosTowns.js): S ศาลเทพธิดา Altissia · D ร้านอาหาร (Hammerhead + หมู่บ้านทะเลสาบ) · H บ้านฟาร์มโชโกโบะ Duscae
      fd_eos_shrine: at("S"), fd_eos_diner: at("D"), fd_eos_ranch: at("H"),
    },
    special: {
      fd_eos_road: not(at("="), P4), fd_eos_plaza: not(at("p"), P4), fd_eos_sand: not(at("d"), P4), fd_eos_bridge: at("b"), fd_eos_stable: at("k"),
      fd_eos_forest: not(at("F"), [...RAIL, ...P4]), fd_eos_shallow: at("s"),
      fd_eos_station: STATIONS, fd_eos_tunnel: TUNNELS.flat(), fd_eos_dock: DOCKS, fd_eos_camp: CAMPS, fd_eos_fish: FISH,
      fd_eos_tram: TRAMS.map((t) => t.at),
    },
    heal: [[7, 28], [8, 28], [7, 29], [8, 29]], healKind: "fountain", // อ่างน้ำพุ Altissia 2×2 (จบตา เลือด +1 · client วาดอ่าง+น้ำพุแทนเครื่องหมายจุดฟื้นฟู)
    // จุดเกิด 8 จุดกระจายทุกโซน (นครหลวง · เนินเขา · ป่าเหนือ · ฝั่งทะเลสาบ · ป่าตะวันออก · ทะเลทราย · เมืองน้ำ · ที่รกร้าง)
    spawns: [[3, 5], [28, 4], [11, 4], [1, 9], [31, 13], [14, 26], [23, 30], [31, 21]],
    shopSpots: [[19, 6], [24, 28], [9, 26], [15, 15], [24, 18], [26, 3], [5, 6]],
  },
  TERRAIN: {
    fd_eos_road: { name: "ถนน", icon: "🛣️" },
    // กติกาเดียวกับ forest / shallow เดิม (ชื่อของ Eos เอง — client วาดพื้นแบบกลืนกันทั้งผืน)
    fd_eos_forest: { name: "ป่าทึบ", icon: "🌲", cost: 2, evade: 20, bush: true },
    fd_eos_shallow: { name: "น้ำตื้น", icon: "💧", cost: 2 },
    fd_eos_plaza: { name: "ลานเมือง", icon: "🏙️" },
    fd_eos_sand: { name: "ทราย", icon: "🏜️" },
    fd_eos_bridge: { name: "สะพาน", icon: "🌉" },
    fd_eos_stable: { name: "คอกโชโกโบะ", icon: "🐤" },
    fd_eos_car: { name: "รถ", icon: "🚗" },           // ชั้น layer: ช่องรถ (ยืนบนรถ = นั่งรถ)
    fd_eos_chocobo: { name: "โชโกโบะ", icon: "🐤" },   // ชั้น layer: ช่องที่โชโกโบะยืน (จบตาบนช่องนี้ = ขึ้นขี่)
    fd_eos_daemon: { name: "ปีศาจ", icon: "👹" },
    fd_eos_pillar: { name: "เสาคริสตัล", icon: "🔷" },
    // น้ำลึก/คลองที่ขวดน้ำแข็ง (ขั้น 3) แช่ได้ → สะพานน้ำแข็งชั่วคราว (server/ice.js layIce bridge · stage6 layer)
    fd_eos_water: { name: "น้ำลึก", icon: "🌊", iceBridge: true },
    fd_eos_canal: { name: "คลอง", icon: "🌊", iceBridge: true },
    fd_eos_lever: { name: "คันโยกสะพาน", icon: "🔗" },
    fd_eos_domecore: { name: "แท่นโดม", icon: "🛡️" },
    fd_eos_switch: { name: "แผงไฟเมือง", icon: "💡" },
    fd_eos_bridgeup: { name: "สะพานยก", icon: "🌉" },   // ชั้น layer: สะพานที่ยกขึ้น (เดินผ่านไม่ได้)
    fd_eos_barrier: { name: "โดมกำแพงเวท", icon: "🛡️" }, // ชั้น layer: ประตูเมืองที่โดมปิด
    fd_eos_wreck: { name: "ซากรถ", icon: "🚙" },        // ชั้น layer: ซากรถที่ผลักได้
    fd_eos_turret: { name: "ป้อมปืน", icon: "🔫" },
    fd_eos_barrel: { name: "ถังน้ำมัน", icon: "🛢️" },     // ชั้น layer (ขั้น 3)
    fd_eos_crystal: { name: "หินพลังเวท", icon: "💎" },   // ชั้น layer (ขั้น 3)
    fd_eos_mob: { name: "ศัตรู", icon: "👾" },
    fd_eos_chest: { name: "หีบสมบัติ", icon: "🎁" },
    fd_eos_barricade: { name: "กำแพงไม้", icon: "🧱" }, // ชั้น layer: กำแพงชั่วคราว (ไอเทมร้าน — PVE รอบสี่)  // ชั้น layer: หีบสมบัติ (ตีเปิด — PVE 2026-11-10)
    // ขั้น 4
    fd_eos_station: { name: "ชานชาลา", icon: "🚉" },
    fd_eos_tunnel: { name: "อุโมงค์", icon: "🕳️" },
    fd_eos_dock: { name: "ท่ากอนโดลา", icon: "🛶" },
    fd_eos_camp: { name: "แคมป์", icon: "🏕️" },
    fd_eos_fish: { name: "จุดตกปลา", icon: "🎣" },
    fd_eos_tram: { name: "ป้ายรถราง", icon: "🚋" },
    fd_eos_tomb: { name: "สุสานราชวงศ์", icon: "⚱️" },
    fd_eos_shrine: { name: "ศาลเทพธิดา", icon: "⛩️" },
    fd_eos_diner: { name: "ร้านอาหาร", icon: "🍽️" },
    fd_eos_ranch: { name: "บ้านฟาร์มโชโกโบะ", icon: "🐤" },            // ชั้น layer: ทหารเหล็ก / สัตว์ยักษ์     // ชั้น layer: ปีศาจ (สิ่งกีดขวางที่ตีได้ — stage6 objects)
  },
  // โซน (สี่เหลี่ยมรวมขอบ [x0, y0, x1, y1]) — เมืองที่มีไฟถนน = ปีศาจเข้าไม่ได้ · ใช้เลือกเสียงบรรยากาศฝั่ง client ด้วย
  ZONES: [
    { id: "insomnia", name: "Insomnia", rect: [8, 0, 23, 8], town: true },
    { id: "hammerhead", name: "Hammerhead", rect: [24, 24, 31, 31], town: true },
    { id: "altissia", name: "Altissia", rect: [0, 24, 12, 31], town: true },
    { id: "lake", name: "Cleigne", rect: [0, 11, 12, 21] },
    { id: "duscae", name: "Duscae", rect: [13, 11, 27, 21] },
    { id: "forest", name: "Duscae", rect: [24, 0, 31, 9] },
    { id: "desert", name: "Leide", rect: [13, 20, 31, 31] },
    { id: "wild", name: "Eos", rect: [0, 0, 31, 31] },
  ],
  // รถ 3 คัน (ผู้ใช้สั่ง — ภาพ car1–3) ขนาด 2×2 บนถนน — มุมบนซ้ายตอนเริ่ม: Insomnia · Hammerhead · Altissia
  CAR_SIZE: 1, // ผู้ใช้สั่ง 2026-11-09: รถ 1 ช่องแบบม้า (เดิม 2×2)
  CARS: [[15, 5], [27, 28], [5, 23]],
  // เสายึดพื้นที่ 5 ต้น (โซนละ 1 — ผู้ใช้สั่ง 2026-11-09: ชนะด้วยแต้ม 20) · สิ่งกีดขวาง fd_eos_pillar (ร่ายพิธีจากช่องติดเสา)
  PILLARS: [
    { zone: "insomnia", at: [19, 3] }, { zone: "hammerhead", at: [21, 27] }, { zone: "duscae", at: [23, 15] },
    { zone: "lake", at: [11, 17] }, { zone: "altissia", at: [3, 27] },
  ],
  // ขั้น 2 (ปั่นป่วน): แผงไฟของแต่ละเมือง · ซากรถเริ่มต้น (ริมทาง — ผลักลงถนนเพื่อปิดทางได้)
  SWITCHES: [{ zone: "insomnia", at: [20, 6] }, { zone: "hammerhead", at: [25, 30] }, { zone: "altissia", at: [1, 25] }],
  WRECKS: [[9, 12], [30, 15], [19, 24]],
  // ขั้น 3 (โจมตี): ถังน้ำมันที่ปั๊ม Hammerhead · หินพลังเวท 4 ก้อน (ธาตุสุ่มทุกครั้งที่เกิด) · บ้านของสัตว์ยักษ์ในป่า Duscae
  BARRELS: [[26, 29], [24, 30], [28, 24]],
  CRYSTALS: [[5, 8], [14, 18], [27, 5], [17, 28]],
  BEAST_HOME: [17, 17],
  // โชโกโบะ 4 ตัว (คอกละ 2): คอก Wiz ในป่า Duscae · คอกริมทะเลสาบ Cleigne
  CHOCOBOS: [[19, 15], [20, 16], [11, 12], [12, 12]],
  RAIL_Y, RAIL, STATIONS, TUNNELS, DOCKS, CAMPS, FISH, TOMBS, TRAMS,
};
  return module.exports; })();
Object.assign(TERRAIN_INFO, EOS_DEF.TERRAIN || {});
MAPS[EOS_AREA] = buildMap({ ...EOS_DEF.map, area: EOS_AREA, name: "Eos" });
const isEosArea = (area) => Number(area) === EOS_AREA;

// ---------- Nautilus (GRID_PLAN §8.9) ----------
//  area 46–51 = ชั้นใต้ทะเล 1–5 + ชั้น 6 ทะเลข้อมูลจินตภาพ (ชั้น 5 ครบ 3 เทิร์นแล้วกลายร่าง — ผู้ใช้ 2026-11-19) (ตัวคุมกลางใช้ของ Fodlan เป็น "ด่าน 7–11" — server/fodlan.js · กติกา server/fodlan/stage7–11.js)
//  ลำดับตายตัว 46 → 47 → 48 → 49 → 50 (ไม่สุ่ม) · ผังอยู่ที่ server/fodlan/map7–11.js (ข้อมูลล้วน)
const NAUTILUS_AREA = EOS_AREA + 1;
const NAUTILUS_STAGES = 6;
const NAUTILUS_NAMES = ["แนวปะการังแสงรำไร", "สุสานเรือรบ", "หุบปล่องเพลิง", "นครบาดาลที่สาบสูญ", "ห้วงเหวไร้แสง", "ทะเลข้อมูลจินตภาพ"]; // ชื่อไทยของผู้ใช้สั่ง 2026-11-19 · ชั้น 6 [Claude]
//  require เขียนเป็นสตริงตรงๆ เหมือน FODLAN_DEFS (scripts/gen-board-rules.js)
const NAUTILUS_DEFS = [(() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 1 "แนวปะการัง" −30 ม. (area 46 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage7.js)
//  ผู้ใช้สั่ง 2026-11-19: "ต้องเป็นภูมิประเทศจริง ไม่ใช่เอาของชิ้นเดิมวางกระจาย" → แบ่งโซนภูมิศาสตร์ (ภาพ client/src/board/fodlan/reef.js):
//   เหนือ    = สันแนวปะการัง (W กำแพงหินปะการัง มีช่องผ่าน) + อ่าวทรายท่าจอดเรือ Nautilus (N 6×2 — ขั้น 3 เรือจอด = ร้านค้า/เติมอากาศ)
//   ตะวันตก  = ป่าสาหร่ายเคลป์ (k เดินได้ หลบหลีก · B หินก้อนโต)
//   กลาง     = ลากูนทราย · ร่องกระแสน้ำไหลไปตะวันออก (> แถว 7–8) · ทุ่งหญ้าทะเล (g) · หอยมุกยักษ์ (m) · ฟองอากาศ (h)
//   ตะวันออก = สวนปะการัง (c หลบหลีก · B ปะการังสมอง)
//   ตะวันออกเฉียงใต้ = ซุ้มหินโค้ง (A) ล้อมถ้ำเล็ก ทางเข้าบน (x18) และล่าง (x17) · ฟองอากาศในถ้ำ
//   ใต้      = ขอบผาดิ่งสู่ห้วงลึก (l) · หลุมน้ำเงิน (H) มุมตะวันตกเฉียงใต้
//  ร้านค้า: ไม่ใช้แผงร้านเดิม (ผู้ใช้: "ไม่เข้าเลย") — ร้าน = เรือ Nautilus ที่ท่าจอด (ขั้น 3) · shopSpots ว่าง
//   x  01234567890123456789
const ROWS = [
  "WWWW...NNNNNN...WWWW", // y0   สันปะการัง · อ่าวท่าจอด
  "WWc..S.NNNNNN.S..cWW", // y1
  "Wk.g...........g.ccW", // y2
  "kkk.ggg.......g.cBcc", // y3
  "kkBk......m.....ccc.", // y4   หอยมุก
  "Sk.kk..gg....c.cBc.S", // y5
  "kkk.k.........ccc.c.", // y6
  "k.k>>>>>>>>>>>>..c..", // y7   ร่องกระแสน้ำ →
  "kk.>>>>>>>>>>>>....c", // y8
  ".kk.k...h..gg.......", // y9   ฟองอากาศ
  "k.Bk....gg...m...A.A", // y10  หอยมุก · ซุ้มหิน (ทางเข้าบน x18)
  ".kk..........S..A..A", // y11
  "..lll.S..g......Ah.A", // y12  ถ้ำ (ฟองอากาศ x17)
  ".HHH.l.........AA.AA", // y13  หลุมน้ำเงิน · ทางออกถ้ำล่าง x17
  "lHHHl.ll.......g....", // y14
  "llHlllllllS.llllllll", // y15  ขอบผา
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 20, rows: 16,
    terrain: { fd_nt_reefwall: at("W"), fd_nt_boulder: at("B"), fd_nt_arch: at("A"), fd_nt_bluehole: at("H") },
    special: { fd_nt_kelp: at("k"), fd_nt_coral: at("c"), fd_nt_seagrass: at("g"), fd_nt_current: at(">"), fd_nt_ledge: at("l"), fd_nt_clam: at("m") },
    heal: at("h"), healKind: "fd_nt_bubble",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_reefwall: { name: "สันแนวปะการัง", icon: "🪸" },
    fd_nt_boulder: { name: "ปะการังสมอง", icon: "🪨" },
    fd_nt_arch: { name: "ซุ้มหิน", icon: "🪨" },
    fd_nt_bluehole: { name: "หลุมน้ำเงิน", icon: "🕳️" },
    fd_nt_kelp: { name: "ป่าเคลป์", icon: "🌿", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_coral: { name: "สวนปะการัง", icon: "🪸", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_seagrass: { name: "หญ้าทะเล", icon: "🌱" },
    fd_nt_current: { name: "กระแสน้ำ", icon: "🌊" },
    fd_nt_ledge: { name: "ขอบผา", icon: "⬇️" },
    fd_nt_clam: { name: "หอยมุกยักษ์", icon: "🦪" },
    fd_nt_bubble: { name: "ฟองอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  // ท่าจอดเรือ Nautilus (ขั้น 3): มุมบนซ้าย + ขนาด
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 2 "ซากเรือรบ" −200 ม. (area 47 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · กติกา server/fodlan/stage8.js + ntWreck.js · ภาพ client/src/board/fodlan/wreck.js)
//  ภูมิประเทศ (ผู้ใช้สั่ง: เป็นภูมิศาสตร์จริง ไม่ใช่ของวางกระจาย): เรือรบยักษ์ลำเดียวหักกลางลำ จมนอนบนพื้นตะกอน
//   ตะวันตกเฉียงเหนือ = ส่วนหัวเรือ (H ตัวเรือเหล็ก · ห้องในเรือดาดฟ้าผุ d · ห้องอากาศค้าง h · ปืนใหญ่ข้างกราบ C) ประตูกั้นน้ำตะวันออก (D x7 y5) + ใต้ (D x5 y7)
//   ตะวันออกเฉียงใต้ = ส่วนท้ายเรือ (ห้องเครื่อง) ประตูบน (x16 y9) · ตะวันตก (x12 y11) · ใต้ (x15 y13)
//   กลาง = ทุ่งซากระหว่างสองท่อน (X เศษซาก เดิน 2 ก้าว · T หีบสมบัติ · K ถังดินปืนที่หกจากคลังกระสุน)
//   ปั้นจั่นรอกเก่า (P เสา) แขวนลังสินค้าเหนือทางเข้าห้องเรือ 3 จุด: หน้าประตูหัวเรือตะวันออก · หน้าประตูหัวเรือใต้ · หน้าประตูท้ายเรือตะวันตก
//   ตะวันตก = เสากระโดงหลักล้มขวางแถว 8 (M) · ตะวันออกเฉียงเหนือ = สมอยักษ์ปักพื้น (a) + กว้านโซ่สมอ (w)
//   รูปลาไหลมอเรย์ (E = ผนังเรือที่มีรู) 4 จุดรอบซาก · พื้นตะกอนหนา (s) เป็นแอ่งรอบซาก · ท่าจอด Nautilus กลางบน (N)
//  ร้านค้า = เรือ Nautilus (shopSpots ว่าง)
//   x  01234567890123456789
const ROWS = [
  ".......NNNNNN.......", // y0
  "..S....NNNNNN....S..", // y1
  ".....ss......ss.....", // y2
  ".HHEHHHHP..X....a...", // y3   หัวเรือ · รูปลาไหล (x3) · ปั้นจั่น 1 (x8 → ลัง x8–9 y4–5) · สมอ
  ".HddCddH..X.X..wa...", // y4   กว้านโซ่สมอ (x15)
  "SHdhdddD..XXKK....S.", // y5   ห้องอากาศ (x3) · ประตูตะวันออก (x7) · ถังดินปืน
  ".HddCddE...X.KT.....", // y6   รูปลาไหล (x7) · หีบ
  ".HHHHDHH..........ss", // y7   ประตูใต้ (x5)
  "MMMMM..P.X..X.......", // y8   เสากระโดงล้ม · ปั้นจั่น 3 (x7 → ลัง x5–6 y8–9)
  "....T....XXPEHHHDHHH", // y9   ปั้นจั่น 2 (x11 → ลัง x10–11 y10–11) · รูปลาไหล (x12) · ท้ายเรือ · ประตูบน (x16)
  "..ss..K..X..HddddCdH", // y10  ถังดินปืน
  "S......K.T..DddhdddH", // y11  ประตูตะวันตก (x12) · ห้องอากาศ (x15)
  "...X........HddCdddH", // y12
  "..XX..S...KKHHHDHHEH", // y13  ถังดินปืน · ประตูใต้ (x15) · รูปลาไหล (x18)
  ".ss.......ss.....S..", // y14
  "....ss........ss....", // y15
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 20, rows: 16,
    terrain: {
      fd_nt_hull: at("H"), fd_nt_cannon: at("C"), fd_nt_mast: at("M"), fd_nt_anchor: at("a"),
      fd_nt_eelhole: at("E"), fd_nt_winch: at("w"), fd_nt_crane: at("P"), fd_nt_keg: at("K"),
    },
    special: { fd_nt_deck: at("d"), fd_nt_debris: at("X"), fd_nt_chest: at("T"), fd_nt_silt: at("s"), fd_nt_door: at("D") },
    heal: at("h"), healKind: "fd_nt_airpocket",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_hull: { name: "ตัวเรือเหล็ก", icon: "⚓" },
    fd_nt_cannon: { name: "ปืนใหญ่เก่า", icon: "💣" },
    fd_nt_mast: { name: "เสากระโดงล้ม", icon: "🪵" },
    fd_nt_anchor: { name: "สมอยักษ์", icon: "⚓" },
    fd_nt_eelhole: { name: "รูปลาไหลมอเรย์", icon: "🐍" },
    fd_nt_winch: { name: "กว้านโซ่สมอ", icon: "⛓️" },
    fd_nt_crane: { name: "ปั้นจั่นรอก", icon: "🏗️" },
    fd_nt_keg: { name: "ถังดินปืน", icon: "🛢️" },
    fd_nt_deck: { name: "ดาดฟ้าผุ", icon: "🟫", desc: "เดิน 2 ก้าว", cost: 2 },
    fd_nt_debris: { name: "ซากเรือ", icon: "🪵", desc: "เดิน 2 ก้าว", cost: 2 },
    fd_nt_chest: { name: "หีบสมบัติ", icon: "🧰" },
    fd_nt_silt: { name: "ตะกอน", icon: "🟤" },
    fd_nt_door: { name: "ประตูกั้นน้ำ", icon: "🚪" },
    fd_nt_airpocket: { name: "ห้องอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
    // ช่องที่เกิดระหว่างเกม (ntWreck.layer)
    fd_nt_doorshut: { name: "ประตูกั้นน้ำ (ปิด)", icon: "🚪" },
    fd_nt_collapse: { name: "ตัวเรือถล่ม", icon: "🧱" },
    fd_nt_cargo: { name: "ลังสินค้าแตก", icon: "📦", desc: "เดิน 2 ก้าว", cost: 2 },
    fd_nt_mound: { name: "เนินตะกอน", icon: "🟤", desc: "เดิน 2 ก้าว", cost: 2 },
  },
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
  // ห้องในเรือ (ประตู + พื้นในห้อง) · ปั้นจั่น (เสา + มุมบนซ้ายของลัง 2×2) · รูปลาไหล — ntWreck.js ใช้
  ROOMS: [
    { id: "bow", doors: [[7, 5], [5, 7]], box: [2, 4, 6, 6] },
    { id: "stern", doors: [[16, 9], [12, 11], [15, 13]], box: [13, 10, 18, 12] },
  ],
  CRANES: [
    { id: 1, post: [8, 3], area: [8, 4] },
    { id: 2, post: [11, 9], area: [10, 10] },
    { id: 3, post: [7, 8], area: [5, 8] },
  ],
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 3 "ปล่องภูเขาไฟใต้ทะเล" −1,000 ม. (area 48 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage9.js · ลูกเล่น ntVents.js)
//  พื้นทะเลภูเขาไฟจริง แบ่งโซนภูมิศาสตร์ (ภาพ client/src/board/fodlan/vents.js) — ชั้นแรกที่มืด (เห็นแค่ระยะเดิน + ทีม + แสงลาวา):
//   ตะวันตกเฉียงเหนือ = ที่ราบบะซอลต์เย็น (C เสาหินบะซอลต์หกเหลี่ยม · ฟองอากาศ h) + หินลาวาค้างขอบที่ราบ (o)
//   เหนือกลาง        = ท่าจอดเรือ Nautilus (N 6×2 — เรือจอด = ร้านค้า/เติมอากาศ)
//   ตะวันออกเฉียงเหนือ = ทุ่งปล่องควันดำ (V) ล้อมด้วยดงหนอนท่อ (w ซ่อนตัว/หลบหลีก) ที่กินความร้อนจากปล่อง
//   กลาง             = แอ่งปากปล่อง (caldera): ทะเลสาบลาวา (L) · รอยแยกลาวาเรือง (f) แผ่ออกเป็นแฉก · หินลาวาบนขอบแอ่ง (o)
//   ตะวันตก          = สันลาวาหมอน (P) เป็นแนวเฉียง มีช่องผ่าน · ปล่องควันดำโดดเดี่ยว
//   ตะวันออก         = ปล่องแรงดัน (p) บนพื้นหินร้อน + ปล่องควันดำ
//   ตะวันตกเฉียงใต้   = ลาดเถ้าภูเขาไฟ (a เดิน 2 ก้าว)
//   ใต้กลาง          = รอยแยกใหญ่ลากจากแอ่งลงขอบใต้ (f) + ปล่องควันดำในดงหนอนท่อ
//   ตะวันออกเฉียงใต้   = หลุมยุบ (H — ผลัก/ตกลง = ดาเมจ + ออกซิเจนหาย) + ลาวาหมอน
//  ร้านค้า = เรือ Nautilus ที่ท่าจอด · shopSpots ว่าง
//   x  01234567890123456789
const ROWS = [
  "CC.C...NNNNNN..w.ww.", // y0   ที่ราบบะซอลต์ · ท่าจอด · ทุ่งปล่องควันดำ
  "C..S...NNNNNN.S.wVw.", // y1
  "CC...h.........w.ww.", // y2   ฟองอากาศบนที่ราบ
  "C.....o.......wVw...", // y3   หินลาวาขอบที่ราบ
  "PP...........f.w....", // y4
  "PP..S..ff..o.ff.w..S", // y5   ขอบแอ่งเหนือ
  ".P.P..ffLLf.f.....p.", // y6   ทะเลสาบลาวา · ปล่องแรงดัน
  "..P..ffLLLLf..Vw....", // y7
  "S.P.V.fLLLLffow.p...", // y8
  "..P.wo.fLLf...ww..V.", // y9
  ".PPwww..ff.f...h.www", // y10  ฟองอากาศตะวันออก
  "aa...w...f..f..p..w.", // y11  ลาดเถ้า
  "aaa..p...f.f..HH...P", // y12  หลุมยุบ
  "aaaa.....fwVw.HHH.PP", // y13
  "aaaaa..S.f.w...HH.SP", // y14
  "aaaaaa...f.........P", // y15  รอยแยกออกขอบใต้
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 20, rows: 16,
    terrain: { fd_nt_vent: at("V"), fd_nt_column: at("C"), fd_nt_pillow: at("P"), fd_nt_lava: at("L"), fd_nt_pit: at("H") },
    special: { fd_nt_fissure: at("f"), fd_nt_tubeworm: at("w"), fd_nt_ash: at("a"), fd_nt_pvent: at("p") },
    heal: at("h"), healKind: "fd_nt_bubble",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_vent: { name: "ปล่องควันดำ", icon: "🌋" },
    fd_nt_column: { name: "เสาบะซอลต์", icon: "🪨" },
    fd_nt_pillow: { name: "ลาวาหมอน", icon: "🪨" },
    fd_nt_lava: { name: "ทะเลสาบลาวา", icon: "🔥" },
    fd_nt_pit: { name: "หลุมยุบ", icon: "🕳️" },
    fd_nt_crack: { name: "รอยแยกยุบ", icon: "🕳️" },
    fd_nt_lavarock: { name: "หินลาวา", icon: "☄️" },
    fd_nt_fissure: { name: "รอยแยกลาวา", icon: "🔥", desc: "จบตา ลุกไหม้ 1" },
    fd_nt_tubeworm: { name: "ดงหนอนท่อ", icon: "🪱", desc: "หลบหลีก +20% · ซ่อนตัว", evade: 20, bush: true },
    fd_nt_ash: { name: "ลาดเถ้า", icon: "🌫️", desc: "เดิน 2 ก้าว", cost: 2 },
    fd_nt_pvent: { name: "ปล่องแรงดัน", icon: "💨" },
    fd_nt_bubble: { name: "ฟองอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  // ท่าจอดเรือ Nautilus (ขั้น 3): มุมบนซ้าย + ขนาด
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 4 "นครจมบาดาล" −3,000 ม. (area 49 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage10.js + ntCity.js)
//  ผู้ใช้สั่ง 2026-11-19: "ต้องเป็นภูมิประเทศจริง ไม่ใช่เอาของชิ้นเดิมวางกระจาย" → นครหินที่จมทั้งเมือง แบ่งโซนจริง (ภาพ client/src/board/fodlan/city.js):
//   เหนือ    = ท่าจอดเรือ Nautilus (N 6×2) ปลายถนนเสาเรียงสายเหนือ (P เสาหิน · X แผ่นกดกับดัก) · ท่อส่งน้ำโบราณพาดตะวันออก–ตะวันตก
//              (Q ตอม่อ · a ใต้ซุ้มโค้ง เดินลอดได้ · r ช่วงที่พังถล่ม) · รูปปั้นล้ม (T)
//   กลาง     = ลานยกสูง (=) ล้อมวิหารขั้นบันได (Z ซิกกูแรต 4×3) · รูปปั้นเทพ 4 มุมลาน (G — หมุนแล้วตายิงลำแสง) · โดมอากาศในซอกวิหาร (h)
//   ตะวันตก  = ย่านบ้านเรือนพังถล่ม (W ผนังบ้าน · T รูปปั้นล้ม · r กองซาก หลบได้ · R อักขระบนพื้น) · กำแพงย่านมีประตูหิน (D) + คันโยก (L)
//   ตะวันออก = อัฒจันทร์น้ำท่วม (t ขั้นอัฒจันทร์ · w ลานน้ำท่วม) ประตูหิน (D) + คันโยก (L) ฝั่งลาน
//   ใต้      = ถนนเสาเรียงสายตะวันออก–ตะวันตก (y10–11) · วงอักขระศักดิ์สิทธิ์ (o วงอักขระ · i ลานในวง · O หินตั้ง 4 มุม · A แท่นบูชาทะเลกลางวง)
//              ย่านพังตะวันออกเฉียงใต้ (รูปปั้นยักษ์ล้ม) · รูปปั้นเรืองแสง (U — ตีแตกเป็นแสง) 3 ตัวกระจายตามย่าน
//  ร้านค้า = เรือ Nautilus ที่ท่าจอด (shopSpots ว่าง)
//   x  01234567890123456789
const ROWS = [
  "W....S.NNNNNN.S....W", // y0   ท่าจอด
  "..R..T.NNNNNN.T..R..", // y1
  "aQaQaQ.P.X..P.QarrQa", // y2   ท่อส่งน้ำ (ตะวันออกพัง x16–17) · ถนนเสาเรียงเหนือ · แผ่นกด (9,2)
  "...r...........r..U.", // y3
  "WW.W..RP..X.P..tttt.", // y4   แผ่นกด (10,4) · อัฒจันทร์เหนือ
  "W.T..WG======GWtwwtt", // y5   รูปปั้นเทพ (6,5)(13,5)
  "...W.L==ZZZZ==Lwwwwt", // y6   คันโยก (5,6)(14,6)
  "S.RW.D=hZZZZh=Dwwwwt", // y7   ประตูหิน (5,7)(14,7) · โดมอากาศ (7,7)(12,7)
  ".WWW.W==ZZZZ==Wwwwwt", // y8
  ".U..r.G======G.tXwtt", // y9   รูปปั้นเทพ (6,9)(13,9) · แผ่นกดกลางลาน (16,9)
  "...RX..........ttttS", // y10  ถนนใหญ่ · แผ่นกด (4,10)
  "W.P.P...OoooO.P.P.r.", // y11  เสาเรียงใต้ · วงอักขระ
  "..WW.S..oiiio..W.T..", // y12
  "R.W...R.oiAio.RWrT..", // y13  แท่นบูชาทะเล (10,13)
  "....T.U.oiiio.....R.", // y14
  "W.S..r..OoooO..S...W", // y15
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 20, rows: 16,
    terrain: {
      fd_nt_citywall: at("W"), fd_nt_citycol: at("P"), fd_nt_ziggurat: at("Z"), fd_nt_godstatue: at("G"), fd_nt_toppled: at("T"),
      fd_nt_aqpier: at("Q"), fd_nt_citylever: at("L"), fd_nt_lightstatue: at("U"), fd_nt_pylon: at("O"), fd_nt_seaaltar: at("A"),
    },
    special: {
      fd_nt_plaza: at("="), fd_nt_aqspan: at("a"), fd_nt_cityrubble: at("r"), fd_nt_tier: at("t"), fd_nt_flood: at("w"),
      fd_nt_floorrune: at("R"), fd_nt_plate: at("X"), fd_nt_citygate: at("D"), fd_nt_runering: at("o"), fd_nt_sanctum: at("i"),
    },
    heal: at("h"), healKind: "fd_nt_airdome",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_citywall: { name: "ผนังบ้านหินพัง", icon: "🧱" },
    fd_nt_citycol: { name: "เสาหินสลัก", icon: "🏛️" },
    fd_nt_ziggurat: { name: "วิหารขั้นบันได", icon: "🛕" },
    fd_nt_godstatue: { name: "รูปปั้นเทพ", icon: "🗿" },
    fd_nt_toppled: { name: "รูปปั้นล้ม", icon: "🪨" },
    fd_nt_aqpier: { name: "ตอม่อท่อส่งน้ำ", icon: "🏛️" },
    fd_nt_citylever: { name: "คันโยกประตูหิน", icon: "🕹️" },
    fd_nt_lightstatue: { name: "รูปปั้นเรืองแสง", icon: "🗿" },
    fd_nt_pylon: { name: "หินตั้งอักขระ", icon: "🪨" },
    fd_nt_seaaltar: { name: "แท่นบูชาทะเล", icon: "🔱" },
    fd_nt_gateshut: { name: "ประตูหิน", icon: "🚪" },
    fd_nt_plaza: { name: "ลานวิหาร", icon: "🟫" },
    fd_nt_aqspan: { name: "ใต้ซุ้มท่อส่งน้ำ", icon: "🌉" },
    fd_nt_cityrubble: { name: "กองซากหิน", icon: "🪨", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_fallen: { name: "เสาล้ม", icon: "🪨", desc: "เดิน 2 ก้าว · หลบหลีก +20%", cost: 2, evade: 20 },
    fd_nt_tier: { name: "อัฒจันทร์", icon: "🏟️", desc: "หลบหลีก +10%", evade: 10 },
    fd_nt_flood: { name: "ลานน้ำท่วม", icon: "🌊" },
    fd_nt_floorrune: { name: "อักขระบนพื้น", icon: "🔣" },
    fd_nt_plate: { name: "แผ่นกด", icon: "⬛" },
    fd_nt_citygate: { name: "ประตูหิน", icon: "⛩️" },
    fd_nt_runering: { name: "วงอักขระ", icon: "🔯" },
    fd_nt_sanctum: { name: "ลานในวงอักขระ", icon: "🔯" },
    fd_nt_shards: { name: "เศษรูปปั้น", icon: "✨" },
    fd_nt_airdome: { name: "โดมอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  // ท่าจอดเรือ Nautilus (ขั้น 3): มุมบนซ้าย + ขนาด
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 5 "ร่องลึกก้นสมุทร" −10,000 ม. (area 50 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · กติกา server/fodlan/stage11.js · ลูกเล่น ntAbyss.js)
//  ภูมิประเทศจริง (ไม่ใช่ของวางกระจาย · ภาพ client/src/board/fodlan/abyss.js):
//   เหนือ    = ชั้นหินบะซอลต์ท่าจอดเรือ Nautilus (N 6×2) · ผาดิ่งสองข้าง (C) · ดงแพลงก์ตอนเรืองแสง 2 ดง (p) · ยานสำรวจตกเก่า (L — ยิงพลุ)
//   กลาง     = ร่องลึกดำสนิท (X) ผ่ากระดานจากตะวันตกไปตะวันออก — ข้ามได้ 3 ทาง:
//              สะพานหินแคบตะวันตก (= x3 · ทุบพังได้) · กระดูกสันหลังเลวีอาธาน (| x10 · พังไม่ได้ = ทางที่เหลือเสมอ) · สะพานหินตะวันออก (= x16 · ทุบพังได้)
//   โครงกระดูกเลวีอาธานยักษ์นอนคร่อมร่อง: กะโหลก (K 2×2) ทางเหนือ · กระดูกสันหลังพาดข้ามร่อง · ซี่โครง (r) โค้งสูงข้ามหัว ฐานปักสองฝั่ง x7/x13
//   ใต้      = แอ่งก้นร่อง: บ่อน้ำเกลือ (b — ทะเลสาบใต้ทะเล เดินช้า จบตา = พิษ) 2 บ่อ · หลุมดิ่ง (O) · ดงแพลงก์ตอน · ยานสำรวจลำที่ 2 · ผาดิ่งขอบใต้
//   หินแหลมร่องลึก (R) กระจายตามขอบ · ฟองอากาศ (h) แค่ 2 จุด (ลึกสุด = น้อยสุด)
//  ปลาตกเบ็ด 3 ตัวซุ่มในร่อง (ข้อมูลใน ntAbyss.js LURES — แสงล่อห้อยเหนือช่องริมร่อง (1,5) (8,9) (17,8))
//  ร้านค้า = เรือ Nautilus ที่ท่าจอด · shopSpots ว่าง
//   x  01234567890123456789
const ROWS = [
  "CCC....NNNNNN...CCCC", // y0   ท่าจอดเรือ · ผาดิ่ง
  "CC..S..NNNNNN..S..CC", // y1
  "C..ppp...KK.....pp.C", // y2   ดงแพลงก์ตอน · กะโหลกเลวีอาธาน
  "C.pp...r.KK..rL..p.C", // y3   ซี่โครงคู่แรก · ยานสำรวจ
  ".....h....|....R..S.", // y4   กระดูกสันหลังเริ่ม · ฟองอากาศ
  "....R..r..|..r.X=...", // y5   ซี่โครงคู่ที่ 2 · ปากร่องตะวันออก
  "XX....XX..|.XXXX=XXX", // y6   ร่องลึก
  "XXX=XXXXXX|XXXXX=XXX", // y7   สะพานหิน x3 · สันหลัง x10 · สะพานหิน x16
  ".XX=XXXXXX|XX.....XX", // y8
  "....XX....|.........", // y9
  ".S.....r..|..r..R.S.", // y10  ซี่โครงฝั่งใต้
  "..bb.....p|p....bb..", // y11  บ่อน้ำเกลือ
  ".bbb.LOr.....r.bbb..", // y12  ยานสำรวจ 2 · หลุมดิ่ง
  "R.b.....pp.h..OOb..R", // y13
  "C..S....p.....O.S..C", // y14
  "CCC..R.........R.CCC", // y15  ผาดิ่งขอบใต้
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  ROWS,
  map: {
    cols: 20, rows: 16,
    terrain: { fd_nt_chasm: at("X"), fd_nt_cliff: at("C"), fd_nt_trenchrock: at("R"), fd_nt_skull: at("K"), fd_nt_rib: at("r"), fd_nt_probe: at("L"), fd_nt_pit: at("O") },
    special: { fd_nt_bridge: at("="), fd_nt_spine: at("|"), fd_nt_plankton: at("p"), fd_nt_brine: at("b") },
    heal: at("h"), healKind: "fd_nt_bubble",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_chasm: { name: "ร่องลึก", icon: "🕳️" },
    fd_nt_cliff: { name: "ผาดิ่ง", icon: "🪨" },
    fd_nt_trenchrock: { name: "หินร่องลึก", icon: "🪨" },
    fd_nt_skull: { name: "กะโหลกเลวีอาธาน", icon: "💀" },
    fd_nt_rib: { name: "ซี่โครงเลวีอาธาน", icon: "🦴" },
    fd_nt_probe: { name: "ยานสำรวจ", icon: "🛰️" },
    fd_nt_pit: { name: "หลุมดิ่ง", icon: "🕳️" },
    fd_nt_bridge: { name: "สะพานหิน", icon: "🌉" },
    fd_nt_spine: { name: "กระดูกสันหลัง", icon: "🦴" },
    fd_nt_plankton: { name: "แพลงก์ตอนเรืองแสง", icon: "✨" },
    fd_nt_brine: { name: "บ่อน้ำเกลือ", icon: "🧪", desc: "เดิน 2 ก้าว · จบตา พิษ", cost: 2 },
    fd_nt_bubble: { name: "ฟองอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
};
  return module.exports; })(), (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // Nautilus ชั้น 6 "ทะเลข้อมูลจินตภาพ" (area 51 · GRID_PLAN §8.9 ชั้น 6) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · กติกา server/fodlan/stage12.js · ลูกเล่น ntImaginary.js)
//  ผู้ใช้ 2026-11-19: ชั้น 5 ครบ 3 เทิร์น → ออร่าพุ่งจากร่องลึกกลืนทั้งสนามเป็นข้อมูล → แผนที่ใหม่ทั้งหมด (สุ่มจุดเกิดใหม่แบบเปลี่ยนชั้น) · อยู่จนมีผู้ชนะ
//  แรงบันดาลใจ (ออกแบบเอง ไม่ลอกของต้นฉบับ): ทะเลจินตภาพของกิจกรรมเรือดำน้ำ — ท้องทะเลถูกจัดเป็นกระดานโกะ (เส้นตาราง) ·
//   พื้น = ทะเลข้อมูลฟ้าเรืองเส้นตาราง · แท่งข้อมูล (D) = ผลึกตารางลอยค้าง กั้นทาง · ช่องว่างจินตภาพ (V) = รูโหว่ของข้อมูล ตกไม่ได้ เดินไม่ได้
//   ระลอกข้อมูล (a↔A · b↔B · c↔C) = วงคลื่นจับคู่ จบตา/จบเทิร์นบนวง = ถูกส่งไปวงคู่ · โหนดข้อมูล (h) = จบตา ฟื้นพลังชีวิต +1
//  ร้านค้า = เรือ Nautilus ที่ท่าจอด (N) · ไม่มีถังออกซิเจนในชั้นนี้ (ผู้ใช้: ไม่ใช้ออกซิเจน)
//   x  01234567890123456789
const ROWS = [
  "V..S...NNNNNN...S..V", // y0   ท่าจอดเรือ
  "VV.....NNNNNN.....VV", // y1
  "...DD.a.........b.DD", // y2   ระลอก a · b
  "...D..............D.", // y3
  ".S......DD..DD....S.", // y4
  "......V.D....D.V....", // y5
  "..c.........h....C..", // y6   ระลอก c ↔ C · โหนดข้อมูล
  ".....VV........VV...", // y7
  "...DD....DDDD....DD.", // y8   แนวแท่งข้อมูลกลาง
  "......V........V....", // y9
  ".S.........h......S.", // y10
  "....D..DD....DD..D..", // y11
  "..B.....D....D...A..", // y12  ระลอก B · A
  "...DD...........DD..", // y13
  "VV..S...........S.VV", // y14
  "V..................V", // y15
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};
// คู่ระลอก (ลำดับใน RIPPLES = ระลอกคู่กัน)
const RIPPLES = [["a", "A"], ["b", "B"], ["c", "C"]].map(([p, q]) => [at(p)[0], at(q)[0]]);

module.exports = {
  ROWS,
  RIPPLES,
  map: {
    cols: 20, rows: 16,
    terrain: { fd_nt_datablock: at("D"), fd_nt_void: at("V") },
    special: { fd_nt_ripple: at("a", "A", "b", "B", "c", "C") },
    heal: at("h"), healKind: "fd_nt_node",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_datablock: { name: "แท่งข้อมูล", icon: "🧊" },
    fd_nt_void: { name: "ช่องว่างจินตภาพ", icon: "🕳️" },
    fd_nt_ripple: { name: "ระลอกข้อมูล", icon: "🌀", desc: "จบตาบนวง = ถูกส่งไปวงคู่" },
    fd_nt_node: { name: "โหนดข้อมูล", icon: "💠", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_stone: { name: "หมากข้อมูล", icon: "⚫" },
  },
  DOCK: { x: 7, y: 0, w: 6, h: 2 },
};
  return module.exports; })()];
// ชั้นที่ตัวคุมวางทับทุกชั้น (server/fodlan/nautilus.js layer): ลำตัวทาลัสซา + เรือ Nautilus ที่ท่าจอด (DOCK ของ mapN.js) — สิ่งกีดขวาง
Object.assign(TERRAIN_INFO, { fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" }, fd_nt_ship: { name: "นอติลุส", icon: "🚢" } });
NAUTILUS_DEFS.forEach((def, i) => {
  Object.assign(TERRAIN_INFO, def.TERRAIN || {});
  MAPS[NAUTILUS_AREA + i] = buildMap({ ...def.map, area: NAUTILUS_AREA + i, name: NAUTILUS_NAMES[i] });
});
const isNautilusArea = (area) => Number(area) >= NAUTILUS_AREA && Number(area) < NAUTILUS_AREA + NAUTILUS_STAGES;

// ---------- Road Trip (GRID_PLAN §8.8 · .claude/plans/roadtrip-contract.md §6) ----------
//  area 70 ถนน (ดักทาง) · 71 บนรถตู้ · 72–74 ปั๊ม 3 แบบ · 75 โมเต็ล — ข้อมูลล้วนใน server/roadtrip/maps.js (props/vanTiles/… server/roadtrip ใช้เอง)
const RT_DEF = (() => { const module = { exports: {} }; const require = { main: null }, process = undefined, __dirname = ""; // ============================================================
//  แผนที่โหมด Road Trip (GRID_PLAN §8.8 · .claude/plans/roadtrip-contract.md §6) — ข้อมูลล้วน ไม่ require โมดูลอื่น
//  ต้นแบบที่ผู้ใช้เห็นแล้ว: .claude/plans/road-trip-station-2d.html (ปั๊ม 24×16 แบบกระดานเอียง)
//
//  defs[area] = อาร์กิวเมนต์ของ board.js buildMap() { cols, rows, terrain, special, heal, spawns, shopSpots }
//   + ข้อมูลเฉพาะโหมดนี้ (buildMap ไม่อ่าน — server helper / client ใช้เอง):
//   props    [{ id, kind, x0, y0, x1, y1, spot, h, walk?, style?, face? }] วัตถุบนแผนที่
//            x0..x1 / y0..y1 = ช่องที่วัตถุกิน (นับรวมขอบทั้งสองข้าง — จำนวนเต็ม) · walk = เดินทับได้ (หลังคา โคมไฟ เสื่อ)
//            ช่องของวัตถุที่ไม่ walk = สิ่งกีดขวาง terrain "rt_<kind>" (client ข้าม — วัตถุวาดทั้งชิ้นใน board/roadtrip/props.js)
//            spot = ช่องพื้นที่ต้องยืนตอนเล่นกิจกรรม (rt:act) — ติดวัตถุ (แมนฮัตตัน 1) เดินถึงได้จากจุดเกิดทุกจุด · null = ของประดับ
//            h = ความสูง (ช่อง) ใช้วาด/จางตัวที่ยืนข้างหลัง · style = แบบย่อย (เช่น mart "diner") · face = ทิศหน้าวัตถุ ("s" ไม่ใส่)
//   rt       { kind: "road"|"onvan"|"gas"|"motel", road: [y0, y1] แถวถนน, lanes, shoulder: [yบน, yล่าง], lot: [x0, y0, x1, y1] ลานคอนกรีต, bays: [[x0, y0, x1, y1]] ช่องจอดทาสี }
//   vanBlock { x0, y0, x1, y1 }  รถตู้จอด (สิ่งกีดขวาง "rt_van") · vanTiles/driverTile/rearTiles = รถตู้ที่ยืนได้ (RT_ONVAN)
//   pumpSpots [[x, y]]           ช่องเติมน้ำมัน (ยืนติดตู้น้ำมัน) · mobEntries [[x, y]] ช่องที่มอนโผล่ (ขอบกระดาน)
//   ร้านค้า = ตัวอาคาร (ผู้ใช้สั่ง 2026-11-14): มินิมาร์ท (prop "mart") / สำนักงานโมเต็ล (prop "motel" style "office") — ไม่มีแผงร้านแยก (shopSpots ว่าง)
//  สิ่งกีดขวางข้างทางที่ไม่ใช่วัตถุ: rt_rock (หิน/กระบองเพชร/ตอไม้/กองหิมะ/หลุมศพ ตามภูมิภาค) · rt_tree · rt_sign · rt_cone · rt_wreck (รถพัง) · rt_barrier
//  รันไฟล์นี้ตรงๆ (node server/roadtrip/maps.js) = ตรวจผัง + เขียน client/src/board/roadtrip/maps.gen.js (ESM ให้ client วาด/พรีวิว)
// ============================================================

const RT_ROAD = 70, RT_ONVAN = 71, RT_GAS = [72, 73, 74], RT_MOTEL = 75, RT_CAMP = 76;

const K = (x, y) => `${x},${y}`;
const tilesOf = (r) => { const out = []; for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) out.push([x, y]); return out; };

// ประกอบ def จาก props + สิ่งกีดขวางข้างทาง — ช่องของวัตถุที่ไม่ walk กลายเป็น terrain rt_<kind>
function build(o) {
  const terrain = {};
  const add = (kind, list) => { (terrain[kind] = terrain[kind] || []).push(...list); };
  const props = (o.props || []).map((p, i) => ({ id: p.id || `${p.kind}${i}`, h: 1, spot: null, ...p }));
  for (const p of props) if (!p.walk) add(`rt_${p.kind}`, tilesOf(p));
  if (o.vanBlock) add("rt_van", tilesOf(o.vanBlock));
  for (const [kind, list] of Object.entries(o.deco || {})) add(kind, list);
  const { deco, ...rest } = o;
  return { heal: [], shopSpots: [], special: {}, ...rest, terrain, props };
}
const P = (kind, x0, y0, x1, y1, spot, h, extra) => ({ kind, x0, y0, x1, y1, spot: spot || null, h, ...(extra || {}) });

// ---------------------------------------------------------------- RT_ROAD 20×11 — ถนน 3 เลนพาดตามแกน x
//  y0 ข้างทางไกล · y1 ไหล่ทาง · y2–7 ถนน 3 เลน (เลนละ 2 แถว) · y8 ไหล่ทาง · y9–10 ข้างทางใกล้
//  รถตู้จอดเลนกลาง (x 8–11 · y 4–5) · ผู้เล่นเกิดรอบรถ · มอนโผล่ขอบซ้าย/ขวา (หน้า/หลังรถ)
const road = build({
  name: "ถนน",
  cols: 20, rows: 11,
  rt: { kind: "road", road: [2, 7], lanes: 3, shoulder: [1, 8] },
  vanBlock: { x0: 8, y0: 4, x1: 11, y1: 5 },
  rearTiles: [[7, 4], [7, 5]], // ช่องหลังประตูท้ายรถที่จอดอยู่ (หน้ารถ = +x) — ประตูเปิด = ยืนตรงนี้ตี/สกิลไกล +1 (ผู้ใช้สั่ง 2026-11-14)
  deco: {
    rt_rock: [[1, 0], [6, 0], [13, 0], [18, 0], [3, 9], [15, 10], [10, 10]],
    rt_tree: [[3, 0], [16, 0], [0, 10], [7, 10], [19, 9]],
    rt_sign: [[9, 0], [12, 9]],
    rt_wreck: [[3, 3], [4, 3], [15, 6], [16, 6]],
    rt_cone: [[6, 6], [14, 3]],
    rt_barrier: [[19, 8]],
  },
  spawns: [[7, 4], [7, 5], [12, 4], [12, 5], [9, 3], [10, 6], [10, 3], [9, 6]],
  mobEntries: [[0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [19, 2], [19, 3], [19, 4], [19, 5], [19, 6], [19, 7], [5, 1], [14, 8]],
});

// ---------------------------------------------------------------- RT_ONVAN 20×11 — สู้บนรถตู้ที่กำลังวิ่ง (หน้ารถ = ขวา +x)
//  ห้องในรถ 7 ยาว × 3 กว้าง (x 7–13 · y 4–6) = ช่องพิเศษ "van" ยืนได้ · คนขับ = หน้าขวา (13, 6) · ท้ายรถ = คอลัมน์ x 7
//  นอกรถเป็นถนนทั้งหมด (ไม่มีสิ่งกีดขวาง — ถนนเลื่อน) · มอนโผล่ข้างทาง/ท้าย
const vanTiles = tilesOf({ x0: 7, y0: 4, x1: 13, y1: 6 });
const onvan = build({
  name: "บนรถตู้",
  cols: 20, rows: 11,
  rt: { kind: "onvan", road: [1, 9], lanes: 3, shoulder: [0, 10] },
  special: { van: vanTiles },
  vanTiles,
  driverTile: [13, 6],
  rearTiles: [[7, 4], [7, 5], [7, 6]],
  // หน้าต่างข้าง (ขอบยาวของรถ) — ยืนตรงนี้ตีออกนอกรถได้ไกลอย่างน้อย 2 · ช่องซันรูฟกลางรถ — ยิงป้อมปืน / ขึ้นหลังคา (ผู้ใช้สั่ง 2026-11-14)
  windowTiles: [[8, 4], [9, 4], [10, 4], [11, 4], [12, 4], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6]],
  hatchTile: [11, 5],
  // ดาดฟ้า 3×6 (ขึ้น/ลงทางช่องซันรูฟเท่านั้น) — พิกัดเดียวกับในรถ (x 7–12 · y 4–6 · ตรงกับดาดฟ้าโมเดล 3D) แยกชั้น roof (เดินเล่นตอนขับ — server/roadtrip/vanwalk.js)
  roofTiles: [[7, 4], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6]],
  // ของในรถ/บนดาดฟ้าที่กดเล่นได้ตอนขับ: key → [x, y, roof] (ต้องยืนบน/ติดช่อง · client van3d วางของตามช่องนี้)
  vanProps: {
    // key + ช่อง ตรงกับ client van3d PROP_TILE (gridToBoard: x = 13 − i · y = c + 5)
    glove: [13, 4], fan: [13, 4], bob: [13, 5], light: [12, 4], hatch: [11, 5], table: [10, 5],
    pillow0: [8, 4], pillow1: [9, 4], tool: [9, 6], fridge: [8, 6], micro: [8, 6], cooler: [7, 4], guitar: [7, 5], rear: [7, 5],
    curtain0: [12, 4], curtain1: [10, 4], curtain2: [8, 4], curtain3: [12, 6], curtain4: [10, 6], curtain5: [8, 6],
    grill: [10, 4, 1], lounge: [10, 6, 1], umbrella: [9, 6, 1], turret: [8, 5, 1],
    stash: [7, 6], // กล่องเก็บของกลางของรถ (ผู้ใช้สั่ง 2026-11-14 — ต้องเดินไปที่กล่อง · มุมท้ายขวา แทนกองกระเป๋าเดิม · server/roadtrip/stash.js)
  },
  // ของในรถ (เดินทับได้ทุกชิ้น — v1): เบาะ ตู้เย็น โต๊ะแผนที่ — วาดใน props.js
  props: [
    P("seat", 13, 6, 13, 6, null, 0.6, { walk: true, style: "driver" }),
    P("seat", 13, 4, 13, 4, null, 0.6, { walk: true }),
    P("seat", 11, 4, 11, 4, null, 0.6, { walk: true }), P("seat", 11, 6, 11, 6, null, 0.6, { walk: true }),
    P("seat", 9, 4, 9, 4, null, 0.6, { walk: true }), P("seat", 9, 6, 9, 6, null, 0.6, { walk: true }),
    P("fridge", 8, 4, 8, 4, null, 0.9, { walk: true }),
    P("mat", 11, 5, 11, 5, null, 0.05, { walk: true }),
  ],
  spawns: [[12, 5], [10, 5], [8, 5], [12, 4], [10, 6], [8, 6], [9, 5]],
  mobEntries: [[2, 2], [2, 3], [2, 5], [2, 7], [2, 8], [3, 1], [3, 9], [17, 1], [17, 9], [19, 2], [19, 8]], // ห่างขอบหลัง ≥ 2 (ถนนเลื่อน 1 ช่อง/เทิร์น — QA 2026-11-14)
});

// ---------------------------------------------------------------- RT_GAS 24×16 ×3
// กติกาผัง (ผู้ใช้ 2026-11-14 "อย่าเอาของมาขวางทางเดิน"): ทางเดินหลักกว้าง 2 ช่อง · ของทุกชิ้นเว้นรอบตัว 1 ช่อง (ยกเว้น group เดียวกัน)
//  · ไม่มีช่องตาย · ไม่มีซอกแคบ 1 ช่องระหว่างของกับขอบแผนที่ — validate() ตรวจทั้งหมด
// A ปั๊มทางหลวง: ถนนล่าง (y 14–15) · แถวอาคารบน (มินิมาร์ท / ชิงช้าสวรรค์ / หมอดู / อู่) · ทางเดินหน้าอาคาร y 4
//  · แถวกิจกรรม y 5–6 · ทางเดินหลัก y 7–8 · หลังคาปั๊ม + รถตู้ y 9–12 (ห้องน้ำซ้าย ล้างรถขวา) · จุดเกิด y 13
const gasA = build({
  name: "ปั๊มทางหลวง",
  cols: 24, rows: 16,
  rt: { kind: "gas", road: [14, 15], lanes: 1, shoulder: [13, 13], lot: [0, 0, 23, 13], bays: [[16, 13, 21, 13]] },
  props: [
    P("mart", 0, 0, 6, 3, [5, 4], 2.75),
    P("ferris", 9, 0, 11, 1, [10, 2], 4.7),
    P("fortune", 14, 0, 15, 1, [14, 2], 2.5),
    P("garage", 18, 0, 23, 3, [19, 4], 2.6),
    P("claw", 2, 6, 2, 6, [2, 7], 1.65, { group: "arcade" }), P("gacha", 3, 6, 3, 6, [3, 7], 1.45, { group: "arcade" }), P("arcade", 4, 6, 4, 6, [4, 7], 1.85, { group: "arcade" }),
    P("karaoke", 7, 5, 8, 6, [8, 7], 2.0),
    P("pond", 11, 5, 13, 6, [12, 7], 0.3),
    P("spicy", 16, 5, 17, 6, [16, 7], 2.1),
    P("dog", 20, 6, 20, 6, [20, 7], 0.9),
    P("grocer", 22, 5, 23, 6, [22, 7], 2.0), // แผงวัตถุดิบ (ผู้ใช้สั่ง 2026-11-14 — แยกจากมินิมาร์ท)
    P("wc", 0, 10, 2, 12, [3, 11], 2.2),
    P("canopy", 6, 9, 15, 12, null, 2.85, { walk: true }),
    P("pillar", 6, 9, 6, 9, null, 2.6), P("pillar", 15, 9, 15, 9, null, 2.6),
    P("pump", 8, 9, 9, 9, [8, 10], 1.45, { group: "pumpL" }),
    P("pump", 12, 9, 13, 9, [13, 10], 1.45, { group: "pumpR" }),
    P("wash", 19, 9, 23, 12, [18, 10], 2.25),
    P("price", 16, 13, 16, 13, null, 4.3),
    P("bench", 5, 13, 5, 13, null, 0.4),
  ],
  vanBlock: { x0: 9, y0: 11, x1: 12, y1: 12 },
  pumpSpots: [[8, 10], [9, 10], [12, 10], [13, 10]],
  spawns: [[8, 13], [9, 13], [10, 13], [11, 13], [12, 13], [13, 13], [14, 12]],
});

// B จุดพักรถบรรทุกกลางทะเลทราย: ถนนบน (y 0–1) · จุดเกิด y 2 · หลังคาปั๊ม y 3–6 + รถตู้ y 7–8 · ไดเนอร์ซ้าย อู่ขวา
//  · ทางเดินหลัก y 9–10 · แถวกิจกรรม y 11–12 · ทางเดินล่าง y 13 · รถบรรทุก/หอน้ำ ชิดขอบล่าง y 14–15
const gasB = build({
  name: "จุดพักรถบรรทุก",
  cols: 24, rows: 16,
  rt: { kind: "gas", road: [0, 1], lanes: 1, shoulder: [2, 2], lot: [0, 2, 23, 15], bays: [[11, 14, 18, 15]] },
  props: [
    P("mart", 0, 4, 5, 8, [4, 9], 2.6, { style: "diner" }),
    P("canopy", 8, 3, 15, 6, null, 2.85, { walk: true }),
    P("pillar", 8, 3, 8, 3, null, 2.6), P("pillar", 15, 3, 15, 3, null, 2.6),
    P("pump", 10, 4, 10, 4, [10, 5], 1.45), P("pump", 13, 4, 13, 4, [13, 5], 1.45),
    P("garage", 18, 4, 23, 8, [19, 9], 2.7),
    P("wc", 0, 11, 1, 12, [2, 11], 2.1),
    P("dog", 4, 12, 4, 12, [4, 11], 0.9),
    P("pond", 7, 11, 8, 12, [7, 10], 0.3, { style: "oasis" }),
    P("arcade", 11, 12, 11, 12, [11, 11], 1.85, { group: "arcade" }), P("claw", 12, 12, 12, 12, [12, 11], 1.65, { group: "arcade" }),
    P("spicy", 15, 11, 16, 12, [15, 10], 2.1),
    P("fortune", 20, 11, 21, 12, [20, 10], 2.5),
    P("truck", 0, 14, 8, 15, null, 2.3),
    P("tower", 22, 14, 23, 15, null, 5.2),
    P("price", 0, 2, 0, 2, null, 4.3),
    P("bench", 13, 15, 13, 15, null, 0.4), P("plant", 19, 15, 19, 15, null, 1.2),
    P("grocer", 16, 14, 17, 15, [15, 14], 2.0), // แผงวัตถุดิบ
  ],
  vanBlock: { x0: 10, y0: 7, x1: 13, y1: 8 },
  pumpSpots: [[10, 5], [13, 5]],
  spawns: [[9, 2], [10, 2], [11, 2], [12, 2], [13, 2], [14, 2], [16, 2]],
});

// C ปั๊มตลาดนัดกลางคืน: ถนนล่าง (y 14–15) · แถวอาคารบน y 0–3 · ทางเดินหน้าอาคาร y 4–5
//  · แผงอาหารใต้สายโคม y 6 (เว้นช่องระหว่างแผง) · ทางเดินหลัก y 7–8 · หลังคาปั๊ม y 10–13 + รถตู้ y 12–13
const gasC = build({
  name: "ตลาดนัดปั๊ม",
  cols: 24, rows: 16,
  rt: { kind: "gas", road: [14, 15], lanes: 1, shoulder: [13, 13], lot: [0, 0, 23, 13], bays: [[17, 12, 21, 13]] },
  props: [
    P("mart", 0, 0, 4, 3, [3, 4], 2.5),
    P("fortune", 6, 0, 7, 1, [7, 2], 2.5),
    P("ferris", 9, 0, 11, 1, [10, 2], 4.7),
    P("karaoke", 14, 0, 16, 1, [15, 2], 2.0, { style: "stage" }),
    P("garage", 19, 0, 23, 3, [20, 4], 2.6),
    P("lanterns", 1, 6, 15, 8, null, 2.6, { walk: true }),
    P("stall", 0, 5, 1, 6, [0, 7], 2.0, { style: "noodle" }), // แผงทุกแผงหนา 2×2 (ผู้ใช้สั่ง 2026-11-15)
    P("stall", 3, 5, 4, 6, [3, 7], 2.0, { style: "grill" }),
    P("stall", 6, 5, 7, 6, [6, 7], 2.0, { style: "sweets" }),
    P("spicy", 9, 5, 11, 6, [10, 7], 2.1),
    P("stall", 13, 5, 14, 6, [13, 7], 2.0, { style: "drinks" }),
    P("gacha", 18, 6, 18, 6, [18, 7], 1.45, { group: "arcade" }), P("claw", 19, 6, 19, 6, [19, 7], 1.65, { group: "arcade" }), P("arcade", 20, 6, 20, 6, [20, 7], 1.85, { group: "arcade" }),
    P("grocer", 22, 5, 23, 6, [22, 7], 2.0), // แผงวัตถุดิบ
    P("dog", 17, 10, 17, 10, [17, 9], 0.9),
    P("pond", 21, 10, 23, 11, [20, 11], 0.3),
    P("wc", 0, 10, 1, 12, [2, 11], 2.2),
    P("canopy", 4, 10, 13, 13, null, 2.85, { walk: true }),
    P("pillar", 4, 10, 4, 10, null, 2.6), P("pillar", 13, 10, 13, 10, null, 2.6),
    P("pump", 6, 10, 6, 10, [6, 11], 1.45), P("pump", 11, 10, 11, 10, [11, 11], 1.45),
    P("price", 23, 13, 23, 13, null, 4.3),
    P("bench", 15, 12, 16, 12, null, 0.4, { group: "seat" }),
  ],
  vanBlock: { x0: 7, y0: 12, x1: 10, y1: 13 },
  pumpSpots: [[6, 11], [11, 11]],
  spawns: [[3, 13], [4, 13], [5, 13], [12, 13], [13, 13], [14, 13], [15, 13]],
});

// ---------------------------------------------------------------- RT_MOTEL 16×12
//  ห้องพักแถวบน (x 0–9) · ช่องทางเดิน x 10–11 · สำนักงานขวาบน (x 12–15) · ทางเดินหน้าห้อง y 3–4
//  · สระว่ายน้ำกลาง + บาร์บีคิวซ้าย + รถตู้ขวา y 5–7 · ทางเดินล่าง y 8–9 · ถนนล่าง (y 10–11)
const motel = build({
  name: "โรงแรม",
  cols: 16, rows: 12,
  rt: { kind: "motel", road: [10, 11], lanes: 1, shoulder: [9, 9], lot: [0, 0, 15, 9], bays: [[11, 5, 15, 8]] },
  props: [
    P("motel", 0, 0, 9, 2, [5, 3], 2.6),
    P("motel", 12, 0, 15, 2, [13, 3], 2.9, { style: "office" }),
    P("vending", 0, 4, 0, 4, [1, 4], 1.7),
    P("bbq", 2, 6, 2, 6, [2, 7], 1.1),
    P("pool", 5, 5, 8, 7, [6, 8], 0.2),
    P("lounger", 4, 6, 4, 6, null, 0.5, { walk: true }), P("lounger", 9, 6, 9, 6, null, 0.5, { walk: true }),
    P("neon", 15, 9, 15, 9, null, 4.6),
    P("bench", 0, 9, 0, 9, null, 0.4),
  ],
  vanBlock: { x0: 12, y0: 6, x1: 15, y1: 7 },
  spawns: [[3, 9], [5, 9], [7, 9], [9, 9], [11, 9], [13, 9], [7, 4]],
});

// ---------------------------------------------------------------- RT_CAMP 26×18 — แคมป์ริมทะเลสาบยามค่ำ "อบอุ่นหัวใจ" (ผู้ใช้สั่ง 2026-11-14/15 · ผัง [Claude])
//  แถวหลัง y 0–2: ทะเลสาบ (ซ้าย = ตกปลาจากปลายท่า · ขวา = เรือแคนู) + ท่าเรือไม้ x 11–12 ยื่นลงน้ำ (เดินได้) · y 3 ริมฝั่ง
//  y 4–5: เต็นท์ 2 หลัง · เปลญวนขึงระหว่างต้นไม้ · ราวตากผ้า · ลานหินยกสูง + กล้องดูดาว
//  กลาง y 7–11: กองไฟ + ขอนไม้นั่ง (เดินทับได้) · ขอนเล่าเรื่อง (เล่าเรื่องผี/ร้องเพลง) · ที่ปิ้งมาร์ชเมลโล่ · หมาแคมป์นอนข้างกองไฟ
//   · ครัวกลางแจ้ง (โต๊ะเตรียม/หม้อ/เตา) + กองฟืนกับตอสับฟืน (ซ้าย) · ตลาดนัดกลางคืน: รถฟู้ดทรัค + แผงวัตถุดิบ + แผงของแคมป์ (ขวา) + ไฟประดับ
//  y 12–14: ผ้าปูปิกนิก · รถตู้จอด (ประตูท้ายเปิด) + ของขนลงข้างท้าย + แม่แรง · ถนนล่าง y 16–17
const camp = build({
  name: "แคมป์",
  cols: 26, rows: 18,
  rt: { kind: "camp", road: [16, 17], lanes: 1, shoulder: [15, 15] },
  props: [
    P("lake", 0, 0, 10, 2, [11, 0], 0.05, { group: "lake", style: "fish" }),
    P("lake", 13, 0, 25, 2, [12, 2], 0.05, { group: "lake", style: "canoe" }),
    P("pier", 11, 0, 12, 2, null, 0.3, { walk: true }),
    P("campground", 0, 3, 25, 15, null, 0.01, { walk: true }), // พื้นแคมป์: ลานดินเหยียบรอบกองไฟ · ทางเดินดิน · หญ้า/ดอกไม้ (วาดอย่างเดียว)
    P("tent", 2, 4, 3, 5, [2, 6], 1.6, { style: "orange" }),
    P("tent", 5, 4, 6, 5, [5, 6], 1.6, { style: "green" }),
    P("hammock", 9, 4, 11, 4, [10, 5], 1.4),
    P("clothesline", 13, 4, 16, 4, null, 1.8, { walk: true }),
    P("ledge", 19, 4, 21, 5, [20, 6], 1.3),
    P("log", 11, 7, 12, 7, null, 0.35, { walk: true }),
    P("log", 10, 8, 10, 9, null, 0.35, { walk: true }),
    P("log", 13, 8, 13, 9, null, 0.35, { walk: true }),
    P("campfire", 11, 8, 12, 9, [11, 10], 1.0),
    P("mallow", 14, 7, 14, 7, [14, 8], 0.9),
    P("campdog", 9, 10, 9, 10, [8, 10], 0.6),
    P("storylog", 11, 11, 12, 11, [13, 11], 0.5),
    P("kitchen", 2, 8, 5, 9, [4, 10], 1.6),
    P("woodpile", 7, 8, 8, 8, [7, 9], 1.0),
    P("marketlights", 17, 7, 25, 7, null, 2.8, { walk: true }),
    P("foodtruck", 17, 8, 20, 9, [17, 10], 2.4),
    P("mstall", 24, 8, 25, 9, [23, 9], 2.2, { style: "ing" }),
    P("mstall", 24, 12, 25, 13, [23, 12], 2.2, { style: "supply" }),
    P("blanket", 2, 12, 4, 13, null, 0.05, { walk: true }),
    P("gear", 7, 14, 8, 14, null, 0.9),
    P("jack", 15, 14, 15, 14, [15, 13], 0.8),
  ],
  vanBlock: { x0: 10, y0: 13, x1: 13, y1: 14 },
  vanOpen: true, // รถตู้เปิดประตูท้าย (props.js — ภาพรถ 3D)
  deco: { rt_tree: [[0, 4], [0, 7], [0, 11], [0, 14], [25, 4], [25, 15], [17, 13], [8, 4], [12, 4]], rt_rock: [[22, 4], [19, 13]] },
  spawns: [[5, 11], [6, 11], [7, 11], [6, 12], [7, 12], [8, 12], [5, 12]],
});

const defs = { [RT_ROAD]: road, [RT_ONVAN]: onvan, [RT_GAS[0]]: gasA, [RT_GAS[1]]: gasB, [RT_GAS[2]]: gasC, [RT_MOTEL]: motel, [RT_CAMP]: camp };

// ชนิดช่องพิเศษ/สิ่งกีดขวางใหม่ (รวมเข้า board.js TERRAIN_INFO แบบ Fodlan — ไม่มี desc: กฎห้ามข้อความอธิบายใน UI)
const TERRAIN = {
  van: { name: "รถตู้", icon: "🚐" },
};

// ร้าน/แผง/ซุ้มขายของ (validate: อย่างน้อย 2×2)
const SHOP_KINDS = new Set(["mart", "grocer", "stall", "mstall", "foodtruck", "foodcart", "spicy"]);

// ---------------------------------------------------------------- ตรวจผัง (รันตรง) — ทุก spot/จุดเกิด/จุดร้าน/ช่องเติมน้ำมัน เดินถึงกันได้
function validate() {
  const errs = [];
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [area, d] of Object.entries(defs)) {
    const block = new Set();
    for (const list of Object.values(d.terrain)) for (const [x, y] of list) block.add(K(x, y));
    const shops = new Set((d.shopSpots || []).map(([x, y]) => K(x, y)));
    const inb = (x, y) => x >= 0 && y >= 0 && x < d.cols && y < d.rows;
    const free = (x, y) => inb(x, y) && !block.has(K(x, y));
    const [sx, sy] = d.spawns[0];
    const seen = new Set([K(sx, sy)]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy;
        if (!free(nx, ny) || shops.has(K(nx, ny)) || seen.has(K(nx, ny))) continue;
        seen.add(K(nx, ny)); q.push([nx, ny]);
      }
    }
    const must = (what, x, y) => { if (!free(x, y)) errs.push(`${area} ${what} (${x},${y}) ไม่ใช่พื้น`); else if (!seen.has(K(x, y))) errs.push(`${area} ${what} (${x},${y}) เดินไม่ถึง`); };
    // 1) ไม่มีช่องตาย: พื้นทุกช่อง (ยกเว้นจุดร้าน) เดินถึงจากจุดเกิด
    for (let y = 0; y < d.rows; y++) for (let x = 0; x < d.cols; x++) if (free(x, y) && !shops.has(K(x, y)) && !seen.has(K(x, y))) errs.push(`${area} ช่อง (${x},${y}) เดินไม่ถึง`);
    for (const [x, y] of d.spawns) must("จุดเกิด", x, y);
    for (const [x, y] of d.pumpSpots || []) must("ช่องเติมน้ำมัน", x, y);
    for (const [x, y] of d.shopSpots || []) {
      if (!free(x, y)) errs.push(`${area} จุดร้าน (${x},${y}) ไม่ใช่พื้น`);
      else if (!N4.some(([dx, dy]) => seen.has(K(x + dx, y + dy)))) errs.push(`${area} จุดร้าน (${x},${y}) ไม่มีช่องยืนซื้อ`);
    }
    for (const p of d.props) {
      if (p.x0 < 0 || p.y0 < 0 || p.x1 >= d.cols || p.y1 >= d.rows) errs.push(`${area} ${p.id} เลยขอบ`);
      // ร้าน/แผง/ซุ้มทุกแบบต้องหนาอย่างน้อย 2×2 (ผู้ใช้สั่ง 2026-11-15 — แผงหนาช่องเดียวหมุนกล้องแล้วเหมือนกระดาษแผ่นเดียว)
      if (SHOP_KINDS.has(p.kind) && (p.x1 - p.x0 < 1 || p.y1 - p.y0 < 1)) errs.push(`${area} ${p.id} ร้าน/แผงต้องอย่างน้อย 2×2`);

      if (!p.spot) continue;
      must(`spot ${p.id}`, p.spot[0], p.spot[1]);
      const [x, y] = p.spot, ddx = Math.max(p.x0 - x, 0, x - p.x1), ddy = Math.max(p.y0 - y, 0, y - p.y1);
      if (ddx + ddy !== 1) errs.push(`${area} spot ${p.id} ไม่ติดวัตถุ`);
    }
    // 2) ของทุกชิ้นเว้นรอบตัว 1 ช่อง (รวมรถตู้จอด) — ยกเว้นวัตถุเดินทับได้ และ group เดียวกัน
    if (d.rt && (d.rt.kind === "gas" || d.rt.kind === "motel" || d.rt.kind === "camp")) {
      const solid = d.props.filter((p) => !p.walk).map((p) => ({ id: p.id, g: p.group, x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1 }));
      if (d.vanBlock) solid.push({ id: "van", ...d.vanBlock });
      for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
        const a = solid[i], b = solid[j];
        if (a.g && a.g === b.g) continue;
        const gx = Math.max(a.x0 - b.x1, b.x0 - a.x1) - 1, gy = Math.max(a.y0 - b.y1, b.y0 - a.y1) - 1;
        if (Math.max(gx, gy) < 1) errs.push(`${area} ${a.id} ชิด ${b.id} (ต้องเว้น 1 ช่อง)`);
      }
      // 3) ไม่มีซอกแคบ 1 ช่องระหว่างของกับขอบแผนที่ (ขอบที่เป็นถนนไม่นับ)
      const rd = d.rt.road || [-1, -1];
      for (const o of solid) {
        if (o.x0 === 1 || o.x1 === d.cols - 2) errs.push(`${area} ${o.id} เหลือซอก 1 ช่องกับขอบซ้าย/ขวา`);
        for (const [edge, row] of [[o.y0 === 1, 0], [o.y1 === d.rows - 2, d.rows - 1]]) if (edge && !(row >= rd[0] && row <= rd[1])) errs.push(`${area} ${o.id} เหลือซอก 1 ช่องกับขอบบน/ล่าง`);
      }
    }
    if (d.vanTiles) for (const [x, y] of d.vanTiles) must("ช่องในรถ", x, y);
  }
  return errs;
}

module.exports = { RT_ROAD, RT_ONVAN, RT_GAS, RT_MOTEL, RT_CAMP, defs, TERRAIN, validate };

if (require.main === module) {
  const errs = validate();
  if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
  const fs = require("fs"), path = require("path");
  const out = path.join(__dirname, "..", "..", "client", "src", "board", "roadtrip", "maps.gen.js");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, [
    "// ⚠️ สร้างอัตโนมัติจาก server/roadtrip/maps.js — ห้ามแก้ตรงนี้ (แก้ที่ server แล้วรัน node server/roadtrip/maps.js)",
    `export const RT_ROAD = ${RT_ROAD}, RT_ONVAN = ${RT_ONVAN}, RT_GAS = ${JSON.stringify(RT_GAS)}, RT_MOTEL = ${RT_MOTEL}, RT_CAMP = ${RT_CAMP};`,
    `export const RT_DEFS = ${JSON.stringify(defs)};`,
    "",
  ].join("\n"));
  console.log("ผังผ่าน · เขียน " + path.relative(process.cwd(), out));
}
  return module.exports; })();
Object.assign(TERRAIN_INFO, RT_DEF.TERRAIN || {});
for (const [area, d] of Object.entries(RT_DEF.defs)) MAPS[area] = buildMap({ ...d, area: Number(area), name: d.name });
const RT_AREAS = Object.keys(RT_DEF.defs).map(Number);
const isRoadtripArea = (area) => RT_AREAS.includes(Number(area));

// ---------- สนธยายามค่ำคืน — สนามเฉพาะของโอเบรอน (วอร์ติเกิร์น) (GRID_PLAN §7.46) ----------
//  หลุมกลืนกิน 10×10 พื้นเดินได้ทุกช่อง (ผู้ใช้สั่ง: ภาพอุโมงค์หลุมหมุนวน · ไม่มีสิ่งกีดขวาง) · ไม่มีจุดฟื้นฟู/ร้าน
//  จุดยืนแจกเองตอนกลืน (characters/_oberon_abyss.js — โอเบรอนกลาง · ที่เหลือรอบขอบ) · spawns = ขอบทั้งวง (กันพังถ้ามีใครเรียก placeOnBoard)
const OBERON_AREA = 90;
const OBERON_FIELD = { cols: 10, rows: 10 };
MAPS[OBERON_AREA] = buildMap({
  area: OBERON_AREA,
  name: "สนธยายามค่ำคืน",
  cols: OBERON_FIELD.cols, rows: OBERON_FIELD.rows,
  terrain: {},
  heal: [],
  spawns: [[0, 0], [9, 0], [0, 9], [9, 9], [4, 0], [0, 5], [9, 4], [5, 9]],
  shopSpots: [],
});
const isOberonArea = (area) => Number(area) === OBERON_AREA;

// ภูมิภาคที่ไม่มีแผนที่ (ไม่ควรเกิด) ใช้ของภูมิภาค I
function mapOf(area) {
  return MAPS[area] || MAPS[1];
}

// ---------- พื้นฐาน ----------
function inBounds(map, x, y) {
  syncWrap(map);
  if (map.wrap) return y >= (map.minRow | 0) && y < map.rows;
  return x >= 0 && y >= 0 && x < map.cols && y < map.rows;
}
// blocked = ชุด key ของช่องที่ยืน/เดินผ่านไม่ได้เพิ่มเติม (เช่น แผงร้านค้า)
function isObstacle(map, x, y, blocked) {
  if (!inBounds(map, x, y)) return true;
  if (map.terrain[tk(x, y)]) return true;
  return !!(blocked && blocked.has(tk(x, y)));
}
function isHeal(map, x, y) {
  return map.heal.has(tk(x, y));
}
// ชนิดช่องพิเศษ (TERRAIN_INFO) ของช่องนี้ — ไม่มี = null
function specialAt(map, x, y) {
  return (map.special && map.special[tk(x, y)]) || null;
}
// ก้าวที่ใช้เดินเข้าช่องนี้ (พื้นธรรมดา = 1)
function moveCost(map, x, y) {
  const info = TERRAIN_INFO[specialAt(map, x, y)];
  return (info && info.cost) || 1;
}
// ก้าวที่ใช้เดินเข้าช่องนี้ตามตัวเลือกการเดิน — opts.flowerWalk (ราชาดอกไม้ของเซลิน): ช่องดอกไม้ = 0 ก้าว
//  opts.flatWalk (ขี่โชโกโบะ — สนาม Eos): ช่องที่กินหลายก้าว (ป่าทึบ/น้ำตื้น) = 1 ก้าว
//  opts.carWalk (ขับรถ — สนาม Eos): ถนน/พื้นเรียบเท่านั้น · ป่าทึบ น้ำตื้น น้ำแข็ง คอก/ช่องโชโกโบะ = เข้าไม่ได้
const CAR_OFF = new Set(["fd_eos_forest", "fd_eos_shallow", "ice", "fd_eos_chocobo", "fd_eos_stable"]);
function stepCost(map, x, y, opts) {
  if (opts && opts.carWalk && CAR_OFF.has(specialAt(map, x, y))) return Infinity;
  if (opts && opts.flatWalk) return Math.min(1, moveCost(map, x, y));
  if (opts && opts.flowerWalk) {
    const info = TERRAIN_INFO[specialAt(map, x, y)];
    if (info && info.flower) return 0;
  }
  return moveCost(map, x, y);
}
// หลบหลีกจากช่องที่ยืน (พุ่มดอกไม้สูง/ป่าทึบ) → { kind, name, icon, pct } · ไม่มี = null
function terrainEvade(map, x, y) {
  const kind = specialAt(map, x, y);
  const info = TERRAIN_INFO[kind];
  return info && info.evade ? { kind, name: info.name, icon: info.icon, pct: info.evade } : null;
}
// พลังโจมตีที่ได้จากช่องที่ยืน (แท่นพลัง)
function terrainAtk(map, x, y) {
  const info = TERRAIN_INFO[specialAt(map, x, y)];
  return (info && info.atk) || 0;
}
// พุ่มหญ้า: เลขผืนของช่องนี้ (ช่อง bush ที่ต่อกัน 4 ทิศ = ผืนเดียวกัน) · ไม่ใช่พุ่ม = null
//  คิดครั้งเดียวต่อแผนที่แล้วเก็บไว้ (แผนที่เป็นค่าคงที่)
const bushCache = new WeakMap();
function bushPatchOf(map, x, y) {
  let patches = bushCache.get(map);
  if (!patches) {
    patches = new Map();
    const isBush = (bx, by) => { const info = TERRAIN_INFO[specialAt(map, bx, by)]; return !!(info && info.bush); };
    let next = 0;
    for (let sy = 0; sy < map.rows; sy++) {
      for (let sx = 0; sx < map.cols; sx++) {
        if (!isBush(sx, sy) || patches.has(key(sx, sy))) continue;
        const id = next++;
        const stack = [[sx, sy]];
        patches.set(key(sx, sy), id);
        while (stack.length) {
          const [cx, cy] = stack.pop();
          for (const [dx, dy] of DIRS) {
            const nx = wx(cx + dx), ny = cy + dy;
            if (!inBounds(map, nx, ny) || !isBush(nx, ny) || patches.has(key(nx, ny))) continue;
            patches.set(key(nx, ny), id);
            stack.push([nx, ny]);
          }
        }
      }
    }
    bushCache.set(map, patches);
  }
  const id = patches.get(tk(x, y));
  return id === undefined ? null : id;
}
// ข้อมูลช่องสำหรับป้ายบนหน้าจอ → { kind, name, icon, desc } · พื้นธรรมดา/สิ่งกีดขวาง = null
function tileInfo(map, x, y) {
  const kind = isHeal(map, x, y) ? (map.healKind || "heal") : specialAt(map, x, y);
  const info = TERRAIN_INFO[kind];
  return info ? { kind, name: info.name, icon: info.icon, desc: info.desc } : null;
}
// ---------- ตัวใหญ่ (หลายช่อง) ----------
// ขนาดตัว (ด้านละกี่ช่อง) — ไม่ระบุ = 1
function sizeOf(u) {
  return Math.max(1, (u && u.size) | 0);
}
// ผู้เล่น (p.pos + p.boardSize) → กล่องที่ dist ใช้ { x, y, size } · ไม่อยู่บนกระดาน = null
function boxOf(p) {
  return p && p.pos ? { x: p.pos.x, y: p.pos.y, size: Math.max(1, p.boardSize | 0) } : null;
}
// ช่องทั้งหมดที่ตัวขนาด size ยืนที่มุม (x, y) กินอยู่
function footprint(x, y, size = 1) {
  const out = [];
  for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) out.push({ x: wx(x + dx), y: y + dy });
  return out;
}
// ช่อง (x, y) อยู่ในตัวของ u ไหม
function covers(u, x, y) {
  const s = sizeOf(u);
  if (WRAP) { const d = ((x - u.x) % WRAP + WRAP) % WRAP; return d < s && y >= u.y && y < u.y + s; }
  return x >= u.x && x < u.x + s && y >= u.y && y < u.y + s;
}
// ระยะแมนฮัตตันระหว่างขอบที่ใกล้สุดของสองกล่อง (ตัว 1 ช่อง = |dx| + |dy| ตามเดิม · ทับกัน = 0)
function dist(a, b) {
  const as = sizeOf(a), bs = sizeOf(b);
  let dx;
  if (WRAP) { // ช่องว่างระหว่างสองช่วงบนวง (ไปทางขวา/ซ้ายแล้วเอาที่น้อยกว่า)
    const f = ((b.x - a.x) % WRAP + WRAP) % WRAP, r = ((a.x - b.x) % WRAP + WRAP) % WRAP;
    dx = Math.min(Math.max(0, f - (as - 1)), Math.max(0, r - (bs - 1)));
  } else dx = Math.max(0, a.x - (b.x + bs - 1), b.x - (a.x + as - 1));
  const dy = Math.max(0, a.y - (b.y + bs - 1), b.y - (a.y + as - 1));
  return dx + dy;
}
// range = [rmin, rmax] (ตีปกติ) — ประชิด = [1, 1] · ธนู = [2, 2]
function inRange(range, d) {
  return d >= range[0] && d <= range[1];
}
function unitAt(units, x, y) {
  return units.find((u) => u.alive && covers(u, x, y)) || null;
}

// ช่องนี้ว่างให้ไถล/ถูกดันเข้าไปไหม: ในกระดาน ไม่ใช่สิ่งกีดขวาง/blocked และไม่มีใครยืน (ยกเว้น selfId)
function freeTile(map, x, y, units, selfId, blocked) {
  if (isObstacle(map, x, y, blocked)) return false;
  const other = unitAt(units, x, y);
  return !other || other.id === selfId;
}

// ---------- น้ำแข็ง (ผู้ใช้ตัดสิน 2026-10-12 — GRID_PLAN §7.9 · ใช้กับน้ำแข็งทุกแบบ: ภูมิภาค VI + ธารน้ำแข็งของ Ice Spike) ----------
// ช่องนี้ไถลได้ไหม: น้ำแข็ง หรือพื้นเปียก (TERRAIN_INFO slide) · มีสิ่งกีดขวาง/หนามน้ำแข็งทับ = ไม่ใช่
function isIce(map, x, y) {
  if (!inBounds(map, x, y) || map.terrain[tk(x, y)]) return false;
  const info = TERRAIN_INFO[specialAt(map, x, y)];
  return !!(info && info.slide);
}
// ไถลสำหรับผู้เดินคนนี้: opts.swim = ว่ายบนพื้นเปียก ไม่ไถล (โซระ Orca Frame) — น้ำแข็งยังไถล
function slickFor(map, x, y, opts) {
  if (!isIce(map, x, y)) return false;
  return !(opts && opts.swim && specialAt(map, x, y) === "wet");
}
// ไถลจากช่องน้ำแข็ง (x, y) ที่เพิ่งเข้ามา ไปทาง (dx, dy) จนสุดแนวน้ำแข็ง — หยุดบนช่องน้ำแข็งช่องสุดท้าย
//  ช่องน้ำแข็งถัดไปไม่ว่าง (คน/ร้านค้า) = หยุดก่อน · ทแยงได้ (ผลักทแยง)
//  คืน { x, y (ช่องที่หยุด), tiles (ช่องน้ำแข็งที่ผ่านรวมช่องแรก — ยาว = ระยะไถล), hit } · hit = ของที่ช่องถัดจากช่องที่หยุด:
//   { kind: "unit", id, x, y } | { kind: "obstacle", terrain, x, y } | null (พื้นว่าง/ขอบกระดาน/ร้านค้า)
function slideLine(map, x, y, dx, dy, units, selfId, blocked) {
  syncWrap(map);
  const tiles = [{ x, y }];
  let cx = x, cy = y;
  while (isIce(map, cx + dx, cy + dy) && !wallBlocks(map, cx, cy, cy + dy) && freeTile(map, cx + dx, cy + dy, units, selfId, blocked) && tiles.length < map.cols + map.rows) {
    cx = wx(cx + dx); cy += dy;
    tiles.push({ x: cx, y: cy });
  }
  const nx = wx(cx + dx), ny = cy + dy;
  let hit = null;
  if (inBounds(map, nx, ny)) {
    const u = unitAt(units, nx, ny);
    if (u && u.id !== selfId) hit = { kind: "unit", id: u.id, x: nx, y: ny };
    else if (map.terrain[key(nx, ny)]) hit = { kind: "obstacle", terrain: map.terrain[key(nx, ny)], x: nx, y: ny };
    else if (wallBlocks(map, cx, cy, ny)) hit = { kind: "obstacle", terrain: "bulkhead", x: nx, y: ny };
  }
  return { x: cx, y: cy, tiles, hit };
}

// ---------- การเดิน ----------
// หาช่องที่เดินถึงไม่เกิน mov ก้าว (4 ทิศ) · คืน Map<key, { x, y, d, prev }> ของช่องที่ "หยุดได้" รวมช่องเริ่ม
//  เดินผ่านพวกเดียวกันได้ (isAlly) แต่หยุดทับไม่ได้ · ผ่านศัตรูไม่ได้ · ผ่านสิ่งกีดขวาง/blocked ไม่ได้
//  ช่องพิเศษ (TERRAIN_INFO): ค่าเดินรายช่อง 1 หรือ 2 → Dijkstra แบบถังตามจำนวนก้าว (ก้าวน้อยสุดชนะ เท่ากัน = เจอก่อนชนะ)
//   - เดินเข้าช่อง cost 2 ต้องเหลือก้าวพอ
//   - ทรายดูด (stop): หยุดได้แต่เดินต่อจากช่องนั้นไม่ได้ (ยืนอยู่บนทรายดูดตั้งแต่ต้นตา = เดินออกได้ตามปกติ)
//   - opts.hop = ชุด key ของร่างตัวที่ล้ม (ระบบคู่ — server/duo.js · อยู่ใน blocked ด้วย): เดินข้ามได้ หยุดทับไม่ได้
//   - น้ำแข็ง (slide — GRID_PLAN §7.9): เดินเข้าแล้วไถลไปทิศที่เข้ามาจนสุดแนวน้ำแข็ง (slideLine) ไม่เสียก้าวเพิ่ม
//     → ไถลแล้วจบการเดิน (โหนดปลาย slide: true เดินต่อไม่ได้) · ช่องที่ไถลผ่านอยู่ใน prev ให้ pathTo วาดการไถล
//     ช่องน้ำแข็งที่มีเพื่อนยืน = เข้าไม่ได้ · เดินออกจากน้ำแข็ง (ช่องเริ่ม) ไปพื้นธรรมดาไม่ไถล
//   - opts.ghost = เดินทะลุ (ชั้นมิติ server/dimension.js — หลบสายตาของวาเลนไทน์): ก้าวละ 1 ข้ามทุกอย่าง เหลือแค่ขอบกระดาน (reachableGhost)
function reachable(map, unit, mov, units, opts = {}) {
  syncWrap(map);
  if (opts.ghost) return reachableGhost(map, unit, mov);
  if (sizeOf(unit) > 1) return reachableBig(map, unit, mov, units, opts);
  const { isAlly = () => false, blocked = null, hop = null } = opts;
  const start = { x: unit.x, y: unit.y, d: 0, prev: null };
  const best = new Map([[key(unit.x, unit.y), start]]); // ช่องที่ไปยืนได้ระหว่างทาง (รวมช่องที่มีเพื่อนยืน) → โหนดที่ใช้ก้าวน้อยสุด
  const stops = new Map([[key(unit.x, unit.y), start]]);
  const buckets = [[start]];
  const occupant = (x, y) => {
    const o = unitAt(units, x, y);
    return o && o.id !== unit.id ? o : null;
  };
  const visit = (node) => {
    const k = key(node.x, node.y);
    const old = best.get(k);
    if (old && old.d <= node.d) return;
    best.set(k, node);
    (buckets[node.d] ||= []).push(node);
    if (!occupant(node.x, node.y) && !(hop && hop.has(k))) stops.set(k, node); // ช่องที่มีเพื่อนยืนอยู่ / ร่าง (hop) = ผ่านได้แต่หยุดไม่ได้
  };
  for (let d = 0; d < buckets.length; d++) {
    for (const cur of buckets[d] || []) {
      if (best.get(key(cur.x, cur.y)) !== cur) continue; // มีทางที่ใช้ก้าวน้อยกว่าแล้ว
      if (cur.slide) continue; // ไถลมาแล้ว = จบการเดิน
      if (cur !== start && specialAt(map, cur.x, cur.y) === "quicksand") continue; // ทรายดูด: หยุดทันที
      for (const [dx, dy] of DIRS) {
        const nx = wx(cur.x + dx), ny = cur.y + dy;
        if (wallBlocks(map, cur.x, cur.y, ny)) continue; // กำแพงกั้นปล้อง (ผ่านได้แค่ประตู)
        if (isObstacle(map, nx, ny, blocked) && !(hop && hop.has(key(nx, ny)))) continue; // ร่าง (ระบบคู่) = กระโดดข้ามได้
        const other = occupant(nx, ny);
        if (other && !isAlly(unit, other)) continue; // ศัตรูขวางทาง
        const nd = cur.d + stepCost(map, nx, ny, opts);
        if (nd > mov) continue;
        const node = { x: nx, y: ny, d: nd, prev: cur };
        if (slickFor(map, nx, ny, opts)) {
          if (other) continue; // เพื่อนยืนบนน้ำแข็ง = เข้าไม่ได้
          const s = slideLine(map, nx, ny, dx, dy, units, unit.id, blocked);
          let end = node;
          for (const t of s.tiles.slice(1)) end = { x: t.x, y: t.y, d: nd, prev: end };
          end.slide = true;
          visit(end);
        } else {
          visit(node);
        }
      }
    }
  }
  return stops;
}
// เดินทะลุ (opts.ghost): ทุกช่องในกระดานที่ห่างไม่เกิน mov ก้าว (4 ทิศ) — ไม่สนสิ่งกีดขวาง/คน/ร้าน/ค่าเดิน/น้ำแข็ง/ทรายดูด · หยุดได้ทุกช่อง
function reachableGhost(map, unit, mov) {
  syncWrap(map);
  const start = { x: unit.x, y: unit.y, d: 0, prev: null };
  const stops = new Map([[key(unit.x, unit.y), start]]);
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur.d >= mov) continue;
    for (const [dx, dy] of DIRS) {
      const nx = wx(cur.x + dx), ny = cur.y + dy, k = key(nx, ny);
      if (!inBounds(map, nx, ny) || stops.has(k)) continue;
      const node = { x: nx, y: ny, d: cur.d + 1, prev: cur };
      stops.set(k, node);
      queue.push(node);
    }
  }
  return stops;
}
// หนามน้ำแข็ง (Ice Spike — terrain "icespike<lv>"): ตัวใหญ่เหยียบได้ (หนามแตก — server/ice.js trampleSpikes · ผู้ใช้ปรับสมดุล 2026-10-20)
//  ไม่ขวางทาง ไม่กินก้าวเพิ่มแบบพังของ (smash)
const trampleKind = (kind) => typeof kind === "string" && kind.startsWith("icespike");
// ตัวใหญ่ (size > 1) ตรวจว่ายืนที่มุม (x, y) ได้ไหม → null = ไม่ได้ · { ally, rubble }
//  ทั้งตัวต้องอยู่ในกระดาน · ไม่ทับ blocked (ร้านค้า) · ไม่ทับศัตรู (ทับเพื่อน = ผ่านได้แต่หยุดไม่ได้ → ally)
//  สิ่งกีดขวาง: smash = พังได้ (ทับได้ · rubble = มีของต้องพัง) · ไม่ smash = ยืนไม่ได้ · หนามน้ำแข็ง = เหยียบได้เสมอ (trampleKind)
function bigFits(map, unit, x, y, units, { isAlly = () => false, blocked = null, smash = false } = {}) {
  syncWrap(map);
  const s = sizeOf(unit);
  if (map.wrap ? y < (map.minRow | 0) || y + s > map.rows : x < 0 || y < 0 || x + s > map.cols || y + s > map.rows) return null;
  x = wx(x);
  let rubble = false, ally = false;
  for (const t of footprint(x, y, s)) {
    const k = key(t.x, t.y);
    if (blocked && blocked.has(k)) return null;
    if (map.terrain[k] && !trampleKind(map.terrain[k])) { if (!smash || UNBREAKABLE.has(map.terrain[k])) return null; rubble = true; }
  }
  const box = { x, y, size: s };
  for (const o of units) {
    if (!o.alive || o.id === unit.id || dist(box, o) > 0) continue;
    if (!isAlly(unit, o)) return null;
    ally = true;
  }
  return { ally, rubble };
}
// การเดินของตัวใหญ่ (GRID_PLAN — Echo ขยายร่าง) · คืนรูปเดียวกับ reachable (คีย์ = ช่องมุมบนซ้าย)
//  ก้าวละ 1 ช่องทั้งตัว · ไม่สนค่าเดิน/ทรายดูด/น้ำแข็งของช่องพิเศษ (ก้าวข้ามได้)
//  smash: เดินพังสิ่งกีดขวางได้ — ก้าวที่ขอบหน้าตัวชนของใหม่ กินเพิ่ม 1 ก้าว
function reachableBig(map, unit, mov, units, opts = {}) {
  syncWrap(map);
  const start = { x: unit.x, y: unit.y, d: 0, prev: null };
  const best = new Map([[key(unit.x, unit.y), start]]);
  const stops = new Map([[key(unit.x, unit.y), start]]);
  const buckets = [[start]];
  for (let d = 0; d < buckets.length; d++) {
    for (const cur of buckets[d] || []) {
      if (best.get(key(cur.x, cur.y)) !== cur) continue;
      for (const [dx, dy] of DIRS) {
        const nx = wx(cur.x + dx), ny = cur.y + dy;
        const st = bigStep(map, unit, nx, ny, dx, dy, units, opts);
        if (!st) continue;
        const nd = cur.d + st.cost;
        if (nd > mov) continue;
        const k = key(nx, ny);
        const old = best.get(k);
        if (old && old.d <= nd) continue;
        const node = { x: nx, y: ny, d: nd, prev: cur };
        best.set(k, node);
        (buckets[nd] ||= []).push(node);
        if (!st.ally) stops.set(k, node);
      }
    }
  }
  return stops;
}
// ตัวใหญ่ก้าว 1 ช่องทั้งตัวไปมุม (nx, ny) ในทิศ (dx, dy) → null = ไปไม่ได้ · { cost, ally }
//  ขอบหน้าตัว (แถว/คอลัมน์ที่เพิ่งก้าวเข้า) มีสิ่งกีดขวาง = ต้องพัง +1 ก้าว
function bigStep(map, unit, nx, ny, dx, dy, units, opts) {
  const s = sizeOf(unit);
  const fit = bigFits(map, unit, nx, ny, units, opts);
  if (!fit) return null;
  let edge = false;
  if (fit.rubble) {
    for (let i = 0; i < s && !edge; i++) {
      const ex = dx > 0 ? nx + s - 1 : dx < 0 ? nx : nx + i;
      const ey = dy > 0 ? ny + s - 1 : dy < 0 ? ny : ny + i;
      const kind = map.terrain[tk(ex, ey)];
      if (kind && !trampleKind(kind)) edge = true;
    }
  }
  return { cost: 1 + (edge ? 1 : 0), ally: fit.ally };
}
// ก้าวที่ใช้เดินตามเส้นทาง trail (ช่องแรก = ช่องเริ่ม · ทุกช่องติดกัน) ตามกติกาเดียวกับ reachable — เดินไม่ได้ = Infinity
//  ช่องสุดท้ายต้องหยุดได้ (ไม่มีคนยืน) ยกเว้นเป็นน้ำแข็ง = จุดเริ่มไถล (ต้องว่าง)
//  ระหว่างทาง: ผ่านเพื่อน/ร่าง (opts.hop) ได้ · ทรายดูด/น้ำแข็ง (ที่ไม่ใช่ช่องเริ่ม) = จบการเดินที่ช่องนั้น เดินต่อไม่ได้
function trailCost(map, unit, trail, units, opts = {}) {
  syncWrap(map);
  const { isAlly = () => false, blocked = null, hop = null } = opts;
  if (opts.ghost) { // เดินทะลุ: ก้าวละ 1 · ต้องติดกันและอยู่ในกระดาน
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], t = trail[i];
      if (Math.abs(wdx(a.x, t.x)) + Math.abs(t.y - a.y) !== 1 || !inBounds(map, t.x, t.y)) return Infinity;
    }
    return trail.length - 1;
  }
  const big = sizeOf(unit) > 1;
  let d = 0;
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], t = trail[i], last = i === trail.length - 1;
    const dx = wdx(a.x, t.x), dy = t.y - a.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return Infinity;
    if (!big && wallBlocks(map, a.x, a.y, t.y)) return Infinity;
    if (big) {
      const st = bigStep(map, unit, t.x, t.y, dx, dy, units, opts);
      if (!st || (last && st.ally)) return Infinity;
      d += st.cost;
      continue;
    }
    if (i > 1 && (specialAt(map, a.x, a.y) === "quicksand" || slickFor(map, a.x, a.y, opts))) return Infinity;
    const hopped = !!(hop && hop.has(key(t.x, t.y)));
    if (hopped ? last : isObstacle(map, t.x, t.y, blocked)) return Infinity;
    const o = unitAt(units, t.x, t.y);
    if (o && o.id !== unit.id && (last || !isAlly(unit, o) || slickFor(map, t.x, t.y, opts))) return Infinity;
    d += stepCost(map, t.x, t.y, opts);
  }
  return d;
}
// เดินทีละช่อง (คีย์บอร์ด) แบบลูกศรของ Fire Emblem → เส้นทางใหม่จากช่องเริ่มตา (unit.x, unit.y) ถึง to · ไปไม่ได้ = null
//  trail = เส้นทางที่เดินมาแล้วในตานี้ (ช่องเริ่ม → ช่องที่ยืน · ไม่มี = ยังไม่ขยับ)
//  ก้าวกลับช่องที่เคยผ่าน = ตัดเส้นทางถึงช่องนั้น (กลับช่องเริ่ม = [ช่องเริ่ม]) · ต่อเส้นทางเดิมได้ไม่เกิน mov = ต่อ
//  ต่อไม่ได้ = ทางที่ก้าวน้อยสุดจากช่องเริ่ม (ไม่รับทางที่ต้องไถลไปลง) · ก้าวเข้าน้ำแข็ง = ช่องสุดท้าย (ไถลต่อตอนเดินจริง)
function stepPath(map, unit, mov, units, trail, to, opts = {}) {
  syncWrap(map);
  const origin = { x: unit.x, y: unit.y };
  const tr = Array.isArray(trail) && trail.length && trail[0].x === origin.x && trail[0].y === origin.y ? trail : [origin];
  const cur = tr[tr.length - 1];
  if (Math.abs(wdx(cur.x, to.x)) + Math.abs(to.y - cur.y) !== 1) return null;
  const back = tr.findIndex((t) => t.x === to.x && t.y === to.y);
  if (back >= 0) return tr.slice(0, back + 1).map((t) => ({ x: t.x, y: t.y }));
  const ext = [...tr.map((t) => ({ x: t.x, y: t.y })), { x: to.x, y: to.y }];
  if (trailCost(map, unit, ext, units, opts) <= mov) return ext;
  const reach = reachable(map, unit, mov, units, opts);
  if (!opts.ghost && sizeOf(unit) <= 1 && slickFor(map, to.x, to.y, opts)) {
    const at = reach.get(key(cur.x, cur.y));
    if (!at || at.slide) return null;
    const via = [...pathTo(reach, cur.x, cur.y), { x: to.x, y: to.y }];
    return trailCost(map, unit, via, units, opts) <= mov ? via : null;
  }
  const node = reach.get(key(to.x, to.y));
  return node && node.d > 0 && !node.slide ? pathTo(reach, to.x, to.y) : null;
}
// แผนที่ที่แก้บางช่อง: patch = { terrain: { "x,y": ชนิด | null }, special: { "x,y": ชนิด | null } } (null = ไม่มี)
//  ใช้ถอดผลการเดินของตานี้ออก (ธารน้ำแข็งที่ Ice Spike เดินสร้าง · ของที่ตัวใหญ่เดินพัง) ตอนคิดเส้นทางจากช่องเริ่มตา
function patchMap(map, patch) {
  if (!patch) return map;
  const terrain = { ...map.terrain }, special = { ...map.special };
  for (const [k, v] of Object.entries(patch.terrain || {})) { if (v) terrain[k] = v; else delete terrain[k]; }
  for (const [k, v] of Object.entries(patch.special || {})) { if (v) special[k] = v; else delete special[k]; }
  return { ...map, terrain, special };
}
// ขยายร่าง: หามุมใหม่ของตัวขนาด newSize ที่ครอบตัวเดิมไว้ทั้งหมด → { x, y, displaced: [id], rubble: ["x,y"] } · ไม่มีที่ = null
//  เลือกมุมที่ไล่คนออกน้อยสุด → พังของน้อยสุด → ใกล้กลางตัวเดิมสุด · คนในช่องใหม่ = ถูกผลักออก (pushOutTile — ตัว 1 ช่องเท่านั้น
//  มุมที่ทับตัวใหญ่อีกตัว = ข้าม · ไม่เหลือมุมเลย = null ให้ผู้เรียกลองใหม่ทีหลัง)
//  smash = พังสิ่งกีดขวางได้ (ไม่ได้ = ช่องใหม่ต้องไม่มีสิ่งกีดขวาง) · blocked (ร้านค้า) ทับไม่ได้เสมอ
function growPlan(map, unit, newSize, units, { blocked = null, smash = false } = {}) {
  syncWrap(map);
  const s0 = sizeOf(unit), grow = newSize - s0;
  if (grow <= 0) return null;
  let best = null;
  for (let oy = -grow; oy <= 0; oy++) {
    for (let ox = -grow; ox <= 0; ox++) {
      const x = wx(unit.x + ox), y = unit.y + oy;
      if (map.wrap ? y < (map.minRow | 0) || y + newSize > map.rows : x < 0 || y < 0 || x + newSize > map.cols || y + newSize > map.rows) continue;
      const tiles = footprint(x, y, newSize);
      if (blocked && tiles.some((t) => blocked.has(key(t.x, t.y)))) continue;
      const rubble = tiles.filter((t) => map.terrain[key(t.x, t.y)]).map((t) => key(t.x, t.y));
      if (rubble.length && !smash) continue;
      if (rubble.some((k) => UNBREAKABLE.has(map.terrain[k]))) continue;
      const box = { x, y, size: newSize };
      const hit = units.filter((o) => o.alive && o.id !== unit.id && dist(box, o) === 0);
      if (hit.some((o) => sizeOf(o) > 1)) continue; // ตัวใหญ่อีกตัวผลักออกไม่ได้ (pushOutTile หาที่ให้แค่ 1 ช่อง)
      const displaced = hit.map((o) => o.id);
      const off = Math.abs(ox * 2 + grow) + Math.abs(oy * 2 + grow);
      const score = displaced.length * 100 + rubble.length * 10 + off;
      if (!best || score < best.score) best = { x, y, displaced, rubble, score };
    }
  }
  if (!best) return null;
  return { x: best.x, y: best.y, displaced: best.displaced, rubble: best.rubble };
}
// ช่องว่างที่ใกล้ from ที่สุดนอกกล่อง avoid (ถูกผลักออกตอนตัวใหญ่ขยาย) — ไม่ใช่สิ่งกีดขวาง/blocked/ไม่มีคน · ไม่มีเลย = null
//  ระยะเท่ากันเลือกช่องที่ห่างกลางกล่องมากกว่า (ผลักออกไปข้างนอก)
function pushOutTile(map, from, avoid, units, { selfId = null, blocked = null } = {}) {
  syncWrap(map);
  const ac = { x: avoid.x + (sizeOf(avoid) - 1) / 2, y: avoid.y + (sizeOf(avoid) - 1) / 2 };
  let best = null;
  for (let y = map.minRow | 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      if (covers(avoid, x, y) || !freeTile(map, x, y, units, selfId, blocked)) continue;
      const d = Math.abs(wdx(from.x, x)) + Math.abs(y - from.y);
      const away = Math.abs(wdx(ac.x, x)) + Math.abs(y - ac.y);
      if (!best || d < best.d || (d === best.d && away > best.away)) best = { x, y, d, away };
    }
  }
  return best ? { x: best.x, y: best.y } : null;
}
// วางตัวใหญ่ใกล้จุด near (เปลี่ยนภูมิภาค/จุดเกิด): มุมที่ใกล้ near สุดซึ่งยืนได้โดยไม่ทับใคร → { x, y, rubble } · ไม่มี = null
function placeBig(map, size, near, units, { selfId = null, blocked = null, smash = false } = {}) {
  syncWrap(map);
  let best = null;
  const unit = { id: selfId, x: 0, y: 0, size };
  for (let y = map.minRow | 0; y + size <= map.rows; y++) {
    for (let x = 0; x + (map.wrap ? 1 : size) <= map.cols; x++) {
      const fit = bigFits(map, unit, x, y, units, { blocked, smash });
      if (!fit || fit.ally) continue;
      const d = dist({ x, y, size }, near);
      if (!best || d < best.d) best = { x, y, d };
    }
  }
  if (!best) return null;
  const rubble = footprint(best.x, best.y, size).filter((t) => map.terrain[key(t.x, t.y)]).map((t) => key(t.x, t.y));
  return { x: best.x, y: best.y, rubble };
}
// เส้นทางจากช่องเริ่มถึงช่องปลาย (รวมทั้งสองปลาย) · ไปไม่ถึง = null
function pathTo(reach, x, y) {
  let node = reach.get(key(x, y));
  if (!node) return null;
  const path = [];
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.prev; }
  return path;
}

// ---------- ระยะ / พื้นที่ ----------
// ช่องในกระดานที่ห่างจาก (x, y) อยู่ในช่วง [rmin, rmax] · size = ตัวใหญ่ (นับจากขอบตัว — ช่องในตัวเองห่าง 0)
function tilesInRange(map, x, y, range, size = 1) {
  syncWrap(map);
  const out = [];
  const box = { x, y, size };
  const seen = new Set();
  for (let tx = x - range[1]; tx <= x + size - 1 + range[1]; tx++) {
    for (let ty = y - range[1]; ty <= y + size - 1 + range[1]; ty++) {
      if (!inRange(range, dist(box, { x: wx(tx), y: ty })) || !inBounds(map, tx, ty)) continue;
      const k = tk(tx, ty);
      if (seen.has(k)) continue; // กระดานวงรอบ: ระยะยาวเกินครึ่งวงวนมาซ้ำช่องเดิม
      seen.add(k);
      out.push({ x: wx(tx), y: ty });
    }
  }
  return out;
}
// สกิลตีหมู่ "รอบตัว N" = ข้าวหลามตัดรัศมี N (ไม่รวมช่องที่ยืน)
//  square = กรอบสี่เหลี่ยมรอบตัว (นับแนวทแยงด้วย — รัศมี 1 = 8 ช่องรอบตัว · อุ้งเท้าปีศาจของคุซาคาเบะ ชินระ)
function aoeTiles(map, x, y, radius, size = 1, square = false) {
  if (!square) return tilesInRange(map, x, y, [1, radius], size);
  syncWrap(map);
  const out = [];
  const seen = new Set();
  for (let tx = x - radius; tx <= x + size - 1 + radius; tx++) {
    for (let ty = y - radius; ty <= y + size - 1 + radius; ty++) {
      if (tx >= x && tx < x + size && ty >= y && ty < y + size) continue; // ช่องที่ยืน
      if (!inBounds(map, tx, ty)) continue;
      const k = tk(tx, ty);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ x: wx(tx), y: ty });
    }
  }
  return out;
}
// สกิลแนว "ทิศทาง L×W": ยาว len ช่องไปทาง dir เริ่มจากช่องติดตัว กว้าง width ช่อง (กลางตรงแนวตัวเรา)
//  width คี่ = กลางตรงแนวตัวเรา (4×3 = ท่าไม้ตายมุยมิ) · คู่ = เยื้องไปทางลบของแกนขวางครึ่งช่อง (4×4: −2…+1)
//  size = ตัวใหญ่ (x, y = มุมบนซ้าย): แนวออกจากกลางด้านหน้าของตัว (กิงกะ 3×3) — ขนาดคู่ปัดไปทางมุมบนซ้าย
//  arc > 0 = ครึ่งวง 180° รัศมี arc ไปทางที่หัน รวมแถวข้างตัว (ข้าวหลามตัดครึ่งหน้า · ไม่สน len/width — ท่าไม้ตายออพติมัส ไพร์ม: arc 2 = 8 ช่อง)
// แถบกว้าง width ยาวสุดแผนที่รอบช่อง (x, y): orient "h" = แนวนอน · "v" = แนวตั้ง · ชิดขอบแล้วเลื่อนเข้าให้กว้างครบเสมอ (Mahapralaya)
function bandTiles(map, x, y, orient, width) {
  const v = orient === "v", span = v ? map.cols : map.rows, w = Math.min(width, span);
  const a0 = Math.max(0, Math.min(span - w, (v ? x : y) - Math.floor((w - 1) / 2)));
  const out = [];
  for (let a = a0; a < a0 + w; a++) for (let b = 0; b < (v ? map.rows : map.cols); b++) out.push(v ? { x: a, y: b } : { x: b, y: a });
  return out;
}
// cone = กรวย (มิโดริยะ: Smash) — แถว i (1..len) กว้าง 2i−1 (+ ขนาดตัว − 1) กลางตรงกลางตัว · ไม่สน width
//  fan ≥ 0 (Master — Twin Sword Slam / Knockdown Slash · GRID_PLAN §7.34): แนวตรงกว้างเท่าตัว ยาว len + แฉกเฉียงจากมุมหน้าตัวสองข้าง แฉกละ fan ช่อง
//   (fan 0 = แนวตรงกว้างเท่าตัวอย่างเดียว) · pad = แนวตรงกว้างเกินตัวข้างละ pad ช่อง (Knockdown กว้าง 5 / 7 บนตัว 1×1 — pad 2 / 3) · ไม่ใช้ width/cone/arc
//  boxes = [ตรง, เฉียง, ขนาด=3] (Master — Twin Sword Slam ตามภาพของเพื่อนผู้ใช้ 2026-11-15): จุดระเบิดกรอบ s×s ช่อง
//   ตรง: กรอบต่อกันไปข้างหน้า (กลางกรอบ = แถวขวาง lo+1) · เฉียงขึ้น/ลง: กรอบที่ k อยู่ข้างหน้า s(k−1)+1…sk และเยื้องข้าง sk ช่อง
//   จำนวนกรอบเกินกระดาน (เช่น 99) = ยาวสุดแผนที่ — หยุดเมื่อกรอบหลุดกระดานทั้งกรอบ
function lineTiles(map, x, y, dir, len, width, size = 1, arc = 0, cone = false, fan = -1, pad = 0, boxes = null) {
  syncWrap(map);
  const v = LINE_DIRS[dir];
  if (!v) return [];
  const [fx, fy] = v;
  const sx = -fy, sy = fx; // แกนขวาง (ตั้งฉากกับทิศ)
  const half = Math.floor(width / 2);
  const n = Math.max(1, size | 0), c = Math.floor((n - 1) / 2);
  const cx = x + c, cy = y + c;
  const edge = fx + fy > 0 ? n - 1 - c : c; // จากกลางตัวถึงขอบด้านที่หัน
  const out = [];
  if (Array.isArray(boxes)) {
    const lo = sx + sy > 0 ? -c : -(n - 1 - c);
    const seen = new Set();
    const s = Math.max(1, boxes[2] | 0 || 3), j0 = lo + Math.ceil((n - 1) / 2) - Math.floor((s - 1) / 2); // กรอบตรงกลางตัว (ตัวคู่เอียงไปทาง +1 เหมือนเดิม · ตัว 1×1 กลางพอดี — Master patch 1)
    const cap = Math.ceil(((map.cols || 14) + (map.rows || 14)) / s) + 1; // กรอบเกินนี้หลุดกระดานแน่
    const box = (i0, jb) => {
      let hit = false;
      for (let i = i0; i < i0 + s; i++) for (let j = jb; j < jb + s; j++) {
        const tx = cx + fx * (edge + i) + sx * j, ty = cy + fy * (edge + i) + sy * j;
        if (!inBounds(map, tx, ty)) continue;
        hit = true;
        const k = wx(tx) + "," + ty;
        if (seen.has(k)) continue;
        seen.add(k); out.push({ x: wx(tx), y: ty });
      }
      return hit;
    };
    for (let b = 0; b < Math.min(boxes[0] | 0, cap); b++) if (!box(1 + s * b, j0)) break;
    for (let k = 1; k <= Math.min(boxes[1] | 0, cap); k++) { const i0 = s * (k - 1) + 1; const a = box(i0, j0 - s * k), b = box(i0, j0 + s * k); if (!a && !b) break; }
    return out;
  }
  if (fan >= 0) {
    const lo = sx + sy > 0 ? -c : -(n - 1 - c), hi = sx + sy > 0 ? n - 1 - c : c;
    const push = (i, j) => {
      const tx = cx + fx * (edge + i) + sx * j, ty = cy + fy * (edge + i) + sy * j;
      if (inBounds(map, tx, ty)) out.push({ x: wx(tx), y: ty });
    };
    const pd = Math.max(0, pad | 0);
    for (let i = 1; i <= len; i++) for (let j = lo - pd; j <= hi + pd; j++) push(i, j);
    for (let i = 1; i <= fan; i++) { push(i, lo - pd - i); push(i, hi + pd + i); }
    return out;
  }
  if (arc > 0) {
    // แกนขวางของตัว: lo..hi (นับจากกลางตัว) · แถว i = 0 คือแถวขอบหน้าของตัว (เอาเฉพาะช่องข้างตัว)
    const lo = sx + sy > 0 ? -c : -(n - 1 - c), hi = sx + sy > 0 ? n - 1 - c : c;
    for (let i = 0; i <= arc; i++) {
      const reach = arc - i;
      for (let j = lo - reach; j <= hi + reach; j++) {
        if (i === 0 && j >= lo && j <= hi) continue;
        const tx = cx + fx * (edge + i) + sx * j, ty = cy + fy * (edge + i) + sy * j;
        if (inBounds(map, tx, ty)) out.push({ x: wx(tx), y: ty });
      }
    }
    return out;
  }
  for (let i = 1; i <= len; i++) {
    const lo = cone ? -(i - 1) - c : -half, hi = cone ? (i - 1) + (n - 1 - c) : width - 1 - half;
    for (let j = lo; j <= hi; j++) {
      const tx = cx + fx * (edge + i) + sx * j, ty = cy + fy * (edge + i) + sy * j;
      if (inBounds(map, tx, ty)) out.push({ x: wx(tx), y: ty });
    }
  }
  return out;
}
// ตีปกติแบบแนวตรง (ไรโด ฮิคารุ: แบล็คคิง / กิงกะ "1×3"): ตีได้เฉพาะช่องที่อยู่แนวตรงจากขอบตัว 4 ทิศ ห่าง range[0]..range[1]
//  ตัวใหญ่ = ทุกแถว/คอลัมน์ที่ตัวกิน (ช่องหน้าแต่ละช่องของขอบเป็น 1 แนว)
//  คืน [{ dir, j (ช่องที่เท่าไรของขอบ), tiles: [{ x, y, i }] }] — tiles ตัดที่ขอบกระดาน
function laneSets(map, x, y, size, range) {
  syncWrap(map);
  const n = Math.max(1, size | 0), out = [];
  for (const [dir, [fx, fy]] of Object.entries(LINE_DIRS)) {
    for (let j = 0; j < n; j++) {
      // ช่องขอบตัวด้านที่หัน (j = ลำดับตามแกนขวาง)
      const ex = fx > 0 ? x + n - 1 : fx < 0 ? x : x + j;
      const ey = fy > 0 ? y + n - 1 : fy < 0 ? y : y + j;
      const tiles = [];
      for (let i = range[0]; i <= range[1]; i++) {
        const tx = ex + fx * i, ty = ey + fy * i;
        if (inBounds(map, tx, ty)) tiles.push({ x: wx(tx), y: ty, i });
      }
      out.push({ dir, j, tiles });
    }
  }
  return out;
}
// ช่องทั้งหมดที่ตีแบบแนวตรงถึง (ไฮไลต์แดง / ระยะอันตราย)
function laneTiles(map, x, y, size, range) {
  const seen = new Set(), out = [];
  for (const l of laneSets(map, x, y, size, range)) {
    for (const t of l.tiles) { const k = key(t.x, t.y); if (!seen.has(k)) { seen.add(k); out.push({ x: t.x, y: t.y }); } }
  }
  return out;
}
// แนวที่เป้า (กล่อง { x, y, size }) อยู่ — ไม่อยู่แนวไหน = null · ตัวใหญ่ทับหลายแนว = แนวที่ใกล้กลางตัวผู้ตีสุด
//  คืน { dir, j, tiles } (tiles = ทั้งแนว ห่าง 1..range[1] — ทุกคนในนี้โดน)
//  face = ตีทั้งด้าน (กิงกะ: ช่องติดตัวทั้งด้านที่เป้าอยู่ กว้างเท่าตัว) — tiles = ทุกแนวของด้านนั้น
// len = ความยาวแนวที่โดนจริง (ไม่ใส่ = ปลายระยะตี) — เรียวกิ: เล็งประชิด [1, 1] แต่ฟันยาว 2 ช่อง (เป้า + คนด้านหลัง)
function laneOf(map, x, y, size, range, target, face = false, len = 0) {
  if (!target) return null;
  const n = Math.max(1, size | 0), mid = (n - 1) / 2;
  let best = null;
  for (const l of laneSets(map, x, y, n, range)) {
    if (!l.tiles.some((t) => covers(target, t.x, t.y))) continue;
    const off = Math.abs(l.j - mid);
    if (!best || off < best.off) best = { ...l, off };
  }
  if (!best) return null;
  const sets = laneSets(map, x, y, n, [1, Math.max(range[1], len || 0)]);
  if (face) return { dir: best.dir, j: best.j, tiles: sets.filter((l) => l.dir === best.dir).flatMap((l) => l.tiles) };
  const full = sets.find((l) => l.dir === best.dir && l.j === best.j);
  return { dir: best.dir, j: best.j, tiles: full.tiles };
}
// ตีปกติเป็นกรอบ (ฮุค strikeRect — ชิโร่ Nine Lives Blade Works: ลึก 2 × กว้าง 3) ทางทิศของเป้า
//  ทิศ = แกนที่เป้าห่างจากกลางตัวผู้ตีมากกว่า (เท่ากัน = แนวนอน) · กรอบเริ่มจากช่องติดขอบตัว กว้าง width (+ ขนาดตัว − 1) กลางตรงกลางตัว
//  คืน { dir, tiles } — tiles ตัดที่ขอบกระดาน · เป้าไม่อยู่ในกรอบ = null
function rectToward(map, x, y, size, target, depth, width) {
  syncWrap(map);
  if (!target) return null;
  const n = Math.max(1, size | 0), tn = Math.max(1, (target.size | 0) || 1);
  const dx = wdx(x + (n - 1) / 2, target.x + (tn - 1) / 2), dy = (target.y + (tn - 1) / 2) - (y + (n - 1) / 2);
  if (!dx && !dy) return null;
  const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  const [fx, fy] = LINE_DIRS[dir];
  const half = Math.floor((Math.max(1, width) - 1) / 2);
  const tiles = [];
  for (let d = 1; d <= depth; d++) {
    for (let w = -half; w <= n - 1 + half; w++) {
      const tx = fx > 0 ? x + n - 1 + d : fx < 0 ? x - d : x + w;
      const ty = fy > 0 ? y + n - 1 + d : fy < 0 ? y - d : y + w;
      if (inBounds(map, tx, ty)) tiles.push({ x: wx(tx), y: ty });
    }
  }
  if (!tiles.some((t) => covers(target, t.x, t.y))) return null;
  return { dir, tiles };
}
// ตีปกติเป็นกรวย (ฮุค strikeCone — โจชัว ร่างนกฟีนิกซ์: กรวย 3) ทางทิศของเป้า — ทิศเลือกแบบ rectToward · ช่องแบบ lineTiles cone
//  คืน { dir, tiles } · เป้าไม่อยู่ในกรวย = null
function coneToward(map, x, y, size, target, len) {
  syncWrap(map);
  if (!target) return null;
  const n = Math.max(1, size | 0), tn = Math.max(1, (target.size | 0) || 1);
  const dx = wdx(x + (n - 1) / 2, target.x + (tn - 1) / 2), dy = (target.y + (tn - 1) / 2) - (y + (n - 1) / 2);
  if (!dx && !dy) return null;
  const dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
  const tiles = lineTiles(map, x, y, dir, len, 1, n, 0, true);
  if (!tiles.some((t) => covers(target, t.x, t.y))) return null;
  return { dir, tiles: tiles.map((t) => ({ x: t.x, y: t.y })) };
}
// ตีปกติเป็นแนวยิง (ฮุค strikeRay(p) → { len, width, diag } — ไจกะ ตั้งปืน · GRID_PLAN §7.48)
//  diag = เล็งได้รอบทิศ 360° (ผู้ใช้ 2026-12-04): เส้นจากกลางตัวผ่านกลางเป้าไปจนยาว len (นับแบบเชบีเชฟ = ช่องตามแกนหลัก)
//   · width 3 = เส้นขนานเยื้องตั้งฉากข้างละ 1 ช่อง · ไม่ใส่ diag = 4 ทิศตรงแบบเดิม (rayTiles)
//  เป้าเล็งได้ = ห่างแบบเชบีเชฟไม่เกิน len · ตัดขอบกระดาน · Colony ไม่เกินครึ่งวง → { dir: [vx, vy], tiles } · null = เล็งไม่ได้
const RAY_DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function rayCap(len) { const W = wrapCols(); return Math.max(1, Math.min(len | 0 || 1, W ? Math.floor(W / 2) : 99)); }
function rayTiles(map, x, y, size, dir, len, width) {
  syncWrap(map);
  const n = Math.max(1, size | 0), c = Math.floor((n - 1) / 2);
  const ox = x + c, oy = y + c;
  const [dx, dy] = dir;
  const half = Math.min(1, Math.floor((Math.max(1, width) - 1) / 2));
  const W = wrapCols();
  const L = rayCap(len);
  const out = [], seen = new Set();
  const add = (tx, ty) => {
    if (!inBounds(map, tx, ty)) return;
    const k = key(wx(tx), ty);
    if (seen.has(k) || (tx >= x && tx < x + n && ty >= y && ty < y + n && !W)) return;
    seen.add(k); out.push({ x: wx(tx), y: ty });
  };
  for (let d = 1; d <= L; d++) {
    const cx = ox + dx * d, cy = oy + dy * d;
    if (!inBounds(map, cx, cy) && !(half && (inBounds(map, cx - dx, cy) || inBounds(map, cx, cy - dy)))) break;
    add(cx, cy);
    if (!half) continue;
    if (dx && dy) { add(cx - dx, cy); add(cx, cy - dy); }
    else { add(cx - dy, cy + dx); add(cx + dy, cy - dx); }
  }
  return out;
}
// เส้นมุมใดก็ได้จากกลางตัว (ox+0.5, oy+0.5) ไปทาง (vx, vy) — สุ่มจุดถี่ตามเส้น (+ เส้นขนานเยื้อง ±1 ตั้งฉาก) แล้วเก็บช่องที่ผ่าน
function rayLine(map, x, y, size, vx, vy, len, width) {
  syncWrap(map);
  const n = Math.max(1, size | 0);
  const W = wrapCols();
  const L = rayCap(len);
  const m = Math.max(Math.abs(vx), Math.abs(vy)) || 1;
  const ux = vx / m, uy = vy / m; // ก้าวละ 1 ช่องตามแกนหลัก
  const e = Math.hypot(vx, vy) || 1, px = -vy / e, py = vx / e; // ตั้งฉาก (หน่วยยุคลิด)
  const half = Math.min(1, Math.floor((Math.max(1, width) - 1) / 2));
  const cx = x + n / 2, cy = y + n / 2;
  const out = [], seen = new Set();
  for (let o = -half; o <= half; o++) {
    for (let t = 0.05; t <= L + n / 2 - 0.5 + 1e-6; t += 0.05) {
      const fx = cx + ux * t + px * o, fy = cy + uy * t + py * o;
      const tx = Math.floor(fx), ty = Math.floor(fy);
      if (!inBounds(map, tx, ty)) continue;
      if (!W && tx >= x && tx < x + n && ty >= y && ty < y + n) continue;
      const k = key(wx(tx), ty);
      if (seen.has(k)) continue;
      seen.add(k); out.push({ x: wx(tx), y: ty });
    }
  }
  return out;
}
function rayToward(map, x, y, size, target, len, width, diag) {
  if (!target) return null;
  const n = Math.max(1, size | 0), tn = Math.max(1, (target.size | 0) || 1);
  const vx = wdx(x + (n - 1) / 2, target.x + (tn - 1) / 2), vy = (target.y + (tn - 1) / 2) - (y + (n - 1) / 2);
  if (!vx && !vy) return null;
  if (diag) {
    // เชบีเชฟจากขอบตัวถึงขอบเป้า ≤ len
    const gx = Math.max(0, Math.abs(vx) - (n - 1) / 2 - (tn - 1) / 2), gy = Math.max(0, Math.abs(vy) - (n - 1) / 2 - (tn - 1) / 2);
    if (Math.max(gx, gy) > rayCap(len)) return null;
    const tiles = rayLine(map, x, y, n, vx, vy, len, width);
    return tiles.some((t) => covers(target, t.x, t.y)) ? { dir: [vx, vy], tiles } : null;
  }
  const va = Math.atan2(vy, vx);
  let best = null;
  for (const dir of RAY_DIRS8.slice(0, 4)) {
    const tiles = rayTiles(map, x, y, n, dir, len, width);
    if (!tiles.some((t) => covers(target, t.x, t.y))) continue;
    let da = Math.abs(Math.atan2(dir[1], dir[0]) - va);
    if (da > Math.PI) da = Math.PI * 2 - da;
    if (!best || da < best.da) best = { dir, tiles, da };
  }
  return best ? { dir: best.dir, tiles: best.tiles } : null;
}
// ผู้เล่นที่ยังอยู่ซึ่งยืนในชุดช่องที่ให้มา (ตัวใหญ่ = ช่องไหนของตัวโดนก็นับ)
function unitsOnTiles(units, tiles) {
  const set = new Set(tiles.map((t) => tk(t.x, t.y)));
  return units.filter((u) => u.alive && footprint(u.x, u.y, sizeOf(u)).some((t) => set.has(key(t.x, t.y))));
}
// เป้าที่ตีปกติได้จากช่อง (x, y) ด้วยระยะ range (ไม่รวมตัวเองและพวกเดียวกัน)
function attackTargets(attacker, x, y, range, units, { isAlly = () => false } = {}) {
  const from = { x, y, size: sizeOf(attacker) };
  return units.filter((u) => u.alive && u.id !== attacker.id && !isAlly(attacker, u) && inRange(range, dist(from, u)));
}

// ---------- ตีสวน / ถอย ----------
// ผู้โดนตี (ยังรอด) สวนได้ไหม: ผู้ตีต้องอยู่ในระยะโจมตีของผู้โดนตี
function canCounter(defenderRange, attackerPos, defenderPos) {
  return inRange(defenderRange, dist(attackerPos, defenderPos));
}
// หลังโดนสวน ผู้ตีถอย 1 ช่องออกจากผู้สวน
//  ทิศ: ตามแกนที่ห่างกันมากกว่า · ห่างเท่ากัน (แนวทแยง) ลองแกนตั้งก่อนแล้วแกนนอน
//  ไม่มีช่องว่างให้ถอย (สิ่งกีดขวาง/ขอบ/ตัวละคร/blocked) = ไม่ขยับ และ collide = true (ชน −1)
//  ถอยลงน้ำแข็ง = ไถลต่อจนสุดแนวน้ำแข็ง (slideLine) → มี via = ช่องน้ำแข็งช่องแรก (ไม่ไถล = ไม่มี via)
function pushback(map, attackerPos, defenderPos, units, { selfId = null, blocked = null } = {}) {
  syncWrap(map);
  const dx = wdx(defenderPos.x, attackerPos.x), dy = attackerPos.y - defenderPos.y;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  let dirs;
  if (Math.abs(dx) > Math.abs(dy)) dirs = [[sx, 0]];
  else if (Math.abs(dy) > Math.abs(dx)) dirs = [[0, sy]];
  else dirs = [[0, sy], [sx, 0]];
  const dir = dirs.find(([ux, uy]) => !wallBlocks(map, attackerPos.x, attackerPos.y, attackerPos.y + uy) && freeTile(map, attackerPos.x + ux, attackerPos.y + uy, units, selfId, blocked));
  if (!dir) return { x: attackerPos.x, y: attackerPos.y, moved: false, collide: true };
  const nx = wx(attackerPos.x + dir[0]), ny = attackerPos.y + dir[1];
  if (isIce(map, nx, ny)) {
    const s = slideLine(map, nx, ny, dir[0], dir[1], units, selfId, blocked);
    if (s.tiles.length > 1) return { x: s.x, y: s.y, moved: true, collide: false, via: { x: nx, y: ny } };
  }
  return { x: nx, y: ny, moved: true, collide: false };
}

// ---------- ผลของช่องตอนจบตา ----------
// ผลของช่องพิเศษที่ยูนิตยืนอยู่ตอนจบตาของตัวเอง (จุดฟื้นฟูแยกไว้ที่ isHeal) → descriptor ให้ phases/action.js ลงผล
//  { kind: "thorns", turns }  = ติดพิษร้าย (ผู้เรียกเช็คต้านสถานะเอง)
//  { kind: "lava", dmg }      = เสียพลังชีวิต (ลดเกราะก่อน)
//  { kind: "whirl", dir, to } = โดนกระแสดัน 1 ช่องตาม map.flow · to = null เมื่อช่องนั้นไม่ว่าง (ไม่ขยับ)
//  ช่องอื่น = null
function endTurnTile(map, x, y, units = [], { selfId = null, blocked = null } = {}) {
  syncWrap(map);
  const kind = specialAt(map, x, y);
  const info = TERRAIN_INFO[kind];
  if (!info || !info.end) return null;
  if (info.end === "thorns") return { kind, turns: info.poison };
  if (info.end === "lava") return { kind, dmg: info.dmg };
  if (info.end === "flame") return { kind, turns: info.burn, x, y }; // พื้นไฟ (server/whistle.js flameEnd — เช็คทีมเจ้าของ)
  if (info.end === "lift") return { kind }; // Colony: ดีดขึ้น 4 แถว (server/colony.js liftUnit)
  if (info.end === "belt") return { kind, dir: (map.flow && map.flow[key(x, y)]) || "right" }; // Colony: สายพาน (server/colony.js beltUnit)
  if (info.end === "warp") return { kind, x, y }; // Colony: วาร์ปไปแท่นคู่ (server/colony.js warpUnit)
  if (info.end === "whirl") {
    const dir = map.flow && map.flow[key(x, y)];
    const v = LINE_DIRS[dir];
    if (!v) return null;
    const to = freeTile(map, x + v[0], y + v[1], units, selfId, blocked) ? { x: wx(x + v[0]), y: y + v[1] } : null;
    return { kind, dir, to };
  }
  return null;
}

// ---------- ระยะอันตราย ----------
// ช่องทั้งหมดที่ unit "เดินแล้วตีถึง" ในตาเดียว (ไฮไลต์แดงตอนเลือกเดิน / ปุ่มระยะอันตราย)
//  คืน { move: Set<key>, threat: Set<key> } — threat ไม่รวมช่องที่เดินถึงได้อยู่แล้ว
//  ตัวใหญ่: move = ทุกช่องที่ตัวไปทับได้ (รวมทั้งตัว ไม่ใช่แค่มุม)
//  opts.lane = ตีแบบแนวตรง (laneTiles) แทนข้าวหลามตัด
function threatZone(map, unit, mov, range, units, opts = {}) {
  syncWrap(map);
  const reach = reachable(map, unit, mov, units, opts);
  const s = sizeOf(unit);
  const move = new Set();
  for (const n of reach.values()) for (const t of footprint(n.x, n.y, s)) move.add(key(t.x, t.y));
  const threat = new Set();
  for (const n of reach.values()) {
    for (const t of opts.lane ? laneTiles(map, n.x, n.y, s, range) : tilesInRange(map, n.x, n.y, range, s)) {
      const k = key(t.x, t.y);
      if (!move.has(k)) threat.add(k);
    }
  }
  return { move, threat };
}

// ---------- จุดเกิด / ร้านค้า ----------
// แจกจุดเกิดตอนเริ่มเกม/เปลี่ยนภูมิภาค: สุ่ม · โหมดทีมให้เพื่อนร่วมทีมได้จุดที่อยู่ติดกัน
//  (จุดเกิดเรียงตามมุมรอบกลางกระดาน → ทีมได้จุดที่ต่อกันเป็นช่วง)
//  players = [{ id, teamId? }] · คืน { [id]: { x, y } } · คนเกินจำนวนจุดเกิดไม่ได้ช่อง (ห้องรับได้ 7 = จุดเกิด 7)
function assignSpawns(map, players, { teamMode = false, rng = Math.random } = {}) {
  const cx = (map.cols - 1) / 2, cy = (map.rows - 1) / 2;
  const ring = [...map.spawns].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  // เรียงผู้เล่นเป็นก้อนตามทีม (ลำดับทีมสุ่ม) แล้ววางลงวงจุดเกิดเริ่มจากจุดสุ่ม
  let order;
  if (teamMode) {
    const groups = {};
    for (const p of players) (groups[p.teamId || `_${p.id}`] ||= []).push(p);
    order = shuffle(Object.values(groups)).flatMap((g) => shuffle(g));
  } else {
    order = shuffle(players);
  }
  const offset = Math.floor(rng() * ring.length);
  const out = {};
  order.forEach((p, i) => {
    if (i >= ring.length) return;
    const s = ring[(offset + i) % ring.length];
    out[p.id] = { x: s.x, y: s.y };
  });
  return out;
}
// สุ่มจุดตั้งร้านค้ามายา: ไม่ซ้ำจุดเดิม · ข้ามจุดที่มีคนยืน · ไม่มีจุดว่างเลย = คงจุดเดิม (หรือ null)
function pickShopSpot(map, units, prev, rng = Math.random) {
  const free = map.shopSpots.filter((s) => !unitAt(units, s.x, s.y) && !map.terrain[key(s.x, s.y)] && !(prev && s.x === prev.x && s.y === prev.y)); // ช่องพัง (chasm) ตั้งร้านไม่ได้
  if (!free.length) return prev || null;
  const s = free[Math.floor(rng() * free.length)];
  return { x: s.x, y: s.y };
}
// ยืนติดร้าน (ระยะ 1 จากขอบร้าน · ร้าน size×size — 2×2 ตั้งแต่ 2026-11-08) ถึงซื้อได้
// ยืนติดร้านไหม — ร้านเป็นสี่เหลี่ยม w×h (ร้านปกติ 1×1 · พ่อค้าเร่ 2×1) · ข้อมูลเก่าที่มีแค่ size = จัตุรัส
function nearShop(pos, shop) {
  if (!shop) return false;
  const w = shop.w || shop.size || 1, h = shop.h || shop.size || 1;
  let best = Infinity;
  for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) best = Math.min(best, dist(pos, { x: shop.x + dx, y: shop.y + dy, size: 1 }));
  return best === 1;
}

// state.board จาก server ส่ง heal เป็น array ของ "x,y" — แปลงกลับเป็นรูปเดียวกับแผนที่ฝั่ง server ก่อนส่งให้ฟังก์ชันในไฟล์นี้
function normalizeMap(pub) {
  if (!pub) return null;
  setWrap(pub.wrap ? pub.cols : 0); // Colony: กระดานต่อวงรอบ (ระยะ/เดินนับวง)
  return {
    ...pub,
    terrain: pub.terrain || {}, special: pub.special || {}, flow: pub.flow || {}, healKind: pub.healKind || "heal",
    heal: pub.heal instanceof Set ? pub.heal : new Set(pub.heal || []),
  };
}

export {
  COLS, ROWS, DIRS, LINE_DIRS, MAPS, TERRAIN_INFO, MOON_AREA, MOON, isMoonArea, UNBREAKABLE,
  COLONY_AREA, COLONY, isColonyArea, FODLAN_AREA, FODLAN_STAGES, isFodlanArea, EOS_AREA, isEosArea, NAUTILUS_AREA, NAUTILUS_STAGES, isNautilusArea, RT_AREAS, isRoadtripArea,
  OBERON_AREA, OBERON_FIELD, isOberonArea,
  key, mapOf, inBounds, isObstacle, isHeal, dist, inRange, unitAt,
  setWrap, wrapCols, wx, wdx, wallBlocks,
  sizeOf, boxOf, footprint, covers, bigFits, growPlan, pushOutTile, placeBig,
  specialAt, moveCost, stepCost, terrainEvade, terrainAtk, tileInfo, freeTile, bushPatchOf, isIce, slickFor, slideLine,
  reachable, reachableBig, reachableGhost, pathTo, trailCost, stepPath, patchMap,
  tilesInRange, aoeTiles, bandTiles, lineTiles, laneSets, laneTiles, laneOf, rectToward, coneToward, rayTiles, rayLine, rayToward, rayCap, unitsOnTiles, attackTargets,
  canCounter, pushback, threatZone, endTurnTile,
  assignSpawns, pickShopSpot, nearShop,
  normalizeMap,
};
