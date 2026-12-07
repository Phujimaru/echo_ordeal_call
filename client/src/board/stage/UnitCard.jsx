// การ์ดข้อมูลผู้เล่นตอนชี้ที่ตัวบนกระดาน (ผู้ใช้เลือก 2026-12-07 — แบบมนเดียวกับกระเป๋าใหม่)
//  รูป · ชื่อ · ตัวละคร · เผ่า · HP/เกราะ/แต้มสกิล · เหรียญ · การ์ด/ความเร็ว · สถานะ+คราบธาตุ · เครื่องราง
//  คนที่มองไม่เห็น (server ส่ง hp: null — view.unseenPub) = ไม่ขึ้นการ์ด
import { statusEntries } from "../../screens/game/statusData";
import { shopInfoOf } from "../../data/shop";
import CardBonusTag from "../../components/CardBonusTag";
import "./unitCard.css";

const RACE = { human: "มนุษย์", demon: "ปีศาจ", undead: "อันเดด", divine: "เทพ", machine: "เครื่องจักร", beast: "สัตว์อสูร", spirit: "ภูต", dragon: "มังกร" };

function Bar({ v, max, kind }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
  return <span className={`uc-bar ${kind}`}><i style={{ width: `${pct}%` }} /></span>;
}

export default function UnitCard({ p, me, style, cardRef }) {
  if (!p || p.hp == null) return null;
  const ch = p.character || {};
  const sts = statusEntries(p).slice(0, 10);
  const charms = p.charms || [];
  const race = RACE[ch.race] || null;
  const isMe = me && p.id === me.id;
  const img = p.img || ch.img || null;
  return (
    <div className="uc" ref={cardRef} style={{ ...style, "--uc-c": p.color || "#7fb8e6" }}>
      <div className="uc-head">
        <span className="uc-face">{img ? <img src={img} alt="" draggable={false} /> : null}</span>
        <span className="uc-ttl">
          <b>{isMe ? "คุณ" : p.name}</b>
          <small>{ch.name || ""}{race ? <em> · {race}</em> : null}</small>
        </span>
      </div>
      <div className="uc-vitals">
        <div className="uc-row"><span className="uc-k uc-khp">♥</span><Bar v={p.hp} max={p.maxHp} kind="uc-bhp" /><span className="uc-n"><b>{p.hp}</b>/{p.maxHp}</span></div>
        {p.maxArmor > 0 && <div className="uc-row"><span className="uc-k uc-kar">⛨</span><Bar v={p.armor} max={p.maxArmor} kind="uc-bar-arm" /><span className="uc-n"><b>{p.armor}</b>/{p.maxArmor}</span></div>}
      </div>
      <div className="uc-chips">
        <span title="แต้มสกิล"><i className="sp" />{p.skillPoints < 0 ? "?" : p.skillPoints}{p.maxSkill ? <small>/{p.maxSkill}</small> : null}</span>
        <span title="เหรียญ"><i className="gold" />{p.gold ?? 0}</span>
        {p.cardCount != null && <span title="การ์ดในมือ"><i className="card" />{p.cardCount}</span>}
        {p.speed != null && <span title="แต้มการ์ด" data-bonus={p.cardBonus > 0 ? "true" : undefined}><i className="spd" />{p.speed}{p.cardBonus > 0 && <CardBonusTag bonus={p.cardBonus} size="sm" />}</span>}
      </div>
      {sts.length > 0 && (
        <div className="uc-sts">
          {sts.map((s) => (
            <span key={s.key} className="uc-st" title={s.desc || s.label}>
              <i>{s.icon}</i>{s.label}{Number.isFinite(s.v) && !s.res && <b>{s.v}</b>}
            </span>
          ))}
        </div>
      )}
      {charms.length > 0 && (
        <div className="uc-charms">
          {charms.map((c) => { const ci = shopInfoOf(c); return (
            <span key={c.uid} className="uc-charm" title={ci.desc}>
              {ci.img ? <img src={ci.img} alt="" /> : <i>{ci.icon}</i>}
              <small>{ci.short}</small>
            </span>
          ); })}
        </div>
      )}
    </div>
  );
}
