// หน้าต่างปัดป้องด้วยแต้มการ์ด (server/parry.js · ผู้ใช้สั่ง 2026-12-07)
//  ซ้าย = การ์ดที่ศัตรูใช้โจมตี · ขวา = มือเรา (ใบที่แต้มมากกว่า = กดปัดได้ · ที่เหลือจาง) · รับดาเมจ (N / Esc) · หมดเวลา = ไม่ปัด
//  ParryWait = คนอื่นเห็นว่ากำลังรอใครปัด (ป้ายเล็กกลางบน)
import { useEffect, useState } from "react";
import "./parryAsk.css";

const FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };
const SHIELD = (
  <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 1 L22 5 V12 C22 19 12 25 12 25 C12 25 2 19 2 12 V5 Z" /></svg>
);

// แบบให้เลือก (พรีวิว ?pv=a|b|c · ผู้ใช้ 2026-12-07 "มีแบบอื่นให้เลือกไหม") — ยังไม่ตัดสิน
const PV = (typeof location !== "undefined" && new URLSearchParams(location.search).get("pv")) || "a";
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
  const value = Number(ask.value) || 0;
  const can = (c) => c && !c.special && (Number(c.value) || 0) > value;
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
  // ออกแบบใหม่ 2026-12-07 (ผู้ใช้: ไม่เอากล่อง ไม่เอาหัวลูกศร): จอมืดลงรอบนอก · การ์ดผู้ตี (รูปผู้ตีมุมการ์ด) | รอยฟันแดง | พัดมือเรา (ใบที่ปัดได้ยกขึ้น เรืองสีที่นั่ง)
  return (
    <div className="pra" role="dialog" aria-label="ปัดป้อง" data-pv={PV} data-sent={sent ? "true" : "false"} data-urgent={left <= 2 ? "true" : "false"}>
      <span className="pra-dim" aria-hidden="true" />
      <div className="pra-head">
        <span className="pra-shield" aria-hidden="true">{SHIELD}</span>
        <b className="pra-title">ปัดป้อง</b>
        {!isSelf && target && <span className="pra-for">{target.name}</span>}
        <span className="pra-sec" aria-label={`${left} วินาที`}><b>{left}</b></span>
      </div>
      <div className="pra-body">
        <div className="pra-atk">
          <span className="pra-card big" style={{ "--fill": FILL[ask.color] || "#10213f", "--ink": INK[ask.color] || "#fff" }}><b>{value || "–"}</b></span>
          <span className="pra-atk-face">{aImg ? <img src={aImg} alt="" draggable={false} /> : null}</span>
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
