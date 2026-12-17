// เจ้าหญิง Echo ผู้บรรยายในเกมปกติ (ผู้ใช้สั่ง 2026-12-17) — วางใน App ครั้งเดียว ลอยเหนือกระดาน/ฉากลูกโลก/หน้าจบเกม
//  กติกา (ผู้ใช้ 2026-12-17): พูดบ่อย แต่ห้ามซ้อนกับฉากใดๆ ยกเว้นฉากเปลี่ยนด่าน (RegionTravel) — ฉากขึ้นตอนพูดอยู่ = หยุดทันที
//   ฉาก = เปิดแมตช์ · วีดีโอ · เปลี่ยนเทิร์น · กลางวัน/กลางคืน · ลำดับเดิน · ขึ้นตา · ร้าน/พื้นที่ · ฉากตี · การ์ดสกิล/แปลงร่าง · คาดการณ์ผล · ศาล · ดวล
//   เรื่องใหญ่ที่โดนตัดก่อนพูดครบ = พูดใหม่หลังฉาก · ไม่หยุดเกม ไม่รับเมาส์
//  ภาพ: ตัวเธอเต็มไม่ครอบไม่จาง ยืนหลังขอบล่างของกล่อง (กล่องตัดขอบภาพให้) · ฉากเปลี่ยนด่าน/จบเกม = ขนาดใหญ่
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clipPlaying } from "../audio";
import { noticeBusy, onNotice } from "../ui/noticeBus";
import { hushed, onHush } from "./hush";
import { createNarrator, rankOf } from "./events";
import { createPicker } from "./lines";
import { beats, markNames, runs } from "./typing";
import { blip } from "./voice";
import { onScalePreview, useNarratorOn } from "./narratorPref";
import { ART_W, ART_H, drawPose, loadPose, poseOf } from "./poses";
import "./narrator.css";

const HOLD_MS = 2000, HOLD_WIN_MS = 5200, EXPIRE_MS = 20000, EXPIRE_JOKE_MS = 15000, OUT_MS = 320;

// ชื่อที่ถูกพูดถึง + สีประจำตัว · มีฉากขึ้นจออยู่ไหม (ฉากเปลี่ยนด่าน = พูดได้ · หน้าจบเกมไม่ใช่ฉากที่ผ่านไป = พูดได้)
const peopleOf = (ev, s) => [ev.name, ev.foe].filter(Boolean).map((name) => ({ name, color: ((s.players || []).find((p) => p.name === name && !p.summon) || {}).color }));
const sceneOn = ({ state: s, intro, travel }) => {
  if (!s || intro) return true;
  if (s.court || s.dioDuel || s.armQte || hushed() || clipPlaying()) return true;
  if (s.gameState === "GAMEOVER") return false;
  if (travel) return false;
  return s.gameState !== "ACTION" || noticeBusy();
};

export default function EchoNarrator({ state, intro, travel }) {
  const on = useNarratorOn();
  const [say, setSay] = useState(null); // { id, text, pose, big, win }
  const pending = useRef(null);         // { ev, at } เรื่องที่รอจังหวะพูด
  const trackRef = useRef(null);
  const pickRef = useRef(null);
  const live = useRef({});
  useEffect(() => { live.current = { state, intro, travel, speaking: !!say }; });

  const watch = useCallback((s, enabled) => {
    if (!trackRef.current) { trackRef.current = createNarrator(); pickRef.current = createPicker(); }
    const ev = trackRef.current(s, performance.now()); // ปิดอยู่ก็ต้องดูต่อ — เปิดกลางแมตช์แล้วไม่ย้อนพูดเรื่องเก่า
    if (!ev || !enabled) return;
    const p = pending.current;
    loadPose(poseOf(ev.kind)).catch(() => {}); // โหลดท่าไว้ก่อนถึงจังหวะพูด
    if (!p || rankOf(ev.kind) >= rankOf(p.ev.kind)) pending.current = { ev, at: performance.now() };
  }, []);
  useEffect(() => { watch(state, on); }, [watch, state, on]);

  // ออกจากแมตช์ / ปิดผู้บรรยาย / มีฉากขึ้น = หยุดพูดทันที
  const phase = state?.gameState || null;
  const inMatch = !!phase && !["LOBBY", "TEAM_MODE", "CHAR_SELECT"].includes(phase);
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1), a = onNotice(f), b = onHush(f); return () => { a(); b(); }; }, []);
  const hush = !on || !inMatch || sceneOn({ state, intro, travel });
  const sayRef = useRef(null);
  useEffect(() => { sayRef.current = say; }, [say]);
  const doneTyping = useRef(false);
  useEffect(() => {
    if (!on || !inMatch) pending.current = null;
    if (!hush || !sayRef.current) return;
    const cut = sayRef.current;
    if (on && inMatch && cut.ev && !doneTyping.current && rankOf(cut.ev.kind) >= 4 && !pending.current) pending.current = { ev: cut.ev, text: cut.text, at: performance.now() };
    setSay(null);
  }, [hush, on, inMatch]);

  useEffect(() => {
    if (!on || !inMatch) return undefined;
    let tick = 0;
    const t = setInterval(() => {
      const L = live.current, s = L.state;
      if (s && ++tick % 5 === 0) watch(s, true); // เรื่องที่ขึ้นกับเวลา: คิดนาน · เงียบนาน
      const p = pending.current;
      if (!p || !s || L.speaking) return;
      const age = performance.now() - p.at, kind = p.ev.kind, over = s.gameState === "GAMEOVER";
      const big = over || (!!L.travel && !L.intro);
      const ready = !sceneOn(L) && (over ? age > 3200 : L.travel ? age > L.travel.durationMs * 0.5 : true); // ดาวตกถึงปลายทางแล้ว
      if (!ready) { if (age > (rankOf(kind) <= 2 ? EXPIRE_JOKE_MS : EXPIRE_MS) && !over) pending.current = null; return; }
      pending.current = null;
      doneTyping.current = false;
      setSay({ id: performance.now(), ev: p.ev, text: p.text || pickRef.current(p.ev), pose: poseOf(kind), who: peopleOf(p.ev, s), big, win: over });
    }, 200);
    return () => clearInterval(t);
  }, [on, inMatch, watch]);

  // เลื่อนปรับขนาดในเมนู: ไม่ได้พูดอยู่ = พูดตัวอย่างให้เห็นขนาดจริง
  //  ปรับตอนเธอกำลังพูด/เลื่อนออก = จดไว้ (wantRef) แล้วโชว์ต่อทันทีที่กล่องเดิมหายไป
  const wantRef = useRef(0);
  const sample = useCallback(() => {
    wantRef.current = 0;
    setSay({ id: performance.now(), text: "ขนาดเท่านี้กำลังดีไหมนะ~ บอกฉันได้เลย", pose: poseOf("chat"), who: [], big: false, win: false });
  }, []);
  useEffect(() => onScalePreview(() => { if (sayRef.current) wantRef.current = performance.now(); else sample(); }), [sample]);
  useEffect(() => {
    if (say || !wantRef.current) return undefined;
    if (performance.now() - wantRef.current > 1500) { wantRef.current = 0; return undefined; }
    const t = setTimeout(sample, 0);
    return () => clearTimeout(t);
  }, [say, sample]);

  // dev: __echoSay("night") / __echoSay("win", true) จาก console = ดูท่าและเสียงของบทนั้นทันที (ตัวที่สอง = ฉากใหญ่)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__echoSay = (kind, big = false, text = null) => setSay({ id: performance.now(), text: text || createPicker()({ kind, seed: String(Math.random()), name: "ภูผา", foe: "มะลิ", team: "A" }), pose: poseOf(kind), who: [{ name: "ภูผา", color: "#C0392B" }, { name: "มะลิ", color: "#2E9E4B" }], big, win: big });
  }, []);

  return say && !hush ? <Bubble key={say.id} say={say} onTyped={() => { doneTyping.current = true; }} onDone={() => setSay(null)} /> : null;
}

// ตัวเธอบน canvas: ปากตามเสียง + กะพริบตาเองเป็นระยะ
function Princess({ pose, mouth }) {
  const ref = useRef(null);
  const [im, setIm] = useState(null);
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let ok = true;
    loadPose(pose).then((x) => { if (ok) setIm(x); }).catch(() => {});
    return () => { ok = false; };
  }, [pose]);
  useEffect(() => {
    const t = setTimeout(() => setBlink((b) => !b), blink ? 130 : 1600 + Math.random() * 2400);
    return () => clearTimeout(t);
  }, [blink]);
  useEffect(() => { const g = ref.current && ref.current.getContext("2d"); if (g && im) drawPose(g, im, pose, mouth, blink); }, [im, pose, mouth, blink]);
  return <canvas ref={ref} width={ART_W} height={ART_H} />;
}

// ข้อความ + ชื่อผู้เล่นตัวใหญ่สีประจำตัว
function Runs({ list }) {
  return runs(list).map((r, i) => (r.who ? <strong key={i} className="enr-who" style={r.who.color ? { "--c": r.who.color } : undefined}>{r.text}</strong> : <span key={i}>{r.text}</span>));
}

function Bubble({ say, onTyped, onDone }) {
  const [n, setN] = useState(0);
  const [mouth, setMouth] = useState(0);
  const [out, setOut] = useState(false);
  const textRef = useRef(null);
  // ประโยคยาว/ชื่อยาว: ย่อตัวอักษรทีละขั้นจนพอดีกล่อง (ข้อความเต็มจองที่อยู่แล้วตั้งแต่แรก วัดครั้งเดียวพอ)
  useLayoutEffect(() => {
    const el = textRef.current, box = el && el.parentElement;
    if (!el || !box) return undefined;
    const fit = () => {
      const st = getComputedStyle(box), room = box.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom) - 6;
      for (let s = 1; s >= 0.6; s -= 0.05) { el.style.setProperty("--s", s.toFixed(2)); if (el.offsetHeight <= room && el.scrollWidth <= box.clientWidth + 1) break; }
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const [list] = useState(() => markNames(beats(say.text), say.who || []));
  const doneRef = useRef(onDone);
  const typedRef = useRef(onTyped);
  useEffect(() => { doneRef.current = onDone; typedRef.current = onTyped; });
  useEffect(() => {
    let i = 0, t = 0;
    const step = () => {
      if (clipPlaying()) { doneRef.current(); return; }
      if (i >= list.length) {
        setMouth(0);
        typedRef.current();
        t = setTimeout(() => { setOut(true); t = setTimeout(() => doneRef.current(), OUT_MS); }, say.win ? HOLD_WIN_MS : HOLD_MS);
        return;
      }
      const b = list[i++];
      setN(i);
      if (b.voice) { blip(b.c); if (i % 2) setMouth((m) => (m === 2 ? 1 : 2)); } else setMouth(0);
      t = setTimeout(step, b.ms);
    };
    t = setTimeout(step, 380); // ให้ตัวเลื่อนเข้ามาก่อน
    return () => clearTimeout(t);
  }, [list, say.win]);
  return (
    <div className={`enr${say.big ? " big" : ""}${say.win ? " win" : ""}${out ? " out" : ""}`} role="status" aria-label={`เจ้าหญิง Echo: ${say.text}`}>
      <span className="enr-panel" aria-hidden="true" />
      <span className="enr-art" aria-hidden="true"><Princess pose={say.pose} mouth={mouth} /></span>
      <span className="enr-box" aria-hidden="true">
        <b className="enr-name"><span>เจ้าหญิง</span><em>Echo</em></b>
        {/* ข้อความเต็มจองที่ไว้ก่อน (โปร่งใส) — กล่องไม่ขยับระหว่างพิมพ์ */}
        <span className="enr-text" ref={textRef}><span><Runs list={list.slice(0, n)} /></span><i><Runs list={list.slice(n)} /></i></span>
      </span>
    </div>
  );
}
