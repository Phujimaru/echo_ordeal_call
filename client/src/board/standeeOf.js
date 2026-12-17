// ภาพตัวเต็มแทนหมากหกเหลี่ยมของผู้เล่น (state.players[]) — ใช้ร่วมกันระหว่างกระดาน (BoardStage) กับฉากอื่นที่โชว์หมาก
//  null = ใช้หมากหกเหลี่ยมปกติ · มืดบอด (masked) = null เสมอ
//  ไก่/นก (น้ำยาแปลงร่างของ Ophy) ทับทุกภาพ · Ophy · โจชัวร่างนก · ฟ็อกซี่ · Master + ตัวอัญเชิญ · ดิเอโก้อสูรกาย · คิม (แผ่นเฟรม) · โรลันด์ · ไจกะ · เซลิน · มุยมิ
export function standeeOf(p) {
  if (!p || p.masked) return null;
  if (p.morph === "chicken") return "/characters/ophy/chicken.webp";
  if (p.morph === "bird") return "/characters/ophy/bird.webp";
  if (p.echoModel && !(p.joshua && p.joshua.bird) && !(p.dino && p.dino.standee)) return p.echoModel.standee; // เจ้าหญิง Echo (ผู้ใช้ 2026-12-17): สวมร่างใครก็คงตัวเธอ ยกเว้นร่างที่กลายเป็นสัตว์ (นกเพลิง/ไดโนเสาร์)
  if (p.ophy && (p.characterId || (p.character && p.character.id)) === "ophy") return "/characters/ophy/standee.webp";
  if (p.joshua && p.joshua.bird) return "/characters/joshua_rosfield/phoenix.webp";
  if (p.foxy) return p.foxy.standee || null;
  if (p.master) return p.master.standee || null;
  if (p.dino) return p.dino.standee || null;
  if (p.kim) return p.kim.standee || null;
  if (p.roland && p.roland.standee) return p.roland.standee; // โรลันด์: สไปรต์ตัวเต็ม (ผู้ใช้ส่ง 2026-12-14) · Echo สวมร่าง = ไม่มี (คงภาพ Echo)
  if (p.chaika) return "/characters/chaika/chaika_model.webp"; // ไจกะ ทราบัน: ภาพเต็มตัวพิงโลงศพ (ผู้ใช้สั่ง 2026-12-03)
  if (p.celine) return "/characters/celine/celine_model.webp"; // เซลิน: ภาพตัวเต็ม (ผู้ใช้ส่ง 2026-12-08)
  if (p.kyo) return p.kyo.standee || null; // เคียวอิจิโร่: ตัวเต็มถือลวด (ผู้ใช้เลือก 2026-12-09) · Echo สวมร่าง = null (คงภาพ Echo)
  if (p.kurumi) return p.kurumi.standee || null; // โทคิซากิ คุรุมิ: ตัวเต็ม (ร่างแยก Het = ท่ายกกระโปรง — ผู้ใช้ส่ง 2026-12-14)
  if (p.muimi) return p.muimi.standee || null; // มุยมิ: ตัวเต็ม (ปกติ / ดาบสะบั้นที่แท้จริง — ผู้ใช้สั่ง 2026-12-06)
  if ((p.characterId || (p.character && p.character.id)) === "ice_spike") return "/characters/ice_spike/ice_spike_model2.webp"; // Ice Spike: ภาพตัวเต็ม (ผู้ใช้ส่งใหม่ 2026-12-14 — ภาพเดิม 2026-12-08 สำรองใน C:\Echo-media-backup)
  return null;
}
