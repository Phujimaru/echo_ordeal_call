// Socket.io: เชื่อมต่อ/หลุด/กลับเข้า + รับคำสั่งผู้เล่น
// export ก่อน require: ไฟล์ใน server/ require วนกันเอง — function declaration ถูก hoist จึงพร้อมใช้ตั้งแต่บรรทัดแรก
Object.assign(module.exports, {
  scheduleDisconnectedRemoval, newPlayerRecord, kickPlayer, isHostSocket, dropPlayerNow: removeDisconnectedPlayer, combatOnly,
});

const crypto = require("crypto");
const { CHARACTERS, CHAR_BY_ID, publicRoster } = require("../characters");
const CHAR_HOOKS = require("../characters/index");
const { io } = require("./app");
const { MAX_ARMOR, MAX_HP, MAX_PLAYERS, RECONNECT_GRACE_MS } = require("./constants");
const match = require("./match");
const action = require("./phases/action");
const combat = require("./combat");
const draw = require("./phases/draw");
const lobby = require("./lobby");
const qteSystem = require("./qte");
const shop = require("./shop");
const skills = require("./skills");
const timers = require("./timers");
const view = require("./view");
const Duo = require("./duo");
const Summon = require("./summon");
const Ride = require("./ride");
const endTurnPhase = require("./phases/endTurn");
const TimeStop = require("./timeStop");
const ClockUp = require("./clockUp");
const { engine } = require("./engine");
const Colony = require("./colony");
const CharStats = require("./charStats");
const RT = require("./roadtrip"); // โหมด Road Trip (GRID_PLAN §8.8)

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

function removeDisconnectedPlayer(playerId) {
  const p = match.players[playerId];
  if (!p || p.connected) return;
  const wasPregame = lobby.pregameStateActive();
  forgetPlayerSession(p);
  if (!wasPregame) Summon.ownerLeft(p); // ร่างแยก/ตัวเหมือนของคนนี้หาย · มิติที่เปิดไว้ปิด (server/summon.js)
  delete match.players[playerId];
  disconnectTimers.delete(playerId);

  if (Object.keys(match.players).length === 0) {
    match.gameState = 'LOBBY';
    timers.clearPhaseTimer();
    match.actorId = null;
    view.broadcastPositions();
    return;
  }
  if (wasPregame) {
    lobby.resetPregameFlowToLobby();
    view.broadcastState();
    view.broadcastPositions();
    return;
  }
  if (match.gameState === 'ACTION' && (match.actorId === playerId || (match.duo && match.duo.ownerId === playerId))) action.removeFromOrder(playerId); // + ตาของร่างแยก
  else if (match.gameState === 'PLAYING') { draw.checkAllLocked(); view.broadcastState(); }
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
    for (const u of units) if (u.id !== targetId) delete match.players[u.id];
    if (match.duo && match.duo.ownerId === targetId) match.duo = null;
  }
  delete match.players[targetId];
  const others = Object.keys(match.players);
  RT.presenceChanged(); // Road Trip: โหวต/พร้อมไม่ต้องรอคนที่ออก · ทุกคนออก = ล้างสถานะโหมด
  if (!others.length) {
    match.gameState = 'LOBBY';
    timers.clearPhaseTimer();
    match.actorId = null;
  } else if (wasPregame) {
    lobby.resetPregameFlowToLobby();
  } else if (match.gameState === 'ACTION' && (match.actorId === targetId || !match.players[match.actorId])) {
    match.duo = null;
    action.nextActor();
  } else if (match.gameState === 'PLAYING') {
    if (!endTurnPhase.gameOver()) draw.checkAllLocked();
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
      console.error(`[socket:${event}] handler เกิดข้อผิดพลาด (ไม่กระทบผู้เล่นคนอื่น):`, err);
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
    ClockUp.claim(id); // ช่วง Clock Up (server/clockUp.js): สมาชิกที่ส่งคำสั่งได้ถือตา
    return TimeStop.guard(() => handler(id, payload));
  }, limit, windowMs);
}

// Road Trip (กฎผู้ใช้ 2026-11-14): ช่วงเดินทาง (ขับ/ทางแยก/เหตุการณ์/จุดพัก) ใช้สกิล/ท่าไม้ตาย/ตี/ปุ่มตัวละครไม่ได้ — ได้เฉพาะตอนต่อสู้
function combatOnly(handler) {
  return (id, payload) => (RT.blocksCombatCmd() ? false : handler(id, payload));
}
// คำสั่งของโหมด Road Trip (contract §5) — ใช้ได้ทุกคนไม่ต้องเป็นตาตัวเอง (ยกเว้น rt:rear) · ตัวคุมตรวจข้อมูลเอง
const RT_COMMANDS = { seat: 6, steer: 12, throttle: 16, nitro: 4, horn: 4, vote: 6, event: 6, walk: 8, act: 6, ready: 4, upg: 6, decor: 10, style: 6, paint: 6, plate: 4, radio: 4, rear: 4, use: 6, swerve: 4, turret: 6, roof: 4, vanWalk: 10, vanProp: 8, fun: 12, alive: 2, stash: 6, camp: 8 }; // camp = แคมป์ (โหวต/ทำอาหาร/กิจกรรมกลางคืน — server/roadtrip/camp.js)

// ระเบียนผู้เล่นใหม่ (ค่าเริ่มต้นของทุกฟิลด์) — ใช้ตอน join
function newPlayerRecord({ playerId, sessionToken, socketId, name, color, pos, ch, mode = null }) {
  return {
    id: playerId,
    sessionToken,
    socketId,
    connected: true,
    ready: false, // ห้องรอ: ต้องกดพร้อมก่อนเกมถึงจะเริ่มได้ (ครบทุกคน = เริ่มอัตโนมัติ)
    teamId: null, teamConfirmed: false, modeVote: null,
    name: (name || "ผู้เล่น").toString().slice(0, 20), // ชื่อผู้เล่นยาวสุด 20 ตัวอักษร (ผู้ใช้สั่ง 2026-10-28 — เดิม 12 · client Setup.jsx NAME_MAX)
    customColor: lobby.normalizeColor(color),
    position: pos, characterId: ch.id, avatar: ch.avatar, img: ch.img,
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

io.on('connection', (socket) => {
  socket.emit("roster", publicRoster());
  socket.emit("matchLive", !lobby.pregameStateActive());
  socket.emit("positions", lobby.positionsFor(socket.id));
  socket.emit("takenChars", view.takenUniqueChars());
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

  safeOn(socket, "join", ({ name, position, characterId, color, mode } = {}) => {
    if (!consumeEventQuota(socket, 'join', 3, 10_000) || playerIdFor(socket)) return;
    if (Object.keys(match.players).length >= MAX_PLAYERS) { socket.emit("full"); return; }
    if (match.gameState !== "LOBBY") { socket.emit("inProgress"); return; }
    const pos = Number(position);
    if (!pos || pos < 1 || pos > MAX_PLAYERS || lobby.positionUsedByOther(pos, socket.id)) { socket.emit("positionTaken"); return; }
    lobby.releaseReservation(socket.id);
    let ch = CHAR_BY_ID[characterId];
    // ตัวละครที่ยังล็อกอยู่ / id ไม่รู้จัก — ตกไปใช้ตัวแรกที่เล่นได้
    //  hidden = เลือกเองไม่ได้ (เอมิลิโกะ — ตัวที่สองของเคท)
    if (!ch || ch.locked || ch.hidden) ch = CHARACTERS.find((c) => !c.locked && !c.hidden) || CHARACTERS[0];
    // ตัวละคร unique: เลือกได้แค่ 1 คนต่อเกม — ปฏิเสธการเข้าร่วมแทนการสลับตัวให้เงียบๆ
    //  (ฝั่ง client ปิดการ์ดไว้ตั้งแต่หน้าเลือกตัวละครผ่าน event "takenChars" — ด่านนี้กันเคสกดพร้อมกันเป๊ะ)
    if ((ch.unique && Object.values(match.players).some((o) => o.characterId === ch.id))
      || (ch.difficulty === "boss" && Object.values(match.players).some((o) => !o.summon && (CHAR_BY_ID[o.characterId] || {}).difficulty === "boss"))) { // หมวด Boss: ได้ทีละตัวต่อเกม (Master)
      socket.emit("characterTaken", { characterId: ch.id, name: ch.name });
      return;
    }

    const playerId = crypto.randomUUID();
    const sessionToken = crypto.randomBytes(32).toString('base64url');
    // โหมดของตัวละคร (characters.js modes) — ไม่รู้จัก/ไม่ส่ง = โหมดแรก (ค่าเริ่มต้น)
    const modes = Array.isArray(ch.modes) ? ch.modes : null;
    const picked = modes ? (modes.find((m) => m.key === mode) || modes[0]) : null;
    // โหมดที่เป็นตัวละครอีกตัว (modes[].char — ดิเอโก้: อสูรกายดึกดำบรรพ์ = diego_dino) → เล่นเป็นตัวนั้น
    if (picked && picked.char && CHAR_BY_ID[picked.char]) ch = CHAR_BY_ID[picked.char];
    const charMode = picked && !picked.char ? picked.key : null;
    match.players[playerId] = newPlayerRecord({ playerId, sessionToken, socketId: socket.id, name, color, pos, ch, mode: charMode });
    sessions.set(sessionToken, playerId);
    bindPlayerSocket(socket, playerId);
    socket.emit('joined', { sessionToken });
    view.broadcastState();
    view.broadcastPositions();
  });

  // ปุ่มเล่นคนเดียว (ทดสอบ): คนเดียวในห้อง -> เข้าหน้าเลือกโหมดเหมือนเกมปกติ (หลายคนเริ่มได้ทางกดพร้อมครบเท่านั้น)
  onPlayerEvent(socket, 'startGame', (id) => lobby.startSoloTest(id), 2);
  // Colony: กระโดดข้ามแกนกลางไปฝั่งตรงข้าม (server/colony.js)
  onPlayerEvent(socket, 'colonyJump', (id) => Colony.jump(id), 4);
  onPlayerEvent(socket, 'selectGameMode', (id, { mode, world, diff, whale } = {}) => {
    if (match.gameState !== 'TEAM_MODE') return;
    lobby.voteGameMode(id, mode, world, diff, whale); // whale = Nautilus เปิด/ปิดทาลัสซา (§8.9)
  }, 4);
  onPlayerEvent(socket, 'teamBackToMode', () => {
    if (match.gameState !== 'TEAM_SETUP') return;
    lobby.resetTeamAssignments(false);
    lobby.resetModeVotes();
    match.gameMode = 'pending';
    match.teamSize = 1;
    match.teamCount = 0;
    match.gameState = 'TEAM_MODE';
    view.broadcastState();
  }, 4);
  // หน้าเลือกโหมด -> ย้อนกลับห้องรอ (ทุกคนยกเลิกพร้อม)
  onPlayerEvent(socket, 'modeBackToLobby', () => lobby.modeSelectBackToLobby(), 4);
  onPlayerEvent(socket, 'chooseTeam', (id, { teamId } = {}) => lobby.chooseTeam(id, teamId), 8);
  onPlayerEvent(socket, 'confirmTeam', (id, { confirmed } = {}) => lobby.confirmTeam(id, confirmed), 8);
  // ห้องรอ: กดพร้อม/ยกเลิกพร้อม — ครบทุกคน (อย่างน้อย 2 คน) เริ่มเกมอัตโนมัติ
  onPlayerEvent(socket, 'toggleReady', (playerId) => {
    if (!lobby.pregameStateActive()) return;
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
  // ปักหมุดบนกระดาน (โหมดทีม / Moon Cell): เพื่อนร่วมทีมเท่านั้นที่เห็น (รวมตัวเอง) · Alt + คลิกช่อง
  onPlayerEvent(socket, 'teamPing', (id, { x, y } = {}) => {
    if (lobby.pregameStateActive() || !(lobby.teamModeActive() || match.gameMode === 'moon')) return;
    const p = match.players[id];
    if (!p || !p.teamId || !Number.isInteger(x) || !Number.isInteger(y) || x < -64 || y < -64 || x > 256 || y > 256) return;
    const payload = { x, y, by: id, color: lobby.colorOf(p) };
    for (const o of Object.values(match.players)) if (!o.summon && !o.duoOf && o.teamId === p.teamId) io.to(o.id).emit('teamPing', payload);
  }, 2, 1500);

  onPlayerEvent(socket, 'hit', (id) => draw.hit(id), 8);
  onPlayerEvent(socket, 'lock', (id) => draw.lock(id), 4);
  // ไอเทมช่วงจั่วไพ่ (ยาโชคลาภ / ยาเปลี่ยนสีการ์ด) — ผู้ถือไพ่ = เจ้าของ (ระบบคู่)
  onPlayerEvent(socket, 'useDrawItem', (id, { uid, cardIndex, color } = {}) => shop.useDrawItem(id, uid, { cardIndex, color }), 8);
  for (const [name, limit] of Object.entries(RT_COMMANDS)) onPlayerEvent(socket, `rt:${name}`, (id, payload) => RT.command(id, name, payload), limit);
  onUnitEvent(socket, 'useSkill', combatOnly((id, { tier, targets, dir, form, tile, tiles, orient, cardIndex } = {}) => {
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
  }), 12);
  onUnitEvent(socket, 'viewShop', (id, { shopId } = {}) => shop.viewShop(id, shopId), 8); // เปิดดูร้าน = ล็อกการเดิน
  onUnitEvent(socket, 'buyShopItem', (id, { shopId, itemId } = {}) => shop.buyShopItem(id, shopId, itemId), 8);
  onUnitEvent(socket, 'useInventoryItem', (id, { uid, targetId, amount, status, tile, element } = {}) => combat.withEffectSource(match.players[id], () => shop.useInventoryItem(id, uid, { targetId, amount, status, tile, element })), 8);
  onUnitEvent(socket, 'blowWhistle', combatOnly((id) => combat.withEffectSource(match.players[id], () => require('./whistle').blow(id))), 8); // นกหวีดอัญเชิญมนต์อสูรเทพ (ช่องพิเศษที่ 6)
  onUnitEvent(socket, 'dropItem', (id, { uid } = {}) => shop.dropItem(id, uid), 8); // ทิ้งของ (ตาตัวเอง · ไม่นับเป็นการใช้)
  // ให้/แลกของกับเพื่อนร่วมทีมที่ยืนติดกัน (โหมดร่วมมือ · ตาตัวเอง · ทันที)
  onUnitEvent(socket, 'giveItem', (id, { uid, toId } = {}) => shop.giveItem(id, uid, toId), 8);
  onUnitEvent(socket, 'swapItem', (id, { uid, toId, theirUid } = {}) => shop.swapItem(id, uid, toId, theirUid), 8);
  // กระดาน (GRID_PLAN.md): ตาเดินของตัวเอง — เดิน / ย้อน / โจมตี (ในระยะ) / รอ (จบตา)
  onUnitEvent(socket, 'move', (id, { x, y, step, cardIndex } = {}) => action.moveTo(id, x, y, { step: step === true, cardIndex: Number.isInteger(cardIndex) ? cardIndex : undefined }), 12); // cardIndex = ใบที่เลือกทิ้งถ้าเดินแล้วไถลชน (Ice Spike)
  onUnitEvent(socket, 'undoMove', (id) => action.undoMove(id), 8);
  onUnitEvent(socket, 'attack', combatOnly((id, { targetId, cardIndex } = {}) => action.attackTarget(id, targetId, Number.isInteger(cardIndex) ? cardIndex : undefined)), 6);
  // ระบบการ์ดใหม่ (server/deck.js): ชุดสีเดียวกัน 3 ใบ (ตาตัวเอง) · ปุ่มสลับรับการ์ดตอนจบตา (ได้ทุกเมื่อ)
  onUnitEvent(socket, 'useCardSet', combatOnly((id, { color, indices } = {}) => action.useCardSet(id, color, Array.isArray(indices) ? indices.slice(0, 3).map(Number) : undefined)), 6);
  onPlayerEvent(socket, 'setTakeCard', (id, { on } = {}) => action.setTakeCard(id, on === true), 8);
  onPlayerEvent(socket, 'setAutoTakeCard', (id, { on } = {}) => action.setAutoTakeCard(id, on === true), 8); // ปุ่มรับการ์ดอัตโนมัติ
  onPlayerEvent(socket, 'answerTakeCard', (id, { take } = {}) => action.answerTakeCard(id, take === true), 6); // หน้าต่างถามรับการ์ดตอนจบตา
  onUnitEvent(socket, 'endAction', (id) => action.waitAction(id), 4);
  // ขี่ผู้เล่นอื่น (server/ride.js — ยูนะ): ขอขี่คนที่อยู่ติดกัน · เจ้าของตัวที่ถูกขอกดตอบ
  onUnitEvent(socket, 'rideAsk', (id, { targetId } = {}) => Ride.ask(id, targetId), 6);
  onPlayerEvent(socket, 'rideAnswer', (id, { ok } = {}) => Ride.answer(id, ok === true), 6);
  onUnitEvent(socket, 'rideDrop', (id) => Ride.drop(id), 6); // ตัวที่ถูกขี่สั่งให้ลง (ตาของตัวเอง)
  // ปุ่มพิเศษบน HUD ของตัวละคร (ไม่ใช่ช่องสกิล — state.players[].actions จากฮุค hudActions) → ฮุค charAction(engine, p, key, { tile })
  //  ไจโร: ขึ้น/ลงม้า · ปุ่มที่มี tiles = client ให้เลือกช่องแล้วส่ง tile · ฮุคเช็คตาเดินเอง (engine.canAct) และบรอดแคสต์เอง
  onUnitEvent(socket, 'charAction', combatOnly((id, { key, tile, cardIndex } = {}) => {
    const p = match.players[id];
    if (key === 'colonyJump') { Colony.jump(id); return; } // สนาม Colony: ปุ่มกระโดด (ทุกตัวละคร)
    if (key === 'shipCannon') { // ด่าน Origin IV: ปืนใหญ่บนเรือ (server/originShip.js · ทุกตัวละคร)
      const st = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
      if (p) combat.withEffectSource(p, () => require('./originShip').fire(id, st));
      return;
    }
    if (typeof key === 'string' && key.startsWith('fd:')) { // Fodlan: ปุ่มกิมมิกของด่าน (server/fodlan/stageN.js charAction)
      const ft = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
      require('./fodlan').charAction(id, key, ft);
      return;
    }
    // เจ้าหญิง Echo: ไดอารี่คืนร่าง (ส่งตรงถึงโมดูล echo ไม่ว่าจะสวมร่างใครอยู่ — characters/echo.js)
    if (p && typeof key === 'string' && key.startsWith('echo:')) {
      if (combat.withEffectSource(p, () => CHAR_HOOKS.echo.queenAction(engine, p, key))) view.broadcastState();
      return;
    }
    const hook = p && CHAR_HOOKS[p.characterId];
    if (!hook || !hook.charAction || typeof key !== 'string') return;
    if (require('./soulChain').actionBlocked(p, key)) return; // โซ่ Soul Chain: ปุ่มเคลื่อนที่ (พุ่ง/วาร์ป) ใช้ไม่ได้
    const t = tile && Number.isInteger(tile.x) && Number.isInteger(tile.y) ? { x: tile.x, y: tile.y } : null;
    combat.withEffectSource(p, () => combat.runHook(hook, 'charAction', engine, p, key, { tile: t, cardIndex: Number.isInteger(cardIndex) ? cardIndex : undefined })); // cardIndex = ใบที่เลือกทิ้ง (Ophy: ยิงยา)
  }), 8);
  // Last Stand ของดิโอ: จั่ว/พอ ของสองฝ่ายที่ดวลกัน (characters/dio_brando.js)
  onUnitEvent(socket, 'dioDuel', combatOnly((id, { action: act } = {}) => {
    if (act === 'draw' || act === 'stand') CHAR_HOOKS.dio_brando.duelAction(engine, id, act);
  }), 12);
  // ศาลของนารุโฮโดะ (server/court.js · สัญญา .claude/plans/naruhodo-contract.md) — ทุกคำสั่งเช็คบทบาท/ขั้นเอง
  const Court = require('./court');
  const courtCmd = (fn) => combatOnly((id, payload) => { if (fn(id, payload && typeof payload === 'object' ? payload : {})) return true; return false; });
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
  // มินิเกมประตูของเฟรดดี้: เป้าเลือกประตูที่จะปิด / เฟรดดี้เลือกประตูที่จะเข้า (characters/freddy_fazbear.js)
  onUnitEvent(socket, 'freddyDoor', combatOnly((id, { door } = {}) => {
    if (door === 'left' || door === 'right') CHAR_HOOKS.freddy_fazbear.doorAction(engine, id, door);
  }), 12);
  // QTE กลาง — กดปุ่มทีละตัว · limit สูงกว่าปกติเผื่อกดรัวตอนตื่นเต้น
  onPlayerEvent(socket, 'clockMash', combatOnly((id) => ClockUp.mash(Duo.controlledId(id))), 40, 1000); // Clock Up ชนกัน: กดรัว
  onPlayerEvent(socket, 'armMash', combatOnly((id) => CHAR_HOOKS.armstrong.mash(engine, id, Duo.controlledId(id))), 40, 1000); // อาร์มสตรอง: กดรัว (Space/คลิก)
  onPlayerEvent(socket, 'qteKey', combatOnly((id, { key } = {}) => qteSystem.qteKey(id, key)), 40);
  onPlayerEvent(socket, 'qteTimeout', (id) => qteSystem.qteTimeout(id), 10);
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
      if (lobby.pregameStateActive()) lobby.resetPregameFlowToLobby();
      // During a match the player is parked indefinitely and may reclaim this
      // exact character/session whenever they return. Lobby slots still expire.
      if (lobby.pregameStateActive()) scheduleDisconnectedRemoval(playerId);
      else { draw.checkAllLocked(); RT.presenceChanged(); } // ช่วงจั่วไพ่: ไม่ต้องรอคนที่หลุด (phases/draw.js) · Road Trip: โหวต/พร้อม
      view.broadcastState();
    }
    view.broadcastPositions();
  });
});

Object.assign(module.exports, { reservationTimers });
