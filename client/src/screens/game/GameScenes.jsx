// ฉากซ้อนบนกระดาน — cutscene แปลงร่าง · ประกาศจั่ว/โจมตี · เอฟเฟกต์โจมตี · แฟลชสกิล · ป้ายแปลงร่าง
//  แยกออกจาก screens/Game.jsx
import { useTick } from "../../tickStore";
import { useEffect, useRef, useState } from "react";
import { CycleShift } from "../../components/CycleShift";
import RecallBadge from "../hud/RecallBadge";
import { playCutsceneVideo } from "../../audio";
import { holdBoard } from "../../board/boardPause";

// ---------- cutscene แปลงร่าง (วีดีโอเต็มจอ ครั้งแรกต่อเกมเท่านั้น) ----------
//  ~950ms แรก: การ์ดเปิดตัวเท่ๆ บอกว่าใครใช้ (ชื่อ+รูปโปรไฟล์ใหญ่ ไม่มี title ท่า)
//  วีดีโอเล่นอยู่ตลอด (ไม่หน่วง ไม่กินเวลาที่ server กำหนด) — หลังจากนั้นเหลือแค่ title ท่ามุมบน ไม่มีรูปทับอีก
export function Cutscene({ cs }) {
  const ref = useRef(null);
  const [introDone, setIntroDone] = useState(false);
  // วีดีโอทึบเต็มจอบังกระดาน → พักวาดกระดานให้เครื่องถอดรหัสวีดีโอได้เต็มที่ · คลิปพื้นใส (cs.clear — ฟ็อกซี่) = กระดานยังต้องเห็น
  useEffect(() => (cs.clear ? undefined : holdBoard()), [cs.clear]);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    return playCutsceneVideo(v);
  }, [cs.id]); // remount ต่อ cutscene -> เล่นวีดีโอใหม่เสมอ (กันจอดำตอนท่าเดียวกันต่อกัน)
  useEffect(() => {
    // noIntro: คลิปสั้นมาก — ข้ามการ์ดเปิดตัวไปเข้าวีดีโอเลย
    if (cs.noIntro) { setIntroDone(true); return; }
    setIntroDone(false);
    const t = setTimeout(() => setIntroDone(true), 950);
    return () => clearTimeout(t);
  }, [cs.id, cs.noIntro]);

  // คลิปพื้นใส (webm alpha): ซ้อนบนกระดานตรงๆ — ไม่มีพื้นดำ/poster/แฟลช/ขอบมืด/การ์ดเปิด/ชื่อ
  if (cs.clear) {
    return (
      <div className="fixed inset-0 z-50 overflow-hidden pointer-events-none">
        <video ref={ref} src={cs.video} preload="auto" autoPlay playsInline className="absolute inset-0 w-full h-full object-contain"
          style={cs.scale ? { transform: `scale(${cs.scale})`, transformOrigin: "50% 50%" } : undefined} />
      </div>
    );
  }
  return (
    <div className="fixed inset-0 z-50 bg-black overflow-hidden">
      <video ref={ref} src={cs.video} poster={cs.img || undefined} preload="auto" autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
      {!cs.noFlash && <div className="absolute inset-0 bg-white cut-flash pointer-events-none" />}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(circle, transparent 45%, rgba(0,0,0,0.75) 100%)" }} />
      {!introDone && (
        <div className="absolute inset-0 z-10 bg-black/70 flex flex-col items-center justify-center gap-3 transition-opacity duration-200">
          <div className="flex items-center gap-3">
            <div className="cut-portrait cut-glow rounded-2xl overflow-hidden w-32 h-32 sm:w-44 sm:h-44 border-4" style={{ borderColor: cs.color, "--cut-color": cs.color }}>
              <img src={cs.img} alt="" className="w-full h-full object-cover" />
            </div>
            {cs.img2 && (
              <div className="cut-portrait cut-glow rounded-2xl overflow-hidden w-32 h-32 sm:w-44 sm:h-44 border-4" style={{ borderColor: cs.color, "--cut-color": cs.color }}>
                <img src={cs.img2} alt="" className="w-full h-full object-cover" />
              </div>
            )}
          </div>
          <div className="cut-title text-3xl sm:text-4xl font-black drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            <span style={{ color: cs.color }}>{cs.name}</span>
          </div>
          {cs.label && <div className="text-lg sm:text-xl font-bold opacity-90 -mt-2">{cs.label}!</div>}
        </div>
      )}
      {/* เจ้าหญิง Echo: คลิปของร่างที่สวมจากไดอารี่ = โปรไฟล์ Echo มุมขวาล่าง (cs.recall — characters/echo.js recallOf) */}
      <RecallBadge recall={cs.recall} />
      {introDone && cs.title && ( // ไม่มีชื่อ (เช่น ฉากของอาร์มสตรอง/ฟ็อกซี่) = ไม่ขึ้นตัวอักษรบนคลิป
        <div className="absolute top-[8%] inset-x-0 text-center px-4 transition-opacity duration-200">
          <div className="cut-title glitch text-4xl sm:text-6xl font-black" data-text={cs.title}>{cs.title}</div>
        </div>
      )}
    </div>
  );
}

// ---------- อนิเมชันบอกว่าใครตีใคร + สกิลที่มีผลกับการโจมตีครั้งนี้ ----------


// ---------- สกิลช่วงจั่วการ์ด: เด้งขึ้นทันทีบนกระดาน (ไม่ตัดเข้าจอดำ) ----------
function SkillFlash({ f }) {
  return (
    <div className="absolute top-[58%] left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="pop-in flex items-center gap-3 bg-black/75 rounded-2xl px-4 py-2 border-2 text-hard" style={{ borderColor: f.color }}>
        {f.img ? (
          <img src={f.img} alt="" className="w-16 h-11 object-cover rounded-lg" />
        ) : (
          <span className="text-2xl">✦</span>
        )}
        <div className="text-left leading-tight">
          <div className="text-lg font-black text-echo-ice">{f.name}</div>
          <div className="text-sm font-bold" style={{ color: f.color }}>{f.by} ใช้สกิล</div>
        </div>
      </div>
    </div>
  );
}

// ---------- โหมดประหยัด (patch 2.0.6): ข้ามวีดีโอคัตซีน — แจ้งเตือนแทน แต่ยังรอเวลาเท่าวีดีโอจริง ----------
//  ผู้เล่นที่เปิดโหมดนี้จะเห็นแค่ว่าใครเปิดท่าไม้ตาย/สกิลอะไร พร้อมนับถอยหลังรอคนอื่นดูวีดีโอจบ
function CutsceneSkipNotice({ cs }) {
  const timeLeft = useTick();
  return (
    <div className="fixed top-[32%] left-1/2 -translate-x-1/2 z-40 pointer-events-none px-3 max-w-full">
      <div className="pop-in flex items-center gap-3 bg-black/85 rounded-2xl px-4 py-2.5 border-2 text-hard" style={{ borderColor: cs.color }}>
        {cs.img ? (
          <img src={cs.img} alt="" className="w-16 h-16 object-cover rounded-xl border-2 shrink-0" style={{ borderColor: cs.color }} />
        ) : (
          <span className="text-2xl">✦</span>
        )}
        <div className="text-left leading-tight">
          <div className="text-lg font-black" style={{ color: cs.color }}>{cs.name} {cs.label || "ปล่อยท่าไม้ตาย"}!</div>
          <div className="text-sm font-bold text-echo-ice">{cs.title}</div>
          <div className="text-xs opacity-80 mt-0.5">🎬 โหมดประหยัด — รอผู้เล่นอื่นดูวีดีโอให้จบ ({timeLeft} วิ)</div>
        </div>
      </div>
    </div>
  );
}

// ---------- แจ้งเตือนแปลงร่างซ้ำ (ครั้งที่ 2 เป็นต้นไป): การ์ดเล็กๆ ไม่หยุดเกม ----------
function TransformNotice({ n }) {
  return (
    <div className="fixed top-[58%] left-1/2 -translate-x-1/2 z-40 pointer-events-none">
      <div className="pop-in flex items-center gap-3 bg-black/75 rounded-2xl px-4 py-2 border-2 text-hard" style={{ borderColor: n.color }}>
        {n.img ? (
          <img src={n.img} alt="" className="w-16 h-16 object-cover rounded-xl border-2 shrink-0" style={{ borderColor: n.color }} />
        ) : (
          <span className="text-2xl">✦</span>
        )}
        <div className="text-left leading-tight">
          <div className="text-lg font-black" style={{ color: n.color }}>{n.name}</div>
          <div className="text-sm font-bold text-echo-ice">{n.label ? `${n.title} ${n.label}!` : n.title}</div>
        </div>
        <RecallBadge recall={n.recall} small />
      </div>
    </div>
  );
}

// overlay ที่ใช้ร่วมกันทั้ง layout มือถือและจอใหญ่ (อนิเมชันตีกัน/ประกาศเปลี่ยนร่าง/แจ้งเตือนคัตซีน/สกิลแฟลช/แบนเนอร์กลางวันคืน)
export function OverlayLayer({ csSkipped, flash, notice, cycleFx }) {
  return (
    <>
      {csSkipped && <CutsceneSkipNotice key={csSkipped.id} cs={csSkipped} />}
      {flash && <SkillFlash key={flash.id} f={flash} />}
      {notice && <TransformNotice key={notice.id} n={notice} />}
      {cycleFx && <CycleShift key={cycleFx.id} c={cycleFx} />}
    </>
  );
}
