// ฉากต่อสู้เต็มจอแบบ Fire Emblem Echoes: Shadows of Valentia (UI_PLAN.md — ผู้ใช้ตัดสิน 2026-12-03)
//  · ตีปกติใส่ผู้เล่นทุกครั้ง (state.attack · ช่วง ATTACKING) ตัดเข้าฉากใหญ่ · ไม่มีปุ่มปิด
//  · ผู้เล่น (ฝั่งเรา) ยืนขวาเสมอ · ดูคนอื่นตีกัน = ผู้ตียืนขวา
//  · จังหวะทั้งหมดเป็น CSS animation-delay (ไม่พึ่งตัวจับเวลา JS): เปิดฉาก → ผู้ตีพุ่ง (0.38s) → ปะทะ 0.9s (เขย่า + ดาเมจ/หลบ + ช่องเลือดที่เสียหาย)
//    → สวน 1.9s (ถ้ามี) → ปิดฉากก่อนหมดเวลา fxMs
//  · ฉากหลังสีตามภูมิภาค · แผ่นรูปเฉียงสองฝั่ง · แถบเลือด/เกราะด้านล่าง · สีทึบ ไม่มีแสงเรือง
import { Stage } from "./BoardScenes";
import "./battleScene.css";

const SKY = {
  1: ["#9fd3ff", "#e8f4ff", "#7fb36b"], 2: ["#ffc6e0", "#fff0f6", "#8cc46a"], 3: ["#3b2a4f", "#6e5a7e", "#2f4a2c"],
  4: ["#5fb8e8", "#d6f0ff", "#3f8fb5"], 5: ["#f5b55f", "#ffe8b8", "#d9a55a"], 6: ["#b8d8f5", "#f2f8ff", "#dfeaf5"], 7: ["#2a0e14", "#7a2010", "#2b1a18"],
};
const hideBroken = (e) => { e.currentTarget.style.visibility = "hidden"; };

// ค่าก่อนโดน (ดาเมจลงเกราะก่อน — ย้อนจากค่าหลังโดน)
function before(p, dmg) {
  const hp = p.hp || 0, ar = p.armor || 0, mh = p.maxHp || Math.max(hp, 1), ma = p.maxArmor || 0;
  let left = dmg || 0;
  const arB = Math.min(ma, ar + left); left -= arB - ar;
  return { hp: Math.min(mh, hp + Math.max(0, left)), armor: arB };
}

// ช่อง: on = มีอยู่หลังโดน · lose = เสียในจังหวะนี้ (ขาว → จาง)
function Bar({ max, now, was, ar }) {
  const n = Math.max(0, Math.min(30, max || 0));
  return (
    <div className={`bt-bar ${ar ? "ar" : ""}`}>
      {Array.from({ length: n }, (_, i) => <i key={i} data-on={i < now ? "true" : "false"} data-lose={i >= now && i < was ? "true" : "false"} />)}
      <b><span className="was">{was}</span><span className="now">{now}</span></b>
    </div>
  );
}

function Fighter({ side, role, p, name, color, art, dmgIn, lunge, hitAt, pop }) {
  const b = before(p, dmgIn);
  return (
    <div className={`bt-fighter ${side}`} data-role={role} data-lunge={lunge || undefined} data-hit={hitAt || undefined} style={{ "--c": color || "#7fb8e6" }}>
      <div className="bt-panel"><div className="bt-art">{art && <img src={art} alt="" onError={hideBroken} />}</div></div>
      <div className="bt-card">
        <div className="bt-name">{name}</div>
        <Bar max={p.maxHp || Math.max(p.hp || 0, 1)} now={p.hp || 0} was={b.hp} />
        {p.maxArmor > 0 && <Bar max={p.maxArmor} now={p.armor || 0} was={b.armor} ar />}
      </div>
      {pop}
    </div>
  );
}

export default function BattleScene({ k, a, byId, meId, area = 1 }) {
  const by = byId[a.byId], tg = byId[a.targetId];
  if (!by || !tg) return null;
  const total = Math.max(2400, a.fxMs || 3000);
  const meIsTarget = meId && (a.targetId === meId || tg.duoOf === meId);
  const right = meIsTarget ? "tg" : "by";
  const sideOf = (who) => (who === right ? "r" : "l");
  const sky = SKY[Math.max(1, Math.min(7, Number(area) || 1))] || SKY[1];
  const ctr = a.counter || null;
  const pop = (dmg, dodge, kill, at) => (
    <div className={`bt-pop ${dodge ? "miss" : kill ? "kill" : ""}`} data-at={at}>{dodge ? "MISS" : dmg}</div>
  );
  return (
    <Stage k={k} className="bt-screen" style={{ "--sky0": sky[0], "--sky1": sky[1], "--gnd": sky[2], "--out": `${total - 380}ms` }}>
      <div className="bt-root">
        <div className="bt-bg" />
        <Fighter side={sideOf("tg")} role="tg" p={tg} name={a.targetName} color={a.targetColor} art={a.targetImg}
          dmgIn={a.dodge ? 0 : a.dmg} lunge={ctr ? "ctr" : null} hitAt={a.dodge ? null : "hit"} pop={pop(a.dmg, a.dodge, a.kill, "hit")} />
        <Fighter side={sideOf("by")} role="by" p={by} name={a.byName} color={a.byColor} art={a.byImg}
          dmgIn={ctr && !ctr.dodge ? ctr.dmg : 0} lunge="atk" hitAt={ctr && !ctr.dodge ? "ctr" : null} pop={ctr ? pop(ctr.dmg, ctr.dodge, false, "ctr") : null} />
        <div className="bt-slash" data-at="hit" />
        {ctr && <div className="bt-slash back" data-at="ctr" />}
      </div>
    </Stage>
  );
}
