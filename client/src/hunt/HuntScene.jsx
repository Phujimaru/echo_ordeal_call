import { useEffect } from "react";
import { playSfx } from "../audio";
import "./hunt.css";

// ---------- ฉากแจ้งเตือน HUNT OR BE HUNT (server/hunt.js · ผู้ใช้ 2026-12-07) ----------
//  เล่นเมื่อช่วง Hunt เริ่ม (state.hunt.seq ใหม่) · ยาว HUNT_SCENE_MS (hunt/huntBus.js · คิวฉากใน Game.jsx) · ไม่หยุดเกม (ทับกระดานเฉยๆ)
//  โทน: ขาว + ฟ้า/ม่วงของโลโก้ (ผู้ใช้: ไม่เอาแดงดำเป็นหลัก) · ไม่มีประโยคอธิบาย มีแค่ชื่อฉาก + ชื่อสองคนที่จุดชนวน
//  เสียง scene_hunt (riser → whoosh → กระแทกตอนชื่อลงที่ 1.3 วิ) · เพลง Hunt เริ่มหลังฉากจบ (App.jsx ผ่าน hunt/huntBus.js)
//  ทุกอนิเมชันขยับ transform/opacity เท่านั้น · prefers-reduced-motion = เหลือจาง

function Side({ p, side }) {
  if (!p) return null;
  return (
    <div className={`hn-side hn-${side}`}>
      <div className="hn-hex">
        <span className="hn-hex-rim" />
        <span className="hn-hex-face">{p.img ? <img src={p.img} alt="" draggable="false" /> : null}</span>
      </div>
      <span className="hn-name"><span>{p.name}</span></span>
    </div>
  );
}

export function HuntScene({ a, b }) {
  useEffect(() => { playSfx("scene_hunt"); }, []);
  return (
    <div className="hn" aria-hidden="true">
      <div className="hn-dim" />
      <div className="hn-shake">
        <span className="hn-strip hn-strip-l" />
        <span className="hn-strip hn-strip-r" />
        <Side p={a} side="l" />
        <Side p={b} side="r" />
        <span className="hn-flash" />
        <span className="hn-ring" />
        <span className="hn-shards">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--k": i }} />)}</span>
        <div className="hn-title">
          <span className="hn-t1">HUNT</span>
          <span className="hn-t2">OR BE</span>
          <span className="hn-t1">HUNT</span>
        </div>
      </div>
    </div>
  );
}

// ออร่าขอบจอระหว่างช่วง Hunt (ผู้ใช้ 2026-12-07: เส้นเหลี่ยมพุ่งขึ้นจากขอบจอ ให้รู้ว่าอีเวนต์ทำงานอยู่)
//  เส้นเฉียงขอบตัดพุ่งขึ้นตามขอบซ้าย/ขวา + เรืองจางๆ ที่ขอบ · ค่าสุ่มคงที่ (ไม่ re-render) · transform/opacity เท่านั้น
const AURA = Array.from({ length: 20 }, (_, i) => ({
  x: ((i * 37) % 100) * 0.85,   // ตำแหน่งในแถบขอบ (%) — หนาแน่นชิดขอบ
  w: 5 + ((i * 7) % 8),         // ความกว้าง px
  h: 14 + ((i * 11) % 18),      // ความสูง vh
  d: 1.6 + ((i * 13) % 10) / 10, // วินาทีต่อรอบ
  delay: -((i * 0.37) % 2.4),   // เริ่มคนละจังหวะ
  c: i % 3 === 0 ? "w" : i % 2 ? "b" : "p",
}));
export function HuntAura() {
  return (
    <div className="hn-aura" aria-hidden="true">
      {["l", "r"].map((side) => (
        <div key={side} className={`hn-aura-edge hn-aura-${side}`}>
          <span className="hn-aura-glow" />
          {AURA.map((s, i) => (
            <i key={i} className={`hn-aura-ln hn-c-${s.c}`}
              style={{ left: `${side === "l" ? s.x : 100 - s.x}%`, width: s.w, height: `${s.h}vh`, animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ป้ายค้างระหว่างช่วง Hunt — ข้อมูลที่ผู้เล่นใช้ตัดสินใจ: อยู่ในช่วง Hunt (ปัดสำเร็จไม่เสียการ์ด) + เหลือกี่เทิร์นถ้าไม่มีใครปัดสำเร็จ
export function HuntBadge({ hunt }) {
  if (!hunt) return null;
  return (
    <div className="hn-badge" title="ปัดสำเร็จไม่เสียการ์ด · ไม่มีใครปัดสำเร็จครบ 2 เทิร์น = จบ">
      <span className="hn-badge-hex" />
      <span className="hn-badge-txt">HUNT OR BE HUNT</span>
      <span className="hn-badge-left">เหลือ {hunt.turnsLeft} เทิร์น</span>
    </div>
  );
}
