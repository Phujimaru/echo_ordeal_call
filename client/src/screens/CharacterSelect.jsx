import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { clickSound } from "../audio";
import { socket } from "../socket";
import { FALLBACK } from "../data/avatars";
import { POSITION_COLORS } from "../data/positions";
import GlobeCanvas from "../globe/GlobeCanvas";
import { SharedGlobeContext } from "../globe/SharedGlobe";
import { setHeroHandoff } from "../oc/heroHandoff";
import { OcScreen, OcButton } from "../oc/ui";
import { preloadPortraits, getPortrait, portraitDone } from "../oc/charselect/portraits";
import "../oc/charselect/charselect.css";
import "../oc/charselect/charGrid.css";
import CharStats from "../oc/charselect/CharStats";
import { ELEMENTS, SKILL_ELEMENTS } from "../data/elements";

// หน้าเลือกตัวละคร (ผู้ใช้เลือกแบบ "ตารางรูป + แผงใหญ่" 2026-12-04 แทนการ์ดโคจรรอบลูกโลก)
//  แท็บเผ่าด้านบน (ทั้งหมด + เผ่าจาก roster.race) · ตารางรูปหน้าหกเหลี่ยมเรียงแบบรังผึ้ง ขนาดคำนวณให้ครบทุกตัวในจอเดียว (fitHoneycomb)
//  ชี้ = แผงขวาแสดงตัวนั้นชั่วคราว · กด = เลือก (ค้างบนแผง + ปุ่มยืนยันใช้ได้) · กดตัวเดิม/ที่ว่าง/Esc = เลิกเลือก
//  แผง: ภาพเต็มตัว · ชื่อ · เผ่า · สถิติ (เลือก/ชนะ/อัตราชนะ จาก socket "charStats" ชุดเดียวกับแถบสถิติ) · สกิล (ชี้ = คำอธิบายลอยข้างแผง) · โหมด · ยืนยัน
//  คีย์ลัด: Esc = ปิดสถิติ / เลิกเลือก · Enter = ยืนยัน · ลูกศร = เลื่อนตัวที่เลือกในตาราง
//  ยืนยัน (ช่วงก่อนเข้าเกม) = ส่งกรอบภาพเต็มตัวให้ห้องรอ (heroHandoff) ทำภาพบินไปเป็นตราโปรไฟล์
//  ลูกโลกร่วมยังอยู่ (เลื่อนไปหลังแผงขวา) เพื่อให้ฉากต่อเนื่องกับหน้าเลือกที่นั่ง/ห้องรอ

// หมวด = เผ่าพันธุ์ (characters/_race.js ผ่าน roster.race) · order = ลำดับในตาราง (ตัวที่ไม่อยู่ใน order ต่อท้าย)
const RACE_GROUPS = [
  { key: "human", label: "มนุษย์", color: "#3d8bd9", order: ["ophy", "muimi", "sliver_bullet", "sora_otosumi", "raido_hikaru", "yuna", "fern", "kate", "giorno_giovanna", "midoriya_izuku", "emiya_shirou", "emiya_kiritsugu", "roland", "magna", "kusakabe_shinra", "trafalgar_law", "naruhodo_ryuichi", "yugi_muto", "yuki_makoto", "gyro_zeppeli", "diego_alt", "funny_valentine", "gray", "armstrong", "ryougi", "daisuke", "yaguruma", "kagami", "tsurugi", "kenzo_suga"] },
  { key: "divine", label: "เทพ", color: "#e0a526", order: ["echo", "arjuna", "gilgamesh_fake"] },
  { key: "spirit", label: "ภูต", color: "#2fb5a0", order: ["ice_spike", "oberon_summer", "celine", "joshua_rosfield"] },
  { key: "demon", label: "ปีศาจ", color: "#9b4f96", order: ["vergil", "kurenai_otoya", "oberon_vortigern", "master"] },
  { key: "undead", label: "อันเดด", color: "#5b6b86", order: ["dio_brando", "kensaki_kazuma", "inui_takumi"] },
  { key: "machine", label: "เครื่องจักร", color: "#8a6a3c", order: ["old_truck", "freddy_fazbear", "foxy"] },
  { key: "beast", label: "สัตว์อสูร", color: "#c0392b", order: ["kira", "aizen_makoto"] },
  { key: "dragon", label: "มังกร", color: "#2e7d4b", order: ["diego_dino"] },
];
// ตัวที่ยังไม่มีเผ่า (ข้อมูลใหม่) — รวมไว้หมวดสุดท้าย
const OTHER_GROUP = { key: "_other", label: "อื่นๆ", color: "#8BA3C2", order: [] };
const ALL = "_all";

function charsInGroup(roster, g) {
  const idx = (c) => { const i = g.order.indexOf(c.id); return i < 0 ? 999 : i; };
  return roster.filter((c) => !c.hidden && c.race === g.key).sort((a, b) => idx(a) - idx(b));
}

// ลูกโลกร่วม: เลื่อนไปหลังแผงขวา
const GLOBE_LAYOUT = { x: 0.62, y: 0.12, s: 0.82 };

// ช่องหกเหลี่ยมยอดแหลม กว้าง:สูง = 7:8 (ตรงกับภาพครอปใน portraits.js 320×366) · แถวถัดไปเลื่อนขึ้น 1/4 ช่อง + เยื้องครึ่งช่อง
const HEX_H = 8 / 7, GAP = 0.07, CELL_MAX = 128, CELL_MIN = 34;
function fitHoneycomb(n, W, H) {
  if (!n || W <= 0 || H <= 0) return { cols: Math.max(1, n), size: CELL_MIN };
  let best = { cols: n, size: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const byW = W / ((cols + (rows > 1 ? 0.5 : 0)) * (1 + GAP));
    const byH = H / (HEX_H * (1 + 0.75 * (rows - 1)) + GAP * 0.87 * (rows - 1));
    const size = Math.min(byW, byH, CELL_MAX);
    // ขนาดเท่ากัน (ชนเพดาน CELL_MAX) = เอาแบบแถวยาวกว่า (หมวดเล็กเรียงแถวเดียว ไม่ซิกแซก)
    if (size >= best.size - 0.01) best = { cols, size };
  }
  return { cols: best.cols, size: Math.max(CELL_MIN, Math.floor(best.size)) };
}

// รูปหน้าในช่อง — วาดจากภาพที่ portraits.js ถอดรหัส+ครอปไว้แล้ว (ไม่ถอดรหัสไฟล์ใหญ่ 50 ไฟล์พร้อมกัน)
function HexArt({ c }) {
  const cvRef = useRef(null);
  const [, bump] = useState(0);
  const e = c.img ? getPortrait(c.img) : null;
  const state = e ? e.state : "fail";
  useEffect(() => {
    if (!e || portraitDone(e)) return undefined;
    const fn = () => bump((n) => n + 1);
    getPortrait(e.url, fn);
    if (portraitDone(e)) fn();
    return () => e.waiters.delete(fn);
  }, [e, state]);
  useLayoutEffect(() => {
    const cv = cvRef.current;
    if (state !== "ok" || !cv || !e.bmp) return;
    cv.width = e.bmp.width; cv.height = e.bmp.height;
    cv.getContext("2d").drawImage(e.bmp, 0, 0);
  }, [e, state]);
  if (state === "fail") return <span className="csg-emoji" aria-hidden="true">{FALLBACK[c.avatar] || "🙂"}</span>;
  return <canvas ref={cvRef} className={`csg-art${state === "ok" ? " ok" : ""}`} width={1} height={1} />;
}

// ภาพเต็มตัวบนแผง — โหลดไม่ได้ = อีโมจิสำรอง
function FullArt({ c, imgRef }) {
  const [bad, setBad] = useState(null);
  if (!c.img || bad === c.img) return <span className="csg-full-emoji" aria-hidden="true">{FALLBACK[c.avatar] || "🙂"}</span>;
  return <img ref={imgRef} key={c.img} className="csg-full-img" src={c.img} alt="" draggable={false} decoding="async" onError={() => setBad(c.img)} />;
}

// ประเภทสกิลจากป้าย — ใช้แต่งสีหัวแถว
// ไอคอนประเภทสกิล (เส้น currentColor) — ติดตัว = โล่ · พื้นฐาน = ดาบ · รอง = ประกายคู่ · ท่าไม้ตาย = ระเบิดดาว
const SKI = { viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" };
const SK_ICON = {
  passive: <svg {...SKI}><path d="M16 4l10 4v7c0 6.5-4.3 11-10 13C10.3 26 6 21.5 6 15V8z" /><path d="M11.5 16l3.2 3.2L21 12.8" /></svg>,
  basic: <svg {...SKI}><path d="M24 4l4 4L13 23l-4-4z" /><path d="M8.5 18.5l5 5M6 26l4.2-4.2M5 22l5 5" /></svg>,
  sec: <svg {...SKI}><path d="M12 4l2.2 6.3L20 12l-5.8 1.8L12 20l-2.2-6.2L4 12l5.8-1.7z" /><path d="M23 16l1.4 3.6L28 21l-3.6 1.4L23 26l-1.4-3.6L18 21l3.6-1.4z" /></svg>,
  ult: <svg {...SKI}><path d="M16 3l2.6 7.4L26 8l-3.6 6.9L29 18l-7.3 1.6L23 27l-7-4.2L9 27l1.3-7.4L3 18l6.6-3.1L6 8l7.4 2.4z" /><circle cx="16" cy="16" r="3.2" /></svg>,
};
// รูปสกิลในหกเหลี่ยม — โหลดไม่ได้ = ไอคอนประเภทแทน
function SkillArt({ src, fallback }) {
  const [bad, setBad] = useState(false);
  if (bad) return fallback;
  return <img src={src} alt="" draggable={false} decoding="async" onError={() => setBad(true)} />;
}
const skillKind = (label) => (label.startsWith("ท่าไม้ตาย") ? "ult" : label.startsWith("ติดตัว") ? "passive" : label.startsWith("สกิลรอง") ? "sec" : "basic");

// สีตัวอักษรบนพื้นสีเผ่า — พื้นสว่างใช้ตัวเข้ม
function inkOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#fff";
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? "#13305a" : "#fff";
}

const nowMs = () => performance.now();

// รายการสกิลที่แผงแสดง (สกิลติดตัว 2+ มีเฉพาะบางตัว)
function skillRows(sel) {
  const skills = [];
  if (!sel) return skills;
  const els = SKILL_ELEMENTS[sel.id] || {};
  const push = (label, slot) => sel[slot] && skills.push({ label, skill: sel[slot], els: els[slot] || null });
  push("ติดตัว", "passive");
  push("ติดตัว 2", "passive2");
  push("ติดตัว 3", "passive3");
  push("ติดตัว 4", "passive4");
  push("ติดตัว 5", "passive5");
  push("สกิลพื้นฐาน", "basic");
  push("สกิลรอง", "secondary");
  push("ท่าไม้ตาย", "ultimate");
  return skills;
}

// สถิติจาก host (server/charStats.js) — ข้อมูลเก่า = { [id]: stats } ตรงๆ
const statsOf = (data) => (data && typeof data === "object" ? data.chars || data : {});
const rateText = (s) => {
  if (!s || !(s.picks > 0)) return "—";
  const r = (s.wins / s.picks) * 100;
  return `${r % 1 === 0 ? r : r.toFixed(1)}%`;
};

// confirmLabel / backLabel / title: ปรับข้อความหน้าจอได้ (ค่าเริ่มต้นใช้ตอนเลือกตัวก่อนเข้าห้องรอ)
export default function CharacterSelect({ roster, position, color: myColor, name, takenChars = [], confirmLabel = "ยืนยัน", backLabel = "ย้อนกลับ", title, onConfirm, onBack }) {
  const color = myColor || POSITION_COLORS[position] || "#9B4F96";
  // อยู่บนลูกโลกร่วม = ช่วงก่อนเข้าเกม (ต่อไปคือห้องรอ) → ส่งภาพหลักต่อให้ห้องรอ
  const preGame = !!useContext(SharedGlobeContext);

  const grouped = useMemo(() => {
    const gs = RACE_GROUPS.map((g) => ({ ...g, chars: charsInGroup(roster, g) })).filter((g) => g.chars.length > 0);
    const rest = roster.filter((c) => !c.hidden && !RACE_GROUPS.some((g) => c.race === g.key));
    if (rest.length) gs.push({ ...OTHER_GROUP, chars: rest });
    return gs;
  }, [roster]);
  const orderedRoster = useMemo(() => grouped.flatMap((g) => g.chars), [grouped]);
  const groupOf = useMemo(() => {
    const m = new Map();
    grouped.forEach((g) => g.chars.forEach((c) => m.set(c.id, g)));
    return m;
  }, [grouped]);
  useEffect(() => { preloadPortraits(orderedRoster.map((c) => c.img), { front: true }); }, [orderedRoster]);

  // ไม่บอกว่าผู้เล่นคนอื่นเลือกใคร — ปิดเฉพาะตัว unique ที่ server แจ้งว่าถูกเลือกไปแล้ว
  const isTaken = (c) => !!c && !!c.unique && takenChars.includes(c.id);
  const blockReason = (c) => (c && isTaken(c) ? "ถูกเลือกไปแล้ว" : null);
  const statusOf = (c) => (!c ? null : blockReason(c) || (c.locked ? "ยังไม่ปลดล็อก" : null));

  const [race, setRace] = useState(ALL);
  const [picked, setPicked] = useState(null);
  const [hover, setHover] = useState(null);
  const [statsOpen, setStatsOpen] = useState(false);
  const [desc, setDesc] = useState(null); // { i, top } แถวสกิลที่ชี้อยู่
  const [stats, setStats] = useState(null);
  const [modeOf, setModeOf] = useState({}); // id → key โหมดที่เลือก (ไม่เลือก = โหมดแรก)

  useEffect(() => {
    const on = (data) => setStats(statsOf(data));
    socket.on("charStats", on);
    socket.emit("charStats");
    return () => socket.off("charStats", on);
  }, []);

  const modeKey = (c) => (c && Array.isArray(c.modes) && c.modes.length ? (modeOf[c.id] || c.modes[0].key) : null);
  const withMode = (c) => {
    const m = c && Array.isArray(c.modes) ? c.modes.find((x) => x.key === modeKey(c)) : null;
    if (!m || !m.charName) return c;
    return { ...c, name: m.charName, img: m.img || c.img, passive: m.passive, passive2: m.passive2, passive3: m.passive3, passive4: m.passive4, passive5: m.passive5, basic: m.basic, secondary: m.secondary, ultimate: m.ultimate };
  };

  const byId = useMemo(() => new Map(roster.map((c) => [c.id, c])), [roster]);
  const sel = picked ? byId.get(picked) : null;
  const selMode = modeKey(sel);
  const shownBase = byId.get(hover || picked) || null;
  const shown = withMode(shownBase);
  const preview = !!hover && hover !== picked;
  const shownGroup = shown ? groupOf.get(shown.id) : null;
  const shownStatus = statusOf(shown);
  const canConfirm = !!sel && !sel.locked && !blockReason(sel);
  const skills = skillRows(shown);
  const st = shown && stats ? stats[shown.id] : null;

  const activeGroup = race === ALL ? null : grouped.find((g) => g.key === race) || null;
  const list = activeGroup ? activeGroup.chars : orderedRoster;

  // ขนาดช่องให้ครบทุกตัวในกรอบตาราง
  const gridRef = useRef(null);
  // แถบบน (ป้ายผู้เล่น + แท็บเผ่า) ขึ้น 2 แถวเมื่อจอแคบ → ตาราง/แผงเลื่อนลงตามความสูงจริง (ผู้ใช้แจ้ง 2026-12-04 แท็บสถิติทับตาราง)
  const topRef = useRef(null);
  useLayoutEffect(() => {
    const el = topRef.current, root = el && el.parentElement;
    if (!el || !root) return undefined;
    const run = () => { const r = el.getBoundingClientRect(), rr = root.getBoundingClientRect(); root.style.setProperty("--csg-top", `${Math.round(r.bottom - rr.top + 16)}px`); };
    run();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(run) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return undefined;
    const run = () => { const r = el.getBoundingClientRect(); setBox((b) => (b.w === r.width && b.h === r.height ? b : { w: r.width, h: r.height })); };
    run();
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(run) : null;
    ro?.observe(el);
    window.addEventListener("resize", run);
    return () => { ro?.disconnect(); window.removeEventListener("resize", run); };
  }, []);
  const { cols, size } = fitHoneycomb(list.length, box.w, box.h);
  const rows = [];
  for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));

  const holdUntil = useRef(0);
  const fullRef = useRef(null);
  const artRef = useRef(null);

  const pick = (id) => {
    if (nowMs() < holdUntil.current) return;
    clickSound();
    setStatsOpen(false);
    setDesc(null);
    setPicked((p) => (p === id ? null : id));
  };
  const openRace = (key) => {
    if (key === race) return;
    clickSound();
    setRace(key);
    setHover(null);
  };

  // ส่งภาพเต็มตัวต่อให้ห้องรอ (ภาพเดียวกับตราโปรไฟล์ c.img) + กรอบบนจอตอนนี้
  const handOffHero = () => {
    if (!preGame || !sel?.img) return;
    const el = artRef.current || fullRef.current;
    const r = el?.getBoundingClientRect();
    if (r && r.width > 0) { setHeroHandoff({ img: withMode(sel).img || sel.img, rect: r, color }); holdUntil.current = nowMs() + 4000; }
  };
  const confirm = () => {
    if (!picked || !canConfirm || nowMs() < holdUntil.current) return;
    setHover(null);
    handOffHero();
    onConfirm(picked, selMode ? { mode: selMode } : undefined);
  };

  // คีย์ลัด (ผ่าน ref = ค่าล่าสุดเสมอ)
  const keyRef = useRef(null);
  useLayoutEffect(() => {
    keyRef.current = { statsOpen, picked, list, cols, confirm, pick };
  });
  useEffect(() => {
    const onKey = (e) => {
      const k = keyRef.current;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "Escape") {
        if (k.statsOpen) { e.stopPropagation(); setStatsOpen(false); return; }
        if (k.picked && nowMs() >= holdUntil.current) { e.stopPropagation(); clickSound(); setPicked(null); }
        return;
      }
      if (k.statsOpen) return;
      if (e.key === "Enter" && k.picked && !(e.target && e.target.closest && e.target.closest("button"))) { e.preventDefault(); k.confirm(); return; }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -k.cols, ArrowDown: k.cols }[e.key];
      if (!step || !k.list.length) return;
      e.preventDefault();
      const i = k.list.findIndex((c) => c.id === k.picked);
      const next = i < 0 ? 0 : Math.max(0, Math.min(k.list.length - 1, i + step));
      if (k.list[next].id !== k.picked) { setHover(null); k.pick(k.list[next].id); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showDesc = (i) => (e) => {
    // หกเหลี่ยมสกิลที่ชี้ → คำอธิบายลอยเหนือแถวสกิล ตรงกลางหกเหลี่ยมนั้น (พิกัดเทียบแผง .csg-panel)
    const el = e.currentTarget, panel = el.closest(".csg-panel");
    if (!panel) return;
    const r = el.getBoundingClientRect(), pr = panel.getBoundingClientRect();
    setDesc({ i, left: r.left + r.width / 2 - pr.left, top: r.top - pr.top });
  };
  const hideDesc = (i) => () => setDesc((d) => (d && d.i === i ? null : d));

  const raceTabs = [{ key: ALL, label: "ทั้งหมด", color: "#ff7a1a", n: orderedRoster.length }, ...grouped.map((g) => ({ key: g.key, label: g.label, color: g.color, n: g.chars.length }))];
  const descRow = desc && skills[desc.i];

  return (
    <OcScreen className="cs-screen csg">
      <GlobeCanvas layout={GLOBE_LAYOUT} drag={false} />

      <header className="csg-top oc-enter" ref={topRef}>
        {position != null && (
          <span className="cs-me" style={{ "--pc": color }}>
            <span className="cs-me-orb"><i>P</i>{position}</span>
            <b>{name || "ผู้เล่น"}</b>
          </span>
        )}
        {title && <h1 className="oc-h2 csg-title">{title}</h1>}
        <nav className="csg-tabs" aria-label="เผ่า">
          {raceTabs.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`csg-tab${race === t.key ? " on" : ""}`}
              aria-pressed={race === t.key}
              style={{ "--c": t.color, "--fg": inkOn(t.color) }}
              onClick={() => openRace(t.key)}
            >
              <span>{t.label}</span>
              <i>{t.n}</i>
            </button>
          ))}
          <button
            type="button"
            className={`csg-tab stats${statsOpen ? " on" : ""}`}
            aria-pressed={statsOpen}
            style={{ "--c": "#1c3f6e", "--fg": "#fff" }}
            onClick={() => { clickSound(); setStatsOpen((v) => !v); }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 13.5h11M4.5 11V7.5M8 11V3.5M11.5 11V6" /></svg>
            <span>สถิติ</span>
          </button>
        </nav>
      </header>

      {/* ตารางรูปหน้า — กดที่ว่าง = เลิกเลือก */}
      <div className="csg-grid" ref={gridRef} onClick={(e) => { if (e.target === e.currentTarget && picked) pick(picked); }} onMouseLeave={() => setHover(null)}>
        <div className="csg-comb" key={race} style={{ "--s": `${size}px` }}>
          {rows.map((row, ri) => (
            <div key={ri} className={`csg-row${ri % 2 ? " odd" : ""}`}>
              {row.map((c, ci) => {
                const g = groupOf.get(c.id);
                const why = statusOf(c);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`csg-cell${picked === c.id ? " on" : ""}${hover === c.id ? " hov" : ""}${why ? " dim" : ""}`}
                    style={{ "--g": g?.color || "#8BA3C2", "--d": `${Math.min(0.6, (ri * cols + ci) * 0.012)}s` }}
                    aria-pressed={picked === c.id}
                    aria-label={why ? `${c.name} · ${why}` : c.name}
                    onClick={() => pick(c.id)}
                    onMouseEnter={() => setHover(c.id)}
                    onFocus={() => setHover(c.id)}
                    onBlur={() => setHover((h) => (h === c.id ? null : h))}
                  >
                    <span className="csg-hex">
                      <span className="csg-face"><HexArt c={c} /></span>
                    </span>
                    {why && <span className="csg-lock" aria-hidden="true">{blockReason(c) ? "✕" : "🔒"}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* แผงใหญ่ขวา */}
      <aside
        className={`csg-panel${shown ? "" : " empty"}${preview ? " preview" : ""}`}
        style={{ "--g": shownGroup?.color || "#ff7a1a", "--g-ink": inkOn(shownGroup?.color || "#ff7a1a") }}
        aria-live="polite"
      >
        {!shown ? (
          <div className="csg-idle">
            <b>{activeGroup ? activeGroup.label : "ทั้งหมด"}</b>
            <i>{list.length}</i>
          </div>
        ) : (
          <>
            <div className="csg-full" ref={fullRef} key={`f${shown.id}${shown.img}`}>
              <div className="csg-full-slab" aria-hidden="true" />
              <div className={`csg-full-art${shownStatus ? " dim" : ""}`} ref={artRef}>
                <FullArt c={shown} />
              </div>
            </div>

            <div className="csg-info" key={`i${shown.id}`}>
              <div className="csg-head">
                <div className="csg-tags">
                  {shownGroup && <span className="csg-race">{shownGroup.label}</span>}
                  {shownStatus && <span className="csg-flag">{shownStatus}</span>}
                </div>
                <h2 className="csg-name">{shown.name}</h2>
              </div>

              <dl className="csg-stats">
                <div><dt>เลือก</dt><dd>{st ? st.picks || 0 : "—"}</dd></div>
                <div><dt>ชนะ</dt><dd>{st ? st.wins || 0 : "—"}</dd></div>
                <div><dt>อัตราชนะ</dt><dd>{rateText(st)}</dd></div>
              </dl>

              {Array.isArray(shownBase.modes) && shownBase.modes.length > 1 && (
                <div className="csg-modes" role="radiogroup">
                  {shownBase.modes.map((m) => (
                    <button
                      key={m.key} type="button" role="radio" aria-checked={modeKey(shownBase) === m.key}
                      className={`csg-mode${modeKey(shownBase) === m.key ? " on" : ""}`}
                      onClick={() => { clickSound(); setModeOf((o) => ({ ...o, [shownBase.id]: m.key })); }}
                    >{m.name}</button>
                  ))}
                </div>
              )}

              <div className="csg-skills">
                {skills.map((s, i) => {
                  const kind = skillKind(s.label);
                  return (
                    <div
                      key={`${s.label}${s.skill.name}`}
                      className={`csg-sk k-${kind}${desc?.i === i ? " on" : ""}`}
                      style={{ "--i": i }}
                      tabIndex={0}
                      aria-label={`${s.label} ${s.skill.name}${s.skill.cost != null ? ` ${s.skill.cost} แต้ม` : ""}. ${s.skill.desc || ""}`}
                      onMouseEnter={showDesc(i)}
                      onFocus={showDesc(i)}
                      onMouseLeave={hideDesc(i)}
                      onBlur={hideDesc(i)}
                    >
                      {/* หกเหลี่ยมสกิล: รูปสกิลจริง (skill.img — มีเกือบทุกตัว) · ไม่มีรูป (ติดตัว) = ไอคอนตามประเภท (ผู้ใช้เลือก 2026-12-04) · ป้ายเล็ก = แต้ม · ธาตุมุมขวาบน · ชี้ = ชื่อ + คำอธิบายเหนือแถว */}
                      <span className={`csg-sk-hex${s.skill.img ? " has-img" : ""}`} aria-hidden="true">{s.skill.img ? <SkillArt src={s.skill.img} fallback={SK_ICON[kind]} /> : SK_ICON[kind]}</span>
                      {s.skill.cost != null && <span className="csg-sk-cost" aria-hidden="true">{s.skill.cost}</span>}
                      <span className="csg-sk-k" aria-hidden="true">{s.label}</span>
                      {s.els && (
                        <span className="csg-sk-el" aria-hidden="true">
                          {s.els.map((e) => <i key={e} style={{ "--el": ELEMENTS[e].color }}>{ELEMENTS[e].icon}</i>)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {descRow && descRow.skill.desc && (
          <div className={`csg-desc k-${skillKind(descRow.label)}`} role="tooltip" style={{ top: desc.top, left: desc.left }}>
            <span className="csg-desc-k">{descRow.label}{descRow.skill.cost != null ? ` · ${descRow.skill.cost} แต้ม` : ""}</span>
            <b>{descRow.skill.name}</b>
            {descRow.skill.desc}
          </div>
        )}

        <div className="csg-go">
          <button type="button" className="csg-confirm" disabled={!canConfirm} onClick={confirm}>
            {sel && <span className="csg-confirm-who">{withMode(sel).name}</span>}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </aside>

      {statsOpen && <CharStats groups={grouped} initialGroup={activeGroup ? activeGroup.key : null} onClose={() => setStatsOpen(false)} />}

      <OcButton className="cs-back oc-back oc-enter d2" onClick={onBack}>
        <span aria-hidden="true">←</span>
        {backLabel}
      </OcButton>
    </OcScreen>
  );
}
