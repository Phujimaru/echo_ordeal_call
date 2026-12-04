// ============================================================
//  TRANSFORMS — ตาราง cutscene metadata ต่อสถานะ (data ล้วนๆ ไม่มี logic)
//  server/constants.js require แล้วเรียก factory นี้ครั้งเดียว → TRANSFORMS (ใช้ร่วมกันทั้ง server/)
//  path รูป/วีดีโอดึงจากโมดูลตัวละคร/ระบบ (เช่น IMG ของมุยมิ) กันค่าซ้ำสองที่
//
//  afterReveal = เล่นหลังเปิดไพ่ (ท่าไม้ตาย) | ntd/beat เล่นตอน trigger (โดนโจมตี/เลือดต่ำ)
//  voice = เสียงพากย์เล่นต่อเมื่อวีดีโอจบ | music = เพลงสกิลที่ค้างหลัง cutscene
// ============================================================
const muimiImg = require("./muimi").IMG;   // มุยมิ: ใช้ path รูปจาก hook กลาง
const sora = require("./sora_otosumi"); // โซระ: คลิปแปลงร่าง / Mouse Separade / ชน
const dio = require("./dio_brando"); // ดิโอ: BloodStack 6 / Last Stand เริ่ม + แพ้ / Road Roller
const diego = require("./diego_alt"); // ดิเอโก้: เป็นไปดั่งกลอุบาย intro (ทุกครั้งที่พุ่ง) / final (ทุกครั้งที่ชน)
const celine = require("./celine"); // เซลิน: คลิปคริก่อนฉากตี (สายดาบ/สายเวท) · การ์ดท่าไม้ตาย
const kazuma = require("./kensaki_kazuma"); // เคนซากิ คาซุมะ: แปลงร่าง (ครั้งแรกต่อเกม) · มือเปล่าติดคริ (ก่อนฉากตี) · ท่า Lightning 3 แบบ (ตอนโดน)
const roland = require("./roland"); // โรลันด์: Furioso — คลิปผู้ใช้
const law = require("./trafalgar_law"); // ทราฟาก้า ลอว์: เปิด Room ครั้งแรกต่อเกม · Gamma Knife / Mess (ตีเสริมโดน) · Counter Shock — คลิปผู้ใช้ทุกตัว
const foxy = require("./foxy"); // ฟ็อกซี่: ตีปกติ (พื้นใส) / สมองเต็ม / เข้ากลางคืน
const freddy = require("./freddy_fazbear"); // เฟรดดี้ ฟาซแบร์: จัมป์สแกร์ (ชนะมินิเกมประตู)
const gio = require("./giorno_giovanna"); // โจรุโน่: คลิปท่าไม้ตาย/คริเล่นทุกครั้ง · ต้นไม้/เศษเดนมนุษย์ครั้งเดียว
const arm = require("./armstrong"); // อาร์มสตรอง: ทุกคลิปเล่นทุกครั้ง ยกเว้นเปิดนาโน (ครั้งแรกของเกม — triggerCutscene) · ผู้ใช้ 2026-11-21
const joshua = require("./joshua_rosfield"); // โจชัว รอสฟิลด์: สวมร่างนกเพลิง ทุกครั้งที่กด (ผู้ใช้ 2026-11-23)
const midoriya = require("./midoriya_izuku"); // มิโดริยะ อิซึคุ: Smash 4 แบบทุกครั้ง · 1,000,000% ครั้งแรกของแมตช์
const vergil = require("./vergil"); // เวอจิล: Judgment Cut End (ท่อนพุ่งพื้นใส → เต็มจอ) ทุกครั้ง · I am the storm ครั้งแรกของแมตช์
const dino = require("./diego_dino"); // ดิเอโก้ อสูรกายดึกดำบรรพ์: ทุกคลิปทุกครั้ง (GRID_PLAN §7.36)
const obv = require("./oberon_vortigern"); // โอเบรอน (วอร์ติเกิร์น): Lie Like Vortigern ทุกครั้ง (สุ่ม 2 เวอร์ชัน — ผู้ใช้ส่ง 2026-11-27)
const inui = require("./inui_takumi"); // อินุอิ ทาคุมิ: แปลงร่างครั้งแรกต่อเกม · คลิปอื่นเล่นทุกครั้ง
const chaika = require("./chaika"); // ไจกะ: ตั้งปืน + start ของกระสุน = ครั้งแรกของเกม · shoot ทุกครั้งที่ยิง · hit ทุกครั้งที่โดน (ผู้ใช้ 2026-12-03)

module.exports = function buildTransforms() {
  return {
    // มุยมิ: ครั้งแรกเล่นคลิปเต็ม 23.803 วิ ครั้งถัดไปเล่นคลิปสั้น 11.078 วิ
    // ปัดขึ้นเผื่อเวลาตัดฉากเพื่อให้วิดีโอเล่นจบครบ และ queueCutscene ทำให้เล่นทุกครั้งที่กด
    muimiUltimateFull:  { img: muimiImg.skill3, video: "/characters/muimi/muimi_skill3.mp4",       title: "ดาบสะบั้นหอคอยสวรรค์", label: "ปล่อยท่าไม้ตาย", seconds: 24, music: "muimi", afterReveal: false },
    muimiUltimateShort: { img: muimiImg.skill3, video: "/characters/muimi/muimi_skill3_short.mp4", title: "ดาบสะบั้นหอคอยสวรรค์", label: "ปล่อยท่าไม้ตาย", seconds: 12, music: "muimi", afterReveal: false },
    // โซระ โอโตสุมิ — แปลงร่าง/ท่าไม้ตายเล่นครั้งแรกต่อเกม · คลิปชนเล่นทุกครั้งที่ชนโดน (sora_otosumi.js คิวเอง)
    //  ความยาวจริง 20.37 / 11.70 / 8.33 วิ ปัดขึ้น
    soraTransform: { img: sora.IMG.myth,   video: sora.VIDEO.transform, title: "Kamen Rider My-Th", label: "แปลงร่าง", seconds: 21, music: null, afterReveal: false },
    soraUlt:       { img: sora.IMG.skill3, video: sora.VIDEO.ult,       title: "Mouse Separade",    label: "ปล่อยท่าไม้ตาย", seconds: 13, music: null, afterReveal: false },
    soraHit:       { img: sora.IMG.skill3, video: sora.VIDEO.hit,       title: "Mouse Separade",    label: "พุ่งชน", seconds: 9, music: null, afterReveal: false, noIntro: true },
    // Fire Frame (seconds = ความยาวจริงปัดขึ้น) — แปลงร่าง/คลิปเปิดท่าไม้ตายครั้งแรกต่อเกม · คลิปชนทุกครั้ง
    soraFire:      { img: sora.IMG.fire,   video: sora.VIDEO.fire,      title: "Fire Frame",        label: "แปลงร่าง", seconds: 18, music: null, afterReveal: false },
    soraFireUlt:   { img: sora.IMG.fire,   video: sora.VIDEO.fireUlt,   title: "Mouse Separade",    label: "ปล่อยท่าไม้ตาย", seconds: 12, music: null, afterReveal: false },
    soraFireHit:   { img: sora.IMG.fire,   video: sora.VIDEO.fireHit,   title: "Mouse Separade",    label: "พุ่งชน", seconds: 11, music: null, afterReveal: false, noIntro: true },
    // Eagle / Tutle / Orca Frame (ผู้ใช้สั่ง 2026-11-15): แปลงร่าง/คลิปเปิดท่าไม้ตาย = ครั้งแรกต่อเกม · คลิปชน + Orca Echo = ทุกครั้ง
    soraEagle:     { img: sora.IMG.eagle,    video: sora.VIDEO.eagle,    title: "Eagle Frame",    label: "แปลงร่าง", seconds: 21, music: null, afterReveal: false },
    soraEagleUlt:  { img: sora.IMG.eagleUlt, video: sora.VIDEO.eagleUlt, title: "Eagle Separade", label: "ปล่อยท่าไม้ตาย", seconds: 5, music: null, afterReveal: false },
    soraEagleHit:  { img: sora.IMG.eagleUlt, video: sora.VIDEO.eagleHit, title: "Eagle Separade", label: "พุ่งชน", seconds: 7, music: null, afterReveal: false, noIntro: true },
    soraTutle:     { img: sora.IMG.tutle,    video: sora.VIDEO.tutle,    title: "Tutle Frame",    label: "แปลงร่าง", seconds: 20, music: null, afterReveal: false },
    soraTutleUlt:  { img: sora.IMG.tutleUlt, video: sora.VIDEO.tutleUlt, title: "Tutle Separade", label: "ปล่อยท่าไม้ตาย", seconds: 12, music: null, afterReveal: false },
    soraTutleHit:  { img: sora.IMG.tutleUlt, video: sora.VIDEO.tutleHit, title: "Tutle Separade", label: "โจมตี", seconds: 16, music: null, afterReveal: false, noIntro: true },
    soraOrca:      { img: sora.IMG.orca,     video: sora.VIDEO.orca,     title: "Orca Frame",     label: "แปลงร่าง", seconds: 18, music: null, afterReveal: false },
    soraOrcaUlt:   { img: sora.IMG.orcaUlt,  video: sora.VIDEO.orcaUlt,  title: "Orca Separade",  label: "ปล่อยท่าไม้ตาย", seconds: 3, music: null, afterReveal: false },
    soraOrcaHit:   { img: sora.IMG.orcaUlt,  video: sora.VIDEO.orcaHit,  title: "Orca Separade",  label: "พุ่งชน", seconds: 15, music: null, afterReveal: false, noIntro: true },
    soraOrcaEcho:  { img: sora.IMG.orcaEcho, video: sora.VIDEO.orcaEcho, title: "Orca Echo",      label: "สกิลรอง", seconds: 6, music: null, afterReveal: false, noIntro: true },
    // ดิเอโก้ แบรนโด (โลกคู่ขนาน) — เป็นไปดั่งกลอุบาย: intro ทุกครั้งก่อนพุ่ง · final ทุกครั้งที่ชน (ผู้ใช้สั่ง 2026-10-20) · ความยาวจริง 1.17 / 5.43 วิ
    dioBlood6: { img: dio.IMG.base, video: dio.VIDEO.blood6, title: "ดิโอ", label: "BloodStack 6", seconds: 8, music: null, afterReveal: false, noIntro: true },
    dioLastStand: { img: dio.IMG.base, video: dio.VIDEO.last, title: "Last Stand", label: "Last Stand", seconds: 7, music: null, afterReveal: false, noIntro: true },
    dioLastStandFail: { img: dio.IMG.base, video: dio.VIDEO.lastFail, title: "Last Stand", label: "Last Stand", seconds: 8, music: null, afterReveal: false, noIntro: true },
    dioRoadRoller: { img: dio.IMG.roller, video: dio.VIDEO.roller, title: "Road Roller", label: "ท่าไม้ตาย", seconds: 5, music: null, afterReveal: false, noIntro: true },
    diegoPlotIntro: { img: diego.IMG.plot, video: diego.VIDEO.intro, title: "เป็นไปดั่งกลอุบาย", label: "ปล่อยท่าไม้ตาย", seconds: 2, music: null, afterReveal: false, noIntro: true },
    diegoPlotFinal: { img: diego.IMG.plot, video: diego.VIDEO.final, title: "เป็นไปดั่งกลอุบาย", label: "พุ่งชน", seconds: 6, music: null, afterReveal: false, noIntro: true },
    // เซลิน — ตีปกติติดคริ = คลิปคริตามสายอาวุธก่อนฉากตีทุกครั้ง (ความยาวจริง 2.47 / 3.37 วิ) · ท่าไม้ตาย = การ์ดแจ้งเตือน (ไม่มีคลิป)
    celineCritSword: { img: celine.IMG.base, video: celine.VIDEO.critSword, title: "คริติคอล", label: "องค์หญิงดอกไม้ เซลิน", seconds: 2.6, music: null, afterReveal: false, noIntro: true },
    celineCritMage: { img: celine.IMG.base, video: celine.VIDEO.critMage, title: "คริติคอล", label: "องค์หญิงดอกไม้ เซลิน", seconds: 3.5, music: null, afterReveal: false, noIntro: true },
    celineUlt: { img: celine.IMG.skill3, video: null, title: "สวนดอกไม้ของฉัน", label: "ราชาดอกไม้", seconds: 0, music: null, afterReveal: false },
    // เคนซากิ คาซุมะ — ทุกครั้ง · ความยาวจริง 2.03 / 14.74 / 6.0 / 20.57 วิ ปัดขึ้น
    kazumaHenshin: { img: kazuma.IMG.blade,      video: kazuma.VIDEO.henshin,        title: "Kamen Rider Blade", label: "แปลงร่าง",        seconds: 13.5, music: null, afterReveal: false },
    kazumaCrit:  { img: kazuma.IMG.blade,        video: kazuma.VIDEO.crit,           title: "คริติคอล",        label: "เคนซากิ คาซุมะ", seconds: 2.1, music: null, afterReveal: false, noIntro: true },
    kazumaBlast: { img: kazuma.IMG.ult("blast"), video: kazuma.VIDEO.combo("blast"), title: "Lightning Blast", label: "ปล่อยท่าไม้ตาย", seconds: 15, music: null, afterReveal: false },
    kazumaSlash: { img: kazuma.IMG.ult("slash"), video: kazuma.VIDEO.combo("slash"), title: "Lightning Slash", label: "ปล่อยท่าไม้ตาย", seconds: 6.1, music: null, afterReveal: false },
    // ทราฟาก้า ลอว์ — Room ครั้งแรกต่อเกม · Gamma Knife / Mess / Counter Shock ทุกครั้ง · ความยาวจริง 4.97 / 9.23 / 6.73 / 3.07 วิ ปัดขึ้น
    lawRoom:  { img: law.IMG.room,  video: law.VIDEO.room,  title: "ROOM",          label: "ทราฟาก้า ลอว์",   seconds: 5.0, music: null, afterReveal: false },
    lawGamma: { img: law.IMG.ult, video: law.VIDEO.gamma, title: "Gamma Knife",   label: "ปล่อยท่าไม้ตาย", seconds: 9.3, music: null, afterReveal: false },
    lawMess:  { img: law.IMG.mess,  video: law.VIDEO.mess,  title: "Mess",          label: "ปล่อยท่าไม้ตาย", seconds: 6.8, music: null, afterReveal: false },
    rolandFurioso: { img: roland.IMG.furioso, video: roland.VIDEO.furioso, title: "Furioso", label: "ปล่อยท่าไม้ตาย", seconds: 9.9, music: null, afterReveal: false },
    lawShock: { img: law.IMG.base,  video: law.VIDEO.shock, title: "Counter Shock", label: "ทราฟาก้า ลอว์",   seconds: 3.1, music: null, afterReveal: false, noIntro: true },
    kazumaSonic: { img: kazuma.IMG.ult("sonic"), video: kazuma.VIDEO.combo("sonic"), title: "Lightning Sonic", label: "ปล่อยท่าไม้ตาย", seconds: 20.6, music: null, afterReveal: false },
    kazumaKing: { img: kazuma.IMG.king, video: kazuma.VIDEO.king, title: "ร่างคิง", label: "แปลงร่าง", seconds: 20.3, music: null, afterReveal: false },
    kazumaDeform: { img: kazuma.IMG.base, video: kazuma.VIDEO.deform, title: "เคนซากิ คาซุมะ", label: "คืนร่าง", seconds: 8.7, music: null, afterReveal: false },
    kazumaStraight: { img: kazuma.IMG.ult("straight"), video: kazuma.VIDEO.straight, title: "Straight Flush", label: "ปล่อยท่าไม้ตาย", seconds: 15.7, music: null, afterReveal: false },
    kazumaFour: { img: kazuma.IMG.ult("four"), video: kazuma.VIDEO.four, title: "Four Card", label: "ปล่อยท่าไม้ตาย", seconds: 21.1, music: null, afterReveal: false },
    kazumaRoyal: { img: kazuma.IMG.ult("royal"), video: kazuma.VIDEO.royal, title: "Royal Straight Flush", label: "ปล่อยท่าไม้ตาย", seconds: 13, music: null, afterReveal: false },
    // ---------- นกหวีดอัญเชิญมนต์อสูรเทพ (server/whistle.js — ช่องพิเศษที่ 6 ของกระเป๋า) ----------
    //  เต็มจอทุกครั้งที่เป่าติด · ผลลงหลังคลิป · ความยาวจริง 24.23 / 25.03 / 26.13 / 21.30 วิ ปัดขึ้น
    divineCrossWinds:   { img: "/item/divine_whistle/cross_winds.webp",   video: "/item/divine_whistle/cross_winds.mp4",   title: "CROSS WINDS",   label: "นกหวีดอัญเชิญมนต์อสูรเทพ", seconds: 25, music: null, afterReveal: false },
    divineTsunami:      { img: "/item/divine_whistle/tsunami.webp",       video: "/item/divine_whistle/tsunami.mp4",       title: "TSUNAMI",       label: "นกหวีดอัญเชิญมนต์อสูรเทพ", seconds: 26, music: null, afterReveal: false },
    divineDiamondDust:  { img: "/item/divine_whistle/diamond_dust.webp",  video: "/item/divine_whistle/diamond_dust.mp4",  title: "DIAMOND DUST",  label: "นกหวีดอัญเชิญมนต์อสูรเทพ", seconds: 27, music: null, afterReveal: false },
    divineJudgmentBolt: { img: "/item/divine_whistle/judgment_bolt.webp", video: "/item/divine_whistle/judgment_bolt.mp4", title: "JUDGMENT BOLT", label: "นกหวีดอัญเชิญมนต์อสูรเทพ", seconds: 22, music: null, afterReveal: false },
    // โจรุโน่ โจวาน่า — ความยาวจริง (ffprobe) 4.33 / 32.23 / 9.77 / 9.13 วิ ปัดขึ้น
    gioCrit: { img: gio.IMG.base, video: gio.VIDEO.crit, title: "GOLD EXPERIENCE", label: "คริติคอล", seconds: 4.8, music: null, afterReveal: false },
    gioPassive2: { img: gio.IMG.base, video: gio.VIDEO.passive2, title: "เศษเดนมนุษย์อย่างแกน่ะ…", label: "โจรุโน่ โจวาน่า", seconds: 32.7, music: null, afterReveal: false },
    gioTree: { img: gio.IMG.tree, video: gio.VIDEO.tree, title: "จงกำเนิดใหม่", label: "จงกำเนิดชีวิตใหม่", seconds: 10.2, music: null, afterReveal: false },
    gioArrow: { img: gio.IMG.re.arrow, video: gio.VIDEO.arrow, title: "ธนู Requiem", label: "โจรุโน่ โจวาน่า", seconds: 3.8, music: null, afterReveal: false },
    gioSuccess: { img: gio.IMG.re.cover, video: gio.VIDEO.success, title: "Gold Experience Requiem", label: "แปลงร่าง", seconds: 12.7, music: null, afterReveal: false },
    gioFail: { img: gio.IMG.re.arrow, video: gio.VIDEO.fail, title: "ธนู Requiem", label: "ตายทันที", seconds: 5.9, music: null, afterReveal: false },
    gioRewind: { img: gio.IMG.re.cover, video: gio.VIDEO.rewind, title: "นี่แหละ คือ Requiem", label: "Gold Experience Requiem", seconds: 3.6, music: null, afterReveal: false },
    gioShot: { img: gio.IMG.re.skill1, video: gio.VIDEO.shot, title: "กระสุนแห่งชีวิต", label: "ชีวิตทดแทน", seconds: 2.9, music: null, afterReveal: false },
    gioReUlt: { img: gio.IMG.re.skill3, video: gio.VIDEO.reUlt, title: "ขอให้ไปสู่ภพภูมิที่ดี", label: "Gold Experience Requiem", seconds: 11, music: null, afterReveal: false },
    gioReCrit: { img: gio.IMG.re.cover, video: gio.VIDEO.reCrit, title: "GOLD EXPERIENCE REQUIEM", label: "คริติคอล", seconds: 5.5, music: null, afterReveal: false },
    gioMuda: { img: gio.IMG.skill3, video: gio.VIDEO.muda, title: "Muda!!!!!!!", label: "โจรุโน่ โจวาน่า", seconds: 9.6, music: null, afterReveal: false },
    // อินุอิ ทาคุมิ — ความยาวจริง (ffprobe) +0.4 วิ
    ...Object.fromEntries([
      ["open", "inui_start", inui.IMG.case, "กระเป๋า SmartBrain", "อินุอิ ทาคุมิ", 10.2],
      ["henshin", "henshin", inui.IMG.faiz, "Kamen Rider Faiz", "แปลงร่าง", 10.9],
      ["knuckle", "knuckle_mode", inui.IMG.knuckle, "Faiz_nuckle", "Kamen Rider Faiz", 7],
      ["pointer", "pointer_mode", inui.IMG.pointer, "Faiz_pointer", "Kamen Rider Faiz", 5.4],
      ["knuckleEx", "knuckle_ex_start", inui.IMG.knuckle, "Exceed Charge", "Faiz_nuckle", 8.3],
      ["pointerEx", "pointer_ex_start", inui.IMG.pointer, "Exceed Charge", "Faiz_pointer", 6.7],
      ["knuckleHit", "knuckle_ex_hit", inui.IMG.knuckle, "Exceed Charge", "Faiz_nuckle", 9.6],
      ["pointerHit", "pointer_ex_hit", inui.IMG.pointer, "Exceed Charge", "Faiz_pointer", 22.7],
      ["axel", "axel_watch", inui.IMG.axel, "Faiz Axel", "axel_watch", 12.9],
      ["startUp", "axel_start_up", inui.IMG.axel, "Start Up", "Faiz Axel", 8.8],
      ["axelCrit", "axel_crit", inui.IMG.axel, "Faiz Axel", "คริติคอล", 4.4],
      ["axelPointer", "axel_pointer_hit", inui.IMG.axel, "Faiz Axel", "คริติคอล", 13.6],
      ["timeOut", "axel_time_out", inui.IMG.faiz, "Time Out", "Faiz Axel", 6.9],
      ["timeOutIdle", "axel_time_out_no_use", inui.IMG.faiz, "Time Out", "Faiz Axel", 5.4],
    ].map(([k, v, img, title, label, seconds]) => [inui.CUT[k], { img, video: inui.VIDEO[v], title, label, seconds, music: null, afterReveal: false }])),
    // เฟรดดี้ — ความยาวจริง 1.5 วิ · ไม่มีการ์ดเปิด/ชื่อบนคลิป (ผู้ใช้สั่ง "ไม่ต้องใส่ชื่ออะไร")
    [freddy.CUT.scare]: { img: freddy.IMG.card, video: freddy.VIDEO.scare, title: "", label: "", seconds: 1.9, music: null, afterReveal: false, noIntro: true },
    // ฟ็อกซี่ — ไม่มีการ์ดเปิด/ชื่อบนคลิป (ผู้ใช้สั่ง "ไม่ต้องใส่ชื่ออะไร") · hit = คลิปพื้นใสซ้อนบนกระดาน (clear — webm VP9 alpha)
    [foxy.CUT.hit]: { img: foxy.IMG.card, video: foxy.VIDEO.hit, title: "", label: "", seconds: 1.0, music: null, afterReveal: false, noIntro: true, clear: true, scale: 1.5 }, // ขยาย 1.5 เท่า (ผู้ใช้: เล็กไป)
    [foxy.CUT.brain]: { img: foxy.IMG.card, video: foxy.VIDEO.brain, title: "", label: "", seconds: 4.5, music: null, afterReveal: false, noIntro: true },
    [foxy.CUT.night]: { img: foxy.IMG.card, video: foxy.VIDEO.night, title: "", label: "", seconds: 11.0, music: null, afterReveal: false, noIntro: true },
    [freddy.CUT.night]: { img: freddy.IMG.card, video: freddy.VIDEO.night, title: "", label: "", seconds: 1.4, music: null, afterReveal: false, noIntro: true },
    [joshua.CUT.ultimate]: { img: joshua.IMG.ultimate, video: joshua.VIDEO.ultimate, title: "สวมร่างนกเพลิง", label: "ปล่อยท่าไม้ตาย", seconds: joshua.CLIP_SEC.ultimate, music: null, afterReveal: false },
    [joshua.CUT.rebirth]: { img: joshua.IMG.phoenix, video: joshua.VIDEO.rebirth, title: "นกเพลิงอมตะ", label: "เกิดใหม่", seconds: joshua.CLIP_SEC.rebirth, music: null, afterReveal: false },
    [joshua.CUT.hellsong]: { img: joshua.IMG.phoenix, video: joshua.VIDEO.hellsong, title: "เพลิงนรก", label: "ปล่อยสกิล", seconds: joshua.CLIP_SEC.hellsong, music: null, afterReveal: false },
    [midoriya.CUT.smash]: { img: midoriya.IMG.smash, video: midoriya.VIDEO.smash, title: midoriya.FORMS.smash.name, label: "ปล่อยสกิล", seconds: midoriya.CLIP_SEC.smash, music: null, afterReveal: false },
    [midoriya.CUT.throw]: { img: midoriya.IMG.smash, video: midoriya.VIDEO.throw, title: midoriya.FORMS.throw.name, label: "ปล่อยสกิล", seconds: midoriya.CLIP_SEC.throw, music: null, afterReveal: false },
    [midoriya.CUT.detroit]: { img: midoriya.IMG.smash, video: midoriya.VIDEO.detroit, title: midoriya.FORMS.detroit.name, label: "ปล่อยสกิล", seconds: midoriya.CLIP_SEC.detroit, music: null, afterReveal: false },
    [midoriya.CUT.delaware]: { img: midoriya.IMG.smash, video: midoriya.VIDEO.delaware, title: midoriya.FORMS.delaware.name, label: "ปล่อยสกิล", seconds: midoriya.CLIP_SEC.delaware, music: null, afterReveal: false },
    [midoriya.CUT.million]: { img: midoriya.IMG.smash, video: midoriya.VIDEO.million, title: midoriya.FORMS.million.name, label: "ปล่อยสกิล", seconds: midoriya.CLIP_SEC.million, music: null, afterReveal: false },
    // ดิเอโก้ อสูรกายดึกดำบรรพ์ — ความยาวจริง 3.77 / 9.30 / 3.37 / 3.03 / 1.37 วิ (ปัดขึ้น +1)
    [dino.CUT.swarm]: { img: dino.IMG.swarm, video: dino.VIDEO.swarm, title: "ฉันจะฆ่าแก", label: "ปล่อยท่าไม้ตาย", seconds: 5, music: null, afterReveal: false, noIntro: true },
    [dino.CUT.swarmHit]: { img: dino.IMG.swarm, video: dino.VIDEO.swarmHit, title: "ฉันจะฆ่าแก", label: "ปิดฉาก", seconds: 11, music: null, afterReveal: false, noIntro: true },
    [dino.CUT.transform]: { img: dino.IMG.full, video: dino.VIDEO.transform, title: "การกลายพันธุ์", label: "อสูรกายดึกดำบรรพ์", seconds: 5, music: null, afterReveal: false, noIntro: true },
    [dino.CUT.leap]: { img: dino.IMG.leap, video: dino.VIDEO.leap, title: "อ๊ากกก", label: "กระโดดขย่ำ", seconds: 5, music: null, afterReveal: false, noIntro: true },
    [dino.CUT.stomp]: { img: dino.IMG.stomp, video: dino.VIDEO.stomp, title: "ย่ำกระหม่อม", label: "ปล่อยท่าไม้ตาย", seconds: 3, music: null, afterReveal: false, noIntro: true },
    // อาร์มสตรอง (GRID_PLAN §7.39) — ความยาวจริง counter 9.77 · nano 11.5 · smoke 4.07 · ult 3.0/11.93/7.5 · guard 7.0/5.43/4.9/7.37 วิ
    ...Object.fromEntries([
      ["counter", arm.IMG.basic, "", "", true], // ไม่ขึ้นชื่อ: พุ่งไปต่อย · บุหรี่ · ฉากป้องกันทั้งชุด (ผู้ใช้ 2026-11-21)
      ["nano", arm.IMG.nano, arm.NAME.nano, arm.NAME.secondary, false],
      ["smoke", arm.IMG.smoke, "", "", true],
      ["ultStart", arm.IMG.ult, arm.NAME.ult, "ปล่อยท่าไม้ตาย", false],
      ["ultMash", arm.IMG.ult, arm.NAME.ult, "ปล่อยท่าไม้ตาย", true],
      ["ultEnd", arm.IMG.ult, arm.NAME.ult, "ปล่อยท่าไม้ตาย", true],
      ["guardStart", arm.IMG.nano, "", "", true],
      ["guardMash", arm.IMG.nano, "", "", true],
      ["guardHit", arm.IMG.nano, "", "", true],
      ["guardBlock", arm.IMG.nano, "", "", true],
      ["counterRun", arm.IMG.basic, "", "", true],
    ].map(([k, img, title, label, noIntro]) => [arm.CUT[k], { img, video: arm.VIDEO[k], title, label, seconds: arm.CLIP_SEC[k], music: null, afterReveal: false, ...(noIntro ? { noIntro: true } : {}), ...(k === "counterRun" ? { clear: true } : {}) }])), // ท่อนวิ่งพื้นใส (webm alpha) ซ้อนบนกระดาน
    [vergil.CUT.dash]: { img: vergil.IMG.card, video: vergil.VIDEO.dash, title: "", label: "", seconds: vergil.CLIP_SEC.dash, music: null, afterReveal: false, noIntro: true, clear: true },
    [vergil.CUT.jce]: { img: vergil.IMG.card, video: vergil.VIDEO.jce, title: "", label: "", seconds: vergil.CLIP_SEC.jce, music: null, afterReveal: false, noIntro: true, noFlash: true },
    [vergil.CUT.storm]: { img: vergil.IMG.card, video: vergil.VIDEO.storm, title: "", label: "", seconds: vergil.CLIP_SEC.storm, music: null, afterReveal: false, noIntro: true, noFlash: true },
    [vergil.CUT.duel]: { img: vergil.IMG.card, video: vergil.VIDEO.duel, title: "", label: "", seconds: vergil.CLIP_SEC.duel, music: null, afterReveal: false, noIntro: true, noFlash: true }, // พายุไม่หยุด (ครั้งแรกของแมตช์ · ไม่มีชื่อ — ผู้ใช้สั่ง)
    // โอเบรอน (วอร์ติเกิร์น) — ความยาวจริง (ffprobe) 19.9 วิ · ชื่อท่าอยู่ในคลิปแล้ว
    [obv.CUT.lieViolent]: { img: obv.IMG.lie, video: obv.VIDEO.lieViolent, title: "", label: "", seconds: obv.CLIP_SEC, music: null, afterReveal: false, noIntro: true },
    [obv.CUT.lieCold]: { img: obv.IMG.lie, video: obv.VIDEO.lieCold, title: "", label: "", seconds: obv.CLIP_SEC, music: null, afterReveal: false, noIntro: true },
    [obv.CUT.field]: { img: obv.IMG.field, video: obv.VIDEO.field, title: "", label: "", seconds: obv.CLIP_SECS.field, music: null, afterReveal: false, noIntro: true },
    [obv.CUT.molt]: { img: obv.IMG.base, video: obv.VIDEO.molt, title: "", label: "", seconds: obv.CLIP_SECS.molt, music: null, afterReveal: false, noIntro: true },
    // ไจกะ ทราบัน (GRID_PLAN §7.48) — ความยาวจริงปัดขึ้น (chaika.CLIP_SEC) · ไฟล์ผู้ใช้ ≤ 4.9 Mbps ไม่ต้องบีบ
    ...Object.fromEntries(Object.keys(chaika.CLIP_SEC).map((k) => {
      const [b, part] = k.split("_");
      // ตั้งปืน / เปลี่ยนโหมดอาวุธสังหารเทพ / ตายจากแรงสะท้อนกระสุนเทพ (ผู้ใช้ 2026-12-04) · ที่เหลือ = คลิปกระสุน
      const SPECIAL = {
        stance: { img: chaika.IMG.basic, title: "ประจำตำแหน่งกันโดะ", label: "ปล่อยสกิล", noIntro: false },
        god: { img: chaika.IMG.secondaryGod, title: "อาวุธสังหารเทพ", label: "เปลี่ยนโหมด", noIntro: false },
        death: { img: chaika.IMG.base, title: "", label: "", noIntro: true }, // ไม่มีชื่อบนคลิป (ผู้ใช้ 2026-12-04)
      };
      const sp = SPECIAL[k];
      if (sp) return [chaika.CUT[k], { img: sp.img, video: chaika.VIDEO[k], title: sp.title, label: sp.label, seconds: chaika.CLIP_SEC[k], music: null, afterReveal: false, noIntro: sp.noIntro }];
      const title = chaika.BULLETS[b].name;
      return [chaika.CUT[k], { img: chaika.BULLETS[b].god ? chaika.IMG.secondaryGod : chaika.IMG.secondary, video: chaika.VIDEO[k], title, label: part === "hit" ? "โดน" : "ยิง", seconds: chaika.CLIP_SEC[k], music: null, afterReveal: false, noIntro: part !== "start" }];
    })),
  };
};
