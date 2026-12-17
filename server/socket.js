// Socket.io: เชื่อมต่อ/หลุด/กลับเข้า + รับคำสั่งผู้เล่น
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  scheduleDisconnectedRemoval, newPlayerRecord, kickPlayer, isHostSocket, applyPick, dropPlayerNow: removeDisconnectedPlayer,
});

const lazyRequire = require("./lazyRequire")(require);
const crypto = require("crypto");
const { CHAR_BY_ID, publicRoster } = require("../characters");
const CHAR_HOOKS = require("../characters/index");
const { io } = require("./app");
const { MAX_ARMOR, MAX_HP, MAX_PLAYERS, RECONNECT_GRACE_MS } = require("./constants");
const match = require("./match");
const action = require("./phases/action");
const combat = require("./combat");
const charSelect = require("./charSelect");
const lobby = require("./lobby");
const shop = require("./shop");
const skills = require("./skills");
const view = require("./view");
const Duo = require("./duo");
const StateSync = require("./stateSync");
const Summon = require("./summon");
const Ride = require("./ride");
const endTurnPhase = require("./phases/endTurn");
const TimeStop = require("./timeStop");
const { engine } = require("./engine");
const CharStats = require("./charStats");

// playerId is independent from socket.id so a reconnect can reclaim the same player.
const sessions = new Map();          // sessionToken -> playerId
const socketPlayerIds = new Map();   // socket.id -> playerId
const disconnectTimers = new Map();  // playerId -> timeout
const reservationTimers = new Map(); // socket.id -> timeout

// ============================================================
//  Socket.io
// ============================================================
function consumeEventQuota(socket, event, limit, windowMs = 1000) {
  const now = Date.now();
  const rates = socket.data.eventRates || (socket.data.eventRates = new Map());
  let bucket = rates.get(event);
  if (!bucket || now - bucket.startedAt >= windowMs) {
    bucket = { startedAt: now, count: 0 };
    rates.set(event, bucket);
  }
  bucket.count++;
  if (bucket.count <= limit) return true;
  if (bucket.count === limit + 1) socket.emit('rateLimited', { event });
  return false;
}

function playerIdFor(socket) {
  const id = socketPlayerIds.get(socket.id);
  const p = id && match.players[id];
  return p && p.socketId === socket.id ? id : null;
}

function bindPlayerSocket(socket, playerId) {
  const p = match.players[playerId];
  if (!p) return false;
  const timer = disconnectTimers.get(playerId);
  if (timer) clearTimeout(timer);
  disconnectTimers.delete(playerId);
  p.connected = true;
  p.socketId = socket.id;
  socketPlayerIds.set(socket.id, playerId);
  socket.join(playerId);
  return true;
}

function forgetPlayerSession(p) {
  if (p && p.sessionToken) sessions.delete(p.sessionToken);
}

function scheduleDisconnectedRemoval(playerId) {
  const oldTimer = disconnectTimers.get(playerId);
  if (oldTimer) clearTimeout(oldTimer);
  disconnectTimers.set(playerId, setTimeout(() => removeDisconnectedPlayer(playerId), RECONNECT_GRACE_MS));
}

// ไม่เหลือผู้เล่นจริงในห้อง — ยูนิตของสนาม (วาฬทาลัสซา / มอนสเตอร์ Eos) ไม่นับ: นับแล้วห้องค้างที่แมตช์เก่า เข้าใหม่ไม่ได้
function roomEmpty() { return !Object.values(match.players).some((u) => !u.summon); }
function resetRoom() {
  Summon.removeAll();
  lobby.backToLobby(); // ผู้ชมกลับหน้าเลือกที่นั่งด้วย
  view.broadcastPositions();
}
function removeDisconnectedPlayer(playerId) {
  const p = match.players[playerId];
  if (!p || p.connected) return;
  const wasPregame = lobby.pregameStateActive();
  forgetPlayerSession(p);
  if (!wasPregame) Summon.ownerLeft(p); // ร่างแยก/ตัวเหมือนของคนนี้หาย · มิติที่เปิดไว้ปิด (server/summon.js)
  if (!wasPregame) lazyRequire("./deck").dropHand(p); // การ์ดในมือลงกองทิ้ง ไม่หายจากเกม (บัค 2026-12-08)
  delete match.players[playerId];
  clearTimeout(disconnectTimers.get(playerId)); // ตัดออกก่อนครบเวลา (เล่นอีกรอบ) = ตัวจับเวลาเดิมไม่ค้าง
  disconnectTimers.delete(playerId);

  if (roomEmpty()) { resetRoom(); return; }
  if (wasPregame) {
    lobby.resetPregameFlowToLobby();
    view.broadcastState();
    view.broadcastPositions();
    return;
  }
  if (match.gameState === 'ACTION' && (match.actorId === playerId || (match.duo && match.duo.ownerId === playerId))) action.removeFromOrder(playerId); // + ตาของร่างแยก
  else view.broadcastState();
  view.broadcastPositions();
}

// ---------- ไล่ผู้เล่นออก (คนเปิดห้องเท่านั้น — ผู้ใช้สั่ง 2026-11-09: คนออกกลางทางแต่ตัวยังค้าง เกมเดินต่อลำบาก) ----------
//  คนเปิดห้อง = socket จากเครื่องนี้เอง (หน้าเกมของ host โหลดจาก http://127.0.0.1:PORT — desktop/main.js hostedBase)
//  ก่อนเริ่มแมตช์: ลบที่นั่ง + ย้อนกลับห้องรอ (แบบคนออกเอง) · ระหว่างแมตช์: ตัวละคร + คู่ (ระบบคู่) + ยูนิตที่เรียกไว้หายจากกระดาน
//   (ผลเหมือนตาย — ฮุค onDeath ผ่าน Summon.ownerLeft · คนขี่/ถูกขี่ลงหลัง) · ถึงตาของคนนี้อยู่ = ข้ามไปคนถัดไป · เหลือฝ่ายเดียว = จบเกม
//  ไม่นับในสถิติตัวละคร (ลบก่อน gameOver) · หน้าของคนถูกไล่ได้ "kicked" แล้วหลุด (ลบ session — กลับเข้าห้องเดิมไม่ได้จนกว่าจะเข้าใหม่)
function isHostSocket(socket) {
  const a = String((socket && socket.handshake && socket.handshake.address) || "");
  return a === "127.0.0.1" || a === "::1" || a === "::ffff:127.0.0.1";
}
function kickPlayer(targetId, byId = null) {
  const p = match.players[targetId];
  if (!p || p.summon || p.duoOf || targetId === byId) return false;
  const wasPregame = lobby.pregameStateActive();
  if (p.socketId) {
    io.to(targetId).emit("kicked");
    const s = io.sockets.sockets.get(p.socketId);
    socketPlayerIds.delete(p.socketId);
    if (s) setTimeout(() => s.disconnect(true), 50); // ให้ "kicked" ถึงก่อนตัดสาย
  }
  p.connected = false;
  p.socketId = null;
  const timer = disconnectTimers.get(targetId);
  if (timer) clearTimeout(timer);
  disconnectTimers.delete(targetId);
  forgetPlayerSession(p);
  if (!wasPregame) {
    match.lastLog.push(`🚪 ${p.name} ถูกเชิญออกจากเกม`);
    match.kickedSides = (match.kickedSides || 0) + 1;
    const units = Duo.unitsOf(p);
    for (const u of units) Ride.onDeath(u);
    Summon.ownerLeft(p);
    lazyRequire("./deck").dropHand(p); // ถูกเชิญออก: การ์ดในมือลงกองทิ้ง (บัค 2026-12-08)
    for (const u of units) if (u.id !== targetId) delete match.players[u.id];
    if (match.duo && match.duo.ownerId === targetId) match.duo = null;
  }
  delete match.players[targetId];
  if (roomEmpty()) {
    resetRoom();
  } else if (wasPregame) {
    lobby.resetPregameFlowToLobby();
  } else if (match.gameState === 'ACTION' && (match.actorId === targetId || !match.players[match.actorId] || !match.players[match.actorId].alive)) { // + ตาของตัวที่เขาอัญเชิญ (ตายตามไปแล้ว)
    match.duo = null;
    action.nextActor();
  } else if (match.gameState === 'ACTION' || match.gameState === 'ORDER') {
    endTurnPhase.gameOver();
  }
  view.broadcastState();
  view.broadcastPositions();
  return true;
}

// ห่อ handler ของ socket event ด้วย try/catch — payload ผิดรูปแบบ/บั๊กในโค้ดตัวละครจุดเดียว
//  ไม่ควรทำให้ process ทั้งตัว crash (ตัดผู้เล่นทุกคนออกจากเกมพร้อมกัน) แค่ event นั้นไม่ทำงานพอ
function safeOn(socket, event, handler) {
  socket.on(event, (...args) => {
    try {
      handler(...args);
    } catch (err) {
      lazyRequire("./recover").afterError(err, `socket:${event}`); // คำสั่งพังหลังนาฬิกาถูกล้าง = พาแมตช์ไปต่อ
    }
  });
}

function onPlayerEvent(socket, event, handler, limit = 20, windowMs = 1000) {
  safeOn(socket, event, (payload) => {
    if (!consumeEventQuota(socket, event, limit, windowMs)) return;
    const playerId = playerIdFor(socket);
    if (!playerId) return;
    handler(playerId, payload);
  });
}
// คำสั่งตาเดินของ "ตัวบนกระดาน" — ระบบคู่ (server/duo.js): ส่งไปที่ตัวที่ผู้เล่นคุมอยู่ตอนนี้
//  หยุดเวลา (server/timeStop.js): ทุกคำสั่งจดจุดย้อนไว้ — ถูกตัด = ย้อนทั้งก้อน แล้วผู้สั่งจบตา
function onUnitEvent(socket, event, handler, limit = 20, windowMs = 1000) {
  onPlayerEvent(socket, event, (playerId, payload) => {
    const id = Duo.controlledId(playerId);
    return TimeStop.guard(() => handler(id, payload));
  }, limit, windowMs);
}


// ระเบียนผู้เล่นใหม่ (ค่าเริ่มต้นของทุกฟิลด์) — ใช้ตอน join (ch = null: ยังไม่เลือกตัว) และตอนยืนยันตัว (applyPick)
function newPlayerRecord({ playerId, sessionToken, socketId, name, color, pos, ch = null, mode = null }) {
  return {
    id: playerId,
    sessionToken,
    socketId,
    connected: true,
    ready: false, // ห้องรอ: ต้องกดพร้อมก่อนเกมถึงจะเริ่มได้ (ครบทุกคน = เริ่มอัตโนมัติ)
    teamId: null, modeVote: null,
    name: (name || "ผู้เล่น").toString().slice(0, 20), // ชื่อผู้เล่นยาวสุด 20 ตัวอักษร (ผู้ใช้สั่ง 2026-10-28 — เดิม 12 · client Setup.jsx NAME_MAX)
    customColor: lobby.normalizeColor(color),
    position: pos, characterId: ch ? ch.id : null, avatar: ch ? ch.avatar : null, img: ch ? ch.img : null,
    charMode: mode, // โหมดที่เลือกในหน้าเลือกตัว (characters.js modes — นักบินปริศนา: "sleeper" / "savior") · ไม่มีโหมด = null
    cards: [], locked: false, busted: false, result: null,
    hp: MAX_HP, armor: MAX_ARMOR, skillPoints: 0, alive: true, shield: 0,
    statuses: {}, statusAmt: {},
    seen: {}, transformAt: 0, cutsceneShown: {},
    skillUsedRound: false,
    gold: 0, inventory: [],
    tempHp: 0, tempHpTurns: 0,
    sleepFresh: false,
    muimiEmergencyUses: CHAR_HOOKS.muimi.EMERGENCY_USES, muimiEmergencyUsedRound: 0,
    muimiUltLock: 0,
    pos: null, // ตำแหน่งบนกระดาน { x, y } (แจกตอนเริ่มแมตช์ — phases/action.js placeOnBoard)
    dmgHp: 0, dmgArmor: 0, gainedSkill: 0,
    wasAttacked: false,
  };
}

// ใส่ตัวละครที่เลือก (server/charSelect.js) — สร้างระเบียนใหม่ทั้งก้อน: ฟิลด์ของตัวละครแมตช์ก่อนไม่ตกค้าง
//  คงไว้เฉพาะของผู้เล่น (ที่นั่ง/ทีม/การเชื่อมต่อ/ปุ่มรับการ์ดอัตโนมัติ)
function applyPick(p, pick) {
  let ch = CHAR_BY_ID[pick.id];
  const m = Array.isArray(ch.modes) ? ch.modes.find((x) => x.key === pick.mode) || ch.modes[0] : null;
  // โหมดที่เป็นตัวละครอีกตัว (modes[].char — ดิเอโก้: อสูรกายดึกดำบรรพ์ = diego_dino) → เล่นเป็นตัวนั้นตรงๆ
  const other = m && m.char ? CHAR_BY_ID[m.char] : null;
  if (other) ch = other;
  const keep = { teamId: p.teamId, ready: p.ready, connected: p.connected, autoTakeCard: p.autoTakeCard, lastPick: { ...pick } };
  const fresh = newPlayerRecord({ playerId: p.id, sessionToken: p.sessionToken, socketId: p.socketId, name: p.name, color: p.customColor, pos: p.position, ch, mode: m && !other ? m.key : null });
  for (const k of Object.keys(p)) delete p[k];
  Object.assign(p, fresh, keep);
  // หลุดอยู่ตอนแมตช์เริ่ม = เก็บที่ไว้ให้กลับมา (เหมือนหลุดระหว่างแมตช์)
  if (!p.connected) { clearTimeout(disconnectTimers.get(p.id)); disconnectTimers.delete(p.id); }
}

io.on('connection', (socket) => {
  socket.emit("roster", publicRoster());
  socket.emit("matchLive", !lobby.pregameStateActive());
  socket.emit("positions", lobby.positionsFor(socket.id));
  // ส่งสถานะเฉพาะส่วนที่เปลี่ยน (server/stateSync.js): เครื่องบอกว่ารองรับ / ขอเต็มก้อนใหม่เมื่อเลขไม่ต่อเนื่อง
  safeOn(socket, 'stateDelta', () => StateSync.enable(socket));
  safeOn(socket, 'stateResync', () => {
    if (!consumeEventQuota(socket, 'stateResync', 5, 5_000)) return;
    StateSync.resync(socket);
    const id = playerIdFor(socket);
    if (id) StateSync.send(socket, view.buildStateFor(id));
  });
  // สถิติตัวละครของเครื่อง host (server/charStats.js) — หน้าเลือกตัวขอเองตอนเปิดแถบสถิติ · จบแมตช์ = phases/endTurn.js ส่งให้ทุกคนอีกรอบ
  safeOn(socket, 'charStats', () => {
    if (!consumeEventQuota(socket, 'charStats', 5, 5_000)) return;
    socket.emit("charStats", CharStats.snapshot());
  });

  // คนเปิดห้องไล่ผู้เล่นออก (เมนูมุมขวาบน — GameMenu.jsx)
  safeOn(socket, 'kickPlayer', ({ playerId } = {}) => {
    if (!consumeEventQuota(socket, 'kickPlayer', 4, 5_000) || !isHostSocket(socket)) return;
    if (typeof playerId !== 'string' || playerId.length > 64) return;
    kickPlayer(playerId, playerIdFor(socket));
  });

  // ผู้ชม: เข้าดูแมตช์ที่กำลังเล่นอยู่ (คนที่ยังไม่ได้เป็นผู้เล่น) · ห้องรอ/ก่อนเริ่ม = ไม่มีอะไรให้ดู → spectateEnd
  safeOn(socket, 'spectate', () => {
    if (!consumeEventQuota(socket, 'spectate', 3, 10_000) || playerIdFor(socket)) return;
    if (lobby.pregameStateActive()) { socket.emit('spectateEnd'); return; }
    socket.join('spectators');
    socket.data.wasSpectator = true;
    socket.emit('spectating');
    view.broadcastState(); // ผู้ชมใหม่ได้ state + ทุกคนเห็นจำนวนผู้ชมเปลี่ยน
  });
  safeOn(socket, 'stopSpectate', () => {
    if (!socket.rooms.has('spectators')) return;
    socket.leave('spectators');
    view.broadcastState();
  });

  safeOn(socket, 'reconnectSession', ({ sessionToken } = {}) => {
    if (!consumeEventQuota(socket, 'reconnectSession', 3, 10_000)) return;
    if (typeof sessionToken !== 'string' || sessionToken.length > 128) return;
    const playerId = sessions.get(sessionToken);
    const p = playerId && match.players[playerId];
    if (!p || p.sessionToken !== sessionToken) { socket.emit('sessionExpired'); return; }
    if (p.connected && p.socketId !== socket.id && io.sockets.sockets.has(p.socketId)) {
      socket.emit('sessionInUse');
      return;
    }
    if (!bindPlayerSocket(socket, playerId)) { socket.emit('sessionExpired'); return; }
    socket.emit('reconnected', { sessionToken });
    view.broadcastState();
    view.broadcastPositions();
  });

  safeOn(socket, "reserve", ({ position } = {}) => {
    if (!consumeEventQuota(socket, 'reserve', 8, 10_000) || playerIdFor(socket)) return;
    const pos = Number(position);
    if (!pos) { lobby.releaseReservation(socket.id); view.broadcastPositions(); return; }
    if (pos < 1 || pos > MAX_PLAYERS || lobby.positionUsedByOther(pos, socket.id)) return;
    lobby.reservePosition(socket.id, pos);
    view.broadcastPositions();
  });

  // เข้าห้องด้วยชื่อ/ที่นั่ง/สี — ตัวละครเลือกทีหลังในหน้าเลือกตัว (server/charSelect.js)
  safeOn(socket, "join", ({ name, position, color } = {}) => {
    if (!consumeEventQuota(socket, 'join', 3, 10_000) || playerIdFor(socket)) return;
    if (Object.keys(match.players).length >= MAX_PLAYERS) { socket.emit("full"); return; }
    if (match.gameState !== "LOBBY") { socket.emit("inProgress"); return; }
    const pos = Number(position);
    if (!pos || pos < 1 || pos > MAX_PLAYERS || lobby.positionUsedByOther(pos, socket.id)) { socket.emit("positionTaken"); return; }
    lobby.releaseReservation(socket.id);
    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(32).toString('base64url');
    match.players[playerId] = newPlayerRecord({ playerId, sessionToken, socketId: socket.id, name, color, pos });
    sessions.set(sessionToken, playerId);
    bindPlayerSocket(socket, playerId);
    socket.emit('joined', { sessionToken });
    view.broadcastState();
    view.broadcastPositions();
  });

  // ปุ่มเล่นคนเดียว (ทดสอบ): คนเดียวในห้อง -> เข้าหน้าเลือกโหมดเหมือนเกมปกติ (หลายคนเริ่มได้ทางกดพร้อมครบเท่านั้น)
  onPlayerEvent(socket, 'startGame', (id) => lobby.startSoloTest(id), 2);
  onPlayerEvent(socket, 'selectGameMode', (id, { mode, world, diff, whale } = {}) => {
    if (match.gameState !== 'TEAM_MODE') return;
    lobby.voteGameMode(id, mode, world, diff, whale); // whale = Nautilus เปิด/ปิดทาลัสซา (§8.9)
  }, 4);
  // หน้าเลือกโหมด -> ย้อนกลับห้องรอ (ทุกคนยกเลิกพร้อม)
  onPlayerEvent(socket, 'modeBackToLobby', () => lobby.modeSelectBackToLobby(), 4);
  // หน้าเลือกตัว (server/charSelect.js): เลือกค้างไว้ / ยืนยัน-ยกเลิก / ย้อนกลับไปเลือกโหมด
  onPlayerEvent(socket, 'pickCharacter', (id, { characterId, mode } = {}) => charSelect.pick(id, characterId, mode), 30); // ลูกศรค้าง = เปลี่ยนตัวรัวๆ
  onPlayerEvent(socket, 'lockCharacter', (id, payload) => charSelect.lock(id, payload || {}), 6);
  onPlayerEvent(socket, 'charBackToMode', () => charSelect.back(), 4);
  // ห้องรอ: กดพร้อม/ยกเลิกพร้อม — ครบทุกคน (อย่างน้อย 2 คน) เริ่มเกมอัตโนมัติ
  onPlayerEvent(socket, 'toggleReady', (playerId) => {
    if (match.gameState !== 'LOBBY') return;
    const p = match.players[playerId];
    if (!p) return;
    p.ready = !p.ready;
    view.broadcastState();
    lobby.checkLobbyReady();
  });
  // ห้องรอ / เลือกโหมด / จัดทีม: ปักอีโมตบนลูกโลก — ส่งต่อให้ทุกคนในห้อง (1 ครั้งต่อ 600 ms)
  onPlayerEvent(socket, 'lobbyEmote', (id, payload) => lobby.relayLobbyEmote(id, payload), 1, 600);
  // อีโมตระหว่างแมตช์ (ผู้ใช้สั่ง 2026-11-09): เด้งเหนือตัวที่ผู้เล่นคุมอยู่ — ทุกคน (และผู้ชม) ได้รับ · client วาดเฉพาะเมื่อมองเห็นตัวนั้น
  onPlayerEvent(socket, 'gameEmote', (id, { emoji } = {}) => {
    if (lobby.pregameStateActive() || !lobby.LOBBY_EMOTES.includes(emoji)) return;
    const unitId = Duo.controlledId(id);
    const u = match.players[unitId];
    if (!u || !u.alive) return;
    io.emit('gameEmote', { id: unitId, emoji });
  }, 1, 1200);
  // ปักหมุดบนกระดาน (โหมดทีม): เพื่อนร่วมทีมเท่านั้นที่เห็น (รวมตัวเอง) · Alt + คลิกช่อง
  onPlayerEvent(socket, 'teamPing', (id, { x, y } = {}) => {
    if (lobby.pregameStateActive() || !lobby.teamModeActive()) return;
    const p = match.players[id];
    if (!p || !p.teamId || !Number.isInteger(x) || !Number.isInteger(y) || x < -64 || y < -64 || x > 256 || y > 256) return;
    const payload = { x, y, by: id, color: lobby.colorOf(p) };
    for (const o of Object.values(match.players)) if (!o.summon && !o.duoOf && o.teamId === p.teamId) io.to(o.id).emit('teamPing', payload);
  }, 2, 1500);

  // ไอเทมช่วงจั่วไพ่ (ยาโชคลาภ / ยาเปลี่ยนสีการ์ด) — ผู้ถือไพ่ = เจ้าของ (ระบบคู่)
  onPlayerEvent(socket, 'useDrawItem', (id, { uid, cardIndex, color } = {}) => shop.useDrawItem(id, uid, { cardIndex, color }), 8);
  onUnitEvent(socket, 'useSkill', (id, { tier, targets, dir, form, tile, tiles, orient, cardIndex } = {}) => {
    const okTile = (t) => !!t && Number.isInteger(t.x) && Number.isInteger(t.y);
    // เลือกหลายช่อง (area tile place "list" + count — ลอว์: Shambles / Shamble เลือก 2 อย่าง) · ช่องแรกใช้เป็น tile ของด่านระยะ
    const list = Array.isArray(tiles) ? tiles.slice(0, 4).filter(okTile).map((t) => ({ x: t.x, y: t.y })) : undefined;
    const one = okTile(tile) ? { x: tile.x, y: tile.y } : list && list[0] ? { ...list[0] } : undefined;
    return skills.useSkill(id, tier, targets, {
      dir, form: typeof form === 'string' ? form : undefined,
      tile: one, // สกิลเลือกช่อง (Ice Spike)
      tiles: list,
      orient: orient === 'h' || orient === 'v' ? orient : undefined, // แนวของพื้นที่ rect (เซลิน: กำแพงน้ำแข็ง 3×1 / 1×3)
      cardIndex: Number.isInteger(cardIndex) ? cardIndex : undefined, // ระบบการ์ดใหม่: ใบที่ทิ้งเมื่อสกิลทำความเสียหาย (server/deck.js skillNeedsCard)
    });
  }, 12);
  onUnitEvent(socket, 'viewShop', (id, { shopId } = {}) => shop.viewShop(id, shopId), 8); // เปิดดูร้าน = ล็อกการเดิน
  onUnitEvent(socket, 'buyShopItem', (id, { shopId, itemId, replaceUid } = {}) => shop.buyShopItem(id, shopId, itemId, { replaceUid }), 8);
  onUnitEvent(socket, 'useInventoryItem', (id, { uid, targetId, amount, status, tile, element } = {}) => combat.withEffectSource(match.players[id], () => shop.useInventoryItem(id, uid, { targetId, amount, status, tile, element })), 8);
  onUnitEvent(socket, 'blowWhistle', (id) => combat.withEffectSource(match.players[id], () => lazyRequire('./whistle').blow(id)), 8); // นกหวีดอัญเชิญมนต์อสูรเทพ (ช่องพิเศษที่ 6)
  onUnitEvent(socket, 'dropItem', (id, { uid } = {}) => shop.dropItem(id, uid), 8); // ทิ้งของ (ตาตัวเอง · ไม่นับเป็นการใช้)
  // ให้/แลกของกับเพื่อนร่วมทีมที่ยืนติดกัน (โหมดร่วมมือ · ตาตัวเอง · ทันที)
  onUnitEvent(socket, 'giveItem', (id, { uid, toId } = {}) => shop.giveItem(id, uid, toId), 8);
  onUnitEvent(socket, 'swapItem', (id, { uid, toId, theirUid } = {}) => shop.swapItem(id, uid, toId, theirUid), 8);
  // กระดาน (GRID_PLAN.md): ตาเดินของตัวเอง — เดิน / ย้อน / โจมตี (ในระยะ) / รอ (จบตา)
  onUnitEvent(socket, 'move', (id, { x, y, step, cardIndex } = {}) => action.moveTo(id, x, y, { step: step === true, cardIndex: Number.isInteger(cardIndex) ? cardIndex : undefined }), 12); // cardIndex = ใบที่เลือกทิ้งถ้าเดินแล้วไถลชน (Ice Spike)
  onUnitEvent(socket, 'undoMove', (id) => action.undoMove(id), 8);
  onUnitEvent(socket, 'attack', (id, { targetId, cardIndex } = {}) => action.attackTarget(id, targetId, Number.isInteger(cardIndex) ? cardIndex : undefined), 6);
  // ระบบการ์ดใหม่ (server/deck.js): ชุดสีเดียวกัน 3 ใบ (ตาตัวเอง) · ปุ่มสลับรับการ์ดตอนจบตา (ได้ทุกเมื่อ)
  onUnitEvent(socket, 'useCardSet', (id, { color, indices } = {}) => action.useCardSet(id, color, Array.isArray(indices) ? indices.slice(0, 3).map(Number) : undefined), 6);
  onPlayerEvent(socket, 'setTakeCard', (id, { on } = {}) => action.setTakeCard(id, on === true), 8);
  onPlayerEvent(socket, 'setAutoTakeCard', (id, { on } = {}) => action.setAutoTakeCard(id, on === true), 8); // ปุ่มรับการ์ดอัตโนมัติ
  onPlayerEvent(socket, 'answerTakeCard', (id, { take } = {}) => action.answerTakeCard(id, take === true), 6); // หน้าต่างถามรับการ์ดตอนจบตา
  onPlayerEvent(socket, 'answerParry', (id, { targetId, cardIndex } = {}) => lazyRequire("./parry").answer(id, typeof targetId === "string" ? targetId : null, Number.isInteger(cardIndex) ? cardIndex : null), 6); // หน้าต่างปัดป้องด้วยการ์ด (server/parry.js)
  onUnitEvent(socket, 'endAction', (id) => action.waitAction(id), 4);
  // ขี่ผู้เล่นอื่น (server/ride.js — ยูนะ): ขอขี่คนที่อยู่ติดกัน · เจ้าของตัวที่ถูกขอกดตอบ
  onUnitEvent(socket, 'rideAsk', (id, { targetId } = {}) => Ride.ask(id, targetId), 6);
  onPlayerEvent(socket, 'rideAnswer', (id, { ok } = {}) => Ride.answer(id, ok === true), 6);
  onUnitEvent(socket, 'rideDrop', (id) => Ride.drop(id), 6); // ตัวที่ถูกขี่สั่งให้ลง (ตาของตัวเอง)
  // ปุ่มพิเศษบน HUD ของตัวละคร (ไม่ใช่ช่องสกิล — state.players[].actions จากฮุค hudActions) → ฮุค charAction(engine, p, key, { tile })
  //  ไจโร: ขึ้น/ลงม้า · ปุ่มที่มี tiles = client ให้เลือกช่องแล้วส่ง tile · ฮุคเช็คตาเดินเอง (engine.canAct) และบรอดแคสต์เอง
  onUnitEvent(socket, 'charAction', (id, { key, tile, cardIndex } = {}) => {
    const p = match.players[id];
    if (key === 'shipCannon') { // ด่าน Origin IV: ปืนใหญ่บนเรือ (server/originShip.js · ทุกตัวละคร)
      const st = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
      if (p) lazyRequire('./timeStop').guard(() => combat.withEffectSource(p, () => lazyRequire('./originShip').fire(id, st)));
      return;
    }
    if (typeof key === 'string' && key.startsWith('fd:')) { // Fodlan: ปุ่มกิมมิกของด่าน (server/fodlan/stageN.js charAction)
      const ft = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
      lazyRequire('./fodlan').charAction(id, key, ft);
      return;
    }
    // เจ้าหญิง Echo: ไดอารี่คืนร่าง (ส่งตรงถึงโมดูล echo ไม่ว่าจะสวมร่างใครอยู่ — characters/echo.js)
    if (p && typeof key === 'string' && key.startsWith('echo:')) {
      if (combat.withEffectSource(p, () => CHAR_HOOKS.echo.queenAction(engine, p, key))) view.broadcastState();
      return;
    }
    const hook = p && CHAR_HOOKS[p.characterId];
    if (!hook || !hook.charAction || typeof key !== 'string') return;
    const t = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
    combat.withEffectSource(p, () => combat.runHook(hook, 'charAction', engine, p, key, { tile: t, cardIndex: Number.isInteger(cardIndex) ? cardIndex : undefined })); // cardIndex = ใบที่เลือกทิ้ง (Ophy: ยิงยา)
  }, 8);
  // Last Stand ของดิโอ: จั่ว/พอ ของสองฝ่ายที่ดวลกัน (characters/dio_brando.js)
  onUnitEvent(socket, 'dioDuel', (id, { action: act } = {}) => {
    if (act === 'draw' || act === 'stand') CHAR_HOOKS.dio_brando.duelAction(engine, id, act);
  }, 12);
  // ศาลของนารุโฮโดะ (server/court.js · สัญญา .claude/plans/naruhodo-contract.md) — ทุกคำสั่งเช็คบทบาท/ขั้นเอง
  const Court = lazyRequire('./court');
  const courtCmd = (fn) => (id, payload) => { if (fn(id, payload && typeof payload === 'object' ? payload : {})) return true; return false; };
  onPlayerEvent(socket, 'courtTestimony', courtCmd((id, { picks }) => Court.testimony(id, picks)), 6);
  onPlayerEvent(socket, 'courtAct', courtCmd((id, { type, idx, evId, evKey }) => Court.act(id, { type, idx, evId, evKey })), 12);
  onPlayerEvent(socket, 'courtObject', courtCmd((id) => Court.object(id)), 6);
  onPlayerEvent(socket, 'courtGallery', courtCmd((id, { e, evKey }) => Court.gallery(id, { e, evKey })), 6); // ทำตามฝ่ายที่เลือกไว้
  onPlayerEvent(socket, 'courtSide', courtCmd((id, { side }) => Court.side(id, side)), 4); // ประชาชนเลือกฝ่าย (เปิดศาล · เปลี่ยนได้ 1 ครั้ง)
  onPlayerEvent(socket, 'courtSkip', courtCmd(() => Court.skip()), 10);
  // รอเดี๋ยว!!! (ปุ่มติดตัว — แทรกตาศัตรู) · ตาแทรก (เดิน 2 / เก็บหลักฐาน / คัดค้าน) · ผู้ถูกแทรกสวนด้วยข้อแก้ตัว
  onPlayerEvent(socket, 'naruPin', courtCmd((id, { evId }) => Court.pinEvidence(Duo.controlledId(id), evId)), 8); // นารุโฮโดะ: ปักหมุดหลักฐาน 📌
  onPlayerEvent(socket, 'naruDiscard', courtCmd((id, { evId }) => Court.discardEvidence(Duo.controlledId(id), evId)), 6); // นารุโฮโดะ: ทิ้งหลักฐานเอง
  onPlayerEvent(socket, 'holdIt', courtCmd((id) => { const p = match.players[id]; return combat.withEffectSource(p, () => Court.holdIt(id)); }), 4);
  onPlayerEvent(socket, 'holdItAct', courtCmd((id, { kind, tile, evId }) => combat.withEffectSource(match.players[id], () => Court.holdItAct(id, { kind, tile, evId }))), 6);
  onPlayerEvent(socket, 'holdItAlibi', courtCmd((id) => Court.holdItAlibi(Duo.controlledId(id))), 4);
  onPlayerEvent(socket, 'armMash', (id) => CHAR_HOOKS.armstrong.mash(engine, id, Duo.controlledId(id)), 40, 1000); // อาร์มสตรอง: กดรัว (Space/คลิก)
  onPlayerEvent(socket, 'backToLobby', () => { if (match.gameState === 'GAMEOVER') lobby.backToLobby(); }, 2);
  onPlayerEvent(socket, 'rematch', (id) => lobby.rematchVote(id), 4); // หน้าจบเกม: เล่นอีกรอบ (ครบทุกคน = เริ่มใหม่โหมดเดิม)

  safeOn(socket, "leave", () => {
    if (!consumeEventQuota(socket, 'leave', 2, 10_000)) return;
    if (!lobby.pregameStateActive()) return;
    const playerId = playerIdFor(socket);
    const p = playerId && match.players[playerId];
    if (!p) return;
    lobby.reservePosition(socket.id, p.position);
    forgetPlayerSession(p);
    delete match.players[playerId];
    socketPlayerIds.delete(socket.id);
    // มีคนออกก่อนเริ่มเกม -> ย้อนกลับห้องรอและรีเซ็ตความพร้อม/ทีมของคนที่เหลือ
    lobby.resetPregameFlowToLobby();
    view.broadcastState();
    view.broadcastPositions();
  });

  safeOn(socket, 'disconnect', () => {
    if (socket.data.wasSpectator) view.broadcastState();
    const playerId = socketPlayerIds.get(socket.id);
    socketPlayerIds.delete(socket.id);
    lobby.releaseReservation(socket.id);
    const p = playerId && match.players[playerId];
    if (p && p.socketId === socket.id) {
      p.connected = false;
      p.socketId = null;
      // หน้าเลือกตัว: หลุดชั่วคราวไม่พาทั้งห้องย้อนกลับ (กลับมาทันก็เลือกต่อ · ครบเวลารอ = ถูกตัดออก → ห้องรอ)
      if (lobby.pregameStateActive() && match.gameState !== 'CHAR_SELECT') lobby.resetPregameFlowToLobby();
      // During a match the player is parked indefinitely and may reclaim this
      // exact character/session whenever they return. Lobby slots still expire.
      if (lobby.pregameStateActive()) scheduleDisconnectedRemoval(playerId);
      view.broadcastState();
    }
    view.broadcastPositions();
  });
});

Object.assign(module.exports, { reservationTimers, removeDisconnectedPlayer });
