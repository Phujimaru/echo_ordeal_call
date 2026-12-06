// หน้าดูแผงตัวเรา (เฉพาะ dev ไม่ต่อ socket): ?hud=1
//  พารามิเตอร์: st=0..14 (จำนวนสถานะ) · res=0 (ไม่มีทรัพยากรตัวละคร) · res=num (ทรัพยากรตัวเลขล้วน 3 อย่าง) · target=1 (กำลังเลือกเป้า → แผงเลื่อนลง)
//  drawer=1 (เปิดลิ้นชักสถานะ) · open=1 (กางรายละเอียดสถานะแถวแรก) · bust=1 · cards=0..6 · team=A · night=1 · arena=1..3 · n=0..6 · lowq=1
import { useEffect, useMemo, useState } from "react";
import ArenaScene from "../../journey/arena/ArenaScene";
import { arenaLayout, ARENA_CARD_SCALE } from "../../journey/arena/arenaData";
import { journeyArea } from "../../journey/areas";
import { SelfHud, HudPanel, HudStatusDrawer, HudRight, HudTopBar } from "./SelfHud";
import { HandDock, useHandSelection } from "./HandDock";
import { SkillSlot } from "./SkillSlot";
import { StatRow, VitalExtras } from "./StatRow";
import { measureHud } from "./hudMeasure";
import NautilusGuide from "../../nautilus/NautilusGuide";
import NtWhaleBar from "../../nautilus/NtWhaleBar";
import ShopScreen from "./shops/ShopScreen";
import BagScreen from "./BagScreen";

const COLS = ["#3d8bd9", "#9b4f96", "#e0812f", "#2fa39a", "#d2455b", "#6b7fd6", "#c49a2c"];
const MOCK_STATUS = [
  { key: "atkUp", v: 3, amt: 1, icon: "⚔️", label: "พลังโจมตี", cls: "bg-echo-ice text-gray-900", desc: "โจมตีแรงขึ้นตามจำนวนซ้อนทับ จนกว่าจะหมดเวลา" },
  { key: "dodge", v: 2, amt: 0, icon: "💨", label: "หลบหลีก", cls: "bg-echo-cyan text-gray-900", desc: "มีโอกาสหลบการโจมตีที่เข้ามา" },
  { key: "poison", v: 2, amt: 0, icon: "☠️", label: "พิษ", cls: "bg-echo-hp", desc: "เสียพลังชีวิต 1 ทุกต้นเทิร์น" },
  { key: "aroundCaliburn", v: 2, amt: 0, icon: "✨", label: "Around Caliburn", cls: "bg-echo-magenta", desc: "พลังโจมตี +1" },
  { key: "nightTax", v: 999, amt: 0, icon: "🌙", label: "ภาษีกลางคืน", cls: "bg-white/20", desc: "การ์ดหนึ่งระดับแพงขึ้น 1" },
  { key: "stun", v: 1, amt: 0, icon: "💫", label: "ติดสตัน", cls: "bg-echo-hp", desc: "ใช้สกิลไม่ได้" },
  { key: "mark", v: 3, amt: 0, icon: "🎯", label: "ถูกมาร์ก", cls: "bg-echo-magenta", desc: "โดนคริติคอลง่ายขึ้น" },
  { key: "burn", v: 2, amt: 2, icon: "🔥", label: "ไฟไหม้", cls: "bg-echo-hp", desc: "เสียพลังชีวิตตามจำนวนชั้น" },
  { key: "haste", v: 1, amt: 0, icon: "⚡", label: "เร่งความเร็ว", cls: "bg-echo-cyan text-gray-900", desc: "จั่วการ์ดเพิ่มได้ 1 ใบ" },
  { key: "sealSec", v: 2, amt: 0, icon: "🔒", label: "ผนึกสกิลรอง", cls: "bg-white/20", desc: "ใช้สกิลรองไม่ได้" },
  { key: "armorUp", v: 4, amt: 0, icon: "🛡️", label: "เกราะแกร่ง", cls: "bg-echo-armor", desc: "รับความเสียหายลดลง 1" },
  { key: "bleed", v: 3, amt: 0, icon: "🩸", label: "เลือดไหลจนกว่าจะได้รับการรักษาจากเพื่อนร่วมทีม", cls: "bg-echo-hp", desc: "เสียพลังชีวิต 1 ทุกครั้งที่จั่วการ์ด" },
  { key: "regen", v: 2, amt: 0, icon: "💚", label: "ฟื้นฟู", cls: "bg-echo-armor", desc: "ฟื้นพลังชีวิต 1 ทุกต้นเทิร์น" },
  { key: "tonkatsu", v: 3, amt: 0, icon: "🍜", label: "ทงคัสสึ", cls: "bg-echo-cyan text-gray-900", desc: "ชามทงคัสสึสะสม (สูงสุด 4)" },
];
const MOCK_RES = [
  { key: "kimScabbard", v: 1, icon: "🗡️", label: "Resentful Scabbard 42/100", cls: "bg-echo-ice text-gray-900", desc: "30+ ทำดาเมจฟื้นพลังชีวิต +1 · 55+ เลือดไหล/เหน็บชาที่มอบ +1 เทิร์น" },
  { key: "kimPoise", v: 1, icon: "🍃", label: "Poise 2/4", cls: "bg-echo-cyan text-gray-900", desc: "1 หน่วย = โอกาสคริติคอล 1.2%" },
];
// ทรัพยากรตัวเลขล้วน (res=num — แบบดิเอโก้: เล่ห์เหลี่ยม / กระสุน / ม้า) รวมในแถบเดียว
const MOCK_RES_NUM = [
  { key: "diegoCunning", v: 1, icon: "🧠", label: "7/10", cls: "bg-yellow-500 text-gray-900", desc: "" },
  { key: "diegoAmmo", v: 1, icon: "🔫", label: "3/4", cls: "bg-stone-700 text-white", desc: "" },
  { key: "diegoHorse", v: 1, icon: "🐎", label: "2/3", cls: "bg-amber-700 text-white", desc: "" },
];
const SKILLS = {
  basic: { name: "เสบียงฉุกเฉิน", cost: 0, desc: "ฟื้นพลังชีวิตและแต้มสกิล", img: "/characters/muimi/muimi_skill1.webp" },
  secondary: { name: "ดาบสนิม", cost: 4, desc: "ได้สถานะดาบเก่าๆ", img: "/characters/muimi/muimi_skill2.png" },
  ultimate: { name: "ดาบสะบั้นหอคอยสวรรค์", cost: 8, desc: "ได้สถานะดาบสะบั้น", img: "/characters/muimi/muimi_skill3.webp" },
};
const HAND = [{ value: 2, color: "red", set: "red" }, { value: 3, color: "blue" }, { value: 3, color: "red", set: "red" }, { value: 1, color: "blue" }, { value: 4, color: "red", set: "red" }, { value: 4, color: "blue" }];
const HAND21 = [{ value: 10, color: "green" }, { value: 4, color: "yellow" }, { value: 7, color: "blue" }];
function PreviewHand({ cards, busted }) {
  const hand = busted ? [] : cards;
  const [sel, setSel] = useHandSelection(hand);
  const [take, setTake] = useState(true);
  const sum = hand.reduce((n, c) => n + (c.value || 0), 0);
  const opts = ["red", "blue", "green", "yellow"].filter((col) => hand.filter((c) => c.color === col && !c.set).length >= 3);
  return (
    <HandDock cards={hand} speed={sum} bustNext={busted} cardSets={{ red: hand.some((c) => c.set === "red") ? 2 : 0, yellow: 0, b21: sum === 21 ? 2 : 0 }}
      takeCard={take} canTake={sum < 21} setOptions={opts} myTurn sel={sel} onSelect={setSel} onTake={setTake} onSet={() => {}} />
  );
}

function MockTimer() {
  const circ = 2 * Math.PI * 20;
  return (
    <div className="bd-timer" data-low="false">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="bd-timer-ring" cx="24" cy="24" r="20" />
        <circle className="bd-timer-arc" cx="24" cy="24" r="20" strokeDasharray={circ} strokeDashoffset={circ * 0.35} />
      </svg>
      <span className="relative leading-none" style={{ fontFamily: "var(--font-av-display)", fontWeight: 700, fontSize: "1.2rem", color: "#fff" }}>12</span>
    </div>
  );
}

export default function HudPreview() {
  const q = new URLSearchParams(location.search);
  const num = (k, d) => (q.has(k) ? Number(q.get(k)) : d);
  const area = Math.min(3, Math.max(1, num("arena", 1)));
  const nOthers = Math.min(6, Math.max(0, num("n", 6)));
  const night = q.get("night") === "1";
  const lowQ = q.get("lowq") === "1";
  const stN = Math.min(MOCK_STATUS.length, Math.max(0, num("st", 8)));
  const withRes = q.get("res") !== "0";
  const busted = q.get("bust") === "1";
  const nCards = Math.min(6, Math.max(0, num("cards", 6)));
  const [target, setTarget] = useState(q.get("target") === "1");
  const [ntGuide, setNtGuide] = useState(q.get("ntguide") != null ? Number(q.get("ntguide")) || 11 : 0); // ?ntguide=7..11 แผงลูกเล่น Nautilus
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  // ?measure=1 = วัดกล่องหลังสนามลงจอเสร็จ
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("measure")) return undefined;
    const t = setTimeout(measureHud, 7000);
    return () => clearTimeout(t);
  }, []);
  const lay = useMemo(() => arenaLayout(vp.w, vp.h, area, nOthers), [vp.w, vp.h, area, nOthers]);
  const seats = useMemo(() => [{ phi: 90, col: COLS[0], me: true }, ...lay.others.map((o, i) => ({ phi: o.phi, stem: o.stem, col: COLS[(i + 1) % 7] }))], [lay]);

  // สูตรย่อกระดานเดียวกับ GameBoard (จอคอม)
  const scale = Math.min(vp.w / Math.max(900, vp.w), Math.min(1, vp.h / 920));
  const DESIGN_W = vp.w / scale;
  const designH = vp.h / scale;
  const hudK = Math.min(1.6, Math.max(0.6, Math.min(vp.h / 810, vp.w / 1376))) / scale;

  const statuses = [...(withRes ? (q.get("res") === "num" ? MOCK_RES_NUM : MOCK_RES) : []), ...MOCK_STATUS.slice(0, stN)];
  const raw = Object.fromEntries(MOCK_STATUS.filter((s) => s.key !== "tonkatsu").map((s) => [s.key, s.v]));
  const cards = Array.from({ length: nCards }, (_, i) => HAND[i % HAND.length]);
  const a = journeyArea(area);

  return (
    <>
      <div style={{ position: "fixed", inset: 0, overflow: "hidden", background: "#000" }}>
        <ArenaScene area={area} night={night} lowQ W={vp.w} H={vp.h} seats={seats} />
        {lay.others.map((o, i) => (
          <div
            key={i}
            className="p-target-wrap"
            style={{
              position: "absolute", left: o.x, top: o.bottom, width: 236, height: 150,
              transform: `translate(-50%, -100%) scale(${o.s * ARENA_CARD_SCALE})`, transformOrigin: "bottom center",
              background: "rgba(18,38,74,0.88)", border: `2px solid ${target ? "#bee3f8" : COLS[(i + 1) % 7]}`, color: "#eaf3fc",
              font: "500 15px Kanit, sans-serif", display: "grid", placeItems: "center",
              boxShadow: target ? "0 0 22px rgba(190,227,248,0.8)" : "none",
            }}
          >
            ผู้เล่น {i + 2}
          </div>
        ))}
        <div style={{ position: "absolute", left: lay.center.x, top: lay.center.y, width: 90, height: 124, transform: "translate(-50%, -92%)", background: "#12264a", border: "2px solid #f0c868" }} />
        <div className="relative overflow-hidden" style={{ width: DESIGN_W, height: designH, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <HudTopBar
            zoom={hudK}
            night={night}
            round={3}
            timer={<MockTimer />}
            journey={{ ...a, name: a.name, turnsLeft: 3 }}
            onJourney={() => {}}
            onGuide={() => setNtGuide(ntGuide || 11)}
          />
          {q.get("ntshop") != null && <ShopScreen me={{ gold: 12, inventory: [] }} onClose={() => {}} shop={{ id: "nautilus", kind: "nautilus", turnsLeft: 0, items: [
            ["o2Tank", "ship", 3], ["whaleBait", "ship", 4], ["fortune", "apoth", 3], ["cardColor", "apoth", 2], ["armor", "apoth", 3], ["cleanse", "apoth", 2],
            ["windBoots", "forge", 4], ["battery", "forge", 5], ["elemBomb", "forge", 4], ["lifeCrystal", "cara", 8], ["armorCrystal", "cara", 8],
          ].map(([type, tab, price], i) => ({ id: `n${i}`, type, tab, price, value: type === "armor" ? 2 : undefined, stock: 2, stockMax: 2 })) }} />}
          {/* ?hud=1&bagprev=1 = กระเป๋าแบบใหม่ (เครื่องราง | ช่องของ | รายละเอียด) · bagprev=2 = เครื่องรางว่าง */}
          {q.get("bagprev") != null && <BagScreen myTurn players={[]} bagSlots={5} onClose={() => {}} me={{ id: "me", gold: 23, whistle: { cd: 0, chance: 20 }, maxSkill: 8, skillPoints: 3,
            charms: q.get("bagprev") === "2" ? [] : [{ uid: "c1", type: "charmSoul" }, { uid: "c2", type: "charmSwift" }],
            inventory: [{ uid: "i1", type: "haste" }, { uid: "i2", type: "armor", value: 2 }, { uid: "i3", type: "phoenix" }, { uid: "i4", type: "battery", charge: 3 }, { uid: "i5", type: "telegraph" }] }}
            shops={[{ id: "apoth", kind: "apoth", name: "ร้านยาเจริญชัย" }, { id: "forge", kind: "forge", name: "โรงช่างลุงเริง" }]} onShop={() => {}} />}
          {/* ?hud=1&forgeshop=1 = โรงช่างที่มีเครื่องราง (server/charms.js) · สวมครบ 2 ช่องแล้ว → ซื้อ = เลือกอันที่แทน */}
          {q.get("forgeshop") != null && <ShopScreen me={{ gold: 30, inventory: [], charms: [{ uid: "c1", type: "charmTravel" }, { uid: "c2", type: "charmLuck" }] }} onClose={() => {}} shop={{ id: "forge", kind: "forge", turnsLeft: 4, items: [
            ["charmHunter", 8], ["charmFeather", 6], ["charmTravel", 8], ["battery", 15], ["elemBomb", 5],
          ].map(([type, price], i) => ({ id: `f${i}`, type, price, stock: 1, stockMax: 1 })) }} />}
          {q.get("whale") != null && <NtWhaleBar whale={{ on: true, hp: Number(q.get("whale")) || 42, hpMax: 60 }} zoom={hudK} />}
          {ntGuide > 0 && <NautilusGuide state={{ fodlan: { stage: ntGuide, name: ["", "", "", "", "", "", "", "แนวปะการังแสงรำไร", "สุสานเรือรบ", "หุบปล่องเพลิง", "นครบาดาลที่สาบสูญ", "ห้วงเหวไร้แสง"][ntGuide] } }} onClose={() => setNtGuide(0)} />}
          {target && (
            <div className="absolute top-[22%] left-1/2 -translate-x-1/2 z-40 text-center text-hard whitespace-nowrap">
              <span className="text-xl font-black text-echo-hp animate-pulse bg-black/60 rounded-full px-5 py-1.5">🔪 คลิกเลือกเป้าหมาย นายมีฝีมือแค่ไหนหรอ?</span>
              <button onClick={() => setTarget(false)} className="ml-2 text-sm font-bold bg-black/60 rounded-full px-3 py-1 border border-white/30">ยกเลิก</button>
            </div>
          )}
          <SelfHud
            hidden={target}
            lowQ={lowQ}
            zoom={hudK}
            panel={
              <HudPanel
                portrait={<img src="/characters/muimi/muimi.webp" alt="" style={{ objectFit: "cover" }} />}
                name="มุยมิ"
                onName={() => {}}
                teamId={q.get("team") || null}
                teamColor="#22d3ee"
                vitals={
                  <div className="hud-vitals">
                    <StatRow big kind="hp" value={4} max={7} extra={1} extraLabel="เลือดชั่วคราว" />
                    {q.get("ntguide") != null && <StatRow big kind="o2" value={6} max={10} />}
                    <StatRow big kind="ar" value={2} max={3} />
                    <VitalExtras p={{ shield: 2 }} className="pc-extra-inline" />
                  </div>
                }
                chips={withRes ? <span className="text-xs font-bold rounded-full px-2 py-0.5 whitespace-nowrap bg-black/55">⚙️ เกียร์ 3/6 (+1)</span> : null}
                statuses={statuses}
                rawStatuses={raw}
                sp={5}
                spMax={num("spmax", 8)}
              />
            }
            drawer={
              <HudStatusDrawer
                statuses={statuses}
                rawStatuses={raw}
                gold={num("gold", 12)}
                goldMax={num("goldmax", 30)}
                lowQ={lowQ}
                defaultOpen={q.get("drawer") === "1"}
                defaultOpenKey={q.get("open") === "1" ? MOCK_STATUS[0].key : null}
                onOpenAll={() => {}}
              />
            }
            center={
              // ระบบการ์ดใหม่: มือการ์ดถาวร (HandDock) — ?cards=0..6 · bust=1 (ไพ่แตก รอสตัน) · max=1 (ความเร็ว 21)
              <PreviewHand cards={q.get("max") === "1" ? HAND21 : cards} busted={busted} />
            }
            right={
              <HudRight
                extras={q.get("extras") === "1" ? <span className="text-[11px] font-bold rounded-lg px-2 py-1 border border-white/25 bg-black/30">🃏 คุณคือนักบิน</span> : null}
                bagCount={2}
                onBag={() => {}}
                gold={12}
                onShop={() => {}}
                skills={
                  <>
                    <SkillSlot variant="hud" label="พื้นฐาน" tier="basic" skill={SKILLS.basic} points={5} onUse={() => setTarget(true)} />
                    <SkillSlot variant="hud" label="รอง" tier="secondary" skill={SKILLS.secondary} points={5} onUse={() => {}} cooldown={2} disabled />
                    <SkillSlot variant="hud" label="ท่าไม้ตาย" tier="ultimate" skill={SKILLS.ultimate} points={5} onUse={() => {}} />
                  </>
                }
              />
            }
          />
        </div>
      </div>
    </>
  );
}
