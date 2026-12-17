// เปิด/ปิดผู้บรรยาย (เจ้าหญิง Echo) — เฉพาะเครื่องนี้ · สวิตช์อยู่ในเมนูมุมขวาบน (VolumeControl)
import { useSyncExternalStore } from "react";

const KEY = "echo.narrator";
let on = (() => { try { return localStorage.getItem(KEY) !== "0"; } catch { return true; } })();
const listeners = new Set();
export function setNarrator(v) {
  on = !!v;
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* ไม่มีที่เก็บ = จำแค่รอบนี้ */ }
  listeners.forEach((f) => f());
}
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const useNarratorOn = () => useSyncExternalStore(subscribe, () => on);

// ขนาดกล่องผู้บรรยาย (ผู้ใช้ 2026-12-17: ปรับได้ในเมนูแบบเดียวกับขนาด UI) — คูณ --u ใน narrator.css · 1.5 ≈ ขนาดเดิมของ 7.4.2
export const NARRATOR_SCALE_MIN = 0.7, NARRATOR_SCALE_MAX = 1.5;
const SKEY = "echo.narratorScale";
const clampScale = (v) => Math.min(NARRATOR_SCALE_MAX, Math.max(NARRATOR_SCALE_MIN, Number(v) || 1));
let scale = (() => { try { return clampScale(localStorage.getItem(SKEY) || 1); } catch { return 1; } })();
const applyScale = () => { if (typeof document !== "undefined") document.documentElement.style.setProperty("--enr-scale", String(scale)); };
applyScale();
const previews = new Set(); // กำลังปรับขนาด → EchoNarrator โชว์ตัวอย่างให้เห็นขนาดจริง
export const onScalePreview = (f) => { previews.add(f); return () => previews.delete(f); };
export function setNarratorScale(v) {
  scale = clampScale(v);
  try { localStorage.setItem(SKEY, String(scale)); } catch { /* จำแค่รอบนี้ */ }
  applyScale();
  listeners.forEach((f) => f());
  previews.forEach((f) => f());
}
export const useNarratorScale = () => useSyncExternalStore(subscribe, () => scale);
