// โทคิซากิ คุรุมิ — หน้าปัดซาฟคิเอล แทนช่องสกิลหกเหลี่ยม (ภาพอ้างอิงจากผู้ใช้ 2026-12-14: นาฬิกาทองเหลือง เฟืองกลาง เลขโรมัน วงพู่กันสีเทา)
//  วงเลขโรมัน I–XII = กระสุนซาฟคิเอล 12 แบบ (กด = เลือกนัด → เข็มชี้) · ติดคูลดาวน์ = เลขจาง + ตัวเลขเทิร์น
//  วงกระสุนรอบเฟือง = นัดปกติ 7 (ทองเหลือง) + นัดพิเศษ 3 (แดง) · ช่องว่าง = รอคืน (เลขเทิร์น) · กดช่องว่าง = เติมด้วยแต้มสกิล
//  ไม่มีข้อความอธิบาย (กฎผู้ใช้) — ชี้ค้างที่เลข = ชื่อ + คำอธิบายสกิล · จอคอม/แท็บเล็ตเท่านั้น
import { useMemo, useState } from "react";
import { clickSound } from "../../audio";
import "./kurumiDial.css";

export const ZAFKIEL = [
  { n: "I", key: "aleph", name: "Aleph", th: "อเลฟ", desc: "แต้มทิพ +3 · ช่องเดิน +1 · 2 เทิร์น (เริ่มเทิร์นถัดไป)" },
  { n: "II", key: "bet", name: "Bet", th: "เบท", desc: "แต้มทิพ −3 · ช่องเดิน −1 · 2 เทิร์น (เริ่มเทิร์นถัดไป)" },
  { n: "III", key: "gimmel", name: "Gimmel", th: "กิมเมล", desc: "ดาเมจต่อเนื่องทุกสถานะลงพร้อมกัน รวมไม่เกิน 6 ครั้ง" },
  { n: "IV", key: "dalet", name: "Dalet", th: "ดาเลธ", desc: "เลือด/เกราะกลับเป็นค่าต้นเทิร์น" },
  { n: "V", key: "hei", name: "Hei", th: "เฮย์", desc: "พลังโจมตี +2 · 3 เทิร์น · หลบได้ 1 ครั้ง · 2 เทิร์น" },
  { n: "VI", key: "vav", name: "Vav", th: "วาว", desc: "สภาพทั้งหมดและตำแหน่งย้อนไป 1 เทิร์น" },
  { n: "VII", key: "zayin", name: "Zayin", th: "ซายิน", desc: "เดินท้ายสุด · ปัดป้องครั้งถัดไปไม่ได้ (ถูกตี = หลุด) · เทิร์นนี้" },
  { n: "VIII", key: "het", name: "Het", th: "เฮท", desc: "ร่างแยกจากอดีต 2 ตัว · เลือด/เกราะครึ่งหนึ่ง · 3 เทิร์น" },
  { n: "IX", key: "tet", name: "Tet", th: "เทท", desc: "เชื่อม 2 เป้า · ความเสียหายลงทั้งคู่ · 1 เทิร์น" },
  { n: "X", key: "yud", name: "Yud", th: "ยุด", desc: "เรียกคนที่ตายกลับมา 1 เทิร์น · เลือด 3 · เกราะ 2 · แต้มสกิล 8" },
  { n: "XI", key: "yudAleph", name: "Yud Aleph", th: "ยุด อเลฟ", desc: "ทั้งโลกเดินหน้า 5 เทิร์น · คูลดาวน์ 10" },
  { n: "XII", key: "yudBet", name: "Yud Bet", th: "ยุด เบท", desc: "ทั้งเกมย้อนไป 5 เทิร์น · คูลดาวน์ 10" },
];

const C = 150; // จุดกลาง viewBox 300×300
const polar = (r, deg) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)];

// เส้นโค้งตามวงกลม r จากมุม a0 ถึง a1 (องศา ตามเข็ม 0 = บน)
function arc(r, a0, a1) {
  const [x0, y0] = polar(r, a0);
  const [x1, y1] = polar(r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
// วงพู่กัน: เส้นโค้งหลายเส้นต่างรัศมี/ความหนา/สี ซ้อนกันเป็นรอยปัดรอบหน้าปัด
const SWIRL = [
  { r: 141, a0: -20, a1: 150, w: 8, c: "md" },
  { r: 142, a0: 165, a1: 320, w: 7, c: "md" },
  { r: 135, a0: 40, a1: 230, w: 4, c: "dk" },
  { r: 135, a0: 250, a1: 380, w: 3, c: "dk" },
  { r: 147, a0: 100, a1: 205, w: 3, c: "lt" },
  { r: 147, a0: 280, a1: 395, w: 2.5, c: "lt" },
  { r: 131, a0: 190, a1: 300, w: 2.5, c: "lt" },
];

// เฟืองฟันเหลี่ยม: teeth ซี่ · rOut ปลายฟัน · rIn โคนฟัน
function gearPath(cx, cy, teeth, rOut, rIn) {
  const pts = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const q = step / 4;
    for (const [ang, r] of [[a - q * 1.1, rIn], [a - q * 0.6, rOut], [a + q * 0.6, rOut], [a + q * 1.1, rIn]]) {
      pts.push(`${(cx + r * Math.cos(ang)).toFixed(2)},${(cy + r * Math.sin(ang)).toFixed(2)}`);
    }
  }
  return `M${pts.join("L")}Z`;
}
function Gear({ cx, cy, teeth, r, hole, spin, spokes = 5 }) {
  const rIn = r - Math.max(3, r * 0.16);
  return (
    <g className="kd-gear" style={{ transformOrigin: `${cx}px ${cy}px`, animationDuration: `${Math.abs(spin)}s`, animationDirection: spin < 0 ? "reverse" : "normal" }}>
      <path d={gearPath(cx, cy, teeth, r, rIn)} className="kd-gear-body" />
      <circle cx={cx} cy={cy} r={rIn * 0.78} className="kd-gear-web" />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i / spokes) * Math.PI * 2;
        return <line key={i} x1={cx} y1={cy} x2={cx + rIn * 0.78 * Math.cos(a)} y2={cy + rIn * 0.78 * Math.sin(a)} className="kd-gear-spoke" />;
      })}
      <circle cx={cx} cy={cy} r={hole} className="kd-gear-hub" />
    </g>
  );
}

// kurumi = state.players[].kurumi { normal: [cd ×7] · special: [cd ×3] (0 = พร้อม) · cds · crit · refilled }
// choices = ch.secondary.choices จาก server (key · cd · locked · desc · area · dead[]) · isOk = choiceOk ของ Game.jsx
// sel = key ที่กำลังเลือกเป้าอยู่ (pickReq) · onPick(choice, deadId?) · onRefill(kind "n"|"s", ช่อง)
// disabled = ล็อกเลข I–XII (สกิล) · canRefill = เติมกระสุนได้ — คนละเงื่อนไข (บัค 2026-12-17: นัดพิเศษหมด → สกิลล็อก → ปุ่มเติมล็อกตาม)
//  ไม่ส่ง onPick (หน้าเดโม ?demo=kurumi) = เลือกเลขในตัวเอง
export default function KurumiDial({ kurumi, choices = null, isOk = null, points = 0, disabled = false, canRefill = !disabled, sel: selProp, onPick, onRefill }) {
  const k = kurumi || {};
  const [hover, setHover] = useState(k.hover ?? null); // k.hover = เดโม ?tip=N (ภาพหน้าจอ)
  const [selLocal, setSelLocal] = useState(k.sel || null);
  const [yudOpen, setYudOpen] = useState(false); // X Yud: คนที่ตกรอบมากกว่า 1 คน = เลือกคน
  const sel = onPick ? selProp || null : selLocal;
  const normal = k.normal || Array(7).fill(0);
  const special = k.special || Array(3).fill(0);
  const specialReady = special.filter((x) => !x).length;
  const cds = k.cds || {};
  const selIdx = ZAFKIEL.findIndex((z) => z.key === sel);
  const handDeg = selIdx >= 0 ? selIdx * 30 + 30 : (hover != null ? hover * 30 + 30 : 300);
  // ตัวเลือกจาก server (ไม่มี = เดโม: คูลดาวน์จาก kurumi.cds)
  const choiceOf = (z) => (Array.isArray(choices) && choices.find((c) => c.key === z.key)) || { ...z, cd: cds[z.key] || 0, locked: !specialReady };
  const tipZ = hover != null ? ZAFKIEL[hover] : null;
  const tip = tipZ ? { ...tipZ, ...choiceOf(tipZ) } : null;

  // วงกระสุน 10 ช่องรอบเฟือง: นัดปกติ 7 ช่องครึ่งบน-ขวา · นัดพิเศษ 3 ช่องล่างซ้าย
  const sockets = useMemo(() => {
    const list = [];
    normal.forEach((cd, i) => list.push({ kind: "n", i, cd, deg: -96 + i * 26 }));
    special.forEach((cd, i) => list.push({ kind: "s", i, cd, deg: 112 + i * 34 }));
    return list;
  }, [normal, special]);

  const refillCost = (kind) => (kind === "s" ? 3 : 1);
  const refillOk = (s) => canRefill && s.cd > 0 && points >= refillCost(s.kind) && !(s.kind === "s" && k.refilled);
  const anyRefill = sockets.some(refillOk);
  const offOf = (c) => disabled || !!c.locked || (c.cd || 0) > 0 || (isOk ? !isOk(c) : false);
  const pick = (z, i) => {
    const c = choiceOf(z);
    if (offOf(c)) return;
    clickSound();
    setHover(i);
    if (!onPick) { setSelLocal(sel === z.key ? null : z.key); return; }
    if (z.key === "yud") {
      const dead = c.dead || [];
      if (dead.length === 1) onPick(c, dead[0].id);
      else if (dead.length > 1) setYudOpen((v) => !v);
      return;
    }
    setYudOpen(false);
    onPick(c);
  };

  return (
    <div className="kd" data-off={disabled && !anyRefill ? "true" : "false"}>
      <svg className="kd-svg" viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <radialGradient id="kd-brass" cx="42%" cy="36%" r="70%">
            <stop offset="0" stopColor="#d9cc93" />
            <stop offset=".45" stopColor="#a89a5c" />
            <stop offset=".8" stopColor="#6f6a3c" />
            <stop offset="1" stopColor="#3f3d22" />
          </radialGradient>
          <radialGradient id="kd-face" cx="45%" cy="40%" r="65%">
            <stop offset="0" stopColor="#f2e8c8" />
            <stop offset=".7" stopColor="#ddcd9c" />
            <stop offset="1" stopColor="#b9a56b" />
          </radialGradient>
          <radialGradient id="kd-well" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#5c5233" />
            <stop offset="1" stopColor="#272314" />
          </radialGradient>
          <linearGradient id="kd-gearfill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e6d79c" />
            <stop offset=".5" stopColor="#b29d5a" />
            <stop offset="1" stopColor="#6e5f30" />
          </linearGradient>
        </defs>

        {/* วงพู่กันสีเทา (ภาพอ้างอิง) — เส้นโค้งเรียบซ้อนกัน ไม่บิดเบี้ยว (ผู้ใช้ 2026-12-14) */}
        <g className="kd-swirl">
          {SWIRL.map((s, i) => (
            <path key={i} d={arc(s.r, s.a0, s.a1)} strokeWidth={s.w} className={s.c} />
          ))}
        </g>

        {/* ขอบทองเหลือง */}
        <circle cx={C} cy={C} r="126" fill="url(#kd-brass)" />
        <circle cx={C} cy={C} r="126" className="kd-rim" />
        <circle cx={C} cy={C} r="112" className="kd-rim-in" />

        {/* หน้าปัดเลข */}
        <circle cx={C} cy={C} r="110" fill="url(#kd-face)" />
        {Array.from({ length: 60 }, (_, i) => {
          const big = i % 5 === 0;
          const [x1, y1] = polar(108, i * 6);
          const [x2, y2] = polar(big ? 99 : 103, i * 6);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={big ? "kd-tick big" : "kd-tick"} />;
        })}
        <circle cx={C} cy={C} r="76" className="kd-ring-line" />

        {/* หลุมเฟือง */}
        <circle cx={C} cy={C} r="74" fill="url(#kd-well)" />
        <Gear cx={C - 22} cy={C - 18} teeth={14} r={30} hole={5} spin={26} />
        <Gear cx={C + 28} cy={C - 10} teeth={10} r={21} hole={4} spin={-18} />
        <Gear cx={C + 6} cy={C + 32} teeth={12} r={25} hole={5} spin={-22} />
        <Gear cx={C - 36} cy={C + 24} teeth={8} r={14} hole={3} spin={12} />
        <Gear cx={C + 38} cy={C + 30} teeth={8} r={12} hole={3} spin={10} />

        {/* วงกระสุน */}
        {sockets.map((s) => {
          const [x, y] = polar(59, s.deg);
          return (
            <g key={`${s.kind}${s.i}`} className="kd-sock" data-kind={s.kind} data-ready={s.cd ? "false" : "true"} transform={`translate(${x} ${y})`}>
              <g transform={`rotate(${s.deg})`}>
                <rect x="-6" y="-12" width="12" height="24" rx="6" className="kd-shell" />
                {!s.cd && <rect x="-6" y="-12" width="12" height="9" rx="6" className="kd-tip" />}
              </g>
              {/* กระสุนรอคืน = ปลอกกลวง + เลขเทิร์นในปลอก (ไม่ใช่ป้ายกลม — แยกจากคูลดาวน์สกิล) */}
              {s.cd > 0 && <text className="kd-sock-cd" y="0.5" textAnchor="middle" dominantBaseline="middle">{s.cd}</text>}
            </g>
          );
        })}

        {/* เข็ม */}
        <g className="kd-hand" style={{ transform: `rotate(${handDeg}deg)`, transformOrigin: `${C}px ${C}px` }}>
          <path d={`M${C} ${C + 14} L${C - 4} ${C} L${C - 1.6} ${C - 78} L${C} ${C - 92} L${C + 1.6} ${C - 78} L${C + 4} ${C} Z`} className="kd-hand-body" />
          <circle cx={C} cy={C - 70} r="5" className="kd-hand-eye" />
        </g>
        <circle cx={C} cy={C} r="9" className="kd-pin" />
        <circle cx={C} cy={C} r="3.4" className="kd-pin-in" />
      </svg>

      {/* เลขโรมัน = ปุ่มกระสุนซาฟคิเอล */}
      {ZAFKIEL.map((z, i) => {
        const deg = i * 30 + 30;
        const [x, y] = polar(88, deg);
        const c = choiceOf(z);
        const cd = c.cd || 0;
        const off = offOf(c);
        return (
          <button
            key={z.key} type="button" className="kd-num" data-len={z.n.length}
            data-sel={sel === z.key ? "true" : "false"} data-cd={cd ? "true" : "false"} data-off={off ? "true" : "false"}
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 300) * 100}%` }}
            aria-label={`${z.n} ${z.name}`}
            onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            onClick={() => pick(z, i)}
          >
            {/* ติดคูลดาวน์ = เลขเทิร์นสีแดงแทนที่เลขโรมันในตำแหน่งเดิม (ผู้ใช้ 2026-12-14) · ชื่อดูได้ตอนชี้ค้าง */}
            {cd > 0 ? <span className="kd-num-cd">{cd}</span> : <span className="kd-num-t">{z.n}</span>}
          </button>
        );
      })}

      {/* ช่องกระสุนที่รอคืน: เลขเทิร์น · กด = เติมด้วยแต้มสกิล */}
      {sockets.filter((s) => s.cd).map((s) => {
        const [x, y] = polar(59, s.deg);
        const cost = refillCost(s.kind), can = refillOk(s);
        return (
          <button
            key={`r${s.kind}${s.i}`} type="button" className="kd-refill" data-kind={s.kind} data-ok={can ? "true" : "false"}
            style={{ left: `${(x / 300) * 100}%`, top: `${(y / 300) * 100}%` }}
            aria-label={`เติม ${cost} แต้ม`} disabled={!can}
            onClick={() => { clickSound(); onRefill && onRefill(s.kind, s.i); }}
          />
        );
      })}

      {/* ตัวนับกระสุน */}
      <div className="kd-count">
        <span className="kd-c n"><i />{normal.filter((x) => !x).length}<small>/{normal.length}</small></span>
        <span className="kd-c s"><i />{specialReady}<small>/{special.length}</small></span>
        {k.crit > 0 && <span className="kd-c crit">คริ +{k.crit}%</span>}
      </div>

      {yudOpen && (() => {
        const c = choiceOf(ZAFKIEL[9]);
        return (
          <div className="kd-yud" role="menu">
            {(c.dead || []).map((d) => (
              <button key={d.id} type="button" role="menuitem" className="kd-yud-row" onClick={() => { clickSound(); setYudOpen(false); onPick && onPick(c, d.id); }}>{d.name}</button>
            ))}
          </div>
        );
      })()}

      {tip && !yudOpen && (
        <div className="kd-tipbox" role="tooltip">
          <div className="kd-tip-h"><b>{tip.n}</b><span>{tip.name}</span><em>{tip.th}</em>{tip.cd ? <strong>{tip.cd} เทิร์น</strong> : null}</div>
          <div className="kd-tip-d">{tip.desc}</div>
        </div>
      )}
    </div>
  );
}
