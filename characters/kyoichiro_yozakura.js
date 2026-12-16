// ============================================================
//  เคียวอิจิโร่ โยซากุระ (Mission: Yozakura Family) — มนุษย์ · ยาก · id "kyoichiro_yozakura" — สเปกผู้ใช้ 2026-12-09 (GRID_PLAN §7.49)
//
//  HP 10 / เกราะ 5 / พลังโจมตี 1 (ค่าพื้นฐาน) · ตีปกติ "ลวดบาด" ระยะ [1, 2] เป้าเดียว ไม่มีธาตุ (ปัดได้ตามปกติ)
//  สกิลพื้นฐาน อุ้งเท้าปีศาจ (1 แต้ม): พุ่ง 2 ช่อง 8 ทิศ · 3 ครั้ง คูลดาวน์แยกครั้งละ 2 เทิร์น · ใช้กี่ครั้งต่อเทิร์นก็ได้
//    พุ่งเสร็จ = นับระยะเดินใหม่เต็ม (engine.freshMove) · ไม่กินโควตา · ไม่ล็อกการเดิน
//  สกิลรอง ไยแมงมุมเหล็ก (1 แต้ม · 2 ครั้งต่อเทิร์น · ไม่กินโควตา): เลือกช่องในระยะ 4 + มุม 360° (ช่องเล็ง) →
//    ลวดตรงผ่านกลางช่องนั้น ยืดออกทั้งสองฝั่งจนชนสิ่งกีดขวาง/ขอบ · ผ่านตัวคนได้ · ไขว้กันได้ (X / ตาราง)
//    สูงสุด 6 เส้น (เส้นที่ 7 = เส้นเก่าสุดหาย) · อยู่ 5 เทิร์น · ศัตรูตี (ตีปกติใส่ลวด / สกิลโจมตีพื้นที่ที่คลุมลวด) 2 ครั้ง = ขาด
//    ทุกคนเห็นลวด (ประกายจาง)
//    ยืดหยุ่น: ฝ่าลวดได้ไม่จำกัดระยะ · จบตาเดินของคนที่ฝ่า = ลวดดีดตั้งฉากกับเส้น ไกลเท่าที่ฝ่าลึก (ข้ามกลับไปอีกฝั่ง)
//      ฝ่าหลายเส้น = แรงตั้งฉากรวมกันเป็นทิศเดียว (ตาราง = กรง) · ดาเมจดีด 1 · ชนสิ่งกีดขวาง/คนระหว่างทาง +2 (คนที่ถูกชนเสีย 2)
//      ฝ่ายเจ้าของ (รวมตัวเอง) ไม่เสียดาเมจ · หลบได้ (หลบ = ลวดดีดกลับเฉยๆ ไม่พาใคร) · ปัดไม่ได้ (เดินฝ่าเอง)
//    ปุ่มโหมด (ทั้งใย · ฟรี · กดได้ในตาตัวเอง): ดักศัตรู (ฝ่ายเราเดินผ่านเฉยๆ) / ดีดทุกคน (รวมตัวเอง)
//    ธาตุ: ลวดเริ่มไม่มีธาตุ · ติดธาตุจากสกิล/ตีธาตุที่ลงบนช่องลวด และดูดคราบของคนที่ฝ่า (คนนั้นหายติดคราบ)
//      ลวดมีธาตุแล้วโดนธาตุอื่น = ปฏิกิริยาตลอดเส้น (ทุกคนบนแนวลวดยกเว้นฝ่ายเจ้าของ) แล้วลวดกลับไม่มีธาตุ
//        ลามผ่านจุดไขว้ไปเส้นที่มีธาตุ (เส้นละครั้ง · เส้นไม่มีธาตุไม่นำ)
//      ลมโดนลวดมีธาตุ = พัดธาตุนั้นใส่ทุกคนรอบเส้น 1 ช่อง (ดาเมจ 1) · หินโดนลวดมีธาตุ = ตกผลึก ตรึงทุกคนบนเส้น 1 เทิร์น
//      ลวดใส่ธาตุให้คนตอนดีดกระเด็น · คลังธาตุ 4 ช่อง (ซ้ำได้): ลวดติดธาตุ = สำเนาเข้าคลัง · เต็ม = ไม่รับเพิ่ม
//  ท่าไม้ตาย ได้เวลาเลิกงานสักที (2 แต้ม): ดึงลวดทุกเส้นเข้าหาตัว — เส้นเลื่อนขนานกวาดทุกคนระหว่างเส้นกับตัว
//    ศัตรูที่โดนถูกลากมากองรอบตัว · ดาเมจเส้นละ 1 + ธาตุของแต่ละเส้นตามลำดับ (ปฏิกิริยาต่อกัน) · หลบ/ปัดได้รายคน
//    โหมดดักศัตรู = ฝ่ายเราไม่โดน · โหมดดีดทุกคน = ฝ่ายเราถูกลากด้วย (ไม่เสียดาเมจ) · ลวดหายหมด
//  สกิลติดตัว สายลับแรงค์ S+: ลวดดีดศัตรู (ไม่หลบ) ตัวละ 1 ครั้ง → ฟื้นพลังชีวิต 1 · อุ้งเท้าปีศาจคืน 1 ครั้ง · แต้มสกิล +1
//    ใส่ธาตุจากคลังให้ลวดที่อยู่ในระยะเดิน (ฟรี · ในตาตัวเอง · มีธาตุอยู่แล้ว = ปฏิกิริยาตลอดเส้น)
//
//  การตัดสินของ Claude (ผู้ใช้ไม่ได้ระบุ — จดไว้ใน GRID_PLAN §7.49):
//    "ฝ่า" = เส้นตรงจากช่องเริ่มตาเดินถึงช่องจบตาตัดผ่านลวด (ไม่นับการถูกผลักนอกตาตัวเอง) · ยืนบนเส้นพอดี = ไม่ฝ่า
//    ตีลวด = ตีปกติใส่ช่องลวด ("kyoWire:<เจ้าของ>:<id>:x,y" · ระยะเหมือนตีคน · ธาตุของการตีติดลวด) · ตีคนที่ยืนบนลวด = ไม่นับ
//    ธาตุจากการตีคน (ดาเมจมีธาตุลงที่คนบนช่องลวด) = ลวดติดธาตุด้วย · พื้นธาตุ (ลาวา/น้ำ) ไม่ติด
//    ตัวใหญ่ (2×2+) ไม่ถูกดีด/ลาก แต่ยังเสียดาเมจ · ลวดของคนที่ไม่ใช่ร่างเคียวอิจิโร่แล้ว (Echo คืนร่าง) หายทั้งใย
//    คลังใส่ธาตุ: ช่องใดช่องหนึ่งของลวดห่างไม่เกินระยะเดินปกติ (แมนฮัตตันจากขอบตัว)
// ============================================================

const lazyRequire = require("../server/lazyRequire")(require);
const Board = require("../server/board");
const PassiveSeal = require("../server/passiveSeal");

const ID = "kyoichiro_yozakura";
const DIR = "/characters/kyoichiro_yozakura";
const IMG = { card: `${DIR}/kyoichiro.jpg`, model: `${DIR}/kyoichiro_model.webp`, basic: `${DIR}/skill1.jpg`, secondary: `${DIR}/skill2.webp`, ultimate: `${DIR}/skill3.webp`, fist: `${DIR}/skill3_fist.webp` }; // fist = ปุ่มหมัดลวด (เฟรมจากคลิป ult2_start)
// คีย์เสียงใน client/src/audio.js (ไฟล์ client/public/characters/kyoichiro_yozakura/sfx/)
const VIDEO = {
  start: `${DIR}/ult_start.mp4`, hit: `${DIR}/ult_hit.mp4`, // แบบรวบ — ผู้ใช้ส่ง 2026-12-09 (12.3 / 8.2 วิ)
  fistStart: `${DIR}/ult2_start.mp4`, fistHit: `${DIR}/ult2_hit.mp4`, // แบบหมัดลวด — ผู้ใช้ส่ง 2026-12-09 (10.5 / 5.8 วิ)
};
const CUT = { start: "kyoUltStart", hit: "kyoUltHit", fistStart: "kyoFistStart", fistHit: "kyoFistHit" };
const SFX = { dash: "kyo_dash", place: "kyo_place", snap: "kyo_snap", cut: "kyo_cut", gather: "kyo_ult_gather", ultHit: "kyo_ult_hit", slash: "kyo_slash", infuse: "kyo_infuse" };
const DASH = { charges: 3, cd: 2, len: 2, name: "อุ้งเท้าปีศาจ" };
const WIRE = { max: 6, turns: 5, hp: 2, range: 4, perTurn: 3, name: "ไยแมงมุมเหล็ก" };
const FLING = { dmg: 1, crash: 2, bump: 1, bounce: 1, name: "ลวดดีด" }; // crash = ชนสิ่งกีดขวาง · bump = ชนคน (คนละ 1 — ผู้ใช้ 2026-12-09)
const ULT = { name: "ได้เวลาเลิกงานสักที", perWire: 1 };
// ท่าไม้ตาย 2 แบบ (ผู้ใช้ 2026-12-09): รวบ (เลือกจุดรวบ) · หมัดลวด (รวบลวดทุกเส้นเข้ามือแล้วต่อยทิศทาง 5×3 ทันที · ศัตรูเท่านั้น · ลวดละ 1 ตามลำดับเส้นพร้อมธาตุของเส้น)
const ULT_AREA = {
  gather: { kind: "tile", place: "any", range: 4, hostile: true, label: "จุดรวบ" },
  fist: { kind: "line", len: 5, width: 3, hostile: true, label: "ทิศทาง 5×3" },
};
const ULT_FORMS = {
  gather: { name: "รวบ", desc: "เลือกจุดรวบในระยะ 4 แล้วดึงลวดทุกเส้นเข้าหาจุดนั้น: คนระหว่างเส้นกับจุดรวบถูกลากมากองที่จุดรวบ · ศัตรูเสียหายเส้นละ 1 + ธาตุของเส้น (หลบ/ปัดได้) · ลวดหายหมด" },
  fist: { name: "หมัดลวด", desc: "รวบลวดทุกเส้นเข้ามือแล้วต่อยทิศทาง 5×3: ศัตรูในพื้นที่โดนลวดละ 1 ตามลำดับเส้น แต่ละครั้งเป็นธาตุของเส้นนั้น (ธาตุต่างกัน = ปฏิกิริยาต่อเนื่อง · หลบ/ปัดได้) · ลวดหายหมด" },
};
const ultForm = (opts) => (opts && opts.form === "fist" ? "fist" : "gather");
const BANK_MAX = 4;
const ON_LINE = 0.05; // |ระยะตั้งฉาก| น้อยกว่านี้ = ยืนบนเส้นพอดี (เดิม 0.25 — ลวดเฉียงที่ฝ่าตื้นๆ ถูกนับเป็น "บนเส้น" แล้วไม่ดีด · ผู้ใช้ 2026-12-10)
const STEP = 0.05;
const ELS = ["fire", "ice", "bolt", "water", "plant", "poison", "light", "dark"]; // ธาตุที่ลวดถือได้ (ติดคราบได้)
const EL_ICON = { fire: "🔥", ice: "❄️", bolt: "⚡", water: "💧", plant: "🌿", poison: "☠️", light: "✨", dark: "🌑", wind: "🌪️", rock: "🪨" };
const EL_NAME = { fire: "ไฟ", ice: "น้ำแข็ง", bolt: "สายฟ้า", water: "น้ำ", plant: "พืช", poison: "พิษ", light: "แสง", dark: "มืด", wind: "ลม", rock: "หิน" };
// เวลาฉากบนกระดาน (ms) — ต้องตรงกับ client/src/board/kyoFx.js KYO_T
const T = { dashStep: 85, snap: 520, flingBase: 300, flingTile: 75, gather: 1400, drag: 420, fist: 1300, fistHit: 1700 };

function eng() { return lazyRequire("../server/engine").engine; }
function El() { return lazyRequire("../server/element"); }
const isKyo = (p) => !!p && p.characterId === ID && (!p.summon || p.summon.full);
const fresh = () => ({ mode: "trap", wires: [], seq: 0, bank: [], dash: [0, 0, 0], wireRound: -1, wireUses: 0, flings: null, flingSeq: 0 });
const st = (p) => p.kyo || (p.kyo = fresh());
const foeOf = (engine, owner, u) => !!u && u.id !== owner.id && !engine.sameTeam(owner, u);
const ctr = (u, engine) => { const n = engine.sizeOf(u); return { x: u.pos.x + n / 2, y: u.pos.y + n / 2 }; };
const K = (x, y) => `${x},${y}`;

// ---------- เรขาคณิตของลวด ----------
// ลวดผ่านกลางช่อง (cx, cy) ทิศไปกลางช่องเล็ง (ax, ay) · ยืดทั้งสองฝั่งจนช่องถัดไปเป็นสิ่งกีดขวาง/นอกกระดาน
//  → { ox, oy (จุดกลาง), ux, uy (ทิศหน่วย), ta, tb (ปลายตามแนว ta < 0 < tb), tiles } | null
function traceWire(engine, cx, cy, ax, ay) {
  const map = engine.boardMap(), blocked = engine.boardBlocked();
  if (!Board.inBounds(map, cx, cy) || Board.isObstacle(map, cx, cy, blocked)) return null;
  const dx = ax - cx, dy = ay - cy, len = Math.hypot(dx, dy);
  if (!len) return null;
  const ux = dx / len, uy = dy / len, ox = cx + 0.5, oy = cy + 0.5;
  const seen = new Set([K(cx, cy)]), tiles = [{ x: cx, y: cy }];
  const ends = [];
  for (const s of [1, -1]) {
    let t = 0;
    for (let guard = 0; guard < 2000; guard++) {
      const nt = t + STEP;
      const x = Math.floor(ox + ux * nt * s), y = Math.floor(oy + uy * nt * s);
      if (!Board.inBounds(map, x, y) || Board.isObstacle(map, x, y, blocked)) break;
      t = nt;
      if (!seen.has(K(x, y))) { seen.add(K(x, y)); tiles.push({ x, y }); }
    }
    ends.push(t * s);
  }
  return { ox, oy, ux, uy, ta: Math.min(ends[0], ends[1]), tb: Math.max(ends[0], ends[1]), tiles };
}
const sideOf = (w, X) => w.ux * (X.y - w.oy) - w.uy * (X.x - w.ox); // ระยะตั้งฉากแบบมีเครื่องหมาย
const alongOf = (w, X) => w.ux * (X.x - w.ox) + w.uy * (X.y - w.oy);
const endA = (w) => ({ x: w.ox + w.ux * w.ta, y: w.oy + w.uy * w.ta });
const endB = (w) => ({ x: w.ox + w.ux * w.tb, y: w.oy + w.uy * w.tb });
// เส้นตรง P→Q ตัดลวด (สองฝั่งชัดเจน + จุดตัดอยู่ในช่วงลวด)
function crosses(w, P, Q) {
  const sp = sideOf(w, P), sq = sideOf(w, Q);
  if (Math.abs(sp) < ON_LINE || Math.abs(sq) < ON_LINE || Math.sign(sp) === Math.sign(sq)) return false;
  const tp = alongOf(w, P), tq = alongOf(w, Q);
  const t = tp + (tq - tp) * (sp / (sp - sq));
  return t >= w.ta - 0.3 && t <= w.tb + 0.3;
}
// ลวดสองเส้นไขว้กัน (ส่วนของเส้นตัดกัน)
function wiresCross(a, b) {
  const A0 = endA(a), A1 = endB(a), B0 = endA(b), B1 = endB(b);
  const d = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = d(B0, B1, A0), d2 = d(B0, B1, A1), d3 = d(A0, A1, B0), d4 = d(A0, A1, B1);
  return d1 * d2 <= 0 && d3 * d4 <= 0;
}
const onWire = (w, u, engine) => Board.footprint(u.pos.x, u.pos.y, engine.sizeOf(u)).some((c) => w.tiles.some((t) => t.x === c.x && t.y === c.y));

// ---------- ข้อมูลรวม ----------
function owners(engine) { return Object.values(engine.players).filter((p) => isKyo(p) && p.alive && p.kyo && p.kyo.wires.length); }
function allWires(engine) { return owners(engine).flatMap((o) => o.kyo.wires.map((w) => ({ w, o }))); }
// ลวดเส้นนี้มีผลกับ u ไหม (โหมดดักศัตรู = เฉพาะศัตรูของเจ้าของ)
const affects = (engine, o, u) => st(o).mode === "all" || foeOf(engine, o, u);
function dropWire(engine, o, w, why) {
  const s = st(o);
  s.wires = s.wires.filter((x) => x !== w);
  engine.boardFx("kyoFx", { kind: "cut", owner: o.id, wire: pubWire(o, w), why });
  if (why !== "expire") engine.sfx(SFX.cut);
}
function pubWire(o, w) {
  const a = endA(w), b = endB(w);
  return { id: w.id, owner: o.id, color: eng().colorOf(o), a, b, el: w.el || null, hits: w.hits | 0, left: w.left, tiles: w.tiles };
}

// ---------- ธาตุบนลวด ----------
function bankAdd(o, el) {
  const s = st(o);
  if (s.bank.length < BANK_MAX) s.bank.push(el);
}
// ธาตุ el เข้าลวด w (ต้นตอ src) — ไม่มีธาตุ = ติด + สำเนาเข้าคลัง · มีธาตุอื่น = ปฏิกิริยาตลอดเส้น (+ ลามจุดไขว้)
let busy = 0; // กันลวดรับธาตุจากผลของลวดเอง (ดีด/ปฏิกิริยาบนลวด/ท่าไม้ตาย)
function wireTakeElement(engine, o, w, el, src) {
  if (busy || !el || !o.alive) return;
  // สกิล/การกระทำเดียวใส่ธาตุเดียวกันให้ลวดเส้นเดิมได้ครั้งเดียว (ตรวจหาบั๊ก 2026-12-10: ดาเมจลงคนบนลวด onElementHit + พื้นที่สกิล onSkillTiles = ซ้ำ 2 ครั้ง)
  const once = `${engine.cmdSeq}:${src ? src.id : ""}:${el}`;
  if (w.lastTake === once) return;
  w.lastTake = once;
  if (el === "wind" || el === "rock") { if (w.el) busyRun(() => wireBurst(engine, o, w, el)); return; }
  if (!ELS.includes(el)) return;
  if (!w.el) {
    w.el = el;
    bankAdd(o, el);
    engine.boardFx("kyoFx", { kind: "charge", owner: o.id, wire: pubWire(o, w), el });
    engine.sfx(SFX.infuse);
    engine.log(`🕸️ ลวดของ ${o.name} ติดธาตุ${EL_NAME[el]} ${EL_ICON[el]}`);
    return;
  }
  if (w.el === el && el !== "light") return;
  busyRun(() => wireReact(engine, o, w, el, src));
}
function busyRun(fn) { busy++; try { return fn(); } finally { busy--; } }
// ปฏิกิริยาบนลวด: ลวดที่มีธาตุ a โดนธาตุ b → ทุกคนบนแนวลวด (ยกเว้นฝ่ายเจ้าของ) โดนปฏิกิริยา a+b · ลามจุดไขว้ไปเส้นที่มีธาตุ
function wireReact(engine, o, w0, b, src) {
  const E = El();
  const done = new Set();
  let frontier = [w0], step = 0;
  const lines = [];
  while (frontier.length) {
    const next = [];
    for (const w of frontier) {
      if (done.has(w) || !w.el) continue;
      done.add(w);
      const a = w.el;
      w.el = null;
      const victims = Object.values(engine.players).filter((u) => u.alive && u.pos && foeOf(engine, o, u) && onWire(w, u, engine));
      engine.boardFx("kyoFx", { kind: "react", owner: o.id, wire: { ...pubWire(o, w), el: a }, a, b, step, ids: victims.map((u) => u.id) });
      engine.withEffectSource(o, () => E.withChainBlock(victims.map((u) => u.id), () => {
        for (const u of victims) if (u.alive && u.pos) E.react(u, a, b, o);
      }));
      for (const u of victims) if (!u.alive) u.pos = null;
      lines.push(`${EL_ICON[a]}${EL_ICON[b]}${victims.length ? ` ×${victims.length}` : ""}`);
      for (const x of st(o).wires) if (!done.has(x) && x.el && wiresCross(w, x)) next.push(x);
    }
    frontier = next;
    step++;
  }
  engine.log(`🕸️ ปฏิกิริยาบนลวดของ ${o.name} ${lines.join(" → ")}`);
  void src;
}
// ลม/หินโดนลวดที่มีธาตุ: ลม = พัดธาตุใส่ทุกคนรอบเส้น 1 ช่อง (ดาเมจ 1) · หิน = ตกผลึก ตรึงทุกคนบนเส้น 1 เทิร์น
function wireBurst(engine, o, w, how) {
  const a = w.el;
  w.el = null;
  const near = (u) => Board.footprint(u.pos.x, u.pos.y, engine.sizeOf(u)).some((c) => w.tiles.some((t) => Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) <= 1));
  const victims = Object.values(engine.players).filter((u) => u.alive && u.pos && foeOf(engine, o, u) && (how === "wind" ? near(u) : onWire(w, u, engine)));
  engine.boardFx("kyoFx", { kind: how === "wind" ? "swirl" : "crystal", owner: o.id, wire: { ...pubWire(o, w), el: a }, a, ids: victims.map((u) => u.id) });
  engine.withEffectSource(o, () => {
    for (const u of victims) {
      if (!u.alive || !u.pos) continue;
      if (how === "wind") { engine.withElement(a, () => engine.dealMixed(u, 1)); }
      else {
        const acted = engine.hasActed(u.id) || engine.actorId === u.id;
        engine.applyDebuff(u, "rooted", 1, 1 + (acted ? 1 : 0));
      }
      if (u.alive && u.hp <= 0) engine.instantDeath(u);
      if (!u.alive) u.pos = null;
    }
  });
  engine.log(`🕸️ ${how === "wind" ? "พัดพา" : "ตกผลึก"}บนลวดของ ${o.name} ${EL_ICON[a]} — โดน ${victims.length} คน`);
}
// ธาตุลงช่อง (สกิล/ระเบิดธาตุ/ตีลวด) → ลวดที่ผ่านช่องเหล่านั้น
function tilesTakeElement(engine, tiles, el, src) {
  if (!el || !tiles || !tiles.length) return;
  const set = new Set(tiles.map((t) => K(t.x, t.y)));
  for (const { w, o } of allWires(engine)) {
    if (!st(o).wires.includes(w)) continue;
    if (w.tiles.some((t) => set.has(K(t.x, t.y)))) wireTakeElement(engine, o, w, el, src);
  }
}
// ศัตรูตีลวด (ตีปกติ/สกิลโจมตีพื้นที่) — 2 ครั้ง = ขาด
function hitWire(engine, o, w, by) {
  if (!st(o).wires.includes(w)) return;
  w.hits = (w.hits | 0) + 1;
  if (w.hits >= WIRE.hp) { dropWire(engine, o, w, "cut"); engine.log(`✂️ ${by ? by.name : "?"} ตัดลวดของ ${o.name} ขาด`); return; }
  engine.boardFx("kyoFx", { kind: "nick", owner: o.id, wire: pubWire(o, w) });
  engine.sfx(SFX.cut);
  engine.log(`✂️ ${by ? by.name : "?"} ฟันลวดของ ${o.name} (${w.hits}/${WIRE.hp})`);
}

// ---------- อุ้งเท้าปีศาจ ----------
const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const dashReady = (engine, p) => st(p).dash.filter((r) => engine.roundNumber >= r).length;
// ช่องลงของการพุ่ง: 2 ช่องตามทิศ (ช่องกลางต้องไม่ใช่สิ่งกีดขวาง) · ช่องที่ 2 ลงไม่ได้ = ลงช่องแรกแทน (ถ้าว่าง)
function dashTiles(engine, p) {
  if (!p.pos || engine.sizeOf(p) > 1) return [];
  const map = engine.boardMap(), blocked = engine.boardBlocked(p.id), out = [];
  for (const [dx, dy] of DIR8) {
    const x1 = p.pos.x + dx, y1 = p.pos.y + dy, x2 = p.pos.x + dx * 2, y2 = p.pos.y + dy * 2;
    if (Board.isObstacle(map, x1, y1, blocked)) continue;
    if (dx && dy && Board.isObstacle(map, p.pos.x + dx, p.pos.y, blocked) && Board.isObstacle(map, p.pos.x, p.pos.y + dy, blocked)) continue; // มุมปิดสองด้าน
    if (engine.tileFree(x2, y2, p.id)) out.push({ x: x2, y: y2, dx, dy });
    else if (engine.tileFree(x1, y1, p.id)) out.push({ x: x1, y: y1, dx, dy });
  }
  return out;
}
function dash(engine, p, tile) {
  const s = st(p);
  const opt = dashTiles(engine, p).find((t) => t.x === tile.x && t.y === tile.y);
  if (!opt) return;
  const i = s.dash.findIndex((r) => engine.roundNumber >= r);
  if (i < 0) return;
  s.dash[i] = engine.roundNumber + DASH.cd + 1;
  syncTrail(engine, p); // ปิดทางที่เดินก่อนพุ่ง (นับฝ่าลวดตามทางจริง)
  const from = { ...p.pos };
  const path = [from];
  const steps = Math.max(Math.abs(opt.x - from.x), Math.abs(opt.y - from.y));
  for (let k = 1; k <= steps; k++) path.push({ x: from.x + opt.dx * k, y: from.y + opt.dy * k });
  p.pos = { x: opt.x, y: opt.y };
  engine.freshMove(p); // นับระยะเดินใหม่เต็มจากช่องที่ลง (สเปก: "การพุ่งจะคิดช่องเดินใหม่ทุกครั้ง")
  engine.setDash({ id: p.id, path, style: "kyoDash" });
  engine.boardFx("kyoFx", { kind: "dash", id: p.id, path, color: engine.colorOf(p) });
  engine.sfx(SFX.dash);
  // Ice Spike (กฎผู้ใช้ 2026-12-09): พุ่งลงน้ำแข็ง = ไถลต่อตามทิศพุ่ง (ไถลแล้วนับระยะเดินใหม่จากช่องที่หยุด)
  const before = { ...p.pos };
  engine.ice.forcedSlides([{ id: p.id, from, to: { ...p.pos }, dir: { x: opt.dx, y: opt.dy }, path }], p);
  if (p.pos && (p.pos.x !== before.x || p.pos.y !== before.y)) engine.freshMove(p);
}

// ---------- ไยแมงมุมเหล็ก ----------
function wireTilesInRange(engine, p) {
  const map = engine.boardMap(), blocked = engine.boardBlocked();
  return Board.tilesInRange(map, p.pos.x, p.pos.y, [0, WIRE.range], engine.sizeOf(p)).filter((t) => !Board.isObstacle(map, t.x, t.y, blocked));
}
function placeWire(engine, p, center, aim) {
  const s = st(p);
  const g = traceWire(engine, center.x, center.y, aim.x, aim.y);
  if (!g) return false;
  const w = { id: ++s.seq, ...g, el: null, hits: 0, left: WIRE.turns };
  s.wires.push(w);
  // ขึงระหว่างตาเดินของใคร = นับการฝ่าเส้นนี้ตั้งแต่ช่องที่คนนั้นยืนอยู่ตอนขึง (ไม่ใช่ตั้งแต่ต้นตา)
  const actor = engine.players[engine.actorId], T0 = actor && actor.pos ? syncTrail(engine, actor) : null;
  if (T0) (T0.born = T0.born || {})[wkey(p, w)] = { ...actor.pos };
  while (s.wires.length > WIRE.max) dropWire(engine, p, s.wires[0], "old");
  if (s.wireRound !== engine.roundNumber) { s.wireRound = engine.roundNumber; s.wireUses = 0; }
  s.wireUses++;
  engine.boardFx("kyoFx", { kind: "place", owner: p.id, from: { x: p.pos.x + engine.sizeOf(p) / 2, y: p.pos.y + engine.sizeOf(p) / 2 }, wire: pubWire(p, w) });
  engine.sfx(SFX.place);
  engine.log(`🕸️ ${p.name} ขึงลวด (${s.wires.length}/${WIRE.max})`);
  return true;
}
const wireUsesLeft = (engine, p) => { const s = st(p); return s.wireRound === engine.roundNumber ? Math.max(0, WIRE.perTurn - s.wireUses) : WIRE.perTurn; };

// ---------- ลวดดีด (จบตาเดินของใครก็ได้) ----------
// เส้น P→Q ข้ามลวด w ในก้าวเล็ก (ใช้ตอนกระเด็น — crosses() เผื่อระยะบนเส้นไว้สำหรับการเดินทั้งตา)
function stepCross(w, P, Q) {
  const sp = sideOf(w, P), sq = sideOf(w, Q);
  if (!sp || Math.sign(sp) === Math.sign(sq)) return false;
  const tp = alongOf(w, P), tq = alongOf(w, Q), t = tp + (tq - tp) * (sp / (sp - sq));
  return t >= w.ta - 0.3 && t <= w.tb + 0.3;
}
// แผนกระเด็น: จากกลางช่องที่ยืน ไปตามเวกเตอร์ (vx, vy) ทีละ STEP → ช่องที่ผ่าน · ชนสิ่งกีดขวาง/คน = หยุดหน้า (crash)
//  ลวดล้อม (ผู้ใช้ 2026-12-09): ชนลวดเส้นอื่นที่มีผลกับคนนี้ (walls) = สะท้อนทิศ เด้งไปเด้งมาจนระยะรวมหมด (แรงไม่ลด · ลวดไม่สึก)
//   skip = ลวดที่ดีดคนนี้ (ผ่านได้ครั้งแรกตอนดีดกลับข้ามเส้น · หลังจากนั้นเป็นกำแพงด้วย)
//  → { path (ช่องที่ผ่านตามลำดับ), to, crash, bounces [{ owner, id, el, at }], legs (ช่องจุดหักเลี้ยว: เริ่ม → เด้ง… → จบ), dir (ทิศสุดท้าย) }
const MAX_BOUNCE = 16;
function planFling(engine, u, vx, vy, opts = {}) {
  const map = engine.boardMap(), blocked = engine.boardBlocked(u.id);
  const units = engine.boardUnits(u.id).filter((x) => x.id !== u.id);
  const walls = opts.walls || [], skip = new Set(opts.skip || []);
  let px = u.pos.x + 0.5, py = u.pos.y + 0.5;
  const L = Math.hypot(vx, vy);
  let dx = L ? vx / L : 0, dy = L ? vy / L : 0;
  const path = [{ ...u.pos }], legs = [{ ...u.pos }], bounces = [];
  let crash = null;
  if (L > 0.05) {
    let rem = L, guard = 0;
    while (rem > 1e-6 && guard++ < 5000) {
      const step = Math.min(STEP, rem);
      const P = { x: px, y: py }, Q = { x: px + dx * step, y: py + dy * step };
      let wall = null;
      for (const ww of walls) {
        if (!stepCross(ww.w, P, Q)) continue;
        if (skip.has(ww.w)) { skip.delete(ww.w); continue; }
        wall = ww; break;
      }
      if (wall && bounces.length < MAX_BOUNCE) {
        const nx = -wall.w.uy, ny = wall.w.ux, dot = dx * nx + dy * ny;
        dx -= 2 * dot * nx; dy -= 2 * dot * ny;
        rem -= step;
        bounces.push({ owner: wall.o.id, id: wall.w.id, el: wall.w.el || null, at: { x: px, y: py } });
        legs.push({ x: px - 0.5, y: py - 0.5 }); // จุดเด้งจริงบนลวด (ทศนิยม — หมากไม่วาดล้ำเส้น)
        continue;
      }
      if (wall) break; // เด้งครบเพดาน = หยุดที่ลวด
      px = Q.x; py = Q.y; rem -= step;
      const x = Math.floor(px), y = Math.floor(py);
      const last = path[path.length - 1];
      if (x === last.x && y === last.y) continue;
      // ขอบแผนที่ = ชนสิ่งกีดขวางเหมือนหิน (+2 · ตรวจหาบั๊ก 2026-12-10 — เดิมชนขอบไม่เสียหาย)
      if (!Board.inBounds(map, x, y) || Board.isObstacle(map, x, y, blocked)) { crash = { x, y, wall: true, ...(Board.inBounds(map, x, y) ? {} : { edge: true }) }; break; }
      const hit = Board.unitAt(units, x, y);
      if (hit) { crash = { x, y, id: hit.id }; break; }
      path.push({ x, y });
    }
  }
  // ช่องที่ลงต้องอยู่ฝั่งเดียวกับจุดที่หยุดจริงของลวดทุกเส้น (ลวดเฉียงตัดผ่านช่อง: จุดหยุดอยู่ในกรง แต่กลางช่องอยู่นอกกรง = หลุด)
  const land = settle({ px, py }, path[path.length - 1], walls, opts.home || [], crash, (x, y) => Board.inBounds(map, x, y) && !Board.isObstacle(map, x, y, blocked) && !Board.unitAt(units, x, y));
  const end = path[path.length - 1];
  if (land.x !== end.x || land.y !== end.y) path.push(land);
  const to = path[path.length - 1], lg = legs[legs.length - 1];
  if (lg.x !== to.x || lg.y !== to.y) legs.push({ ...to });
  return { path, to, crash, bounces, legs, dir: { x: dx, y: dy } };
}
const inSpan = (w, X) => { const t = alongOf(w, X); return t >= w.ta - 0.3 && t <= w.tb + 0.3; };
// เลือกช่องลง: ใกล้จุดหยุด (F) ที่สุดที่กลางช่องอยู่ถูกฝั่งของลวด · home = ลวดที่ดีด (ต้องกลับฝั่งเริ่ม ถ้าไม่ได้ชนอะไรหยุดก่อน)
function settle({ px, py }, tile, walls, home, crash, free) {
  const F = { x: px, y: py };
  const want = [];
  for (const { w } of walls) {
    const h = home.find((x) => x.w === w), sf = sideOf(w, F);
    const side = h && !crash ? h.side : Math.abs(sf) > 1e-6 ? Math.sign(sf) : 0;
    const force = !!h && !crash; // ลวดที่ดีด = ต้องกลับฝั่งเริ่มเสมอ แม้ยืนเลยปลายลวด
    if (side && (force || inSpan(w, F))) want.push({ w, side, force });
  }
  const bad = (t) => { const c = { x: t.x + 0.5, y: t.y + 0.5 }; let n = 0; for (const { w, side, force } of want) { const sc = sideOf(w, c); if (!force && !inSpan(w, c)) continue; if (Math.abs(sc) < ON_LINE) n += 0.5; else if (Math.sign(sc) !== side) n += 1; } return n; };
  let best = tile, bn = bad(tile), bd = 0;
  if (!bn) return { ...tile };
  // เดินถึงจากจุดหยุดตรงๆ (ไม่ทะลุหิน/คน)
  const open = (t) => { for (let i = 1; i <= 10; i++) if (!free(Math.floor(px + (t.x + 0.5 - px) * (i / 10)), Math.floor(py + (t.y + 0.5 - py) * (i / 10)))) return false; return true; };
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const t = { x: Math.floor(px) + dx, y: Math.floor(py) + dy };
    if ((t.x === tile.x && t.y === tile.y) || !free(t.x, t.y) || !open(t)) continue;
    const n = bad(t), d = Math.hypot(t.x + 0.5 - px, t.y + 0.5 - py);
    if (n < bn || (n === bn && best !== tile && d < bd)) { best = t; bn = n; bd = d; }
  }
  return { x: best.x, y: best.y };
}
// ลวดที่เป็นกำแพงให้คนที่กระเด็น (ทุกเส้นที่มีผลกับคนนี้ตามโหมดของเจ้าของ)
const flingWalls = (engine, u) => allWires(engine).filter(({ o }) => affects(engine, o, u));
// ---------- ทางที่เดินจริงในตานี้ (ผู้ใช้ 2026-12-10 "วางลวดเป็น X แล้วบางเส้นไม่ทำงาน") ----------
//  เดิมดูแค่เส้นตรงจากช่องเริ่มถึงช่องจบ → ลวดสั้น/เดินอ้อมหลุด · ตอนนี้นับตามทางที่เดินจริง
//  u.kyoFrom = { x, y, round, pts (ทางที่ปิดไปแล้ว — ก่อนพุ่ง/เดินต่อ), base (ช่องเริ่มของการเดินชุดปัจจุบัน), snap (ทางของชุดนี้), born { ลวดที่ขึงระหว่างตานี้: ช่องที่ยืนตอนขึง } }
const wkey = (o, w) => `${o.id}:${w.id}`;
const same = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y;
function syncTrail(engine, u) {
  const a = engine.action, acting = a && engine.actorId === u.id;
  let T = u.kyoFrom;
  if (!T || T.round !== engine.roundNumber) {
    const mark = acting ? (a.eye || a.from) : null;
    if (!mark) return null;
    T = u.kyoFrom = { x: mark.x, y: mark.y, round: engine.roundNumber };
  }
  if (!T.pts) { T.pts = [{ x: T.x, y: T.y }]; T.snap = []; T.base = acting && a.from ? { ...a.from } : null; }
  if (acting && a.from && u.pos) {
    if (!same(T.base, a.from)) { T.pts.push(...T.snap, { ...a.from }); T.base = { ...a.from }; T.snap = []; } // นับเดินใหม่ (พุ่ง/เดินต่อ) = ปิดทางชุดเดิม
    T.snap = a.moved && Array.isArray(a.trail) ? a.trail.map((t) => ({ x: t.x, y: t.y })) : [];
  }
  return T;
}
// จุดที่ผ่านทั้งหมด (ช่อง) — ตั้งแต่เริ่มตา / ตั้งแต่ขึงลวดเส้นนี้ (ขึงระหว่างตาตัวเอง) ถึงช่องที่ยืน
function trailOf(engine, u, key) {
  const T = syncTrail(engine, u);
  if (!T || !u.pos) return null;
  const all = [...T.pts, ...T.snap, { ...u.pos }].filter((p, i, l) => !i || !same(p, l[i - 1]));
  const b = T.born && T.born[key];
  if (!b) return all;
  let i = -1;
  all.forEach((p, k) => { if (same(p, b)) i = k; });
  return i >= 0 ? all.slice(i) : [b, { ...u.pos }]; // ย้อนการเดินหลังขึง = นับตรงจากช่องที่ขึง
}
// ฝ่าลวด w ไหม (ข้ามเส้นเป็นจำนวนคี่ครั้งตามทาง pts · จบพ้นเส้น) → ฝั่งเริ่ม (1 | -1) | 0 = ไม่ฝ่า
//  on = ฝั่งที่เดินมาก่อนหยุดบนเส้นพอดีเมื่อตาก่อน (ไม่มี = ลวดถูกขึงทับตัว → เดินออกฝั่งไหนก็ถูกดึงกลับ)
function crossSide(w, pts, on) {
  const Q = pts[pts.length - 1], sQ = sideOf(w, Q);
  if (Math.abs(sQ) < ON_LINE) return 0;
  let last = null, mid = null, flips = 0;
  const s0 = sideOf(w, pts[0]);
  if (Math.abs(s0) < ON_LINE && inSpan(w, pts[0])) {
    if (!on) return -Math.sign(sQ);
    last = { sg: on, p: pts[0] };
    mid = pts[0];
  }
  let home = last ? last.sg : 0;
  for (const p of pts) {
    const sd = sideOf(w, p);
    if (Math.abs(sd) < ON_LINE) { mid = p; continue; }
    const sg = Math.sign(sd);
    if (!home) home = sg;
    if (last && sg !== last.sg) {
      let t;
      if (mid) t = alongOf(w, mid);
      else { const sa = sideOf(w, last.p), ta = alongOf(w, last.p); t = ta + (alongOf(w, p) - ta) * (sa / (sa - sd)); }
      if (t >= w.ta - 0.3 && t <= w.tb + 0.3) flips++;
    }
    last = { sg, p }; mid = null;
  }
  return flips % 2 ? home : 0;
}
// ลวดที่ u ฝ่าอยู่ตอนนี้ — ใช้ทั้งตอนดีดจริงและพรีวิวลวดยืด (boardPublic stretch) → { P (จุดเริ่ม), Q (จุดที่ยืน), hit: [{ w, o, side }] } | null
function crossedNow(engine, u) {
  if (!u.alive || !u.pos) return null;
  const n = engine.sizeOf(u) / 2, Q = ctr(u, engine);
  const start = trailOf(engine, u);
  if (!start) return null;
  const on = u.kyoOn && u.kyoOn.x === start[0].x && u.kyoOn.y === start[0].y ? u.kyoOn.sides : {};
  const hit = [];
  for (const { w, o } of allWires(engine)) {
    if (!affects(engine, o, u)) continue;
    const key = wkey(o, w);
    const pts = trailOf(engine, u, key).map((p) => ({ x: p.x + n, y: p.y + n }));
    const side = crossSide(w, pts, on[key] || 0);
    if (side) hit.push({ w, o, side });
  }
  return hit.length ? { P: { x: start[0].x + n, y: start[0].y + n }, Q, hit } : null;
}
// หยุดบนเส้นพอดี = จำฝั่งที่มา (เดินกลับฝั่งเดิมตาหน้า = ไม่ถูกดีด · เดินทะลุ = ถูกดีดกลับ)
function rememberOnLine(engine, u, start) {
  const sides = {};
  if (u.pos && start) {
    const n = engine.sizeOf(u) / 2, C = ctr(u, engine), old = u.kyoOn && same(u.kyoOn, start[0]) ? u.kyoOn.sides : {};
    for (const { w, o } of allWires(engine)) {
      if (Math.abs(sideOf(w, C)) >= ON_LINE || !inSpan(w, C)) continue;
      const off = [...start].reverse().map((p) => sideOf(w, { x: p.x + n, y: p.y + n })).find((v) => Math.abs(v) >= ON_LINE);
      const sg = off ? Math.sign(off) : old[wkey(o, w)] || 0;
      if (sg) sides[wkey(o, w)] = sg;
    }
  }
  u.kyoOn = Object.keys(sides).length ? { x: u.pos.x, y: u.pos.y, sides } : null;
}
// แรงดีด: แรงตั้งฉากของทุกเส้นรวมกัน (เส้นละ 2 × ระยะที่ฝ่าลึก) — แล้วทำให้ "ทุกเส้นที่ฝ่าได้ทำงานครบ":
//  · เส้นไขว้ที่แรงหักล้างกัน (X มุมแคบ) = เอียงทิศเข้าหาจุดเริ่มจนทุกเส้นพากลับฝั่งเริ่มได้ · แรงไม่พอพ้นเส้นไหน = เพิ่มจนพ้น
//  → ตัวเลือกทิศเรียงจากแรงรวมเดิม → ชี้กลับจุดเริ่ม [{ vx, vy }]
function flingVecs(hit, P, Q) {
  const m = hit.map(({ w, side }) => ({ x: -w.uy * side, y: w.ux * side, d: Math.abs(sideOf(w, Q)) }));
  const V = m.reduce((v, k) => ({ x: v.x + k.x * 2 * k.d, y: v.y + k.y * 2 * k.d }), { x: 0, y: 0 });
  const unit = (v) => { const L = Math.hypot(v.x, v.y); return L > 1e-6 ? { x: v.x / L, y: v.y / L } : null; };
  const v0 = unit(V), s0 = unit({ x: P.x - Q.x, y: P.y - Q.y }) || unit(m.reduce((v, k) => ({ x: v.x + k.x, y: v.y + k.y }), { x: 0, y: 0 }));
  const dirs = [];
  for (const k of [0, 0.25, 0.5, 1, 2, 4]) { const d = v0 && s0 ? unit({ x: v0.x + s0.x * k, y: v0.y + s0.y * k }) : v0; if (d) dirs.push(d); }
  if (s0) dirs.push(s0);
  const all = dirs.map((d) => {
    const r = m.map((k) => d.x * k.x + d.y * k.y);
    const need = Math.max(...m.map((k, i) => (r[i] > 0.02 ? (k.d + 0.35) / r[i] : 0)));
    const L = Math.min(24, Math.max(Math.hypot(V.x, V.y), need));
    return { vx: d.x * L, vy: d.y * L, low: Math.min(...r) };
  });
  const good = all.filter((v) => v.low >= 0.1);
  return good.length ? good : [...all].sort((a, b) => b.low - a.low).slice(0, 1);
}
// แผนดีดจริง: ลองทิศตามลำดับ — เอาอันแรกที่พากลับฝั่งเริ่มครบทุกเส้น (ชนหิน/คนกลางทาง = ยอมรับ ชนจริง)
function flingPlan(engine, u, c) {
  const vecs = flingVecs(c.hit, c.P, c.Q);
  if (engine.sizeOf(u) > 1) return { path: [{ ...u.pos }], to: { ...u.pos }, crash: null, bounces: [], legs: [{ ...u.pos }], dir: { x: vecs[0].vx, y: vecs[0].vy }, vec: vecs[0] };
  const walls = flingWalls(engine, u);
  let first = null;
  for (const v of vecs) {
    const plan = { ...planFling(engine, u, v.vx, v.vy, { walls, skip: c.hit.map((h) => h.w), home: c.hit }), vec: v };
    first = first || plan;
    const C = { x: plan.to.x + 0.5, y: plan.to.y + 0.5 };
    if (plan.crash || c.hit.every((h) => Math.sign(sideOf(h.w, C)) === h.side)) return plan;
  }
  return first;
}
// พรีวิวลวดยืดของคนที่กำลังเดิน (ผู้ใช้ 2026-12-09 "ลวดไม่ยืดตามหมาก เดาการดีดไม่ได้"):
//  ลวดที่ฝ่าอยู่ (+ ฝั่งเริ่ม เพื่อให้ client งอลวดเฉพาะตอนหมากข้ามเส้นจริงระหว่างเดิน) + ช่องที่จะกระเด็นไปถ้าจบตาตรงนี้ (ไม่นับหลบ)
function stretchPreview(engine) {
  if (engine.gameState !== "ACTION") return null;
  const u = engine.players[engine.actorId];
  if (!u || !u.alive || !u.pos) return null;
  const c = crossedNow(engine, u);
  if (!c) return null;
  const plan = flingPlan(engine, u, c);
  // Ice Spike (กฎผู้ใช้ 2026-12-09): กระเด็นลงน้ำแข็ง = ไถลต่อ → ช่องที่หยุดจริง (สูตรเดียวกับ ice.forcedSlides → resolveEntry)
  let land = { ...plan.to }, slid = false;
  const map = engine.boardMap();
  if ((plan.to.x !== u.pos.x || plan.to.y !== u.pos.y) && Board.isIce(map, plan.to.x, plan.to.y)
    && Board.slickFor(map, plan.to.x, plan.to.y, { swim: engine.swims ? engine.swims(u) : false })) {
    const dir = slideDir(plan.dir.x, plan.dir.y); // ทิศหลังเด้งครั้งสุดท้าย
    if (dir) {
      const s = Board.slideLine(map, plan.to.x, plan.to.y, dir.x, dir.y, engine.boardUnits(u.id).filter((x) => x.id !== u.id), u.id, engine.boardBlocked(u.id));
      if (s.x !== land.x || s.y !== land.y) { land = { x: s.x, y: s.y }; slid = true; }
    }
  }
  return {
    id: u.id,
    wires: c.hit.map(({ o, w, side }) => ({ owner: o.id, id: w.id, side })),
    land, slid, crash: plan.crash ? { x: plan.crash.x, y: plan.crash.y } : null,
    legs: plan.legs, bounces: plan.bounces.length, // จุดหักเลี้ยวตอนเด้งในลวด (client วาดเส้นประตามจุดเหล่านี้)
  };
}
// ทิศไถลต่อหลังกระเด็นลงน้ำแข็ง (แกนหลักของแรงดีด)
function slideDir(vx, vy) {
  const L = Math.hypot(vx, vy);
  if (!L) return null;
  const dir = Math.abs(vx) / L > 0.38 ? { x: Math.sign(vx), y: Math.abs(vy) / L > 0.38 ? Math.sign(vy) : 0 } : { x: 0, y: Math.sign(vy) };
  if (dir.x && dir.y) { if (Math.abs(vx) >= Math.abs(vy)) dir.y = 0; else dir.x = 0; } // ไถลตามแกนหลัก
  return dir;
}
// จบตาเดินของ u: ลวดที่ u ฝ่า (จากช่องเริ่มตาถึงช่องจบตา) ดีดกลับ → วินาทีพักฉาก
function snapAfterTurn(engine, u) {
  const c = crossedNow(engine, u), walked = trailOf(engine, u);
  rememberOnLine(engine, u, walked);
  u.kyoFrom = null;
  if (!c) return 0;
  u.kyoOn = null;
  const { hit } = c;
  // ลวดหลายเจ้าของ (ตรวจหาบั๊ก 2026-12-10): ศัตรูของเจ้าของคนใดคนหนึ่ง = เสียหาย/ทอยหลบ · สายลับเฉพาะเจ้าของที่ u เป็นศัตรู (ไม่ขึ้นกับลำดับผู้เล่น)
  const foeOwners = [...new Set(hit.map((h) => h.o))].filter((o) => foeOf(engine, o, u));
  const owner = foeOwners[0] || hit[0].o;
  const enemy = foeOwners.length > 0;
  // ดูดคราบเข้าเส้นแรกที่ฝ่า (คนนั้นหายติดคราบ)
  const E = El();
  const aura = E.auraOf(u);
  const wireEls = hit.map(({ w }) => w.el); // ธาตุเดิมก่อนดูด (ใส่ให้คนตอนดีด)
  if (aura && ELS.includes(aura)) {
    E.clearAura(u);
    wireTakeElement(engine, hit[0].o, hit[0].w, aura, u);
    engine.log(`🕸️ ลวดดูดคราบ${EL_NAME[aura]}จาก ${u.name}`);
    // เส้นแรก: ไม่มีธาตุ = เพิ่งได้ธาตุจากคนนี้ (ไม่ใส่คืน) · มีธาตุ = เกิดปฏิกิริยาบนลวดไปแล้ว (ธาตุถูกใช้) → ไม่ใส่ธาตุตอนดีด
    wireEls[0] = null;
  }
  if (!u.alive || !u.pos) return 0;
  // หลบ (ศัตรูเท่านั้น · ฝ่ายเดียวกันไม่ทอย)
  if (enemy && engine.withEffectSource(owner, () => engine.skillDodge(owner, u, FLING.name))) {
    fxSeen(engine, u, { kind: "snap", owners: [...new Set(hit.map((h) => h.o.id))], wires: hit.map(({ o, w }) => pubWire(o, w)), id: u.id, at: { ...u.pos }, dodged: true });
    engine.sfx(SFX.snap);
    return T.snap / 1000;
  }
  const big = engine.sizeOf(u) > 1;
  const plan = flingPlan(engine, u, c);
  const { vx, vy } = plan.vec;
  const from = { ...u.pos };
  if (!big && (plan.to.x !== from.x || plan.to.y !== from.y)) {
    engine.ice.revealPushed(u);
    u.pos = { ...plan.to };
  }
  // Ice Spike (กฎผู้ใช้ 2026-12-09): กระเด็นลงน้ำแข็ง = ไถลต่อตามทิศกระเด็น
  //  ส่งทางที่กระเด็นผ่านจริง (path) ให้ฮุค onForcedMove (Ice Spike ปูน้ำแข็งตามทาง · พุ่มเซลิน — ตรวจหาบั๊ก 2026-12-10)
  if (!big && (vx || vy) && u.alive && u.pos && (u.pos.x !== from.x || u.pos.y !== from.y)) {
    const dir = slideDir(plan.dir.x, plan.dir.y); // ทิศหลังเด้งครั้งสุดท้าย
    engine.ice.forcedSlides([{ id: u.id, via: { ...from }, to: { ...plan.to }, path: plan.path.map((t) => ({ x: t.x, y: t.y })), dir }], owner);
  }
  // กระเด็นชนหนามน้ำแข็ง = หนามทำงานตามกติกา Ice Spike แทน +2 (กฎคำนึงถึง Ice Spike · ตรวจหาบั๊ก 2026-12-10)
  let spikeHit = false;
  if (!big && plan.crash && plan.crash.wall && !plan.crash.edge && u.alive && u.pos && u.pos.x === plan.to.x && u.pos.y === plan.to.y
    && engine.ice.spikeAt && engine.ice.spikeAt(plan.crash.x, plan.crash.y)) {
    spikeHit = engine.withEffectSource(owner, () => engine.ice.dashBump(u, { x: plan.crash.x - u.pos.x, y: plan.crash.y - u.pos.y }));
  }
  const flingMs = T.snap + T.flingBase * Math.max(1, plan.legs.length - 1) + T.flingTile * Math.max(0, plan.path.length - 1);
  setFlings(engine, owner, [{ id: u.id, from, to: { ...u.pos }, path: plan.path, legs: plan.legs, delay: T.snap }]);
  fxSeen(engine, u, {
    kind: "snap", owners: [...new Set(hit.map((h) => h.o.id))], wires: hit.map(({ o, w }) => pubWire(o, w)), id: u.id, at: from, to: { ...u.pos },
    path: plan.path, crash: plan.crash, vec: { x: vx, y: vy },
    bounces: plan.bounces.map((b) => ({ at: b.at, el: b.el, wire: (() => { const o = engine.players[b.owner]; const w = o && o.kyo && o.kyo.wires.find((x) => x.id === b.id); return w ? pubWire(o, w) : null; })() })),
  });
  engine.sfx(SFX.snap);
  if (enemy) {
    engine.withEffectSource(owner, () => {
      // ดาเมจดีด 1 (ธาตุของเส้นแรกที่มีธาตุ) · ธาตุเส้นอื่นใส่ต่อ (ไม่มีดาเมจ)
      const els = wireEls.filter((e) => e && ELS.includes(e));
      busyRun(() => {
        engine.withElement(els[0] || null, () => engine.dealMixed(u, FLING.dmg));
        for (const e of els.slice(1)) if (u.alive && u.pos) engine.elementApply(u, e, owner);
        // เด้งในลวดล้อม: เด้งละ 1 พร้อมธาตุของเส้นที่ชน (ผู้ใช้ 2026-12-09)
        for (const b of plan.bounces) { if (!u.alive || !u.pos) break; engine.withElement(b.el && ELS.includes(b.el) ? b.el : null, () => engine.dealMixed(u, FLING.bounce)); }
        if (plan.crash && !plan.crash.id && !spikeHit && u.alive) engine.dealMixed(u, FLING.crash); // ชนสิ่งกีดขวาง/ขอบแผนที่ (หนามน้ำแข็ง = ผลหนามแทน)
      });
      bump(engine, owner, u, plan.crash);
      if (u.alive && u.hp <= 0) engine.instantDeath(u);
      if (!u.alive) u.pos = null;
    });
    engine.log(`🕸️ ลวดดีด ${u.name} กระเด็น ${Math.max(0, plan.path.length - 1)} ช่อง${plan.bounces.length ? ` เด้งในลวด ${plan.bounces.length} ครั้ง` : ""}${plan.crash ? " ชน!" : ""}`);
    // สายลับแรงค์ S+: ดีดศัตรู = ฟื้นพลังชีวิต 1 · อุ้งเท้าปีศาจคืน 1 ครั้ง · แต้มสกิล +1 (ต่อเจ้าของลวดแต่ละคน)
    for (const o of foeOwners) spyRank(engine, o);
  } else {
    // ดีดตัวเอง/เพื่อนไปชนคน = เสียหายเฉพาะฝ่ายตรงข้าม (ผู้ใช้ 2026-12-09)
    engine.withEffectSource(owner, () => bump(engine, owner, u, plan.crash));
    engine.log(`🕸️ ลวดดีด ${u.name} (ฝ่ายเดียวกัน — ไม่เสียหาย)${plan.crash && plan.crash.id ? " ชน!" : ""}`);
  }
  return flingMs / 1000;
}
// คนที่กระเด็นชนคน (ผู้ใช้ 2026-12-09): โดนคนละ 1 เฉพาะศัตรูของเจ้าของลวด · ทั้งคู่ติดคราบธาตุ = ปฏิกิริยา (ธาตุของอีกฝ่ายลงบนแต่ละคนที่เป็นศัตรู · คราบทั้งคู่ถูกใช้)
//  เรียกใน withEffectSource(เจ้าของลวด)
function bump(engine, owner, u, crash) {
  const v = crash && crash.id ? engine.players[crash.id] : null;
  if (!v || !v.alive || !v.pos || !u.alive || !u.pos) return;
  const E = El();
  const ea = E.auraOf(u), eb = E.auraOf(v);
  const hurt = [u, v].filter((x) => foeOf(engine, owner, x));
  busyRun(() => engine.withElement(null, () => { for (const x of hurt) if (x.alive && x.pos) engine.dealMixed(x, FLING.bump); }));
  if (ea && eb && hurt.length) {
    const other = (x) => (x === u ? eb : ea);
    E.clearAura(u); E.clearAura(v);
    busyRun(() => E.withChainBlock(hurt.map((x) => x.id), () => {
      for (const x of hurt) if (x.alive && x.pos) E.react(x, x === u ? ea : eb, other(x), owner);
    }));
    engine.log(`🕸️ ${u.name} ชน ${v.name} — ปฏิกิริยา ${EL_ICON[ea] || ""}${EL_ICON[eb] || ""}`);
  }
  for (const x of [u, v]) {
    if (x.alive && x.hp <= 0) engine.instantDeath(x);
    if (!x.alive) x.pos = null;
  }
}
function spyRank(engine, o) {
  if (!o.alive || !PassiveSeal.on(o)) return;
  const s = st(o);
  const heal = engine.healHp(o, 1);
  // คืนครั้งที่ใกล้พร้อมที่สุด
  let idx = -1;
  for (let i = 0; i < s.dash.length; i++) if (engine.roundNumber < s.dash[i] && (idx < 0 || s.dash[i] < s.dash[idx])) idx = i;
  if (idx >= 0) s.dash[idx] = 0;
  const before = o.skillPoints;
  engine.addSkill(o, 1, "kyo");
  engine.log(`🕵️ ${o.name} สายลับแรงค์ S+${heal ? ` พลังชีวิต +${heal}` : ""}${idx >= 0 ? " · อุ้งเท้าปีศาจ +1" : ""}${o.skillPoints > before ? " · แต้มสกิล +1" : ""}`);
}
// ฉากดีดที่บอกตำแหน่ง u: คนที่มองไม่เห็น u (พุ่ม/ล่องหน — ยังไม่ถูกเผยเพราะไม่ได้กระเด็น) ไม่ได้รับ (ตรวจหาบั๊ก 2026-12-10)
function fxSeen(engine, u, payload) {
  const viewers = Object.values(engine.players).filter((p) => !p.duoOf && !p.summon);
  const seen = viewers.filter((p) => !engine.hiddenFrom(p, u));
  if (seen.length === viewers.length) engine.boardFx("kyoFx", payload);
  else engine.boardFxTo(seen.map((p) => p.id), "kyoFx", payload);
}
function setFlings(engine, o, list) {
  const s = st(o);
  s.flings = { seq: ++s.flingSeq, list };
}

// ---------- ได้เวลาเลิกงานสักที ----------
// จุดรวบ (ผู้ใช้ 2026-12-09: เลือกช่องศูนย์กลางเองในระยะ 4 — ไม่ต้องลากมาหาตัว) · ไม่ส่งช่องมา = ตัวเอง
function gatherCenter(engine, o, tile) {
  const map = engine.boardMap();
  if (tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) && Board.inBounds(map, tile.x, tile.y)) return { x: tile.x, y: tile.y };
  return o.pos ? { x: o.pos.x, y: o.pos.y } : null;
}
// ใครโดนลวดเส้นไหนกวาด: อยู่ระหว่างเส้นกับจุดรวบ (ฝั่งเดียวกับจุดรวบ · ไม่ไกลกว่า) และอยู่ในช่วงความยาวลวด
function sweepPlan(engine, o, tile) {
  const c = gatherCenter(engine, o, tile);
  if (!c) return new Map();
  const s = st(o), O = { x: c.x + 0.5, y: c.y + 0.5 };
  const out = new Map();
  for (const w of s.wires) {
    const so = sideOf(w, O);
    for (const u of Object.values(engine.players)) {
      if (!u.alive || !u.pos || u.id === o.id || !affects(engine, o, u)) continue;
      const X = ctr(u, engine), su = sideOf(w, X), t = alongOf(w, X);
      if (t < w.ta - 0.5 || t > w.tb + 0.5) continue;
      const between = Math.abs(su) < 0.5 || (Math.sign(su) === Math.sign(so) && Math.abs(su) <= Math.abs(so) + 0.5);
      if (!between) continue;
      if (!out.has(u.id)) out.set(u.id, []);
      out.get(u.id).push(w);
    }
  }
  return out;
}
// ช่องว่างที่จุดรวบ + รอบจุดรวบ เรียงใกล้ → ไกล (วงเชบีเชฟ · ช่องกลางก่อน)
function ringSpots(engine, c, n) {
  const spots = [];
  for (let r = 0; r <= 6 && spots.length < n; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = c.x + dx, y = c.y + dy;
      if (engine.tileFree(x, y)) spots.push({ x, y, d: Math.abs(dx) + Math.abs(dy) });
    }
  }
  return spots.sort((a, b) => a.d - b.d);
}
function gather(engine, o, parryDone, tile) {
  const s = st(o);
  const center = gatherCenter(engine, o, tile);
  const plan = sweepPlan(engine, o, center);
  const snapshot = s.wires.map((w) => pubWire(o, w));
  const caught = [];
  for (const [id, ws] of plan) {
    const u = engine.players[id];
    if (!u || !u.alive || !u.pos) continue;
    const enemy = foeOf(engine, o, u);
    if (enemy && engine.withEffectSource(o, () => engine.skillDodge(o, u, ULT.name))) continue; // หลบ/ปัด (parry.skillParried) = ไม่โดน
    caught.push({ u, ws, enemy, els: ws.map((w) => w.el).filter(Boolean) });
  }
  void parryDone;
  // คลิปเริ่มท่า (ผู้ใช้ส่ง 2026-12-09) → ลวดรวบเข้าหาตัว → ลาก → คลิปโดน (มีศัตรูโดน) → ดาเมจ
  //  กฎผู้ใช้: ไม่มีเสียงเอฟเฟกต์ก่อน/ซ้อนคลิป — เสียงดึงลวดดังหลังคลิปเริ่มจบ · มีคลิปโดน = ไม่เล่นเสียงฟันซ้ำ
  engine.queueCutscene(o, CUT.start);
  engine.deferAfterCutscene(() => gatherRun(engine, o, snapshot, caught, center));
  const hitN = caught.filter((c) => c.enemy).length;
  engine.log(`🕸️ ${o.name} ${ULT.name} — ลวด ${snapshot.length} เส้น · ศัตรูโดน ${hitN} คน`);
  return snapshot.length ? `ลวด ${snapshot.length} เส้น` : "";
}
function gatherRun(engine, o, snapshot, caught, center) {
  const s = st(o);
  if (!o.alive || !o.pos) { s.wires = []; return; }
  s.wires = [];
  const C = center || { ...o.pos };
  engine.boardFx("kyoFx", { kind: "gather", owner: o.id, at: { x: C.x + 0.5, y: C.y + 0.5 }, wires: snapshot, ids: caught.map((c) => c.u.id) });
  // เสียงดึงลวด: client เล่นเองหลังคลิปเริ่มจบจริง (useCharSocketFx — playSfxAfterClip)
  // ลาก (หลังฉากดึงลวด): ตัวเล็กเข้าช่องว่างที่จุดรวบ/รอบจุดรวบ ใกล้ → ไกล
  engine.skillBeat(T.gather / 1000, () => {
    const small = caught.filter((c) => c.u.alive && c.u.pos && engine.sizeOf(c.u) <= 1)
      .sort((a, b) => Board.dist(a.u.pos, C) - Board.dist(b.u.pos, C));
    const list = [];
    for (const c of small) {
      const spot = ringSpots(engine, C, 1)[0];
      if (!spot) break;
      if (Board.dist(spot, C) >= Board.dist(c.u.pos, C)) continue; // อยู่ใกล้กว่าช่องว่างแล้ว = ไม่ขยับ
      const from = { ...c.u.pos };
      engine.ice.revealPushed(c.u);
      c.u.pos = { x: spot.x, y: spot.y };
      list.push({ id: c.u.id, from, to: { ...c.u.pos }, path: [from, { ...c.u.pos }], delay: 0, drag: true });
    }
    if (list.length) setFlings(engine, o, list);
    // ถูกลากมากอง = ถูกพาไป (ฮุค onForcedMove · ลงน้ำแข็ง = ไถลต่อตามทิศที่ถูกลาก — กฎคำนึงถึง Ice Spike · ตรวจหาบั๊ก 2026-12-10)
    if (list.length) engine.ice.forcedSlides(list.map((m) => ({ id: m.id, via: { ...m.from }, to: { ...m.to }, dir: slideDir(m.to.x - m.from.x, m.to.y - m.from.y) })), o);
    const enemies = caught.filter((c) => c.enemy && c.u.alive && c.u.pos);
    engine.skillBeat((T.drag + 120) / 1000, () => {
      if (!enemies.length) return;
      engine.queueCutscene(o, CUT.hit);
      engine.deferAfterCutscene(() => strikeCaught(engine, o, caught, true, C));
    });
  });
}
function strikeCaught(engine, o, caught, clip, C) {
  const pts = caught.filter((c) => c.enemy && c.u.alive && c.u.pos).map((c) => ({ x: c.u.pos.x + engine.sizeOf(c.u) / 2, y: c.u.pos.y + engine.sizeOf(c.u) / 2 }));
  engine.withEffectSource(o, () => busyRun(() => {
    for (const c of caught) {
      const u = c.u;
      if (!c.enemy || !u.alive || !u.pos) continue;
      for (const w of c.ws) {
        if (!u.alive || !u.pos) break;
        engine.withElement(w.el && ELS.includes(w.el) ? w.el : null, () => engine.dealMixed(u, ULT.perWire));
      }
      if (u.alive && u.hp <= 0) engine.instantDeath(u);
      if (!u.alive) u.pos = null;
    }
  }));
  engine.boardFx("kyoFx", { kind: "gatherHit", owner: o.id, at: C ? { x: C.x + 0.5, y: C.y + 0.5 } : o.pos ? ctr(o, engine) : null, ids: caught.filter((c) => c.enemy).map((c) => c.u.id), pts });
  // เสียงลวดบาด: client เล่นเองหลังคลิปโดนจบจริง (useCharSocketFx — playSfxAfterClip)
  void clip;
}

// ---------- หมัดลวด (ท่าไม้ตายแบบที่ 2) ----------
// คลิปเริ่ม → ลวดทุกเส้นม้วนกลับเข้ามือ → (มีศัตรูโดน) คลิปโดน → หมัด 5×3: ศัตรูแต่ละคนโดนลวดละ 1 ตามลำดับเส้น · ธาตุของเส้นนั้น
function fist(engine, o, targets, dir) {
  const s = st(o);
  const snapshot = s.wires.map((w) => pubWire(o, w));
  const area = engine.areaTiles(o, ULT_AREA.fist, dir) || [];
  const caught = [];
  for (const id of targets || []) {
    const u = engine.players[id];
    if (!u || !u.alive || !u.pos || !foeOf(engine, o, u)) continue;
    if (engine.withEffectSource(o, () => engine.skillDodge(o, u, ULT.name))) continue; // หลบ/ปัด = ไม่โดน
    caught.push(u);
  }
  // กฎผู้ใช้: ไม่มีเสียงเอฟเฟกต์ก่อน/ซ้อนคลิป — เสียงฝั่ง client หลังคลิปจบ (useCharSocketFx)
  engine.queueCutscene(o, CUT.fistStart);
  engine.deferAfterCutscene(() => fistRun(engine, o, snapshot, caught, dir, area));
  engine.log(`👊 ${o.name} ${ULT.name} (หมัดลวด) — ลวด ${snapshot.length} เส้น · ศัตรูโดน ${caught.length} คน`);
  return snapshot.length ? `หมัดลวด ${snapshot.length} เส้น` : "";
}
function fistRun(engine, o, snapshot, caught, dir, area) {
  const s = st(o);
  s.wires = [];
  if (!o.alive || !o.pos) return;
  engine.boardFx("kyoFx", { kind: "fist", owner: o.id, at: ctr(o, engine), wires: snapshot });
  engine.skillBeat(T.fist / 1000, () => {
    const live = caught.filter((u) => u.alive && u.pos);
    if (!live.length) { fistStrike(engine, o, snapshot, [], dir, area); return; }
    engine.queueCutscene(o, CUT.fistHit);
    engine.deferAfterCutscene(() => fistStrike(engine, o, snapshot, live, dir, area));
  });
}
function fistStrike(engine, o, snapshot, caught, dir, area) {
  const pts = caught.filter((u) => u.alive && u.pos).map((u) => ({ x: u.pos.x + engine.sizeOf(u) / 2, y: u.pos.y + engine.sizeOf(u) / 2 }));
  engine.withEffectSource(o, () => busyRun(() => {
    for (const u of caught) {
      for (const w of snapshot) {
        if (!u.alive || !u.pos) break;
        engine.withElement(w.el && ELS.includes(w.el) ? w.el : null, () => engine.dealMixed(u, ULT.perWire));
      }
      if (u.alive && u.hp <= 0) engine.instantDeath(u);
      if (!u.alive) u.pos = null;
    }
  }));
  engine.boardFx("kyoFx", {
    kind: "fistHit", owner: o.id, at: o.pos ? ctr(o, engine) : null, dir, tiles: area.map((t) => ({ x: t.x, y: t.y })),
    els: snapshot.map((w) => w.el || null), ids: caught.map((u) => u.id), pts,
  });
}

// ---------- คลังธาตุ: ใส่ธาตุให้ลวดในระยะเดิน ----------
function bankTiles(engine, p) {
  if (!p.pos) return [];
  const R = engine.baseMovOf(p);
  const box = { x: p.pos.x, y: p.pos.y, size: engine.sizeOf(p) };
  const out = [];
  for (const w of st(p).wires) {
    if (!w.tiles.some((t) => Board.dist(box, { x: t.x, y: t.y, size: 1 }) <= R)) continue;
    for (const t of w.tiles) if (Board.dist(box, { x: t.x, y: t.y, size: 1 }) <= R && !out.some((q) => q.x === t.x && q.y === t.y)) out.push({ x: t.x, y: t.y });
  }
  return out;
}
function infuse(engine, p, slot, tile) {
  const s = st(p);
  const el = s.bank[slot];
  if (!el || !tile) return false;
  if (!bankTiles(engine, p).some((t) => t.x === tile.x && t.y === tile.y)) return false;
  const w = s.wires.find((x) => x.tiles.some((t) => t.x === tile.x && t.y === tile.y));
  if (!w) return false;
  s.bank.splice(slot, 1);
  engine.boardFx("kyoFx", { kind: "infuse", owner: p.id, from: ctr(p, engine), at: { x: tile.x + 0.5, y: tile.y + 0.5 }, el, wire: pubWire(p, w) });
  engine.sfx(SFX.infuse);
  engine.log(`🕵️ ${p.name} ใส่ธาตุ${EL_NAME[el]} ${EL_ICON[el]} ให้ลวด`);
  if (!w.el) { w.el = el; engine.boardFx("kyoFx", { kind: "charge", owner: p.id, wire: pubWire(p, w), el }); return true; } // จากคลัง = ไม่สำเนาเข้าคลังซ้ำ
  if (w.el === el && el !== "light") return true;
  busyRun(() => wireReact(engine, p, w, el, p));
  return true;
}

// ---------- ตีปกติใส่ลวด ("kyoWire:<เจ้าของ>:<id>:x,y") ----------
function wireTargetOf(engine, targetId) {
  if (typeof targetId !== "string" || !targetId.startsWith("kyoWire:")) return null;
  const [, oid, wid, xy] = targetId.split(":");
  const o = engine.players[oid];
  if (!o || !isKyo(o) || !o.kyo) return null;
  const w = o.kyo.wires.find((x) => String(x.id) === wid);
  if (!w || !xy) return null;
  const [x, y] = xy.split(",").map(Number);
  if (!w.tiles.some((t) => t.x === x && t.y === y)) return null;
  return { o, w, tile: { x, y } };
}

module.exports = {
  id: ID,
  IMG, VIDEO, CUT, SFX, DASH, WIRE, FLING, ULT, ULT_AREA, ULT_FORMS, BANK_MAX, T,
  isKyo, traceWire, crosses, sideOf, sweepPlan, planFling, dashTiles, wireTakeElement, tilesTakeElement,

  resetCombat(p) {
    p.kyoFrom = null;
    p.kyo = isKyo(p) ? fresh() : null;
  },
  severables(engine, p) {
    if (!isKyo(p) || !p.kyo || !p.kyo.wires.length) return [];
    return [{ key: "kyoWires", label: `ลวด ${p.kyo.wires.length} เส้น`, at: p.kyo.wireAt || 0, cancel() { for (const w of [...p.kyo.wires]) dropWire(engine, p, w, "sever"); } }];
  },

  // ---------- สกิล ----------
  skillArea(p, tier, area, opts = {}) {
    if (!isKyo(p)) return area;
    const engine = eng();
    if (tier === "basic") return { ...area, kind: "tile", place: "list", tiles: p.pos ? dashTiles(engine, p).map((t) => ({ x: t.x, y: t.y })) : [] };
    if (tier === "secondary") return { ...area, kind: "tile", place: "kyoWire", range: WIRE.range };
    if (tier === "ultimate") return { ...ULT_AREA[ultForm(opts)] };
    return area;
  },
  // ท่าไม้ตาย 2 แบบ (ปุ่มหลายตัวเลือก · ทุกตัวเลือกมี desc ตามกฎผู้ใช้)
  skillPub(p, tier) {
    if (!isKyo(p) || tier !== "ultimate") return null;
    const none = !p.kyo || !p.kyo.wires.length;
    return { choices: ["gather", "fist"].map((k) => ({ key: k, name: ULT_FORMS[k].name, desc: ULT_FORMS[k].desc, img: k === "fist" ? IMG.fist : IMG.ultimate, area: { ...ULT_AREA[k] }, cost: 2, locked: none })) };
  },
  // ท่าไม้ตาย: เป้าจริง = คนที่ลวดจะกวาด (ระบบปัดป้องถามรายคน — server/skills.js ฮุค skillTargets)
  skillTargets(engine, p, tier, targets, opts = {}) {
    if (!isKyo(p) || tier !== "ultimate" || !p.kyo) return targets;
    if (ultForm(opts) === "fist") return (targets || []).filter((id) => foeOf(engine, p, engine.players[id])); // ศัตรูในพื้นที่ 5×3 เท่านั้น
    return [...sweepPlan(engine, p, opts && opts.tile).keys()];
  },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isKyo(p)) return true;
    if (!p.pos) return false;
    if (tier === "basic") return dashReady(engine, p) > 0 && !!opts.tile && dashTiles(engine, p).some((t) => t.x === opts.tile.x && t.y === opts.tile.y);
    if (tier === "secondary") {
      if (wireUsesLeft(engine, p) <= 0) return false;
      const tl = Array.isArray(opts.tiles) ? opts.tiles : null;
      if (!tl || tl.length < 2) return false;
      const [c, a] = tl;
      if (!wireTilesInRange(engine, p).some((t) => t.x === c.x && t.y === c.y)) return false;
      return !!traceWire(engine, c.x, c.y, a.x, a.y);
    }
    if (tier === "ultimate") return st(p).wires.length > 0;
    return true;
  },
  skipsTurnQuota(p, tier) { return isKyo(p) && (tier === "basic" || tier === "secondary"); },
  ignoresTurnQuota(p, tier) { return isKyo(p) && (tier === "basic" || tier === "secondary"); },
  // อุ้งเท้าปีศาจ (นับระยะเดินใหม่) · ไยแมงมุมเหล็ก = ขึงแล้วเดินต่อได้ระยะที่เหลือ (ผู้ใช้ 2026-12-09)
  keepsMove(engine, p, tier) { return isKyo(p) && (tier === "basic" || tier === "secondary"); },
  skillSound(p, tier) { return isKyo(p) ? null : undefined; }, // เสียงมาจากผลของสกิลเอง (engine.sfx)
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isKyo(p) || !p.pos) return undefined;
    if (tier === "basic") { dash(engine, p, opts.tile || {}); return undefined; }
    if (tier === "secondary") {
      const [c, a] = opts.tiles || [];
      if (c && a) placeWire(engine, p, c, a);
      st(p).wireAt = engine.severStamp();
      return undefined;
    }
    if (tier === "ultimate") return ultForm(opts) === "fist" ? fist(engine, p, targets, opts.dir) : gather(engine, p, opts.parryDone, opts.tile);
    return undefined;
  },
  skillLocks(engine, p) {
    if (!isKyo(p)) return undefined;
    const s = st(p);
    const ready = dashReady(engine, p);
    const next = ready ? 0 : Math.max(0, Math.min(...s.dash) - engine.roundNumber);
    return {
      basic: { cd: next, locked: !ready, free: true },
      secondary: { cd: 0, locked: wireUsesLeft(engine, p) <= 0, free: true },
      ultimate: { cd: 0, locked: !s.wires.length },
    };
  },

  // ---------- ตีปกติ: ลวดบาด (ระยะ [1, 2] ใน characters.js) ----------
  attackStyle(p) { return isKyo(p) ? "kyoSlash" : undefined; }, // client kyoFx.js slashFx (ลวดฟาดเป็นคลื่น → รอยบาด)
  attackSound(p) { return isKyo(p) ? SFX.slash : undefined; },

  // ---------- เดิน/จบตา: ลวดดีด ----------
  onUnitWalked(engine, u) { if (u && u.alive && u.pos && u.id === engine.actorId && owners(engine).length) syncTrail(engine, u); },
  // จดช่องเริ่มตาทุกตา (ตรวจหาบั๊ก 2026-12-10: เดิมจดเฉพาะตอนมีลวดอยู่แล้ว — เคียวอิจิโร่พุ่งก่อนขึงลวดเส้นแรกในตาจึงไม่นับ)
  onUnitActorStart(engine, u) {
    if (!u || !u.pos) { if (u) u.kyoFrom = null; return; }
    u.kyoFrom = { x: u.pos.x, y: u.pos.y, round: engine.roundNumber };
    if (u.kyoOn && !same(u.kyoOn, u.pos)) u.kyoOn = null;
  },
  afterActorEnd(engine, p) {
    if (!p || !owners(engine).length) return 0;
    return snapAfterTurn(engine, p);
  },
  // จบเทิร์น: ลวดหมดอายุ · เจ้าของไม่ใช่ร่างเคียวอิจิโร่แล้ว (Echo คืนร่าง) = ลวดหายทั้งใย
  onEndTurn(engine) {
    for (const p of Object.values(engine.players)) {
      if (!p.kyo || !p.kyo.wires || !p.kyo.wires.length) continue;
      if (!isKyo(p) || !p.alive) { p.kyo.wires = []; continue; }
      for (const w of [...p.kyo.wires]) {
        w.left--;
        if (w.left <= 0) dropWire(engine, p, w, "expire");
      }
    }
  },
  onDeath(engine, p) { if (p && p.kyo && p.kyo.wires) p.kyo.wires = []; },
  onBoardPlaced(engine) { for (const p of Object.values(engine.players)) p.kyoOn = p.kyoFrom = null; for (const p of Object.values(engine.players)) if (p.kyo) { p.kyo.wires = []; p.kyo.flings = null; } },

  // ---------- ธาตุลงบนลวด ----------
  // สกิล: ช่องในพื้นที่ (server/skills.js broadcast onSkillTiles) — ศัตรูใช้สกิลโจมตีพื้นที่ที่คลุมลวด = ตีลวด 1 ครั้ง
  onSkillTiles(engine, p, tiles, { el, hostile } = {}) {
    if (!tiles || !tiles.length || !owners(engine).length) return;
    if (el) tilesTakeElement(engine, tiles, el, p);
    if (!hostile || !p) return;
    const set = new Set(tiles.map((t) => K(t.x, t.y)));
    for (const { w, o } of allWires(engine)) if (foeOf(engine, o, p) && w.tiles.some((t) => set.has(K(t.x, t.y)))) hitWire(engine, o, w, p);
  },
  // ไถลผ่านลวด (server/ice.js broadcast onUnitSlid): ศัตรูที่ไถลเป็นการโจมตี (ไถลชน — Ice Spike/ไม้ถูพื้น) = ฟันลวดเส้นละ 1 ครั้ง · ธาตุของผู้ไถลติดลวด
  onUnitSlid(engine, p, tiles) {
    if (!p || !tiles || !tiles.length || !owners(engine).length) return;
    const hook = lazyRequire("./index")[p.characterId];
    if (!hook || !hook.slideStrike) return;
    const set = new Set(tiles.map((t) => K(t.x, t.y)));
    const el = El().attackElementOf(p) || El().skillElementOf(p, "basic") || null;
    for (const { w, o } of allWires(engine)) {
      if (!foeOf(engine, o, p) || !w.tiles.some((t) => set.has(K(t.x, t.y)))) continue;
      engine.boardFx("kyoFx", { kind: "strikeWire", owner: o.id, by: p.id, at: { x: w.tiles.find((t) => set.has(K(t.x, t.y))).x + 0.5, y: w.tiles.find((t) => set.has(K(t.x, t.y))).y + 0.5 }, wire: pubWire(o, w) });
      if (el) wireTakeElement(engine, o, w, el, p);
      hitWire(engine, o, w, p);
    }
  },
  // ดาเมจที่มีธาตุลงที่คนบนช่องลวด (server/element.js afterHit → broadcast onElementHit)
  onElementHit(engine, t, el, source) {
    if (busy || !t || !t.pos || !el || !owners(engine).length) return;
    const tiles = Board.footprint(t.pos.x, t.pos.y, engine.sizeOf(t));
    tilesTakeElement(engine, tiles, el, source);
  },
  // ระเบิดธาตุ (ไอเทม) ลงช่อง
  onElementTiles(engine, tiles, el, source) { if (owners(engine).length) tilesTakeElement(engine, tiles, el, source); },
  // ตีปกติใส่ลวด (server/phases/action.js broadcast strikeBoardObject) → วินาทีของฉาก | undefined
  strikeBoardObject(engine, p, targetId) {
    const hit = wireTargetOf(engine, targetId);
    if (!hit) return undefined;
    const { o, w, tile } = hit;
    if (!foeOf(engine, o, p) || !p.pos) return false;
    if (!Board.inRange(engine.rangeOf(p), Board.dist({ x: p.pos.x, y: p.pos.y, size: engine.sizeOf(p) }, { x: tile.x, y: tile.y, size: 1 }))) return false;
    const el = El().attackElementOf(p);
    engine.boardFx("kyoFx", { kind: "strikeWire", owner: o.id, by: p.id, at: { x: tile.x + 0.5, y: tile.y + 0.5 }, wire: pubWire(o, w) });
    if (el) wireTakeElement(engine, o, w, el, p);
    hitWire(engine, o, w, p);
    return 1.1;
  },

  // ---------- ปุ่ม HUD: โหมด · คลังธาตุ ----------
  hudActions(engine, p) {
    if (!isKyo(p) || !p.alive) return undefined;
    const s = st(p);
    const out = [{
      key: "kyo:mode", icon: s.mode === "all" ? "🕸️" : "🎯", name: s.mode === "all" ? "ดีดทุกคน" : "ดักศัตรู", row: "kyoMode",
      desc: s.mode === "all" ? "ลวดดีดทุกคน รวมตัวเองและเพื่อน (ฝ่ายเราไม่เสียดาเมจ)" : "ลวดดีดเฉพาะศัตรู · ฝ่ายเราเดินผ่านได้",
      on: s.mode === "all", cd: 0, disabled: false,
    }];
    const tiles = PassiveSeal.on(p) ? bankTiles(engine, p) : [];
    s.bank.forEach((el, i) => out.push({
      key: `kyo:bank:${i}`, icon: EL_ICON[el], name: EL_NAME[el], row: "kyoBank", tiles,
      desc: `ใส่ธาตุ${EL_NAME[el]}ให้ลวดในระยะเดิน (ลวดมีธาตุอยู่แล้ว = ปฏิกิริยาตลอดเส้น)`,
      on: false, cd: 0, disabled: !tiles.length,
    }));
    return out;
  },
  charAction(engine, p, key, opts = {}) {
    if (!isKyo(p) || !p.alive || typeof key !== "string" || !key.startsWith("kyo:")) return false;
    if (!engine.canAct(p)) return false;
    const s = st(p);
    if (key === "kyo:mode") {
      s.mode = s.mode === "all" ? "trap" : "all";
      engine.boardFx("kyoFx", { kind: "mode", owner: p.id, mode: s.mode, wires: s.wires.map((w) => pubWire(p, w)) });
      engine.log(`🕸️ ${p.name} สลับลวดเป็น ${s.mode === "all" ? "ดีดทุกคน" : "ดักศัตรู"}`);
      engine.broadcastState();
      return true;
    }
    const m = key.match(/^kyo:bank:(\d+)$/);
    if (m && PassiveSeal.on(p)) {
      const ok = engine.withEffectSource(p, () => infuse(engine, p, Number(m[1]), opts.tile));
      if (ok) engine.broadcastState();
      return ok;
    }
    return false;
  },

  // ---------- ข้อมูลส่ง client ----------
  boardPublic(engine) {
    const list = owners(engine);
    if (!list.length && !Object.values(engine.players).some((p) => p.kyo && p.kyo.flings)) return {};
    const flings = Object.values(engine.players).filter((p) => p.kyo && p.kyo.flings).map((p) => ({ owner: p.id, ...p.kyo.flings }));
    // stretch: ลวดยืดตามคนที่กำลังเดิน (server/view.js ตัดออกถ้าผู้ชมมองไม่เห็นคนนั้น)
    return { kyo: { wires: list.flatMap((o) => o.kyo.wires.map((w) => ({ ...pubWire(o, w), mode: o.kyo.mode }))), flings, stretch: list.length ? stretchPreview(engine) : null } };
  },
  kyoState(engine, p) {
    if (!isKyo(p) || !p.kyo) return undefined;
    const s = st(p);
    return {
      mode: s.mode, wires: s.wires.length, max: WIRE.max, bank: [...s.bank], bankMax: BANK_MAX,
      dashReady: dashReady(engine, p), dashMax: DASH.charges, wireLeft: wireUsesLeft(engine, p), wirePerTurn: WIRE.perTurn,
      standee: lazyRequire("./echo").baseId(p) === "echo" ? null : IMG.model, // Echo สวมร่าง = คงภาพ Echo
    };
  },
};
