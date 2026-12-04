// HUD แยกตามช่วง (ดีไซน์ที่ผู้ใช้อนุมัติ 2026-10-09 — ต้นแบบ .claude/plans/game-ui-redesign.html)
//  · มือการ์ด/หน้าปัดความเร็ว — ระบบการ์ดใหม่ไม่มีช่วงจั่วแล้ว: HandDock.jsx (กลาง HUD ถาวร)
//  · HudCommand — ตาของเรา: สกิล 3 ช่อง + ช่องคำสั่ง (โจมตี · ร้านค้า [เฉพาะยืนติดร้าน] · กระเป๋า · ย้อน / จบตา)
//  · BagButton  — ตาคนอื่น: เปิดกระเป๋า (คนที่กำลังเดินแสดงที่บนกลางของกระดาน)
//  กฎผู้ใช้: ไม่มีข้อความอธิบาย — ชื่อ ตัวเลข ไอคอนเท่านั้น · หน่วยออกแบบ = ฐาน 1440 × 810 (ขยายด้วย --hud-k ของ SelfHud)
import { useState } from "react";
import { shopInfoOf } from "../../data/shop";

// ---------- ตาของเรา: สกิล + ช่องคำสั่ง ----------
const SWORD = <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 38 L34 14 L38 6 L30 10 L6 34" /><path d="M8 28 L20 40 M4 44 L10 38" /></svg>;
const SHOP = <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18 L10 8 H38 L42 18 Z" /><path d="M6 18 a6 5 0 0 0 12 0 a6 5 0 0 0 12 0 a6 5 0 0 0 12 0" /><path d="M10 23 V41 H38 V23" /><path d="M20 41 V31 H28 V41" /></svg>;
// extra = ปุ่มพิเศษของตัวละคร (state.players[].actions จากฮุค hudActions — ไจโร: ขึ้น/ลงม้า) [{ key, icon, name, disabled, cd, row, onClick }]
//  row เดียวกันติดกัน = แบ่งครึ่งปุ่มวางคู่กันในแถวเดียว (ลอว์: ตัด | ทิ้ง)
function extraRows(extra) {
  const out = [];
  for (const x of extra || []) {
    const last = out[out.length - 1];
    if (x.row && last && last[0].row === x.row) last.push(x);
    else out.push([x]);
  }
  return out;
}
const extraBtnRaw = (x) => (
  <button key={x.key} type="button" className="hc-btn ride" data-on={x.on ? "true" : undefined} aria-pressed={x.on ? "true" : undefined} disabled={x.disabled} onClick={x.onClick}>{x.hkLabel && <kbd className="hk" aria-hidden="true">{x.hkLabel}</kbd>}<span className="ico">{x.img ? <img className="ico-img" src={x.img} alt="" draggable={false} /> : x.icon}</span><b>{x.name}{x.count > 1 ? ` ×${x.count}` : ""}{x.cd > 0 ? ` ⏳${x.cd}` : ""}</b></button>
);
// desc = คำอธิบายตอนชี้ (สนาม Eos — ผู้ใช้สั่ง 2026-11-10 "หลายอย่างไม่มีคำอธิบาย") · ปุ่มที่กดไม่ได้ก็ชี้ดูได้ (wrapper รับ hover แทน)
const extraBtn = (x) => (x.desc
  ? <span key={x.key} className="hc-tip" data-tip={x.desc}>{extraBtnRaw(x)}</span>
  : extraBtnRaw(x));
// ปุ่มพิเศษเยอะ (สนาม Eos ยืนในเมือง/แคมป์ — ผู้ใช้ 2026-11-14 "ทำทุกข้อ"): เรียงปุ่มสำคัญก่อน · เห็น EXTRA_MAX แรก · ที่เหลือซ่อนใต้ "⋯" (กดกาง/หุบ)
const EXTRA_MAX = 6;
const EXTRA_PRI = ["fd:seize", "fd:help", "fd:barrage", "fd:mount", "fd:board", "fd:dismount", "fd:leave", "fd:ram", "fd:flask", "fd:turret", "fd:escort", "fd:lightfix", "fd:wallfix"];
const priOf = (k) => { const i = EXTRA_PRI.findIndex((p) => k === p || k.startsWith(`${p}:`)); return i < 0 ? EXTRA_PRI.length : i; };
function ExtraGrid({ extra }) {
  const [more, setMore] = useState(false);
  const list = extra.map((x, i) => ({ x, i })).sort((a, b) => priOf(a.x.key) - priOf(b.x.key) || a.i - b.i).map((o) => o.x);
  const cut = list.length > EXTRA_MAX && !more ? EXTRA_MAX - 1 : list.length;
  return (
    <div className="hc-grid">
      {list.slice(0, cut).map(extraBtn)}
      {list.length > EXTRA_MAX && (
        <button type="button" className="hc-btn ride" aria-expanded={more} onClick={() => setMore((v) => !v)}><span className="ico">{more ? "▴" : "⋯"}</span><b>{more ? "หุบ" : `+${list.length - cut}`}</b></button>
      )}
    </div>
  );
}
// shops = ร้านที่ยืนติดอยู่ [{ id?, name, kind, onClick }] — ปุ่มละร้าน (สีตาม kind)
export function HudCommand({ skills, attack, shops, ride, drop, extra, bag, undo, end }) {
  return (
    <section className="hc" aria-label="คำสั่ง">
      <div className="hud-skills hc-skills">{skills}</div>
      <div className="hc-col">
        {(shops || []).map((sh, i) => (
          <button key={sh.id || `${sh.kind}${i}`} type="button" className="hc-btn shop" data-kind={sh.kind || undefined} onClick={sh.onClick}><span className="ico">{SHOP}</span><b>{sh.name}</b></button>
        ))}
        <AttackButton {...attack} />
        {ride && <button type="button" className="hc-btn ride" disabled={ride.disabled} onClick={ride.onClick}><span className="ico">🎠</span><b>ขี่</b></button>}
        {drop && <button type="button" className="hc-btn ride" onClick={drop.onClick}><span className="ico">🙇</span><b>ให้ลง</b></button>}
        {(extra || []).length >= 3
          // ปุ่มพิเศษ 3 อันขึ้นไป = ตาราง 2 คอลัมน์ปุ่มเตี้ย (ผู้ใช้แจ้ง 2026-11-10 "ปุ่ม UI เยอะและสูงขึ้นเรื่อยๆ")
          ? <ExtraGrid extra={extra} />
          : extraRows(extra).map((g) => (g.length > 1
            ? <div key={g[0].key} className="hc-row">{g.map(extraBtn)}</div>
            : extraBtn(g[0])))}
        <BagButton {...bag} />
        <div className="hc-row">
          <button type="button" className="hc-btn" data-hotkey="Z" aria-keyshortcuts="Z" disabled={undo.disabled} onClick={undo.onClick}><kbd className="hk" aria-hidden="true">Z</kbd><b>↶ ย้อน</b></button>
          <button type="button" className="hc-btn end" data-hotkey="Enter" aria-keyshortcuts="Enter" disabled={end.disabled} onClick={end.onClick}><kbd className="hk" aria-hidden="true">↵</kbd><b>จบตา</b></button>
        </div>
      </div>
    </section>
  );
}
// ---------- ปุ่มโจมตี (ผู้ใช้สั่งทำใหม่ 2026-11-08) ----------
//  ตราหกเหลี่ยมดาบไขว้ · เลขเป้าในระยะ · มีเป้า = แสงวิ่ง + ประกายเต้น · ชี้ = ดาบไขว้ฟันเข้าหากัน + เส้นฟันวาบ · ไม่มีเป้า = ปุ่มจาง
const BLADES = (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <g className="atkb-b l"><path className="atkb-blade" d="M14 50 L44 12 L50 10 L48 16 L18 54 Z" /><path className="atkb-guard" d="M12 42 L22 52" /><path className="atkb-grip" d="M15 51 L9 57" /></g>
    <g className="atkb-b r"><path className="atkb-blade" d="M50 50 L20 12 L14 10 L16 16 L46 54 Z" /><path className="atkb-guard" d="M52 42 L42 52" /><path className="atkb-grip" d="M49 51 L55 57" /></g>
  </svg>
);
//  potion = ภาพขวดยาถัดไป (Ophy: ปุ่มโจมตี = ยิงยา) · cost = พลังงานที่ใช้ (calculated ครั้งที่ 2 ขึ้นไป)
//  auto + onCancel = โหมดยิงต่อเนื่องของ calculated → มุมปุ่มมี ✘ พักโหมด
export function AttackButton({ disabled = false, onClick, targets = 0, potion = null, cost = 0, auto = false, onCancel = null }) {
  if (potion) return (
    <button type="button" className="atkb atkb-potion" data-hotkey="F" aria-keyshortcuts="F" data-off={disabled ? "true" : "false"} data-auto={auto ? "true" : "false"} disabled={disabled} onClick={onClick}>
      <kbd className="hk" aria-hidden="true">F</kbd>
      <span className="atkb-bg" aria-hidden="true" />
      <span className="atkb-emb">
        <span className="atkb-hex" aria-hidden="true" />
        <img key={potion} className="atkb-bottle" src={potion} alt="" draggable={false} />
        {cost > 0 && <span className="atkb-count">{cost}</span>}
      </span>
      <b>ยิงยา</b>
      <span className="atkb-chev" aria-hidden="true"><i /><i /><i /></span>
      {auto && onCancel && (
        <span role="button" tabIndex={0} className="atkb-cancel" aria-label="ยกเลิก"
          onClick={(e) => { e.stopPropagation(); onCancel(); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onCancel(); } }}>✘</span>
      )}
    </button>
  );
  return (
    <button type="button" className="atkb" data-hotkey="F" aria-keyshortcuts="F" data-off={disabled ? "true" : "false"} disabled={disabled} onClick={onClick}>
      <kbd className="hk" aria-hidden="true">F</kbd>
      <span className="atkb-bg" aria-hidden="true" />
      <span className="atkb-slash" aria-hidden="true" />
      <span className="atkb-emb">
        <span className="atkb-hex" aria-hidden="true" />
        <span className="atkb-ico">{BLADES}</span>
        {!disabled && targets > 0 && <span key={targets} className="atkb-count">{targets}</span>}
      </span>
      <b>โจมตี</b>
      <span className="atkb-chev" aria-hidden="true"><i /><i /><i /></span>
    </button>
  );
}

// ---------- ปุ่มกระเป๋า (ผู้ใช้สั่งทำใหม่ 2026-11-08: "แค่กล่องเหลี่ยมๆ ไม่มีลูกเล่น") ----------
//  หกเหลี่ยมใส่กระเป๋าหนัง — ชี้ = ฝากระเป๋าเปิด ของในกระเป๋าเด้งออกมาเป็นพัด · ช่อง 5 เม็ดบอกจำนวนของ
//  ของเพิ่ม = กระเป๋าเด้ง (key = จำนวน) · hot = มีของที่กดใช้ได้ตอนนี้ (ช่วงจั่ว: ไอเทมช่วงจั่ว · ตาเดิน: วงจรพลังงานที่ถอนได้) → วงแสงเต้น
//  solo = ใช้เดี่ยว (ช่วงจั่ว / ตาคนอื่น) ขนาดใหญ่ขึ้น
const SATCHEL = (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <path className="bb-body" d="M10 24 H54 L50 56 H14 Z" />
    <path className="bb-strap" d="M22 24 V17 a10 10 0 0 1 20 0 V24" />
    <path className="bb-seam" d="M13.5 46 H50.5" />
    <g className="bb-flap">
      <path d="M8 22 H56 L52 36 Q32 42 12 36 Z" />
      <rect className="bb-clasp" x="28" y="33" width="8" height="8" rx="1.5" />
    </g>
  </svg>
);
export function BagButton({ onClick, items = [], slots = 5, hot = false, solo = false }) {
  const n = items.filter((it) => it.type !== "kebread").length; // ขนมปังเอมิลิโกะไม่กินช่อง
  const peek = items.slice(0, 4);
  const mid = (peek.length - 1) / 2;
  return (
    <button type="button" className={`bb${solo ? " bb-solo" : ""}`} data-sfx="open" data-hotkey="B" aria-keyshortcuts="B" data-hot={hot ? "true" : "false"} data-full={n >= slots ? "true" : "false"} onClick={onClick}>
      <kbd className="hk" aria-hidden="true">B</kbd>
      <span className="bb-bg" aria-hidden="true" />
      <span className="bb-emb">
        <span className="bb-hex" aria-hidden="true" />
        <span className="bb-peek" aria-hidden="true">
          {peek.map((it, i) => {
            const info = shopInfoOf(it);
            const d = i - mid;
            return (
              <span key={it.uid || i} className="bb-peek-it" style={{ "--d": i, "--x": `${d * 24}px`, "--y": `${-36 + Math.abs(d) * 6}px`, "--r": `${d * 14}deg` }}>
                {info.img ? <img src={info.img} alt="" /> : info.icon}
              </span>
            );
          })}
        </span>
        <span key={n} className="bb-icon">{SATCHEL}</span>
        {n > 0 && <span key={`c${n}`} className="bb-count">{n}</span>}
      </span>
      <span className="bb-txt">
        <b>กระเป๋า</b>
        {slots > 8 ? <span className="bb-pips-n">{n}/{slots}</span> : (
          <span className="bb-pips" aria-label={`${n}/${slots}`}>
            {Array.from({ length: slots }, (_, i) => <i key={i} data-on={i < n ? "true" : "false"} />)}
          </span>
        )}
      </span>
    </button>
  );
}
