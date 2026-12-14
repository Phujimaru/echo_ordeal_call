// โทคิซากิ คุรุมิ — ฉากหมุนเวลาเต็มจอ (Yud Aleph = เดินหน้า · Yud Bet = ย้อนกลับ) · state.kurumiTime { seq, mode, from, to, secs }
//  โทนดำ-แดง (ผู้ใช้ 2026-12-14): นาฬิกาซาฟคิเอลยักษ์สีเลือด · วงเลขโรมันหมุนสวนกัน · เข็มหมุนบ้าคลั่ง (ย้อน = ทวนเข็ม)
//  เลขเทิร์นนับทีละเทิร์นจาก from → to (ช้าแล้วเร่ง) · เลขสุดท้ายกระแทก + ฆ้อง + จอสั่น · เสียงติ๊กต็อกเร่ง (ย้อน = เล่นถอยหลัง)
//  เพลงย้อน/ไปข้างหน้าเล่นผ่าน state.skillMusic (เล่นครั้งเดียวจนจบ) · ขยับด้วย transform/opacity เท่านั้น · เคารพ prefers-reduced-motion
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSfx } from "../../audio";
import "./kurumiTimeScene.css";

const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const C = 500;
let lastSeq = 0; // seq ที่เล่นไปแล้ว (ข้ามการ remount — คลิปอื่นทำให้ฉากถูกถอดแล้วใส่ใหม่)
const polar = (r, deg) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];

// จังหวะของเลขเทิร์น (ms หลังเริ่มฉาก): ก้าวแรกช้า แล้วเร่ง — ก้าวสุดท้ายกระแทก
function stepTimes(n, total) {
  const start = 1100, end = total - 1500;
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    out.push(Math.round(start + (end - start) * (1 - Math.pow(1 - t, 1.8))));
  }
  return out;
}

export default function KurumiTimeScene({ scene: sceneProp, lowQ = false }) {
  // dev: window.__kurumiScene("rewind" | "forward") เล่นฉากตัวอย่าง (หน้า ?hud=1&game=1&demo=kurumi)
  const [dev, setDev] = useState(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__kurumiScene = (mode = "rewind") => setDev({ seq: Date.now(), mode, from: 7, to: mode === "rewind" ? 2 : 12, secs: 7.5 });
    return () => { delete window.__kurumiScene; };
  }, []);
  const scene = dev && (!sceneProp || dev.seq > (sceneProp.seq || 0)) ? dev : sceneProp;
  const [shown, setShown] = useState(null); // ฉากที่กำลังเล่น (ล็อก seq)
  const [num, setNum] = useState(0);
  const [beat, setBeat] = useState(0); // นับก้าว (รีสตาร์ทแอนิเมชันตัวเลข)
  const [slam, setSlam] = useState(false);
  const timers = useRef([]);

  useEffect(() => {
    if (!scene || !scene.seq || scene.seq <= lastSeq) return;
    lastSeq = scene.seq;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const total = Math.round((scene.secs || 7.5) * 1000);
    const dir = scene.to >= scene.from ? 1 : -1;
    const n = Math.abs(scene.to - scene.from);
    setShown({ ...scene, total, dir });
    setNum(scene.from);
    setBeat(0);
    setSlam(false);
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms));
    at(250, () => playSfx(dir < 0 ? "kurumi_rewind" : "kurumi_forward"));
    stepTimes(n, total).forEach((ms, i) => {
      at(ms, () => {
        setNum(scene.from + dir * (i + 1));
        setBeat((b) => b + 1);
        if (i === n - 1) { setSlam(true); playSfx("kurumi_bell"); }
        else playSfx("kurumi_tick");
      });
    });
    at(total, () => setShown(null));
    return undefined;
  }, [scene]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!shown) return null;
  const back = shown.dir < 0;
  const name = back ? "Yud Bet" : "Yud Aleph";
  const numeral = back ? "XII" : "XI";
  const style = { "--kts-total": `${shown.total}ms` };
  return createPortal((
    <div className="kts" data-mode={back ? "rewind" : "forward"} data-lowq={lowQ ? "true" : "false"} data-slam={slam ? "true" : "false"} style={style} aria-hidden="true">
      <div className="kts-veil" />
      <div className="kts-vignette" />
      {/* นาฬิกายักษ์ */}
      <div className="kts-clock">
        <svg viewBox="0 0 1000 1000" className="kts-svg">
          <defs>
            <radialGradient id="kts-face" cx="50%" cy="50%" r="55%">
              <stop offset="0" stopColor="#2a0006" />
              <stop offset=".62" stopColor="#120003" />
              <stop offset="1" stopColor="#000" />
            </radialGradient>
            <radialGradient id="kts-core" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#ff3a52" stopOpacity=".55" />
              <stop offset="1" stopColor="#ff3a52" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx={C} cy={C} r="470" fill="url(#kts-face)" />
          <circle cx={C} cy={C} r="470" className="kts-rim" />
          <circle cx={C} cy={C} r="440" className="kts-rim-thin" />
          {/* วงขีดนาที (หมุนช้าสวน) */}
          <g className="kts-ring kts-ring-ticks">
            {Array.from({ length: 60 }, (_, i) => {
              const big = i % 5 === 0;
              const [x1, y1] = polar(432, i * 6);
              const [x2, y2] = polar(big ? 396 : 414, i * 6);
              return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={big ? "kts-tick big" : "kts-tick"} />;
            })}
          </g>
          {/* เลขโรมันวงนอก */}
          <g className="kts-ring kts-ring-out">
            {ROMAN.map((r, i) => {
              const [x, y] = polar(345, i * 30);
              return <text key={r} x={x} y={y} className={`kts-num${r === numeral ? " on" : ""}`} textAnchor="middle" dominantBaseline="central">{r}</text>;
            })}
          </g>
          {/* วงในหมุนสวน (เลขเล็ก) */}
          <g className="kts-ring kts-ring-in">
            {ROMAN.map((r, i) => {
              const [x, y] = polar(235, i * 30 + 15);
              return <text key={r} x={x} y={y} className="kts-num small" textAnchor="middle" dominantBaseline="central">{r}</text>;
            })}
            <circle cx={C} cy={C} r="270" className="kts-rim-thin" />
          </g>
          <circle cx={C} cy={C} r="200" fill="url(#kts-core)" className="kts-core" />
          {/* เข็ม */}
          <g className="kts-hand kts-hand-long"><path d={`M${C} ${C + 50} L${C - 9} ${C} L${C - 3} ${C - 400} L${C} ${C - 440} L${C + 3} ${C - 400} L${C + 9} ${C} Z`} /></g>
          <g className="kts-hand kts-hand-short"><path d={`M${C} ${C + 34} L${C - 12} ${C} L${C - 5} ${C - 250} L${C} ${C - 280} L${C + 5} ${C - 250} L${C + 12} ${C} Z`} /></g>
          <circle cx={C} cy={C} r="22" className="kts-pin" />
        </svg>
      </div>
      {/* เศษเข็ม/รอยร้าวแดงพุ่งออก */}
      {!lowQ && (
        <div className="kts-shards">
          {Array.from({ length: 18 }, (_, i) => (
            <i key={i} style={{ "--a": `${(i / 18) * 360 + (i % 3) * 7}deg`, "--d": `${(i % 5) * 0.12}s`, "--l": `${34 + (i % 4) * 9}vmin` }} />
          ))}
        </div>
      )}
      {/* เลขเทิร์น */}
      <div className="kts-turn">
        <div className="kts-turn-label">เทิร์น</div>
        <div key={beat} className="kts-turn-num" data-dir={back ? "down" : "up"}>{num}</div>
        <div className="kts-turn-ghost" key={`g${beat}`}>{num}</div>
      </div>
      <div className="kts-title">
        <b>{numeral}</b>
        <span>{name}</span>
      </div>
      <div className="kts-flash" />
    </div>
  ), document.body); // พอร์ทัล: อยู่เหนือ HUD ทุกชั้น (HUD มี stacking context ของตัวเอง)
}
