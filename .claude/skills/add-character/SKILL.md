---
name: add-character
description: เพิ่มตัวละครใหม่หรือรื้อสกิลตัวละครเดิมในเกม ECHO — ใช้เมื่อผู้ใช้ส่งสเปกตัวละคร (สกิลพื้นฐาน/รอง/ท่าไม้ตาย/สกิลติดตัว) มาให้ทำ หรือขอปรับสกิลของตัวละครที่มีอยู่ ครอบคลุมไฟล์ที่ต้องแตะครบทุกจุด ข้อมูลกระดาน (mov/range/area) จุดเสียบใน engine กับดักที่เคยพลาดมาแล้ว และแนวทางเขียนเทสต์
---

# เพิ่ม/รื้อตัวละครในเกม ECHO

โครงเกมแยก **ข้อมูล** (`characters.js`) ออกจาก **พฤติกรรม** (`characters/<id>.js`) แล้วให้
`server/` เรียกผ่าน `CHAR_HOOKS` — เพิ่มตัวละครจึงไม่ต้องรื้อ engine แต่ต้องเสียบ
ให้ครบทุกจุด ไม่งั้นสกิลจะ "เขียนแล้วไม่ทำงาน" แบบเงียบๆ

> ตัวละครที่มีตอนนี้: `muimi` · `oberon_summer` · `sliver_bullet` (เลือด/เกราะเฉพาะตัว · ราคาเปลี่ยนได้ · ล่องหน · สองโหมดในหน้าเลือกตัว + ร่างบานาจ ลิงซ์ · โล่บินได้ `flies`/`walkLeash` · ล่อเป้า `p.taunt` — ต้นแบบของฮุคพวกนี้ · GAME_SYSTEM §31) · `giorno_giovanna` (โจรุโน่ — สะท้อนดาเมจ/ดีบัฟ `reflectsDamage` · หลบแน่นอนจากผลที่ให้คนอื่น `grantedDodge` · ตีเพื่อน = ฮีล `allyStrike` · ตัวเลือกจากไอเทมในกระเป๋า · GAME_SYSTEM §41) · `sora_otosumi` (สองร่าง · ตีปกติเปลี่ยนตามอาวุธ · ท่าพุ่งชนหลายจังหวะ) · `raido_hikaru` (เลือกร่างจากหลายปุ่ม · ตีปกติแนวตรงโดนหลายคน · ตัวใหญ่ชั่วคราว · ลำแสง+ผลัก · เอฟเฟกต์ท่าตีเฉพาะตัวใน `client/src/board/hikaruFx.js`) · `kate` + `emiliko` (ผู้เล่น 1 คนคุม 2 ตัว · ปุ่มหลายตัวเลือก · เดินต่อหลังจบตา · พื้นเปียก · พื้นที่ขัง/บังสายตา · ดาเมจตายตัว — GAME_SYSTEM §20) · `kira` (สองร่าง · ตีแนวตรง 4×1 + ท่าตีคลื่นฟัน `kiraSlash` · คลื่น `line` 4×3 ที่บีบคนแถวข้างเข้ากลาง (ส่ง `knock` ผ่าน `engine.ice.begin/flush` หลัง `skillBeat`) + สถานะ `rooted` เดินไม่ได้ · ฟื้นจากตายด้วย `preventDeath` · ออร่าควันวาดหน้า/หลังตัว (`aura` ใน BoardStage → `kiraAuraBack/Front`) · เพลงเฉพาะช่วงท่าไม้ตาย (`activeSkillMusic`) · เอฟเฟกต์ใน `client/src/board/kiraFx.js` + `darkWaveFx`) · `yuna` (วงออร่ารอบตัวตามระยะเดิน — ฮุค `auraAtk`/`auraAccurate`/`auraIncoming`/`skillMusic` ถามกับทุกคน · ศพค้าง `keepsCorpses` · สกิลเลือกศพ `place: "corpse"` + `engine.joinOrder` · ขี่ผู้เล่นอื่น `server/ride.js` · หายตัวแตะไม่ได้ `untouchable` · ชื่อ/ปกตามร่าง `characterPub` · เอฟเฟกต์ `client/src/board/yunaFx.js` — GAME_SYSTEM §21) · `gray` (เกรย์ — เก็บศพด้วยตีปกติ `canReapCorpse`/`reapCorpse` · ท่าไม้ตายชาร์จ 2 เทิร์นยิงต้นตาเดิน `onActorReady` · ระหว่างชาร์จ `mov` 0 / `range [1, 0]` · สุ่มอาวุธต่อการตี · คริเฉพาะตัว `critPct` · เอฟเฟกต์ `client/src/board/grayFx.js` — GAME_SYSTEM §22) · `gyro_zeppeli` (ไจโร — เสียงพากย์ตามเหตุการณ์ `voiceLines` (`server/voice.js`) · ลูกเหล็กที่ตีปกติต้องใช้ (`range` → `[1, 0]` เมื่อหมด · `onStrikeResolved`/`onStrikeObject`) · ของบนกระดานที่เป็นของผู้เล่น (`p.gyro.balls`) · ชั้นเลือดม้ารับก่อนเกราะ `absorbDamage` · ตีสวนผลักแทนถอย `counterPush` · กระเด็นถึงขอบ/ข้ามสิ่งกีดขวาง/ดันคนออกข้าง `planFlight` · ปุ่มพิเศษบน HUD `hudActions`/`charAction` · นับเดินตรงจาก `afterWalk` ย้อนได้ `{ undo }` · `onActorEnd` · `onBoardPlaced` — GAME_SYSTEM §23 · เอฟเฟกต์ `client/src/board/gyroFx.js`) · `diego_alt` (ดิเอโก้ — หยุดเวลา: ตัดการโจมตีทั้งก้อนแล้วย้อนสถานะ `counterArmed`/`onCounterStop` · ตาเดินพิเศษ `engine.timeStop.queueExtra` + `onExtraTurn`/`extraTurnOutro` · ดาเมจลงตอนเวลาเดินต่อ `freeze`/`unfreeze` · ชั้นพื้นมีอายุ+ไฟลาม · กับดักล่องหนเห็นเฉพาะเจ้าของ `walkTrap`/`springTrap`/`onForcedMove` · โทษระยะเดิน `movPenalty` · ปุ่มหลายตัวเลือกไม่กินโควตา+ไม่ล็อกการเดิน · ม้ากลาง `characters/_horse.js` — GAME_SYSTEM §24) · `fern` (เฟิร์น — Energy เฉพาะตัว 10 `blocksSkillGain` · ตีแนวตรงใช้ Energy · นับการตีครบ 5 → ครั้งที่ 6 ฟรี + ทะลุเกราะ `strikePierces` + รีเซ็ทคูลดาวน์ใน `afterStrike` · ตีเพิ่มในตาเดิน `extraStrike` · ตีครั้งถัดไประยะไกลขึ้น (`range`) · กันการโจมตีทั้งก้อน `onAttacked`/`blocksAttack` · ท่าไม้ตายเปิด/ปิดฟรี (`skillFree` + ไม่กินโควตา + ไม่ล็อกเดิน) · ล่องหนที่คนใกล้เห็น `seenBy` · ลงมือแล้วหลุดยกเว้นไอเทม `onReveal(…, "act", how)` — GAME_SYSTEM §25 · เอฟเฟกต์ `client/src/board/fernFx.js`) · `funny_valentine` (วาเลนไทน์ — ชั้นมิติ `server/dimension.js` (หลบสายตาเดินทะลุ / กระดานคู่ขนาน) · ยูนิตที่ถูกเรียก `server/summon.js` (ร่างแยกคุมได้ต่อจากตัวจริง / ตัวที่เหมือนกันฝ่ายกลาง) · ฮุคหลังจบตาของใครก็ได้ `afterActorEnd` · ดาเมจจริงต่อการโจมตี `onDamageDealt` + `engine.cmdSeq` · target รูปเฉพาะ `cells` · เอฟเฟกต์ `client/src/board/valentineFx.js` — GAME_SYSTEM §26) · `celine` (เซลิน — ชั้นพุ่มดอกไม้มีอายุ `server/flora.js` (วางทับช่องเดิม · ปลูกตอนเดินด้วย `afterWalk` ย้อนได้) · ซ่อนในพุ่มไม่ได้ `bushExposed` · กำแพงตีแตกในชั้นหนาม `Ice.placeWall` · เดินตามดอกไม้ไม่เสียก้าว `flowerWalk` · คริ ×3 `critMult` · หลบเฉพาะตัว `ownEvade` · คลิปก่อนฉากตี `preAttackClip` · เลือก 2 เป้า `count` · กำแพงหมุนได้ `tile rect` + `orient` · ปุ่มหลายตัวเลือก 2 ช่อง (คฑา/อาวุธ) · เดินต่อหลังตี `cantoMov` — GAME_SYSTEM §27 · เอฟเฟกต์ `client/src/board/celineFx.js`) · `ice_spike` (ตีปกติไม่ได้ · สกิลเลือกช่อง `tile` · วางของบนกระดาน (น้ำแข็ง/หนาม) · ไถล/ผลัก/ชน · สถานะเชื่องช้า · ท่าออกผลต้นตาเดินถัดไป · ปุ่ม HUD "ทำลาย" เลือกช่องทั้งแผนที่ (`hudActions` tiles · เทิร์นละ 2 ครั้ง · ไม่ใช้แต้ม) · ระบบกลาง `server/ice.js` GAME_SYSTEM §19) · `ryougi` (เรียวกิ — ตัดผลสกิลของเป้า `severables` (`server/sever.js` — **ตัวละครใหม่ที่มีผลค้างต้องเขียนฮุคนี้**) · ผลก่อนการตีลง `beforeStrikeHit` · สังหารทันทีรวมกับเนตรมณะ (`killChance`) + ฉากสังหาร `onInstaKill` · ช่องพังถาวรจนเปลี่ยนภูมิภาค `engine.addChasm` (terrain `chasm`) · ร้านค้าถูกพัง `engine.razeShop` · พุ่งแนวแล้วผลักทุกคนออกข้าง · ชั้นบนพื้น `boardPublic` (กองเลือด) — GAME_SYSTEM §29 · เอฟเฟกต์ `client/src/board/ryougiFx.js`) · `emiya_shirou` (ชิโร่ — อาวุธเปลี่ยนระยะ/ระยะเดิน/ท่าตี/สกิลรองทั้งชุด (`range`/`mov`/`skillPub`/`skillArea`/`skillCost`) · ตีปกติเป็นกรอบ `strikeRect` · ตีซ้ำหลายฮิต `strikeRepeat` · ความจุแต้มเพิ่มระหว่างเกม `maxSkill` · ราคาเกิน `SKILL_COST_MAX` ได้ · คลิป 2 ตัวต่อกันก่อนผลลง (`queueCutscene` ×2 + `deferAfterCutscene`) · โลกค้างทั้งกระดาน (ชั้นพื้น/ไอเท็ม/ฟ้า) — GAME_SYSTEM §30 · เอฟเฟกต์ `client/src/board/emiyaFx.js` · หน้าทดสอบ `?board=1&emiya=1`) · `gilgamesh_fake` (กิลกาเมช — ตีรอบตัว 8 ช่อง `strikeRing` · กระเป๋า 50 `bagSlots` · ซื้อระยะไกล `remoteShop` · ปืนกลสมบัติทีละจังหวะ `skillBeat` · พายุสายฟ้า · ลำแสงทำลายแผนที่ — GAME_SYSTEM §50 · เอฟเฟกต์ `client/src/board/gilFx.js`) · `kensaki_kazuma` (คาซุมะ — สองร่างสลับฟรีไม่กินโควตา (`skillRegen` ตามร่าง) · กองการ์ดค้างข้ามเทิร์น → Rouze เสริมตีปกติครั้งถัดไป (`range`/`mov`/`strikeRect`/`attackLane`/`fixedStrikeDamage`) · หักเวลาตาเดินของเป้า `turnSeconds` · เสียงต่อคิว `SFX_QUEUED` · ช่องสกิลรอง+แผงเฉพาะตัวบน HUD `BladeRouzer.jsx` · `preAttackClip` คริ/ท่าคอมโบ · กันทั้งก้อนแบบเฟิร์น — GAME_SYSTEM §33 · เอฟเฟกต์ `client/src/board/kazumaFx.js`) — ใช้เป็นต้นแบบ
> **เกมเป็นกระดานเดินได้แบบ Fire Emblem แล้ว** — กติกาที่ผู้ใช้ตัดสินอยู่ใน [GRID_PLAN.md](../../../GRID_PLAN.md) (§4–§8, §10)
> ระบบเดิมที่ยังใช้อยู่ดู [GAME_SYSTEM.md](../../../GAME_SYSTEM.md) · ถ้าสองไฟล์นั้นขัดกับไฟล์นี้ ให้เชื่อสองไฟล์นั้น
> เรื่องที่สเปก/แผนไม่ได้ระบุ ให้ทำแบบ Fire Emblem และถามผู้ใช้ก่อนตัดสินเรื่องใหญ่

## ลำดับที่ควรทำ

1. **ถามให้จบก่อนเขียนโค้ด** — สเปกตัวละครมักกำกวมตรงตัวเลข ขอบเขต และ **ระยะบนกระดาน** ถามรวดเดียวแล้วค่อยลงมือ
   ดีกว่าเขียนไปแก้ไป (ดูหัวข้อ "คำถามที่ต้องถามเกือบทุกครั้ง")
2. เช็คไฟล์สื่อก่อน: `ls client/public/characters/<id>/` — โฟลเดอร์นี้อยู่ใน `.gitignore`
   **ห้ามลบไฟล์ในนั้นเด็ดขาด** เพราะ git กู้คืนไม่ได้
3. เขียน `characters/<id>.js`
4. ลงทะเบียนใน `characters/index.js`
5. เพิ่มคัตซีนใน `characters/_transforms.js` (ถ้ามี)
6. เพิ่มข้อมูลตัวละครใน `characters.js` — **รวม `mov` / `range` / `area` ของทุกสกิล** (หัวข้อถัดไป)
7. เสียบ hook ใน `server/` (ตารางด้านล่างบอกไฟล์)
8. ฝั่ง client: `client/src/screens/Game.jsx` (ป้ายสถานะ/ข้อมูลเฉพาะตัว) — ปุ่มสกิลกับการเลือกเป้าบนกระดานได้เองจาก `area`
9. เขียนเทสต์ `tests/characters/<id>.test.js`
10. `npm test` (รัน 2-3 รอบเช็คความเสถียร) · `npx eslint server.js server characters characters.js client/src` · `cd client && npx vite build`

## สกิลที่ทำความเสียหาย = ทิ้งการ์ด (ระบบการ์ดใหม่ 2026-12-03 · GAME_SYSTEM §4 · UPGRADE_PLAN.md)
- ไม่มีช่วงจั่วไพ่แล้ว — มือการ์ดสะสมข้ามเทิร์น · แต้มรวม = ความเร็ว (`server/deck.js`) · ตีปกติและสกิลที่ทำความเสียหายต้องทิ้งการ์ด 1 ใบ มือว่าง = ใช้ไม่ได้
- **ตัวละครใหม่ต้องลงทะเบียนทุกช่องใน `characters/_strikeSkills.js`** (`true` / `false` / `(p, opts, targets) => boolean`) — `tests/card-system.test.js` เช็คว่าครบทุก id
  · ทำความเสียหายตรงจากผลของสกิลเอง = `true` · บัฟ/ฮีล/สถานะล้วน/วางของ/เรียกยูนิต/เสริมตีปกติครั้งถัดไป = `false`
  · ขึ้นกับร่าง/ตัวเลือก/เพดานดาเมจ = ฟังก์ชัน (ตัวอย่าง: เวอจิล — เป้าทุกตัวครบเพดานแล้ว = ไม่กินการ์ด)
- ทำความเสียหายผ่านทางอื่นที่ไม่ใช่ `attackTarget`/`useSkill` (ปุ่ม HUD · ไถลชน ฯลฯ) ต้องเรียก `deck.discardForAttack(p, cardIndex, "attack")` เอง + มือว่างทำไม่ได้ (`deck.needsCardToStrike` / `holderOf`) — ต้นแบบ Ice Spike ไถลชน (`move { cardIndex }`) · Ophy ยิงยา (`charAction { cardIndex }` · client ห่อ `withCard`) · ถามผู้ใช้ก่อนว่าการกระทำนั้นนับเป็นการโจมตีไหม
- การ์ดเข้ามือ = ฮุค `onCardReceived(engine, ผู้ถือ, card)` (Ophy: วัตถุดิบ) · จบตาหลังรับ/ไม่รับการ์ด = ฮุค `onCardTurnEnd(engine, p)` (แต้มในมือนิ่งแล้ว — Ophy: น้ำบริสุทธิ์) · "เมื่อได้รับดีบัฟ" = `Status.onDebuffLanded(fn)` (GAME_SYSTEM §67) · เผ่าต้านสถานะ = `unitType` + `server/element.js TYPE_IMMUNE` (Ice Spike `spirit` ต้านตรึง)

## Echo ต้องสวมร่างตัวใหม่ได้ (กฎผู้ใช้ 2026-11-12)

- เจ้าหญิง Echo (`characters/echo.js`) ต้องสวมร่างได้ทุกตัว — ตัวใหม่ต้องขึ้นในสมุดไดอารี่และใช้ได้จริงตอน Echo สวม (สกิล + สกิลติดตัว · ตัวที่มีแต่สกิลติดตัวก็สวมได้ `hasKit`)
- ค่าสถานะอ่านผ่าน `statId(p)` · ตัวตนจริง (unique/สถิติ) ผ่าน `baseId(p)` — อย่าอ่าน `CHAR_BY_ID[p.characterId]` ตรงๆ เพื่อเช็คตัวตน
- ฮุค `resetCombat` ของตัวใหม่ถูกเรียกตอน Echo สวมร่าง — ห้ามแจกของ/รีเซ็ตแต้ม/เงินซ้ำได้ (Echo เก็บ `KEEP_ON_MIMIC` ไว้ให้ แต่ฟิลด์ใหม่ที่ควรค้างต้องเพิ่มเข้าไป) · ผลค้างต้องตัดได้ตอนคืนร่าง (`severables`)
- รัน `tests/echo-mimic-all.test.js` + `tests/echo-mimic-stress.test.js` ทุกครั้ง · ห้ามเพิ่มเข้า `BLOCKED` เองโดยไม่ถามผู้ใช้

## บันทึกเหตุการณ์ของศาลนารุโฮโดะ (ระบบกลาง 2026-11-20 · GAME_SYSTEM §62)

- ตี/สกิล/นกหวีด ถูกจดอัตโนมัติ (`server/court.js noteAct`) · ทางลงมือใหม่ที่ไม่ผ่าน `useSkill`/`strikeTarget` (ปุ่ม HUD ที่ทำดาเมจ · ไอเทมโจมตี) ควรเรียก `engine.court.noteAct(p, kind, ชื่อท่า, [เป้า])` เอง
- ตายแน่นอนทะลุจุติ = `engine.instantDeath(t, "final")` · ปิดการกดทั้งตาพิเศษ = `match.action.holdIt` (canAct false) · ห้ามสกิลตานี้ = `match.action.noSkill`

## สกิลที่ย้ายตัวเองต้องติดป้าย "สกิลเคลื่อนที่" (ระบบกลาง 2026-11-18 · GAME_SYSTEM §59)

- โซ่ Soul Chain ของแม็กน่า (`server/soulChain.js`) ห้ามคนที่ติดโซ่ใช้สกิลเคลื่อนที่ — ตัวใหม่ที่มีท่าพุ่ง/วาร์ป/สลับที่/เข้าชั้นมิติ (ย้าย `p.pos` ของตัวเอง) ต้องเพิ่มลงตาราง `MOVES[id][tier](p, opts)` (ปุ่ม HUD → `ACTIONS[id]`) ในไฟล์นั้น
- ทางกดใหม่ที่ไม่ผ่าน `useSkill`/`charAction` ต้องเช็ค `Chain.skillBlocked` / `actionBlocked` เอง · ผลใส่คนอื่นผ่านท่อกลาง (`dealMixed`/`applyDebuff`/`applyBurn`/`healHp`/`resolveArea`) แยกโซ่ให้อัตโนมัติ

## สกิลติดตัวต้องปิดได้ด้วย "ลบสกิลติดตัว" (ระบบกลาง 2026-11-12 · GAME_SYSTEM §30.1)

- สถานะ Universal `noPassive` (Rule Breaker ของชิโร่ระหว่าง UBW · ใส่ด้วย `engine.applyPassiveSeal(p, turns)`) — ติดอยู่ = สกิลติดตัวทุกช่องไม่ทำงาน
- **ไม่มีตัวกรองฮุคอัตโนมัติ**: โค้ดที่ทำให้สกิลติดตัว (`passive`/`passive2`/…) ทำงาน ต้องเช็ค `PassiveSeal.on(p)` เอง (`const PassiveSeal = require("../server/passiveSeal")`)
  — ปิดเฉพาะส่วนที่เป็นสกิลติดตัว ห้ามปิดผลของสกิลกด/ท่าไม้ตาย/อาวุธ/ร่าง · ค่าสะสมไม่ล้าง (แค่ไม่เพิ่ม/ไม่ออกฤทธิ์) · ฮุคที่วนทุกคนเช็คต่อคน
- เทสต์: ติด `p.statuses.noPassive = 2` แล้วผลสกิลติดตัวไม่เกิด (ดูแบบใน `tests/passive-seal-*.test.js`)

## ธาตุของการกระทำ (ระบบกลาง 2026-11-14 · GAME_SYSTEM §54 · GRID_PLAN §8.7)

- ทุกตัวใหม่ต้องถามผู้ใช้ว่าแต่ละการกระทำ (ตีปกติ/ตีสวน · พื้นฐาน · รอง · ท่าไม้ตาย · ติดตัวที่มีดาเมจ · แต่ละร่าง/อาวุธ) เป็นธาตุอะไร — `fire` / `ice` / `bolt` / `water` / `wind` / ปกติ · ไม่ชัด = ปกติ แล้วจดลงตาราง GRID_PLAN §8.7.1
- ฮุค: `attackElement(engine, p, { counter, target })` (ตีปกติ) · `skillElement(engine, p, tier, opts)` (สกิล) · `defaultElement(engine, p)` (ทุกดาเมจที่ตัวนี้เป็นต้นตอ — Ice Spike ❄️ · โซระ Fire Frame 🔥) → คืนชื่อธาตุหรือ `null`
- ดาเมจที่เกิดนอกสกิล/ตีปกติ (ตอนเดิน · จบเทิร์น · ของบนพื้น) ครอบเอง `engine.withElement(el, () => …)` · ผลที่ไม่มีดาเมจแต่เป็นธาตุ = `engine.elementApply(t, el, p)`

## เพศตัวละคร (ต้องใส่ทุกตัว)

- `characters.js` ทุกตัวต้องมี `gender: "f" | "m" | "n"` (เทสต์ `kurenai_otoya.test.js` คุม) · ไม่รู้ = ถามผู้ใช้ · อ่านด้วย `characters/_gender.js` `genderOf(u)` · ไม่แสดงใน UI (GAME_SYSTEM §47)
- กลางคืนบังคับ: `engine.setForcedNight({ from, until, by })` (เวลาโลก) — ห้ามแก้ `cycleShift` เพื่อทำให้เป็นกลางคืน

## ไฟล์ที่ต้องแตะ

| ไฟล์ | ทำอะไร |
|---|---|
| `characters/<id>.js` | พฤติกรรมทั้งหมด export เป็น object ที่มี `id` |
| `characters/index.js` | `require` + ใส่ใน `CHARACTER_MODULES` |
| `characters.js` | ชื่อ/ความยาก/รูป/`mov`/`range`/คำอธิบายสกิล/ราคา/`area` (`effect: null` ถ้าจัดการเองในโมดูล) |
| `characters/_transforms.js` | คัตซีน: `{ img, video, title, label, seconds, music, afterReveal }` |
| `server/*.js` | เสียบ hook ตามตารางด้านล่าง (ฟังก์ชันไหนอยู่ไฟล์ไหน: GAME_SYSTEM.md §1.1) |
| `client/src/screens/Game.jsx` (+ `screens/game/*` — ป้ายสถานะ `STATUS_INFO` อยู่ที่ `game/statusData.js`) | ป้ายสถานะ (`STATUS_INFO`) · ข้อมูลเฉพาะตัวบน HUD · เอฟเฟกต์เฉพาะตัว |
| `client/src/screens/CharacterSelect.jsx` | ใส่ id ใน `order` ของหมวดความยาก (ไม่ใส่ก็ขึ้น แต่ไปต่อท้ายสุด) |
| `tests/characters/<id>.test.js` | เทสต์ |

## ข้อมูลกระดานใน `characters.js` (GRID_PLAN §5–§7)

ระยะทุกอย่างนับ **แมนฮัตตัน** (ไม่มีแนวทแยง) · สิ่งกีดขวางบังการเดิน แต่ **ไม่บังการตี/สกิล**

**ระดับตัวละคร**
- `mov` — ระยะเดิน · ไม่ใส่ = `DEFAULT_MOV` (4, `server/constants.js`) · ตอนนี้ทุกตัว 4
  - `action.baseMovOf(p)` = ค่า `mov` ดิบ ("ระยะเดินปกติสูงสุด") · `action.movOf(p)` = หักไพ่แตก −1 แล้ว (ใช้เดินจริง)
- `range: [rmin, rmax]` — ระยะตีปกติ · ไม่ใส่ = `DEFAULT_RANGE` `[1, 1]` · ตอนนี้ทุกตัวประชิด `[1, 1]` ยกเว้นนักบินปริศนา `[1, 4]` (ยิงลำแสง — ฮุค `attackBeam`)
  - ตัวระยะไกล เช่น `[2, 2]` = ตีได้เฉพาะห่าง 2 ช่อง (แบบธนู) → ตัวประชิดที่โดนยิงจากห่าง 2 **สวนไม่ได้** และตัวนี้ก็สวนคนที่ตีประชิดไม่ได้
  - ตัวละครใหม่ที่ไม่ใช่ `[1, 1]` ถามผู้ใช้ก่อนเสมอ (แผนระบุว่าตอนนี้ทุกตัวประชิด)

**ระดับสกิล — ทุกสกิล (basic/secondary/ultimate) ต้องมี `area`** (ไม่ใส่ = `self`)

| kind | ฟิลด์ | ความหมาย | ป้ายบนปุ่ม |
|---|---|---|---|
| `self` | – | ใช้กับตัวเอง | (ไม่มีป้าย) |
| `target` | `range`, `self?` | เลือก 1 คนในระยะ ≤ `range` · `self: true` = เลือกตัวเองได้ · ไม่มีใครในระยะ = กดไม่ได้ | "ระยะ N" |
| `aoe` | `range`, `self?` | ทุกคนในรัศมี `range` รอบตัว (ข้าวหลามตัด ไม่รวมช่องตัวเอง) · `self: true` = รวมตัวเอง | "รอบตัว N" |
| `line` | `len`, `width` | เลือกทิศ 1 ใน 4 → สี่เหลี่ยมยาว `len` เริ่มจากช่องติดตัว กว้าง `width` (ใช้เลขคี่ กลางตรงแนวตัวเรา) · ไม่รวมตัวเอง | "ทิศทาง L×W" |
| `field` | – | ทุกคนไม่สนตำแหน่ง | "ทั้งสนาม" |
| `tile` | `range`, `square?`, `place` | เลือก **ช่อง** บนกระดานในระยะ (รวมช่องที่ยืน) · `square: 5` = กรอบ 5×5 รอบช่องนั้น · `place` (`ice`/`spike`/`any`) บอก client ว่าช่องไหนกดได้ · hook ได้ `opts.tile` (+ `opts.dir` ถ้า client ให้เลือกทิศ) · `targets` = คนบนช่อง/ในกรอบ | "ระยะ N" |

- `range` เป็นตัวเลข หรือ `"mov"` = เท่าระยะเดินปกติสูงสุดของผู้ใช้ (`action.areaRange` → `baseMovOf`) — `buildStateFor` แปลงเป็นตัวเลขก่อนส่งให้ client
- **กฎผู้ใช้: บัฟ/ฟื้นฟู/มอบผลให้คนอื่น ต้องมีระยะเสมอ** → ใช้ `target` หรือ `aoe` เท่านั้น ห้าม `field`
- **`field` ตอนนี้ไม่มีสกิลไหนใช้** (เก็บไว้สำหรับอนาคต) — สเปกที่เขียน "ศัตรูทุกคน" ให้ถามผู้ใช้ว่าจะเป็น `aoe` รัศมีเท่าไร
- **ไม่มีความสามารถที่ทำให้ไพ่แตก** (กฎผู้ใช้) — สเปกเก่าที่มี "ทำให้ไพ่แตก" ต้องถามว่าจะแทนด้วยอะไร (ต้นแบบ: ท่าไม้ตายมุยมิเปลี่ยนเป็นคลื่นดาบ `line` 4×3 — §7.3)
- `effect` ใน `characters.js` (`combat.applyEffect`) **ลงกับผู้ใช้เองเท่านั้น** — สกิลที่โดนคนอื่นต้อง `effect: null` แล้วเขียนใน hook
- **`area.hostile: true` = สกิลโจมตี** — โดนคนที่มองไม่เห็นในพื้นที่ด้วย (คนในพุ่มหญ้า/ล่องหน) และคนล่องหนที่โดนปรากฏตัว · ไม่ใส่ = คนที่ผู้ใช้มองไม่เห็นหลุดจากพื้นที่ (ใช้กับบัฟ) · `target` เล็งคนที่มองไม่เห็นไม่ได้เสมอ (GRID_PLAN §3.3)
- `instant: true` = เด้งป้าย `skillFlash` ให้ทุกคนเห็นทันทีตอนกด (ทุกสกิลตอนนี้ตั้งไว้ — ตั้งเหมือนกัน)

## กติกาตาเดินที่สกิลต้องเคารพ (GRID_PLAN §4, §7)

- **ใช้สกิลได้เฉพาะในตาเดินของตัวเอง** — `useSkill()` เช็ค `action.canAct(p)` ให้แล้ว (`gameState === "ACTION"` และ `match.actorId === p.id`) · ช่วงจั่วไพ่เหลือแค่จั่ว/พอ
- **ใช้สกิล/ไอเทม/ซื้อของแล้วเดินไม่ได้อีก แต่ยังโจมตีปกติได้** — `useSkill()` เรียก `action.lockMove(p)` ให้ทุกสกิล (รวมสกิลที่ไม่กินโควตา)
  ถ้าเพิ่มทางกดใหม่ที่ไม่ผ่าน `useSkill()` (socket ใหม่/ไอเทม) ต้องเรียก `action.canAct` + `action.lockMove` เอง
  ต้องการให้ตีปกติไม่ได้ด้วย (และไม่ได้เดินต่อหลังจบตา) = `action.lockStrike(p)` แทน (ขนมปังของเอมิลิโกะ)
- **ของที่ใช้ได้จำกัดครั้งด้วยการตีปกติ** — ฮุค `afterStrike(engine, p)` ถูกเรียกหลังตีปกติจบทุกแบบ (คน/หนาม/ผนึก) ก่อนจบตา (เครื่องดูดฝุ่นของเอมิลิโกะ)
- **โควตา 1 สกิลต่อเทิร์นเหมือนเดิม** (`p.skillUsedRound`) · สกิลที่ไม่กินโควตาใช้ฮุค `skipsTurnQuota` / `ignoresTurnQuota`
- **โจมตีปกติ = จบตา** · สกิลไม่จบตา — สกิลที่ "ตีแล้วจบตา" ต้องถามผู้ใช้ก่อน (ผู้ใช้สั่งแล้ว = ฮุค `endsTurn`)
- **"เทิร์น" ≠ "ตาเดิน"**: เทิร์น = รอบทั้งวง (`dealRound` → `endTurn`, `engine.roundNumber`) · ตาเดิน = ตาของคนหนึ่งในเทิร์น (`nextActor` → `finishActor`)
  สถานะทุกตัวลดเทิร์นที่ `endTurn()` (ทีละเทิร์น ไม่ใช่ทีละตาเดิน)
- **สนาม Colony = กระดานต่อวงรอบ** (GAME_SYSTEM §32): คิดช่อง/ทิศเองต้องใช้ `Board.wx(x)` (จัด x เข้าช่วง) และ `Board.wdx(a, b)` (ส่วนต่างคอลัมน์ที่สั้นสุด) แทน `x ± n` / `b.x - a.x` ตรงๆ ·
  เทียบตำแหน่งด้วย `Board.covers` / `Board.unitAt` · กระเด็น "ถึงขอบ" ไม่มีขอบด้านข้าง — จำกัดเองไม่เกินครึ่งวง (8 ช่อง) · กำแพงกั้นปล้อง `Board.wallBlocks`
  ฝั่งวาด: ใน Colony ทุกอย่างที่วาดผ่าน `P`/`quad`/`gEllipse` ไปอยู่บนผิวกระบอกเอง · สไปรต์ที่ "ยืน" (ระยะบนจอแบบ `by − สูง`) ต้องห่อด้วย `boardGeo.withLocalFrame(g, localFrame(x, y), fn)` ให้ตั้งฉากผิวโค้ง (ใน drawFrame ใช้ `onWall`)
- ข้อความเก่าที่เขียนว่า **"ก่อนเปิดไพ่" / "หลังเปิดไพ่" / "ช่วงจั่วการ์ด"** ใช้ไม่ได้แล้ว — ระบบการ์ดใหม่ (2026-12-03) ไม่มีช่วงจั่ว · ทุกอย่างเกิดในตาเดิน
  ต้องเขียนผลใหม่ให้เข้ากับตาเดิน: ผลที่ไปยุ่งกับไพ่/แต้ม (จั่วเพิ่ม, ทิ้งมือ, ปรับแต้ม) ไม่มีความหมายแล้ว
  (ยาลดไพ่เคยถูกถอดจากร้านด้วยเหตุผลนี้ · ยาโชคลาภ/ยาเปลี่ยนสีการ์ด/กรรไกรตัดไพ่ (= ยาลดไพ่ คืนมา 2026-11-08) เป็นข้อยกเว้นที่ผู้ใช้สั่ง — ใช้ในตาเดินของตัวเองจากกระเป๋าผ่าน `useDrawItem`) → ถามผู้ใช้ว่าจะแทนด้วยอะไร

## ด่านกลางใน `useSkill()` (`server/skills.js`) — ลำดับจริง

`canAct` → tier ถูกต้อง → `noskill` → คิดราคา (`nightTaxTier` / `Journey.skillTax` / `spellflow` / `spellburden` / `freecast`)
→ **`action.resolveArea(p, skill.area, targets, opts.dir)`** (นอกระยะ/ไม่ได้เลือกทิศ = `null` = จบ ไม่เสียแต้ม)
→ `canUseSkill(engine, p, tier, targets)` → โควตา → หักแต้ม + `lockMove` → คำสาป/เหน็บชา/ป่าพลาดเป้า
→ **`applyInstantSkill(engine, p, tier, targets)`** → `applyEffect` → `skillFlash` → คิวคัตซีน (เล่นทันที แล้วกลับมาตาเดินต่อด้วยเวลาที่เหลือ)

**`targets` ที่ hook ได้รับ = รายชื่อผู้โดนจริงหลัง `resolveArea`** (array ของ playerId) ไม่ใช่สิ่งที่ client ส่งมา:
- `self` → `[]` (หรือ targets ที่ส่งมาตรงๆ) · `target` → `[id]` 1 คน (ตรวจระยะ/ยังมีชีวิตแล้ว)
- `aoe` → ทุกคนในรัศมี (+ ตัวเองไว้หน้าสุดถ้า `self: true`) · `line` → ทุกคนในแนว (ไม่รวมตัวเอง)
- **คัดเพื่อน/ศัตรูเป็นหน้าที่ของ hook** — `resolveArea` คืนทุกคนในพื้นที่ทั้งเพื่อนและศัตรู:
  - ศัตรู: `engine.sameTeam(p, t)` = เพื่อนร่วมทีม (ข้าม) — ดูคลื่นดาบใน `characters/muimi.js`
  - ผลดี: `engine.teamModeActive()` + `engine.isAlly(p, o)` — ดู `veilRecipients()` ใน `characters/oberon_summer.js` (ffa = ทุกคนในวงได้)
- socket `useSkill` รับ `{ tier, targets, dir }` · เทสต์เรียก `engine.useSkill(id, tier, targets, { dir })`

## จุดเสียบใน server/

เสียบเท่าที่ตัวละครใช้ เรียกฟังก์ชันข้ามไฟล์ผ่านชื่อโมดูล (`combat.healHp(...)`) และสถานะแมตช์ผ่าน `match.*` — ดูกติกาใน GAME_SYSTEM.md §1.1
ฝั่ง `characters/<id>.js` เข้าถึงทุกอย่างผ่าน `engine.*` เท่านั้น (GAME_SYSTEM.md §14)

**ฮุคกลาง** — server เรียกให้ทุกตัวละครอัตโนมัติ (`CHAR_HOOKS[p.characterId]`) แค่ export ในโมดูลก็ทำงาน:

**ฮุค broadcast** — แค่ implement ในโมดูล **ไม่ต้องแก้ server/** (เลิกแปะบรรทัดเรียกเองแล้ว): engine วนเรียก **ทุกโมดูล** ตามลำดับ
`CHAR_HOOKS.MODULES` (= `CHARACTER_MODULES` ใน `characters/index.js` — ตัวใหม่ต่อท้าย) ผ่าน `combat.broadcastHook`
→ ฮุคถูกเรียกกับผู้เล่นทุกคน/ทุกตัวละคร **ต้องเช็คเองว่าเป็นตัวเองไหม** (`isX(p)`) · ทุกฮุคผ่าน `combat.runHook` = แยกความผิดพลาด
(โยน error → `console.error` ชื่อตัวละคร + ชื่อฮุค แล้วข้าม ตัวอื่นยังทำงาน · แมตช์ไม่ค้าง)

| ฮุค | จังหวะ |
|---|---|
| `resetCombat(p)` | `combat.resetCombat()` ทุกแมตช์ — ล้างฟิลด์เฉพาะตัว (+ ค่าเริ่มใน `newPlayerRecord` ของ `server/socket.js`) · **ตายแล้วฟื้น (สนาม Eos) เรียกซ้ำผ่าน `combat.respawnReset`** — ของ/ร่างที่ใช้ได้ครั้งเดียวต่อเกมต้องอยู่ในสถานะที่ฮุคนี้สร้างใหม่ (ห้ามเก็บนอกฮุค) · ห้ามแจกเหรียญ/ของซ้ำโดยไม่เช็ค (respawnReset คืนเหรียญเดิม · ของชนิดที่ยังมีอยู่ไม่แจกซ้ำ) |
| `onRoundStartTick(engine, p)` | ลูปต่อผู้เล่นของ `dealRound()` — ลงผลกับ `p` เท่านั้น (GAME_SYSTEM §7 กล่องเตือน) · `p` ตาย = ข้ามผลต้นเทิร์นที่เหลือ |
| `onEndTurn(engine)` | `endTurn()` หลังลูปลดเทิร์นสถานะ (สตั้นที่ใส่ตรงนี้เต็มเทิร์นถัดไป) |
| `onDeath(engine, p)` | `combat.instantDeath()` — มีคนตกรอบ (`p` = คนที่ตาย · `pos` ยังไม่ถูกล้าง) |
| `auraAtk(engine, attacker)` → `{ amount, name, img }` | `computeAttackBase` — พลังโจมตีจากออร่า (ยูนะ) |
| `auraIncoming(engine, p, n)` → ส่วนต่าง | `combat.adjustIncomingDamage` — ทุกความเสียหายที่ p ได้รับ (ยูนะ: Delete +1 / Smile −1) |
| `auraAccurate(p)` | `_universal_status.accurateActive` (ลงทะเบียนใน `characters/index.js`) |
| `skillMusic(engine, p)` → `{ music, at }` | `view.activeSkillMusic` — ถามกับทุกคนที่ยังอยู่ · at มากสุดชนะ |
| `onKill(engine, killer, victim)` | **ไม่ broadcast** — เฉพาะโมดูลของผู้สังหาร (`match.effectSourceId`) ผ่าน `runHook` |
| `onBoardPlaced(engine)` | `action.placeOnBoard` — แผนที่ใหม่ (เริ่มเกม/เปลี่ยนภูมิภาค) · ไจโร: ลูกบนพื้นกลับมือ |
| `afterActorEnd(engine, p)` → วินาที | `action.finishActor` — ตาเดินของ **ใครก็ได้** จบ (หลังผลของช่อง ก่อนไปตัว/คนถัดไป) · > 0 = ค้าง ATTACKING แล้วไปต่อ (ผลจบตาไม่ลงซ้ำ) · วาเลนไทน์: ตัวที่เหมือนกันวิ่งเข้าหา + ชน |
| `auraCrit(engine, attacker)` → % | `attack.ownCritPct` / `engine.critBonusFor` — คริจากผลของคนอื่น (คุเรไน: ดนตรีในหัวใจ +25%) |
| `onUnitWalked(engine, p)` | `action.afterWalk` — ใครก็ได้เดิน/ก้าว (คุเรไน: เป้าออกนอกระยะ = หยุดบัฟ) · คู่กับ `onForcedMove` |
| `onDamageDealt(engine, src, victim)` | `combat.tookDamage` — src ทำให้ victim เสียหายจริง 1 หน่วย (ทุกช่องทาง) · แยกการโจมตีแต่ละครั้งด้วย `engine.cmdSeq` (วาเลนไทน์: แต้ม +1 ต่อการโจมตี) |

| ต้องการ | ฮุค | เรียกจาก |
|---|---|---|
| ด่านเงื่อนไขก่อนหักแต้ม | `canUseSkill(engine, p, tier, targets)` (targets ผ่าน `resolveArea` แล้ว) | `server/skills.js` `useSkill()` |
| ลงผลสกิล | `applyInstantSkill(engine, p, tier, targets, opts)` (คืนข้อความต่อท้าย skillFlash ได้ · `opts.dir` = ทิศของ `line`) | `server/skills.js` |
| ราคาเปลี่ยนตามสถานะ | `skillCost(p, tier, base)` (useSkill + ป้ายราคาใช้ตัวเดียวกัน) | `server/skills.js` · `server/view.js` |
| พื้นที่สกิลเปลี่ยนตามสถานะ | `skillArea(p, tier, area)` (useSkill + ปุ่ม/โหมดเลือกเป้าใช้ตัวเดียวกัน — มุยมิ: ดาบสนิมระหว่างดาบสะบั้น) | `server/skills.js` · `server/view.js` |
| ตีปกติเป็นลำแสง (ฉากตี) | `attackBeam(p)` → ความยาวช่อง (การ์ดฉากตี `byBeam`) · สี `attackBeamTone(p)` → `"blue"` | `strikeCard()` — `server/phases/attack.js` |
| เอฟเฟกต์ปะทะ/เสียงตีปกติเฉพาะตัว | `attackHitFx(p)` → `"mythSlash"` (โซระ) · `attackSound(p)` | `strikeCard()` / `attackSoundOf()` |
| เสียงต่อท้ายเสียงตีปกติ (เล่นหลังเสียงหลักจบ) | `attackTailSound(p)` → `{ key, after }` (ms หลังจังหวะปะทะ · หลบพ้นไม่เล่น — โซระ Fire Frame: ไฟลุก) | `strikeCard()` → `byTailSound` |
| ระยะตีตามสถานะ | `range(p)` → `[rmin, rmax]` (โซระ: ปืน `[1, 3]`) | `action.rangeOf` |
| อัตราคริเฉพาะตัว | `critPct(p)` → % (รวมคริสนาม ทอยครั้งเดียว · หน้าต่างคาดการณ์ด้วย) | `strike()` / `estimateCritOf()` |
| ป้ายโบนัสใต้ฉากตี | `attackFxNames(attacker, atkCtx)` | `strike()` |
| ผลหลังฉากตีปกติ (ก่อนจบตา) | `afterBoardAttack(engine, attacker, target, res)` → ฟังก์ชัน | `boardAttack()` |
| ชื่อ/รูปปุ่มสกิลตามสถานะ | `skillPub(p, tier)` → ฟิลด์ที่ทับ | `server/view.js` |
| ฉากสกิลหลายจังหวะ (พักให้กระดานเล่นเอฟเฟกต์ → คลิป → ผล) | `engine.skillBeat(sec, fn)` + `deferAfterCutscene` + `queueCutscene` (ต้นแบบ Mouse Separade ของโซระ) | `cutscene.runSkillFlow` |
| ไม่ขึ้นป้ายสกิลกลาง | `silentFlash(p, tier)` | `server/skills.js` |
| ท่าที่เปลี่ยนภูมิภาคทันที + นับเวลาใหม่ (ฉากเฉพาะตัว) | `engine.journeyRebirth(p, impact)` → ฉาก CUTSCENE `journey.scene.mode: "rebirth"` 18 วิ แล้ว impact() → ภูมิภาคใหม่ + `legStart`/`cycleShift`/ร้านรีเซ็ต + จบตา (ต้นแบบ ก่อกำเนิดใหม่ของ Echo · ฉากโลกแตกห้ามใช้กับตัวอื่น) | `server/phases/endTurn.js` |
| ตีปกติใส่ศพ (เก็บศพ) | `canReapCorpse(engine, p, dead)` + `reapCorpse(engine, p, dead)` → วินาทีของฉาก (client ส่ง `attack { targetId: "corpse:<id>" }` — ต้นแบบ เกรย์ · GAME_SYSTEM §22) | `action.attackTarget` |
| ท่าชาร์จที่ยิงตาเดินถัดๆ ไป (คลิป/เอฟเฟกต์ต้นตาเดิน) | `onActorReady(engine, p)` → `queueCutscene` / `deferAfterCutscene` / `skillBeat` แล้ว `engine.pausePlayingForCutscene()` (ต้นแบบ รองโกมิเนียตของเกรย์) | `nextActor()` หลังตั้งตา+นาฬิกา |
| แต้มสกิลฟื้นจากทางอื่นไม่ได้ | `blocksSkillGain(p, src)` → true = `addSkill` ไม่เพิ่ม · ฟื้นของตัวเองใช้ src เฉพาะ (เฟิร์น `"fern"`) · เพดาน `maxSkill` · `skillRegen` 0 | `combat.addSkill` · เงินคืนทะเลทราย `skills.js` |
| กดฟรีจริง (ไม่คิดภาษีกลางคืน/การเดินทาง/ภาระเวท) | `skillFree(p, tier, opts)` (เฟิร์น: ซ่อนเร้นมานา เข้า/ยกเลิก) | `skills.skillCostOf` |
| ตัวคูณดาเมจตีปกติครั้งนั้น | `strikeMult(p)` → ×N (หลังคริ ก่อนเพดาน `damageCap` · คาซุมะ Straight Flush) | `attack.strike` / `estimateAttackOn` |
| ตีปกติทะลุเกราะ (เข้าเลือดตรง · โล่ยังกัน) | `strikePierces(engine, attacker, target)` → true (ทุกคนในแนวถูกถามแยก — เฟิร์น: Zoltraak ครั้งที่ 6) · ป้ายใต้ฉากตีใช้ `attackFxNames` | `attack.strike` (`dealDirect` แทน `dealMixed`) |
| ผลหลังฉากตีปกติ 1 ครั้ง (ทุกเป้า: คน/ผนึก/หนาม/ศพ · ก่อน `extraStrike`/จบตา) | `afterStrike(engine, p)` (เฟิร์น: นับ Zoltraak · ใช้เพิ่มระยะ · รีเซ็ทคูลดาวน์ · เอมิลิโกะ: เครื่องดูดฝุ่นหัก) | `action.strikeTarget` (`done`) |
| รับช่วงการตีปกติทั้งก้อน (มินิเกม/ฉากก่อนตีลง) | `interceptStrike(engine, p, target)` → `{ after }` (คิวฉากด้วย `engine.skillBeat(วิ, fn, { open: true })` + `engine.releaseBeat()`) · `after()` คืน `"strike"` = ตีลงต่อโดยข้ามด่านหลบ (`match.strikeSure`) · ตัวเลข = วินาทีพักก่อนจบตา (เฟรดดี้: มินิเกมประตู — GAME_SYSTEM §52) | `action.strikeTarget` |
| รับการ์ดตอนจบตาไม่ได้เฉพาะเทิร์น | `blocksTakeCard(p)` → true (Bamboo-hatted Kim: Yield My Flesh — GAME_SYSTEM §70) | `deck.canTake` |
| หมากภาพท่าทาง (แผ่นเฟรมยืน + ภาพโดนตี/ตี/เดิน) | state `standee` + BoardStage `standeeAnim { frames, fps, poses }` (ต้นแบบ Kim) | `freddyFx.drawStandee` |
| ภาพตัวเต็มแทนหมากหกเหลี่ยม | state ตัวละคร `standee: url` → BoardStage `units[].standee` → `freddyFx.js drawStandee` (ไม่มีเสา/หกเหลี่ยม แบบร่างรถออพติมัส) | `boardDraw.drawUnit` |
| ตีปกติแล้วไม่จบตา (ตีเพิ่มที่ตุนไว้) | `extraStrike(engine, p)` → true (ฮุคหักเอง) = กลับเข้าตาเดินด้วยเวลาที่เหลือ (เฟิร์น: ร่ายต่อเนื่อง) | `action.strikeTarget` (`done`) |
| รู้ว่าถูกศัตรูโจมตี (รวมหลบพ้น) / กันการโจมตีทั้งก้อน | `onAttacked(engine, p, attacker, kind)` (`strike` ก่อนทอยหลบ · `skillDodge` · `gunAttack` · ดาเมจจากศัตรู — เรียกซ้ำได้ในการโจมตีเดียว แยกด้วย `engine.commandSeq`) + `blocksAttack(engine, p, attacker)` → `{ name, img }` = 0 ทั้งก้อน (ฉากตีขึ้น 0) — ต้นแบบ ผู้เชี่ยวชาญเวทมนต์พื้นฐานของเฟิร์น (GAME_SYSTEM §25) | `combat.notifyAttacked` / `attackBlocked` |
| ล่องหนที่ศัตรูใกล้ๆ มองเห็น | `seenBy(engine, viewer, target)` → true = ข้าม `stealthed` (พุ่ม/ม่านยังบัง) · viewer = ช่องที่มอง (`Visibility.eyeOf` — ยังเดินต่อได้ = ช่องเริ่มตา) ใช้แค่ `viewer.pos`/`Board.boxOf(viewer)` คิดระยะ | `visibility.hiddenFromOne` |
| ซ่อนในพุ่มไม่ได้ (ศัตรูเห็นเสมอ) | `bushExposed(p)` → true (เซลิน) | `visibility.inBush` |
| เดินตามช่องดอกไม้ไม่เสียก้าว | `flowerWalk(p)` → true (ช่อง `TERRAIN_INFO[...].flower` = 0 ก้าว · client อ่าน `players[].flowerWalk`) | `action.planWalk` / `rebaseMove` → `Board.stepCost` |
| ตัวคูณคริ / หลบหลีกเฉพาะตัว | `critMult(p)` → ×N (ไม่มี = 2) · `ownEvade(p)` → % (ตีปกติ + `skillDodge` + คาดการณ์) | `attack.strike` |
| คลิปก่อนฉากตีปกติ | `preAttackClip(engine, ผู้ตี, card)` → คีย์คัตซีน (เซลิน: ติดคริ) | `attack.playAttackCard` |
| เอฟเฟกต์ที่เกิดระหว่างลงผลตีปกติ (ต้องเห็นตอนปะทะ ไม่ใช่ก่อนฉาก/หลังคลิป) | `engine.boardFxAtHit(event, payload)` → `card.hitFx` · client ลงตัวเล่นใน `hitFx.current[event]` (โจรุโน่: giornoFx) | `attack.playAttackCard` · `BoardStage.jsx` |
| คลื่นดาเมจรอบช่อง/ตัว (ระยะแมนฮัตตัน · หลบได้ · ผลัก/เชื่องช้าได้) | `engine.ice.shockWave(src, center, { range, dmg, exclude, push, slow, label }, ctx)` · ฮุคน้ำแข็ง `afterSlideStrike` (หลังไถลชน) / `spikeShock` (หนามของตัวเองทำงาน) / `burstSpec` (ระเบิดสะสม 3 แบบคลื่น) / `slidePierce` (ไถลทะลุศัตรูในแนว) — ต้นแบบ: Ice Spike ใน Eos | GAME_SYSTEM §19 |
| ชั้นพื้นที่ปลูก/วางทับระหว่างเกม (ซ่อนตัวได้) | `server/flora.js` (`lay/undo/clear/canBloom`) — ปลูกตอนเดินคืน `{ k, undo }` จาก `afterWalk` · กำแพงตีแตก `engine.ice.placeWall/removeWall/wallsOf` | GAME_SYSTEM §27 |
| เลือกหลายเป้า / พื้นที่สี่เหลี่ยมหมุนได้ | `area { kind: "target", count: 2 }` · `area { kind: "tile", rect: [3, 1] }` + `skillArea` อ่าน `opts.orient` (socket `orient`) | `action.resolveArea` / `tileArea` |
| ตีสวนได้ (ตัวละครนี้) | `counter: true` ใน characters.js (ตอนนี้ไม่มีตัวไหนเปิด — ตีสวนปิดทั้งเกม GRID_PLAN §6) | `attack.counterAndPush` |
| สุ่มอาวุธต่อการตี (เสียงตามอาวุธ) | สุ่มใน `attackStyle` แล้ว `attackSound` อ่านค่าที่สุ่มไว้ (`strikeCard` เรียก style ก่อน sound) | `strikeCard()` |
| ศพค้างระหว่างที่ตัวนี้อยู่ | `keepsCorpses(p)` (server/duo.js `corpseKept`) · ฟื้นศพ: `area { kind: "tile", place: "corpse" }` + `engine.joinOrder(id)` (ได้เดินเทิร์นนี้) | – |
| ขี่ผู้เล่นอื่น | `canRide / onMount / onFall / rideSound` — ระบบกลาง `server/ride.js` (GAME_SYSTEM §21) | socket `rideAsk` / `rideAnswer` |
| ไม่มีดาเมจ/ดีบัฟจากคนอื่นแตะได้ | `untouchable(engine, p)` | `combat.applyDebuff` / `adjustIncomingDamage` |
| ชื่อ/ปกตัวละครตามร่าง | `characterPub(engine, p)` → `{ name, img }` | `server/view.js` |
| หน้าตาตอนคนอื่นมองไม่เห็น (หมอก/พุ่มหญ้า/ล่องหน — ปกติเป็นภาพตั้งต้น) | `unseenLook(p)` → `{ img, name }` (ไรเดอร์ ZECT: แปลงร่างแล้ว = ร่าง Masked ไม่ย้อนเป็นภาพคน) | `server/view.js` `unseenPub` |
| ป้ายสกิลใช้ชื่อ/รูปของปุ่มตอนกด | `skillPub` คืน `flash: true` | `server/skills.js` |
| เลือด/เกราะสูงสุดเฉพาะตัว | `maxHp(p)` / `maxArmor(p, base)` (base = MAX_ARMOR) | `combat.maxHpOf`/`maxArmorOf` |
| ผลเมื่อเกราะลด (ทุกทาง) | `onArmorLost(engine, p)` (ฮิคารุ: ฟื้นพลังชีวิต 1) | `combat.loseArmor` |
| กันตาย/ฟื้นทันที (ทุกทางที่ตาย) | `preventDeath(engine, p)` → true = ไม่ตาย (ฮุคตั้ง `p.hp` เอง · ข้ามเมื่อ `force`) — ผู้เรียก `instantDeath` ทุกจุดเช็ค `!p.alive` ก่อนเก็บกวาด จึงรอดได้ทุกทาง (กิระ: อัฐิราชา) | `combat.instantDeath` |
| ตีปกติแนวตรง + ภาพท่าตีวิ่งตามแนว | `attackLane` + `range` + `attackStyle` (client ได้ `fx.lane` = ช่องทั้งแนว · ตัววาดลงตาราง `STYLE_MS`/`STYLE_HIT_P` ใน boardDraw.js — ต้นแบบ `kiraSlash` ใน kiraFx.js · ลำแสงใช้ `attackBeam`/`attackBeamTone`) | – |
| ตีปกติเป็นแนวยิง 4 ทิศ / รอบทิศ 360° (กว้าง 1/3) | `strikeRay(p)` → `{ len, width, diag }` (`Board.rayToward` · client `players[].strikeRay` ไฮไลต์เอง · ใช้แทน attackLane/strikeRect — ไจกะ ตั้งปืน — GAME_SYSTEM §70) | `action.canStrike` / `laneVictims` |
| ความเสียหายที่ได้รับเลื่อนไปลงทีหลัง (ใครก็ติดได้) | สถานะ + broadcast `auraIncoming(engine, p, n, kind)` คืน −n + จดคิว → ลงใน `onRoundStartTick` ใต้ธงกันหน่วงซ้ำ (ไจกะ The Silencer `chaikaDelay`) | `combat.adjustIncomingDamage` |
| ปุ่ม HUD เลือกจุด + พรีวิววงระเบิด | `hudActions` คืน `{ tiles, blast: รัศมี }` → Game.jsx ส่ง `blast` ให้โหมดเลือกช่อง (list) | `Game.jsx` pickReq action |
| ตีปกติเป็นกรอบทางทิศของเป้า (ลึก × กว้าง) | `strikeRect(p)` → `[ลึก, กว้าง]` (เล็งตาม `range` แมนฮัตตัน · ทุกศัตรูในกรอบโดน · client ได้ `players[].strikeRect` · ไม่ใช้กับ `attackLane` — ชิโร่ Nine Lives [2, 3]) | `action.laneVictims` → `Board.rectToward` |
| ตีซ้ำเป้าเดิมหลายฮิตในการตีครั้งเดียว (อาวุธ Brave) | `strikeRepeat(p)` → จำนวนฮิตเพิ่ม (แต่ละฮิตผ่าน `strike()` เต็มท่อ · `card.repeat` · `afterStrike` ครั้งเดียว — ชิโร่ Kanshou & Bakuya) | `attack.boardAttack` |
| ราคาสกิลเกินเพดาน 8 / ความจุแต้มเพิ่มระหว่างเกม | ราคาใน characters.js เกิน `SKILL_COST_MAX` ได้ (ตัวปรับขาขึ้นไม่ดันเกิน) · `maxSkill(p)` อ่านค่าที่เพิ่มในสถานะตัวละคร (ชิโร่ UBW 12 · ความจุ 8 → 24) | `skills.skillCostOf` · `combat.maxSkillOf` |
| ตีปกติแนวตรงโดนทุกคนในแนว | `attackLane(p)` → true (ระยะจาก `range` · client ได้ `lane` ไปคิดไฮไลต์/แผนเดินเอง) · เล็งใกล้แต่ฟันยาวกว่าระยะ = ฮุค `laneLen(p)` → ความยาวแนว (ใช้เมื่อแนวยาวกว่าปลายระยะ · เรียวกิตั้ง `range` [1, 2] + `laneLen` 2) | `action.canStrike` / `laneVictims` → `attack.boardAttack` (`card.extra`) |
| ผลเมื่อตีปกติลง (เฉพาะตัวผู้ตี) | `onStrikeLanded(engine, attacker, target, { counter })` → ชื่อป้ายฉากตี | `strike()` |
| ท่าตีบนกระดานเฉพาะตัว | `attackStyle(p, dist)` → คีย์ fx (ต้องมีตัววาดใน `boardDraw.js` / `hikaruFx.js` + `STYLE_MS`) | `strikeCard()` |
| ตัวเลือกเพิ่มจาก client (เช่นเลือกร่าง) | `canUseSkill(engine, p, tier, targets, opts)` / `applyInstantSkill(..., opts)` — socket `useSkill` ส่ง `form` ต่อให้แล้ว · ฟิลด์ใหม่ต้องเพิ่มใน `server/socket.js` | `server/skills.js` |
| ล่องหน | `stealthed(p)` + `onReveal(engine, p, kind, how)` (`act`/`hit`/`bump` · `act` ได้ `how` = `strike`/`slide`/`item`) + `logCut(p, round)` | `server/visibility.js` |
| สกิลไม่นับโควตา / ไม่กินโควตา | `ignoresTurnQuota(p, tier)` / `skipsTurnQuota(p, tier)` | `server/skills.js` |
| ช่องสกิลที่ใช้ได้แม้ติดห้ามสกิล | `ignoresNoSkill(p, tier)` + `skillLocks[tier].ignoresNoSkill` (โรลันด์: BS Page — GAME_SYSTEM §43) | `server/skills.js` · `Game.jsx slotOff` |
| ดาเมจสกิลตามค่าท่า + พลังโจมตี (รับเสริมพลัง/อ่อนแอ) | `engine.skillStrike(p, t, ชื่อ, { bonus, sure, critMult, pierce })` — `pierce` = ทะลุเกราะ (มิโดริยะ PVE) — `sure` = ทอยหลบมาแล้ว (โรลันด์: การ์ด/Furioso) · `critMult` = คริที่ผู้เรียกทอยเอง คูณหลัง bonus (คริซุงุ Eos: Thompson) | `attack.skillStrike` |
| ใช้สกิลแล้วจบตาเดินทันที (หลังผล/คลิปจบ) | `endsTurn(engine, p, tier, opts)` → true (มุยมิ: ท่าไม้ตาย) | `server/skills.js` · `cutscene.pausePlayingForCutscene(after, { endTurn })` |
| จบตาเดินตามผลที่เพิ่งลง (ทอยหลบ/ครบเงื่อนไขระหว่างผล) | `endsTurnAfter(engine, p, tier, opts)` → true (ถามหลัง `applyInstantSkill` — เวอจิล: คอมโบหลุด / JCE) | `server/skills.js` |
| กดสกิลรัวในตาเดียว + หน้าต่างเวลาคอมโบ | `skipsTurnQuota` + `ignoresTurnQuota` + interval ระดับโมดูลนับเฉพาะ ACTION (เวอจิล — GAME_SYSTEM §64) | `characters/vergil.js` |
| เสียงพากย์ตามเหตุการณ์ (ต้นตาเดิน/ตี/โดนตี/สกิล · สุ่มจากหลายไฟล์) | `voiceLines(p)` → `{ turn, strike, struck, basic, secondary, ultimate: [คีย์] }` · client ตัดประโยคเก่าของคนเดียวกัน (ต้นแบบ ไจโร — GAME_SYSTEM §23) | `server/voice.js` (`nextActor` / `strike` / `useSkill`) |
| ทรัพยากรที่ตีปกติต้องใช้ (หมด = ตีไม่ได้) | `range(p)` → `[1, 0]` เมื่อหมด · ใช้ใน `onStrikeResolved(engine, attacker, target, res, { counter })` (ตีคน + ตีสวน · เป้ายังอยู่ช่องเดิม) + `onStrikeObject(engine, p, at)` (ตีผนึก/หนาม) | `attack.boardAttack` / `counterAndPush` · `action.attackTarget` |
| ตีสวนแล้วผลักผู้ตีแทนการถอยปกติ | `counterPush(engine, counterer, attacker, res)` → `{ push }` (ชน = ไม่ขยับ ไม่เสียเพิ่ม · ไม่ถอยซ้อน) · หลังผลักเสร็จ (ขยับหรือไม่) `afterCounterPush(engine, counterer, attacker, res)` | `attack.counterAndPush` |
| พักฉากหลังผลของ `afterBoardAttack` | ฟังก์ชันที่ฮุคคืน → คืนวินาที = ค้าง ATTACKING ก่อนจบตา · หรือ `{ hold, land }` = ค้าง hold วินาทีแล้วเรียก `land()` ก่อนจบตา (ไจโร: กระเด็นถึงขอบแล้วค่อยเสียดาเมจ) | `attack.boardAttack` |
| ดาเมจตีปกติไม่ลงตอนปะทะ (ไปลงทีหลัง) | `fixedStrikeDamage(engine, a, t, ctx)` คืน 0 เมื่อไม่ใช่ `ctx.estimate` (หน้าคาดการณ์ยังเห็นดาเมจจริง) + `deferStrikeDamage(p)` → การ์ด `byDeferDmg` ไม่ขึ้นเลข | `attack.strike` / `strikeCard` |
| ชั้นเลือดรับดาเมจก่อนเกราะ (ม้า/โล่ชีวิต) | `absorbDamage(engine, p)` → true = รับ 1 หน่วย (หลังโล่ ก่อนเกราะ · ทะลุเกราะข้าม) | `combat.dealMixed` / `dealArmorOnly` / `damageSoft` |
| ผลสกิลที่ค้างอยู่ (ท่าไม้ตาย/ร่างแปลง/ท่ารอ trigger/ท่าชาร์จ/โหมดเปิดปิด) — **ทุกตัวต้องมี** | `severables(engine, p)` → `[{ key, label, at, cancel() }]` · `at` = `engine.severStamp()` ที่จดตอนเปิดผล · `cancel()` = ปิดแบบหมดเวลาเอง (กลับร่าง + เข้าคูลดาวน์) — รากฐานจิตของเรียวกิตัดอันล่าสุด (GAME_SYSTEM §29) | `server/sever.js` |
| ผลก่อนการตีลง (หลังด่านหลบ ก่อนสังหาร/ดาเมจ) | `beforeStrikeHit(engine, ผู้ตี, เป้า, { counter })` → ชื่อป้ายฉากตี | `attack.strike` |
| ฉากสังหารทันทีเฉพาะตัว | `onInstaKill(engine, ผู้ตี, เป้า, at, how)` (at = ช่องก่อนตาย) · ติดเนตรมณะ = `killChance` บวกเข้าโอกาสเดียวกัน (ทอยครั้งเดียว) | `attack.strike` |
| ช่องพังถาวร (จนเปลี่ยนภูมิภาค) / ร้านค้าถูกพัง | `engine.addChasm(["x,y"…])` (terrain `chasm` — สิ่งกีดขวางที่พังไม่ได้) · `engine.razeShop()` (หายจนรอบย้ายร้าน) | `action.layeredMap` · `shop.shopDue` |
| ปุ่ม HUD ที่ต้องเลือกช่องก่อน (พุ่ง) | `hudActions` คืน `tiles: [{ x, y }]` → `charAction(engine, p, key, { tile })` | socket `charAction { key, tile }` |
| ปุ่มพิเศษบน HUD ที่ไม่ใช่ช่องสกิล (ขึ้น/ลงม้า) | `hudActions(engine, p)` → `[{ key, icon, name, on, cd, disabled }]` (เจ้าตัวเห็น → `HudCommand extra`) + `charAction(engine, p, key)` (เช็ค `engine.canAct` + บรอดแคสต์เอง) | socket `charAction { key }` · `view.buildStateFor` `players[].actions` |
| ตั้งรับ: ศัตรูทำให้เสียหาย = ยกเลิกการกระทำนั้นทั้งก้อน (ย้อนสถานะ · แต้มคืน) + ผู้โจมตีจบตา | `counterArmed(engine, p)` → true · `onCounterStop(engine, p, attacker)` (ต้นแบบ เดอะเวิลด์ของดิเอโก้ — GAME_SYSTEM §24) | `server/timeStop.js` (`combat.adjustIncomingDamage`) |
| ตาเดินพิเศษ (แทรกก่อนเลื่อนลำดับ) | `engine.timeStop.queueExtra(id, kind)` · `onExtraTurn(engine, p, kind)` · `extraTurnOutro(engine, p, kind)` → วินาทีพักฉากก่อนจบ · broadcast `onOrderBegin(engine)` = จองต้นเทิร์น | `action.nextActor` / `finishActor` / `beginOrder` |
| หยุดเวลา: คนอื่นไม่ตาย + ผู้ชมเห็นค่าเดิม จนเวลาเดินต่อ | `engine.timeStop.freeze(id)` / `unfreeze()` → `[{ id, dmg, kill }]` · `deferStrikeDamage` ระหว่างนั้น | `combat.instantDeath` · `view.buildStateFor` |
| ของบนพื้นที่มีผลกับคนอื่น (โทษเดิน / กับดัก / ถูกผลักเข้า / ข้อมูลกระดาน) | broadcast `movPenalty(engine, p, from)` · `walkTrap(engine, p, tile)` + `springTrap(engine, p, tile, info)` · `onForcedMove(engine, u, tiles, ctx)` (tiles = ทางที่ถูกผลัก/กระเด็น/ดึงผ่าน — เซลินปลูกพุ่ม · Ice Spike วางน้ำแข็ง · ตัวละครที่ย้ายคนอื่นเองส่ง `from`/`via`/`path` ให้ `forcedSlides`) · `boardPublic(engine)` | `action.movOf` / `moveTo` · `Ice.pushUnit`/`forcedSlides` · `view.boardPublic` |
| เอฟเฟกต์ที่เห็นเฉพาะบางคน (กับดักล่องหน) | `engine.boardFxTo([ids], event, payload)` | – |
| หัก/เพิ่มเวลาตาเดินของใครก็ได้ | broadcast `turnSeconds(engine, u, secs)` → วินาทีใหม่ (> 0) · จดค่าไว้ที่ตัวเป้าแล้วล้างเมื่อใช้ (คาซุมะ TIME: `p.kazumaTimeCut` · ขั้นต่ำ 15 วิ — GAME_SYSTEM §33) | `action.turnSecondsOf` (`nextActor` / `startExtra`) |
| ช่องสกิลบน HUD + แผงเลือกเฉพาะตัว (แทนช่อง/เมนูตัวเลือกปกติ) | ฮุค state เฉพาะตัว (`kazumaState` → `players[].kazuma`) + คอมโพเนนต์ใน `client/src/screens/hud/` · `Game.jsx` เช็ค `me.<ตัวละคร>` แล้ววาดแทนช่อง · ตัวเลือกยังมาจาก `skillPub().choices` + socket `useSkill { form }` (คาซุมะ `BladeRouzerSlot`/`BladeRouzerPanel` — จอคอมเท่านั้น) | `view.buildStateFor` · `Game.jsx` |
| ผลตอนตาเดินของตัวเองจบ | `onActorEnd(engine, p)` (หลังเดินต่อ ก่อนผลของช่อง — ไจโร: เสริมที่ไม่ได้ใช้หมด) | `action.finishActor` |
| ผลจาก `afterWalk` ที่ไม่ใช่น้ำแข็ง แต่ต้องย้อนได้ (นับเดินตรง) | คืนบันทึก `{ undo: fn }` — `Ice.undoLay` เรียก fn ตอนย้อนเดิน/เดินใหม่ | `action.moveTo` |
| วัตถุบนกระดานที่เป็นของผู้เล่น (ไม่ขวาง · หลายคนช่องเดียวกันได้) | เก็บที่ตัวผู้เล่น (`p.gyro.balls`) ไม่ใช่ตารางกลางรายช่อง · ล้างใน `onDeath` (เช็ค `p` เป็นตัวเอง) / `onBoardPlaced` · ส่งผ่าน state ของผู้เล่น | – |
| เส้นทแยงแตะทุกช่อง / กระเด็นถึงขอบ+ข้ามสิ่งกีดขวาง+ดันคนออกข้าง | `touchLine` / `dir8` / `planFlight` ใน `characters/gyro_zeppeli.js` (วางแผนบนสำเนา → ใช้คิดดาเมจล่วงหน้าได้) | – |
| เสียงตอนใช้สกิล | `skillSound(p, tier)` | `server/skills.js` |
| เสียงหลายตัวต่อกัน (ไม่ซ้อน) / เสียงเฉพาะคนกด | server `engine.sfx()` ตามลำดับ + client เพิ่มคีย์ขึ้นต้นใน `SFX_QUEUED` (`client/src/audio.js` — ชื่อที่ขึ้นต้นตรง = คิวเดียวกัน เล่นทีละตัว) · เสียงเฉพาะคนกด = client `playSfx` เอง (คาซุมะ: การ์ด → ชื่อท่า · `kazuma_open` — GAME_SYSTEM §33) | `audio.playSfx` |
| ความยาวฉากตีปกติทั้งก้อน (สั้นกว่าปกติได้ — ตัดเข้าคลิปหลังปะทะ) | `attackFxTotal(engine, p, card)` → วินาที (ไจกะ: 1.4 ก่อนคลิป hit) | `attack.playAttackCard` |
| จ่ายสกิลด้วยเลือดแทนแต้ม | `bloodPay(engine, p, tier, cost, opts)` → แต้มที่จ่ายด้วยเลือด + `payBlood(engine, p, n, tier)` หักจริง · ตัวเลือกส่ง `payable` (ไจกะ — GAME_SYSTEM §70) | `skills.useSkill` |
| มองไม่เห็นเฉพาะคน / เผยทุกคนที่ซ่อน | broadcast `blindsViewer(engine, viewer, target)` / `exposesAll(engine, viewer, target)` (ไจกะ Blinder / Locator) | `visibility.hiddenFromOne` |
| ท่าตีปกติยาวกว่าฉากตีปกติ (ร่าย/ชาร์จก่อนปะทะ) | `attackFxExtra(p)` → วินาทีที่ยืดฉาก ATTACKING · client เล่นเสียงก่อนปะทะเอง (เฟิร์น: `FERN_SFX_LEAD` ใน fernFx.js + `fernZ` ใน BoardStage) | `attack.playAttackCard` |
| ล็อก/คูลดาวน์รายช่องให้ client | `skillLocks(engine, p)` | `server/view.js` |
| สนามเฉพาะตัว (กลืนทุกคนเข้ากระดานชั่วคราว แล้วคืนกระดานเดิม) · หยุดนาฬิกาโลก | `engine.oberonField.enter(p, until)` / `exit(reason)` / `extend(n)` — ตอนนี้ผูก area 90 ของโอเบรอน (ตัวใหม่ที่อยากได้สนามของตัวเองต้องเพิ่ม area + ธีม + ขยายโมดูล) · GAME_SYSTEM §69 | `server/oberonField.js` |
| ล็อกช่องสกิลของคนอื่นเฉพาะเทิร์น (เน่าเปื่อย) | ตั้ง `t.skillRot = { tier, round, by }` — ด่าน `useSkill` + ป้ายล็อกบน HUD ให้เอง (ตอนนี้มีผลเฉพาะตอนสนามกลืนกินเปิด — `oberonField.rotTier`) | `server/skills.js` · `server/view.js` |
| พิษร้ายกลับผลบนตัวเอง | ฮุค `poisonInverts(p)` → true (ฟื้นแทนเสีย · หักพลังโจมตีเป็น 0 — บวกเองใน `damageBonus`) | `_universal_status.tickPoison` |
| เปลี่ยนรูปบนกระดาน | `displayImg(p)` | `server/view.js` |
| โบนัส/หักพลังโจมตี | `damageBonus(engine, attacker, target, ctx)` · แทนฐานทั้งหมด `attackBaseOverride` · สกิลพื้นที่ `hostile` ทุบหนามน้ำแข็ง/ผนึกด้วยท่อนี้ **หลัง** ผลของสกิล (`useSkill` ต่อคิวไว้) — โบนัสเฉพาะสกิลต้องยังอยู่ตอนนั้น (ต้นแบบ `p.muimiWave` ของมุยมิ) | `computeAttackBase()` — `server/phases/attack.js` |
| หลบ/ลดดาเมจ | `adjustIncomingDamage(engine, p, n, isNormalAttack, kind)` | `server/combat.js` |
| ผล QTE | `onQteDone(engine, p, ok, qte)` | `server/qte.js` |
| ใช้สกิลแล้วยังเดินได้ (ใช้ก่อนเดิน) | `keepsMove(engine, p, tier)` → true = ไม่ `lockMove` (Ice Spike: เฉพาะตอนยังไม่เดิน) | `server/skills.js` |
| ผลต้นตาเดินของตัวเอง | `onActorStart(engine, p)` (ถึงคิวแล้ว ก่อนเช็คสตั้น — ท่าที่ "ออกผลตาเดินถัดไป") | `nextActor()` — `server/phases/action.js` |
| ผลหลังเดิน (ทุกช่องที่เดิน/ไถลผ่าน) | `afterWalk(engine, p, tiles, ctx)` → บันทึกไว้ย้อนตอนกดย้อนการเดิน · **ถูกเรียกใหม่ทุกครั้งที่เดิน/ก้าว ด้วยเส้นทางเต็มจากจุดเริ่มตา** หลัง server ถอดผลเดิมด้วยบันทึกนั้นแล้ว — ผลที่ไม่คืนบันทึกจะซ้อนทุกก้าว | `moveTo()` |
| ผลเมื่อเสียพลังชีวิต/เกราะ (ทุกทาง) | `onDamageTaken(engine, p, n)` | `combat.loseHp` / `loseArmor` |
| ไถลบนน้ำแข็ง (ระบบกลาง `server/ice.js`) | `onSlide(engine, p, n, ctx)` · `slideStrike(engine, p, target, n, ctx)` (ไถลชนศัตรู — ลงดาเมจเอง · เดินชน = จบตา) · `ownSpike(engine, p, ctx)` | `Ice.resolveEntry` |
| วาง/ผลัก/ทำเชื่องช้าบนกระดาน | `engine.ice.layIce / placeSpike / raiseSpike / pushUnit(u, dir, ctx, n = 1) / applySlow(t, turns = 3) / begin+flush (iceFx)` — ดู GAME_SYSTEM §19 · ตัวใหญ่ 2×2 ขึ้นไปเดินเหยียบหนามน้ำแข็งได้ (`trampleSpikes` — ตัวใหญ่ใหม่ได้กติกานี้เอง) | `server/ice.js` |
| ตีปกติไม่ได้ | `range: [1, 0]` ใน `characters.js` (ไม่มีช่องที่ตีถึง) | – |
| ปุ่มโจมตีเป็นการกระทำเฉพาะตัว (เลือกช่อง + กรอบ n×n) | `range: [1, 0]` + `hudActions` คืน `{ key, tiles, square, img, cost }` → Game.jsx ใช้แทนปุ่มโจมตี (ต้นแบบ Ophy "ophy:throw" — GAME_SYSTEM §67) | `charAction` |
| ผลจากปฏิกิริยาธาตุที่ได้รับ ±N (ดาเมจ + เทิร์นสถานะ) | ฮุค `reactionShift(p)` → ส่วนต่าง (Ophy −1) · สถานะกลาง ภูมิต่ำ `immLow` +1 / ภูมิสูง `immHigh` −1 | `server/element.js` `reactShift` |
| ไม่รับผลสถานะต่อเทิร์นบางครั้ง | ฮุค `dotShrug(engine, p, kind)` → true (`burn`/`frost`/`poison`/`shock`) | `phases/draw.js` |
| ธาตุใส่ตัวเอง / ปฏิกิริยาวงใหญ่ | `Element.apply(t, el, src, { force: true })` · `Element.withRing(r, fn)` | `server/element.js` |
| แปลงร่างคนอื่น (ไก่/นก) · ล่องหนแบบสถานะ | สถานะ `chicken` / `bird` (`server/morph.js`) · `invis` (`server/visibility.js` — ห่าง ≤ 2 เห็น) | GAME_SYSTEM §67 |
| ไม่โดนผลลดระยะเดิน (ไพ่แตก/เชื่องช้า/โทษระยะเดิน/สภาพอากาศ) | `movCutImmune(p)` → true (ตรึง/เดินไม่ได้ยังมีผล · Ice Spike ติดตัว 4) | `action.movOf` · `Ice.applySlow` |
| ไม่โดนผลของแผนที่ (น้ำแข็งกัด / สตั้นจากแผนที่) | `mapEffectImmune(p, kind)` → true · kind `"frostbite"` / `"stun"` (Ice Spike ติดตัว 5) — ผลแผนที่ใหม่ต้องถามฮุคนี้ | `server/fodlan/stage4.js` |
| ท่าพุ่ง/ผลักเขียนเองที่หยุดเพราะหนามน้ำแข็งขวาง | `engine.ice.dashBump(u, dir)` (ส่ง iceFx เอง) / `engine.ice.bumpSpike(u, x, y, ctx)` (ในชุด iceFx ของตัวเอง) — หนามทำงานแบบไถลชน · `pushUnit` เรียกให้แล้ว | `server/ice.js` |
| สกิลติดตัวช่องที่ 4–5 | `passive4` / `passive5` ใน characters.js (หน้าเลือกตัว + `view` ส่งให้แล้ว) | `CharacterSelect.jsx` |
| ผู้เล่น 1 คนคุม 2 ตัว | `duo: "<id ตัวที่สอง>"` ใน characters.js (ตัวที่สอง `hidden: true`) — ระบบกลาง `server/duo.js` (GAME_SYSTEM §20 · ต้นแบบ เคท & เอมิลิโกะ) | `lobby.startMatch` |
| สลับตัว/ตัวอีกตัวของฝ่าย | `engine.duo.switchTo / canSwitchTo / unitDone / otherUnit / moved` | `server/duo.js` |
| เดินต่อหลังตี/รอ (canto) | `cantoMov(engine, p)` → ระยะ · `cantoSkill(p, tier)` = สกิลที่กดได้ระหว่างนั้น | `action.finishActor` |
| ปุ่มหลายตัวเลือก (**ทุกตัวเลือกต้องมี `desc`** — ชี้เมาส์ค้างขึ้นคำอธิบาย · กฎผู้ใช้ 2026-10-19) | `skillPub` คืน `choices` · client ส่ง `form` · `skillCost/skillArea/keepsMove/skipsTurnQuota/ignoresTurnQuota/silentFlash/skillSound` ได้ `opts` | `server/skills.js` |
| ดาเมจตายตัวของตีปกติ (ไม่รับบัฟ) | `fixedStrikeDamage(engine, attacker, target)` → ตัวเลข | `attack.strike` |
| ไถลชนแบบมีเงื่อนไข | `slideStrikes(engine, p)` · `slideStrike` คืน `{ attack: false, knock: false }` | `Ice.impact` |
| พื้นไฟ (จบตา = ลุกไหม้ · ทีมเจ้าของไม่โดน) / น้ำแข็งถาวร | `engine.ice.layFlame(tiles, ownerId)` · `engine.ice.layIce(x, y, owner, { perm: true })` | `server/ice.js` · `server/whistle.js` |
| พื้นเปียก / พื้นที่ขัง+บังสายตา | `engine.ice.layWet / dryWet` · `engine.soot.cast / strikeInside / inStormOf / trapOf` | `server/ice.js` · `server/soot.js` |
| สกิลพื้นที่ที่โดนจริงน้อยกว่าพื้นที่ที่ประกาศ (พุ่งแล้วชนหยุด) | `ownsAreaHit(p, tier, opts)` → true แล้วเรียก `skills.hitArea(p, tiles, ids)` เองกับช่องที่โดนจริง ในจังหวะที่ผลลง (ต้นแบบ ท่าไม้ตายโซระ) | `server/skills.js` |
| ผลัก/ดึงคน (ตั้ง `pos` เอง) | หลังเอฟเฟกต์ผลัก เรียก `Ice.forcedSlides(moves, source)` (ลงน้ำแข็ง = ไถลต่อ) · ก่อนส่งพิกัดให้ client เรียก `Ice.revealPushed(u)` (ถูกดัน = เผยตัว) — GAME_SYSTEM §19 | `server/ice.js` |
| ชั้นมิติ (มิติแยก/เดินทะลุ — คนต่างชั้นมองเห็นแต่ทำอะไรกันไม่ได้) | `engine.dim.enter(p, dim, { ghost })` / `leave(p)` (ช่องว่างใกล้สุดบนกระดานหลัก) / `same` / `ghost` / `membersOf` · `engine.boardUnits(ref)` แยกชั้น · state `players[].dim` — GAME_SYSTEM §26 | `server/dimension.js` |
| ยูนิตที่ถูกเรียก (ร่างแยกคุมได้ / ตัวกลางที่ไม่มีตาเดิน) | `engine.summon.spawn(owner, { kind, controlled, hp, armor, mov, range, dim, characterId, name, img, look, targetId, until, data })` · `remove` · `ofOwner` · ตายแล้วฮุค `onSummonDeath(engine, owner, u)` ของโมดูลเจ้าของ · โมดูลที่ใช้ `characterId` ตัวเองกับยูนิตต้องแยก `p.summon` ในทุกฮุค · `data: { noStatus: true }` = ไม่ติดบัฟ/ดีบัฟใดๆ (Moon Cell) · `data: { trueSight: true }` = เห็นทะลุล่องหน/พุ่มหญ้า/ม่านแดง (ฮาคุโนะ) | `server/summon.js` |
| ยูนิตที่ AI คุม (บอส) | ต้นแบบ `server/moonCell.js` — ยูนิตที่ถูกเรียกฝ่ายเดียวกัน (`summon.side`) ใส่หน้าลำดับเดิน (`beginOrder`) · `nextActor` เรียก `startAi` → `planTurn` (reachable + ระยะตี) → `action.moveTo` / `attackTarget` / `waitAction` · ฮุคตีปกติใช้ `characterId` ที่ลงทะเบียน `CHAR_HOOKS` แบบไม่กระจาย (`characters/_hakuno.js`) | `server/moonCell.js` |
| ตัวอัญเชิญที่ AI คุม เดินหลังผู้เล่นทุกคน | `engine.summon.spawn(owner, { characterId, data: { ai: true, utype } })` + ตั้ง `summon.side` = ฝ่ายเจ้าของ · `server/unitAi.js` (เล็งใกล้สุด · ระยะ `rangeOf` + ฮุค `strikeAllows`) · ฮุคยูนิตใน CHAR_HOOKS แบบไม่กระจาย (`characters/_master_summon.js`) · ยูนิตฟื้นได้ = ฮุค `deathless` ของ characterId ยูนิต (Master — GAME_SYSTEM §58) | `server/unitAi.js` |
| ตัวอัญเชิญ AI ตัวใหญ่ (3×3) · ผู้เล่นสิงร่างยูนิตของตัวเอง · ธาตุหิน (ตกผลึก) | `u.boardSize = 3` หลัง `summon.spawn` (unitAi เดินตามขนาด + `smashes`) · ท่าตีกรอบ/กรวยของยูนิตต้องมี `strikeAllows` เช็ครูปท่า · สิงร่าง = ระเบียนผู้เล่นรับ pos/ขนาด/เลือด/เกราะ/statuses แล้ว `summon.remove` + `preventDeath` คืนร่าง · ธาตุ `rock` (ไคจูเร็ดคิงของไอเซ็น — GAME_SYSTEM §68) | `server/unitAi.js` · `server/element.js` |
| ธาตุ พิษ/แสง/มืด · ประเภท Zombie/Holy/Metal · ปฏิกิริยาค้างพื้นที่ | ธาตุผ่านฮุคเดิม (`attackElement`/`skillElement`) · ประเภท ฮุค `unitType(p)` · ดูตารางใน GAME_SYSTEM §58 | `server/element.js` |
| ผลเมื่อปฏิกิริยาธาตุเกิด (ติดคราบต่อ / ฟื้นจากปฏิกิริยา) | broadcast `onReactionHit(engine, เป้า, { a, b, key, source })` (ก่อนตัดสินตาย) · `afterReaction(engine, เป้า, { ...ผล, source })` (หลังจบ รวมลูกโซ่) — โจชัว รอสฟิลด์ (GAME_SYSTEM §65) | `server/element.js react` |
| ตีปกติเป็นกรวยทางทิศของเป้า / ไม่โดนผลพื้นตอนจบตา | `strikeCone(p)` → ความยาว (`Board.coneToward`) · `groundImmune(p)` → true (โจชัว ร่างนกฟีนิกซ์ — GAME_SYSTEM §65) | `action.canStrike`/`laneVictims` · `action.endUnitTile` |
| ลูปเสียงพื้นหลังระหว่างร่าง/สถานะ | `Game.jsx` effect + `startLoopSfx`/`pauseLoopSfx` (คลิปเล่น = พัก) — ต้นแบบ โจชัว ร่างนกเพลิง | `client/src/audio.js` |
| ลงผลต้นเทิร์นที่โดนคนอื่น (หลังลูปผู้เล่น) | broadcast `onRoundDealt(engine)` (Master: ลงจากฟ้า/ฟื้น + คลื่นกระแทก) | `phases/draw.js dealRound` |
| ไม่ถือไพ่ / เดินท้ายสุด / เดินลำดับแรก / คนอื่นฮีลไม่ได้ | `noCards(p)` · `orderLast(p)` · `orderFirst(p)` (โจชัว) · `blocksHealFrom(engine, p, src)` | `draw.dealHand` · `action.turnOrderOf` · `combat.healHp` |
| คลื่นหลายแฉก (ตรงกว้างเท่าตัว + เฉียงจากมุมหน้า) | `area { kind: "line", len, fan }` (`fan: 0` = แนวกว้างเท่าตัว) | `Board.lineTiles` |
| ควบคุมตาเดินของคนอื่น (ผู้คุมเดิน/สกิล/ตีแทน · เป้าเป็นฝ่ายผู้คุม · ใช้ไอเทมไม่ได้) | `Possess.mark(t, by, round)` + ล้างใน `afterActorEnd` / `Possess.sweep()` (ดิเอโก้ อสูรกายดึกดำบรรพ์: เข้าร่วมเผ่าพันธุ์ — GAME_SYSTEM §60) | `server/possess.js` → `Duo.controlledId` / `combat.sameTeam` / `shop` |
| ใช้ไอเทมไม่ได้ตามร่าง | ฮุค `noItems(p)` → true | `shop.itemsBlocked` |
| โหมดหน้าเลือกตัวที่เป็นอีกตัวละคร (การ์ดเดียว) | `modes: [{ key, name, char }]` บนการ์ด + `modeOf: "<id การ์ด>"` บนตัวนั้น (ยังขึ้นในไดอารี่ Echo) | `server/socket.js` join · `publicRoster` |
| ปุ่มเลือกช่องลงจากรายการ + พรีวิวระเบิดข้าวหลามตัด | `area { kind: "tile", place: "list", tiles, blast: N }` (เติม tiles ใน `skillArea`) | BoardStage hover |
| เลือกโหมดในหน้าเลือกตัว / ร่างที่ชุดสกิลแยกขาด | characters.js `modes` + `forms` → `p.charMode` (อ่านใน `resetCombat`) · ปุ่มทับด้วย `skillPub`/`skillArea`/`skillCost` · ชื่อ/ปก/สกิลติดตัวด้วย `characterPub` → `{ name, img, passive, passive2 }` (ต้นแบบ นักบินปริศนา–บานาจ · GAME_SYSTEM §31) | `server/socket.js` join · `server/view.js` |
| ยูนิตบินได้ (ทะลุทุกอย่าง ซ้อนช่อง ไม่ขวางใคร) + สายจูงกับเจ้าของ | `flies(p)` → true · `walkLeash(p)` → `{ x, y, r }` (โล่บินได้ของบานาจ) | `action.walksThrough` / `walkUnits` / `planWalk` |
| ล่อเป้า (ศัตรูเล็งได้เฉพาะตัวล่อ) | ตั้ง `t.taunt = { ids, until }` เอง · ระบบกลางเช็คใน `canStrike` + สกิล target · `engine.tauntOf(t)` | `action.tauntOf` / `tauntAllows` |
| พุ่งหลังเดินแล้วยังเดินต่อด้วยระยะที่เหลือ | `engine.rebaseMove(p)` ก่อนย้าย `p.pos` · แอนิเมชัน `engine.setDash({ id, path })` | `action.rebaseMove` |
| สกิลเลือกช่องจากรายการที่ server คิด | `area { kind: "tile", place: "list", foot, tiles }` — เติม tiles ใน `skillArea` (กล่องของลาพลัส 2×2) | `client Game.jsx` → โหมด list |
| ฉากตีปกติเป็นดาบสี | `attackHitFx(p)` → `"saberRed"` (ฟันไขว้แดง — `mythSlashFx` tone) | `strikeCard()` |
| target รูปเฉพาะ (กรอบ/ทรงที่ไม่ใช่ระยะ) | `area: { kind: "target", range, cells: [[dx, dy], …] }` (นับจากช่องผู้ใช้ · range = ป้าย) | `action.resolveArea` |
| ตีปกติได้เฉพาะในกรอบ (พื้นที่ค้างของตัวเอง) | `strikeAllows(p, target)` → false = ตีไม่ได้ + `strikeZone(p)` → `{ x0, y0, x1, y1 }` (client คัดช่องยืน/เป้า/ระยะอันตรายให้เอง) · ระยะทั้งกรอบ = `range` `[1, 30]` (ลอว์ Room — GAME_SYSTEM §35) | `action.canStrike` · `view.buildStateFor` |
| ศพค้างเฉพาะคนที่ตายในเงื่อนไขของตัวเอง | `claimsCorpse(u, dead)` (ถามตอนตาย · จด `dead.corpseKeeper` — ศพอยู่จนผู้เก็บตาย) | `server/duo.js` `claimCorpse` / `keptFor` |
| ตีปกติโดนศัตรูทุกตัวในระยะตีรอบตัว (ข้าวหลามตัด) | `strikeArea(p)` → true · เล็งตาม `range` ปกติ · client `players[].strikeArea` ไฮไลต์ทั้งวง (ยังไม่มีตัวไหนใช้ — เฟิร์นบน Eos เคยใช้แล้วเปลี่ยนกลับเป็นแนวตรง) | `action.laneVictims` · BoardStage `planFor` |
| เพดานระยะเดินของ Eos เฉพาะตัว / มอน Eos ไม่เล็ง | `eosWalkMax(p)` → เพดานแทน 5 · `hiddenFromMobs(p)` → true = ตัดออกจาก `prey` ของมอน (เฟิร์น ซ่อนเร้นมานาบน Eos) | `server/fodlan/stage6.js` movMod / prey |
| ตีปกติรอบตัว 8 ช่อง (รวมทแยง) | `strikeRing(p)` + `ringTiles(engine, p)` + `range` `[1, 2]` + `strikeAllows` (เชบีเชฟ 1) — client `players[].strikeRing` (กิลกาเมช ถือ EA — GAME_SYSTEM §50) | `action.laneVictims` · BoardStage `planFor` |
| กระเป๋า/เพดานเหรียญเฉพาะตัว · ซื้อจากระยะไกล · รีสต็อกร้าน | `bagSlots(p)` · `goldCap(p)` · `remoteShop(p)` · `engine.restockShops()` (กิลกาเมช Gate of Babylon / ราชาที่แท้จริง) | `server/shop.js` |
| เสียงที่ต้องเด่นคนเดียว (เพลงหยุด เสียงอื่นเบา) | `client/src/audio.js FOCUS_SFX { คีย์: ms }` (Enuma Elish) | `audio.playSfx` |
| ไอเทมประจำตัวละครในกระเป๋า (กินช่อง) | ใส่ `{ uid, type, … }` ใน `p.inventory` เอง · `canUseCharItem` → `useCharItem(engine, p, item, opts)` · ทิ้ง `onDropItem` · type ใหม่ต้องเพิ่มแขนงใน `shop.useInventoryItem` + `client/src/data/shop.js` (ลอว์: `lawHeart`) | `shop.useInventoryItem` / `dropItem` |
| พักฉากจากปุ่ม HUD / ไอเทม (นอก `useSkill`) | `engine.skillBeat(sec, fn)` แล้ว `engine.pausePlayingForCutscene()` | `cutscene.pausePlayingForCutscene` |
| เลือกหลายช่องจากรายการ | `area { kind: "tile", place: "list", tiles, count: 2 }` → `opts.tiles` (socket `useSkill { tiles }` · `opts.tile` = ช่องแรก) | `server/socket.js` · `BoardStage` multi |
| กำแพงตีแตกหน้าตาเฉพาะตัว | `engine.ice.placeWall(x, y, owner, look)` → `spikes[].look` (client วาดตาม look) | `server/ice.js` |
| ไม่ตายแม้ถูกบังคับ (force) / ตายแน่นอนข้ามทุกด่าน | ฮุค `deathless(engine, p)` → true (ตั้งเลือดเอง) · `engine.instantDeath(t, "absolute")` (ยูกิ มาโคโตะ — GAME_SYSTEM §37) | `combat.instantDeath` |
| คลิปพื้นใสซ้อนบนกระดาน (ตัดฉากเขียว) | `_transforms.js` `clear: true` + `.webm` VP9 alpha · `preAttackClip` ถูกเรียก **หลัง** คิดผลตี — ผลที่ใช้ทรัพยากรตัวเองไปแล้วต้องจดธงให้ฮุคนี้อ่าน (ฟ็อกซี่ — GAME_SYSTEM §61) | `cutscene.queueCutscene` · `GameScenes.jsx` |
| เสียตาเดินเมื่อศัตรูตีโดนก่อนได้เดิน | broadcast `onDamageDealt` จดเทิร์น (เช็ค `engine.actorId` เป็นฝ่ายศัตรู + `!engine.hasActed(p.id)`) → `skipsTurn` (ฟ็อกซี่) | `action.nextActor` |
| ข้ามตาเดินทั้งตา (ยืนนิ่ง/ชาร์จ) โดยไม่ใช้สตั้น | ฮุค `skipsTurn(engine, u)` → true (บันทึก log เอง) | `action.nextActor` |
| จบเกมด้วยผู้ชนะที่กำหนด + พักฉากก่อนสรุปผล | `engine.declareWinner(p)` + `engine.holdEndTurn(sec)` (จากฮุค `onEndTurn`) + ข้อมูลฉากใน state (`engine.setYukiBoom`) | `endTurn.gameOver` / `colonyHoldThen` |
| สกิลแนวกว้างเลขคู่ (4×4) | `area { kind: "line", width: 4 }` ได้แล้ว — เยื้องไปทางลบของแกนขวาง (−2…+1) | `Board.lineTiles` |
| สกิลครึ่งวง 180° รอบตัว (เลือกทิศ) | `area { kind: "line", arc: 2 }` = ข้าวหลามตัดครึ่งหน้ารัศมี 2 รวมแถวข้างตัว (8 ช่อง · ป้าย "ครึ่งวง 2") (ออพติมัส ไพร์ม — GAME_SYSTEM §40) | `Board.lineTiles` |
| สกิลทรงกรวยไปข้างหน้า (เลือกทิศ) | `area { kind: "line", cone: true, len: 5 }` = แถว i กว้าง 2i−1 (ป้าย "กรวย 5") (มิโดริยะ Smash — GAME_SYSTEM §57) | `Board.lineTiles` |
| สกิลราคาเป็นดาเมจเข้าตัวเอง / เยียวยาคูณบนตัวเอง | `skillFree` + ลด `loseArmor`/`loseHp` ใต้ `withEffectSource(null)` · ฮุค `mendMult(p)` (มิโดริยะ — GAME_SYSTEM §57) | `_universal_status.tickMend` |
| ซ่อนปุ่มสกิลตามร่าง (ร่างนี้ไม่มีสกิลรอง/ท่าไม้ตาย) | ฮุค `skillHidden(p, tier)` → true = ช่องนั้นเป็น `null` ใน state · ปิดใน `canUseSkill` ด้วย (รถบรรทุกเก่า) | `view.buildStateFor` |
| ท่าตั้งรับ: ถูกตีปกติแล้วฟันสวน (ทุกระยะ · ดาเมจตายตัว · ผู้ตีไม่ถอย) | `counters(p, card)` (เปิดตีสวนกลาง) + `counterAnyRange(engine, ผู้สวน, ผู้ตี)` (ด่านสุดท้าย = ตั้งธงสวนได้) + `fixedStrikeDamage(..., { counter })` + `counterPush` → `{ push: false }` · จบท่าใน `onStrikeResolved({ counter })` · คลิปตอนสวนจริง `counterClip(engine, ผู้สวน, card)` (ออพติมัส ไพร์ม ผู้พิทักษ์ — GAME_SYSTEM §40) | `action.counters` / `attack.counterAndPush` |
| ผลเมื่อใช้ไอเทมจากกระเป๋า | `onItemUsed(engine, p, item)` (ออพติมัส: คริ +25%) | `shop.itemUsed` |
| สะท้อนความเสียหาย + ดีบัฟกลับใส่ผู้โจมตี | ฮุคของเป้า `reflectsDamage(engine, p, src)` → `{ name, img }` (จดว่าใช้แล้วเอง) + `onReflected(engine, p, src, n, { inStrike })` · สังหารทันทีไม่สะท้อน · ฉากตีขึ้น 0 + ป้าย (โจรุโน่ ต้นตอแห่งชีวิต — GAME_SYSTEM §41) | `combat.adjustIncomingDamage` / `applyDebuff` / `statusReflected` |
| หลบได้แน่นอนจากผลที่ให้คนอื่น (ใครก็ติดได้) | broadcast `grantedDodge(engine, เป้า, ผู้ตี)` → `{ name, img }` (ใช้ผล) + `dodgeSure(engine, เป้า)` (หน้าคาดการณ์ ไม่ใช้ผล) · เดินไม่ได้ `movBlocked(engine, p)` (โจรุโน่ จงกำเนิดใหม่) | `attack.strike` / `skillDodge` / `action.movOf` |
| ตีปกติใส่เพื่อนร่วมทีม (ฮีลแทนดาเมจ) | `strikesAllies(p)` + `allyStrike(engine, p, เพื่อน)` → วินาทีฉาก + `allyHealOn` (หน้าคาดการณ์) · client `players[].allyStrike` (โจรุโน่ Gold Experience) | `action.strikeAlly` |
| ปุ่มหลายตัวเลือกจากไอเทมในกระเป๋า | `skillPub` choices ใส่ `item` (สำเนาไอเทม · key = uid) → `SkillChoices` แสดงชื่อ/รูปไอเทมเอง (โจรุโน่ ชีวิตทดแทน) | `client/src/screens/hud/SkillChoices.jsx` |
| ตัวหมากนั่งบนพาหนะ (รูปใต้หมาก) | state ของตัวละคร → BoardStage `units[]` → **BoardCanvas `list.push` (คัดฟิลด์เอง)** + ยก `hz` → `boardDraw` วาดใต้หมาก (ม้าไจโร / รถ `optimusFx.js otTruck`) | `BoardCanvas.jsx` |
| ย้อนผู้โจมตีกลับต้นตาเดิน (ยกเลิก + เดินตาใหม่ · ทุกอย่างในตานั้นคืนหมด) | `counterArmed` + `rewindsTurn: true` + `counterFires(engine, p, src)` + `onCounterStop(engine, p, attacker, { from, back })` (โจรุโน่ Requiem — GAME_SYSTEM §41) | `server/timeStop.js rewindTurn` |
| แทรกตาคนอื่น/ตาตัวเองกลางคัน · ฉากรอผู้เล่นตัดสิน · ขอฉากจากนอก useSkill | `engine.timeStop.interrupt(id, kind, left)` · `engine.flowHandoff(id, kind)` · `engine.skillBeat(วิ, fn, { open: true })` + `engine.releaseBeat()` · `engine.wantFlow()` · หยุดเวลาซ้อนได้เอง (ต้นแบบ ดิโอ — GAME_SYSTEM §44) | `server/timeStop.js` · `server/cutscene.js` |
| ตัวละครหยุดเวลาใหม่ (Return to Zero ต้องสู้ได้เอง) | ใช้ `engine.timeStop.freeze/unfreeze` เท่านั้น (ห้ามทำธงหยุดเวลาเอง) · เก็บสถานะใน `p`/`match` ไม่ใช่ตัวแปรระดับโมดูล (ย้อนไม่ได้) · เขียนฮุค broadcast `onFreezeBroken(engine, ผู้หยุดเวลา)` ล้างสถานะเมื่อเวลาถูกทำให้เดินต่อ (ถูกเรียกหลังย้อนแล้ว — ของที่จุดย้อนคืนมาต้องล้างด้วย) · ตาพิเศษไม่ควรเหลือเป็นตาแถม = `rewindEndsExtra: true` · กดท่าไม้ตายนอก `useSkill` ต้องเรียก `engine.timeStop.denyPress(p)` ก่อนหักค่าใช้จ่าย · ฉากจบต้องทนกรณีเวลาเดินต่อไปแล้ว (ต้นแบบ `endStop` ของดิเอโก้) | `server/timeStop.js` |
| ถึงตาของใครก็ได้ (ก่อนฮุคตัวละคร) | broadcast `onUnitActorStart(engine, u)` (โจรุโน่: คนวนตาย) | `action.nextActor` |
| สถานะคืนชีพ Universal | ติด `jutti` ด้วย `engine.applyBuff(p, "jutti", null, N)` · ฮุค `onJutti(engine, p)` (อรชุน — GAME_SYSTEM §42) | `combat.instantDeath` |
| เพดานดาเมจแยกตีปกติ/สกิล | `damageCap(engine, p, kind)` → `kind === "strike"` หรือ `engine.inStrike()` | `combat.damageCapOf` |
| สกิลแถบเต็มแผนที่หมุนได้ | `area { kind: "tile", range: 99, place: "any", band: 4 }` + `skillArea` ใส่ `orient` · `Board.bandTiles` | `action.tileArea` · BoardStage |
| ฉากวีดีโอเต็มจอที่ลงผลเป็นจังหวะ (มีหมากของคนที่โดนในฉาก) | state ฉาก + `skillBeat` ต่อกัน (ต้นแบบ `engine.setArjunaUlt` · `client/src/board/ArjunaUlt.jsx`) | `cutscene.runSkillFlow` |
| ช่วงเวลาที่นับเฉพาะตอนผู้เล่นกดได้ (ฉากตี/คลิปไม่กินเวลา) | ฮุค `clockSeconds(engine, p, left)` → วินาที (อินุอิ: Start Up 10 วิ) | `action.clockOf` |
| คลิปก่อนจบตาทุกทาง (หมดเวลา/รอ/ตีครบ) | ฮุค `actorOutro(engine, p)` คิวคลิปครั้งเดียว · ระบบเล่นจบแล้วจบตา (อินุอิ: Time Out) | `action.finishActor` |
| ตีแล้วเดินต่อเต็มระยะ | `extraStrike` + `engine.freshMove(p)` (อินุอิ: Start Up) | `action.freshMove` |
| HUD รูปเครื่องจริงกดรหัส / ของสวมกดซ้ำถอด | `FaizPhone.jsx` (รหัส = `useSkill` form) · `choices[].worn` | `client/src/screens/hud/` |
| หลายคนขยับพร้อมกันแบบเรียลไทม์ (แทรกตา/เข้าร่วม · ชนกันกดรัว) | `engine.clockUp.start / enter / canEnter / countHit / activeMember` + ฮุค `onClockDone` · ตาพิเศษ kind `"clockUp"` (ต้นแบบ ไรเดอร์ ZECT + Faiz Start Up — GAME_SYSTEM §46) | `server/clockUp.js` |
| ดาเมจจากศัตรูเลื่อนไปลงทีหลัง (หลายเทิร์น) | ฮุคของเป้า `adjustIncomingDamage` คืน 0 + จดคิว → ลงใน `onRoundStartTick` ด้วย `engine.withEffectSource(src, …dealMixed)` + ธงปล่อยผ่าน · ตายเอง `instantDeath` (เอมิยะ คริซุงุ อดีนาลีน — GAME_SYSTEM §53) | `combat.adjustIncomingDamage` |
| ชั้นพื้นซ่อนตัวชั่วคราว (ม่านควัน) | `match.board.smoke` → special `"smoke"` ใน `Ice.overlayOf` (+ `hasOverlay`) · `iceVer++` ทุกครั้งที่เปลี่ยน · วาดใน `boardProps.js` | `server/ice.js` |
| กับดักที่ทุกคนเห็น | เก็บที่ตัวเจ้าของ + `walkTrap`/`springTrap` + `boardPublic` → BoardCanvas prop ของตัวเอง (`kiri` → `drawKiriGround`) | `action.moveTo` |
| ช่วง Clock Up แบบใหม่ (เงา/จอ/ปุ่มแทรกตาเฉพาะตัว) | `engine.clockUp.start/enter` ด้วย `kind` ใหม่ · client: `faizTrail` ตาม kind (BoardStage) · `.axel-world.<kind>` (Game.jsx + faizPhone.css) · ปุ่มใน `ZectHud ClockUpButton` (คริซุงุ: 2 ปุ่ม `kiri:double/square`) | `server/clockUp.js` |
| ใช้สกิล/ไอเทมแล้วไม่หยุดเดิน (เดินต่อด้วยระยะที่เหลือ) | ฮุค `keepsWalking(engine, p, kind)` → true (`kind` "shop" = เปิดร้าน/ซื้อ) — `action.lockMove` เรียก `rebaseMove` แทนล็อก (ชินระ ฉันนี่แหละฮีโร่ — GAME_SYSTEM §55) | `action.lockMove` |
| สกิลรอบตัวเป็นกรอบสี่เหลี่ยม (นับทแยง) / ปุ่มจ่ายด้วยพลังงานที่สอง | `area { kind: "aoe", range: 1, square: true }` = 8 ช่อง · `choices[].ember` ป้าย 🔥 + `choiceOk` เช็ค `me.shinra.ember` (ชินระ) | `Board.aoeTiles` · `SkillChoices.jsx` |
| ผลที่กันการโจมตีของคนอื่นใส่เป้า (ครอบ/คุ้มกัน — ผู้ให้ผลตีได้คนเดียว) | ฮุค broadcast `shieldsFrom(engine, เป้า, ผู้โจมตี)` → `{ name, img }` (โซระ: กระดองเต่า) | `combat.attackBlocked` |
| มองเห็นคนที่ซ่อนอยู่ชั่วคราว (เห็นคนเดียว) | ฮุคของผู้มอง `trueSight(engine, viewer)` → true (โซระ: Orca Echo) | `visibility.hiddenFromOne` |
| ว่ายบนพื้นเปียก ไม่ไถล | ฮุค `swims(p)` → true (Board opts.swim · client `players[].swim` — โซระ Orca Frame) | `action.planWalk` / `moveTo` · `Ice.resolveEntry` |
| พักดาเมจที่ได้รับไว้ลงหลังฉาก (QTE ของผู้โจมตี) / สวนกลับแทนเพื่อน / กดรัวซ้อนบนคลิป | ฮุคเป้า `adjustIncomingDamage` คืน 0 + จดก้อนตาม `cmdSeq` → `deferAfterCutscene` + `wantFlow` → ลงด้วย `withEffectSource(ผู้ลงมือ)` ใต้ธงปล่อยผ่าน · `shieldsFrom` ยิงครั้งเดียวต่อ `cmdSeq` · state `armQte` + socket `armMash` + `hud/ArmstrongMash.jsx` (อาร์มสตรอง — GAME_SYSTEM §63) | `characters/armstrong.js` |
| ตัวเลือกปุ่มหลายตัวเลือกที่คนอื่นห้ามเห็น (การ์ดบนมือ) | ฮุค `privateChoices(p)` → true = ไม่ส่ง `choices` ให้คนอื่น · state เฉพาะตัวรับ `mine` (`yugiState(engine, p, mine)` — ยูกิ มุโต้ GAME_SYSTEM §66) | `view.buildStateFor` |
| เล็ง/ตีข้ามม่านแดง | ใช้ `Visibility.hiddenFromUnit(ตัวที่ลงมือ, เป้า)` ไม่ใช่ `hiddenFrom` (ฝ่ายคู่เห็นแผนที่รวมกัน แต่เล็งได้ตามตาตัวเอง) | `server/visibility.js` |

**จุดที่ server เรียกตัวละครตรงๆ** — ถ้าตัวใหม่ต้องการ ให้แปะบรรทัดเรียกของตัวเองข้างๆ ตัวที่มีอยู่ (grep ชื่อในคอลัมน์ขวา):

| ต้องการ | จุดเสียบ (ตัวอย่างที่มีอยู่) |
|---|---|
| ล้างฟิลด์ / ผลต้นเทิร์น / ผลจบเทิร์น | ไม่ต้องเสียบแล้ว — ใช้ฮุค broadcast ด้านบน (`resetCombat` / `onRoundStartTick` / `onEndTurn`) |
| สถานะหมดอายุแล้วมีผลตามมา | ในลูปลดเทิร์นของ `endTurn()` — `server/phases/endTurn.js` (`muimi.onUltExpire`) |
| ผลเมื่อตีปกติลง (รวมตีสวน) | `strike()` — `server/phases/attack.js` (`muimi.onAttackLanded`) |
| ป้ายผลในฉากตี | `strike()` — `server/phases/attack.js` (`oberon_summer.atkFx`) |
| พลังโจมตีจากบัฟที่แจกคนอื่น | `computeAttackBase()` (`oberon_summer.atkBonus`) — ไม่ผูก id ผู้ตี ใครติดสถานะก็ได้ |
| ผลตอนจบตาเดินของคนหนึ่ง | `finishActor()` — `server/phases/action.js` (ตอนนี้มีแค่จุดฟื้นฟู — ยังไม่มีฮุคตัวละคร) · ต้นตาเดินใช้ฮุค `onActorStart` (ไม่ต้องเสียบ) |
| ผลตามลำดับเดิน (คนแรก/คนท้าย) | `beginOrder()` — `server/phases/action.js` (เหรียญคนแรก `GOLD_FIRST_BONUS`) |
| ข้อมูลส่งให้ client | `buildStateFor()` — `server/view.js` (ฟิลด์ `muimiEmergencyUses` ฯลฯ) |
| เพลงสนามระหว่างสถานะ | `activeSkillMusic()` — `server/view.js` (`muimi.towerActive`) |
| ข้ามตาผู้เล่นอื่น | ใช้สถานะ Universal `stun` / `sleep` — `nextActor()` ข้ามตาให้เอง (ไม่ต้องเสียบ) |
| ห้ามเดินแต่ทำอย่างอื่นได้ | ด่านใน `moveTo()` — `server/phases/action.js` |
| แก้เวลาเฟสจั่วไพ่ / ตาเดิน | `cardPhaseSeconds()` — `server/timers.js` · `ACTION_TIME` (`server/constants.js`) |

## จังหวะเวลาบนกระดาน — helper ที่มีอยู่

- `engine.hasActed(id)` — คนนี้เดินไปแล้วในเทิร์นนี้ไหม (คนที่กำลังเดินอยู่ = `false`) · ใช้ตัดสิน "ได้ผลเทิร์นนี้หรือเทิร์นหน้า"
  ต้นแบบ: ท่าไม้ตายโอเบรอน (GRID_PLAN §7.4) ตั้ง `t.obsDreamUseRound` = `round` หรือ `round + 1` ตาม `hasActed` แล้วล้างบัฟ + ติดสตั้นใน `onEndTurn`
- `engine.turnOrder` / `engine.actorId` / `engine.action` — ลำดับเดินของเทิร์น คนที่กำลังเดิน และสถานะตา (`{ from, moved, locked, path }`)
- `finishActor()` — จบตา: ผลของช่องที่ยืน (จุดฟื้นฟู +1 · ช่องพิเศษภูมิภาคอื่นในอนาคต) แล้ว `nextActor()` · ผล "จบตาเดินของตัวเอง" เสียบที่นี่
- **สกิลติดตัว "ชนะ/แพ้การจั่ว" ไม่มีแล้ว** → ความหมายใหม่คือ **เดินลำดับแรก / เดินท้ายสุด** (GRID_PLAN §10)
  ตอนนี้ server ยิง `combat.firePassive(p, ...)` แค่ `"roundStart"` (ใน `dealRound`) — `win`/`lose` ไม่มีใครยิง
  ตัวละครที่ต้องใช้ให้เสียบใน `beginOrder()` อ่าน `match.turnOrder[0]` / ตัวท้ายแถว

## การโจมตีปกติ ตีสวน และดาเมจจากสกิล

- ตีปกติ: `action.attackTarget()` (เป้าต้องอยู่ใน `rangeOf(p)` จากช่องที่ยืน) → `attack.boardAttack()` → `strike()` →
  `counterAndPush()`: เป้ารอด + ผู้ตีอยู่ในระยะของเป้า (`Board.canCounter`) = **ตีสวน 1 ครั้ง** (`strike(..., { counter: true })`) แล้วผู้ตี **ถอย 1 ช่อง** (ชนของ/ขอบ/คน = ไม่ขยับ เสียเพิ่ม 1)
  → ฉาก `ATTACKING` → `finishActor` (จบตา)
- **ตีสวนนับเป็นการโจมตีปกติ** → ฮุคใน `strike()` (`onAttackLanded`, `damageBonus`, หลบ/คริ) ติดตอนสวนด้วย · ผู้โดนตี/สวนถูกตั้ง `wasAttacked = true` ทั้งคู่
  ถ้าสเปกบอก "เมื่อโจมตี" ต้องถามว่านับตอนตีสวนไหม
- **สกิลที่ฟันด้วยพลังโจมตีให้ใช้ `engine.skillStrike(p, t, "ชื่อท่า")`** (`attack.skillStrike`) — ไม่มีตีสวน/ถอย ไม่จบตา
  คิดหลบหลีก (แม่นยำเจาะได้) · คุ้มครอง · ขัดแย้ง · เปราะบาง · เกราะ/โล่รับก่อน · ไม่ใช้เสริมพลัง ไม่ติดผลตีปกติ · ตายแล้วล้าง `pos` ให้
- ใส่ลุกไหม้/เลือดไหล ผ่าน `engine.applyBurn` / `engine.applyBleed` เท่านั้น (เคารพต้านสถานะ + เพดาน)
- `engine.doAttack()` = ตีแบบไม่มีกระดาน (ไม่มีสวน/ถอย/ฉาก) ไว้ให้เทสต์ท่อดาเมจ — ห้ามใช้ในสกิลแทนการตีบนกระดาน

## ฝั่ง client

- ปุ่มสกิลอ่าน `area` จาก `state.players[].character.<tier>.area` (range `"mov"` เป็นตัวเลขแล้ว) — **สกิลที่มี `area` ถูกต้องได้ป้ายระยะและโหมดเลือกเป้าบนกระดานอัตโนมัติ**
  (`client/src/board/BoardStage.jsx` prop `pick`): `target` → กดคนในระยะ (คนนอกระยะจาง) · `aoe` → กดยืนยัน · `line` → ชี้/กดเลือกทิศ — ไม่ต้องเขียน UI เลือกเป้าเอง
- `ลำดับเดิน`, ฉากตี/สวน/ถอย, หน้าต่างคาดการณ์ผล อยู่ใน `BoardStage.jsx` — ตัวละครไม่ต้องแตะ
- ป้ายสถานะเฉพาะตัวใส่ `STATUS_INFO` ใน `client/src/screens/game/statusData.js` · เฉพาะจอคอม/แท็บเล็ต (CLAUDE.md)

## เขียนคำอธิบายสกิล (`desc` ใน characters.js และ `STATUS_INFO` ใน screens/game/statusData.js)

ผู้เล่นอ่านบนการ์ดเล็กๆ — สั้นแต่ครบ:
- **ตัวเลข เงื่อนไข ระยะเวลา จำนวนเป้า จำนวนครั้ง ต้องครบ** (ตรวจกับโค้ดจริง ไม่ใช่สเปกเก่า)
- **ระยะต้องตรงกับ `area`**: "1 คนในระยะ 3" · "ทุกคนในระยะรอบตัว 2" · "1 คนในระยะเดิน (รวมตัวเอง)" · "เลือกทิศ: ... แนว 4×3"
- **ห้ามขึ้นต้นด้วย `ก่อนเปิดไพ่:` / `หลังเปิดไพ่:` / `ช่วงจั่วไพ่:`** และห้ามพูดถึงไพ่แตก — `tests/skill-area.test.js` ตรวจ `/ก่อนเปิดไพ่|ไพ่แตก/` อยู่
- แยกผลด้วย ` · ` · ข้อจำกัดใส่ในวงเล็บ: `(คูลดาวน์ 3 เทิร์น)` `(ต้านได้)` `(ไม่นับเป็นการใช้สกิล)` · "ซึ่งมีผลเทิร์นถัดไป" → `(เทิร์นหน้า)`
- แยกคำ "เทิร์น" (รอบทั้งวง) กับ "ตาเดิน" (ตาของคนหนึ่ง) ให้ถูก — เช่น "จนจบตาเดินถัดไปของเป้า"
- **ห้ามใส่เลขแพตช์/เวอร์ชัน** และเหตุผลเบื้องหลังการออกแบบ — เก็บไว้ในคอมเมนต์โค้ดแทน
- เป้าหมาย: สกิลทั่วไปไม่เกิน ~250 ตัวอักษร · สกิลติดตัวที่ซับซ้อนไม่เกิน ~500

## กับดักที่เคยพลาดมาแล้ว — อ่านก่อนเขียน
- **โหมด Road Trip (GAME_SYSTEM §56)**: นอกการต่อสู้ไม่มีเทิร์น — อย่าใช้ `setTimeout` หรือเวลาจริงนับคูลดาวน์/ระยะเวลาสถานะ (ให้ผูกกับ `match.roundNumber`/ฮุคจบเทิร์นเท่านั้น จะได้หยุดนิ่งระหว่างทางเอง) · คำสั่งใหม่ของตัวละครที่ส่งผ่าน socket ต้องห่อ `combatOnly(...)` (ช่วงเดินทางใช้ไม่ได้) · ของที่ค้างข้ามตา (ฉาก/ดวล/มินิเกม) ต้องล้างได้เมื่อการต่อสู้จบกลางคัน (`RT.cancelCombatFlow` — เพิ่มฟิลด์ใหม่ลงในนั้นด้วย)

**1. ล็อกมีสองตัว อย่าสับสน** — `p.locked` = กด "พอ" แล้วในช่วงจั่วไพ่ ถ้าตั้งให้คนอื่น `checkAllLocked()` จะนับว่าครบแล้วเปิดไพ่ทันที ·
`match.action.locked` = ตาเดินนี้ย้อน/เดินไม่ได้แล้ว (ตั้งผ่าน `action.lockMove`) · จะแช่ผู้เล่นอื่นให้ใช้สถานะ `stun`/`sleep` ไม่ใช่ธงพวกนี้

**2. `resolveArea` ไม่คัดเพื่อน/ศัตรูให้** — ลืมเช็ค `engine.sameTeam` = โหมดทีมฟันเพื่อน · ลืมเช็ค `isAlly` = บัฟศัตรูในวง
และ `target` ที่ `self: true` อาจได้ตัวเองมา — hook ต้องรองรับ

**3. ดาเมจจากสกิลที่ไม่ผ่าน `skillStrike` ต้องจัดการคนตายเอง** — `engine.dealMixed`/`dealDirect` ไม่ตัดสินตาย ไม่ล้าง `pos` และไม่บวก `fragile`
ถ้าใช้ตรงๆ ต้องเช็ค `t.alive && t.hp <= 0` → `engine.instantDeath(t)` แล้ว `t.pos = null` เอง (ไม่งั้นศพยืนขวางทางจนจบเทิร์น)
และถ้าสเปกบอกว่าต้องคิด "เปราะบาง" ให้บวก `engine.statusAmtOf(target, "fragile")` เอง

**4. หยุดเวลาห้าม `clearPhaseTimer()` ทิ้งเฉยๆ** — ถ้าเจ้าของท่าหลุดเน็ต ห้องค้างถาวรโดยไม่มีอะไรมาปลด
ให้ตั้งตัวจับเวลายาวๆ เป็นตาข่ายกันเหนียวแล้วให้ฝั่ง client ไม่โชว์เป็นนาฬิกา

**5. ห้ามใส่เลขเทิร์นยาวๆ แทนความถาวร** — `applyDebuff(p, "fragile", 1, 99)` จะทำให้ป้ายสถานะ
ขึ้นเลข `99` ให้ผู้เล่นเห็น ถ้าอยากให้คงอยู่เรื่อยๆ ให้ **ต่ออายุสั้นๆ ทุกต้นเทิร์น** แทน
ส่วนสถานะที่เป็น "สแตค" จริงๆ ต้องใส่ทั้งใน `NO_TICK_STATUS` (`characters/_universal_status.js`)
และ `PERMANENT_STATUS_KEYS` (`client/src/data/permanentStatus.js`) — มีเทสต์คุมให้สองฝั่งตรงกัน

**6. สถานะลดทีละเทิร์น ไม่ใช่ทีละตาเดิน** — บัฟ "ใช้ได้ในตาเดินถัดไปของเป้า" ต้องคิดด้วย `hasActed` ว่าเป้าเดินไปแล้วหรือยัง
(ให้หลังเป้าเดินแล้ว = ต้องอยู่ถึงเทิร์นหน้า) — ดู GRID_PLAN §7.4 และ `applyInstantSkill` tier `ultimate` ของ `oberon_summer.js`

**7. สกิลที่เป็น "สวิตช์" ไม่ควรกินโควตาสกิลของเทิร์น** — ใช้ฮุค `skipsTurnQuota` (กดแล้วยังกดท่าอื่นได้)
และ `ignoresTurnQuota` (กดได้แม้ใช้โควตาไปแล้ว) แทนการแก้ `useSkill()` · แต่ยังล็อกการเดินเหมือนสกิลอื่น (กฎพื้นฐาน)

**8. ตัวละครที่มี `adjustIncomingDamage` จะหลบดาเมจแบบสุ่ม**
เลือกเป็นเป้าหมายในเทสต์เมื่อไรเทสต์จะแกว่งทันที — ใช้ `characterId: "dummy"` (ตัวละครสมมติ ไม่มีฮุค) เป็นเป้าแทน

**9. `characters.js` เป็นสตริง JS** — เครื่องหมาย `"` ในคำอธิบายสกิลต้อง escape เป็น `\"`
ไม่งั้นไฟล์พัง (หรือใช้ `“ ”` แบบที่ไฟล์ใช้อยู่)

**10. อนิเมชัน CSS ต้องขยับด้วย `transform`/`opacity` เท่านั้น** — `background-position` บนเลเยอร์
เต็มจอบังคับ repaint ทุกเฟรมบน CPU แล้วเกมกระตุก (ยิ่งถ้าซ้อนบนวีดีโอ) ใส่ `will-change: transform`
และเคารพ `prefers-reduced-motion` + ธง `lowQ`

**11. ห้ามพิมพ์ชื่อ selector แบบมีจุดนำ (เช่น `.cy-bird`) ลงในคอมเมนต์ของ `arena.css`** —
`tests/sceneQueue.test.js` อ่าน CSS ด้วย regex แล้วนับข้อความก่อนปีกกาเป็น selector จะจับผิดทันที

**12. `buildStateFor(viewerId)` เป็น per-viewer** — ถ้าต้องซ่อนข้อมูลจากคนอื่น ทำได้ที่นี่
แต่ `lastLog` กับ `io.emit("skillFlash")` เป็นก้อนเดียวส่งทุกคน ซ่อนรายคนไม่ได้

**13a. การมองเห็น (`server/visibility.js`)** — ทางกดใหม่ที่เล็งคนอื่น (socket/ไอเทม) ต้องเช็ค `Visibility.hiddenFrom(p, target)` และเรียก `Visibility.onHostileAct(p)` ตอนโจมตี
ไม่งั้นตีคนในพุ่ม/คนล่องหนได้ หรือคนในพุ่มตีแล้วไม่โผล่ · แก้ `server/board.js` แล้วต้องรัน `node scripts/gen-board-rules.js` (เทสต์ `board-rules-sync`)

**13b. ของที่ขยับตัวคนนอกการเดินปกติ (ผลัก/ไถล) ต้องส่งเหตุการณ์ให้ client** — `engine.ice.pushUnit`/`resolveEntry` ใส่ `knock`/`slide` ให้เอง ·
ถ้าเขียนการขยับเองแล้วส่ง `iceFx` ชุดที่มีคนนั้นอยู่ แต่ไม่มีเหตุการณ์ขยับ client จะค้างตัวไว้ที่เดิมจนจบชุดแล้วกระโดด

**14. `Object.assign(module.exports, {...})` บนสุดของไฟล์ใช้ได้กับ function declaration เท่านั้น** — `const` ที่ใส่ไว้ตรงนั้นพังทั้งเซิร์ฟเวอร์
(`Cannot access ... before initialization`) ให้ export ค่าคงที่หลังบรรทัดที่ประกาศ (ดู `server/ice.js`)

**15a. `resetCombat` ถูกเรียกกับผู้เล่นทุกคน** — สร้างสถานะเฉพาะตัวเฉพาะเมื่อ `p.characterId` เป็นตัวเอง · อ็อบเจกต์ที่มี `{ mounted: true, horseHp }` บนตัวคนอื่น = Eos นับว่าขี่ม้า ขี่โชโกโบะ/รถไม่ได้ (บั๊กที่เกือบหลุด 2026-11-27)

**15. ยูนิตที่ถูกเรียกเป็นระเบียนใน `match.players`** — ลูปที่ไล่ผู้เล่นทุกคนเพื่อ "นับคน/ส่ง socket/แจกของ" ต้องข้าม `p.summon` (ดู GAME_SYSTEM §26) · ร่างแยกที่ใช้ `characterId` ของตัวละครเองจะโดนฮุคของตัวละครทุกตัว — เช็ค `!p.summon` ก่อนอ่านสถานะเฉพาะตัว

**16. action ที่ขึ้นวีดีโอ ห้ามมีเสียงเอฟเฟกต์/พากย์ตัดหน้าก่อนเล่นหรือซ้อนกับวีดีโอ** (กฎผู้ใช้ 2026-11-03) — ตั้งแต่ 2026-12-03 มีตัวกันกลางแล้ว (GAME_SYSTEM §71: client ไม่เล่นเสียงระหว่างคลิป · เสียง/เอฟเฟกต์ระหว่างคิดผลตีปกติไปเล่นตอนปะทะ) แต่ยังต้องระวังเอง: `skillSound` คืน null เมื่อคิวคลิป (ธง `clipNow`) ·
เสียงพากย์ตอนตีเล่นเองใน `preAttackClip` เฉพาะตอนไม่มีคลิป (อย่าใส่ `voiceLines.strike` ถ้าตีแล้วอาจมีคลิป) · `engine.sfx` ในผลที่ลงก่อนคลิปต้องเงียบ (ต้นแบบ `characters/giorno_giovanna.js`)

**13. ไม่ต้องทำหน้าจอมือถือ** (CLAUDE.md) — โมดัล/ฉากใหม่เสียบเฉพาะจอคอม/แท็บเล็ต

## เขียนเทสต์ยังไง

**ด่านกลางอัตโนมัติ:** `tests/character-rules.test.js` วนเช็กทุกตัวใน `CHARACTERS` เอง — ข้อมูลครบ (`gender` f/m/n · `mov` · `range` · `area.kind` ที่ engine รู้จัก) · มีฮุค `severables` · ปุ่มหลายตัวเลือกทุกตัวมี `desc` · ทุกสกิลไม่ทะลุหลบหลีก 100% · ไฟล์สื่อที่อ้างมีจริง ตัวใหม่ต้องผ่านโดยไม่เพิ่มข้อยกเว้นเอง · เพิ่มบรรทัดสรุปตัวละครใน [CHARACTERS.md](../../../CHARACTERS.md) ด้วย

ลอกโครงจาก `tests/skill-area.test.js` (ระยะ/ตาเดิน — ต้นแบบที่ดีที่สุด) หรือ `tests/characters/muimi.test.js` / `oberon_summer.test.js`:

- `const { engine, resolveRound } = require('../../server.js')` แล้วยัด `engine.players` เอง → `engine.startMatch()` → `engine.clearPhaseTimer()`
- **ตั้งตำแหน่ง**: `p.pos = { x, y }` ตรงๆ (ใช้พิกัดที่เทสต์เดิมใช้ หรือเช็ค `engine.boardMap().terrain` ว่าไม่ใช่สิ่งกีดขวาง) · หรือ `engine.placeOnBoard(1)` ให้สุ่มจุดเกิด
- **เข้าตาเดิน**: `engine.setActor(id)` = ให้คนนั้นอยู่ในตาของตัวเองทันที (ข้ามจั่ว/ลำดับ ไม่ตั้งตัวจับเวลา) — ไม่ตั้ง = `useSkill` เงียบ ไม่มีอะไรเกิด
- ใช้สกิล: `engine.useSkill(id, tier, [targetId])` · สกิล `line`: `engine.useSkill(id, tier, [], { dir: 'up' })`
- เดิน/ตี: `engine.moveTo(id, x, y)` · `engine.attackTarget(id, targetId)` (เข้าฉาก `ATTACKING` → `engine.clearPhaseTimer()` แล้วเรียก `engine.finishActor()` เองถ้าจะไปต่อ)
- เทสต์จังหวะหลายตา: ตั้ง `p.cards` ให้ลำดับแน่นอน → `resolveRound()` → `engine.clearPhaseTimer()` → `engine.finishActor()` ไล่ทีละตา (เช็ค `engine.actorId`) → `engine.endTurn()`
- ตัวประกอบใช้ `characterId: 'dummy'` — ไม่มีใน `CHAR_BY_ID` จึงได้ `mov` 4 ประชิด `[1, 1]` ไม่มีฮุค
- stub `engine.triggerCutscene` / `queueCutscene` / `skillFlash` (และ `notifyTransform` ถ้าใช้) ใน `test.before`
- คืนค่าเดิมใน `test.after` และ `engine.clearPhaseTimer()` ใน `test.afterEach` (ไม่งั้น process ค้าง)
- ล็อก `Math.random` เมื่อทดสอบอะไรที่มีการโรล แล้วคืนค่าใน `afterEach`
- `engine.setRoundNumber` / `setCycleShift` / `setGameState` / `setGameMode` คุมสถานะเกม
- เทสต์ที่ขยับช่วงกลางวัน/กลางคืน (`setCycleShift`) ต้อง `engine.setCycleShift(0)` คืนทุกเทสต์ ไม่งั้นเทสต์ถัดไปอ่าน
  กลางวัน/กลางคืนผิดแบบสุ่ม
- **เทสต์ระยะทุกสกิลที่มี `range`**: ในระยะพอดีกดได้ · เกิน 1 ช่องกดไม่ได้และ **ไม่เสียแต้ม** · นอกตาตัวเองกดไม่ได้ · ใช้แล้ว `engine.action.locked` เป็น `true`
- **รัน `npm test` 2-3 รอบเสมอ** — เทสต์ที่แกว่งจะโผล่รอบที่สองหรือสาม

## คำถามที่ต้องถามเกือบทุกครั้ง

- **ระยะบนกระดาน**: สกิลนี้ `self` / `target` / `aoe` / `line` ? ระยะกี่ช่อง (หรือเท่าระยะเดิน)? เลือก/รวมตัวเองได้ไหม?
  โดนเฉพาะศัตรู เฉพาะพวก หรือทุกคนในพื้นที่? (บัฟ/ฟื้นฟูต้องมีระยะเสมอ)
- `mov` / `range` ของตัวละครเป็นค่าตั้งต้น (4 · `[1, 1]`) หรือไม่?
- สเปกที่เขียนจังหวะแบบเก่า ("ก่อนเปิดไพ่", "ชนะ/แพ้การจั่ว", "ทำให้ไพ่แตก", "ผู้ชนะได้ตี") — จะแปลเป็นอะไรบนกระดาน?
- ผลเกิด "ตาเดินนี้" หรือ "เทิร์นหน้า"? ถ้าให้คนอื่น — เขาเดินไปแล้วหรือยังมีผลต่างกันไหม?
- ตัวเลขเป็น "เพดาน" หรือ "ผลบวก"? (เช่น "ดาเมจสูงสุด 3" มักเป็นผลบวกของโบนัสหลายตัว)
- ดาเมจ **ทะลุเกราะ** หรือ **ลดเกราะก่อน**? หลบได้ไหม? **ฆ่าได้ไหม** หรือค้างที่เลือด 1? นับเป็นการโจมตีปกติ (โดนสวน/ถอย/จบตา) ไหม?
- "ต้านสถานะผิดปกติ" กันสถานะนี้ได้ไหม?
- สถานะอยู่กี่เทิร์น และ **ถูกล้างสถานะแล้วหายทั้งก้อนหรือลดทีละ 1**?
- ท่า toggle — กดยกเลิกเสียแต้มอีกไหม ติดคูลดาวน์ไหม?
- คูลดาวน์: กดเทิร์น N คูลดาวน์ 5 หมายถึงกดได้อีกทีเทิร์นไหน? (เก็บเป็น "เลขรอบ" ไม่ใช่ตัวนับ
  จะได้เดินต่อเองแม้ตัวละครทำอะไรไม่ได้ — ดู `obsUltReady` ใน `oberon_summer.js` / `ultCooldownLeft` ใน `muimi.js`)
- ไฟล์สื่อมีครบไหม ชื่ออะไรบ้าง
