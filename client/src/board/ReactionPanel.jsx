// ตารางปฏิกิริยาธาตุ — มุมขวาบนใต้แถวปุ่ม (GRID_PLAN §8.7 · ผู้ใช้สั่งให้มีคำบอกผลแต่ละปฏิกิริยา · แบบร่าง .claude/plans/element-ui.html)
//  แท็บ "เผ่า" (ผู้ใช้ 2026-12-07 — ปุ่มเดียวกับปฏิกิริยาธาตุ): แต่ละเผ่าแพ้ทาง (+1) / ต้าน (−1) ธาตุอะไร + ใครในเกมนี้อยู่เผ่านั้น
//  กล่องไม่ยาวเกิน — เนื้อหาเลื่อนในกล่อง · แถบเลื่อนออกแบบเอง (ซ่อนแถบเลื่อนของเบราว์เซอร์ · ผู้ใช้ห้ามใช้แบบ default)
import { useCallback, useEffect, useRef, useState } from "react";
import { ELEMENTS, PANEL_KEYS, REACTIONS, RACE_TABLE } from "../data/elements";

const TABS = [{ key: "rx", label: "ปฏิกิริยาธาตุ" }, { key: "race", label: "เผ่า" }];

// พื้นที่เลื่อน + แถบเลื่อนเอง: รางบางชิดขวา · ก้อนแคปซูลสีปุ่ม · ลากได้ · คลิกรางกระโดด · เนื้อหาพอดีกล่อง = ไม่มีแถบ
function Scroll({ children, resetKey }) {
  const box = useRef(null);
  const [bar, setBar] = useState({ show: false, top: 0, h: 0 });
  const measure = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 1) { setBar((b) => (b.show ? { show: false, top: 0, h: 0 } : b)); return; }
    const h = Math.max(28, (clientHeight / scrollHeight) * clientHeight);
    const top = (scrollTop / (scrollHeight - clientHeight)) * (clientHeight - h);
    setBar({ show: true, top, h });
  }, []);
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    el.scrollTop = 0;
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro) { ro.observe(el); if (el.firstElementChild) ro.observe(el.firstElementChild); }
    return () => { if (ro) ro.disconnect(); };
  }, [measure, resetKey]);
  const drag = (e) => {
    e.preventDefault();
    const el = box.current;
    if (!el) return;
    const y0 = e.clientY, s0 = el.scrollTop;
    const k = (el.scrollHeight - el.clientHeight) / Math.max(1, el.clientHeight - bar.h);
    const move = (ev) => { el.scrollTop = s0 + (ev.clientY - y0) * k; };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const jump = (e) => {
    if (e.target !== e.currentTarget) return;
    const el = box.current;
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.scrollTo({ top: ((e.clientY - r.top) / r.height) * (el.scrollHeight - el.clientHeight), behavior: "smooth" });
  };
  return (
    <div className="bs-rx-scroll">
      <div className="bs-rx-body" ref={box} onScroll={measure}>
        <div>{children}</div>
      </div>
      {bar.show && (
        <div className="bs-rx-rail" onPointerDown={jump} aria-hidden="true">
          <i className="bs-rx-thumb" style={{ height: bar.h, transform: `translateY(${bar.top}px)` }} onPointerDown={drag} />
        </div>
      )}
    </div>
  );
}

function Els({ list }) {
  if (!list.length) return <span className="bs-rc-none">—</span>;
  // ตัวหนังสือเปล่า ไม่มีกล่อง (ผู้ใช้ 2026-12-07 "ทำเป็นกล่องโค้งมนทุกธาตุ ดูยาก")
  return list.map((k) => <span key={k} className="bs-rc-el"><i aria-hidden="true">{ELEMENTS[k].icon}</i>{ELEMENTS[k].name}</span>);
}

export default function ReactionPanel({ players = [], myId = null }) {
  const [tab, setTab] = useState("rx");
  // ใครในเกมนี้อยู่เผ่าไหน (players[].character.race — Echo สวมร่าง = เผ่าร่างที่สวม)
  const byRace = {};
  for (const p of players) {
    const r = p && p.character && p.character.race;
    if (!r || p.summon) continue;
    (byRace[r] ||= []).push(p);
  }
  return (
    <div className="bs-rx" role="dialog" aria-label="ปฏิกิริยาธาตุและเผ่า">
      <div className="bs-rx-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className="bs-rx-tab" data-on={tab === t.key ? "true" : "false"} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      <Scroll resetKey={tab}>
        {tab === "rx" ? (
          <>
            <div className="bs-rx-legend">
              {PANEL_KEYS.map((k) => <span key={k} className="bs-rx-chip">{ELEMENTS[k].icon} {ELEMENTS[k].name}</span>)}
            </div>
            {REACTIONS.map((r) => (
              <div key={r.key} className="bs-rx-row">
                <span className="bs-rx-pair">{r.icons || <>{ELEMENTS[r.a].icon}{r.b ? ELEMENTS[r.b].icon : "✦"}</>}</span>
                <span className="bs-rx-name">{r.name}</span>
                <span className="bs-rx-eff">{r.eff.map((t, i) => (i % 2 ? <b key={i}>{t}</b> : <span key={i}>{t}</span>))}</span>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="bs-rc-head"><span>เผ่า</span><span>แพ้ทาง <b>+1</b></span><span>ต้าน <b>−1</b></span></div>
            {RACE_TABLE.map((r) => {
              const who = byRace[r.key] || [];
              return (
                <div key={r.key} className="bs-rc-row" data-here={who.length ? "true" : "false"}>
                  <div className="bs-rc-race">
                    <span className="bs-rx-name">{r.label}</span>
                    {who.length > 0 && (
                      <span className="bs-rc-who">
                        {who.map((p) => (
                          <span key={p.id} className="bs-rc-face" title={p.name} style={{ "--c": p.color || "#7fb8e6" }} data-me={p.id === myId ? "true" : "false"}>
                            {p.img ? <img src={p.img} alt="" draggable={false} /> : null}
                          </span>
                        ))}
                      </span>
                    )}
                  </div>
                  <span className="bs-rc-els" data-kind="weak"><Els list={r.weak} /></span>
                  <span className="bs-rc-els" data-kind="resist"><Els list={r.resist} /></span>
                </div>
              );
            })}
          </>
        )}
      </Scroll>
    </div>
  );
}
