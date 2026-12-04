// ============================================================
//  หน้าดูฉากลูกโลกของ Nautilus (เฉพาะ dev) — เปิดด้วย  ?ntglobe  ต่อท้าย URL
//  ลูกโลกซูมเข้าหมุด Nautilus (MatchIntro โหมด nautilus) → ต่อฉากดำน้ำ (NautilusDive mode start) ใต้แฟลช เหมือนเกมจริง
//  หน้านี้ใช้ลูกโลกของ MatchIntro เอง (เกมจริงใช้ลูกโลกร่วมที่วาดใต้ฉาก — ห้ามทาสีทึบที่ .ocd-bg)
// ============================================================
import { useState } from "react";
import MatchIntro from "./MatchIntro";
import { NT_GLOBE_MS } from "../../nautilus/ntFlight";
import NautilusDive from "../../nautilus/NautilusDive";

const mk = (id, name, color, ch, chName, img, position) => ({
  id, name, color, position, connected: true, alive: true, img,
  character: { id: ch, img, name: chName },
});
const MUIMI = "/characters/muimi/muimi.webp";
const OBERON = "/characters/oberon(summer)/oberon_summer.webp";
const PLAYERS = [
  mk("p1", "คุณ", "#3d8bd9", "muimi", "มุยมิ", MUIMI, 1),
  mk("p2", "Rin", "#d2455b", "oberon_summer", "โอเบรอน (ฤดูร้อน)", OBERON, 2),
  mk("p3", "Kaze", "#2f9e8f", "muimi", "มุยมิ", MUIMI, 3),
  mk("p4", "Nox", "#6a5acd", "oberon_summer", "โอเบรอน (ฤดูร้อน)", OBERON, 4),
];

export default function NtGlobePreview() {
  const [run, setRun] = useState(0);
  const [nt, setNt] = useState(0);
  const [gone, setGone] = useState(false); // ฉากลูกโลกจบ = ถอด MatchIntro (เหมือน App)
  return (
    <div style={{ position: "fixed", inset: 0 }} onDoubleClick={() => setRun((r) => r + 1)} title="ดับเบิลคลิกเพื่อเล่นใหม่">
      {!(nt === run + 1 && gone) && <MatchIntro
        key={run}
        players={PLAYERS}
        area={1}
        onOutro={() => { setTimeout(() => setNt(run + 1), NT_GLOBE_MS - 220); return { nautilus: true, durationMs: NT_GLOBE_MS }; }}
        onHandoff={() => {}}
        onDone={() => setGone(true)}
      />}
      {nt === run + 1 && <NautilusDive key={nt} mode="start" from={7} to={7} durationMs={9400} onDone={() => { setNt(0); setGone(false); setRun((r) => r + 1); }} />}
    </div>
  );
}
