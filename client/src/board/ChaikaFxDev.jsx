// เฉพาะ dev: หน้าดูกระดาน ?board=1&chaika=1 — ปุ่มเล่นเอฟเฟกต์ของไจกะ ทราบัน (chaikaFx.js) + แผงลังเพลิง (hud/ChaikaCrate.jsx)
//  "me" = ไจกะ (ภาพเต็มตัว standee) · เป้า = ตัวที่ใกล้สุด · ปุ่มตั้งปืน = ยิงเป็นแนว 7 · ทแยง = แนวยิงทแยง · คลิป = เล่นคลิปผู้ใช้ตามเกมจริง (shoot → เอฟเฟกต์ → hit)
//  กระสุนปุ่ม HUD / น้ำแข็ง / แรงสะท้อน / โหมดเทพ / ดาเมจหน่วง ส่งผ่าน chaikaEventFx (ตัวเดียวกับ socket ในเกม)
//  คอนโซล: window.__chaikaFx(kind) = เล่นชุดเดียวกับปุ่ม
import { useEffect, useRef, useState } from "react";
import { CHAIKA_FX_DUR, CHAIKA_HIT_P, chaikaEventFx } from "./chaikaFx";
import ChaikaCrate from "../screens/hud/ChaikaCrate";
import { playSfx } from "../audio";

const CUR = { units: [] };
const btn = { font: "500 13px Kanit, sans-serif", color: "#fff", cursor: "pointer", padding: "4px 9px", border: "1px solid #b98cff", background: "rgba(40,16,60,.95)" };
const on = { ...btn, background: "rgba(120,60,190,.95)" };
const DIR = "/characters/chaika";
const KEYS = ["ripper", "blinder", "locator", "boiler", "slugger", "commander", "intruder", "breaker", "silencer", "burner", "tornado", "tenseair", "buster", "concealer", "annihilator", "meraviglios"];
const NAME = {
  ripper: "The Ripper", blinder: "The Blinder", locator: "The Locator", boiler: "The Boiler", slugger: "The Slugger", commander: "The Commander", intruder: "The Intruder",
  breaker: "The Breaker", silencer: "The Silencer", burner: "The Burner", tornado: "The Tornado", tenseair: "The Tense Air", buster: "The Buster", concealer: "The Concealer",
  annihilator: "The Annihilator", meraviglios: "The Meraviglios",
};
const ICON = {
  ripper: "🌑", blinder: "✨", locator: "🎯", boiler: "♨️", slugger: "🪨", commander: "🌪️", intruder: "☠️",
  breaker: "🧊", silencer: "🔇", burner: "🔥", tornado: "🌀", tenseair: "💨", buster: "💥", concealer: "👻", annihilator: "⚡", meraviglios: "🌗",
};
const STYLE = {
  ripper: "chaikaRipper", boiler: "chaikaBoiler", slugger: "chaikaSlugger", commander: "chaikaCommander", intruder: "chaikaIntruder",
  breaker: "chaikaBreaker", burner: "chaikaBurner", tenseair: "chaikaTenseAir", annihilator: "chaikaAnnihilator", meraviglios: "chaikaMeraviglios",
};
const HUD = new Set(["blinder", "locator", "silencer", "concealer", "tornado", "buster"]);
const HUD_R = { blinder: 4, silencer: 4, concealer: 4, buster: 3, tornado: 5 };
const GOD = new Set(["annihilator", "meraviglios"]);
const HIT_CLIP = new Set(["ripper", "blinder", "boiler", "intruder", "annihilator", "meraviglios"]);
const START_CLIP = new Set(["ripper", "boiler", "locator", "annihilator", "meraviglios"]);
const diamond = (c, r) => {
  const out = [];
  for (let dx = -r; dx <= r; dx++) for (let dy = -(r - Math.abs(dx)); dy <= r - Math.abs(dx); dy++) out.push({ x: c.x + dx, y: c.y + dy });
  return out;
};

export default function ChaikaFxDev({ units, setUnits, pushFx, setFocus }) {
  useEffect(() => { CUR.units = units; });
  const [stance, setStance] = useState(false);
  const [diag, setDiag] = useState(false);
  const [god, setGod] = useState(false);
  const [clips, setClips] = useState(true);
  const [crate, setCrate] = useState(false);
  const [dodge, setDodge] = useState(false);
  const [mock, setMock] = useState({ loaded: null, reserve: "commander", crate: ["ripper", "blinder", "locator", "boiler", "intruder", "breaker", "silencer", "burner", "tornado", "tenseair", "buster", "concealer"], blood: false });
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
  const foeU = () => {
    const m = me();
    return CUR.units.filter((x) => x.id !== "me").sort((a, b) => Math.abs(a.x - m.x) + Math.abs(a.y - m.y) - (Math.abs(b.x - m.x) + Math.abs(b.y - m.y)))[0] || null;
  };
  const foe = () => { const u = foeU(), m = me(); return u ? { x: u.x, y: u.y } : { x: m.x + 3, y: m.y }; };
  // เหตุการณ์ socket จำลอง → chaikaEventFx (ตำแหน่ง hits จาก units ของหน้า preview)
  const emit = (ev) => {
    const out = chaikaEventFx(ev, { posOf: (id) => { const u = CUR.units.find((x) => x.id === id); return u ? { x: u.x, y: u.y, size: u.size || 1 } : null; } });
    for (const f of out.fx) { if (f.delay > 0) setTimeout(() => pushFx([{ ...f, delay: undefined }]), f.delay); else pushFx([f]); }
    for (const [n, ms] of out.sfx) setTimeout(() => playSfx(n), ms);
  };
  // แนวยิง: แกนหลักจากไจกะไปเป้า (ทแยง = 8 ทิศแบบ server rayTiles) · ยาว len · กว้าง w
  const laneOf = (len, w) => {
    const a = me(), b = foe();
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = diag ? { x: Math.sign(dx) || 1, y: Math.sign(dy) || 1 }
      : Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
    const out = [];
    for (let i = 1; i <= len; i++) {
      const c = { x: a.x + d.x * i, y: a.y + d.y * i };
      out.push(c);
      if (w < 2) continue;
      if (d.x && d.y) out.push({ x: c.x - d.x, y: c.y }, { x: c.x, y: c.y - d.y });
      else out.push({ x: c.x - d.y, y: c.y + d.x }, { x: c.x + d.y, y: c.y - d.x });
    }
    return out;
  };
  const laneFor = (k) => {
    if (GOD.has(k)) return laneOf(16, 3);
    if (k === "burner") return laneOf(8, 3);
    if (k === "commander") return laneOf(stance ? 7 : 4, 3);
    return stance || diag ? laneOf(7, 1) : null;
  };
  const shotFx = (k) => {
    const a = me(), b = foe();
    const kind = k ? STYLE[k] : "chaikaShot";
    const lane = laneFor(k);
    pushFx([{ kind, x: a.x, y: a.y, size: 1, to: b, toSize: 1, lane, dodge }]);
    if (!k) setTimeout(() => playSfx("chaika_shot"), 0);
    setFocus(b);
    // ผลหลังฉาก (afterBoardAttack): น้ำแข็งตามแนว (Breaker) · แรงสะท้อน (กระสุนเทพ)
    const dur = CHAIKA_FX_DUR[kind] || 1500;
    if (k === "breaker") {
      const tiles = lane || (() => { const out = []; const n = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)); for (let i = 1; i <= n; i++) out.push({ x: Math.round(a.x + (b.x - a.x) * i / n), y: Math.round(a.y + (b.y - a.y) * i / n) }); return out; })();
      setTimeout(() => emit({ kind: "breakerIce", id: "me", at: me(), tiles }), dur);
    }
    if (GOD.has(k)) setTimeout(() => emit({ kind: "recoil", id: "me", at: me(), bullet: k }), dur);
    return dur * (CHAIKA_HIT_P[kind] || 0.35);
  };
  const fire = (k) => {
    if (HUD.has(k)) return hudFire(k);
    const seq = [];
    if (clips && k) seq.push(`${DIR}/${k}_shoot.mp4`);
    seq.push(() => {
      const hitAt = shotFx(k);
      if (clips && k && HIT_CLIP.has(k) && !dodge) setTimeout(() => runSeq([`${DIR}/${k}_hit.mp4`]), hitAt + 1100);
    });
    runSeq(seq);
  };
  const hudFire = (k) => {
    const a = me(), b = foe(), fu = foeU();
    const seq = [];
    if (clips) seq.push(`${DIR}/${k}_shoot.mp4`);
    seq.push(() => {
      if (k === "blinder") {
        pushFx([{ kind: "chaikaBlinder", x: b.x, y: b.y, at: b, from: a, tiles: diamond(b, 4) }]);
        if (clips) setTimeout(() => runSeq([`${DIR}/blinder_hit.mp4`]), 2300);
        setFocus(b);
      } else if (k === "locator") {
        pushFx([{ kind: "chaikaLocator", x: a.x, y: a.y, at: a }]);
        setFocus(a);
      } else {
        // กระสุนโค้งถึง (BLIND_BEAT 1.1 วิ) → ผลลง → เหตุการณ์ …Hit
        emit({ kind: k, id: "me", from: a, at: b, tiles: diamond(b, HUD_R[k]), clip: true });
        setFocus(b);
        const fid = fu ? fu.id : null;
        setTimeout(() => {
          if (k === "silencer") emit({ kind: "silencerHit", id: "me", at: a, hits: [...(fid && !dodge ? [fid] : []), "me"] });
          else if (k === "concealer") emit({ kind: "concealerHit", id: "me", at: a, hits: ["me"] });
          else if (k === "tornado") emit({ kind: "tornadoHit", id: "me", at: b, hits: fid && !dodge ? [fid] : [] });
          else if (k === "buster") emit({ kind: "busterHit", id: "me", at: a, hits: fid ? [{ id: fid, dmg: dodge ? 0 : 2, dodge }] : [] });
        }, 1100);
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
  const toggleGod = () => {
    if (god) emit({ kind: "godOff", id: "me", at: me() });
    else if (clips) runSeq([`${DIR}/godmode.mp4`, () => emit({ kind: "godOn", id: "me", at: me(), clip: true })]);
    else emit({ kind: "godOn", id: "me", at: me(), clip: false });
    setGod((g) => !g);
  };
  const craft = () => { const a = me(); pushFx([{ kind: "chaikaCraft", x: a.x, y: a.y, at: a }]); playSfx("chaika_craft"); };
  const slugAlly = () => { const b = foe(), fu = foeU(); emit({ kind: "slugAlly", id: "me", at: me(), to: b, target: fu ? fu.id : null }); setFocus(b); };
  const delayBurst = () => { const fu = foeU(); if (fu) { emit({ kind: "delayBurst", id: fu.id, at: { x: fu.x, y: fu.y }, dmg: 4 }); setFocus({ x: fu.x, y: fu.y }); } };
  const recoil = (k) => emit({ kind: "recoil", id: "me", at: me(), bullet: k });
  const play = {
    shot: () => fire(null), ...Object.fromEntries(KEYS.map((k) => [k, () => fire(k)])), stance: toggleStance, craft, god: toggleGod,
    slugAlly, delayBurst, recoilA: () => recoil("annihilator"), recoilM: () => recoil("meraviglios"),
  };
  useEffect(() => {
    window.__chaikaFx = (k) => play[k] && play[k]();
    return () => { delete window.__chaikaFx; };
  });
  const choices = KEYS.map((k) => ({ key: k, name: NAME[k], icon: ICON[k], desc: NAME[k], cost: mock.reserve === k ? 0 : 3, god: GOD.has(k) || undefined, locked: !!mock.loaded || (GOD.has(k) && !god) || !(GOD.has(k) || mock.crate.includes(k) || mock.reserve === k) }));
  const crafts = KEYS.map((k) => ({ key: k, name: NAME[k], icon: ICON[k], desc: NAME[k], cost: 0, god: GOD.has(k) || undefined, locked: mock.crate.includes(k) }));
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
      <div style={{ position: "fixed", left: 12, bottom: 12, zIndex: 50, display: "flex", gap: 6, flexWrap: "wrap", maxWidth: 980 }}>
        <button type="button" style={btn} onClick={() => fire(null)}>ยิงธรรมดา</button>
        {KEYS.map((k) => <button key={k} type="button" style={btn} onClick={() => fire(k)}>{ICON[k]} {NAME[k].replace("The ", "")}</button>)}
        <button type="button" style={btn} onClick={slugAlly}>🪨 เพื่อน</button>
        <button type="button" style={btn} onClick={delayBurst}>🔇 หน่วง</button>
        <button type="button" style={btn} onClick={() => recoil("annihilator")}>⚡ สะท้อน</button>
        <button type="button" style={btn} onClick={() => recoil("meraviglios")}>🌗 สะท้อน</button>
        <button type="button" style={stance ? on : btn} onClick={toggleStance}>ตั้งปืน</button>
        <button type="button" style={god ? on : btn} onClick={toggleGod}>⚔️ เทพ</button>
        <button type="button" style={diag ? on : btn} onClick={() => setDiag((d) => !d)}>ทแยง</button>
        <button type="button" style={crate ? on : btn} onClick={() => setCrate(true)}>⚰️ ลังเพลิง</button>
        <button type="button" style={btn} onClick={craft}>สร้างกระสุน</button>
        <button type="button" style={clips ? on : btn} onClick={() => setClips((c) => !c)}>🎬</button>
        <button type="button" style={dodge ? on : btn} onClick={() => setDodge((d) => !d)}>หลบ</button>
      </div>
    </>
  );
}
