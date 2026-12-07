// ป้าย Overload Force (server/overload.js · ผู้ใช้ 2026-12-07) — มุมซ้ายบนใต้แถบภูมิภาค ขึ้นเฉพาะตอนมีผล
//  แถบเฉียงม่วง (ไม่มีกล่อง/หัวลูกศร) · ข้อมูลที่ต้องรู้: เพดานแต้ม · เทิร์นที่เหลือ · รับการ์ดทีละกี่ใบ
import "./overloadBadge.css";

export default function OverloadBadge({ info }) {
  if (!info) return null;
  const left = Math.max(0, info.left | 0);
  const soon = !info.double ? Math.max(0, (info.doubleFrom || 3) - (info.turn || 1)) : 0;
  return (
    <div className="ovf" role="status" aria-label="Overload Force">
      <span className="ovf-bolt" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M13 2 L4 14 H11 L10 22 L20 9 H13 Z" /></svg>
      </span>
      <span className="ovf-strip">
        <b className="ovf-title">OVERLOAD FORCE</b>
        <span className="ovf-sub">
          เพดานแต้ม <em>{info.cap || 42}</em> · เหลือ <em>{left}</em> เทิร์น · {info.double ? <>รับการ์ด <em>2</em> ใบ</> : <>รับ 2 ใบในอีก <em>{soon}</em> เทิร์น</>}
        </span>
      </span>
    </div>
  );
}
