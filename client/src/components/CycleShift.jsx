import { useEffect } from "react";
import { playSfx } from "../audio";
import "./cycleShift.css";

// ---------- ฉากสลับกลางวัน/กลางคืน (RISING RESONANCE · 2026-12-04) ----------
//  แทน CycleScene เดิม (วอช + ข้อความกติกา) — ไม่มีประโยคอธิบาย มีแค่ชื่อช่วง/ชื่อภูมิภาค/ไอคอน
//  ชั้น (ทุกชั้นขยับแค่ transform/opacity = ไม่ repaint กระดาน):
//   1) แสงช่วงเก่าค้างทับกระดาน แล้วจางเป็นแสงช่วงใหม่ — กลบจังหวะที่กระดานสลับวัน/คืนทันที ให้ดูค่อยๆ เปลี่ยนสี
//   2) แถบแสง/เงากวาดเฉียงผ่านจอ (ค่ำ = เงาคราม ขอบส้ม · เช้า = แสงอุ่น ขอบฟ้า)
//   3) วงโคจร: ดวงเก่าตกขวา ดวงใหม่ขึ้นจากซ้าย (หมุนกรอบเดียว) · ดาวกะพริบตอนค่ำ / รัศมีตอนเช้า
//   4) ป้ายแบบ P5: แผ่นเฉียง + เงาทึบเยื้อง สีตามโหมดสว่าง/มืดของ UI
//  ยาวไม่เกิน SCENE_MS.cycle (Game.jsx) · prefers-reduced-motion = เหลือแค่จาง
function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="11" y="1.6" width="2" height="4" rx="1" fill="currentColor" transform={`rotate(${i * 45} 12 12)`} />
      ))}
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true">
      <path d="M15.6 3.2a8.8 8.8 0 1 0 5.2 13.6A7.2 7.2 0 0 1 15.6 3.2z" fill="currentColor" />
    </svg>
  );
}

export function CycleShift({ c }) {
  const night = c.cycle === "night";
  useEffect(() => { playSfx(night ? "scene_night" : "scene_day"); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- เสียงฉาก (ผู้ใช้ 2026-12-07) · เล่นครั้งเดียวต่อฉาก (key = id)
  const region = c.journey?.name || null;
  return (
    <div className={`cs ${night ? "cs-night" : "cs-day"}`} aria-hidden="true">
      <div className="cs-from" />
      <div className="cs-to" />
      <div className="cs-sweep" />
      {night && <div className="cs-stars" />}

      <div className="cs-orbit">
        <span className="cs-ring" />
        {/* ดวงที่ "ตก" อยู่มุม 0° ของกรอบ · ดวงที่ "ขึ้น" อยู่ −90° — หมุนกรอบตามเข็ม = ตกขวา/ขึ้นซ้าย */}
        <span className={`cs-body cs-set ${night ? "cs-sun" : "cs-moon"}`}>{!night && <span className="cs-crater" />}</span>
        <span className={`cs-body cs-rise ${night ? "cs-moon" : "cs-sun"}`}>
          {night ? <span className="cs-crater" /> : <span className="cs-rays" />}
        </span>
      </div>

      <div className="cs-plate">
        <span className="cs-plate-shadow" />
        <div className="cs-plate-body">
          <span className="cs-icon">{night ? <MoonIcon /> : <SunIcon />}</span>
          <span className="cs-words">
            {region && <span className="cs-region">{region}</span>}
            <span className="cs-title">{night ? "ราตรี" : "รุ่งอรุณ"}</span>
          </span>
        </div>
        <span className="cs-slash" />
      </div>
    </div>
  );
}
