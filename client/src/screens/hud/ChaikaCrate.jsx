// ไจกะ ทราบัน — แผงลังเพลิง + ช่องสกิลลังเพลิงบน HUD (characters/chaika.js · GRID_PLAN §7.48)
//  แผง: โลงศพเปิดฝา 2 ชั้น × 7 ช่อง (กระสุนเวทย์ 14 แบบ) + หีบอาวุธสังหารเทพ (Annihilator / Meraviglios — ล็อกจนเปิดโหมด)
//   กระสุนในลัง = กดบรรจุ (ร่ายเวทย์) · ช่องว่าง = กดสร้าง (ลังเพลิง) · นัดสำรอง = กดบรรจุ 0 แต้ม · ห้องกระสุนด้านบน = นัดที่บรรจุอยู่
//  ช่องสกิล (ChaikaCoffinSlot): โลงศพย่อส่วนแทนหกเหลี่ยม — ฝาฉลุ + แถวกระสุนจริงในลัง (เรืองตามธาตุ) + ตัวนับ · โหมดเทพ = ขอบทองแดงเรือง
//  ไม่มีข้อความอธิบาย (กฎผู้ใช้) — ชื่อ ตัวเลข ไอคอน · ชี้ค้าง = คำอธิบายกระสุน (desc ของตัวเลือก) · จอคอม/แท็บเล็ตเท่านั้น
import { useEffect, useRef, useState } from "react";
import { clickSound } from "../../audio";
import "./chaikaCrate.css";

// สีเรืองของแต่ละกระสุน (r,g,b) — ตรงกับ chaikaFx.js
const BULLET_TONE = {
  ripper: "168,92,255", blinder: "255,232,140", locator: "214,232,255", boiler: "255,128,48",
  slugger: "196,156,104", commander: "112,240,206", intruder: "150,236,82",
  breaker: "150,226,255", silencer: "170,176,196", burner: "255,96,40", tornado: "120,255,214",
  tenseair: "200,248,255", buster: "255,170,60", concealer: "200,190,255",
  annihilator: "255,200,90", meraviglios: "236,210,255",
};
const ROW_A = ["ripper", "boiler", "slugger", "commander", "intruder", "breaker", "burner"]; // ยิงแทนตีปกติ
const ROW_B = ["tenseair", "blinder", "locator", "silencer", "concealer", "tornado", "buster"]; // Tense Air + ยิงจากปุ่ม (เลือกจุด)
const GOD = ["annihilator", "meraviglios"];
const ALL = [...ROW_A, ...ROW_B, ...GOD];

function Cartridge({ k, icon, size = "md", ghost = false }) {
  return (
    <span className="ck-round" data-size={size} data-ghost={ghost ? "true" : "false"} data-god={GOD.includes(k) ? "true" : "false"} style={{ "--tone": BULLET_TONE[k] || "255,255,255" }}>
      <span className="ck-tip" />
      <span className="ck-rune">{icon}</span>
      <span className="ck-case" />
      <span className="ck-rim" />
    </span>
  );
}

// ---------- ช่องสกิลลังเพลิงบน HUD ----------
export function ChaikaCoffinSlot({ chaika, skill, disabled, onOpen }) {
  const c = chaika || {};
  const crate = new Set(c.crate || []);
  const have = ALL.filter((k) => crate.has(k) && !GOD.includes(k)).length;
  const usable = !disabled;
  return (
    <button
      type="button" className="hud-skill ck-slotbtn" data-tier="ultimate" data-state={usable ? "ready" : "off"}
      data-god={c.god ? "true" : "false"} disabled={!usable} onClick={() => usable && onOpen()}
    >
      <span className="ck-mini-coffin">
        <span className="ck-mc-lid" />
        <span className="ck-mc-cross" aria-hidden="true" />
        <span className="ck-mc-rows">
          {[ROW_A, ROW_B].map((row, r) => (
            <span key={r} className="ck-mc-row">
              {row.map((k) => (
                <span key={k} className="ck-mc-pip" data-on={crate.has(k) ? "true" : "false"} data-loaded={c.loaded === k ? "true" : "false"} style={{ "--tone": BULLET_TONE[k] }} />
              ))}
            </span>
          ))}
          <span className="ck-mc-row ck-mc-godrow">
            {GOD.map((k) => (
              <span key={k} className="ck-mc-pip" data-god="true" data-on={crate.has(k) ? "true" : "false"} data-loaded={c.loaded === k ? "true" : "false"} style={{ "--tone": BULLET_TONE[k] }} />
            ))}
          </span>
        </span>
        <span className="ck-mc-count">{have}<small>/{ROW_A.length + ROW_B.length}</small></span>
        <span className="ck-mc-sheen" aria-hidden="true" />
      </span>
      <span className="hud-skill-label">
        <span className="hud-skill-tier">ท่าไม้ตาย</span>
        <span className="hud-skill-name">{skill?.name || "ลังเพลิง"}</span>
      </span>
    </button>
  );
}

// ---------- แผงลังเพลิง ----------
export default function ChaikaCrate({ chaika, loadChoices = [], craftChoices = [], points = 0, isOk = () => true, canLoad, canCraft, unloadAct, onLoad, onCraft, onUnload, onClose }) {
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
  const slot = (k, i) => {
    const has = crate.has(k);
    const lc = byKey(loadChoices, k), cc = byKey(craftChoices, k);
    const okLoad = has && canLoad && lc && !lc.locked && isOk(lc);
    const okCraft = !has && canCraft && cc && !cc.locked && isOk(cc);
    const flying = fly && fly.k === k;
    const god = GOD.includes(k);
    return (
      <button
        type="button" key={k} className="ck-slot"
        data-has={has && !flying ? "true" : "false"} data-ok={okLoad || okCraft ? "true" : "false"} data-god={god ? "true" : "false"}
        data-sealed={god && !c.god ? "true" : "false"}
        style={{ "--tone": BULLET_TONE[k], "--i": i }}
        onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)}
        onClick={() => (has ? load(k) : craft(k))}
      >
        <span className="ck-recess" />
        <Cartridge k={k} icon={iconOf(k)} ghost={!(has && !flying)} />
        <span className="ck-plate">{nameOf(k) ? nameOf(k).replace(/^The /, "") : ""}</span>
        {has && lc && <span className="ck-badge">{lc.cost > 0 ? `◆${lc.cost}` : "◆0"}{lc.payable && points >= 0 && points < lc.cost ? " 🩸" : ""}</span>}
        {!has && cc && cc.blood > 0 && <span className="ck-badge ck-badge-blood">🛡{cc.blood}</span>}
      </button>
    );
  };
  return (
    <div className="ck-panel" onClick={() => { clickSound(); onClose(); }}>
      <div className="ck-in" data-god={c.god ? "true" : "false"} onClick={(e) => e.stopPropagation()}>
        {/* ห้องกระสุน · นัดสำรอง · แต้ม */}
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
        </div>

        <div className="ck-case-row">
          {/* โลงศพ: ฝาเปิด · ซับในกำมะหยี่ · 2 ชั้น × 7 ช่องกระสุน */}
          <div className="ck-coffin">
            <div className="ck-lid" />
            <div className="ck-body">
              <span className="ck-lamp" />
              <span className="ck-lamp ck-lamp-r" />
              <div className="ck-slots">{ROW_A.map((k, i) => slot(k, i))}</div>
              <div className="ck-shelf" />
              <div className="ck-slots ck-slots-b">{ROW_B.map((k, i) => slot(k, i + 7))}</div>
            </div>
          </div>
          {/* หีบอาวุธสังหารเทพ: ผนึกโซ่จนเปิดโหมด */}
          <div className="ck-reliquary" data-open={c.god ? "true" : "false"}>
            <span className="ck-rel-crown" aria-hidden="true">⚔️</span>
            <div className="ck-rel-slots">{GOD.map((k, i) => slot(k, i + 14))}</div>
            {!c.god && <span className="ck-rel-chain" aria-hidden="true" />}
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
