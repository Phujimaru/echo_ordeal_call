// ระบบการ์ดใหม่ (server/deck.js · 2026-12-03): โจมตีปกติ/สกิลที่ทำความเสียหาย = ทิ้งการ์ด 1 ใบ · มือว่าง = ตีไม่ได้
//  เทสต์เดิมที่ตีหลายครั้งหลัง startMatch (มือเริ่ม 1 ใบ) ใช้ตัวนี้เติมมือ: การ์ดแต้ม 1 สีละใบ (ไม่ครบชุดสี · ความเร็วเท่ากันทุกคน)
//  เทสต์ที่ตี/ใช้สกิลทำความเสียหายหลายสิบครั้ง (คอมโบ) = stockHands(40, 0) — แต้ม 0 ไม่แตก
//  takeCard = false — ไม่รับการ์ดสุ่มตอนจบตา (ผลของเทสต์ไม่แกว่งตามการ์ดที่สุ่มได้)
const match = require("../server/match");
function stockHands(n = 4, value = 1) {
  const colors = ["red", "blue", "green", "yellow"];
  for (const p of Object.values(match.players)) {
    if (p.duoOf || p.summon) continue;
    p.cards = Array.from({ length: n }, (_, i) => ({ value, color: colors[i % 4] }));
    p.takeCard = false;
  }
  // startMatch ระบบใหม่ไหลเข้าลำดับเดิน (ORDER) ทันที — เทสต์เดิมตั้งตาเองด้วย setActor: ล้างลำดับให้เหมือนเดิม (จบตา = จบเทิร์น)
  match.turnOrder = [];
  match.actorIndex = -1;
}
module.exports = { stockHands };
