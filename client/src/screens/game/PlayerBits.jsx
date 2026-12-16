// ชิ้นส่วนแสดงผู้เล่น — ป้ายทีม รูป โล่ แถบเลือด การ์ดคู่ต่อสู้ (มือถือ)
//  แยกออกจาก screens/Game.jsx
import { useState } from "react";

// รูปตัวละคร (เต็มกรอบ + fallback) — แยกชั้น "รูป" (overflow-hidden ตัดขอบ) ออกจากชั้น "ออร่า" (ต้องฟุ้งเลยขอบพอร์เทรตได้)
export function Portrait({ p, className, rounded = "rounded-2xl" }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <div className={`absolute inset-0 overflow-hidden ${rounded}`} style={{ background: "linear-gradient(135deg,#3d8bd9,#12264a)" }}>
        {p.img && !broken ? (
          <img src={p.img} alt="" className="absolute inset-0 w-full h-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-3xl">🙂</span>
        )}
      </div>
    </div>
  );
}

// ---------- แถวเลือด + เกราะ (ใช้ร่วมกันทุกจุด) ----------

