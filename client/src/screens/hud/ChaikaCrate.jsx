// ไจกะ ทราบัน — แผงลังเพลิง (โลงศพบรรจุกระสุนเวทย์ 7 ช่อง · characters/chaika.js · GRID_PLAN §7.48)
//  เปิดจากช่องสกิลรอง (ร่ายเวทย์) หรือท่าไม้ตาย (ลังเพลิง) — จอคอม/แท็บเล็ตเท่านั้น
//  กระสุนในลัง = กดบรรจุ (ร่ายเวทย์) · ช่องว่าง = กดสร้าง (ลังเพลิง) · นัดสำรอง = กดบรรจุ 0 แต้ม · ห้องกระสุนด้านบน = นัดที่บรรจุอยู่
//  ไม่มีข้อความอธิบาย (กฎผู้ใช้) — ชื่อ ตัวเลข ไอคอน · ชี้ค้าง = คำอธิบายกระสุน (desc ของตัวเลือก)
import { useEffect, useRef, useState } from "react";
import { clickSound } from "../../audio";
import "./chaikaCrate.css";

// สีเรืองของแต่ละกระสุน (r,g,b) — ตรงกับ chaikaFx.js
const BULLET_TONE = {
  ripper: "168,92,255", blinder: "255,232,140", locator: "214,232,255", boiler: "255,128,48",
  slugger: "196,156,104", commander: "112,240,206", intruder: "150,236,82",
};
const ORDER = ["ripper", "blinder", "locator", "boiler", "slugger", "commander", "intruder"];

function Cartridge({ k, icon, size = "md", ghost = false }) {
  return (
    <span className="ck-round" data-size={size} data-ghost={ghost ? "true" : "false"} style={{ "--tone": BULLET_TONE[k] || "255,255,255" }}>
      <span className="ck-tip" />
      <span className="ck-rune">{icon}</span>
      <span className="ck-case" />
      <span className="ck-rim" />
    </span>
  );
}

export default function ChaikaCrate({ chaika, loadChoices = [], craftChoices = [], points = 0, isOk = () => true, canLoad, canCraft, unloadAct, bloodAct, onLoad, onCraft, onUnload, onBlood, onClose }) {
  const c = chaika || {};
  const crate = new Set(c.crate || []);
  const [hover, setHover] = useState(null);
  const [fly, setFly] = useState(null); // { k, seq } — นัดที่เพิ่งกดบรรจุ (ลอยขึ้นห้องกระสุน)
  const seq = useRef(0);
  const byKey = (list, k) => list.find((x) => x.key === k) || null;
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const onCtx = (e) => { e.preventDefault(); onClose(); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("contextmenu", onCtx);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("contextmenu", onCtx); };
  }, [onClose]);
  const tip = hover ? byKey(loadChoices, hover) || byKey(craftChoices, hover) : null;
  const load = (k) => {
    const ch = byKey(loadChoices, k);
    if (!canLoad || !ch || ch.locked || !isOk(ch)) return;
    clickSound();
    seq.current += 1;
    setFly({ k, seq: seq.current });
    setTimeout(() => onLoad(ch), 420);
  };
  const craft = (k) => {
    const ch = byKey(craftChoices, k);
    if (!canCraft || !ch || ch.locked || !isOk(ch)) return;
    clickSound();
    onCraft(ch);
  };
  const loaded = c.loaded || (fly && fly.k) || null;
  const iconOf = (k) => (byKey(loadChoices, k) || byKey(craftChoices, k) || {}).icon;
  const nameOf = (k) => (byKey(loadChoices, k) || byKey(craftChoices, k) || {}).name;
  return (
    <div className="ck-panel" onClick={() => { clickSound(); onClose(); }}>
      <div className="ck-in" onClick={(e) => e.stopPropagation()}>
        {/* ห้องกระสุน · นัดสำรอง · แต้ม · จ่ายด้วยเลือด */}
        <div className="ck-top">
          <div className="ck-chamber" data-on={loaded ? "true" : "false"} style={{ "--tone": loaded ? BULLET_TONE[loaded] : "120,120,140" }}>
            <span className="ck-barrel" />
            {loaded && <span key={fly ? fly.seq : "c"} className="ck-chamber-round" data-fly={fly ? "true" : "false"}><Cartridge k={loaded} icon={iconOf(loaded)} size="lg" /></span>}
            {loaded && <span className="ck-chamber-name">{nameOf(loaded)}</span>}
            {c.loaded && unloadAct && (
              <button type="button" className="ck-mini" disabled={!!unloadAct.disabled} onClick={() => { clickSound(); onUnload(); }} aria-label={unloadAct.name}>📦</button>
            )}
          </div>
          <button
            type="button" className="ck-reserve" data-on={c.reserve ? "true" : "false"}
            disabled={!c.reserve || !canLoad || !!c.loaded}
            onMouseEnter={() => c.reserve && setHover(c.reserve)} onMouseLeave={() => setHover(null)}
            onClick={() => c.reserve && load(c.reserve)}
          >
            {c.reserve ? <Cartridge k={c.reserve} icon={iconOf(c.reserve)} size="sm" /> : <span className="ck-reserve-empty" />}
            {c.reserve && <span className="ck-badge">◆0</span>}
          </button>
          <span className="ck-sp">◆{points < 0 ? "?" : points}</span>
          {bloodAct && (
            <button type="button" className="ck-blood" data-on={bloodAct.on ? "true" : "false"} onClick={() => { clickSound(); onBlood(); }} aria-label={bloodAct.name}>🩸</button>
          )}
        </div>

        {/* โลงศพ: ฝาเปิด · ซับในกำมะหยี่ · 7 ช่องกระสุน */}
        <div className="ck-coffin">
          <div className="ck-lid" />
          <div className="ck-body">
            <span className="ck-lamp" />
            <div className="ck-slots">
              {ORDER.map((k, i) => {
                const has = crate.has(k);
                const lc = byKey(loadChoices, k), cc = byKey(craftChoices, k);
                const okLoad = has && canLoad && lc && !lc.locked && isOk(lc);
                const okCraft = !has && canCraft && cc && !cc.locked && isOk(cc);
                const flying = fly && fly.k === k;
                return (
                  <button
                    type="button" key={k} className="ck-slot"
                    data-has={has && !flying ? "true" : "false"} data-ok={okLoad || okCraft ? "true" : "false"}
                    style={{ "--tone": BULLET_TONE[k], "--i": i }}
                    onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)}
                    onClick={() => (has ? load(k) : craft(k))}
                  >
                    <span className="ck-recess" />
                    {has && !flying ? <Cartridge k={k} icon={iconOf(k)} /> : <Cartridge k={k} icon={iconOf(k)} ghost />}
                    <span className="ck-plate">{nameOf(k) ? nameOf(k).replace(/^The /, "") : ""}</span>
                    {has && lc && <span className="ck-badge">{lc.cost > 0 ? `◆${lc.cost}` : "◆0"}{lc.payable && ((points >= 0 && points < lc.cost) || bloodAct?.on) ? " 🩸" : ""}</span>}
                    {!has && <span className="ck-badge ck-badge-blood">🩸1</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        {tip && tip.desc && (
          <div className="ck-tip-box" style={{ "--tone": BULLET_TONE[tip.key] || "255,255,255" }}>
            <b>{tip.icon} {tip.name}</b>
            <span>{tip.desc}</span>
          </div>
        )}
      </div>
    </div>
  );
}
