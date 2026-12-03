// ============================================================
//  HUD ของ Bamboo-hatted Kim (characters/bamboo_kim.js · GRID_PLAN §7.47)
//   KimPoise  Poise x/50 + แถบ · หน้าเหรียญ Roll & Roll · Mark Yield My Flesh (เทิร์นที่เหลือ)
//  จอคอม/แท็บเล็ตเท่านั้น · ไม่มีข้อความอธิบาย (ชื่อ + ตัวเลข + ไอคอน)
// ============================================================
import "./kimHud.css";

export function KimPoise({ kim }) {
  if (!kim || kim.poise == null) return null;
  const max = Math.max(1, kim.max || 50);
  const pct = Math.max(0, Math.min(100, (kim.poise / max) * 100));
  return (
    <div className={`kim-hud ${kim.last ? "is-last" : ""}`}>
      <span className={`kim-coin ${kim.coin === "heads" ? "is-heads" : "is-tails"}`}>{kim.coin === "heads" ? "หัว" : "ก้อย"}</span>
      <div className="kim-poise">
        <b className="kim-label">Poise</b>
        <div className="kim-bar"><i style={{ width: `${pct}%` }} /></div>
        <b className="kim-num">{kim.poise}/{max}</b>
      </div>
      {kim.mark && <span className="kim-mark">🩸 {kim.mark.left} · {kim.mark.pct}%</span>}
    </div>
  );
}
