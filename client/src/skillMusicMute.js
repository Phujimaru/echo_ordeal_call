// ปิดเพลงท่า/เพลงเฉพาะตัวบางเพลงที่วนซ้ำนาน — เฉพาะเครื่องนี้ (ผู้ใช้ขอ 2026-12-14: เพลง 1vs1 ของคิมวนจนเบื่อ)
//  ปิดแล้ว = กลับไปเล่นเพลงสนามปกติ (audioPolicy เห็น skillMusic เป็น null) · จำค่าไว้ใน localStorage จนกว่าจะกดเปิดอีกครั้ง
//  ปุ่ม: screens/hud/SkillMusicToggle.jsx (ขึ้นเฉพาะตอนเพลงในรายการกำลังเล่น)
import { useSyncExternalStore } from "react";

export const MUTABLE_SKILL_MUSIC = new Set(["kim_theme"]);
const KEY = "echo.muteSkillMusic";

function load() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { return new Set(); }
}
let muted = load();
const listeners = new Set();

export function isSkillMusicMuted(name) {
  return !!name && MUTABLE_SKILL_MUSIC.has(name) && muted.has(name);
}
export function toggleSkillMusicMute(name) {
  if (!MUTABLE_SKILL_MUSIC.has(name)) return;
  muted = new Set(muted);
  if (muted.has(name)) muted.delete(name); else muted.add(name);
  try { localStorage.setItem(KEY, JSON.stringify([...muted])); } catch { /* ไม่มี storage = จำแค่รอบนี้ */ }
  listeners.forEach((fn) => fn());
}
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function useMutedSkillMusic() {
  return useSyncExternalStore(subscribe, () => muted);
}
