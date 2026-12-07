// แผงตัวเราแนว Persona 5 (UI_PLAN.md รอบ 4 — ผู้ใช้เลือก 2026-12-03) · พรีวิวเท่านั้น: ?hud=1&game=1&newhud=1
//  กราฟิกจัดจ้าน รูปทรงตัดเฉียงซ้อนชั้นด้วยสีทึบ (ไม่มีแสงเรือง/โปร่งใส) · สี ECHO: น้ำเงินหมึก · ขาว · ฟ้าไฟฟ้า · ม่วงแต้มสกิล
//  องค์ประกอบจากโครงของผู้ใช้: รูปตัวละคร · มือการ์ดโผล่หลังรูป · เกราะ · พลังชีวิต · แต้มสกิล · สถานะ · สถานะเฉพาะตัว · เหรียญ · ชื่อ
import { CoinIcon, splitEntries, thLabel, toneOf } from "./SelfHud";
import { SATCHEL } from "./HudPhases";
import "./personaPanel.css";

const CARD_FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const CARD_INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };

export default function PersonaPanel({ portrait, name, onName, hp = 0, maxHp = 0, tempHp = 0, armor = 0, maxArmor = 0, sp = 0, spMax = 0, gold = 0, cards = [], handOpen = false, onCards, handPop = null, cardSlot = null, statuses = [], rawStatuses, onStatus, bag = null }) {
  const { res, list } = splitEntries(statuses, rawStatuses);
  const n = cards.length;
  const total = cards.reduce((s, c) => s + (c.special ? 0 : Number(c.value) || 0), 0);
  const low = maxHp > 0 && hp / maxHp <= 0.3;
  return (
    <div className="p5" data-low={low ? "true" : "false"}>
      {/* ชั้นหลัง: แผ่นฟ้าเยื้อง + แผ่นน้ำเงินหมึก */}
      <span className="p5-slab-back" aria-hidden="true" />
      <span className="p5-slab" aria-hidden="true" />

      {/* มือการ์ด — พัดอยู่หลังรูป */}
      {cardSlot ? (
        // ไพ่จริงของ HandDock (portal) วางตรงนี้ — กดเลือก/ทิ้ง/ชุดสีได้บนแผง · ป้ายผลรวม = ปุ่มกาง/หุบเมนู (ผู้ใช้ 2026-12-03)
        <div className="p5-hand p5-hand-live" data-open={handOpen ? "true" : "false"}>
          <div ref={cardSlot} className="p5-slot" />
          {/* แสดงเสมอแม้มือว่าง — มือว่างยังต้องกางเมนูไปสลับ รับ/ไม่รับ ได้ (ผู้ใช้แจ้ง 2026-12-03: ตีจนการ์ดหมดแล้วปุ่มหาย รับการ์ดไม่ได้อีก) */}
          {onCards && <button type="button" className="p5-total" data-empty={n === 0 ? "true" : "false"} aria-label={`การ์ด ${n} ใบ รวม ${total}`} aria-expanded={handOpen} onClick={onCards}><b>{total}</b></button>}
        </div>
      ) : (
        <button type="button" className="p5-hand" aria-label={`การ์ด ${n} ใบ รวม ${total}`} aria-expanded={onCards ? handOpen : undefined} disabled={!onCards} onClick={onCards}>
          {cards.map((c, i) => {
            const off = i - (n - 1) / 2;
            return (
              <span key={i} className="p5-card" style={{ "--i": off, "--fill": c.special ? "#10213f" : CARD_FILL[c.color] || "#fff", "--ink": c.special ? "#fff" : CARD_INK[c.color] || "#10213f" }}>
                <b>{c.special ? ({ king: "K", queen: "Q", joker: "J" }[c.special] || "?") : c.value}</b>
              </span>
            );
          })}
          {n > 0 && <span className="p5-total"><b>{total}</b></span>}
        </button>
      )}
      {/* เมนูมือการ์ด (HandDock) — กางเมื่อกดพัด · ซ่อนไว้แต่ยังอยู่ในหน้า (การ์ดบินเข้ามือได้) */}
      {handPop && <div className="hand-pop" data-open={handOpen ? "true" : "false"}>{handPop}</div>}

      {/* รูปตัวละคร: กรอบตัดเฉียง ขอบขาว + เงาทึบสีฟ้า */}
      <button type="button" className="p5-portrait" onClick={onName} aria-label="รายละเอียดตัวละคร">
        <span className="p5-portrait-shadow" aria-hidden="true" />
        <span className="p5-portrait-rim" aria-hidden="true" />
        <span className="p5-portrait-img">{portrait}</span>
      </button>

      {/* เหรียญ (มุมซ้ายล่างของแผ่นพื้น ใต้รูป) */}
      <em className="p5-gold" title={`เหรียญ ${gold}`}><CoinIcon size={20} /><b>{gold}</b></em>

      {/* กระเป๋า (ข้างเหรียญ · ย้ายจากคอลัมน์คำสั่งขวาล่าง ผู้ใช้ 2026-12-07 "ไม่ต้องยาว มันใหญ่และรก") — ปุ่มลัด B */}
      {bag && (() => {
        const bn = (bag.items || []).filter((it) => it.type !== "kebread").length;
        const bs = bag.slots || 5;
        return (
          <button type="button" className="p5-bag" data-sfx="open" data-hotkey="B" aria-keyshortcuts="B" aria-label={`กระเป๋า ${bn}/${bs}`} title="กระเป๋า"
            data-hot={bag.hot ? "true" : "false"} data-full={bn >= bs ? "true" : "false"} onClick={bag.onClick}>
            <kbd className="hk" aria-hidden="true">B</kbd>
            <span key={bn} className="p5-bag-ico">{SATCHEL}</span>
            <b>{bn}<small>/{bs}</small></b>
          </button>
        );
      })()}

      {/* สถานะ (ฟองตัดเฉียงซ้ายบนของรูป) */}
      <button type="button" className="p5-status" onClick={onStatus} aria-label={`สถานะ ${list.length}`}>
        {list.slice(0, 3).map((it) => (
          <span key={it.key} className="p5-status-ico" style={{ "--tone": toneOf(it.cls) }} title={thLabel(it.label)}>{it.icon}</span>
        ))}
        {list.length > 3 && <span className="p5-status-more">+{list.length - 3}</span>}
      </button>

      {/* ชื่อ */}
      <button type="button" className="p5-name" onClick={onName}><i className="p5-name-back" aria-hidden="true" /><i className="p5-name-rim" aria-hidden="true" /><span>{name}</span></button>

      {/* พลังชีวิต: ตัวเลขใหญ่เอียง (แถบซี่สีแดงถอดออก — ผู้ใช้สั่ง 2026-12-06) */}
      <div className="p5-hp" data-wide={hp >= 10 ? "true" : undefined}>
        <span className="p5-hp-k">HP</span>
        <span className="p5-hp-n">{hp}</span>
        <span className="p5-hp-max">/{maxHp}</span>
      </div>

      {/* เกราะ: โล่ + ตัวเลข */}
      {maxArmor > 0 && (
        <div className="p5-ar">
          <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 1 L22 5 V12 C22 19 12 25 12 25 C12 25 2 19 2 12 V5 Z" /></svg>
          <span className="p5-ar-n">{armor}</span>
          <span className="p5-ar-max">/{maxArmor}</span>
        </div>
      )}

      {/* แต้มสกิล: เพชรเรียง */}
      {spMax > 0 && (
        <div className="p5-sp">
          <span className="p5-sp-k">SP</span>
          <span className="p5-sp-gems">
            {Array.from({ length: Math.min(spMax, 12) }, (_, i) => <i key={i} data-on={i < sp ? "true" : "false"} />)}
          </span>
          <span className="p5-sp-n">{sp < 0 ? "?" : sp}</span>
        </div>
      )}

      {/* สถานะเฉพาะตัวละคร: ป้ายเฉียงซ้อนขั้นบันได */}
      <div className="p5-res">
        {res.slice(0, 3).map((it, i) => (
          <span key={it.key} className="p5-res-tag" style={{ "--i": i, "--tone": toneOf(it.cls) }} title={`${thLabel(it.short || it.label)} ${it.cur}/${it.max}`}>
            <i aria-hidden="true">{it.icon}</i>
            <b>{it.cur}</b><small>/{it.max}</small>
          </span>
        ))}
      </div>

    </div>
  );
}
