// Nautilus ชั้น 1 "แนวปะการัง" −30 ม. (area 46 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage7.js)
//  ผู้ใช้สั่ง 2026-11-19: "ต้องเป็นภูมิประเทศจริง ไม่ใช่เอาของชิ้นเดิมวางกระจาย" → แบ่งโซนภูมิศาสตร์ (ภาพ client/src/board/fodlan/reef.js):
//   เหนือ    = สันแนวปะการัง (W กำแพงหินปะการัง มีช่องผ่าน) + อ่าวทรายท่าจอดเรือ Nautilus (N 5×2 — ขั้น 3 เรือจอด = ร้านค้า/เติมอากาศ)
//   ตะวันตก  = ป่าสาหร่ายเคลป์ (k เดินได้ หลบหลีก · B หินก้อนโต)
//   กลาง     = ลากูนทราย · ร่องกระแสน้ำไหลไปตะวันออก (> แถว 6–7) · ทุ่งหญ้าทะเล (g) · หอยมุกยักษ์ (m) · ฟองอากาศ (h)
//   ตะวันออก = สวนปะการัง (c หลบหลีก · B ปะการังสมอง)
//   ตะวันออกเฉียงใต้ = ซุ้มหินโค้ง (A) ล้อมถ้ำเล็ก ทางเข้าบน (x12) และตะวันออก · ฟองอากาศในถ้ำ
//   ใต้      = ขอบผาดิ่งสู่ห้วงลึก (l) · หลุมน้ำเงิน (H) มุมตะวันตกเฉียงใต้
//  ร้านค้า: ไม่ใช้แผงร้านเดิม (ผู้ใช้: "ไม่เข้าเลย") — ร้าน = เรือ Nautilus ที่ท่าจอด (ขั้น 3) · shopSpots ว่าง
//  กระดาน 14×14 (ผู้ใช้ 2026-12-17: "ด่านใหญ่เกินไป สิ่งกีดขวางเยอะเกินไป" — เดิม 20×16 · ช่องเดินไม่ได้ไม่เกิน ~14%)
//   x  01234567890123
const ROWS = [
  "W...NNNNN...WW", // y0   สันปะการัง · ท่าจอดเรือ
  "Wc.SNNNNN.S.cW", // y1
  "k.g.........cc", // y2
  "kk.g.....g.cBc", // y3
  "kB....m....cc.", // y4   หอยมุก
  "Sk.k.gg...c..S", // y5
  "k>>>>>>>>>>...", // y6   ร่องกระแสน้ำ →
  ".>>>>>>>>>>.c.", // y7
  "k.k..h..gg....", // y8   ฟองอากาศ
  ".kk.....m..A.A", // y9   หอยมุก · ซุ้มหิน (ทางเข้าบน x12)
  "k..S.....S...A", // y10
  ".HH.l......Ah.", // y11   หลุมน้ำเงิน · ถ้ำ (ฟองอากาศ x12)
  "lHHl..g....A..", // y12
  "lllll.S.llllll", // y13   ขอบผา
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 14, rows: 14,
    terrain: { fd_nt_reefwall: at("W"), fd_nt_boulder: at("B"), fd_nt_arch: at("A"), fd_nt_bluehole: at("H") },
    special: { fd_nt_kelp: at("k"), fd_nt_coral: at("c"), fd_nt_seagrass: at("g"), fd_nt_current: at(">"), fd_nt_ledge: at("l"), fd_nt_clam: at("m") },
    heal: at("h"), healKind: "fd_nt_bubble",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_reefwall: { name: "สันแนวปะการัง", icon: "🪸" },
    fd_nt_boulder: { name: "ปะการังสมอง", icon: "🪨" },
    fd_nt_arch: { name: "ซุ้มหิน", icon: "🪨" },
    fd_nt_bluehole: { name: "หลุมน้ำเงิน", icon: "🕳️" },
    fd_nt_kelp: { name: "ป่าเคลป์", icon: "🌿", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_coral: { name: "สวนปะการัง", icon: "🪸", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_seagrass: { name: "หญ้าทะเล", icon: "🌱" },
    fd_nt_current: { name: "กระแสน้ำ", icon: "🌊" },
    fd_nt_ledge: { name: "ขอบผา", icon: "⬇️" },
    fd_nt_clam: { name: "หอยมุกยักษ์", icon: "🦪" },
    fd_nt_bubble: { name: "ฟองอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  // ท่าจอดเรือ Nautilus (ขั้น 3): มุมบนซ้าย + ขนาด
  DOCK: { x: 4, y: 0, w: 5, h: 2 },
};
