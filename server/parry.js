// ระบบปัดป้องด้วยแต้มการ์ด (parry) — ระบบกลางทุกตัวละคร (ผู้ใช้สั่ง 2026-12-07)
//  ศัตรูโจมตีด้วยการ์ดใบ X (ตีปกติ / สกิลที่ทิ้งการ์ด — characters/_strikeSkills.js) → เป้าเลือกการ์ดในมือที่แต้ม "มากกว่า" X มาปัด
//   · ปัดสำเร็จ = ไม่โดนผลใดๆ ของการกระทำนั้น (ดาเมจ/ผลัก/สถานะ · ทุกฮิต) · ผู้ปัดเสียการ์ดใบนั้น · ผู้ตีไม่เสียการ์ด (กลับเข้ามือ)
//   · จังหวะ: ทอยหลบก่อน (หลบพ้น = ไม่ถาม) → หน้าต่างถามผู้ถือการ์ดของเป้า PARRY_SECONDS วิ (หมดเวลา = ไม่ปัด)
//   · เลือกได้ทุกใบ + ไม่เห็นแต้มการ์ดผู้ตี (เห็นแค่สี) — ผู้ใช้ 2026-12-07 "เพิ่มความยาก": ใบที่ไม่สูงกว่า (เท่ากันก็ไม่ได้) = ปัดพลาด เสียการ์ดใบนั้น + โดนตามเดิม
//     · ถามเสมอ ยกเว้นไม่มีไพ่ในมือ / แต้มในมือรวม 1 (ผู้ใช้ 2026-12-07) — ไม่ขึ้นกับว่ามีใบสูงกว่าไหม (ป้ายรอไม่บอกใบ้ผู้ตี) · แต้มผู้ตีเปิดในบันทึกตอนตัดสินผล
//   · แม่นยำเจาะหลบได้แต่ยังปัดได้ · สกิลวงกว้าง = ถามทุกเป้าพร้อมกัน ลงผลหลังตอบครบ/หมดเวลา
//  เรื่องที่ Claude ตั้ง (ผู้ใช้ยังไม่ได้ตัดสิน): 5 วิ · หลายเป้า = ผู้ตีเก็บการ์ดเมื่อทุกเป้าศัตรูที่โดนปัดได้หมด · ยูนิตไม่ถือการ์ดตี = การ์ดใบไหนก็ปัดได้ (X = 0)
//   · ผู้ตีไม่ถือการ์ด (Master/ยูนิตที่ถูกเรียก) = สุ่มแต้มลับ 1–10 ต่อการโจมตี (ผู้ใช้ 2026-12-07 · เดิม X = 0) · สกิลที่ทำดาเมจของผู้ไม่ถือการ์ดก็ถาม
//   · ยูนิตไม่ถือการ์ด (ยูนิตที่ถูกเรียก) ปัดไม่ได้ · หลุดอยู่ = ไม่ถาม · ตีสวนไม่ถูกปัด · ปัดแล้วยังตีสวนได้ตามเดิม
//   · takeCard === false (เทสต์เดิม) = ไม่ถาม — เทสต์ของระบบนี้: tests/parry.test.js
//  state: match.parryAsk (หน้าต่างที่เปิดอยู่) · match.parryShield (ผลปัดของการกระทำนี้) · match.parryDodge / match.parrySkillDodge (ผลทอยหลบล่วงหน้า)
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  reset, capture, mash, endClash, clashPublic, askStrike, askSkill, askAction, answer, resolve, publicAsk,
  takeDodge, takeSkillDodge, strikeParried, skillParried, shielded, attackCardOf, canParry,
});

const match = require("./match");
const combat = require("./combat");
const lobby = require("./lobby");
const timers = require("./timers");
const view = require("./view");
const cardDeck = require("./deck");

const PARRY_SECONDS = 5;
const COLOR_NAME = { red: "แดง", blue: "ฟ้า", green: "เขียว", yellow: "เหลือง" };

// เริ่มการกระทำใหม่ / จบตา = ล้างผลปัดและผลทอยหลบล่วงหน้าของการกระทำก่อน (หน้าต่างที่เปิดอยู่ไม่ล้าง)
// จดผลปัด/ทอยหลบของการกระทำนี้ไว้กับผลที่ลงทีหลัง (จังหวะพัก skillBeat / หลังคลิป deferAfterCutscene) — รันแล้วใช้ผลชุดเดิม
//  (บัค 2026-12-08: กดตี/สกิลระหว่างรอจังหวะพักล้างผลปัดทิ้ง → เป้าที่ปัดได้โดนเต็ม)
function capture(fn) {
  if (typeof fn !== "function") return fn;
  const snap = { s: match.parryShield, d: match.parryDodge, k: match.parrySkillDodge };
  if (!snap.s && !snap.d && !snap.k) return fn;
  return (...args) => {
    const prev = { s: match.parryShield, d: match.parryDodge, k: match.parrySkillDodge };
    match.parryShield = snap.s; match.parryDodge = snap.d; match.parrySkillDodge = snap.k;
    try { return fn(...args); } finally { match.parryShield = prev.s; match.parryDodge = prev.d; match.parrySkillDodge = prev.k; }
  };
}
function reset() {
  match.parryShield = null;
  match.parryDodge = null;
  match.parrySkillDodge = null;
}

// การ์ดที่ผู้ตีใช้ (ใบที่เลือก · ไม่ส่ง/ผิด = ใบแต้มน้อยสุดแบบเดียวกับ deck.discardCard) → { value, color }
//  ผู้ตีไม่ถือการ์ด (บอส Master · ยูนิตที่ถูกเรียก) = สุ่มแต้มลับ 1–10 + สีทุกครั้ง เหมือนจั่วการ์ด (ผู้ใช้เลือก 2026-12-07) · มือว่าง = null
function attackCardOf(attacker, index) {
  if (!cardDeck.needsCardToStrike(attacker)) return randomCard();
  const cards = (cardDeck.holderOf(attacker).cards || []).filter(Boolean);
  if (!cards.length) return null;
  let i = Number.isInteger(index) && index >= 0 && index < cards.length ? index : 0;
  if (!(Number.isInteger(index) && index >= 0 && index < cards.length)) {
    for (let k = 1; k < cards.length; k++) if ((cards[k].value || 0) < (cards[i].value || 0)) i = k;
  }
  return { value: cards[i].value || 0, color: cards[i].color || null };
}
function randomCard(rng = Math.random) {
  const colors = cardDeck.CARD_COLORS;
  return { value: 1 + Math.floor(rng() * 10), color: colors[Math.floor(rng() * colors.length)], random: true };
}
// ผู้ถือการ์ดของเป้า (ระบบคู่ = เจ้าของ) ปัดการ์ดแต้ม value ได้ไหม → ผู้ถือ หรือ null
function canParry(target, attacker, value) {
  if (!target || !target.alive || !target.pos || !attacker || target.id === attacker.id) return null;
  if (combat.sameTeam(target, attacker)) return null;
  const h = cardDeck.holderOf(target);
  if (!h || !cardDeck.holdsCards(h) || h.connected === false) return null;
  // takeCard === false = เทสต์/ไม่มีคนกด (แบบเดียวกับ askTakeCard — startMatch ตั้ง true ให้ผู้เล่นจริงเสมอ)
  if (h.takeCard === false) return null;
  // แสดงหน้าปัดป้องเสมอ ยกเว้น ไม่มีไพ่ในมือ / แต้มในมือรวม 1 (ใบ 1 ใบเดียว — ปัดอะไรไม่ได้) — ผู้ใช้ 2026-12-07
  //  ใบไหนก็เลือกได้ · value ใช้ตอนตัดสินผล · ไม่นับโบนัสเครื่องราง (ปัดเทียบแต้มใบจริง)
  const hand = (h.cards || []).filter((c) => c && !c.special);
  if (!hand.length) return null;
  if (hand.reduce((n, c) => n + (c.value || 0), 0) <= 1) return null;
  return h;
}

// ---------- ตีปกติ (phases/action.js strikeTarget → ก่อน attack.boardAttack) ----------
//  คืน true = เปิดหน้าต่างถามแล้ว (การตีลงทีหลังใน resolve) · false = ตีต่อได้เลย
//  ตีปกติที่โดนหลายคน (action.laneVictims — แนวยิงไจกะ · กรวย · กรอบ · รอบตัว) = ถามทุกเป้าในแนวพร้อมกัน (ผู้ใช้แจ้งบัค 2026-12-07)
function askStrike(p, target, cont) {
  if (match.parryAsk) return false;
  const sc = match.strikeCard && match.strikeCard.id === p.id ? match.strikeCard : null;
  const value = 0; // ดู askSkill — การ์ดหยิบหลังรู้ว่ามีคนให้ถาม
  const lane = require("./phases/action").laneVictims(p, target);
  // needHit (สื่อเวทย์เซลินกระจาย 4 ทิศ — ฮุค strikeSplash): เป้ารองโดนก็ต่อเมื่อเป้าหลักโดน = ถามปัดเฉพาะเป้าหลัก
  //  (ไม่งั้นเป้ารองเสียการ์ดปัดทั้งที่การกระจายไม่เกิด — รีวิว 2026-12-08)
  const ids = [target.id, ...((lane && !lane.needHit && lane.ids) || [])];
  // ทอยหลบก่อน (ผู้ใช้ตัดสิน) — เก็บผลไว้ให้ strike ใช้ ไม่ทอยซ้ำ · หลบพ้น = ไม่ต้องเสียการ์ดปัด
  const attack = require("./phases/attack");
  const accurate = attack.accurateOf(p) || match.strikeSure === p.id;
  const map = {};
  const entries = [];
  const enemyIds = [];
  for (const id of ids) {
    const t = match.players[id];
    if (!t || !t.alive || t.id === p.id || combat.sameTeam(t, p) || enemyIds.includes(t.id)) continue;
    enemyIds.push(t.id);
    const holder = canParry(t, p, value);
    if (!holder) continue;
    const dres = attack.strikeDodgeRoll(p, t, "โจมตี", accurate);
    map[t.id] = dres || null;
    if (!dres) entries.push({ targetId: t.id, holderId: holder.id });
  }
  match.parryDodge = Object.keys(map).length ? { a: p.id, map } : null;
  if (!entries.length) return false;
  match.strikeCard = null; // ทิ้งการ์ดของผู้ตีตอนตัดสินผล (ปัดสำเร็จทุกเป้า = ไม่ทิ้ง)
  const card = attackCardOf(p, sc ? sc.index : null);
  open({ kind: "strike", attackerId: p.id, card, value: card ? card.value : 0, sc, entries, enemyIds, cont });
  return true;
}

// ---------- สกิลที่ทิ้งการ์ด (skills.runSkill ก่อนหักแต้ม) ----------
//  targets = รายชื่อผู้โดนจริงจาก resolveArea · คืน true = เปิดหน้าต่างแล้ว (สกิลรันใหม่ใน resolve พร้อม opts.parryDone)
function askSkill(p, tier, targets, opts, skillName, cont) {
  if (match.parryAsk) return false;
  const value = 0; // canParry ไม่ใช้แต้มแล้ว — การ์ดผู้ตีหยิบหลังรู้ว่ามีคนให้ถาม (สุ่มแต้มลับไม่กินลำดับสุ่มของทอยหลบ)
  const attack = require("./phases/attack");
  const enemyIds = [];
  const entries = [];
  const dodge = {};
  for (const tid of targets || []) {
    const t = match.players[tid];
    if (!t || !t.alive || t.id === p.id || combat.sameTeam(t, p)) continue;
    enemyIds.push(t.id);
    const holder = canParry(t, p, value);
    if (!holder) continue;
    const d = !!attack.skillDodgeRoll(p, t, skillName || "สกิล");
    dodge[t.id] = d;
    if (!d) entries.push({ targetId: t.id, holderId: holder.id });
  }
  if (Object.keys(dodge).length) match.parrySkillDodge = { a: p.id, map: dodge };
  if (!entries.length) return false;
  const card = attackCardOf(p, opts && opts.cardIndex);
  open({ kind: "skill", attackerId: p.id, card, value: card ? card.value : 0, tier, entries, enemyIds, cont });
  return true;
}

// ---------- การโจมตีทางอื่นของตัวละคร (ไม่ใช่ปุ่มตี/ช่องสกิล — Ophy ยิงยา: charAction) ----------
//  ids = ผู้ที่จะโดน · card = { value, color } ที่ใช้เทียบ (null = ไม่ถือการ์ด → ใบไหนก็ปัดได้) · reason = ชื่อที่ใช้ทอยหลบ
//  cont({ parried, keepCard }) = ทำการโจมตีนั้นใหม่ (ตัวละครเช็ค keepCard เองว่าจะทิ้งการ์ดไหม) · เวลาตาเดินที่เหลือคืนให้อัตโนมัติ
function askAction(p, ids, card, reason, cont) {
  if (match.parryAsk) return false;
  const value = card ? Number(card.value) || 0 : 0;
  const attack = require("./phases/attack");
  const enemyIds = [];
  const entries = [];
  const dodge = {};
  for (const tid of ids || []) {
    const t = match.players[tid];
    if (!t || !t.alive || t.id === p.id || combat.sameTeam(t, p) || enemyIds.includes(t.id)) continue;
    enemyIds.push(t.id);
    const holder = canParry(t, p, value);
    if (!holder) continue;
    const d = !!attack.skillDodgeRoll(p, t, reason || "การโจมตี");
    dodge[t.id] = d;
    if (!d) entries.push({ targetId: t.id, holderId: holder.id });
  }
  if (Object.keys(dodge).length) match.parrySkillDodge = { a: p.id, map: dodge };
  if (!entries.length) return false;
  open({ kind: "skill", attackerId: p.id, card, value, entries, enemyIds, cont: (res) => {
    cont(res);
    if (match.gameState === "ACTION" && !match.phaseTimerId) require("./phases/action").resumeAction();
    else view.broadcastState();
  } });
  return true;
}

function open(ask) {
  timers.clearPhaseTimer(); // ตาเดินของผู้ตี: เวลาที่เหลือเก็บใน match.actionLeft (timers.clearPhaseTimer)
  ask.until = Date.now() + PARRY_SECONDS * 1000;
  ask.prevState = match.gameState;
  match.parryAsk = ask;
  match.gameState = "ATTACKING";
  const a = match.players[ask.attackerId];
  match.lastLog.push(`⚔️ ${a ? a.name : "?"} โจมตีด้วยการ์ด${COLOR_NAME[ask.card && ask.card.color] || ""} — รอการปัดป้อง`); // ไม่บอกแต้ม (เปิดตอนตัดสินผล)
  timers.startPhaseTimer(PARRY_SECONDS, () => resolve());
  view.broadcastState();
}

// socket answerParry { targetId, cardIndex } — cardIndex ไม่ใช่ตัวเลข / -1 = ไม่ปัด (รับดาเมจ)
function answer(playerId, targetId, cardIndex) {
  const ask = match.parryAsk;
  if (!ask) return false;
  const entry = ask.entries.find((e) => e.holderId === playerId && e.pick === undefined && (targetId == null || e.targetId === targetId));
  if (!entry) return false;
  if (!Number.isInteger(cardIndex) || cardIndex < 0) entry.pick = null;
  else {
    const h = match.players[playerId];
    const c = h && (h.cards || [])[cardIndex];
    if (!c || c.special) return false; // ใบต่ำกว่า/เท่ากันก็เลือกได้ = ปัดพลาด (resolve)
    if (ask.entries.some((e) => e !== entry && e.pick === c)) return false; // ใบเดียวกันปัดสองเป้าไม่ได้ (ระบบคู่)
    entry.pick = c;
  }
  if (ask.entries.every((e) => e.pick !== undefined)) return resolve();
  view.broadcastState();
  return true;
}

// ---------- ต้านพลัง (ผู้ใช้ 2026-12-08): แต้มปัดเท่าการ์ดผู้ตี = กดรัวแข่งกัน CLASH_SECONDS วิ ----------
//  ผู้ปัดกดมากกว่าหรือเท่า = ปัดได้ · ผู้ตีกดมากกว่า = โดนเต็ม · การ์ดเสียตามกติกาเดิม (ผู้ปัดเสียใบนั้นเสมอ)
//  ฝั่งที่ไม่มีคนกด (บอส/ยูนิตที่ถูกเรียก/หลุด) = กดอัตโนมัติ CLASH_AUTO ครั้ง · ตีหลายเป้า = ผู้ตีกดครั้งเดียวสู้ทุกคนที่เสมอ
const CLASH_SECONDS = 3, CLASH_AUTO = 16, CLASH_GAP_MS = 45, CLASH_RESULT_SECONDS = 1.7;
let clashSeq = 0;
function startClash(ask, ties) {
  const attacker = match.players[ask.attackerId];
  const aHold = attacker ? ((cardDeck.holderOf(attacker) || attacker).id) : ask.attackerId;
  ask.clash = { seq: ++clashSeq, until: Date.now() + CLASH_SECONDS * 1000, attackerId: ask.attackerId, aHold,
    ties: ties.map((e) => ({ targetId: e.targetId, holderId: e.holderId, color: e.pick.color || null })), value: ask.value, aColor: ask.card ? ask.card.color : null, n: {}, lastAt: {}, done: false, win: {}, result: null };
  match.parryClash = ask.clash;
  match.lastLog.push(`⚔️ แต้มเท่ากัน — ต้านพลัง!`);
  try { require("./engine").engine.sfx("zect_parry"); } catch (_) { /* เทสต์ */ }
  timers.startPhaseTimer(CLASH_SECONDS, () => endClash());
  view.broadcastState();
}
// socket parryMash — คนกดต้องเป็นผู้ถือการ์ดของผู้ตี หรือผู้ถือการ์ดของเป้าที่เสมอ · กดถี่เกิน CLASH_GAP_MS ไม่นับ (กันโปรแกรมกด)
function mash(playerId) {
  const c = match.parryAsk && match.parryAsk.clash;
  if (!c || c.done || Date.now() > c.until) return false;
  if (playerId !== c.aHold && !c.ties.some((t) => t.holderId === playerId)) return false;
  const now = Date.now();
  if (now - (c.lastAt[playerId] || 0) < CLASH_GAP_MS) return false;
  c.lastAt[playerId] = now;
  c.n[playerId] = (c.n[playerId] || 0) + 1;
  // แถบดันกันบนจอขยับตามจำนวนกดจริง — ส่ง state ไม่ถี่กว่า 100ms
  if (now - (c.sentAt || 0) >= 100) { c.sentAt = now; view.broadcastState(); }
  return true;
}
function endClash() {
  const ask = match.parryAsk, c = ask && ask.clash;
  if (!c || c.done) return false;
  c.done = true; c.endAt = Date.now();
  const human = (id) => { const p = match.players[id]; return !!(p && p.connected && !p.summon); };
  const cnt = (id) => (human(id) ? c.n[id] || 0 : CLASH_AUTO);
  const a = cnt(c.aHold);
  c.result = { [c.aHold]: a };
  for (const t of c.ties) {
    const h = cnt(t.holderId);
    c.result[t.holderId] = h;
    c.win[t.targetId] = h >= a;
  }
  // โชว์ผล (ผู้แพ้ปลิวหลุดจอ + ชื่อผู้ชนะ) ก่อนตัดเข้าการโจมตี (ผู้ใช้ 2026-12-08)
  view.broadcastState();
  timers.startPhaseTimer(CLASH_RESULT_SECONDS, () => resolve());
  return true;
}
// จำนวนกดระหว่างต้านพลัง · ฝั่งที่ไม่มีคนกด = ไล่ขึ้นตามเวลาถึง CLASH_AUTO (แถบไม่ค้างแล้วกระโดดตอนจบ)
function liveCounts(c) {
  const out = { ...c.n }, k = Math.max(0, Math.min(1, 1 - (c.until - Date.now()) / (CLASH_SECONDS * 1000)));
  for (const id of [c.aHold, ...c.ties.map((t) => t.holderId)]) {
    const p = match.players[id];
    if (!(p && p.connected && !p.summon)) out[id] = Math.round(CLASH_AUTO * k);
  }
  return out;
}
// state ฝั่ง client: ต้านพลังที่กำลังกด หรือผลที่เพิ่งจบ (ค้าง 1.6 วิ ให้เห็นผล)
function clashPublic() {
  const c = match.parryClash;
  if (!c || (c.done && Date.now() - (c.endAt || 0) > CLASH_RESULT_SECONDS * 1000 + 400)) return null;
  return { seq: c.seq, until: c.until, attackerId: c.attackerId, aHold: c.aHold, ties: c.ties, value: c.value, aColor: c.aColor, /* แต้มเท่ากันแล้ว — เปิดแต้มได้ */ done: c.done, live: c.done ? null : liveCounts(c), result: c.done ? c.result : null, win: c.done ? c.win : null };
}

// ตัดสินผล (ตอบครบ / หมดเวลา): ทิ้งการ์ดที่ใช้ปัด → ตั้งผลปัด → ทำการโจมตีต่อ
function resolve() {
  const ask = match.parryAsk;
  if (!ask) return false;
  if (ask.clash && !ask.clash.done) return false; // กำลังต้านพลัง — รอ endClash
  // แต้มเท่ากัน = ต้านพลังก่อน (ครั้งเดียวต่อหน้าต่าง)
  if (!ask.clash && match.gameState !== "GAMEOVER") {
    const ties = ask.entries.filter((e) => {
      const h = match.players[e.holderId], t = match.players[e.targetId];
      return e.pick && t && t.alive && h && (h.cards || []).includes(e.pick) && (e.pick.value || 0) === ask.value;
    });
    if (ties.length) { timers.clearPhaseTimer(); startClash(ask, ties); return true; }
  }
  match.parryAsk = null;
  timers.clearPhaseTimer();
  if (match.gameState === "GAMEOVER") return true;
  const attacker = match.players[ask.attackerId];
  const parried = [];
  for (const e of ask.entries) {
    const h = match.players[e.holderId];
    const t = match.players[e.targetId];
    if (!e.pick || !h || !t || !t.alive) continue;
    const idx = (h.cards || []).indexOf(e.pick);
    if (idx < 0) continue;
    const tie = (e.pick.value || 0) === ask.value && !!ask.clash;
    const ok = (e.pick.value || 0) > ask.value || (tie && !!ask.clash.win[t.id]);
    // เสียการ์ดทั้งปัดได้และปัดพลาด · เงาสะท้อนไพ่: ใบแรกของเทิร์นไม่หาย (สีหาย)
    cardDeck.spendCard(t, h, idx);
    if (!ok) {
      match.lastLog.push(tie ? `💥 ${t.name} ต้านพลังแพ้! (กด ${ask.clash.result[e.holderId] || 0} ต่อ ${ask.clash.result[ask.clash.aHold] || 0}) โดนเต็ม`
        : `💥 ${t.name} ปัดพลาด! การ์ด ${e.pick.value} ไม่สูงกว่าการ์ด ${ask.value || "-"} ของ ${attacker ? attacker.name : "?"}`);
      if (t.pos) view.emitVisible("skillFlash", { name: "ปัดพลาด!", img: null, by: t.name, color: lobby.colorOf(t) }, t);
      continue;
    }
    parried.push(t.id);
    match.lastLog.push(tie ? `🛡️ ${t.name} ต้านพลังชนะ! (กด ${ask.clash.result[e.holderId] || 0} ต่อ ${ask.clash.result[ask.clash.aHold] || 0}) ปัดป้องได้`
      : `🛡️ ${t.name} ปัดป้อง! ใช้การ์ด ${e.pick.value} ปัดการ์ด ${ask.value || "-"} ของ ${attacker ? attacker.name : "?"}`);
  }
  // ผู้ตีเก็บการ์ดเมื่อเป้าศัตรูทุกคนที่โดนปัดได้ (ผู้ใช้: "ฝั่งศัตรูจะไม่เสียการ์ด")
  const keepCard = parried.length > 0 && ask.enemyIds.every((id) => parried.includes(id));
  match.parryShield = parried.length ? { by: ask.attackerId, ids: parried, value: ask.value, shown: {} } : null;
  if (!attacker || !attacker.alive || !attacker.pos) { require("./phases/action").finishActor(); return true; }
  // ตีปกติ: ผู้ตีทิ้งการ์ดตอนนี้ (ปัดสำเร็จ = ไม่ทิ้ง — การ์ดยังอยู่ในมือ)
  if (ask.kind === "strike" && !keepCard && ask.sc) cardDeck.discardForAttack(attacker, ask.sc.index);
  match.gameState = "ACTION";
  match.timeLeft = match.actionLeft || match.timeLeft;
  ask.cont({ parried, keepCard });
  return true;
}

// ---------- ผลที่ท่อการโจมตีถาม ----------
// ผลทอยหลบล่วงหน้าของตีปกติ: undefined = ไม่มี (ทอยเอง) · null = หลบไม่พ้น · object = ผลฉากหลบ — ใช้ได้ครั้งเดียว
//  ตีหลายเป้า (แนวยิง) = ผลแยกต่อเป้า
function takeDodge(attacker, target) {
  const d = match.parryDodge;
  if (!d || d.a !== attacker.id || !d.map || !(target.id in d.map)) return undefined;
  const v = d.map[target.id];
  delete d.map[target.id];
  return v;
}
// ผลทอยหลบล่วงหน้าของสกิล: undefined = ไม่มี · true/false — ใช้ได้ครั้งเดียวต่อเป้า
function takeSkillDodge(attacker, target) {
  const d = match.parrySkillDodge;
  if (!d || d.a !== attacker.id || !(target.id in d.map)) return undefined;
  const v = d.map[target.id];
  delete d.map[target.id];
  return v;
}
// เป้านี้ปัดการกระทำนี้ของผู้ตีแล้วไหม (ตัวละครใช้แยก "ปัด" ออกจาก "หลบ" — Ice Spike: ถูกปัด = ไถลสะท้อนกลับ)
function shielded(attacker, target) { return !!shieldOf(attacker, target); }
function shieldOf(attacker, target) {
  const s = match.parryShield;
  return s && s.by === attacker.id && s.ids.includes(target.id) ? s : null;
}
// เสียง + ป้ายครั้งแรกต่อเป้า (ฮิตต่อๆ ไปของการกระทำเดียวกันปัดเงียบ)
function announce(s, target) {
  if (s.shown[target.id]) return false;
  s.shown[target.id] = true;
  require("./engine").engine.sfx("parry_success"); // ไฟล์จากผู้ใช้ (ดัง — สัญญาณเตือน) · ตีปกติ = ดังตรงจังหวะปะทะ (hitFxHold)
  return true;
}
// ตีปกติที่ถูกปัด → ผลฉากตี (นับเหมือนหลบพ้น: ไม่มีดาเมจ/ผลตีโดน) · ป้าย "ปัดป้อง!" ฝั่งเป้า
function strikeParried(attacker, target) {
  const s = shieldOf(attacker, target);
  if (!s) return null;
  announce(s, target);
  return {
    dmg: 0, dodge: true, parry: true, kill: false,
    skills: [{ name: "ปัดป้อง!", img: null, by: target.name, color: lobby.colorOf(target), side: "def" }],
  };
}
// สกิลที่ถูกปัด (attack.skillDodge) → true = ไม่โดน
function skillParried(attacker, target, reason) {
  const s = shieldOf(attacker, target);
  if (!s) return false;
  if (announce(s, target)) {
    view.emitVisible("skillFlash", { name: "ปัดป้อง!", img: null, by: target.name, color: lobby.colorOf(target) }, target);
    // เอฟเฟกต์ปัดบนกระดาน (client board/stage/useBoardEventFx parryFx) — ตีปกติใช้ธง parry ในการ์ดฉากตีแทน
    if (target.pos) require("./engine").engine.boardFxAtHit("parryFx", { x: target.pos.x, y: target.pos.y, size: require("./phases/action").sizeOf(target), color: lobby.colorOf(target) });
  }
  return true;
}

// state ฝั่ง client (view.js) — ทุกคนเห็นว่ากำลังรอปัด · ผู้ถือการ์ดเห็นช่องของตัวเอง
function publicAsk() {
  const ask = match.parryAsk;
  if (!ask) return null;
  return {
    kind: ask.kind, attackerId: ask.attackerId, color: ask.card ? ask.card.color : null, until: ask.until, // ไม่ส่งแต้มการ์ดผู้ตี (ผู้ใช้ 2026-12-07)
    entries: ask.entries.map((e) => ({ targetId: e.targetId, holderId: e.holderId, done: e.pick !== undefined })),
  };
}

module.exports.PARRY_SECONDS = PARRY_SECONDS;
