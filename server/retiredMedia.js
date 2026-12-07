// สื่อของตัวละคร/โหมดที่ถอดออกจากเกมแล้ว — ไฟล์ในเครื่อง (client/public — อยู่ใน .gitignore) เก็บไว้ ไม่ลบ
//  แต่ไม่ขึ้น media-manifest และ `npm run release -- --prune` / `--prune-only` (desktop/scripts/release.js) จะลบออกจาก R2
//  dirs = โฟลเดอร์ระดับบนที่ถอดทั้งโฟลเดอร์ (ไม่อยู่ใน server/mediaDirs.js แล้ว แต่ยังต้องไล่ลบบน R2)
//  prefixes = โฟลเดอร์ย่อยใต้โฟลเดอร์สื่อที่ยังใช้อยู่ (เช่น characters/<id>)
//  ยกเครื่องเกม 2026-12-04: ตัด Colony / Road Trip / Moon Cell + ตัวละคร 23 ตัว (ผู้ใช้สั่ง) · ตัวที่ถอดไปก่อนหน้า (Mark42/Ohger/Noctis/Takuto) รวมไว้ด้วย
const dirs = ["colony", "mooncell", "roadtrip", "hunt"]; // hunt = เพลง HUNT OR BE HUNT (ระบบถอดออก 2026-12-07)

const characters = [
  // 2026-12-04
  "sliver_bullet", "raido_hikaru", "yuna", "emiya_shirou", "emiya_kiritsugu", "magna", "kusakabe_shinra",
  "yugi_muto", "yuki_makoto", "funny_valentine", "gray", "ryougi", "daisuke", "yaguruma", "kagami", "tsurugi",
  "kenzo_suga", "arjuna", "gilgamesh_fake", "kurenai_otoya", "old_truck", "kira", "aizen_makoto",
  // 2026-12-07 — โซระ โอโตสุมิ · โอเบรอน (ฤดูร้อน + วอร์ติเกิร์น · oberon = ภาพสกิลชุดเก่าของโอเบรอน) · เวอจิล
  "sora_otosumi", "oberon", "oberon(summer)", "oberon_vortigern", "vergil",
  // 2026-12-08 — อินุอิ ทาคุมิ (ระบบ Clock Up เก็บไว้)
  "inui_takumi",
  // 2026-12-08 — เฟรดดี้ ฟาซแบร์ (ภาพยืน standeeFx.js ฟ็อกซี่ยังใช้)
  "freddy_fazbear",
  // ถอดไปก่อนหน้านี้ — ไม่มีโค้ดอ้างถึงแล้ว
  "Mark42", "ohger", "gira_ohger", "himeno_ohger", "kaguragi_ohger", "rita_ohger", "yanma_ohger", "noctis", "takuto",
];

const prefixes = [...dirs, ...characters.map((c) => `characters/${c}`)];
// ไฟล์เดี่ยวที่ถอด (โฟลเดอร์ยังใช้อยู่) — Overload Force ถอดออก 2026-12-07 (ผู้ใช้สั่ง · /overload_force/ ยังมีเพลงมุยมิ)
const files = [
  "overload_force/overload_force_phase1.mp4", "overload_force/overload_force_phase2.mp4",
  "overload_force/overload_force_theme_phase1.mp3", "overload_force/overload_force_theme_phase2.mp3",
  "effect_sound/scene/hunt.mp3", // เสียงฉาก HUNT OR BE HUNT (ระบบถอดออก 2026-12-07)
];

// rel = "/characters/yuna/a.webp" หรือ "characters/yuna/a.webp"
const isRetired = (rel) => {
  const k = String(rel).replace(/^\/+/, "");
  return files.includes(k) || prefixes.some((p) => k.startsWith(p + "/"));
};

module.exports = { dirs, characters, prefixes, files, isRetired };
