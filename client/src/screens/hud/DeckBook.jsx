// สมุดการ์ดกองกลาง แบบใหม่ (จอคอม · ผู้ใช้ 2026-12-07 "ไม่เอากล่องเหลี่ยมๆธรรมดา")
//  แผ่นเฉียงซ้อนชั้นแบบแผงตัวเรา (PersonaPanel) · การ์ดแยกแถวตามสี + แถวการ์ดพิเศษ · ป้ายหน้าแถว = ใบที่เหลือในกองของสีนั้น
//  ใบที่จั่วไปแล้ว (อยู่ในมือ/กองทิ้ง) = จางยุบลง · มือถือยังใช้ DeckLedgerModal เดิม (BoardBits.jsx)
import { useEffect } from "react";
import "./deckBook.css";

const SUITS = [
  { key: "red", fill: "#e8344a" },
  { key: "blue", fill: "#2f8cf0" },
  { key: "yellow", fill: "#ffc531" },
  { key: "green", fill: "#22c07a" },
];
const SPECIAL = { king: "K", queen: "Q", joker: "🃏" };

export default function DeckBook({ ledger = [], deckCount, discardCount, onClose }) {
  useEffect(() => {
    const on = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [onClose]);
  const left = Number.isFinite(deckCount) ? deckCount : ledger.filter((c) => !c.drawn).length;
  const total = ledger.length;
  const rows = SUITS.map((s) => ({ ...s, cards: ledger.filter((c) => !c.special && c.color === s.key).sort((a, b) => a.value - b.value) }));
  const specials = ledger.filter((c) => c.special);
  let n = 0; // ลำดับเด้งเข้า
  return (
    <div className="dkb-modal" onClick={onClose}>
      <div className="dkb" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="กองการ์ด">
        <span className="dkb-back" aria-hidden="true" />
        <span className="dkb-slab" aria-hidden="true" />

        <header className="dkb-head">
          <h2 className="dkb-title"><span>กองการ์ด</span></h2>
          <div className="dkb-stat">
            <small>กองกลาง</small>
            <b>{left}</b><i>/{total}</i>
          </div>
          {Number.isFinite(discardCount) && (
            <div className="dkb-stat dkb-stat-discard">
              <small>กองทิ้ง</small>
              <b>{discardCount}</b>
            </div>
          )}
        </header>
        <button type="button" className="dkb-close" aria-label="ปิด" onClick={onClose}><span>✕</span></button>

        <div className="dkb-rows">
          {rows.map((r) => {
            const rest = r.cards.filter((c) => !c.drawn).length;
            return (
              <div key={r.key} className="dkb-row" style={{ "--suit": r.fill }}>
                <span className="dkb-tag" data-out={rest === 0 ? "true" : "false"} title={`เหลือ ${rest}/${r.cards.length}`}>
                  <b>{rest}</b><i>/{r.cards.length}</i>
                </span>
                <div className="dkb-cards">
                  {r.cards.map((c) => {
                    const d = n++;
                    return (
                      <span key={`${c.color}${c.value}`} className="dkb-card" data-drawn={c.drawn ? "true" : "false"} style={{ "--d": d, "--t": `${(c.value % 2 ? -1 : 1) * 2}deg` }}>
                        <em>{c.value}</em><small>{c.value}</small>
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {specials.length > 0 && (
            <div className="dkb-row dkb-row-sp" style={{ "--suit": "#10213f" }}>
              <span className="dkb-tag dkb-tag-sp" aria-hidden="true">✦</span>
              <div className="dkb-cards">
                {specials.map((c) => {
                  const d = n++;
                  return (
                    <span key={c.special} className="dkb-card dkb-card-sp" data-k={c.special} data-drawn={c.drawn ? "true" : "false"} style={{ "--d": d, "--t": "-2deg" }}>
                      <em>{SPECIAL[c.special] || "?"}</em>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
