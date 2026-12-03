// สถานะของแมตช์ที่กำลังเล่น (เดิมเป็นตัวแปร let ระดับไฟล์ใน server.js)
//  ทุกไฟล์ใน server/ อ่าน/เขียนผ่าน match.<ชื่อ> — ห้าม destructure ออกมาเก็บไว้ (ค่าจะไม่อัปเดตตาม)

const match = {
  cycleShift: 0, // เลื่อนวงจรกลางวัน/กลางคืนทั้งเกม (เทสต์ตั้งผ่าน engine.setCycleShift · ก่อกำเนิดใหม่ของ Echo ตั้ง = เทิร์นที่ใช้ − 1)
  legStart: 1,
  forcedNight: null, // กลางคืนบังคับ { from, until, by } เวลาโลก (รวมทั้งสองปลาย) — Wake Up 1 ของคุเรไน โอโตยะ (dayNight.isNightRound) · ล้างเมื่อเปลี่ยนภูมิภาค   // เวลาโลกที่ภูมิภาคปัจจุบันเริ่มนับ (Journey.legEnds/turnInArea) — ก่อกำเนิดใหม่ของ Echo ตั้ง = เทิร์นที่ใช้

  // ---------- สถานะเกมส่วนกลาง ----------
  players: {},
  gameState: "LOBBY", // LOBBY | TEAM_MODE | TEAM_SETUP | PLAYING | CUTSCENE | ORDER | ACTION | ATTACKING | TRANSITION | GAMEOVER
  gameMode: "ffa", // ffa | duo | trio | moon | pending
  world: "earth",  // สนาม: earth = การเดินทาง 7 ภูมิภาคบนโลก · fodlan = ทวีป Fodlan 5 ด่าน (GRID_PLAN §8.5) · colony = โคโลนีอวกาศ (§8.3) · moon = Moon Cell (§8.4) · nautilus = ดิ่งใต้ทะเล 5 ชั้น (§8.9) — โหวตคู่กับโหมด
  nautilusWhale: null, // Nautilus (§8.9): ทาลัสซาเปิด (true) / ปิด (false) — โหวตตอนเลือกโหมด (lobby.ntWhaleOf) · โลกอื่น = null
  fodlan: null,    // Fodlan (server/fodlan.js · GRID_PLAN §8.5): { stage, route, weather: { kind, left } | null }
  moon: null,      // Moon Cell — Raid Boss (server/moonCell.js): ฮาคุโนะ 2 ตัว · Moon Cell · คำสาปแห่งดวงจันทร์ · ผลแพ้ชนะ
  teamSize: 1,
  teamCount: 0,
  winningTeamId: null,
  statsRecorded: false, // บันทึกสถิติตัวละครของแมตช์นี้แล้ว (server/charStats.js — phases/endTurn.js gameOver) · รีเซ็ทใน lobby.startMatch
  kickedSides: 0, // ผู้เล่นที่ถูกไล่ออกระหว่างแมตช์ (server/socket.js kickPlayer) — นับรวมจำนวนฝ่ายตอนตัดสินผล (เหลือคนเดียว = ชนะ) · รีเซ็ทใน lobby.startMatch
  forcedWinnerId: null, // ผู้ชนะที่ถูกกำหนด (ระเบิดของยูกิ มาโคโตะ — engine.declareWinner) · gameOver ข้ามกติกาปกติ
  yukiBoom: null,       // ฉากระเบิดของยูกิ { seq, by, x, y, size } — ส่งให้ client ตลอดช่วงพักจนจบเกม
  yukiBoomSeq: 0,
  court: null,         // ศาลของนารุโฮโดะ (server/court.js) — คดีที่กำลังพิจารณา
  holdIt: null,        // รอเดี๋ยว!!! ที่กำลังแทรกตา { lawyerId, actorId, phase, deadline, result }
  courtLog: [],        // บันทึกเหตุการณ์ (ตี/สกิล/ไอเทม/เดินไกล) — เฉพาะแมตช์ที่มีนารุโฮโดะ
  courtLogSeq: 0, courtSeq: 0, holdItSeq: 0,
  arjunaUlt: null,     // ฉาก Mahapralaya ของอรชุน { seq, by, targets: [id], hits: { id: ดาเมจ } }
  arjunaUltSeq: 0,
  endTurnHold: 0,       // วินาทีที่ endTurn ต้องพักให้ฉากของ client เล่นจบ (engine.holdEndTurn) — ใช้แล้วล้าง
  endTurnHoldStart: null, // [fn] ที่ทำตอนเริ่มพัก (หลังคลิปที่คิวไว้เล่นจบ) — ใช้แล้วล้าง
  modeVotes: {},
  journeyScene: null, // { seq, active, mode: "start" | "advance" | "rebirth", area, fromArea, route?, casterId? (rebirth) }
  journeySceneSeq: 0,
  journeyArea: 1,     // ภูมิภาคปัจจุบัน (การเดินทาง) — เริ่ม 1 เสมอ แล้วสุ่มทุก AREA_TURNS เทิร์น
  journeyRoute: [1],  // ภูมิภาคที่ผ่านมาตามลำดับ (รวมที่อยู่ตอนนี้) — ฉากเปลี่ยนภูมิภาควาดเส้นทางเก่าจากตรงนี้
  effectSourceId: null,
  timeLeft: 0,
  phaseTimerId: null,
  // ---------- กระดาน (GRID_PLAN.md) — ตำแหน่งผู้เล่นอยู่ที่ p.pos ----------
  oberonField: null,   // สนธยายามค่ำคืน (server/oberonField.js): { on, by, until, round0, seq, saved } — กระดานเดิมที่เก็บไว้ตอนถูกกลืน
  board: null,         // { area } — แผนที่จริงอ่านผ่าน board.mapOf(area)
  turnOrder: [],       // ลำดับเดินของเทิร์นนี้ (playerId) — เรียงตอนเปิดไพ่
  actorIndex: -1,
  actorId: null,       // คนที่กำลังเดิน (ACTION / ATTACKING)
  action: null,        // { from, moved, locked, path } ของตาเดินปัจจุบัน
  actionLeft: 0,       // เวลาที่เหลือของตาเดินตอนถูกพัก (ตี/ฉากสกิล) — ระบบคู่/เดินต่อหลังจบตาเล่นต่อด้วยค่านี้
  duo: null,           // ตาของฝ่ายคู่ที่กำลังเล่น { ownerId, acts: { id: action }, done: { id: true } } — server/duo.js
  afterCutscene: [],   // ผลของสกิลที่รอลงหลังคลิปจบ (engine.deferAfterCutscene — ใช้ใน useSkill)
  skillBeats: [],      // จังหวะพักตาเดินให้กระดานเล่นเอฟเฟกต์สกิลก่อนผลถัดไป (engine.skillBeat — cutscene.runSkillFlow)
  dash: null,          // การพุ่งล่าสุดบนกระดาน { seq, id, path, wheel, swap } — client เล่นแอนิเมชันตาม seq ใหม่
  dashSeq: 0,
  rideAsk: null,
  // ---------- ชั้นมิติ / ยูนิตที่ถูกเรียก (server/dimension.js · server/summon.js — วาเลนไทน์) ----------
  summonSeq: 0,        // เลขต่อท้าย id ยูนิตที่ถูกเรียก (`<เจ้าของ>~s<n>`)
  cmdSeq: 0,           // เลขคำสั่งของผู้เล่น (TimeStop.guard ชั้นนอกสุด +1) — ตัวละครใช้แยก "การโจมตี 1 ครั้ง" (วาเลนไทน์: สกิลติดตัว)
  // ---------- หยุดเวลา (server/timeStop.js — ดิเอโก้) ----------
  extraTurns: [],      // ตาเดินพิเศษที่รอคิว [{ id, kind }] — nextActor เล่นก่อนเลื่อนลำดับ
  flowWanted: false,
  strikeSure: null,    // ผู้ตีที่ผ่านด่านหลบมาแล้ว (เฟรดดี้: ชนะมินิเกมประตู) — attack.strikeBody ข้ามด่านหลบ   // engine.wantFlow(): มีฉากรอเล่นหลังคำสั่ง/ฉากตีนี้
  flowHandoff: null,   // engine.flowHandoff(): ฉากจบแล้วเข้าตาพิเศษ { id, kind }
  clockUp: null,       // ช่วง Clock Up (server/clockUp.js — ไรเดอร์ ZECT / Faiz Start Up): หลายคนขยับพร้อมกัน
  dotTick: false,     // กำลังลงดาเมจต่อเทิร์นของสถานะต้นเทิร์น (phases/draw.js) — engine.dotTick
  timeFreeze: null,    // ระหว่างหยุดเวลา { by, held: { [id]: ค่าตอนเริ่มหยุด }, doomed: [id] }
  tsSnap: null,        // จุดย้อนของตาเดินนี้ (มีคนตั้งรับด้วยการหยุดเวลา) { side, data }       // คำขอขี่ที่รอตอบ { from, to, seq } — server/ride.js (ยูนะ)
  shops: [],          // ร้านค้าบนแผนที่ (server/shop.js): [{ id, kind, x, y, size, items, openedRound, leaves }]
  merchantCycle: null, // รอบร้าน (shopCycleRound) ที่พ่อค้าเร่มาแล้ว — มาได้ครั้งเดียวต่อรอบภูมิภาค (server/shop.js tickMerchant)
  shopCycleRound: null, // เทิร์นที่ร้านยา/โรงช่างปรากฏรอบล่าสุด — ครบ SHOP_INTERVAL_TURNS แล้วปรากฏจุดใหม่
  roundNumber: 0,
  centralDeck: [], // กองกลาง 43 ใบ — อยู่ทั้งแมตช์ (ระบบการ์ดใหม่ server/deck.js · สับใหม่ตอนเริ่มแมตช์)
  discardPile: [], // กองทิ้ง (กองกลางหมด = สับกลับ)
  strikeCard: null, // การ์ดที่รอทิ้งของการตีที่กำลังเริ่ม (action.attackTarget)
  cardFx: null, // เหตุการณ์การ์ดล่าสุด (client)
  cardAsk: null, // หน้าต่างถามรับการ์ดตอนจบตา { id, until } (action.askTakeCard)
  lastLog: [],
  reservations: {},
  cutsceneQueue: [],
  cutsceneInfo: null,
  cutsceneSeq: 0,      // id ต่อ cutscene (ให้ client remount วีดีโอ กันจอดำ)
  attackSeq: 0,
  commandSeq: 0,       // ลำดับคำสั่งของผู้เล่นในตาเดิน (TimeStop.guard — useSkill / attackTarget / moveTo / ไอเทม) · ผลที่ลงทีหลังในฉากใช้เลขเดียวกัน        // id ต่อ lastAttack (ให้ client remount ฉากโจมตี กันแอนิเมชันไม่เล่นซ้ำเวลาตี/เป้าหมาย/ดาเมจซ้ำกัน)
  transformCounter: 0, // ลำดับการเปิดร่าง (ใช้เลือกเพลงตอนสวนท่ากัน)
  lastAttack: null,    // ข้อมูลการโจมตีล่าสุด (อนิเมชันใครตีใคร)
  roundSkills: [],     // สกิลที่ใช้ในรอบ (เก็บประวัติ — instant เด้งตอนใช้ / หลังเปิดไพ่โชว์ตอนโจมตี)
  shopRoundSeq: 0,     // ลำดับรอบร้านค้า (ใช้สร้าง id สินค้าไม่ให้ซ้ำกันข้ามรอบ)
};

// ---------- ทางเข้ากันได้ของร้านเดียวแบบเดิม (เทสต์/โค้ดเก่า) — ร้านหลัก = ร้านแรกที่ไม่ใช่พ่อค้าเร่ ----------
//  shopPos = จุดของร้านหลัก · ตั้งค่า = แทนร้านทั้งหมดด้วยร้านยา 1×1 ที่จุดนั้น (null = ไม่มีร้าน) · shopItems = ของในร้านหลัก
//  โค้ดเกมใหม่ใช้ match.shops ผ่าน server/shop.js เท่านั้น
const mainShop = () => (match.shops || []).find((s) => s.kind !== "cara") || null;
Object.defineProperties(match, {
  shopPos: {
    get() { const s = mainShop(); return s ? { x: s.x, y: s.y } : null; },
    set(v) { match.shops = v ? [{ id: "apoth", kind: "apoth", x: v.x, y: v.y, size: 1, items: (mainShop() || {}).items || [], openedRound: 0 }] : []; },
  },
  shopItems: {
    get() { const s = mainShop(); return s ? s.items : []; },
    set(v) { const s = mainShop(); if (s) s.items = v; else match.shops = [{ id: "apoth", kind: "apoth", x: -9, y: -9, size: 1, items: v, openedRound: 0 }]; },
  },
  shopRazed: { get() { return false; }, set() {} },
});

module.exports = match;
