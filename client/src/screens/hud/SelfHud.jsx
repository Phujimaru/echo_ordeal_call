// แผงตัวเรา (จอคอม/แท็บเล็ต) — กระจกน้ำเงินตัดมุม ตามดีไซน์ HudMain ที่ผู้ใช้อนุมัติ
//  ซ้ายล่าง = แผงตัวละคร+แต้มสกิล · กลางล่าง = แต้ม/มือไพ่/จั่ว-เปิดไพ่ · ขวาล่าง = กระเป๋า/ร้านค้า/สกิล · ซ้ายบน = รอบ/เวลา/ภูมิภาค
//  คอมโพเนนต์ในไฟล์นี้วาดอย่างเดียว — เงื่อนไขกดได้/ไม่ได้ทั้งหมดส่งมาจาก GameBoard (Game.jsx) ผ่าน props
import { useLayoutEffect, useRef, useState } from "react";
import "./hud.css";

// สีประจำหมวดสถานะ (จาก cls ของ STATUS_INFO) — ใช้ย้อมช่องไอคอนกับตัวเลข
const TONES = [
  ["bg-echo-hp", "#ff6b81"],
  ["bg-echo-ice", "#f0c868"],
  ["bg-echo-magenta", "#e59ae0"],
  ["bg-echo-cyan", "#7fe0d0"],
  ["bg-echo-armor", "#7fb8e6"],
  ["bg-orange-500", "#f7a14a"],
  ["bg-purple-700", "#c084fc"],
];
export function toneOf(cls = "") {
  const hit = TONES.find(([k]) => cls.split(" ").includes(k));
  return hit ? hit[1] : "#a9bcd6";
}

// ป้ายภาษาอังกฤษจาก statusEntries → ไทย/ทับศัพท์ (แปลเฉพาะใน HUD ไม่แตะข้อมูลต้นทาง)
//  ชื่อเฉพาะ (ชื่อท่า/ชื่ออาวุธ/ชื่อร่าง เช่น Resentful Scabbard, Rider Kick, PUT ON) คงเดิม
const LABEL_TH = [
  ["Sun Charge", "ชาร์จสุริยะ"],
  ["Solar", "โซลาร์"],
  ["Energy", "พลังงาน"],
  ["Stamina ชาร์จ", "ชาร์จสตามินา"],
  ["Dempsey Charge", "ชาร์จเดมป์ซีย์"],
  ["[Armor]", "อาร์เมอร์"],
  ["Poise", "พอยส์"],
];
export function thLabel(label = "") {
  let out = String(label);
  for (const [en, th] of LABEL_TH) out = out.split(en).join(th);
  return out;
}

// ทรัพยากรตัวละคร = รายการที่ไม่ได้มาจาก p.statuses และมีตัวนับ "x/y" ในชื่อ (Energy 4/16, กระสุน 2/3 …)
const COUNTER_RE = /(\d+)\s*\/\s*(\d+)/;
export function splitEntries(entries, raw) {
  const res = [];
  const list = [];
  for (const it of entries) {
    const m = !(raw && it.key in raw) && COUNTER_RE.exec(it.label || "");
    if (m) {
      const label = it.label.replace(m[0], "").replace(/\s+/g, " ").replace(/^[\s·]+|[\s·]+$/g, "");
      res.push({ ...it, short: label ? thLabel(label) : "", cur: Number(m[1]), max: Number(m[2]) }); // ไม่มีชื่อ (ตัวเลขล้วน) = ""
    } else list.push(it);
  }
  return { res, list };
}

// เหรียญทอง (ใช้ซ้ำได้ทั้ง HUD)
export function CoinIcon({ size = 22 }) {
  return (
    <svg className="hud-coin-ico" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#a8781f" />
      <circle cx="12" cy="11.4" r="9.6" fill="#f0c868" />
      <circle cx="12" cy="11.4" r="6.4" fill="none" stroke="#b8862a" strokeWidth="1.6" />
      <path d="M12 7.6v7.6M9.8 9.6h4.4M9.8 13.2h4.4" stroke="#8a5f14" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.2 8.4a7 7 0 0 1 4-3.4" fill="none" stroke="#fff4c8" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}


// ---------- ซ้ายล่าง: แผงตัวละคร (ดีไซน์ E1 ปรับ) ----------

// ---------- ลิ้นชักสถานะ (ชิดขอบซ้ายจอ) ----------


// ---------- กลางล่าง: แต้ม · มือไพ่ · จั่ว/เปิดไพ่ ----------

// ---------- ขวาล่าง: กระเป๋า · ร้านค้า · ตราสกิล 3 ช่อง ----------

// ---------- กล่องรวมทั้งสามกลุ่ม + เลื่อนลงซ่อนตอนเลือกเป้าหมาย ----------
//  hidden = กำลังเลือกเป้าหมาย/เป็นฝ่ายโจมตี — แผงทั้งหมด (รวมลิ้นชักสถานะ) หลบพ้นจอ เหลือแค่ปุ่มลูกศรไว้เรียกกลับมาดูชั่วคราว
//  zoom = ตัวคูณขนาด (หน่วยฐานดีไซน์ 1440×810 → px ของกระดาน) แต่ละกลุ่มขยายจากมุมที่ยึดไว้
//  กลุ่มกลางวางในช่องว่างจริงระหว่างซ้ายกับขวา (วัดจริง) — ความกว้างไม่พอ = ย่อทั้งชุดลงจนเรียงได้ ห้ามทับกันเด็ดขาด
const EDGE_L = 18; // ระยะขอบ (หน่วยฐาน)
const EDGE_R = 20;
const GAP = 16;
//  mode = "draw" (ช่วงจั่ว: เหลือแค่กลุ่มกลาง) | "turn" (ตาเรา) | "watch" (ตาคนอื่น/ช่วงอื่น — แผงซ้ายย่อ)
export function SelfHud({ hidden = false, noPeek = false, lowQ = false, zoom = 1, mode = "turn", panel, center, right, drawer }) {
  const dockRef = useRef(null);
  const leftRef = useRef(null);
  const centerRef = useRef(null);
  const rightRef = useRef(null);
  const [m, setM] = useState({ dockW: 0, leftW: 520, leftH: 240, centerW: 344, rightW: 442 });
  // วัดขนาดจริงของแต่ละกลุ่ม (ก่อนขยาย) + ความกว้างกระดาน
  useLayoutEffect(() => {
    const els = [dockRef.current, leftRef.current, centerRef.current, rightRef.current];
    if (els.some((e) => !e) || typeof ResizeObserver === "undefined") return undefined;
    const read = () => setM({
      dockW: els[0].clientWidth,
      leftW: els[1].offsetWidth,
      leftH: els[1].offsetHeight,
      centerW: els[2].offsetWidth,
      rightW: els[3].offsetWidth,
    });
    const ro = new ResizeObserver(read);
    els.forEach((e) => ro.observe(e));
    return () => ro.disconnect();
  }, []);
  const [peek, setPeek] = useState(false);
  const [prevHidden, setPrevHidden] = useState(hidden);
  if (prevHidden !== hidden) {
    setPrevHidden(hidden);
    setPeek(false);
  }
  const away = hidden && !peek;
  // ซ่อนแล้วห้ามโฟกัสค้างในแผง (React 18 ยังไม่รองรับ prop inert → ตั้ง attribute เอง)
  useLayoutEffect(() => {
    const el = dockRef.current;
    if (!el) return;
    if (away) {
      if (el.contains(document.activeElement)) document.activeElement.blur();
      el.setAttribute("inert", "");
    } else el.removeAttribute("inert");
  }, [away]);

  // ความกว้างรวมที่ต้องใช้ (หน่วยฐาน) → ถ้ากระดานแคบกว่า ย่อตัวคูณลงจนสามกลุ่มเรียงแถวเดียวได้พอดี
  const need = EDGE_L + m.leftW + GAP + m.centerW + GAP + m.rightW + EDGE_R;
  const k = m.dockW ? Math.min(zoom, m.dockW / need) : zoom;
  // ช่องว่างระหว่างกลุ่มซ้ายกับขวา (px ของกระดาน) — กลุ่มกลางอยู่กลางจอถ้าได้ ไม่งั้นเลื่อนเข้าช่องว่าง
  const gapL = (EDGE_L + m.leftW + GAP) * k;
  const gapR = m.dockW - (EDGE_R + m.rightW + GAP) * k;
  const cw = m.centerW * k;
  const cx = m.dockW ? Math.min(Math.max(m.dockW / 2, gapL + cw / 2), Math.max(gapL + cw / 2, gapR - cw / 2)) : null;
  return (
    <>
      <div
        ref={dockRef}
        className="hud-dock"
        data-away={away ? "true" : "false"}
        data-mode={mode}
        data-instant={lowQ ? "true" : "false"}
        aria-hidden={away ? "true" : undefined}
        style={{ "--hud-k": k, "--hud-panel-h": `${m.leftH}px` }}
      >
        {drawer && <div className="hud-drawer-zone">{drawer}</div>}
        <div ref={leftRef} className="hud-grp hud-left">{panel}</div>
        <div ref={centerRef} className="hud-grp hud-center" style={cx != null ? { left: cx } : undefined}>{center}</div>
        <div ref={rightRef} className="hud-grp hud-right">{right}</div>
      </div>
      {hidden && !noPeek && (
        <button type="button" className="hud-peek" style={{ "--hud-k": k }} data-peek={peek ? "true" : "false"} onClick={() => setPeek((v) => !v)} aria-expanded={peek} aria-label={peek ? "ซ่อนแผงผู้เล่น" : "แสดงแผงผู้เล่น"}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
    </>
  );
}

// ---------- ซ้ายบน: กลางวัน/คืน · รอบ · เวลา · ภูมิภาค ----------
function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="#f0c868" />
      <path d="M12 1.5V4M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" stroke="#f0c868" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d="M15 3a9 9 0 1 0 6 12A7 7 0 1 1 15 3Z" fill="#bcd3ea" />
    </svg>
  );
}
// Fodlan: ไอคอนสภาพอากาศของด่าน (server/fodlan.js WEATHER_KINDS)
const WEATHER_ICON = { storm: "⛈️", miasma: "☠️", tsunami: "🌊", blizzard: "🌨️", aura: "✳️", eos_storm: "⛈️", eos_fog: "🌫️", eos_sand: "🌪️", eos_snow: "🌨️", eos_magnet: "🧲", nt_storm: "🌀", nt_sharks: "🦈", nt_silt: "🟤", nt_eruption: "🌋", nt_quake: "💥", nt_maelstrom: "🌀", nt_cold: "🥶", nt_dark: "🌑" };
export function HudTopBar({ night, round, timer, journey, onJourney, onGuide, zoom = 1 }) {
  if (round == null && !journey) return null;
  return (
    <div className="hud-top hud-glass" style={{ "--hud-k": zoom }}>
      <span className="hud-top-cycle" title={night ? "กลางคืน" : "กลางวัน"}>{night ? <MoonIcon /> : <SunIcon />}</span>
      {round != null && (
        <>
          <span className="hud-top-round"><span className="hud-top-k">รอบที่</span><span className="hud-top-n">{round}</span></span>
          {timer}
        </>
      )}
      {journey && (
        <>
          {round != null && <span className="hud-top-div" aria-hidden="true" />}
          <button type="button" className="hud-top-region" onClick={onJourney} title="ผลของภูมิภาคนี้">
            <span className="hud-top-gem" style={{ background: `linear-gradient(135deg, ${journey.glow || journey.color}, ${journey.color})` }}>
              <span>{journey.numeral}</span>
            </span>
            <span className="hud-top-text">
              <span className="hud-top-name">{journey.name}</span>
              {journey.eos ? (
                <span className="hud-top-sub">
                  {/* Eos PVE: ไอคอนสถานการณ์ตอนนี้ (กดปุ่ม = แผงสรุป EosSituation — ผู้ใช้สั่ง 2026-11-10) */}
                  <span style={{ whiteSpace: "nowrap", letterSpacing: 1 }}>{(journey.sit || []).slice(0, 6).map((s) => s.icon).join(" ")}</span>
                  {journey.alert > 0 && <span className="hud-top-eosbadge">{journey.alert}</span>}
                </span>
              ) : (
                <span className="hud-top-sub">{journey.depthText ? `${journey.depthText} ม. · ` : Number.isFinite(journey.depth) && `−${Math.abs(journey.depth).toLocaleString("en-US")} ม. · `}{journey.turnsLeft != null ? `อีก ${journey.turnsLeft} เทิร์น` : "ปลายทางสุดท้าย"}{journey.weather && ` · ${WEATHER_ICON[journey.weather.kind] || "🌦️"} ${journey.weather.left}`}{journey.attr && <b className="hud-top-attr"> · {journey.attr}</b>}</span>
              )}
            </span>
          </button>
          {/* Nautilus: ปุ่มอ่านคำอธิบายลูกเล่นของชั้น (ผู้ใช้สั่ง 2026-11-19 — แค่ "?") */}
          {onGuide && <button type="button" className="hud-top-guide" onClick={onGuide} aria-label="ลูกเล่น">?</button>}
        </>
      )}
    </div>
  );
}
