// เลือกตัวละคร (gameState CHAR_SELECT) — หลังเลือกโหมด/สุ่มทีม ก่อนเริ่มแมตช์ (ผู้ใช้สั่ง 2026-12-17)
//  ลำดับก่อนเกม: ตั้งชื่อ → ห้องรอ (LOBBY) → เลือกโหมด (TEAM_MODE) → เลือกตัว → startMatch
//  p.pick = { id, mode } ตัวที่เลือกค้างไว้ (id ของการ์ดในหน้าเลือกตัว) · p.pickLocked = ยืนยันแล้ว · p.lastPick = ตัวของแมตช์ก่อน (เลือกค้างไว้ให้)
//  ยืนยันครบทุกคน = เริ่มทันที · หมดเวลา = ใช้ตัวที่ค้างไว้ / ยังไม่เลือก = สุ่ม · เล่นคนเดียว = ไม่จับเวลา
//  ตัวที่เลือกได้คนเดียวต่อเกม (unique) / หมวด Boss: ใครยืนยันก่อนได้ก่อน
Object.assign(module.exports, { enter, pick, lock, back, clear, takenFor, pickView });

const { CHARACTERS, CHAR_BY_ID } = require("../characters");
const { CHAR_SELECT_SECONDS } = require("./constants");
const match = require("./match");
const lobby = require("./lobby");
const socketLayer = require("./socket");
const timers = require("./timers");
const view = require("./view");

const active = () => match.gameState === "CHAR_SELECT";
const people = () => Object.values(match.players).filter((p) => !p.summon && !p.duoOf);
const selectable = (c) => !!c && !c.locked && !c.hidden;
const isBoss = (c) => !!c && c.difficulty === "boss";

// { id, mode } ที่ใช้ได้จริง | null — โหมดที่ไม่รู้จัก = โหมดแรก (ค่าเริ่มต้น)
function normalize(id, mode) {
  const ch = typeof id === "string" && Object.hasOwn(CHAR_BY_ID, id) ? CHAR_BY_ID[id] : null;
  if (!selectable(ch)) return null;
  const modes = Array.isArray(ch.modes) && ch.modes.length ? ch.modes : null;
  return { id: ch.id, mode: modes ? (modes.find((m) => m.key === mode) || modes[0]).key : null };
}
// ตัวที่เลือกไม่ได้แล้วสำหรับ viewerId (คนอื่นยืนยันไปก่อน)
function takenFor(viewerId) {
  const locked = people().filter((p) => p.id !== viewerId && p.pickLocked && p.pick).map((p) => CHAR_BY_ID[p.pick.id]);
  const taken = new Set(locked.filter((c) => c.unique).map((c) => c.id));
  if (locked.some(isBoss)) for (const c of CHARACTERS) if (isBoss(c)) taken.add(c.id);
  return [...taken];
}
// ข้อมูลของ p ที่ viewer เห็น: ยืนยันแล้วหรือยัง = ทุกคน · เลือกตัวไหน = ตัวเองกับเพื่อนร่วมทีมเท่านั้น
function pickView(viewer, p) {
  if (!active()) return {};
  const mine = !!viewer && (viewer.id === p.id || lobby.isAlly(viewer, p));
  return { pickLocked: !!p.pickLocked, pick: mine && p.pick ? { ...p.pick } : null };
}

function clear() {
  for (const p of Object.values(match.players)) { p.pick = null; p.pickLocked = false; }
}
function enter() {
  match.gameState = "CHAR_SELECT";
  const list = people();
  for (const p of list) {
    const last = p.lastPick || { id: p.characterId, mode: p.charMode };
    p.pick = normalize(last.id, last.mode);
    p.pickLocked = false;
  }
  if (list.length > 1) timers.startPhaseTimer(CHAR_SELECT_SECONDS, finish);
  view.broadcastState();
}
// เลือกค้างไว้ (ยังไม่ยืนยัน) — id ว่าง = เลิกเลือก
function pick(playerId, id, mode) {
  const p = match.players[playerId];
  if (!active() || !p || p.pickLocked) return false;
  p.pick = normalize(id, mode);
  view.broadcastState();
  return true;
}
// on = false → ยกเลิกยืนยัน
function lock(playerId, { characterId, mode, on = true } = {}) {
  const p = match.players[playerId];
  if (!active() || !p) return false;
  if (on === false) { p.pickLocked = false; view.broadcastState(); return true; }
  const want = normalize(characterId, mode);
  if (!want || p.pickLocked) return false;
  p.pick = want;
  p.pickLocked = !takenFor(p.id).includes(want.id); // ถูกชิงไปก่อนเสี้ยววินาที = ไม่ล็อก (หน้าจอเห็น "ถูกเลือกไปแล้ว" จาก state)
  if (people().every((o) => o.pickLocked)) { finish(); return true; }
  view.broadcastState();
  return p.pickLocked;
}
// ปุ่มย้อนกลับ → เลือกโหมดใหม่ (ทุกคนพร้อมอยู่แล้ว)
function back() {
  if (!active()) return false;
  lobby.openModeSelect();
  return true;
}

function randomPick(playerId) {
  const taken = takenFor(playerId);
  const pool = CHARACTERS.filter((c) => selectable(c) && !c.unique && !isBoss(c) && !taken.includes(c.id));
  return normalize(pool[Math.floor(Math.random() * pool.length)].id, null);
}
function finish() {
  if (!active()) return;
  timers.clearPhaseTimer();
  match.timeLeft = 0;
  // หลุดกันหมดทั้งห้อง = ไม่เริ่มแมตช์ร้าง (แมตช์เก็บที่คนหลุดไว้ตลอด ห้องจะค้าง) → ห้องรอ แล้วตัดออกตามเวลารอปกติ
  if (people().every((p) => p.connected === false)) { lobby.resetPregameFlowToLobby(); view.broadcastState(); return; }
  const list = people().sort((a, b) => a.position - b.position);
  for (const p of list) {
    if (p.pickLocked) continue;
    if (!p.pick || takenFor(p.id).includes(p.pick.id)) p.pick = randomPick(p.id);
    p.pickLocked = true;
  }
  for (const p of list) socketLayer.applyPick(p, p.pick);
  lobby.startMatch();
}
