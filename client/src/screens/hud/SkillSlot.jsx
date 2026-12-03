// ช่องสกิลของตัวเรา (ย้ายออกมาจาก Game.jsx) — variant="hud" = การ์ดสกิลแบบแผงล่างจอคอม
import { useState } from "react";

const P_DISPLAY = "var(--font-p-display)";
// ช่องสกิลเป็นรูป (คลิกใช้ระหว่างเฟสไพ่) — cost = แต้มที่ใช้จริง (หลังหักส่วนลด/ภาษี)
//  เฟรมตัดมุมเฉียง + แถบสีบอกระดับสกิล (พื้นฐาน/รอง/ท่าไม้ตาย) แทนกรอบมนธรรมดา
const SKILL_TIER_ACCENT = { basic: "var(--oc-sky)", secondary: "var(--oc-ice)", ultimate: "var(--oc-echo-glow)" };
// กรอบหกเหลี่ยมด้านแบนบน: วงฟ้า (ทอง = gold) → เส้นมืด → เนื้อใน — ใช้กับตราสกิล
export function HexFrame({ gold = false, className = "", children }) {
  return (
    <span className={`hud-hexframe ${className}`} data-gold={gold ? "true" : "false"}>
      <span className="hud-hexframe-dark" aria-hidden="true" />
      <span className="hud-hexframe-in">{children}</span>
    </span>
  );
}

// ปุ่มลัดคีย์บอร์ด (Game.jsx — กดปุ่มที่มี data-hotkey ตรงกัน)
const HOTKEY = { basic: "1", secondary: "2", ultimate: "3" };
// ระบบการ์ดใหม่: สกิลช่องนี้ทิ้งการ์ด 1 ใบ (players[].strikeTiers — server/deck.js isStrikeSkill) — ไอคอนการ์ดบนตรา
const CARD_ICO = (
  <svg viewBox="0 0 24 30" aria-hidden="true">
    <rect x="2" y="2" width="20" height="26" rx="3" />
    <path d="M12 8 L16 15 L12 22 L8 15 Z" />
  </svg>
);

export function SkillSlot({ label, tier, skill, points, disabled: disabledProp, onUse, ammo, cost, size, cooldown, variant, rangeLabel, card = false }) {
  const [broken, setBroken] = useState(false);
  const disabled = disabledProp;
  const hasAmmo = skill && skill.ammo != null;
  const ammoLeft = hasAmmo ? (ammo ?? skill.ammo) : null;
  const outOfAmmo = hasAmmo && ammoLeft <= 0;
  const useCost = skill ? (cost ?? skill.cost) : 0;
  // ปุ่มหลายตัวเลือก: แต้มเช็คต่อตัวเลือก (choiceOk ใน Game.jsx → disabled) — ชินระจ่ายด้วยเปลวเพลงได้แม้แต้มไม่พอ
  const afford = skill && (skill.choices ? true : points < 0 || points >= useCost) // แต้ม < 0 = ตาบอดซ่อนแต้ม (server/view.js) — ให้กดได้ server ตรวจแต้มจริงเอง;
  const usable = skill && !disabled && afford && !outOfAmmo;
  const accent = SKILL_TIER_ACCENT[tier] || "var(--color-echo-ice)";
  const heightCls = size === "lg" ? "h-24 sm:h-28" : "h-20 sm:h-24";
  // แผงล่างจอคอม: ตราหกเหลี่ยม (ดีไซน์ S2) — รูปสกิลในหกเหลี่ยมด้านแบน · ระดับ/ชื่อใต้รูป · ป้ายราคามุมขวาบน
  if (variant === "hud") {
    const cd = cooldown || 0;
    // active (skillPub — วาเลนไทน์ในมิติหลบสายตา): ปุ่มทำงานอยู่ · กด = ออก (0 แต้ม)
    const state = cd > 0 ? "cd" : usable && skill.active ? "active" : usable ? "ready" : skill && !afford ? "nosp" : "off";
    return (
      <button
        type="button"
        disabled={!usable}
        onClick={() => usable && onUse(tier, skill, label, useCost)}
        title={skill ? `${skill.name} — ${skill.desc}` : ""}
        data-usable={usable ? "true" : "false"}
        data-tier={tier}
        data-state={state}
        data-hotkey={HOTKEY[tier]}
        aria-keyshortcuts={HOTKEY[tier]}
        className="hud-skill"
      >
        {HOTKEY[tier] && <kbd className="hk hk-skill" aria-hidden="true">{HOTKEY[tier]}</kbd>}
        <HexFrame gold={tier === "ultimate"} className="hud-skill-hex">
          {skill && skill.img && !broken ? (
            <img src={skill.img} alt="" onError={() => setBroken(true)} />
          ) : (
            <span className="hud-skill-blank">✦</span>
          )}
          {cd > 0 && <span className="hud-skill-cd">{cd}</span>}
        </HexFrame>
        {skill && card && <span className="hud-skill-card">{CARD_ICO}</span>}
        {hasAmmo && (
          <span className="hud-skill-ammo">
            {Array.from({ length: skill.ammo }, (_, i) => <span key={i} data-on={i < ammoLeft ? "true" : "false"} />)}
          </span>
        )}
        <span className="hud-skill-label">
          <span className="hud-skill-tier">{label}{hasAmmo && <span className="hud-skill-ammo-n"> · {ammoLeft}/{skill.ammo}</span>}</span>
          <span className="hud-skill-name">{skill?.name || "—"}</span>
        </span>
        {/* costLabel (server ส่งมา): ท่าที่จ่ายด้วยทรัพยากรอื่นแทนแต้มสกิล */}
        {skill && <span className="hud-skill-cost" data-cheap={useCost < skill.cost ? "true" : "false"}>{skill.costLabel || `${useCost} แต้ม`}</span>}
        {/* ระยะบนกระดาน: "ระยะ 4" / "รอบตัว 4" / "ทิศทาง 4×3" / "ทั้งสนาม" */}
        {skill && rangeLabel && <span className="hud-skill-range">{rangeLabel}</span>}
      </button>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <button
        disabled={!usable}
        onClick={() => usable && onUse(tier, skill, label, useCost)}
        title={skill ? `${skill.name} — ${skill.desc}` : ""}
        data-usable={usable ? "true" : "false"}
        data-tier={tier}
        className={`bd-skill ${heightCls} ${usable ? "" : "opacity-65 cursor-not-allowed grayscale"}`}
        style={{
          boxShadow: usable
            ? `0 0 0 1px ${accent}, 0 0 24px -9px ${accent}, 0 16px 28px -14px rgba(0,0,0,.92)`
            : "0 0 0 1px rgba(255,255,255,.12)",
        }}
      >
        <span className="bd-skill-bar" style={{ background: accent }} />
        {skill && skill.img && !broken ? (
          <img src={skill.img} alt="" className="absolute inset-0 w-full h-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-gray-500 text-3xl">✦</div>
        )}
        {skill && (
          <span className={`bd-skill-cost ${useCost < skill.cost ? "bg-echo-ice text-gray-900" : "bg-[#0b1d3a]/85 text-white"}`}>
            {useCost}
          </span>
        )}
        {/* คูลดาวน์: ตัวเลขนับถอยหลังกลางการ์ด (การ์ดถูก disable อยู่แล้วจึงแสดงเป็นขาวดำ) */}
        {(cooldown || 0) > 0 && (
          <span className="absolute inset-0 z-20 grid place-items-center bg-black/60">
            <span className="text-3xl sm:text-4xl font-black text-white leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,.9)]" style={{ fontFamily: P_DISPLAY }}>
              {cooldown}
            </span>
          </span>
        )}
        {hasAmmo && (
          <span className="absolute bottom-1 left-1 right-1 flex items-center justify-center gap-0.5 bg-black/55 rounded px-1 py-0.5">
            {Array.from({ length: skill.ammo }, (_, i) => (
              <span key={i} className={`w-2 h-2.5 rounded-[2px] ${i < ammoLeft ? "bg-echo-cyan shadow-[0_0_4px] shadow-echo-cyan" : "bg-white/25"}`} />
            ))}
          </span>
        )}
      </button>
      <div className="text-sm sm:text-base font-bold text-center leading-tight" style={{ fontFamily: P_DISPLAY }}>
        {label}{hasAmmo && <span className="text-echo-cyan"> · {ammoLeft}/{skill.ammo}</span>}
      </div>
    </div>
  );
}
