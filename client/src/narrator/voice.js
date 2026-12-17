// เสียงพูดของเจ้าหญิง Echo: เสียงสั้น 1 ครั้งต่อ 1 ตัวอักษร (แบบ Undertale) — ผู้ใช้เลือก "เสียงเด็กสาว" 2026-12-17 · สังเคราะห์ ไม่มีไฟล์
//  ฟันเลื่อย 392 Hz ผ่านฟอร์แมนต์ 900/2300 Hz (เลื่อนตามตัวอักษร = คล้ายเปลี่ยนสระ) · สุ่มสูงต่ำเล็กน้อยทุกครั้ง
//  ระดับเสียง = ช่อง "เสียงพากย์" · กฎผู้ใช้: ห้ามซ้อนวีดีโอ (clipPlaying)
import { masterGain, channelGain, clipPlaying } from "../audio";

const BASE = 392, LEN = 0.085, FORM = [[900, 2.2], [2300, 1.2]], LEVEL = 2.8; // วัดแล้ว ~−23 dB RMS = ดังเท่าเสียงตี (เดิม 0.42 เบากว่า 20 dB — ผู้ใช้ 2026-12-17 "เสียงพูดเบา")
let AC = null, out = null;
function ctx() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    const c = AC.createDynamicsCompressor(); // กันยอดแตกอย่างเดียว
    c.threshold.value = -5; c.knee.value = 0; c.ratio.value = 14; c.attack.value = 0.001; c.release.value = 0.06;
    out = AC.createGain();
    out.connect(c); c.connect(AC.destination);
  }
  if (AC.state === "suspended") AC.resume().catch(() => {});
  return AC;
}
export function blip(ch) {
  const g0 = masterGain() * channelGain("voice");
  if (!(g0 > 0) || clipPlaying()) return false;
  const a = ctx();
  if (!a || a.state !== "running") return false; // เบราว์เซอร์ยังไม่ให้เล่นเสียง = ไม่กองไว้ดังรวดเดียวทีหลัง
  out.gain.value = g0 * LEVEL;
  const t = a.currentTime + 0.005, code = ch.codePointAt(0);
  const f = BASE * Math.pow(2, (Math.random() * 3 - 1.5) / 12);
  const o = a.createOscillator(), g = a.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  o.frequency.linearRampToValueAtTime(f * 0.93, t + LEN);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.3, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, t + LEN);
  for (const [hz, k] of FORM) {
    const b = a.createBiquadFilter(), h = a.createGain();
    b.type = "bandpass"; b.Q.value = 5; b.frequency.value = hz * (1 + ((code % 5) - 2) * 0.07);
    h.gain.value = k;
    o.connect(b); b.connect(h); h.connect(g);
  }
  g.connect(out);
  o.start(t); o.stop(t + LEN + 0.03);
  return true;
}
