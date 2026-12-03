// เฉพาะ dev: หน้าดูกระดาน ?board=1&chaika=1 — ปุ่มเล่นเอฟเฟกต์ของไจกะ ทราบัน (chaikaFx.js) + แผงลังเพลิง (hud/ChaikaCrate.jsx)
//  "me" = ไจกะ (ภาพเต็มตัว standee) · เป้า = ตัวที่ใกล้สุด · ปุ่มตั้งปืน = ยิงเป็นแนว 7 · คลิป = เล่นคลิปผู้ใช้ตามเกมจริง (shoot → เอฟเฟกต์ → hit)
//  คอนโซล: window.__chaikaFx(kind) = เล่นชุดเดียวกับปุ่ม
import { useEffect, useRef, useState } from "react";
import { CHAIKA_FX_DUR, CHAIKA_HIT_P } from "./chaikaFx";
import ChaikaCrate from "../screens/hud/ChaikaCrate";
import { playSfx } from "../audio";

const CUR = { units: [] };
const btn = { font: "500 13px Kanit, sans-serif", color: "#fff", cursor: "pointer", padding: "4px 9px", border: "1px solid #b98cff", background: "rgba(40,16,60,.95)" };
const on = { ...btn, background: "rgba(120,60,190,.95)" };
const DIR = "/characters/chaika";
const KEYS = ["ripper", "blinder", "locator", "boiler", "slugger", "commander", "intruder"];
const NAME = { ripper: "The Ripper", blinder: "The Blinder", locator: "The Locator", boiler: "The Boiler", slugger: "The Slugger", commander: "The Commander", intruder: "The Intruder" };
const ICON = { ripper: "🌑", blinder: "✨", locator: "🎯", boiler: "♨️", slugger: "🪨", commander: "🌪️", intruder: "☠️" };
const STYLE = { ripper: "chaikaRipper", boiler: "chaikaBoiler", slugger: "chaikaSlugger", commander: "chaikaCommander", intruder: "chaikaIntruder" };
const HIT_CLIP = new Set(["ripper", "blinder", "boiler", "intruder"]);
const START_CLIP = new Set(["ripper", "boiler", "locator"]);

export default function ChaikaFxDev({ units, setUnits, pushFx, setFocus }) {
  useEffect(() => { CUR.units = units; });
  const [stance, setStance] = useState(false);
  const [clips, setClips] = useState(true);
  const [crate, setCrate] = useState(false);
  const [dodge, setDodge] = useState(false);
  const [mock, setMock] = useState({ loaded: null, reserve: "commander", crate: ["ripper", "blinder", "locator", "boiler", "intruder"], blood: false });
  const [clip, setClip] = useState(null);
  const queue = useRef([]);
  const nextClip = () => { const n = queue.current.shift(); if (typeof n === "function") { n(); nextClip(); } else setClip(n || null); };
  const runSeq = (seq) => { queue.current = seq; nextClip(); };
  // ไจกะเป็นภาพเต็มตัวตั้งแต่เปิดหน้า (เหมือนเกมจริง)
  const dressed = useRef(false); // setUnits ของหน้า preview ไม่คงที่ — ตั้งภาพครั้งเดียว (กันวนอัปเดต)
  useEffect(() => {
    if (dressed.current) return;
    dressed.current = true;
    setUnits((us) => us.map((u) => (u.id === "me" ? { ...u, name: "ไจกะ ทราบัน", img: `${DIR}/chaika.jpg`, standee: `${DIR}/chaika_model.webp` } : u)));
  }, [setUnits]);
  const me = () => { const u = CUR.units.find((x) => x.id === "me"); return { x: u.x, y: u.y }; };
  const foe = () => {
    const m = me();
    const u = CUR.units.filter((x) => x.id !== "me").sort((a, b) => Math.abs(a.x - m.x) + Math.abs(a.y - m.y) - (Math.abs(b.x - m.x) + Math.abs(b.y - m.y)))[0];
    return u ? { x: u.x, y: u.y } : { x: m.x + 3, y: m.y };
  };
  // แนวยิง: แกนหลักจากไจกะไปเป้า · ยาว len · กว้าง w
  const laneOf = (len, w) => {
    const a = me(), b = foe();
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    const out = [];
    for (let i = 1; i <= len; i++) for (let k = -(w - 1) / 2; k <= (w - 1) / 2; k++) out.push({ x: a.x + d.x * i + (d.y ? k : 0), y: a.y + d.y * i + (d.x ? k : 0) });
    return out;
  };
  const shotFx = (k) => {
    const a = me(), b = foe();
    const kind = k ? STYLE[k] : "chaikaShot";
    const lane = k === "commander" ? laneOf(stance ? 7 : 4, 3) : stance ? laneOf(7, 1) : null;
    pushFx([{ kind, x: a.x, y: a.y, size: 1, to: b, toSize: 1, lane, dodge }]);
    if (!k) setTimeout(() => playSfx("chaika_shot"), 0);
    setFocus(b);
    return (CHAIKA_FX_DUR[kind] || 1500) * (CHAIKA_HIT_P[kind] || 0.35);
  };
  const fire = (k) => {
    if (k === "blinder" || k === "locator") return hudFire(k);
    const seq = [];
    if (clips && k) seq.push(`${DIR}/${k}_shoot.mp4`);
    seq.push(() => {
      const hitAt = shotFx(k);
      if (clips && k && HIT_CLIP.has(k) && !dodge) setTimeout(() => runSeq([`${DIR}/${k}_hit.mp4`]), hitAt + 1100);
    });
    runSeq(seq);
  };
  const hudFire = (k) => {
    const a = me(), b = foe();
    const seq = [];
    if (clips) seq.push(`${DIR}/${k}_shoot.mp4`);
    seq.push(() => {
      if (k === "blinder") {
        const tiles = [];
        for (let dx = -4; dx <= 4; dx++) for (let dy = -(4 - Math.abs(dx)); dy <= 4 - Math.abs(dx); dy++) tiles.push({ x: b.x + dx, y: b.y + dy });
        pushFx([{ kind: "chaikaBlinder", x: b.x, y: b.y, at: b, from: a, tiles }]);
        if (clips) setTimeout(() => runSeq([`${DIR}/blinder_hit.mp4`]), 2300);
        setFocus(b);
      } else {
        pushFx([{ kind: "chaikaLocator", x: a.x, y: a.y, at: a }]);
        setFocus(a);
      }
    });
    runSeq(seq);
  };
  const load = (k) => {
    const a = me();
    const seq = [];
    if (clips && START_CLIP.has(k)) seq.push(`${DIR}/${k}_start.mp4`);
    seq.push(() => { pushFx([{ kind: "chaikaLoad", x: a.x, y: a.y, at: a, bullet: k }]); if (!(clips && START_CLIP.has(k))) playSfx("chaika_load"); });
    runSeq(seq);
    setMock((m) => ({ ...m, loaded: k, crate: m.crate.filter((x) => x !== k) }));
  };
  const toggleStance = () => {
    const a = me();
    if (!stance && clips) runSeq([`${DIR}/stance.mp4`, () => pushFx([{ kind: "chaikaStanceOn", x: a.x, y: a.y, at: a }])]);
    else { pushFx([{ kind: stance ? "chaikaStanceOff" : "chaikaStanceOn", x: a.x, y: a.y, at: a }]); playSfx(stance ? "chaika_bipod_off" : "chaika_bipod"); }
    setStance((s) => !s);
  };
  const craft = () => { const a = me(); pushFx([{ kind: "chaikaCraft", x: a.x, y: a.y, at: a }]); playSfx("chaika_craft"); };
  const play = { shot: () => fire(null), ...Object.fromEntries(KEYS.map((k) => [k, () => fire(k)])), stance: toggleStance, craft };
  useEffect(() => {
    window.__chaikaFx = (k) => play[k] && play[k]();
    return () => { delete window.__chaikaFx; };
  });
  const choices = KEYS.map((k) => ({ key: k, name: NAME[k], icon: ICON[k], desc: NAME[k], cost: mock.reserve === k ? 0 : 3, locked: !!mock.loaded || !(mock.crate.includes(k) || mock.reserve === k) }));
  const crafts = KEYS.map((k) => ({ key: k, name: NAME[k], icon: ICON[k], desc: NAME[k], cost: 0, locked: mock.crate.includes(k) }));
  return (
    <>
      {clip && (
        <div onClick={nextClip} style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
          <video key={clip} src={clip} autoPlay playsInline onEnded={nextClip} onError={nextClip} style={{ maxWidth: "100%", maxHeight: "100%" }} />
        </div>
      )}
      {crate && (
        <ChaikaCrate
          chaika={mock}
          loadChoices={choices}
          craftChoices={crafts}
          points={5}
          canLoad canCraft
          unloadAct={{ key: "chaika:unload", name: "ถอดกระสุน", disabled: !!mock.reserve }}
          bloodAct={{ key: "chaika:blood", name: "จ่ายด้วยเลือด", on: mock.blood }}
          onLoad={(c) => { setCrate(false); load(c.key); }}
          onCraft={(c) => { craft(); setMock((m) => ({ ...m, crate: [...m.crate, c.key] })); }}
          onUnload={() => setMock((m) => ({ ...m, reserve: m.loaded, loaded: null }))}
          onBlood={() => setMock((m) => ({ ...m, blood: !m.blood }))}
          onClose={() => setCrate(false)}
        />
      )}
      <div style={{ position: "fixed", left: 12, bottom: 12, zIndex: 50, display: "flex", gap: 6, flexWrap: "wrap", maxWidth: 820 }}>
        <button type="button" style={btn} onClick={() => fire(null)}>ยิงธรรมดา</button>
        {KEYS.map((k) => <button key={k} type="button" style={btn} onClick={() => fire(k)}>{ICON[k]} {NAME[k].replace("The ", "")}</button>)}
        <button type="button" style={stance ? on : btn} onClick={toggleStance}>ตั้งปืน</button>
        <button type="button" style={crate ? on : btn} onClick={() => setCrate(true)}>⚰️ ลังเพลิง</button>
        <button type="button" style={btn} onClick={craft}>สร้างกระสุน</button>
        <button type="button" style={clips ? on : btn} onClick={() => setClips((c) => !c)}>🎬</button>
        <button type="button" style={dodge ? on : btn} onClick={() => setDodge((d) => !d)}>หลบ</button>
      </div>
    </>
  );
}
