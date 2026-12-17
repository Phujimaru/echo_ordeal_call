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
