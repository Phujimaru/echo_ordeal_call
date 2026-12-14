// สกิลที่ทำความเสียหาย = ต้องทิ้งการ์ด 1 ใบ (ระบบการ์ดใหม่ — ผู้ใช้สั่ง 2026-12-03) · server/skills.js อ่านตารางนี้
//  ค่า: true/false หรือ (p, opts) => boolean · ทุกตัวละครที่เล่นได้ต้องมีครบ 3 ช่อง (tests/strike-skills.test.js)
//  นับเฉพาะความเสียหายตรงของสกิลนั้นเอง (โดนพื้นที่/ยิง/พุ่งชน — รวมท่าที่ยิงช้า เช่นชาร์จแล้วยิงเทิร์นหลัง)
//  ไม่นับ: ติดสถานะ/ดีบัฟล้วน · บัฟ · ฟื้นฟู · อัญเชิญ · วางของ/กับดักที่โดนทีหลัง · เดิน · แปลงร่าง · เสริมตีปกติครั้งถัดไป
//  ฟังก์ชันอ่านสถานะบน p แบบเดียวกับโค้ดตัวละคร (p.characterId เปลี่ยนตามร่างที่ Echo สวม — ตารางนี้จึงใช้กับ Echo ได้ด้วย)

// ร่าง/โหมดที่เปลี่ยนผลของช่องสกิล — require ฝั่ง server แบบ lazy (กัน require วน)

module.exports = {
  muimi: {
    basic: false, // เสบียงฉุกเฉิน — ฟื้นฟู
    secondary: true, // หายไปซะ — พุ่งผ่านศัตรู = ตี (พุ่งตามทิศ ยังไม่รู้เป้า = ถือว่าทำความเสียหายได้)
    ultimate: true, // คลื่นดาบสะบั้น 5×3
  },
  ice_spike: {
    basic: false, // ธารน้ำแข็ง
    secondary: false, // วางหนามน้ำแข็ง (ชนหนามทีหลัง)
    ultimate: false, // Ice Surge — บัฟสนาม
  },
  gyro_zeppeli: {
    basic: true, // ลูกเหล็กวิ่งกลับ — ศัตรูบนเส้นเสียหาย 1
    secondary: true, // วิชาลับไจโร
    ultimate: false, // การหมุนที่สมบูรณ์แบบ — เสริมตีปกติครั้งถัดไป
  },
  diego_alt: {
    basic: (p, opts) => !!opts && (opts.form === "knife" || opts.form === "match"), // มีด = ดาเมจ · ไม้ขีดไฟ = ระเบิดน้ำมันได้ · ถังน้ำมัน/ตาข่าย/ปฐมพยาบาล = ไม่
    secondary: true, // ปืนลูกโม่
    ultimate: (p) => !!(p.diego && p.diego.stopping), // ในตาหยุดเวลา = เป็นไปดั่งกลอุบาย (พุ่งชน) · ปกติ = เดอะเวิลด์ (ตั้งท่า)
  },
  diego_dino: {
    basic: (p) => !!(p.dino && p.dino.form === "dino"), // ร่างไดโนเสาร์: ว๊ากกก (พุ่งชน) · ร่างคน: อย่ามาดูถูกกันนะ (ฟื้นฟู)
    secondary: (p) => !!(p.dino && p.dino.form === "dino"), // ร่างไดโนเสาร์: อ๊ากกก (กระโจน) · ร่างคน: เข้าร่วมเผ่าพันธุ์ (ควบคุมเป้า)
    ultimate: true, // ฝูงไดโนเสาร์ / ย่ำกระหม่อม
  },
  dio_brando: {
    basic: true, // Throwing knife
    secondary: true, // Stand (SHINEI! / MUDAMUDA)
    ultimate: (p) => !!(p.dio && p.dio.stopping), // ในร่างหยุดเวลา = Road Roller · ปกติ = เข้าร่างหยุดเวลา
  },
  echo: {
    basic: false, // ไดอารี่ความทรงจำ — สวมร่าง
    secondary: false,
    ultimate: false,
  },
  kate: {
    basic: false, // กระจกเงา — สลับตัว / ฟื้นคืนชีพ
    secondary: false, // แส้ (ดึงพุ่ง ไม่มีดาเมจ) / ดาบเขม่า / ปีกเขม่า
    ultimate: true, // ระบำเขม่า — ศัตรูข้างในเสียหาย 1 ทันที
  },
  emiliko: {
    basic: false, // กระจกเงา
    secondary: false, // สลับอาวุธ
    ultimate: true, // ร่าเริงสุดๆ
  },
  fern: {
    basic: false, // ร่ายต่อเนื่อง — ตีปกติเพิ่ม
    secondary: false, // เพิ่มระยะ — ตีปกติครั้งถัดไป
    ultimate: false, // ซ่อนเร้นมานา
  },
  celine: {
    basic: false, // คฑา: เยียวยา/กีดกัน/เคลื่อนย้าย/รังสรรค์
    secondary: true, // ร่ายเวท (ผู้ใช้ 2026-12-09) — ดาเมจ 1 ใส่ศัตรูในรัศมี · ใช้การ์ดประจำตา · ปัดได้
    ultimate: false, // ราชาดอกไม้ — บัฟ
  },
  kensaki_kazuma: {
    basic: false, // แปลงร่าง / Evolution
    secondary: false, // เลือกการ์ดใส่กอง
    ultimate: (p) => { // Rouze: Lightning Sonic / Four Card / Royal Straight Flush ตีทันที · สูตรอื่น/ไม่ครบสูตร = เสริมตีปกติครั้งถัดไป
      const c = p.kazuma && p.kazuma.combo;
      return c === "sonic" || c === "four" || c === "royal";
    },
  },
  trafalgar_law: {
    basic: false, // Room
    secondary: (p, opts) => !!opts && (opts.form === "takt" || opts.form === "throw"), // Takt / โยนสิ่งของ = ดาเมจ · Shambles/Shamble = สลับ
    ultimate: false, // Gamma Knife / Mess — เสริมตีปกติครั้งถัดไป
  },
  giorno_giovanna: {
    basic: (p, opts) => !!opts && opts.form === "shot", // กระสุนแห่งชีวิต (ร่าง Requiem) · สละไอเทม = ฟื้นฟู
    secondary: false, // ต้นตอแห่งชีวิต (สะท้อน) / จงกำเนิดใหม่ (ต้นไม้ · ตรึง)
    ultimate: (p) => !!(p.giorno && p.giorno.requiem), // Requiem = พุ่งชน · ปกติ = Muda (เสริมตีปกติครั้งถัดไป)
  },
  roland: {
    basic: true, // BS Page — การ์ดอาวุธ
    secondary: false, // Emotion skill — บัฟ
    ultimate: true, // Furioso
  },
  midoriya_izuku: {
    basic: true, // Smash ทุกแบบ
    secondary: false, // Full Cowl
    ultimate: false, // ไม่มี
  },
  master: {
    basic: true, // Twin Sword Slam
    secondary: true, // Knockdown Slash
    ultimate: true, // Smite
  },
  foxy: {
    basic: true, // ขอสักทีนะ ที่หน้า — พุ่งชน
    secondary: false,
    ultimate: false,
  },
  naruhodo_ryuichi: {
    basic: false, // แลกข้อมูล
    secondary: false, // สืบสวน
    ultimate: true, // เริ่มการไต่สวน — มีความผิด = จำเลย −9
  },
  armstrong: {
    basic: false, // ขอสักหมัดเถอะ — ตั้งท่าสวนกลับ
    secondary: false, // Nanomachines — บัฟ
    ultimate: true, // ไปคุยกับรากมะม่วง
  },
  joshua_rosfield: {
    basic: (p) => !(p.joshua && p.joshua.form === "bird"), // เพื่อปกป้องทุกคน (กรวย) · ร่างคืนชีพนกเพลิง (form bird) = เพลิงแห่งชีวิต (ฟื้นฟู)
    secondary: (p) => !!(p.joshua && p.joshua.form === "bird"), // ร่างคืนชีพนกเพลิง = เพลิงนรก · ปกติ = พรของนกเพลิง (ฟื้นฟู)
    ultimate: false, // สวมร่างนกเพลิง — ลุกไหม้ + คราบไฟ (สถานะ)
  },
  ophy: {
    basic: false, // ปรุงยา (ผิดสูตรระเบิดเป็นอุบัติเหตุ)
    secondary: false, // Lock in — สวนกลับ
    ultimate: false, // calculated — ปลดยิงยา
  },
  chaika: {
    basic: false, // ประจำตำแหน่งกันโดะ — สลับท่า (ยิงด้วยตีปกติ)
    secondary: false, // ร่ายเวทย์ — บรรจุกระสุน (ยิงด้วยตีปกติ = ทิ้งการ์ดตอนยิง)
    ultimate: false, // ลังเพลิง — สร้างกระสุน
  },
  bamboo_kim: {
    basic: true, // ชักดาบ / แทงหมุด — พุ่งชนแล้วทอยแข่ง (แพ้ก็ยังทำดาเมจ)
    secondary: false, // ฟาดฟันลง — ตั้งท่าสวนกลับ
    ultimate: true, // เฉือนเนื้อหนังมังสา / ผ่าอัฐิศัตรู
  },
  kyoichiro_yozakura: {
    basic: false, // อุ้งเท้าปีศาจ — พุ่ง (ไม่มีดาเมจ)
    secondary: false, // ไยแมงมุมเหล็ก — วางลวด (ดีดทีหลัง)
    ultimate: true, // ได้เวลาเลิกงานสักที — รวบลวด ดาเมจเส้นละ 1 (ปัดได้รายคน)
  },
  tokisaki_kurumi: {
    basic: false, // ไม่มีช่อง
    secondary: false, // ซาฟคิเอล — บัฟ/ดีบัฟ/ย้อนเวลา (Gimmel เร่งดาเมจต่อเนื่องที่มีอยู่ ไม่ใช่ดาเมจจากสกิล)
    ultimate: false, // ไม่มีช่อง
  },
};
