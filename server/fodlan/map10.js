// Nautilus ชั้น 4 "นครจมบาดาล" −3,000 ม. (area 49 · GRID_PLAN §8.9) — ผังกระดาน + ชนิดช่องใหม่ (ข้อมูลล้วน · ดู server/fodlan/README.md · กติกา server/fodlan/stage10.js + ntCity.js)
//  ผู้ใช้สั่ง 2026-11-19: "ต้องเป็นภูมิประเทศจริง ไม่ใช่เอาของชิ้นเดิมวางกระจาย" → นครหินที่จมทั้งเมือง แบ่งโซนจริง (ภาพ client/src/board/fodlan/city.js):
//   เหนือ    = ท่าจอดเรือ Nautilus (N 5×2) ปลายถนนเสาเรียงสายเหนือ (P เสาหิน · X แผ่นกดกับดัก) · ท่อส่งน้ำโบราณพาดตะวันออก–ตะวันตก
//              (Q ตอม่อ · a ใต้ซุ้มโค้ง เดินลอดได้ · r ช่วงที่พังถล่ม) · รูปปั้นล้ม (T)
//   กลาง     = ลานยกสูง (=) ล้อมวิหารขั้นบันได (Z ซิกกูแรต 2×2) · รูปปั้นเทพ 2 มุมบนลาน (G — หมุนแล้วตายิงลำแสง) · โดมอากาศในซอกวิหาร (h)
//   ตะวันตก  = ย่านบ้านเรือนพังถล่ม (W ผนังบ้าน · T รูปปั้นล้ม · r กองซาก หลบได้ · R อักขระบนพื้น) · กำแพงย่านมีประตูหิน (D) + คันโยก (L)
//   ตะวันออก = อัฒจันทร์น้ำท่วม (t ขั้นอัฒจันทร์ · w ลานน้ำท่วม) ประตูหิน (D) + คันโยก (L) ฝั่งลาน
//   ใต้      = ถนนเสาเรียงสายตะวันออก–ตะวันตก (y8) · วงอักขระศักดิ์สิทธิ์ (o วงอักขระ · i ลานในวง · O หินตั้ง 3 มุม · A แท่นบูชาทะเลกลางวง)
//              ย่านพังตะวันออกเฉียงใต้ (รูปปั้นยักษ์ล้ม) · รูปปั้นเรืองแสง (U — ตีแตกเป็นแสง) 2 ตัวกระจายตามย่าน
//  ร้านค้า = เรือ Nautilus ที่ท่าจอด (shopSpots ว่าง)
//  กระดาน 14×14 (ผู้ใช้ 2026-12-17: "ด่านใหญ่เกินไป สิ่งกีดขวางเยอะเกินไป" — เดิม 20×16 · ช่องเดินไม่ได้ไม่เกิน ~14%)
//   x  01234567890123
const ROWS = [
  "..S.NNNNN.S..W", // y0   ท่าจอดเรือ
  ".R..NNNNN..R..", // y1
  "aQa.P.X..raQa.", // y2   ท่อส่งน้ำ · เสาหิน + แผ่นกด (6,2)
  "....r.....U...", // y3
  "..R.G====G.tt.", // y4   รูปปั้นเทพ (4,4)(9,4) · อัฒจันทร์
  "...L=hZZh=Ltwt", // y5   คันโยก (3,5)(10,5) · โดมอากาศในซอกวิหาร
  "S.RD==ZZ==Dwwt", // y6   ประตูหิน (3,6)(10,6)
  "...W======Wtwt", // y7
  "....r.....r.X.", // y8   แผ่นกด (12,8)
  "..X...OoooO..S", // y9   แผ่นกด (2,9) · วงอักขระ
  "S.P...oiiio.P.", // y10   เสาหิน (2,10)(12,10)
  "..r...oiAio...", // y11   แท่นบูชาทะเล (8,11)
  ".U..T.oiiio.R.", // y12
  "W..S..oooOo.S.", // y13
];
const at = (...chs) => {
  const out = [];
  ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (chs.includes(c)) out.push([x, y]); }));
  return out;
};

module.exports = {
  map: {
    cols: 14, rows: 14,
    terrain: {
      fd_nt_citywall: at("W"), fd_nt_citycol: at("P"), fd_nt_ziggurat: at("Z"), fd_nt_godstatue: at("G"), fd_nt_toppled: at("T"),
      fd_nt_aqpier: at("Q"), fd_nt_citylever: at("L"), fd_nt_lightstatue: at("U"), fd_nt_pylon: at("O"), fd_nt_seaaltar: at("A"),
    },
    special: {
      fd_nt_plaza: at("="), fd_nt_aqspan: at("a"), fd_nt_cityrubble: at("r"), fd_nt_tier: at("t"), fd_nt_flood: at("w"),
      fd_nt_floorrune: at("R"), fd_nt_plate: at("X"), fd_nt_citygate: at("D"), fd_nt_runering: at("o"), fd_nt_sanctum: at("i"),
    },
    heal: at("h"), healKind: "fd_nt_airdome",
    spawns: at("S"),
    shopSpots: [],
  },
  TERRAIN: {
    fd_nt_citywall: { name: "ผนังบ้านหินพัง", icon: "🧱" },
    fd_nt_citycol: { name: "เสาหินสลัก", icon: "🏛️" },
    fd_nt_ziggurat: { name: "วิหารขั้นบันได", icon: "🛕" },
    fd_nt_godstatue: { name: "รูปปั้นเทพ", icon: "🗿" },
    fd_nt_toppled: { name: "รูปปั้นล้ม", icon: "🪨" },
    fd_nt_aqpier: { name: "ตอม่อท่อส่งน้ำ", icon: "🏛️" },
    fd_nt_citylever: { name: "คันโยกประตูหิน", icon: "🕹️" },
    fd_nt_lightstatue: { name: "รูปปั้นเรืองแสง", icon: "🗿" },
    fd_nt_pylon: { name: "หินตั้งอักขระ", icon: "🪨" },
    fd_nt_seaaltar: { name: "แท่นบูชาทะเล", icon: "🔱" },
    fd_nt_gateshut: { name: "ประตูหิน", icon: "🚪" },
    fd_nt_plaza: { name: "ลานวิหาร", icon: "🟫" },
    fd_nt_aqspan: { name: "ใต้ซุ้มท่อส่งน้ำ", icon: "🌉" },
    fd_nt_cityrubble: { name: "กองซากหิน", icon: "🪨", desc: "หลบหลีก +20%", evade: 20 },
    fd_nt_fallen: { name: "เสาล้ม", icon: "🪨", desc: "เดิน 2 ก้าว · หลบหลีก +20%", cost: 2, evade: 20 },
    fd_nt_tier: { name: "อัฒจันทร์", icon: "🏟️", desc: "หลบหลีก +10%", evade: 10 },
    fd_nt_flood: { name: "ลานน้ำท่วม", icon: "🌊" },
    fd_nt_floorrune: { name: "อักขระบนพื้น", icon: "🔣" },
    fd_nt_plate: { name: "แผ่นกด", icon: "⬛" },
    fd_nt_citygate: { name: "ประตูหิน", icon: "⛩️" },
    fd_nt_runering: { name: "วงอักขระ", icon: "🔯" },
    fd_nt_sanctum: { name: "ลานในวงอักขระ", icon: "🔯" },
    fd_nt_shards: { name: "เศษรูปปั้น", icon: "✨" },
    fd_nt_airdome: { name: "โดมอากาศ", icon: "🫧", desc: "จบตา ฟื้นพลังชีวิต +1" },
    fd_nt_whale: { name: "ทาลัสซา", icon: "🐋" },
  },
  // ท่าจอดเรือ Nautilus (ขั้น 3): มุมบนซ้าย + ขนาด
  DOCK: { x: 4, y: 0, w: 5, h: 2 },
};
