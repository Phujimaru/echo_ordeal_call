// สร้าง STATUS_GUIDE.md จากโค้ดจริง — node scripts/status-guide.mjs
//  ชื่อ/คำอธิบายมาจากป้ายบนจอ (client statusData.js) · ต้าน/ล้าง/การนับเวลามาจาก characters/_universal_status.js
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const Status = require("../characters/_universal_status.js");

const src = read("client/src/screens/game/statusData.js");
const body = /const STATUS_INFO = (\{[\s\S]*?\n\});/.exec(src)[1];
const INFO = new Function(`return ${body}`)();
// ไฟล์ที่ใส่สถานะนี้ (ตัวละคร/ระบบ) — หาจากการเรียกใส่สถานะในโค้ด
const APPLY = { hburn: "applyBurn", hbleed: "applyBleed", poison: "applyPoison", shock: "applyShock", evade: "applyEvade", mend: "applyMend", spRegen: "applySpRegen", spellburden: "applySpellburden", slow: "applySlow", noPassive: "applyPassiveSeal" };
const files = [...readdirSync(new URL("characters", root)).map((f) => `characters/${f}`), ...readdirSync(new URL("server", root)).map((f) => `server/${f}`), ...readdirSync(new URL("server/fodlan", root)).map((f) => `server/fodlan/${f}`)]
  .filter((f) => f.endsWith(".js") && !/_universal_status|engine\.js|combat\.js/.test(f));
const code = files.map((f) => [f.replace(/^.*\//, "").replace(".js", ""), read(f).replace(/\/\/.*$/gm, "")]);
const sources = (k) => {
  const re = new RegExp(`(?:apply(?:Buff|Debuff)\\([^;\\n]*["']${k}["'])|statuses\\.${k}\\s*=[^=]${APPLY[k] ? `|${APPLY[k]}\\(` : ""}`);
  return code.filter(([, s]) => re.test(s)).map(([f]) => f);
};
const debuff = new Set([...Status.BASIC_DEBUFF_CLEAR, ...Status.SOFT_DEBUFF_STEP]);
const rows = { debuff: [], buff: [], own: [] };
for (const [k, v] of Object.entries(INFO)) {
  const from = sources(k);
  const kind = debuff.has(k) ? "debuff" : (Status.BUFF_KEYS || []).includes(k) ? "buff" : "own";
  const clear = Status.SOFT_DEBUFF_STEP.includes(k) ? "ทีละ 1" : debuff.has(k) ? "ทั้งก้อน" : "—";
  rows[kind].push(`| ${v.icon || ""} ${v.label} | \`${k}\` | ${v.desc || ""} | ${Status.NO_TICK_STATUS.has(k) ? "ไม่ลดตอนจบเทิร์น" : "ลด 1 ตอนจบเทิร์น"} | ${clear} | ${from.slice(0, 8).join(", ") || "ยังไม่มีแหล่ง (เก็บไว้ใช้กับตัวละครใหม่)"}${from.length > 8 ? " …" : ""} |`);
}
const table = (list) => ["| สถานะ | คีย์ | ผล | เวลา | ล้างได้ | ใครใส่ (ไฟล์) |", "|---|---|---|---|---|---|", ...list].join("\n");
writeFileSync(new URL("STATUS_GUIDE.md", root), `# คู่มือสถานะ · บัฟ · ดีบัฟ (ECHO)

> **สร้างจากโค้ดอัตโนมัติ** — อย่าแก้มือ · แก้ป้าย/คำอธิบายที่ \`client/src/screens/game/statusData.js\` แก้กติกาที่ \`characters/_universal_status.js\` แล้วรัน \`node scripts/status-guide.mjs\`
> กติกาอื่น (ระยะเดิน · สกิล · ไอเทม · ภูมิภาค · ช่องพิเศษ) อยู่ที่ [GAME_SYSTEM.md](GAME_SYSTEM.md) และ [GRID_PLAN.md](GRID_PLAN.md)

- **ดีบัฟ** ถูก "ต้านสถานะผิดปกติ" กันไม่ให้ติดได้ทุกตัว (ไม่ล้างของที่ติดอยู่แล้ว) · ไม่ติดจากเพื่อนร่วมทีม
- **เวลา**: "ลด 1 ตอนจบเทิร์น" = ได้ระหว่างตาเดินแล้วนับเทิร์นนั้นด้วย · "ไม่ลดตอนจบเทิร์น" = ลดเมื่อออกฤทธิ์ หรืออยู่จนถูกใช้
- **ลำดับดาเมจ**: เสริมพลัง/อ่อนแอ → คุ้มครอง → ขัดแย้ง → เปราะบาง → คริติคอล → เพดาน → โล่ → เกราะ → พลังชีวิต

## ดีบัฟ

${table(rows.debuff)}

## บัฟ

${table(rows.buff)}

## สถานะเฉพาะตัวละคร / ระบบ

${table(rows.own)}
`);
console.log(`ดีบัฟ ${rows.debuff.length} · บัฟ ${rows.buff.length} · เฉพาะตัว ${rows.own.length}`);
