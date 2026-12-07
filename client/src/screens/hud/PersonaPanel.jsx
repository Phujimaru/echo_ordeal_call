// แผงตัวเราแนว Persona 5 (UI_PLAN.md รอบ 4 — ผู้ใช้เลือก 2026-12-03) · พรีวิวเท่านั้น: ?hud=1&game=1&newhud=1
//  กราฟิกจัดจ้าน รูปทรงตัดเฉียงซ้อนชั้นด้วยสีทึบ (ไม่มีแสงเรือง/โปร่งใส) · สี ECHO: น้ำเงินหมึก · ขาว · ฟ้าไฟฟ้า · ม่วงแต้มสกิล
//  องค์ประกอบจากโครงของผู้ใช้: รูปตัวละคร · มือการ์ดโผล่หลังรูป · เกราะ · พลังชีวิต · แต้มสกิล · สถานะ · สถานะเฉพาะตัว · เหรียญ · ชื่อ
import { CoinIcon, splitEntries, thLabel, toneOf } from "./SelfHud";
import { SATCHEL } from "./HudPhases";
import { withCardBonus } from "../../components/CardBonusTag";
import { shopInfoOf } from "../../data/shop";
import "./personaPanel.css";

const CARD_FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const CARD_INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };

export default function PersonaPanel({ portrait, name, onName, hp = 0, maxHp = 0, tempHp = 0, armor = 0, maxArmor = 0, sp = 0, spMax = 0, o2 = null, o2Max = 10, gold = 0, cards = [], handOpen = false, onCards, handPop = null, cardSlot = null, statuses = [], rawStatuses, onStatus, bag = null, deck = null, cardBonus = 0 }) {
  const { res, list } = splitEntries(statuses, rawStatuses);
  const bonusImg = cardBonus > 0 ? shopInfoOf({ type: "charmSwift" }).img : null; // ภาพเครื่องรางไพ่ลับในแขนเสื้อ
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
      {/* ผลรวมการ์ด (= ความเร็ว) — ตรึงที่มุมขวาบนของแผ่นพื้น ไม่ลอยตามพัด (ผู้ใช้ 2026-12-07 "ดูลอยๆ") · กด = กาง/หุบเมนูมือการ์ด
          แสดงเสมอแม้มือว่าง — มือว่างยังต้องกางเมนูได้ (ผู้ใช้แจ้ง 2026-12-03) */}
      {cardSlot && onCards && (
        <button type="button" className="p5-total p5-total-pin" data-empty={n === 0 ? "true" : "false"} data-open={handOpen ? "true" : "false"} aria-label={`การ์ด ${n} ใบ รวม ${total}`} aria-expanded={handOpen} onClick={onCards}>
          {/* ไพ่ลับในแขนเสื้อ (ผู้ใช้ 2026-12-07 "แก้ให้สวยกว่านี้"): ไอคอนไพ่ → ภาพเครื่องราง · แต้ม +3 (เพดาน 24) สีเหลือง · +3 ตัวยกข้างเลข */}
          {cardBonus > 0
            ? <span className="p5-tp-charm" aria-hidden="true">{bonusImg ? <img src={bonusImg} alt="" draggable={false} /> : null}</span>
            : <span className="p5-tp-cards" aria-hidden="true"><i /><i /></span>}
          <b data-bonus={cardBonus > 0 ? "true" : undefined}>{withCardBonus(total, cardBonus)}</b>
          {cardBonus > 0 && <sup className="p5-tp-plus">+{cardBonus}</sup>}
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

      {/* กระเป๋า — ตราหกเหลี่ยมลอยเหนือรูป (ผู้ใช้ 2026-12-07 ชี้ที่ว่างเหนือรูป · ไม่เอาเลข n/ช่อง "จืดและธรรมดา")
          ช่องกระเป๋า = เพชรเรียงใต้ตรา (มีของ = ติด) · ชี้ = ฝาเปิด ของเด้งออกเป็นพัด · ของเข้าใหม่ = กระเป๋าเด้ง · ปุ่มลัด B */}
      {/* กองการ์ดกลาง — ตราหกเหลี่ยมเหนือปุ่มกระเป๋า แนวเดียวกัน (ผู้ใช้ 2026-12-07) · กด = สมุดการ์ดกองกลาง · การ์ดที่จั่วบินออกจากปุ่มนี้ (ref) */}
      {deck && (
        <button type="button" ref={deck.ref} className="p5-deck" aria-label="กองการ์ดกลาง" title="กองการ์ดกลาง" onClick={deck.onClick}>
          <span className="p5-bag-sh" aria-hidden="true" />
          <span className="p5-bag-rim" aria-hidden="true" />
          <span className="p5-bag-in" aria-hidden="true" />
          <span className="p5-deck-ico" aria-hidden="true"><i /><i /><i /></span>
        </button>
      )}

      {bag && (() => {
        const its = (bag.items || []).filter((it) => it.type !== "kebread"); // ขนมปังเอมิลิโกะไม่กินช่อง
        const bn = its.length;
        const bs = bag.slots || 5;
        const peek = its.slice(0, 5);
        const mid = (peek.length - 1) / 2;
        return (
          <button type="button" className="p5-bag" data-sfx="open" data-hotkey="B" aria-keyshortcuts="B" aria-label={`กระเป๋า ${bn}/${bs}`} title="กระเป๋า"
            data-hot={bag.hot ? "true" : "false"} data-full={bn >= bs ? "true" : "false"} data-empty={bn === 0 ? "true" : "false"} onClick={bag.onClick}>
            <kbd className="hk" aria-hidden="true">B</kbd>
            <span className="p5-bag-sh" aria-hidden="true" />
            <span className="p5-bag-rim" aria-hidden="true" />
            <span className="p5-bag-in" aria-hidden="true" />
            <span className="p5-bag-peek" aria-hidden="true">
              {peek.map((it, i) => {
                const info = shopInfoOf(it);
                const d = i - mid;
                return (
                  <span key={it.uid || i} style={{ "--d": i, "--x": `${d * 26}px`, "--y": `${-58 + Math.abs(d) * 8}px`, "--r": `${d * 13}deg` }}>
                    {info.img ? <img src={info.img} alt="" draggable={false} /> : info.icon}
                  </span>
                );
              })}
            </span>
            <span key={bn} className="p5-bag-ico">{SATCHEL}</span>
            <span className="p5-bag-pips" aria-hidden="true">
              {Array.from({ length: Math.min(bs, 10) }, (_, i) => <i key={i} data-on={i < bn ? "true" : "false"} />)}
            </span>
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

      {/* ออกซิเจน (ภูมิภาคใต้ทะเล — me.fodlan.o2): หยดน้ำ + ตัวเลข ถัดจากเกราะ · เหลือน้อย = แดงกะพริบ */}
      {o2 != null && (
        <div className="p5-o2" data-low={o2 <= 3 ? "true" : undefined} title={`ออกซิเจน ${o2}/${o2Max}`}>
          <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M12 2 C12 2 4 11.5 4 17 a8 8 0 0 0 16 0 C20 11.5 12 2 12 2 Z" /><circle cx="9" cy="17" r="1.8" /></svg>
          <span className="p5-o2-n">{o2}</span>
          <span className="p5-o2-max">/{o2Max}</span>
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
