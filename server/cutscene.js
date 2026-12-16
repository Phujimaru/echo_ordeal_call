// คิวคัตซีน/วีดีโอแปลงร่าง
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  triggerCutscene, queueCutscene, notifyTransform, pausePlayingForCutscene, runCutsceneQueue, runSkillFlow, releaseBeat,
});

const lazyRequire = require("./lazyRequire")(require);
const { io } = require("./app");
const { TRANSFORMS } = require("./constants");
const match = require("./match");
const endTurnPhase = require("./phases/endTurn");
const action = require("./phases/action");
const combat = require("./combat");
const lobby = require("./lobby");
const summary = require("./phases/summary");
const timers = require("./timers");
const view = require("./view");

// ============================================================
//  cutscene
// ============================================================
// เจ้าหญิง Echo (characters/echo.js recallOf) — require ตอนเรียก (characters/ require server/ ตอนโหลด = วนกัน)
const recallOf = (p) => lazyRequire("../characters/index").echo.recallOf(p);
const recallInfo = (recall) => {
  const T = lazyRequire("../characters/index").echo.RECALL_TITLE;
  return { title: T, label: null, recall }; // ชื่อเดียวบนคลิป (ไม่มีชื่อท่า/ร่างเดิมต่อท้าย)
};
// ครั้งแรกต่อเกม/ต่อคน = เล่นวีดีโอเต็ม (หยุดกระดาน), ครั้งต่อไป = แค่การ์ดแจ้งเตือนเล็กๆ ไม่หยุดเกม
function triggerCutscene(p, key) {
  // ท่าที่ไม่มีวีดีโอ (มีแต่ภาพ+เพลง) = แจ้งเตือนบนกระดานอย่างเดียว ไม่ตัดเข้าเฟส CUTSCENE
  if (!TRANSFORMS[key] || !TRANSFORMS[key].video) { notifyTransform(p, key); return; }
  if (p.cutsceneShown[key]) notifyTransform(p, key);
  else { p.cutsceneShown[key] = true; queueCutscene(p, key); }
}
// onlyFor (ไม่บังคับ): array ของ playerId ที่ "เห็นวีดีโอนี้" — คนอื่นยังหยุดรอตามจังหวะเดียวกัน
//  แต่ buildStateFor จะไม่ส่ง cutscene ให้ (client จึงวาดกระดานตามปกติแทนที่จะเล่นคลิป)
//  ใช้กับคลิปที่เป็นเรื่องส่วนตัวของผู้เล่นบางคน
function queueCutscene(p, key, onlyFor) {
  const t = TRANSFORMS[key];
  if (!t || !t.video) return;
  match.cutsceneQueue.push({
    seconds: t.seconds,
    info: {
      playerId: p.id, name: p.name,
      img: t.img, color: lobby.colorOf(p),
      video: t.video, title: t.title, label: t.label, voice: t.voice || null,
      noIntro: !!t.noIntro, // true = ตัดการ์ดเปิดตัว 950ms ทิ้ง เข้าวีดีโอทันที (คลิปสั้นมาก)
      clear: !!t.clear, // true = คลิปพื้นใส (webm alpha) ซ้อนบนกระดาน — ไม่มีพื้นดำ/แฟลช/ขอบมืด (ฟ็อกซี่: ตีปกติ)
      scale: Number(t.scale) > 0 ? Number(t.scale) : null, // ขยายคลิป (คลิปพื้นใส — ฟ็อกซี่: 1.5)
      noFlash: !!t.noFlash, // true = ไม่มีแสงวาบขาวตอนเริ่มคลิป (เวอจิล: คลิปต่อกันหลายท่อน — ผู้ใช้ทักว่าวาบขาว 2 ครั้ง)
      onlyFor: Array.isArray(onlyFor) && onlyFor.length ? [...onlyFor] : null,
    },
  });
}
// การ์ดแจ้งเตือนเล็กๆ (ครั้งที่ 2 เป็นต้นไป): ส่งทันทีแบบเดียวกับ skillFlash — ไม่ตัดเข้าเฟส CUTSCENE
// ไม่หยุดเวลา/กระดาน แค่บอกว่าใครใช้ท่าอะไรซ้ำ
//  onlyFor (ไม่บังคับ): array ของ playerId ที่เห็นการ์ดนี้ (แบบเดียวกับ queueCutscene) — คนอื่นไม่ได้รับ event เลย
function notifyTransform(p, key, onlyFor) {
  const t = TRANSFORMS[key];
  if (!t) return;
  const recall = recallOf(p);
  const payload = {
    playerId: p.id, name: p.name,
    img: t.img, color: lobby.colorOf(p),
    title: t.title, label: t.label,
    ...(recall ? recallInfo(recall) : {}),
  };
  if (Array.isArray(onlyFor)) { for (const id of onlyFor) io.to(id).emit("transformNotice", payload); return; }
  io.emit("transformNotice", payload);
}
// พักเฟสปัจจุบันไว้ เล่น cutscene ให้จบ แล้วกลับมาเฟสเดิมด้วยเวลาที่เหลือ
//  ปกติเรียกในตาเดิน (ACTION — สกิล/ไอเทมที่มีคลิปในตาของตัวเอง) · นอกตาเดิน = จบฉากแล้วไปต่อตามลำดับเดิน
// after (ไม่บังคับ): งานที่ต้องทำ "หลังวีดีโอจบ" ก่อนกลับเข้าเฟสจั่วไพ่
//  ที่ต้องเล่นวีดีโอก่อนแล้วค่อยให้ผลเสียหาย/สถานะโผล่บนกระดาน (ไม่ใช่ลดเลือดไปตั้งแต่ก่อนวีดีโอเล่น)
// opts.endTurn: ฉากจบแล้วจบตาเดินเลย ไม่กลับเข้าตา (สกิลที่ฮุค endsTurn — ท่าไม้ตายมุยมิ)
function pausePlayingForCutscene(after, opts = {}) {
  const remain = Math.max(3, match.timeLeft);
  const inAction = match.gameState === "ACTION";
  timers.clearPhaseTimer();
  runCutsceneQueue(() => {
    if (after) after();
    // ผลหลังคลิปขอฉากต่อ (engine.skillBeat / คลิปถัดไป — โซระ: วงล้อ → พุ่ง → คลิปชน → ระเบิด) = เล่นให้จบก่อน
    runSkillFlow(resume);
  });
  function resume() {
    // ผลของฉากเปลี่ยนเส้นเวลาทั้งเกมแล้ว (คุรุมิ: Yud Bet ย้อนทั้งเกม → เริ่มเทิร์นใหม่เอง) = ไม่กลับเข้าตาเดิม
    if (match.flowAbort) { match.flowAbort = false; return; }
    if (inAction) {
      // ศัตรูหมดแล้ว (เช่นคลื่นดาบ/ระเบิดฆ่าคนสุดท้าย) = จบเกมทันที
      if (endTurnPhase.gameOver()) return;
      // คนเดินอยู่ตกรอบระหว่างคลิป (เช่นระเบิดตัวเอง) = ไปคนถัดไปเลย
      const actor = match.players[match.actorId];
      // ถูกปัดสำเร็จระหว่างตานี้ (match.parryEnds — การกระทำที่มีฉาก/จังหวะพัก เช่นยิงยาของ Ophy) = จบตาเมื่อฉากจบ (ผู้ใช้ 2026-12-09)
      if (!actor || !actor.alive || opts.endTurn || match.parryEnds === actor.id) { action.finishActor(); return; }
      // ฉากจบแล้วส่งต่อเป็นตาพิเศษกลางตานี้ (match.flowHandoff { id, kind } — ดิโอ: Za warudo ทำงานทันที)
      if (match.flowHandoff) {
        const h = match.flowHandoff;
        match.flowHandoff = null;
        lazyRequire("./timeStop").interrupt(h.id, h.kind, remain);
        return;
      }
      match.gameState = "ACTION";
      timers.startPhaseTimer(action.clockOf(actor, remain), action.actionTimeUp);
      view.broadcastState();
      return;
    }
    // นอกตาเดิน: ไม่มีเวลาที่เหลือให้กลับ — จบตาของคนที่ค้างอยู่ / ไปคนถัดไป / จัดลำดับเดินของเทิร์นนี้
    if (match.gameState === "GAMEOVER") return;
    if (match.action && match.players[match.actorId]) action.finishActor();
    else if (match.turnOrder.length) action.nextActor();
    else summary.resolveRound();
  }
}
// ฉากต่อเนื่องของสกิล — ไล่ทำจนไม่มีอะไรค้าง แล้วเรียก onDone:
//  คลิปที่คิวไว้ → ผลหลังคลิป (match.afterCutscene) · จังหวะพัก (match.skillBeats: { seconds, fn }) = เฟส ATTACKING
//  (ปิดการกด — กระดานเล่นเอฟเฟกต์) ครบเวลาแล้วเรียก fn · fn คิวคลิป/ผลหลังคลิป/จังหวะถัดไปได้อีก
//  ผลทุกก้อนทำในนามคนที่กำลังเดิน (withEffectSource) · จบเกมกลางทาง = หยุด
//  จังหวะแบบเปิด (engine.skillBeat(วิ, fn, { open: true })) = รอผู้เล่นตัดสิน: releaseBeat() จบก่อนหมดเวลาได้ (ดิโอ: Last Stand)
let openBeat = null;
function releaseBeat() {
  const next = openBeat;
  if (!next) return false;
  openBeat = null;
  timers.clearPhaseTimer();
  next();
  return true;
}
function runSkillFlow(onDone) {
  match.flowWanted = false;
  const runFns = (fns) => {
    const actor = match.players[match.actorId];
    for (const fn of fns) actor ? combat.withEffectSource(actor, fn) : fn();
  };
  if (match.gameState === "GAMEOVER") return;
  if (match.cutsceneQueue.length) {
    const after = match.afterCutscene.splice(0);
    runCutsceneQueue(() => { runFns(after); runSkillFlow(onDone); });
    return;
  }
  if (match.afterCutscene.length) { runFns(match.afterCutscene.splice(0)); runSkillFlow(onDone); return; }
  if (match.skillBeats.length) {
    const beat = match.skillBeats.shift();
    match.gameState = "ATTACKING";
    const next = () => { runFns([beat.fn]); runSkillFlow(onDone); };
    openBeat = beat.open ? next : null;
    timers.startPhaseTimer(beat.seconds, () => { openBeat = null; next(); });
    view.broadcastState();
    return;
  }
  onDone();
}
function runCutsceneQueue(onDone) {
  if (match.cutsceneQueue.length === 0) { match.cutsceneInfo = null; onDone(); return; }
  const c = match.cutsceneQueue.shift();
  // เจ้าหญิง Echo สวมร่างอยู่ = คลิปของร่างนั้นชื่อ "Recollection Time" + ป้ายโปรไฟล์ Echo (recall — client RecallBadge)
  const recall = recallOf(match.players[c.info.playerId]);
  match.cutsceneInfo = { ...c.info, ...(recall ? recallInfo(recall) : {}), id: ++match.cutsceneSeq }; // id ใหม่ทุกครั้ง -> client remount วีดีโอ
  match.gameState = "CUTSCENE";
  timers.startPhaseTimer(c.seconds, () => runCutsceneQueue(onDone));
  view.broadcastState();
}
