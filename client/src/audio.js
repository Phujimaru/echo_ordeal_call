// ============================================================
//  ระบบเสียง ECHO + master volume
//  - ทุกแหล่งเสียง (เพลง/เอฟเฟกต์/วีดีโอ/ลูป) ผ่าน masterGain() ตัวเดียวกัน สัดส่วนความดังจึงคงที่ทุกตำแหน่งหลอด
//  - เพลงเล่นต่อจากจุดเดิมเฉพาะ "ในแมตช์เดียวกัน" — เริ่มเกมใหม่รีเซ็ตทั้งหมด (resetMusicPositions)
//  - เพลงสกิล/ท่าไม้ตาย: ส่ง seq มาด้วย ถ้า seq เปลี่ยน (เปิดท่าใหม่ / ถูกทับด้วยเพลงเดียวกัน
//    ของอีกคน) เพลงจะเริ่มใหม่จากต้น
// ============================================================

const FILES = {
  // (เสียงพากย์ฮาคุโนะ hakuno_v_m01–m21 / f01–f20 เติมท้ายตาราง — ดูใต้ FILES)
  main_home: "/theme_song/main_home_4.0.mp3",
  // ECHO 5.1 ORDEAL CALL: main5 = ตั้งแต่เปิดโปรแกรมจนเข้าห้องรอ · lobby5 = ห้องรอ → โหวตโหมด → ฉากเปิดตัว (จนเข้าด่าน)
  main5: "/theme_song/main5.0.mp3",
  lobby5: "/theme_song/lobby5.0.mp3",
  new_morning: "/theme_song/day_4.0.mp3",    // เพลงช่วงกลางวัน
  new_night: "/theme_song/night_4.0.mp3",    // เพลงช่วงกลางคืน
  battle_phase: "/theme_song/battle_phase.mp3", // เพลงเฉพาะช่วงโจมตี — เริ่มใหม่ทุกครั้งที่เข้าช่วง
  // การเดินทาง 7 ภูมิภาค (โหมดสงครามทั่วไป): เพลงสนามแยกกลางวัน/กลางคืนต่อภูมิภาค — แทน new_morning/new_night
  //  ไฟล์ที่มีวงเล็บในชื่อ = กลางวัน · map.mp3 = เพลงระหว่างฉากแผนที่การเดินทาง
  journey_1_day: "/journey/map1/Fire Emblem Engage Faraway Holy Land (Flare).mp3",
  journey_1_night: "/journey/map1/Fire Emblem Engage Faraway Holy Land.mp3",
  journey_2_day: "/journey/map2/Fire Emblem Engage Full Bloom in the Breeze (Blossom).mp3",
  journey_2_night: "/journey/map2/Fire Emblem Engage Full Bloom in the Breeze.mp3",
  journey_3_day: "/journey/map3/Fire Emblem Engage Trial of Dawn (Heal Us).mp3",
  journey_3_night: "/journey/map3/Fire Emblem Engage Trial of Dawn.mp3",
  journey_4_day: "/journey/map4/Fire Emblem Engage Trial of the Pact (Connect Us).mp3",
  journey_4_night: "/journey/map4/Fire Emblem Engage Trial of the Pact.mp3",
  journey_5_day: "/journey/map5/Fire Emblem Engage Bright Sandstorm (Fiery).mp3",
  journey_5_night: "/journey/map5/Fire Emblem Engage Bright Sandstorm.mp3",
  journey_6_day: "/journey/map6/Fire Emblem Engage Tear Streaked (Ice).mp3",
  journey_6_night: "/journey/map6/Fire Emblem Engage Tear Streaked.mp3",
  journey_7_day: "/journey/map7/Fire Emblem Engage Distorted Flash of Light (Battle).mp3",
  journey_7_night: "/journey/map7/Fire Emblem Engage Distorted Flash of Light.mp3",
  // ด่าน Origin (การเดินทาง): เสียงบรรยากาศรายภูมิภาค กลางวัน/กลางคืน + เสียงเหตุการณ์ภูมิภาค (ผู้ใช้สั่ง 2026-11-14 · Mixkit — public/journey/sfx/LICENSE-mixkit.txt)
  amb_1_day: "/journey/sfx/amb_1_day.m4a",
  amb_1_night: "/journey/sfx/amb_1_night.m4a",
  amb_2_day: "/journey/sfx/amb_2_day.m4a",
  amb_2_night: "/journey/sfx/amb_2_night.m4a",
  amb_3_day: "/journey/sfx/amb_3_day.m4a",
  amb_3_night: "/journey/sfx/amb_3_night.m4a",
  amb_4_day: "/journey/sfx/amb_4_day.m4a",
  amb_4_night: "/journey/sfx/amb_4_night.m4a",
  amb_5_day: "/journey/sfx/amb_5_day.m4a",
  amb_5_night: "/journey/sfx/amb_5_night.m4a",
  amb_6_day: "/journey/sfx/amb_6_day.m4a",
  amb_6_night: "/journey/sfx/amb_6_night.m4a",
  amb_7_day: "/journey/sfx/amb_7_day.m4a",
  amb_7_night: "/journey/sfx/amb_7_night.m4a",
  // เสียงแทรกเป็นครั้งคราวใต้ลูปบรรยากาศ (สังเคราะห์ด้วย ffmpeg 2026-12-03 — ยังไม่ได้ฟังจริง)
  acc_3_creak: "/journey/sfx/acc_3_creak.m4a",
  acc_3_owl: "/journey/sfx/acc_3_owl.m4a",
  acc_5_wind: "/journey/sfx/acc_5_wind.m4a",
  acc_6_crack: "/journey/sfx/acc_6_crack.m4a",
  acc_6_wind: "/journey/sfx/acc_6_wind.m4a",
  acc_7_lava: "/journey/sfx/acc_7_lava.m4a",
  jr_gift: "/journey/sfx/jr_gift.m4a", jr_toll: "/journey/sfx/jr_toll.m4a", jr_heat: "/journey/sfx/jr_heat.m4a", jr_burn: "/journey/sfx/jr_burn.m4a",
  // โหมด Fodlan (GRID_PLAN §8.5 · ไฟล์จากผู้ใช้ 2026-10-27): เพลงต่อด่าน · _wx = ตอนเกิดสภาพอากาศ (ด่าน V = ออร่า)
  //  เริ่มเล่นตอนฉากเข้าด่าน (fodlan/fodlanFlight.js · FodlanTravel.jsx) · เสียงบรรยากาศแยกอยู่ fodlan/fodlanAudio.js
  eos_intro: "/eos/music/somnus.mp3", // สนาม Eos: ฉากเปิด (Somnus — ผู้ใช้ส่งมา 2026-11-10)
  eos_end: "/eos/music/omnis.mp3",    // สนาม Eos: หน้าจบเกม (Omnis Lacrima)
  // Road Trip (GRID_PLAN §8.8 · ชื่อไฟล์ตายตัว ผู้ใช้ส่งทีหลัง 2026-11-14): ยังไม่มีไฟล์ = เพลงสังเคราะห์ใน roadtrip/radio.js (setBed)
  //  ไฟล์ไหนมีจริง roadtrip/radio.js probeMusicFiles ตรวจให้ · เลือกตามเฟส/กลางคืน/ชนิดการต่อสู้ที่ audioPolicy.roadtripMusic
  //  วนทุกเพลง ยกเว้น over/intro (RT_NO_LOOP)
  rt_stop_day: "/roadtrip/music/stop_day.mp3",
  rt_stop_night: "/roadtrip/music/stop_night.mp3",
  rt_motel: "/roadtrip/music/motel.mp3",
  rt_combat_day: "/roadtrip/music/combat_day.mp3",
  rt_combat_night: "/roadtrip/music/combat_night.mp3",
  rt_onvan: "/roadtrip/music/onvan.mp3",
  rt_boss: "/roadtrip/music/boss.mp3",
  rt_boss_devilTruck: "/roadtrip/music/boss_devilTruck.mp3", // แม็กซ์ เวอร์สแตปเพน (ผู้ใช้ส่ง 2026-11-14 "Max Verstappen Song")
  rt_boss_darkKnight: "/roadtrip/music/boss_darkKnight.mp3",
  rt_boss_jormungand: "/roadtrip/music/boss_jormungand.mp3",
  rt_over: "/roadtrip/music/over.mp3",
  rt_intro: "/roadtrip/music/intro.mp3",
  fodlan_map: "/fodlan/music/map.mp3", // ฉากแผนที่ทวีป: ก่อนเข้าด่าน (ดิ่งลงโลก → แผนที่) + ระหว่างเปลี่ยนด่าน (ไฟล์ผู้ใช้ fodlanmap.mp3 ดันเป็น -11.6 LUFS)
  fodlan_1: "/fodlan/music/stage1.mp3",
  fodlan_1_wx: "/fodlan/music/stage1_wx.mp3",
  fodlan_2: "/fodlan/music/stage2.mp3",
  fodlan_2_wx: "/fodlan/music/stage2_wx.mp3",
  fodlan_3: "/fodlan/music/stage3.mp3",
  fodlan_3_wx: "/fodlan/music/stage3_wx.mp3",
  fodlan_4: "/fodlan/music/stage4.mp3",
  fodlan_4_wx: "/fodlan/music/stage4_wx.mp3",
  fodlan_5: "/fodlan/music/stage5.mp3",
  fodlan_5_wx: "/fodlan/music/stage5_wx.mp3",
  // Nautilus (GRID_PLAN §8.9 · ไฟล์จากผู้ใช้ 2026-11-19 — ไม่อยู่ใน git): ชั้น 1–4 ไม่มีเพลง (เสียงบรรยากาศ /nautilus/sfx/amb.mp3 ผ่าน fodlanAudio)
  //  nautilus_whale "To the Surface, Nautilus!" = เฉพาะตอนทาลัสซาอยู่บนกระดาน (ชั้น 1–4 · ขั้น 2) · nautilus_abyss "Genjitsu" = ชั้น 5 วนจนจบเกม
  nautilus_whale: "/nautilus/bgm.mp3",
  nautilus_abyss: "/nautilus/bgm_abyss.mp3",
  // ชั้น 1–4: เพลงประจำชั้น (ผู้ใช้ส่ง 2026-11-19 "Great Void Sea Battle I–IV") · โหมดนี้เพลงเบากว่าเสียงบรรยากาศ (ผู้ใช้สั่ง)
  nautilus_layer_7: "/nautilus/bgm_1.mp3",
  nautilus_layer_8: "/nautilus/bgm_2.mp3",
  nautilus_layer_9: "/nautilus/bgm_3.mp3",
  nautilus_layer_10: "/nautilus/bgm_4.mp3",
  nautilus_layer_11: "/nautilus/bgm_5.mp3", // ชั้น 5 "Into the Fires of War" (ผู้ใช้ 2026-11-19) · Genjitsu ย้ายไปชั้น 6
  // สนาม Colony (GRID_PLAN §8.3 · ไฟล์จากผู้ใช้): เพลงตามปล้อง I/II/III · นับถอยหลังระเบิดตัวเอง = colony_alert
  colony_1: "/colony/colony_phase1.mp3",
  colony_2: "/colony/colony_phase2.mp3",
  colony_3: "/colony/colony_phase3.mp3",
  colony_alert: "/colony/colony_alert10.mp3",
  // Moon Cell (GRID_PLAN §8.4 · ไฟล์จากผู้ใช้): เพลงธีม · เสียงเหตุการณ์สังเคราะห์ (.claude/plans/mooncell-sfx.sh) — server ยิงผ่าน engine.sfx
  moon_theme: "/mooncell/moon_cell_theme.mp3",
  // นกหวีดอัญเชิญมนต์อสูรเทพ (server/whistle.js) — Claude สังเคราะห์ (.claude/plans/divine-sfx.sh) · มนต์ดังตอนเริ่มฉากบนกระดานหลังคลิป
  divine_whistle: "/item/divine_whistle/sfx/whistle.mp3",
  divine_crossWinds: "/item/divine_whistle/sfx/crossWinds.mp3",
  divine_tsunami: "/item/divine_whistle/sfx/tsunami.mp3",
  divine_diamondDust: "/item/divine_whistle/sfx/diamondDust.mp3",
  divine_judgmentBolt: "/item/divine_whistle/sfx/judgmentBolt.mp3",
  moon_curse_hit: "/mooncell/hakuno_duo_ultimate_sound.m4a", // เสียงโจมตีท่าไม้ตายของผู้ใช้ — ดังตอนลำแสงลงหลังคลิปจบ (คลิปมีเสียงของตัวเอง ห้ามซ้อน)
  moon_pillar: "/mooncell/sfx/moon_pillar.mp3",
  moon_revive: "/mooncell/sfx/moon_revive.mp3",
  moon_warn: "/mooncell/sfx/moon_warn.mp3",
  hakuno_hit_m: "/mooncell/sfx/hakuno_hit_m.mp3",
  hakuno_hit_f: "/mooncell/sfx/hakuno_hit_f.mp3",
  // สนาม Colony: เสียงเอฟเฟกต์อีเวนต์ (Mixkit ฟรี ผู้ใช้อนุมัติ 2026-10-25 · ตัด/ปรับ -16 LUFS ด้วย .claude/plans/colony-sfx.sh) — เล่นจาก board/colony3d.js
  colony_meteor_fall: "/colony/sfx/colony_meteor_fall.mp3",
  colony_meteor_hit: "/colony/sfx/colony_meteor_hit.mp3",
  colony_wind: "/colony/sfx/colony_wind.mp3",
  colony_sucked: "/colony/sfx/colony_sucked.mp3",
  colony_beam_charge: "/colony/sfx/colony_beam_charge.mp3",
  colony_beam: "/colony/sfx/colony_beam.mp3",
  colony_capsule_fall: "/colony/sfx/colony_capsule_fall.mp3",
  colony_capsule_land: "/colony/sfx/colony_capsule_land.mp3",
  colony_drift: "/colony/sfx/colony_drift.mp3",
  colony_alarm_seal: "/colony/sfx/colony_alarm_seal.mp3",
  colony_door_slide: "/colony/sfx/colony_door_slide.mp3",
  colony_door_close: "/colony/sfx/colony_door_close.mp3",
  colony_alarm_count: "/colony/sfx/colony_alarm_count.mp3",
  colony_boom_chain: "/colony/sfx/colony_boom_chain.mp3",
  colony_glass: "/colony/sfx/colony_glass.mp3",
  colony_boom_final: "/colony/sfx/colony_boom_final.mp3",
  colony_jump: "/colony/sfx/colony_jump.mp3",
  colony_stomp: "/colony/sfx/colony_stomp.mp3",
  colony_lift: "/colony/sfx/colony_lift.mp3",
  buy_something: "/effect_sound/buy_something.mp3",
  change_cutscene: "/effect_sound/change_cutscene.mp3",
  muimi: "/overload_force/overload_force_theme.mp3",
  muimi_normal_hit: "/characters/muimi/mumi_normal_hit.mp3",
  muimi_ub_hit: "/characters/muimi/mumi_ub_hit.mp3",
  // โอเบรอน (ฤดูร้อน): เสียงตอนกดสกิลแต่ละช่อง (ส่งชื่อมากับ skillFlash)
  oberon_summer_skill1: "/characters/oberon(summer)/oberon_summer_skill1.m4a",
  oberon_summer_skill2: "/characters/oberon(summer)/oberon_summer_skill2.m4a",
  oberon_summer_skill3: "/characters/oberon(summer)/oberon_summer_skill3.m4a",
  // นักบินปริศนา (sliver_bullet): บรรจุแขนใหม่ · ยิง (ตีปกติ + Beam Magnum)
  sliver_reload: "/characters/sliver_bullet/sliver_bullet_reload_arm.m4a",
  sliver_shot: "/characters/sliver_bullet/sliver_bullet.m4a",
  // บานาจ ลิงซ์ (state.skillMusic): ยูนิคอร์น!!!! ระหว่างท่าไม้ตาย · กล่องของลาพลัสวนระหว่างกล่องอยู่บนสนาม (ไฟล์จากผู้ใช้ ปรับ -14 LUFS แล้ว)
  banagher_unicorn: "/characters/sliver_bullet/banagher_unicorn.mp3",
  laplace_box: "/characters/sliver_bullet/laplace_box.mp3",
  // บานาจ ลิงซ์: เสียงเอฟเฟกต์สังเคราะห์ด้วย ffmpeg (~-16 LUFS) — ฟันดาบ BeamSaber / พุ่ง / โล่ดูดซับ / ล่อเป้า / กล่องตก / โล่บินได้เกิด / แตก
  banagher_saber: "/characters/sliver_bullet/sfx/banagher_saber.mp3",
  banagher_dash: "/characters/sliver_bullet/sfx/banagher_dash.mp3",
  banagher_absorb: "/characters/sliver_bullet/sfx/banagher_absorb.mp3",
  banagher_absorb_hit: "/characters/sliver_bullet/sfx/banagher_absorb_hit.mp3",
  banagher_guard: "/characters/sliver_bullet/sfx/banagher_guard.mp3",
  banagher_box: "/characters/sliver_bullet/sfx/banagher_box.mp3",
  banagher_funnel: "/characters/sliver_bullet/sfx/banagher_funnel.mp3",
  banagher_break: "/characters/sliver_bullet/sfx/banagher_break.mp3",
  // โซระ โอโตสุมิ: ตีปกติมีด (ฟัน 2 ครั้ง — ครั้งแรก ~0.25 วิ ครั้งสอง ~1.0 วิ) / ปืน · สลับ My-Th Edge เป็นมีด / ปืน
  sora_hit_knife: "/characters/sora_otosumi/sora_hit_knife.m4a",
  sora_hit_gun: "/characters/sora_otosumi/sora_hit_gun.m4a",
  sora_skill2_knife: "/characters/sora_otosumi/sora_skill2_knife.m4a",
  sora_skill2_gun: "/characters/sora_otosumi/sora_skill2_gun.m4a",
  // ท่าไม้ตาย Mouse Separade บนกระดาน (Mixkit — ผู้ใช้อนุญาต 2026-10-12): หนูร้อง + ปั่นจักร (SORA_T.wheel) · พุ่งออกตัว
  sora_squeak: "/characters/sora_otosumi/sora_squeak.mp3",
  sora_wheel: "/characters/sora_otosumi/sora_wheel.mp3",
  sora_dash: "/characters/sora_otosumi/sora_dash.mp3",
  // Fire Frame: ไฟลุกต่อท้ายเสียงตี + ตอนระเบิดท่าไม้ตาย (สำเนา celine_fire_hit ในเครื่อง — ไม่ได้ดาวน์โหลดใหม่)
  sora_fire: "/characters/sora_otosumi/sora_fire.mp3",
  // Eagle / Tutle / Orca Frame (สังเคราะห์ในเครื่อง 2026-11-15 — ไม่ได้ดาวน์โหลด)
  sora_eagle_wind: "/characters/sora_otosumi/sora_eagle_wind.mp3",
  sora_eagle_dash: "/characters/sora_otosumi/sora_eagle_dash.mp3",
  sora_eagle_storm: "/characters/sora_otosumi/sora_eagle_storm.mp3",
  sora_tutle_throw: "/characters/sora_otosumi/sora_tutle_throw.mp3",
  sora_tutle_land: "/characters/sora_otosumi/sora_tutle_land.mp3",
  sora_tutle_clamp: "/characters/sora_otosumi/sora_tutle_clamp.mp3",
  sora_tutle_break: "/characters/sora_otosumi/sora_tutle_break.mp3",
  sora_tutle_warp: "/characters/sora_otosumi/sora_tutle_warp.mp3",
  sora_orca_spin: "/characters/sora_otosumi/sora_orca_spin.mp3",
  sora_orca_dash: "/characters/sora_otosumi/sora_orca_dash.mp3",
  sora_orca_storm: "/characters/sora_otosumi/sora_orca_storm.mp3",
  sora_orca_sonar: "/characters/sora_otosumi/sora_orca_sonar.mp3",
  // ไรโด ฮิคารุ — เสียงตีปกติตามร่าง / ท่าไม้ตาย (Mixkit ฟรี · ตัดให้พอดีจังหวะแล้ว — ต้นฉบับอยู่ .claude/plans/raido-hikaru-sfx-src/)
  hk_black: "/characters/raido_hikaru/sfx/hk_black.mp3",
  hk_thunder: "/characters/raido_hikaru/sfx/hk_thunder.mp3",
  hk_kemur: "/characters/raido_hikaru/sfx/hk_kemur.mp3",
  hk_pandon: "/characters/raido_hikaru/sfx/hk_pandon.mp3",
  hk_doragory: "/characters/raido_hikaru/sfx/hk_doragory.mp3",
  hk_tiga: "/characters/raido_hikaru/sfx/hk_tiga.mp3",
  hk_ginga: "/characters/raido_hikaru/sfx/hk_ginga.mp3",
  hk_strium: "/characters/raido_hikaru/sfx/hk_strium.mp3",
  hk_cross: "/characters/raido_hikaru/sfx/hk_cross.mp3",
  hk_ray: "/characters/raido_hikaru/sfx/hk_ray.mp3",
  // กิระ (ราชาแมลงอวกาศ) — Mixkit ฟรี (ต้นฉบับ .claude/plans/kira-sfx-src/)
  //  armor/unarmor/ult = ป้ายสกิล · hit/sweep = ตีปกติ (กิระ / ราชา) · wave = เอฟเฟกต์คลื่นความมืด · squeeze/regen/revive = server ส่ง sfx/ป้าย
  kira_armor: "/characters/kira/sfx/kira_armor.mp3",
  kira_unarmor: "/characters/kira/sfx/kira_unarmor.mp3",
  kira_hit: "/characters/kira/sfx/kira_hit.mp3",
  kira_sweep: "/characters/kira/sfx/kira_sweep.mp3",
  kira_wave: "/characters/kira/sfx/kira_wave.mp3",
  kira_squeeze: "/characters/kira/sfx/kira_squeeze.mp3",
  kira_ult: "/characters/kira/sfx/kira_ult.mp3",
  kira_revive: "/characters/kira/sfx/kira_revive.mp3",
  kira_regen: "/characters/kira/sfx/kira_regen.mp3",
  kira_king: "/characters/kira/kira_king_theme.mp3", // เพลงอัฐิราชา (Rcules no Inbou — ไฟล์จากผู้ใช้) เล่นค้างระหว่างท่าไม้ตาย
  // รถบรรทุกเก่า / ออพติมัส ไพร์ม — Mixkit ฟรี (ต้นฉบับ .claude/plans/old-truck-sfx-src/ · สคริปต์ old-truck-sfx.sh · -16 LUFS)
  //  slash/ram/counter = ตีปกติ (ดาบ / ร่างรถ / ฟันสวน) · transform/stance = ปุ่มหลังเล่นคลิปไปแล้ว · ult = คลื่นครึ่งวง · heal = ฟื้นพลังชีวิต
  ot_slash: "/characters/old_truck/sfx/ot_slash.mp3",
  freddy_music: "/characters/freddy_fazbear/music.mp3", // เฟรดดี้: เพลงตอนเข้าใกล้ (กลางวัน) — ไฟล์จากผู้ใช้
  freddy_door: "/characters/freddy_fazbear/sfx/door.mp3", // เฟรดดี้: ประตูปิด (มินิเกมประตู — สังเคราะห์ด้วย ffmpeg)
  freddy_box: "/characters/freddy_fazbear/sfx/music_box.mp3", // เฟรดดี้: ปุ่มกล่องดนตรี (HUD)
  freddy_growl_1: "/characters/freddy_fazbear/sfx/growl_1.mp3", // เฟรดดี้: ปุ่มขู่ (HUD · สุ่ม 2 แบบ)
  freddy_growl_2: "/characters/freddy_fazbear/sfx/growl_2.mp3",
  freddy_steps: "/characters/freddy_fazbear/sfx/night_steps.mp3", // เฟรดดี้: เดินกลางคืน — บีบ+ดันที่ไฟล์ −9.4 LUFS 2026-11-20 (ผู้ใช้: เบาไป · ต้นฉบับ C:\Echo-media-backup\freddy_fazbear)
  foxy_steps: "/characters/foxy/sfx/steps.mp3", // ฟ็อกซี่: เดิน (กลางวัน+กลางคืน) — ไฟล์เดียวกับ freddy_steps (ดันแล้ว)
  foxy_board: "/characters/foxy/sfx/sound_board.mp3", // ฟ็อกซี่: ปุ่มกล่องเพลง (HUD) — ไฟล์ผู้ใช้ ดันที่ไฟล์ −9.7 LUFS (ผู้ใช้: ต้องดัง ข่มขวัญ)
  ot_ram: "/characters/old_truck/sfx/ot_ram.mp3",
  ot_counter: "/characters/old_truck/sfx/ot_counter.mp3",
  ot_transform: "/characters/old_truck/sfx/ot_transform.mp3",
  ot_stance: "/characters/old_truck/sfx/ot_stance.mp3",
  ot_ult: "/characters/old_truck/sfx/ot_ult.mp3",
  ot_heal: "/characters/old_truck/sfx/ot_heal.mp3",
  // โจรุโน่ โจวาน่า (characters/giorno_giovanna.js) — ตัดจากไฟล์ Gold Experience SFX ของผู้ใช้ (−14 LUFS)
  gio_life: "/characters/giorno_giovanna/sfx/gio_life.mp3",
  gio_reflect: "/characters/giorno_giovanna/sfx/gio_reflect.mp3",
  gio_reflect_hit: "/characters/giorno_giovanna/sfx/gio_reflect_hit.mp3",
  gio_tree: "/characters/giorno_giovanna/sfx/gio_tree.mp3",
  gio_burst: "/characters/giorno_giovanna/sfx/gio_burst.mp3",
  gio_punch: "/characters/giorno_giovanna/sfx/gio_punch.mp3",
  gio_punch2: "/characters/giorno_giovanna/sfx/gio_punch2.mp3",
  // โรลันด์ (characters/roland.js): คลิกตอนใช้สกิล = ไฟล์ผู้ใช้ · ที่เหลือเลเยอร์ Mixkit (.claude/plans/roland-sfx.py)
  roland_click: "/characters/roland/sfx/roland_click.mp3",
  roland_draw: "/characters/roland/sfx/roland_draw.mp3",
  roland_emotion: "/characters/roland/sfx/roland_emotion.mp3",
  roland_ready: "/characters/roland/sfx/roland_ready.mp3",
  roland_shard: "/characters/roland/sfx/roland_shard.mp3",
  roland_shatter: "/characters/roland/sfx/roland_shatter.mp3",
  roland_heart: "/characters/roland/sfx/roland_heart.mp3",
  roland_death: "/characters/roland/sfx/roland_death.mp3",
  roland_atk_allas: "/characters/roland/sfx/roland_atk_allas.mp3",
  roland_atk_zelkova: "/characters/roland/sfx/roland_atk_zelkova.mp3",
  roland_atk_oldboys: "/characters/roland/sfx/roland_atk_oldboys.mp3",
  roland_atk_mook: "/characters/roland/sfx/roland_atk_mook.mp3",
  roland_atk_ranga: "/characters/roland/sfx/roland_atk_ranga.mp3",
  roland_atk_wheels: "/characters/roland/sfx/roland_atk_wheels.mp3",
  roland_atk_crystal: "/characters/roland/sfx/roland_atk_crystal.mp3",
  roland_atk_logic: "/characters/roland/sfx/roland_atk_logic.mp3",
  roland_atk_durandal: "/characters/roland/sfx/roland_atk_durandal.mp3",
  // โจรุโน่ ร่าง Gold Experience Requiem: เสียงชั่วคราว ปรุงจาก sfx/ ของเกม (−14 LUFS · ที่มาใน .claude/plans/giorno-media.md)
  gio_req_shot: "/characters/giorno_giovanna/sfx/gio_req_shot.mp3",
  gio_req_dash: "/characters/giorno_giovanna/sfx/gio_req_dash.mp3",
  gio_req_awake: "/characters/giorno_giovanna/sfx/gio_req_awake.mp3",
  gio_req_rewind: "/characters/giorno_giovanna/sfx/gio_req_rewind.mp3",
  gio_req_loop: "/characters/giorno_giovanna/sfx/gio_req_loop.mp3",
  // เพลงระหว่างร่าง Requiem (state.skillMusic "gio_requiem") · ไฟล์ −14 LUFS
  gio_requiem: "/characters/giorno_giovanna/sfx/gio_req_theme.mp3",
  // คุเรไน โอโตยะ (characters/kurenai_otoya.js): เพลง 渡 ระหว่างดนตรีในหัวใจ (ไฟล์ผู้ใช้ −14 LUFS) · เสียงสังเคราะห์ 2 ตัว (−14 LUFS)
  otoya_heart: "/characters/kurenai_otoya/otoya_heart_music.mp3",
  otoya_sweet: "/characters/kurenai_otoya/sfx/otoya_sweet.mp3",
  otoya_trap: "/characters/kurenai_otoya/sfx/otoya_trap.mp3",
  // มหาเทพอรชุน: เสียงตี/สกิล/สับแผนที่ — ตัดจากคลิปที่ผู้ใช้ส่ง (−14 LUFS · ที่มาใน memory arjuna-spec)
  arj_bomb: "/characters/arjuna/sfx/arj_bomb.mp3",
  arj_arrow: "/characters/arjuna/sfx/arj_arrow.mp3",
  arj_lamp: "/characters/arjuna/sfx/arj_lamp.mp3",
  arj_purge: "/characters/arjuna/sfx/arj_purge.mp3",
  arj_slash: "/characters/arjuna/sfx/arj_slash.mp3",
  // เสียงพากย์มหาเทพอรชุน (ตัดจาก arjuna_voice.m4a ของผู้ใช้ −12 LUFS · characters/arjuna.js VOICE)
  arj_v_turn7: "/characters/arjuna/voice/arj_v_turn7.mp3",
  arj_v_turn8: "/characters/arjuna/voice/arj_v_turn8.mp3",
  arj_v_turn9: "/characters/arjuna/voice/arj_v_turn9.mp3",
  arj_v_turn10: "/characters/arjuna/voice/arj_v_turn10.mp3",
  arj_v_turn11: "/characters/arjuna/voice/arj_v_turn11.mp3",
  arj_v_hit8: "/characters/arjuna/voice/arj_v_hit8.mp3",
  arj_v_hit9: "/characters/arjuna/voice/arj_v_hit9.mp3",
  arj_v_hit10: "/characters/arjuna/voice/arj_v_hit10.mp3",
  arj_v_hit11: "/characters/arjuna/voice/arj_v_hit11.mp3",
  arj_v_hit12: "/characters/arjuna/voice/arj_v_hit12.mp3",
  arj_v_struck4: "/characters/arjuna/voice/arj_v_struck4.mp3",
  arj_v_struck5: "/characters/arjuna/voice/arj_v_struck5.mp3",
  arj_v_struck6: "/characters/arjuna/voice/arj_v_struck6.mp3",
  arj_v_lamp3: "/characters/arjuna/voice/arj_v_lamp3.mp3",
  arj_v_lamp4: "/characters/arjuna/voice/arj_v_lamp4.mp3",
  arj_v_lamp5: "/characters/arjuna/voice/arj_v_lamp5.mp3",
  arj_v_purge4: "/characters/arjuna/voice/arj_v_purge4.mp3",
  arj_v_purge5: "/characters/arjuna/voice/arj_v_purge5.mp3",
  arj_v_jutti3: "/characters/arjuna/voice/arj_v_jutti3.mp3",
  arj_v_jutti4: "/characters/arjuna/voice/arj_v_jutti4.mp3",
  arj_v_death4: "/characters/arjuna/voice/arj_v_death4.mp3",
  arj_v_kill4: "/characters/arjuna/voice/arj_v_kill4.mp3",
  arj_v_kill5: "/characters/arjuna/voice/arj_v_kill5.mp3",
  arj_v_kill6: "/characters/arjuna/voice/arj_v_kill6.mp3",
  arj_v_kill7: "/characters/arjuna/voice/arj_v_kill7.mp3",
  arj_v_turn1: "/characters/arjuna/voice/arj_v_turn1.mp3",
  arj_v_turn2: "/characters/arjuna/voice/arj_v_turn2.mp3",
  arj_v_turn3: "/characters/arjuna/voice/arj_v_turn3.mp3",
  arj_v_turn4: "/characters/arjuna/voice/arj_v_turn4.mp3",
  arj_v_turn5: "/characters/arjuna/voice/arj_v_turn5.mp3",
  arj_v_turn6: "/characters/arjuna/voice/arj_v_turn6.mp3",
  arj_v_hit1: "/characters/arjuna/voice/arj_v_hit1.mp3",
  arj_v_hit2: "/characters/arjuna/voice/arj_v_hit2.mp3",
  arj_v_hit3: "/characters/arjuna/voice/arj_v_hit3.mp3",
  arj_v_hit4: "/characters/arjuna/voice/arj_v_hit4.mp3",
  arj_v_hit5: "/characters/arjuna/voice/arj_v_hit5.mp3",
  arj_v_hit6: "/characters/arjuna/voice/arj_v_hit6.mp3",
  arj_v_hit7: "/characters/arjuna/voice/arj_v_hit7.mp3",
  arj_v_struck1: "/characters/arjuna/voice/arj_v_struck1.mp3",
  arj_v_struck2: "/characters/arjuna/voice/arj_v_struck2.mp3",
  arj_v_struck3: "/characters/arjuna/voice/arj_v_struck3.mp3",
  arj_v_lamp1: "/characters/arjuna/voice/arj_v_lamp1.mp3",
  arj_v_lamp2: "/characters/arjuna/voice/arj_v_lamp2.mp3",
  arj_v_purge1: "/characters/arjuna/voice/arj_v_purge1.mp3",
  arj_v_purge2: "/characters/arjuna/voice/arj_v_purge2.mp3",
  arj_v_purge3: "/characters/arjuna/voice/arj_v_purge3.mp3",
  arj_v_jutti1: "/characters/arjuna/voice/arj_v_jutti1.mp3",
  arj_v_jutti2: "/characters/arjuna/voice/arj_v_jutti2.mp3",
  arj_v_death1: "/characters/arjuna/voice/arj_v_death1.mp3",
  arj_v_death2: "/characters/arjuna/voice/arj_v_death2.mp3",
  arj_v_death3: "/characters/arjuna/voice/arj_v_death3.mp3",
  arj_v_kill1: "/characters/arjuna/voice/arj_v_kill1.mp3",
  arj_v_kill2: "/characters/arjuna/voice/arj_v_kill2.mp3",
  arj_v_kill3: "/characters/arjuna/voice/arj_v_kill3.mp3",
  // เสียงพากย์โจรุโน่ (ตัดจากไฟล์ ASBR ของผู้ใช้ −12 LUFS · characters/giorno_giovanna.js VOICE)
  gio_v_turn1: "/characters/giorno_giovanna/voice/gio_v_turn1.mp3",
  gio_v_turn2: "/characters/giorno_giovanna/voice/gio_v_turn2.mp3",
  gio_v_turn3: "/characters/giorno_giovanna/voice/gio_v_turn3.mp3",
  gio_v_hit1: "/characters/giorno_giovanna/voice/gio_v_hit1.mp3",
  gio_v_hit2: "/characters/giorno_giovanna/voice/gio_v_hit2.mp3",
  gio_v_hit3: "/characters/giorno_giovanna/voice/gio_v_hit3.mp3",
  gio_v_hit4: "/characters/giorno_giovanna/voice/gio_v_hit4.mp3",
  gio_v_hit5: "/characters/giorno_giovanna/voice/gio_v_hit5.mp3",
  gio_v_life1: "/characters/giorno_giovanna/voice/gio_v_life1.mp3",
  gio_v_life2: "/characters/giorno_giovanna/voice/gio_v_life2.mp3",
  gio_v_reflect1: "/characters/giorno_giovanna/voice/gio_v_reflect1.mp3",
  gio_v_reflect2: "/characters/giorno_giovanna/voice/gio_v_reflect2.mp3",
  gio_v_tree1: "/characters/giorno_giovanna/voice/gio_v_tree1.mp3",
  gio_v_tree2: "/characters/giorno_giovanna/voice/gio_v_tree2.mp3",
  gio_v_ult1: "/characters/giorno_giovanna/voice/gio_v_ult1.mp3",
  gio_v_ult2: "/characters/giorno_giovanna/voice/gio_v_ult2.mp3",
  gio_v_heal1: "/characters/giorno_giovanna/voice/gio_v_heal1.mp3",
  gio_v_heal2: "/characters/giorno_giovanna/voice/gio_v_heal2.mp3",
  gio_v_life3: "/characters/giorno_giovanna/voice/gio_v_life3.mp3",
  gio_v_reflect3: "/characters/giorno_giovanna/voice/gio_v_reflect3.mp3",
  gio_v_tree3: "/characters/giorno_giovanna/voice/gio_v_tree3.mp3",
  gio_v_ult3: "/characters/giorno_giovanna/voice/gio_v_ult3.mp3",
  gio_v_heal3: "/characters/giorno_giovanna/voice/gio_v_heal3.mp3",
  gio_v_struck1: "/characters/giorno_giovanna/voice/gio_v_struck1.mp3",
  gio_v_struck2: "/characters/giorno_giovanna/voice/gio_v_struck2.mp3",
  gio_v_struck3: "/characters/giorno_giovanna/voice/gio_v_struck3.mp3",
  gio_v_struck4: "/characters/giorno_giovanna/voice/gio_v_struck4.mp3",
  gio_v_struck5: "/characters/giorno_giovanna/voice/gio_v_struck5.mp3",
  // เสียงพากย์ร่าง Requiem — ตัดจาก Jump Force Giorno Voice (Japanese) (−12 LUFS) · คีย์ = ชื่อไฟล์
  ...Object.fromEntries([
    "turn1", "turn2", "turn3", "hit1", "hit2", "hit3", "hit4", "hit5",
    "struck1", "struck2", "struck3", "struck4", "struck5", "struck6",
    "shot1", "shot2", "shot3", "life1", "life2", "life3",
    "reflect1", "reflect2", "reflect3", "tree1", "tree2", "tree3",
    "ult1", "ult2", "ult3", "heal1", "heal2", "heal3",
  ].map((k) => [`gio_rv_${k}`, `/characters/giorno_giovanna/voice/gio_rv_${k}.mp3`])),
  // Ice Spike — gp/slide/skill_2/skill_2_broke/ult = ไฟล์จากผู้ใช้ · is_* อื่น = Mixkit ฟรี (ต้นฉบับ .claude/plans/ice-spike-sfx-src/)
  //  เล่นตามเหตุการณ์ iceFx (BoardStage) · gp/slide สุ่ม 1/2
  is_gp_1: "/characters/ice_spike/sfx/gp_1.mp3",
  is_gp_2: "/characters/ice_spike/sfx/gp_2.mp3",
  is_slide_1: "/characters/ice_spike/sfx/slide_1.mp3",
  is_slide_2: "/characters/ice_spike/sfx/slide_2.mp3",
  is_skill_2: "/characters/ice_spike/sfx/skill_2.mp3",
  is_skill_2_broke: "/characters/ice_spike/sfx/skill_2_broke.mp3",
  is_ult: "/characters/ice_spike/sfx/ult.mp3",
  is_hit: "/characters/ice_spike/sfx/is_hit.mp3",
  is_hit_alt: "/characters/ice_spike/sfx/is_hit_alt.mp3",
  is_hit_max: "/characters/ice_spike/sfx/is_hit_max.mp3",
  is_bump: "/characters/ice_spike/sfx/is_bump.mp3",
  is_slow: "/characters/ice_spike/sfx/is_slow.mp3",
  is_burst: "/characters/ice_spike/sfx/is_burst.mp3",
  is_regen: "/characters/ice_spike/sfx/is_regen.mp3",
  is_spike_self: "/characters/ice_spike/sfx/is_spike_self.mp3",
  // เคท & เอมิลิโกะ — สังเคราะห์ด้วยโค้ดทั้งหมด (node scripts/gen-kate-sfx.js · ไม่มีไฟล์ต้นฉบับ) · ตัวเลือก Mixkit ที่ดีกว่า: .claude/plans/kate-emiliko-sfx-candidates.md
  ke_mirror: "/characters/kate_emiliko/sfx/ke_mirror.mp3",
  ke_revive: "/characters/kate_emiliko/sfx/ke_revive.mp3",
  ke_w_mop: "/characters/kate_emiliko/sfx/ke_w_mop.mp3",
  ke_w_vase: "/characters/kate_emiliko/sfx/ke_w_vase.mp3",
  ke_w_vacuum: "/characters/kate_emiliko/sfx/ke_w_vacuum.mp3",
  ke_w_sword: "/characters/kate_emiliko/sfx/ke_w_sword.mp3",
  ke_sword: "/characters/kate_emiliko/sfx/ke_sword.mp3",
  ke_whip: "/characters/kate_emiliko/sfx/ke_whip.mp3",
  ke_wings: "/characters/kate_emiliko/sfx/ke_wings.mp3",
  ke_storm: "/characters/kate_emiliko/sfx/ke_storm.mp3",
  ke_storm_tick: "/characters/kate_emiliko/sfx/ke_storm_tick.mp3",
  ke_masked: "/characters/kate_emiliko/sfx/ke_masked.mp3",
  ke_hit_mop: "/characters/kate_emiliko/sfx/ke_hit_mop.mp3",
  ke_hit_vase: "/characters/kate_emiliko/sfx/ke_hit_vase.mp3",
  ke_hit_vacuum: "/characters/kate_emiliko/sfx/ke_hit_vacuum.mp3",
  ke_hit_sword: "/characters/kate_emiliko/sfx/ke_hit_sword.mp3",
  ke_hit_kate: "/characters/kate_emiliko/sfx/ke_hit_kate.mp3",
  ke_cheer: "/characters/kate_emiliko/sfx/ke_cheer.mp3",
  ke_splash: "/characters/kate_emiliko/sfx/ke_splash.mp3",
  ke_slide: "/characters/kate_emiliko/sfx/ke_slide.mp3",
  // Echo: เพลงฉากท่าไม้ตาย "ก่อกำเนิดใหม่" (oc/intro/EchoRebirth — เล่นผ่าน playSceneMusic)
  echo_queen: "/characters/echo/echo_queen_theme.mp3",
  // เคท: เพลงระหว่างมีม่านแดง (state.skillMusic "kate_storm") — intro ครั้งเดียว → loop วน (MUSIC_SEQUENCES) · ไฟล์ -14.4 LUFS ไม่ต้องลด
  kate_storm: "/characters/kate_emiliko/kate_theme_intro.m4a",
  // ยูนะ — เสียงเฉพาะตัว (สังเคราะห์ด้วย ffmpeg ธีมดนตรี · .claude/plans/yuna-sfx.py) · เพลงจากผู้ใช้ (Downloads/yuna_new/song)
  yuna_hit: "/characters/yuna/sfx/yuna_hit.mp3",
  yuna_idol_hit: "/characters/yuna/sfx/yuna_idol_hit.mp3",
  yuna_bless: "/characters/yuna/sfx/yuna_bless.mp3",
  yuna_shadow: "/characters/yuna/sfx/yuna_shadow.mp3",
  yuna_vanish: "/characters/yuna/sfx/yuna_vanish.mp3",
  yuna_appear: "/characters/yuna/sfx/yuna_appear.mp3",
  yuna_song_delete: "/characters/yuna/sfx/yuna_song_delete.mp3",
  yuna_song_smile: "/characters/yuna/sfx/yuna_song_smile.mp3",
  yuna_song_rest: "/characters/yuna/sfx/yuna_song_rest.mp3",
  yuna_song_tick: "/characters/yuna/sfx/yuna_song_tick.mp3",
  yuna_song_stop: "/characters/yuna/sfx/yuna_song_stop.mp3",
  yuna_idol_cast: "/characters/yuna/sfx/yuna_idol_cast.mp3",
  yuna_idol_end: "/characters/yuna/sfx/yuna_idol_end.mp3",
  yuna_ride_ask: "/characters/yuna/sfx/yuna_ride_ask.mp3",
  yuna_ride_no: "/characters/yuna/sfx/yuna_ride_no.mp3",
  yuna_mount: "/characters/yuna/sfx/yuna_mount.mp3",
  yuna_fall: "/characters/yuna/sfx/yuna_fall.mp3",
  yuna_delete: "/characters/yuna/yuna_delete.mp3",   // บทเพลงแห่งชีวิต: Delete (เล่นค้างระหว่างเปิดเพลง)
  yuna_smile: "/characters/yuna/yuna_smile.mp3",     // บทเพลงแห่งชีวิต: Smile for You
  yuna_longing: "/characters/yuna/yuna_longing.mp3", // คำอวยพรสุดท้าย: เล่นจนคนที่ฟื้นตายอีกครั้งหรือบัฟหมด
  // ร้อนแรงดังไฟ: Break Beat Bark! intro ครั้งเดียว → loop วน (MUSIC_SEQUENCES) · เพลงเด่น (FEATURED_MUSIC)
  yuna_idol: "/characters/yuna/yuna_idol_intro.m4a",
  // เกรย์ — ซ้อน Mixkit ที่มีอยู่ (kate-emiliko / ice-spike / raido-hikaru sfx-src) + สังเคราะห์ ffmpeg · สคริปต์ gray-sfx.py · mono -16..-18 LUFS
  gray_scythe: "/characters/gray/sfx/gray_scythe.mp3", // ตีปกติ: เคียว
  gray_hammer: "/characters/gray/sfx/gray_hammer.mp3", // ตีปกติ: ค้อน (ทุบพื้น ~0.3 วิ)
  gray_bow: "/characters/gray/sfx/gray_bow.mp3",       // ตีปกติ: ธนู
  gray_chains: "/characters/gray/sfx/gray_chains.mp3", // จงบ้าคลั่ง: โซ่ตรึง (ซ้อนกับเสียงอาวุธ)
  gray_keeper: "/characters/gray/sfx/gray_keeper.mp3", // คนเฝ้าสุสาน
  gray_grave: "/characters/gray/sfx/gray_grave.mp3",   // Grave
  gray_reap: "/characters/gray/sfx/gray_reap.mp3",     // เก็บศพ
  gray_beam: "/characters/gray/sfx/gray_beam.mp3",     // ลำแสงรองโกมิเนียต: ชาร์จ 0–1.6 วิ → ระเบิดที่ 1.6 วิ → หางครืนถึง 3.8 วิ
  // กิลกาเมช (Fake) — เสียงสังเคราะห์ (Claude · numpy) · characters/gilgamesh_fake.js SFX
  gil_gate: "/characters/gilgamesh_fake/sfx/gil_gate.mp3",           // ประตูบาบิโลนเปิด (ก่อนชุดยิง)
  gil_shot: "/characters/gilgamesh_fake/sfx/gil_shot.mp3",           // ยิง 1 นัด: ฟิ้ว + ปักโลหะ
  gil_shot_big: "/characters/gilgamesh_fake/sfx/gil_shot_big.mp3",   // นัดสุดท้ายของชุด (ใหญ่สุด)
  gil_ea_slash: "/characters/gilgamesh_fake/sfx/gil_ea_slash.mp3",   // ตีปกติด้วย EA (รอบตัว)
  gil_thunder: "/characters/gilgamesh_fake/sfx/gil_thunder.mp3",     // พายุ: สายฟ้าแดงผ่า (จบเทิร์น)
  gil_block: "/characters/gilgamesh_fake/sfx/gil_block.mp3",         // สมบัติโผล่มากันการโจมตี
  gil_chain: "/characters/gilgamesh_fake/sfx/gil_chain.mp3",         // โซ่เอนคิดู
  gil_enuma_charge: "/characters/gilgamesh_fake/sfx/gil_enuma_charge.mp3", // กด Enuma Elish (ครั้งที่ 2 ขึ้นไป — ครั้งแรกเป็นคลิป)
  gil_enuma_fire: "/characters/gilgamesh_fake/sfx/gil_enuma_fire.mp3",     // ยิง Enuma Elish: เสียงจากวีดีโอผู้ใช้ — พูด "Enuma Elish!" → เว้นจังหวะ → ลำแสงที่ 3.25 วิ → ครืนถึง 10.9 วิ (หรี่ทุกเสียง — FOCUS_SFX)
  gil_dissolve: "/characters/gilgamesh_fake/sfx/gil_dissolve.mp3",   // อาวุธที่ปักค้างสลายเป็นละอองทอง
  gil_kneel: "/characters/gilgamesh_fake/sfx/gil_kneel.mp3",         // คุกเข่า (สตั้น)
  gil_equip: "/characters/gilgamesh_fake/sfx/gil_equip.mp3",         // ชัก EA (ครั้งที่ 2 ขึ้นไป)
  gil_unequip: "/characters/gilgamesh_fake/sfx/gil_unequip.mp3",     // เก็บ EA
  // เพลง (ไฟล์จากผู้ใช้ · loudnorm -14 LUFS): ชาร์จ Enuma Elish = bite down · พายุของ EA = STRANGEFAKE (state.skillMusic)
  gil_bite_down: "/characters/gilgamesh_fake/gil_bite_down.mp3",
  gil_strange_fake: "/characters/gilgamesh_fake/gil_strange_fake.mp3",
  // รองโกมิเนียต: เพลงระหว่างชาร์จ 2 เทิร์น — contro ครั้งเดียว → standBy วน (MUSIC_SEQUENCES) · เพลงเด่น (FEATURED_MUSIC)
  gray_ult: "/characters/gray/gray_skill3_contro.m4a",
  // อาร์มสตรอง: เพลงระหว่างเปิด Nanomachines (state.skillMusic · ไฟล์ผู้ใช้ theme.mp3 loudnorm -14 LUFS)
  armstrong_nano: "/characters/armstrong/theme.mp3",
  // Bamboo-hatted Kim (GRID_PLAN §7.47 · ไฟล์ผู้ใช้): ตีปกติ / ฟันโดนของสกิล / ฟาดฟันลงสวนกลับ · เพลงตอนเหลือศัตรูคนเดียว (state.skillMusic · loudnorm -14 LUFS)
  kim_attack: "/characters/bamboo_kim/attack.mp3",
  kim_skill: "/characters/bamboo_kim/skill.mp3",
  kim_counter: "/characters/bamboo_kim/counter.mp3",
  kim_theme: "/characters/bamboo_kim/theme.mp3",
  // เสียงเสริมจาก Mixkit (Free License — ผู้ใช้อนุญาตให้โหลด 2026-12-03): พุ่ง "Fast whoosh transition" #1490 · ชักดาบ "Quick saber cut" #2158 ·
  //  แทงหมุด "Knife fast hit" #2184 ×3 · เฉือนเนื้อ "Sword gore slash hit" #2796 · ผ่าอัฐิ "Heavy sword hit" #2794 + "Gore video game blood splash" #263 ·
  //  เหรียญ "Fluttering coin" #3183 · ลูกเต๋า = "Wood hard hit" #2182 ซ้อน 5 ครั้งไล่ระดับ (loudnorm −15)
  ...Object.fromEntries(["dash", "draw", "pin", "flay", "bones", "coin", "dice"].map((k) => [`kim_${k}`, `/characters/bamboo_kim/sfx/${k}.mp3`])),
  // เวอจิล: กล่องเพลง (ปุ่ม HUD เปิด/ปิด · ไฟล์ผู้ใช้ theme_music_box.m4a loudnorm -14 LUFS · state.skillMusic)
  vergil_theme: "/characters/vergil/theme.m4a",
  // เวอจิล (vergilFx.js VG_SFX): ผสมจากเสียง Mixkit (Free License — ผู้ใช้สั่งหาเสียงภายนอก 2026-11-21) ซ้อน 2–3 ชั้น + เสียงก้องสั้น · จุดปะทะอยู่ราว 50–110 ms (ต้นไฟล์)
  // โจชัว รอสฟิลด์ (GRID_PLAN §7.41): ฟันดาบ = สำเนา vergil slash2 (Mixkit) · เสียงไฟจริงจาก Mixkit (ผู้ใช้สั่งโหลด 2026-11-23 · Mixkit Free License):
  //  กรวยไฟ = "Fire swoosh burning" #1328 · พร = "Soft woosh fire" #1346 · สวมร่าง = "Big fire flame burning" #1331 (ตัด 4.5 วิ) · พื้นหลัง = "Campfire crackles" #1330 (ครอสเฟดเป็นลูป 22 วิ)
  // ยูกิ มุโต้: เสียงการ์ด (สังเคราะห์ 2026-11-23 · ยังไม่ผ่านหูผู้ใช้) — ดรอว์ / ทิ้ง / ไหจอมละโมบ / ชิ้นส่วนป้องกัน · ชนะ = คลิป exodia_boost (เสียงในคลิป)
  // Ophy (characters/ophy.js · GRID_PLAN §7.43): เสียงพากย์/เสียงกระเป๋า/หม้อ/ขวด = ไฟล์เพื่อนผู้ใช้ (wav → mp3 · loudnorm −15)
  //  เสียงเสริมจาก Mixkit (Free License — ผู้ใช้อนุญาตให้โหลด 2026-11-24): ดื่ม "Game magical potion drink" #2828 · เก็บของ "Magic sparkle touch" #3083 ·
  //  แปลงร่าง "Magic sparkle poof hit" #3082 · วาร์ป teleport #868 · ไก่ "Chicken hens clucking" #1768 · ล่องหน "Magic wand sparkle" #3062
  ...Object.fromEntries([["hey", "hey_there"], ["hoho", "hoho"], ["bye", "bye"], ["haha1", "haha_01"], ["haha2", "haha_02"], ["atk1", "atk_01"], ["atk2", "atk_02"],
    ["nuh", "nuh_uh"], ["open", "mp_01"], ["sort", "mp_02"], ["calc", "mp_02"], ["put1", "bw_put_01"], ["put2", "bw_put_02"], ["put3", "bw_put_03"], ["brew", "bw_suc"],
    ["throw", "pt_throw_1"], ["shatter", "pt_throw_2"], ["drink", "drink"], ["pick", "pick"], ["poof", "poof"], ["warp", "warp"], ["cluck", "cluck"], ["invis", "invis"]]
    .map(([k, f]) => [`ophy_${k}`, `/characters/ophy/sfx/${f}.mp3`])),
  yugi_draw: "/characters/yugi_muto/sfx/yugi_draw.mp3",
  yugi_drop: "/characters/yugi_muto/sfx/yugi_drop.mp3",
  yugi_greed: "/characters/yugi_muto/sfx/yugi_greed.mp3",
  yugi_guard: "/characters/yugi_muto/sfx/yugi_guard.mp3",
  yugi_destiny: "/characters/yugi_muto/destiny.m4a", // เพลงเมื่อชิ้นส่วนเอ็กโซเดียบนมือ 4 ชิ้นขึ้นไป (state.skillMusic — ไฟล์ผู้ใช้)
  joshua_slash: "/characters/joshua_rosfield/sfx/joshua_slash.mp3",
  joshua_fire: "/characters/joshua_rosfield/sfx/joshua_fire.mp3",
  joshua_heal: "/characters/joshua_rosfield/sfx/joshua_heal.mp3",
  joshua_phoenix: "/characters/joshua_rosfield/sfx/joshua_phoenix.mp3",
  joshua_singe: "/characters/joshua_rosfield/sfx/joshua_singe.mp3", // ลุกไหม้สวนกลับ: Mixkit "Fire woosh" #1348 (ตัด 1.6 วิ)
  joshua_fire_loop: "/characters/joshua_rosfield/sfx/joshua_fire_loop.mp3", // ร่างนกเพลิง: ไฟลุกวนเป็นพื้นหลัง (-22 LUFS)
  // ร่างนกฟีนิกซ์: ไฟลุก (Mixkit #1330) + ปีกกระพือ (Pixabay "Dragon flapping wings" 364476 · Pixabay Content License) ผสมเป็นลูป 16.2 วิ
  // เพลิงนรก: ระเบิดเบสหนักตอนนกพุ่งชนกลางสนาม — Mixkit "Masive explosion in battle" #2777 + "Movie trailer epic impact" #2908 ผสม + bass +7 dB @80 Hz (-11 LUFS)
  joshua_hell_boom: "/characters/joshua_rosfield/sfx/joshua_hell_boom.mp3",
  joshua_bird_loop: "/characters/joshua_rosfield/sfx/joshua_bird_loop.mp3",
  joshua_phoenix_theme: "/characters/joshua_rosfield/joshua_phoenix_theme.m4a", // เพลงนกไฟ (ไฟล์ผู้ใช้ · ปรับเป็น -11 LUFS ตามที่ผู้ใช้ขอให้ดังขึ้น)
  vergil_slash1: "/characters/vergil/sfx/slash1.mp3",   // Fast sword whoosh + Sword gore slash hit
  vergil_slash2: "/characters/vergil/sfx/slash2.mp3",   // Sword blade swish + Heavy sword hit
  vergil_slash3: "/characters/vergil/sfx/slash3.mp3",   // Quick magic sword slice + Samurai sword impact + Fast impact blow (ครั้งสุดท้ายของชุด)
  vergil_slam: "/characters/vergil/sfx/slam.mp3",       // Fast impact blow + Big cinematic impact + Heavy sword hit (ดิ่งตบลงพื้น)
  vergil_upper: "/characters/vergil/sfx/upper.mp3",     // Fast air sweep + Swift sword strike + Fantasy sword slide
  vergil_shadow: "/characters/vergil/sfx/shadow.mp3",   // Magic spell mystery whoosh + Sword cutting flesh (เสียงต่ำลง — เงา)
  vergil_whiff: "/characters/vergil/sfx/whiff.mp3",     // Dagger woosh
  vergil_doppel: "/characters/vergil/sfx/doppel.mp3",   // Cinematic whoosh magic gust + Ghostly whoosh (เสียงต่ำลง)
  vergil_sheathe: "/characters/vergil/sfx/sheathe.mp3", // Fantasy sword slide + คลิกปิดฝัก
  // เฟิร์น (GRID_PLAN §7.14) — สังเคราะห์ ffmpeg ล้วน (ไม่มีไฟล์ต้นฉบับ) · ~-14 LUFS (ซ่อนเร้น/เผยตัว -17 · cannon -11)
  fern_zoltraak: "/characters/fern/sfx/fern_zoltraak_full.mp3", // ตีปกติ Zoltraak — ไฟล์ผู้ใช้ "ZOLTRAAK FIre.mp3" ทั้งคลิป (ร่าย/ชาร์จ แล้วระเบิดที่ 1.50 วิ = FERN_SFX_LEAD)
  fern_zoltraak_max: "/characters/fern/sfx/fern_zoltraak_full_max.mp3", // Zoltraak ครั้งที่ 6 (ทะลุเกราะ) — คลิปเดียวกัน + ชั้นเสียงต่ำตอนระเบิด
  fern_cast: "/characters/fern/sfx/fern_cast.mp3",         // ร่ายต่อเนื่อง
  fern_boost: "/characters/fern/sfx/fern_boost.mp3",       // เพิ่มระยะ (เสียงกังวานไล่ขึ้น ~0.7 วิ)
  fern_conceal: "/characters/fern/sfx/fern_conceal.mp3",   // ซ่อนเร้นมานา
  fern_unveil: "/characters/fern/sfx/fern_unveil.mp3",     // ออกจากซ่อนเร้น / ถูกเผยตัว
  fern_shield: "/characters/fern/sfx/fern_shield.mp3",     // ผู้เชี่ยวชาญเวทมนต์พื้นฐาน กันได้
  // ไจโร เซปเปลี่ (GRID_PLAN §7.11) — เอฟเฟกต์ตัดจากไฟล์ต้นฉบับที่ผู้ใช้ส่ง (HHA / Ball Breaker) · gyro_spin เล่นครั้งเดียวต่อการขว้าง (ห้ามวน)
  //  ไฟล์เสียง/เสียงพากย์ไจโรทำให้ดังที่ตัวไฟล์ ~-10 LUFS (ผู้ใช้สั่ง 2026-10-20: ต้องดังกว่าเพลงพื้นหลัง — เดิม -16 ถึง -21 จนแทบไม่ได้ยิน) · ต้นฉบับอยู่ Downloads\gyro
  gyro_spin: "/characters/gyro_zeppeli/sfx/gyro_spin.mp3",
  gyro_throw: "/characters/gyro_zeppeli/sfx/gyro_throw.mp3",
  gyro_hit: "/characters/gyro_zeppeli/sfx/gyro_hit.mp3",
  gyro_recall: "/characters/gyro_zeppeli/sfx/gyro_recall.mp3",
  gyro_secret: "/characters/gyro_zeppeli/sfx/gyro_secret.mp3",
  gyro_secret_return: "/characters/gyro_zeppeli/sfx/gyro_secret_return.mp3",
  gyro_golden_charge: "/characters/gyro_zeppeli/sfx/gyro_golden_charge.mp3",
  gyro_breaker: "/characters/gyro_zeppeli/sfx/gyro_breaker.mp3",
  gyro_fly: "/characters/gyro_zeppeli/sfx/gyro_fly.mp3",
  gyro_shove: "/characters/gyro_zeppeli/sfx/gyro_shove.mp3",
  gyro_golden_tick: "/characters/gyro_zeppeli/sfx/gyro_golden_tick.mp3",
  // เสียงพากย์ไจโร (server/voice.js — ต้นตาเดิน / ตี / โดนตี / สกิล · สุ่มจากหลายไฟล์)
  gyro_v_start_1: "/characters/gyro_zeppeli/voice/gyro_voice_start_1.m4a",
  gyro_v_start_2: "/characters/gyro_zeppeli/voice/gyro_voice_start_2.m4a",
  gyro_v_hit_1: "/characters/gyro_zeppeli/voice/gyro_voice_hit_1.m4a",
  gyro_v_hit_2: "/characters/gyro_zeppeli/voice/gyro_voice_hit_2.m4a",
  gyro_v_hit_3: "/characters/gyro_zeppeli/voice/gyro_voice_hit_3.m4a",
  gyro_v_hitby_1: "/characters/gyro_zeppeli/voice/gyro_voice_hitby_1.m4a",
  gyro_v_skill1: "/characters/gyro_zeppeli/voice/gyro_voice_skill1.m4a",
  gyro_v_skill2: "/characters/gyro_zeppeli/voice/gyro_voice_skill2.m4a",
  gyro_v_skill3: "/characters/gyro_zeppeli/voice/gyro_voice_skill3.m4a",
  gyro_v2_skill3: "/characters/gyro_zeppeli/voice/gyro_voice2_skill3.m4a",
  // ดิเอโก้ แบรนโด โลกคู่ขนาน (GRID_PLAN §7.12) — ท่อนตัดจากไฟล์ต้นฉบับที่ผู้ใช้ส่ง (THE WORLD HHA/GHA + time stop · ASB-R) ปรับดัง ~-10 LUFS
  //  array = เสียงคล้ายกันหลายท่อน สุ่ม 1 ไฟล์ทุกครั้ง · ต้นฉบับ + หน้าฟัง Downloads\diego_alt\sfx · คีย์ที่ยังไม่มีไฟล์ (splash/match/net/reload/heal/gallop) = ไม่มีเสียง
  // ดิโอ บรันโด (characters/dio_brando.js) — ไฟล์ผู้ใช้ทั้งหมด · ระเบิด Road Roller ใช้ diego_explode
  dio_start: "/characters/dio_brando/sfx/dio_start.mp3",
  dio_attack: "/characters/dio_brando/sfx/dio_attack.mp3",
  dio_hit: "/characters/dio_brando/sfx/dio_hit.mp3",
  dio_knife: "/characters/dio_brando/sfx/dio_knife.mp3",
  dio_shine: "/characters/dio_brando/sfx/dio_shine.mp3",
  dio_muda: "/characters/dio_brando/sfx/dio_muda.mp3",
  dio_world: "/characters/dio_brando/sfx/dio_world.mp3",
  dio_stop: ["/characters/dio_brando/sfx/dio_stop1.mp3", "/characters/dio_brando/sfx/dio_stop2.mp3"],
  dio_resume: "/characters/dio_brando/sfx/dio_resume.mp3",
  diego_throw: "/characters/diego_alt/sfx/diego_throw.mp3",
  diego_explode: "/characters/diego_alt/sfx/diego_explode.mp3",
  // ระบบธาตุ (server/element.js · GRID_PLAN §8.7) — สังเคราะห์ .claude/plans/element-sfx.py (ผู้ใช้อนุญาต 2026-11-14)
  elem_burst: "/effect_sound/element/elem_burst.m4a", elem_blast: "/effect_sound/element/elem_blast.m4a",
  elem_vapor: "/effect_sound/element/elem_vapor.m4a", elem_erode: "/effect_sound/element/elem_erode.m4a",
  elem_freeze: "/effect_sound/element/elem_freeze.m4a", elem_conduct: "/effect_sound/element/elem_conduct.m4a",
  elem_swirl: "/effect_sound/element/elem_swirl.m4a",
  // ปฏิกิริยาธาตุใหม่ของ Master (Mixkit — ผู้ใช้เลือก 2026-11-15 · ตัด + ปรับ −16 LUFS)
  ...Object.fromEntries(["fog", "stir", "spread", "hole", "hole_blast", "glare"].map((k) => [`elem_${k}`, `/effect_sound/element/elem_${k}.m4a`])),
  elem_bomb_fire: "/effect_sound/element/elem_bomb_fire.m4a", elem_bomb_ice: "/effect_sound/element/elem_bomb_ice.m4a",
  elem_bomb_bolt: "/effect_sound/element/elem_bomb_bolt.m4a", elem_bomb_water: "/effect_sound/element/elem_bomb_water.m4a",
  elem_bomb_wind: "/effect_sound/element/elem_bomb_wind.m4a",
  diego_fire: ["/characters/diego_alt/sfx/diego_fire_1.mp3", "/characters/diego_alt/sfx/diego_fire_2.mp3"],
  diego_net_trap: "/characters/diego_alt/sfx/diego_net_trap.mp3",
  diego_knife: ["/characters/diego_alt/sfx/diego_knife_1.mp3", "/characters/diego_alt/sfx/diego_knife_2.mp3"],
  diego_empty: "/characters/diego_alt/sfx/diego_empty.mp3",
  diego_world: "/characters/diego_alt/sfx/diego_world.mp3",
  diego_stop: "/characters/diego_alt/sfx/diego_stop.mp3",
  diego_tick: ["/characters/diego_alt/sfx/diego_tick_1.mp3", "/characters/diego_alt/sfx/diego_tick_2.mp3"],
  diego_resume: ["/characters/diego_alt/sfx/diego_resume_1.mp3", "/characters/diego_alt/sfx/diego_resume_2.mp3"],
  diego_crash: "/characters/diego_alt/sfx/diego_crash.mp3",
  diego_shot: "/characters/diego_alt/sfx/diego_shot.mp3", // ปืนลูกโม่ — ผู้ใช้เลือก g1 (HHA/GHA 81.00–81.95)
  // เสียงพากย์ดิเอโก้ (server/voice.js) — ปรับดัง ~-10 LUFS แล้ว
  diego_v_start1: "/characters/diego_alt/voice/diego_alt_start1.m4a",
  diego_v_start2: "/characters/diego_alt/voice/diego_alt_start2.m4a",
  diego_v_hit1: "/characters/diego_alt/voice/diego_alt_hit1.m4a",
  diego_v_hitby1: "/characters/diego_alt/voice/diego_alt_hitby1.m4a",
  diego_v_hitby2: "/characters/diego_alt/voice/diego_alt_hitby2.m4a",
  diego_v_hitby3: "/characters/diego_alt/voice/diego_alt_hitby3.m4a",
  diego_v_skill1_1: "/characters/diego_alt/voice/diego_alt_skill1_1.m4a",
  diego_v_skill1_2: "/characters/diego_alt/voice/diego_alt_skill1_2.m4a",
  diego_v_skill1_3: "/characters/diego_alt/voice/diego_alt_skill1_3.m4a",
  diego_v_skill3: "/characters/diego_alt/voice/diego_alt_skill3.m4a",
  diego_v_skill3_counter: "/characters/diego_alt/voice/diego_alt_skill3_counter_trigger.m4a",
  diego_v_skill3_normal: "/characters/diego_alt/voice/diego_alt_skill3_normal_trigger.m4a",
  // ฟันนี่ วาเลนไทน์ (GRID_PLAN §7.13) — server เล่นผ่าน engine.sfx · ท่อนจาก "D4C Sound Design Concept" (ผู้ใช้ตัด a04/a06/a07 · ชุด b ใช้ได้ทั้งหมด)
  //  หลายไฟล์ = สุ่ม · ปืน/มีด/กระสุนหมด = เสียงชุดดิเอโก้ (ปืนลูกโม่ที่ผู้ใช้เลือก) · ไม่มีไฟล์ = เงียบ (โหลดพลาดครั้งแรกแล้วข้ามไฟล์นั้น — missingSfx)
  val_flag: "/characters/funny_valentine/sfx/val_flag.mp3",
  val_veil_in: "/characters/funny_valentine/sfx/val_veil_in.mp3",
  val_veil_out: ["/characters/funny_valentine/sfx/val_veil_out_1.mp3", "/characters/funny_valentine/sfx/val_veil_out_2.mp3"],
  val_gun: "/characters/diego_alt/sfx/diego_shot.mp3",
  val_knife: ["/characters/diego_alt/sfx/diego_knife_1.mp3", "/characters/diego_alt/sfx/diego_knife_2.mp3"],
  val_reload: "/characters/funny_valentine/sfx/val_reload.mp3",
  val_empty: "/characters/diego_alt/sfx/diego_empty.mp3",
  val_parallel: ["/characters/funny_valentine/sfx/val_parallel_1.mp3", "/characters/funny_valentine/sfx/val_parallel_2.mp3"],
  val_double: ["/characters/funny_valentine/sfx/val_double_1.mp3", "/characters/funny_valentine/sfx/val_double_2.mp3"],
  val_menger: "/characters/funny_valentine/sfx/val_menger.mp3",
  val_clones: "/characters/funny_valentine/sfx/val_clones.mp3",
  val_justice: "/characters/funny_valentine/sfx/val_justice.mp3",
  // เสียงพากย์ (ตัดจาก ASB-R ภาษาญี่ปุ่น — ตารางคำแปลใน Downloads\funny_valentine\voice\voices.json)
  ...Object.fromEntries([
    "turn1", "turn2", "turn3", "turn4", "strike1", "strike2", "strike3", "struck1", "struck2", "struck3",
    "veil", "dojaan1", "dojaan2", "gun", "parallel1", "parallel2", "meet", "savor", "selves1", "selves2",
    "clones_out", "know", "justice", "d4c", "death",
  ].map((k) => [`val_v_${k}`, `/characters/funny_valentine/voice/val_v_${k}.m4a`])),
  // องค์หญิงดอกไม้ เซลิน (GRID_PLAN §7.15) — สังเคราะห์ numpy ล้วน (ไม่มีไฟล์ต้นฉบับ) · peak -1 dBFS ~-14 LUFS · ตีปกติดังสุดช่วง 0–15 ms = จังหวะปะทะ
  celine_atk_dagger: "/characters/celine/sfx/celine_atk_dagger.mp3",     // ตีปกติ: ดาบเล็ก (ฟันคู่)
  celine_atk_dragon: "/characters/celine/sfx/celine_atk_dragon.mp3",     // ตีปกติ: ดาบมังกรแดง
  celine_atk_great: "/characters/celine/sfx/celine_atk_great.mp3",       // ตีปกติ: ดาบใหญ่ (กระแทก + คอร์ด)
  celine_atk_fire: "/characters/celine/sfx/celine_atk_fire.mp3",         // ตีปกติ: เวทย์ไฟ
  celine_atk_wind: "/characters/celine/sfx/celine_atk_wind.mp3",         // ตีปกติ: เวทย์ลม
  celine_atk_thunder: "/characters/celine/sfx/celine_atk_thunder.mp3",   // ตีปกติ: เวทย์ไฟฟ้า
  celine_crit: "/characters/celine/sfx/celine_crit.mp3",                 // คริติคอล (ประกายซ้อนเสียงตี)
  celine_heal: "/characters/celine/sfx/celine_heal.mp3",                 // คฑาแห่งการเยียวยา
  celine_heal_crit: "/characters/celine/sfx/celine_heal_crit.mp3",       // คฑาแห่งการเยียวยา: คริติคอล
  celine_wall: "/characters/celine/sfx/celine_wall.mp3",                 // คฑาแห่งการกีดกัน: กำแพงน้ำแข็งขึ้น
  celine_wall_break: "/characters/celine/sfx/celine_wall_break.mp3",     // กำแพงน้ำแข็งแตก
  celine_swap: "/characters/celine/sfx/celine_swap.mp3",                 // คฑาแห่งการเคลื่อนย้าย
  celine_bloom: "/characters/celine/sfx/celine_bloom.mp3",               // คฑาแห่งการรังสรรค์: พุ่มดอกไม้
  celine_trail: "/characters/celine/sfx/celine_trail.mp3",               // สวนดอกไม้: พุ่มงอกใต้เท้า (เบา -10 dBFS)
  celine_weapon_sword: "/characters/celine/sfx/celine_weapon_sword.mp3", // ความแข็งกร้าว: ถือดาบ
  celine_weapon_magic: "/characters/celine/sfx/celine_weapon_magic.mp3", // ความแข็งกร้าว: ถือสื่อเวทย์
  celine_ult: "/characters/celine/sfx/celine_ult.mp3",                   // ท่าไม้ตาย สวนดอกไม้ของฉัน
  celine_tea: "/characters/celine/sfx/celine_tea.mp3",                   // เวลาน้ำชา: ฟื้นในพุ่ม
  celine_fire_hit: "/characters/celine/sfx/celine_fire_hit.mp3",         // เวทย์ไฟ: ลุกไหม้ติด
  celine_thunder_hit: "/characters/celine/sfx/celine_thunder_hit.mp3",   // เวทย์ไฟฟ้า: ช็อตติด
  celine_wind_hit: "/characters/celine/sfx/celine_wind_hit.mp3",         // เวทย์ลม: ผลัก
  celine_collide: "/characters/celine/sfx/celine_collide.mp3",           // เวทย์ลม: ชนสิ่งกีดขวาง
  // เสียงพากย์เซลิน (server/voice.js) — คีย์ = ชื่อไฟล์
  ...Object.fromEntries([
    "turn1", "turn2", "turn3", "turn4", "turn5", "strike1", "strike2", "strike3", "strike4", "strike5", "struck1", "struck2", "struck3",
    "tender1", "tender2", "tender3", "weapon1", "weapon2", "ult1", "ult2",
  ].map((k) => [`celine_v_${k}`, `/characters/celine/voice/celine_v_${k}.m4a`])),
  // ผู้นำแห่งตระกูลเรียวกิ (GRID_PLAN §7.17 · contract §4) — ทุกไฟล์ปรับ ~-16 LUFS เบากว่าเสียงพากย์ (~-10.5) ให้เสียงพากย์ไม่จม (ผู้ใช้สั่ง) · สคริปต์ .claude/plans/ryougi-sfx.py
  //  ตีปกติ 2 ไฟล์ = เสียงจริงที่ผู้ใช้อนุมัติ (Mixkit ฟรี · ต้นฉบับ .claude/plans/ryougi-sfx-src/ — ตัดช่วงเงียบหัวไฟล์ด้วย RMS) · ที่เหลือสังเคราะห์ numpy ล้วน
  //  ตีปกติ: จุดปะทะอยู่ต้นไฟล์ (BoardStage เล่นตรงจังหวะปะทะ) · เหตุการณ์: จังหวะในไฟล์ตรงกับฉาก ryougiFx.js (RYOUGI_FX)
  ryougi_slash: "/characters/ryougi/sfx/ryougi_slash.mp3",           // ตีปกติ: ฟันเฉียงทะลุ 2 ช่อง (Mixkit "Quick saber cut" #2763)
  ryougi_leap: "/characters/ryougi/sfx/ryougi_leap.mp3",             // ตีปกติระหว่างดับสิ้นซะ: ฟันกลางอากาศ → ฟันซ้ำหลังเป้า (Mixkit "Sword slashes in battle" #2158)
  ryougi_eyes_open: "/characters/ryougi/sfx/ryougi_eyes_open.mp3",   // เปิดเนตรมณะ (จอมืด → ตาวาบ → รอยร้าวแผ่ทั่วแผนที่)
  ryougi_yinyang: "/characters/ryougi/sfx/ryougi_yinyang.mp3",       // หยินหยาง: เยียวยา
  ryougi_mind: "/characters/ryougi/sfx/ryougi_mind.mp3",             // รากฐานจิต: ใบมีดเรืองขาว
  ryougi_sever: "/characters/ryougi/sfx/ryougi_sever.mp3",           // รากฐานจิต: ตัดผลสกิล
  ryougi_dash: "/characters/ryougi/sfx/ryougi_dash.mp3",             // ดับสิ้นซะ: พุ่ง (ชาร์จ → พุ่ง 0.25 → ถึง 0.52 วิ)
  ryougi_crumble: "/characters/ryougi/sfx/ryougi_crumble.mp3",       // ดับสิ้นซะ: พื้นพังทลาย
  ryougi_kill: "/characters/ryougi/sfx/ryougi_kill.mp3",             // สังหารทันที: เส้นตัดขาว → ร่างแยก
  ryougi_bloom_burst: "/characters/ryougi/sfx/ryougi_bloom.mp3",     // หลังดับสิ้นซะ: ซากุระระเบิดออก (คีย์ไม่ชนกับเพลง ryougi_bloom)
  // เพลงระหว่างเนตรมณะ / หลังดับสิ้นซะ (state.skillMusic — อันที่เปิดใหม่กว่าชนะ) · -15.2 / -15.7 LUFS เบากว่าเป้าอยู่แล้ว
  ryougi_eyes: "/characters/ryougi/ryougi_eyes_theme.m4a",
  ryougi_bloom: "/characters/ryougi/ryougi_bloom_theme.m4a",
  // เสียงพากย์เรียวกิ (server/voice.js) — คีย์ = ชื่อไฟล์
  ...Object.fromEntries([
    "turn1", "turn2", "turn3", "turn4", "strike1", "strike2", "strike3", "struck1", "struck2", "basic1", "secondary1", "secondary2", "ult1", "ult2", "kill1", "death1",
  ].map((k) => [`ryougi_v_${k}`, `/characters/ryougi/voice/ryougi_v_${k}.m4a`])),
  // เอมิยะ ชิโร่ (GRID_PLAN §7.18 · contract §4) — Mixkit ฟรี ปรับ ~-16 LUFS (แหล่งที่มา .claude/plans/emiya-sfx-sources.md)
  //  ตีปกติ: จุดปะทะอยู่ต้นไฟล์ (BoardStage เล่นตรงจังหวะปะทะ) · K&B มี 2 จังหวะในไฟล์ (ฮิตที่ 2 ตามหลัง 0.3 วิ)
  ...Object.fromEntries([
    "trace", "trace_excalibur", "break", "capacity", "avalon", "atk_kb", "atk_hrunting", "atk_rule", "atk_nine", "atk_excalibur",
    "throw", "caladbolg_shot", "caladbolg_blast", "smash", "rho", "excalibur", "ubw", "stun",
  ].map((k) => [`emiya_${k}`, `/characters/emiya_shirou/sfx/emiya_${k}.mp3`])),
  // เคนซากิ คาซุมะ (GRID_PLAN §7.19) — ไฟล์จากผู้ใช้ ปรับ -14 LUFS (ffmpeg loudnorm)
  //  การ์ด = รูดการ์ด → ชื่อการ์ด → รูดการ์ดผ่าน ต่อกันในไฟล์เดียว · เล่นต่อคิว ไม่ซ้อนกัน (SFX_QUEUED) · open = กดเปิดแผงการ์ด (เล่นเฉพาะคนกด)
  ...Object.fromEntries([
    "card_slash", "card_beat", "card_tackle", "card_kick", "card_thunder", "card_metal", "card_magnet", "card_mach", "card_time",
    "open", "swipe", "pass", "lightning_blast", "lightning_slash", "lightning_sonic",
  ].map((k) => [`kazuma_${k}`, `/characters/kensaki_kazuma/sfx/kazuma_${k}.m4a`])),
  //  เสียงสังเคราะห์ (numpy — .claude/plans/kazuma-sfx.py) -16 LUFS · atk_* = ตีปกติ (attackSound · จุดปะทะอยู่ต้นไฟล์)
  //  ที่เหลือ = engine.sfx ตรงเหตุการณ์ (henshin_fx แปลงร่างบนกระดาน · rouze ไม่ครบสูตร · metal กันการโจมตี · sonic_dash/sonic_hit · crash ชนสิ่งกีดขวาง · magnet ดึง)
  ...Object.fromEntries([
    "atk_blade", "atk_punch", "atk_blast", "atk_slash",
    "henshin_fx", "unhenshin", "rouze", "metal", "heal", "sonic_dash", "sonic_hit", "crash", "magnet",
  ].map((k) => [`kazuma_${k}`, `/characters/kensaki_kazuma/sfx/kazuma_${k}.m4a`])),
  //  King Form (§7.19.1): การ์ดใหม่ = รูด + ชื่อการ์ด (เสียงจาก soundboard ที่ผู้ใช้อัด) · ชื่อท่า = คิว lightning · wave/four_hit/atk = ผสมจากเสียงเดิม
  ...Object.fromEntries([
    "card_evolution", "card_jack", "card_queen", "card_king", "card_ace", "card_fire", "card_tornado", "card_blizzard", "card_ten", "card_spade",
    "lightning_straight", "lightning_four", "lightning_royal", "atk_king", "atk_straight", "king_wave", "king_four_hit",
  ].map((k) => [`kazuma_${k}`, `/characters/kensaki_kazuma/sfx/kazuma_${k}.m4a`])),
  // อินุอิ ทาคุมิ: เสียงจากผู้ใช้ · ปุ่ม 3 เสียงไล่ระดับ key1/2/3 + ENTER + 103/106/279/ยิง ตัดจาก Sound Effects Henshin And Finisher · standby จาก "เสียงปุ่มและ standby"
  ...Object.fromEntries(["key1", "key2", "key3", "enter", "standby", "henshin2", "exceed", "single", "burst", "charge", "shot", "shot_burst", "startup", "timeout"].map((k) => [`inui_${k}`, `/characters/inui_takumi/sfx/inui_${k}.m4a`])),
  inui_axel: "/characters/inui_takumi/inui_axel_theme.m4a", // เล่นตลอด Start Up
  // เค็นโซ ซุกะ (Bake Magnum): เสียงจาก Mixkit ตัด/ผสม — แหล่งที่มา .claude/plans/kenzo-sfx-sources.md · ยังไม่มีคนฟัง
  ...Object.fromEntries(["shot", "shot2", "open", "card", "chomp", "standby", "henshin", "eject", "corrode", "decay", "again"].map((k) => [`bake_${k}`, `/characters/kenzo_suga/sfx/bake_${k}.mp3`])),
  // โอเบรอน (วอร์ติเกิร์น): เสียงพากย์ 32 ประโยค (ตัดจากคลิปของผู้ใช้ — .claude/plans/oberon-voice-cut.py · -16 LUFS) · เสียงตีปกติ 4 แบบ (-14 LUFS) · เพลงสนาม
  ...Object.fromEntries(Array.from({ length: 32 }, (_, i) => { const k = `obv_v${String(i + 1).padStart(2, "0")}`; return [k, `/characters/oberon_vortigern/voice/${k}.mp3`]; })),
  ...Object.fromEntries(["buster", "quick", "arts", "extra"].map((k) => [`obv_hit_${k}`, `/characters/oberon_vortigern/sfx/obv_hit_${k}.mp3`])),
  obv_theme: "/characters/oberon_vortigern/theme.mp3",
  // Mixkit เน้นเบส (.claude/plans/oberon-sfx-sources.md · -14 LUFS)
  ...Object.fromEntries(["scythe_on", "scrap", "vesper_on", "vesper_off", "vesper_die", "twilight", "rot", "release"].map((k) => [`obv_${k}`, `/characters/oberon_vortigern/sfx/obv_${k}.mp3`])),
  // ไจกะ ทราบัน: Mixkit (ใช้ฟรี ไม่ต้องให้เครดิต · -16 LUFS) — shot = "Gun explosion with long echo" (1700) · load = "Shotgun long pump" (1666) ·
  //  bipod = "Handgun movement" (1668) · bipod_off = "Handgun click" (1660) · craft = "Scary wooden door opening" (190) — เล่นเฉพาะตอนไม่มีคลิป · ยังไม่มีคนฟัง
  ...Object.fromEntries(["shot", "load", "bipod", "bipod_off", "craft"].map((k) => [`chaika_${k}`, `/characters/chaika/sfx/chaika_${k}.mp3`])),
  // เอมิยะ คริซุงุ: kiri_alter = time_altersong ของผู้ใช้ (ตลอด Time Alter) · smg/smoke/place สังเคราะห์ด้วย ffmpeg — ยังไม่มีคนฟัง
  kiri_alter: "/characters/emiya_kiritsugu/kiri_alter_theme.m4a",
  kiri_smg: "/characters/emiya_kiritsugu/sfx/kiri_smg.mp3",
  kiri_smoke: "/characters/emiya_kiritsugu/sfx/kiri_smoke.mp3",
  kiri_place: "/characters/emiya_kiritsugu/sfx/kiri_place.mp3",
  // Mixkit (ใช้ฟรี ไม่ต้องให้เครดิต): reload = Handgun release + movement + click ผสมเป็นหักลำกล้อง-ใส่กระสุน-ปิด · bandage = "Duct tape bandage" · heart = "Fast Heartbeat" ตัดเป็นลูป 8.2 วิ (ลูปตลอด Time Alter)
  kiri_reload: "/characters/emiya_kiritsugu/sfx/kiri_reload.mp3",
  kiri_bandage: "/characters/emiya_kiritsugu/sfx/kiri_bandage.mp3",
  kiri_heart: "/characters/emiya_kiritsugu/sfx/kiri_heart.mp3",
  // คุซาคาเบะ ชินระ (GRID_PLAN §7.32): shinra_inferno = เพลงของผู้ใช้ (ตลอดอุ่นเครื่องพอแล้ว · ปรับ −14 LUFS)
  //  เสียงไฟสังเคราะห์ .claude/plans/shinra-sfx.py (−16 LUFS · ยังไม่มีคนฟัง) — ตีปกติ: จุดปะทะ 0.30 วิ (SHINRA_HIT_P)
  shinra_inferno: "/characters/kusakabe_shinra/shinra_inferno.mp3",
  ...Object.fromEntries(["kick", "kick_blaze", "hero", "storm", "warm", "latom", "latom_boom", "detonate"].map((k) => [`shinra_${k}`, `/effect_sound/shinra/shinra_${k}.m4a`])),
  // มิโดริยะ อิซึคุ (GRID_PLAN §7.33): สังเคราะห์ .claude/plans/midoriya-sfx.py (−16 LUFS · ยังไม่มีคนฟัง) · midoriya_million = ช่วงไคลแมกซ์ตัดจากคลิปของผู้ใช้ (1,000,000% ครั้งที่ไม่มีคลิป)
  ...Object.fromEntries(["punch", "punch_cowl", "cowl", "recoil", "smash_storm", "million_storm"].map((k) => [`midoriya_${k}`, `/effect_sound/midoriya/midoriya_${k}.m4a`])),
  midoriya_million: "/characters/midoriya_izuku/million_sfx.m4a",
  // แม็กน่า สวิง (GRID_PLAN §7.35): สังเคราะห์ .claude/plans/magna-sfx.py (−16 LUFS · ยังไม่มีคนฟัง) · ตีปกติ: จุดปะทะ 0.29 วิ (MAGNA_HIT_P)
  ...Object.fromEntries(["swing", "knuckle", "ball", "bat", "bat_hit", "boost", "throw", "arm", "pull", "fin_hit", "chain_break"].map((k) => [`magna_${k}`, `/effect_sound/magna/magna_${k}.m4a`])),
  // นารุโฮโดะ ริวอิจิ (GRID_PLAN §7.38): เสียงเอฟเฟกต์สังเคราะห์ .claude/plans/naruhodo-sfx.py (−16 LUFS · บลิป −24 · คนดู −19 · ยังไม่มีคนฟัง)
  //  กระดาน (naruhodoFx.js naruEventFx) + HUD (NaruhodoHud.jsx) + ฉากศาล (court/courtAudio.js csfx → naru_<คีย์>)
  ...Object.fromEntries(["point", "scout", "trial_open", "holdit", "objection", "takethat", "gavel", "desk_slam", "blip_low", "blip_mid", "blip_high", "damage", "evidence_ding", "whoosh", "crowd_cheer", "crowd_boo", "splat", "stamp", "penalty"]
    .map((k) => [`naru_${k}`, `/characters/naruhodo_ryuichi/sfx/naru_${k}.mp3`])),
  //  เพลงศาล (state.skillMusic "naru_<court.music>" — characters/naruhodo_ryuichi.js skillMusic · ไฟล์ −12 LUFS ผู้ใช้ขอให้ดัง)
  //  ⚠️ "objection" ชนกับเสียงเอฟเฟกต์ naru_objection → เพลงใช้คีย์ naru_bgm_objection (server ต้องส่งคีย์นี้) · คีย์ naru_bgm_* มีครบทุกเพลง
  ...Object.fromEntries(["trial", "think", "cornered", "trouble", "victory", "pursuit"].map((k) => [`naru_${k}`, `/characters/naruhodo_ryuichi/music/${k}.mp3`])),
  ...Object.fromEntries(["trial", "think", "objection", "cornered", "trouble", "victory", "pursuit"].map((k) => [`naru_bgm_${k}`, `/characters/naruhodo_ryuichi/music/${k}.mp3`])),
  // ดิเอโก้ แบรนโด (อสูรกายดึกดำบรรพ์ · characters/diego_dino.js) — เสียงเอฟเฟกต์สังเคราะห์ .claude/plans/diego-dino-sfx.py (ยังไม่มีคนฟัง)
  //  เสียงพากย์ตัดตามประโยค (Whisper) จากไฟล์ผู้ใช้ → characters/diego_dino/voice · .claude/plans/diego-dino-voice-cut.py · หน้าฟัง diego-dino-voice.html
  ...Object.fromEntries(["claw", "bite", "crack", "virus", "possess", "charge", "slam", "leap", "drain", "revert"].map((k) => [`dino_${k}`, `/effect_sound/diego_dino/dino_${k}.m4a`])),
  // ไอเซ็น มาโคโตะ (aizenFx.js · characters/aizen_makoto.js) — เสียงจาก Mixkit (ผู้ใช้อนุญาตให้โหลด 2026-11-24)
  ...Object.fromEntries(["roar_redking", "roar_grigio", "roar_guebasser", "arrive", "step", "hit_rock", "hit_fire", "hit_wind", "crystal", "possess", "dismount", "orb_arrive", "orb_leave", "calibur", "inferno", "bump", "orb_strike"].map((k) => [`az_${k}`, `/characters/aizen_makoto/sfx/az_${k}.mp3`])),
  elem_crystal: "/characters/aizen_makoto/sfx/az_crystal.mp3", // ปฏิกิริยาตกผลึก (ธาตุหิน — server/element.js)
  ...Object.fromEntries([
    ...Array.from({ length: 13 }, (_, i) => `h${String(i + 1).padStart(2, "0")}`),
    ...Array.from({ length: 22 }, (_, i) => `e${String(i + 1).padStart(2, "0")}`),
    ...Array.from({ length: 6 }, (_, i) => `d${String(i + 1).padStart(2, "0")}`),
    "t01", "t02",
  ].map((k) => [`dino_v_${k}`, `/characters/diego_dino/voice/${k}.m4a`])),
  // Master (GRID_PLAN §7.34): ไฟล์จากผู้ใช้ (แปลง wav → m4a · ยังไม่ปรับความดัง) · เพลงเฟส 1/2 วนจนเปลี่ยนเฟส/ตาย (state.skillMusic)
  ...Object.fromEntries(["melee", "slash", "wave", "revive", "roar", "death", "shockwave", "thunder", "raider", "meteor", "choir", "summon", "swing", "stomp"].map((k) => [`master_${k}`, `/characters/master/master_${k}.m4a`])),
  master_phase1: "/characters/master/phase1.ogg",
  master_phase2: "/characters/master/phase2.ogg",
  // ไรเดอร์ ZECT (GRID_PLAN §7.28): FULL FORCE เล่นตลอดช่วง Clock Up · clock_up = เสียงจาก clock_up.mp4 ของผู้ใช้ (Clock Up รอบที่ไม่มีคลิป)
  //  parry (ชนกัน) / clock_over / kick_charge = สังเคราะห์ด้วย ffmpeg — ยังไม่มีคนฟัง
  full_force: "/theme_song/FULL FORCE.mp3",
  zect_clockup: "/characters/zect/clock_up.m4a",
  zect_parry: "/characters/zect/parry.m4a",
  zect_clockover: "/characters/zect/clock_over.m4a",
  zect_kick_charge: "/characters/zect/kick_charge.m4a",
  //  ตีปกติตามร่าง (สังเคราะห์ ffmpeg · จุดปะทะอยู่ต้นไฟล์): Drake ปืน 2 นัด · TheBee แทง+หึ่ง · Gatack ดาบคู่ · Sasword ฟันหนัก+ฟู่พิษ
  zect_atk_drake: "/characters/zect/atk_drake.m4a",
  zect_atk_bee: "/characters/zect/atk_bee.m4a",
  zect_atk_gatack: "/characters/zect/atk_gatack.m4a",
  zect_atk_sasword: "/characters/zect/atk_sasword.m4a",
  inui_exceed_wait: "/characters/inui_takumi/inui_exceed_wait.m4a", // เพลงรอ Exceed Charge
  kazuma_king: "/characters/kensaki_kazuma/kazuma_king_theme.mp3", // Round ZERO ～BLADE BRAVE (ไฟล์จากผู้ใช้) เล่นตลอดร่างคิง
  ...Object.fromEntries(["loop", "scan", "absorb", "evolution"].map((k) => [`kazuma_king_${k}`, `/characters/kensaki_kazuma/sfx/king/kazuma_king_${k}.m4a`])),
  // ทราฟาก้า ลอว์ (GRID_PLAN §7.20) — ไฟล์จากผู้ใช้ (เสียงเปิด/ปิด ROOM ต่อกันในไฟล์เดียว · ตัดที่ 4.995 วิ) -16 LUFS
  law_room_open: "/characters/trafalgar_law/sfx/law_room_open.m4a",
  law_room_close: "/characters/trafalgar_law/sfx/law_room_close.m4a",
  //  เสียงเหตุการณ์ (สังเคราะห์ numpy — .claude/plans/law-sfx.py) -16 LUFS · atk = ตีปกติ (จุดปะทะ 100 ms) · mark เบากว่า 8 dB
  ...Object.fromEntries([
    "atk", "cut", "shuffle", "takt", "throw", "throw_hit", "shamble", "squeeze", "mark", "rock_down",
  ].map((k) => [`law_${k}`, `/characters/trafalgar_law/sfx/law_${k}.m4a`])),
  //  เสียงพากย์ (Law Sound Effects Pack OPPW4 จากผู้ใช้ ตัดเป็นประโยค · -3.3 dB ทั้งชุด) — server/voice.js + ชื่อท่าตอนท่าออกผล
  ...Object.fromEntries([
    "room", "shambles", "takt", "gamma", "mess", "shock",
    "atk1", "atk2", "atk3", "atk4", "turn1", "turn2", "turn3", "hit1", "hit2",
  ].map((k) => [`law_v_${k}`, `/characters/trafalgar_law/voice/law_v_${k}.m4a`])),
  // ยูกิ มาโคโตะ: เกิดใหม่เป็นประตู — ฉากระเบิด 14 วิ (riser → ระเบิดที่ 2.6 วิ → หางยาว fade 10–14 วิ · -13 LUFS ตั้งใจให้ดังกว่าเสียงอื่น ห้ามหรี่)
  //  ออร่ารวมตัวตอนเริ่มนับถอยหลัง (6 วิ · -18 LUFS) — board/yukiFx.js · ฉากระเบิด board/YukiBoom.jsx
  yuki_boom: "/characters/yuki_makoto/sfx/yuki_boom.mp3",
  yuki_aura: "/characters/yuki_makoto/sfx/yuki_aura.mp3",  // เพลงระหว่างนับถอยหลัง (state.skillMusic "yuki_charge")
  yuki_charge: "/characters/yuki_makoto/yuki_charge_theme.mp3",
  // เสียงพากย์ (server/voice.js) — คีย์ = ชื่อไฟล์
  ...Object.fromEntries([
    "start1", "start2", "start3", "hit1", "hit2", "hit3", "hit4", "hit5", "hit6", "hit7", "hit8", "hit9",
  ].map((k) => [`yuki_v_${k}`, `/characters/yuki_makoto/voice/yuki_v_${k}.m4a`])),
  action_button: "/effect_sound/click.mp3",
  // เสียง UI ทั้งระบบ (ผู้ใช้สั่ง 2026-11-14 · Kenney UI Audio + Interface Sounds CC0 — Claude เลือก · public/effect_sound/ui/LICENSE-kenney.txt) — เล่นผ่าน uiSound(kind)
  ui_hover: "/effect_sound/ui/hover.ogg",
  ui_open: "/effect_sound/ui/open.ogg",
  ui_close: "/effect_sound/ui/close.ogg",
  ui_tab: "/effect_sound/ui/tab.ogg",
  ui_toggle_on: "/effect_sound/ui/toggle_on.ogg",
  ui_toggle_off: "/effect_sound/ui/toggle_off.ogg",
  ui_select: "/effect_sound/ui/select.ogg",
  ui_back: "/effect_sound/ui/back.ogg",
  ui_deny: "/effect_sound/ui/deny.ogg",
  ui_confirm: "/effect_sound/ui/confirm.ogg",
  ui_notify: "/effect_sound/ui/notify.ogg",
  ui_item: "/effect_sound/ui/item.ogg",
  ui_coin: "/effect_sound/ui/coin.ogg",
  ui_tick: "/effect_sound/ui/tick.ogg",
  trun_change: "/effect_sound/trun_change.wav",
  attack: "/effect_sound/attack.wav",
  death_boom: "/effect_sound/death_boom.mp3", // (เลิกใช้ 2026-12-03 — แทนด้วย death_pipe) ตกรอบบนกระดาน: ระเบิด (Mixkit ฟรี — Fire spell with explosion)
  death_pipe_chaika: "/effect_sound/death_pipe_chaika.mp3", // ไจกะตกรอบ (หลังคลิป death ของกระสุนเทพ — ผู้ใช้ 2026-12-04 "ให้ดังกว่านี้"): death_pipe ดัน -8.9 → -6.3 LUFS (+2.6 dB · peak -0.9 dBFS ไม่แตก) + เด่นคนเดียว (FOCUS_SFX)
  death_pipe: "/effect_sound/death_pipe.mp3", // ตกรอบบนกระดาน: เสียงท่อเหล็กตก (ไฟล์จากผู้ใช้ 2026-12-03 — ผู้ใช้สั่ง "ให้ดังๆ" · ดันที่ตัวไฟล์ -8.9 LUFS + limiter · เอฟเฟกต์อื่น -14)
  notificate: "/effect_sound/notificate.mp3", // ฉากตาเดินของคนอื่น (ระบบกระดาน)
  notificate_mine: "/effect_sound/notificate_mine.mp3", // ฉากตาเดินของเรา (ระบบกระดาน)
};
// เสียงพากย์ฮาคุโนะ (Moon Cell · ไฟล์ผู้ใช้ตัดตามช่วงเงียบ — ก่อน 1:46 ชาย หลังจากนั้นหญิง · .claude/plans/mooncell-voice-cut.py)
for (const [side, n] of [["m", 21], ["f", 20]]) {
  for (let i = 1; i <= n; i++) { const k = String(i).padStart(2, "0"); FILES[`hakuno_v_${side}${k}`] = `/mooncell/voice/hakuno_${side}_${k}.mp3`; }
}

// เพลงที่มี intro หนึ่งครั้ง แล้วจึงเปลี่ยนเป็น theme ที่วนลูป — name → [intro, loop] (FILES[name] = intro)
//  intro กับ loop เป็นคนละ element (loop โหลดรอไว้ระหว่าง intro) แล้วสลับก่อน intro จบเล็กน้อย = ต่อกันไม่มีช่องเงียบ (ดู getMusic)
const MUSIC_SEQUENCES = {
  kate_storm: ["/characters/kate_emiliko/kate_theme_intro.m4a", "/characters/kate_emiliko/kate_theme_loop.mp3"],
  yuna_idol: ["/characters/yuna/yuna_idol_intro.m4a", "/characters/yuna/yuna_idol_loop.mp3"],
  gray_ult: ["/characters/gray/gray_skill3_contro.m4a", "/characters/gray/gray_skill3_standBy.m4a"],
};

// เพลงที่อยู่กลุ่มเดียวกัน = สลับไฟล์กันแล้ว "เล่นต่อจากตำแหน่งเดิม" (เช่นเพลงกลางวัน/กลางคืนของท่าเดียวกัน)
//  key = ชื่อเพลงใน FILES · value = ชื่อกลุ่ม — ตอนนี้ยังไม่มีเพลงที่ใช้
const MUSIC_POSITION_GROUPS = {
  // ห้ามจับเพลงต่างเพลงที่ยาวไม่เท่ากันเป็นกลุ่มเดียวกัน — ตอนสลับจะ carry ตำแหน่งข้ามมา
  //  แล้วเพลงใหม่ที่ยังไม่โหลด metadata จะมี duration = NaN -> seek เลยจุดจบเพลง = เงียบสนิท
};

// สัดส่วนผสมเสียง: เอฟเฟกต์/เสียงพากย์ต้องเด่นกว่าเพลงประกอบ (เพลงเป็นพื้นหลัง)
//  ระหว่างวีดีโอเพลงถูกพักอยู่แล้ว วีดีโอจึงเต็ม 1 ได้โดยไม่แย่งกับเพลง
//  เดิม 0.5 (-6 dB) ผู้เล่นบอกว่าเพลงเบาเกินไป -> 0.75 (-2.5 dB) เอฟเฟกต์ยังเด่นกว่าเพลงอยู่
const MUSIC_BASE = 0.75;
const SFX_BASE = 1;
const CLICK_BASE = 0.55;
const VIDEO_BASE = 1;

// ความดังต่อไฟล์ (สร้างจากการวัดจริง: RMS แบบตัดช่วงเงียบ) — ไฟล์ต้นฉบับดังไม่เท่ากันมาก (ต่างกันถึง ~30 dB)
//  เป้า: เพลง -14 · เอฟเฟกต์ -14 · วีดีโอ -16 dBFS — ลดได้อย่างเดียว (HTMLAudio ตั้ง volume เกิน 1 ไม่ได้)
//  ไฟล์ที่เบากว่าเป้ามากถูกทำให้ดังขึ้นที่ตัวไฟล์แล้ว (ต้นฉบับสำรองไว้ที่ R2 _backup_audio/)
//  ไฟล์ใหม่ที่ไม่อยู่ในตาราง = 1 (ไม่ลด) · key = path ของไฟล์ (ตรงกับ FILES / MUSIC_SEQUENCES / วีดีโอ src)
const LOUDNESS_GAIN = {
  "/characters/muimi/muimi_skill3_short.mp4": 0.88,
  "/characters/muimi/mumi_ub_hit.mp3": 0.79,
  "/overload_force/overload_force_theme.mp3": 0.53,
  // การเดินทาง (วัดด้วย Web Audio: RMS บล็อก 0.4 วิ ตัดบล็อกที่เบากว่า -50 dBFS) — ไฟล์ที่เบากว่า -14 อยู่แล้วไม่อยู่ในตาราง
  //  ⚠️ map2 กลางคืน (Full Bloom in the Breeze.mp3) เบากว่าเป้า ~5 dB — ต้องเข้ารหัสใหม่ให้ดังขึ้นที่ตัวไฟล์ถ้าต้องการให้เท่ากัน
  "/journey/map1/Fire Emblem Engage Faraway Holy Land (Flare).mp3": 0.61,
  "/journey/map2/Fire Emblem Engage Full Bloom in the Breeze (Blossom).mp3": 0.59,
  "/journey/map3/Fire Emblem Engage Trial of Dawn (Heal Us).mp3": 0.7,
  "/journey/map4/Fire Emblem Engage Trial of the Pact (Connect Us).mp3": 0.62,
  "/journey/map6/Fire Emblem Engage Tear Streaked (Ice).mp3": 0.66,
  "/journey/map6/Fire Emblem Engage Tear Streaked.mp3": 0.66,
  "/journey/map7/Fire Emblem Engage Distorted Flash of Light (Battle).mp3": 0.71,
  "/theme_song/battle_phase.mp3": 0.65,
  "/theme_song/day_4.0.mp3": 0.78,
  "/theme_song/main_home_4.0.mp3": 0.69,
  "/theme_song/main5.0.mp3": 0.85, // Epic of Remnant (ผู้ใช้เปลี่ยน 2026-11-14) -12.6 LUFS
  "/theme_song/lobby5.0.mp3": 1, // Board Games (ผู้ใช้เปลี่ยน 2026-11-14) ต้นฉบับ -17.2 → ดันที่ไฟล์ loudnorm -14 LUFS
  "/characters/yugi_muto/destiny.m4a": 0.75, // ยูกิ มุโต้ destiny -11.5 LUFS (60 วิแรก) → ~-14
  "/characters/echo/echo_queen_theme.mp3": 0.65, // -10.2 LUFS (ffmpeg ebur128 ช่วง 20 วิแรก)
  // ยูนะ (ffmpeg ebur128 ช่วง 60 วิแรก) — Smile for You -14.8 / skill3.mp4 -13.9 อยู่ที่เป้าแล้ว
  "/characters/yuna/yuna_delete.mp3": 0.58, // -9.2 LUFS
  "/characters/yuna/yuna_longing.mp3": 0.63, // -10.0 LUFS
  "/characters/yuna/yuna_idol_intro.m4a": 0.52, // -8.3 LUFS
  "/characters/yuna/yuna_idol_loop.mp3": 0.52, // -8.4 LUFS
  "/characters/yuki_makoto/yuki_charge_theme.mp3": 0.6, // -9.6 LUFS → ~-14
  // Fodlan (ffmpeg ebur128 ทั้งไฟล์) — ผู้ใช้ขอให้ดังกว่าเพลงอื่น (2026-10-27): เป้า -11.3 LUFS (เพลงอื่น -14)
  //  เพลงปกติ 5 เพลงดันที่ตัวไฟล์ + limiter แล้ว (-11.3) · เพลงสภาพอากาศดังเกินเป้า ลดด้วยตารางนี้
  "/fodlan/music/stage1_wx.mp3": 0.81, // -9.5 LUFS
  "/fodlan/music/stage2_wx.mp3": 0.8, // -9.4 LUFS
  "/fodlan/music/stage3_wx.mp3": 0.7, // -8.2 LUFS
  "/fodlan/music/stage4_wx.mp3": 0.83, // -9.7 LUFS
  "/fodlan/music/stage5_wx.mp3": 0.72, // -8.5 LUFS
  // Nautilus (ffmpeg ebur128 ทั้งไฟล์ 2026-11-19 · เป้า -14 LUFS)
  // Nautilus: ชั้น 1–4 เพลงเบากว่าเสียงบรรยากาศ ≈ −24 LUFS · ปลาวาฬ ≈ −20 · ชั้น 5 ดังกว่าเสียงเอฟเฟกต์ ≈ −12.7 (ผู้ใช้สั่ง 2026-11-19)
  "/nautilus/bgm.mp3": 0.47, // -9.4 LUFS → −16 (ผู้ใช้ 2026-11-19: เพลงเบาไป)
  "/nautilus/bgm_abyss.mp3": 0.6, // -8.3 LUFS → ≈ −12.7 · ชั้น 5 เพลงดังกว่าเสียงเอฟเฟกต์/บรรยากาศ (ผู้ใช้สั่ง 2026-11-19)
  "/nautilus/bgm_1.mp3": 1, // ไฟล์ทำใหม่ที่ −16 LUFS (ผู้ใช้ 2026-11-19: เพลงชั้น 1–4 เบาไป)
  "/nautilus/bgm_2.mp3": 1, // -16.6 LUFS → −16.6
  "/nautilus/bgm_3.mp3": 0.56, // -10.9 LUFS → −16
  "/nautilus/bgm_4.mp3": 0.47, // -9.4 LUFS → −16
  "/nautilus/bgm_5.mp3": 0.78, // -10.6 LUFS → ≈ −12.7 (เท่า Genjitsu — ชั้นลึกเพลงดังกว่าเสียงเอฟเฟกต์)
  // บานาจ ลิงซ์: คลิปจากผู้ใช้ปรับไฟล์เป็น -13 LUFS แล้ว — ลดอีก ~1.5 dB ให้อยู่ช่วงเดียวกับคลิปอื่น (-14 ถึง -16)
  // Road Trip (ยังไม่มีไฟล์ — วัด ffmpeg ebur128 แล้วใส่ค่าจริงเมื่อผู้ใช้ส่งมา · เป้า -14 LUFS)
  "/roadtrip/music/stop_day.mp3": 1,
  "/roadtrip/music/stop_night.mp3": 1,
  "/roadtrip/music/motel.mp3": 1,
  "/roadtrip/music/combat_day.mp3": 1,
  "/roadtrip/music/combat_night.mp3": 1,
  "/roadtrip/music/onvan.mp3": 1,
  "/roadtrip/music/boss.mp3": 1,
  "/roadtrip/music/over.mp3": 1,
  "/roadtrip/music/intro.mp3": 1,
  "/characters/sliver_bullet/sliver_bullet_skill3.mp4": 0.84,
  "/characters/sliver_bullet/banagher_ntd.mp4": 0.84,
  "/characters/sliver_bullet/banagher_ntd_shot.mp4": 0.84,
  "/characters/sliver_bullet/banagher_skill1.mp4": 0.84,
  "/characters/sliver_bullet/banagher_guard.mp4": 0.84,
  "/characters/sliver_bullet/banagher_reload.mp4": 0.84,
  "/characters/sliver_bullet/banagher_beam.mp4": 0.84,
  "/characters/sliver_bullet/banagher_beam_ntd.mp4": 0.84,
  "/characters/sliver_bullet/banagher_beam_ult.mp4": 0.84,
  "/characters/sliver_bullet/banagher_skill3.mp4": 0.84,
  // เกรย์ (ffmpeg ebur128 ทั้งไฟล์) — contro -14.6 / standBy -14.1 / skill3_intro.mp4 -16.2 / skill3_final.mp4 -15.5 อยู่ที่เป้าแล้ว ไม่อยู่ในตาราง
};
function pathGain(path) { return LOUDNESS_GAIN[path] ?? 1; }
// ลงทะเบียนเสียงเพิ่มตอนรันไทม์ (Road Trip: roadtrip/sfxManifest.js → roadtrip/rtAudio.js) · ชื่อซ้ำของเดิม = ไม่ทับ
//  gainsDb = ปรับความดังต่อชื่อ (dB · ลดได้อย่างเดียว เพดาน volume 1)
export function registerSounds(map, gainsDb = {}) {
  for (const [name, path] of Object.entries(map || {})) {
    if (!path || FILES[name]) continue;
    FILES[name] = path;
    const db = Number(gainsDb && gainsDb[name]);
    if (Number.isFinite(db) && LOUDNESS_GAIN[path] == null) LOUDNESS_GAIN[path] = Math.min(1, Math.pow(10, db / 20));
  }
}
export function hasSound(name) { return !!FILES[name]; }
export function soundPath(name) { const f = FILES[name]; return Array.isArray(f) ? f[0] : f || null; }
export function soundGain(name) { return pathGain(FILES[name]); }
const activeSfx = new Map();
const musicSuspensions = new Set();

// ปรับความดังรายเพลง (นอกเหนือจาก LOUDNESS_GAIN) ให้สมดุลกับเพลงอื่น
const MUSIC_TRACK_SCALE = {
  // การเดินทาง ภูมิภาค 2 กลางคืน: ไฟล์เบากว่าเพลงอื่น ~5 dB (-19 เทียบ -14 dBFS) — ดันขึ้นให้เท่ากัน (ชนเพดาน volume 1 เมื่อหลอดเสียงสูง)
  journey_2_night: 1.78,
  // Colony: ไฟล์ดังไม่เท่ากัน (-9 / -12.3 / -14.3 / -11 LUFS) — ลดลงให้ใกล้ -14 เท่าเพลงอื่น
  colony_1: 0.56, colony_2: 0.82, colony_alert: 0.71,
  // เพลงม่านแดงของเคท: ห้ามมีอะไรกลบ (ผู้ใช้สั่ง) — ดันเต็มหลอด (0.75 × 1.34 ≈ 1 × หลอดเสียง) ดู FEATURED_MUSIC
  kate_storm: 1.34,
  // ร้อนแรงดังไฟของยูนะ: เพลงไอดอลต้องเด่นกว่าเพลงร้องปกติ (ผู้ใช้สั่ง "พิเศษและอลังการกว่า") — เต็มหลอดแบบม่านแดง
  yuna_idol: 1.34,
  // รองโกมิเนียตของเกรย์: เพลงชาร์จ 2 เทิร์นต้องครองฉาก — เต็มหลอดแบบม่านแดง
  gray_ult: 1.34,
  // เพลงศาลของนารุโฮโดะ: ผู้ใช้ขอให้ดังกว่าเพลงต่อสู้ (2026-11-20 · ไฟล์ −12 LUFS แล้ว) — ดันเกือบเต็มหลอด (0.75 × 1.3 ≈ 0.98)
  ...Object.fromEntries(["trial", "think", "cornered", "trouble", "victory", "pursuit"].flatMap((k) => [[`naru_${k}`, 1.3], [`naru_bgm_${k}`, 1.3]])),
  naru_bgm_objection: 1.3,
};
// เพลงเด่น: ระหว่างเล่น เพลงนี้ไม่ถูกหรี่โดยลูปเสียงเฉพาะกิจ และเอฟเฟกต์/ลูปเสียงทุกตัวเบาลงเหลือค่านี้ (หยุดเพลงเมื่อไหร่กลับปกติเอง)
//  เพลงพื้นหลังภูมิภาคไม่ซ้อนอยู่แล้ว (เล่นได้ทีละเพลง — stopMusicExcept)
const FEATURED_MUSIC = { kiri_alter: 1, inui_axel: 1, full_force: 1, kate_storm: 0.55, yuna_idol: 0.6, gray_ult: 0.6, joshua_phoenix_theme: 1 }; // โจชัว: เพลงนกไฟไม่ถูกลูปไฟ+ปีกกดเหลือ 25% (ผู้ใช้: เพลงเบาไป)
function sfxDuck() {
  const d = currentMusic && !musicSuspensions.size ? FEATURED_MUSIC[currentMusic] : undefined;
  return d ?? 1;
}
// "หรี่เพลงหลัก" (patch 3.4.2): ระหว่างมีลูปเสียงเฉพาะกิจเล่นอยู่
//  เพลง BGM ปกติจะถูกหรี่ลงแทนที่จะหยุด เพราะเอฟเฟกต์เพลงใน App.jsx สั่งเล่นซ้ำทุกครั้งที่ state เปลี่ยน
//  (ถ้าใช้ pause จะถูกสั่ง play() กลับมาทันทีในบรอดแคสต์ถัดไป)
let musicDuck = 1;
let loopSfx = null; // ลูปเสียงเฉพาะกิจที่เล่นอยู่ (ดู startLoopSfx ท้ายไฟล์)
function musicPath(name) {
  const sequence = MUSIC_SEQUENCES[name];
  return sequence ? sequence[musicCache[name]?._echoSequenceStage || 0] : FILES[name];
}
function trackVolume(name) {
  return Math.min(1, MUSIC_BASE * pathGain(musicPath(name)) * (MUSIC_TRACK_SCALE[name] ?? 1) * masterGain() * channelGain("music") * (FEATURED_MUSIC[name] ? 1 : musicDuck));
}

// ---------- master volume (จำค่าไว้ใน localStorage) ----------
let masterVolume = 0.8;
try {
  const saved = parseFloat(localStorage.getItem("echo_vol"));
  if (!Number.isNaN(saved)) masterVolume = Math.max(0, Math.min(1, saved));
} catch {}
const volListeners = new Set();

// ทุกแหล่งเสียงต้องผ่าน curve เดียวกัน ไม่งั้นสัดส่วนความดังจะเพี้ยนไปตามตำแหน่งหลอด
//  (ก่อนหน้านี้เพลง/เอฟเฟกต์คูณ masterVolume ตรงๆ แต่วีดีโอกับลูปเสียงคูณ masterVolume² —
//   ที่หลอด 0.8 เพลงได้ 0.80 แต่วีดีโอได้ 0.51 และยิ่งหรี่หลอดยิ่งถ่างออกจากกัน)
//  เลขชี้กำลัง 1.6 อยู่กึ่งกลาง: หรี่แล้วรู้สึกเปลี่ยนจริง แต่ไม่ทำให้เพลงเบาลงมากเหมือนยกกำลังสอง
export function masterGain() { return Math.pow(masterVolume, 1.6); }

export function getMasterVolume() { return masterVolume; }

// ---------- ระดับเสียงแยกช่อง (คูณต่อจาก master · จำใน localStorage "echo_vol_ch") ----------
//  music = เพลง/เพลงประจำฉาก/ลูปเสียงแทนเพลง/เสียงบรรยากาศ Fodlan · sfx = เอฟเฟกต์
//  voice = เสียงพากย์ (socket "sfx" ที่มี voice หรือไฟล์ใต้ /voice/) · video = เสียงในคลิปวีดีโอ
export const VOLUME_CHANNELS = ["music", "sfx", "voice", "video"];
const channelVolume = { music: 1, sfx: 1, voice: 1, video: 1 };
try {
  const saved = JSON.parse(localStorage.getItem("echo_vol_ch") || "null");
  if (saved && typeof saved === "object") for (const ch of VOLUME_CHANNELS) {
    const v = Number(saved[ch]);
    if (Number.isFinite(v)) channelVolume[ch] = Math.max(0, Math.min(1, v));
  }
} catch {}
export function getChannelVolume(ch) { return channelVolume[ch] ?? 1; }
export function channelGain(ch) { return Math.pow(channelVolume[ch] ?? 1, 1.6); }
export function setChannelVolume(ch, v) {
  if (!(ch in channelVolume)) return;
  channelVolume[ch] = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("echo_vol_ch", JSON.stringify(channelVolume)); } catch {}
  applyVolumes();
}
const isVoicePath = (path) => typeof path === "string" && path.includes("/voice/");
const sfxChannel = new WeakMap(); // audio element → "sfx" | "voice"
export function videoVolume(src) { return VIDEO_BASE * pathGain(src) * masterGain() * channelGain("video"); } // ให้ <video> ใช้ (ผ่าน curve เดียวกัน)
export function onVolumeChange(fn) { volListeners.add(fn); return () => volListeners.delete(fn); }
export function setMasterVolume(v) {
  masterVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem("echo_vol", String(masterVolume)); } catch {}
  applyVolumes();
}
function applyVolumes() {
  if (currentMusic) getMusic(currentMusic).volume = trackVolume(currentMusic);
  if (loopSfx) loopSfx.volume = loopVolume(loopSfx._echoName); // ลูปเสียงเฉพาะกิจต้องตามหลอดเสียงด้วย
  for (const [a, base] of activeSfx) a.volume = Math.min(1, base * masterGain() * channelGain(sfxChannel.get(a) || "sfx"));
  volListeners.forEach((fn) => fn(masterVolume));
}

let currentMusic = null;
// seq ล่าสุด "ต่อเพลง" (ไม่ใช่ต่อการสลับเพลง): จำไว้แม้เพลงถูกพัก/สลับออก
// -> กลับมาเล่นเพลงเดิมด้วย seq เดิม (เช่น หลังจบ cutscene ของคนอื่น) = เล่นต่อจากจุดเดิม ไม่เริ่มใหม่
// -> seq ใหม่ (เปิดท่าครั้งใหม่ / คนอื่นเปิดท่าเพลงเดียวกันทับ) = เริ่มจากต้น
const musicSeq = {};
const musicCache = {};
// เพลง intro → loop (MUSIC_SEQUENCES): สอง element ต่อเพลง [intro, loop] · musicCache[name] = ตัวที่ใช้อยู่ (_echoSequenceStage 0/1)
const seqEls = {};
function musicTrack(name, src, loop, stage) {
  const a = new Audio(src);
  a.loop = loop;
  a._echoSequenceStage = stage;
  a.addEventListener("playing", () => {
    // A delayed play() must not revive a track after a cutscene or another song took over.
    if (currentMusic !== name || musicSuspensions.size || musicCache[name] !== a) a.pause();
  });
  return a;
}
// กลับไปต้น intro (stage 0) / ไปช่วง loop (stage 1)
function seqStage(name, stage) {
  const els = seqEls[name];
  if (!els) return;
  clearTimeout(els[0]._echoSwap);
  if (stage === 0) { els[1].pause(); try { els[1].currentTime = 0; } catch { /* ยังไม่มี metadata */ } }
  musicCache[name] = els[stage];
}
function getMusic(name) {
  if (!musicCache[name]) {
    const sequence = MUSIC_SEQUENCES[name];
    if (sequence) {
      const intro = musicTrack(name, sequence[0], false, 0), loop = musicTrack(name, sequence[1], true, 1);
      loop.preload = "auto"; // โหลดรอไว้ระหว่าง intro
      seqEls[name] = [intro, loop];
      // ต่อ loop ก่อน intro จบ ~60ms (ปล่อย intro เล่นหางจนจบเอง) — ended ของบางเบราว์เซอร์มาช้า = เงียบเป็นช่วง
      const toLoop = () => {
        clearTimeout(intro._echoSwap);
        if (musicCache[name] !== intro || currentMusic !== name || musicSuspensions.size) return;
        seqStage(name, 1);
        try { loop.currentTime = 0; } catch { /* ยังไม่มี metadata */ }
        loop.volume = trackVolume(name); // ไฟล์ช่วงถัดไปดังไม่เท่าไฟล์แรก
        playCurrentMusic(name, loop);
      };
      // ตั้งเวลาสลับจากเวลาที่เหลือจริง · ตื่นมาแล้วยังไม่ถึง (สะดุดโหลด/กระโดด) = ตั้งใหม่
      const arm = () => {
        clearTimeout(intro._echoSwap);
        if (intro.paused || musicCache[name] !== intro || !isFinite(intro.duration)) return;
        const left = intro.duration - intro.currentTime;
        if (left <= 0.08) toLoop();
        else intro._echoSwap = setTimeout(arm, Math.max(15, (left - 0.06) * 1000));
      };
      intro.addEventListener("playing", arm);
      intro.addEventListener("seeked", arm);
      intro.addEventListener("pause", () => clearTimeout(intro._echoSwap));
      intro.addEventListener("ended", toLoop);
      musicCache[name] = intro;
    } else {
      musicCache[name] = musicTrack(name, FILES[name], !RT_NO_LOOP.has(name), 0);
    }
  }
  musicCache[name].volume = trackVolume(name);
  return musicCache[name];
}

function playCurrentMusic(name, a) {
  if (musicSuspensions.size || currentMusic !== name) return;
  applyHandoff(name, a);
  a.play().then(() => {
    if (musicSuspensions.size || currentMusic !== name) a.pause();
  }).catch(() => armUnlock());
}
// เบราว์เซอร์ที่ยังไม่ให้เล่นเสียงเอง (ไม่ใช่โปรแกรม ECHO) -> ลองเล่นเพลงปัจจุบันอีกครั้งเมื่อผู้เล่นแตะจอครั้งแรก
let unlockArmed = false;
function armUnlock() {
  if (unlockArmed || typeof document === "undefined") return;
  unlockArmed = true;
  const retry = () => {
    unlockArmed = false;
    document.removeEventListener("pointerdown", retry, true);
    document.removeEventListener("keydown", retry, true);
    if (currentMusic) playCurrentMusic(currentMusic, getMusic(currentMusic));
  };
  document.addEventListener("pointerdown", retry, true);
  document.addEventListener("keydown", retry, true);
}
// เพลงต่อจากหน้าแรกของโปรแกรม: launcher ส่ง #music=main5&mt=<วินาที> มากับ URL ของห้อง
//  -> เพลงเดียวกันเล่นต่อจากจุดเดิมแทนที่จะเริ่มใหม่ (ใช้ครั้งเดียว แล้วล้าง hash ทิ้ง)
//  &vol=<0..1> = ระดับเสียงที่ตั้งไว้ในหน้าแรก → หน้าเกมเริ่มที่ระดับเดียวกัน (localStorage แยกตาม origin ของห้อง)
let handoff = null;
try {
  const h = new URLSearchParams((typeof location !== "undefined" && location.hash || "").slice(1));
  const t = parseFloat(h.get("mt"));
  if (h.get("music") && Number.isFinite(t)) handoff = { name: h.get("music"), t };
  const vol = h.has("vol") ? parseFloat(h.get("vol")) : NaN;
  if (Number.isFinite(vol) && vol >= 0 && vol <= 1) setMasterVolume(vol);
  // &ui=dark|light = โหมดมืดที่ตั้งไว้ในหน้าแรกของโปรแกรม (desktop/main.js enterGame) → หน้าเกมใช้ค่าเดียวกัน
  const ui = h.get("ui");
  if (ui === "dark" || ui === "light") {
    // ไม่ import uiTheme.js (เทสต์รันไฟล์นี้แบบสคริปต์) — เขียนค่าเดียวกับ uiTheme.setUiTheme: localStorage + <html data-ui>
    try { localStorage.setItem("echo_ui_theme", ui); } catch { /* ไม่มีที่เก็บ */ }
    if (typeof document !== "undefined") document.documentElement.dataset.ui = ui;
  }
  if (h.has("mt") || h.has("vol") || h.has("ui")) history.replaceState(null, "", location.pathname + location.search);
} catch { /* ไม่มี location (เทสต์) */ }
function applyHandoff(name, a) {
  if (!handoff || handoff.name !== name) return;
  const t = handoff.t; handoff = null;
  const seek = () => { try { a.currentTime = a.duration && isFinite(a.duration) ? t % a.duration : t; } catch { /* ยังไม่มี metadata */ } };
  if (a.readyState >= 1) seek(); else a.addEventListener("loadedmetadata", seek, { once: true });
}

// Foreground video/voice owns the audio until its component releases this lease.
//  เสียงที่ไม่ได้อยู่ใน musicCache (เสียงบรรยากาศ Fodlan — Web Audio) ฟังผ่าน onMusicSuspend ให้เงียบตามกัน
const suspendListeners = new Set();
export function isMusicSuspended() { return musicSuspensions.size > 0; }
export function onMusicSuspend(fn) { suspendListeners.add(fn); return () => suspendListeners.delete(fn); }
const notifySuspend = (on) => suspendListeners.forEach((fn) => { try { fn(on); } catch { /* ผู้ฟังพังห้ามทำให้เพลงพัง */ } });
export function suspendMusic() {
  const token = {};
  musicSuspensions.add(token);
  for (const a of Object.values(musicCache)) a.pause();
  if (musicSuspensions.size === 1) notifySuspend(true);
  return () => {
    if (!musicSuspensions.delete(token)) return;
    if (musicSuspensions.size) return;
    notifySuspend(false);
    if (currentMusic) playMusic(currentMusic);
  };
}

// seq: identity ของการเปิดเพลงสกิล — เปิดท่าใหม่/คนใหม่ทับเพลงเดิม = seq ใหม่ -> เริ่มจากต้น
// เพลงทั่วไป (main_home) ไม่ส่ง seq -> เล่นต่อจากจุดเดิม (เฉพาะในแมตช์)
export function playMusic(name, seq) {
  if (!FILES[name]) return;
  let a = getMusic(name);
  // สลับเพลงภายในกลุ่มเดียวกัน (MUSIC_POSITION_GROUPS): จำตำแหน่งเพลงเดิมไว้เล่นต่อ
  const group = MUSIC_POSITION_GROUPS[name];
  let carryPos = null;
  if (group && currentMusic && currentMusic !== name && MUSIC_POSITION_GROUPS[currentMusic] === group) {
    const prev = getMusic(currentMusic);
    carryPos = prev.currentTime || 0;
  }
  // seq เดิมของเพลงนี้ (จำข้ามการพัก/สลับเพลง) — เปลี่ยนเมื่อไหร่ค่อยเริ่มเพลงใหม่จากต้น
  const isNewSeq = seq != null && seq !== musicSeq[name];
  if (isNewSeq) {
    musicSeq[name] = seq;
    if (seqEls[name] && a._echoSequenceStage !== 0) { seqStage(name, 0); a = getMusic(name); } // intro → loop: กลับไปต้น intro
    a.currentTime = 0; // การเปิดร่างครั้งใหม่ (กดใหม่/โดนคนอื่นทับ) -> เริ่มจากต้น
  }
  if (carryPos != null) {
    // เพลงใหม่อาจสั้นกว่าเพลงเดิม -> วนตำแหน่งด้วย modulo (ยังไม่รู้ความยาว = ใส่ตรงๆ แล้วปล่อยให้เบราว์เซอร์ clamp)
    const dur = a.duration;
    try { a.currentTime = dur && isFinite(dur) && dur > 0 ? carryPos % dur : carryPos; } catch { /* metadata ยังไม่มา */ }
  }
  const changed = currentMusic !== name;
  currentMusic = name;
  stopMusicExcept(name);
  if (changed || isNewSeq || a.paused) playCurrentMusic(name, a);
}
// หยุดทุกแทร็กยกเว้นตัวที่ระบุ — ตาข่ายกันเพลงซ้อน
//  playMusic พักเฉพาะแทร็กที่ currentMusic ชี้อยู่ ถ้าตัวแปรนั้นหลุดซิงก์เมื่อไหร่
//  (เช่นมีอะไรสั่งเล่นข้ามทาง หรือ effect ทำงานสลับกันหลายตัว) จะมีแทร็กเก่าค้างเล่นอยู่เงียบ ๆ
//  เรียกตัวนี้ก่อนเปลี่ยนเพลงจะการันตีว่าเหลือเสียงเดียวจริง ๆ
export function stopMusicExcept(keep) {
  for (const [name, a] of Object.entries(musicCache)) {
    if (name === keep) continue;
    if (!a.paused) a.pause();
    if (seqEls[name]) for (const el of seqEls[name]) if (!el.paused) el.pause(); // หาง intro ที่ยังเล่นอยู่หลังต่อ loop
  }
  if (currentMusic !== keep) currentMusic = musicCache[keep] ? keep : null;
  if (loopSfx) loopSfx.volume = loopVolume(loopSfx._echoName); // เพลงเด่นเริ่ม/จบ = ลูปเสียงเบาลง/กลับปกติ
}
export function stopMusic() {
  stopMusicExcept(null);
}
// เพลงที่เล่นจบครั้งเดียว ไม่วน (Road Trip: หน้าจบเกม / ฉากเปิด)
const RT_NO_LOOP = new Set(["rt_over", "rt_intro"]);
// เริ่มเกมใหม่ / จบแมตช์: รีเซ็ตตำแหน่งเพลงทุกเพลง -> ครั้งถัดไปเริ่มจากต้นทั้งหมด
export function resetMusicPositions() {
  stopLoopSfx();
  for (const [name, a] of Object.entries(musicCache)) {
    a.pause();
    if (seqEls[name]) { seqEls[name][0].pause(); seqStage(name, 0); }
    musicCache[name].currentTime = 0;
  }
  for (const k of Object.keys(musicSeq)) delete musicSeq[k];
  currentMusic = null;
}
// สร้าง <audio> ใหม่ทุกครั้งที่เล่น = ต้องต่อ resource + ถอดรหัสเสียงใหม่ทุกครั้ง
//  เสียงคลิกดังแทบทุกการกด จึงเห็นเป็นอาการกระตุกสะสม -> เก็บ element ที่เล่นจบแล้วไว้ใช้ซ้ำ
const sfxPool = new Map(); // ชื่อเสียง -> element ที่ว่างอยู่
const POOL_PER_SOUND = 4;  // เสียงเดียวกันซ้อนกันเกินนี้แทบไม่เกิด — ที่เกินปล่อยให้ GC เก็บ
let playSeq = 0;

// คีย์ที่เป็น array = สุ่ม 1 ไฟล์ทุกครั้งที่เล่น · pool แยกต่อไฟล์ (คีย์ "ชื่อ#ลำดับ")
function sfxVariant(name) {
  const f = FILES[name];
  if (!Array.isArray(f)) return { key: name, path: f };
  const i = Math.floor(Math.random() * f.length);
  return { key: `${name}#${i}`, path: f[i] };
}
// ไฟล์เสียงที่โหลดไม่ได้ (404 / dev server ส่ง index.html แทน = MEDIA_ERR_SRC_NOT_SUPPORTED) — ข้ามไม่โหลดซ้ำทุกครั้งที่เล่น
//  เน็ตหลุดชั่วคราว (MEDIA_ERR_NETWORK) ไม่จด
const missingSfx = new Set();
function takeVoice(name, path = FILES[name]) {
  const idle = sfxPool.get(name);
  if (idle && idle.length) {
    const a = idle.pop();
    a._echoIdle = false;
    try { a.currentTime = 0; } catch { /* ยังโหลดไม่เสร็จ: เล่นจากต้นอยู่แล้ว */ }
    return a;
  }
  const a = new Audio(path);
  a.preload = "auto";
  const release = () => {
    activeSfx.delete(a);
    if (a._echoIdle) return; // ปล่อยคืนไปแล้ว (ended กับ pause ยิงต่อกันได้)
    a._echoIdle = true;
    const pool = sfxPool.get(name);
    if (!pool) sfxPool.set(name, [a]);
    else if (pool.length < POOL_PER_SOUND) pool.push(a);
  };
  a.addEventListener("ended", release);
  a.addEventListener("pause", release);
  a.addEventListener("error", () => { if (a.error && a.error.code === 4) missingSfx.add(path); release(); });
  return a;
}

// โหลดเสียงที่ใช้บ่อยไว้ล่วงหน้า — ครั้งแรกที่เล่นคือครั้งที่กระตุกที่สุด (ต่อเน็ต + ถอดรหัส)
export function prewarmSfx(names) {
  for (const name of names) {
    if (!FILES[name]) continue;
    const list = Array.isArray(FILES[name]) ? FILES[name].map((path, i) => [`${name}#${i}`, path]) : [[name, FILES[name]]];
    for (const [k, path] of list) {
      if (sfxPool.has(k)) continue;
      const a = takeVoice(k, path);
      a._echoIdle = true;
      sfxPool.set(k, [a]);
      try { a.load(); } catch { /* เบราว์เซอร์บางตัวห้ามโหลดก่อนมี gesture */ }
    }
  }
}

// โหลดเพลงไว้ล่วงหน้า (ยังไม่เล่น) — เพลงไฟล์ใหญ่ที่ต้องดังทันทีตอนเริ่มฉาก (เพลงม่านแดงของเคท: intro + loop)
export function prewarmMusic(name) {
  if (FILES[name]) getMusic(name);
}

// คืน element ที่เล่นอยู่ ให้ผู้เรียกหยุดเองได้ (เช่น เพลงประกอบคัตซีนที่ต้องหยุดตอนฉากจบ)
//  opts.gain = คูณความดังเพิ่ม (เช่น เสียงร่ายที่ต้องอยู่ใต้เพลง) · ระหว่างเพลงเด่น (FEATURED_MUSIC) เอฟเฟกต์เบาลงเอง (ยกเว้นเสียงคลิก)
// เสียงที่ต้องเล่นต่อคิว (ขึ้นต้นด้วยคีย์นี้ = คิวเดียวกัน): เสียงใหม่รอเสียงก่อนหน้าในคิวจบก่อน (คาซุมะ: รูดการ์ดหลายใบติดกัน)
const SFX_QUEUED = { kazuma_card_: "kazuma", kazuma_lightning_: "kazuma", inui_standby: "inui", inui_henshin2: "inui" }; // คีย์ขึ้นต้น → คิว (การ์ด → ชื่อท่า เล่นต่อกัน)
const sfxQueues = new Map(); // คิว -> { busy: element ที่เล่นอยู่ | null, waiting: [ชื่อ] }
function playQueued(group, name, opts) {
  const q = sfxQueues.get(group) || { busy: null, waiting: [] };
  sfxQueues.set(group, q);
  if (q.busy && !q.busy.paused && !q.busy.ended) { q.waiting.push(name); return null; }
  const next = () => {
    q.busy = null;
    const n = q.waiting.shift();
    if (n) playQueued(group, n, opts);
  };
  const a = playSfxNow(name, opts);
  if (!a) { next(); return null; }
  q.busy = a;
  const id = sfxPlayId(a);
  const done = () => { a.removeEventListener("ended", done); a.removeEventListener("pause", done); if (q.busy === a && sfxPlayId(a) === id) next(); };
  a.addEventListener("ended", done);
  a.addEventListener("pause", done);
  return a;
}
// กฎผู้ใช้ 2026-11-03 (ย้ำ 2026-12-03): ระหว่างคลิปวีดีโอเล่น ห้ามเสียงเอฟเฟกต์/เสียงพากย์ใดๆ ซ้อน — ทุกตัวละคร
//  เสียงที่ server ส่งตอนคิดผล (ปฏิกิริยาธาตุ/สถานะ/ตีโดน) มักมาถึงก่อนหรือระหว่างคลิป → กันที่นี่ที่เดียว
//  opts.duringClip = ข้ามด่าน (ไม่มีใครใช้ตอนนี้)
const clipGate = (opts) => activeClips.size > 0 && !(opts && opts.duringClip);
export function playSfx(name, opts) {
  if (clipGate(opts)) return null;
  const pre = typeof name === "string" && Object.keys(SFX_QUEUED).find((g) => name.startsWith(g));
  const group = pre ? SFX_QUEUED[pre] : null;
  if (group) return playQueued(group, name, opts);
  return playSfxNow(name, opts);
}
// เสียงที่ต้องเด่นคนเดียว (ผู้ใช้สั่ง 2026-11-09 — Enuma Elish ของกิลกาเมช): ระหว่างเล่น เพลงหยุด · เสียงอื่นเบาลงเหลือ FOCUS_OTHER · ลูปเสียงพัก
const FOCUS_SFX = { gil_enuma_fire: 10900, foxy_board: 9800, joshua_hell_boom: 3500, death_pipe_chaika: 3200 }; // ไจกะตกรอบ: เพลงหยุด เสียงอื่นเบา 3.2 วิ (ผู้ใช้ 2026-12-04) // โจชัว เพลิงนรก: ระเบิดเบสหนักเด่น // ฟ็อกซี่ กล่องเพลง: เด่นคนเดียว (ผู้ใช้: อย่าให้เบา)
const FOCUS_OTHER = 0.12;
let focusUntil = 0, focusName = null;
function beginFocus(name, ms) {
  focusName = name; focusUntil = Date.now() + ms;
  for (const a of activeSfx.keys()) a.volume = Math.min(1, a.volume * FOCUS_OTHER);
  if (loopSfx && !loopSfx.paused) loopSfx.pause();
  const release = suspendMusic();
  setTimeout(() => { release(); if (Date.now() >= focusUntil && loopSfx && loopSfx.paused) loopSfx.play().catch(() => {}); }, ms);
}
const focusGain = (name) => (focusUntil > Date.now() && name !== focusName ? FOCUS_OTHER : 1);
function playSfxNow(name, opts) {
  if (!FILES[name]) return null;
  if (clipGate(opts)) return null; // เสียงในคิว (SFX_QUEUED) ที่ถึงคิวตอนคลิปเล่น = ไม่เล่น
  if (FOCUS_SFX[name]) beginFocus(name, FOCUS_SFX[name]);
  const v = sfxVariant(name);
  if (missingSfx.has(v.path)) return null;
  const a = takeVoice(v.key, v.path);
  const gain = opts && Number.isFinite(opts.gain) ? Math.max(0, opts.gain) : 1;
  const base = name === "action_button" ? CLICK_BASE : Math.min(1, SFX_BASE * pathGain(v.path) * gain * sfxDuck() * focusGain(name));
  const ch = name !== "action_button" && ((opts && opts.voice) || isVoicePath(v.path)) ? "voice" : "sfx";
  sfxChannel.set(a, ch);
  a.volume = Math.min(1, base * masterGain() * channelGain(ch));
  a._echoPlay = ++playSeq;
  activeSfx.set(a, base);
  a.play().then(() => { if (!activeSfx.has(a)) a.pause(); }).catch(() => {
    activeSfx.delete(a);
  });
  return a;
}
// playId: กันสั่งหยุด element ที่ถูกรีไซเคิลไปใช้กับเสียงอื่นแล้ว (ดู sfxPlayId)
export function stopSfx(a, playId) {
  if (!a) return;
  if (playId !== undefined && a._echoPlay !== playId) return;
  activeSfx.delete(a);
  a.pause();
}
export function sfxPlayId(a) { return a ? a._echoPlay : undefined; }
// เสียงคลิก (click.mp3) — กันเล่นซ้อน: ตัวดักทั้งหน้า (installClickSound) กับโค้ดที่เรียกเองในจังหวะเดียวกันจะดังครั้งเดียว
let lastClickAt = 0;
export function clickSound() {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastClickAt < 90) return;
  lastClickAt = now;
  playSfx("action_button");
}
// ---------- เสียงบรรยากาศ (ด่าน Origin — ผู้ใช้สั่ง 2026-11-14 "ไม่มีเสียงบรรยากาศพื้นหลัง") ----------
//  setAmbient(name | null): ลูปเบาๆ ใต้เพลง (ช่อง sfx) · เปลี่ยนชื่อ = เฟดข้าม 1.5 วิ · null = เฟดออก
const AMB_BASE = 0.3, AMB_FADE = 1500;
let amb = null, ambName = null;
const ambVol = () => Math.min(1, AMB_BASE * masterGain() * channelGain("sfx") * sfxDuck());
function fadeAudio(a, to, ms, done) {
  const from = a.volume, t0 = Date.now();
  if (a._ambFade) clearInterval(a._ambFade);
  a._ambFade = setInterval(() => {
    const k = Math.min(1, (Date.now() - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k >= 1) { clearInterval(a._ambFade); a._ambFade = null; if (done) done(); }
  }, 50);
}
// เสียงแทรกตามด่าน (สุ่มทุก 8–18 วิ เบากว่าลูป) — ป่าต้องสาป: กิ่งไม้ลั่น / นกฮูก(คืน) · ทะเลทราย: ลมทราย · น้ำแข็ง: น้ำแข็งแตก/ลม · จุดสิ้นสุด: ลาวาปุด
const AMB_ACCENTS = {
  amb_3_day: ["acc_3_creak"], amb_3_night: ["acc_3_creak", "acc_3_owl", "acc_3_owl"],
  amb_5_day: ["acc_5_wind"], amb_5_night: ["acc_5_wind"],
  amb_6_day: ["acc_6_crack", "acc_6_wind"], amb_6_night: ["acc_6_crack", "acc_6_wind"],
  amb_7_day: ["acc_7_lava"], amb_7_night: ["acc_7_lava"],
};
let accTimer = null;
function scheduleAccent() {
  clearTimeout(accTimer); accTimer = null;
  const list = ambName && AMB_ACCENTS[ambName];
  if (!list) return;
  accTimer = setTimeout(() => {
    const cur = ambName && AMB_ACCENTS[ambName];
    if (!cur) return;
    if (!isMusicSuspended()) playSfx(cur[Math.floor(Math.random() * cur.length)], { gain: 0.35 });
    scheduleAccent();
  }, 8000 + Math.random() * 10000);
}
export function setAmbient(name) {
  const next = name && FILES[name] ? name : null;
  if (next === ambName) return;
  ambName = next;
  scheduleAccent();
  const old = amb;
  amb = null;
  if (old) fadeAudio(old, 0, AMB_FADE, () => { old.pause(); old.src = ""; });
  if (!next) return;
  const a = new Audio(FILES[next]);
  a.loop = true; a.volume = 0;
  a.play().catch(() => {});
  amb = a;
  fadeAudio(a, ambVol(), AMB_FADE);
}
onVolumeChange(() => { if (amb && !amb._ambFade) amb.volume = ambVol(); });
// ---------- เสียง UI (ผู้ใช้สั่ง 2026-11-14 "หาเสียง effect ทั้งระบบ — hover เลื่อนปุ่ม แจ้งเตือน เปิดกระเป๋า ทุกอย่าง") ----------
//  kind: hover · open · close · tab · toggle_on · toggle_off · select · back · deny · confirm · notify · item · coin · tick
//  ความดังต่อชนิด (ไฟล์ Kenney ดังเกือบเต็ม 0 dB — ลดให้อยู่ใต้เสียงเกม) · กันเล่นซ้ำถี่เกิน (UI_GAP ms ต่อชนิด)
const UI_GAIN = { hover: 0.22, tick: 0.35, select: 0.45, tab: 0.45, toggle_on: 0.5, toggle_off: 0.5, back: 0.5, open: 0.5, close: 0.5, deny: 0.5, item: 0.55, coin: 0.5, confirm: 0.55, notify: 0.6 };
const UI_GAP = { hover: 45, tick: 120 };
const uiLast = {};
export function uiSound(kind) {
  if (!FILES[`ui_${kind}`]) return;
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - (uiLast[kind] || 0) < (UI_GAP[kind] ?? 80)) return;
  uiLast[kind] = now;
  if (kind !== "hover") lastClickAt = now; // เสียง UI แทนเสียงคลิก — ตัวดักคลิกไม่ต้องดังซ้ำ
  playSfx(`ui_${kind}`, { gain: UI_GAIN[kind] ?? 0.5 });
}
// ชนิดเสียงของสิ่งที่ถูกกด: data-sfx="…" (ระบุเอง) → แท็บ (role=tab) → สวิตช์ (checkbox / role=switch / aria-pressed) → ปุ่มปิด/ย้อน (aria-label) → คลิกปกติ
function clickKindOf(el) {
  const own = el.closest("[data-sfx]");
  if (own) return own.getAttribute("data-sfx");
  const role = el.getAttribute("role");
  if (role === "tab") return "tab";
  if (el.matches('input[type="checkbox"], [role="switch"]')) return el.checked || el.getAttribute("aria-checked") === "true" ? "toggle_on" : "toggle_off";
  if (el.hasAttribute("aria-pressed")) return el.getAttribute("aria-pressed") === "true" ? "toggle_off" : "toggle_on"; // ก่อนกด true = จะปิด
  const lab = (el.getAttribute("aria-label") || "").trim();
  if (/^(ปิด|close)$/i.test(lab) || el.textContent.trim() === "✕") return "close";
  if (/^(ย้อน|ย้อนกลับ|กลับ|back)/i.test(lab) || /^(←|ย้อนกลับ)/.test(el.textContent.trim())) return "back";
  return null;
}
// ชี้ปุ่ม/สิ่งที่กดได้ = เสียงชี้ (ครั้งเดียวต่อการเข้า element · ปุ่มที่กดไม่ได้ไม่ดัง · ไม่ดังบนจอสัมผัส)
export function installHoverSound(root = typeof document !== "undefined" ? document : null) {
  if (!root) return () => {};
  let cur = null;
  const onOver = (e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const el = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
    if (el === cur) return;
    cur = el;
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true" || el.closest("[data-no-click-sound]")) return;
    uiSound("hover");
  };
  root.addEventListener("pointerover", onOver, true);
  return () => root.removeEventListener("pointerover", onOver, true);
}
// ทุกการกด (ปุ่ม/ลิงก์/สวิตช์/ป้ายบนลูกโลก) มีเสียงคลิกเสมอ — ปุ่มธีมใหม่ไม่ต้องเรียก clickSound เอง
//  การกดบนลูกโลก (canvas) ไม่ใช่ element พวกนี้ — หน้าจอต้องเรียก clickSound() เองตอนเลือกของบนโลก
//  ไม่อยากให้ดัง: ใส่ data-no-click-sound ที่ element หรือบรรพบุรุษ
const CLICKABLE = 'button, a[href], [role="button"], input[type="checkbox"], input[type="radio"], select, summary, label[for], .oc-tag, [data-click-sound]';
export function installClickSound(root = typeof document !== "undefined" ? document : null) {
  if (!root) return () => {};
  const onClick = (e) => {
    const el = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
    if (!el || el.closest("[data-no-click-sound]")) return;
    if (el.disabled || el.getAttribute("aria-disabled") === "true" || el.getAttribute("data-off") === "true") { uiSound("deny"); return; } // กดของที่ใช้ไม่ได้
    const kind = clickKindOf(el);
    if (kind) uiSound(kind); else clickSound();
  };
  root.addEventListener("click", onClick, true);
  return () => root.removeEventListener("click", onClick, true);
}

// ---------- ลูปเสียงเฉพาะกิจ (ช่องอิสระ ไม่ยุ่งกับ BGM หลัก) ----------
//  ใช้กับเสียงที่ต้องเล่น "ตราบใดที่ UI ฝั่งเราเปิดอยู่" เท่านั้น — ไม่ได้ผูกกับ state ของ server
//  ระหว่างเล่น เพลงหลักจะถูกหรี่ลงเหลือ DUCK_LEVEL แทนการหยุด — ดูคอมเมนต์ที่ musicDuck
const DUCK_LEVEL = 0.25;
// ลูปเสียงเฉพาะกิจทำหน้าที่แทนเพลงประกอบ -> ใช้ระดับเดียวกับเพลง
function loopVolume(name) {
  return Math.min(1, MUSIC_BASE * soundGain(name) * masterGain() * channelGain("music") * sfxDuck());
}
export function startLoopSfx(name) {
  if (!FILES[name]) return null;
  stopLoopSfx();
  const a = new Audio(FILES[name]);
  a.loop = true;
  a._echoName = name;
  a.volume = loopVolume(name);
  loopSfx = a;
  musicDuck = DUCK_LEVEL;
  if (currentMusic) getMusic(currentMusic).volume = trackVolume(currentMusic);
  const release = () => { if (loopSfx === a) stopLoopSfx(); };
  a.addEventListener("error", release); // ไฟล์เสีย/โหลดไม่ได้จริง = ทิ้งลูป
  // play() ถูกขัดด้วย pause (AbortError) ≠ ไฟล์เสีย → เก็บลูปไว้ · ยังไม่มีการกดในหน้า (NotAllowedError) = ปล่อยทิ้ง (เพลงกลับดังเต็ม)
  const keep = (e) => !!e && e.name === "AbortError";
  a.play().then(() => { if (loopSfx !== a) a.pause(); }).catch((e) => { if (!keep(e)) release(); });
  return a;
}
// พัก/เล่นต่อจากจุดเดิม (อินุอิ: เสียง Start Up หลบคลิปคริ)
export function pauseLoopSfx() { if (loopSfx) loopSfx.pause(); }
export function resumeLoopSfx() { if (loopSfx && loopSfx.paused) loopSfx.play().catch(() => {}); }
export function stopLoopSfx() {
  if (!loopSfx) return;
  try { loopSfx.pause(); loopSfx.currentTime = 0; } catch { /* element อาจถูกทิ้งไปแล้ว */ }
  loopSfx = null;
  musicDuck = 1;
  if (currentMusic) getMusic(currentMusic).volume = trackVolume(currentMusic);
}

function resumeCurrent() {
  if (currentMusic) {
    const a = getMusic(currentMusic);
    if (a.paused) playCurrentMusic(currentMusic, a);
  }
}
if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", resumeCurrent);
  window.addEventListener("keydown", resumeCurrent);
}

// Start a foreground clip and restore sound on the next gesture if autoplay required muting.
// Cleanup prevents a rejected play promise from restarting a clip that has already unmounted.
// ---------- หยุดสื่อที่ค้างจากการต่อสู้ (Road Trip — ผู้ใช้สั่ง 2026-11-14: ออกจากการต่อสู้ = หยุดทุกอย่างที่ยังเล่นอยู่) ----------
//  เสียงเอฟเฟกต์/พากย์ทุกตัว · ลูปเสียงเฉพาะกิจ · เพลงท่าไม้ตาย · เพลงประจำฉาก · คลิปวีดีโอที่เล่นผ่าน playCutsceneVideo
//  แล้วส่งอีเวนต์ "echo:stop-combat-media" ให้ฉากซ้อน/คลิปที่จัดการเองปิดตัวเอง
const activeClips = new Set();   // ตัวหยุดของ playCutsceneVideo ที่ยังเล่นอยู่
const activeScenes = new Set();  // ตัวหยุดของ playSceneMusic ที่ยังเล่นอยู่
export function stopCombatMedia() {
  for (const a of Array.from(activeSfx.keys())) { activeSfx.delete(a); try { a.pause(); } catch { /* element ถูกทิ้งแล้ว */ } }
  stopLoopSfx();
  for (const stop of Array.from(activeClips)) { try { stop(); } catch { /* */ } }
  for (const stop of Array.from(activeScenes)) { try { stop(); } catch { /* */ } }
  stopMusic();
  if (typeof window !== "undefined") window.dispatchEvent(new Event("echo:stop-combat-media"));
}
export function playCutsceneVideo(video) {
  const releaseMusic = suspendMusic();
  // เสียงเอฟเฟกต์/พากย์ที่ยังดังค้างอยู่ตอนคลิปเริ่ม = ตัดทิ้ง (ไม่ให้ซ้อนวีดีโอ) · ลูปเสียงพื้นหลังมีตัวพักของตัวเอง
  for (const a of Array.from(activeSfx.keys())) { activeSfx.delete(a); try { a.pause(); } catch { /* element ถูกทิ้งแล้ว */ } }
  let disposed = false;
  let awaitingGesture = false;
  const updateVolume = () => { video.volume = videoVolume(video.getAttribute("src")); };
  updateVolume();
  video.currentTime = 0;
  video.muted = false;
  const play = () => video.play().then(() => {
    if (disposed) video.pause();
  });
  const restoreSound = () => {
    if (disposed || !awaitingGesture) return;
    video.muted = false;
    awaitingGesture = false;
    play().catch(() => { if (!disposed) { video.muted = true; awaitingGesture = true; } });
  };
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", restoreSound);
    window.addEventListener("keydown", restoreSound);
  }
  play().catch((error) => {
    if (disposed || error?.name !== "NotAllowedError") return;
    video.muted = true;
    awaitingGesture = true;
    play().catch(() => {});
  });
  const unsubscribe = onVolumeChange(updateVolume);
  const stop = () => {
    if (disposed) return;
    disposed = true;
    activeClips.delete(stop);
    video.pause();
    unsubscribe();
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerdown", restoreSound);
      window.removeEventListener("keydown", restoreSound);
    }
    releaseMusic();
  };
  activeClips.add(stop);
  return stop;
}

// เพลงประจำฉากของ client เอง (ท่าไม้ตาย Echo "ก่อกำเนิดใหม่" — ฉากไม่มีวีดีโอ): พักเพลงพื้นหลังทั้งหมดแล้วเล่นเพลงนี้แทน
//  ตามหลอดเสียง (ปิดเสียง = เงียบ) · from = เริ่มจากวินาทีที่เท่าไร (เข้ากลางฉาก)
//  fadeOut(ms) = ค่อยๆ เบาลงแล้วหยุด แล้วคืนเพลงพื้นหลัง (เพลงที่ App สั่งไว้ล่าสุดเล่นต่อ) · stop() = หยุดทันที
export function playSceneMusic(name, { from = 0 } = {}) {
  if (!FILES[name]) return { fadeOut() {}, stop() {} };
  const path = FILES[name];
  const releaseMusic = suspendMusic();
  const a = new Audio(path);
  let k = 1, done = false, awaiting = false, raf = 0, fadeTimer = 0;
  const setVol = () => { a.volume = Math.max(0, Math.min(1, MUSIC_BASE * pathGain(path) * masterGain() * channelGain("music") * k)); };
  setVol();
  if (from > 0) {
    const seek = () => { try { a.currentTime = from; } catch { /* ยังไม่มี metadata */ } };
    if (a.readyState >= 1) seek(); else a.addEventListener("loadedmetadata", seek, { once: true });
  }
  const unsubscribe = onVolumeChange(setVol);
  const play = () => a.play().then(() => { if (done) a.pause(); });
  // เบราว์เซอร์ยังไม่ให้เล่นเสียงเอง -> ลองใหม่เมื่อผู้เล่นแตะจอ/กดปุ่มครั้งแรก
  const retry = () => { if (done || !awaiting) return; awaiting = false; play().catch(() => { awaiting = true; }); };
  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", retry);
    window.addEventListener("keydown", retry);
  }
  play().catch(() => { if (!done) awaiting = true; });
  const stop = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    clearTimeout(fadeTimer);
    a.pause();
    unsubscribe();
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    }
    activeScenes.delete(stop);
    releaseMusic();
  };
  activeScenes.add(stop);
  return {
    fadeOut(ms = 800) {
      if (done) return;
      cancelAnimationFrame(raf);
      clearTimeout(fadeTimer);
      const k0 = k, t0 = performance.now();
      const step = (now) => {
        k = k0 * Math.max(0, 1 - (now - t0) / ms);
        setVol();
        if (k <= 0) stop(); else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      fadeTimer = setTimeout(stop, ms + 80); // แท็บถูกซ่อน (rAF หยุด) ก็ต้องหยุดเพลง/คืนเพลงพื้นหลังตามเวลา
    },
    stop,
  };
}
// โมดูลนี้ถูกโหลดใหม่ระหว่างเล่น (dev/HMR) = หยุดเพลงชุดเก่าก่อน ไม่งั้นเล่นซ้อนกับชุดใหม่ (ผู้ใช้ให้เช็กเพลงซ้อน 2026-11-10)
//  ใช้ตัวแปรบน window แทน import.meta.hot (เทสต์โหลดไฟล์นี้แบบสคริปต์ธรรมดา — import.meta ใช้ไม่ได้)
if (typeof window !== "undefined") {
  try { if (typeof window.__echoAudioStop === "function") window.__echoAudioStop(); } catch { /* ไม่เป็นไร */ }
  window.__echoAudioStop = () => { try { stopMusic(); stopLoopSfx(); } catch { /* ไม่เป็นไร */ } };
}
