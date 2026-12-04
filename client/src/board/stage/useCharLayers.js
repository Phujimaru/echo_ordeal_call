// ============================================================
//  useCharLayers — ส่วนของ BoardStage: ชั้นวาดเฉพาะตัวละครที่ส่งให้ BoardCanvas
//    เฟิร์น · ลูกเหล็กไจโร · ดิเอโก้
//    เซลิน (พุ่ม/ราชา/กำแพง) · ลอว์ — สร้างจากลายเซ็น JSON (อ็อบเจกต์ใหม่เฉพาะตอนข้อมูลเปลี่ยน)
//    ย้ายมาจาก BoardStage.jsx ทั้งก้อน (โค้ดเดิม · ค่าที่ใช้ส่งมาทาง ctx)
// ============================================================
import { useMemo } from "react";
import { key, sizeOfP } from "./stageRules";

export default function useCharLayers(ctx) {
  const { celFlora, dirPick, hover, pickInfo, sameDim, spikeList, state, wallHold, wallOrient, wallPlan } = ctx;
  // เฟิร์น: Zoltraak ครั้งที่ 6 พร้อม (p.fern.empowered) / เพิ่มระยะรออยู่ (p.fern.boost) — แสงที่ปลายคทา (fernFx.js drawFernAir)
  //  เห็นเฉพาะตอนมีตำแหน่งบนกระดาน · ระหว่างซ่อนเร้นไม่วาด
  const fernSig = JSON.stringify(state.players.filter((p) => p.alive && p.pos && p.fern && !p.fern.conceal && (p.fern.empowered || p.fern.boost))
    .map((p) => ({ id: p.id, x: p.pos.x, y: p.pos.y, size: sizeOfP(p), empowered: !!p.fern.empowered, boost: !!p.fern.boost })));
  const ferns = useMemo(() => { const list = JSON.parse(fernSig); return list.length ? list : null; }, [fernSig]);
  // ลูกเหล็กของไจโรบนพื้น (p.gyro.balls — ข้อมูลอยู่ที่ตัวผู้เล่น · ไจโรหลายคน = วงสีตามเจ้าของ) — gyroFx.js gyroBallItems
  const ballSig = JSON.stringify(state.players.filter((p) => p.gyro && Array.isArray(p.gyro.balls) && p.gyro.balls.length)
    .flatMap((p) => p.gyro.balls.filter((b) => b && Number.isFinite(b.x) && Number.isFinite(b.y)).map((b) => ({ owner: p.id, color: p.color, x: b.x, y: b.y, seq: b.seq | 0 }))));
  const gyroBalls = useMemo(() => { const list = JSON.parse(ballSig); return list.length ? list : null; }, [ballSig]);
  // Ophy: วัตถุดิบที่ตก + ช่องพลังงานธาตุ (p.ophy.drops / nodes — ทุกคนเห็น) — ophyFx.js ophyGroundItems
  const ophySig = JSON.stringify(state.players.filter((p) => p.ophy).reduce((o, p) => {
    for (const d of p.ophy.drops || []) o.drops.push({ x: d.x, y: d.y, k: d.k, left: d.left | 0 });
    for (const n of p.ophy.nodes || []) o.nodes.push({ x: n.x, y: n.y });
    return o;
  }, { drops: [], nodes: [] }));
  const ophyGround = useMemo(() => { const o = JSON.parse(ophySig); return o.drops.length || o.nodes.length ? o : null; }, [ophySig]);
  // ดิเอโก้: ชั้นพื้น board.diego (น้ำมัน/ไฟ/ขี้เถ้า — ทุกคนเห็น) + ตาข่าย (server ส่ง nets ให้เจ้าของเท่านั้น · สีตามเจ้าของ)
  const dBoard = state.board && state.board.diego ? state.board.diego : null;
  const diegoSig = JSON.stringify({
    oil: dBoard && Array.isArray(dBoard.oil) ? dBoard.oil : [], fire: dBoard && Array.isArray(dBoard.fire) ? dBoard.fire : [], ash: dBoard && Array.isArray(dBoard.ash) ? dBoard.ash : [],
    nets: state.players.filter((p) => p.diego && Array.isArray(p.diego.nets)).flatMap((p) => p.diego.nets.filter((n) => n && Number.isFinite(n.x) && Number.isFinite(n.y)).map((n) => ({ x: n.x, y: n.y, color: p.color }))),
  });
  const diegoGround = useMemo(() => { const d = JSON.parse(diegoSig); return d.oil.length || d.fire.length || d.ash.length || d.nets.length ? d : null; }, [diegoSig]);
  // เซลิน (celineFx.js): พุ่มดอกไม้ · ราชาดอกไม้ (p.celine.king > 0 — มงกุฎ/กลีบโคจร) · กำแพงค้างถึงจังหวะปะทะ · พรีวิวกำแพงตอนเลือกช่อง
  const kingSig = JSON.stringify(state.players.filter((p) => p.alive && p.pos && p.celine && p.celine.king > 0 && sameDim(p))
    .map((p) => ({ id: p.id, x: p.pos.x, y: p.pos.y, size: sizeOfP(p) })));
  const wallPreview = useMemo(() => {
    if (!pickInfo || !pickInfo.wall) return null;
    if (dirPick && Array.isArray(dirPick.tiles)) return { tiles: dirPick.tiles, orient: dirPick.orient, ok: true };
    if (!hover || !pickInfo.validSet.has(key(hover.x, hover.y))) return null;
    return { tiles: wallPlan(hover, wallOrient).placed, orient: wallOrient, ok: true };
  }, [pickInfo, dirPick, hover, wallPlan, wallOrient]);
  // ทราฟาก้า ลอว์ (lawFx.js): Room / วัตถุลอย / มาร์ก / หัวใจ (board.law — ทุกคนเห็น) · ท่าไม้ตายที่รอตี (players[].law.armed) · หนามหิน (board.spikes[].look "lawRock")
  const lBoard = state.board && state.board.law ? state.board.law : null;
  const lArr = (k) => (lBoard && Array.isArray(lBoard[k]) ? lBoard[k] : []);
  const lawSig = JSON.stringify({
    rooms: lArr("rooms"), objects: lArr("objects"), marks: lArr("marks"), hearts: lArr("hearts"),
    armed: state.players.filter((p) => p.alive && p.pos && p.law && p.law.armed && sameDim(p)).map((p) => ({ id: p.id, kind: typeof p.law.armed === "string" ? p.law.armed : p.law.armed.kind })),
    rocks: spikeList.filter((s) => s.look === "lawRock").map((s) => `${s.x},${s.y}`),
    present: state.players.some((p) => p.character && p.character.id === "trafalgar_law"), // มีลอว์ในเกม = อุ่นเครื่องการ์ดจอไว้ก่อน (lawFx prewarm)
  });
  const lawProp = useMemo(() => { const d = JSON.parse(lawSig); return d.present || d.rooms.length || d.objects.length || d.marks.length || d.hearts.length || d.armed.length || d.rocks.length ? d : null; }, [lawSig]);
  const celineProp = useMemo(() => {
    const kings = JSON.parse(kingSig);
    if (!celFlora.length && !kings.length && !wallHold.length && !wallPreview) return null;
    return { flora: celFlora, kings, hold: wallHold, preview: wallPreview };
  }, [celFlora, kingSig, wallHold, wallPreview]);

  return { ophyGround, ferns, gyroBalls, diegoGround, lawProp, celineProp };
}
