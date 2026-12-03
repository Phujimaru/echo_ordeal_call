// ระบบการ์ดใหม่ (UPGRADE_PLAN "ระบบการ์ดใหม่ — สเปกลงโค้ด" · server/deck.js): ใบที่เลือกไว้ทิ้งตอนโจมตี/ใช้สกิลที่ทำความเสียหาย
//  HandDock (screens/hud/HandDock.jsx useHandSelection) เขียนค่า · ทุกจุดที่ emit "attack" / "useSkill" ห่อ payload ด้วย withCard()
//  ไม่ส่ง cardIndex = server ทิ้งใบแต้มน้อยสุดเอง · สกิลที่ไม่ต้องทิ้งการ์ด server ไม่สนค่านี้
let picked = null;

export function setCardPick(i) {
  picked = Number.isInteger(i) && i >= 0 ? i : null;
}

export function cardPick() {
  return picked;
}

export function withCard(payload) {
  return picked == null ? payload : { ...(payload || {}), cardIndex: picked };
}
