// ============================================================
//  useBoardEventFx — ส่วนของ BoardStage: เหตุการณ์ socket บนกระดาน (ชุดแรก)
//    คลื่นดาบ · โจรุโน่
//    ธาตุ (ออร่า/ปฏิกิริยา/ระเบิด) · เฟิร์น · ขยายร่าง/พังสิ่งกีดขวาง
//    ย้ายมาจาก BoardStage.jsx ทั้งก้อน (โค้ดเดิม · ค่าที่ใช้ส่งมาทาง ctx)
// ============================================================
/* eslint-disable react-hooks/exhaustive-deps, react-hooks/immutability -- โค้ดย้ายมาจาก BoardStage ทั้งก้อน:
   ค่าใน ctx เป็น ref / setState / ฟังก์ชันของ BoardStage (ที่นั่น lint รู้ว่าคงที่) · รายการ deps เดิมตามต้นฉบับ */
import { useEffect, useLayoutEffect, useRef } from "react";
import { socket } from "../../socket";
import { playSfx } from "../../audio";
import { QUAKE_T } from "../boardDraw";
import { FERN_EVENT_FX } from "../fernFx";
import { GIO_EVENT_FX, GIO_FX_DUR, GIO_REWIND_HIT, GIO_SLAM_HIT } from "../giornoFx";
import { sizeOfP } from "./stageRules";

export default function useBoardEventFx(ctx) {
  const { boardRef, hitFx, look, lowQ, prevPlayers, pushFx, setShake, state, timers } = ctx;
  const playersRef = useRef(state.players);
  useLayoutEffect(() => { playersRef.current = state.players; });
  // คลื่นดาบถล่ม (มุยมิ: ท่าไม้ตาย / ดาบสนิมระหว่างดาบสะบั้น) — { from, dir, len, width, color } · กล้องตามกลางแนว · จอสั่นตอนดาบแถวแรก/แถวท้ายปักพื้น
  useEffect(() => {
    const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const onQuake = (b) => {
      const v = b && DIRS[b.dir];
      if (!v || !b.from || !Number.isFinite(b.from.x) || !Number.isFinite(b.from.y)) return;
      const len = Number(b.len) || 4;
      pushFx([{ kind: "quake", x: b.from.x, y: b.from.y, dir: b.dir, len, width: b.width, color: b.color }]);
      const bd = boardRef.current || {}, half = Math.ceil(len / 2);
      const cl = (n, hi) => Math.max(0, Math.min(Math.max(0, (hi || 1) - 1), n));
      look({ x: cl(b.from.x + v[0] * half, bd.cols), y: cl(b.from.y + v[1] * half, bd.rows) });
      if (!lowQ) {
        timers.current.push(setTimeout(() => setShake((n) => n + 1), QUAKE_T.fall));
        if (len > 1) timers.current.push(setTimeout(() => setShake((n) => n + 1), QUAKE_T.fall + (len - 1) * QUAKE_T.stagger));
      }
    };
    socket.on("quakeFx", onQuake);
    return () => socket.off("quakeFx", onQuake);
  }, [pushFx, look, lowQ]);
  // ปัดป้องสำเร็จจากสกิล (server/parry.js skillParried → boardFxAtHit "parryFx" { x, y, size, color }) — ตีปกติใช้ธง parry ในการ์ดฉากตี (useStateDiffFx)
  useEffect(() => {
    const onParry = (b) => {
      if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) return;
      pushFx([{ kind: "parry", x: b.x, y: b.y, size: b.size || 1, color: b.color },
        { kind: "float", x: b.x, y: b.y, text: "ปัดป้อง!", color: "#ffd84a", size: 42, z: lowQ ? 2.4 : 1.5 }]);
      if (!lowQ) { setShake((n) => n + 1); timers.current.push(setTimeout(() => setShake((n) => n + 1), 120)); }
    };
    socket.on("parryFx", onParry);
    return () => socket.off("parryFx", onParry);
  }, [pushFx, lowQ]);



  // โจรุโน่: socket "giornoFx" { kind, id, at, size, toAt?, to?, tiles?, attacker?, from?, back?, gioAt?, seconds? } → giornoFx.js · เสียงมาจาก server (characters/giorno_giovanna.js)
  useEffect(() => {
    const onGio = (e) => {
      const kind = e && GIO_EVENT_FX[e.kind];
      if (!kind || !e.at || !Number.isFinite(e.at.x) || !Number.isFinite(e.at.y)) return;
      // Return to Zero: กล้องตามผู้โจมตีที่ถูกย้อน · เล่นตามเวลาที่ server ส่ง
      const rew = kind === "gioRewind", dur = rew && e.seconds > 0 ? e.seconds * 1000 : GIO_FX_DUR[kind];
      look(rew && e.from ? e.from : e.at);
      pushFx([{ ...e, kind, x: e.at.x, y: e.at.y, size: e.size || 1, dur }]);
      if (kind === "gioMuda" && !lowQ) timers.current.push(setTimeout(() => setShake((n) => n + 1), 500));
      // จอสั่นเบาแบบเลื่อนกล้อง 1 ครั้ง (iceShake — setShake มีแฟลชเต็มจอ ห้ามใช้กับฉากนี้)
      if (rew || kind === "gioSlam") timers.current.push(setTimeout(() => pushFx([{ kind: "iceShake", x: 0, y: 0, amp: rew ? 5 : 6, dur: 420 }]), (rew ? GIO_REWIND_HIT : GIO_SLAM_HIT) * dur));
    };
    hitFx.current.giornoFx = onGio;
    socket.on("giornoFx", onGio);
    return () => socket.off("giornoFx", onGio);
  }, [pushFx, look, lowQ]);
  // ระบบธาตุ (server/element.js · elementFx.js): ติดคราบ · ปฏิกิริยา (ฉาก + ป้ายชื่อ) · ระเบิดธาตุ
  useEffect(() => {
    const posOf = (id) => { const q = playersRef.current.find((u) => u.id === id); return q && q.pos ? { x: q.pos.x, y: q.pos.y, size: sizeOfP(q) } : null; };
    const onAura = (e) => { const t = e && posOf(e.id); if (t) pushFx([{ kind: "elAura", at: t, x: t.x, y: t.y, size: t.size, el: e.el }]); };
    // ลม/หินโดนเป้าที่ไม่เกิดปฏิกิริยา (ไม่ติดคราบ) — ลมหมุนวน / หินแตกกระจาย (ผู้ใช้ 2026-12-07)
    const onTouch = (e) => { const t = e && posOf(e.id); if (t) pushFx([{ kind: "elTouch", at: t, x: t.x, y: t.y, size: t.size, el: e.el }]); };
    const onReact = (e) => {
      if (!e || !e.at || !Number.isFinite(e.at.x)) return;
      const ringAt = (e.ring || []).map(posOf).filter(Boolean);
      // ลูกโซ่ (server/element.js): ทอดที่ step เล่นหลังทอดก่อนหน้า · เส้นธาตุวิ่งจากตัวก่อนหน้า (จับตำแหน่งตอนรับ — คนตายจะหายจากกระดานทีหลัง)
      if (e.chainFrom) {
        const from = posOf(e.chainFrom);
        const fxs = [
          ...(from ? [{ kind: "elLink", a: e.a, b: e.b, from, to: { x: e.at.x, y: e.at.y, size: e.size || 1 }, x: e.at.x, y: e.at.y, size: e.size || 1 }] : []),
          { kind: "elReact", rx: e.key, a: e.a, b: e.b, at: e.at, x: e.at.x, y: e.at.y, size: e.size || 1, ringAt },
          { kind: "elName", name: e.name, a: e.a, b: e.b, at: e.at, x: e.at.x, y: e.at.y, size: e.size || 1 },
        ];
        // เสียงทอดลูกโซ่เล่นที่นี่ตามจังหวะภาพ (server เล่นเฉพาะทอดแรก)
        timers.current.push(setTimeout(() => { pushFx(fxs); playSfx(`elem_${e.key}`); }, 420 * Math.max(1, e.step | 0)));
        return;
      }
      look(e.at);
      pushFx([
        // พัดพา: els = ทุกธาตุที่ถูกพัด (หลายธาตุพร้อมกัน — ผู้ใช้ 2026-12-07 "ไม่เคยเห็นเอฟเฟกต์")
        { kind: "elReact", rx: e.key, a: e.a, b: e.b, els: Array.isArray(e.els) && e.els.length ? e.els : [e.b], at: e.at, x: e.at.x, y: e.at.y, size: e.size || 1, ringAt },
        { kind: "elName", name: e.name, a: e.a, b: e.b, at: e.at, x: e.at.x, y: e.at.y, size: e.size || 1 },
      ]);
      // จอสั่นตามความแรง (iceShake = เลื่อนกล้อง ไม่มีแฟลชเต็มจอ)
      const SHAKE = { burst: [10, 900, 280], blast: [14, 1100, 40], erode: [8, 600, 650], conduct: [6, 500, 560], vapor: [4, 600, 100], freeze: [5, 500, 420], swirl: [7, 1100, 200], burning: [6, 700, 150], aggravate: [7, 500, 120], quicken: [3, 400, 100] };
      const sh = SHAKE[e.key];
      if (sh && !lowQ) timers.current.push(setTimeout(() => pushFx([{ kind: "iceShake", x: 0, y: 0, amp: sh[0], dur: sh[1] }]), sh[2]));
    };
    const onBomb = (e) => {
      if (!e || !e.to || !e.from) return;
      look(e.to);
      pushFx([{ kind: "elBomb", el: e.el, from: e.from, to: e.to, tiles: e.tiles || [], x: e.to.x, y: e.to.y, size: 1 }]);
      if (!lowQ) timers.current.push(setTimeout(() => pushFx([{ kind: "iceShake", x: 0, y: 0, amp: e.el === "bolt" || e.el === "fire" ? 9 : 6, dur: 700 }]), 600)); // ตกพื้น (BOMB_FLY 0.3 × 2 วิ)
    };
    // สนามธาตุค้าง (server/element.js tickFields ต้นเทิร์น): หลุมดำดูด/หมอกพิษ/หลุมดำระเบิด → วงพัลส์ที่กลางสนาม + ตัวเลขดาเมจของคนที่ถูกดูด
    //  เดิมไม่มีตัวรับ ผู้เล่นเลยเห็นว่าหลุมดำไม่ทำดาเมจ (2026-12-04) · end = สนามหมด → แค่แสงจางเล็กๆ
    // เมล็ดพืช 🌱 (server/element.js): spawn = ดอกบาน · burst/burgeon = ระเบิดตามรัศมี · hyperbloom = พุ่งจากเมล็ดไปเป้า
    const onSeed = (e) => {
      if (!e || !e.at || !Number.isFinite(e.at.x)) return;
      const at = { x: e.at.x, y: e.at.y };
      if (e.kind === "spawn") { pushFx([{ kind: "elAura", at, x: at.x, y: at.y, size: 1, el: "plant" }]); return; }
      look(at);
      if (e.kind === "hyperbloom") {
        const to = e.to && Number.isFinite(e.to.x) ? { x: e.to.x, y: e.to.y, size: 1 } : null;
        pushFx([{ kind: "elReact", rx: "hyperbloom", a: "plant", b: "bolt", at, x: at.x, y: at.y, size: 1, ringAt: [] },
          ...(to ? [{ kind: "elLink", a: "plant", b: "bolt", from: { ...at, size: 1 }, to, x: to.x, y: to.y, size: 1 }] : [])]);
        if (to) timers.current.push(setTimeout(() => pushFx([{ kind: "elReact", rx: "hyperbloom", a: "plant", b: "bolt", at: to, x: to.x, y: to.y, size: 1, ringAt: [] }]), 500));
        return;
      }
      const burgeon = e.kind === "burgeon";
      pushFx([{ kind: "elReact", rx: burgeon ? "burgeon" : "seedBurst", a: "plant", b: burgeon ? "fire" : "water", at, x: at.x, y: at.y, size: 1, ringAt: (e.hits || []).map((h) => posOf(h.id)).filter(Boolean) },
        { kind: "elName", name: burgeon ? "เบ่งบานเพลิง" : "เมล็ดแตก", a: "plant", b: burgeon ? "fire" : "water", at, x: at.x, y: at.y, size: 1 }]);
      if (!lowQ) timers.current.push(setTimeout(() => pushFx([{ kind: "iceShake", x: 0, y: 0, amp: burgeon ? 11 : 5, dur: burgeon ? 900 : 500 }]), 150));
    };
    const onField = (e) => {
      if (!e || !e.at || !Number.isFinite(e.at.x) || !Number.isFinite(e.at.y)) return;
      const at = { x: e.at.x, y: e.at.y };
      if (e.kind === "flowerFire") { look(at); pushFx([{ kind: "elReact", rx: "flowerFire", a: "plant", b: "fire", tiles: e.tiles || [], at, x: at.x, y: at.y, size: 1, ringAt: (e.ids || []).map(posOf).filter(Boolean) }]); return; }
      if (e.end) { pushFx([{ kind: "elAura", at, x: at.x, y: at.y, size: 1, el: e.kind === "fog" ? "poison" : "dark" }]); return; }
      look(at);
      const fog = e.kind === "fog", big = e.kind === "holeBlast";
      const box = big ? { x: at.x - 1, y: at.y - 1 } : at; // ระเบิด = วง 3×3 กลางเดิม
      pushFx([{ kind: "elReact", rx: fog ? "fog" : "hole", a: fog ? "fire" : "light", b: fog ? "poison" : "dark", at: box, x: box.x, y: box.y, size: big ? 3 : 1, ringAt: (e.ids || []).map(posOf).filter(Boolean) }]);
      if (big && !lowQ) timers.current.push(setTimeout(() => pushFx([{ kind: "iceShake", x: 0, y: 0, amp: 12, dur: 900 }]), 200));
      // ตัวเลข: เฉพาะคนที่ถูกดูด (ฉากไถลของ iceFx ทำให้ useStateDiffFx ข้ามตัวเลขของคนนั้น) — คนอื่นได้ตัวเลขจาก state diff อยู่แล้ว (กันขึ้นซ้ำ)
      const pulled = new Set(e.pulled || []);
      const fl = (e.hits || []).filter((h) => h && pulled.has(h.id)).map((h) => {
        const pos = h && h.at && Number.isFinite(h.at.x) ? h.at : h && posOf(h.id);
        return pos && h.dmg > 0 ? { kind: "float", x: pos.x, y: pos.y, text: `-${h.dmg | 0}`, size: big ? 34 : 28, hitIds: [h.id], z: lowQ ? 2.4 : 1.5 } : null;
      }).filter(Boolean);
      if (fl.length) timers.current.push(setTimeout(() => pushFx(fl), big ? 450 : 350));
    };
    socket.on("elemAura", onAura);
    socket.on("elemTouch", onTouch);
    socket.on("elemReact", onReact);
    socket.on("elemBomb", onBomb);
    socket.on("elemField", onField);
    socket.on("elemSeed", onSeed);
    // เกิดระหว่างคิดผลตีปกติ = เล่นตรงจังหวะปะทะ (server engine.boardFx/sfx → card.hitFx) — ไม่ไปเล่นใต้คลิปก่อนฉากตี
    hitFx.current.elemAura = onAura;
    hitFx.current.elemTouch = onTouch;
    hitFx.current.elemReact = onReact;
    hitFx.current.elemBomb = onBomb;
    hitFx.current.sfx = (f) => { if (f && f.sound) playSfx(f.sound, f.voice ? { voice: true } : undefined); };
    return () => { socket.off("elemAura", onAura); socket.off("elemTouch", onTouch); socket.off("elemReact", onReact); socket.off("elemBomb", onBomb); socket.off("elemField", onField); socket.off("elemSeed", onSeed); };
  }, [pushFx, look, lowQ]);
  // เฟิร์น: socket "fernFx" { kind: cast | boost | conceal | unveil | shield | empower | reset, at, id } → fernFx.js
  //  เสียงมาจาก server (engine.sfx ส่งพร้อมเหตุการณ์ — characters/fern.js) · conceal = เห็นเฉพาะเจ้าของ (กล้องไม่ตาม)
  useEffect(() => {
    const onFern = (e) => {
      const kind = e && FERN_EVENT_FX[e.kind];
      if (!kind || !e.at || !Number.isFinite(e.at.x) || !Number.isFinite(e.at.y)) return;
      const p = e.id != null ? playersRef.current.find((q) => q.id === e.id) : null;
      if (e.kind !== "conceal") look(e.at);
      pushFx([{ ...e, kind, x: e.at.x, y: e.at.y, size: p ? sizeOfP(p) : 1 }]);
    };
    socket.on("fernFx", onFern);
    return () => socket.off("fernFx", onFern);
  }, [pushFx, look]);

  // ขยายร่าง (Echo): { id, from, to, at, prev, pushed, smashed } — 1 → 2 = ทะลุออกจากกรอบหกเหลี่ยม · ขั้นต่อไป = แรงกระแทกรอบตัว
  //  ของที่พังตอนขยาย = ของแตก · กล้องตามตัว · จอสั่น
  useEffect(() => {
    const onGrow = (g) => {
      if (!g || !g.at || !Number.isFinite(g.at.x) || !Number.isFinite(g.at.y)) return;
      const p = (prevPlayers.current || {})[g.id];
      pushFx([{ kind: "grow", id: g.id, x: g.at.x, y: g.at.y, from: g.from | 0, to: g.to | 0, color: p && p.color }]);
      if (g.smashed && g.smashed.length) pushFx([{ kind: "smash", tiles: g.smashed }]);
      look({ x: g.at.x + ((g.to | 0) - 1) / 2, y: g.at.y + ((g.to | 0) - 1) / 2 });
      if (!lowQ && g.to > g.from) timers.current.push(setTimeout(() => setShake((n) => n + 1), g.from <= 1 ? 520 : 260));
      playSfx(g.to > g.from ? "attack" : "notificate");
    };
    const onSmash = (m) => {
      if (!m || !Array.isArray(m.tiles) || !m.tiles.length) return;
      pushFx([{ kind: "smash", tiles: m.tiles }]);
      if (!lowQ) setShake((n) => n + 1);
    };
    socket.on("growFx", onGrow);
    socket.on("smashFx", onSmash);
    return () => { socket.off("growFx", onGrow); socket.off("smashFx", onSmash); };
  }, [pushFx, look, lowQ]);
}
