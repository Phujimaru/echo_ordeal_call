// ชิ้นส่วนบนกระดาน — QTE · นาฬิกาตาเดิน · กองการ์ด · บันทึกกองการ์ด · การ์ดบิน
//  แยกออกจาก screens/Game.jsx
import { useTick } from "../../tickStore";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Card from "../../components/Card";
import { socket } from "../../socket";
import { uiSound } from "../../audio";
import { P_DISPLAY } from "./gameHelpers";

// ---------- QTE กลาง (server/qte.js) — เดสก์ท็อป: กด W/A/S/D ตามที่ขึ้น ----------
//  server ส่งมาแค่ "ปุ่มตัวถัดไป" ตัวเดียว (ส่งทั้งชุด = เห็นล่วงหน้าทั้งเพลง หมดความหมาย)
//  แถบเวลาวิ่งเองฝั่ง client เพื่อความลื่น แต่ผลตัดสินที่ server เสมอ (deadline เป็นเวลาของ server)
//  หมดเวลาเมื่อไหร่ยิง qteTimeout ไปให้ server ตรวจซ้ำเอง — client โกงให้ผ่านไม่ได้
export function QtePanel({ qte }) {
  const [now, setNow] = useState(() => Date.now()); // lazy: Date.now() เป็น impure ห้ามเรียกตอน render
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      const k = (e.key || "").toLowerCase();
      if (!["w", "a", "s", "d"].includes(k)) return;
      e.preventDefault();
      socket.emit("qteKey", { key: k });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // แจ้ง server เมื่อนับถอยหลังหมด (server ตรวจเวลาซ้ำอีกชั้นก่อนตัดสินว่าพลาด)
  const expired = now > qte.deadline;
  useEffect(() => {
    if (expired) socket.emit("qteTimeout");
  }, [expired]);

  const left = Math.max(0, qte.deadline - now);
  const pct = Math.max(0, Math.min(100, (left / qte.perNoteMs) * 100));
  return (
    <div className="absolute inset-x-0 top-[26%] z-50 flex flex-col items-center gap-2 pointer-events-none text-hard">
      <div className="text-sm font-black bg-black/70 rounded-full px-4 py-1 border border-white/25">
        🎸 บรรเลงให้ครบ — โน้ตที่ {qte.idx + 1}/{qte.total}
      </div>
      <div
        className="grid place-items-center w-28 h-28 rounded-2xl border-4 bg-black/75"
        style={{ borderColor: "var(--color-p-accent-bright)" }}
      >
        <span className="text-6xl font-black uppercase" style={{ fontFamily: P_DISPLAY }}>{qte.key}</span>
      </div>
      <div className="w-48 h-2 bg-black/60 rounded-full overflow-hidden border border-white/20">
        <div
          className="h-full transition-none"
          style={{ width: `${pct}%`, background: pct < 35 ? "var(--color-echo-hp)" : "var(--color-p-accent-bright)" }}
        />
      </div>
      <div className="text-xs opacity-75">กดผิดหรือกดไม่ทัน = แต้มเสียฟรี</div>
    </div>
  );
}

// ---------- กองการ์ดกลางจอ: การ์ดคว่ำซ้อนกันเล็กน้อย ไม่ต้องมีอาร์ตใหม่ ----------
//  onClick (ถ้ามี) เปิดสมุดการ์ด (DeckLedgerModal) — ต้องเปิด pointer-events เฉพาะจุดนี้เอง เพราะ wrapper รอบนอก (โลโก้/กึ่งกลางจอ) เป็น pointer-events-none ทั้งแถบ
export function BoardTimer({ phaseKey, mine = false }) {
  const seconds = useTick();
  useEffect(() => { if (mine && seconds > 0 && seconds <= 5) uiSound("tick"); }, [seconds, mine]); // ตาเรา 5 วิสุดท้าย = เสียงนับถอยหลัง (ผู้ใช้สั่ง 2026-11-14)
  const [max, setMax] = useState(seconds || 1);
  useEffect(() => { setMax(Math.max(1, seconds || 1)); /* เฟสใหม่ -> เริ่มนับเพดานใหม่ */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseKey]);
  useEffect(() => { setMax((m) => Math.max(m, seconds || 0)); }, [seconds]);
  const pct = max > 0 ? Math.max(0, Math.min(1, (seconds || 0) / max)) : 0;
  const circ = 2 * Math.PI * 20;
  const low = (seconds || 0) <= 10;
  return (
    <div className="bd-timer" data-low={low ? "true" : "false"}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="bd-timer-ring" cx="24" cy="24" r="20" />
        <circle
          className="bd-timer-arc"
          cx="24"
          cy="24"
          r="20"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
        />
      </svg>
      <span
        className="relative leading-none"
        style={{ fontFamily: "var(--font-av-display)", fontWeight: 700, fontSize: "1.2rem", color: low ? "var(--bd-timer-low, #ff8a94)" : "var(--bd-timer-fg, #ffffff)" }}
      >
        {seconds}
      </span>
    </div>
  );
}

// count / discard (ระบบการ์ดใหม่ — state.deckCount / discardCount): ป้ายตัวเลขบนกอง (ไม่ส่ง = ไม่แสดง)
export function DeckPile({ hostRef, size = "md", onClick, count, discard }) {
  const dims = { sm: { w: 36, h: 48 }, md: { w: 48, h: 64 }, lg: { w: 80, h: 112 } };
  const dim = dims[size] || dims.md;
  return (
    <div
      ref={hostRef}
      className={`relative ${onClick ? "pointer-events-auto cursor-pointer active:scale-95 transition" : "pointer-events-none"}`}
      style={{ width: dim.w + 10, height: dim.h + 10 }}
      onClick={onClick}
      title={onClick ? "กองการ์ด" : undefined}
    >
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="absolute" style={{ left: 5 - i * 2, top: 5 - i * 2, transform: `rotate(${(i - 1.5) * -3}deg)` }}>
          <Card back size={size} />
        </div>
      ))}
      {Number.isFinite(count) && <span className="deck-count" data-empty={count <= 0 ? "true" : "false"}>{count}</span>}
      {Number.isFinite(discard) && <span className="deck-discard" aria-label={`กองทิ้ง ${discard}`}><i aria-hidden="true" />{discard}</span>}
    </div>
  );
}

// ---------- กองการ์ด: การ์ด 43 ใบ — ใบที่ไม่อยู่ในกองกลาง (อยู่ในมือ/กองทิ้ง) เป็นสีเทา · ตัวเลขกองกลาง / กองทิ้ง ----------
export function DeckLedgerModal({ ledger, deckCount, discardCount, onClose }) {
  const drawnCount = ledger.filter((c) => c.drawn).length;
  const left = Number.isFinite(deckCount) ? deckCount : ledger.length - drawnCount;
  return (
    <div className="dl-modal fixed inset-0 z-50 bg-black/80 grid place-items-center p-4" onClick={onClose}>
      <div
        className="dl-panel bg-echo-navy/95 border border-white/15 rounded-2xl p-4 sm:p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto text-hard"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3 gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="dl-title text-lg sm:text-xl font-black">กองการ์ด</div>
            <span className="dl-chip text-sm font-bold rounded-full px-3 py-0.5 bg-white/10 border border-white/20">กองกลาง <b className="dl-n text-echo-ice">{left}</b>/{ledger.length}</span>
            {Number.isFinite(discardCount) && <span className="dl-chip text-sm font-bold rounded-full px-3 py-0.5 bg-white/10 border border-white/20">กองทิ้ง <b className="dl-n text-echo-hp">{discardCount}</b></span>}
          </div>
          <button onClick={onClose} className="dl-close shrink-0 text-sm font-bold bg-black/40 hover:bg-black/60 rounded-full px-3 py-1 border border-white/25">ปิด</button>
        </div>
        <div className="dl-grid grid grid-cols-5 sm:grid-cols-8 gap-1 place-items-center">
          {ledger.map((c, i) => (
            <div key={i} className={c.drawn ? "grayscale opacity-30" : ""}>
              <Card value={c.value} color={c.color} special={c.special} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- ชั้นเรนเดอร์การ์ดที่กำลังบิน (fixed เต็มจอ ทับทุกอย่าง ไม่กันคลิก) ----------
export function FlyingCardsLayer({ flights, onDone }) {
  if (!flights.length) return null;
  const mine = flights.filter((f) => f.self && f.card);
  const others = flights.filter((f) => !(f.self && f.card));
  return (
    <>
      {others.length > 0 && (
        <div className="fixed inset-0 z-[45] pointer-events-none overflow-hidden">
          <AnimatePresence>
            {others.map((f) => (
              <motion.div
                key={f.id}
                className="absolute"
                style={{ left: f.fromX - 18, top: f.fromY - 24 }}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.85, rotate: 0 }}
                animate={{
                  x: f.toX - f.fromX, y: f.toY - f.fromY,
                  opacity: [0, 1, 1, 0], scale: [0.85, 1.05, 0.9, 0.7], rotate: [0, 8, -4, 0],
                }}
                transition={{ duration: 0.5, delay: f.delayMs / 1000, ease: [0.2, 0.7, 0.3, 1] }}
                onAnimationComplete={() => onDone(f.id)}
              >
                {f.card ? <Card value={f.card.value} color={f.card.color} special={f.card.special} size="sm" /> : <Card back size="sm" />}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {mine.length > 0 && (
        <div className="drw-layer" aria-hidden="true">
          {mine.map((f) => <DrawReveal key={f.id} f={f} onDone={onDone} />)}
        </div>
      )}
    </>
  );
}

// การ์ดเข้ามือของเรา (ผู้ใช้ขอ 2026-12-03 "อนิเมชันการ์ดเข้ามือ"): หลังการ์ดบินออกจากกอง → ขยายกลางจอ → พลิกเปิดหน้า (แสงวาบตามสี)
//  → ย่อพุ่งเข้ามือ → มือเด้งรับ · ~1.3 วิ · ลดการเคลื่อนไหว (prefers-reduced-motion) = จางเข้ามือสั้นๆ
const DRW_FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const DRW_INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };
function DrawReveal({ f, onDone }) {
  // 2 ช่วง: reveal (กอง → กลางจอ + พลิกเปิด + ค้าง) → fly (วัดตำแหน่งมือ "ตอนนั้น" แล้วพุ่งเข้า — HUD อาจกำลังเลื่อนกลับเข้าจอ)
  //  ค่าอนิเมชันอยู่ใน state ทั้งหมด (render ซ้ำจาก state เกมทุกวิไม่ทำให้ framer เริ่มนับใหม่)
  const [base] = useState(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
    const vh = typeof window !== "undefined" ? window.innerHeight : 810;
    // จุดเปิดหน้า = เหนือมือเยื้องขวา (ไม่ใช่กลางจอ — กลางจอชนป้ายขึ้นรอบใหม่ตอนคนสุดท้ายของรอบรับการ์ด)
    const px = Math.min(vw - 90, Math.max(90, f.toX + 150));
    const py = Math.min(vh - 120, Math.max(110, f.toY - 190));
    return { reduce, midX: px - f.fromX, midY: py - f.fromY, delay: f.delayMs / 1000 };
  });
  const [stage, setStage] = useState(() => (base.reduce ? null : {
    key: "reveal",
    move: { x: [0, base.midX, base.midX], y: [0, base.midY, base.midY - 6], scale: [0.45, 1.55, 1.55], opacity: [0, 1, 1], rotate: [-14, 3, -2] },
    t: { duration: 0.86, delay: base.delay, times: [0, 0.4, 1], ease: "easeOut" },
  }));
  const [flip] = useState(() => (base.reduce ? null : { a: { rotateY: [180, 180, 0] }, t: { duration: 0.56, delay: base.delay, times: [0, 0.55, 1], ease: "easeOut" } }));
  const done = useRef(false);
  const c = f.card || {};
  const fill = DRW_FILL[c.color] || "#ffffff";
  const ink = DRW_INK[c.color] || "#10213f";
  const target = () => {
    const r = f.handEl && f.handEl.isConnected ? f.handEl.getBoundingClientRect() : null;
    return r && r.width ? { x: r.left + r.width / 2 - f.fromX, y: r.top + r.height / 2 - f.fromY } : { x: f.toX - f.fromX, y: f.toY - f.fromY };
  };
  const land = () => {
    if (done.current) return;
    done.current = true;
    const el = f.handEl;
    if (el && el.animate) el.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
    onDone(f.id);
  };
  const next = () => {
    if (!stage || stage.key !== "reveal") { land(); return; }
    const to = target();
    setStage({ key: "fly", move: { x: to.x, y: to.y, scale: 0.5, opacity: 0.9, rotate: 0 }, t: { duration: 0.42, ease: [0.5, 0, 0.75, 0.4] } });
  };
  // ลดการเคลื่อนไหว: จางเข้ามือสั้นๆ ครั้งเดียว
  const [reduced] = useState(() => (base.reduce ? (() => { const to = target(); return { x: to.x, y: to.y, scale: 0.55, opacity: [0, 1, 0] }; })() : null));
  return (
    <motion.div
      className="drw"
      style={{ left: f.fromX, top: f.fromY, "--fill": fill, "--ink": ink }}
      initial={{ x: 0, y: 0, scale: 0.45, opacity: 0 }}
      animate={reduced || stage.move}
      transition={reduced ? { duration: 0.4, delay: base.delay } : stage.t}
      onAnimationComplete={reduced ? land : next}
    >
      <motion.div className="drw-flip" initial={{ rotateY: base.reduce ? 0 : 180 }} animate={flip ? flip.a : { rotateY: 0 }} transition={flip ? flip.t : { duration: 0 }}>
        <span className="drw-face drw-back" />
        <span className="drw-face drw-front"><b>{c.special ? ({ king: "K", queen: "Q", joker: "J" }[c.special] || "?") : c.value}</b></span>
      </motion.div>
      {!base.reduce && <span className="drw-burst" style={{ animationDelay: `${base.delay + 0.3}s` }} />}
    </motion.div>
  );
}
