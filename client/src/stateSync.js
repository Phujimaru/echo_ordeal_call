// รับสถานะเกมแบบส่งเฉพาะส่วนที่เปลี่ยน (คู่กับ server/stateSync.js)
//  ประกอบเป็นสถานะเต็มแล้วส่งต่อให้ผู้ฟัง "state" เดิมทุกตัว — หน้าจอไม่ต้องรู้ว่ามี patch
//  ส่วนที่ไม่เปลี่ยนคงเป็นอ็อบเจกต์เดิม (React ข้ามการวาดส่วนนั้นได้) · เลขไม่ต่อเนื่อง = ขอเต็มก้อนใหม่
function patched(old, one) {
  const next = { ...old, ...one.s };
  for (const k of one.d || []) delete next[k];
  return next;
}
export function applyPatch(base, patch) {
  const next = { ...base, ...(patch.s || {}), _seq: patch.n };
  for (const k of patch.d || []) delete next[k];
  if (!patch.o && !patch.p) return next;
  const byId = new Map(base.players.map((p) => [p.id, p]));
  for (const [id, one] of Object.entries(patch.p || {})) byId.set(id, patched(byId.get(id) || {}, one));
  next.players = (patch.o || base.players.map((p) => p.id)).map((id) => byId.get(id)).filter(Boolean);
  return next;
}
export function attachStateSync(socket) {
  let base = null;
  socket.on("connect", () => { base = null; socket.emit("stateDelta"); });
  socket.on("state", (s) => { base = s; });
  socket.on("statePatch", (patch) => {
    if (!base || base._seq !== patch.b) { socket.emit("stateResync"); return; }
    const next = applyPatch(base, patch);
    for (const fn of socket.listeners("state")) fn(next); // รวมตัวบนที่จำ base
  });
}
