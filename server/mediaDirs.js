// โฟลเดอร์สื่อทั้งหมดที่เก็บบน Cloudflare R2 — /characters (รูป/วิดีโอ/เพลงตัวละคร), /item (ไอเทม — นกหวีด),
//  /overload_force (เพลงท่าไม้ตายมุยมิ — ระบบ Overload Force ถอดออกแล้ว), /theme_song + /effect_sound (เพลง/เสียง),
//  /image (พื้นหลัง + สแปลช)
//  /journey (เพลงการเดินทาง 7 ภูมิภาค กลางวัน/กลางคืน + map.mp3 ของฉากแผนที่)
//  /fodlan (เพลงด่าน + เสียงบรรยากาศ/เอฟเฟกต์โหมด Fodlan — GRID_PLAN §8.5)
//  /eos (ภาพหมาก/ปีศาจ + เสียงเอฟเฟกต์/บรรยากาศของสนาม Eos — GRID_PLAN §8.6) · /nautilus (โหมด Nautilus — GRID_PLAN §8.9)
//  ใช้ร่วมกัน: server/app.js (redirect ไป R2) · desktop/ (แคชไฟล์สื่อในเครื่องผู้เล่น)
module.exports = ["characters", "item", "overload_force", "theme_song", "effect_sound", "image", "journey", "fodlan", "eos", "nautilus", "hunt"]; // hunt = เพลง HUNT OR BE HUNT (server/hunt.js · 2026-12-07)
