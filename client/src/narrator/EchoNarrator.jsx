// เจ้าหญิง Echo ผู้บรรยายในเกมปกติ (ผู้ใช้สั่ง 2026-12-17) — วางใน App ครั้งเดียว ลอยเหนือกระดาน/ฉากลูกโลก/หน้าจบเกม
//  กติกา: ไม่หยุดเกม ไม่รับเมาส์ · ไม่พูดทับวีดีโอ/ฉากศาล · ห้ามซ้อนฉากกลางวัน/กลางคืนและฉากลำดับเดิน (ผู้ใช้ 2026-12-17 — ขึ้นตอนพูดอยู่ = หยุดทันที) · ป้ายอื่นพูดทับได้ · รอนานเกิน = เลิกพูดเรื่องนั้น
//  ฉากใหญ่ (เปิดแมตช์ · เดินทาง · จบเกม) = ตัวครึ่งตัวมุมซ้ายล่าง · ระหว่างสู้ = รูปเล็กขอบซ้าย
import { useCallback, useEffect, useRef, useState } from "react";
import { clipPlaying } from "../audio";
import { noticeOn, onNotice } from "../ui/noticeBus";
import { createNarrator, rankOf } from "./events";
import { createPicker } from "./lines";
import { beats } from "./typing";
import { blip } from "./voice";
import { useNarratorOn } from "./narratorPref";
import { ART_W, ART_H, drawPose, loadPose, poseOf } from "./poses";
import "./narrator.css";

const HOLD_MS = 2000, HOLD_WIN_MS = 5200, EXPIRE_MS = 20000, EXPIRE_JOKE_MS = 10000, OUT_MS = 320;

// ฉากที่ห้ามพูดทับ: กลางวัน/กลางคืน · ลำดับเดิน — รวมช่วงเปลี่ยนเทิร์นที่นำหน้าสองฉากนี้ (ไม่งั้นพูดได้ครึ่งประโยคแล้วโดนตัด)
const quietScene = (s) => noticeOn("cycle") || noticeOn("order") || (!!s && (s.gameState === "ORDER" || s.gameState === "TRANSITION"));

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

  // ออกจากแมตช์ / ปิดผู้บรรยาย / วีดีโอขึ้น = หยุดพูดทันที
  const phase = state?.gameState || null;
  const inMatch = !!phase && !["LOBBY", "TEAM_MODE", "CHAR_SELECT"].includes(phase);
  const video = phase === "CUTSCENE" && !!state?.cutscene;
  const [, bump] = useState(0);
  useEffect(() => onNotice(() => bump((n) => n + 1)), []);
  const hush = !on || !inMatch || video || !!state?.court || quietScene(state);
  useEffect(() => { if (hush) setSay(null); if (!on || !inMatch) pending.current = null; }, [hush, on, inMatch]);

  useEffect(() => {
    if (!on || !inMatch) return undefined;
    let tick = 0;
    const t = setInterval(() => {
      const L = live.current, s = L.state;
      if (s && ++tick % 5 === 0) watch(s, true); // เรื่องที่ขึ้นกับเวลา: คิดนาน · เงียบนาน
      const p = pending.current;
      if (!p || !s || L.speaking) return;
      const age = performance.now() - p.at, kind = p.ev.kind, over = s.gameState === "GAMEOVER";
      const blocked = quietScene(s) || clipPlaying() || !!s.court || (s.gameState === "CUTSCENE" && !!s.cutscene);
      let big = false, ready = false;
      if (/^start/.test(kind) && L.intro) { big = true; ready = age > 1500; }
      else if (/^region/.test(kind) && L.travel) { big = true; ready = age > L.travel.durationMs * 0.5; } // ดาวตกถึงปลายทางแล้ว
      else if (over) { big = true; ready = age > 1800; }
      else ready = !L.intro && !L.travel;
      if (blocked || !ready) { if (age > (rankOf(kind) <= 2 ? EXPIRE_JOKE_MS : EXPIRE_MS) && !over) pending.current = null; return; }
      pending.current = null;
      setSay({ id: performance.now(), text: pickRef.current(p.ev), pose: poseOf(kind), big, win: over });
    }, 200);
    return () => clearInterval(t);
  }, [on, inMatch, watch]);

  // dev: __echoSay("night") / __echoSay("win", true) จาก console = ดูท่าและเสียงของบทนั้นทันที (ตัวที่สอง = ฉากใหญ่)
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    window.__echoSay = (kind, big = false) => setSay({ id: performance.now(), text: createPicker()({ kind, seed: String(Math.random()), name: "ภูผา", foe: "มะลิ", team: "A" }), pose: poseOf(kind), big, win: big });
  }, []);

  return say && !hush ? <Bubble key={say.id} say={say} onDone={() => setSay(null)} /> : null;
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

function Bubble({ say, onDone }) {
  const [n, setN] = useState(0);
  const [mouth, setMouth] = useState(0);
  const [out, setOut] = useState(false);
  const [list] = useState(() => beats(say.text));
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });
  useEffect(() => {
    let i = 0, t = 0;
    const step = () => {
      if (clipPlaying()) { doneRef.current(); return; }
      if (i >= list.length) {
        setMouth(0);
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
      <span className="enr-art" aria-hidden="true"><Princess pose={say.pose} mouth={mouth} /></span>
      <span className="enr-box" aria-hidden="true">
        <b>เจ้าหญิง Echo</b>
        {/* ข้อความเต็มจองที่ไว้ก่อน (โปร่งใส) — กล่องไม่ขยับระหว่างพิมพ์ */}
        <span className="enr-text"><span>{list.slice(0, n).map((b) => b.c).join("")}</span><i>{list.slice(n).map((b) => b.c).join("")}</i></span>
      </span>
    </div>
  );
}
