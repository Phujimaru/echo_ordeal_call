// ระบบการ์ดใหม่ (UPGRADE_PLAN "ระบบการ์ดใหม่ — สเปกลงโค้ด" · server/deck.js) — มือการ์ดถาวรกลาง HUD (จอคอม/แท็บเล็ต)
//  · หน้าปัดความเร็ว /21 (โซน 17–21 · ถึง 21 = เรืองทอง · ไพ่แตก = แดง + 💫 สตันเทิร์นหน้า · 🃏 = Joker เทิร์นหน้า)
//  · การ์ดในมือเรียงพัด: กดเลือกใบที่จะทิ้งตอนโจมตี/ใช้สกิลที่ทำความเสียหาย (ยกขึ้น + ⚔) · ค่าเริ่ม = ใบแต้มน้อยสุด (ไม่ติดชุดสีก่อน)
//  · (ปุ่มสลับ รับ/ไม่รับ เลิกใช้ 2026-12-03 — จบตาแล้วถามด้วย TakeCardAsk) · ชิปชุดสี 2 ใบ (setOptions — กดได้เฉพาะตาตัวเอง) → โหมดเลือก 2 ใบ ✓/✕
//  · ป้ายบัฟการ์ดที่ทำงาน (แดง ⚔ · เหลือง ✦ · 21) + เทิร์นที่เหลือ · การ์ดที่ติดชุด = ขอบสี + เม็ดสี
//  · ยาเปลี่ยนสีการ์ด (paint): เลือกการ์ดเลข → แถบสี 4 สีเหนือใบนั้น
//  กฎผู้ใช้: ไม่มีข้อความอธิบาย — ชื่อ ตัวเลข ไอคอนเท่านั้น · หน่วยออกแบบ = ฐาน 1440 × 810 (ขยายด้วย --hud-k ของ SelfHud)
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import Card from "../../components/Card";
import { setCardPick } from "../../cardPick";
import "./handDock.css";
import "./takeCard.css";
import CardBonusTag from "../../components/CardBonusTag"; // ไพ่ลับในแขนเสื้อ +3 // หน้าต่างรับการ์ดตอนจบตา (ออกแบบใหม่ 2026-12-07)

const CAP = 21;
const SET_SIZE = 2; // ตรงกับ server/deck.js SET_SIZE (ผู้ใช้ 2026-12-08)
const CARD_COLORS = ["red", "blue", "green", "yellow"];
const COLOR_TH = { red: "แดง", blue: "ฟ้า", green: "เขียว", yellow: "เหลือง" };

// ---------- ใบที่เลือกทิ้ง ----------
const sigOf = (cards) => (Array.isArray(cards) ? cards.map((c) => `${c.hidden ? "#" : c.special || c.value}${c.color || ""}${c.set ? `*${c.set}` : ""}${c.turnCard ? "!" : ""}`).join("|") : "");
export function lowestCardIndex(cards) {
  if (!Array.isArray(cards) || !cards.length) return null;
  let best = null;
  for (let pass = 0; pass < 2 && best == null; pass++) {
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (!c || (pass === 0 && c.set)) continue;
      if (best == null || (c.value || 0) < (cards[best].value || 0)) best = i;
    }
  }
  return best;
}
// เลือกใบที่จะทิ้ง: มือเปลี่ยน (ได้/ทิ้ง/เปลี่ยนสี/ติดชุด) = กลับไปใบแต้มน้อยสุดเอง · เขียนค่าลง cardPick.js ให้ทุกจุดที่ emit ใช้
//  มีการ์ดประจำตาแล้ว (c.turnCard · server/deck.js discardForAttack) = ล็อกที่ใบนั้น เปลี่ยนใบไม่ได้จนจบตา
export function turnCardIndex(cards) {
  if (!Array.isArray(cards)) return null;
  const i = cards.findIndex((c) => c && c.turnCard);
  return i >= 0 ? i : null;
}
export function useHandSelection(cards) {
  const sig = sigOf(cards);
  const locked = turnCardIndex(cards);
  const [pick, setPick] = useState({ sig: "", i: null });
  const valid = pick.sig === sig && Number.isInteger(pick.i) && Array.isArray(cards) && pick.i < cards.length;
  const sel = locked != null ? locked : valid ? pick.i : lowestCardIndex(cards);
  useLayoutEffect(() => { setCardPick(sel); }, [sel]);
  useLayoutEffect(() => () => setCardPick(null), []);
  return [sel, (i) => setPick({ sig, i })];
}

// ---------- หน้าปัดความเร็ว (ภาพเดียวกับหน้าปัดช่วงจั่วเดิม) ----------
const P = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25;
function arc(r, a0, a1) {
  const [x0, y0] = P(150, 150, r, a0), [x1, y1] = P(150, 150, r, a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
}
const TICKS = Array.from({ length: CAP + 1 }, (_, i) => {
  const a = A0 + (A1 - A0) * i / CAP, [x0, y0] = P(150, 150, 117, a), [x1, y1] = P(150, 150, i % 7 === 0 ? 104 : 110, a);
  return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} />;
});
const ARC_L = 2 * Math.PI * 130 * 0.75;
function SpeedDial({ speed, bust, joker }) {
  const known = Number.isFinite(speed);
  const val = known ? speed : 0;
  const max = !bust && val >= CAP;
  const zone = !bust && val >= 17 && val <= CAP;
  const frac = bust ? 1 : Math.max(0, Math.min(CAP, val)) / CAP;
  return (
    <div className="dd-dial hd-dial" data-bust={bust ? "true" : "false"} data-zone={zone ? "true" : "false"} data-max={max ? "true" : "false"}>
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <linearGradient id="ddg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#7fb8e6" /><stop offset=".6" stopColor="#c99ad6" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <linearGradient id="hdgold" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#e0a526" /><stop offset=".55" stopColor="#ffe08a" /><stop offset="1" stopColor="#fff" /></linearGradient>
        </defs>
        <circle className="disc" cx="150" cy="150" r="118" />
        <path className="trk" d={arc(130, A0, A1)} />
        <path className="zone" d={arc(130, A0 + (A1 - A0) * 17 / CAP, A1)} />
        <path className="val" d={arc(130, A0, A1)} style={{ strokeDasharray: ARC_L, strokeDashoffset: ARC_L * (1 - frac) }} />
        <g className="tick">{TICKS}</g>
      </svg>
      {max && <span className="hd-dial-burst" aria-hidden="true" />}
      <div className="dd-num">
        <small aria-hidden="true">⚡</small>
        <b key={bust ? "bust" : val}>{bust ? "แตก" : known ? val : "?"}</b>
        <span>/ {CAP}</span>
      </div>
      {bust && <span className="hd-dial-tag stun" title="สตัน">💫</span>}
      {joker && !bust && <span className="hd-dial-tag joker" title="Joker">🃏</span>}
    </div>
  );
}

const P5_FILL = { red: "#e8344a", blue: "#2f8cf0", yellow: "#ffc531", green: "#22c07a" };
const P5_INK = { red: "#fff", blue: "#fff", yellow: "#10213f", green: "#fff" };

// ---------- แถบความเร็ว (สกิน P5 — แทนหน้าปัด · ผู้ใช้ 2026-12-03 "ไม่ชอบหน้าปัด") ----------
//  ตัวเลขใหญ่ + ช่องเฉียง 21 ช่อง · 17–21 = โซนทอง · แตก = แดงทั้งแถบ · สกินเดิมซ่อนแถบนี้ (handDock.css)
function SpeedBar({ speed, bust, joker }) {
  const known = Number.isFinite(speed), val = known ? Math.max(0, Math.min(CAP, speed)) : 0;
  return (
    <div className="hd-speed" data-bust={bust ? "true" : "false"} data-max={!bust && val >= CAP ? "true" : "false"}>
      <b className="hd-speed-n" key={bust ? "bust" : val}>{bust ? "แตก" : known ? speed : "?"}</b>
      <span className="hd-speed-cap">/{CAP}</span>
      <span className="hd-speed-cells" aria-hidden="true">
        {Array.from({ length: CAP }, (_, i) => <i key={i} data-on={bust || i < val ? "true" : "false"} data-zone={i >= 16 ? "true" : "false"} />)}
      </span>
      {bust && <span className="hd-speed-tag" title="สตัน">💫</span>}
      {joker && !bust && <span className="hd-speed-tag" title="Joker">🃏</span>}
    </div>
  );
}

// ---------- ไอคอน ----------
const TAKE_ICO = (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="9" y="3" width="14" height="19" rx="2.5" className="hd-ico-card" />
    <path d="M16 15 V29 M10.5 23.5 L16 29 L21.5 23.5" className="hd-ico-arrow" />
  </svg>
);
const SET_ICO = (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="3" y="7" width="12" height="17" rx="2" transform="rotate(-14 9 15)" />
    <rect x="10" y="5" width="12" height="17" rx="2" />
    <rect x="17" y="7" width="12" height="17" rx="2" transform="rotate(14 23 15)" />
  </svg>
);
const BUFF = {
  red: { ico: "⚔", name: "แดง" },
  yellow: { ico: "✦", name: "เหลือง" },
  b21: { ico: "21", name: "21" },
};

// ---------- มือการ์ด ----------
//  cards = มือของเรา (null = ตาบอด) · sel/onSelect = ใบที่จะทิ้ง · myTurn = ตาตัวเอง (ชุดสีกดได้)
//  paint = ยาเปลี่ยนสี { card, onCard(i), onColor(color), onCancel } · compact = วางคู่สมุดไดอารี่ของเจ้าหญิง Echo
export function HandDock({
  cards, speed, bustNext = false, jokerNext = false, cardSets = null, takeCard = true, canTake = true, cardTaken = false,
  setOptions = [], myTurn = false, handRef, sel = null, onSelect, onTake, onSet, paint = null, compact = false, cardsPortal = null,
  autoTake = false, onAutoTake = null,
}) {
  const list = Array.isArray(cards) ? cards : [];
  const n = list.length;
  const blind = cards == null;
  // โหมดเลือกชุดสี: { color, picked: [index…] } · ออกเองเมื่อหมดตา / สีนั้นใช้ไม่ได้แล้ว / มือเปลี่ยน
  const [setPick, setSetPick] = useState(null);
  const sig = sigOf(cards);
  const pickLive = !!setPick && !paint && myTurn && setOptions.includes(setPick.color) && setPick.sig === sig;
  if (setPick && !pickLive) setSetPick(null);
  const freeOf = (color) => list.map((c, i) => ({ c, i })).filter((o) => o.c && o.c.color === color && !o.c.set && !o.c.special);
  const openSet = (color) => {
    const pre = freeOf(color).sort((a, b) => (a.c.value || 0) - (b.c.value || 0)).slice(0, SET_SIZE).map((o) => o.i);
    setSetPick({ color, picked: pre, sig });
  };
  const toggleSetCard = (i) => setSetPick((sp) => {
    if (!sp) return sp;
    if (sp.picked.includes(i)) return { ...sp, picked: sp.picked.filter((x) => x !== i) };
    const next = [...sp.picked, i];
    return { ...sp, picked: next.length > SET_SIZE ? next.slice(next.length - SET_SIZE) : next };
  });
  const sets = cardSets || {};
  const buffs = ["red", "yellow", "b21"].filter((k) => (sets[k] || 0) > 0);

  // ความกว้างพัด
  const W = compact ? 196 : 244;
  const step = n > 1 ? Math.min(52, (W - 64) / (n - 1)) : 0;
  const mode = pickLive ? "set" : paint ? "paint" : "sel";
  const paintCard = paint && Number.isInteger(paint.card) ? paint.card : null;
  const turnLock = turnCardIndex(list); // ลงการ์ดประจำตาแล้ว = เลือกใบอื่นไม่ได้

  // ไพ่ในมือ — สกิน P5 ส่งเข้าแผงตัวเรา (cardsPortal = ช่องพัดบน PersonaPanel · ผู้ใช้ 2026-12-03 "การ์ดมารวมกับการ์ดบนแผง")
  const cardsEl = (
  <div ref={handRef} className="hd-cards" style={{ width: W }} data-n={n}>
    {blind ? <span className="hd-blind" aria-hidden="true">🌑</span>
      : n === 0 ? <span className="hd-ghost" aria-hidden="true" />
        : list.map((c, i) => {
          const off = i - (n - 1) / 2;
          const isSel = mode === "sel" && sel === i;
          let pickState;
          if (mode === "set") pickState = setPick.picked.includes(i) ? "sel" : c.color === setPick.color && !c.set && !c.special ? "on" : "off";
          else if (mode === "paint") pickState = c.special || c.hidden ? "off" : paintCard === i ? "sel" : "on";
          const can = mode === "sel" ? !!onSelect && turnLock == null : pickState !== "off";
          const click = () => {
            if (!can) return;
            if (mode === "set") toggleSetCard(i);
            else if (mode === "paint") paint.onCard(i);
            else onSelect(i);
          };
          return (
            <button key={`${i}-${c.special || c.value}${c.color || ""}`} type="button" className="hd-card"
              data-sel={isSel ? "true" : "false"} data-pick={pickState} data-set={c.set || undefined} data-ghost={c.ghost ? "true" : undefined} data-white={c.white ? "true" : undefined} data-turn={c.turnCard ? "true" : undefined}
              aria-pressed={mode === "sel" ? isSel : pickState === "sel"} aria-label={c.hidden ? "การ์ดคว่ำ" : `${c.value ?? c.special ?? ""} ${COLOR_TH[c.color] || ""}`}
              disabled={!can}
              style={{ left: `calc(50% + ${off * step}px)`, "--r": `${off * 5}deg`, "--y": `${Math.abs(off) * 4}px`, zIndex: isSel || pickState === "sel" ? 20 : i + 1 }}
              onClick={click}>
              <span className="hd-card-in">
                <Card value={c.value} color={c.color} special={c.special} back={!!c.hidden} size="md" />
                {/* หน้าการ์ดสกิน P5 (เหมือนพัดบนแผงตัวเรา — ผู้ใช้ 2026-12-03) · สกินเดิมซ่อน (handDock.css) */}
                <span className="hd-p5face" aria-hidden="true" data-hidden={c.hidden ? "true" : undefined} style={{ "--fill": c.hidden || c.special ? "#10213f" : P5_FILL[c.color] || "#fff", "--ink": c.hidden || c.special ? "#fff" : P5_INK[c.color] || "#10213f" }}>
                  <b>{c.hidden ? "?" : c.special ? ({ king: "K", queen: "Q", joker: "J" }[c.special] || "?") : c.value}</b>
                </span>
                {c.set && <i className="hd-card-gem" aria-hidden="true" />}
              </span>
              {isSel && <i className="hd-card-mark" aria-hidden="true">⚔</i>}
              {pickState === "sel" && mode === "set" && <i className="hd-card-mark ok" aria-hidden="true">✓</i>}
            </button>
          );
        })}
    {mode === "paint" && paintCard != null && list[paintCard] && (
      <div className="dd-swatches hd-swatches" style={{ left: `calc(50% + ${(paintCard - (n - 1) / 2) * step}px)` }}>
        {CARD_COLORS.map((col) => (
          <button key={col} type="button" className={`dd-sw ${col}`} aria-label={COLOR_TH[col]} disabled={list[paintCard].color === col} onClick={() => paint.onColor(col)} />
        ))}
      </div>
    )}
  </div>
  );
  return (
    <div className="hd" data-compact={compact ? "true" : "false"} data-mode={mode}>
      <div className="hd-col hd-col-l">
        <SpeedDial speed={speed} bust={bustNext} joker={jokerNext} />
        <SpeedBar speed={speed} bust={bustNext} joker={jokerNext} />
        {/* ปุ่มสลับ รับ/ไม่รับ เลิกใช้ (ผู้ใช้ 2026-12-03 "นึกว่าจบเทิร์นแล้วจะแจ้งเตือนว่าจะรับการ์ดไหม") — จบตาแล้ว server ถาม (TakeCardAsk) */}
        {cardTaken && <i className="hd-take-done" aria-hidden="true">✓</i>}
      </div>

      <div className="hd-col hd-col-r">
        {cardsPortal ? createPortal(cardsEl, cardsPortal) : cardsEl}

        <div className="hd-strip">
          {mode === "set" ? (
            <>
              <span className="hd-setpick" data-c={setPick.color}>{SET_ICO}<b>{setPick.picked.length}/{SET_SIZE}</b></span>
              <button type="button" className="hd-act ok" aria-label="ยืนยัน" disabled={setPick.picked.length !== SET_SIZE}
                onClick={() => { const sp = setPick; setSetPick(null); onSet && onSet(sp.color, sp.picked); }}>✓</button>
              <button type="button" className="hd-act no" aria-label="ยกเลิก" onClick={() => setSetPick(null)}>✕</button>
            </>
          ) : mode === "paint" ? (
            <>
              <span className="hd-setpick" data-c="paint">🎨</span>
              <button type="button" className="hd-act no" aria-label="ยกเลิก" onClick={paint.onCancel}>✕</button>
            </>
          ) : (
            <>
              {/* รับการ์ดอัตโนมัติ (ผู้ใช้ 2026-12-04) — เปิด = จบตารับการ์ดเลยไม่ถาม */}
              {onAutoTake && (
                <button type="button" className="hd-auto" aria-pressed={autoTake} data-on={autoTake ? "true" : "false"} title="รับการ์ดอัตโนมัติ" onClick={() => onAutoTake(!autoTake)}>
                  <span className="hd-auto-ico" aria-hidden="true">{TAKE_ICO}</span><b>ออโต้</b>
                </button>
              )}
              {onAutoTake && (buffs.length > 0 || setOptions.length > 0) && <span className="hd-strip-div" aria-hidden="true" />}
              {buffs.map((k) => (
                <span key={k} className="hd-buff" data-c={k} title={BUFF[k].name}>
                  <b>{BUFF[k].ico}</b><i>{sets[k]}</i>
                </span>
              ))}
              {setOptions.length > 0 && buffs.length > 0 && <span className="hd-strip-div" aria-hidden="true" />}
              {setOptions.map((color) => (
                <button key={color} type="button" className="hd-set" data-c={color} disabled={!myTurn || !onSet}
                  aria-label={COLOR_TH[color]} title={COLOR_TH[color]} onClick={() => openSet(color)}>
                  {SET_ICO}<b>{SET_SIZE}</b>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- เอฟเฟกต์การ์ด (state.cardFx — seq เปลี่ยน = เล่นสั้นๆ ครั้งเดียว) ----------
//  ของเรา = ฉากกลางล่างเหนือมือ (21 = แรงสุด · แตก = แตกกระจาย + แดงวาบ · สี = ระเบิดสี · K/Q/Joker = การ์ดพลิกเรือง)
//  ของคนอื่น = ป้ายเล็กบนกลางจอ (รูป + สัญลักษณ์)
const FX_MS = { "21": 1500, bust: 1150, king: 1100, queen: 1100, joker: 1300, red: 950, blue: 950, green: 950, yellow: 950 };
const FX_GLYPH = { "21": "21", bust: "แตก", king: "K", queen: "Q", joker: "🃏", red: "⚔", blue: "✧", green: "✚", yellow: "✦" };
export function CardFxLayer({ fx, mine, who, lowQ = false }) {
  const seq = fx && Number.isFinite(fx.seq) ? fx.seq : null;
  const [seen, setSeen] = useState(seq); // ค่าแรกตอน mount = ของเก่า ไม่เล่น
  const [show, setShow] = useState(null);
  if (seq !== seen) {
    setSeen(seq);
    if (seq != null && FX_GLYPH[fx.kind]) setShow({ seq, kind: fx.kind, mine: !!mine, who });
  }
  useLayoutEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => setShow((s) => (s && s.seq === show.seq ? null : s)), (FX_MS[show.kind] || 1000) + 80);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  const k = show.kind;
  const cls = k === "21" ? "x21" : k === "bust" ? "xbust" : k === "king" || k === "queen" || k === "joker" ? "xface" : "xcolor";
  if (!show.mine) {
    return (
      <div key={show.seq} className="hfx-chip" data-k={k} aria-hidden="true" style={{ "--hfx-ms": `${FX_MS[k] || 1000}ms` }}>
        {show.who && show.who.img && <span className="hfx-chip-face"><img src={show.who.img} alt="" /></span>}
        <b>{FX_GLYPH[k]}</b>
      </div>
    );
  }
  return (
    <div key={show.seq} className={`hfx ${cls}`} data-k={k} data-low={lowQ ? "true" : "false"} aria-hidden="true" style={{ "--hfx-ms": `${FX_MS[k] || 1000}ms` }}>
      <span className="hfx-flash" />
      {cls === "x21" && <><span className="hfx-rays" /><span className="hfx-ring" /><span className="hfx-ring r2" /></>}
      {cls === "xbust" && <span className="hfx-shards">{Array.from({ length: 8 }, (_, i) => <i key={i} style={{ "--a": `${i * 45 + 12}deg` }} />)}</span>}
      {cls === "xcolor" && <span className="hfx-burst">{Array.from({ length: 3 }, (_, i) => <i key={i} style={{ "--i": i - 1 }} />)}</span>}
      {cls === "xface" && <span className="hfx-face"><Card value={null} special={k} size="lg" /></span>}
      {cls !== "xface" && <b className="hfx-glyph">{FX_GLYPH[k]}</b>}
    </div>
  );
}

// ---------- หน้าต่างถามรับการ์ดตอนจบตา (server action.askTakeCard · state.cardAsk { id, until } · ผู้ใช้สั่ง 2026-12-03) ----------
//  รอ 8 วิ · หมดเวลา = ไม่รับ (server ตัดสินเอง) · Enter/F = รับ · Esc/N = ไม่รับ
//  speed = ความเร็วตอนนี้ · cards = มือตอนนี้ (ดูก่อนตัดสิน)
export function TakeCardAsk({ until, speed = 0, cards = [], onAnswer, onAuto = null, cardBonus = 0 }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 200);
    return () => clearInterval(t);
  }, [until]);
  const answer = (take) => { if (sent) return; setSent(true); onAnswer && onAnswer(take); };
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.target?.tagName === "INPUT" || e.target?.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (k === "enter" || k === "f") { e.preventDefault(); answer(true); }
      else if (k === "escape" || k === "n") { e.preventDefault(); answer(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const v = Number.isFinite(speed) ? speed : 0;
  const [ms] = useState(() => Math.max(0, until - Date.now()));
  // ออกแบบใหม่ 2026-12-07 (ผู้ใช้): ไม่มีกล่อง — แต้มการ์ดในมือ (หกเหลี่ยม · ผู้ใช้: เอาพัดไพ่ออก บอกแค่แต้ม) | การ์ดคว่ำใบใหญ่ (นับเวลา) | ปุ่มป้ายหัวลูกศร รับ / ไม่รับ + ออโต้หกเหลี่ยม
  return (
    <div className="tk" role="dialog" aria-label="รับการ์ด" data-sent={sent ? "true" : "false"} data-urgent={left <= 3 ? "true" : "false"}>
      <div className="tk-speed" aria-label={`แต้มการ์ด ${v}`}>
        <span className="tk-hex" data-bonus={cardBonus > 0 ? "true" : undefined}><b>{v}</b></span>
        {cardBonus > 0 && <span className="tk-bonus"><CardBonusTag bonus={cardBonus} size="lg" /></span>}
      </div>
      <div className="tk-deck" aria-hidden="true">
        <i className="tk-back b2" /><i className="tk-back b1" />
        <i className="tk-back top"><span className="tk-q">?</span></i>
        <span className="tk-sec"><b>{left}</b></span>
        <svg className="tk-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" style={{ animationDuration: `${ms}ms` }} /></svg>
      </div>
      <div className="tk-btns">
        <button type="button" className="tk-btn yes" disabled={sent} onClick={() => answer(true)}><span><b>รับการ์ด</b><kbd className="hk" aria-hidden="true">F</kbd></span></button>
        <button type="button" className="tk-btn no" disabled={sent} onClick={() => answer(false)}><span><b>ไม่รับ</b><kbd className="hk" aria-hidden="true">N</kbd></span></button>
        {onAuto && <button type="button" className="tk-auto" disabled={sent} title="รับการ์ดอัตโนมัติ" aria-label="รับการ์ดอัตโนมัติ" onClick={() => { if (sent) return; setSent(true); onAuto(); }}><span className="tk-auto-ico">{TAKE_ICO}</span></button>}
      </div>
    </div>
  );
}
