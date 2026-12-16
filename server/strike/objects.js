// ของบนกระดานที่ตีปกติใส่ได้ (ไม่ใช่คน) — เพิ่มของชนิดใหม่ = เพิ่มแถวใน KINDS
//  แต่ละแถว: find(p, targetId) → ข้อมูลของชิ้นนั้น | null · strike(p, ของ, done) → วินาทีของฉาก | false (ตีไม่ได้) | "own" (จัดฉากเอง)
//  ของที่ตีได้: หนามน้ำแข็ง "spike:x,y" · ของด่าน "fd:…" · เมล็ดพืช "seed:<id>" · ของตัวละคร (ฮุค broadcast strikeBoardObject — ลวดของเคียวอิจิโร่)
Object.assign(module.exports, { strikeObjectTarget });

const CHAR_HOOKS = require("../../characters/index");
const match = require("../match");
const { engine } = require("../engine");
const combat = require("../combat");
const action = require("../phases/action");
const timers = require("../timers");
const view = require("../view");
const Visibility = require("../visibility");
const Ice = require("../ice");
const Fodlan = require("../fodlan");
const Element = require("../element");

const KINDS = [
  { // หนามน้ำแข็ง/กำแพง (Ice Spike): ทุกคนตีได้ ระยะเหมือนตีคน · Ice.attackSpike เล่นฉากเอง
    find: (p, id) => { const k = Ice.spikeKeyOf(id); if (!k) return null; const [x, y] = k.split(",").map(Number); return { k, x, y }; },
    strike: (p, o, done) => {
      if (!Ice.canHitSpike(p, o.k)) return false;
      begin(p, o);
      Ice.attackSpike(p, o.k, done);
      return "own";
    },
  },
  { // ของด่าน (เสาเวทมืด / ต้นไม้แห้ง / กองหิมะ … — server/fodlan)
    find: (p, id) => (typeof id === "string" && id.startsWith("fd:") && Fodlan.objects().find((o) => o.id === id)) || null,
    strike: (p, o) => Fodlan.strikeObject(p, o.id),
  },
  { // เมล็ดพืช 🌱: ธาตุของการตีตัดสินผล
    find: (p, id) => Element.seedOf(id),
    strike: (p, o) => Element.strikeSeed(p, o),
  },
  { // ของของตัวละคร: ฮุคเช็คระยะ/ฝ่ายเอง · "<ชนิด>:<เจ้าของ>:<เลข>:x,y"
    find: (p, id) => {
      if (typeof id !== "string" || match.players[id] || !id.includes(":") || /^(spike|fd|seed):/.test(id)) return null;
      const [x, y] = String(id.split(":")[3] || "").split(",").map(Number);
      return { id, x, y };
    },
    strike: (p, o) => { const s = combat.firstHook("strikeBoardObject", engine, p, o.id); return Number(s) > 0 ? s : false; },
  },
];

// ตีของบนกระดาน: true = ตีแล้ว (จบฉากเรียก done) · false = ตีไม่ได้ · null = targetId ไม่ใช่ของบนกระดาน
function strikeObjectTarget(p, targetId, done) {
  for (const kind of KINDS) {
    const obj = kind.find(p, targetId);
    if (!obj) continue;
    if (!action.canAct(p)) return false;
    const secs = combat.withEffectSource(p, () => kind.strike(p, obj, done));
    if (secs === false) return false;
    if (secs === "own") return true;
    begin(p, obj);
    match.gameState = "ATTACKING";
    timers.startPhaseTimer(secs, done);
    view.broadcastState();
    return true;
  }
  return null;
}
// เริ่มตี: หยุดนาฬิกา ล็อกการเดิน โผล่จากพุ่ม แล้วแจ้งฮุค onStrikeObject(engine, p, at) (ไจโร: ใช้ลูกเหล็ก ลูกตกช่องนั้น)
function begin(p, at) {
  timers.clearPhaseTimer();
  match.action.locked = true;
  p.didAttackRound = true;
  Visibility.onHostileAct(p, "strike");
  const hook = CHAR_HOOKS[p.characterId];
  if (hook && hook.onStrikeObject && Number.isFinite(at.x) && Number.isFinite(at.y)) {
    combat.withEffectSource(p, () => combat.runHook(hook, "onStrikeObject", engine, p, { x: at.x, y: at.y }));
  }
}
