// เคียวอิจิโร่ โยซากุระ — แผงลวดติดช่องสกิลรอง (ไยแมงมุมเหล็ก) · ผู้ใช้สั่ง 2026-12-09 "เลิกเอาปุ่มธาตุมาใส่ใต้ปุ่มโจมตี"
//  ปุ่มกลมสลับโหมด (🎯 ดักศัตรู / 🕸️ ดีดทุกคน) + ช่องคลังธาตุ 4 ช่อง (ว่าง = ช่องจาง) ลอยเหนือการ์ดสกิลรอง
//  ข้อมูลจาก server hudActions (kyo:mode · kyo:bank:i — characters/kyoichiro_yozakura.js) · กดช่องธาตุ = เลือกช่องลวดบนกระดาน (pickReq เดิม)
import "./kyoRack.css";

const EL_RGB = { fire: "255,110,50", ice: "150,220,255", bolt: "255,226,90", water: "70,150,255", plant: "120,215,80", poison: "170,90,220", light: "255,245,190", dark: "150,110,210", wind: "150,240,200", rock: "214,170,100" };

// acts = ปุ่ม kyo:* ที่ Game.jsx แปลงแล้ว ({ key, icon, name, desc, on, disabled, onClick }) · bank = ธาตุในคลัง (ลำดับเดียวกับ kyo:bank:i)
// wires/wireMax = ลวดบนกระดานตอนนี้ (ผู้ใช้ 2026-12-09 "เพิ่มตัวนับจำนวนลวด จำไม่ได้")
export function KyoRack({ acts = [], bank = [], bankMax = 4, wires = 0, wireMax = 6 }) {
  const mode = acts.find((a) => a.key === "kyo:mode");
  const slots = Array.from({ length: bankMax }, (_, i) => ({ el: bank[i] || null, act: acts.find((a) => a.key === `kyo:bank:${i}`) || null }));
  return (
    <div className="kyo-rack" role="group" aria-label="ลวด">
      <span className="kyo-tip" data-tip={`ลวดบนกระดาน ${wires}/${wireMax} เส้น
เกิน ${wireMax} = เส้นเก่าสุดหาย`}>
        <span className="kyo-count" data-full={wires >= wireMax ? "true" : "false"} aria-label={`ลวด ${wires}/${wireMax}`}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 6 L18 14 M2 14 L18 6 M10 2 V18" /></svg>
          <b>{wires}</b><i>/{wireMax}</i>
        </span>
      </span>
      {mode && (
        <span className="kyo-tip" data-tip={`${mode.name}\n${mode.desc || ""}`}>
          <button type="button" className="kyo-mode" data-all={mode.icon === "🕸️" ? "true" : "false"} aria-label={mode.name} disabled={mode.disabled} onClick={mode.onClick}>
            <span aria-hidden="true">{mode.icon}</span>
          </button>
        </span>
      )}
      <span className="kyo-bank">
        {slots.map(({ el, act }, i) => (el && act ? (
          <span key={i} className="kyo-tip" data-tip={`${act.name}\n${act.desc || ""}`}>
            <button type="button" className="kyo-orb" data-on={act.on ? "true" : "false"} aria-label={act.name} aria-pressed={act.on ? "true" : "false"}
              style={{ "--el": EL_RGB[el] || "214,226,240" }} disabled={act.disabled} onClick={act.onClick}>
              <span aria-hidden="true">{act.icon}</span>
            </button>
          </span>
        ) : <span key={i} className="kyo-orb kyo-orb-empty" aria-hidden="true" />))}
      </span>
    </div>
  );
}
