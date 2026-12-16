// ตัวช่วยของหน้าเกม (ไม่ใช่คอมโพเนนต์) — สีทีม ขนาดจอ เช็คเป้าหมาย จัดอันดับ การ์ดบิน
//  แยกออกจาก screens/Game.jsx
import { useCallback, useEffect, useRef, useState } from "react";

export const P_DISPLAY = "var(--font-p-display)";
// ขนาดจอ (อัปเดตเมื่อหมุน/ย่อขยาย) — ใช้ย่อทั้งกระดานให้พอดีจอ รองรับมือถือแนวตั้ง
export function useViewport() {
  const [vp, setVp] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  useEffect(() => {
    const onResize = () => {
      const vv = window.visualViewport;
      setVp({ w: vv ? vv.width : window.innerWidth, h: vv ? vv.height : window.innerHeight });
    };
    onResize();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      if (window.visualViewport) window.visualViewport.removeEventListener("resize", onResize);
    };
  }, []);
  return vp;
}


// ชื่อเฟส (โชว์อนิเมชันตอนเปลี่ยนเฟส)


// ---------- ตรวจจับการจั่วการ์ด (ตัวเอง+คนอื่น รองรับจั่วพร้อมกันหลายคน) แล้วสร้างแอนิเมชันบินจากกองกลางไปหามือ ----------
//  เป็นแค่ overlay ตกแต่ง ไม่มีผลต่อ state จริงเลย — มือ/คะแนนจริงอัปเดตตาม state ทันทีเสมอไม่ต้องรอแอนิเมชันบินจบ
export function useCardFlights(state) {
  const [flights, setFlights] = useState([]);
  const prevCounts = useRef({});
  const seeded = useRef(false);
  const flightSeq = useRef(0);
  const deckRef = useRef(null);
  const selfHandRef = useRef(null);
  const otherRefs = useRef({});
  const registerOther = useCallback((id, el) => {
    if (el) otherRefs.current[id] = el;
    else delete otherRefs.current[id];
  }, []);

  useEffect(() => {
    if (!state?.players) return;
    const counts = {};
    for (const p of state.players) {
      counts[p.id] = p.id === state.youId ? (p.cards ? p.cards.length : 0) : (p.cardCount || 0);
    }
    // ครั้งแรกที่ได้ state (mount/reconnect กลางรอบ) — แค่จำ baseline ไว้ ไม่ยิงแอนิเมชัน กันเข้าใจผิดว่าทั้งมือ "เพิ่งจั่ว"
    if (!seeded.current) {
      seeded.current = true;
      prevCounts.current = counts;
      return;
    }
    const deckRect = deckRef.current?.getBoundingClientRect();
    if (!deckRect) { prevCounts.current = counts; return; }
    const fromX = deckRect.left + deckRect.width / 2;
    const fromY = deckRect.top + deckRect.height / 2;

    const newFlights = [];
    for (const p of state.players) {
      const prev = prevCounts.current[p.id] || 0;
      const cur = counts[p.id] || 0;
      // ระบบการ์ดใหม่: มือลด = ทิ้งการ์ด (ตี/สกิล/ชุดสี/แตก) ไม่ใช่แจกใหม่ — บินเฉพาะใบที่เพิ่มขึ้น
      const delta = cur > prev ? cur - prev : 0;
      if (delta <= 0) continue;
      const isSelf = p.id === state.youId;
      const targetEl = isSelf ? selfHandRef.current : otherRefs.current[p.id];
      const targetRect = targetEl?.getBoundingClientRect();
      if (!targetRect) continue;
      const toX = targetRect.left + targetRect.width / 2;
      const toY = targetRect.top + targetRect.height / 2;
      const newCards = isSelf && p.cards ? p.cards.slice(-delta) : [];
      for (let i = 0; i < delta; i++) {
        newFlights.push({
          id: ++flightSeq.current,
          // ของเรา = การ์ดเข้ามือแบบเปิดหน้า (DrawReveal · ผู้ใช้ขอ 2026-12-03) ทีละใบห่างกัน · คนอื่น = บินเล็กเข้าหมาก
          delayMs: isSelf ? i * 520 : i * 90,
          fromX, fromY, toX, toY,
          card: newCards[i] || null,
          self: isSelf,
          handEl: isSelf ? targetEl : null,
        });
      }
    }
    if (newFlights.length) setFlights((f) => [...f, ...newFlights]);
    prevCounts.current = counts;
  }, [state]);

  const removeFlight = (id) => setFlights((f) => f.filter((x) => x.id !== id));
  return { flights, removeFlight, deckRef, selfHandRef, registerOther, otherRefs };
}
