// สีที่นั่งของเรา → ตัวแปร CSS --me / --me-ink บน <html> (ผู้ใช้ 2026-12-04: บางส่วนของ UI เปลี่ยนสีตามที่นั่ง)
//  ใช้กับจุดเน้นในหน้าเลือกที่นั่ง · เลือกตัวละคร · ห้องรอ/โหวตสนาม · HUD ระหว่างเล่น — ที่เหลือคงขาว/ฟ้า/ม่วงตามธีม
//  ยังไม่มีสี (ยังไม่นั่ง) = ลบตัวแปร → CSS ใช้ค่าสำรองฟ้าธีม var(--me, #1f8fd0)
export function inkOn(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#fff";
  const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165 ? "#13305a" : "#fff";
}

export function setMeColor(hex) {
  const el = typeof document !== "undefined" ? document.documentElement : null;
  if (!el) return;
  if (!/^#[0-9a-f]{6}$/i.test(hex || "")) {
    el.style.removeProperty("--me");
    el.style.removeProperty("--me-ink");
    return;
  }
  el.style.setProperty("--me", hex);
  el.style.setProperty("--me-ink", inkOn(hex));
}
