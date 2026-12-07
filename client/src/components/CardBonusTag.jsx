// ป้าย "+3" พร้อมภาพเครื่องรางไพ่ลับในแขนเสื้อ (server/charms.js cardBonus · ผู้ใช้ 2026-12-07)
//  ใช้คู่กับตัวเลขแต้มการ์ดสีเหลือง: แผงตัวเรา · หน้าต่างรับการ์ด · การ์ดข้อมูลตอนชี้ · ป้ายคนที่กำลังเดิน
import { shopInfoOf } from "../data/shop";
import "./cardBonusTag.css";

export const CARD_BONUS_CAP = 24; // ตรงกับ server/deck.js CARD_BONUS_CAP
export const CARD_BONUS_YELLOW = "#ffd23f";
export function withCardBonus(total, bonus) { return bonus > 0 ? Math.min(CARD_BONUS_CAP, (Number(total) || 0) + bonus) : total; }

export default function CardBonusTag({ bonus, size = "md" }) {
  if (!(bonus > 0)) return null;
  const img = shopInfoOf({ type: "charmSwift" }).img;
  return (
    <span className={`cbt cbt-${size}`} title={`${shopInfoOf({ type: "charmSwift" }).label} — แต้มการ์ด +${bonus}`}>
      {img ? <img src={img} alt="" draggable={false} /> : null}
      <b>+{bonus}</b>
    </span>
  );
}
