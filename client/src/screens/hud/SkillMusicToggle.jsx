// ปุ่มปิด/เปิดเพลงเฉพาะตัวที่วนซ้ำ (skillMusicMute.js) — ตอนนี้: เพลง 1vs1 ของ Bamboo-hatted Kim
//  ขึ้นใต้ปุ่มเสียงมุมขวาบน เฉพาะตอนเพลงนั้นกำลังเล่น · ไม่มีข้อความอธิบาย (ไอคอนโน้ต + ขีดฆ่าเมื่อปิด)
import { clickSound } from "../../audio";
import { MUTABLE_SKILL_MUSIC, toggleSkillMusicMute, useMutedSkillMusic } from "../../skillMusicMute";
import "./skillMusicToggle.css";

export default function SkillMusicToggle({ music }) {
  const muted = useMutedSkillMusic();
  if (!music || !MUTABLE_SKILL_MUSIC.has(music)) return null;
  const off = muted.has(music);
  const label = off ? "เปิดเพลง" : "ปิดเพลง";
  return (
    <button type="button" className={`smt ${off ? "is-off" : ""}`} aria-label={label} title={label} aria-pressed={off}
      onClick={() => { clickSound(); toggleSkillMusicMute(music); }}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M8 4.5l8-2v10.2a2.3 2.3 0 1 1-1.6-2.2V5.6L9.6 6.8v7.9a2.3 2.3 0 1 1-1.6-2.2z" className="smt-note" />
        {off && <path d="M3 3l14 14" className="smt-x" />}
      </svg>
    </button>
  );
}
