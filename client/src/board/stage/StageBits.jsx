// ============================================================
//  StageBits — ชิ้น UI เล็กของ BoardStage: คิว 2 คนถัดไป (UpNext) · ป้ายโบนัสในฉากตี (AttackTags)
//  ย้ายมาจาก BoardStage.jsx (โค้ดเดิม)
// ============================================================
import { useEffect, useState } from "react";
import { faceStyle } from "../charFace";
import { sameSide } from "../../duo";

// คิว 2 คนถัดไป (ขวา ใต้ปุ่มกล้อง — ผู้ใช้สั่ง 2026-10-22): รูปหกเหลี่ยม + ชื่อ · คนที่ถึงตา/หลุดคิว เลื่อนขึ้นแล้วจางหาย ที่เหลือเลื่อนขึ้นตาม
//  แถวเรียงตาม id คงที่ (DOM ไม่สลับที่ — transition ไม่สะดุด) · ตำแหน่งจริงมาจาก --slot
const QUEUE_OUT_MS = 600;
export function UpNext({ ids, byId, me, show }) {
  const sig = ids.join(",");
  const [prev, setPrev] = useState({ sig: "", ids: [] });
  const [gone, setGone] = useState([]); // { id, p } — คนที่เพิ่งหลุดคิว (เล่นแอนิเมชันออก)
  if (sig !== prev.sig) {
    const out = prev.ids.filter((id) => !ids.includes(id) && byId[id]).map((id) => ({ id, p: byId[id] }));
    setPrev({ sig, ids });
    setGone((g) => [...g.filter((x) => !ids.includes(x.id) && !out.some((o) => o.id === x.id)), ...out]);
  }
  useEffect(() => {
    if (!gone.length) return undefined;
    const t = setTimeout(() => setGone([]), QUEUE_OUT_MS);
    return () => clearTimeout(t);
  }, [gone]);
  const rows = [
    ...gone.filter((g) => !ids.includes(g.id)).map((g) => ({ id: g.id, p: g.p, slot: -1 })),
    ...ids.map((id, i) => ({ id, p: byId[id], slot: i })),
  ].filter((r) => r.p).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  if (!rows.length) return null;
  return (
    <div className="bs-queue" data-show={show ? "true" : "false"} aria-hidden="true">
      {rows.map(({ id, p, slot }) => (
        <div key={id} className="bs-q" data-out={slot < 0 ? "true" : "false"} style={{ "--slot": slot, "--bs-c": p.color || "#7fb8e6" }}>
          {/* เลขลำดับ + แต้มความเร็ว — แสดงเฉพาะสกิน P5 (hudP5.css) */}
          <i className="bs-q-n">{slot >= 0 ? slot + 2 : ""}</i>
          {Number.isFinite(p.score) && <em className="bs-q-spd">{p.score}</em>}
          <div className="bs-q-plate"><b>{me && sameSide(p, me) ? "คุณ" : p.name}</b></div>
          <div className="bs-q-hexw">
            <div className="bs-actor-frame" />
            <div className="bs-actor-face"><img src={p.img} alt="" style={faceStyle(p)} onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}

//  props เพิ่ม (ดีไซน์ UI ใหม่): atkSignal = ตัวเลขเปลี่ยน = ปุ่ม "โจมตี" ถูกกด · onAttackables(ids) = ศัตรูที่ตาเราตีถึง (เดินแล้วตีได้)
//   onOverlay(bool) = หน้าคาดการณ์เปิด/ปิด (Game ซ่อน HUD ทั้งหมด) · onCall(bool) = ฉากเต็มจอกำลังเล่น
// ป้ายโบนัสในฉากตี — ผลที่มีต่อการตีครั้งนี้จาก server (การ์ดฉากตี skills: side "atk" = ฝั่งผู้ตี · "def" = ฝั่งเป้า)
//  เช่น คริติคอล · แท่นพลัง · ม่านแห่งราตรี · มีด +1 · คุ้มครอง · เปราะบาง · ขึ้นตอนปะทะแล้วค้างจนจบฉาก
// ป้ายโบนัสในฉากตี — ออกแบบใหม่ 2026-12-07 (ผู้ใช้: "ออกแบบตรงนี้ใหม่"): ไม่มีกล่อง/หัวลูกศร
//  หัว = รูปในหกเหลี่ยมขอบขาว + ชื่อตัวเอียงใหญ่ ขีดเฉียงสีผู้เล่น · ป้าย = แถบเฉียงขาวเรียงขั้นบันได เงาสีผู้เล่น (ผู้ตีเอียงขวา / เป้ากลับด้าน)
//  คริติคอล = แถบทอง · ปัดป้อง = แถบทองเงาแดง
const tagKind = (n) => (/ปัดป้อง/.test(n) ? "parry" : /คริติคอล/.test(n) ? "crit" : null);
// แยกตัวเลขผลออกจากชื่อ (+1 · ×2 · −1 · 20%) → ป้ายเม็ดสีผู้เล่นท้ายแถบ (อ่านตัวเลขได้ทันที — ผู้ใช้ 2026-12-07 "ปรับให้สวยกว่านี้")
//  เฉพาะตัวเลขที่ลงท้ายชื่อ: "+1" "−2" "×2" "(20%)" — เลขกลางประโยค (เช่น "ความเสียหายลด 1") คงไว้ในข้อความ
const MOD_RE = /\s*(?:[+\-−]\d+(?:\.\d+)?%?|×\d+(?:\.\d+)?|\(\d+%\))(?=\s|$)/g;
function tagParts(name) {
  const src = String(name || "");
  const mods = (src.match(MOD_RE) || []).map((m) => m.trim().replace(/[()]/g, ""));
  const text = src.replace(MOD_RE, "").replace(/\s{2,}/g, " ").trim();
  return { text: text || src, mods };
}
export function AttackTags({ a, byId }) {
  const all = a.skills || [];
  const atk = all.filter((s) => (s.side ? s.side === "atk" : s.by === a.byName));
  const def = all.filter((s) => (s.side ? s.side === "def" : s.by !== a.byName));
  if (!atk.length && !def.length) return null;
  const col = (list, side, name, color, img) => list.length > 0 && (
    <div className="bs-tags-col" data-side={side} style={{ "--bs-c": color || "#7fb8e6" }}>
      <div className="bs-tags-head">
        <span className="bs-tags-face">{img ? <img src={img} alt="" draggable={false} /> : null}</span>
        <b className="bs-tags-name">{name}</b>
      </div>
      {list.map((s, i) => { const t = tagParts(s.name); return (
        <span key={i} className="bs-tag" data-kind={tagKind(s.name) || undefined} style={{ "--i": i }}>
          <span><i className="bs-tag-dot" aria-hidden="true" />{t.text}{t.mods.map((m, k) => <em key={k} className="bs-tag-mod">{m}</em>)}</span>
        </span>
      ); })}
    </div>
  );
  const by = byId[a.byId], tg = byId[a.targetId];
  return (
    <div className="bs-tags" aria-live="polite">
      {col(atk, "atk", a.byName, a.byColor || (by && by.color), a.byImg || (by && by.img))}
      {col(def, "def", a.targetName, a.targetColor || (tg && tg.color), a.targetImg || (tg && tg.img))}
    </div>
  );
}
