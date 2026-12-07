// คลิปตอน Overload Force เกิด (เฟส 1) / เข้าเฟส 2 (รับการ์ดทีละ 2 ใบ) — ไฟล์ผู้ใช้ 2026-12-07 (/overload_force/)
//  ฉากในคิวของ Game.jsx (SCENE_MS.overload) · ไม่หยุดเกม (ทับกระดาน) · เพลงพักระหว่างคลิป (suspendMusic) · ไม่มีเสียงเอฟเฟกต์ทับคลิป (กฎผู้ใช้)
import { useEffect, useRef } from "react";
import { suspendMusic, videoVolume, onVolumeChange } from "../../audio";
import "./overloadScene.css";

export const OVERLOAD_CLIP = { 1: "/overload_force/overload_force_phase1.mp4", 2: "/overload_force/overload_force_phase2.mp4" };
export const OVERLOAD_SCENE_MS = { 1: 4900, 2: 4400 }; // ความยาวคลิป 4.7 / 4.2 วิ + เผื่อจาง

export default function OverloadScene({ phase = 1 }) {
  const ref = useRef(null);
  const src = OVERLOAD_CLIP[phase] || OVERLOAD_CLIP[1];
  useEffect(() => {
    const release = suspendMusic();
    const v = ref.current;
    const vol = () => { if (v) v.volume = Math.min(1, videoVolume(src)); };
    vol();
    const off = onVolumeChange(vol);
    if (v) { const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; v.play().catch(() => {}); }); }
    return () => { off(); release(); };
  }, [src]);
  return (
    <div className="ovs" aria-hidden="true">
      <video ref={ref} className="ovs-video" src={src} playsInline preload="auto" />
    </div>
  );
}
