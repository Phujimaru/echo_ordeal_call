// หน้าดูหน้าจอเกมจริง (Game.jsx) ด้วย state จำลองของระบบกระดาน — เฉพาะ dev: ?hud=1&game=1
//  state สร้างใน mockBoardState.js ให้รูปเดียวกับ server/view.js buildStateFor (ผู้เล่น 5 คน · เรา = มุยมิ)
//  แถบ dev ลอยซ้ายกลางจอ (ไม่บังแถบบน/แถบลำดับเดิน/HUD ล่าง) ใช้สลับฉาก — ทุกค่าเขียนกลับลง URL ให้รีโหลดแล้วได้ฉากเดิม
//
//  พารามิเตอร์ URL:
//   scn = order | my | moved | other | attack | collide | region
//         (region = ตาเรา ที่ภูมิภาค area (ค่าเริ่ม VI) กลางคืน)
//   area = 1..7 · night=1 · lowq=1 · team=1 (โหมด duo) · shop=1 (ร้านอยู่ติดเรา) · bar=0 (ซ่อนแถบ dev)
//   drawer=1 = กดเปิดลิ้นชักสถานะให้หลังโหลด · measure=1 = วัดกล่อง HUD · cardfx=21/bust/red/…/joker (&fxwho=p1) = เอฟเฟกต์การ์ด
//
//  socket.emit ถูกแทนชั่วคราว (คืนของเดิมตอน unmount): setTakeCard / useCardSet / useDrawItem / move / undoMove / endAction / attack /
//   useSkill / buyShopItem / dropItem / useInventoryItem จำลองผลในหน้า · ตัวอื่นแค่ log ลง console ไม่ส่งไป server
import { useEffect, useRef, useState } from "react";
import Game from "../Game";
import { socket } from "../../socket";
import { playSfx } from "../../audio";
import { measureHud } from "./hudMeasure";
import { SCENARIOS, buildMockState, simulateEmit, nextTurn } from "./mockBoardState";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

function readOpts() {
  const q = new URLSearchParams(location.search);
  const raw = q.get("scn") || "my";
  const region = raw === "region";
  const area = Math.min(7, Math.max(1, Number(q.get("area")) || (region ? 6 : 1)));
  return {
    scn: region ? "my" : raw,
    area,
    night: region || q.get("night") === "1",
    lowQ: q.get("lowq") === "1",
    team: q.get("team") === "1",
    shopNear: q.get("shop") === "1",
    shopKind: q.get("shopKind") || "", // ร้านที่ตั้งติดเรา: apoth (ค่าเริ่ม) / forge / cara — อ่านจาก URL อย่างเดียว
    // ระบบคู่ (เคท & เอมิลิโกะ): duo=1 · corpse=1 (เคทล้ม) · masked=1 (มืดบอด) — อ่านจาก URL อย่างเดียว
    duo: q.get("duo") === "1",
    corpse: q.get("corpse") === "1",
    masked: q.get("masked") === "1",
  };
}
// เขียนค่ากลับลง URL (คง hud=1&game=1 และพารามิเตอร์อื่นที่ไม่ใช่ของแถบนี้ไว้)
function writeOpts(o) {
  const q = new URLSearchParams(location.search);
  const set = (k, v) => (v ? q.set(k, v) : q.delete(k));
  set("scn", o.scn);
  set("area", o.area > 1 ? String(o.area) : "");
  set("night", o.night ? "1" : "");
  set("lowq", o.lowQ ? "1" : "");
  set("team", o.team ? "1" : "");
  set("shop", o.shopNear ? "1" : "");
  set("duo", o.duo ? "1" : "");
  history.replaceState(null, "", `${location.pathname}?${q.toString()}`);
}

// ?naru=1 = ใส่แฟ้มหลักฐานของนารุโฮโดะให้ตัวเรา (NaruhodoHud) · &hold=1 = ตาแทรก รอเดี๋ยว!!! (ใช้กับ scn=other) — ทดสอบตำแหน่ง HUD
const NARU_Q = new URLSearchParams(location.search);
const NARU_DL = Date.now() + 15000;
const NARU_EV = [
  { id: "e1", round: 1, actorId: "", actorName: "", kind: "basic", type: "weapon", icon: 46, name: "มีดเปื้อนเลือด", desc: "ตีปกติ ตอนเทิร์น 1", used: false },
  { id: "e2", round: 2, actorId: "", actorName: "", kind: "move", type: "foot", icon: 83, name: "แม่พิมพ์รอยเท้า", desc: "เดินข้ามสนามตอนเทิร์น 2", used: false, pinned: true },
];
// &toast=1 = หลักฐานใหม่ 2 ชิ้นเข้าแฟ้มหลังโหลด 3 วิ (ทดสอบป้ายหลักฐานใหม่)
const NARU_NEW = [
  { id: "e3", round: 2, actorId: "", actorName: "", kind: "secondary", type: "receipt", icon: 12, name: "ใบเสร็จ", desc: "ใช้สกิล ตอนเทิร์น 2", used: false },
  { id: "e4", round: 2, actorId: "", actorName: "", kind: "ultimate", type: "witness", icon: 25, name: "กล้องถ่ายรูป", desc: "ท่าไม้ตาย ตอนเทิร์น 2", used: false },
];
function naruPatch(state) {
  if (NARU_Q.get("naru") !== "1" || !state || !state.players) return state;
  const meId = state.youId, foe = state.players.find((p) => p.id !== meId && p.alive) || null;
  // แลกข้อมูล: หลักฐาน × รางวัล (รูปเดียวกับ server tradeChoices) · hp ล็อก (เลือดเต็มสมมติ)
  const evs = [...NARU_EV, ...(state._naruNew ? NARU_NEW : [])];
  const RW = { sp: ["แต้มสกิล +2", "แต้มสกิล +2"], hp: ["พลังชีวิต +1", "ฟื้นพลังชีวิต 1"], hold: ["รอเดี๋ยว!!! −1", "คูลดาวน์ รอเดี๋ยว!!! −1 เทิร์น"] };
  const choices = evs.flatMap((e) => Object.keys(RW).map((k) => ({ key: `${e.id}|${k}`, name: `${e.name} → ${RW[k][0]}`, img: "/characters/naruhodo_ryuichi/skill1.webp", cost: 0, area: { kind: "self" },
    evId: e.id, evIcon: e.icon, evName: e.name, reward: k, rewardName: RW[k][0], locked: k === "hp", desc: `ทิ้ง ${e.name} (${e.desc}) แลก ${RW[k][1]}` })));
  const players = state.players.map((p) => (p.id === meId ? { ...p, character: { ...(p.character || {}), basic: { ...((p.character || {}).basic || {}), name: "แลกข้อมูล", cost: 0, img: "/characters/naruhodo_ryuichi/skill1.webp", desc: "แลกข้อมูล", area: { kind: "self" }, choices } }, naruhodo: { evidence: [...NARU_EV, ...(state._naruNew ? NARU_NEW : [])].map((e) => ({ ...e, actorId: foe ? foe.id : "" })), holdCd: 0, holdReady: true, noMoveNext: false, scout: foe ? { targetId: foe.id, until: 3, cds: { basic: 0, secondary: 2, ultimate: 4 } } : null } } : p));
  const hold = NARU_Q.get("hold") === "1" && foe ? { seq: 1, lawyerId: meId, actorId: state.actorId && state.actorId !== meId ? state.actorId : foe.id, phase: "choose", deadline: NARU_DL, result: null } : null;
  return { ...state, players, holdIt: hold };
}

// ?demo=echo = ตัวเราเป็นเจ้าหญิง Echo ค่าครบ (ดูแผงตัวเราแบบใหม่ ?newhud=1 — UI_PLAN.md รอบ 3)
function echoDemoPatch(state) {
  if (NARU_Q.get("demo") !== "echo" || !state || !state.players) return state;
  const meId = state.youId, img = "/characters/echo/echo_cover.webp";
  const players = state.players.map((p) => (p.id === meId ? { ...p, img, hp: 8, maxHp: 10, armor: 3, maxArmor: 5, skillPoints: 5, maxSkill: 8, gold: Number(NARU_Q.get("gold")) || 9,
    cards: [{ value: 7, color: "red" }, { value: 3, color: "blue" }, { value: 2, color: "yellow" }, { value: 1, color: "green" }], score: 13,
    statuses: { hburn: 2, elWater: 2, shock: 1, immHigh: 3 }, character: { ...(p.character || {}), name: "เจ้าหญิง Echo", img },
    diego: { ammo: 2, ammoMax: 6, cunning: 3, cunningMax: 5 } } : p));
  return { ...state, players };
}

// ?demo=kurumi = ตัวเราเป็นคุรุมิ — หน้าปัดซาฟคิเอลแทนช่องสกิล (hud/KurumiDial.jsx · ดูดีไซน์ก่อนลงโค้ดตัวละคร)
function kurumiDemoPatch(state) {
  if (NARU_Q.get("demo") !== "kurumi" || !state || !state.players) return state;
  const meId = state.youId;
  const players = state.players.map((p) => (p.id === meId ? { ...p, skillPoints: 5, maxSkill: 8,
    character: { ...(p.character || {}), name: "โทคิซากิ คุรุมิ", basic: null, secondary: null, ultimate: null },
    kurumi: { normal: [0, 0, 0, 0, 0, 2, 1], special: [0, 0, 3], cds: { yudAleph: 7, het: 2 }, crit: 20, sel: NARU_Q.get("sel") || undefined, hover: NARU_Q.get("tip") != null ? Number(NARU_Q.get("tip")) : undefined } } : p));
  // &kt=rewind|forward = ฉากหมุนเวลา (KurumiTimeScene) · เทิร์น 7 → 2 / 7 → 12
  const kt = NARU_Q.get("kt");
  const kurumiTime = kt ? { seq: 1, mode: kt, from: 7, to: kt === "rewind" ? 2 : 12, by: meId, secs: 7.5 } : null;
  return { ...state, players, kurumiTime };
}

// ?demo=echo: ตั้งเวลานับถอยหลังให้เห็นตัวเลขจริง (?tick=N · ค่าเริ่ม 24)
if (typeof location !== "undefined" && NARU_Q.get("demo") === "echo") import("../../tickStore").then((m) => setTimeout(() => m.publishTick(Number(NARU_Q.get("tick")) || 24), 300));

export default function GamePreview() {
  const showBar = new URLSearchParams(location.search).get("bar") !== "0";
  const [opts, setOpts] = useState(readOpts);
  const [state, setState] = useState(() => buildMockState(opts));
  // เดโมธาตุพืช: เมล็ดค้างบนกระดาน (state.board.elemSeeds) — ปุ่มเบ่งบานวาง · ปุ่มจุด/แตกเก็บ
  useEffect(() => {
    // detail = รายการเมล็ด หรือ { seeds, flora } (flora = พุ่มดอกไม้เซลิน — เช็คเมล็ดในพุ่ม)
    const on = (ev) => setState((st) => { if (!st.board) return st; const d = ev.detail; const seeds = Array.isArray(d) ? d : d && d.seeds; const board = { ...st.board, elemSeeds: seeds }; if (d && Array.isArray(d.flora)) board.celine = { ...(st.board.celine || {}), flora: d.flora }; return { ...st, board }; });
    window.addEventListener("demo-seeds", on);
    return () => window.removeEventListener("demo-seeds", on);
  }, []);
  const [seq, setSeq] = useState(0); // เปลี่ยน = สร้างฉากใหม่ (กดฉากเดิมซ้ำก็เล่นอนิเมชันใหม่)
  const [remount, setRemount] = useState(0);
  const [open, setOpen] = useState(true);
  // ฉากตีที่มาจากการเลือกฉาก (ค้างไว้ดู) ต่างจากฉากตีที่เกิดจากการกดในหน้า (เล่นจบแล้วไปตาถัดไปเอง)
  const staticAttackId = useRef(state.attack ? state.attack.id : null);

  // สร้าง state ใหม่ทุกครั้งที่เปลี่ยนฉาก/ตัวเลือก
  const first = useRef(true);
  useEffect(() => {
    writeOpts(opts);
    if (first.current) { first.current = false; return; }
    const s = buildMockState(opts);
    staticAttackId.current = s.attack ? s.attack.id : null;
    setState(s);
  }, [opts, seq]);

  // แทน socket.emit ด้วยตัวจำลอง (ไม่ส่งอะไรออกไปจริง) — คืนของเดิมตอนออกจากหน้า
  useEffect(() => {
    const orig = socket.emit;
    socket.emit = function previewEmit(ev, payload) {
      console.info("[GamePreview] socket.emit", ev, payload);
      setState((prev) => {
        const r = simulateEmit(prev, ev, payload);
        return r ? r.state : prev;
      });
      return socket;
    };
    return () => { socket.emit = orig; };
  }, []);

  // ฉากตีที่เกิดจากการกด: รอครบเวลาฉาก แล้วไปตาถัดไป (เหมือน server เรียก done หลังฉากตี)
  const atkId = state.gameState === "ATTACKING" && state.attack ? state.attack.id : null;
  const atkMs = state.attack ? state.attack.fxMs || 3000 : 0;
  useEffect(() => {
    if (!atkId || atkId === staticAttackId.current) return undefined;
    const t = setTimeout(() => setState((prev) => (prev.attack && prev.attack.id === atkId ? nextTurn(prev) : prev)), atkMs);
    return () => clearTimeout(t);
  }, [atkId, atkMs]);

  // ?cardfx=21|bust|red|blue|green|yellow|king|queen|joker (&fxwho=p1 = ของคนอื่น) = เล่นเอฟเฟกต์การ์ด (state.cardFx) ทุก 3 วิ
  useEffect(() => {
    const kind = NARU_Q.get("cardfx");
    if (!kind) return undefined;
    const who = NARU_Q.get("fxwho") || "p0";
    const fire = () => setState((s) => ({ ...s, cardFx: { seq: ((s.cardFx && s.cardFx.seq) || 0) + 1, id: who, kind } }));
    const t = setTimeout(fire, 1500), iv = setInterval(fire, 3000);
    return () => { clearTimeout(t); clearInterval(iv); };
  }, []);
  useEffect(() => {
    if (NARU_Q.get("toast") !== "1") return undefined;
    const t = setTimeout(() => setState((s) => ({ ...s, _naruNew: true })), 3000);
    return () => clearTimeout(t);
  }, []);
  // ?drawer=1 = เปิดลิ้นชักสถานะให้หลังโหลด · ?measure=1 = วัดกล่อง HUD หลังวางเสร็จ
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const timers = [];
    if (q.get("drawer") === "1") timers.push(setTimeout(() => document.querySelector(".hud-drawer-tab")?.click(), 600));
    if (q.get("fc") === "1") timers.push(setTimeout(() => document.querySelector(".atkb")?.click(), 900)); // ?fc=1 = กดโจมตี (ดูหน้าคาดการณ์)
    if (q.get("hand") === "1") timers.push(setTimeout(() => (document.querySelector(".p5-hand-live .p5-total") || document.querySelector(".p5-hand"))?.click(), 700)); // ?hand=1 = กดพัดการ์ด (กางเมนูมือการ์ด)
    if (q.get("deck") === "1") timers.push(setTimeout(() => document.querySelector(".deck-drawer-tab")?.click(), 600)); // ?deck=1 = กางถาดกองการ์ดกลาง
    if (q.get("measure") === "1") timers.push(setTimeout(measureHud, 8000));
    return () => timers.forEach(clearTimeout);
  }, []);

  const pick = (patch) => { setOpts((o) => ({ ...o, ...patch })); setSeq((n) => n + 1); };
  const actor = state.actorId ? state.players.find((p) => p.id === state.actorId) : null;

  return (
    <>
      <Game key={remount} state={kurumiDemoPatch(echoDemoPatch(naruPatch(state)))} lowQ={opts.lowQ} skillConfirmOn />
      {showBar && (
        <div style={BAR}>
          <button type="button" style={HEAD} onClick={() => setOpen((v) => !v)}>
            DEV {open ? "◂" : "▸"}
          </button>
          {open && (
            <>
              <div style={INFO}>
                {state.gameState}
                {actor ? ` · ตา ${actor.name}` : ""}
                {state.action ? (state.action.moved ? " · เดินแล้ว" : " · ยังไม่เดิน") : ""}
                {state.action && state.action.locked ? " · ล็อก" : ""}
              </div>
              {SCENARIOS.map((s) => (
                <button key={s.id} type="button" style={btn(opts.scn === s.id)} onClick={() => pick({ scn: s.id })}>
                  {s.label}
                </button>
              ))}
              <button type="button" style={btn(false)} onClick={() => pick({ scn: "my", area: opts.area > 1 ? opts.area : 6, night: true })}>
                ภูมิภาค {ROMAN[(opts.area > 1 ? opts.area : 6) - 1]} กลางคืน
              </button>
              <label style={ROW}>
                ภูมิภาค
                <select value={opts.area} onChange={(e) => pick({ area: Number(e.target.value) })} style={SELECT}>
                  {ROMAN.map((r, i) => <option key={r} value={i + 1}>{r}</option>)}
                </select>
              </label>
              <Toggle label="กลางคืน" on={opts.night} set={(v) => pick({ night: v })} />
              <Toggle label="ทีม (duo)" on={opts.team} set={(v) => pick({ team: v })} />
              <Toggle label="ร้านติดเรา" on={opts.shopNear} set={(v) => pick({ shopNear: v })} />
              <Toggle label="เคท & เอมิลิโกะ" on={opts.duo} set={(v) => pick({ duo: v })} />
              <Toggle label="lowQ" on={opts.lowQ} set={(v) => setOpts((o) => ({ ...o, lowQ: v }))} />
              {/* ระบบธาตุ (GRID_PLAN §8.7): เล่นเอฟเฟกต์ + เสียงของแต่ละปฏิกิริยา/ระเบิดธาตุ ที่ฟ้าใส (9,7) */}
              <div style={{ ...ROW, marginTop: 6 }}>ธาตุ</div>
              {ELEM_DEMO.map((d) => (
                <button key={d.key} type="button" style={btn(false)} onClick={() => playElemDemo(d)}>{d.label}</button>
              ))}
              <button type="button" style={btn(false)} onClick={() => { setSeq((n) => n + 1); setRemount((n) => n + 1); }}>
                รีเซ็ตฉาก
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

// ---------- ระบบธาตุ: ปุ่มดูเอฟเฟกต์ + เสียง (เรียกตัวรับ socket ในหน้าเอง เหมือน server ส่งมา) ----------
const ELEM_DEMO = [
  { key: "burst", label: "🔥❄️ ปะทุ", a: "fire", b: "ice", name: "ปะทุ" },
  { key: "blast", label: "🔥⚡ ระเบิด", a: "fire", b: "bolt", name: "ระเบิด" },
  { key: "vapor", label: "🔥💧 ระเหย", a: "fire", b: "water", name: "ระเหย" },
  { key: "erode", label: "❄️⚡ กัดเซาะ", a: "ice", b: "bolt", name: "กัดเซาะ" },
  { key: "freeze", label: "❄️💧 เยือกแข็ง", a: "ice", b: "water", name: "เยือกแข็ง" },
  { key: "conduct", label: "⚡💧 นำไฟฟ้า", a: "bolt", b: "water", name: "นำไฟฟ้า" },
  { key: "swirl", label: "🌪️ พัดพา", a: "wind", b: "fire", name: "พัดพา" },
  // ธาตุพืช 🌿 (server/element.js · ผู้ใช้ 2026-12-08)
  { key: "bloom", label: "🌿💧 เบ่งบาน", a: "plant", b: "water", name: "เบ่งบาน", seeds: true },
  { key: "seed_burst", label: "🌱 เมล็ดแตก", seed: "burst" },
  { key: "burgeon", label: "🌱🔥 เบ่งบานเพลิง", seed: "burgeon" },
  { key: "hyperbloom", label: "🌱⚡ เบ่งบานสะพรั่ง", seed: "hyperbloom" },
  { key: "quicken", label: "🌿⚡ เร่งปฏิกิริยา", a: "plant", b: "bolt", name: "เร่งปฏิกิริยา" },
  { key: "aggravate", label: "⚡ ทวีกระแส", a: "plant", b: "bolt", name: "ทวีกระแส" },
  { key: "spread_plant", label: "🌿 แผ่ขยาย", a: "plant", b: "plant", name: "แผ่ขยาย" },
  { key: "burning", label: "🌿🔥 เผาไหม้", a: "plant", b: "fire", name: "เผาไหม้", flowerFire: true },
  { key: "aura_plant", label: "🌿 ติดคราบพืช", aura: "plant" },
  { key: "chain", label: "⛓️ ลูกโซ่ นำไฟฟ้า", chain: true },
  { key: "touch_wind", label: "🌪️ ลมโดน (ไม่มีคราบ)", touch: "wind" },
  { key: "touch_rock", label: "🪨 หินโดน (ไม่มีคราบ)", touch: "rock" },
  ...["fire", "ice", "bolt", "water", "wind"].map((el) => ({ key: `bomb_${el}`, bomb: el, label: `💣 ระเบิด${{ fire: "ไฟ", ice: "น้ำแข็ง", bolt: "สายฟ้า", water: "น้ำ", wind: "ลม" }[el]}` })),
];
function playElemDemo(d) {
  const fire = (ev, payload) => socket.listeners(ev).forEach((f) => f(payload));
  const at = { x: 9, y: 7 };
  if (d.bomb) {
    const tiles = [8, 9, 10].flatMap((x) => [6, 7, 8].map((y) => ({ x, y })));
    fire("elemBomb", { el: d.bomb, from: { x: 5, y: 7 }, to: at, tiles, hits: ["p1"] });
    playSfx(`elem_bomb_${d.bomb}`);
    return;
  }
  if (d.aura) { fire("elemAura", { id: "p1", el: d.aura }); return; }
  if (d.seed) window.dispatchEvent(new CustomEvent("demo-seeds", { detail: [] }));
  if (d.seed) { // เมล็ดพืช: แตกเอง / เบ่งบานเพลิง / เบ่งบานสะพรั่ง (พุ่งไปมิวมิว)
    fire("elemSeed", { kind: d.seed, id: "demoSeed", at, r: d.seed === "burgeon" ? 2 : 1, to: d.seed === "hyperbloom" ? { x: 12, y: 9 } : null, hits: [{ id: "p1", dmg: 2 }] });
    playSfx(d.seed === "burst" ? "elem_seed_burst" : `elem_${d.seed}`);
    return;
  }
  if (d.touch) { fire("elemTouch", { id: "p1", el: d.touch }); return; } // ลม/หินโดนเป้าที่ไม่เกิดปฏิกิริยา (ผู้ใช้ 2026-12-07)
  if (d.chain) { // ลูกโซ่: ฟ้าใส → บอส → มิวมิว (เดโม — ตำแหน่งจริงไม่ต้องติดกัน)
    fire("elemReact", { key: "conduct", name: "นำไฟฟ้า", a: "water", b: "bolt", id: "p1", at, ring: [], size: 1 });
    fire("elemReact", { key: "conduct", name: "นำไฟฟ้า", a: "water", b: "bolt", id: "p4", at: { x: 10, y: 4 }, ring: [], size: 1, chainFrom: "p1", step: 1 });
    fire("elemReact", { key: "conduct", name: "นำไฟฟ้า", a: "water", b: "bolt", id: "p3", at: { x: 12, y: 9 }, ring: [], size: 1, chainFrom: "p4", step: 2 });
    playSfx("elem_conduct"); // ทอดถัดไป BoardStage เล่นเสียงเองตามจังหวะ
    return;
  }
  fire("elemReact", { key: d.key, name: d.name, a: d.a, b: d.b, id: "p1", at, ring: ["p4", "p3"], size: 1, ...(d.key === "swirl" ? { els: ["fire", "ice", "bolt", "water"] } : {}) }); // พัดพาหลายธาตุพร้อมกัน
  if (d.seeds) window.dispatchEvent(new CustomEvent("demo-seeds", { detail: [{ id: "s1", x: 8, y: 7, turns: 3 }, { id: "s2", x: 10, y: 8, turns: 1 }] }));
  if (d.seeds) { fire("elemSeed", { kind: "spawn", id: "s1", at: { x: 8, y: 7 } }); fire("elemSeed", { kind: "spawn", id: "s2", at: { x: 10, y: 8 } }); }
  // ไฟลามทุ่ง (2026-12-08): ติดไฟช่องใต้เป้า แล้วลามทีละช่อง (เกมจริง = ทุกจบเทิร์น · เดโมเร่งเป็นทุก 1.1 วิ) พร้อมเสียงไฟลุก
  if (d.flowerFire) [7, 8, 9, 10].forEach((x, i) => setTimeout(() => { fire("elemField", { kind: "flowerFire", id: `ff${Date.now()}-${x}`, at: { x, y: 7 }, tiles: [{ x, y: 7 }], ids: [] }); if (i) playSfx("elem_burning"); }, 400 + i * 1100));
  playSfx(`elem_${d.key}`);
}

function Toggle({ label, on, set }) {
  return (
    <label style={ROW}>
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
      {label}
    </label>
  );
}

// ---------- สไตล์แถบ dev (inline — ไม่ปนกับ CSS ของเกม) ----------
const BAR = {
  position: "fixed", left: 8, top: "50%", transform: "translateY(-50%)", zIndex: 99999,
  display: "flex", flexDirection: "column", gap: 3, width: 150, padding: 6,
  background: "rgba(10,12,24,.82)", border: "1px solid rgba(255,255,255,.18)", borderRadius: 8,
  font: "11px/1.3 system-ui, sans-serif", color: "#e8ecf6", pointerEvents: "auto",
};
const HEAD = { all: "unset", cursor: "pointer", fontWeight: 700, letterSpacing: 1, color: "#ffd77a" };
const INFO = { fontSize: 10, opacity: 0.75, padding: "2px 0 4px", borderBottom: "1px solid rgba(255,255,255,.12)" };
const ROW = { display: "flex", alignItems: "center", gap: 6, cursor: "pointer" };
const SELECT = { marginLeft: "auto", background: "#1b1f33", color: "#e8ecf6", border: "1px solid rgba(255,255,255,.2)", borderRadius: 4, fontSize: 11 };
const btn = (active) => ({
  all: "unset", cursor: "pointer", padding: "3px 6px", borderRadius: 4,
  background: active ? "rgba(255,215,122,.25)" : "rgba(255,255,255,.06)",
  border: `1px solid ${active ? "rgba(255,215,122,.7)" : "rgba(255,255,255,.12)"}`,
});
