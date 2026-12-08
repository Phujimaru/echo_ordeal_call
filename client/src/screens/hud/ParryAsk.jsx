// หน้าต่างปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้สั่ง 2026-12-07)
//  บน = การ์ดที่ศัตรูใช้โจมตี (เห็นแค่สี แต้มเป็น "?" — ผู้ใช้ 2026-12-07) · ล่าง = มือเรา (เลือกได้ทุกใบ · ไม่สูงกว่า = ปัดพลาด เสียการ์ด)
//  รับดาเมจ (N / Esc) · หมดเวลา = ไม่ปัด
//  ParryWait = คนอื่นเห็นว่ากำลังรอใครปัด (ป้ายเล็กกลางบน)
import { useEffect, useState } from "react";
import "./parryAsk.css";
import "./clockUpHud.css"; // ต้านพลังใช้หน้าตาหมากชนกัน (zd-*)

const FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };
const SHIELD = (
  <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 1 L22 5 V12 C22 19 12 25 12 25 C12 25 2 19 2 12 V5 Z" /></svg>
);

function useLeft(until) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 200);
    return () => clearInterval(t);
  }, [until]);
  return left;
}

export function ParryAsk({ ask, attacker, target, isSelf = true, cards = [], onAnswer }) {
  const left = useLeft(ask.until);
  const [sent, setSent] = useState(false);
  const can = (c) => c && !c.special; // ใบไหนก็เลือกได้ — server ตัดสินว่าสูงกว่าไหม
  const answer = (idx) => { if (sent) return; setSent(true); onAnswer && onAnswer(idx); };
  // ปุ่มลัด: N / Esc = รับดาเมจ · 1–9 = ใบที่ปัดได้ตามลำดับ
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.target?.tagName === "INPUT" || e.target?.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "n") { e.preventDefault(); answer(null); return; }
      const n = Number(k);
      if (n >= 1 && n <= 9) {
        const ok = cards.map((c, i) => (can(c) ? i : -1)).filter((i) => i >= 0);
        if (ok[n - 1] != null) { e.preventDefault(); answer(ok[n - 1]); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  let hot = 0;
  const n = cards.length, mid = (n - 1) / 2;
  const aImg = attacker ? attacker.img || (attacker.character && attacker.character.img) : null;
  // ออกแบบใหม่ 2026-12-07 (ผู้ใช้เลือกแบบ B ดวลแนวตั้ง · ไม่เอากล่อง/หัวลูกศร): จอมืดลงรอบนอก · การ์ดผู้ตีบน (รูปผู้ตีมุมการ์ด) / รอยฟันแดงแนวนอน / พัดมือเราล่าง (ใบที่ปัดได้ยกขึ้น เรืองสีที่นั่ง)
  return (
    <div className="pra" role="dialog" aria-label="ปัดป้อง" data-sent={sent ? "true" : "false"} data-urgent={left <= 2 ? "true" : "false"}>
      <span className="pra-dim" aria-hidden="true" />
      <div className="pra-head">
        <span className="pra-shield" aria-hidden="true">{SHIELD}</span>
        <b className="pra-title">ปัดป้อง</b>
        {!isSelf && target && <span className="pra-for">{target.name}</span>}
        <span className="pra-sec" aria-label={`${left} วินาที`}><b>{left}</b></span>
      </div>
      <div className="pra-body">
        <div className="pra-atk">
          <span className="pra-card big" style={{ "--fill": FILL[ask.color] || "#10213f", "--ink": INK[ask.color] || "#fff" }}><b>?</b></span>
          <span className="pra-atk-face">{aImg ? <img src={aImg} alt="" draggable={false} /> : null}</span>
          <small>{attacker ? attacker.name : ""}</small>
        </div>
        <span className="pra-slash" aria-hidden="true"><i /><i /></span>
        <div className="pra-hand">
          {cards.map((c, i) => {
            const ok = can(c) && !sent;
            const key = ok ? ++hot : null;
            const off = i - mid;
            return (
              <button key={i} type="button" className="pra-card" disabled={!ok} data-ok={can(c) ? "true" : "false"}
                style={{ "--fill": c.special ? "#10213f" : FILL[c.color] || "#fff", "--ink": c.special ? "#ffc531" : INK[c.color] || "#10213f", "--d": `${i * 40}ms`, "--r": `${off * 6}deg`, "--y": `${Math.abs(off) * 6}px` }}
                aria-label={`ปัดด้วย ${c.value}`} onClick={() => answer(i)}>
                <b>{c.special ? ({ king: "K", queen: "Q", joker: "J" }[c.special] || "?") : c.value}</b>
                {key && key <= 9 && <kbd className="hk" aria-hidden="true">{key}</kbd>}
              </button>
            );
          })}
        </div>
      </div>
      <button type="button" className="pra-no" disabled={sent} onClick={() => answer(null)}><b>รับดาเมจ</b><kbd className="hk" aria-hidden="true">N</kbd></button>
    </div>
  );
}

// คนอื่น: ป้ายรอ กลางบน (ผู้ใช้ 2026-12-07 ขอหน้าตาใหม่ — ชื่อ + "กำลังเลือกการ์ด") · รูปเป้าในหกเหลี่ยม · การ์ดเล็กสลับไปมา · วินาที
export function ParryWait({ ask, targets = [] }) {
  const left = useLeft(ask.until);
  const t = targets[0] || {};
  const img = t.img || (t.character && t.character.img) || null;
  return (
    <div className="prw" role="status" data-urgent={left <= 2 ? "true" : "false"}>
      <span className="prw-face" style={{ "--c": t.color || "#3ec5ff" }}>{img ? <img src={img} alt="" draggable={false} /> : null}</span>
      <span className="prw-tag">
        <b>{targets.map((q) => q.name).join(" · ")}</b>
        <span className="prw-sub">
          <span className="prw-shuffle" aria-hidden="true"><i /><i /><i /></span>
          กำลังเลือกการ์ด
        </span>
      </span>
      <span className="prw-sec"><b>{left}</b></span>
    </div>
  );
}

// ต้านพลัง (ผู้ใช้ 2026-12-08): แต้มปัดเท่าการ์ดผู้ตี = สองฝั่งกดรัว 3 วิ (คลิก/คีย์ใดก็ได้) · ซ้าย = ฝั่งปัด · ขวา = ผู้ตี
//  ใช้หน้าตาเดียวกับหมากชนกันของ Clock Up (clockUpHud.css zd-*) · คนอื่นดู · ผลค้างสั้นๆ แล้วปิด
export function ParryClash({ clash, players, myId, onMash }) {
  const [taps, setTaps] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [seen, setSeen] = useState(null); // seq ที่กำลังโชว์ (ผลจบแล้วค้างจน server ล้าง)
  const seq = clash ? clash.seq : null;
  useEffect(() => { if (seq != null && seq !== seen) { setSeen(seq); setTaps(0); } }, [seq, seen]);
  const done = !!(clash && clash.done);
  const tie0 = clash && clash.ties && clash.ties[0];
  const mine = !!clash && !done && (clash.aHold === myId || (clash.ties || []).some((t) => t.holderId === myId));
  useEffect(() => {
    if (!clash || done) return undefined;
    const id = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(id);
  }, [clash, done]);
  useEffect(() => {
    if (!mine) return undefined;
    const onKey = (e) => { if (e.repeat) return; e.preventDefault(); setTaps((n) => n + 1); onMash(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mine, onMash]);
  if (!clash || !tie0) return null;
  const byId = (id) => (players || []).find((p) => p.id === id) || null;
  const def = byId(tie0.targetId), atk = byId(clash.attackerId);
  const left = Math.max(0, Math.min(1, (clash.until - now) / 3000));
  const res = clash.result || null;
  const defWin = done && clash.win && clash.win[tie0.targetId];
  const side = (p, k, holder, win) => (
    <section className={`zd-side zd-${k} ${done ? (win ? "win" : "lose") : ""} ${holder === myId ? "me" : ""}`}>
      <div className="zd-art">{p && <img src={p.character?.cover || p.img} alt="" draggable={false} />}</div>
      <div className="zd-name">{p?.name || ""}</div>
      {res && <div className="zd-count">{res[holder] ?? 0}</div>}
    </section>
  );
  return (
    <div className="zd-root pc-clash">
      {side(def, "a", tie0.holderId, defWin)}
      {side(atk, "b", clash.aHold, done && !defWin)}
      <div className="zd-flash" key={clash.seq} />
      <div className="pc-title">{done ? (defWin ? "ปัดป้อง!" : "โดนเต็ม!") : "ต้านพลัง!"}</div>
      {!done && <div className="zd-bar"><i style={{ transform: `scaleX(${left})` }} /></div>}
      {mine && (
        <button type="button" className="zd-mash" onPointerDown={(e) => { e.preventDefault(); setTaps((n) => n + 1); onMash(); }}>
          <span key={taps} className="zd-mash-ring" />
          <b>{taps}</b>
        </button>
      )}
    </div>
  );
}
