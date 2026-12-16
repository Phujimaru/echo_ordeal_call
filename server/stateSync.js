// ส่งสถานะเกมเฉพาะส่วนที่เปลี่ยน (statePatch) แทนการส่งเต็มก้อนทุกครั้ง — สถานะเต็ม ~35 KB/คน แต่ปกติเปลี่ยนแค่ไม่กี่ร้อยไบต์
//  (คำอธิบายสกิลของทุกคนอยู่ในก้อนนี้และแทบไม่เคยเปลี่ยน)
//  · เครื่องที่รองรับส่ง "stateDelta" ตอนเชื่อมต่อ (client/src/stateSync.js) · ไม่ส่ง = ได้ "state" เต็มก้อนแบบเดิม
//  · ครั้งแรกหลังเชื่อมต่อ/ขอใหม่ (stateResync) = เต็มก้อน + เลขลำดับ _seq · ครั้งต่อไป = patch ที่อ้างเลขก่อนหน้า · ไม่มีอะไรเปลี่ยน = ไม่ส่ง
//  · ของที่ส่งไปล่าสุดจำไว้ที่ socket.data — หลุดแล้วต่อใหม่ = socket ใหม่ = เริ่มจากเต็มก้อนเอง
//  patch: { b: เลขที่อ้าง, n: เลขใหม่, s: { คีย์ที่เปลี่ยน }, d: [คีย์ที่หาย], o: [ลำดับ id ผู้เล่น — ส่งเมื่อเปลี่ยน], p: { [id]: { s, d } } }
Object.assign(module.exports, { enable, resync, send, diff });

function enable(socket) { socket.data.stateDelta = true; socket.data.stateBase = null; }
function resync(socket) { if (socket) socket.data.stateBase = null; }

// ข้อความของแต่ละคีย์ (undefined = ไม่มีคีย์ แบบเดียวกับที่ JSON ส่งจริง)
function texts(obj) {
  const out = {};
  for (const k of Object.keys(obj)) { const t = JSON.stringify(obj[k]); if (t !== undefined) out[k] = t; }
  return out;
}
function keyDiff(prev, next, src) {
  const s = {}, d = [];
  let n = 0;
  for (const k of Object.keys(next)) if (prev[k] !== next[k]) { s[k] = src[k]; n++; }
  for (const k of Object.keys(prev)) if (!(k in next)) d.push(k);
  if (!n && !d.length) return null;
  return d.length ? { s, d } : { s };
}
function baseOf(state, seq) {
  const { players, ...rest } = state;
  return { seq, top: texts(rest), order: players.map((p) => p.id).join("|"), players: Object.fromEntries(players.map((p) => [p.id, texts(p)])) };
}
// base เก่า + สถานะใหม่ → { base, patch } · patch = null เมื่อไม่มีอะไรเปลี่ยน
function diff(old, state) {
  const base = baseOf(state, old.seq + 1);
  const patch = { b: old.seq, n: base.seq };
  let changed = false;
  const top = keyDiff(old.top, base.top, state);
  if (top) { patch.s = top.s; if (top.d) patch.d = top.d; changed = true; }
  if (old.order !== base.order) { patch.o = state.players.map((p) => p.id); changed = true; }
  for (const p of state.players) {
    const one = keyDiff(old.players[p.id] || {}, base.players[p.id], p);
    if (one) { (patch.p ||= {})[p.id] = one; changed = true; }
  }
  return changed ? { base, patch } : { base: old, patch: null };
}
function send(socket, state) {
  if (!socket) return;
  if (!socket.data.stateDelta) { socket.emit("state", state); return; }
  const old = socket.data.stateBase;
  if (!old) {
    const seq = (socket.data.stateSeq = (socket.data.stateSeq || 0) + 1000); // ช่วงเลขใหม่ทุกครั้งที่ส่งเต็ม — patch เก่าที่ค้างทางอ้างผิดก้อนไม่ได้
    socket.data.stateBase = baseOf(state, seq);
    socket.emit("state", { ...state, _seq: seq });
    return;
  }
  const { base, patch } = diff(old, state);
  if (!patch) return;
  socket.data.stateBase = base;
  socket.emit("statePatch", patch);
}
