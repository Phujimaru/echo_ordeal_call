// ฉากตีบนกระดาน: ตี → (ตีเป้ารองในแนว) → ตีสวน/ถอย → เล่นฉาก ATTACKING → ผลหลังฉาก → done (= จบตาของผู้ตี)
//  ใครตีใครได้ตอนไหน (ตาเดิน/ระยะ) ตัดสินที่ phases/action.js · ผลของการตี 1 ครั้งอยู่ที่ strike.js
//  ฮุคของผู้ตี/ผู้สวนที่ใช้ในไฟล์นี้:
//   attackSound/attackStyle/attackHitFx/deferStrikeDamage = หน้าตาของฉาก · preAttackClip(engine, p, card) = คลิปก่อนฉาก
//   onStrikeResolved(engine, ผู้ตี, เป้า, res, { counter }) = หลังตี/สวน 1 ครั้ง ก่อนถอย (เป้ายังอยู่ช่องเดิม)
//   afterBoardAttack(engine, p, เป้า, res) → ฟังก์ชันหลังฉากจบ ก่อนจบตา · คืนวินาที = พักฉากต่อ · { hold, land } = พักแล้วเรียก land()
//   attackFxExtra(p) / attackFxTotal(engine, p, card) = วินาทีของฉาก
//   counterAnyRange / counterPush → { push } / afterCounterPush = การตีสวนแบบเฉพาะตัว
Object.assign(module.exports, { attackableTargets, attackSoundOf, strikeCard, doAttack, boardAttack });

const { ATTACKFX_TIME } = require("../constants");
const Board = require("../board");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const cutscene = require("../cutscene");
const action = require("../phases/action");
const lobby = require("../lobby");
const timers = require("../timers");
const view = require("../view");
const Visibility = require("../visibility");
const Ice = require("../ice");
const Hold = require("./hold");
const { hookOf, hookValue } = require("./formula");
const { strike } = require("./strike");

function attackableTargets(atkId) {
  const attacker = match.players[atkId];
  return combat.alivePlayers().filter((p) => p.id !== atkId && !combat.sameTeam(attacker, p));
}
// เสียงตีปกติเฉพาะตัว (คีย์ใน client/src/audio.js) — undefined = เสียง "attack" กลาง
function attackSoundOf(attacker) {
  const hook = hookOf(attacker);
  return hook && hook.attackSound ? hook.attackSound(attacker) : undefined;
}
// ท่าตีเฉพาะตัวตามระยะ ("echo" | "hair" | …) — null = พุ่งชน
function attackStyleOf(attacker, target) {
  const hook = hookOf(attacker);
  if (!hook || !hook.attackStyle || !attacker.pos || !target || !target.pos) return null;
  return hook.attackStyle(attacker, Board.dist(Board.boxOf(attacker), Board.boxOf(target))) || null;
}

// การ์ดฉากตี 1 จังหวะ — client วาดใครตีใคร + เหตุผลดาเมจ · parry = ฉากปัดแทนฉากหลบ
const outcome = (r) => ({ dmg: r.dmg, dodge: !!r.dodge, parry: !!r.parry, kill: !!r.kill, crit: !!r.crit });
function strikeCard(attacker, target, res) {
  return {
    byId: attacker.id, targetId: target.id,
    byName: attacker.name, byImg: view.displayImg(attacker), byColor: lobby.colorOf(attacker),
    byHitFx: hookValue(attacker, "attackHitFx"),         // เอฟเฟกต์จังหวะปะทะ · null = แสงแตก
    byStyle: attackStyleOf(attacker, target),            // ก่อน byAttackSound: บางตัวสุ่มท่าที่นี่แล้วเสียงตามท่า
    byAttackSound: attackSoundOf(attacker),
    byDeferDmg: !!hookValue(attacker, "deferStrikeDamage"), // ดาเมจไม่ลงตอนปะทะ (ไจโร: ลงตอนชนขอบ)
    bySize: action.sizeOf(attacker),
    targetName: target.name, targetImg: view.displayImg(target), targetColor: lobby.colorOf(target),
    ...outcome(res), skills: res.skills || [],
  };
}

// ตี 1 ครั้งแบบไม่มีกระดาน (ไม่มีสวน/ถอย/ฉาก) — เทสต์ท่อดาเมจ + โค้ดตัวละครเรียก · ผลอ่านได้ที่ lastAttack
function doAttack(byId, targetId) {
  const attacker = match.players[byId], target = match.players[targetId];
  if (!attacker || !attacker.alive || !target || !target.alive || target.id === attacker.id || combat.sameTeam(attacker, target)) return null;
  const res = strike(attacker, target);
  match.lastAttack = { id: ++match.attackSeq, ...strikeCard(attacker, target, res), fxMs: ATTACKFX_TIME * 1000 };
  return res;
}

function boardAttack(attacker, target, done) {
  Hold.begin();
  const lane = action.laneVictims(attacker, target);
  const first = strike(attacker, target);
  const card = { id: ++match.attackSeq, ...strikeCard(attacker, target, first), counter: null, push: null };
  resolved(attacker, target, first, false);
  if (lane) strikeLane(attacker, lane, card);
  const slide = counterAndPush(attacker, target, card);
  const hook = hookOf(attacker);
  const after = hook && hook.afterBoardAttack ? hook.afterBoardAttack(engine, attacker, target, first) : null;
  playScene(card, attacker, target, () => {
    if (slide) Ice.forcedSlides([slide], target); // ถอยลงน้ำแข็ง: ไถลต่อหลังฉาก (ชนตามกติกาไถล · ต้นตอ = คนที่ตีสวน)
    if (after) runAfter(attacker, after, done);
    else done();
  });
}
function resolved(attacker, target, res, counter) {
  const hook = hookOf(attacker);
  if (hook && hook.onStrikeResolved) combat.withEffectSource(attacker, () => combat.runHook(hook, "onStrikeResolved", engine, attacker, target, res, { counter }));
}
// ศัตรูคนอื่นในแนว/พื้นที่ของการตี (action.laneVictims) โดนตีปกติด้วย · ตีสวนได้แค่เป้าหลัก
function strikeLane(attacker, lane, card) {
  card.byLane = lane.tiles;
  card.extra = [];
  for (const id of lane.ids) {
    const o = match.players[id];
    if (!o || !o.alive || !attacker.alive) continue;
    const r = strike(attacker, o);
    card.extra.push({ targetId: o.id, targetName: o.name, ...outcome(r) });
    if (r.parry && o.pos) engine.boardFxAtHit("parryFx", { x: o.pos.x, y: o.pos.y, size: action.sizeOf(o), color: lobby.colorOf(o) });
  }
  Visibility.onAreaHit(attacker, lane.ids); // คนล่องหนในแนวโดน = ปรากฏตัว
}
// ผลหลังฉากของตัวละคร (afterBoardAttack) แล้วจบตา
function runAfter(attacker, after, done) {
  const r = combat.withEffectSource(attacker, after);
  const spec = r && typeof r === "object" ? r : { hold: r };
  const finish = () => {
    if (typeof spec.land === "function" && match.gameState !== "GAMEOVER") combat.withEffectSource(attacker, spec.land);
    done();
  };
  if (!(Number(spec.hold) > 0) || match.gameState === "GAMEOVER") { finish(); return; }
  match.gameState = "ATTACKING";
  timers.startPhaseTimer(Number(spec.hold), finish);
  view.broadcastState();
}

// ---------- ตีสวน ----------
// เป้ารอด + ตีสวนได้ (action.counters) + ถึงตัวผู้ตี → สวน 1 ครั้ง แล้วผู้ตีถอย 1 ช่อง (ถอยไม่ได้ = ชน เสีย 1) · เขียนผลลง card
//  คืน { id, to, dir } = ถอยลงน้ำแข็ง (ไถลต่อหลังฉากตี) | null
function canCounter(attacker, target, card) {
  if (match.timeFreeze || !action.counters(target, card) || !attacker.alive || !target.alive || !attacker.pos || !target.pos) return false;
  const hook = hookOf(target);
  return !!(hook && hook.counterAnyRange && combat.runHook(hook, "counterAnyRange", engine, target, attacker))
    || Board.canCounter(action.rangeOf(target), attacker.pos, target.pos);
}
function counterAndPush(attacker, target, card) {
  if (!canCounter(attacker, target, card)) return null;
  const back = strike(target, attacker, { counter: true });
  card.counter = strikeCard(target, attacker, back);
  resolved(target, attacker, back, true);
  const hook = hookOf(target);
  // ผู้สวนกำหนดการถอยเอง: push = ผลักไหม · ชนแล้วไม่ขยับ ไม่เสียเพิ่ม
  const own = hook && hook.counterPush ? combat.runHook(hook, "counterPush", engine, target, attacker, back) || null : null;
  const slide = attacker.alive && (!own || own.push) ? pushBack(attacker, target, card, !!own) : null;
  if (hook && hook.afterCounterPush) combat.withEffectSource(target, () => combat.runHook(hook, "afterCounterPush", engine, target, attacker, back));
  return slide;
}
function pushBack(attacker, target, card, harmless) {
  const push = Board.pushback(action.boardMap(), attacker.pos, target.pos, action.boardUnits(), { selfId: attacker.id, blocked: action.boardBlocked(attacker.id) });
  const from = { ...attacker.pos };
  const to = push.via ? { ...push.via } : { x: push.x, y: push.y }; // ฉากเลื่อนแค่ช่องแรก — การไถลต่อเล่นหลังฉาก
  if (push.moved) {
    card.push = { from, to, collide: push.collide, via: null };
    attacker.pos = { ...to };
    match.lastLog.push(`↩️ ${attacker.name} ถอย ${Math.abs(Board.wdx(from.x, to.x)) + Math.abs(to.y - from.y)} ช่อง`);
    return { id: attacker.id, to: { ...to }, dir: { x: to.x - from.x, y: to.y - from.y } };
  }
  if (harmless) return null;
  card.push = { from, to, collide: push.collide, via: null };
  combat.dealMixed(attacker, 1, true);
  match.lastLog.push(`💥 ${attacker.name} ถอยชนสิ่งกีดขวาง — เสียเพิ่ม -1`);
  if (attacker.alive && attacker.hp <= 0) {
    combat.instantDeath(attacker);
    if (!attacker.alive) match.lastLog.push(`💀 ${attacker.name} เลือดจริงหมด ตกรอบ!`);
  }
  return null;
}

// ---------- เล่นฉาก ----------
// ความยาวฉาก: มีป้ายให้อ่าน/มีตีสวน = ยาวขึ้น · ตัวละครยืดเองได้ (attackFxExtra) หรือกำหนดทั้งก้อน (attackFxTotal)
function sceneSeconds(card, attacker) {
  const hook = hookOf(attacker);
  const own = hook && hook.attackFxTotal && !card.counter ? Number(combat.runHook(hook, "attackFxTotal", engine, attacker, card)) || 0 : 0;
  if (own > 0) return own;
  const extra = hook && hook.attackFxExtra ? Number(combat.runHook(hook, "attackFxExtra", attacker)) || 0 : 0;
  return ATTACKFX_TIME + (card.skills.length ? 2 : 0) + (card.counter ? 2 : 0) + extra;
}
function playScene(card, attacker, target, done) {
  // คนตกรอบหายจากกระดานก่อนฉาก
  for (const p of [attacker, target, ...(card.extra || []).map((e) => match.players[e.targetId])]) if (p && !p.alive) p.pos = null;
  const secs = sceneSeconds(card, attacker);
  card.fxMs = secs * 1000;
  card.hitFx = match.hitFxHold || [];
  match.hitFxHold = null;
  const show = () => {
    Hold.flush();
    match.lastAttack = card;
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(secs, () => cutscene.runCutsceneQueue(done)); // คัตซีนที่ค้างคิวเล่นต่อหลังฉากตี
    view.broadcastState();
  };
  // คลิปก่อนฉากตีเล่นก่อนคัตซีนอื่นที่ค้างคิว · คีย์เดียว / { key, onlyFor } / หลายคลิปเป็น array
  const hook = hookOf(attacker);
  const clips = (hook && typeof hook.preAttackClip === "function" && combat.runHook(hook, "preAttackClip", engine, attacker, card)) || null;
  if (!clips) { show(); return; }
  const held = match.cutsceneQueue.splice(0);
  for (const c of [].concat(clips)) cutscene.queueCutscene(attacker, typeof c === "object" ? c.key : c, typeof c === "object" ? c.onlyFor : undefined);
  const resume = () => { match.cutsceneQueue.push(...held); show(); };
  if (match.cutsceneQueue.length) cutscene.runCutsceneQueue(resume);
  else resume();
}
