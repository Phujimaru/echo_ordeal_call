// ต้านพลัง (ผู้ใช้ 2026-12-08): ปัดด้วยการ์ดแต้มเท่ากับการ์ดผู้ตี = สองฝั่งกดรัว 3 วิ (คลิก/คีย์ใดก็ได้)
//  ผลจาก server/parry.js clashPublic: { seq, until, value, aColor, attackerId, aHold, ties[{targetId, holderId, color}], live{id:n}, done, result, win }
//  ภาษาภาพเดียวกับหน้าต่างปัด (parryAsk.css): ตัวเอียงหนา เงาหมึกทึบ หกเหลี่ยม แถบเฉียง — ไม่มีแสงเรือง/โปร่งใส/กล่อง/หัวลูกศร
//  variant "card" = การ์ดสองใบดันกันกลางจอ (จอมืดรอบนอก) · "strip" = แถบเฉียงล่างจอ กระดานยังเห็น
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSfx } from "../../audio";
import "./parryClash.css";
import { standeeOf, standeeFrames } from "../../board/standeeOf";

const FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const TOTAL_MS = 3000;

function Hex({ p, cls }) {
  return (
    <span className={`pcx-hex ${cls || ""}`}>
      {p && <img src={p.character?.cover || p.img} alt="" draggable={false} />}
    </span>
  );
}

// หมากของผู้เล่น: ภาพตัวเต็ม (ตัวละครที่ใช้ภาพแทนหมาก — board/standeeOf.js) หรือหมากหกเหลี่ยมขอบสีที่นั่ง (แบบบนกระดาน)
function Piece({ p }) {
  const st = standeeOf(p);
  if (st) {
    const fr = standeeFrames(p);
    return fr > 1
      ? <span className="pcx-standee sheet" style={{ backgroundImage: `url("${st}")`, backgroundSize: `${fr * 100}% 100%` }} />
      : <img className="pcx-standee" src={st} alt="" draggable={false} />;
  }
  return (
    <span className="pcx-piece" style={{ "--seat": p?.color || "#3ec5ff" }}>
      {p && !p.masked && <img src={p.img || p.character?.cover} alt="" draggable={false} />}
    </span>
  );
}

// วาดที่ body (portal) — กล่องแม่ใน Game.jsx เป็น stacking context z-index 1 ทำให้ HUD ทับฉาก
export default function ParryClash(props) {
  const el = <ParryClashView {...props} />;
  return typeof document !== "undefined" ? createPortal(el, document.body) : el;
}
function ParryClashView({ clash, players, myId, onMash, variant = "card" }) {
  const [taps, setTaps] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [seen, setSeen] = useState(null);
  const seq = clash ? clash.seq : null;
  useEffect(() => { if (seq != null && seq !== seen) { setSeen(seq); setTaps(0); } }, [seq, seen]);
  const done = !!(clash && clash.done);
  const tie = clash && clash.ties && clash.ties[0];
  const mine = !!clash && !done && (clash.aHold === myId || (clash.ties || []).some((t) => t.holderId === myId));
  useEffect(() => {
    if (!clash || done) return undefined;
    const id = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(id);
  }, [clash, done]);
  useEffect(() => {
    if (!mine) return undefined;
    const onKey = (e) => { if (e.repeat) return; e.preventDefault(); setTaps((n) => n + 1); playSfx("ui_tick", { gain: 0.55 }); onMash(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mine, onMash]);
  // ผลออก (ทุกคนที่ดูได้ยิน): หมากผู้แพ้ถูกกระแทกปลิว + ปัดได้ = เสียงปัดป้องสำเร็จ
  const doneSeq = done ? seq : null, defWon = !!(done && clash.win && tie && clash.win[tie.targetId]);
  useEffect(() => {
    if (doneSeq == null) return;
    playSfx("attack");
    if (defWon) playSfx("parry_success");
  }, [doneSeq]); // eslint-disable-line react-hooks/exhaustive-deps
  // ทุกครั้งที่ใครกด: ฉากกระตุก (สุ่มทิศ) + เสียงดาบเสียดกัน (ไม่ถี่กว่า 110ms)
  const arenaRef = useRef(null), lastSnd = useRef(0);
  const total = clash && !done ? Object.values(clash.live || {}).reduce((x, y) => x + y, 0) + taps : 0;
  useEffect(() => {
    if (done || !total) return;
    const el = arenaRef.current;
    if (el && el.animate) {
      const dx = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 5), dy = (Math.random() - 0.5) * 8;
      el.animate([{ translate: "0 0" }, { translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 110, easing: "ease-out" });
    }
    const t = Date.now();
    if (t - lastSnd.current > 110) { lastSnd.current = t; playSfx("attack", { gain: 0.32 + Math.random() * 0.15 }); }
  }, [total, done]);
  if (!clash || !tie) return null;

  const byId = (id) => (players || []).find((p) => p.id === id) || null;
  const atk = byId(clash.attackerId), def = byId(tie.targetId);
  const counts = done ? clash.result || {} : clash.live || {};
  // ฝั่งเราเห็นจำนวนกดของตัวเองทันที (ไม่ต้องรอ state รอบถัดไป)
  const cA = Math.max(counts[clash.aHold] || 0, clash.aHold === myId ? taps : 0);
  const cD = Math.max(counts[tie.holderId] || 0, tie.holderId === myId ? taps : 0);
  const share = cA + cD > 0 ? cD / (cA + cD) : 0.5; // ฝั่งปัด (ขวา) ดันได้แค่ไหน 0..1
  const push = (share - 0.5) * 2; // -1 = ผู้ตีดันสุด · +1 = ผู้ปัดดันสุด
  const defWin = done && clash.win && clash.win[tie.targetId];
  const sec = Math.max(0, Math.ceil((clash.until - now) / 1000));
  const left = Math.max(0, Math.min(1, (clash.until - now) / TOTAL_MS));
  const winner = done ? (defWin ? def : atk) : null;
  const title = done ? `${winner?.name || ""} ชนะ!` : "ต้านพลัง!";
  const state = done ? (defWin ? "def" : "atk") : "live";
  const mash = mine && (
    <button type="button" className="pcx-mash" onPointerDown={(e) => { e.preventDefault(); setTaps((n) => n + 1); playSfx("ui_tick", { gain: 0.55 }); onMash(); }} aria-label="กดรัว">
      <span key={taps} className="pcx-mash-ring" />
      <b>{taps}</b>
    </button>
  );
  const gauge = (
    <div className="pcx-gauge" style={{ "--share": share }}>
      <i className="pcx-gauge-a" />
      <i className="pcx-gauge-d" />
      <span className="pcx-gauge-mark" />
      <b className="pcx-n pcx-n-a">{cA}</b>
      <b className="pcx-n pcx-n-d">{cD}</b>
    </div>
  );

  if (variant === "strip") {
    return (
      <div className="pcx pcx-strip" data-state={state} key={clash.seq}>
        <div className="pcx-strip-head">
          <span className="pcx-title">{title}</span>
          <span className="pcx-tie"><b>{clash.value}</b><i>=</i><b>{clash.value}</b></span>
          {!done && <span className="pcx-sec"><b>{sec}</b></span>}
        </div>
        <div className="pcx-strip-bar">
          <Hex p={atk} cls="atk" />
          <span className="pcx-name atk">{atk?.name || ""}</span>
          {gauge}
          <span className="pcx-name def">{def?.name || ""}</span>
          <Hex p={def} cls="def" />
        </div>
        {!done && <div className="pcx-time"><i style={{ transform: `scaleX(${left})` }} /></div>}
        {mash}
      </div>
    );
  }

  // ฉากมีน้ำหนัก: ง้าง → พุ่งชน (จอสั่น + คลื่นกระแทก) · กดแต่ละที = ฝั่งนั้นกระแทกดันไปข้างหน้า (key ตามจำนวนกด เล่นใหม่ทุกครั้ง)
  //  ผล: ภาพหยุดแวบ + แฟลชขาว → ผู้ชนะกระแทกผ่าน ผู้แพ้ถูกยุบแล้วปลิวหมุนหลุดจอ (เงาตามหลัง 2 ชั้น) · เศษกระเด็น · ชื่อผู้ชนะตอกลง
  const loserSide = done ? (defWin ? "atk" : "def") : null;
  const side = (k, p, color, count) => (
    <div className={`pcx-side ${k}`}>
      {loserSide === k && <><div className="pcx-ghost g2"><Piece p={p} /></div><div className="pcx-ghost g1"><Piece p={p} /></div></>}
      <div className="pcx-body" key={done ? "end" : `n${count}`}>
        <span className="pcx-shadow" />
        <Piece p={p} />
      </div>
      <span className="pcx-mini" style={{ "--fill": FILL[color] || "#9aa6b8" }}><b>{clash.value}</b></span>
      <span className={`pcx-name ${k}`}>{p?.name || ""}</span>
    </div>
  );
  return (
    <div className="pcx pcx-card" data-state={state} key={clash.seq} style={{ "--push": push }}>
      <div className="pcx-dim" />
      <div className="pcx-quake" key={done ? "q-end" : "q-in"}>
        <div className="pcx-head">
          <span className="pcx-title" key={title}>{title}</span>
          {!done && <span className="pcx-sec"><b>{sec}</b></span>}
        </div>
        <div className="pcx-floor" />
        <div className="pcx-arena" ref={arenaRef}>
          {side("atk", atk, clash.aColor, cA)}
          <div className="pcx-impact" key={done ? "i-end" : `i${cA + cD}`}>
            <span className="pcx-star" /><i /><i /><i />
            {!done && <span className="pcx-burst">{Array.from({ length: 10 }, (_, i) => <b key={i} style={{ "--a": `${i * 36 + (total % 3) * 12}deg`, "--d": `${70 + (i % 4) * 34}px` }} />)}</span>}
          </div>
          {!done && <div className="pcx-sparks">{Array.from({ length: 22 }, (_, i) => <b key={i} style={{ "--a": `${(i * 61) % 360}deg`, "--d": `${90 + (i * 37) % 150}px`, "--t": `${0.32 + (i % 5) * 0.07}s`, "--w": `-${(i * 0.083).toFixed(2)}s` }} />)}</div>}
          {side("def", def, tie.color, cD)}
        </div>
        <div className="pcx-wave" key={done ? "w-end" : "w-in"} />
        {done && <div className="pcx-shards">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--a": `${i * 40 + (loserSide === "atk" ? 120 : -60)}deg`, "--d": `${140 + (i % 3) * 70}px` }} />)}</div>}
        {gauge}
        {!done && <div className="pcx-time"><i style={{ transform: `scaleX(${left})` }} /></div>}
      </div>
      {done && <div className="pcx-flash" />}
      {mash}
    </div>
  );
}
