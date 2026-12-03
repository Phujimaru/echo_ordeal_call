// เคนซากิ คาซุมะ — ช่องสกิลรองเฉพาะตัว (Blay Rouzer) + แผงเลือกการ์ด — จอคอม/แท็บเล็ต (GRID_PLAN §7.19)
//  me.kazuma = { blade, hand: [{ k, n }], combo, picksLeft, picksMax, maxTypes, armed, metal, king, kingLeft, fusion, canEvolve } · การ์ด 9 ใบ (ร่าง King 16 ใบ) = skill.choices จาก server
//  (choices: { key, name, img, cost, count, locked, desc }) · ชี้ค้าง = คำอธิบายการ์ด (c.desc — กฎผู้ใช้ 2026-10-19) · ไม่มีข้อความอื่น
//  กดการ์ด = ใช้แต้มทันที (socket useSkill tier "secondary" form) · แผงไม่ปิดเอง เลือกต่อได้จนครบ 3 ใบ · Esc / คลิกนอก / คลิกขวา = ปิด
import { useEffect, useRef, useState } from "react";
import { clickSound } from "../../audio";
import { RouzeAbsorber } from "./RouzeAbsorber";
import "./bladeRouzer.css";

export { EvolutionScene } from "./RouzeAbsorber";

const COMBO_NAME = {
  blast: "Lightning Blast", slash: "Lightning Slash", sonic: "Lightning Sonic",
  straight: "Straight Flush", four: "Four Card", royal: "Royal Straight Flush",
};
const PICKS = 3;

function Pips({ left, max = PICKS }) {
  return (
    <span className="kz-pips" aria-label={`${left}/${max}`}>
      {Array.from({ length: max }, (_, i) => <span key={i} data-on={i < left ? "true" : "false"} />)}
    </span>
  );
}

// ช่องสกิลรองบนแผงล่าง: ถาดการ์ดของ Blay Rouzer — การ์ดในกองเรียงพัด (สูงสุด 3 ชนิด) · ×n · เลือกได้อีกกี่ใบ · ครบสูตร = เรืองทอง
export function BladeRouzerSlot({ kazuma, skill, disabled, onOpen }) {
  const k = kazuma || {};
  const hand = k.hand || [];
  // ร่าง King ไม่จำกัดชนิด: ถาดโชว์ 3 ชนิดล่าสุด
  const shown = k.king ? hand.slice(-3) : hand;
  const slots = Array.from({ length: k.maxTypes || 3 }, (_, i) => shown[i] || null);
  const imgOf = (key) => (skill?.choices || []).find((c) => c.key === key)?.img;
  const usable = !disabled;
  return (
    <button
      type="button"
      className="hud-skill kz-slot"
      data-tier="secondary"
      data-state={usable ? "ready" : "off"}
      data-combo={k.combo || undefined}
      data-blade={k.blade ? "true" : "false"}
      data-king={k.king ? "true" : "false"}
      disabled={!usable}
      onClick={() => usable && onOpen()}
    >
      <span className="kz-tray">
        <span className="kz-tray-spade" aria-hidden="true">♠</span>
        <span className="kz-fan">
          {slots.map((c, i) => (
            <span key={i} className="kz-fan-card" data-i={i} data-empty={c ? "false" : "true"}>
              {c ? <img src={imgOf(c.k)} alt="" draggable={false} /> : <span className="kz-fan-blank">♠</span>}
              {c && c.n > 1 && <span className="kz-count">×{c.n}</span>}
            </span>
          ))}
        </span>
        {k.blade && <Pips left={k.picksLeft ?? PICKS} max={k.picksMax || PICKS} />}
        {k.blade && !k.kingUsed && <span className="kz-fusion" data-full={k.canEvolve ? "true" : "false"}>{k.fusion || 0}/{k.fusionNeed || 5}</span>}
        {k.king && <span className="kz-fusion" data-full="true">👑{k.kingLeft}</span>}
      </span>
      <span className="hud-skill-label">
        <span className="hud-skill-tier">รอง</span>
        <span className="hud-skill-name">{k.combo ? COMBO_NAME[k.combo] : k.king ? "การ์ด" : skill?.name || "Blay Rouzer"}</span>
      </span>
      {skill && <span className="hud-skill-cost">{skill.choices?.[0]?.cost ?? skill.cost} แต้ม</span>}
    </button>
  );
}

// แผงเลือกการ์ด: ถาด 3 ช่องด้านบน (กองปัจจุบัน + ชื่อท่าที่ผสมได้) · การ์ด 9 ใบเรียงเป็นพัดด้านล่าง
export function BladeRouzerPanel({ kazuma, choices = [], points = 0, isOk = () => true, onPick, onClose }) {
  const k = kazuma || {};
  const hand = k.hand || [];
  const slots = Array.from({ length: k.maxTypes || 3 }, (_, i) => hand[i] || null);
  const [hover, setHover] = useState(null);
  const [swipe, setSwipe] = useState(null); // { key, seq } — การ์ดที่เพิ่งรูด (เล่นภาพรูดผ่าน)
  const seq = useRef(0);
  const tip = choices.find((c) => c.key === hover && c.desc);
  const imgOf = (key) => choices.find((c) => c.key === key)?.img;
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const onCtx = (e) => { e.preventDefault(); onClose(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("contextmenu", onCtx);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("contextmenu", onCtx); };
  }, [onClose]);
  useEffect(() => {
    if (!swipe) return undefined;
    const t = setTimeout(() => setSwipe((s) => (s && s.seq === swipe.seq ? null : s)), 700);
    return () => clearTimeout(t);
  }, [swipe]);
  const mid = (choices.length - 1) / 2;
  const king = !!k.king;
  const swiped = king && swipe ? choices.find((c) => c.key === swipe.key) : null;
  return (
    <div className="kz-panel" data-king={king ? "true" : "false"} onClick={() => { clickSound(); onClose(); }}>
      <div className="kz-panel-in" onClick={(e) => e.stopPropagation()}>
        <div className="kz-head">
          {!king && <span className="kz-title">Blay Rouzer</span>}
          {!king && <Pips left={k.picksLeft ?? PICKS} max={k.picksMax || PICKS} />}
          <span className="kz-sp">◆{points < 0 ? "?" : points}</span>
        </div>
        {king ? (
          <div className="kz-king-top">
            <div className="kz-king-device" data-combo={k.combo || undefined}>
              <RouzeAbsorber screen="king" />
              {swiped && <img key={swipe.seq} className="kz-king-swipe" src={swiped.img} alt="" draggable={false} />}
            </div>
            <div className="kz-king-hand">
              {hand.map((c) => (
                <div key={c.k} className="kz-slotcard" data-empty="false">
                  <img src={imgOf(c.k)} alt="" draggable={false} />
                  {c.n > 1 && <span className="kz-count">×{c.n}</span>}
                </div>
              ))}
              <div className="kz-king-combo">{k.combo ? COMBO_NAME[k.combo] : ""}</div>
            </div>
          </div>
        ) : (
          <div className="kz-rouzer" data-combo={k.combo || undefined}>
            {slots.map((c, i) => (
              <div key={i} className="kz-slotcard" data-empty={c ? "false" : "true"}>
                {c ? <img src={imgOf(c.k)} alt="" draggable={false} /> : <span className="kz-slotcard-blank">♠</span>}
                {c && <span className="kz-count kz-count-lg">×{c.n}</span>}
              </div>
            ))}
            <div className="kz-combo" data-on={k.combo ? "true" : "false"}>{k.combo ? COMBO_NAME[k.combo] : ""}</div>
          </div>
        )}
        <div className="kz-deck">
          {choices.map((c, i) => {
            const ok = isOk(c);
            const d = i - mid;
            const swiping = swipe && swipe.key === c.key;
            return (
              <div
                key={c.key}
                className="kz-deck-slot"
                style={{ "--rot": `${d * 4.2}deg`, "--lift": `${Math.abs(d) * Math.abs(d) * 3.2}px`, zIndex: hover === c.key ? 30 : 10 - Math.abs(Math.round(d)) }}
                onMouseEnter={() => setHover(c.key)}
                onMouseLeave={() => setHover((h) => (h === c.key ? null : h))}
              >
                <button
                  type="button"
                  className="kz-card"
                  data-ok={ok ? "true" : "false"}
                  data-swipe={swiping ? "true" : "false"}
                  key={swiping ? `s${swipe.seq}` : "idle"}
                  disabled={!ok}
                  onClick={() => {
                    if (!ok) return;
                    seq.current += 1;
                    setSwipe({ key: c.key, seq: seq.current });
                    onPick(c);
                  }}
                >
                  <img src={c.img} alt={c.name} draggable={false} />
                  {(c.count || 0) > 0 && <span className="kz-count">×{c.count}</span>}
                  <span className="kz-cost">◆{c.cost}</span>
                </button>
              </div>
            );
          })}
        </div>
        <div className="kz-tip" data-on={tip ? "true" : "false"} aria-live="polite">{tip ? tip.desc : ""}</div>
      </div>
    </div>
  );
}
