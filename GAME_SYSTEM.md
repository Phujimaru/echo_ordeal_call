# GAME_SYSTEM.md — คู่มือระบบเกม ECHO (เอกสารอ้างอิงภายในสำหรับ AI/ผู้พัฒนา)

> เอกสารนี้อธิบาย **การทำงานจริงของ engine** ไม่ใช่วิธีติดตั้ง/รัน (ดู [README.md](README.md))
> อ้างอิงด้วยชื่อไฟล์/ชื่อฟังก์ชัน ไม่ใช้เลขบรรทัด — ค้นด้วยชื่อฟังก์ชันได้เสมอ · ตรวจกับโค้ดล่าสุดหลังย้ายจากโปรเจกต์เดิม
> (ตัวละครที่มี: รายการใน `characters/index.js` (`CHAR_HOOKS.MODULES`) — มุยมิ · โอเบรอน (ฤดูร้อน) · นักบินปริศนา · Echo · โซระ · ไรโด ฮิคารุ · Ice Spike · เคท & เอมิลิโกะ · โหมด: ffa / duo / trio)
>
> **ระบบกระดานเดินได้ (แบบ Fire Emblem)** — กติกาที่ผู้ใช้ตัดสินอยู่ที่ [GRID_PLAN.md](GRID_PLAN.md) · ลงครบแล้ว:
> กระดาน + ช่องพิเศษ `server/board.js` · วงจรเทิร์น ORDER/ACTION `server/phases/action.js` (§2–§3) · ระยะสกิล (`area`) ·
> ร้านค้าบนแผนที่ + กระเป๋า 5 ช่อง (§9) · หน้าจอกระดานฝั่ง client (§17) · **Overload Force ถอดออกแล้ว — ห้ามมี**

---

## 1. ภาพรวมสถาปัตยกรรม

```
server.js                        จุดเริ่ม: ตาข่าย error (เฉพาะตอนรันเป็น main) + require server/socket + export ให้เทสต์ + listen
server/                          เอนจินกลางทั้งหมด แยกตามระบบ (ตารางด้านล่าง)
characters.js                    DATA ล้วน — roster/ชื่อสกิล/desc/cost/img + POSITION_COLORS + publicRoster()
characters/index.js              มัดรวม CHAR_HOOKS = { [characterId]: module } — ตัวละครใหม่ต้อง require+push ที่นี่
characters/<id>.js               LOGIC ของตัวละครนั้น (หนึ่งไฟล์ต่อตัว — รายชื่อใน characters/index.js) — export { id, ...methods(engine, ...) }
characters/_universal_status.js  บัฟ/ดีบัฟกลาง (ส่วนใหญ่ pure function — tick* ที่ต้องลงดาเมจรับ engine เป็นพารามิเตอร์)
characters/_transforms.js        ตาราง metadata คัตซีน (TRANSFORMS) — data ล้วน
characters/_journey.js           การเดินทาง 7 ภูมิภาค — ระบบกลาง ไม่ใช่ตัวละคร (require ตรง)
client/src/                      React (Vite): App.jsx คุมฉาก, screens/Game.jsx = HUD + modal (จอคอมวาดกระดานผ่าน board/BoardStage.jsx — §17)
tests/                           node --test (ไม่มี dep เพิ่ม) — มี integration test ที่ spawn server จริง
```

**หลักการแบ่งความรับผิดชอบ**
- `characters.js` = ตัวเลข/ข้อความที่ผู้เล่นเห็น (ไม่มี logic)
- `characters/<id>.js` = ผลของสกิลจริง — เรียก state ผ่าน `engine.*` เท่านั้น ห้าม require server.js หรือ server/* (จะ circular)
- `server/` = ผู้ถือ state จริง + เรียก hook ตามจังหวะ (dispatcher)
- ผลที่ "ตัวละครไหนก็ควรใช้ร่วมกันได้" → ใช้สถานะ universal ไม่สร้าง key เฉพาะตัวใหม่

**engine object** (`server/engine.js`) คือ context ที่ส่งให้ hook ทุกตัว — `gameState`/`roundNumber`/`centralDeck` ฯลฯ อยู่ใน `match`
จึง expose ผ่าน getter/setter (`engine.gameState`, `engine.setGameState(v)`) ไม่ใช่ค่า primitive ตรงๆ

### 1.1 ไฟล์ใน server/ — ฟังก์ชันไหนอยู่ไหน

| ไฟล์ | เนื้อหา (ฟังก์ชันหลัก) |
|---|---|
| `app.js` | Express + HTTP + Socket.IO (`app`, `server`, `io`), redirect ไฟล์สื่อไป R2 |
| `mediaDirs.js` | รายชื่อโฟลเดอร์สื่อบน R2 (ใช้ร่วมกับ `app.js` และ `desktop/` ที่แคชไฟล์ในเครื่อง) |
| `constants.js` | ค่าคงที่ทั้งหมด (`CARD_TIME`, `MAX_HP`, ราคาร้านค้า `SHOP_*`, `CYCLE_TURNS`, `JOURNEY_*_SECONDS`, `TRANSFORMS` ฯลฯ) |
| `match.js` | **สถานะของแมตช์** (เดิมเป็น `let` ระดับไฟล์): `players`, `gameState`, `gameMode`, `roundNumber`, `timeLeft`, `centralDeck`, `lastLog`, `cutsceneQueue`, `shopItems`, `shopPos`, `journeyScene` … |
| `engine.js` | `engine` object |
| `lobby.js` | สี/ตำแหน่ง/จองที่นั่ง, โหวตโหมด (`modeOptionsFor`, `voteGameMode`), จัดทีม, `checkLobbyReady`, `startSoloTest`, `startMatch`, `backToLobby`, `relayLobbyEmote`, `remainingTeamWinInfo` |
| `timers.js` | `startPhaseTimer`/`clearPhaseTimer`, `cardPhaseSeconds` (= `CARD_TIME` เสมอ) |
| `deck.js` | กองกลาง 43 ใบ, `drawFromCentralDeck`, `drawCardFor`, `drawInitialCard`, `calculateScore`, `scoreCap`, `scoreOf`, `bustedOf`, ทริกเกอร์สีการ์ด/การ์ดพิเศษ (`onCardDrawn`, `applyLockColorTriggers`) |
| `combat.js` | `maxHpOf`/`maxArmorOf`/`maxSkillOf`, `healHp`/`healArmor`/`healOverflow`, `loseHp`/`loseArmor`, `damageSoft`, `dealDirect`/`dealMixed`/`dealArmorOnly`, `adjustIncomingDamage` (ภายใน), `instantDeath`, บัฟ/ดีบัฟ wrapper, `sameTeam`/`friendlyEffectBlocked`/`withEffectSource`, `addSkill`, `voidUltimateOnBust`, `resetCombat` |
| `skills.js` | `useSkill` — ด่านเช็ค/คิดราคา/หักแต้ม แล้วเรียก hook ของตัวละคร |
| `shop.js` | เหรียญ (`addGold`), ร้านค้ามายาบนแผนที่ (`maybeMoveShop`/`relocateShop`, `openShop`, `refreshShopForJourney`, `buyShopItem`), กระเป๋า (`bagFull`, `dropItem`, `grantInventoryItem`), ไอเทม (`useInventoryItem`) |
| `visibility.js` | **ใครมองเห็นใคร** (พุ่มหญ้า GRID_PLAN §3.3 + ล่องหนของตัวละคร §7.5): `hiddenFrom(viewer, target)`, `concealed`, `exposeBush`, `onHostileAct` (ตี/ยิง/ไอเทมใส่คนอื่น), `onAreaHit` (สกิล `area.hostile`), `onBump` (เดินชน), `filterLog` (+ `markTurn` ต้นตาเดิน: บรรทัดที่ฝ่ายผู้ตีก่อเองก่อนเป้าปรากฏตัว ฝ่ายนั้นยังเห็น), `hiddenFromUnit` (เล็งจากตาตัวที่ลงมือ — ม่านแดง) · ผู้ใช้: `view` (pos null/เส้นทาง/บันทึก/คาดการณ์ · มองไม่เห็น = `unseenPub` ซ่อนเลือด/เกราะ/แต้ม/สถานะ/ฟิลด์เฉพาะตัวด้วย), `action.moveTo` (หยุดก่อนชน), `action.attackTarget`/`resolveArea`, `whistle` (นกหวีด), `skills` |
| `view.js` | `displayImg`, `buildStateFor`, `broadcastState`, `broadcastPositions`, `takenUniqueChars` (`activeSkillMusic` ภายใน) |
| `cutscene.js` | `triggerCutscene`, `queueCutscene`, `notifyTransform`, `pausePlayingForCutscene`, `runCutsceneQueue` |
| `qte.js` | QTE กลาง (`startQte`, `qteKey`, `qteTimeout`, `finishQte`, `qtePending`, `sweepQte`) |
| `dayNight.js` | `isNightRound`, `morningBonusActive` |
| `ice.js` | **น้ำแข็ง/หนามน้ำแข็ง/ไถล/ผลัก/เชื่องช้า** (§19 · Ice Spike + น้ำแข็งภูมิภาค VI): ชั้นที่สร้างระหว่างเกม (`layIce`/`undoLay`, `placeSpike`/`raiseSpike`/`lowerSpike`/`damageSpike`, `overlayOf`, `publicInfo`), `resolveEntry` (ไถล+ชน), `pushUnit`, `applySlow`, ตีหนาม (`attackSpike`, `hitSpikesInArea`), ระเบิดสะสมดาเมจ (`noteHurt`/`flushBursts`), หนามทั้งสนาม +1 Lv (`raiseAllSpikes`), `onEndTurn` |
| `dimension.js` | **ชั้นมิติ** (§26): `layerOf`, `same`, `ghost`, `enter`, `leave` (กลับกระดานหลัก → ช่องว่างใกล้สุด), `resetAll`, `refLayer`, `blocks` (ต้นตอคนละชั้น), `membersOf` |
| `summon.js` | **ยูนิตที่ถูกเรียก** (§26): `spawn`, `remove`, `removeAll`, `sweep`, `ofOwner`, `controlledOf`, `onDeath`, `CONTROL_SECONDS` |
| `moonCell.js` | **โหมด Moon Cell — Raid Boss** (§34): `start`, `preRound` (ฟื้นคืนชีพ/คำสาป), `bossOrder`, `startAi`/`planTurn` (AI), `onUnitDeath`, `outcome` (ชนะ/แพ้), `publicInfo` |
| `characterRules.js` | กติกากลางที่ระบบเรียกตรง: `hasKillCapability` (เนตรมณะ), `ultNameOfStatus` |
| `socket.js` | `io.on('connection')` + handler ทุก event (`safeOn`/`onPlayerEvent`), session/reconnect, `newPlayerRecord` |
| `phases/draw.js` | `dealRound`, `hit`, `lock`, `checkAllLocked` |
| `board.js` | **กระดาน (ฟังก์ชันล้วน)**: แผนที่ภูมิภาค I–VII (`MAPS`, `mapOf`) + ช่องพิเศษ (`TERRAIN_INFO`, `specialAt`, `moveCost`, `terrainEvade`, `terrainAtk`, `tileInfo`, `endTurnTile`), เดินแบบมีค่าเดิน/ทรายดูด/น้ำแข็ง (`reachable`/`pathTo`), ระยะ (`tilesInRange`/`aoeTiles`/`lineTiles`), `attackTargets`, `canCounter`, `pushback`, `threatZone`, `assignSpawns`, `pickShopSpot`, `nearShop` · **client ใช้สำเนาที่สร้างอัตโนมัติ** `client/src/board/boardRules.js` (`node scripts/gen-board-rules.js` — เทสต์ `board-rules-sync` ฟ้องถ้าไม่ตรง) |
| `phases/summary.js` | `resolveRound` (เปิดไพ่), `afterResolve` (คัตซีนหลังเปิดไพ่ → `action.beginOrder`) |
| `phases/action.js` | **ลำดับเดิน + ตาเดิน**: `placeOnBoard`, `turnOrderOf`, `beginOrder`, `nextActor`, `canAct`, `lockMove`, `lockStrike`, `moveTo`, `undoMove`, `attackTarget`, `waitAction`, `finishActor`, `movOf`/`baseMovOf`/`rangeOf` |
| `phases/attack.js` | `attackableTargets`, `computeAttackBase`, `estimateAttackOn`, `strike` (ตี 1 ครั้ง), `boardAttack` (ตี → สวน → ถอย), `doAttack` (ตี 1 ครั้งไม่มีกระดาน), `attackSoundOf` |
| `phases/endTurn.js` | `endTurn` + `gameOver()` (ตัดสินจบเกม) + `maybeJourneyAdvance()` (ฉากเปลี่ยนภูมิภาค — ใช้ภายในไฟล์) + `journeyRebirth()` (ท่าไม้ตาย Echo ก่อกำเนิดใหม่ — `engine.journeyRebirth`) |

**กติกาเวลาแก้โค้ดใน server/**
- สถานะแมตช์อ่าน/เขียนผ่าน `match.<ชื่อ>` เสมอ (`match.gameState = "ACTION"`) — ห้าม destructure ออกมาเก็บ ค่าจะไม่อัปเดต
  สถานะใหม่ของแมตช์ = เพิ่ม field ใน `server/match.js`
- เรียกฟังก์ชันข้ามไฟล์ผ่านชื่อโมดูล (`combat.healHp(p, 1)`, `view.broadcastState()`) — ไฟล์ใน server/ require วนกันเอง
  จึง **ห้าม** `const { healHp } = require("./combat")` (ได้ undefined ถ้าโหลดก่อน) · ยกเว้นไฟล์ที่ไม่ require ใครกลับ:
  `constants`, `match`, `app` และ `engine` ที่ destructure ได้
- ฟังก์ชันที่ไฟล์อื่นเรียกต้องอยู่ใน `Object.assign(module.exports, {...})` **บนสุดของไฟล์** (ก่อน require)
  ใช้ได้เพราะ function declaration ถูก hoist — ห้ามเปลี่ยนเป็น `const fn = () => {}` ถ้าจะ export
- ไฟล์ใหม่ใน server/ ไม่ต้องลงทะเบียนที่ไหน แค่ require จากไฟล์ที่ใช้

---

## 2. State machine (`gameState`)

```
LOBBY → TEAM_MODE → CUTSCENE (ฉากเปิดแมตช์ + การเดินทางเริ่ม) → (ต้นเทิร์น dealRound)
      → ORDER (ลำดับเดิน) → ACTION ⇄ ATTACKING / CUTSCENE (ตาเดินทีละคน) → TRANSITION (หรือ CUTSCENE ฉากเปลี่ยนภูมิภาค)
      → (วน PLAYING) → GAMEOVER → LOBBY
```

| state | ความหมาย | timer |
|---|---|---|
| `LOBBY` | ห้องรอ กดพร้อม — ทุกคนพร้อม (1 คนก็ได้ = เล่นทดสอบคนเดียว) → `enterModeSelect()` · ปุ่ม "เล่นคนเดียว" = socket `startGame` (`startSoloTest`) | – |
| `TEAM_MODE` | โหวตโหมด ffa / duo / trio (ปุ่มเทาเมื่อจำนวนคนไม่ผ่าน `validGameMode`) · โหวตครบและมีอันดับหนึ่งเดี่ยว → `startTeamSetup` (ffa เข้า `startMatch` ทันที) · `modeBackToLobby` ถอยกลับห้องรอ | – |
| `TEAM_SETUP` | ไม่ใช้แล้ว (2026-11-02) — duo/trio สุ่มทีมเอง (`randomTeams`) แล้ว `startMatch()` ทันที · โค้ดหน้าเลือกทีมยังอยู่ | – |
| `PLAYING` | ~~เฟสจั่วไพ่~~ **เลิกใช้แล้ว** (ระบบการ์ดใหม่ 2026-12-03 — §4) · ต้นเทิร์นเข้า `ORDER` ทันที | – |
| `CUTSCENE` | เล่นวีดีโอในคิว (พัก state เดิมไว้) **หรือ** พักเกมให้ client เล่นฉากที่ไม่มีคลิป (`cutsceneInfo = null`): ฉากเปิดแมตช์ `gameIntroHoldSeconds() + JOURNEY_START_SECONDS` · ฉากเปลี่ยนภูมิภาค `JOURNEY_ADVANCE_SECONDS` · ฉากโลกแตกของ Echo `REBIRTH_SECONDS` 18 (ในตาเดินของ Echo — จบฉากแล้ว `finishActor`) | ตาม `seconds` ของแต่ละคลิป/ฉาก |
| `ORDER` | เปิดแต้มแล้วเรียงลำดับเดิน (`match.turnOrder`) · คนแรกได้เหรียญ +1 | `ORDER_TIME` 6.5s (`ORDER_TIME_MS` 6500) → `nextActor` |
| `ACTION` | ตาเดินของ `match.actorId`: เดิน 1 ครั้ง (ย้อนได้) · สกิล/ไอเทม/ซื้อของ (ทำแล้วเดินไม่ได้อีก) · โจมตีหรือ "รอ" = จบตา | `ACTION_TIME` 60s → `finishActor` · คนถือตาตายกลางตา (ไม่มีฉากค้าง) = `watchActorDeath` จบตาทันที (combat.instantDeath / summon.onDeath เรียก) |
| `ATTACKING` | ฉากตี/ตีสวน/ถอย ของคนที่กำลังเดิน (`state.attack` = `lastAttack` มี `counter`/`push`) แล้ว `runCutsceneQueue(finishActor)` | `ATTACKFX_TIME` 3s (+2 มีป้ายสกิล · +2 มีตีสวน) |
| `TRANSITION` | แบนเนอร์ "รอบที่ N" | `TRANSITION_TIME` 3s |
| `GAMEOVER` | ประกาศผู้ชนะสุดท้าย (socket `backToLobby` กลับห้องรอ) | – |

`startPhaseTimer(seconds, onExpire)` (`server/timers.js`) มีตัวเดียวทั้งเกม — ต้อง `clearPhaseTimer()` ทุกครั้งที่เปลี่ยนเฟส
· ระหว่างนับถอยหลังส่ง event `tick` (ตัวเลขอย่างเดียว) และ broadcast `state` ตัวเต็มทุก `RESYNC_EVERY` (10) วิ เป็นตาข่าย

---

## 3. วงจร 1 รอบ (call chain ที่ต้องจำ)

```
dealRound()            phases/draw.js    เริ่มรอบ: roundNumber++, สับเด็คใหม่, ล้าง cutsceneQueue/lastLog/roundSkills,
                                         shop.maybeMoveShop(): ร้านตั้ง/ย้ายจุดทุก 6 เทิร์น (ไม่งั้น refreshShopForJourney) — ข้ามระหว่างห่วงเวลา
                                         ลูปต่อผู้เล่น: ภาษีกลางคืน → broadcastHook("onRoundStartTick") (ทุกตัวละครตาม CHAR_HOOKS.MODULES) → oblada/energy → ฟื้นเกราะ (ห่วงเวลา = ไม่ฟื้น)
                                         → awaken/passive roundStart → tickBurn/tickBleed/tickPoison/tickShock → แจกไพ่ใบแรก
                                         → หลับไหล → tickMend → สตั้น
                                         (ระบบการ์ดใหม่ §4: ไม่แจกไพ่ใหม่ — roundStartFor: ไพ่แตกเทิร์นก่อน = การ์ด 1 ใบ + สตัน)
                                         หลังลูป → resolveRound() ทันที (ไม่มีช่วงจั่ว)
resolveRound()         phases/summary.js sweepQte() → runCutsceneQueue(action.beginOrder)
beginOrder()           phases/action.js  turnOrderOf(): ความเร็วมากก่อน · เท่ากัน = การ์ดน้อยใบก่อน · ยังเท่าสุ่ม → คนแรกเหรียญ +1 → ORDER 6.5s → nextActor
nextActor()            phases/action.js  คนถัดไปในแถว (ข้ามคนตาย/สตั้น/หลับ) → ACTION 60s · หมดแถว → endTurn()
   ↓ (คนที่กำลังเดินกด — ทุกอย่างเช็ค canAct(p))
moveTo / undoMove      phases/action.js  BFS ใน board.js (เดิน movOf(p) — ไพ่แตกไม่ลดแล้ว §4) · ย้อนได้จนกว่า action.locked
                                         · ทุกการเดินคิดจาก action.from บน startMap() (ถอดน้ำแข็ง/ของพังจากการเดินตานี้ — walkUndoPatch)
                                         · เดินแล้วคลิกใหม่ = rewindWalk แล้วเดินใหม่จากจุดเริ่ม · คีย์บอร์ด = Board.stepPath (ลูกศร FE ต่อ action.trail)
useSkill / useInventoryItem / buyShopItem   ทำแล้ว lockMove(p) = เดินไม่ได้อีก
attackTarget(id,t,card) phases/action.js  มือว่าง = ไม่ได้ · ทิ้งการ์ด (§4) · เป้าในระยะ rangeOf(p) → attack.boardAttack(): strike → (เป้ารอด+ตีถึง) ตีสวน
                                         → pushback ถอย 1 ช่อง/ชน −1 → ATTACKING → runCutsceneQueue(finishActor)
waitAction / หมดเวลา    phases/action.js  finishActor(): จุดฟื้นฟู +1 → tileEndEffect → (ทิ้งการ์ดของการตี) → deck.endOfOwnTurn (รับการ์ดตามปุ่มสลับ) → nextActor()
endTurn()              phases/endTurn.js ลดเทิร์นสถานะทั้งหมด, แต้มสกิล+เหรียญ, chargeBatteries, Journey.onEndTurn, broadcastHook("onEndTurn"),
                                         กวาดคนเลือดหมด (หายจากกระดาน) → runCutsceneQueue → gameOver() / maybeJourneyAdvance()
                                         (เปลี่ยนภูมิภาค = placeOnBoard แผนที่ใหม่)
                                         / TRANSITION → dealRound()
```

**จุดพลาดที่เจอบ่อย**: `dealRound()` ล้าง `cutsceneQueue` ทิ้ง — โค้ดที่คิววีดีโอไว้ต้องอยู่ **หลัง** บรรทัดนั้นเสมอ

---

## 4. การ์ด = ความเร็ว (ระบบการ์ดใหม่ — ผู้ใช้สั่ง 2026-12-03 · `server/deck.js` · สเปก UPGRADE_PLAN.md "ระบบการ์ดใหม่ — สเปกลงโค้ด" · เทสต์ `tests/card-system.test.js`)

- **ไม่มีช่วงจั่วไพ่ (`PLAYING`) แล้วทุกโหมด** — `dealRound` จบต้นเทิร์นแล้วเรียก `summary.resolveRound` (เล่นคัตซีนที่คิว → `action.beginOrder`) ทันที · `hit`/`lock`/`checkAllLocked` เหลือเป็นฟังก์ชันว่าง
- **กองกลาง 43 ใบ + กองทิ้ง** ใช้ร่วมกันทั้งแมตช์ (`match.centralDeck` / `match.discardPile`) · สับใหม่ตอน `lobby.startMatch` (`resetMatchDeck` + `dealStartHand` = มือเริ่ม 1 ใบ ไม่ใช่การ์ดพิเศษ) · กองกลางหมด = สับกองทิ้งกลับ (`drawFromCentralDeck`)
- **มือสะสมข้ามเทิร์น** (`p.cards` ของผู้ถือการ์ด = เจ้าของฝ่าย · ตัวที่สองระบบคู่ใช้ร่วมผ่าน `Duo.SHARED`) · ตกรอบทั้งฝ่าย = มือลงกองทิ้ง (`dropHand`) · ฟื้นคืนชีพมือว่าง = ได้ 1 ใบ (`combat.respawnReset` → `ensureHand`)
- **ความเร็ว** `speedOf(p)` = แต้มรวม (Joker = 21 ในเทิร์น `p.jokerRound`) · `action.turnOrderOf`: orderFirst → ความเร็วมาก → การ์ดน้อยใบ → สุ่ม → orderLast · คนแรกเหรียญ +1 · **ไพ่แตกไม่ไปท้ายแถว/ไม่ลดระยะเดินแล้ว**
- **รับการ์ดตอนจบตา**: `action.finishActor` (ตาปกติของฝ่าย ไม่ใช่ตาพิเศษที่แทรก) → `action.askTakeCard(owner)`: หน้าต่างถาม 8 วิ (`match.cardAsk {id, until}` · gameState `ATTACKING` · socket `answerTakeCard {take}` → `resolveCardAsk` → `deck.endOfOwnTurn(owner, take)` → nextActor) · หมดเวลา = ไม่รับ · ไม่ถาม: มือว่าง (= รับเลย) / รับไม่ได้ / หลุดอยู่ / `p.takeCard === false` (เทสต์) · ครั้งเดียวต่อเทิร์น (`p.cardTakenRound`) · client `TakeCardAsk` (hud/HandDock.jsx) · ปุ่มสลับเดิมเลิกใช้ (`startMatch` ตั้ง `takeCard = true`) · `canTake`: ไม่ติด `nodraw` · แต้ม < 21 · ยาโชคลาภ (`fortune`) = ใบที่รับทำให้แต้มตก 19–21 · สภาพชา (`chaa`) = ได้ 2 ใบ
- **`resolveHand(p)`** หลังมือเปลี่ยนทุกครั้ง: > 21 = แตก (`bust`: มือลงกองทิ้ง · ชุดเหลือง/แดงหาย · `p.bustPending` → ต้นเทิร์นถัดไป `roundStartFor` ให้การ์ดสุ่ม 1 ใบ + สตันทั้งเทิร์น · `p.bustStunRound`) · ขึ้นมาถึง 21 ใหม่ (`p.at21`) = **โบนัส 21** `bonus21`: พลังโจมตี +1 (`cardSets.b21` 2 เทิร์น) · ต้านสถานะ 2 · ฟื้นเลือด 1 · แต้มสกิล +2 — มือค้างที่ 21 · ชุดสีที่เหลือไม่ครบ = บัฟหาย (`checkSets`)
- **การ์ดพิเศษ** (`applySpecial` — ทำงานทันทีแล้วสอดกลับกองกลาง ไม่อยู่ในมือ): King เหรียญ +10 · Queen `freecast` (ค้างจนใช้ — อยู่ใน `NO_TICK_STATUS` · ใช้ได้แม้แต้มไม่พอ) · Joker = โบนัส 21 + ความเร็ว 21 เทิร์นหน้า
- **ทิ้งการ์ดเพื่อโจมตี**: `action.attackTarget(id, targetId, cardIndex)` — มือว่าง = ตีไม่ได้ · ทิ้งเมื่อการตีเริ่มจริง (`match.strikeCard` → `flushStrikeCard` ใน attackTarget หรือ finishActor) · **สกิลที่ทำความเสียหาย** (`characters/_strikeSkills.js` — `deck.isStrikeSkill(p, tier, opts, targets)`) ทิ้งใน `skills.useSkill` หลังหักแต้ม (`opts.cardIndex`) · ยูนิตที่ไม่ถือการ์ด (ยูนิตที่ถูกเรียก · ฮุค `noCards`) ไม่ต้องทิ้ง
- **ชุดสีเดียวกัน 3 ใบ** `action.useCardSet` → `deck.useColorSet(p, color, indices)` (ตาตัวเองเท่านั้น · ไม่กินโควตา · ไม่ล็อกเดิน): ฟ้า ต้านสถานะ 2 เทิร์น · เขียว ฟื้นเลือด 1 (3 ใบลงกองทิ้งทันที) · เหลือง/แดง 3 ใบติดป้าย `c.set` ค้างในมือ (ยังนับแต้ม) 3 เทิร์น — เหลือง แต้มสกิล +1 ทุกจบเทิร์น · แดง พลังโจมตี +1 · ครบเวลา (`deck.onEndTurn` ใน endTurn) = 3 ใบลงกองทิ้ง · พลังโจมตีจากการ์ด = `statusAmt.cardAtkBonus` (`syncCardAtk`)
- **ไอเทมการ์ด** (ยาโชคลาภ / ยาเปลี่ยนสี / กรรไกรตัดไพ่ — `shop.useDrawItem`) ใช้ในตาเดินของฝ่ายตัวเอง · ไม่ล็อกเดิน · กรรไกรตัดใบล่าสุดลงกองทิ้ง
- **state ฝั่ง client** (`view.js`): `players[].speed` (ทุกคนเห็น) · `cards` (เจ้าของเท่านั้น) · `cardCount` · `bustNext` · `jokerNext` · `cardSets` · ของตัวเอง: `takeCard` `canTake` `cardTaken` `setOptions` `strikeTiers` · ทั้งห้อง: `deckCount` `discardCount` `cardFx {seq, id, kind}`
- **ฮุค `onCardReceived(engine, ผู้ถือ, card)`** (`deck.received` — ทุกทางที่การ์ดธรรมดาเข้ามือ: รับตอนจบตา · ยาโชคลาภ · มือเริ่ม · ไพ่แตกต้นเทิร์น · ฟื้นคืนชีพ · ผลจั่ว) — Ophy: ใบละวัตถุดิบ 1 ชิ้นตามสี (ผู้ใช้ 2026-12-03 · แทนคู่สี `c.ophy`) · เทิร์นที่สตันจากไพ่แตก = วิญญาณ
- **ทิ้งการ์ดนอกปุ่มโจมตี/สกิล** (ผู้ใช้ 2026-12-03): Ice Spike ไถลชนตอนเดิน (`move { cardIndex }` → `Ice.begin({ walkBy, cardIndex })` → `slideStrike` เรียก `deck.discardForAttack` · มือว่าง `{ noHit }`) · Ophy ยิงยา (`charAction { cardIndex }`) — client ห่อ `move`/`charAction` ด้วย `withCard`
- เทสต์เดิม: `tests/cardHelper.js` `stockHands(n, value)` เติมมือหลัง `startMatch` (+ ล้างลำดับให้ `setActor` ใช้ได้แบบเดิม)

---

## 5. ท่อความเสียหาย (สำคัญที่สุด)

**ค่าคงที่ฐาน**: `MAX_HP = 7` · `MAX_ARMOR = 3` · `MAX_SKILL = 8` · `MAX_PLAYERS = 7` (patch 2.8)
(`maxHpOf`/`maxArmorOf`/`maxSkillOf` คืนค่าคงที่ทุกคน — ตัวละครที่มีเพดานต่างออกไปต้องเพิ่มเงื่อนไขในฟังก์ชันเหล่านี้ · ผลึกชีวิต/ผลึกเกราะจากร้าน บวก `p.crystalHp`/`p.crystalArmor` เข้า `maxHpOf`/`maxArmorOf` — §9)
**โบนัสค่าสถานะทุกตัว** (ผู้ใช้สั่ง 2026-11-14 · `combat.js` `STAT_BONUS`/`STAT_BONUS_OF`): บวกท้ายค่าของฮุค `maxHp`/`maxArmor` — ปกติ พลังชีวิต +3 เกราะ +2 · เคท/เอมิลิโกะ +2/+2 คนละตัว · ไม่มีเกราะ (ดิโอ) พลังชีวิต +5 · ขี่ม้า (ไจโร/ดิเอโก้) พลังชีวิต +3 ส่วนเกราะ +2 ไปเป็นพลังชีวิตม้า (3 → 5) · ตาม `statId` (Echo สวมร่างได้โบนัสของร่างนั้น) · ยูนิตที่ถูกเรียกไม่ได้ · ตัวละครใหม่ได้ +3/+2 อัตโนมัติ (ไม่มีเกราะ/ขี่ม้า = เพิ่มเข้า `STAT_BONUS_OF`)

**ลำดับการรับดาเมจ**: `shield` (กันครั้ง) → ชั้นของตัวละคร (ฮุค `absorbDamage` — ไจโร: ม้าวาลคิรี · §23) → `armor` (เกราะ) → `tempHp` (เลือดชั่วคราว) → `hp` (เลือดจริง) — hp ถึง 0 = ตกรอบ
· ชั้นของตัวละครอยู่ใน `dealMixed` / `dealArmorOnly` / `damageSoft` · `dealDirect` (ทะลุเกราะ) ข้ามชั้นนี้

| ฟังก์ชัน | พฤติกรรม |
|---|---|
| `damageSoft(p)` | 1 หน่วยมาตรฐาน: shield → armor → hp (ใช้กับดาเมจแพ้จั่ว — **ไม่ผ่าน** `adjustIncomingDamage`) |
| `dealMixed(p,n,isNormal)` | n หน่วย เกราะก่อนแล้วเลือด (ท่ามาตรฐานของสกิล/โจมตี) |
| `dealDirect(p,n,isNormal)` | ทะลุเกราะ เข้าเลือดจริงตรงๆ (ยังกิน shield) |
| `dealArmorOnly(p,n)` | กินเฉพาะเกราะ |
| `loseHp(p)` / `loseArmor(p)` | primitive ระดับ 1 หน่วย (`loseHp` กิน `tempHp` ก่อน) — ห้ามแก้ `p.hp` ตรงๆ นอกจากนี้ |
| `instantDeath(p, force)` | ตกรอบทันที · ล้าง QTE ที่ค้าง |

`dealMixed`/`dealDirect`/`dealArmorOnly` ทุกตัวเช็ค `friendlyEffectBlocked` (ยิงพวกเดียวกันในโหมดทีม) ก่อน แล้วผ่าน
`adjustIncomingDamage(p, n, isNormalAttack, kind)` → `CHAR_HOOKS[id].adjustIncomingDamage()` (ถ้ามี)
· `kind` = `"direct"` / `"armor"` / `"mixed"`

`isNormalAttack = true` **เฉพาะที่ `doAttack()` เรียกเท่านั้น** — ใช้แยกว่าเป็น "โจมตีปกติ" ในฮุคของตัวละคร

**พลังโจมตี**: `computeAttackBase(engine, attacker, target)` (`server/phases/attack.js`) — ฐาน 1 หน่วย (`hook.attackBaseOverride()` แทนที่ได้)
\+ `hook.damageBonus()` + บัฟ ungated ที่ใครติดก็ได้: ผลสนามของการเดินทาง (`Journey.attackBonus`) ·
บัฟจากท่าของโอเบรอน (`oberon_summer.atkBonus` — ม่านแห่งราตรี +1 / จุดจบของความฝัน +4) · `empower` +1 · การ์ดแดง `cardAtkBonus`
→ มีเทสต์แยกที่ [tests/computeAttackBase.test.js](tests/computeAttackBase.test.js)
· `damageBonus` ต้องไม่แก้ state (เขียนลง `ctx` ได้ เช่น `ctx.muimiTowerAtk` ไว้ทำป้าย) — `estimateAttackOn` (`engine.attackPowerAgainst`) เรียกท่อเดียวกันเพื่อ "ประเมิน"

**ลำดับใน `doAttack()`**: ตรวจเป้า → หลบหลีก `evade` (ข้ามถ้าผู้ตีติด `accurate`) → เนตรมณะ (สังหารทันที 20%) →
`Journey.tryAttackMiss` (ป่าไม้ต้องสาป กลางวัน) → `computeAttackBase` → ผกผัน (`invert`) → `might` +n → `weak` + พิษร้าย −n →
`guard` ของเป้า −n → `discord` +1 → `fragile` +n → คริติคอลของสนาม (`Journey.applyCrit`) → `dealMixed(target, dmg, true)` →
`muimi.onAttackLanded` → `empower` หมดไป → ป้ายสกิล (`skills` แยกฝั่ง atk/def) → `ATTACKING`

**ไม่มีดาเมจแพ้รอบแล้ว** — แต้มใช้จัดลำดับเดินเท่านั้น (GRID_PLAN §10)
**ตีบนกระดาน** (`boardAttack`): `strike` (ท่อข้างบน — เลือดหมดตกรอบทันที) → ถ้าเป้ารอดและผู้ตีอยู่ใน `rangeOf(เป้า)` → `strike` ตีสวน
→ ผู้ตีถอย `Board.pushback` 1 ช่อง (ทางตัน = ไม่ขยับ + `dealMixed` 1 "ชน −1") · `doAttack(by, target)` = ตี 1 ครั้งไม่มีกระดาน (เทสต์/โค้ดตัวละคร)
· หลังตี/ตีสวนแต่ละครั้ง (ก่อนถอย/ผลัก): ฮุค `onStrikeResolved` ของผู้ตี · ผู้สวนมีฮุค `counterPush` = กำหนดการถอยเอง (ไม่ถอยซ้อน) · ฟังก์ชันจาก `afterBoardAttack` คืนตัวเลข = พักฉากอีกกี่วินาทีก่อนจบตา (§23)

---

## 6. สกิล

| tier | cost (ตั้งใน `characters.js`) | หมายเหตุ |
|---|---|---|
| `passive` (+ `passive2`) | ฟรี | ทำงานเองตาม trigger (`firePassive`: `roundStart`/`win`/`lose`) หรือ engine/ฮุคเรียกตรง — ทั้งสองตัวตอนนี้เรียกจากฮุค |
| `basic` | ปกติ 2 | มุยมิ 0 · โอเบรอน 2 |
| `secondary` | ปกติ 4 | มุยมิ 4 · โอเบรอน 4 |
| `ultimate` | ตามตัวละคร (หลอดจุ `MAX_SKILL` 8) | มุยมิ 8 · โอเบรอน 4 |

**ลำดับใน `useSkill(id, tier, targets)`** (`server/skills.js`) — ห่อ `withEffectSource(p)` ให้เองถ้ายังไม่มีต้นตอ
1. ด่านพื้นฐาน: ยังรอด · `gameState === "PLAYING"` · ยังไม่ `locked` (สตั้น/หลับ/เปิดไพ่แล้ว = ใช้ไม่ได้) · ไม่ติด `noskill`
2. คิดราคา (ดูสูตรด้านล่าง) · มีการ์ด Queen = ฟรี · แต้มไม่พอ = ไม่ทำงาน
3. `hook.canUseSkill(engine, p, tier, targets)` — ด่านของตัวละคร (คูลดาวน์/โควตา/ต้องมีเป้า) คืน false = ไม่หักอะไรเลย
4. **โควตา 1 สกิลต่อเทิร์น** (`p.skillUsedRound`) — `hook.ignoresTurnQuota(p, tier)` = กดได้แม้ใช้โควตาไปแล้ว ·
   `hook.skipsTurnQuota(p, tier)` = กดแล้วไม่กินโควตา (มุยมิ "เสบียงฉุกเฉิน" ใช้ทั้งคู่ · โอเบรอน "นกจาบยามเช้า" ใช้แค่ skips)
5. ท่าไม้ตายที่ `effect` เป็นสถานะ: กดซ้ำไม่ได้ระหว่างสถานะยังอยู่
   · `hook.endsTurn(engine, p, tier, opts)` = ใช้แล้วจบตาเดินทันทีหลังผลลงครบ (รวมผลหลังคลิป/`skillBeat`) — `finishActor` แทนการกลับเข้าตา (มุยมิ: ท่าไม้ตาย)
   · `hook.endsTurnAfter(engine, p, tier, opts)` = ถามหลัง `applyInstantSkill` — ผลที่ลงไปตัดสินว่าต้องจบตา (เวอจิล: คอมโบหลุด / Judgment Cut End)
6. หักแต้ม → `tickCurseOnSkill` (คำสาป) → `numbFizzles` (เหน็บชา 30% ไม่ทำงาน — แต้ม/โควตาเสียแล้ว) →
   `Journey.skillMisses` (ป่าไม้ต้องสาป กลางวัน: คืนแต้ม แต่โควตาเสีย) → `Journey.skillRefund` (ทะเลทราย กลางคืน)
7. `hook.applyInstantSkill(engine, p, tier, targets)` ลงผล — คืนข้อความต่อท้ายป้ายเด้ง · แล้ว `applyEffect(skill.effect)` (ตัวละครปัจจุบัน `effect: null` ทั้งหมด)
8. `skill.instant` → `skillFlash` (เสียงจาก `hook.skillSound(p, tier)`) · บันทึก `roundSkills` · เช็คไพ่แตก → `voidUltimateOnBust`
9. มีคัตซีนในคิว → `pausePlayingForCutscene()` (เล่นแล้วกลับมาตาเดินต่อ (เฟส ACTION) ด้วยเวลาที่เหลือ)

**สูตรราคาจริง** (`useSkill` และ `showCost()` ใน `buildStateFor` ต้องคิดเหมือนกันเป๊ะ — ราคาบนปุ่ม = ราคาที่หักจริง)
```
cost = min(SKILL_COST_MAX /* 8 */,
         max(0, skill.cost - statusAmt(spellflow))   // กระแสเวท (ลดราคา)
       + (nightTaxTier === tier ? 1 : 0)             // ภาษีกลางคืน: สุ่ม basic/secondary แพงขึ้น 1 (การเดินทาง: เฉพาะภูมิภาค 1 กลางคืน)
       + Journey.skillTax(baseCost)                  // ภูมิภาค 3: +1 (สกิลราคา 0 ยังฟรี)
       + min(SPELLBURDEN_MAX /* 2 */, statusAmt(spellburden)))  // ภาระเวท
// ตัวปรับ "ขาขึ้น" ทุกตัวรวมกันดันราคาได้ไม่เกิน 8 → สกิลที่ cost 8 อยู่แล้วจะไม่แพงขึ้นอีก
ถ้า cost > 0 และมี freecast (การ์ด Queen) → ฟรี 1 ครั้ง
```

**การได้แต้มสกิล** (จุดจริงในโค้ด):
- จบเทิร์น **+1** + โบนัสภูมิภาค `Journey.skillBonus()` (ภูมิภาค 1 กลางวันเทิร์นคู่ +1 · ภูมิภาค 7 ทุกเทิร์น +1) — `endTurn()`
- ทริกเกอร์ไพ่เหลืองครบ 3 ใบ **+2 ต่อชุด**
- ไอเทม "วงจรพลังงาน" (ถอนจากถัง — ยาฟื้นแต้มสกิลถอดออกแล้ว 2026-11-08) · สกิล/สกิลติดตัวของตัวละคร (เสบียงฉุกเฉิน +2 · ดาบเก่าๆ +1/หมัด · หน้าไหว้หลังหลอก +1)
- **เปิดไพ่ / ไพ่แตก / โดนโจมตี ไม่ได้แต้มสกิล** — ไม่มี `addSkill` ใน `resolveRound()`/`strike()`
- บล็อกการฟื้นแต้ม: `stagger` (ชะงัก) · `manaSeal` (ผนึกพลังงาน) — เช็คที่หัว `addSkill`
- `addSkill(p, n, src)` — `src` เป็น tag ของ "ช่องทางฟื้นฟู" (`"item"` / `"passive"` / `"card"`) ใส่เฉพาะจุดที่เป็นการฟื้นพลังงานจริงๆ
  (ไม่ใส่ให้แต้มพื้นฐานจบเทิร์น) · ตอนนี้ยังไม่มีระบบไหนอ่านค่านี้ แต่ให้คงคอนเวนชันไว้

**คูลดาวน์/สิทธิ์ที่กินเวลาข้ามเทิร์น เก็บเป็น "เลขรอบ"** ไม่ใช่ตัวนับใน `p.statuses` (ไม่โผล่ในรายการสถานะให้ทุกคนเห็น
และไม่ต้องมีใครลดเทิร์นให้) — เทียบกับ `engine.roundNumber` ตรงๆ เช่น `p.muimiUltLock`, `p.obsUltReady`, `p.obsVeilUntil`
- ฟิลด์พวกนี้ไม่ใช่สถานะ จึง**ต้องล้างเองใน `resetCombat()`** (ผ่าน `hook.resetCombat`) และใส่ค่าเริ่มใน `newPlayerRecord()` ของ `server/socket.js`
- ส่งให้ client ผ่านฟิลด์ของตัวเอง (`muimiUltCd`) หรือก้อนกลาง `skillLocks` (`hook.skillLocks(engine, p)` → `{ basic: { cd }, secondary: { locked }, … }`)
  — ปุ่มต้องล็อกทั้งสองฝั่ง (`canUseSkill` + ปุ่มฝั่ง client)

**มุยมิ (`muimi` · ง่าย)** — `characters/muimi.js` · เทสต์ [tests/characters/muimi.test.js](tests/characters/muimi.test.js)
- **เสบียงฉุกเฉิน** (basic · 0 แต้ม): 1 ครั้ง/เทิร์น รวม 2 ครั้งต่อเกม (`p.muimiEmergencyUses`/`p.muimiEmergencyUsedRound`) ฟื้นเลือด 2 + แต้มสกิล 2
  · ไม่นับเป็นการใช้สกิล (`ignoresTurnQuota` + `skipsTurnQuota` — ฟังก์ชันเดียวกัน) · ปุ่มฝั่ง client แสดงจำนวนครั้งจาก `muimiEmergencyUses`/`muimiEmergencyMax` (`ammo: 2` = `EMERGENCY_USES` — เทสต์เช็คให้ตรงกัน)
- **ดาบสนิม** (secondary · 4): สถานะ `muimiRusty` ("ดาบเก่าๆ") 3 เทิร์น — ตีปกติโดนแล้วฟื้นเลือด 1 + แต้มสกิล 1 (`onAttackLanded`) · ระหว่าง "ดาบสะบั้น" = 4 แต้ม คลื่นดาบแนว 4×3 พลังโจมตี +1 (ดาเมจ 2) ไม่ได้สถานะเพิ่ม (`skillArea`/`skillCost` — GRID_PLAN §7.3)
- **ดาบสะบั้นหอคอยสวรรค์** (ultimate · 8): `muimiTower` ("ดาบสะบั้น") 2 เทิร์น + ต้านสถานะ 3 เทิร์น
  - **ใช้แล้วจบตาเดินทันที** หลังคลื่นดาบลง (ฮุค `endsTurn` — เนิฟ 2026-10-19 กันคอมโบประชิด คลื่นดาบ + ตีปกติในตาเดียว)
  - ผล "ศัตรูไพ่แตก" ถูกตัดแล้ว → คลื่นดาบแนว 4×3 (GRID_PLAN §7.3) ลงผลหลังวีดีโอผ่าน `engine.skillStrike` ·
    พลังโจมตีของคลื่น +3 (`WAVE_ATK_BONUS` — ฐาน 1 + 3 = 4) แยกจากโบนัสตีปกติ (`damageBonus` อ่าน `p.muimiWave` ที่ `swordWave` ตั้ง)
    · หนามน้ำแข็งในแนว (`Ice.hitSpikesInArea` ที่ `useSkill` ต่อคิวหลังคลื่น) โดน **เท่าผู้เล่นในแนว** (ผู้ใช้สั่ง "ให้แรงเท่าตีคน")
      ทั้งคลื่นท่าไม้ตาย (รวมกรณีหลบหมด) และคลื่นของดาบสนิม — `p.muimiWave` อยู่จนชุดผลหลังคลิปจบ (ล้างด้วย microtask)
      หลังลูปฟันคนใช้กับเป้าที่ไม่ใช่ผู้เล่นเท่านั้น (ค่าประเมิน `attackPowerAgainst` ใส่ผู้เล่นไม่โดนลากตาม)
  - ระหว่างดาบสะบั้น: ตีปกติพลังโจมตี +1 (`TOWER_ATK_BONUS` ผ่าน `damageBonus`) · ตีโดนฟื้นเลือด 2 และ **ยืดสถานะ +1 เทิร์น** (สกิลติดตัว "ใจที่ไม่ยอมแพ้") ·
    ภาพบนสนาม/เพลงสกิลเปลี่ยน (`displayImg`, `activeSkillMusic` → `"muimi"`) ·
    เสียงตีปกติ `muimi_ub_hit` (ปกติ `muimi_normal_hit` — ฮุค `attackSound` ผ่าน `attackSoundOf`)
  - ดาบสะบั้นหมดอายุ (ลูปลดเทิร์นของ `endTurn`) → `onUltExpire` ล็อกท่าไม้ตาย 3 เทิร์น (`ULT_COOLDOWN_TURNS` → `p.muimiUltLock`) · ใช้ไม่ได้ระหว่าง "ดาบเก่าๆ"
    · คลื่นถูกหลบหมดตั้งล็อกเดียวกันกลางเทิร์นที่กด — `ultLocked` (ล็อกจริง) แยกจาก `ultCooldownLeft` (ตัวเลขที่โชว์ `muimiUltCd`):
      เทิร์นที่กดไม่โชว์ตัวเลข แล้ว 3 → 2 → 1 เหมือนหมดเวลาปกติ
  - คลิป: ครั้งแรกต่อเกม `muimiUltimateFull` (24 วิ) ครั้งต่อไป `muimiUltimateShort` (12 วิ) — `queueCutscene` เล่นทุกครั้ง แล้ว `useSkill` พักตาเดิน (เฟส ACTION) เล่นคลิป แล้วลงคลื่นดาบ
- ~~หัวใจนักสู้~~ (passive2) ถอดออกแล้ว (ผู้ใช้ตัดสิน — GRID_PLAN §7.1)

**นักบินปริศนา (`sliver_bullet` · ง่าย · unique)** — `characters/sliver_bullet.js` · กติกาที่ผู้ใช้ตัดสิน GRID_PLAN §7.5 · เทสต์ [tests/characters/sliver_bullet.test.js](tests/characters/sliver_bullet.test.js)
- สถานะทั้งหมดอยู่ `p.sliver` (`arm` · `hidden` · `revealUntil` เลขรอบที่ปรากฏถึง · `logCut`/`logRound`) — ล้างใน `resetCombat`
- ล่องหนคิดที่ `refresh` (เริ่มแมตช์ + ต้นเทิร์น) · ปรากฏผ่าน `onReveal` ที่ `server/visibility.js` เรียก · ศัตรูได้ `pos: null` (`buildStateFor`) — ระบบมองเห็นเดียวกับพุ่มหญ้า [tests/visibility.test.js](tests/visibility.test.js)
  · ผู้ใช้ตัดสิน "ข้อมูลอื่นซ่อน": ผู้ชมที่มองไม่เห็น (`Visibility.hiddenFrom` — ล่องหน/พุ่มหญ้า/ม่านแดง) ได้ค่าซ่อนจาก `unseenPub` (`server/view.js`): `hp`/`maxHp`/`armor`/`maxArmor`/`shield` = null · `skillPoints` -1 · `statuses`/`statusAmt` {} · `skillLocks`/`sliver`/ก้อนตัวละครอื่น undefined · `img` ภาพตั้งต้น · ปุ่มสกิลราคาตั้งต้น (ไม่ผ่าน `skillCostOf`) — เปลี่ยนชิ้นส่วนลับๆ แล้วมุมมองศัตรูไม่ขยับ
  · นักบินตายระหว่างล่องหน = `onDeath` เลิกล่องหนเงียบๆ (ไม่มีบันทึก "ปรากฏตัวบนสนาม!")
- Beam Magnum ลงดาเมจด้วย `dealMixed` ตรง ใน `deferAfterCutscene` + `engine.boardFx("beamFx", { from, dir, len, color })` ให้ client วาดลำแสง

**โซระ โอโตสุมิ (`sora_otosumi` · ง่าย)** — `characters/sora_otosumi.js` · กติกาที่ผู้ใช้ตัดสิน GRID_PLAN §7.7 · เทสต์ [tests/characters/sora_otosumi.test.js](tests/characters/sora_otosumi.test.js) + [tests/characters/sora_frames.test.js](tests/characters/sora_frames.test.js)
- Frame: `p.sora.frame` (`"eagle"`/`"tutle"`/`"orca"` · Fire ใช้ธง `fire` เป็นตัวจริง) · `shell` กระดองเต่า `{ x, y, until, on, at }` · `echoReady`/`sightUntil` Orca Echo (ปุ่ม HUD `orcaEcho` ผ่าน `hudActions`/`charAction` — ไม่ใช่ช่องสกิล) · `wetStart` ต้นตาเดินบนพื้นเปียก (`onActorStart`)
- ระบบกลางที่เพิ่ม (ใช้ซ้ำได้): ฮุค broadcast `shieldsFrom(engine, p, attacker)` → `{ name, img }` = การโจมตีของ attacker ใส่ p ถูกกันทั้งก้อน (ผลที่คนอื่นให้ — ต่อจาก `blocksAttack` ใน `combat.attackBlocked`) · ฮุคของผู้มอง `trueSight(engine, viewer)` → เห็นทะลุล่องหน/พุ่ม/ม่านแดง (`visibility.hiddenFromOne`) · ฮุค `swims(p)` → พื้นเปียกไม่ไถล (`Board.slickFor(map, x, y, { swim })` ใน reachable/trailCost/stepPath · `action.moveTo` · `Ice.resolveEntry` · client `players[].swim`)
- เอฟเฟกต์: socket `soraFx` { kind: eagleStorm / orcaStorm / shellThrow / encase / shellBreak / warp / sonar (เฉพาะโซระ — `boardFxTo`) } → `client/src/board/soraFrameFx.js` · `state.dash.frame` เปลี่ยนวงล้อเป็นพายุขนนก/น้ำวน · `dash.quiet` = จบท่าไม่มีระเบิด (`style: "soraWarp"` = วาร์ป)
- สถานะอยู่ `p.sora` (`myth` · `fire` ร่าง Fire Frame + `fireAt` · `gun` · `formRound`/`weaponRound` เทิร์นที่กดล่าสุด · `calm` นับเทิร์นร่างโซระ · `ultReady` เลขรอบที่กด Mouse Separade ได้อีก) — ล้างใน `resetCombat` · ฟื้นฟูที่ `onEndTurn` (`endTurn` หลัง `oberon_summer.onEndTurn`)
- ตีปกติผ่านฮุคกลางทั้งหมด (`range` · `damageBonus` · `critPct` · `attackBeam`/`attackBeamTone`/`attackHitFx`/`attackSound` · `afterBoardAttack`) ไม่มีจุดเรียกเจาะจง
- Fire Frame (ร่างย่อยของ My-Th): ปุ่มแปลงร่างเป็น `choices` ทั้งร่าง My-Th (fire/sora) และร่างไฟ (myth/sora) · ลุกไหม้ 1 ผ่าน `onStrikeLanded` + `impact` · แต้ม -1 ที่ `onEndTurn` · เสียงไฟ `attackTailSound` · `setDash.fire` = วงล้อ/เงาพุ่ง/ระเบิดสีไฟ (`FIRE_PAL` ใน boardDraw.js · ดูภาพ `?board=1&sora=1`)
- Mouse Separade = ฉากต่อเนื่องหลายจังหวะ: `deferAfterCutscene` (หลังคลิป) → `engine.setDash` + `engine.skillBeat` (พักตาเดินเฟส `ATTACKING` ให้กระดานเล่นวงล้อ/พุ่ง) → `queueCutscene("soraHit")` + `deferAfterCutscene` → ดาเมจ/สลับที่ + `setDash` (ระเบิด) + `skillBeat` → ชนตัวใหญ่ = `shove` ผลักถอย 2 ช่อง (เหตุการณ์ iceFx `knock` + `crash` { id, x, y, dmg, kill } — เลขดาเมจตอนกระแทก) · เป้าตกรอบ/หายไประหว่างคลิปชน = โซระหยุดที่ปลายทางพุ่ง (ช่องหน้าเป้า · ไม่ว่าง = ที่เดิม — `settleAtStop`)
  · ตัวเดินฉาก `cutscene.runSkillFlow` (คลิปที่คิว → ผลหลังคลิป → จังหวะพัก วนจนหมด แล้วกลับตาเดินด้วยเวลาที่เหลือ) — เรียกจาก `pausePlayingForCutscene` และท้าย `useSkill`
  · หลบได้ผ่าน `engine.skillDodge` (ตัวเดียวกับ `skillStrike`) · ช่องตามแนว `engine.chargeTiles` · พังของ `engine.breakObstacles` · ช่องว่าง `engine.tileFree`
  · ผลของสกิลโจมตีพื้นที่เฉพาะช่องที่พุ่งผ่านจริง + ช่องที่ชน (ผู้ใช้ตัดสิน): ฮุค `ownsAreaHit` → `useSkill` ข้าม `exposeBush`/`onAreaHit`/`hitSpikesInArea` ของทั้งแนว · โซระเรียก `skills.hitArea(p, tiles, ids)` เองในจังหวะพุ่ง (ก่อนพังของ) · ระหว่างนั้น `attackBaseOverride` = `ULT_DMG` และ `damageBonus` = 0 → หนามโดน 3 (ไม่มีโบนัสมีด)

**ไรโด ฮิคารุ (`raido_hikaru` · กลาง)** — `characters/raido_hikaru.js` (กติกาเต็มหัวไฟล์) · กติกาที่ผู้ใช้ตัดสิน GRID_PLAN §7.8 · เทสต์ [tests/characters/raido_hikaru.test.js](tests/characters/raido_hikaru.test.js)
- สถานะอยู่ `p.hikaru` (`form` ร่าง UltraLive · `formRound` · `armorReady`/`gingaReady` เลขรอบที่ใช้ได้อีก · `formReady` { ร่าง: เลขรอบ } คูลดาวน์รายร่าง · เวลาร่างที่เหลือ = สถานะ `hikaruForm` (3) · `accUntil` แม่นยำเดิมก่อนเข้า Tiga · `ginga` · `strium` · `brace` · `kemurCalm`/`kemurSnap`/`hidden` ล่องหนร่างเคมู · `logCut`/`logRound`) — ล้างใน `resetCombat`
- จุดเสียบเจาะจง: `resetCombat` · `onEndTurn` (`endTurn` ต่อจากโซระ: Brace → ร่าง UltraLive หมด → กิงกะหมด → นับเคมู) · `onRoundStartTick` (`dealRound` — กิงกะที่ขยายตัวไม่สำเร็จลองใหม่) · `buildStateFor` ส่ง `hikaru: hikaruState(...)` (ร่าง · `formLeft` · ปุ่ม 7 ร่าง `{ key, name, img, locked, cd }` · Brace · `armorCd` — คูลดาวน์กิงกะส่งทาง `skillLocks.secondary.cd`)
- ข้อมูลรายร่างอยู่ตาราง `FORMS` (`range` · `lane` · `atk` · `onHit { status, turns, label, name }`) — ฮุค `range` / `attackLane` / `damageBonus` / `onStrikeLanded` อ่านจากตาราง ไม่มี if รายร่าง
- UltraLive ส่ง `useSkill { tier: "basic", form }` (`socket.js` ส่ง `form` ต่อใน opts · `canUseSkill` ได้ `opts` เป็นพารามิเตอร์ที่ 5) · client เปิดตัวเลือกร่าง `client/src/screens/hud/HikaruForms.jsx`
- ตีปกติแนวตรง (ฮุค `attackLane` → `true` = แนวยาวตามระยะ (แบล็คคิง) · `"face"` = ช่องติดตัวทั้งด้าน (กิงกะ)): `action.lanes` / `canStrike` / `laneVictims` · `board.laneSets` / `laneTiles` / `laneOf(..., face)` · `attack.boardAttack` ตีทุกศัตรูในแนว (`card.extra` · `card.byLane`) · ตีสวนได้แค่เป้าหลัก · client ได้ `lane` (true/"face"/false)
- ร่าง UltraLive ทุกร่างและกิงกะเป็นตัว 3×3 (`engine.resizeUnit` หลังคลิป · คืนร่าง/ร่างหมดเวลา = 1×1)
- ท่าไม้ตาย: `deferAfterCutscene` → `boardFx("hikaruBeam", { kind, from, size, dir, len, width, tiles })` → `skillBeat(BEAM_SECONDS = 1.9)` → ดาเมจ 2 (`skillDodge` ก่อน — หลบพ้น = ไม่โดนดาเมจ/ลุกไหม้/ผลัก · `dealMixed` · กรองเป้าตอนลำแสงถึง) + `applyBurn` · Strium Ray ผลัก → `boardFx("hikaruPush", { moves })` + `skillBeat(PUSH_SECONDS = 0.9)` · จังหวะต้องไม่สั้นกว่า `HK_BEAM.reach` / `HK_PUSH_MS` ใน `hikaruFx.js`
- เอฟเฟกต์บนกระดานทั้งหมดอยู่ `client/src/board/hikaruFx.js` (ท่าตีตามร่าง `hk*` รวมเข้า `STYLE_MS`/`STYLE_HIT_P` ของ `boardDraw.js` · ปะทะ `hkHit` + `hitIds` · ลำแสง `hkCross`/`hkStriumRay`) · ตัวใหญ่ไม่มีรูป 4 ทิศ = หมากหกเหลี่ยมขยาย (`drawAnyUnit` → `drawUnit` `u.k`)

**โอเบรอน (ฤดูร้อน) (`oberon_summer` · กลาง)** — `characters/oberon_summer.js` (กติกาเต็มอยู่หัวไฟล์) · เทสต์ [tests/characters/oberon_summer.test.js](tests/characters/oberon_summer.test.js)
- **ม่านแห่งราตรี** (basic · 2): ทุกคนในรัศมี (`veilRecipients` — duo/trio = ตัวเอง + เพื่อนร่วมทีม · ไม่มีรายชื่อ = ตัวเองคนเดียว) ได้ `obsVeil` พลังโจมตี +1 3 เทิร์น + ฟื้นเลือด 1 · กดซ้ำไม่ได้จนผลหมด (`p.obsVeilUntil`)
- **นกจาบยามเช้า** (secondary · 4): เลือก 1 คน **ใครก็ได้รวมศัตรู** ฟื้นเลือด 5 + ต้านสถานะ 2 เทิร์น + `cleanseLatestDebuff` 1 อย่าง ·
  ไม่กินโควตาเทิร์น (`skipsTurnQuota`) แต่กดได้ 1 ครั้ง/เทิร์น (`p.obsLarkRound`)
  - ผลเสีย: ตั้ง `t.statuses.obsLark = LARK_MARK_TURNS` (2 — ลูป `endTurn` ลดเหลือ 1) → ต้นเทิร์นถัดไป `onRoundStartTick` (ในลูปของ `dealRound`) เสียเลือด 2 ทะลุเกราะ
    · **ไม่ห่อ `withEffectSource`** โดยตั้งใจ — มีต้นตอ = `friendlyEffectBlocked` จะกันไม่ให้ลงเพื่อนร่วมทีม · ตั้ง `_statusDamage` แทน
- **จุดจบของความฝัน** (ultimate · 4 · คูลดาวน์ 5 — `p.obsUltReady`): เลือก 1 คน (รวมศัตรู/ตัวเอง) `obsDream` +4 จนจบตาเดินถัดไปของเป้า ·
  ปัก `t.obsDreamUseRound` (เทิร์นที่ได้ใช้บัฟ — เป้าเดินไปแล้ว = เทิร์นหน้า) → `onEndTurn` ของเทิร์นนั้น (หลังลูปลดเทิร์นสถานะ) ล้าง `obsDream`
  แล้วใส่สตั้น 3 เทิร์นผ่าน `applyDebuff` (ต้านได้) — อยู่หลังลูป สตั้นจึงเต็ม 3 เทิร์นถัดไป
- **หน้าไหว้หลังหลอก** (passive): `onEndTurn` — โอเบรอนที่ `!p.wasAttacked` ทั้งเทิร์น ได้แต้มสกิล +1 และเหรียญ +1 (ถูกเลือกเป็นเป้าแม้หลบได้ก็นับว่าถูกโจมตี)
- **ใส่ซ้ำคนเดิม = ทุกครั้งนับ** (โอเบรอนหลายคน/ท่าเดิมลงซ้ำ — ผลเกิดเท่าจำนวนครั้ง ไม่เขียนทับกัน) · เก็บรายครั้งที่ตัวเป้า ล้างใน `resetCombat`:
  `t.obsVeilStack` (เทิร์นที่เหลือต่อครั้ง · ลดใน `onEndTurn` คู่กับลูปลดเทิร์น · +1 ต่อครั้ง) · `t.obsLarkStack` (จำนวนเครื่องหมาย · `onRoundStartTick` เรียก `dealDirect` 2 ทีละครั้ง) ·
  `t.obsDreamQueue` (เทิร์นใช้บัฟต่อครั้ง · `t.obsDreamUseRound` = ค่าน้อยสุด · +4 ต่อครั้ง · ครั้งที่ถึงพร้อมกันสตั้นรวม 3 × จำนวน — สตั้นซ้อนบวกต่อจากเทิร์นที่ยังเหลือเสมอ ไม่รีเซ็ต)
  · `statuses.*` ยังเป็นเทิร์นที่เหลือ (ป้าย client) · `statusAmt.obsVeil`/`obsDream` = ผลรวม · สถานะที่ตั้งตรงๆ ไม่มีรายการครั้ง = นับ 1 ครั้ง
- `obsVeil`/`obsDream`/`obsLark` ไม่อยู่ใน `BUFF_KEYS`/`BASIC_DEBUFF_CLEAR` → ปาด/ล้าง/ต้านไม่ได้ · พลังโจมตีอ่านแบบ ungated ที่ `computeAttackBase` (`atkBonus`) + ป้าย `atkFx`
- ล็อก/คูลดาวน์รายช่องส่งผ่าน `skillLocks` · เสียงกดสกิลรายช่อง `skillSound` (`oberon_summer_skill1-3`)
- เลือกตัวละครซ้ำกันได้หลายคน — สถานะ/ตัวนับต้องแยกต่อคน: [tests/characters/duplicate-safety.test.js](tests/characters/duplicate-safety.test.js)

**QTE (Quick Time Event) — ระบบกลาง (patch 3.0)** `server/qte.js` · **ตอนนี้ยังไม่มีตัวละครที่ใช้** (โครงพร้อมใช้)
```
startQte(p, { count, perNoteMs, tag })   สุ่มลำดับ w/a/s/d เก็บที่ p.qte  (engine.startQte)
qteKey(id, key) / qteTimeout(id)         socket handler — ตรวจทั้ง "ตัวถูก" และ "มาทัน" ที่ server
finishQte(p, ok) -> CHAR_HOOKS[tag].onQteDone(engine, p, ok, qte)
qtePending() / sweepQte()                กันสรุปรอบ (checkAllLocked) + กวาดตอนหมดเฟส (resolveRound)
```
- **ไม่มี timer ฝั่ง server เลยโดยตั้งใจ** — `startPhaseTimer` มีตัวเดียวทั้งเกมและถูกล้างทุกครั้งที่เปลี่ยนเฟส
  ส่วน `setTimeout` ต่อ QTE มีโอกาสค้างเมื่อผู้เล่นหลุด/จบเทิร์น/กลับล็อบบี้ → เก็บแค่ `deadline` (ms) แล้วตัดสินตอนคำตอบมาถึง
- **คลิปผลลัพธ์ต้องสั่งเล่นที่ `finishQte()`** — `onQteDone` ของตัวละครแค่ `queueCutscene` ไว้ · `finishQte` เรียก `pausePlayingForCutscene()` ต่อท้ายเสมอเมื่ออยู่ใน PLAYING และมีของในคิว
- **ไม่แช่คนอื่น**: คนอื่นจั่ว/เปิดไพ่ได้ตามปกติ แค่ยังไม่สรุปรอบให้ · หมดเฟสจั่วไพ่แล้วยังไม่จบ = `sweepQte()` ถือว่าพลาด
- **กันโกง**: ลำดับปุ่มถูกสุ่มและเทียบที่ server · `buildStateFor` ส่งให้เจ้าของ **แค่ปุ่มตัวถัดไปตัวเดียว** · `qteTimeout` จาก client ถูกตรวจเวลาซ้ำก่อนเชื่อ
- `instantDeath` ล้าง QTE ที่ค้างของคนที่ตกรอบ

---

## 7. สถานะ (statuses)

- `p.statuses[key]` = **จำนวนเทิร์นที่เหลือ** (หรือจำนวนสแตค แล้วแต่ key)
- `p.statusAmt[key]` = **ขนาดของผล** (เช่น guard 2 = ลดดาเมจ 2) — อ่านด้วย `statusAmtOf(p,key)` เสมอ
- ลดเทิร์นทั้งหมดที่ลูปใน `endTurn()` (`server/phases/endTurn.js`) — **ลูปข้าม key ใน `NO_TICK_STATUS` (`_universal_status.js`) ให้เอง**
  key ใหม่ที่ไม่ควรลดเทิร์นแค่เพิ่มในชุดนั้น · ตอนนี้: `hbleed`/`hburn` (ลดเองตอนติกต้นเทิร์น) · `fortune` (หมดเมื่อจั่ว) · `spRegen` (ลดเองตอนติก) · `empower` (หมดเมื่อโจมตี)
  · `sleep` เทิร์นแรก (`p.sleepFresh`) ข้ามในลูปเป็นกรณีพิเศษ · หมดอายุแล้วล้าง `statusAmt` ให้เอง
  · สถานะหมดอายุที่ต้องมีผลตามมา เรียกฮุคในลูปนี้ (ตอนนี้: `muimiTower` → `muimi.onUltExpire`)

**บัฟกลาง** (`BUFF_KEYS` ใน `_universal_status.js` — `stripLatestBuff` ปาดได้): `resist` (ต้านสถานะ) · `guard` (คุ้มครอง) · `fortune` (โชคลาภ) ·
`mend` (เยียวยา — สแตค ต้นเทิร์นฟื้นพลังชีวิตทีละครั้ง `tickMend` ใน `dealRound`) · `spRegen` (ฟื้นพลัง — สแตค ต้นเทิร์นแต้มสกิล +1 ทีละขั้น `tickSpRegen` ใน `dealRound`) · `iceSurge` (Ice Spike) · `might`/`empower` (เสริมพลัง) · `evade` (หลบหลีก) · `spellflow` (กระแสเวท) · `freecast` (การ์ดราชินี) · `awaken` (ตื่นขึ้น) ·
`accurate` (แม่นยำ — เจาะการหลบทุกแบบ) · นอกรายการ: `netramana` (เนตรมณะ — โอกาสสังหาร 20% ตอนตีปกติ)

**ดีบัฟกลาง** (`BASIC_DEBUFF_CLEAR` = ต้าน/ล้างได้ทั้งก้อน): `discord` · `sleep` · `stun` · `nodraw` · `noskill` · `weak` · `fragile` · `spellburden` (ภาระเวท — ดูกล่องด้านล่าง) ·
`oblada` (สิ่งแปลกปลอม) · `hburn` (ลุกไหม้) · `hbleed` (เลือดไหล) · `invert` (ผกผัน) · `nohealing` · `manaSeal` · `chaa` (จั่ว 1 ครั้งได้ 2 ใบ) · `blind` (ตาบอด) ·
`poison` (พิษร้าย) · `decay` (ผุพัง เกราะไม่ฟื้น) · `stagger` (ชะงัก) · `promo` (เปิดแต้ม) · `energy` · `numb` (เหน็บชา)
· `SOFT_DEBUFF_STEP` (ล้างได้ทีละ 1): `curse` (คำสาป) · `shock` (ช็อต)
· ชื่อที่ยังค้างในรายการแต่ **ไม่มีผลในโค้ดแล้ว**: `manaLeech` · `manaRupture` · `drunk`

> ⚠️ **กติกาการมอบผลให้ผู้เล่นคนอื่นตอนต้นเทิร์น** — `tickBurn()`/`tickBleed()`/`tickPoison()`/`tickShock()` และการแจกไพ่ใบแรก
> ถูกเรียก **ในลูปต่อผู้เล่นของ `dealRound()`** ดังนั้นฮุคต้นเทิร์นที่แจกผล **ให้ผู้เล่นคนอื่น** ห้ามทำในลูปนั้น:
> คนที่ลูปยังวนไม่ถึงจะโดนผลในเทิร์นเดียวกัน ส่วนคนที่วนผ่านไปแล้วต้องรอเทิร์นถัดไป = **ผลไม่เท่ากันตามลำดับที่นั่ง**
> ให้จองไว้แล้วลงผลหลังลูปจบ (ตอนนี้ไม่มีฮุคตัวละครหลังลูปของ `dealRound` ต้องเพิ่มจุดเรียกเอง)
> — ฮุคในลูป (`onRoundStartTick` เช่นนกจาบยามเช้าของโอเบรอน) ลงผลกับ **ตัวผู้เล่นคนนั้นเอง** เท่านั้น
> · ถ้าฮุคใช้ `withEffectSource` อยู่ ต้องเก็บผู้มอบไว้แล้วคืน source ตอนลงผลด้วย ไม่งั้น `friendlyEffectBlocked` ในโหมดทีมจะไม่ทำงาน

**เลือดไหล (`hbleed`) — สถานะ Universal (patch 2.5)**
กลไกเหมือน `hburn` ทุกอย่าง: ดาเมจ 1 หน่วยต่อเทิร์น (เกราะก่อน) แล้วลดสแตคลง 1 ที่ `tickBleed()` ต้นเทิร์น (เรียกคู่กับ `tickBurn` ใน `dealRound`)
- ใส่สถานะผ่าน **`engine.applyBleed(p, n)`** เท่านั้น (เคารพ `resist` + เพดาน `HBLEED_MAX = 6` + ประทับ `statusAt`) — ห้ามเขียน `p.statuses.hbleed` ตรงๆ
- อยู่ใน `BASIC_DEBUFF_CLEAR` (ต้านสถานะล้างได้) และ `NO_TICK_STATUS` (ลูป `endTurn` ต้องไม่ลดซ้ำ)
- **ผลข้างเคียงที่ต่างจากลุกไหม้**: ระหว่างติดอยู่ การฟื้นพลังชีวิตเหลือครึ่ง (`bleedHealPenalty` ใน `healHp()`) — ฟื้น 1 หน่วยไม่ถูกลด
- ฮุครายตัวละคร (ไม่ต้องแก้ `_universal_status.js`): `hbleedImmune(p)` / `hbleedHeals(p)` / `hbleedLabel(p)` / `hbleedHarmless(p)`
  (`hbleedHarmless` คุมเฉพาะการลดครึ่งของ `healHp`) · ลุกไหม้มีชุดเดียวกัน `hburnImmune` / `hburnHeals` / `hburnLabel` — ตัวละครปัจจุบันไม่ได้ใช้
- **ลุกไหม้ใส่ผ่าน `engine.applyBurn(p, n)`** เหมือนกัน (เคารพ `resist` + ไม่มีเพดาน (`HBURN_MAX = Infinity` — ผู้ใช้ปลด 2026-11-24 · เดิม 6) + ประทับ `statusAt` · คืนจำนวนที่ติดเพิ่มจริง) — ไรโด ฮิคารุใช้ (คิงแพนด้อน · สโตเรี่ยม · ท่าไม้ตาย)

**ภาระเวท (`spellburden`) — กฎกลาง ห้าม bypass** (ตอนนี้ไม่มีตัวละครที่มอบ — ระบบยังอยู่และมีเทสต์)
ทุกแหล่งต้องเรียก **`engine.applySpellburden(p, turns)`** เท่านั้น (`_universal_status.js` → wrapper ใน `server/combat.js`)
ห้ามเขียน `p.statuses.spellburden` / `applyDebuff(p, "spellburden", ...)` ตรงๆ
- จำนวนสะสม **+1 ต่อครั้ง เพดาน `SPELLBURDEN_MAX = 2`** (เพิ่มราคาสกิลของเป้าหมายได้มากสุด 2 แต้ม)
- **ใช้ซ้ำใส่คนเดิมขณะสถานะยังติดอยู่ = ไม่ต่ออายุ** — `turns` ใช้เฉพาะตอนที่สถานะยังไม่ติด (ผ่าน `setTurnsNoRefresh()`) · `turns` เป็นของแต่ละแหล่งกำหนดเอง
- `resist` กันได้ทั้งก้อน (คืน `false`) · หมดอายุที่ `endTurn()` แล้วล้าง `statusAmt` ให้เอง (จำนวนไม่ค้าง)
- wrapper ใน `server/combat.js` กันเฉพาะ "เพื่อนร่วมทีม**คนอื่น**" ไม่กันการใส่ตัวเอง — สกิลที่แลกภาระเวทของตัวเองเป็นพลังต้องทำงานได้ในโหมดทีม
- เทสต์: [tests/spellburden.test.js](tests/spellburden.test.js)

- **ล้างดีบัฟ "ที่โดนล่าสุด"** `cleanseLatestDebuff(p)` (นกจาบยามเช้าของโอเบรอน): `applyBuff`/`applyDebuff`/`applyBleed` ประทับ `p.statusAt` ให้ทั้งบัฟและดีบัฟที่ล้างได้
  ดีบัฟที่เขียน `p.statuses` ตรงๆ ไม่มีตรา = ถือว่าเก่ากว่า · `SOFT_DEBUFF_STEP` ลดทีละ 1 ที่เหลือล้างทั้งก้อน
- `applyDebuff()` คืน `false` ถ้าโดน `resist` กัน (wrapper ใน `combat.js` คืน `false` ด้วยถ้าเป็นเพื่อนร่วมทีม) — `cleanseDebuffs` ล้าง `BASIC_DEBUFF_CLEAR` ทั้งหมด + `SOFT_DEBUFF_STEP` ทีละ 1
- **`evade` (หลบหลีก)**: ใส่ผ่าน `applyEvade(p, pct)` (`engine.applyEvade` · `applyBuff(p, "evade", …)` ก็ส่งต่อให้) — `p.statuses.evade` = 1 เทิร์นเสมอ · `p.statusAmt.evade` = % (ไม่ระบุ = 100)
  ไม่ซ้อน: ได้ซ้ำขณะติด = รีเฟรชเป็น 1 เทิร์น · % ใช้ค่ามากสุด · ทอยหลบทุกครั้งที่ถูกโจมตี (`strike`/`skillStrike`) ไม่มีอะไรถูกใช้หมด · หมดอายุที่ลูป `endTurn` ตามปกติ (จบเทิร์นที่ได้รับ เหมือนต้านสถานะ 1 เทิร์นจากไพ่ฟ้า)
- ตาบอด (`blind`) ทำงานที่ `buildStateFor()`: ผู้ชมที่ตาบอดไม่เห็นไพ่/แต้ม/เลือด/เกราะ/แต้มสกิลของทุกคน (ค่า `null` / `-1`)

---

## 8. คัตซีน / แปลงร่าง

- **เสียงฝั่ง client:** `audioPolicy.js` กำหนดลำดับคัตซีน/เสียงพากย์ → เพลงสกิล → เพลงช่วงโจมตี (`battle_phase`) → เพลงภูมิภาค ของทุกโหมด
  คัตซีนที่ถูกซ่อนจากผู้ชมไม่หยุดเพลงของผู้ชมคนนั้น · โหมดประหยัดเล่นเพลงต่อได้เมื่อข้ามวิดีโอ
  `playCutsceneVideo()` พักเพลงด้วย `suspendMusic()` จนกว่าจะออกจากคลิป และคืนเสียงหลัง autoplay บังคับปิดเสียงเมื่อผู้เล่นคลิก/กดแป้นพิมพ์
  เสียงพากย์ประกาศร่างต้องหยุดเมื่อออกจากฉาก · เสียงจบเทิร์นติดตามจาก PLAYING ผ่านคัตซีนถึง SUMMARY และเสียงโจมตีนับตาม `attack.id`
- **สัดส่วนผสมเสียง (`client/src/audio.js`):** ระดับ = ฐานตามชนิด × ค่าปรับรายไฟล์ × `masterGain()`
  ฐาน: เพลง `MUSIC_BASE` 0.75 (เดิม 0.5 — ผู้เล่นบอกว่าเบาไป) · เอฟเฟกต์/เสียงพากย์ `SFX_BASE` 1 · คลิก `CLICK_BASE` 0.55 · วีดีโอ `VIDEO_BASE` 1 (เพลงถูกพักระหว่างวีดีโอ)
  ลูปเสียงเฉพาะกิจ (`startLoopSfx`/`stopLoopSfx`) ใช้ฐานเพลง เพราะมันเล่นแทนเพลงประกอบ — ระหว่างนั้นใช้ "หรี่" (`musicDuck`) แทน `stopMusic()`
  (เอฟเฟกต์เพลงใน `App.jsx` สั่ง `playMusic()` ซ้ำทุกครั้งที่ state เปลี่ยน เพลงที่ถูก pause จะกลับมาเล่นเองในบรอดแคสต์ถัดไป)
  `LOUDNESS_GAIN` = ตารางค่าปรับรายไฟล์ (key = path) สร้างจากการวัด RMS แบบตัดช่วงเงียบ เป้า เพลง/เอฟเฟกต์ -14 · วีดีโอ -16 dBFS
  ค่าปรับลดได้อย่างเดียว (HTMLAudio `volume` เกิน 1 ไม่ได้) — ไฟล์ที่เบาเกินจึงถูกเข้ารหัสใหม่ให้ดังขึ้นที่ตัวไฟล์ (ต้นฉบับสำรองที่ R2 `_backup_audio/`)
  **ไฟล์เสียง/วีดีโอใหม่:** วัดความดังก่อนใส่ ถ้าดังกว่าเป้าให้เพิ่มลงตาราง ถ้าไม่อยู่ในตาราง = ไม่ลด
- **มาตรฐานไฟล์วีดีโอคัตซีน** (วีดีโอสตรีมจาก R2 ซึ่งเร็วแค่ ~1-5 Mbps และไม่คงที่ — ไฟล์บิตเรตสูงจะหยุดรอโหลดเป็นช่วงๆ = "กระตุก"):
  H.264 Main · yuv420p · ไม่เกิน 720p (แนวตั้งไม่เกิน 720 กว้าง) · CRF 23 เพดาน 3 Mbps · keyframe ทุก ~2 วิ ·
  **faststart (moov อยู่หน้าไฟล์ — ไม่งั้นเบราว์เซอร์ต้องดึงท้ายไฟล์ก่อนเริ่มเล่น)** · เสียง AAC
  ไฟล์ที่ได้จากแหล่งอื่นเกือบทั้งหมดไม่ผ่านเกณฑ์นี้ — ต้องแปลงก่อนอัป R2 ทุกครั้ง

- `TRANSFORMS` (`characters/_transforms.js`) = metadata ต่อ key: `{ img, video, title, label, seconds, music, voice, afterReveal, noIntro }`
  ตอนนี้มี: คลิปท่าไม้ตายของมุยมิ (`muimiUltimateFull`/`muimiUltimateShort`)
- `queueCutscene(p,key,onlyFor)` เข้าคิว (เล่นทุกครั้ง) · `triggerCutscene(p,key)` ครั้งแรกต่อเกมวีดีโอเต็ม ครั้งถัดไปแค่การ์ดแจ้งเตือน (`transformNotice` — ดู `p.cutsceneShown`)
  · key ที่ไม่มี `video` = แจ้งเตือนอย่างเดียว ไม่ตัดเข้า CUTSCENE
- `runCutsceneQueue(onDone)` (`server/cutscene.js`) — ตั้ง `gameState = "CUTSCENE"` เล่นเรียงทีละคลิป แล้วเรียก `onDone`
- `pausePlayingForCutscene(after)` — พักตาเดิน (เฟส ACTION) เล่นคิวให้จบ เรียก `after` (ผลที่ต้องเกิด **หลัง** วีดีโอ) แล้วกลับ PLAYING ด้วยเวลาที่เหลือ (ขั้นต่ำ 3 วิ)
  · `after` ทำงานนอกขอบเขต `effectSourceId` เดิมแล้ว — ต้องห่อ `withEffectSource` ซ้ำเอง
- **`onlyFor` (patch 2.8.1)** = array ของ `playerId` ที่เห็นคลิปนี้ · `buildStateFor(viewerId)` ส่ง `cutscene: null`
  ให้คนนอกลิสต์ (client วาดกระดานตามปกติแทน) แต่ **ทุกคนยังหยุดรอครบเวลาเดียวกัน** เกมจึงไม่หลุดซิงก์
  · `notifyTransform(p, key, onlyFor)` และ `engine.sfx(sound, onlyFor)` รับ `onlyFor` แบบเดียวกัน (ส่ง `io.to(id)` รายคน)
- **`noIntro`** ใน `TRANSFORMS` = ข้ามการ์ดเปิดตัว 950ms ของ client ไปเข้าวีดีโอเลย (คลิปที่สั้นกว่าการ์ดเปิดตัว)
  · `seconds` ของคลิปต้องตั้งให้พอดีความยาวจริง (วัดจาก mvhd แล้วปัดขึ้น) ไม่งั้นค้างเฟรมสุดท้าย/ตัดก่อนจบ
- `afterReveal: true` = ลูปใน `afterResolve()` ไล่หา **สถานะที่ชื่อตรงกับคีย์ TRANSFORMS** แล้วเล่นให้เอง (และ `voidUltimateOnBust` ลบสถานะนั้นถ้าเจ้าของไพ่แตก)
  · คลิปที่โค้ด **คิวเอง** ผ่าน `queueCutscene` ต้องเป็น `afterReveal: false` เสมอ ไม่งั้นเล่นซ้ำ 2 ครั้ง (ตอนนี้ทุกคีย์เป็น `false`)
- `p.transformAt = ++transformCounter` (`engine.nextTransformCounter()`) ใช้ตัดสินว่าเพลงสกิลของใครทับใคร เมื่อเปิดร่างพร้อมกัน
- โหมดประหยัด (client `lowQ`) ข้ามวีดีโอแต่ยัง **รอเวลาเท่าเดิม** เพื่อให้ทุกคนซิงก์กัน
- **การ์ดสกิลเด้ง** `skillFlash` (ไม่หยุดเกม) — `useSkill` ยิงให้สกิล `instant` · `payload.sound` = คีย์เสียงใน `client/src/audio.js`

---

## 9. เศรษฐกิจ + ร้านค้า

- **เหรียญ**: จบเทิร์น +1 ทุกคน (`GOLD_PER_TURN` + `Journey.goldBonus` ภูมิภาค 4 +1) · คนเดินลำดับแรก +1 (`GOLD_FIRST_BONUS`) · การ์ด King +10 · หน้าไหว้หลังหลอกของโอเบรอน +1 · เพดาน `goldCapOf(p)` = `GOLD_MAX` **100** (เดิม 30 — ผู้ใช้สั่ง 2026-11-08)
  - **ทุกการได้รับเหรียญต้องผ่าน `addGold(p, n)`** (`server/shop.js`, เปิดให้ hook ผ่าน `engine.addGold`) — จุดเดียวที่บังคับเพดานรายบุคคล
    · คืน **จำนวนที่เข้ากระเป๋าจริง** หลังตัดตามเพดาน · การเสียเหรียญ (ซื้อของ / วังวนน้ำ) หัก `p.gold` ตรง
- **ร้านค้าบนแผนที่** (GRID_PLAN §8.1) — ร้านเดียว: ร้านค้ามายา **ของครบทุกชนิด ชนิดละ 1 ช่อง ไม่ซ้ำ** (`shopCatalog()` → `openShop()` · ผู้ใช้สั่ง 2026-11-08) ตั้งที่ `match.shopPos`
  - `dealRound` → `maybeMoveShop()`: ยังไม่มีที่ตั้ง (เริ่มเกม / `placeOnBoard` เปลี่ยนภูมิภาคยกร้านออก) หรือครบ `SHOP_INTERVAL_TURNS` (6) นับจาก `shopOpenedRound`
    · ก่อกำเนิดใหม่ของ Echo เรียก `relocateShop()` ทันทีกลางเทิร์น (`shopOpenedRound` = เทิร์นนั้น → นับ 6 เทิร์นใหม่ ตรงกับภูมิภาคใหม่)
    → `relocateShop()` สุ่มจุดจาก `map.shopSpots` (`board.pickShopSpot`: ไม่ซ้ำจุดเดิม · ข้ามจุดที่มีคนยืน) + สุ่มจำนวนต่อช่องใหม่ · เทิร์น 1, 7, 13, 19 … (ตรงกับจังหวะเปลี่ยนภูมิภาค 7, 13, 19 … พอดี — ทั้งคู่ 6 เทิร์น)
  - ร้านกินช่อง: `action.boardBlocked()` ส่งให้ `reachable` (เดิน) และ `pushback` (ถอยชนร้าน = ชน −1)
  - ซื้อได้เมื่อ **ยืนติดร้าน** (`board.nearShop` ระยะ 1) ในตาตัวเอง · ซื้อแล้วเดินไม่ได้อีก (`lockMove`) · ซื้อหลายชิ้นได้
  - state: `shopPos` · `shopTurnsLeft` (ร้านอยู่จุดนี้อีกกี่เทิร์น รวมเทิร์นนี้ — บนจอเขียน "เหลือ N เทิร์น" · ตั้งใหม่ = "ปรากฏ" ห้ามใช้คำว่า "ย้าย") · `bagSlots`
  - **รายการสินค้า `shopCatalog()`** (ผู้ใช้สั่ง 2026-11-08 — ไม่สุ่มชนิดแล้ว): โชคลาภ · เปลี่ยนสีการ์ด · กรรไกรตัดไพ่ · เกราะ · ล้างสถานะ · ต้านสถานะ · รองเท้าวายุ · วงจรพลังงาน · ผลึกชีวิต · ผลึกเกราะ (10 ช่อง ตามลำดับนี้)
    · ที่สุ่มคือ **จำนวนที่ซื้อได้ต่อช่อง**: `openShop()` ตั้ง `stockBase` = สุ่ม `SHOP_STOCK_MIN`–`SHOP_STOCK_MAX` (2–5) + ตัวนับ `bought` · สต็อกเป็นของกลาง (ใครกดก่อนได้ก่อน)
    · `SHOP_WEIGHTS` / `SHOP_MAX_ITEMS` / `rollShopItem` **ลบแล้ว** (engine ส่งออก `shopCatalog` แทน) · ช่องเก่าไม่มี `stockBase` (snapshot) นับเป็น 1 ชิ้น · คบเพลิง Fodlan ยังซื้อได้ไม่จำกัด
    (ยาฟื้นแต้มสกิล `skillPoint` + `SHOP_SKILL_SIZES` **ถอดออกแล้ว** 2026-11-08 · ยาลดไพ่ที่ถอดไป 2026-10-08 **คืนมาเป็นกรรไกรตัดไพ่** 2026-11-08)
  - ราคา: เปลี่ยนสีการ์ด 5 · โชคลาภ 5 · กรรไกรตัดไพ่ 5 (`SHOP_CARD_CUT_PRICE`) · ต้านสถานะ 5 · ล้างสถานะ 3 (`SHOP_CLEANSE_PRICE`) · เกราะ 3 · รองเท้าวายุ 4 (`SHOP_WIND_BOOTS_PRICE`) ·
    วงจรพลังงาน 15 (`SHOP_BATTERY_PRICE`) · ผลึกชีวิต 15 (`SHOP_LIFE_CRYSTAL_PRICE`) · ผลึกเกราะ 15 (`SHOP_ARMOR_CRYSTAL_PRICE`)
  - client: หน้าต่างร้านแสดง "เหลือ x/y" (`stock`/`stockMax`) ทุกช่อง · ช่องที่ `closed` แสดง "ปิดขาย"
  - **ไอเทมช่วงจั่วไพ่** (ผู้ใช้สั่ง 2026-10-18 · เปิดจากกระเป๋า 2026-11-08): ยาโชคลาภ / ยาเปลี่ยนสีการ์ด / กรรไกรตัดไพ่ ใช้ผ่าน socket `useDrawItem {uid, cardIndex, color}` → `shop.useDrawItem`
    · เงื่อนไข: `PLAYING` · ยังไม่กด "พอ" (`!p.locked` — สตั้น/หลับไหลล็อกอยู่แล้ว) · `Duo.inGame` (ระบบคู่ = เจ้าของ กระเป๋าใช้ร่วม) · ไม่ล็อกการเดิน
    · โชคลาภ +`SHOP_FORTUNE_AMOUNT` (เต็ม `FORTUNE_MAX` = ไม่เสียของ) · เปลี่ยนสี: การ์ดเลขเท่านั้น สีต้องต่างจากเดิม → `checkBlueTrigger`
    · กรรไกรตัดไพ่: ตัดไพ่ใบล่าสุดในมือ คืนเข้า `centralDeck` → คิด `busted` ใหม่ (`cardDeck.bustedOf` — แตกแล้วกลับมาไม่แตกได้) · มือว่าง = ไม่เสียของ
    · `useInventoryItem` (ตาเดิน) ไม่รับสามชนิดนี้ · client: ช่วงจั่ว (ก่อนกดพอ) HUD ขวาแสดงปุ่มกระเป๋า (`BagButton`) → `BagScreen` เปิดปุ่ม "ใช้" เฉพาะ `DRAW_ITEM_TYPES` (`data/shop.js`) · ของอื่นใช้ได้เฉพาะตาเดิน
      · props `draw` ({fortuneFull, hasNumber, cardCount} หรือ null) + `onDrawUse(item)` · ยาเปลี่ยนสีการ์ด = ปิดกระเป๋าแล้วเข้าโหมดเลือกการ์ด → เลือกสีบนมือ (ของเดิม)
      · หกเหลี่ยม 2 ก้อน `DrawItems` ข้างปุ่มจั่ว/พอ + CSS `.ddi*` **ลบแล้ว** (2026-11-08)
      · `BagButton` + `AttackButton` (`hud/HudPhases.jsx` · สไตล์ ORDEAL CALL ขาว 2026-11-08): กระเป๋า = แถบซ้ายม่วง · ตราหกเหลี่ยมรูปกระเป๋าหนัง · ชี้ = ฝาเปิดไอเทมกางออก · หกเหลี่ยม 5 จุด = ช่องที่ใช้ (เต็ม = แดง) · เรืองแสงเมื่อมีของใช้ได้ตอนนี้ —
        ใช้ใน draw dock / ช่องคำสั่งตาเรา / ตาคนอื่น · โจมตี = แถบซ้ายแดง · ตราดาบไขว้ · ป้ายจำนวนเป้า · ไม่มีเป้า = จาง
  - **ยาต้านสถานะ** = ต้านสถานะผิดปกติ `SHOP_RESIST_TURNS` = **2 เทิร์น** (เดิม 1 — ผู้ใช้สั่ง 2026-11-08)
  - **ยาล้างสถานะ** (`cleanse` · ตาเดิน): `cleanseDebuffs(p)` (`_universal_status.js` — ล้างดีบัฟพื้นฐาน · คำสาป/ช็อตลด 1 ขั้น) · ไม่มีดีบัฟ = ใช้ไม่ได้ ของไม่หาย
  - **วงจรพลังงาน** (`battery` · ของถาวรในกระเป๋า): `it.charge` (ซื้อมา 0) · จบเทิร์น `shop.chargeBatteries()` (เรียกใน `phases/endTurn.js` ต่อจากเหรียญ) +`BATTERY_REGEN` 1 ต่อถัง เพดาน `BATTERY_MAX` 5 · วน `Duo.cardHolders()` = กระเป๋าร่วมของระบบคู่ชาร์จครั้งเดียว
    · ตาเดิน: `useInventoryItem(id, uid, { amount })` ถอน min(amount, charge, ความจุ − แต้มที่มี) ผ่าน `combat.addSkill(p, n, "item")` · เช็ค `skillGainBlocked` (ฮุค `blocksSkillGain`) · ล็อกการเดินเหมือนไอเทมอื่น · ถังอยู่ในกระเป๋าต่อ · ถอนได้ 0 = ไม่มีผล
    · client: `BagScreen` มีตัวเลือกจำนวน − n + ข้างปุ่มใช้
  - **ผลึกชีวิต** (`lifeCrystal` · ตาเดิน · ผู้ใช้สั่ง 2026-11-08): `p.crystalHp` +1 (พลังชีวิตสูงสุด +1 ถาวรทั้งแมตช์ — บวกใน `combat.maxHpOf`) แล้ว `healHp(p, 1)` (เคารพห้ามฟื้น)
  - **ผลึกเกราะ** (`armorCrystal` · ตาเดิน): `p.crystalArmor` +1 (บวกใน `combat.maxArmorOf`) แล้ว `healArmor(p, 1)` · ผลึกทั้งสองซ้อนได้ · ล้างใน `resetCombat`
  - **รองเท้าวายุ** (`windBoots` · ตาเดิน): `match.action.movBonus += WIND_BOOTS_MOV` (2) (+`movLeft` ด้วยถ้าตั้งไว้ — ระบบคู่) · `action.movOf` บวก `movBonus` หลังหักโทษทั้งหมด ·
    **ไม่ล็อกการเดิน** (ใส่แล้วเดินต่อได้ · ใส่ซ้ำในตาเดียวซ้อนได้) · ล็อกการเดินแล้ว / เดินต่อหลังจบตา (`canto`) = ใช้ไม่ได้ ของไม่หาย
  - ของฟรีทุ่งดอกไม้ (`journeyGiftItem` · ราคาไม่เกิน 5): เกราะ / ล้างสถานะ / กรรไกรตัดไพ่ / เปลี่ยนสีการ์ด / โชคลาภ / ต้านสถานะ
  - ผลของการเดินทางต่อร้าน **คิดใหม่ทุกต้นเทิร์น** ที่ `refreshShopForJourney()` (ร้านค้างข้ามช่วงกลางวัน/กลางคืน): ดูข้อ 10.1
    · ทุกช่อง: `stockMax = stockBase + Journey.shopStockBonus(engine)` · `stock = stockMax − bought` · `closed = Journey.shopClosed(engine, it)` · `sold = closed || stock <= 0`
  - ซื้อ: ใครกดก่อนได้ก่อน · หลับไหลซื้อไม่ได้ · ช่องนับ `bought` แล้วคิด `stock`/`sold` ใหม่ (ปิดขาย/หมดช่อง = ซื้อไม่ได้)
- ซื้อแล้วเข้า `p.inventory` (หายทุกแมตช์ใหม่) → ใช้ผ่าน `useInventoryItem()` (socket ห่อ `withEffectSource` ให้แล้ว) · ใช้ได้เฉพาะตาตัวเอง · ใช้แล้วเดินไม่ได้อีก
- **กระเป๋า `BAG_SLOTS` = 5 ช่อง** — ทุกชิ้นกิน 1 ช่อง · เต็ม = ซื้อไม่ได้ / `grantInventoryItem` คืน null (ของฟรีทุ่งดอกไม้หลุด) /
  socket `dropItem {uid}` ทิ้งได้เฉพาะตาตัวเอง ไม่นับเป็นการใช้ (ยังเดินได้)
- เกราะ Mark 42 และปืนหน่วย GUTS Select + กระสุน **ถอดออกจากเกมแล้ว** (ผู้ใช้สั่ง 2026-11-08 — เตรียมทำร้านค้าใหม่)
- เทสต์: ร้านค้า [tests/shop.test.js](tests/shop.test.js) · ร้านบนแผนที่/กระเป๋า [tests/shop-board.test.js](tests/shop-board.test.js)

---

## 10. กลางวัน/กลางคืน

- สลับทุก **3 เทิร์น** (`CYCLE_TURNS` · เดิม 5 — ผู้ใช้สั่งลด 2026-10-09) เริ่มเกมเป็นกลางวัน: วัน 1–3 · คืน 4–6 · วัน 7–9 … — `isNightRound(n)` (`server/dayNight.js`) · แบนเนอร์บอกทั้งสนามเมื่อช่วงเวลาเปลี่ยน
- **ทุกโหมดที่เหลือ (ffa/duo/trio) มีการเดินทาง** → ผลของภูมิภาค **แทน** กฎวัน/คืนเดิมทั้งหมด (ข้อ 10.1)
  กฎเดิมยังอยู่ในโค้ดเป็นค่า fallback เมื่อ `Journey.active()` เป็น false (ตอนนี้ไม่มีโหมดไหนเข้าทางนั้น):
  กลางวัน = จบเทิร์นแต้มสกิล +1 เฉพาะเช้าที่ 2, 4, 6, … (`morningBonusActive`) · กลางคืน = สุ่ม basic/secondary ของแต่ละคนแพงขึ้น +1 (`p.nightTaxTier`)
- **เกราะฟื้น +1 ทุกเทิร์นเลขคู่** เหมือนกันทั้งวัน/คืน (บล็อกโดย `decay`) — ภูมิภาค 5-7 ฟื้นทุกเทิร์น (`Journey.armorRegenDue`)
- **เวลาโลก** `engine.worldRound` = `roundNumber` (ตัวละครอ่านวัน/คืนผ่าน `engine.isNightRound(engine.worldRound)`)
- `cycleShift` = ตัวเลื่อนวงจรทั้งเกม (`engine.setCycleShift` ใช้ในเทสต์) — ถ้าจะเลื่อนวงจร **ต้องคำนวณใหม่ตรงๆ ห้ามบวกสะสม** (บวกคงที่ทำให้เกิดวันแทรกกลางคืนสั้นๆ)
  · ก่อกำเนิดใหม่ของ Echo ตั้ง `cycleShift = เวลาโลก − 1` (เทิร์นที่ใช้ท่า = กลางวันแรก) · รีเซ็ตเป็น 0 ใน `startMatch()`/`backToLobby()`

### 10.1 การเดินทาง 7 ภูมิภาค (ffa / duo / trio)

โมดูลกลาง [characters/_journey.js](characters/_journey.js) (require ตรง — ไม่ใช่ตัวละคร) · เทสต์ [tests/journey.test.js](tests/journey.test.js)
- `Journey.active(engine)` = `gameMode` เป็น ffa/duo/trio (ทุกโหมดที่มีตอนนี้)
- ภูมิภาคเปลี่ยนทุก `AREA_TURNS` = 6 เทิร์น (= กลางวัน 3 + กลางคืน 3 พอดี · ผู้ใช้สั่ง 2026-10-09 — เดิม 5 ทำให้ย้ายกลางรอบวัน/คืน): ภูมิภาคใหม่เริ่มเทิร์น 7, 13, 19, … ไปจนจบเกม
  **ลำดับสุ่ม (ผู้ใช้สั่ง 2026-10-09)**: เทิร์น 1–6 = ภูมิภาค I เสมอ (ฐาน) · ทุกครั้งที่ข้าม `Journey.pickNextArea(from)` สุ่มจาก II–VII ไม่ซ้ำภูมิภาคที่อยู่ (ไม่กลับ I · ไม่มีภูมิภาคถาวร)
  state: `match.journeyArea` (ภูมิภาคปัจจุบัน — อ่านผ่าน `Journey.areaNow(engine)` / `engine.journeyArea`) + `match.journeyRoute` (ที่ผ่านมาตามลำดับ) · ตั้งใน `startMatch()`/`backToLobby()` · ข้ามใน `maybeJourneyAdvance()` เมื่อ `Journey.legEnds(round, match.legStart)`
  **`match.legStart`** (`engine.legStart` · ค่าเริ่ม 1 · รีเซ็ตใน `startMatch()`/`backToLobby()`) = เวลาโลกที่ภูมิภาคปัจจุบันเริ่มนับ — `legEnds(round, legStart)` = `(round − legStart + 1) % AREA_TURNS === 0` ·
  `turnInArea(round, legStart)` → `publicInfo.turnsLeft` (HUD) · นับจาก `roundNumber` · ข้ามภูมิภาคปกติไม่ต้องแตะ legStart (นับ modulo ต่อเนื่อง)
  · **ก่อกำเนิดใหม่ (ท่าไม้ตาย Echo)** เริ่มภูมิภาคใหม่กลางเทิร์น: `legStart = เวลาโลก` + `cycleShift = เวลาโลก − 1` + `relocateShop()` → เทิร์นที่ใช้ = เทิร์นที่ 1 (กลางวัน) อยู่ครบ 6 เทิร์น ·
    ใช้ในเทิร์นที่เคยเป็นเทิร์นสุดท้าย (6, 12, …) ไม่ข้ามภูมิภาคซ้ำตอนจบเทิร์น (legEnds นับจาก legStart ใหม่แล้ว)
  เทสต์ตั้งภูมิภาคเองด้วย `engine.setJourneyArea(n)` (เลขเทิร์นไม่บอกภูมิภาคแล้ว)
  กลางวัน/กลางคืนอ่านจาก `isNightRound()` — ทุกภูมิภาคเริ่มด้วยกลางวัน 3 เทิร์นแล้วกลางคืน 3 เทิร์น
  · client: `JOURNEY_TURNS_PER_AREA` ใน `client/src/journey/areas.js` ต้องตรง `AREA_TURNS` (ป้ายเส้นทางหน้าเลือกโหมด `ModeVote.jsx`: I = เทิร์น 1–6 · อื่น = สุ่ม)
- ผลของภูมิภาค **แทน** กฎวัน/คืนเดิม: `Journey.nightTaxOn()` (เหลือแค่ภูมิภาค 1 กลางคืน) · `Journey.skillBonus()` (1 กลางวันเทิร์นคู่ / 7 ทุกเทิร์น)
- จุดเสียบใน engine (ชื่อฟังก์ชันใน `_journey.js` → ที่เรียก):
  `skillTax` → `useSkill()` **และ** `showCost()` ใน `buildStateFor` (ต้องคิดเหมือนกัน — สกิลราคา 0 ไม่โดน) ·
  `skillMisses`/`skillRefund` → `useSkill()` ถัดจากด่านเหน็บชา (พลาด = คืนแต้ม+การ์ดราชินี แต่เสียโควตาเทิร์น · แม่นยำ = ไม่พลาด) ·
  `tryAttackMiss` → `strike()` หลังเนตรมณะ (แม่นยำเจาะได้) · `attackBonus` → `computeAttackBase()` (ungated) ·
  `applyCrit` → `strike()` หลังตัวปรับดาเมจทุกตัว (`extraPct` เผื่ออัตราคริจากแหล่งอื่น — ทอยครั้งเดียว ×2 ไม่คูณซ้อน · ตัวละครที่มีระบบคริเองอ่าน `engine.critBonusFor(p)`) ·
  `dotBonus` → `engine.journeyDotBonus()` ใน tick ลุกไหม้/เลือดไหล/พิษร้าย ·
  `shopStockBonus` (ทุ่งดอกไม้ กลางคืน +`MEADOW_NIGHT_STOCK` 2 ต่อช่อง) / `shopClosed` (คลื่นวงวนน้ำ กลางวัน: ของราคาต่ำกว่า `WHIRL_SHOP_MIN_PRICE` 5 ปิดขาย — ไม่สุ่มใหม่แล้ว) → `refreshShopForJourney()` ·
    (2026-11-08 แทน `filterShopRoll`/`shopStock` เดิมที่ลบแล้ว · ปรับตามร้านแบบรายการตายตัว — Claude ตัดสิน) ·
  `goldBonus` + `onEndTurn` → `endTurn()` (หลังลูปลดเทิร์นสถานะ ก่อนกวาดคนตาย — สตั้น/ผุพังที่ติดจึงมีผลเต็มเทิร์นหน้า) · `armorRegenDue` → `dealRound()` ·
  `journeyGiftItem` (ทุ่งดอกไม้ กลางวัน) → `grantInventoryItem`
- ความเสียหายจากสนาม (`fieldDamage`) ลดเกราะก่อน + ท่อตายชุดเดียวกับพิษร้าย และตั้ง `_statusDamage`
- **ฉากเดินทาง** (5.1: บนลูกโลก — `client/src/oc/intro/MatchIntro.jsx` เปิดแมตช์+ดิ่ง, `RegionTravel.jsx` เปลี่ยนภูมิภาค): server พักเฟส CUTSCENE (ไม่มีคลิป) — `journeyScene` `{ seq, active, mode, area, fromArea, route }` (`route` = ภูมิภาคที่ผ่านมาก่อนปลายทาง — ฉากวาดเส้นทางเก่าค้างไว้)
  · `start` = ต่อท้าย `gameIntroHoldSeconds()` ใน `startMatch()` (+`JOURNEY_START_SECONDS` 6 — client ดิ่งต่อจากฉากเปิดตัวที่ `onOutro`) · `advance` = `maybeJourneyAdvance()` ใน `server/phases/endTurn.js`
  ก่อนเทิร์นแรกของภูมิภาคใหม่ (+`JOURNEY_ADVANCE_SECONDS` 9) · เทสต์ที่ต้องการเทิร์น 1 ทันทีตั้ง env `JOURNEY_START_SECONDS=0`
  · `rebirth` = ท่าไม้ตาย Echo ก่อกำเนิดใหม่ (`journeyRebirth()` ใน `server/phases/endTurn.js` — เรียกจาก `applyInstantSkill` ผ่าน `engine.journeyRebirth(p, impact)`):
    สุ่ม `to` ไว้ก่อน → `journeyScene = { seq, active: true, mode: "rebirth", area: to, fromArea, route: [...journeyRoute], casterId }` · CUTSCENE `REBIRTH_SECONDS` 18 ·
    **ระหว่างฉาก `journeyArea`/กระดานยังเป็นภูมิภาคเดิม** (`publicInfo` ไม่นับ rebirth เป็น advance · client ไม่เปิด `RegionTravel` ให้ mode นี้) ·
    หมดเวลา: `impact()` (ศัตรูเสีย 2 ในนามของ Echo) → ศัตรูหมด = `gameOver()` ไม่เปลี่ยนภูมิภาค → ไม่งั้น `journeyArea`/route → `placeOnBoard(to)` → `legStart`/`cycleShift`/`relocateShop()` → `active = false` → `finishActor()`
    (`useSkill` เห็นเฟส CUTSCENE หลังผลสกิลแล้วแค่บรอดแคสต์)
  · `RegionTravel` (≈8.4 วิ): ซูมออก → **สุ่ม** (หมุด II–VII ยกเว้นต้นทางติดไฟสลับ ช้าลงจนล็อกปลายทาง · ป้ายเลขโรมัน+ชื่อสลับตาม · โลกเอียงตามหมุด · เส้นประเส้นทางโผล่หลังล็อกเท่านั้น) → เส้นวิ่งไปปลายทาง → ดิ่งลง
  · `state.journey` (`Journey.publicInfo`) ระหว่างฉาก advance แสดงภูมิภาค **ปลายทาง** แล้ว (ฉากหลัง/เพลงเปลี่ยนใต้ฉากเดินทาง)
- เพลง: `journey_<area>_<day|night>` ใน `client/src/audio.js` (5.1 เลิกใช้เพลง `journey_map` ระหว่างฉากเดินทาง — เล่นเพลงภูมิภาคปลายทางทันที · เปิดแมตช์ยังเป็น `lobby5`) — ไฟล์อยู่ `client/public/journey/` (R2)

---

## 11. ~~Overload Force~~ (ถอดออกแล้ว)

ผู้ใช้สั่งถอดออกทั้งระบบ (2026-10-08) — แต้มเสมอกันแค่สุ่มลำดับเดิน (§3) · **ห้ามใส่กลับ** · ไม่มีสแนปช็อตย้อนเทิร์นแล้ว
(โฟลเดอร์สื่อ `/overload_force` ยังอยู่เพราะเพลงท่าไม้ตายมุยมิ `overload_force_theme.mp3` อยู่ในนั้น)

## 12. โหมดทีม

`gameMode`: `ffa` | `duo` (2 คน/ทีม) | `trio` (3 คน/ทีม) | `pending` (ระหว่างโหวต)
- โหวตเลือกโหมด → duo/trio สุ่มทีม A/B/C ให้ (`randomTeams`) → `startMatch()` ทันที (ไม่มีหน้าเลือกทีมแล้ว)
- `validGameMode`: ffa ≥ 1 คน · duo จำนวนคู่ ≥ 4 · trio 6 คนเป๊ะ — มี 7 คนในห้องจึงเหลือแค่ ffa
- `sameTeam(a,b)` กันเลือกเป็นเป้าโจมตี · `friendlyEffectBlocked(target)` กันเอฟเฟกต์ลบใส่พวกเดียวกัน (อิงต้นตอ `effectSourceId`)
- `isAlly(a,b)` (`server/lobby.js`) = "พวกเดียวกัน" สำหรับการมอบผลดี (ม่านแห่งราตรีของโอเบรอน) และ `teamReveal` (เพื่อนร่วมทีมเห็นแต้มกันตลอดใน `buildStateFor`)
- `withEffectSource(source, fn)` ตั้ง `effectSourceId` ให้ระบบรู้ว่าใครเป็นต้นตอ — **handler ที่ก่อเอฟเฟกต์ต้องห่อด้วยตัวนี้** ไม่งั้น friendly-fire check พัง (ดู [tests/team-friendly-fire.test.js](tests/team-friendly-fire.test.js))
  · `useSkill`/`doAttack` ห่อให้เอง · socket `useInventoryItem` ห่อที่ handler
- ชนะเมื่อเหลือทีมเดียว (`remainingTeamWinInfo` เรียกจาก `gameOver()` ใน `server/phases/endTurn.js`) · ffa เหลือคนสุดท้าย (หรือไม่เหลือใคร = เสมอ)

---

## 13. Socket protocol

**Client → Server** — event ระหว่างเกมผ่าน `onPlayerEvent()` (try/catch + rate-limit ต่อ event + แปลง socket เป็น `playerId`) ·
event ก่อนเข้าห้อง/การเชื่อมต่อใช้ `safeOn()` ตรงพร้อมโควตาของตัวเอง
```
safeOn:        reconnectSession {sessionToken}   reserve {position}   join {name,position,characterId,color}   leave   disconnect
ห้องรอ:        startGame   toggleReady   selectGameMode {mode}   modeBackToLobby   teamBackToMode
               chooseTeam {teamId}   confirmTeam {confirmed}   lobbyEmote {emoji,dir}
จั่วไพ่:        hit   lock
ตาเดิน:        move {x,y}   undoMove   attack {targetId}   endAction (รอ)   useSkill {tier,targets,dir}
               buyShopItem {itemId}   useInventoryItem {uid,targetId,amount}   dropItem {uid}
               (ทั้งหมดผ่านด่าน action.canAct — ตาของตัวเองเท่านั้น)
               qteKey {key}   qteTimeout
จบเกม:         backToLobby
```

**Server → Client**

| event | เนื้อหา |
|---|---|
| `state` | **snapshot ทั้งเกม ต่อผู้ชมแต่ละคน** — `buildStateFor(viewerId)` (`server/view.js`) ซ่อนไพ่/แต้มคนอื่นตอน PLAYING · กระดาน: `board` (แผนที่ภูมิภาค + `special`/`flow`/`healKind`), `turnOrder`, `actorId`, `action` {from,moved,locked,path}, `forecast` (คนที่กำลังเดิน: {[id]:{dmg,back,hit,crit,backHit,backCrit}} — hit/crit เป็น % จาก `estimateHitOn`/`estimateCritOf`), `shopPos`, `shopTurnsLeft`, `bagSlots`, ต่อผู้เล่น `pos`/`mov`/`baseMov`/`range` |
| `tick` | ตัวเลขเวลาที่เหลือทุกวินาที (state ตัวเต็มส่งทุก `RESYNC_EVERY` วิ) |
| `roster` / `positions` / `takenChars` | หน้า setup/lobby (ส่งตอนเชื่อมต่อ + `broadcastPositions()`) |
| `joined` / `reconnected` / `sessionExpired` / `sessionInUse` | session (`sessionToken`) |
| `positionTaken` / `full` / `inProgress` / `characterTaken` | ปฏิเสธการ `join` |
| `rateLimited` | ยิง event เกินโควตา (แจ้งครั้งแรกที่เกิน) |
| `skillFlash` | การ์ดสกิลเด้งบนกระดาน (ไม่หยุดเกม) |
| `transformNotice` | แจ้งแปลงร่าง/ใช้ท่าซ้ำ (ครั้งที่ 2+) |
| `sfx` | เสียงสั้นๆ (`engine.sfx`) |
| `lobbyEmote` | อีโมตบนลูกโลกในห้องรอ |

- ไม่มีระบบห้อง — **เกมเดียวทั้งเซิร์ฟเวอร์**, สูงสุด 7 คน (patch 2.8)
  - `POSITION_COLORS` มี 7 คีย์ = ที่นั่ง 1-7 (`POSITIONS` ฝั่ง client ตรงกัน)
- `playerId` แยกจาก `socket.id` → รีคอนเนกต์กลับมาเป็นคนเดิมได้ · ระหว่างแมตช์ผู้เล่นที่หลุดถูกพักไว้ไม่มีกำหนด ·
  ในห้องรอ/ก่อนเริ่มเกม ถูกลบเมื่อครบ `RECONNECT_GRACE_MS` (60s) · มีคนออกหรือหลุดก่อนเริ่มเกม = ย้อนกลับห้องรอ (`resetPregameFlowToLobby`)
- `buildStateFor` เป็นจุดเดียวที่ตัดสินว่าอะไรถูกซ่อน — เพิ่มฟิลด์ลับต้องระวังที่นี่ (`mine` = ของเจ้าตัวเท่านั้น)

---

## 14. Contract ของ character hook

```js
// characters/<id>.js
module.exports = {
  id: "<characterId>",                     // ต้องตรงกับ id ใน characters.js

  // ---- ฮุคกลาง: engine เรียกให้ทุกตัวละครอัตโนมัติถ้ามี (ไม่ต้องแก้ server/) ----
  canUseSkill(engine, p, tier, targets, opts) { return true; },  // ด่านก่อนหักแต้ม (useSkill) · opts = ตัวเลือกจาก client (ฮิคารุ: opts.form)
  ignoresTurnQuota(p, tier) { return false; },                   // กดได้แม้ใช้โควตาเทิร์นไปแล้ว
  skipsTurnQuota(p, tier) { return false; },                     // กดแล้วไม่กินโควตาเทิร์น
  endsTurn(engine, p, tier, opts) { return false; },             // ใช้แล้วจบตาเดินทันที (หลังผล/คลิปจบ) — ตีปกติ/ไอเทม/สกิลต่อไม่ได้
  applyInstantSkill(engine, p, tier, targets, opts) { return ""; }, // ลงผลสกิล — คืนข้อความต่อท้ายป้าย skillFlash · opts.dir = ทิศของสกิล line
  skillCost(p, tier, base) { return base; },                     // ราคาที่เปลี่ยนตามสถานะ (useSkill + ป้ายราคาใน buildStateFor ใช้ตัวเดียวกัน)
  silentFlash(p, tier) { return false; },                        // true = ไม่ขึ้นป้าย skillFlash กลาง / ไม่บันทึก roundSkills
  maxHp(p) {}, maxArmor(p, base) {},                             // เลือด/เกราะสูงสุดเฉพาะตัว (ไม่มี = MAX_HP 7 / MAX_ARMOR 3 · base = MAX_ARMOR)
  onArmorLost(engine, p) {},                                     // เกราะลด 1 หน่วย (combat.loseArmor — ทุกทางที่ทำเกราะลด · ฮิคารุ: ฟื้นพลังชีวิต 1)
  preventDeath(engine, p) { return false; },                     // true = ไม่ตาย (combat.instantDeath — ทุกทางที่ตาย ยกเว้น force · ฮุคตั้งเลือดใหม่เอง · กิระ: อัฐิราชาฟื้นพลังชีวิต 1)
  stealthed(p) { return false; },                                // ล่องหน — ศัตรูมองไม่เห็น (server/visibility.js)
  onReveal(engine, p, kind) {},                                  // "act" ตัวเองโจมตี · "hit" อยู่ในสกิลโจมตีพื้นที่ · "bump" ถูกเดินชน
  logCut(p, round) { return 0; },                                // index บันทึกที่ปรากฏตัว — บรรทัดก่อนหน้าที่มีชื่อซ่อนจากศัตรู
  publicState(engine, p, viewer) {},                             // ข้อมูลเฉพาะตัว → state.players[].sliver (ตอนนี้เฉพาะนักบินปริศนา)
  skillSound(p, tier) { return null; },                          // คีย์เสียงของป้าย skillFlash
  skillLocks(engine, p) { return undefined; },                   // ล็อก/คูลดาวน์รายช่อง → state.players[].skillLocks
  displayImg(p) { return null; },                                // ภาพบนสนาม (null = ภาพประจำตัว)
  damageBonus(engine, attacker, target, ctx) { return 0; },      // บวกพลังโจมตี (computeAttackBase) — ห้ามแก้ state
  attackBaseOverride(engine, attacker, target, ctx) { return 1; }, // แทนที่พลังโจมตีฐาน
  adjustIncomingDamage(engine, p, n, isNormalAttack, kind) { return n; }, // ปรับดาเมจขาเข้า (ไม่รวม damageSoft)
  onQteDone(engine, p, ok, qte) {},                              // ผล QTE (tag = id ตัวละคร)
  skillPub(p, tier) { return null; },                            // ฟิลด์ที่ทับบนปุ่มสกิล (ชื่อ/รูปตามสถานะ) — buildStateFor
  range(p) { return null; }, mov(p) { return null; },            // ระยะตี/เดินตามสถานะ (null = ค่าใน characters.js)
  critPct(p) { return 0; },                                      // อัตราคริเฉพาะตัว (%) ของตีปกติ — รวมกับคริสนามแล้วทอยครั้งเดียว
  attackSound(p) {}, attackBeam(p) { return 0; }, attackBeamTone(p) { return null; }, attackHitFx(p) { return null; },
                                                                 // ฉากตีปกติ: เสียง · ลำแสง (ยาว/สี "blue") · เอฟเฟกต์ปะทะ ("mythSlash") → การ์ดฉากตี
  attackTailSound(p) { return null; },                           // เสียงต่อท้ายเสียงตี { key, after (ms หลังปะทะ) } → การ์ด byTailSound · หลบพ้นไม่เล่น (โซระ Fire Frame: ไฟลุก)
  attackFxNames(attacker, atkCtx) { return []; },                // ป้ายโบนัสใต้ฉากตี (อ่าน ctx ที่ damageBonus ใส่ไว้)
  afterBoardAttack(engine, attacker, target, res) { return null; }, // ฟังก์ชันที่ทำหลังฉากตีจบ ก่อนจบตา (โซระ ปืน: ดึงเป้า)
  attackLane(p) { return false; },                               // ตีปกติแนวตรงจากขอบตัว — ทุกศัตรูในแนวโดน · "face" = ช่องติดตัวทั้งด้าน (action.lanes · ฮิคารุ: แบล็คคิง / กิงกะ)
  onStrikeLanded(engine, attacker, target, { counter }) { return []; }, // ตีปกติลง (รวมทุกคนในแนว) → ชื่อป้ายในฉากตี (ฮิคารุ: ติดสถานะตามร่าง)
  attackStyle(p, dist) { return null; },                         // ท่าตีบนกระดาน → การ์ดฉากตี byStyle (Echo: echo/hair/rock · ฮิคารุ: hk*)
  skillArea(p, tier, area) { return area; },                     // พื้นที่สกิลตามสถานะ (useSkill + ปุ่มใช้ตัวเดียวกัน)
  ownsAreaHit(p, tier, opts) { return false; },                  // true = useSkill ไม่ลงผลพื้นที่ hostile ทั้งแนว (พุ่มหญ้า/ล่องหน/หนาม) — ตัวละครเรียก skills.hitArea(p, tiles, ids) เองกับช่องที่โดนจริง (โซระ ท่าไม้ตาย)
  keepsMove(engine, p, tier) { return false; },                  // true = ใช้สกิลนี้แล้วยังเดินได้ (ไม่ lockMove — Ice Spike ก่อนเดิน)
  onActorStart(engine, p) {},                                    // ต้นตาเดินของ p (nextActor — ก่อนเช็คสตั้น · ท่าที่ "ออกผลตาเดินถัดไป")
  afterWalk(engine, p, tiles, ctx) { return []; },               // หลังเดิน/ไถล (tiles = ทุกช่องที่ผ่านจากจุดเริ่มตา — เรียกใหม่ทุกครั้งที่เดิน/ก้าว หลังถอดผลเดิมแล้ว) → บันทึกไว้ย้อน (Ice.layIce) · ctx = เหตุการณ์ iceFx
  onDamageTaken(engine, p, n) {},                                // เสียพลังชีวิต/เกราะ/เลือดชั่วคราว 1 หน่วย (combat.loseHp/loseArmor)
  onSlide(engine, p, n, ctx) {}, slideStrike(engine, p, u, n, ctx) {}, ownSpike(engine, p, ctx) { return 0; },
                                                                 // ระบบไถล (server/ice.js §19): ไถลเสร็จ · ไถลชนศัตรู (ลงดาเมจเอง) · ชนหนามตัวเอง (คืนแต้มที่ได้)
  // hburnImmune / hburnHeals / hburnLabel · hbleedImmune / hbleedHeals / hbleedLabel / hbleedHarmless (ข้อ 7)
  // ---- ออร่า/ระบบกลางของยูนะ (§21) — ถูกถามกับ "ทุกคน" จากทุกโมดูล: ฮุคต้องเช็คเองว่าเกี่ยวกับใคร ----
  auraAtk(engine, attacker) { return null; },        // { amount, name, img } พลังโจมตีจากออร่า (computeAttackBase · ป้ายฉากตี)
  auraAccurate(p) { return false; },                 // "แม่นยำ" จากออร่า (_universal_status.accurateActive — ลงทะเบียนใน characters/index.js)
  auraIncoming(engine, p, n) { return 0; },          // ส่วนต่างดาเมจที่ p ได้รับ (combat.adjustIncomingDamage — ทุกความเสียหาย หลังฮุคของเป้าเอง · ลดถึง 0 ได้)
  skillMusic(engine, p) { return null; },            // { music, at } เพลงสนามจากคนนี้ (view.activeSkillMusic — at มากสุดชนะ)
  // ---- เฉพาะตัวเอง ----
  untouchable(engine, p) { return false; },          // ไม่มีดาเมจ/ดีบัฟจากคนอื่นแตะได้ (combat.applyDebuff / adjustIncomingDamage)
  characterPub(engine, p) { return null; },          // { name, img } ชื่อ/ปกตัวละครที่เปลี่ยนตามร่าง → state.players[].character
  keepsCorpses(p) { return false; },                 // ระหว่างที่คนนี้ยังอยู่ ทุกคนที่ตายทิ้งศพ (server/duo.js corpseKept)
  canRide(engine, p) { return false; }, onMount(engine, p, mount, from) {}, onFall(engine, p, reason, base) {}, onDismount(engine, p, reason) {}, rideSound(p, kind) {},
  damageCap(engine, source) { return null; },        // เพดานความเสียหายต่อครั้งของผู้ลงมือ (combat.damageCapOf — ท่อดาเมจ + ฉากตี · ยูนะ: ขี่อยู่ไม่เกิน 2)
                                                     // ขี่ผู้เล่นอื่น (server/ride.js §21)
  canReapCorpse(engine, p, dead) { return false; }, reapCorpse(engine, p, dead) { return 1; },
                                                     // ตีปกติใส่ศพ "corpse:<id>" (action.attackTarget — §22) · reapCorpse ลงผลแล้วคืนวินาทีของฉาก ATTACKING ก่อนจบตา
  onActorReady(engine, p) {},                        // ตาเริ่มแล้ว (ACTION + นาฬิกา — nextActor) · ฉากต้นตาเดิน: queueCutscene/skillBeat แล้ว engine.pausePlayingForCutscene() (§22)
  // ---- ไจโร (§23) ----
  voiceLines(p) { return null; },                    // { turn, strike, struck, basic, secondary, ultimate: [คีย์เสียง…] } เสียงพากย์ตามเหตุการณ์ (server/voice.js)
  absorbDamage(engine, p) { return false; },         // true = ชั้นของตัวละครรับดาเมจ 1 หน่วยไว้ (หลังโล่ ก่อนเกราะ · ทะลุเกราะข้าม)
  onStrikeResolved(engine, attacker, target, res, { counter }) {}, // หลังตีปกติ/ตีสวน 1 ครั้ง (attack.boardAttack / counterAndPush — เป้ายังอยู่ช่องเดิม)
  counterPush(engine, counterer, attacker, res) { return null; }, // ผู้สวนกำหนดการถอยของผู้ตีเอง → { push } (null = ถอยปกติ ชน −1)
  afterCounterPush(engine, counterer, attacker, res) {},        // หลังผลัก/ถอยของการสวน (ขยับหรือไม่ก็ตาม) — ไจโร: ลูกตกช่องที่ผู้ตีถูกผลักไป
  onStrikeObject(engine, p, at) {},                  // ตีปกติใส่หนามน้ำแข็ง (action.attackTarget) ก่อนลงผล
  onActorEnd(engine, p) {},                          // ตาเดินของ p จบจริง (finishActor — หลังเดินต่อ ก่อนผลของช่อง)
  hudActions(engine, p) { return undefined; },       // ปุ่มพิเศษบน HUD [{ key, icon, name, on, cd, disabled }] → state.players[].actions (เจ้าตัวเห็น)
  charAction(engine, p, key) { return false; },      // กดปุ่มพิเศษ (socket charAction { key }) — เช็คตาเดิน + บรอดแคสต์เอง

  // ---- ฮุค broadcast: engine เรียกทุกตัวละครตามลำดับ CHAR_HOOKS.MODULES (combat.broadcastHook) — ฮุคต้องเช็คเองว่าเป็นตัวเองไหม ----
  resetCombat(p) {},                       // combat.resetCombat() — ล้างฟิลด์เฉพาะตัวทุกแมตช์
  onRoundStartTick(engine, p) {},          // ลูปต่อผู้เล่นของ dealRound (p ตาย = ข้ามผลต้นเทิร์นที่เหลือ/ไม่ได้ไพ่)
  onEndTurn(engine) {},                    // endTurn() หลังลูปลดเทิร์นสถานะ
  onDeath(engine, p) {},                   // combat.instantDeath() — มีคนตกรอบ (p = คนที่ตาย · pos ยังไม่ถูกล้าง)
  onKill(engine, killer, victim) {},       // instantDeath → เฉพาะโมดูลของผู้สังหาร (match.effectSourceId)
  onBoardPlaced(engine) {},                // action.placeOnBoard — แผนที่ใหม่ (เริ่มเกม/เปลี่ยนภูมิภาค) · ไจโร: ลูกบนพื้นกลับมือ
  //  ฮุคที่โยน error ถูก log (console.error ชื่อตัวละคร + ชื่อฮุค) แล้วข้าม — แมตช์ไม่ค้าง
};
```

**จุดที่ server เรียกตัวละครแบบเจาะจงตอนนี้** (ตัวละครใหม่ที่ต้องการจังหวะเดียวกันต้องเพิ่มบรรทัดเรียกเองที่จุดนั้น):
`muimi.onAttackLanded` / `towerActive` / `IMG` (`strike`, `activeSkillMusic`) · `muimi.onUltExpire` (ลูปลดเทิร์นของ `endTurn`) ·
`oberon_summer.atkBonus`/`atkFx` (`computeAttackBase`/`doAttack`) ·
`ice_spike.isIceSpike` (`buildStateFor` ฟิลด์ `iceHurt`) · `sliver_bullet.refresh` (`startMatch` + `dealRound`) / `attackSound` (`attackSoundOf`) · ฟิลด์ `muimi*` ใน `newPlayerRecord` (`server/socket.js`) และ `buildStateFor`

**กฎเหล็ก**
1. เข้าถึง state ผ่าน `engine.*` เท่านั้น (`engine.log`, `engine.healHp`, `engine.dealMixed`, `engine.players`, …)
2. อ่านค่าของแมตช์ผ่าน getter (`engine.roundNumber`) — เขียนผ่าน setter (`engine.setRoundNumber`)
3. ค่าคงที่เฉพาะตัวละครเก็บในไฟล์ตัวเอง (`server/constants.js` มีแต่ค่ากลาง)
4. ตัวละครใหม่ = เพิ่ม data ใน `characters.js` + ไฟล์ใน `characters/` + `require`+push ใน `characters/index.js` (ขั้นตอนเต็ม: skill `add-character`)

---

## 15. Gotchas ที่ควรจำก่อนแก้โค้ด

1. **`dealRound()` ล้าง `cutsceneQueue`** — คิววีดีโอไว้ก่อนบรรทัดนั้น = หาย
2. **ลูปลดเทิร์นสถานะใน `endTurn()`** — status key ใหม่ที่ไม่ควรลดเทิร์นต้องเพิ่มใน `NO_TICK_STATUS` (`characters/_universal_status.js`) ไม่งั้นหายเงียบ; ตรงข้าม key ในชุดนั้นที่ไม่มีใครลบทิ้ง = ค้างถาวรทั้งแมตช์
3. **โรลโอกาสต้องอยู่ที่จุดตัดสินจริง** — ถ้าโรลทีหลังจุดที่สุ่มผู้ชนะจากการเสมอไปแล้ว (เช่นใน `afterSummary()`) โอกาสจริงจะถูกหารด้วยจำนวนคนที่เสมอ → โรลใน `resolveRound()`
4. **`withEffectSource`** ต้องห่อทุก handler ที่ก่อเอฟเฟกต์ ไม่งั้น friendly-fire / แหล่งที่มาดาเมจพัง · callback หลังวีดีโอ (`pausePlayingForCutscene(after)`) ต้องห่อซ้ำ
   · กลับกัน ผลเสียที่ **ตั้งใจ** ให้ลงเพื่อนร่วมทีมได้ (นกจาบยามเช้า) ต้อง **ไม่** มีต้นตอ
5. **ห้ามแก้ `p.hp` / `p.armor` / `p.statuses.evade` ตรงๆ** — ใช้ primitive ที่ให้ไว้ (เลือดชั่วคราว / `applyEvade` คุมกติกา 1 เทิร์น·ไม่ซ้อน) · ข้อยกเว้นที่มีอยู่: หลับไหลหักเลือดตรง (ค้างที่ 1)
6. **`isNormalAttack`** ให้ `true` เฉพาะจาก `doAttack()` เท่านั้น
7. **`p.seen[key]` vs `p.cutsceneShown[key]`** — อันแรกกันเอฟเฟกต์ afterReveal ทำงานซ้ำ (ล้างเมื่อสถานะหมด) อันหลังกันวีดีโอเล่นซ้ำทั้งเกม คนละเรื่องกัน
8. `process.on("uncaughtException")` ใน `server.js` เป็น **ตาข่ายสำรอง** (ติดตั้งเฉพาะตอนรันเป็น main — ตอนเทสต์ require ต้องให้ error ระเบิดออกมา) ไม่ใช่ที่จัดการ error — handler ต้อง try/catch เอง (`safeOn`/`onPlayerEvent` ทำให้แล้ว)
9. ไฟล์สื่อ (รูป/วีดีโอ/เพลง) ไม่ track ใน git — ไม่มีไฟล์ในเครื่อง client จะ fallback เป็นอีโมจิ (`client/src/data/avatars.js`)
10. **ตัวละคร `unique`** (ตอนนี้: นักบินปริศนา `sliver_bullet` · Echo `echo` — ที่เหลือเลือกซ้ำได้) กันซ้ำ **2 ชั้น**: handler `join` ตอบ `characterTaken` และหน้าเลือกตัวละคร
    ปิดการ์ดจาก event `takenChars` — ตัว unique ใหม่แค่ใส่ `unique: true` ใน `characters.js` · ตัวที่เลือกซ้ำได้ต้องเก็บสถานะแยกต่อผู้เล่น (`duplicate-safety.test.js`)
11. `resetCombat(p)` (`server/combat.js`) คือรายการฟิลด์ผู้เล่นทั้งหมด — **ฟิลด์ใหม่ของตัวละครต้องรีเซ็ตที่นี่** (และใส่ค่าเริ่มใน `newPlayerRecord`) ไม่งั้นค้างข้ามแมตช์
12. **ราคาบนปุ่ม = ราคาที่หักจริง** — สูตรอยู่ที่ `skillCostOf()` (`server/skills.js`) ที่เดียว ใช้ทั้ง `useSkill` และ `showCost()` ใน `buildStateFor`
13. **ผลที่ "ต้องรอวีดีโอจบก่อน"** ใช้ `pausePlayingForCutscene(after)` ระหว่าง PLAYING — ลงผลก่อนแล้วค่อยเล่นคลิป ผู้เล่นจะเห็นเลือดลดก่อนวีดีโอ

---

## 16. เทสต์

```bash
npm test    # node --test "tests/**/*.test.js"
```
- `server.integration.test.js` — spawn server จริงแล้วต่อด้วย socket.io-client (port 32000 + pid%1000)
- `computeAttackBase.test.js` — `require("../server.js").computeAttackBase` ตรงๆ (server ไม่ listen เมื่อไม่ใช่ main module)
- `tests/characters/*.test.js` — ทดสอบ hook รายตัวละคร (`muimi`, `oberon_summer`, `duplicate-safety`) ผ่าน `engine` จริงจาก `server.js` หรือ mock
- อยากเทสต์ฟังก์ชันใหม่ใน server/ ต้องเพิ่มเข้า `module.exports` ท้าย `server.js` ก่อน (เช่น `resolveRound: summary.resolveRound`) หรือเปิดผ่าน `engine.*`
- เทสต์ที่ค้นข้อความในโค้ดฝั่ง server ใช้ `serverSource()` จาก `tests/serverSource.js` (อ่าน server.js + server/ ทั้งหมด)
- กระดาน: `board` · `action` · `turn-order` · `skill-area` · `terrain` · `board-rules-sync` (client = server)
- ระบบกลางที่มีเทสต์แยก: `char-stats` · `kick` · `rematch` · `spectator` · `journey` · `shop` / `shop-board` · `spellburden` · `team-friendly-fire` / `team-reveal` / `support-team-targets` · `audio-policy` / `audio-volume` · `sceneQueue` / `phaseSceneTiming`

---

## 17. หน้าจอกระดาน (client · จอคอม/แท็บเล็ต)

มือถือ (`vp.w < 768`) ยังเป็นหน้าจอเดิม ไม่ทำต่อ (CLAUDE.md) — ทุกอย่างในหัวข้อนี้คือจอคอม
```
screens/Game.jsx (GameBoard)   HUD ล่าง (SelfHud) · modal ร้าน/กระเป๋า/สถานะ · โหมดเลือกเป้า (pickReq → boardPick) · เงื่อนไขกดได้/ไม่ได้
  └ board/BoardStage.jsx      state → BoardCanvas · แถบลำดับเดิน · แบนเนอร์ ORDER · แผนเดินแล้วตี · หน้าต่างคาดการณ์ ·
                              ระยะอันตราย · ป้ายข้อมูลช่อง · ป้ายร้าน · ฉากตีบนกระดาน · หมุนกระดาน (Q/E, localStorage echo.boardRotation)
      └ board/BoardCanvas.jsx  canvas ล้วน (ไม่รู้กติกา) — ตัววาดอยู่ใน board/boardDraw.js · ธีมรายภูมิภาค
board/boardRules.js            สำเนากติกาจาก server/board.js (สร้างอัตโนมัติ ห้ามแก้ตรง)
```
- **ตาของเรา** (`phase === "ACTION" && actorId === me.id`): ฟ้า = เดินถึง (`reachable`) · แดง = เดินแล้วตีถึง (`threatZone`) ·
  ชี้ศัตรู = แผนยืนตีที่เดินน้อยสุด + ลูกศรถอย (`pushback`) + หน้าต่างคาดการณ์ (`state.forecast`) · คลิกศัตรู = `move` แล้วรอแอนิเมชันจบค่อย `attack`
  · หน้าคาดการณ์ (`BoardScenes.jsx` `ForecastScreen` → `FdStatus`) แสดงสถานะของทั้งสองฝ่ายเป็นชิป (ไอคอน + ตัวเลข) · ชี้ = การ์ดชื่อ/คำอธิบาย/ที่เหลือ ("เหลือ N เทิร์น" / "ถาวร" / "สะสม N") —
    ข้อมูลจาก `Game.jsx` `forecastStatusItems` ส่งผ่าน prop `statusOf` ของ `BoardStage` (2026-11-08)
- ปุ่มกลาง HUD: ช่วงจั่ว = จั่ว / พอ · ORDER/ACTION/ATTACKING = ย้อน (`undoMove`) / รอ (`endAction`)
- สกิล: `area.kind` self = ส่งทันที · target / aoe / line = `pickReq` → BoardStage เลือกเป้า/ยืนยัน/ทิศ แล้วส่ง `useSkill {tier, targets | dir}` ·
  ป้ายระยะบนปุ่ม (`areaText`) · target ที่ไม่มีใครในระยะ (และเลือกตัวเองไม่ได้) = ปุ่มเทา
- ฉากตี (ATTACKING): BoardStage วาดฟัน → สวน → ถอย/ชน (`attack.counter`, `attack.push`) แทน `AttackFx` เต็มจอ (`OverlayLayer boardFx`) ·
  เลือด/เกราะเปลี่ยนนอกฉากตี = ตัวเลขลอยบนตัวนั้น
- เพลง: ORDER/ACTION/ATTACKING เล่นเพลงภูมิภาคต่อ (`audioPolicy.js` — ไม่สลับไปเพลงโจมตีแล้ว)
- **เครื่องมือ dev**: `?autoplay=<characterId>` (เข้าห้องที่นั่ง 1 → พร้อม → โหวต ffa) คู่กับ `node scripts/dev-bots.js [จำนวน]` (บอทเดินเข้าหาแล้วตี) ·
  `?hud=1&game=1&scn=playing|order|my|moved|other|attack|collide|region` (state จำลอง `screens/hud/mockBoardState.js`) ·
  `?board=1` (ตัววาดล้วน) · `window.__echoState` = state ล่าสุด (dev)
- env เฉพาะ dev (ไม่ตั้ง = เกมปกติ · เทสต์ `dev-start-round`): `ECHO_DEV_START_ROUND=13` เริ่มแมตช์ที่เทิร์นนั้น (เกิน 6 = สุ่มภูมิภาค II–VII เหมือนเกมจริง) · `ECHO_DEV_START_AREA=3` บังคับภูมิภาคเริ่ม · `ECHO_DEV_RICH=1` เหรียญเต็มเพดาน (100) + แต้มสกิลเต็ม · `ECHO_DEV_ACTION_TIME=600` ยืดเวลาตาเดิน ·
  `ECHO_SERVER_PORT` = พอร์ต server ที่ vite proxy ไปหา (ค่าเริ่ม 3000) · บอท: `node scripts/dev-bots.js [จำนวน] [url] [ffa|duo|trio]` (เดินแบบ FE · สุ่มใช้สกิล/ไอเทม/ซื้อของ)
- **กระดาน 14×14 ทุกภูมิภาค** (ผู้ใช้ตัดสิน 2026-10-09) · กล้องจัดกลาง/ย่อจาก `map.cols×rows` เอง
- ซูม: `BoardCanvas` prop `zoom` 0|1 (มุมใกล้ ×1.6) + `onZoomChange` (ล้อเมาส์) + `focus` {x,y} (เลื่อนกล้องไปหา ถ้าอยู่นอกจอ) · โหมดใกล้: ลากเมาส์/ปุ่มขวา/ลูกศรเลื่อนดู · ปุ่ม ＋/－ ใน BoardStage · จำใน localStorage `echo.boardZoom` · ป้ายร้าน "🏪 N" วาดในแคนวาส (`shopLabel`) · dev: `?board=1&sq=1`, `window.__boardFocus(x,y)`
- หมุนกระดาน: `BoardCanvas` prop `rotation` 0–3 (ภาพอย่างเดียว พิกัด/คอลแบ็กเป็นพิกัดกระดานเสมอ) · คีย์ใช้ `e.code` KeyQ/KeyE (แป้นโหมดไทยใช้ได้) · ตัววาดแยก `boardGeo.js` (กล้อง/หมุน) · `boardProps.js` (สิ่งกีดขวาง/ช่องพิเศษ) · `regionThemes.js` (ธีม 7 ภูมิภาค)

---

## 18. (ว่าง — ห่วงเวลาซีโร่ถูกลบออกจากเกม 2026-11-15)

## 19. น้ำแข็ง / หนามน้ำแข็ง / ไถล (`server/ice.js` — Ice Spike · GRID_PLAN §7.9)

ระบบกลาง ตัวละครอื่นใช้ซ้ำได้ผ่าน `engine.ice.*` · รูปข้อมูล client ↔ server: `.claude/plans/ice-spike-contract.md`
- **กติกาไถล (ทุกน้ำแข็ง รวมภูมิภาค VI)** อยู่ใน `server/board.js`: `isIce` · `slideLine(map, x, y, dx, dy, units, selfId, blocked)` = ไถลจนสุดแนว หยุดบนช่องน้ำแข็งช่องสุดท้าย
  (ช่องถัดไปไม่ว่าง = หยุดก่อน · ทแยงได้) คืน `{ x, y, tiles, hit }` · `reachable`: เดินเข้าน้ำแข็ง = โหนดปลาย `slide: true` (เดินต่อไม่ได้) · `pushback` ไถลต่อ
- **ชั้นที่สร้างระหว่างเกม** `match.board.ice` / `spikes` + `iceVer` → `action.boardMap()` รวมเข้าแผนที่ (หนาม = terrain `icespike<lv>` · น้ำแข็ง = special `ice` ทับช่องพิเศษเดิม)
  — กติกาเดิน/ระยะ/วาดทุกอย่างใช้ของเดิมได้เลย · เปลี่ยนภูมิภาค = `placeOnBoard` ตั้ง `match.board` ใหม่ ชั้นหายเอง · `onEndTurn` นับ `left` ลง
- **เดิน** (`action.moveTo`): ช่องน้ำแข็งแรกในเส้นทาง = จุดเริ่มไถล → `Ice.resolveEntry` (ตำแหน่งจริงทุกคน) · ไถลแล้ว `action.locked` · ไถลชนด้วยฮุค `slideStrike` = จบตา (ATTACKING ตาม `fxSeconds`)
  · เดินทีละก้าวเข้าน้ำแข็งก็ไถล · ก้าวกลับช่องเริ่มตา = ย้อนเสมอ · ฮุค `afterWalk` (วางน้ำแข็ง) ย้อนได้ด้วย `action.iceUndo`
  · ทุกการเดินถอดผล `afterWalk` ของตานี้ออกก่อน (`rewindWalk`) แล้วเรียกใหม่ด้วยเส้นทางเต็มจากจุดเริ่มตา → น้ำแข็งที่ตัวเองเพิ่งเดินสร้างไม่ทำให้ไถล/ขวาง · เหตุการณ์ `lay` ส่งเฉพาะช่องใหม่
  · client คิดเส้นทางบนแผนที่เดียวกันจาก `state.action.walkUndo` (`Board.patchMap`) + `state.action.trail`
- **ชน** (`impact`): คน — ฮุค `slideStrike` ของผู้ไถล (ศัตรูเท่านั้น) แล้วเป้ากระเด็น 1 ช่อง · ไม่มีฮุค = เป้ากระเด็นไม่เสียเลือด · เพื่อน = หยุดเฉยๆ ·
  หนาม — เสียเท่า Lv (`dealMixed` ต้นตอ = เจ้าของหนาม) + เชื่องช้า 1 เทิร์น · หนามลด 1 Lv · เจ้าของชนเอง = ฮุค `ownSpike` ·
  `pushUnit(u, dir, ctx, n = 1)` = ผลักทีละช่องสูงสุด n (ตัวใหญ่ = เด้ง · ช่องถัดไปไม่ว่าง = หยุดช่องก่อนหน้า + knock `collide`) ลงน้ำแข็ง = ไถลต่อแทนช่องที่เหลือ (ทอดสูงสุด 12)
  · ตายจากหนาม: `instantDeath` อยู่ใต้ต้นตอ = เจ้าของหนามด้วย → เจ้าของได้เครดิตสังหาร (ฮุค onKill)
  · **ไถล / ถูกผลัก / พุ่งชน / เหยียบ เข้าหนาม = ทำงานเหมือนกัน** (ผู้ใช้สั่ง 2026-11-08): `pushUnit` ชนหนาม (ช่องถัดไปเป็นหนาม) → `bumpSpike(u, x, y, ctx)` → `spikeImpact` ·
    ท่าพุ่งของตัวละครที่หยุดเพราะหนามขวาง → `engine.ice.dashBump(u, dir)` (ส่ง iceFx เอง · ผู้เรียกตัดสินว่าถูกขวางจริง — ใช้แล้ว: Lightning Sonic/Four Card ของคาซุมะ · พุ่ง Requiem ของโจรุโน่ · Papiyon/ถอยของคิงโอเจอร์)
    · ท่าพุ่งที่พังสิ่งกีดขวางระหว่างทาง (`breakObstacles` — โซระ Mouse Separade / ตัว 3×3) = หนามแตกเฉยๆ · ตัวใหญ่ใช้ `trampleSpikes` · **ตัวละครใหม่ที่มีท่าพุ่ง/ผลักเองต้องเรียก `dashBump`/`bumpSpike`** (ยังไม่ได้ต่อ: โรลันด์ · ผลักแบบเขียนเองที่ไม่ผ่าน `pushUnit`)
- **ผลัก/ดึงแบบบังคับลงน้ำแข็ง = ไถลต่อ** (ผู้ใช้ตัดสิน): ทุกที่ที่ตั้ง `pos` เองหลังผลัก/ดึง (Strium Ray, ปืนโซระดึง, ขยายร่างดันออก `resizeUnit`, น้ำวน, ถอยหลังตีสวน) เรียก
  `Ice.forcedSlides(moves, source)` (`moves = [{ id, from?, to, dir }]` — 1×1 ที่ยืนบนน้ำแข็งเท่านั้น · มี `from` = ใส่ knock นำหน้า) หลังเอฟเฟกต์ผลักเล่นแล้ว → iceFx ชุดเดียว
  · ก่อนส่งพิกัดให้ทุกคน (growFx / hikaruPush / iceFx) ตัวที่ถูกผลักต้อง `Ice.revealPushed(u)` ก่อน (ถูกดัน = เผยตัว: ออกจากพุ่ม + ฮุค onReveal "bump")
- **เชื่องช้า** `statuses.slow` (`Ice.applySlow(t, turns = 3)`: −1 เดินใน `action.movOf` · ไม่ซ้อน · turns เทิร์น +1 ถ้าเป้าเดินไปแล้ว/กำลังเดิน · ต้านได้ · อยู่ใน `BASIC_DEBUFF_CLEAR`)
  · 3 เทิร์น = วางหนามทับคน · 1 เทิร์น = ไถลชนหนาม / ตัวใหญ่เหยียบหนาม / ระเบิดติดตัว 3
  · **ได้ใหม่ = นับใหม่ตามผลล่าสุด** (ไม่เก็บค่ามากสุด — เหลือ 3 แล้วโดนผล 1 เทิร์น = 1 · ผู้ใช้สั่ง 2026-11-08 "ไม่สะสม")
- **ไม่โดนผลลดระยะเดิน**: ฮุค `movCutImmune(p)` → true = `action.movOf` ไม่หักไพ่แตก/เชื่องช้า/`movPenalty`/สภาพอากาศ Fodlan ที่ติดลบ (ตรึง `rooted` / `movBlocked` ยังมีผล) และ `applySlow` ไม่ติด (`Ice.movCutImmune`) — Ice Spike ติดตัว 4
- **ไม่โดนผลของแผนที่**: ฮุค `mapEffectImmune(p, kind)` — `"frostbite"` น้ำแข็งกัด (ไม่นับความอบอุ่น ไม่มีป้าย) / `"stun"` สตั้นจากแผนที่ (`server/fodlan/stage4.js mapImmune`) — Ice Spike ติดตัว 5 · ผลแผนที่ใหม่ที่ให้สตั้นต้องถามฮุคนี้
- **ทำลายของตัวเอง** (Ice Spike ปุ่มพิเศษบน HUD "ทำลาย" — `hudActions` key `iceBreak` + `tiles` = น้ำแข็ง/หนามของตัวเองทั้งแผนที่ → socket `charAction { key, tile }` · เทิร์นละ 2 ครั้ง (`p.iceBreakRound/iceBreakUses`) · ไม่ใช่สกิล — 0 แต้ม ไม่กินโควตา):
  `ownIceTiles/ownSpikeTiles(owner)` · `ownIceAt/ownSpikeAt` · `meltIce(x, y)` (iceFx `melt { tiles }` → client `iceMelt`) · `breakSpike(x, y)` (หายทุก Lv → ผู้เรียกวางน้ำแข็งแทน · iceFx `spikeDown lv 0` + `lay`)
- **หนาม**: Lv1–3 เกราะ `SPIKE_ARMOR` [_, 1, 1, 1] · `left` 3 (ขึ้น Lv = นับใหม่) · ตีได้ด้วยเป้า `"spike:x,y"` (`action.attackTarget` → `attackSpike` ฉากตี `card.spike`) ·
  สกิลโจมตีพื้นที่ลงหนามด้วย (`skills.js` → `hitSpikesInArea`) · เกราะแตก = ลด Lv · ขยายร่าง/วางตัวใหญ่ทับ = พัง (`breakObstacles` → `smashedSpikes`)
  · **ตัวใหญ่ (2×2 ขึ้นไป) เดินเหยียบหนามได้** (`Board.bigFits` ไม่นับหนามเป็นสิ่งกีดขวาง · ไม่กินก้าวพัง) → `action.trampleAlong` → `Ice.trampleSpikes`:
    หนามแตกทุก Lv · เสีย Lv − 1 (ต้นตอ = เจ้าของหนาม · ฆ่าได้) + เชื่องช้า 1 เทิร์น · เดินต่อได้ — ผลย้อนไม่ได้ จึง `rebaseMove` (ตาเดินเริ่มใหม่จากช่องที่ยืนด้วยก้าวที่เหลือ) ก่อนติดเชื่องช้า ·
    iceFx = `walk` ถึงหนาม → `trample` → `walk` ต่อ · ตายกลางทาง = จบตา · `smashAlong` ไม่พังหนาม (ปล่อยให้เหยียบ)
- **สกิลเลือกช่อง** `area.kind: "tile"` (`range`, `square?`, `place` ให้ client) — socket `useSkill { tile: { x, y }, dir? }` → `resolveArea(p, area, targets, dir, tile)` / `areaTiles(..., tile)` / `engine.tileArea`
- **ระเบิดสะสมดาเมจ**: ฮุค `onDamageTaken` → `Ice.noteHurt` · ครบ 3 = `flushBursts` หลังงานปัจจุบันจบ (`setImmediate` · ระหว่างฉากตีรอ `finishActor`) · ผลัก 2 ช่อง + เชื่องช้า 1 เทิร์น
- **Shock Wave** `Ice.shockWave(src, center, { range, square, dmg, exclude, push, slow, label }, ctx)` (square = กรอบสี่เหลี่ยมจัตุรัส/เชบีเชฟ · ไม่ใส่ = แมนฮัตตัน · ภาพ `iceShock` ตามรูปเดียวกัน) (ผู้ใช้สั่ง 2026-11-11 — บัฟ Ice Spike เฉพาะสนาม Eos · GRID_PLAN §7.9 "บัฟเฉพาะ Eos"):
  คลื่นจากช่อง/กล่อง `center { x, y, size? }` โดนศัตรูของ `src` ทุกตัวในระยะแมนฮัตตัน ≤ `range` (ชั้นมิติเดียวกัน · ไม่โดนเพื่อน/ตัวเอง/`exclude`) · ดาเมจเกราะก่อน ฆ่าได้ (ต้นตอ = src) ·
  **หลบได้** (`attack.skillDodge` — แม่นยำเจาะ · หลบพ้น = ไม่โดนทั้งดาเมจ/ผลัก/เชื่องช้า) · `push` = ผลักออกจากศูนย์กลาง n ช่อง (`pushUnit` — ลงน้ำแข็ง = ไถลต่อ) · `slow` = เชื่องช้า N เทิร์น ·
  iceFx `shock { x, y, size, r, by, hits: [{ id, dmg, kill, dodge }] }` → client `iceShock` (คลื่นข้าวหลามตัด · `client/src/board/iceFx.js`)
  · ฮุคที่เรียกมัน: `afterSlideStrike(engine, p, u, n, at, ctx)` (`impact` หลังไถลชนลงดาเมจ ก่อนเป้ากระเด็น) · `spikeShock(engine, owner, at, lv, hitter, ctx)` (หนามทำงานทุกทาง — `spikeImpact`/`trampleSpikes` ถามเจ้าของหนาม) ·
    `burstSpec(engine, p)` → `{ range, dmg, label }` = ระเบิดสะสมดาเมจ 3 แบบคลื่น (แทนวง 8 ช่อง) · ตัวละครอื่นใช้ได้ทั้งหมด
  · **ไถลทะลุ** ฮุค `slidePierce(engine, p)` → true = `resolveEntry` ใช้ `pierceLine` แทน `slideLine`: ผ่านช่องศัตรูจนสุดแนวน้ำแข็ง (หยุดหน้าเพื่อน/สิ่งกีดขวาง · ช่องปลายมีศัตรู = ถอยถึงช่องว่าง ตัวนั้นเป็นตัวขวาง) →
    ตัวที่ผ่าน `impact(..., { pass: true })` ด้วย n = ช่องที่ไถลมาถึงตัวนั้น (ชน + afterSlideStrike ไม่กระเด็น) แล้วตัวขวางปลายทางชนปกติ · slide event มี `pierce: true`
- **เหตุการณ์ให้ client**: `Ice.begin()` → ใส่ `ctx.events` → `Ice.flush(ctx)` = socket `iceFx { seq, events }` (ชนิดเหตุการณ์: contract §4) ·
  client ค้างตำแหน่งคนในชุดไว้จนแอนิเมชันของคนนั้นเล่นถึง — **ทุกการขยับตัวที่อยู่ในชุดต้องมีเหตุการณ์ walk/slide/knock** ไม่งั้นตัวค้างที่เดิมจนจบชุด
- ระบบการ์ดใหม่ (2026-12-03 · GRID_PLAN §7.9): ไถลชนตอนเดินในตาตัวเองทิ้งการ์ด (`ctx.walkBy`) · `slideStrike` คืน `{ noHit: true }` = แค่หยุดหน้าเป้า (เหตุการณ์ `bump`) · Ice Spike = ประเภท `spirit` ต้านตรึง · 13/2


## 20. ระบบคู่ / ม่านแดง / พื้นเปียก (`server/duo.js` · `server/soot.js` — เคท & เอมิลิโกะ · GRID_PLAN §7.10)
- **ระบบคู่** (ตัวละครที่มี `duo: "<id ตัวที่สอง>"` ใน characters.js): `Duo.setup()` ตอน `startMatch` สร้างระเบียน `<id>~duo` ใน `match.players` (`duoOf` = เจ้าของ · เจ้าของได้ `duoWith`) · `Duo.teardown()` ตอนกลับห้องรอ
  - ใช้ร่วม (getter/setter บนระเบียนคู่): `skillPoints gold inventory cards` · คู่ `locked` ตลอด ไม่จั่วไพ่ ไม่อยู่ใน `turnOrder` ไม่มี socket (`broadcastState` ข้าม)
  - `Duo.sideKey(p)` = id เจ้าของ → `combat.sameTeam` / `lobby.isAlly` = true เสมอ · จบเกมนับต่อฝ่าย (`Duo.sideCount`) · `Duo.cardHolders()` = ผู้ถือไพ่ที่ยังอยู่ (ใช้แทน alivePlayers ในช่วงจั่ว/เปิดไพ่/ลำดับเดิน/แต้มและเหรียญจบเทิร์น)
  - ตาเดิน `match.duo = { ownerId, acts, done }` · `Duo.switchTo(u)` (เก็บ action ของตัวเดิม · เดินแล้ว = `action.rebaseMove` เริ่มใหม่จากช่องที่ยืน `movLeft` = ระยะที่เหลือ · หมด = locked) · `finishActor` → ตัวถัดไปของฝ่าย (`Duo.nextUnit`) ด้วยเวลาที่เหลือ (`match.actionLeft` — `timers.clearPhaseTimer` จดไว้) · หมดเวลา = `action.actionTimeUp` (ทุกที่ที่ตั้งตัวจับเวลาตาเดินต้องใช้ตัวนี้ ไม่ใช่ finishActor)
  - socket คำสั่งตาเดิน (`onUnitEvent`) ส่งไปตัวที่คุม `Duo.controlledId` · state ได้ `controlId`, `duo`, `players[].duoOf/duoWith/corpse`
  - ร่าง: `instantDeath` → `Duo.onDeath` จำ `p.corpse` · `action.boardBlocked()` รวมร่าง + `hopTiles()` ให้ `Board.reachable` เดินข้ามได้ (`opts.hop`)
  - การมองเห็นของฝ่ายคู่ = รวมกัน (ตัวไหนเห็นก็เห็น — `Visibility.hiddenFrom` — แผนที่/หมอก) · แต่การเล็ง/ตี/ยิง ใช้ `Visibility.hiddenFromUnit(ตัวที่ลงมือ, เป้า)` = ม่านแดงนับจากตาของตัวนั้นเอง (ถูกขังในม่าน = เล็งคนนอกไม่ได้แม้อีกตัวอยู่ข้างนอก)
  - ตายต้นเทิร์นหลังแจกไพ่ (ม่านแดง — `instantDeath` ล็อกเพราะยังไม่ PLAYING): `draw.reopenFallenOwners` เปิดให้เจ้าของที่อีกตัวยังรอดจั่วต่อ
  - สตั้น/หลับไหล: ตัวที่ติดถูกข้ามตา (`action.nextActor` · `Duo.canSwitchTo/nextUnit` เช็ค `stuck`) · ยังมีตัวที่ขยับได้ = จั่วปกติ ·
    ทุกตัวที่ยังอยู่ติดหมด (ติดทั้งคู่ / ล้ม + ติด) = ไม่ได้จั่ว (`draw.lockStuckSides` — หลัง `reopenFallenOwners`)
- **เดินต่อหลังจบตา (canto)**: ฮุค `cantoMov(engine, p)` → ตี/รอแล้วได้ `match.action.canto` (เดิน/ย้อน/รอเท่านั้น · `action.canAct(p, { move: true })`) · ฮุค `cantoSkill(p, tier)` = สกิลที่กดได้ระหว่างนั้น
- **ปุ่มหลายตัวเลือก**: `skillPub` คืน `choices: [{ key, name, img, cost, area, active, desc, locked?, left? }]` (`desc` **บังคับทุกตัวเลือก** (กฎผู้ใช้ 2026-10-19) = ชี้เมาส์ค้าง · `left` = ใช้ได้อีกกี่ครั้ง → 🔋N บนการ์ด) → client ส่ง `useSkill { form: key }` · `skillCost / skillArea / keepsMove / skipsTurnQuota / ignoresTurnQuota / silentFlash / skillSound` ได้ `opts` เป็นอาร์กิวเมนต์สุดท้าย
- **หลังตีปกติจบ**: ฮุค `afterStrike(engine, p)` — `action.attackTarget` เรียกก่อนจบตาทุกแบบ (ตีคน/หนามน้ำแข็ง) · เอมิลิโกะ: เครื่องดูดฝุ่นหัก 1 ครั้ง (`st.vacuumLeft` 5 ต่อเกม · ท่าไม้ตายก็หัก 1 · หมด = กลับไปถือไม้ถูพื้น เลือกใหม่ไม่ได้)
- **ห้ามตีปกติในตานี้**: `action.lockStrike(p)` = `locked` + `match.action.noStrike` (ตีไม่ได้ · ไม่ได้เดินต่อหลังจบตา · ยังใช้สกิล/รอ/สลับตัวได้) → state `action.noStrike` (client ซ่อนช่องตี/ปุ่มโจมตี) · ขนมปังของเอมิลิโกะ (กินเอง/ป้อนเคท)
- **ดาเมจตายตัวของตีปกติ**: ฮุค `fixedStrikeDamage(engine, attacker, target)` → ไม่รับบัฟฝั่งผู้ตี/คริ (หน้าคาดการณ์ใช้ค่านี้)
- **ไถลชน**: ฮุค `slideStrikes(engine, p)` = ลงดาเมจตอนนี้ไหม · `slideStrike` คืน `{ attack: false }` (ไม่จบตา) / `{ knock: false }` (ไม่กระเด็น)
- **พื้นเปียก**: `match.board.wet` (`Ice.layWet / dryWet / wetAt`) → special `"wet"` (`TERRAIN_INFO.slide` — `Board.isIce` = ไถลได้ทั้งน้ำแข็งและพื้นเปียก) · ถาวรจนเปลี่ยนภูมิภาค · iceFx kind `wet` / `dry`
- **ม่านแดง** (`server/soot.js`): `match.board.storms` · ฝ่ายผู้ร่าย = ฝ่ายคู่ + เพื่อนร่วมทีม (`friendly` — `combat.sameTeam`: ไม่โดน ไม่ถูกขัง เห็นข้ามม่าน) · `Soot.trapOf/blockedFor` (ขัง — `action.boardBlocked(selfId)` · ทุกที่ที่ขยับตัวคนต้องส่ง id) · `Soot.hiddenByStorm` (Visibility — เล็ง/ตีใช้ `hiddenFromUnit`) · `tickRound` ต้นเทิร์น · `onEndTurn` นับเวลา · `view.activeSkillMusic` = `kate_storm`
- **แส้เขม่า** เล็งได้แค่เอมิลิโกะหรือศัตรู (`sootAllowed` — เพื่อนร่วมทีมโหมด duo/trio ไม่ได้)
- **ขยับตัวในคู่จากสกิลของอีกตัว** (แส้ดึง/ปีกพาบิน): `Duo.moved(u)` — ตั้งจุดเริ่มเดินใหม่ที่ช่องปัจจุบัน · ตัวนั้นเดินไปแล้วในตานี้ (`movLeft` จาก `rebaseMove`) = `locked` (เดินต่อไม่ได้ ยังตี/ใช้สกิลได้)
- **ฟื้นกลางตา**: `Duo.revived(u)` (engine.duo.revived) ล้าง `done`/`acts` ของตัวนั้น = ได้ตาใหม่ คุม/เดิน/ตีได้ (ตื่นขึ้นอีกครั้ง — ล้างสถานะ + อ่อนแอ 1 เทิร์น)
- **เดินเข้าม่านแดงของฝ่ายอื่น** (`Soot.sealsWalk(p, from)` — `action.moveTo` ทางเดินปกติ): จุดเริ่มตาอยู่นอกม่าน + จบในม่าน = `act.locked` (ย้อน/เดินต่อไม่ได้) · `Soot.ownStormOf(p)` = ม่านของฝ่ายตัวเองที่ยืนอยู่ (มืดบอดจนม่านหมด = `left`)
- **มืดบอด** (`shadowMask`): `buildStateFor` → `state.masked` · หมากคนอื่น `maskPub` (สีขาว ไม่มีชื่อ/ภาพ/ตัวเลข) · `turnOrder: []` · log ว่าง

## 21. ศพค้าง / ขี่ผู้เล่นอื่น / วงออร่า (`server/ride.js` · `server/duo.js` — ยูนะ · ผู้ใช้ส่งสเปก 2026-10-18)
- **ศพค้าง** (ฮุค `keepsCorpses(p)`): ระหว่างที่มีคนเก็บร่างยังอยู่ (`Duo.keeperAlive`) ทุกคนที่ตายได้ `p.corpse` (ช่องที่ตาย) — ขวางช่อง เดินข้ามได้ (กติกาเดียวกับร่างระบบคู่)
  · `Duo.corpseKept(p)` = ร่างนี้ยังอยู่ (ระบบคู่ที่อีกตัวรอด หรือมีคนเก็บร่าง) → `corpseKeys` / `boardBlocked` / `hopTiles` / state `players[].corpse`
  · คนเก็บร่างคนสุดท้ายตาย = ร่างที่ไม่ใช่ระบบคู่หายหมด · เปลี่ยนภูมิภาค = ศพลงช่องเดิมบนแผนที่ใหม่ (ไม่ว่าง = ช่องว่างใกล้สุด — `placeCorpses`) · `engine.corpseKept`
- **ฟื้นแล้วได้เดินเทิร์นนี้**: `action.joinOrder(id)` / `engine.joinOrder` — ยังไม่ถึงคิว = รอคิวเดิม · เดินไปแล้ว/ไม่มีชื่อ = ย้ายไปท้ายแถว (`actorIndex` เลื่อนตาม)
- **สกิลเลือกศพ**: `area { kind: "tile", range, place: "corpse" }` — client ไฮไลต์เฉพาะช่องศพในระยะ · `resolveArea` คืนคนบนช่อง (= `[]`) · ฮุคหา `opts.tile` เอง (ยูนะ: `corpseAt`)
- **ขี่ผู้เล่นอื่น** (`server/ride.js`): `rider.mountId` = id ตัวที่ถูกขี่
  · นอกตาเดินของตัวเอง `pos = null` (ไม่อยู่บนกระดาน → ไม่มีใครเล็ง/ตี · สกิลพื้นที่โดนแค่ตัวที่ถูกขี่ · ไม่ขวางช่อง) · `Ride.centerOf(p)` = ช่องจุดกลาง (ขี่ = ช่องของตัวที่ถูกขี่)
  · `nextActor` → `Ride.seat` (pos = ช่องของตัวที่ถูกขี่ชั่วคราว — ใช้สกิล/ตีจากตรงนั้น) · `finishActor` → `Ride.unseat` (ไม่ได้ผลของช่อง) · `beginOrder` นับตัวที่ขี่ว่ายังอยู่บนกระดาน
  · เดินออก = ลง (`moveTo` → `act.dismount` · ตานั้นขึ้นใหม่ไม่ได้ · จบตาแล้วยังลงอยู่ = `Ride.dismounted` → ฮุค `onDismount`) · ย้อนกลับช่องเดิม = ขึ้นกลับ (`rewindWalk`) · เปลี่ยนภูมิภาค = ลงหมด (`Ride.clearAll` ใน `placeOnBoard`)
  · ขอขี่: socket `rideAsk { targetId }` (ตาของตัวเอง ยังไม่ล็อก ติดกัน 1×1 ทั้งคู่ ฮุค `canRide`) → `match.rideAsk` → state `rideAsk` (คนขอ/เจ้าของตัวที่ถูกขอ — `mine`) → socket `rideAnswer { ok }` จากเจ้าของ · คำขอหมดอายุพร้อมจบตา
  · ตัวที่ถูกขี่สั่งให้ลง: socket `rideDrop` (ตาของตัวเอง · ไม่กินอะไร) → `Ride.drop` → `fall(reason "drop")` (ยูนะ: ไม่ติดห้ามขี่) · client ปุ่ม "ให้ลง" (`HudCommand drop`)
  · ยินยอม = ขึ้นหลัง + `action.locked` (ยังใช้สกิล/ตีได้) + ฮุค `onMount` · ร่วง: ตัวที่ถูกขี่ถูกตีปกติ (`strike` รวมหลบพ้น) / เสียหายจากผู้เล่นอื่น (`combat.tookDamage`) / ตาย (`Ride.onDeath` ใน `instantDeath`) → ช่องว่างใกล้สุด + ฮุค `onFall`
  · client: `players[].ride` → BoardStage ไม่วาดตัวที่ขี่แยก แต่ส่ง `rider` ให้หมากตัวที่ถูกขี่ (`boardDraw` → `yunaFx.drawRider`) · ปุ่ม "ขี่" (`HudCommand ride`) · กล่องยินยอม (Game.jsx — `state.rideAsk.mine`)
- **วงออร่า**: ฮุค `auraAtk` / `auraAccurate` / `auraIncoming` / `skillMusic` (§14) — ถามกับทุกคน · วาดวงบนพื้นด้วย prop `songs` ของ BoardCanvas (`[{ kind, x, y, r }]` — `yunaFx.drawYunaZones`)
- **หายตัวแบบแตะไม่ได้**: `stealthed` + `onReveal` ว่าง + ฮุค `untouchable` (ไม่มีดาเมจ/ดีบัฟจากคนอื่น) — ยูนะ: เงาของเสียง
- **ป้ายสกิลตามหน้าตาปุ่ม**: `skillPub` คืน `flash: true` = ป้าย skillFlash ใช้ชื่อ/รูปของปุ่มตอนกด (อ่านก่อนลงผล) แทนค่าใน characters.js
- **ชื่อ/ปกตามร่าง**: ฮุค `characterPub` → `players[].character.name/img/cover` (ยูนะ ไอดอล = "ยูนะ" + ปกไอดอล)

---
## 22. เก็บศพ / ท่าชาร์จข้ามเทิร์น (เกรย์ — `characters/gray.js` · ผู้ใช้ส่งสเปก 2026-10-19)
- **เก็บศพด้วยการตีปกติ**: client ส่ง `attack { targetId: "corpse:<playerId>" }` → `action.attackTarget` เรียกฮุค `canReapCorpse` (ระยะ/เงื่อนไขเป็นของตัวละคร) แล้ว `reapCorpse` (ตั้ง `dead.corpse = null` เอง) → `action.locked` + `didAttackRound` → เฟส `ATTACKING` ตามวินาทีที่คืน → `finishActor` (จบตาแบบตีปกติ · `lockStrike` = เก็บไม่ได้)
  · ศพที่ถูกเก็บ = สกิลฟื้นจากศพ (ยูนะ/เคท) หาไม่เจอ · ร่างระบบคู่ที่อีกตัวรอด กลับมาข้างตัวที่รอดตอนเปลี่ยนภูมิภาค (`Duo.placeCorpses` เดิม)
  · client (`BoardStage.jsx`): `me.gray.reaper` = ศพเป็นเป้าตีปกติแบบเดียวกับหนาม (ระยะ [1, 1] เสมอ)
- **ท่าที่ยิงตาเดินถัดๆ ไป**: กดแล้วเก็บสถานะชาร์จไว้ (เกรย์ `p.gray.charge { dir, cast, fire }`) · ฮุค `onActorReady` ของเทิร์นที่ต้องยิงคิวคลิป (`queueCutscene`) + ผลหลังคลิป (`deferAfterCutscene` → `skillBeat`) แล้วเรียก `engine.pausePlayingForCutscene()` → เล่นจบกลับเข้าตาเดินด้วยเวลาที่เหลือ
  · ผลระหว่างชาร์จ: ฮุค `onEndTurn` (เกรย์: จบเทิร์นที่กด ตรึงศัตรูที่ยังอยู่ในแนวจนถึงตอนยิง — ลงหลังลูปลดเทิร์นสถานะ จึงติดเต็มเทิร์นถัดไป)
  · ระหว่างชาร์จ: ฮุค `mov` = 0 · `range` = `[1, 0]` · `canUseSkill` = false · ไอเทม/จั่วไพ่ได้
  · ถูกข้ามตา (สตั้น/หลับ) ในเทิร์นที่ต้องยิง = `onEndTurn` เลื่อนไปเทิร์นหน้า · ตาย = ยกเลิก (`onDeath`)
  · ผลพื้นที่ (โผล่จากพุ่ม/หนาม) ลงตอนยิง: ฮุค `ownsAreaHit` + `engine.hitArea(p, tiles, ids)`
- **อาวุธสุ่มต่อการตี**: `strikeCard` เรียก `attackStyle` ก่อน `attackSound` — สุ่มอาวุธใน `attackStyle` แล้วให้เสียงอ่านอาวุธที่ได้ (เกรย์: ค้อน/เคียว · ระยะ 2 = ธนู)

---
## 23. เสียงพากย์ตามเหตุการณ์ / ของบนกระดานของผู้เล่น / ชั้นเลือดม้า / กระเด็นถึงขอบ (ไจโร — `characters/gyro_zeppeli.js` · `server/voice.js` · GRID_PLAN §7.11)
- **เสียงพากย์ตามเหตุการณ์** (`server/voice.js` — ระบบกลาง): ฮุค `voiceLines(p)` → `{ turn, strike, struck, basic, secondary, ultimate: [คีย์เสียง…] }` (คีย์ใน `client/src/audio.js` FILES)
  · `turn` = ถึงตาเดิน (`nextActor` — ตาที่ถูกข้ามไม่ดัง) · `strike` = ตีปกติ/ตีสวน (`attack.strike` รวมพลาด) · `struck` = โดนตีแล้วไม่หลบ · tier = ใช้สกิลสำเร็จ (`skills.useSkill` หลังลงผล)
  · หลายคีย์ = สุ่ม 1 ทุกครั้ง (คีย์เดียว/ไม่มีฮุค = ไม่แตะ `Math.random`) · ส่ง `sfx { sound, voice: playerId }` (`engine.sfx(sound, onlyFor, extra)`) → client ตัดประโยคเก่าของคนเดียวกันก่อนพูดใหม่ (Game.jsx `onSfx`)
- **ทรัพยากรที่ตีปกติต้องใช้**: ฮุค `range` คืน `[1, 0]` เมื่อหมด (ไม่มีช่องที่ตีถึง → ตีสวนก็ไม่ได้) · ใช้ทรัพยากรใน `onStrikeResolved` (ตีคน/ตีสวน) + `onStrikeObject` (ตีหนาม)
- **วัตถุบนกระดานที่เป็นของผู้เล่น** (ลูกเหล็ก): เก็บที่ตัวผู้เล่น (`p.gyro.balls [{ x, y, seq }]`) ไม่ใช่ตารางกลางรายช่อง — หลายคนตกช่องเดียวกันได้ · ไม่ขวางทาง · ตาย (`onDeath`) / เปลี่ยนแผนที่ (`onBoardPlaced`) ล้างเฉพาะของคนนั้น · state `players[].gyro` (ผู้ชมที่มองไม่เห็นเจ้าของยังเห็นลูก)
- **ชั้นเลือดรับดาเมจก่อนเกราะ**: ฮุค `absorbDamage(engine, p)` → true = รับ 1 หน่วย (`combat.layerAbsorb` — หลังโล่ ก่อนเกราะ ใน `dealMixed`/`dealArmorOnly`/`damageSoft` · `dealDirect` ข้าม) · ไจโร: ม้าเลือด 3 ตาย = ลงม้า + เรียกไม่ได้ 3 เทิร์น
- **ตีสวนแล้วผลักแทนถอย**: ฮุค `counterPush` ของผู้สวน → `{ push }` = ผู้ตีขยับ `Board.pushback` 1 ช่องเมื่อ push (ชน = ไม่ขยับ ไม่เสียเพิ่ม · `card.push = null`) — ไม่ถอยซ้อน · ผลักเป้าหลังฉากตี = `afterBoardAttack` → `engine.ice.pushUnit` (iceFx `knock` · ลงน้ำแข็งไถลต่อ)
  · ลูกตกช่องที่เป้าถูกผลักไป: ตีเอง = ทำนายช่องผลักตอน `onStrikeResolved` (`knockLand` → throw `land`) แล้ว `settleBall` ย้ายไปช่องจริงหลังผลัก/ไถล · ตีสวน = รอฮุค `afterCounterPush` แล้วค่อยส่ง throw (`land` = ช่องหลังผลัก)
- **เส้นทแยงแบบแตะทุกช่อง**: `touchLine(a, b)` (ลูกวิ่งกลับ) — เส้นผ่านมุมพอดี = ได้ทั้งสองช่องข้างมุม · รวมปลายทั้งสอง
- **กระเด็นถึงขอบ** (`planFlight` — วางแผนบนสำเนาตำแหน่ง ไม่แตะเกม จึงใช้คิดดาเมจล่วงหน้าใน `fixedStrikeDamage` / หน้าต่างคาดการณ์ได้): ทิศ 1 ใน 8 (`dir8`) · ช่องถัดไปนอกกระดาน = หยุด · สิ่งกีดขวางพังได้ = `engine.breakObstacles` · พังไม่ได้ (ช่องพัง/ร้านค้า/ร่าง) = ลอยข้าม (`jumps`)
  · คนขวาง = ดันออกข้างตั้งฉากกับทิศ (ช่องว่างใกล้สุด) · สองข้างไม่ว่าง = ดันนำหน้า (ดันต่อไม่ได้ = เป้าหยุด) · ช่องสุดท้ายยืนไม่ได้ = ถอยกลับตามทาง · ลงน้ำแข็ง = `Ice.forcedSlides`
  · พักฉากหลังฉากตี: ฟังก์ชันจาก `afterBoardAttack` คืน `{ hold, land }` (hold = 800 + 110 ms/ช่อง) → `boardAttack` ค้าง ATTACKING แล้วเรียก `land()` (ดาเมจตามช่องที่กระเด็น + ตรึง + คนที่ถูกชน −1) ก่อนจบตา
  · ตอนลูกแตะ: `fixedStrikeDamage(..., ctx)` คืน 0 (ctx.estimate = หน้าคาดการณ์ → ดาเมจจริงที่จะได้) · ฮุค `deferStrikeDamage(p)` → การ์ดฉากตี `byDeferDmg` = client ไม่ขึ้นเลขตอนปะทะ
- **ปุ่มพิเศษบน HUD** (ไม่ใช่ช่องสกิล): ฮุค `hudActions` → `players[].actions` (เจ้าตัวเห็น) → `HudCommand extra` · กด = socket `charAction { key }` → ฮุค `charAction` (เช็คตาเดิน + บรอดแคสต์เอง · ไม่ล็อกการเดิน ไม่กินโควตา)
- **นับเดินตรงจาก afterWalk**: บันทึกย้อน `{ undo: fn }` (`Ice.undoLay` เรียก fn · `walkUndoPatch` ข้ามบันทึกที่ไม่มี `k`) — ฮุคถูกเรียกใหม่ทุกครั้งด้วยเส้นทางเต็มหลังย้อนผลเดิม จึงคิดจากค่าก่อนเดินได้เสมอ
- **ดาเมจตามจังหวะเอฟเฟกต์** (วิชาลับไจโร): จับเวลาที่ลูกผ่านแต่ละคนด้วยสูตรเดียวกับ client (`SEC_T` = `SC` ใน gyroFx.js) แล้วเรียง `engine.skillBeat` เป็นช่วงต่อกัน (เวลาเท่ากันรวมเป็นจังหวะเดียว — `startPhaseTimer(0)` = รอ 1 วิ ห้ามส่ง 0) · ลงดาเมจแล้วส่ง `secretHit` ให้ client ขึ้นเลข · ทอยหลบ (`engine.skillDodge`) แยกขาไป/ขากลับตอนปล่อยลูก — ขาที่หลบพ้นส่ง `secretHit { dmg: 0, dodge: true }` · หลบทั้งสองขา = ไม่ถูกดึง (`secret.dodged`) · ลูกเหล็กทุกแบบหลบได้ (กลับคืนเจ้าของ `recall.dodged` · ดันคนขวางตอนกระเด็น)
- **จบตาเดินของตัวเอง**: ฮุค `onActorEnd(engine, p)` (`finishActor` — หลังเดินต่อ ก่อนผลของช่อง) · ไจโร: เสริมท่าไม้ตายที่ไม่ได้ตีหมดลง
- เอฟเฟกต์: `engine.boardFx("gyroFx", { kind, id, color, … })` ตามสัญญา §7.11 (`horse` ใช้ `mode`) · server ลงผลทันทีตอนส่ง แล้วพักฉากตาม `GYRO_FX` ผ่าน `engine.skillBeat` — client ค้างภาพเอง (`client/src/board/gyroFx.js`)

---
## 24. หยุดเวลา / ตัดการโจมตี / ตาเดินพิเศษ / ชั้นพื้นมีอายุ / กับดักล่องหน (ดิเอโก้ — `characters/diego_alt.js` · `server/timeStop.js` · GRID_PLAN §7.12)
- **ตัดการโจมตีทั้งก้อน** (`server/timeStop.js`): ฮุค `counterArmed(engine, p)` = ตั้งรับ · `combat.adjustIncomingDamage` เรียก `TimeStop.check` → ศัตรูที่เป็นฝ่ายของคนที่กำลังเดิน (`effectSourceId`) ทำให้ p เสียหาย > 0 = โยน `TimeStopInterrupt`
  · จุดย้อน: `TimeStop.mark()` จด snapshot (`structuredClone` ของ `match` + ผู้เล่นทุกคน ยกเว้นตัวจับเวลา/คิวฉาก/ฟิลด์การเชื่อมต่อ) — ต้นตาเดิน (`nextActor`) + ต้นคำสั่ง (`TimeStop.guard` ห่อ `useSkill` / `attackTarget` / `moveTo` / socket `onUnitEvent` ทุกคำสั่ง) · จดเฉพาะตอนมีคนตั้งรับเป็นศัตรูของคนที่เดิน (ไม่มี = ไม่จด ไม่ตัด)
  · จับการตัด: `guard` + `timers.tick` (ผลที่ลงทีหลังในฉาก) → `catchInterrupt`: ย้อนสถานะ (คงตัวอ็อบเจกต์ผู้เล่นเดิม) · ล้างคิวฉาก · ฮุค `onCounterStop(engine, ผู้ตั้งรับ, ผู้โจมตี)` (จองตาพิเศษ) → ตาพิเศษได้ `resume` = ตาของผู้โจมตี (`actorId/action/duo/เวลาที่เหลือ`) → จบตาพิเศษแล้ว `action.resumeFrom` กลับไปเล่นต่อ (ถูกย้ายระหว่างนั้น = ล็อกการเดิน · ตาย = จบตานั้น) · `action.runExtras()` เล่นคิวตาพิเศษทันที
  · `combat.runHook` โยนการตัดต่อขึ้นไป (ไม่กลืน) · เทสต์ที่เรียก `doAttack` ตรงๆ ไม่มีจุดย้อน = ไม่ตัด
- **ตาเดินพิเศษ**: `engine.timeStop.queueExtra(id, kind)` → `nextActor` เล่นก่อนเลื่อนลำดับ (`actorIndex` ไม่ขยับ — จบแล้วไปคนถัดไปของลำดับเดิม) · `match.action.extra = kind`
  · ฮุค `onExtraTurn(engine, p, kind)` หลังตั้งตา+นาฬิกา (พักฉากด้วย `skillBeat` + `pausePlayingForCutscene` ได้) · `extraTurnOutro(engine, p, kind)` → วินาทีพักฉากก่อนจบตาจริง (ครั้งเดียว — `finishActor` เรียกซ้ำหลังฉาก)
  · ฮุค broadcast `onOrderBegin(engine)` (`beginOrder` หลังเรียงลำดับ) — จองตาพิเศษต้นเทิร์น · `match.extraTurns` ล้างทุก `dealRound`
- **หยุดเวลา (ดาเมจลงตอนเวลาเดินต่อ)**: `engine.timeStop.freeze(byId)` จดเลือด/เกราะ/โล่/สถานะของทุกคน · ระหว่างนั้น `combat.instantDeath` ค้างการตาย (`holdsDeath`) · `view` ส่งค่าที่จดไว้แทนค่าจริง (`frozenView`) + `state.timeFreeze = { by }`
  · `unfreeze()` → คนที่เลือดหมดตกรอบพร้อมกัน (ในนามผู้หยุด) → `[{ id, dmg, kill }]` · ระหว่างหยุดไม่มีใครตั้งรับได้ (`check` ข้าม)
- **ฮุคใหม่ (broadcast — ถามทุกโมดูล)**: `movPenalty(engine, p, from)` → โทษระยะเดิน (`action.movOf` · from = ช่องเริ่มตา) · `walkTrap(engine, p, tile)` → ข้อมูลกับดัก + `springTrap(engine, p, tile, info)` (เดินเหยียบ = หยุดช่องนั้น การเดินจบ — ก่อนชนคนที่มองไม่เห็น)
  · `onForcedMove(engine, u)` (`Ice.pushUnit` / `Ice.forcedSlides` ทุกการย้าย ไม่ว่าจะลงน้ำแข็งไหม) · `boardPublic(engine)` → คีย์ที่รวมเข้า `state.board`
- **ชั้นพื้นมีอายุ** (`match.board.diego = { oil, fire, ash }` "x,y" → { owner, until }): หายเองเมื่อเปลี่ยนแผนที่ · ไฟลาม = BFS แอ่งน้ำมันติดกัน 4 ทิศ · ต้นเทิร์นยืนบนกองไฟ = `onRoundStartTick` (ลงกับ p เอง)
- **กับดักล่องหน** (ตาข่าย — `p.diego.nets`): state เห็นเฉพาะเจ้าของ (`diegoState(engine, p, viewer)`) · เอฟเฟกต์วาง = `engine.boardFxTo([id], …)` (ส่งเฉพาะคน)
- **ม้ากลาง** `characters/_horse.js` (`fresh / setMounted / absorb / action / toggle / cooldown`) — ดิเอโก้ใช้ · ไจโรยังมีโค้ดม้าของตัวเอง (กติกาเดียวกัน)
- **ปุ่มหลายตัวเลือกที่ไม่กินโควตา + ไม่ล็อกการเดิน**: `skipsTurnQuota` + `ignoresTurnQuota` + `keepsMove` ของ tier นั้น · โควตาเฉพาะตัวนับใน `canUseSkill` (คลังเครื่องมือ 2 ครั้งต่อเทิร์น)
- เสียงระหว่างหยุดเวลา: client (`Game.jsx`) เห็น `state.timeFreeze` = `suspendMusic()` (เพลงทุกเพลงหยุด · ไม่มีเสียงวน — ผู้ใช้เอาเสียงนาฬิกาออก) · dev: `ECHO_DEV_DIEGO_CUNNING=10` เริ่มเกมพร้อมเล่ห์เหลี่ยม (launch `server-diego`)
- เอฟเฟกต์: `engine.boardFx("diegoFx", { kind, id, color, … })` ตามสัญญา §7.12 · `frozen: true` = เกิดระหว่างหยุดเวลา (client ค้างของกลางอากาศจน `timeResume`)

## 25. แต้มสกิลเฉพาะตัว / ตีทะลุเกราะ / ตีเพิ่มในตาเดิน / กันการโจมตีทั้งก้อน / ล่องหนที่คนใกล้เห็น (เฟิร์น — `characters/fern.js` · GRID_PLAN §7.14)

- **กันการฟื้นแต้มสกิล**: ฮุค `blocksSkillGain(p, src)` → true = `combat.addSkill` ไม่เพิ่ม (src: `"item"` / `"card"` / `"passive"` / `"journey"` / ไม่ระบุ = จบเทิร์น·โบนัสกลางวัน·ยูนะ) · `combat.skillGainBlocked(p, src)` ใช้ที่เงินคืนทะเลทราย (`skills.js`) · ฟื้นของตัวเองส่ง src เฉพาะ (เฟิร์น `"fern"`)
- **ราคาฟรีจริง**: ฮุค `skillFree(p, tier, opts)` → true = `skillCostOf` คืน 0 ก่อนคิดภาษีกลางคืน/การเดินทาง/ภาระเวท (เฟิร์น: ซ่อนเร้นมานา เข้า/ยกเลิก)
- **ตีปกติทะลุเกราะ**: ฮุคของผู้ตี `strikePierces(engine, attacker, target)` → true = `attack.strike` ลงดาเมจด้วย `dealDirect` (ข้ามเกราะ/ชั้นม้า · โล่ยังกัน) แทน `dealMixed` · ถามทุกเป้า (เป้าหลัก + คนในแนว) · บันทึกขึ้น "(ทะลุเกราะ)"
- **ผลหลังฉากตีปกติ 1 ครั้ง**: ฮุค `afterStrike(engine, p)` ใน `done` ของ `strikeTarget` — ครั้งเดียวต่อการตี ทุกเป้า (คน/หนาม/ศพ) ก่อน `extraStrike`/จบตา
- **ตีเพิ่มในตาเดิน**: ฮุค `extraStrike(engine, p)` → true (ฮุคหักครั้งที่ตุนไว้เอง) = ตีปกติจบแล้วกลับเข้าตาเดิน (`action.resumeAction` — เวลาที่เหลือ · เดินยังล็อก) แทน `finishActor` · เรียกใน `done` ของ `strikeTarget` หลัง `afterStrike`
- **ถูกโจมตี / กันทั้งก้อน**: ฮุคของเป้า `onAttacked(engine, p, attacker, kind)` (`combat.notifyAttacked`) ถูกเรียกที่ `strike()` ก่อนทอยหลบ ("strike" — รวมตีสวน/หลบพ้น) · `skillDodge` ("skill") · `adjustIncomingDamage` เมื่อศัตรูทำให้เสียหาย ("damage") — ถูกเรียกซ้ำได้ในการโจมตีเดียว ฮุคต้องแยกเอง
  - `blocksAttack(engine, p, attacker)` → `{ name, img }` = การโจมตีนี้เป็น 0 (`adjustIncomingDamage` คืน 0 · ฉากตีขึ้นเลข 0 + ป้ายฝั่งป้องกัน · `skillStrike` คืน `{ blocked: true }`)
  - **การโจมตีครั้งเดียวกัน** = ผู้โจมตี + เทิร์น + คนที่กำลังเดิน + `engine.commandSeq` (`match.commandSeq` เพิ่มทุกคำสั่งผู้เล่นใน `TimeStop.guard` · ผลที่ลงทีหลังในฉากได้เลขเดิม · ต้นเทิร์น/ต้นตาเดินแยกด้วยคนที่กำลังเดิน)
- **ล่องหนที่คนใกล้เห็น**: ฮุคของเป้า `seenBy(engine, viewer, target)` → true = ข้ามเช็ค `stealthed` ใน `hiddenFromOne` (พุ่มหญ้า/ม่านแดงยังบัง)
  · viewer ที่ส่งให้ฮุคคือ **ช่องที่มอง** (`Visibility.eyeOf`): ยังเดินต่อได้ = ร่างเงาที่ `pos` เป็นช่องเริ่มตา (`action.eye || action.from`) · ล็อกการเดิน/ไม่ใช่ตาตัวเอง = ตัวจริง — ใช้กับ `summon.sight` และพุ่มผืนเดียวกันด้วย (ผู้ใช้สั่ง 2026-10-24 — กันเดินวนหาคนล่องหน)
- **ลงมือแล้วปรากฏตัว แยกชนิด**: `Visibility.onHostileAct(p, how)` → ฮุค `onReveal(engine, p, "act", how)` — how = `"strike"` ตีปกติ (คน/หนาม) · `"slide"` ไถลชน · `"item"` ใช้ไอเทมใส่คนอื่น (นกหวีด) — เฟิร์นออกจากซ่อนเร้นมานาทุกแบบยกเว้น `"item"` (ก่อนลงผล)
- `engine.hiddenFrom(viewer, t)` / `engine.hiddenFromUnit(p, t)` = การมองเห็นจาก `server/visibility.js` · `engine.commandSeq`
- เฟิร์น — ค่าที่ลงโค้ด: Energy 10 เริ่มเต็ม · Zoltraak 2 Energy ต่อการตี (`onStrikeResolved` เป้าหลักครั้งเดียว · `onStrikeObject`) ดาเมจฐาน 2 · นับการตี (`afterStrike`) ครบ 5 → ครั้งที่ 6 ไม่เสีย Energy (`range` ไม่ปิดแม้ Energy < 2) + `strikePierces` + จบฉากตีรีเซ็ทคูลดาวน์ทั้งหมด (ร่าย/เพิ่มระยะ/ซ่อนเร้น รวมคูลดาวน์เริ่มเกม/การกัน) แล้วนับ 0 · การกัน: กันเทิร์น N → พร้อม N+3 · ร่ายต่อเนื่อง N → N+2 (`extraStrike`) · เพิ่มระยะ N → N+2 (`range` → `[1, 6]` จนกว่าจะตี · ค้างอยู่กดซ้ำไม่ได้)
  · ซ่อนเร้นมานา: เริ่มเกมพร้อมที่เทิร์นแรก + 4 (ตั้งใน `onRoundStartTick` เทิร์นแรก — `roundNumber` เริ่มที่ `startRound` ปกติ 1 → เทิร์น 5) · เข้า +4 · ต้นเทิร์น +2 · ฟื้นพลังชีวิต 1 ต้นเทิร์น N+2, N+4 … · เดิน/จั่ว/ไอเทมได้ · ไม่กินโควตา (`skipsTurnQuota` · ยกเลิก `ignoresTurnQuota`) · ไม่ล็อกเดิน (`keepsMove`) · ออก (ยกเลิก/ตี/ใช้สกิลอื่น/ถูกโจมตีที่ไม่ถูกกัน) N → พร้อม N+4 · ถูกโจมตี = สตั้นเต็มเทิร์นถัดไป (`onEndTurn` → `applyBuff` ไม่ทอยต้าน)
- state `players[].fern` = `{ conceal, count (0–5), empowered, boost, shieldCd, basicCd, boostCd, concealCd }` (cd = เทิร์นที่เหลือ · 0 = พร้อม) · คนที่มองไม่เห็น (`unseenPub`) ได้ `{ conceal: false, count: null, empowered: false, boost: false, …Cd: null }` · `skillLocks` ครบ 3 ช่อง · ท่าไม้ตายระหว่างซ่อนเร้น `skillPub { active: true }` + `skillLocks.ultimate.free`
- เอฟเฟกต์ `fernFx` (`client/src/board/fernFx.js`) `{ kind, id, at }` ส่งเฉพาะคนที่มองเห็นเฟิร์น (`boardFxTo`): `cast` · `boost` · `conceal` (ฝ่ายตัวเอง) · `unveil` · `shield` · `empower` (ตีครบ 5) · `reset` (ครั้งที่ 6 จบ) · ตีปกติ `attackStyle` = `"fernZoltraak"` / `"fernZoltraakMax"` (ครั้งที่ 6) · เสียง `fern_zoltraak` / `fern_zoltraak_max` / `fern_cast` / `fern_boost` / `fern_conceal` / `fern_unveil` / `fern_shield`
---
- **ท่าตีปกติที่ร่ายก่อนปะทะ**: ฮุค `attackFxExtra(p)` → วินาทีที่ยืดฉาก ATTACKING (`attack.playAttackCard`) · เฟิร์น +1 วิ: Zoltraak กางวงเวท 1.5 วิแล้วลำแสงถึงเป้า · client เล่นไฟล์เสียงตั้งแต่ต้นวงเวท (`FERN_SFX_LEAD` = ตำแหน่งเสียงระเบิดในไฟล์ `fern_zoltraak_full.mp3`) ให้เสียงระเบิดตรงจังหวะปะทะ
## 26. ชั้นมิติ / ยูนิตที่ถูกเรียก / ฮุคหลังจบตา / target รูปเฉพาะ (วาเลนไทน์ — `characters/funny_valentine.js` · `server/dimension.js` · `server/summon.js` · GRID_PLAN §7.13)
- **ชั้นมิติ** (`server/dimension.js`): `p.dim` = `null` (กระดานหลัก) | สตริง (`"veil:<id>"` / `"par:<id>:<n>"`) — แยกเฉพาะตัวคน · แผนที่/สิ่งกีดขวาง/ของบนพื้น/ร้าน/ร่าง ใช้ร่วมทุกชั้น
  · `action.boardUnits(ref)` = คนชั้นเดียวกับ `ref` (playerId / ผู้เล่น · ไม่ส่ง = ชั้นของ `effectSourceId` → `actorId` → หลัก · `"*"` = ทุกชั้น — หาช่องตั้งร้าน) → เดิน/ขวาง/สกิลพื้นที่/ผลัก/ไถล/ถอย แยกชั้นเอง · `tileFree(x, y, selfId)` / `nearFreeTile(pos, selfId)` นับตามชั้นของ selfId
  · เล็งต้องชั้นเดียวกัน: `resolveArea` target · `attackTarget` · ตีสวน · ขี่ · คาดการณ์ผล (`forecastFor`)
  · ตาข่ายกันเหนียว: `combat.adjustIncomingDamage` / `applyDebuff` — ต้นตอ (`effectSourceId`) คนละชั้นกับเป้า = ไม่มีผล · ไม่มีต้นตอ (ผลสนาม/ลุกไหม้ต่อเทิร์น) = ถึงทุกชั้น
  · เดินทะลุ: `Dim.enter(p, dim, { ghost: true })` → `Board.reachable(..., { ghost: true })` (`reachableGhost` — ก้าวละ 1 เหลือแค่ขอบกระดาน · `trailCost`/`stepPath` รองรับ) · `walkTo` ไม่เหยียบน้ำแข็ง/กับดัก/ชนคนที่มองไม่เห็น · ไม่ได้ผลของช่องตอนจบตา · ไม่โดนโทษเดิน (`movPenalty`) · client ใช้ `boardRules.js` ชุดเดียวกัน
  · ออก: `Dim.leave(p)` (ช่องเดิมไม่ว่างบนกระดานหลัก = `nearFreeTile`) · `placeOnBoard` = `Dim.resetAll()` · `engine.dim.{ layerOf, same, ghost, enter, leave, membersOf }` · state `players[].dim`
- **ยูนิตที่ถูกเรียก** (`server/summon.js`): ระเบียนใน `match.players` id `<เจ้าของ>~s<n>` + `summon: { kind, ownerId, side, controlled, until, mov, range, maxHp, maxArmor, look, targetId, …data }`
  · `Duo.sideKey` = `summon.side` (คุมได้ = ฝ่ายเจ้าของ · ไม่คุม = id ตัวเอง → ศัตรูของทุกคน) · `baseMovOf`/`rangeOf`/`maxHpOf`/`maxArmorOf` อ่าน `summon.*` ก่อนฮุค
  · ไม่ถือไพ่ (`Duo.inGame` false · `dealRound` ไม่แจก · ไม่อยู่ใน `turnOrder` · ไม่ได้แต้ม/เหรียญจบเทิร์น) · ไม่มี socket (`broadcastState` / `emitBoardFx` / `emitVisible` / `seenBy` ข้าม) · ไม่นับฝ่าย/ผู้รอด (`Duo.sideCount` · `gameOver` · `aliveTeamIds`) · `filterLog` ไม่ตัดบันทึกตามชื่อยูนิต
  · ตาย (`combat.instantDeath`): ไม่มีศพ/ขี่/QTE · **ไม่ยิง `onDeath`/`onKill`** ของตัวละคร → ฮุค `onSummonDeath(engine, เจ้าของ, ยูนิต)` ของโมดูลเจ้าของ · `Summon.remove(p)` = เอาออกเงียบๆ · ระเบียนที่ตายลบตอนจบเทิร์น (`sweep`) และไม่ส่งใน state
  · คุมได้ (`controlled: true`): `skillPoints gold inventory cards` ใช้ร่วมกับเจ้าของ (getter แบบระบบคู่) · `Duo.turnUnits(owner)` = ตัวของฝ่าย + ยูนิตคุมได้ → `nextActor` เริ่ม `match.duo` เมื่อมีมากกว่า 1 ตัว · เรียกกลางตา = `finishActor` แปลงเป็นตาแบบระบบคู่ต่อทันที · ตัวละ `CONTROL_SECONDS` (20) · หมดเวลา = ไปยูนิตถัดไป (`Duo.nextUnit({ summonsOnly })`) · state `duoOf` = เจ้าของ
  · ยูนิตใช้สกิล/ไอเทม/ซื้อของ/ขี่ไม่ได้ · `placeOnBoard` / `Duo.teardown` ลบหมด · `TimeStop.restore` ลบยูนิตที่เกิดระหว่างการกระทำที่ถูกตัด
  · `engine.summon.{ spawn, remove, ofOwner, controlledOf, CONTROL_SECONDS }` · state `players[].summon = { kind, ownerId, look, targetId, until }`
- **ฮุคหลังจบตา** — broadcast `afterActorEnd(engine, p)` → วินาที (ค่ามากสุดของทุกโมดูล): `finishActor` หลังผลของช่อง ก่อนไปตัว/คนถัดไป (ทุกตัวของระบบคู่) · > 0 = ค้าง ATTACKING แล้วเรียก `finishActor` ซ้ำ — `match.action.endDone` กันผลจบตา (canto / outro / `onActorEnd` / ขี่ / ช่อง) ลงซ้ำ · ฮุคลงผลเองทันทีแล้วส่ง fx
- **ฮุคดาเมจจริง** — broadcast `onDamageDealt(engine, ต้นตอ, เป้า)`: ทุกหน่วยที่เป้าเสียพลังชีวิต/เกราะ/เลือดชั่วคราวจริง (`combat.tookDamage` · ต้นตอ ≠ เป้า) · แยก "การโจมตี 1 ครั้ง" ด้วย `engine.cmdSeq` (`match.cmdSeq` +1 ต่อคำสั่งของผู้เล่นชั้นนอกสุด — `TimeStop.guard`)
- **target รูปเฉพาะ**: `area: { kind: "target", cells: [[dx, dy], …] }` = เป้าต้องทับช่องตามรูปนับจากช่องผู้ใช้ (แทน `range` — ใส่ `range` ไว้เป็นป้าย) · view ส่ง `cells` ต่อ (client ไฮไลต์)
- วาเลนไทน์: หลบสายตา = มิติ ghost + `stealthed` + `untouchable` · กระดานคู่ขนาน = มิติไม่ ghost (ศัตรูในแนว + ตัวเอง) · ตัวที่เหมือนกัน = ยูนิตไม่คุม (`characterId: "valentine_double"` ไม่มีฮุค · หน้าตาเป้าผ่าน `summon.look` → view ใช้ชื่อ/รูป/สีเป้า) วิ่ง+ชนใน `afterActorEnd` (ต้นตอ = ตัวเหมือน ชั้นเดียวกับเป้า · ชนทอยหลบ `skillDodge(วาเลนไทน์, เป้า)` — หลบ = ไม่เสียหาย ตัวเหมือนยังสลาย · 2026-11-15) · ร่างแยก = ยูนิตคุมได้ `characterId` เดียวกับตัวจริง (ฮุคแยก `isVal` / `isValUnit`) · ธงชาติ = `boardPublic` → `state.board.valentine.flags`
- เอฟเฟกต์ `engine.boardFx("valentineFx", { kind, id, … })` + `engine.skillBeat` ตาม `VAL_FX` (client `valentineFx.js`) · เสียง `val_*` / เสียงพากย์ `val_v_*` (GRID_PLAN §7.13)

## 27. พุ่มดอกไม้มีอายุ / กำแพงตีแตก / เดินตามดอกไม้ / คริ ×3 / หลบเฉพาะตัว / คลิปก่อนฉากตี / เลือกหลายเป้า (เซลิน — `characters/celine.js` · `server/flora.js` · GRID_PLAN §7.15 · สัญญาข้อมูล `.claude/plans/celine-contract.md`)
- **ชั้นพุ่มดอกไม้** (`server/flora.js`): `match.board.flora = { "x,y": { owner, left, made } }` → special `"bloom"` (`Board.TERRAIN_INFO.bloom` — หลบหลีก +20% · `bush` · `flower` · เดิน 1 ก้าว) · รวมเข้าแผนที่ใน `Ice.overlayOf` เป็นชั้นบนสุดของ special (ใช้เลขรุ่น `match.board.iceVer` ร่วม) · นับเวลาลงใน `Ice.onEndTurn` (`Flora.tick`)
  · `Flora.lay(map, tiles, owner, turns, { made, keep })` → บันทึกที่ปลูก (`keep` = ช่องที่มีพุ่มอยู่แล้วไม่แตะ) · `undo(recs)` · `clear(k)` · `canBloom(map, x, y)` (ไม่ใช่สิ่งกีดขวาง/ร้าน — มีคนยืนได้) · `publicInfo()`
  · **วางทับ = ของทีหลังชนะ**: ปลูกพุ่ม = ลบธารน้ำแข็ง/พื้นเปียกช่องนั้น · `layIce` / `layWet` / `placeSpike` / `placeWall` = ลบพุ่ม (`layIce` คืนพุ่มตอนย้อนการเดิน — บันทึก `flora`) · ช่องพิเศษของแผนที่ถูกพุ่มบังจนพุ่มหาย
  · ปลูกระหว่างเดิน (`afterWalk`) คืนบันทึก `{ k, undo }` — `walkUndoPatch` ถอดพุ่มออกตอนวางเส้นทางจากช่องเริ่มตา (กันเดินซ้ำแล้วได้ช่องฟรี)
- **ทางที่ถูกพาผ่าน (ถูกผลัก/กระเด็น/ดึง)**: ฮุค broadcast `onForcedMove(engine, u, tiles, ctx)` — `tiles` = ช่องเดิม → ช่องที่ลง + ทางไถล (`Ice.pushUnit` คิดเอง · `Ice.forcedSlides` จาก `m.path` → `m.from`/`m.via` (แนวตรง — `via` ไม่เล่นภาพ knock ซ้ำ) → แค่ `m.to` · `m.warp` = ไม่มีทาง) · `ctx` = ชุด iceFx ที่ยังไม่ส่ง (pushUnit — ต่อเหตุการณ์ท้ายชุดได้) / null
  · ผู้ใช้: เซลิน (พุ่มดอกไม้ตามทาง) · Ice Spike (ธารน้ำแข็งตามทาง + เหตุการณ์ `lay`) · ดิเอโก้ (ตาข่าย — ไม่ใช้ tiles) · คนย้ายตัวคนอื่นเองควรส่ง `from`/`via`/`path` ให้ (ไจโร breaker/ดึง/ดัน · ไรโด Strium Ray ส่งแล้ว)
- **เสียงพากย์ตอนตีที่ขึ้นกับผล**: `voiceLines(p).strike` ว่าง แล้วเล่นเองใน `preAttackClip` (รู้ผลคริแล้ว — เซลิน: ติดคริไม่เล่น ไม่ทับคลิป)
- **การมองเห็นใช้แผนที่รวมชั้นแล้ว** (`Visibility.inBush` / `hiddenFromOne` → `engine.boardMap()`): พุ่มที่สร้างระหว่างเกมซ่อนตัวได้ · น้ำแข็ง/พื้นเปียกที่ทับพุ่มดอกไม้ของแผนที่ = ไม่ใช่พุ่มแล้ว · ฮุค `bushExposed(p)` → true = ซ่อนในพุ่มไม่ได้เลย (เซลิน)
- **กำแพงน้ำแข็ง** = ระเบียนในชั้นหนาม `{ lv: 1, armor: 1, wall: true }` terrain `"icewall"` (`Ice.placeWall / removeWall / wallsOf / isWallKind`) → ใช้ทางตีหนามเดิมทั้งหมด (เป้า `"spike:x,y"` · สกิลพื้นที่ · ปืน) โดนครั้งเดียวแตก (`lowerSpike` ส่ง `celineFx wallBreak`) · ไม่ขึ้น Lv (Ice Surge) · ไม่นับเวลาในชั้นหนาม (เจ้าของถอนเอง) · ไถลชน = ชนสิ่งกีดขวางธรรมดา · ตัวใหญ่เหยียบไม่ได้ · ตัว 3×3 เดินพังได้ (`breakObstacles`) · `publicInfo().spikes[i].wall`
- **เดินตามดอกไม้ไม่เสียก้าว**: `Board.stepCost(map, x, y, opts)` — `opts.flowerWalk` + ช่องที่ `TERRAIN_INFO[...].flower` = 0 ก้าว (`reachable` / `trailCost` / `stepPath`) · server ส่ง `flowerWalk` จากฮุค `flowerWalk(p)` (`action.flowerWalk` — ถูกตรึง = ไม่ได้) · state `players[].flowerWalk` → client `optsOf(p)`
- **คริ**: ฮุค `critMult(p)` → ตัวคูณ (ไม่มี = ×2 · `Journey.applyCrit(…, mult)` · ป้าย "คริติคอล ×N") · ฮุค `ownEvade(p)` → หลบหลีกเฉพาะตัว % (ทอยหลังสถานะหลบหลีก ก่อนช่องพุ่ม · ตีปกติ + `skillDodge` + `estimateHitOn` · แม่นยำเจาะได้ · ทอยเฉพาะคนที่มี)
- **คลิปก่อนฉากตี**: ฮุค `preAttackClip(engine, ผู้ตี, card)` → คีย์คัตซีน = เล่นก่อนฉากตี (`attack.playAttackCard` — คัตซีนที่ค้างคิวอยู่เดิมเล่นหลังฉากตีตามปกติ) · เซลิน: `card.crit` → `celineCritSword` / `celineCritMage`
- **area ใหม่**: `target` + `count: N` = เลือก N คนต่างกัน (ทุกคนผ่านกติกาเดียวกัน — `targetOk`) · `tile` + `rect: [w, h]` = สี่เหลี่ยมกลางช่องที่เลือก (`tileArea`) · socket `useSkill` รับ `orient: "h" | "v"` → `opts.orient` (`skillArea` เลือก rect ตามแนว)
- เอฟเฟกต์ `engine.boardFx("celineFx", { kind, id, color, … })` (client `celineFx.js`) · เสียง `celine_*` / เสียงพากย์ `celine_v_*` · ตีปกติ `attackStyle` = `celineDagger|Dragon|Great|Fire|Wind|Thunder`

## 28. ปุ่ม HUD เลือกช่อง (เดิมของทาคุโตะ — ตัวละครและห่วงเวลาซีโร่ถูกลบ 2026-11-15)
- **ปุ่ม HUD เลือกช่อง**: `hudActions` คืน `tiles: [{ x, y }]` = client เข้าโหมดเลือกช่องก่อนส่ง → socket `charAction { key, tile }` → ฮุค `charAction(engine, p, key, { tile })` (ไม่มี tiles = ส่งทันทีแบบเดิม)

## 29. ตัดผลสกิล / ช่องพัง / ร้านค้าถูกพัง / สังหารทันทีรวมโอกาส / ผลก่อนการตีลง (เรียวกิ — `characters/ryougi.js` · `server/sever.js` · GRID_PLAN §7.17 · สัญญาข้อมูล `.claude/plans/ryougi-contract.md`)
- **ตัดผลสกิล** (`server/sever.js` · `engine.sever` / `engine.severStamp`): ฮุคตัวละคร `severables(engine, p)` → `[{ key, label, at, cancel() }]` = ผลสกิลของตัวเองที่ทำงานอยู่ (ท่าไม้ตาย/สถานะจากสกิล · ร่างแปลง · ท่าที่รอ trigger · ท่าชาร์จ · โหมดเปิด/ปิด)
  · `at` = จด `engine.severStamp()` ตอนเปิดผล (ใหม่กว่า = เลขมากกว่า) · `cancel()` = ปิดแบบเดียวกับหมดเวลาเอง (กลับร่างเดิม · สกิลเข้าคูลดาวน์ตามปกติ — ผู้ใช้ตัดสิน 2026-10-22) · ไม่มีอะไรทำงาน = `[]`
  · `Sever.cut(engine, t)` ตัดอันล่าสุด 1 อย่าง → `{ key, label }` | null · ตัวละครใหม่ที่มีผลค้าง **ต้อง** เขียน `severables` ด้วย (ไม่งั้นรากฐานจิตตัดไม่ได้)
- **ผลก่อนการตีลง**: ฮุคผู้ตี `beforeStrikeHit(engine, ผู้ตี, เป้า, { counter })` → ชื่อป้ายฉากตี — เรียกใน `attack.strike` หลังด่านหลบทุกแบบ ก่อนทอยสังหาร/ดาเมจ (ท่าที่รอ trigger ของเป้าถูกตัดก่อนดาเมจลง)
- **สังหารทันทีรวมโอกาส**: ติดเนตรมณะ = ทอยครั้งเดียวด้วย `NETRAMANA_KILL_CHANCE` + ฮุค `killChance` (เรียวกิ 20 + 5 = 25% — ท่าไม้ตายของเรียวกิทอยเองด้วยกติกาเดียวกัน `skillKillChance`) · ไม่ติด = ทอยตามฮุค · ตาย = ฮุคผู้ตี `onInstaKill(engine, ผู้ตี, เป้า, at, "strike")` (at = ช่องก่อนตาย)
- **ช่องพัง** (`match.board.chasm` ["x,y"…] · `engine.addChasm(keys)` → คีย์ที่เพิ่งพัง): `action.layeredMap` ทับทุกชั้นด้วย terrain `"chasm"` (ลบช่องพิเศษ/จุดฟื้นฟูช่องนั้น) ·
  เป็นสิ่งกีดขวางทุกกติกา (เดิน/ยืน/ถูกผลักเข้า/วาร์ปลง/ตั้งร้าน `pickShopSpot`) แต่ไม่บังการตี · อยู่ใน `Board.UNBREAKABLE` (ตัวใหญ่เดินพังไม่ได้) · `placeOnBoard` ล้าง = เปลี่ยนภูมิภาคแล้วหาย
- **ร้านค้าถูกพัง**: `engine.razeShop()` → `shopPos` null + `match.shopRazed` → `shopDue` ไม่ตั้งใหม่จนครบรอบย้ายร้านตามปกติ (`relocateShop` / `placeOnBoard` ล้างธง)
- **เรียวกิ**: สถานะ `p.ryougi` { eyesReady, mendReady, ultReady, eyesAt, bloomAt, mindSeq } · สถานะ `ryougiMind` (รากฐานจิต — ใช้แล้วหมดใน `afterStrike` ด้วย `mindSeq === engine.cmdSeq`) · `ryougiBloom` (หลังท่าไม้ตาย: `damageBonus` +1 · ฉากตี `ryougiLeap` · `attackFxExtra` 0.5)
  · ตีปกติ `range` [1, 2] + `attackLane` + ฮุค `laneLen` 2 (เล็งได้ห่าง 1–2 · ฟันแนว 2 ช่องหน้าตัว · `Board.laneOf(…, len)` · state `players[].laneLen`) · ท่าไม้ตาย: `skillBeat` 1.2 วิ (พุ่ง) → ทอยหลบทีละคน (`engine.skillDodge` · หลบพ้น = ข้ามทั้งหมด · `crumble.dodged`) → ดาเมจ/ขโมยแต้ม/สังหาร 5% → `breakObstacles` + `razeShop` + `addChasm` → ลงช่องท้าย → ผลักออกข้าง (`pushOut` — ว่างสองข้างสุ่ม · ไม่ว่าง = ช่องว่างใกล้สุด · ศพย้าย `p.corpse`) → `Ice.forcedSlides` (via) → `skillBeat` 1.1 วิ → บัฟ
  · กองเลือด `match.board.ryougiBlood` → `boardPublic` `ryougi.blood` · ผู้ถูกสังหาร `p.ryougiSlain` (state `players[].ryougiSlain`) · เพลง `skillMusic` `ryougi_eyes` / `ryougi_bloom` (เปิดใหม่กว่าชนะ)
- เอฟเฟกต์ `engine.boardFx("ryougiFx", { kind, id, color, at, size, … })` (client `ryougiFx.js`) · ตีปกติ `attackStyle` = `ryougiSlash|ryougiLeap` · เสียง `ryougi_*` / เสียงพากย์ `ryougi_v_*`

## 30. ตีกรอบ / ตีซ้ำหลายฮิต / ราคาเกินเพดาน / ไอเทมที่ใช้ไม่ได้ (ชิโร่ — `characters/emiya_shirou.js` · GRID_PLAN §7.18 · สัญญาข้อมูล `.claude/plans/emiya-contract.md`)
- **ตีปกติเป็นกรอบ**: ฮุค `strikeRect(p)` → `[ลึก, กว้าง]` (ชิโร่ Nine Lives [2, 3]) — เล็งตามระยะแมนฮัตตัน (`range`) · ทุกศัตรูในกรอบทางทิศของเป้าโดน (`action.laneVictims` → `Board.rectToward(map, x, y, size, เป้า, ลึก, กว้าง)` — ทิศ = แกนที่เป้าห่างจากกลางตัวมากกว่า เท่ากัน = แนวนอน)
  · ไม่ใช้ร่วมกับ `attackLane` · client ได้ `players[].strikeRect` (ไฮไลต์แผนตีใน BoardStage `planFor`) · ฉากตีได้ `card.byLane` = ช่องในกรอบ
- **ตีซ้ำเป้าเดิมในการตีครั้งเดียว**: ฮุค `strikeRepeat(p)` → จำนวนฮิตเพิ่ม (ชิโร่ Kanshou & Bakuya 1 = 2 ฮิต แบบอาวุธ Brave) — `attack.boardAttack` เรียก `strike()` เต็มท่อซ้ำ (หลบ/คริ/ผลตีโดน/`onStrikeResolved`) จนเป้าหรือผู้ตีตาย ·
  ผลอยู่ใน `card.repeat` [{ dmg, dodge, kill, crit, skills }] · ฉากตียาวขึ้น 0.5 วิ/ฮิต · client เล่นฮิตเพิ่มห่าง `EMIYA_REPEAT_MS` (300ms) หลังฮิตแรก (ตกรอบที่ฮิตไหน ระเบิดตอนนั้น) · `afterStrike` ยังเรียกครั้งเดียวต่อการตี
- **ราคาตั้งต้นเกินเพดาน `SKILL_COST_MAX`** (ชิโร่ UBW 12): `skills.skillCostOf` คงราคาเดิม — เพดานกันแค่ตัวปรับขาขึ้น (กลางคืน/การเดินทาง/ภาระเวท) ไม่ให้ดันเกิน `max(SKILL_COST_MAX, ราคาเดิม)` · ความจุแต้มเฉพาะตัวเพิ่มระหว่างเกมได้ด้วยฮุค `maxSkill(p)`
- **ไอเทมที่ไม่มีผล = ใช้ไม่ได้**: วงจรพลังงานของคนที่ `blocksSkillGain(p, "item")` (เฟิร์น · ชิโร่เลิกใช้แล้ว 2026-11-12) — `shop.useInventoryItem` คืนก่อนใช้ ประจุไม่หาย ไม่ล็อกการเดิน (เดิมคือยาฟื้นแต้มสกิล — ถอดออกแล้ว 2026-11-08)
- **ชิโร่**: สถานะ `p.emiya` { weapon, uses, weaponEnd, weaponAt, traceReady, wsReady, ultReady, capBonus, avalonReady, excalUsed, ninePush, bleedKey, ubwEnd, ubwAt } · สถานะ `emiyaUbw` (ป้ายเทิร์นของ UBW — ค่าจริงคือ `ubwEnd`) ·
  อาวุธ = ฮุค `range` / `mov` / `attackLane` / `strikeRect` / `strikeRepeat` / `critPct` / `damageBonus` / `onStrikeLanded` ตามอาวุธที่ถือ · สกิลรองเปลี่ยนตามอาวุธ (`skillPub` + `skillArea` + `skillCost` — Caladbolg II ราคา = ความจุ ÷ 2 · `ownsAreaHit` แล้ว `engine.hitArea` ตอนลูกศรถึง) ·
  Avalon: `onDamageTaken` (เสียหาย 1 หน่วยทุกทาง) ขณะพร้อม = `applyMend(p, 1, 2)` แล้วคูลดาวน์ 3 · ใช้สกิลสำเร็จทุกครั้งความจุ +2 เพดาน +20 (Eos ไม่จำกัด · ใน `applyInstantSkill`) ·
  ผลระหว่าง UBW (2026-11-12): K&B เลือดไหล 1 ต่อการโจมตี (`engine.cmdSeq`) · Hrunting ไม่ลดเดิน + `damageBonus` +1 · Rule Breaker `engine.applyPassiveSeal(เป้า, 2)` · Nine Lives จด id ที่โดนใน `onStrikeLanded` แล้วผลักใน `afterBoardAttack` (`ice.pushUnit` 2) · `severables` = อาวุธ + UBW · dev `ECHO_DEV_EMIYA_CAP=N` (ความจุเพิ่มตั้งแต่เริ่ม)
- เอฟเฟกต์ `engine.boardFx("emiyaFx", { kind, id, color, at, size, … })` (client `emiyaFx.js` · หน้าทดสอบ `?board=1&emiya=1`) · ตีปกติ `attackStyle` = `emiyaKB|emiyaBow|emiyaRule|emiyaNine|emiyaExcal` · เสียง `emiya_*` · คลิป `emiyaCaladbolgBefore/After` + `emiyaUbw` (`characters/_transforms.js`)


### 30.1 ลบสกิลติดตัว (`noPassive`) — สถานะ Universal (2026-11-12 · ต้นทาง: Rule Breaker ของชิโร่ระหว่าง UBW · `server/passiveSeal.js`)
- ติดอยู่ = **สกิลติดตัวทุกช่อง** (`passive` / `passive2` / `passive3` … ของตัวที่สวมอยู่ รวมสกิลติดตัวของเจ้าหญิง Echo) ไม่ทำงานชั่วคราว
- ใส่ผ่าน **`engine.applyPassiveSeal(p, turns)`** เท่านั้น (= `applyDebuff(p, "noPassive", null, turns)` — เคารพต้านสถานะ/สะท้อน/ชั้นมิติ/ทีม · คืน true = ติด) · อ่าน `engine.passiveSealed(p)` หรือ `PassiveSeal.on(p)` / `.sealed(p)`
- ดีบัฟปกติ: ลดทีละเทิร์นตอนจบเทิร์น · อยู่ใน `BASIC_DEBUFF_CLEAR` (ต้านสถานะ/ล้างดีบัฟล้างได้) · ป้ายใน client `STATUS_INFO.noPassive` (🚫 ลบสกิลติดตัว)
- **ไม่มีตัวกรองฮุคอัตโนมัติ** — ฮุคตัวละครผสมทั้งสกิลกด/อาวุธ/ร่างและสกิลติดตัว · โค้ดสกิลติดตัวของแต่ละตัว **ต้องเช็ค `PassiveSeal.on(p)` เอง**
  (`const PassiveSeal = require("../server/passiveSeal")` — ไฟล์ไม่ require อะไร ไม่วน) · ตัวละครใหม่ที่มีสกิลติดตัวต้องทำ + เทสต์ (add-character SKILL.md)
- ไม่กระทบ: ค่าพื้นฐาน (HP/เกราะ/เดิน/ระยะตี) · ผลของสกิลกด/ท่าไม้ตาย/อาวุธ/ร่างที่กดแปลง · สถานะที่ติดไปแล้ว · ค่าสะสมของสกิลติดตัว (ไม่หาย แค่ไม่เพิ่ม/ไม่ออกฤทธิ์ระหว่างติด)
- เทสต์: `tests/passive-seal-*.test.js` (ครอบทุกตัวละคร) + `tests/characters/emiya_shirou.test.js`

## 31. โหมดตัวละคร / ยูนิตบินได้ + สายจูง / ล่อเป้า (นักบินปริศนา–บานาจ ลิงซ์ — `characters/sliver_bullet.js` · GRID_PLAN §7.5.1)
- **โหมดในหน้าเลือกตัว**: characters.js `modes: [{ key, name, form? }]` + `forms: { <form>: { name, img, passive, passive2, basic, secondary, ultimate } }` · `publicRoster` ส่ง `modes` (โหมดที่มีร่าง = ชื่อ/สกิลของร่าง) ·
  client `CharacterSelect` วาดปุ่มคู่ข้างปุ่มยืนยัน → `join { characterId, mode }` → `p.charMode` (ไม่รู้จัก = โหมดแรก) · ตัวละครอ่าน `p.charMode` ใน `resetCombat`
- **ร่างที่ชุดสกิลแยกขาด**: ปุ่มทับด้วย `skillPub` (ชื่อ/คำอธิบาย/รูป) + `skillArea` + `skillCost` · ชื่อ/ปก/สกิลติดตัวทับด้วย `characterPub` → `{ name, img, passive, passive2 }` (view อ่าน passive/passive2 ได้แล้ว)
- **บินได้** (ฮุค `flies(p)` → `action.flies` / `walksThrough`): เดินแบบ ghost (`Board.reachable ghost` — ทะลุสิ่งกีดขวาง/คน หยุดซ้อนช่องได้) · ไม่เหยียบน้ำแข็ง/กับดัก ไม่ได้ผลของช่อง ·
  **ไม่ขวางทางใคร** (`action.walkUnits` ตัดออกจากรายชื่อที่ใช้คิดทางเดิน · client `ruleUnits` ตัด `p.flies`) · ยังถูกตี/โดนพื้นที่ปกติ
- **สายจูง** (ฮุค `walkLeash(p)` → `{ x, y, r }`): ปลายทางเดินต้องห่างจุดนั้นไม่เกิน r (`planWalk`) · client ตัดระยะเดินด้วย `players[].leash` (ส่งเฉพาะเจ้าของ)
- **ล่อเป้า**: `p.taunt = { ids, until }` (ตั้งโดยตัวละคร) → `action.tauntOf(p)` = Set ตัวล่อที่ยังอยู่จนจบเทิร์น until · `tauntAllows` ใช้ใน `canStrike` (ตีปกติ) + `targetOk` (สกิล target) — เพื่อน/ตัวเองไม่ถูกบังคับ ·
  state `players[].taunt` (id ตัวล่อ) → client กรองเป้าใน `planFor` / โหมดเลือกเป้า (`tauntOk`) · engine `tauntOf`
- **พุ่งหลังเดิน**: `engine.rebaseMove(p)` = ตาเริ่มใหม่จากช่องที่ยืนด้วยระยะที่เหลือ (ก่อนย้าย `p.pos` เอง) · พุ่งก่อนเดิน = ตั้ง `engine.action.from` เป็นช่องใหม่ · แอนิเมชัน `engine.setDash({ id, path })`
- **สกิลเลือกช่องจากรายการของ server**: `area { kind: "tile", place: "list", foot, tiles }` (tiles คิดใน `skillArea` ทุกครั้งที่ส่ง state) — client ใช้โหมด list เดียวกับปุ่ม HUD ที่มี tiles
- **ยูนิตที่ถูกเรียกขนาดใหญ่**: ตั้ง `boardSize` หลัง `engine.summon.spawn` (กล่องของลาพลัส 2×2 · ฝ่ายกลาง = ขวางทางทุกคน) · ตายแล้วฮุค `onSummonDeath` ของเจ้าของ
- **ฉากตีดาบสี**: `attackHitFx(p)` → `"saberRed"` = ฟันไขว้แบบมีดโซระ (`mythSlashFx` tone red) · เสียงตีตรงจังหวะปะทะ

## 32. สนาม Colony: กระดานต่อวงรอบ / กำแพงกั้นปล้อง / อีเวนต์ต้นเทิร์น / ตายจริง (`server/colony.js` · `server/board.js` · GRID_PLAN §8.3)
- สนาม = `match.world` (earth | colony) โหวตคู่กับโหมด · colony = `Colony.start()` วางกระดาน `MAPS[COLONY_AREA]` (24 × 40 — ขยายจาก 16 เมื่อ 2026-11-09 · ประตู 6 · กระจก 3 · ลิฟต์ 9) · การเดินทางปิด (`Journey.active` false)
- **กระดานต่อวงรอบ** (`map.wrap`): คอลัมน์ต่อกันเป็นวง · `Board.setWrap(cols)` ตอนวางกระดาน + ฟังก์ชันที่รับ map ตั้งเอง (`syncWrap`) · `dist`/`covers`/พื้นที่สกิล/เดิน นับวงรอบ ·
  ฟังก์ชันใน board.js คืน x ในช่วง 0..cols-1 เสมอ (`wx`) · ส่วนต่างคอลัมน์ที่สั้นสุด `Board.wdx(a, b)` · ตำแหน่งผู้เล่นถูกจัดเข้าช่วงก่อนบรอดแคสต์ทุกครั้ง (`Colony.normalize`)
  → **ตัวละครใหม่ที่คิดช่อง/ทิศเอง ให้ใช้ Board.wx / Board.wdx แทน x ± n ตรงๆ** (ไม่งั้นข้ามตะเข็บแล้วผลหาย)
- กำแพงกั้นปล้อง `map.walls` (แถว r กับ r+1) ผ่านได้แค่คอลัมน์ `map.doors` (`Board.wallBlocks`) — เดิน/ไถล/ถอย ใช้ · ตัวใหญ่ 2×2+ ผ่านได้ · ปล้องที่ปิด = `map.minRow` (แถวต่ำกว่า = นอกกระดาน)
- ต้นเทิร์น (`Colony.preRound` ต้น `draw.dealRound`): อีเวนต์ที่เตือนไว้ลงผล → มีฉาก = พักเฟส CUTSCENE (`state.colony.scene` + boardFx `colonyScene`) แล้วกลับมาแจกไพ่ ·
  จบเทิร์น (`Colony.onEndTurn`): รูปิด · คูลดาวน์กระโดด · ปิดผนึก (boardFx `colonySeal`) · ระเบิด (`colonyBoom`) — คืนวินาทีพัก (`HOLD_SECONDS`) → endTurn พักเฟส CUTSCENE ให้ฉากเล่นจบก่อนเช็กจบเกม (`colonyHoldThen`)
- ตายจากผลของสนาม = `combat.instantDeath(p, true)` (ข้ามกันตาย/ฟื้น) · ร้าน = แคปซูลเสบียง (ใช้ `match.shopPos` เดิม · `shop.maybeMoveShop` ข้ามใน Colony)
- client (`board/colony3d.js`): ฉากอุโมงค์ 3D + กล้อง — ตามตัวที่เดินเฉพาะตอนหลุดจอ (เลื่อนตามแกนก่อน ยังไม่เห็นค่อยหมุนรอบ) · ลากซ้าย = หมุนรอบ 360°/ก้มเงย · ลากขวา/Shift/ลูกศร = เลื่อน (รอบวงไม่จำกัด) · ล้อ = ซูม ·
  Space/ปุ่มเป้า (`colonyHome`) / ปุ่มหกเหลี่ยมรูปตัวเรากลางบน (โผล่เมื่อกล้องออกห่าง — `onColonyAway`) = กลับที่ตัวเรา · หมากนอกจอ = ลูกศรขอบจอสีประจำตัว + วงเลือด (`edgeMark`) · สิ่งปลูกสร้างบังหมาก = จาง (`boardDraw` `behind` รวมบ้าน) · ติดกล้อง = จางหาย · ช่องพิเศษระหว่างเกม (น้ำแข็ง/เปียก/ไฟ) วาดในชั้น 2D ทับพื้น 3D
- **ลูกเล่นเมือง (GRID_PLAN §8.3.1)**: ช่องพิเศษ belt/rail/warp/watch (`TERRAIN_INFO` · `endTurnTile` belt/warp → `Colony.beltUnit`/`warpUnit`) · น้ำพุ = `map.heal` (healKind fountain) ·
  ป้อมปืน terrain `turret` + `match.colony.turrets` (`fireTurrets` จบเทิร์น · เป้าตี `col:turret:i` → `Colony.strikeTurret`) · ฮุคกลาง: `action.rangeOf` → `Colony.rangeMod` (หอ +1 · ไฟดับ −1) ·
  `areaRange` → `Colony.areaRangeMod` · `movOf` + `Colony.movBonus` (แรงโน้มถ่วงดับ) · attack.js ถอยหลังโดนสวน ×2 เมื่อ `Colony.gravityOff()` · อีเวนต์ตั้งล่วงหน้า 2 เทิร์น (`planTurn`) · boardFx colonyBelt/colonyWarp/colonyTurret/colonyTurretHit
- ร้านใน Colony = แคปซูล 3 แบบ (`shop.placeCapsule(kind, x, y, final)` · `capsules()` · `clearCapsule(kind)` · ร้าน `capsule: true` 1×1 kind เดิม apoth/forge/cara)
- กระโดด: socket `colonyJump` (`Colony.jump`) · boardFx `colonyJump` · ลิฟต์ = ช่องพิเศษ `lift` (`endTurnTile` → `Colony.liftUnit` · boardFx `colonyLift`)

> **ตัวคูณดาเมจตีปกติ**: ฮุค `strikeMult(p)` → ×N (หลังคริ ก่อนเพดาน `damageCap` · หน้าคาดการณ์คิดด้วย) — คาซุมะ Straight Flush · King Form ดู GRID_PLAN §7.19.1

## 33. หักเวลาตาเดิน / เสียงต่อคิว / ช่องสกิลเฉพาะตัวบน HUD (คาซุมะ — `characters/kensaki_kazuma.js` · GRID_PLAN §7.19)
- **หักเวลาตาเดินของใครก็ได้**: ฮุค broadcast `turnSeconds(engine, u, secs)` → วินาทีใหม่ (ค่า > 0 เท่านั้นที่นับ) — เรียกจาก `turnSecondsOf` ใน `action.js` ตอน `nextActor` (ตาปกติ — ยูนิตที่ถูกเรียกใช้ `Summon.CONTROL_SECONDS` ไม่ผ่านฮุค) และ `startExtra` (ตาพิเศษ) ·
  คาซุมะ TIME: ตีโดนจด `p.kazumaTimeCut` (+10 วิ/ใบ · ล้างใน `resetCombat`) → ตาถัดไปของเป้า หักแล้วไม่ต่ำกว่า 15 วิ แล้วล้างค่า
- **เสียงต่อคิว (client)**: `SFX_QUEUED` ใน `client/src/audio.js` = แมปคีย์ขึ้นต้น → ชื่อคิว (`kazuma_card_` / `kazuma_lightning_` → `kazuma`) · `playSfx` ชื่อที่ขึ้นต้นตรง = `playQueued` — เสียงในคิวเดียวกันเล่นทีละตัวต่อกัน (รอ `ended`/`pause`) ไม่ซ้อน ·
  server แค่ `engine.sfx()` ตามลำดับ (การ์ด → ชื่อท่าที่ผสมได้) · เสียงที่เล่นเฉพาะคนกด = client `playSfx` เอง (`kazuma_open` ตอนเปิดแผง)
- **ช่องสกิลเฉพาะตัว + แผง (HUD จอคอม)**: state เฉพาะตัว `players[].kazuma` (ฮุค `kazumaState` → `view.buildStateFor` · ล้างในมุมมองที่ซ่อนตัวตน) → `Game.jsx` เมื่อ `me.kazuma` วาด `BladeRouzerSlot` แทนช่องสกิลรองปกติ ·
  กด = `BladeRouzerPanel` (`client/src/screens/hud/BladeRouzer.jsx` + `bladeRouzer.css`) แทนเมนูตัวเลือกเดิม — ตัวเลือกยังมาจาก `skillPub(...).choices` (มี `count`/`locked`/`desc`) · เลือก = socket `useSkill` tier `secondary` + `form` · ปิดเองเมื่อหมดตา/เดินต่อ/คืนร่าง
- **กันการโจมตีทั้งก้อน**: METAL ใช้แบบเดียวกับเฟิร์น (§25) — `onAttacked` จดคีย์การโจมตี (`ผู้ตี|เทิร์น|actorId|commandSeq`) แล้ว `blocksAttack` คืน `{ name, img }` เมื่อคีย์ตรง · จำนวนครั้ง `s.metal` + ป้าย `kazumaMetal` หมดตอนจบเทิร์น
- **`preAttackClip` สองแบบในตัวเดียว**: มีท่า Lightning ค้าง = คลิปท่านั้นถ้ามีคนในฉากไม่หลบ (`card.dodge` / `card.extra[].dodge`) · ไม่มีผลการ์ด + `card.crit` = คลิปคริ `kazumaCrit` (`noIntro`) · คลิปลงทะเบียนใน `characters/_transforms.js`
- **คาซุมะ**: สถานะ `p.kazuma` { blade, formAt, formRound, humanTurns, hand [{ k, n }], handAt, combo, comboAt, pickRound, picks, armed { kind, cards, round, at }, metal, metalAt, blockKey } ·
  ผล Rouze = ฮุค `range` / `mov` / `strikeRect` (BEAT) / `attackLane` (Slash) / `fixedStrikeDamage` (Blast/Slash 2) / `damageBonus` (SLASH) / `onStrikeLanded` (ช็อต/TIME) / `afterBoardAttack` (TACKLE ผลัก `engine.ice.pushUnit` / MAGNET ดึง) ·
  ผลหายใน `afterStrike` / `onActorEnd` · Sonic = `skillArea` line 4×1 + `ownsAreaHit` → `engine.chargeTiles` + `setDash` + `skillDodge` + `queueCutscene` / `deferAfterCutscene` · `severables` = ร่าง/กอง/ผลรอตี/METAL
- เอฟเฟกต์ `engine.boardFx("kazumaFx", { kind, id, color, at, size, … })` (client `kazumaFx.js` — henshin/unhenshin/card/rouze/metal/heal/sonicDash/sonicHit) · ตีปกติ `attackStyle` = `kazumaBlade` (ร่าง Blade) / `kazumaPunch` (ร่างมนุษย์) / `kazumaBlast` / `kazumaSlash` + `attackSound` `kazuma_atk_*` · พุ่ง Sonic `setDash({ style: "kazumaSonic" })` (BoardStage วาดทางพุ่งเฉพาะตัวแทนแบบกลาง) · เสียงเหตุการณ์ `kazuma_henshin_fx/unhenshin/rouze/metal/heal/sonic_dash/sonic_hit/crash/magnet` (สังเคราะห์ `.claude/plans/kazuma-sfx.py`) · หน้าทดสอบ `?board=1&kazuma=1` · เสียง `kazuma_*` (.m4a) · คลิป `kazumaCrit/Blast/Slash/Sonic`

## 34. โหมด Moon Cell — Raid Boss: บอส AI / ลำดับเดินบอสก่อน / ฟื้นคืนชีพ / คำสาปพื้นที่ / แพ้ชนะเฉพาะโหมด (`server/moonCell.js` · GRID_PLAN §8.4)
- สนาม `match.world = "moon"` คู่กับ `match.gameMode = "moon"` เท่านั้น (`lobby.worldHasMode`) · โหวตครบ = ทุกคนทีม A ยืนยันแล้ว → `startMatch` ทันที · `teamModeActive()` = true (กติกาทีมเดิม) · ไม่มีการเดินทาง
- client: หน้าโหวต `oc/lobby/ModeVote.jsx` (โมเดล `globe/moonModel.js`) · ฉากเปิดแมตช์ = ช่วงพักเดียวกับการเดินทาง → `Journey.publicInfo` ส่ง `{ moon: true, scene }` → App คืน `{ moon }` ให้ MatchIntro เล่น `oc/intro/moonFlight.js`
- กระดาน `MAPS[MOON_AREA]` (30 · 20×20 ลานโรงเรียน — `Board.MOON` จุด Moon Cell/ฮาคุโนะ) · `buildMap` รับ `cols`/`rows` ได้แล้ว
- ยูนิต = ยูนิตที่ถูกเรียก (`Summon.spawn` เจ้าของสมมติ `OWNER` ไม่อยู่ใน `match.players`) ฝ่าย `summon.side = "moon"` · `summon.moon` = `"m"` | `"f"` | `"cell"` ·
  ฮาคุโนะ `characterId: "kishinami_hakuno"` → ฮุคตีปกติ `characters/_hakuno.js` (`attackBaseOverride` 2 · `critPct` 25 · `onStrikeResolved` แต้มสกิลเป้า −1) ลงทะเบียน `CHAR_HOOKS` แบบไม่อยู่ใน `MODULES` ·
  Moon Cell `boardSize` 2 · `summon.noStatus` → `combat.applyBuff`/`applyDebuff` ไม่มีผล
- ลำดับเดิน: `beginOrder` = `[...Moon.bossOrder(), ...turnOrderOf(ผู้ถือไพ่)]` (เหรียญคนแรก = ผู้เล่นคนแรก) · `nextActor` เริ่มตาบอสแล้วเรียก `Moon.startAi` (คิด `aiDelayMs` → เดิน → ตี/รอ · `setAiDelay(0)` = ทำทันทีในเทสต์) · ตาละ `CONTROL_SECONDS`
- ตาย: `Summon.onDeath` → `Moon.onUnitDeath` (จด `bosses[k].deadRound` / `cellDead`) · ฟื้นใน `preRound` เมื่อ `turn ≥ deadRound + 3` (ระเบียนใหม่ id ใหม่)
- ต้นเทิร์น `Moon.preRound(dealRound)` (หลัง `Colony.preRound` ก่อนเลขเทิร์นขยับ): ฟื้นคืนชีพ → คำสาปที่เตือนไว้ (`match.moon.curse.land`) ลงผล = คิวคลิป `/mooncell/hakuno_duo_ultimate.mp4` (+ `voice` เสียง m4a) → `landCurse` → เช็กจบเกม →
  เล็งคำสาปใหม่ (เทิร์น % 3 = 0 · ฮาคุโนะครบ) → มีเหตุการณ์ = พัก CUTSCENE + boardFx `moonScene` (`{ seq, turn, events: [{ type: revive | warn | curse | cancel, … }] }`) · บันทึกต้นเทิร์นต่อเข้า `lastLog` ผ่าน `Moon.takeLog()`
- จบเกม: `gameOver` ถาม `Moon.outcome()` ก่อนกติกาทีม → `"win"` (Moon Cell ตาย / ฮาคุโนะ deadRound ครบทั้งคู่ · `winningTeamId = "A"`) · `"lose"` (ผู้เล่นตายหมด · `null`) · state `moon: { cellId, bosses[{ key, id, alive, reviveAt }], curse, nextCurse, result, scene }`
- เสาข้อมูล: `match.moon.pillars` (จุดที่จะพุ่งต้นเทิร์นหน้า) → `preRound` `eruptPillars` (ผู้เล่น/ยูนิตของผู้เล่นเสีย 1 · ฝ่าย moon ไม่โดน · `Ice.removeSpike` บนช่อง) → `pickPillars` ชุดใหม่ · event `{ type: "pillars", erupt, next }`
- AI `planTurn`: เป้า = ใกล้สุด (dist จากตัว) → hp → armor → ก้าวเดิน · ไม่มีเป้า = เข้าหาคนใกล้สุดในสายจูง · หนาม/กำแพง (`match.board.spikes`) ขวาง = `targetId "spike:x,y"` (ตีผ่าน `action.attackTarget` เดิม)
- **เห็นทะลุ** `summon.trueSight` (ระบบกลาง — `visibility.hiddenFromOne`): ยูนิตที่ถูกเรียกที่มีธงนี้เห็นล่องหน/พุ่มหญ้า/ม่านแดงทั้งหมด (ชั้นมิติยังบัง)
- เสียง: `engine.sfx` moon_curse_hit / moon_pillar / moon_revive / moon_warn ตอนเริ่มฉากต้นเทิร์น (`holdScene`) · เสียงพากย์ฮาคุโนะผ่าน `server/voice.js` (`voiceLines` ใน `_hakuno.js` + เหตุการณ์ warn / revive / down ที่ moonCell เรียก) · เพลง `moon_theme` (`audioPolicy` เมื่อมี `state.moon`)
- client: ธีม `board/schoolTheme.js` (area 30) · `board/moonFx.js` (Moon Cell ลอย · เตือนคำสาป/เสา · ฉาก moonScene · ท่าตี hakunoM/hakunoF) · HUD `MoonChip` (`screens/hud/SelfHud.jsx`) · หลอดเลือดบนหมาก `drawVitalBar` (boardDraw — ทุกตัวละคร)
- สื่อ `/mooncell/` (R2 — `server/mediaDirs.js`): `hakuno_m.png` · `hakuno_f.webp` · `moon_cell.webp` · `hakuno_duo_ultimate.mp4` (เสียงของคลิปเอง) · `hakuno_duo_ultimate_sound.m4a` (เสียงโจมตีท่าไม้ตาย = moon_curse_hit) · `moon_cell_theme.mp3` · `sfx/*.mp3` · `voice/hakuno_{m|f}_NN.mp3`

## 35. พื้นที่ค้างของผู้เล่น / ตีทั้งพื้นที่ไม่จบตา / ศพเฉพาะคน / ไอเทมประจำตัว / เลือกหลายช่อง (ลอว์ — `characters/trafalgar_law.js` · GRID_PLAN §7.20 · สัญญาข้อมูล `.claude/plans/law-contract.md`)
- **พื้นที่ค้างบนกระดาน (Room)**: เก็บที่ตัวผู้เล่น (`p.law.room` = กรอบ x0..x1 / y0..y1 ตัดขอบกระดาน) · ส่งทุกคนผ่านฮุค `boardPublic` → `state.board.law` (rooms / objects / marks / hearts) · ปิดเองตอน `onBoardPlaced` / `onDeath`
- **ตีปกติจำกัดกรอบ**: ฮุค `strikeAllows(p, target)` → false = ตีไม่ได้ (`action.canStrike`) + ฮุค `strikeZone(p)` → `players[].strikeZone` `{ x0, y0, x1, y1 }` — client `planFor` คัดช่องยืน/เป้าในกรอบ และระยะอันตราย (`threatOf` → `zoneThreat`) ตัดเหลือในกรอบ · ระยะทั้งกรอบ = `range` `[1, 30]`
- **ตีหลายครั้งไม่จบตา**: `extraStrike` คืน true เสมอ + นับครั้งเองใน `afterStrike` (ครบ = `range` `[1, 0]`) · ตีพื้นเป็นวัตถุ = ปุ่ม HUD (`hudActions` tiles → `charAction`) ไม่ใช่ตีปกติ
- **พักฉากจากปุ่ม HUD / ไอเทม**: `engine.skillBeat(sec, fn)` แล้ว `engine.pausePlayingForCutscene()` (ไม่มีคลิป = เล่นจังหวะพักแล้วกลับตาเดินด้วยเวลาที่เหลือ) — ใช้ได้นอก `useSkill`
- **ศพเฉพาะคน**: ฮุค `claimsCorpse(u, dead)` (ตอนตาย · `server/duo.js` `claimCorpse` จด `dead.corpseKeeper`) → ศพค้างระหว่างที่ผู้เก็บยังอยู่ (`keptFor` = `keepsCorpses` ใครก็ได้ หรือผู้เก็บของศพนั้น) · ลอว์: ตายใน Room
- **ไอเทมประจำตัวละคร**: `type: "lawHeart"` ใน `p.inventory` (กินช่องกระเป๋า) → `shop.useInventoryItem` ถามฮุค `canUseCharItem(engine, p, item)` → `lockMove` → `useCharItem(engine, p, item, opts)` · ทิ้ง = ฮุค `onDropItem(engine, p, item)` · client `data/shop.js` + `item.ready === false` = ปุ่มใช้เทา
- **เลือกหลายช่อง**: `area { kind: "tile", place: "list", tiles, count: 2 }` → client เลือกครบแล้วส่ง socket `useSkill { tiles: [a, b] }` (server ตั้ง `opts.tile` = ช่องแรกให้ด่านระยะ) · ฮุคอ่าน `opts.tiles`
- **กำแพงหน้าตาอื่น**: `engine.ice.placeWall(x, y, owner, look)` → `spikes[].look` (ลอว์ `"lawRock"` หนามหิน) · แตกจากการตี = `lawFx rockDown` แทน `celineFx wallBreak`
- **ลอว์**: สถานะ `p.law` { room, roomReady, roomSeq, objects, objSeq, objAt, strikeRound, strikes, marks, secRound, secUsed, gammaReady, messReady, armed, shocks, rocks } · state `players[].law` (ฮุค `lawState`) ·
  สลับที่ `swapPlan` (กลางตัวไปลงกลางตัว · ตัวใหญ่ต้องลงใน Room ทั้งตัว) → `Ice.forcedSlides(warp)` · Takt = `Ice.pushUnit` + `placeWall(…, "lawRock")` (หายต้นตาเดินถัดไปของลอว์ — `onActorStart`) ·
  Gamma Knife พิษร้ายตั้ง +1 เทิร์น (ลดก่อนออกฤทธิ์) · คลิปเปิด Room ครั้งแรก `lawRoom` (`VIDEO.room` null = ยังไม่มีไฟล์ → เล่นเสียง) · เสียง `law_room_open/close` · เสียงพากย์ `law_v_*`
- เอฟเฟกต์ `engine.boardFx("lawFx", { kind, id, color, at, size, … })` (client `lawFx.js`) · ตีปกติ `attackStyle` = `lawSlash` / `lawGamma` / `lawMess` · หน้าทดสอบ `?board=1&law=1`

## 36. โหมด Fodlan: ด่านหมุนเวียน / สภาพอากาศ / โมดูลด่าน / ของบนกระดานที่ตีได้ / หมอก (`server/fodlan.js` · `server/fodlan/` · `client/src/board/fodlan/` · GRID_PLAN §8.5)
- โลก `match.world = "fodlan"` (โหวตจากหมุด Fodlan บนโลก — หน้าเลือกสนามแตกเป็นหมุด Origin/Fodlan) · ใช้โหมด ffa/duo/trio ชุดเดิม · `Journey.active` = false (ไม่ใช่การเดินทางของ Origin)
- ด่าน I–V = area 40–44 · ด่าน I ก่อนเสมอ · ครบ 6 เทิร์น (`Journey.legEnds`) สุ่มด่าน 2–5 ไม่ซ้ำ (`Fodlan.maybeAdvance` ใน phases/endTurn.js) → พักเฟส CUTSCENE `FODLAN_ADVANCE_SECONDS` ให้ client เล่นฉากเปลี่ยนแผนที่ (`client/src/fodlan/FodlanTravel.jsx`)
- สภาพอากาศ: ไม่เกิดตอนเข้าด่าน · สุ่ม 50% ทุกจบเทิร์นตั้งแต่จบเทิร์น 2 ของด่าน (เกิดเร็วสุดเทิร์น 3 — `WEATHER_FROM` · เทสต์เริ่มเองได้ `Fodlan.startWeather()`) (ครั้งเดียวต่อการมาเยือน — `s.wxDone` · ฮุค `weatherStart` เมื่อเริ่มกลางด่าน) อยู่ 3 เทิร์น (`match.fodlan.weather { kind, left }`) · กลางวัน/กลางคืนสลับแต่ไม่มีผล (`Journey.nightTaxOn` / `skillBonus` คืน 0)
- **โมดูลด่าน** `server/fodlan/stageN.js` (กติกา) + `mapN.js` (ผัง + ชนิดช่อง `fd_…` ข้อมูลล้วน — `scripts/gen-board-rules.js` ฝังเข้า boardRules.js ให้ client) — ตารางฮุคทั้งหมดอยู่ที่ `server/fodlan/README.md` · ตัวคุมกลางส่งต่อเฉพาะด่านปัจจุบัน + ห่อ try/catch
  · จุดเสียบในไฟล์กลาง: action.boardMap/layeredMap (ชั้นแผนที่) · action.movOf (movMod) · action.endUnitTile (onUnitEnd) · action.strikeTarget (เป้า `"fd:…"`) · draw.dealRound (preRound — พักเกมเล่นฉากได้) · attack.computeAttackBase (atkBonus) · combat.instantDeath (preventDeath) · visibility.hiddenFromOne (hides) · view.js (hudActions → `players[].actions`, playerInfo → `players[].fodlan`, vision → `fodlanVision`, publicInfo → `state.fodlan.board`) · socket charAction (key `"fd:…"`)
- client: `board/fodlan/index.js` = ตัวกลาง (ธีม area 40–44 · สิ่งกีดขวาง/ช่องพิเศษ `fd_…` · ground/items/air ของด่าน · ช่องเตือน `warn` กะพริบแดง · หมอกนอก `fodlanVision` · เวลาเหตุการณ์ `fxT` / `fxOnce`) · ของที่ตีได้ (`objects[].strike`) เป็นหน่วยเทียมแบบหนามน้ำแข็งใน BoardStage · ค่าต่อคน `playerInfo().badges` แสดงเป็นสถานะใน HUD · ป้ายด่าน + สภาพอากาศใช้ช่องภูมิภาคของ HudTopBar
- เสียง: เพลง `fodlan_map` (ฉาก) / `fodlan_N(_wx)` (กระดาน) ผ่าน audioPolicy · เสียงบรรยากาศ/เอฟเฟกต์ `client/src/fodlan/fodlanAudio.js` (Web Audio · App.jsx ตาม state)

## 37. ไม่ตายแม้ถูกบังคับ / ตายแน่นอน / ข้ามตาเดินเอง / ผู้ชนะที่ระบุ + ฉากจบเกม (ยูกิ มาโคโตะ — `characters/yuki_makoto.js` · GRID_PLAN §7.21)
- **`combat.instantDeath(p, force)`**: ฮุค `deathless(engine, p)` → true = ไม่ตาย **แม้ force** (ฮุคตั้งเลือด/เกราะเอง) · `force = "absolute"` = ตายแน่นอน ข้ามทุกด่าน (เพื่อนร่วมทีม `friendlyEffectBlocked` · หยุดเวลา `holdsDeath` · `deathless` · `preventDeath` · Fodlan)
- **ฮุค `skipsTurn(engine, u)`** → true = ข้ามตาเดินทั้งตาใน `action.nextActor` (หลังผลต้นตาเดิน · ไม่ขึ้นข้อความสตั้น — โมดูลบันทึกเอง)
- **จบเกมด้วยฉาก**: `engine.declareWinner(p)` (`match.forcedWinnerId` → `gameOver()` ชนะคนเดียวทุกโหมด · ทีม = `winningTeamId` ของผู้ชนะ · Moon Cell = `moon.result "win"`) ·
  `engine.setYukiBoom({ by, x, y, size })` → `state.yukiBoom { seq, … }` (ค้างถึง GAMEOVER) · `engine.holdEndTurn(sec, onStart)` = endTurn พักเฟส CUTSCENE (ไม่มีคลิป) ทางเดียวกับฉาก Colony ก่อนสรุปผล · `onStart` ทำตอนเริ่มพัก (หลังคลิปที่คิวไว้ในจบเทิร์นเล่นจบ) — เรียกได้จากฮุค `onEndTurn`
- client: `client/src/board/yukiFx.js` — จอมืด + ออร่ารวมตัวระหว่างนับถอยหลัง (`players[].yuki { left, at }`) · ฉากระเบิดเต็มจอ 14 วิ (`state.yukiBoom` · เสียง `yuki_boom` ระเบิดที่ 2.6 วิ · เงียบเพลงอื่นทั้งหมด)

## 38. แนวกว้างคู่ (เดิมของคิงโอเจอร์ — ตัวละครทั้ง 5 ถูกลบ 2026-11-15)
- **แนวกว้างคู่**: `Board.lineTiles` รับ width คู่ได้ (เยื้องไปทางลบของแกนขวาง: 4 = −2…+1) — client `boardRules.js` สร้างใหม่ด้วย `node scripts/gen-board-rules.js`

## 39. นกหวีดอัญเชิญมนต์อสูรเทพ — ช่องพิเศษที่ 6 ของกระเป๋า (`server/whistle.js` · ผู้ใช้ส่งสเปก 2026-11-03)
- ทุกคนมี (ไม่ใช่ของใน `p.inventory` · ไม่กินช่อง · ทิ้ง/ให้/แลกไม่ได้) · ยูนิตที่ถูกเรียกไม่มี · ระบบคู่ใช้คูลดาวน์ร่วม (`whistleReady` อยู่ใน `Duo` SHARED)
- socket `blowWhistle` → `Whistle.blow(id)`: ตาเดินของตัวเอง (`action.canAct`) · ไม่หลับ · คูลดาวน์หมด → `lockMove` (แบบใช้ไอเทม — ยังตี/ใช้สกิลได้ · ผู้ใช้เลือก)
- โอกาสติด `chanceOf`: 20% · เลือด < ครึ่งของ `maxHpOf` 70% · เลือด ≤ 1 100% · ไม่ติด = `loseHp` 1 (ไม่สนเกราะ) + คูลดาวน์ 1 · ติด = สุ่ม 1 ใน 4 มนต์ (ผู้ใช้เลือก) + คูลดาวน์ 10
  · คูลดาวน์ = เลขรอบ `p.whistleReady` (เป่าเทิร์น R คูลดาวน์ N → เป่าได้อีกเทิร์น R + N + 1) · state ส่วนตัว `players[].whistle = { cd, chance }` → `BagScreen` ช่องที่ 6
- ลำดับเมื่อติด: คลิปเต็มจอทุกครั้ง (ผู้ใช้สั่ง · `TRANSFORMS.divine*` · `/item/divine_whistle/*.mp4`) → `afterCutscene`: socket `divineFx { seq, spell, by, at, size }` + เสียง `divine_<spell>` → `skillBeat(INTRO_SECONDS)` → `cast` ลงผล + iceFx → พักตาม `Ice.fxSeconds` → กลับตาเดินเวลาที่เหลือ (`pausePlayingForCutscene`)
- ผลไม่โดนตัวเอง/เพื่อนร่วมทีม (`combat.sameTeam`) และคนต่างชั้นมิติ · สถานะ N เทิร์นของเป้าที่เดินไปแล้ว/กำลังเดิน +1 (`debuffFor`) · ต้านสถานะได้ (`applyDebuff`)
  · **Cross Winds**: ศัตรูไกลสุดก่อน ผลักออกห่างผู้เป่าจนชน (`Ice.pushUnit(u, dir, ctx, 64)` — ลงน้ำแข็งไถลต่อ) → ถูกตรึง 1 เทิร์น
  · **Tsunami**: ศัตรู 1×1 ที่ใกล้กลางก่อนได้ช่องว่างที่ใกล้กลางแผนที่ที่สุด (iceFx `knock`) · พื้นเปียก 40% ของช่องโล่ง (`Ice.layWet`)
  · **Diamond Dust**: เชื่องช้า 3 เทิร์น (`Ice.applySlow` — ผู้ใช้: "แช่แข็ง" = เชื่องช้า) · ธารน้ำแข็งถาวร 50% ของช่องโล่ง (`layIce(..., { perm: true })` — `onEndTurn` ข้าม)
  · **Judgment Bolt**: สตั้น 1 เทิร์น · พื้นไฟ 40% ของช่องโล่ง (`Ice.layFlame` → `match.board.flame` "x,y" → เจ้าของ · special `flame` (`TERRAIN_INFO.flame` end) · จบตาบนช่อง = ลุกไหม้ 2 ผ่าน `whistle.flameEnd` — ทีมเจ้าของไม่โดน) + `divineFx { land: true, tiles, hits }` = สายฟ้าฟาดช่องไฟ/ตัวศัตรู
  · ช่องโล่ง = ไม่มีสิ่งกีดขวาง/ช่องพิเศษ/จุดฟื้นฟู/ร้านค้า · พื้นทั้งหมดหายเมื่อเปลี่ยนแผนที่ (`match.board` ใหม่) · วางทับ = ของทีหลังชนะ (`layIce`/`layWet` ลบไฟ)
- client: `client/src/board/divineFx.js` (dvWinds / dvWave / dvDust / dvBolt / dvStrike — BoardStage ฟัง `divineFx`) · พื้นไฟ `boardProps.js` case `flame` · หน้าทดสอบ `?board=1&divine=1` (`DivineFxDev.jsx` · `?dvshot=1` + `window.__dvShot`)
- สื่อ (gitignored → R2 ตอนออกเวอร์ชัน): `client/public/item/divine_whistle/{cross_winds,tsunami,diamond_dust,judgment_bolt}.{mp4,webp}` + `sfx/*.mp3` (Claude สังเคราะห์ — `.claude/plans/divine-sfx.sh`)
- dev: `ECHO_DEV_WHISTLE=<มนต์>|any|cycle` (ติดทุกครั้ง · cycle = ไล่มนต์ไม่มีคูลดาวน์) · launch `server-whistle` (3021) / `client-whistle` (5191) · เทสต์ [tests/whistle.test.js](tests/whistle.test.js)

## 40. ร่างที่ซ่อนปุ่ม / ตั้งท่าตีสวนทุกระยะ / ใช้ไอเทมแล้วมีผล / พื้นที่ครึ่งวง (รถบรรทุกเก่า — `characters/old_truck.js` · GRID_PLAN §7.23)
- **ซ่อนปุ่มสกิลตามร่าง**: ฮุค `skillHidden(p, tier)` → true = `view.buildStateFor` ส่งช่องนั้นเป็น `null` (client ไม่วาดปุ่ม — แบบยูกิที่ไม่มีสกิลพื้นฐาน/รอง) · ต้องปิดใน `canUseSkill` ด้วย (กดผ่าน socket ตรงๆ)
- **ตีสวนเฉพาะช่วง (ท่าตั้งรับ)**: กลไกตีสวนกลาง `attack.counterAndPush` (ปิดทั้งเกม — GRID_PLAN §6) เปิดรายตัวด้วยฮุค `counters(p, card)` ใน `action.counters`
  · `counterAnyRange(engine, ผู้สวน, ผู้ตี)` → true = ข้ามเช็คระยะตีของผู้สวน (เป็นด่านสุดท้าย — คืน true แล้วสวนแน่ จึงตั้งธง "กำลังสวน" ที่นี่ได้)
  · `counterClip(engine, ผู้สวน, card)` → คีย์คัตซีน = คลิปเล่นตอนตีสวนเกิดจริง ก่อนฉากตี (ต่อจาก `preAttackClip` ของผู้ตี · `attack.playAttackCard`) — ผู้พิทักษ์: ครั้งเดียวต่อเกม กดสกิลมีแค่เสียง
  · ดาเมจสวนตายตัว: `fixedStrikeDamage(engine, a, t, { counter })` (ท่อ strike ส่ง `counter` ให้แล้ว) · ท่าตี/เสียงของจังหวะสวน = `attackStyle`/`attackSound` อ่านธง (strikeCard เรียกหลัง strike)
  · ผลหลังสวน (ท่าหมด/คูลดาวน์) = `onStrikeResolved(..., { counter: true })` · ติดสถานะตอนโดน = `onStrikeLanded(..., { counter })` · ผู้ตีไม่ถอย = `counterPush` คืน `{ push: false }`
  · ป้ายเพิ่มในฉากตีหลังผลลงแล้ว: push เข้า `res.skills` (array เดียวกับ `card.skills` ของจังหวะนั้น)
- **ใช้ไอเทมจากกระเป๋าสำเร็จ**: ฮุค `onItemUsed(engine, p, item)` (`shop.itemUsed` — ไอเทมทั่วไป · ไม่รวมขนมปัง/หัวใจ/นกหวีด)
- **พื้นที่ครึ่งวง 180°**: `area { kind: "line", arc: R }` → `Board.lineTiles(..., size, arc)` = ข้าวหลามตัดครึ่งหน้ารัศมี R รวมแถวข้างตัว (R 2 = 8 ช่อง) · `len`/`width` ไม่ใช้ · client เลือกทิศเหมือน line (ป้าย "ครึ่งวง R") · `action.areaTiles` ส่ง arc ให้แล้ว
- **ระยะเดินตามร่าง**: ฮุค `mov(p)` (ทุกร่าง) · เปลี่ยนร่างก่อนเดินยังเดินได้ด้วยระยะใหม่ (`keepsMove` เมื่อ `!engine.action.moved`)
- **ตัวหมากบนพาหนะ**: `players[].oldTruck.form` → BoardStage `units[].truck` → BoardCanvas ยก `hz += OT_RIDE_Z` + `boardDraw` วาด `otTruck` ใต้หมาก (แบบม้าไจโร — `client/src/board/optimusFx.js`) · **BoardCanvas คัดฟิลด์ของ unit เอง ฟิลด์ใหม่ต้องเพิ่มใน `list.push` ด้วย**
- เอฟเฟกต์: ตีปกติ `otSlash` / `otRam` / `otCounter` (attackStyle) · socket `optimusFx { kind: arc | transform | stance | heal }` · เสียง `ot_*` (`client/src/audio.js`)

## 41. สะท้อนความเสียหาย/ดีบัฟ / หลบได้แน่นอนจากผลของคนอื่น / ตีปกติใส่เพื่อน / เดินไม่ได้จากผลของคนอื่น (โจรุโน่ — `characters/giorno_giovanna.js` · GRID_PLAN §7.24)
- **สะท้อน** (ฮุคของเป้า `reflectsDamage(engine, p, src)` → `{ name, img }` | null — ฮุคตัดสินเองว่ายังสะท้อนได้ไหม + จดว่าใช้แล้ว):
  `combat.adjustIncomingDamage` (หลัง `attackBlocked`) → `reflectBack` = ดาเมจทั้งก้อนลงที่ผู้โจมตีแบบเดียวกับ kind (เกราะก่อน/ทะลุเกราะ/เฉพาะเกราะ · ต้นตอ = เป้า) + ตัดสินตาย · เป้าได้ 0 ·
  ดีบัฟ: `combat.applyDebuff` + `engine.applyBleed/applyBurn/applyPoison/applyShock/applySpellburden` ผ่าน `combat.statusReflected` (ลงที่ผู้โจมตีแทน) ·
  ระหว่างสะท้อนไม่สะท้อนซ้อน (`match.reflecting`) · สังหารทันที/ปาดบัฟ/ผลักไม่สะท้อน · หลังสะท้อน ฮุค `onReflected(engine, p, src, n, { inStrike })`
  · ฉากตีปกติ: `strike` เห็น `match.lastReflect` ของเป้า → ดาเมจบนการ์ด = 0 + ป้ายฝั่งป้องกัน · `match.strikeDepth` > 0 = อยู่ในฉากตี (ผู้ตีที่ตายถูกล้างช่องหลังฉาก)
- **หลบได้แน่นอนจากผลของคนอื่น** (broadcast แบบหยุดที่ตัวแรก `combat.firstHook`): `grantedDodge(engine, เป้า, ผู้ตี)` → `{ name, img }` (ฮุคจดว่าใช้แล้ว) — `attack.strike` (ก่อนหลบหลีก) + `skillDodge` · แม่นยำเจาะได้ ·
  หน้าคาดการณ์ใช้ `dodgeSure(engine, เป้า)` (ไม่ใช้ผล) → โอกาสโดน 0%
- **ผล "1 ครั้ง ถึงก่อนตาเดินถัดไปของ t"**: จด `{ round, acted (t เดินแล้ว/กำลังเดิน), seq }` → เปิดอยู่ถ้า (acted: เทิร์นเดิม หรือเทิร์นถัดไปที่ t ยังไม่ถึงตา) · (ไม่ acted: เทิร์นเดิมที่ t ยังไม่ถึงตา) ·
  ใช้แล้ว = จด `engine.cmdSeq` (คำสั่งเดียวกันยังใช้ต่อได้ — ตีหลายฮิต/ท่าพื้นที่) — `windowOpen` / `live` ใน giorno_giovanna.js
- **ตีปกติใส่เพื่อนร่วมทีม**: ฮุค `strikesAllies(p)` + `allyStrike(engine, p, เพื่อน)` → วินาทีของฉาก (`action.strikeAlly` — ระยะ/มองเห็น/ชั้นมิติเหมือนตีศัตรู · จบตา · ไม่มีการ์ดฉากตี/สวน/ถอย · คลิปที่คิวไว้เล่นหลังฉาก) ·
  client: `players[].allyStrike` → BoardStage `planFor` รับเพื่อน (`plan.ally` · ปุ่มโจมตีเลือกศัตรูก่อน) · หน้าคาดการณ์ `forecast[id].heal` จากฮุค `allyHealOn(engine, p, t)` → ลูกศรเขียว `+N`
- **เดินไม่ได้จากผลของคนอื่น**: broadcast `movBlocked(engine, p)` → `action.movOf` = 0 (โจรุโน่: ลอยบนต้นไม้)
- **ปุ่มหลายตัวเลือกเป็นไอเทมในกระเป๋า**: ตัวเลือกมี `item` (สำเนาไอเทม) → `SkillChoices` ใช้ชื่อ/รูป/ไอคอนจาก `shopInfoOf` · `key` = uid ไอเทม (`opts.form`)
- **คลิปกับเสียง (กฎผู้ใช้ 2026-11-03)**: action ที่ขึ้นวีดีโอห้ามมีเสียงเอฟเฟกต์/พากย์ก่อนหรือซ้อน — `skillSound` คืน null เมื่อคิวคลิป · เสียงพากย์ `strike`/`struck` ของตีบนกระดานถูกพักไว้ (`match.voiceHold`) แล้วเล่นตอนฉากตีเริ่มหลังคลิปก่อนฉากตี (`attack.playAttackCard`) · โจรุโน่เล่นเสียงตอนตีเองใน `preAttackClip` เฉพาะตอนไม่มีคลิป
- **ร่าง Gold Experience Requiem (ผู้ใช้สั่ง 2026-11-04)**: ธนูเป็นไอเทมประจำตัว `giornoArrow` (`canUseCharItem`/`useCharItem` · BOUND_ITEMS) · ใช้แล้วจบตา → `onActorReady` ทอย 50/50 · ร่าง 3 เทิร์น → คูลดาวน์ 5 · วนตาย: ฮุค broadcast `onOrderBegin` ฟื้น + `onUnitActorStart` ตาย + `onDeath` ให้รางวัล
- **ย้อนทั้งตาเดิน (Return to Zero — `server/timeStop.js rewindTurn`)**: ฮุคของเป้า `counterArmed` + `rewindsTurn: true` + `counterFires(engine, p, src)` (ทอยต่อคำสั่ง) → `TimeStop.mark(secs)` ต้นตาเดินจดจุดย้อนทั้งตา (`match.tsTurn`) · ถูกตัด = ย้อนกลับต้นตาเดินเต็มเวลา ทุกอย่างในตานั้นคืนหมด (ผู้ใช้แก้ 2026-11-05) · `onCounterStop(engine, p, attacker, { from, back })` คิวคลิป/ฉาก · `checkSure` = 100% (ศัตรูกดท่าไม้ตาย: ย้อนใน `skills.runSkill` หลังหักแต้ม ก่อนลงผล แม้ไม่โดนตัว · นกหวีด เช็กตอนผลลง) · ชนะการหยุดเวลาของทุกตัวละคร (ผูกกับ `match.timeFreeze` ไม่ผูกกับดิเอโก้): ถูกย้อนระหว่างหยุดเวลา = เวลาเดินต่อ ผู้โจมตีเหลือตาธรรมดา · ถ้าจุดย้อนจดหลังเริ่มหยุดเวลา `rewindTurn` เรียก `unfreeze` เอง + broadcast `onFreezeBroken(engine, ผู้หยุดเวลา)` · ดาเมจที่ค้างไว้ลงตอนเวลาเดินต่อไม่ทอยซ้ำ · `checkHit` นับตั้งแต่ถูกโจมตีก่อนทอยหลบ (ตีพลัง 0 ก็ติด) + สังหารทันที 
- เอฟเฟกต์: ตีปกติ `gioPunch` หมัดหนัก 1 หมัด (attackStyle) · ติดคริ = client เปลี่ยนเป็น `gioRush` หมัดรัว (BoardStage อ่าน `card.crit` — ผู้ใช้สั่ง 2026-11-04) · socket `giornoFx { kind: life | reflect | reflectHit | tree | root | dodge | burst | muda | heal }` · ตัวหมาก `players[].giorno { tree, reflect, muda }` (ใครก็มีต้นไม้ได้) → ต้นไม้ใต้หมาก + ยก `hz` (`client/src/board/giornoFx.js`) · เสียง `gio_*`
- จังหวะเอฟเฟกต์: ผลของตีปกติลงก่อนฉากตีและก่อนคลิปก่อนฉากตี — เอฟเฟกต์ที่เกิดระหว่างนั้น (`muda` `dodge` `reflectHit`) ส่งด้วย `engine.boardFxAtHit(event, payload)` → `card.hitFx` → BoardStage เล่นตรงจังหวะปะทะ (`hitFx.current[event]`) · นอกฉากตีส่งทันที · ต้นไม้/ตรึงครั้งแรกมีคลิปเต็มจอ = `deferAfterCutscene`

## 42. มหาเทพอรชุน (`characters/arjuna.js`)

- **จุติ** = สถานะ Universal `jutti` (`BUFF_KEYS`): `combat.instantDeath` ฟื้นด้วยพลังชีวิต 1 ล้างดีบัฟทั้งหมด (`clearAllDebuffs`) บัฟยังอยู่ · ใช้ครั้งเดียว · ฟื้นได้แม้ `absolute` · ใครติดก็ได้ · ฮุคเจ้าตัว `onJutti(engine, p)` · ฉาก `arjunaFx jutti`
- **เพดานตามชนิดการโจมตี**: ฮุค `damageCap(engine, p, kind)` — `kind === "strike"` จากท่อตีปกติและหน้าคาดการณ์ · `engine.inStrike()` บอกว่าอยู่ระหว่างตีปกติ · `skillStrike` ตัดเพดานด้วย
- **สกิลแถบเต็มแผนที่**: `area { kind: "tile", range: 99, place: "any", band: 4 }` + `skillArea` ใส่ `orient` · `Board.bandTiles(map, x, y, orient, width)` ชิดขอบแล้วเลื่อนเข้าให้กว้างครบ · client หมุนด้วยคลิกขวา/R/ล้อเมาส์เหมือนกำแพงเซลิน
- **ฉากวีดีโอที่ลงผลตามจังหวะ**: `engine.setArjunaUlt({ by, targets, hits })` → `state.arjunaUlt` → `ArjunaUlt.jsx` · ลงผลด้วย `skillBeat` ต่อกัน (9.53 เปราะบาง → 12.5 ดาเมจ → 17.4 ช่องพัง/ผลัก) · `setArjunaUlt(u, true)` = อัปเดตตัวเลขในฉากเดิม · ค่าเวลาคู่กับ `ARJUNA_T` ใน `client/src/board/arjunaFx.js`
- **ถล่มแถบใหญ่**: เหตุการณ์ `ryougiFx crumble` รับ `step` (ms ต่อช่อง) · ผลักด้วย `pushAll` ใน `characters/arjuna.js` (ข้างที่ใกล้กว่า / ตัวใหญ่ = ฝั่งที่เหลือเยอะ)
- **เสียงพากย์**: `server/voice.js` สุ่มแบบไม่ซ้ำจนครบชุดทุกตัวละคร (`p.voiceBag`) · เหตุการณ์เฉพาะตัวเรียก `engine.voice(p, event)`

## 43. มือการ์ดข้ามสกิล / ใช้ได้แม้ห้ามสกิล / ดาเมจเพิ่มตามท่า (โรลันด์ — `characters/roland.js` · GRID_PLAN §7.25)

- **ใช้ได้แม้ติดห้ามสกิล**: ฮุค `ignoresNoSkill(p, tier)` (`skills.runSkill`) + `skillLocks[tier].ignoresNoSkill` ให้ client เปิดปุ่ม
- **ดาเมจเพิ่มตามท่าผ่านท่อเดียวกับพลังโจมตี**: `engine.skillStrike(p, t, ชื่อท่า, { bonus, sure })` — `bonus` บวกก่อนหักอ่อนแอ/คุ้มครอง (ใช้เสริมพลังด้วย) · `sure` = ทอยหลบมาแล้ว (ทอยก่อนคลิปแล้วลงผลหลังคลิป) · `pierce` = ทะลุเกราะ ลงเลือดตรงผ่าน `dealDirect` (มิโดริยะ PVE: Detroit/1,000,000%)
- **มือการ์ดเป็นตัวเลือกของปุ่ม**: `skillPub().choices` key = uid การ์ด · `skillCost` / `skillArea` อ่าน `opts.form` · ราคาบนการ์ดเรียก `skills.skillCostOf` ให้รวมภาษีกลางคืน · ตัวเลือก `fresh` = ขึ้น Mark รูปดาบ (`SwordMark`) ใน `SkillChoices` · มือเก็บได้มากสุด `HAND_MAX` 6 ใบ (`drawOne` คืน false เมื่อเต็ม)
- **เหตุการณ์เฉพาะเจ้าของ**: `engine.boardFxTo([id], "rolandFx", { kind: "draw" })` (เสียงจั่วการ์ด)
- **ท่าพุ่ง**: `engine.setDash({ id, path, dir, style: "roland" })` → BoardStage เลื่อนตัวตามเส้นทาง · ผลลงใน `skillBeat`
- **สวนกลับเป็นกรอบรอบตัว** (Crystal Atelier): `counterAnyRange` เช็คว่าช่องใดของผู้ตีห่างไม่เกิน 1 ทั้งแกน x/y จากช่องใดของโรลันด์ (`inRing` — นับแนวทแยง · ใช้ `Board.wdx` รองรับ Colony + ตัวใหญ่)
- **เศษน้ำแข็ง** `rolandIce` = สแตกไม่ลดเทิร์น (`NO_TICK_STATUS` + `PERMANENT_STATUS_KEYS`)

## 44. หยุดเวลาซ้อน / แทรกตากลางตาคนอื่น / ฉากรอผู้เล่นตัดสิน (ดิโอ บรันโด — `characters/dio_brando.js` · GRID_PLAN §7.26)

- **แทรกตาเดินเดี๋ยวนี้**: `engine.timeStop.interrupt(id, kind, left)` — จดตาที่ถูกแทรกเป็น `resume` แล้วเล่นตาพิเศษทันที (เรียกตอน `ACTION` เท่านั้น) · จากในฉากสกิลใช้ `engine.flowHandoff(id, kind)` = ฉากจบแล้วค่อยแทรก
- **หยุดเวลาซ้อน**: `TimeStop.freeze` ชั้นใหม่เก็บชั้นเดิมใน `parent` · ผู้ชมยังเห็นค่าเท่าชั้นเดิม · `unfreeze` คืนชั้นเดิม + ส่งดาเมจของชั้นนี้ให้ผู้ชมชั้นเดิมเห็น · คนที่ชั้นเดิมสังหารไว้ตกรอบตอนชั้นเดิมจบ · เจ้าของชั้นเดิมตาย = เวลาเดินต่อทุกชั้น · `rewindTurn` เดินต่อทุกชั้น
- **จังหวะแบบเปิด**: `engine.skillBeat(วิ, fn, { open: true })` = รอผู้เล่น · `engine.releaseBeat()` จบก่อนหมดเวลา · หมดเวลา = เรียก fn ตามปกติ
- **ขอฉากจากนอก useSkill ของตัวเอง**: `engine.wantFlow()` (คิวคลิป/ผลหลังคลิป/จังหวะพักไว้ก่อน) — เล่นเมื่อจบคำสั่ง (`TimeStop.guard`) · จบฉากตี (`strikeTarget.done`) · ก่อนจบตา (`finishActor`)
- **ข้อมูลต่อผู้ชม**: `state.dioDuel` จาก `duelView(engine, [viewerId, controlId])` — ของที่ต้องซ่อนจากบางคนใส่ใน `buildStateFor` ห้ามใช้ `boardPublic` (ส่งก้อนเดียวทุกคน)
- คนที่เวลาหยุดอยู่ตีสวนไม่ได้ (`attack.counterAndPush` เช็ค `match.timeFreeze`)
- **ราคา/จำนวนครั้งในร่างหยุดเวลาของดิโอ** (เนิฟ 2026-11-08): `actionCost` (มีด 1 · Stand `STAND_ACTIONS` 3 · Road Roller `ROLLER.actions` 3) · มีดจำกัด `KNIFE.stopUses` 2 ครั้งต่อการหยุดเวลา นับใน `p.dio.knives` รีเซ็ทใน `startStop` · ปิดปุ่มผ่าน `skillLocks` · มีดไม่ได้ BloodStack (`drain(..., { stack: false })`)
- **Return to Zero ชนะดิโอทุกทาง (ผู้ใช้ย้ำ 2026-11-05)**: กดท่าไม้ตายนอกตาตัวเองไม่ผ่าน `useSkill` → เรียก `engine.timeStop.denyPress(p)` ก่อนหักอะไร = คิวคลิปแล้วกลับตาเดิม ไม่เสียอะไร · ดิโอกดซ้ำไม่ได้จนจบตาคนนั้น (`deniedAt` กันถ่วงเวลา) ·
  `rewindTurn` จดผู้หยุดเวลาก่อนย้อน แล้ว broadcast `onFreezeBroken` แม้จุดย้อนจดก่อนเวลาหยุด · ฮุค `rewindEndsExtra` = ถูกย้อนในตาพิเศษแล้วจบตานั้น ไม่เหลือตาแถม · ตาที่ถูกแทรกเก็บจุดย้อนทั้งตาใน `resume.turn` — `resumeFrom` คืน `match.tsTurn` (ไม่งั้นย้อนไปต้นตาพิเศษ) · เทสต์ `tests/characters/dio_vs_requiem.test.js`

## 45. เวลาตาเดินเฉพาะตัว / ฉากก่อนจบตา / เติมระยะเดินกลางตา / HUD รหัสโทรศัพท์ (อินุอิ ทาคุมิ — `characters/inui_takumi.js` · GRID_PLAN §7.27)

- **`action.clockOf(p, fallback)`** ฮุค `clockSeconds(engine, p, left)` → วินาทีของตาเดินตอนกลับจากฉาก (คลิป/ฉากตี) · `left` = เวลาที่เหลือจริงก่อนพัก ไม่มีขั้นต่ำ 3 วิ · ใช้ทำช่วงเวลาที่นับเฉพาะตอนผู้เล่นกดได้ (Start Up)
- **ฮุค `actorOutro(engine, p)`** ต้น `finishActor` — คิวคลิปได้ ระบบเล่นจบแล้วจบตาจริง · เรียกซ้ำตอนกลับมา ฮุคต้องคิวครั้งเดียว
- **`engine.freshMove(p)`** เริ่มนับเดินใหม่เต็มระยะจากช่องที่ยืน · ใช้คู่ `extraStrike` = ตีแล้วเดินต่อได้
- **HUD รหัส** `FaizPhone.jsx` ใช้รูปตัวเครื่องเป็นพื้น ปุ่มเป็นพื้นที่กดวางทับ · รหัสส่งเป็น `useSkill` form · `skipsTurnQuota`/`skillFree`/`keepsMove` แยกตาม form
- **เสียงที่ต้องหยุดกลางคัน** `startLoopSfx` + `pauseLoopSfx` / `resumeLoopSfx` (`client/src/audio.js`) — หลบคลิปโดยเล่นต่อจากจุดเดิม
- ตัวเลือกใน `SkillChoices` ฟิลด์ `worn` = กรอบทองแต่ยังกดซ้ำได้ (ถอด)

## 46. ช่วง Clock Up — หลายคนขยับพร้อมกันแบบเรียลไทม์ (ไรเดอร์ ZECT / Faiz Start Up — `server/clockUp.js` · `characters/_zect.js` · GRID_PLAN §7.28)

- **ช่วง = ตาเดินเดียวที่มีสมาชิกหลายคน** (`match.clockUp`): `engine.clockUp.start(p, { kind, secs, max, music })` ในตาที่ p ถือ · `engine.clockUp.enter(p, opts)` นอกตา = เข้าร่วม (`join`) หรือแทรกเป็นตาพิเศษ kind `"clockUp"` (`TimeStop.interrupt` → `startExtra` → `beginExtra`) · `canEnter(p)` ปิดเมื่อเวลาหยุด/ตาพิเศษอื่น (ดิโอ/ดิเอโก้) และบอส AI
- **ถือตา**: socket `onUnitEvent` เรียก `ClockUp.claim(id)` ก่อนทุกคำสั่ง → สลับ `match.actorId/match.action` ไปหาสมาชิกคนนั้น (ตาของคนอื่นเก็บที่ `members[id].act` · เดินแล้วสลับออก = `rebaseMove`) · เทสต์เรียก `ClockUp.claim` เอง
- **เวลา**: ระหว่างช่วง `timers.startPhaseTimer(…, actionTimeUp)` ถูกบังคับเป็น 1 วิ (`forceSecond`) → `actionTimeUp` ส่งต่อ `tick()` ลดเวลาทุกสมาชิกเฉพาะตอน ACTION · ทุกวิส่งแค่ `tick` (เวลาของผู้ชมแต่ละคน — `emitTicks`) state ตัวเต็มทุก `RESYNC_EVERY` วิ (ห้าม broadcast ทุกวิ = จอกระตุก) · `buildStateFor` ผ่าน `asViewer` = สมาชิกเห็น `actorId/action/timeLeft` ของตัวเอง
- **เดิน**: `walkTo` ในช่วง = `rebaseMove` ก่อน (เดินต่อจากช่องที่ยืน ไม่ย้อน) → `ClockUp.walked(p, path)` ส่ง socket `clockWalk { id, path, step, seq }` (client `glides` ใน BoardCanvas — หลายตัวเดินพร้อมกัน ไม่ต่อคิว anim) แล้วเช็คชน
- **นับการตี**: `strikeTarget` done → `afterStrike` (ยังไม่ครบ = `freshMove` + `resumeAction`) · ท่าไม้ตายที่ตีเป้า = `engine.clockUp.countHit(p)` + ฮุค `endsTurn` เมื่อครบ · ครบ/รอ/หมดเวลา = Clock Over (ฮุค `onClockDone(engine, p, why)`) → `memberFinish` ส่งตาให้คนต่อไป · ทุกคนจบ = ตาคืนเจ้าของแล้ว `finishActor` ตามปกติ (ตาพิเศษ → `resume`)
- **เสียตาเดิน**: แทรก/เข้าร่วมก่อนถึงคิว → `p.clockSkipRound` → `nextActor` ข้าม (เดินไปแล้ว/กดในตาตัวเอง = ไม่เสีย)
- **ชนกัน**: เดินไปติดสมาชิกฝั่งตรงข้ามที่ยังไม่จบ (หรือตีกันเอง) → `startDuel(p, t, done, leadMs)`: ATTACKING ทันที → รอหมากเดินถึง → `zect_parry` + boardFx `zectFx` `zClash` → 0.65 วิ → `duel.open` หน้าต่างกดรัว 3 วิ (publicInfo เห็นเฉพาะตอนเปิด · mash นับเฉพาะตอนเปิด) · socket `clockMash` → `mash` · ผู้ชนะ `attack.boardAttack` 1 ครั้ง (นับเป็นการตีของผู้ชนะ) · เสมอไม่มีใครตี · `pushApart` แยกฝั่งละ 2 ช่อง · client `ClockDuel` (`hud/ZectHud.jsx`)
- **client**: `state.clockUp` (`publicInfo`) → ภาพค้าง `faizTrail: "clock"` (นานกว่า Start Up) · `.axel-world.clock` สีซีด ขอบเบลอ + `.full-force-speed` เส้นความเร็ว · เพลง `full_force` (`musicOf` ชนะทุกเพลงสกิล) · ปุ่มนอกตา `ClockUpButton` (`charAction` `zect:clock` / `inui:startup`)

- **ระยะเดิน (2026-11-07):** สมาชิกเดินได้ระยะเต็ม (`baseMovOf`) จากช่องที่ยืนทุกครั้ง ไม่หักโทษ/ไม่สะสม · สกิล/ไอเทม/ไถล/กับดักไม่ล็อกการเดิน (`action.clockFresh`, `lockMove` ข้าม)
- **คนดู:** ผู้เล่นที่ไม่ได้อยู่ในช่วง (หรือ Clock Over แล้ว) เห็นเจ้าของตาถือตาตลอดช่วง (`asViewer`) — ไม่เห็นการสลับคนถือตา ป้าย "ตาของ…" ไม่เด้งซ้ำ
- **มองไม่เห็น:** ไรเดอร์ที่แปลงร่างแล้วขึ้นร่าง Masked (ฮุค `unseenLook`)

## 47. เพศตัวละคร / กลางคืนบังคับ / บัฟค้างจากผู้สี (คุเรไน โอโตยะ — `characters/kurenai_otoya.js` · GRID_PLAN §7.29)

- **เพศ**: ทุกตัวใน `characters.js` มี `gender` (`"f"` / `"m"` / `"n"`) · อ่านผ่าน `characters/_gender.js` `genderOf(u)` (ฮาคุโนะ = `summon.moon` · Moon Cell = ไร้เพศ · ยูนิตอื่น = ตาม `characterId`) · **ตัวละครใหม่ต้องใส่ `gender`** (เทสต์คุม) · ไม่ส่งให้ client / ไม่ขึ้นใน UI (ผู้ใช้)
- **กลางคืนบังคับ**: `match.forcedNight = { from, until, by }` (เวลาโลก รวมปลาย) → `dayNight.isNightRound` คืน true ช่วงนั้น · ตั้งผ่าน `engine.setForcedNight(v)` · ล้างตอนเริ่มเกมและเปลี่ยนภูมิภาค · state `bloodMoon` → client `otoyaNight` (ย้อมแดง + จันทร์แดง)
- **คริจากผลของคนอื่น**: ฮุค broadcast `auraCrit(engine, attacker)` → % · รวมใน `attack.ownCritPct` + `engine.critBonusFor` (`combat.auraCritOf`)
- **มีคนเดิน**: ฮุค broadcast `onUnitWalked(engine, p)` (ต้น `action.afterWalk` ทุกก้าว) · ใช้คู่ `onForcedMove` เช็คระยะของผลที่ผูกกับตำแหน่ง
- **บัฟค้างจากผู้สี** (ดนตรีในหัวใจ): สถานะบนตัวเป้าไม่เก็บใน `statuses` ถาวร — ป้าย `statuses.otoyaHeart` ต่ออายุทุก sync (`onEndTurn` หลังลูปลดเทิร์น) · ผลจริงคิดจากสถานะของผู้สี (`heartGiverOf`) ผ่าน `auraAtk` / `auraCrit` / `onRoundStartTick`
- **กันทั้งก้อนแล้วถอย**: `onAttacked` + `blocksAttack` (แบบเฟิร์น) · ตีปกติ (`engine.inStrike()`) = จดไว้แล้วถอยใน `afterActorEnd` · ทางอื่นถอยทันทีด้วย `engine.ice.pushUnit(p, dir, ctx, 2)`


## 48. สถิติตัวละคร — เลือก / ชนะ / อัตราชนะ เก็บที่เครื่อง host (`server/charStats.js` · ผู้ใช้สั่ง 2026-11-09)

- **บันทึก**: `phases/endTurn.js` `gameOver` → `recordCharStats(resultOf)` ครั้งเดียวต่อแมตช์ (`match.statsRecorded` — รีเซ็ทใน `lobby.startMatch`) · ทุกทางจบเกม (ผู้ชนะที่ระบุ / Moon Cell / ทีม / อิสระ) ต้องเรียก — **ทางจบเกมใหม่ต้องเรียกด้วย**
  · นับเฉพาะเจ้าของฝ่าย (`!p.summon && !p.duoOf` — บอส AI/ร่างแยก/ตัวที่สองของระบบคู่ไม่นับ) ที่ `p.characterId` · ผล: ทีมชนะ/คนสุดท้าย = `win` · ไม่มีผู้รอด = `draw` · ที่เหลือ `loss` · ผู้เล่นคนเดียว (ทดสอบ) ไม่นับ ยกเว้น Moon Cell
- **ไฟล์**: `ECHO_STATS_FILE` (โปรแกรม ECHO ส่ง `<userData>/char-stats.json` — `desktop/room.js` · ไม่หายตอนอัปเดต) · ไม่ตั้ง = `data/char-stats.json` (gitignore) · ระหว่าง `node --test` ไม่ตั้ง env = หน่วยความจำอย่างเดียว · เขียนแบบ tmp → rename
- **ประวัติแมตช์**: 50 แมตช์ล่าสุด `history: [{ at, mode, world, rounds, players: [{ characterId, name, result, teamId }] }]`
- **ตัวต่อตัว**: `matchups["a|b"] = { games, wins }` — a เจอ b คนละฝั่งกี่แมตช์ / a ชนะกี่แมตช์ · ทีมเดียวกัน ตัวละครเดียวกัน และ Moon Cell ไม่นับ
- **socket**: client ส่ง `charStats` (ขอ) → server ตอบ `charStats` `{ chars: { [characterId]: { picks, wins, losses, draws } }, history (ล่าสุดก่อน), matchups }` · จบแมตช์ = `io.emit("charStats")` ให้ทุกคน
- **client**: หน้าเลือกตัว ปุ่ม "สถิติ" ท้ายปุ่มหมวด → `oc/charselect/CharStats.jsx` (แผงขวา · แท็บ ตัวละคร/ประวัติ · กรองหมวด · กดหัวคอลัมน์ เลือก/ชนะ/อัตราชนะ = เรียง · กดแถว = ตัวต่อตัว · Esc ปิด) · อัตราชนะ = ชนะ ÷ เลือก (ยังไม่เคยเลือก = "—")
- เทสต์: `tests/char-stats.test.js`

## 49. ห้องเล่น — ไล่ออก / ผู้เล่นหลุด / เล่นอีกรอบ / ปุ่มลัด / เสียงแยกช่อง / โหมดมืด (ผู้ใช้สั่ง 2026-11-09)

- **ไล่ออก** (`server/socket.js` `kickPlayer` · socket `kickPlayer { playerId }`): คนเปิดห้องเท่านั้น (`isHostSocket` = socket จาก 127.0.0.1/::1 — หน้าเกมของ host โหลดจาก `http://127.0.0.1:PORT`) · ไล่ตัวเองไม่ได้
  · ก่อนเริ่มแมตช์ = ลบที่นั่ง + ย้อนห้องรอ · ระหว่างแมตช์ = ตัว + คู่ (ระบบคู่) + ยูนิตที่เรียก หายจากกระดาน (`Ride.onDeath` · `Summon.ownerLeft` รันฮุค `onDeath`) · ถึงตาคนนั้นอยู่ = `nextActor` · ช่วงจั่ว = `checkAllLocked`
  · `match.kickedSides` นับรวมใน `gameOver` (`total`) — ไล่จนเหลือฝ่ายเดียว = คนที่เหลือชนะ · คนที่ถูกไล่ไม่นับในสถิติ · client ได้ `kicked` → ลบ session แล้วกลับหน้าแรก (`App.jsx`)
  · UI: เมนูมุมขวาบน (`oc/ui-extra/GameMenu.jsx` — เฉพาะ host · รายชื่อ + จุดออนไลน์/ออฟไลน์ + ปุ่มไล่ → ยืนยัน)
- **ผู้เล่นหลุด** (กลับเข้าเกมเดิมได้ตลอดด้วย session token — ของเดิม): ตาเดินเหลือ `OFFLINE_TURN_SECONDS` 5 วิ (`phases/action.js` `nextActor`) · ช่วงจั่วนับเหมือนกด "พอ" (`phases/draw.js` `checkAllLocked` · หลุดตอนช่วงจั่ว = เช็กทันที)
- **เล่นอีกรอบ** (`lobby.rematchVote` · socket `rematch` · `p.rematch` ใน state): หน้าจบเกม ปุ่ม "อีกรอบ n/N" · ผู้เล่นที่ยังต่ออยู่กดครบ = `backToLobby` → ตัดคนที่หลุด → `startTeamSetup(โหมดเดิม, โลกเดิม)` (duo/trio สุ่มทีมใหม่) · คนไม่พอโหมดเดิม = ค้างห้องรอ · กดซ้ำ = ยกเลิก
- **ปุ่มลัด** (จอคอม · `Game.jsx`): กดปุ่มบนจอที่มี `data-hotkey` ตรงกัน (ปุ่ม disabled / มีอะไรบัง = ไม่กด) — 1/2/3 สกิล · F โจมตี/จั่ว · Enter จบตา/พอ · Z ย้อน · B กระเป๋า · ป้าย `<kbd class="hk">` บนปุ่ม · Tab/Shift+Tab = กล้องไปหมากถัดไป (`BoardStage.jsx`)
  · ปุ่มใหม่ที่อยากให้มีปุ่มลัด: ใส่ `data-hotkey` + `aria-keyshortcuts` + `<kbd className="hk">` · ห้ามซ้ำกับ WASD (เดิน) Q/E (หมุน) R (หมุนกำแพง) V/Space/ลูกศร (กล้อง Colony)
- **เสียงแยกช่อง** (`client/src/audio.js`): `music` / `sfx` / `voice` / `video` คูณต่อจากหลอดหลัก (`channelGain` · localStorage `echo_vol_ch`) · เสียงพากย์ = socket `sfx` ที่มี `voice` (Game.jsx ส่ง `{ voice: true }`) หรือไฟล์ใต้ `/voice/` · แผงเสียงมุมขวาบนมีหลอดแยก
- **โหมดมืด**: ปุ่มมุมขวาบนข้างปุ่มเสียง (`components/VolumeControl.jsx`) ทุกหน้า · กดสลับทันที (`uiTheme.js`)
- **ผู้ชม** (`server/socket.js` socket `spectate` / `stopSpectate` · `server/view.js` `spectatorState`/`endSpectators`): socket ที่ไม่ใช่ผู้เล่นเข้าห้อง `spectators` ระหว่างแมตช์ → ได้ state มุมมองคนนอก (`youId: null`, `spectator: true` · ไม่เห็นไพ่ใคร) ทุกครั้งที่ `broadcastState`
  · เข้าร่วมไม่ได้เพราะแมตช์กำลังเล่น (`inProgress`) = เข้าดูอัตโนมัติ · หน้าเลือกที่นั่งมีปุ่ม "ชม" เมื่อ `matchLive` · `backToLobby` = ผู้ชมทุกคนได้ `spectateEnd` กลับหน้าเลือกที่นั่ง · `state.spectators` = จำนวนผู้ชม (ป้ายตามุมขวาบน)
  · state ใหม่ที่อ่านข้อมูลของผู้ชม (`viewerId`) ต้องรับ viewer ที่ไม่มีระเบียนผู้เล่นได้ (`tests/spectator.test.js` สร้างมุมมองผู้ชมกับตัวละครทุกตัว)
- **เรียกความสนใจ** (`client/src/attention.js` → `desktop/main.js` `echoApp:attention`): ถึงตาเรา / ช่วงจั่วเริ่ม ขณะหน้าต่างไม่ได้โฟกัส = ไอคอนแถบงานกระพริบ (โฟกัสแล้วหยุด)
- **ป้ายหลุดบนหมาก** (`boardDraw.js` `drawOffline` · unit `offline` จาก BoardStage — ตัวคู่/ร่างแยกดูจากเจ้าของ)
- **สมดุลในแผงสถิติ** (`CharStats.jsx`): เล่น ≥ 5 ครั้ง และอัตราชนะห่างค่าเฉลี่ยรวม ≥ 15 จุด = ▲/▼ · ปุ่มกรองเฉพาะตัวที่เตือน
- **แถบมุมขวาบน** (`components/VolumeControl.jsx` — จัดใหม่ให้ไม่รก): [ป้ายผู้ชม] [อีโมต (ระหว่างแมตช์)] [เมนู] · แผงเมนูเดียว แบ่งหมวด เสียง / การแสดงผล (โหมดมืด · ขนาด UI `uiTheme.js` `--ui-scale` → `zoom` ของ `.hud-dock`/`.hud-top`/`.ocv`) / ห้อง (`GameMenuPanel embedded`) — ปุ่มตั้งค่าใหม่ใส่ในแผงนี้ ห้ามเพิ่มปุ่มลอยในแถบ
- **อีโมตระหว่างแมตช์** (socket `gameEmote { emoji }` → `io.emit("gameEmote", { id, emoji })` · ชุดเดียวกับ `LOBBY_EMOTES` · 1 ครั้ง/1.2 วิ): ป้ายมุมตัดเหนือตัวที่คุมอยู่ (`boardDraw.js` `emoteFx`) — วาดเฉพาะตัวที่มองเห็น
- **หมุดทีม** (socket `teamPing { x, y }` · โหมดทีม/Moon Cell): Alt + คลิกช่อง → เพื่อนร่วมทีมเท่านั้น (`teamPingFx`)
- **สรุปผลแมตช์** (`server/matchStats.js` · `state.matchStats` ตอน GAMEOVER): ทำ/รับ (หน่วยที่เสีย — `combat.tookDamage`) · ล้ม (`combat.instantDeath` ต้นตอ `effectSourceId`) · สกิล (`skills.useSkill`) · นับที่เจ้าของฝ่าย · หน้าจบเกมปุ่ม "สรุป" + MVP (ทำ + ล้ม×3 สูงสุด)
- เทสต์: `tests/kick.test.js` · `tests/rematch.test.js` (+ สรุปผลแมตช์) · `tests/spectator.test.js`

## 50. ตีรอบตัว 8 ช่อง / กระเป๋า+เพดานเหรียญเฉพาะตัว / ซื้อจากระยะไกล / รีสต็อกร้าน / เสียงเด่นคนเดียว (กิลกาเมช (Fake) — `characters/gilgamesh_fake.js` · GRID_PLAN §7.30)
- **ตีปกติโดนทุกศัตรูในระยะรอบตัว**: ฮุค `strikeArea(p)` → true · เล็งเป้าตามระยะแมนฮัตตันปกติ (`range`) · `action.laneVictims` คืนศัตรูทุกตัวใน `Board.tilesInRange` ของกรอบตัว ·
  client `players[].strikeArea` → BoardStage `planFor` ไฮไลต์ทุกช่องในระยะ (ยังไม่มีตัวไหนใช้) · สนาม Eos: ฮุค `eosWalkMax(p)` (เพดานเดินเฉพาะตัว) + `hiddenFromMobs(p)` (มอน AI ไม่เล็ง — stage6 `prey`)
- **ตีปกติรอบตัว 8 ช่อง (รวมแนวทแยง)**: ฮุค `strikeRing(p)` → true + `ringTiles(engine, p)` → ช่องรอบตัว · ระยะ `range` `[1, 2]` + `strikeAllows` (ระยะเชบีเชฟ = 1) ·
  `action.laneVictims` คืนศัตรูทุกคนในวงเป็น `card.extra` · client `players[].strikeRing` → BoardStage `planFor` คัดช่องยืนที่ติดเป้า (เชบีเชฟ 1) + ไฮไลต์ทั้งวง
- **กระเป๋าเฉพาะตัว**: ฮุค `bagSlots(p)` → ความจุ (`shop.bagSlotsOf` — `bagFull` · state `players[].bagSlots` · client ใช้ `me.bagSlots || state.bagSlots`) ·
  กระเป๋าเกิน 9 ช่อง = BagScreen ตาราง 8 คอลัมน์เลื่อนได้ · ปุ่มกระเป๋าเป็นตัวเลข n/ความจุ · แถบกระเป๋าในร้านเหลือ 6 ชิ้นล่าสุด
- **เพดานเหรียญเฉพาะตัว**: ฮุค `goldCap(p)` → ตัวเลข (`shop.goldCapOf`) · เหรียญเริ่มเกมตั้งเองใน `resetCombat`
- **ซื้อจากระยะไกล**: ฮุค `remoteShop(p)` → true (`shop.remoteShop`) — `viewShop`/`buyShopItem` ไม่ต้องยืนติด และไม่ล็อกการเดิน · client `players[].remoteShop` → ปุ่มร้านทุกร้านบนหัวกระเป๋า (BagScreen `shops`/`onShop`)
- **รีสต็อกร้าน**: `engine.restockShops()` (`shop.restockAll`) = ทุกร้านที่ตั้งอยู่ได้ของใหม่ จำนวนสุ่มใหม่ ไม่ย้ายจุด → คืนว่ามีร้านไหม
- **เสียงเด่นคนเดียว**: `audio.js FOCUS_SFX { คีย์: ms }` — เล่นเสียงนี้แล้วเพลงหยุด (`suspendMusic`) เสียงอื่นเบาลงเหลือ `FOCUS_OTHER` ลูปเสียงพัก จนครบเวลา (Enuma Elish)
- ปุ่มหลายตัวเลือกที่มี `zone` (`{ x0, y0, side, cols, rows, gx, gy }`) = SkillChoices วาดแผนที่ย่อ (กรอบทอง + จุดผู้ใช้) แทนรูป
- เอฟเฟกต์ `client/src/board/gilFx.js` (socket `gilFx` · state `players[].gil` → prop `gils`) · ช่องพังของลำแสงใช้ฉาก `ryougiFx crumble`

## 51. สนาม Eos: แผนที่เดียว 32×32 / ยึดเสาชนะด้วยแต้ม / ตายแล้วฟื้น / ระยะมองเห็นผู้เล่น / กล้อง RTS (`server/fodlan/stage6.js` · `map6.js` · GRID_PLAN §8.6)
- โลก `match.world = "eos"` (หมุดที่ 3 บนโลก คู่ Origin/Fodlan — `ModeVote.jsx` SUBS) · ใช้ตัวคุมกลางของ Fodlan เป็น **"ด่าน 6"** (area 45 = `Board.EOS_AREA` · `Fodlan.isEos()`) ฮุคทั้งชุดของ §36 ใช้ได้ · ไม่หมุนด่าน (`maybeAdvance` คืน false) · ไม่มีฉากเดินทาง (`EOS_START_SECONDS`)
- ผังสร้างด้วย value noise ตามภูมิศาสตร์ Lucis (ASCII ใน `map6.js` — แก้แล้วรัน `tests/eos.test.js` เสมอ: เดินถึงกันหมด · รถจอดบนถนน) · ช่องของ Eos ขึ้นต้น `fd_eos_` (ป่า/น้ำตื้นเป็นชนิดของตัวเอง กติกาเท่า forest/shallow)
- ระยะเดิน +2 ทุกคน (ฮุค `movMod`) · ขี่โชโกโบะ +3 + **`Board.reachable` opts.flatWalk** (ช่องกินหลายก้าว = 1 — ฮุค Fodlan `flatWalk(p)` → action.js / view.js `players[].flatWalk` → BoardStage optsOf)
- รถ 3 คัน 1 ช่อง **ขึ้นขี่แล้วขับแบบม้า** (ผู้ใช้สั่ง 2026-11-09): จอด = สิ่งกีดขวาง (terrain `fd_eos_car`) · ปุ่ม `fd:board` ขึ้นรถ (ยังไม่เดิน = เดินเต็มระยะจากรถ) · ขับอยู่เดิน +3 ถนน/พื้นเรียบเท่านั้น (ฮุคใหม่ `carWalk` → `Board.reachable` opts.carWalk — ป่าทึบ น้ำตื้น น้ำแข็ง คอก/ช่องโชโกโบะ = เข้าไม่ได้) · รถวิ่งตามคนขับ (`syncCars`) · `fd:ram` ชน 2 + กระเด็น (ใช้การโจมตี) · `fd:leave` ลงรถ · `fd:seat` ผู้โดยสาร 3 ที่ ผ่านระบบขี่ `server/ride.js` (ฮุคใหม่ `carSeats`/`carDriver` — หลายคนต่อตัวที่ถูกขี่ · คนขับโดนตีผู้โดยสารไม่ร่วง) · client: หมากคนขับยก `lift` 0.34 นั่งบนรถ · dev `EOS_DEV_CAR=near` (launch `server-eos-car`) · ปีศาจกลางคืน 10 ตัว กระจายตามตาราง 8×8 + เติมกลับ 3 ตัว/เทิร์นกลางคืน · ปีศาจกลางคืน = ของบนกระดานที่ตีได้ (`objects` id `fd:dm…`) เดิน/ตีเองใน `preRound` · สภาพอากาศเกิดซ้ำได้ (`EOS_WEATHER` = eos_storm / eos_fog / eos_sand พายุทรายเฉพาะทะเลทราย มองเห็น 2 ช่อง · พัก `EOS_WX_GAP` · ฮุคใหม่ `weatherEnd`)
- **ชนะ**: เสา 5 ต้น · ปุ่ม `fd:seize` ร่ายพิธี 2 ตา (ครั้งที่สองตาถัดไป · โดนดาเมจ/ออกห่าง/ตาย = แตก — `checkChannels`) · จบเทิร์นได้แต้ม `SCORE_TABLE` [0,1,2,4,6,8] (ปรับ 2026-11-10 จาก 1/3/6/10/15) ตามจำนวนเสา · ถึง `SCORE_GOAL` 20 → ฮุคใหม่ `winner` → `Fodlan.eosWinner()` → `phases/endTurn.js gameOver` ตั้ง `match.forcedWinnerId` (ไม่ใช้กติกาคนสุดท้ายที่รอด) · ฝ่าย = ทีม (โหมดทีม) / `Duo.sideKey`
- **ตายแล้วฟื้น** `REVIVE_TURNS` 3 ที่จุดเกิดที่ไกลศัตรูสุด (`noteDeaths` / `reviveDue` ใน preRound — เลือด/เกราะเต็ม ล้างสถานะ ของ/เหรียญอยู่ครบ)
- **ระยะมองเห็นผู้เล่นอื่น** (ไม่ใช่หมอก): ฮุค `hides` — เห็นศัตรูเฉพาะในระยะเดิน + `SIGHT_EXTRA` 4 ของฝ่ายตัวเอง (ทีมแชร์ · ล้มอยู่ = เห็นทั้งแผนที่ · `exposedRound` ยังเปิดเผย) · หมอก `eos_fog` ซ้อนอีกชั้น (ฮุค `vision`)
- client: `client/src/board/fodlan/stage6.js` (พื้นวาดรวมด้วย **marching squares** `msFill` — ค่ากลางช่อง + noise → ขอบคด/ลบมุม · ไม่อบทีละช่อง) · รูป `/eos/img/*` (รถ 3 คันตัดพื้นหลังจากรูปของผู้ใช้ · โชโกโบะ · ปีศาจ) · เสียง `client/src/eos/eosAudio.js` (`/eos/sfx/*` Mixkit — ลูปพื้นตามโซนที่ตัวเรายืน `eosBedsFor`)
- เพลงของสนาม: `eosAudio().setMusic(key)` (`/eos/music/*.mp3` · `<audio>` + MediaElementSource ผ่านช่อง music · ครอสเฟด 1.8 วิ · พัก/เล่นต่อตาม `onMusicSuspend`) · เลือกเพลงใน App.jsx ด้วย `eosMusicPicker()(state, now)` → `{ key, recheckMs }` (ต่อสู้ > ล่า > ตึงเครียด > สำรวจ · กติกาเต็มใน GRID_PLAN §8.6) · `audioPolicy.musicForState` คืน `null` ระหว่างอยู่ Eos (ยกเว้น skillMusic) — กันเพลงซ้อน
- **กล้อง RTS** (prop `rts` ของ BoardCanvas — `state.world === "eos"`): `boardDraw.clampCamRts` = กรอบจอทั้ง 4 มุมต้องอยู่ในกระดาน (ไม่เห็นขอบ) · `rtsZoomRange` ซูมออกสุดเท่าที่ยังอยู่ในแผนที่ · ล้อเมาส์ซูมต่อเนื่อง · ลาก/ชิดขอบจอ (`EDGE_PX`)/ลูกศร เลื่อนได้ทุกระดับ · Q/E หมุน · Space/ปุ่มเป้า = กลับมาที่ตัวเรา (`camHome`)
- **ขั้น 2 ปั่นป่วน**: ปุ่ม `fd:lever` (สะพานยก — ชั้น `fd_eos_bridgeup`) · `fd:dome` (โดม — ชั้น `fd_eos_barrier` บนประตูเมือง + **ฮุคใหม่ `shields(attacker, target)`** → `Fodlan.shields` ใน `action.canStrike` และ `targetOk` — client BoardStage.planFor คัดเหมือนกัน) · `fd:lights` (ไฟเมืองดับ = `blockedTown` เป็นเท็จ ปีศาจเข้าได้) · `fd:push` (ซากรถ `fd_eos_wreck` — `anchorOnRoad` ถือว่าขวางรถ) · ไอเทม `gysahl` (`shop.syncStageItems` ใส่ทุกร้านเมื่อ `stage6.gysahlOnSale()` · `useItem` → `stage6.useGysahl`)
- **ขั้น 3 โจมตี**: ของบนกระดานที่ตีได้เพิ่ม (`objects`: ถังน้ำมัน `fd:barrel…` · หินเวท `fd:crystal…` · ศัตรู AI `fd:mob…`) · ศัตรู AI = `s.mobs` (`type` beast/magitek — `actMobs` ต้นเทิร์น · `hurtMob`) · ขวดเวทเก็บที่ `s.flasks[id]` (ปุ่ม `fd:flask:<ธาตุ>` มี tiles · badges ใน playerInfo) · ปุ่ม `fd:turret` (ช่อง `fd_eos_turret` บนกำแพง) · ยาน `s.dropship` (`dropshipTurn` · ช่องเตือน `warn` kind "dropship") · น้ำ/คลองมี `iceBridge` → ขวดน้ำแข็งทำสะพาน (`Ice.layIce` + layer) · ctx ของ Fodlan มี `Visibility` แล้ว
- **PVE (2026-11-10 — แทนการแข่ง)**: `gameMode "eos"` (lobby — ทุกคนทีม A · `teamModeActive`) · ฝ่าย `PVE` / `MOB_SIDE "eosmob"` · แต้มรวม `s.score` → `SCORE_GOAL` 50 · ฮุคใหม่ `outcome(ctx, st)` → `Fodlan.eosOutcome()` ("win" | "lose" — ผู้เล่นทุกคนล้ม) → `endTurn.gameOver` (winningTeamId A / null · `match.eosResult`) · เสา `hits`/`PILLAR_HP` 2 (`hitPillar` · ซ่อม = `seizeState.repair`)
  - **มอนเตอร์ = ยูนิตที่ถูกเรียก** (`spawnMob` → `Summon.spawn(MOB_OWNER, { kind: "eosMob", data: { side: "eosmob", mobType, atk, gold, tier, ship, born } })`) — ผลผลัก/ไถล/สถานะ/สกิลทุกอย่างของระบบเดิม · ขยับพร้อมกันใน `actMonsters` (preRound — สตั้น/หลับข้าม · `action.movOf`) · ตาย → `summon.js onDeath` → `stage6.onMobDeath(p, effectSourceId)` เหรียญ/ของ (`DROP_POOL` · `shop.grantInventoryItem`)/ค่าหัว · `visibility.hiddenFromOne`: มอน Eos ไม่ซ่อนในพุ่ม · client: `boardDraw.drawAnyUnit` summon kind "eosMob" = แค่กรอบคลิก/เป้าเล็ง (ภาพวาดใน `fodlan/stage6.js items` จาก `fd.daemons`/`fd.mobs`)
  - ยานหลายลำ `s.ships` (publicInfo `ships` + `dropship` = ลำแรกที่ลงแล้ว) · หีบ `s.chests` (`objects` kind "chest" · terrain `fd_eos_chest`) · ปุ่ม `fd:mount` (ขี่โชโกโบะ) · ปุ่ม `desc` ทุกปุ่ม `fd:` (`HUD_DESC`)
- **PVE รอบสอง (2026-11-10)** — `server/fodlan/eosEvents.js` (stage6 ส่ง helper `H()` — กัน require วน): ความยาก `match.eosDiff` (lobby `voteGameMode(..., diff)` · `eosDiffOf` เสียงมากสุด เท่ากัน = normal · `DIFF` + `crowd` ตามจำนวนผู้เล่น → `scaleStats`/`scaleCount`) · บอส (`trait "boss"` — `onScore` แต้มถึง 25 → `warnBoss` → `landBoss` · ต้นคืนถัดไป `onNight`) · มอนพิเศษ `summon.trait` bomber/healer/sniper (`stage6.pickTrait`/`traitStats`/`healerAct`/`bomberBlast` ใน `actMonsters`) · พระจันทร์สีเลือด `s.ev.blood` (`nightTarget` ×1.5 · `bloodMul` ของรางวัล ×2) · ภารกิจ `s.ev.quests` (`questKill` จาก `onMobDeath` · ปุ่ม `fd:scout`) · เกราะเสา `pl.ward` (ไอเทม `pillarWard` — shop `syncStageItems` · `stage6.useWard` · `hitPillar` หักโล่ก่อน) · ช่วยฟื้น (`noteDeathAt` จาก `onKill` · ปุ่ม `fd:help` ลด `s.dead[pid]` · `helpedSpot`) · ขบวนเสบียง (ยูนิตที่ถูกเรียก kind "eosConvoy" `summon.convoy` teamId A · `convoyRoute` Dijkstra ถนน 1/พื้นเรียบ 3 · `summon.js onDeath` → `stage6.onConvoyDeath`) · publicInfo เพิ่ม `diff blood boss bossWarn quests convoy spirits cycleLeft` + `pillars[].ward`
- **PVE รอบสาม (2026-11-10)** — `server/fodlan/eosExtra.js` (สถานะ `s.x`): คืนสุดท้าย (`onScore` แต้ม ≥ 40 → `engine.setForcedNight({ by: "eos" })` · `finalWave`) · พลังเสา (`powerRound` ต้นเทิร์น · `movBonus` ใน `stage6.movMod` · `ramBonus` · `fishLuck`) · ท่าร่วม (`fodlan.atkBonus(p, target)` — **attack.js ส่ง target ให้ฮุค atkBonus ของด่านแล้ว** · `snapshot`/`trackHits` จาก `onUnitEnd`) · รัง/ยักษ์ = mobType "nest"/"giant" (`actMonsters` ข้าม) · วงไฟ `lightSafe`/`fearsLight` (spawnDaemons · prey · stepMob) · พลเรือน kind "eosCivilian" `summon.civilian` (`summon.js onDeath` → `stage6.onCivDeath`) · มาตรวัด `s.x.gauge` ปุ่ม `fd:barrage` · ฉายา `titlesOf` (publicInfo `titles` — VictoryScreen) · publicInfo เพิ่ม `final finalAt powers gauge gaugeMax giant civs lightR stats titles`
- **PVE รอบสี่ (2026-11-10)** — `server/fodlan/eosPerks.js` (สถานะ `s.pk`): การ์ดทีม (`onScore` แต้ม 10/20/30 → `offer` · ปุ่ม `fd:perk:<id>` โหวตได้ทุกช่วงเกม — **fodlan.charAction บรอดแคสต์ทุกช่วงแล้ว** · `tickOffer` ตัดสินต้นเทิร์น) ผลผ่าน `movBonus`/`atkBonusVsMob`/`stage6.pillarHp`/`stage6.reviveTurns`/`gaugeMul`/`fortune`/`aegisRound` + `stage6.persist.maxHpBonus` (การ์ดทนทาน) · ดาวท้าทาย `challengesOf` (`noteLost` จาก hitPillar · `noteDown` จาก noteDeaths) · กำแพงไม้ ไอเทม `barricade` (shop → `stage6.useBarricade`) → ปุ่ม `fd:wall` · terrain layer `fd_eos_barricade` · โชโกโบะทอง mobType "gold" (`goldTurn` วิ่งหนี · `actMonsters` ข้าม) · อากาศ→มอน `WEATHER_MOB` ใน actMonsters · publicInfo เพิ่ม `perks perkOffer perkAt challenges walls wallCharges`
  - client: แถบซ้ายบน Eos = ไอคอนสถานการณ์ + จุดเตือน → `eos/EosSituation.jsx` (ข้อมูล `eos/eosSitData.js` — **ห้ามตั้งชื่อ `eosSituation.js` คู่กับ `EosSituation.jsx`** วินโดวส์ไม่แยกตัวพิมพ์ → vite import ผิดไฟล์) · ประกาศ `eos/EosAlerts.jsx` · กดแล้วกล้องไป = window event `eos:look` (BoardStage → `look`) · ภาพ `fodlan/stage6.js` `drawBoss`/`drawConvoy`/`drawSpirit`/`drawBeacon`/`drawWard`/`pveGround`/`pve2Fx` · โหวตความยาก `ModeVote` `.ocl-diff` · Q/E หมุน 90° อีกครั้ง (เลิกค้างหมุนอิสระ)
- **PVE รอบเจ็ด (2026-11-11)** — stage6: ผู้บัญชาการฝูงมอน `raidPlan` (`RAID` · `openPillars` · `m.summon.raid` ค้างข้ามเทิร์น · `spawnDaemons`/`dropZone` เอนไปเสาที่ไม่มีคนเฝ้า) · `lightBound(m)` = ไฟเมืองกันเฉพาะปีศาจ · ราชาปีศาจ `bossAct` (`BOSS_AI` พุ่งชน/แผ่นดินแยก `ev.quake` → publicInfo `bossQuake`/คลั่ง) · ป้อมปืนทุกป้อมอยู่ในระบบกำแพง (`cityWallKeys` + `turretZone` → `eosExtra.powerRound` ยิงเองตามเสาโซน · เป้ารองของหน่วยบุก `{kind:"turret"}` → `hitWall`) · `wallFixTarget` kind wall/turret/barricade · กำแพงไม้ถาวร (`eosPerks.WALL.hp` · `fd:raze`) · รถราง `map6.TRAMS` special `fd_eos_tram` · ปุ่ม `fd:tram:<zone>` (`rideTram` · fx `tram {a, b}` — client `tramPath` วงรอบ)
- รวมพล `musterTick` (`MUSTER` · `s.muster {c, still, mode gather|wave}` → publicInfo `muster`) · `stepToward(ctx, s, m, mov, isGoal)` = BFS ไปช่องที่เข้าเงื่อนไข · ปิดล้อม `TOWN_LIGHT` (`s.lightHp` · `siegeLight` · `fixLights` ปุ่ม `fd:lightfix` · `restoreLights` ตอนฟ้าสาง · publicInfo `townLight`) · fx `mob_wave` / `town_siege` / `town_dark` / `town_light`
- **Lament** `server/fodlan/eosLament.js` (สถานะ `s.lam` · `LM.on(ctx)` = `match.eosDiff === "lament"` · `s.lamentOn` ตั้งใน preRound สำหรับฟังก์ชันที่มีแค่ s): `rage(ctx)` · `onDown`/`lost` (ชีวิตทีม → stage6 outcome) · `onPerk` (eosPerks.resolve) · `curse(s, id)` · ผู้คร่ำครวญ mobType `"lament"` (`act` ใน actMonsters · `onDeath` ใน onMobDeath · `blocksWin` ใน checkWin) · ร้าน `stage6.eosPriceMul` → `shop.stockShop` · publicInfo `lament`
- **สถานะคุมตัวของมอน Eos นับตามตาของมอน** (ผู้ใช้แจ้ง 2026-11-11 "Judgment Bolt สตั้นมอนแค่ 1 เทิร์น ไม่มีประโยชน์"): มอนเดินต้นเทิร์นถัดไป ก่อนผู้เล่น — `endTurn` ไม่ลด stun/sleep/rooted/slow ของ `summon.kind === "eosMob"` (`EOS_MOB_CONTROL`) · stage6 `tickMobControl` ลดทีละ 1 ท้าย preRound (หลังช่วงมอนทั้งหมด) → สตั้น 1 เทิร์น = มอนข้ามตาจริง 1 ครั้ง (ไฟสาด/ขวดน้ำแข็ง/นกหวีดได้ผลด้วย)
- **เกิดใหม่หลังตาย** `combat.respawnReset(p)` (stage6 `reviveDue` เรียก): Echo `restoreBase` → ล้างสถานะ → `broadcastHook("resetCombat")` → คืนเหรียญ/กระเป๋า (ของประจำตัวที่ฮุคแจกเพิ่มเฉพาะชนิดที่ไม่มีแล้ว) · `cutsceneShown` · **ตัวละครใหม่ที่มีของใช้ได้ครั้งเดียวต่อเกม ต้องเก็บไว้ในสถานะที่ `resetCombat` สร้างใหม่** (ไม่งั้นตายแล้วฟื้นจะไม่คืน)
- dev: launch `server-eos` / `server-eos-night` (เริ่มเทิร์น 4 + `ECHO_DEV_EOS_WEATHER`) + `client-eos` (5201) · เทสต์ [tests/eos.test.js](tests/eos.test.js)

**ชั้นรับดาเมจของสนาม (2026-11-10):** `combat.layerAbsorb(p)` ถาม `fodlan.absorbDamage(p)` ก่อนฮุค `absorbDamage` ของตัวละคร (และ `dealDirect` ก็ถาม) → ด่านที่ export `absorbDamage(ctx, st, p)` คืน true = รับดาเมจ 1 หน่วยแทน · สนาม Eos ใช้ให้รถ/โชโกโบะรับแทนคนขับ/คนขี่ (§51)

## 51.1 โหมด Nautilus: ดิ่งใต้ทะเล 5 ชั้นลำดับตายตัว (+ ชั้น 6 ทะเลข้อมูล 2026-11-19 — ดูท้ายหัวข้อ) (`server/fodlan.js` ด่าน 7–11 · `server/fodlan/nautilusLayer.js` · GRID_PLAN §8.9)
- โลก `match.world = "nautilus"` (หมุดที่ 5 บนโลก — แปซิฟิกตะวันออก สีฟ้าอมเขียว · `ModeVote.jsx` SUBS / `NT_MODE_GEO` · `client/src/nautilus/nautilusMeta.js` `NAUTILUS_GEO`) · PVP โหมด ffa / duo / trio ชุดเดียวกับโลก (`lobby.WORLDS` · `modeOptionsFor` ค่าเริ่ม)
- ใช้ตัวคุมกลางของ Fodlan: `Fodlan.inWorld()` รวม nautilus · `isNautilus()` · ด่าน 7–11 = area 46–50 (`Board.NAUTILUS_AREA = EOS_AREA + 1` · `isNautilusArea` · `areaOf(stage) = 40 + stage − 1` เหมือนเดิม)
  - เริ่มด่าน 7 เสมอ (`reset`) · `maybeAdvance` ต้นเทิร์น 7/13/19/25 → `nautilusNext(stage) = stage + 1` (ไม่สุ่ม) · ด่าน 11 คืน false = อยู่จนมีผู้ชนะ (`publicInfo.turnsLeft = null`)
  - ย้ายชั้น = `placeOnBoard` (ทุกคนเกิดใหม่ที่จุดเกิดของชั้นใหม่ แบบ Fodlan) + `journeyScene` mode "advance" (client ยืม `FodlanTravel`)
  - dev: `ECHO_DEV_START_ROUND=N` = เริ่มที่ชั้นของเทิร์นนั้น (`start` — ทุก 6 เทิร์นลึกลง 1 ชั้น)
  - สภาพอากาศ: กติกา Fodlan เดิม (50% · เร็วสุดเทิร์น 3 ของชั้น · 3 เทิร์น · ครั้งเดียวต่อชั้น) · ชนิดสุ่มจาก `Nt.WEATHER_POOLS[stage]` (`weatherKindOf`) · ชื่อไทย `Nt.WEATHER_NAMES` (รวมใน `WEATHER_NAMES`) · **ยังไม่มีผล** (ขั้น 4)
  - `persistAll` วนด่าน 7–11 · `publicInfo` เพิ่ม `nautilus: true` · `depth` (−30 / −200 / −1000 / −3000 / −10000) · `whaleEnabled`
- ทาลัสซาเปิด/ปิด (โหวต): `selectGameMode { whale }` → `p.ntWhale` → `lobby.ntWhaleOf` = เสียงข้างมากของคนที่โหวต Nautilus (เสมอ/ไม่มีข้อมูล = เปิด · เล่นอีกรอบไม่มีโหวต = ค่าเดิม) → `match.nautilusWhale` → `state.fodlan.whaleEnabled` · client ปุ่ม `.ocl-ntwhale` ในแผงโหวต
- ผัง `server/fodlan/map7.js` … `map11.js` (20×16 · 7 จุดเกิด · 3 จุดร้าน · ท่าจอดเรือ `DOCK` 6×2 x 7–12 y 0–1 เว้นว่างไว้ให้ขั้น 3) · ชนิดช่อง `fd_nt_*` · จุดฟื้นฟู `healKind` ของชั้น (ฟองอากาศ/ห้องอากาศ/แท่นบูชา)
  - `scripts/gen-board-rules.js` ฝัง `require("./fodlan/mapNN")` (regex `map\d+`) — แก้ผังแล้วรัน `node scripts/gen-board-rules.js`
- โมดูลชั้น `server/fodlan/stage7.js` … `stage11.js` = `makeLayer(n)` (`enter` ว่าง · `publicInfo { layer, depth, whale }`) — ฮุคตามตาราง `server/fodlan/README.md` เติมทีละขั้น · ปลาวาฬ (ขั้น 2) เก็บสถานะทั้งแมตช์ที่ `match.fodlan.whale = { present, … }` → ธง `board.whale`
- **ชั้น 6 ทะเลข้อมูลจินตภาพ (ด่าน 12 · area 51 · 2026-11-19)**: ชั้น 5 อยู่ `Nt.LAYER_TURNS[11] = 3` เทิร์น (`maybeAdvance` ใช้ `turnInArea` แทน `legEnds` แล้วตั้ง `legStart` ใหม่) → `nautilusNext(11) = 12` · ชั้น 12 = `LAST_STAGE` อยู่จนมีผู้ชนะ · `WEATHER_POOLS[12] = []` (ไม่มีอากาศ) ·
  `server/fodlan/map12.js` (+ `RIPPLES` คู่ระลอก) · `ntImaginary.js` (คุณสมบัติจินตภาพ α–ζ สุ่มต้นเทิร์น `st.nt12.attr` → `atkBonus`/`movMod`/`critPct`/`incoming` + fx `nt_attr` · ระลอก `warp` ใน `onUnitEnd`/`onEndTurn` fx `nt_ripple`) · `stage12.js` ·
  ออกซิเจน: `nautilusO2.get/set` คืน null/0 ที่ด่าน 12 · ทาลัสซา (`thalassa.js` `isData`): ไม่ลด `left` · `enterLayer` ฟื้นเลือดเต็ม + `data` · ตาย = `reviveAt` +3 → `revive` · ท่า 4/5 (+ζ) · ดาเมจ +2 (+ζ) · ว่าย 6 · งับ 2 ·
  client: `board/fodlan/imaginary.js` + `stage12.js` · ฉากเปลี่ยน `nautilus/NtDataSurge.jsx` (App.jsx เลือกเมื่อ advance ไป 12 · พรีวิว `?ntdive=advance&from=11&to=12`) · ร่างข้อมูล `thalassaArt.dataSkin` · แผงสภาพอากาศแสดงคุณสมบัติ (`NT_ATTR`) · พรีวิวกระดาน `?hud&game=1&ntarea=51&attr=zeta` · เพลง: ชั้น 5 `nautilus_layer_11` (ปลาวาฬทับ) · ชั้น 6 `nautilus_abyss` วนตลอด
- ภาพทาลัสซาตามมุมกล้อง (2026-11-19): `V.rel` = ทิศว่ายในกรอบกล้อง (`viewAxes`) → `viewFrames` ไล่ภาพ ข้าง/เฉียง/หน้า/หลัง (`whale_back`) — หมุนกล้องแล้วเห็นอีกด้านของปลา
- client: ภาพกระดาน `client/src/board/fodlan/nautilusArt.js` (`makeNautilusStage(cfg)` — ธีมมืดไล่ตามความลึก · สิ่งกีดขวาง/ช่องพิเศษ `fd_nt_*`) + `stage7.js` … `stage11.js` (ค่าสี/ชนิด) · `index.js` MODS 7–11 (`stageOfArea` ถึง area 50)
  - ป้ายด่าน: `fodlan/stages.js` `fodlanStage(7–11)` = ข้อมูลชั้น (`NAUTILUS_LAYERS`) · HUD แสดงความลึก (`journey.depth` ใน `SelfHud`)
  - ฉากเข้า/เปลี่ยนชั้น (ขั้น 1 ยืม): `createFodlanFlight({ geo, ambStage })` ดิ่งลงหมุด Nautilus · ฉากด่าน = `NAUTILUS_SCENE_STAGE` (ด่าน III) · `FodlanCine mark="NAUTILUS"` + ชื่อชั้น · `FodlanTravel` to = 7–11 → เส้นทาง/ฉากยืม (ขั้น 5 แทนด้วยฉากของตัวเอง)
  - เสียง: บรรยากาศ `nt_amb` (`fodlanAudio` คีย์ `nt_…` → `/nautilus/sfx/<ชื่อ>.mp3` · `fodlanStageInfo`) · เพลง `audioPolicy.nautilusMusic`: ชั้น 7–10 ไม่มีเพลง · `board.whale` (และ `whaleEnabled`) = `nautilus_whale` (`/nautilus/bgm.mp3`) · ชั้น 11 = `nautilus_abyss` (`/nautilus/bgm_abyss.mp3`) ตลอดแม้ปลาวาฬโผล่
- สื่อ `client/public/nautilus/` (ไม่อยู่ใน git · `server/mediaDirs.js` มี "nautilus") · เทสต์ [tests/nautilus.test.js](tests/nautilus.test.js)
- **ขั้น 2–3 (server · 2026-11-19): ของกลางทั้งโหมด = `server/fodlan/nautilus.js`** — `server/fodlan.js` เรียก "เพิ่ม" จากฮุคของชั้นผ่าน `ntCall` (เฉพาะ `isNautilus()`): `start` (reset ก่อน placeOnBoard) · `enterStage` · `preRound` (วินาทีของชั้น + ทาลัสซา รวมไม่เกิน 10) · `mapLayer` (ชั้นด่าน → เรือ → ลำตัวปลาวาฬ) · `layerVer` · `keepsTile` · `objects`/`strikeObject` (id `fd:whale:x,y`) · `hudActions`/`charAction` (key `fd:nt:*`) · `onUnitEnd` · `onEndTurn` · `playerInfo` · `vision`/`hides` · `publicInfo.board` (`whale` · `ship` · ช่องเตือนต่อท้าย `warn`) · `emitFx(kind, data)` ให้ไฟล์นอกด่านส่งเหตุการณ์
  - **ทาลัสซา** `server/fodlan/thalassa.js` · สถานะ `match.fodlan.whale` (ค้างข้ามชั้น · `present` = ธงเพลง) · `match.nautilusWhale === false` = `whale = null` ไม่มีอะไรเลย · เลือด 30 + 5 × ผู้เล่นจริง (ไม่นับตัวที่สองระบบคู่/summon)
    - **สกิลโดนปลาวาฬ (2026-11-20)** `server/fodlan/thalassaProxy.js`: ทุกช่องลำตัวมียูนิตเทียม (summon `kind: "ntWhale"` · `summon.whaleProxy` · side `ntwhale` = ศัตรูของทุกคน · เจ้าของสมมติ `thalassa`) → สกิลเล็งตัว/พื้นที่/แนว/ทุกศัตรู + ตีปกติ/ปุ่มโจมตีโดนได้ · `fodlan.incomingDamage` ของตัวแทน → `ntCall("proxyHit")` → `damageWhale(src: "skill")` คืน 0 (คีย์ `รอบ:commandSeq:actor:ผู้ทำ` — คำสั่งเดียวโดนหลายช่องนับช่องแรก · ช่องเดิมซ้ำนับทุกครั้ง) · `sync` ตอน enter/preRound/onUnitEnd/onEndTurn/ตาย (ตำแหน่ง · เลือด = เลือดปลาวาฬ · ล้างสถานะ) · ไม่อยู่ใน `ctx.alive()` ของด่าน · ลำตัว**ไม่เป็น terrain แล้ว** (สกิลแนวเคยหยุดก่อนถึง) ตัวแทนกั้นทางแทน · ตอร์ปิโด/ขับเรือใช้ `bodyNow` · client: ยูนิต `proxy` ไม่วาดหมาก (BoardCanvas) แต่ชี้/กดได้ · รายการปุ่มโจมตีเหลือตัวเดียว · กรอบแดง+เป้าเล็งช่องลำตัว `thalassaArt.drawHitZone`
    - จังหวะ: ต้นเทิร์น 10 โผล่ (ข่มขวัญ 10 วิ) · 11, 12 ยิง+ว่าย+เตือน · 13 ยิงท่าสุดท้ายแล้วจากไป → พัก → 16 · เปลี่ยนชั้นระหว่างโผล่ = ท่าที่เตือนยกเลิก + เบียดคนออก (`enterLayer`)
    - ลำตัว = terrain `fd_nt_whale` (`Board.TERRAIN_INFO` ลงทะเบียนใน `server/board.js`) · `bodyNow(ctx, map)` — ฮุค layer ต้องส่ง map (เรียก `ctx.map()` ในฮุค layer = วนไม่จบ) · `damageWhale(ctx, p, n, { x, y, src })` ใช้ร่วมตีปกติ/ตอร์ปิโด/หัวเจาะ · ตาย = `might` +3 3 เทิร์นให้ผู้ทำ · `stun` (ไฟฉาย: ยกเลิกท่าแรกที่เตือน) · `calm` (ออร์แกน: ยกเลิกทุกท่า + ต้นเทิร์นหน้าไม่ว่าย)
    - เหตุการณ์ `whale_<ท่า>` ใช้ฟิลด์ `move` (ห้ามใช้ `kind` ใน data ของ `ctx.fx` — ทับชื่อเหตุการณ์)
  - **ถังออกซิเจน** `server/fodlan/nautilusO2.js` · `match.fodlan.o2[id]` · เต็ม 10 · จบเทิร์นใช้ `USE[stage]` (7–8: 1 · 9–10: 2 · 11: 3) · 0 = `ctx.damage(p, 1)` เกราะก่อน · จบตาบนจุดฟื้นฟูของชั้น +4 · ไอเทม `o2Tank` +5 (`shop.useInventoryItem`) · ทาลัสซา กลืน −5 / วังน้ำวน −1 · `players[].fodlan = { o2, o2Max }` → HUD `StatRow kind="o2"` ใต้หลอดเลือด
  - **เรือ Nautilus** `server/fodlan/nautilusShip.js` · ที่จอด `DOCK` ของ `mapN.js` · ช่องเรือ = terrain `fd_nt_ship` (`keepsTile`) · ร้าน = `match.shops` kind `"nautilus"` (`building: true · ship: true` · 6×2 · ไม่มีนับถอยหลัง) ตั้งโดย `ensureShop` ตอนเข้าชั้น + `shop.maybeMoveShop` (ไม่ย้าย ไม่ตั้งแผงร้านอื่น) · ของปกติทุกอย่าง + `o2Tank` (`syncStageItems`)
    - ปุ่ม (ยืนติดเรือ · ใช้แทนการตี `ctx.useStrike`): `fd:nt:refill` · `fd:nt:torpedo` (tiles = แนวตรงจากขอบเรือ · คนละลูกต่อชั้น) · ~~`fd:nt:ram`~~ ถอดออก 2026-11-19 · ขับเรือ `fd:nt:drive` (ยืนติดเรือ + ยังเดินได้ → ยืนหอบังคับการ `helmOf` = x+2,y · `ship.drive = { id, stage }` · `driverOf` ล้างเองเมื่อคนขับหลุดจากเรือ) → `fd:nt:sail` (tiles = ช่องหอบังคับการของตำแหน่งเรือใหม่ `sailTargets(ctx, baseMov)` ก้าว 4 ทิศ ลอยข้ามทุกภูมิประเทศ ติดแค่ลำตัวทาลัสซา/ขอบ · ศัตรูในช่องที่กวาดผ่าน 2 หลบได้ · `shoveOff` เบียดคนออก · `lockMove` · ร้าน `shop.x/y` ย้ายตาม · `ship.pos = { stage, x, y }`) / `fd:nt:leave` (ช่องติดเรือ · lockMove) · คนขับใช้ร้าน/ปุ่มเรือได้ (`near` · `shop.nearShopOf` ระยะ 0 เมื่อ `s.ship`) · เปลี่ยนชั้น = เรือกลับท่า · `fd:nt:light` (tiles = ลำแสงกว้าง 4 ทุกทิศ · คูลดาวน์ 2 · ค้างจนเปลี่ยนชั้น · ด่าน 9+ ช่องในลำแสงเข้า `vision` + ไม่ซ่อน) · `fd:nt:organ` (คูลดาวน์ 4) · ยืนติดเรือ = ไม่โดนพุ่งทะลวง/เพลงวาฬ (`shelters`)
    - เหตุการณ์ `nt_refill { id, src, from, to, x, y }` · `nt_o2_loss` · `nt_choke` · `nt_torpedo { by, side, dir {x,y}, from, to, path, hit, n }` · `nt_ram { by, side, dir ±1, dist, tiles, hits, pushed }` · `nt_light { by, side, dir {x,y}, tiles, stunned }` · `nt_organ { by, calm, buffed }` · `nt_shop_open { id, shopId }`
  - เทสต์ [tests/nautilus-whale.test.js](tests/nautilus-whale.test.js) · [tests/nautilus-oxygen-ship.test.js](tests/nautilus-oxygen-ship.test.js)

## 52. รับช่วงการตีปกติ (มินิเกมก่อนตีลง) / ภาพตัวเต็มแทนหมาก (เฟรดดี้ ฟาซแบร์ — `characters/freddy_fazbear.js` · ผู้ใช้สั่ง 2026-11-11)

- **ฮุค `interceptStrike(engine, p, target)`** (`action.strikeTarget` หลังด่านระยะ/มองเห็น ก่อน `attack.boardAttack`) → `{ after }` = ฮุครับช่วงการตีครั้งนี้
  - ฮุคคิวฉากเอง (`engine.skillBeat(sec, fn, { open: true })` — ฉากรอผู้เล่นเลือก · ครบแล้ว `engine.releaseBeat()`) → server เล่น `runSkillFlow` จนจบแล้วเรียก `after()`
  - `after()` คืน `"strike"` = ตีลงต่อด้วยท่อปกติ (`boardAttack` เต็ม) โดย **ข้ามทุกด่านหลบ** (`match.strikeSure = ผู้ตี` → `attack.strikeBody` นับเหมือนแม่นยำ · ไม่ใช้กับตีสวน) · ตัวเลข = วินาทีพักฉาก ATTACKING แล้วจบตา
  - ด่านหลบที่ต้องทอยก่อนฉาก = `engine.skillDodge(p, target, "การโจมตี")` ในฮุค
- **มินิเกมประตู**: state per-viewer `freddyDoor` (`doorView` — ประตูของอีกฝ่ายซ่อนจนผลออก) · socket `freddyDoor { door: left|right }` → `doorAction` (เฉพาะเป้า — ประตูที่เฟรดดี้เข้าสุ่มให้ · เป้าเป็นยูนิตที่ถูกเรียก/หลุดเน็ต = สุ่มให้) · คลิปจัมป์สแกร์ `preAttackClip` คืน `{ key, onlyFor }` = ไม่เล่นบนจอเฟรดดี้ · client `screens/hud/FreddyDoors.jsx` (ภาพห้อง `room.webp` · ช่องประตูทาดำ · ปิด = แผงประตูจากภาพเดิมเลื่อนลง) · dev `?freddy=foe|freddy|watch`
- **ภาพตัวเต็มแทนหมาก**: state ตัวละคร `standee: url` → `client/src/board/freddyFx.js drawStandee` (ใน `drawUnit` ทางเดียวกับร่างรถของออพติมัส — ไม่มีเสา/หกเหลี่ยม · หลอดพลัง/กล่องคลิกตามกรอบภาพ)
- **เพลงตอนเข้าใกล้ (per-viewer)**: state `freddyNear` (`nearView` — ผู้ชมอยู่ห่าง ≤ 3 ช่องตอนกลางวัน) → client `startLoopSfx("freddy_music")` · มินิเกม/คลิป = หยุด
- PVE (สนาม Eos / Moon Cell): ร่างกลางคืนตลอด · พลังโจมตี 6 · คริ 50% · เทสต์ [tests/characters/freddy_fazbear.test.js](tests/characters/freddy_fazbear.test.js)

## 53. ดาเมจเลื่อนลงทีหลัง / ม่านควัน / กับดักที่ทุกคนเห็น / Time Alter ในระบบ Clock Up (เอมิยะ คริซุงุ — `characters/emiya_kiritsugu.js` · GRID_PLAN §7.31)

- **ดาเมจเลื่อนลงทีหลัง (อดีนาลีน)**: ฮุคของเป้า `adjustIncomingDamage` คืน 0 แล้วจด `{ round, n, kind, src }` · ลงใน `onRoundStartTick` ผ่าน `engine.withEffectSource(src, () => engine.dealMixed/dealDirect/dealArmorOnly)` โดยตั้งธง `landing` ให้ฮุคปล่อยผ่าน · ตายเอง `engine.instantDeath` แล้วล้าง `pos`
- **ม่านควัน**: `match.board.smoke = { "x,y": { owner, left } }` → `Ice.overlayOf` วาง special `"smoke"` (`Board.TERRAIN_INFO.smoke.bush` = ซ่อนตัวแบบพุ่ม) · `Ice.hasOverlay` นับด้วย · เปลี่ยนค่าต้อง `iceVer++` · client วาดใน `boardProps.js` (`bakeSpecial`/`animSpecial` case smoke)
- **กับดักที่ทุกคนเห็น**: เก็บที่ตัวเจ้าของ (`p.kiri.mines`) · ทำงานผ่านฮุค broadcast `walkTrap`/`springTrap` (แบบตาข่ายดิเอโก้) · ส่งทุกคนผ่าน `boardPublic` → `state.board.kiritsugu.mines` → BoardCanvas prop `kiri` → `drawKiriGround`
- **Time Alter = ช่วง Clock Up kind `"alter"`**: ตาตัวเอง `engine.clockUp.start` · นอกตา `charAction "kiri:double" | "kiri:square"` → `engine.clockUp.enter` (ปุ่ม 2 ปุ่มใน `ZectHud ClockUpButton`) · สกิลระหว่างช่วงเรียก `engine.clockUp.countHit` + ฮุค `endsTurn` เมื่อครบ · client: `faizTrail "alter"` = เงาค้างสีส้ม (`KIRI_GHOST`) · `.axel-world.alter` = จอโทนส้ม · ไม่มีเส้นความเร็ว FULL FORCE
- เทสต์ `tests/characters/emiya_kiritsugu.test.js`

## 54. ระบบธาตุ + ปฏิกิริยาธาตุ / ระเบิดธาตุ / มุมขวาบนใหม่ (`server/element.js` · GRID_PLAN §8.7 · ผู้ใช้ตัดสิน 2026-11-14)

- **ธาตุ** `fire` 🔥 · `ice` ❄️ · `bolt` ⚡ · `water` 💧 · `wind` 🌪️ · ไม่มี = ปกติ — ผูกกับ **การกระทำ** ไม่ใช่ตัวละคร
- **คราบ** = สถานะ `elFire` / `elIce` / `elBolt` / `elWater` (ทีละ 1 · ค่า `AURA_TURNS` 2 ลดในลูป `endTurn` = ค้างเทิร์นนี้ + เทิร์นถัดไป) · ไม่อยู่ใน `BASIC_DEBUFF_CLEAR` · ลมไม่ติดคราบ
  · ไม่ติด: ตัวเอง/ทีมเดียวกับต้นตอ (`sameTeam`) · `summon.noStatus` · ไม่มีช่อง · ดาเมจที่ถูกฮุคเป้าตัดเหลือ 0 (มิติ/กัน/สะท้อน)
- **ธาตุของการกระทำ** — `match.elemCtx` (`undefined` = ไม่มีใครตั้ง → ฮุค `defaultElement` ของต้นตอ · `null` = ตั้งว่าไม่มีธาตุ):
  - ท่อดาเมจ `dealMixed` / `dealDirect` / `dealArmorOnly` เรียก `Element.afterHit(p)` หลังดาเมจลง (> 0 หลัง `adjustIncomingDamage`)
  - ตีปกติ/ตีสวน: `attack.strikeBody` ครอบด้วยฮุค `attackElement(engine, p, { counter, target })` (ไม่มี → `defaultElement`) · ป้ายปฏิกิริยาขึ้นฝั่งผู้ตี (`Element.takeReaction`)
  - สกิล: `skills.useSkill` ครอบ `applyInstantSkill` ด้วยฮุค `skillElement(engine, p, tier, opts)` · `engine.deferAfterCutscene` / `skillBeat` จดธาตุตอนคิว (`Element.capture`)
  - เจาะจงในโค้ด: `engine.withElement(el, fn)` (ระเบิดน้ำมันดิเอโก้ · พายุสายฟ้าแดงกิลกาเมช · Lightning Sonic · ไม้ถูพื้นไถลชน · ขวดเวท Eos) · ไม่มีดาเมจ = `engine.elementApply(t, el, src)` (ไม้ขีด · Gamma Knife · นกหวีด · ระเบิดธาตุ)
- **ปฏิกิริยา** `Element.react` — ดาเมจของปฏิกิริยา `withElement(null)` (ไม่ต่อลูกโซ่) · ต้นตอเดิม (เพื่อนไม่โดน) · คนรอบวงตายเก็บช่องเอง (เป้าหลัก = ผู้เรียกเก็บ)
  ปะทุ (+3 · รอบ 8 ช่อง 1) · ระเบิด (+2 · รอบ 2 + ผลัก 1 ผ่าน `Ice.pushUnit`) · ระเหย (+3) · กัดเซาะ (+1 · เกราะเป็น 0) · เยือกแข็ง (`frostbite` 2 + `rooted` 1) · นำไฟฟ้า (+2 `dealDirect`)
  · **พัดพา** `windBurst(sources, src)`: ถ่ายภาพคราบ → ผู้รับรอบตัวแต่ละคนรับธาตุทีละอันตาม `ORDER` (🔥→❄️→⚡→💧 · คราบเดิมของผู้รับยังทำปฏิกิริยาได้) → ต้นลมที่ไม่มีอะไรมาถึง = คราบหาย · คราบจากการพัดไม่พัดต่อ
- **ลูกโซ่** (`react(..., chain)`): ปฏิกิริยาที่ไม่มี `ring`/`push` → BFS ศัตรูรอบตัว (`ringOf`) ที่ `auraOf(u) === a` (คราบที่ถูกใช้) → `react(u, a, b, src, { from, step })` · `seen` คนละครั้ง · `withChainBlock(ids, fn)` กันคนที่โดนการกระทำเดียวกันอยู่แล้ว (พัดพา · ระเบิดธาตุ) · เหตุการณ์ `elemReact` มี `chainFrom`/`step` → client เล่นหลัง 420 ms × step + เส้น `elLink` + เสียงทอดนั้น (server เล่นเสียงเฉพาะทอดแรก)
- **น้ำแข็งกัด** `frostbite` — `Element.tickFrost` ต้นเทิร์น (คู่ `tickBurn` ใน `dealRound`) ดาเมจ 1 เกราะก่อน · อยู่ใน `NO_TICK_STATUS` + `BASIC_DEBUFF_CLEAR` · ติดตัว 5 ของ Ice Spike กันแค่น้ำแข็งกัดจาก **แผนที่** (Fodlan IV)
- **พื้นธาตุ** `Element.terrainAura(p)` ที่ `action.endUnitTile` (จบตา): 🔥 ลาวา/พื้นไฟ/กองไฟดิเอโก้ · ❄️ น้ำแข็งลื่น/ธารน้ำแข็ง · 💧 น้ำตื้น/น้ำวน/พื้นเปียก · พื้นมีเจ้าของ = เจ้าของ/ทีมไม่ติด
- **ระเบิดธาตุ** (`elemBomb` · โรงช่างลุงเริง · `SHOP_ELEM_BOMB_PRICE` 5): `useInventoryItem { uid, tile, element }` → `shop.throwElemBomb` — ช่องกลางในระยะ `baseMovOf` · วง `ELEM_BOMB_SIZE` 3×3 · ทอยหลบรายตัว (`skillDodge`) · ไม่มีดาเมจ · ลม = `windBurst(โดนทั้งหมด)` · ใช้แบบไอเทม (`lockMove`)
- **client**: `data/elements.js` (ธาตุ/ตารางปฏิกิริยา/`auraOf`) · `board/elementFx.js` (`u.elem` วงแสง+อนุภาค+ป้ายมุมหมาก · เหตุการณ์ socket `elemAura` / `elemReact` / `elemBomb`) · `board/ReactionPanel.jsx` · ฉากปฏิกิริยา `board/elementReactFx.js` / ระเบิดธาตุ `board/elementBombFx.js` (อิงขนาดช่องจริง · ปฏิกิริยาวง = กรอบ 3×3)
  · เสียง `elem_<ปฏิกิริยา>` / `elem_bomb_<ธาตุ>` สังเคราะห์ `.claude/plans/element-sfx.py` → `client/public/effect_sound/element/` (track ใน git)
- **มุมขวาบนใหม่** (แบบร่าง `.claude/plans/element-ui.html`): `.bs-tools` = กลุ่มกล้อง + กลุ่มข้อมูลกระดาน แถวเดียวกับ `.ocv` (VolumeControl ตั้ง `--ocv-w`) · ทรงโค้ง + โทเคน `--bs-ui-*` สว่าง/มืด (`:root[data-ui="dark"]`) · BoardStage ตั้ง `:root[data-board]` → ปุ่ม `.ocv` โค้งตาม · คิวลำดับเดินเริ่ม 74px
- **ฮุคปฏิกิริยา (broadcast · 2026-11-23 โจชัว รอสฟิลด์)**: `onReactionHit(engine, เป้า, { a, b, key, source })` = หลังดาเมจของปฏิกิริยา ก่อนตัดสินตาย (ปฏิกิริยาทั่วไปเท่านั้น) · `afterReaction(engine, เป้า, { ...ผล, source })` = หลังปฏิกิริยาจบ (รวมลูกโซ่ทีละคน + ปฏิกิริยา special) คราบของเป้าถูกใช้ไปแล้ว → ติดคราบใหม่ได้ด้วย `engine.elementApply`
- เทสต์ `tests/element.test.js`

## 55. พลังงานที่สอง / เดินต่อหลังใช้สกิล-ไอเทม / พื้นที่สี่เหลี่ยมรอบตัว (คุซาคาเบะ ชินระ — `characters/kusakabe_shinra.js` · GRID_PLAN §7.32)

- **เดินต่อหลังใช้สกิล/ไอเทม**: `action.lockMove(p, kind)` ถามฮุค `keepsWalking(engine, p, kind)` → true = ไม่ล็อก แต่ `rebaseMove` (เดินต่อจากช่องที่ยืนด้วยระยะที่เหลือ · ย้อนการเดินก่อนหน้าไม่ได้) · `kind` = `"shop"` ตอนเปิดร้าน/ซื้อ (`shop.viewShop`/ซื้อ) · ไม่ระบุ = สกิล/ไอเทม · กดสกิลที่เปิดบัฟนี้เองใช้ `keepsMove` + `engine.rebaseMove` ใน `applyInstantSkill`
- **พื้นที่ `aoe` + `square: true`** = กรอบสี่เหลี่ยมรอบตัว (นับทแยง · รัศมี 1 = 8 ช่อง) — `Board.aoeTiles(map, x, y, r, size, square)` (client `boardRules` สร้างจาก `scripts/gen-board-rules.js`) · ป้าย "รอบตัว 3×3"
- **ปุ่มตัวเลือกจ่ายด้วยพลังงานที่สอง**: `choices[].ember` = ไอคอน 🔥N บนการ์ด (`SkillChoices.jsx`) · `Game.jsx choiceOk` เช็ค `me.shinra.ember` · server จ่ายเองใน `applyInstantSkill` + `skillFree` (ไม่คิดภาษี) · `canUseSkill` เช็คพลังงานพอ
- **ลาทัม**: ตัวเลือกต่อไอเทม (`item` + key `latom:<uid>`) · คลิปทุกครั้ง → `deferAfterCutscene` พุ่ง (`setDash style "shinraLatom"` — BoardStage ยืนชาร์จ `SHINRA_T.latomCharge` แล้วเลื่อนทีละ `latomStep`) → `skillBeat` ลงดาเมจ · เพดาน PVP ผ่านฮุค `damageCap` (ธงระหว่างลงดาเมจ) · ปฏิกิริยา = `Element.takeReaction()` หลัง `skillStrike`
- **มอดไหม้จากภายใน**: `damageBonus` เฉพาะ `engine.inStrike()` (skillStrike ก็เรียก computeAttackBase — ต้องกัน) · ลบลุกไหม้ใน `onStrikeLanded` · เอฟเฟกต์/เสียงตรงจังหวะปะทะผ่าน `engine.boardFxAtHit` → `hitFx.current.shinraFx`
- client: `board/shinraFx.js` (ท่าตี `shinraKick`/`shinraKickBlaze` · socket `shinraFx` · ออร่า `shinraHero`/`shinraBlaze` · รอยเท้า `shinraPrints` จาก BoardStage ตอนเดิน) · `screens/hud/ShinraHud.jsx` แถบเปลวเพลง · เพลง `shinra_inferno` (skillMusic) · เสียง `effect_sound/shinra/`

## 57. พื้นที่กรวย / สกิลไม่ใช้แต้มที่ราคาเป็นดาเมจเข้าตัวเอง / เยียวยาคูณ (มิโดริยะ อิซึคุ — `characters/midoriya_izuku.js` · GRID_PLAN §7.33)

- **พื้นที่กรวย**: `area { kind: "line", cone: true, len: N }` → `Board.lineTiles(map, x, y, dir, len, width, size, arc, cone)` = แถว i (1..len จากช่องติดตัว) กว้าง 2i−1 (+ ขนาดตัว − 1) กลางตรงแนวตัว · `width` ไม่ใช้ · client เลือกทิศเหมือน line (ป้าย "กรวย N") · `action.resolveArea`/`areaTiles` ส่ง cone ให้แล้ว
- **ดาเมจเข้าตัวเอง (ราคาของท่า)**: ลดเกราะก่อนด้วย `engine.loseArmor`/`loseHp` ตรงๆ ภายใต้ `withEffectSource(null)` (ไม่ผ่านด่านหลบ/ลด/สะท้อนของ `dealMixed`) แล้วเช็คตายเอง
- **เยียวยาคูณ**: ฮุค `mendMult(p)` → ตัวคูณการฟื้นของ "เยียวยา" บนตัวเอง (`engine.mendMultOf` · `_universal_status.tickMend`) · ลบสกิลติดตัว = คืน 1
- **ติดคราบธาตุที่สองตามหลังการโจมตี**: หลังดาเมจลง (ไม่หลบ) เรียก `Element.apply(t, "bolt", p)` — ตีปกติใน `onStrikeLanded` · สกิลหลัง `skillStrike`
- client: `board/midoriyaFx.js` (ท่าตี `midoriyaPunch`/`midoriyaPunchCowl` · socket `midoriyaFx` smash/smashHit/recoil/cowl · ออร่า `midoriyaCowl`) · หน้าทดสอบ `?board=1&midoriya=1` (`MidoriyaFxDev.jsx`)

## 56. โหมด Road Trip: PVE ไม่มีจุดจบ / ช่วงเดินทางเรียลไทม์ไม่มีเทิร์น / สู้บนถนน-บนรถตู้ / จุดพักเดินอิสระ (`server/roadtrip/` · GRID_PLAN §8.8 · สัญญากลาง `.claude/plans/roadtrip-contract.md`)
- ตัวตน: `match.world = match.gameMode = "roadtrip"` · ความยาก `match.rtDiff` (`easy|normal|hard` โหวตพร้อมโหมด `selectGameMode { world: "roadtrip", diff }` · เสมอ = ปกติ · `lobby.rtDiffOf`) · 1–6 คน ทีม A (`teamModeActive`) · เล่นอีกรอบ = ความยากเดิม · ไม่มีหุ่นยืนเฉย/การเดินทาง 7 ภูมิภาค/ภาษีกลางคืน
- สถานะทั้งหมด `match.roadtrip` (สร้างใหม่ทุกแมตช์ — อัปเกรดรีเซ็ต) · ส่ง client ที่ `state.roadtrip` (`RT.publicInfo` — สัญญา §4 + `now` (นาฬิกา server) `van.prices` `van.nitroOn` `fork.options[].km` (ระยะถึงจุดหมาย — วิ่งจริงเมื่อเลือก) `event.title/icon/result` `combat.warn` `stop.acts[id] { cd (มิลลิวินาทีที่เหลือ), kind }` `stop.dog` `best` · fx `garage {pid}` เมื่อเดินติด/กดอู่ · ผู้เล่น `players[].rtDiff` (จุดโหวตความยาก) · กระดาน `state.board.rtRegion` / `rtNight` · วิทยุ `yt.queue` ≤ 20 ไอดี)
- **ช่วง** `rt.phase`: `intro → drive ⇄ fork / event / stop → combat → over` · ช่วงเดินทาง gameState `"ROADTRIP"` · ตัวจับเวลา: ช่วงละ `timers.startPhaseTimer` (ทางแยก 15 · เหตุการณ์ 20 (+ผล 3) · ปั๊ม 150 · โมเต็ล 60 · ทุกคนโหวต/พร้อมครบ = จบก่อน · หลุด = ไม่ต้องรอ) · ช่วงขับใช้ `setInterval` 250 ms ของ `drive.js` (unref · หยุดเองเมื่อออกจาก drive/จบเกม/กลับห้องรอ — `RT.stopAll`)
- **กฎผู้ใช้ 2026-11-14 — เวลาระบบต่อสู้หยุดนอกการต่อสู้**: ไม่มี dealRound/endTurn ระหว่างทาง (`draw.dealRound` ด่าน `RT.blocksDeal()`) → สถานะ/คูลดาวน์/บัฟ/ยูนิตที่ถูกเรียก/ฮุคต้นเทิร์น-จบเทิร์น/DoT ค้างไว้ `match.roundNumber` ไม่ขยับ · เข้าสู้ครั้งหน้านับต่อ · กลางวัน/กลางคืนของเกมเดิม (`dayNight.isNightRound`) = `rt.night` (สลับทุก 40 กม.)
- **กฎผู้ใช้ 2026-11-14 — ช่วงเดินทางใช้สกิลไม่ได้**: `socket.js combatOnly(...)` ห่อ useSkill · attack · charAction · blowWhistle · dioDuel · freddyDoor · clockMash · qteKey (`RT.blocksCombatCmd()`) · ร้าน (ซื้อนอกตาเดินที่จุดพัก — `RT.freeShop`) + ไอเทม (`rt:use`: ขนนก/ปลา/ยาเกราะ/ยาล้างสถานะ) ยังได้
- **การต่อสู้** (`fight.js`): `ambush`/`elite`/`boss` บนกระดาน `RT_ROAD` (รถตู้ = สิ่งกีดขวาง `rt_van`) · `onvan` บน `RT_ONVAN` (ช่อง `van` ยืนได้ · ถนนเลื่อนต้นเทิร์นตั้งแต่เทิร์น 2 · ร่วงขอบ: มอนหาย / ผู้เล่น −2 กลับท้ายรถ · ช่องคนขับว่างตอนจบเทิร์น = รถ −2 · รอดครบ `rounds` = ชนะ · ประตูท้าย `rt:rear` (ตาตัวเอง) = ยืนแถวท้ายตีไกล +1 ผ่าน `action.rangeOf → RT.rangeMod`) · เริ่ม: ฉากเตือน `CUTSCENE` 2.5 วิ → `dealRound` ตามปกติ · ต้นเทิร์น `RT.preRound` (ก่อน Colony/Moon/Fodlan): ถนนเลื่อน → กันชน → มอนเดิน/ตี → หมาลูกทีม → ป้อมปืน → fx `mobTurn`
  - ตัดสิน `endTurn.gameOver → RT.outcome()` (ก่อนทุกกติกา): รถพัง/ผู้เล่นล้มหมด = จบเกม (`rt.summary` + กระดานผู้นำ `data/roadtrip-best.json` · env `ECHO_RT_FILE` · เทสต์ = หน่วยความจำ) · มอนหมด/รอดครบ = **ชนะ → `RT.cancelCombatFlow()` ตัดทุกลำดับที่ค้าง** (ตัวจับเวลาเฟส · คิวคัตซีน · `endTurnHold` · QTE · หยุดเวลา · Clock Up · ดวลของดิโอ · ประตูเฟรดดี้ · ลำดับเดิน) + fx `{ k: "combatEnd" }` ให้ client หยุดเสียง/วีดีโอ/เอฟเฟกต์ท่าไม้ตาย → เหรียญทุกคน → ขับต่อ · `match.forcedWinnerId` (ยูกิ) ไม่มีผลในโหมดนี้
- **มอน** (`mobs.js`): ยูนิตที่ถูกเรียกฝ่าย `"rtmob"` (`summon.onDeath → RT.onMobDeath` เหรียญให้คนฆ่า — ยูนิตที่ถูกเรียก/หมาฆ่า = เจ้าของได้) · 11 ชนิด + บอส 3 (`ROSTER` · เสือเขี้ยวดาบ `saberclaw`) · สู้บนรถตู้ = เฉพาะตัวที่ไล่รถทัน (`CHASERS` — กฎผู้ใช้) · บอสหมุนตามหลัก 50 กม. `devilTruck` แม็กซ์ เวอร์สแตปเพน (ฟาดรถ F1 swing · ขี่พุ่งชน ram · โยนรถ throw → ซากรถ `summon.rtWreck` ตีพังได้ อยู่ 2 เทิร์น) → `darkKnight` อัศวินเงามรณะ (charge/slash) → `jormungand` จอร์มุนกันด์ (lunge/tide + เชื่องช้า) · ท่าใหญ่เตือนช่อง 1 เทิร์น (`combat.warn { by, move, tiles, at }`) หลบได้ทุกท่า · fx `bossMove { boss, move, from, to, tiles }` · `state.roadtrip.combat.boss` = ชนิดบอส (เพลง `/roadtrip/music/boss_<type>.mp3`) · ภาพ/ท่ารถ F1 ฝั่ง client `board/roadtrip/mobArt.js` · สเกล ฐาน × (1 + grow × floor(กม./10)) × (1 + 0.25 × รอบ) · การตีของมอนผ่าน `attack.skillDodge` (หลบได้ทุกครั้ง) + `combat.dealMixed` · บอสเตือนแนวพุ่ง (`rt.combat.warn`) 1 เทิร์นก่อนพุ่ง
- **จุดพัก** (`stop.js`): `placeOnBoard(RT_GAS[สุ่ม] | RT_MOTEL)` · `rt:walk` = `Board.reachable` ไม่จำกัดก้าว ผ่านเพื่อนได้ หยุดซ้อนไม่ได้ · `rt:act` = props ที่มี `spot` (server เดินไปให้) · ร้านเดียวต่อจุดพัก = ตัวอาคาร (ผู้ใช้สั่ง 2026-11-14 — ไม่มีแผงร้านแยก · `shopSpots` ว่าง): ปั๊ม = มินิมาร์ท `rtmart` (prop `mart` · ขายรวมทุกแคตตาล็อก + ขนนก `rtRevive` ง่าย 6/ปกติ 10/ยากสุ่มหายาก + ปลาย่าง `rtFish`) · โมเต็ล = สำนักงาน `rtoffice` (ของน้อยกว่า) · ร้านกินช่องทั้งอาคาร ยืนติดอาคารตรงไหนก็ซื้อได้ · `publicShops` `building: true` · `rt:act` อาคาร / `viewShop` = fx `{ k: "shop", pid, shopId }` · `state.roadtrip.stop.shopId` · ราคา × ความยาก · อู่ `rt:upg` (ยืนใกล้อู่ · คนกดจ่าย) · ซ่อมรถ = กิจกรรมอู่ · ฟื้น: ปั๊ม 50% / โมเต็ลเต็ม + ซ่อมรถครึ่ง · ง่าย = ฟื้นอัตโนมัติ 50% หลังชนะทุกครั้ง
- ช่องกระเป๋า: อัปเกรดที่เก็บของ `shop.bagSlotsOf` +0..+3 (ไม่เกิน 8 · ฮุค `bagSlots` ของตัวละครมาก่อน)
- dev env: `ECHO_DEV_RT_PHASE` (`drive|fork|event|stop|motel|camp|ambush|onvan|boss|elite|over`) · `ECHO_DEV_RT_KM` · `ECHO_DEV_RT_DIFF` · launch `server-roadtrip*` (พอร์ต 3051) · เทสต์ `tests/roadtrip.test.js`
- **AI มอน (2026-11-14)**: ผู้เล่นเป็นเป้าหลัก — ล่าคนใกล้สุดตามทางเดินจริง (`approach` BFS อ้อมรถ/สิ่งกีดขวาง) เดินเต็มระยะแล้วตีในตาเดียวกัน · มีคนติดตัว = ตีเลย ไม่เดินหนี · `summon.role` `hunter` / `saboteur` (~1 ใน 4 ไปทุบรถ — แก๊งมอเตอร์ไซค์/ซอมบี้รถบรรทุก/อีกาก่อน) · ไปหาผู้เล่นไม่ได้ = ทุบรถ · fx `mobTurn.seq` เรียงตามจริง: `mobMove {id, path:[[x,y]]}` · `mobHit {id, target|"van", dmg, dodged, crit, reason, kill}` · `mobCounter` · `bossWarn` · `bossMove`
- **สู้บนรถตู้ให้ตัวประชิดได้สู้** (บัฟ 2026-11-14 "แทบสู้กลับไม่ได้"): มอนตัวล่ากระโดดขึ้นรถ (ติดข้างรถแต่ยังตีใครไม่ถึง = กระโดดเข้าช่องว่างในรถ 1 ช่อง `Mobs.boardVan`) · หน้าต่าง `windowTiles` ตีปกติของตัวประชิดถึง 3 · สกิล/ตัวไกล ≥ 2 · `rt:swerve {side}` (คนขับ · คูลดาวน์ 1 · 2 + ขั้นกันชน + มึน 1 เทิร์น) · `rt:turret {x,y}` (ไม่ต้องอัปเกรด · 2 + ขั้น · ระยะ 5 · ช่องซันรูฟ `hatchTile`/หลังคา · ครั้งเดียวต่อตา) · `rt:roof` ขึ้นหลังคา (ทีละคน · ระยะ +2 · แตะได้แค่ตัวบิน/บอส · ร่วง 15% ตอนถนนกระตุก/ปาดรถ) · รอดครบ 3 + กม./100 (≤ 5) · ประตูท้ายมีปุ่มทุกแบบการต่อสู้ (ยืนแถวหลังรถ) · state `actions[pid]`, `combat.roofId`, `combat.swerveReady`, `van.turretReady`
- **บอส 3 ระยะ** (`combat.bossPhase` 1 → 2 ที่ ≤ 50% → 3 คลั่ง ≤ 20% ATK +1 เดิน +1): แม็กซ์ พิทสต็อป (fx `pitstop {crew, time, heal}`) · DRS (`drs`) · ล็อกล้อ (`spinout`) · แชมป์โลก (`donut` + `champagne`) · วิทยุ (`radio {text}`) · อัศวิน เงา 2 ตัว (`shadowClones`) + คลื่นดาบเงา/หนามเงา · จอร์มุนกันด์ ถนนน้ำแข็ง (`freezeRoad` — Ice.layIce 3 เทิร์น) + ฟาดหาง/คลื่นยักษ์/คุกน้ำแข็ง · ทุกท่าเตือนก่อน 1 เทิร์นและหลบได้
- **กิจกรรมกับเพื่อนในรถตอนขับ** (`server/roadtrip/vanfun.js` · client `roadtrip/VanFun.jsx` · ผู้ใช้สั่ง 2026-11-14 "เล่นกับเพื่อนจริงๆ ไม่ใช่กดแล้วจบ"): คำสั่งเดียว `rt:fun { a }` (`RT_COMMANDS.fun` 12/วิ) · สถานะ `rt.fun` → `state.roadtrip.fun` · ค่าทั้งหมดอยู่ในตาราง `FUN` ไฟล์เดียว · ใช้ได้เฉพาะ intro/drive/fork/event · `setPhase` ไป stop/combat/over = `onPhase → cancelAll` (คืนเงินกองเต๋า · ปิดเตา/กล่องเครื่องมือ) · ไม่ใช่ drive = กล่องข้างทางหาย · `toDrive → onDrive` = ช่วงขับใหม่ (โควตาดนตรี/ปิ้งย่าง) · คนตายทำอะไรไม่ได้ · คนขับทำได้แค่ขับ (เข้าเลนกล่องที่ปักหมุด) · ยังไม่ถึงของ = server เดินไปให้ (`goThen` ใช้คิว `rt.vanPend` เดียวกับของในรถ) · ตัวจับเวลาของตัวเอง 200 ms (ทำงานเฉพาะตอนมีกิจกรรม · เทสต์เรียก `tick(now)` ตรง)
  - วงเต๋า (โต๊ะ 10,5): `dice {ante 1|2|3}` / `diceJoin` (ห่างโต๊ะ ≤ 2 · ≤ 6 คน) → 8 วิ ทอย 2 ลูกทุกคน แต้มสูงสุดกินกอง (เสมอแบ่ง เศษให้คนเข้าก่อน) · คนเดียว = เจ้ามือ (ชนะได้คืน 2 เท่า · เสมอคืน) · เงินจาก `p.gold` (จ่ายคืนผ่าน `shop.addGold` — ชนเพดานเงิน = ส่วนเกินหาย) · 3D: ลูกเต๋าบนโต๊ะหมุนตาม `vanProps.table`
  - วงดนตรี (กีตาร์ 7,5): `jam` เริ่ม (นับ 3 วิ เพลง 20 วิ 100 BPM · โน้ต 3 เลนสุ่มจากเมล็ด `chartOf(seed)`) · `jamJoin` ทุกคนในรถ (ปิดรับ 3 วิสุดท้าย) · `jamHit {i, off}` — client วัดห่างจังหวะเอง (เป๊ะ ≤ 60 ms = 1 · ดี ≤ 150 ms = 0.6) server ตรวจช่วงเวลาจริง ±1–1.5 วิ + กดโน้ตละครั้ง · คะแนนทีม = ความแม่นเฉลี่ย × (1 + 0.2 × คนที่เพิ่ม) → ≥ 0.35 หลบ 15% 1 เทิร์น · ≥ 0.6 + พลังโจมตี +1 1 เทิร์น · ≥ 0.9 หลบ 20% + พลังโจมตี +1 2 เทิร์น (ชื่อ "ฮึกเหิม" · `rt.buffs.team` → `fight.applyBuffs` ตอนเริ่มสู้) · ช่วงขับละ 1 เพลง · วิทยุเบาลงระหว่างเพลง (`radio.setDuck`) · เสียงวงสังเคราะห์ Web Audio (ไม่มีไฟล์ใหม่ · เงียบตอนคลิปวีดีโอ)
  - ปิ้งย่าง (เตา 10,4 ดาดฟ้า): `grill` (คนย่าง) / `grillJoin` (ขึ้นดาดฟ้า ≤ 6 คน) / `grillFlip` (F — ด้าน 1 สุก 5 วิ ด้าน 2 สุก 4 วิ · ช่วงพอดี 60–85% ของเวลา · กลางช่วง ±5% = +1 ที่ · กดก่อน 60% = −1 ที่ · เลย 100% = ไหม้ ไม่ได้อะไร) → ที่ = จำนวนคน + โบนัส (≤ 8) อยู่ 45 วิ · `grillTake` คนละ 1 ที่ = เลือด +2 (เต็มแล้ว = เกราะ +1) · ช่วงขับละ 2 ครั้ง
  - ผู้ส่องทาง (กล้องส่องทางไกล 12,4 ดาดฟ้า — เดิมเป็นของในเครื่อง): `spot` ส่อง/เลิก (เดินออกจากกล้อง = เลิกเอง) · ช่วง drive ทุก 14–22 วิ (ครั้งแรก 4 วิ) กล่อง `rt.fun.loot { id, lane, at (ล่วงหน้า 9 วิ), kind coin|item (25%), marked }` ≤ 2 กล่อง · `mark {id}` ปักหมุด · `publicInfo(viewerId)` กรองต่อผู้ดู: ผู้ส่องเห็นทุกกล่อง · คนอื่นเห็นแค่หมุดเลน (`hidden: true`) หรือกล่องที่ใกล้ ≤ 2.5 วิ · ถึงรถแล้วรถอยู่เลนเดียวกัน = ทุกคน +2 เหรียญ (`giveGoldAll` · กล่องไอเทม = ไอเทม 1 ชิ้นให้คนปักหมุด + ทุกคน +1) · client: กล้อง `spot` (FOV แคบ + หน้ากากกล้องส่องทางไกล) · ลำแสงหมุดเลน/กล่องใน `road3d.js` (จอง 3 ช่อง ไม่สร้างใหม่ต่อเฟรม)
  - ตู้เย็น (8,6): `drink` ของร่วม 3 ขวด (เริ่มเกม + เติมเต็มทุกปั๊ม `restock`) = ล้างสถานะที่ล้างได้ 1 อย่าง หรือ เลือด +1 · เต็มแล้ว = ไม่เสียขวด · กล่องเครื่องมือ (9,6): `repair` ยืนค้าง (กดซ้ำ = เลิก · เดินออก = เลิก) 5 วิ×คน = รถ +1 (สองคน 2.5 วิ) แล้วพัก 20 วิ/คน · รถเต็ม = ซ่อมไม่ได้
  - UI (`VanFun.jsx`): แถบไอคอนขวากลาง 6 ปุ่ม (ไม่แสดงให้คนขับ) + คลิกของในรถ 3D เดียวกัน (`FUN_PROPS`) · แผงกลางล่างเหนือ HUD · แถบกล่องข้างทางบนกลาง (ลูกศรเลน + วินาที · R ปักหมุด) · ป้ายลอยผลจาก fx `fun { f }` · คำอธิบายอยู่ในกล่องชี้ (`rtTip`) เท่านั้น · fx มี `sfx` = คีย์ใน `sfxManifest.js` เดิม

### 56.1 กล่องรถจริง · จุดพักไม่จำกัดเวลา · แคมป์ · วัตถุดิบ/ทำอาหาร (ผู้ใช้สั่ง 2026-11-14 · GRID_PLAN §8.8)
- **กล่องรถ** (`stash.js near`): ช่วงขับ = `rt.vanPos[id]` ห่างช่อง `vanProps.stash` (RT_ONVAN 7,6 ชั้นในรถ) ≤ 1 · จุดพัก = ตัวที่สั่งติดกรอบ `vanBlock` (ระยะ 1) · ระบบคู่ส่ง `unitId` · ของในรถ `stash` (PROP_KIND `tap`) → server เดินไปแล้ว fx `vanProp {prop: "stash", id}` → client (`RoadDrive`) เปิด `StashPanel` (เดินออกห่าง = ปิด) · จุดพัก `rt:act {id: "van"}` = `stop.toVan` เดินไปติดรถ + fx `stash {pid}` → Game.jsx เปิดกระเป๋า (แผงกล่องขึ้นเมื่อ `rtAtVan`) · วัตถุดิบเติมกองเดิมในกล่อง (`food.mergeInto`) ใส่ไม่หมด = ไม่ใส่
- **จุดพักไม่จำกัดเวลา** (`stop.js`): `setPhase("stop", 0)` (env `ECHO_DEV_RT_STOP_SECS` ยังตั้งเวลาได้) · `checkReady` = ทุกคน `awake()` ที่มีชีวิตกดพร้อม (ล้มหมด = นับคนที่ต่ออยู่) · `presenceChanged → stop.presence()`: ไม่เหลือใครต่ออยู่ = `timers.startPhaseTimer(CAMP.afkSecs 300, leave)` · กลับมา = ยกเลิก
- **แคมป์** (`camp.js` · area 76 `RT_CAMP` · `stop.enter("camp")`): โหวต `rt.campVote {by, endsAt, votes}` (`rt:camp {a: "start"|"vote", yes}`) · `blockOf(rt)` = `phase|busy|cd|boss` · ผ่าน = `yes × 2 > จำนวนคนมีชีวิต+ต่ออยู่` → `rt.lastCampKm = km` · `setPhase` ออกจาก drive = `camp.onPhase` ยกเลิก · สถานะในแคมป์ `rt.stop.camp {cooking, slept, fixed, act, done, feast, vendor}` → `state.roadtrip.stop.camp` · ปุ่ม/โหวต `state.roadtrip.camp {block, kmLeft, vote}` · แคมป์ส่ง `night: true` เสมอ · ตัวจับเวลาเดียว `camp.schedule/tick(now)` (โหวตหมดเวลา · อาหารสุก · วงกิจกรรมปิด) · `stop.leave → camp.onLeave` เสิร์ฟอาหารค้าง
- กิจกรรม (ผู้ใช้สั่ง 2026-11-15 — แต่ละจุดเปิดแผงของตัวเอง): `rt:act` จุด → `stop.js CAMP_SPOTS` fx `camp { pid, spot }` (cook/logs/mallow/scope/chop/repair · ทะเลสาบ = fish หรือเข้าคิว canoe) → client `CampPanel.jsx` (ทำอาหารอย่างเดียว) / `CampSpot.jsx` (แผงเล็ก + มินิเกม `CampGames.jsx`) · คำสั่ง `rt:camp { a }`: cook/stir · night {key: story/sing/canoe} + play {key, pick|score} (กลุ่ม `c.acts[key]` join → play · ที่เดียวกันทีละวง) · mallow/stars/fish/chop/repair {score|pick} · ความใกล้ `camp.nearPlace(rt, p, kind)` (≤ fireReach · ทะเลสาบ = ติดน้ำ) · เปลญวน/หมาแคมป์ = `doAct` · ไฟกองใหญ่ `c.fire` → `onLeave → fireBuffs` · ตลาดนัด `stop.js CAMP_SHOPS` (rtsnack/rtcart/rtsupply — ร้านคืออาคาร)
- **วัตถุดิบ/อาหาร** (`food.js` ตารางเดียว): `ING` 6 ชนิด (`ing*` · it.qty ซ้อน `STACK` 5 — `addTo` / `mergeInto` / `takeFrom` / `countIn`) · ร้าน `rtfood` (prop `grocer` ในปั๊มทุกแบบ · `GROCER_STOCK`) — `shop.openShopAt(..., {rtFood: true})` แทนรายการด้วยวัตถุดิบ · `syncStageItems` ข้ามร้าน `rtFood` · `buyShopItem` กระเป๋าเต็มแต่ `stackRoom` = ซื้อได้ · `grantInventoryItem` วัตถุดิบ/อาหารผ่าน `addTo` · `RECIPES` 8 เมนู (`dish*`) `eff {heal, armor, cleanse, van, team, buff}` · กิน = `rt:use` ทุกช่วงนอกการต่อสู้ (`stop.useItem → food.eat`) · ใกล้กองไฟในแคมป์ = `camp.onEat` (FEAST ≥ 2 คน)
- ผัง: `maps.js validate` บังคับร้าน/แผง (`SHOP_KINDS`) ≥ 2×2 · กระดาน Road Trip ไม่วาดวงจุดเกิด (boardDraw) · ภาพรถตู้ที่แคมป์เปิดประตูท้าย (`def.vanOpen`)
- client: `CampVote.jsx` (ปุ่มแคมป์มุมซ้ายบนจอขับ + แผงโหวต) · `CampPanel.jsx` · `CampSpot.jsx` · `StashPanel.jsx` ใช้คลาสกระเป๋า (bag-*) เป็นแผงคู่ข้างกระเป๋า (BagScreen `side`) · `StopBar` ไม่มีวงเวลา · `data/shop.js` `RT_RECIPES` / ไอคอนวัตถุดิบ+อาหาร · `props.js` วาด grocer/foodcart/campfire/tent/log/camptable/jack · van3d หีบไม้ `stash` (PROP_TILE [6, 1]) · dev `ECHO_DEV_RT_PHASE=camp` · เทสต์ `tests/roadtrip-camp.test.js`

## 58. บอส Master: ธาตุพิษ/แสง/มืด + ปฏิกิริยาค้างพื้นที่ / ประเภทตัวละคร / ยูนิต AI ต่อท้ายลำดับ / ลงผลต้นเทิร์นหลังลูป (`characters/master.js` · `server/unitAi.js` · GRID_PLAN §7.34)
- **ธาตุใหม่** `poison` ☠️ / `light` ✨ / `dark` 🌑 (คราบ `elPoison` / `elLight` / `elDark`) ใน `server/element.js` · คู่ที่ไม่มีในตาราง = คราบใหม่แทนที่ (ไม่เกิดปฏิกิริยา) · ลม + พิษ = กระจายพิษ · ลม + แสง/มืด = ไม่มีอะไร (พัดพาเดิมใช้กับ 4 ธาตุ `CLASSIC`)
  · ปฏิกิริยา `special` (`reactSpecial`): หมอกพิษ (พื้นที่ค้าง `match.elemFields` kind fog) · กระตุ้น (ดีบัฟ `stirred` — ดาเมจต่อเทิร์นทุกแบบ ×2) · กระจายพิษ · หลุมดำ (fields kind hole: ต้นเทิร์นดูด + ดาเมจ แล้วระเบิด) · แสงจ้า (ตาบอด + `noPassive`) · หลุมดำ/แสงจ้า กันปฏิกิริยาเดิมซ้ำ 5 เทิร์น (`t.reactLock`)
  · พื้นที่ค้างลงผลที่ `Element.tickFields()` ใน `dealRound` หลังลูปผู้เล่น · `placeOnBoard` ล้าง · state `board.elemFields` → client `masterFx.js drawElemFields`
  · ดาเมจของปฏิกิริยาครอบด้วย `withReaction(a, b)` (`match.reactEls`) — ให้ตัวคูณประเภทรู้ว่าเป็นปฏิกิริยาธาตุอะไร
- **ประเภทตัวละคร** `Element.typeOf(p)` (ฮุค `unitType(p)` · ยูนิต `summon.utype`): Zombie / Holy / Metal · ตัวคูณดาเมจตามธาตุ/ปฏิกิริยาใน `combat.adjustIncomingDamage` → `Element.typeAdjust` (ปัดขึ้น · ปฏิกิริยา = ธาตุที่โดนก่อนก่อน · ลุกไหม้ติก `p._dotKind = "burn"`) · กันสถานะ `Element.typeBlocks` (combat.applyDebuff + applyPoison)
- **เชื่องช้า Lv**: `statusAmt.slow` = ระยะเดินที่หัก (`Ice.slowAmt` · ปกติ 1)
- **ยูนิต AI** (`server/unitAi.js`): ยูนิตที่ถูกเรียกที่มี `summon.ai` — `beginOrder` ต่อท้ายลำดับเดิน (`UnitAi.order`) · `nextActor` เรียก `UnitAi.start` · เล็งศัตรูใกล้สุดเสมอ · ระยะ = `rangeOf` + ฮุค `strikeAllows` ของ characterId ยูนิต (`master_summon` — CHAR_HOOKS แบบไม่อยู่ใน MODULES) · `setAiDelay(0)` ในเทสต์
  · ยูนิตที่ถูกเรียกตายได้ช้า: `combat.instantDeath` ถามฮุค `deathless` ของ characterId ยูนิตก่อน `Summon.onDeath` (Undead ฟื้นครั้งเดียว)
- **ฮุคใหม่**: broadcast `onRoundDealt(engine)` (ต้นเทิร์นหลังลูปผู้เล่น ก่อนช่วงจั่ว — ผลที่ลงกับคนอื่น) · `noCards(p)` (dealHand ไม่แจกไพ่ ล็อกทันที) · `orderLast(p)` (turnOrderOf ท้ายสุดหลังคนไพ่แตก) · `blocksHealFrom(engine, p, ผู้ฮีล)` (combat.healHp) · `masterState` → state `players[].master` (ภาพตัวเต็ม/เฟส)
- **พื้นที่ `line` + `fan`** (`Board.lineTiles` พารามิเตอร์ที่ 10): แนวกว้างเท่าตัวยาว len + แฉกเฉียงจากมุมหน้าตัวแฉกละ fan (`fan: 0` = แนวกว้างเท่าตัวอย่างเดียว) · client ป้าย "คลื่น 3 ทิศ" / "ทิศทาง N"
- หมวดความยาก `boss`: `view.takenUniqueChars` + socket join — มีตัว boss แล้ว ตัว boss อื่นเลือกไม่ได้
- client: `masterFx.js` (ตัวเต็มขยับ/ออร่า/ท่า `masterPose` · เหตุการณ์ socket `masterFx` → `useCharSocketFx` จอสั่น + ซูมกระแทก (`canvas.animate` transform) · ท่าตีปกติ `MASTER_MS`) · หน้าทดสอบ `?board=1&master=1` (`window.__masterFx(kind)` · `__mfxAt` ค้างเฟรม · `__mfxFoot` กรอบช่องที่ยืน)

## 59. โซ่ Soul Chain — สองคนแยกจากทุกคน / แต้มกองกลาง / สายจูงจากผลของคนอื่น / ป้ายสกิลเคลื่อนที่ (`server/soulChain.js` · แม็กน่า สวิง `characters/magna.js` · GRID_PLAN §7.35)
- **สถานะ**: `p.soulChain = { with, by, at }` ติดทั้งสองฝ่าย · `Chain.partnerOf(p)` (ต้องชี้กันทั้งสองทาง) · `link(owner, target, stamp)` / `unlink(p)` / `unlinkOf(ownerId)` · เริ่มแมตช์ล้างใน `combat.resetCombat` (`resetPlayer`)
- **แยกจากคนอื่น** `Chain.apart(a, b)` (คนใดคนหนึ่งติดโซ่กับคนอื่น) + `Chain.blocks(target)` (ต้นตอ effectSource อยู่คนละฝั่งโซ่): `action.canStrike` · `targetOk` · `resolveArea` (กรองผลลัพธ์ทุกชนิด) · `laneVictims` · `combat.adjustIncomingDamage` / `applyDebuff` / `applyBuff` / `healHp` · `_universal_status.resistActive` (จุดร่วมของดีบัฟ/ลุกไหม้/เลือดไหล/พิษ) · client `BoardStage chainOk` (ใน `tauntOk`) อ่าน `players[].soulChain`
- **แต้มกองกลาง**: `skillPoints` ของทั้งคู่เป็น accessor ชี้ `{ v }` เดียวกัน (เพดาน 8) — โค้ดเดิมที่ `p.skillPoints -= n` ใช้ได้เลย · ระบบคู่ (เคท & เอมิลิโกะ) ติดกองที่เจ้าของ (`holderOf`) เพราะตัวคู่อ่านแต้มเจ้าของผ่าน accessor ของ `server/duo.js` · ถูกย้อน (หยุดเวลา) แล้ว accessor หาย = `ensurePool` ต่อใหม่ตอน `partnerOf`
- **สายจูง**: `action.leashOf` ถาม `Chain.leashOf` ก่อนฮุค `walkLeash` · ถูกผลัก `Ice.pushUnit` หยุดที่ขอบโซ่ (`clampPush` — ไม่นับชน)
- **ลดความเสียหายใส่กัน** `Chain.floorDamage(p, n0, n1)` ท้าย `adjustIncomingDamage`: ฮิตแรกของการโจมตี (คีย์ `match.cmdSeq`) ไม่ต่ำกว่า 1 · ส่วนที่ลดไม่ได้ไปลดฮิตถัดไปของการโจมตีเดียวกัน
- **ป้ายสกิลเคลื่อนที่** (ย้ายตัวเองบนกระดาน — พุ่ง/วาร์ป/สลับที่/เข้าชั้นมิติ): ตาราง `MOVES[characterId][tier](p, opts)` + `ACTIONS[characterId]` (ปุ่ม HUD) ใน `server/soulChain.js` · ตรวจที่ `skills.useSkill` (หลัง `canUseSkill`) · socket `charAction` · `Ride.canAsk` · view ล็อกปุ่ม/ตัวเลือก (`chainLocks`) — **ตัวละครใหม่ที่มีท่าย้ายตัวเองต้องเพิ่มที่นี่**
- **ไอเทมช่วงจั่ว** (ยาเปลี่ยนสีการ์ด/ยาโชคลาภ/กรรไกรตัดไพ่) ใช้ไม่ได้: `shop.useDrawItem` → `Chain.itemBlocked`
- แม็กน่า: ติดโซ่ = ปุ่มสามช่องเปลี่ยน (`skillPub`/`skillArea`/`skillCost` · `flash: true`) · Finisher แบบ 1 ผ่านฮุค `blocksAttack` (กันทั้งก้อน) + คิวคลิปด้วย `engine.wantFlow()` · แบบ 2 ผ่าน `onActorReady` + `pausePlayingForCutscene` · OverHeat นับผ่านฮุค broadcast `onDamageDealt` แยกการโจมตีด้วย `cmdSeq`


## 60. ควบคุมร่าง / โหมดที่เป็นตัวละครอีกตัว / ระเบิดรอบจุดลง (`server/possess.js` · ดิเอโก้ อสูรกายดึกดำบรรพ์ `characters/diego_dino.js` · GRID_PLAN §7.36)
- **ควบคุมร่าง** `Possess.mark(t, by, round)` → `match.possess[t.id] = { by, round }` · ถึงตาของ t ในเทิร์น round:
  `Duo.controlledId(by)` = t (แผงตัวเรา/ปุ่ม/เดิน/ตีของผู้คุมเป็นของ t — ท่อเดียวกับระบบคู่) · `Duo.controlledId(t.id)` = id ปลอม `possessed:<id>` (เจ้าของสั่งอะไรไม่ได้) ·
  `combat.sameTeam` อ่าน `Possess.sideOf` (t เป็นฝ่ายผู้คุม) · `shop.useInventoryItem/useDrawItem/buyShopItem` ปฏิเสธ (`Possess.blocksItems`) ·
  หมดผล: ฮุคของผู้ใช้ท่าเรียก `Possess.clear` ใน `afterActorEnd` · `Possess.sweep()` ตอนจบเทิร์น (ตาถูกข้าม) · state `players[].possessedBy`
- **ใช้ไอเทมไม่ได้ตามร่าง**: ฮุค `noItems(p)` → true (ร่างไดโนเสาร์) — `shop.itemsBlocked`
- **โหมดในหน้าเลือกตัวที่เป็นตัวละครอีกตัว**: `modes: [{ key, name, char: "<id>" }]` → join สลับ characterId · ตัวนั้นตั้ง `modeOf: "<id การ์ด>"` = ไม่ขึ้นการ์ดแยก (publicRoster `hidden`) แต่ยังอยู่ในสมุดไดอารี่ของ Echo · แผงหน้าเลือกตัวใช้ชื่อการ์ด + ภาพ/สกิลของตัวนั้น
- **ปุ่ม tile list + พรีวิวระเบิด**: `area { kind: "tile", place: "list", tiles, blast: N }` → ชี้ช่อง = ไฮไลต์ข้าวหลามตัดรัศมี N รอบช่องนั้น (BoardStage)
- **สองร่างชุดสกิลแยกขาดในตัวเดียว** (ไม่ใช่ choices): `skillPub` ส่งเฉพาะ name/img/desc (view ทับ skillPub หลัง skillArea — ห้ามส่ง area/cost) · `skillArea` / `skillCost` ตามร่าง · หมากภาพเต็มตัวตามร่าง `dinoState.standee` (ขี่ม้า = หกเหลี่ยม)

## 61. คลิปพื้นใสซ้อนบนกระดาน / เสียตาเดินเมื่อโดนตีก่อน / ท่าพุ่งที่เป็นการโจมตีปกติ (ฟ็อกซี่ `characters/foxy.js` · GRID_PLAN §7.37)

- **คลิปพื้นใส**: `_transforms.js` ใส่ `clear: true` + ไฟล์ `.webm` VP9 alpha (ffmpeg `chromakey` → `-c:v libvpx-vp9 -pix_fmt yuva420p`) → `cutscene.queueCutscene` ส่ง `clear` → `GameScenes.jsx Cutscene` วาดวีดีโอบนพื้นใส ไม่มีพื้นดำ/poster/แฟลช/ขอบมืด และไม่พักวาดกระดาน (`holdBoard`) — จอคอมเท่านั้น (คัตซีนลอยทับกระดาน)
- **เสียตาเดินเมื่อโดนตีก่อน**: ฮุค broadcast `onDamageDealt` จดเลขเทิร์น เมื่อศัตรูทำดาเมจระหว่างตาเดินของฝ่ายศัตรู และเป้ายังไม่ได้เดิน (`engine.hasActed`) → ฮุค `skipsTurn` ข้ามตาเดินตอนถึงคิว
- **ท่าพุ่งที่เป็นการโจมตีปกติ**: สกิล `line` + `ownsAreaHit` (เรียก `hitArea` เองเฉพาะช่องที่ผ่าน) + `endsTurn` · ทอยหลบก่อนแอนิเมชัน (`skillDodge`) แล้วโดน = `skillStrike(…, { sure: true })` หลังคลิป (`queueCutscene` + `deferAfterCutscene` ใน `skillBeat`) · ลงทะเบียน `MOVES` ใน `server/soulChain.js`
- **เลือกคลิปตีปกติตามผลที่เพิ่งเกิด**: `preAttackClip` ถูกเรียกหลังคิดผลตีแล้ว (`onStrikeLanded` เกิดก่อน) — ผลที่เปลี่ยนสถานะตัวเอง (ใช้สมองหมด) ต้องจดธงไว้ให้ `preAttackClip` อ่าน
- ทดสอบคลิปจากท่อตีปกติ: `attack.js` เรียก `cutscene.queueCutscene` ตรง (ไม่ผ่าน `engine.queueCutscene`) — ดักที่ฮุค `preAttackClip` แทน
## 62. บันทึกเหตุการณ์ / ศาล / แทรกตาแบบมีตัวเลือก / ตายแน่นอนทะลุจุติ (นารุโฮโดะ ริวอิจิ — `characters/naruhodo_ryuichi.js` · `server/court.js` · `server/courtLines.js` · GRID_PLAN §7.38 · สัญญา `.claude/plans/naruhodo-contract.md`)

- **บันทึกเหตุการณ์** (`match.courtLog` · ทำงานเฉพาะแมตช์ที่มีนารุโฮโดะ รวม Echo สวม): `Court.noteAct(u, kind, skill, targetIds)` เรียกจาก `skills.runSkill` (หลังลงผล · ก่อน `applyEffect`) · `action.strikeTarget` (ตีปกติใส่คน) · `whistle.blow` · เดินไกล ≥ 3 ช่อง = ฮุค broadcast `afterActorEnd` → `noteMove`
  · ทุกเหตุการณ์จด `seenBy` = ผู้เล่นที่ห่าง ≤ 4 (นารุโฮโดะ ≤ 6 — `RULES.naruSight` 2026-11-21) + มองเห็น (`Visibility.hiddenFrom`) ตอนนั้น · นารุโฮโดะฝ่ายตรงข้ามที่เห็น = หลักฐาน (`p.naruhodo.evidence` ≤ 5) · ไม่มีใครเห็น = ข้อแก้ตัว `p.courtAlibi` +1 (≤ 3)
  · ยูนิตอัญเชิญที่มีเจ้าของ = นับเป็นเจ้าของ · มอน/บอส = ตัวมันเอง (ไม่มีข้อแก้ตัว) · ไอคอนหลักฐาน `characters/_court_evidence.js` (สำเนาเดียวกับ client `court/evidenceData.js` — เทสต์คุม)
- **ศาล** (`match.court` · `engine.court.start(lawyer, t)`): ทั้งคดีคือ **จังหวะแบบเปิดต่อกัน** (`engine.skillBeat(วิ, fn, { open: true })` ภายใน `cutscene.runSkillFlow` — เฟส ATTACKING · ตาเดินถูกพัก) · ขั้นที่รอผู้เล่นจบก่อนเวลาด้วย `engine.releaseBeat()` · ไม่มีจังหวะต่อ = คดีจบ → กลับตาเดินของทนายด้วยเวลาที่เหลือ
  · ทุกจังหวะผ่าน `guarded()` — ทนายตาย/หลุด/หาย หรือจำเลยหาย = ยุติไม่มีผล · error = ปิดคดี (ไม่ค้าง)
  · state ต่อผู้ชม `Court.view(viewerId, controlId)` (ข้อแก้ตัวจริง/คำให้การที่เลือกได้ = ฝั่งจำเลย · หลักฐาน = ฝั่งทนาย · สิ่งที่เห็น = เจ้าตัว) · เพลง `court.music` → ฮุค `skillMusic` คืน `naru_bgm_<ชื่อ>`
  · ตัวเลข (ผู้ใช้ 2026-11-20): ความน่าเชื่อถือฝ่ายละ 6 · สูงสุด 4 ยก · ยกละ 4 ประโยค ปลอม 2 จริง 2 พอดี (`statementsOf` / `minLiesOf` — กองมีไม่พอ ปรับตามที่มี) · กอง ≤ 10 (โกหก ≤ 5 · จริง ≥ 2 เมื่อมี) · ยกสุดท้ายผู้พิพากษาประกาศ (`testJudgeFinal`)
  · คำให้การ = 8 รูปแบบ (ปฏิเสธท่า/เป้า · ท่านี้โดนแค่คนเดียว · ใส่คนนี้มีท่าเดียว · เทิร์นว่าง · ไม่ได้ขยับ · เป้าคนแรก · อีกฝ่ายเริ่มก่อน) หักล้างที่เรื่องไม่สนเทิร์น ยกเว้นรูปแบบเทิร์น · โกหกได้เฉพาะเรื่องที่ฝั่งทนายถือหลักฐาน (`poolInfo.contest`) · ยื่นไม่ขัด = `whyNot` เหตุผล 1 บรรทัด · เดิม: 7 รูปแบบ (ปฏิเสธท่า/เป้า/เทิร์นว่าง/ไม่ได้ขยับ/ยอมรับการกระทำ/เป้าคนแรก/อีกฝ่ายเริ่มก่อน) ทุกรูปแบบมีทั้งจริงและโกหก ถ้อยคำกองเดียวกัน · `contradicts` ตามรูปแบบ (ป้ายผิดจับได้เฉพาะหลักฐานที่ตรงช่องที่อ้าง) · `statement.pos` = ข้อความยอมรับ (กดดันที่จริง = สารภาพ)
  · บทพูดทั้งหมด = กองหลายแบบใน `server/courtLines.js` (`pick(key, ctx)` เติมชื่อ/ท่า/เป้า/เทิร์นจริง) · ประโยคคำให้การสร้างจากบันทึกจริงของจำเลย (`statementPool`)
- **คำโกหกลับ (ผู้ใช้เลือกข้อ ก 2026-11-20)**: `statementPool` สร้างคำโกหกที่ฝั่งทนายหักล้างไม่ได้ (`blind`) · กองมีได้ `RULES.blindPool` 2 · คำให้การใส่ได้ `RULES.maxBlind` 1 (`usableLies` นับใน `minLiesOf`/`statementsOf`) · ทนายสวนด้วยคำใบ้กดดัน/ผู้ช่วย lend/พยาน witnessL · สมดุลรอบนี้: `pinSpends` (แปะ 📍 = ใช้ทันที) · `alibiBurn` 3 · `bonusAlibi` 0 · `idlePenalty` 1 (ทั้งยกไม่ยื่นทั้งที่มีหลักฐาน) — จำลอง: มือใหม่ vs มือใหม่ ≈ 57% · ทนายอ่านขาด vs จำเลยเก่ง ≈ 58% · เก่ง vs เก่ง ≈ 48% · เสมอ ≤ 19%
- **คำตัดสิน**: มีความผิด = จำเลยทุกตัวของฝ่าย (ระบบคู่ = ทั้งคู่) ตายแน่นอน + ทนายฟื้นพลังชีวิตเท่าความน่าเชื่อถือที่เหลือ (`healHp` ปกติ · `verdict.lawyerHeal`) · ไม่มีความผิด = ทนาย −7 (ลดเกราะก่อน · ไม่มีต้นตอ — ผู้ใช้ 2026-11-20 เดิม −5 ← −3) + สตั้น 2 + ตานั้นล็อก · `verdict.lawyerDmg/lawyerStun` ส่งให้ client
- **สมดุล (ผู้ใช้ 2026-11-20 "ให้แฟร์" · จำลองด้วย `scripts/court-sim.js` 5000 คดี/คู่)**: ยื่นถูก = จำเลย −2 ทุกชนิด (พยานทะลุ 📍 −2 · ใบเสร็จฟื้นทนาย +1 · รอยเท้าเปิด 📍) · ยื่นผิด/ยื่นใส่เรื่องจริง = ทนาย −1 · ชนข้อแก้ตัว = เผาหลักฐาน + ทนาย −2 · ยื่นได้ยกละ 2 ครั้ง (`presentLeft`) · กดดันยกละ 1: เจอ 📍 = เห็นข้อแก้ตัว (ไม่แตก — `pressReveals`) · ไม่มี 📍 = ผู้พิพากษาบอก "เรื่อง" ของประโยค (`subjectOf` — เหมือนกันทั้งจริง/โกหก) · ข้อยอมรับที่จริง = สารภาพ −1 · จำเลยได้ข้อแก้ตัวโบนัส 2 ต่อคดี (`c.bonusAlibi` ใช้ก่อน ไม่ติดตัวหลังคดี) · เสมอ = ไม่มีผล · จำเลยระบบคู่ขึ้นศาลด้วยกัน `court.defendantUnits`
- **ตายแน่นอนทะลุจุติ**: `combat.instantDeath(p, "final")` = แบบ `absolute` + ข้ามจุติ (คำตัดสินมีความผิด — ผู้ใช้ 2026-11-20) · ผู้สังหาร = `effectSourceId`
- **แทรกตาแบบมีตัวเลือก** (รอเดี๋ยว!!!): `TimeStop.interrupt(id, "holdIt", เวลาที่เหลือ)` → ฮุค `onExtraTurn` ตั้ง `action.holdIt` (= `action.canAct` false ทุกคำสั่ง) + `movLeft 2` + ฉาก 1.5 วิ แล้วฮุค `clockSeconds` คืน 15 วิ · socket `holdItAct` เดินด้วย `action.moveTo` (ปลด `holdIt` ชั่วคราว) / เก็บหลักฐาน / คัดค้าน → `pausePlayingForCutscene(null, { endTurn: true })` จบตาแทรก → `resumeFrom` กลับตาเดิม
  · ผลคัดค้าน: `resume.action.noSkill` + `noStrike` (ใหม่: `match.action.noSkill` = `skills.runSkill` ไม่รับ) + ป้าย `statuses.naruhodoObjected` 1
- **เห็นทะลุเฉพาะคน**: `visibility.hiddenFromOne` → `Court.scoutSees(viewer, target)` (สืบสวน — ล่องหน/พุ่ม/ม่าน · ชั้นมิติยังบัง)
- **รอบเพื่อนเล่นทดสอบ (2026-11-21)**: สกิลพื้นฐานใหม่ **แลกข้อมูล** (ฟรี · คูลดาวน์ 2 · ต้องมีหลักฐาน · ทิ้ง 1 ชิ้นแลก แต้ม +2 / พลังชีวิต +1 / รอเดี๋ยว!!! −1 · ปุ่มหลายตัวเลือก `skillPub().choices` key `"<evId>|<sp|hp|hold>"` · กินโควตา + ล็อกการเดิน · ใช้ระหว่างคดี/ตาแทรกไม่ได้) · สืบสวนใช้ภาพ skill2 · ท่าไม้ตาย 4 แต้ม คูลดาวน์ 2 หลังคดี
  · คำตัดสิน: มีความผิด = จำเลย −9 ลดเกราะก่อน (ไม่ใช่ตายทันทีแล้ว · ต้นตอ = ทนาย · จุติ/ฟื้นทำงานตามปกติ) + ทนายฟื้นเท่าความน่าเชื่อถือที่เหลือ · ไม่มีความผิด = ทนาย −5 + สตั้น 1
  · ศาล 3 ยก · เวลา ให้การ 75 / ซักค้าน 120 / คัดค้าน 8 / เลือกฝ่าย 15 วิ · รอเดี๋ยว!!! 25 วิ · สวนด้วยข้อแก้ตัว 8 วิ
  · ประชาชนเลือกฝ่ายตอนเปิดศาล (ขั้น `sides` · socket `courtSide` · เปลี่ยนได้ 1 ครั้ง) · เชียร์/โห่/ปาได้ระหว่างซักค้าน (คนละครั้งต่อยก · ต่อฝ่ายต่อยก: เชียร์ได้ผล +1 ครั้งเดียว · โห่+ปาใช้ช่องเดียวกัน −1 ครั้งเดียว · โห่/ปาดันต่ำกว่า 3 ไม่ได้ (`galleryFloor` — เฉพาะประชาชน · ผู้พิพากษาพูด `galleryFloorJudge`) · เปลี่ยนฝ่าย = สละรางวัล · ฉากขึ้นต้นจังหวะถัดไป `galleryPrelude`) · พยาน witnessL/witnessD ระหว่างซักค้าน (เข้าคิวแบบ lend) · ขั้น `gallery` หลังจบยกถูกเอาออก · รางวัลให้คนฝ่ายชนะที่มีส่วนร่วม
  · หลักฐานจากตำรวจ 2 ชิ้นตอนเปิดศาล (`policeEvidence` — เหตุการณ์ที่ฝั่งทนายไม่เห็นก่อน) · ขอให้ศาลเรียกพยาน ยกละครั้ง (`courtAct { type: "summon", idx }` — หลักฐานเรื่องเดียวกับประโยค · ไม่มีบันทึก = ผู้พิพากษาบอกว่าไม่มี) · แฟ้มระหว่างคดีถือได้ 7 · ข้อแก้ตัวโบนัส 2 · ชน 📍 −2
  · จำลอง (`scripts/court-sim.js` — มีตำรวจ/เรียกพยานแล้ว): มือใหม่ vs มือใหม่ ≈ 41% · เก่ง vs เก่ง ≈ 51% · อ่านขาด vs จำเลยเก่ง ≈ 69% · เสมอ ≤ 17%

## 63. พักดาเมจรอ QTE ของผู้โจมตี / สวนกลับแทนเพื่อน / กดรัวซ้อนบนคลิป (อาร์มสตรอง `characters/armstrong.js` · GRID_PLAN §7.39)

- **พักดาเมจทั้งการกระทำ**: ฮุคของเป้า `adjustIncomingDamage` คืน 0 แล้วจดก้อนตามช่องทาง (`mixed`/`direct`/`armor`) ต่อ `engine.cmdSeq` + ผู้ลงมือ · ลงทีหลังด้วย `engine.withEffectSource(ผู้ลงมือ, deal*)` ใต้ธง `landing` (ฮุคปล่อยผ่าน) — ด่านก่อนฮุคเป้า (บล็อก/สะท้อน) ถูกถามซ้ำได้ ด่านหลังฮุค (ประเภท/ออร่า/เพดาน) คิดครั้งเดียวตอนลง
- **ลำดับฉากหลังการกระทำของคนอื่น**: `engine.deferAfterCutscene(settle)` + `engine.wantFlow()` ครั้งเดียวต่อเรื่อง (ต้นแบบ Finisher ของแม็กน่า) · `settle` รอ `match.skillBeats` ของผู้โจมตีให้หมดก่อน (ต่อท้ายตัวเองด้วย `skillBeat(0.05)`) แล้วทำทีละเรื่อง → คลิป → หน้าต่าง → คลิปผล
- **"ทะลุเกราะ" จริงไหม**: นับ `onDamageTaken` เทียบ `onArmorLost` ระหว่างลง (ฟื้นพลังชีวิตจากเกราะเสียทำให้เทียบ hp ก่อน/หลังไม่ได้)
- **กันการโจมตีใส่คนอื่นแล้วสวน**: ฮุค broadcast `shieldsFrom` ถูกเรียกหลายครั้งต่อการโจมตี (ฉากตี + ท่อดาเมจ) → จด `{ seq: cmdSeq, by, ally }` ให้กันต่อทั้งก้อนแต่ยิงครั้งเดียว
- **กดรัวซ้อนบนคลิป**: state ระดับบน `armQte` (`qteView` — `left` ms ที่เหลือ ไม่ส่งนาฬิกา server) · socket `armMash` (`combatOnly` · 40 ครั้ง/วิ · รับ id ผู้เล่นหรือยูนิตที่คุม) · client `ArmstrongMash.jsx` z 160 เหนือคัตซีน (150) · Space ตรวจ `e.code` (คีย์บอร์ดไทย) + คลิก · เวลาตัดสินที่ server (`until`) · คลิปช่วงกดใช้ `noIntro`
- ผู้โจมตีที่เป็นยูนิต (`p.summon` — มอน/บอส/ร่างแยก) = ไม่พัก ไม่มีกดรัว · หยุดเวลา/Clock Up = ไม่พัก · Road Trip จบกลางคัน = `cancelFlow(p)` ใน `RT.cancelCombatFlow`

## 64. สกิลกดรัวในตาเดียว / หน้าต่างเวลาคอมโบ / จบตาตามผล (เวอจิล `characters/vergil.js` · GRID_PLAN §7.40)

- กดได้ไม่จำกัด = `skipsTurnQuota` + `ignoresTurnQuota` · แต้มคืนเมื่อโดน (`engine.addSkill(p, 1, "vergil")`)
- หน้าต่างเวลา: `setInterval` ระดับโมดูล (ไม่เก็บใน `p` — สำเนาสถานะ/ย้อนเวลาไม่พัง) นับเฉพาะตอน `gameState === "ACTION"` และเป็นตาตัวเอง → หมด = `engine.finishActor()` · ส่ง `left`/`max` (ms) ให้ client นับเอง
- จบตาตามผลที่เพิ่งลง: ฮุคใหม่ `endsTurnAfter` (server/skills.js) — `endsTurn` ถามก่อนหักแต้ม จึงรู้ผลทอยไม่ได้
- เพดานดาเมจต่อเป้าต่อเทิร์น: ตั้ง `capNow` ชั่วคราวระหว่าง `skillStrike` แล้วคืนผ่านฮุค `damageCap`
- ฉากบนกระดาน: socket `vergilFx` + `engine.skillBeat` พักสั้นๆ ต่อการฟัน (ระหว่างพักหน้าต่างเวลาหยุด) · เสียงเล่นที่ client ตามจังหวะปะทะ (`out.sfx`)
- ยกหมากค้าง: state `players[].vgAir` → BoardStage `vg.air` → BoardCanvas `hz += VG_AIR_Z`

## 65. ฮุคปฏิกิริยาธาตุ / ร่างที่ติดคราบต่อหลังปฏิกิริยา / ลูปเสียงพื้นหลังระหว่างร่าง (โจชัว รอสฟิลด์ `characters/joshua_rosfield.js` · GRID_PLAN §7.41)
- ฮุค broadcast `onReactionHit` / `afterReaction` ใน `server/element.js` (ดู §54) — ร่างนกเพลิงติดคราบไฟต่อ · ลูกชายคนเล็กฟื้น 2 จากปฏิกิริยาไฟบนตัวเอง
- ลุกไหม้ฟื้นแทนเสียหาย = ฮุคเดิม `hburnHeals` (`_universal_status.tickBurn`)
- ร่างเก็บเป็นสถานะ `joshuaPhoenix` (ลดที่ endTurn · ป้าย `statusData.js`) · ถูกโจมตี = ผู้โจมตีลุกไหม้ (`onAttacked` + คีย์ต่อการโจมตีแบบเฟิร์น)
- ฉากตีปกติฟันไขว้ทอง `attackHitFx` → `"saberGold"` (`mythSlashFx` tone `gold`)
- ลูปเสียงพื้นหลังระหว่างร่าง: `Game.jsx` เช็ค `players[].joshua.phoenix` → `startLoopSfx("joshua_fire_loop")` · คลิปเล่น = พัก · ลูปอินุอิ/คริซุงุมาก่อน · เพลงเฟรดดี้หลีก
- ออร่าหาง `units[].aura "joshuaPhoenix"` → `joshuaAuraBack/Front` (ริบบิ้นวาดทึบ source-over ให้เห็นบนพื้นสว่าง)
- **ร่างนกฟีนิกซ์ (2026-11-23)**: ฮุคใหม่ `strikeCone(p)` → ความยาว = ตีปกติเป็นกรวยทางทิศของเป้า (`Board.coneToward` · `action.strikeCone` · client `players[].strikeCone`) · `groundImmune(p)` = ไม่โดนผลพื้นตอนจบตา (`action.endUnitTile`) · ตัวบิน 3×3 ใช้ `flies` + `boardSize` ตรงๆ (ซ้อนช่องได้ ไม่ผลักใคร) · client `units[].jbird` → `joshuaFx.drawPhoenixBird` (mesh warp กระพือปีก · depth +1e6 = วาดทับของบนกระดาน)
- ฮุค `orderFirst(p)` → true = เดินลำดับแรกเสมอในเทิร์นนั้น (`action.turnOrderOf` — มาก่อน `orderLast`) · โจชัว นกฟีนิกซ์: เทิร์นที่ฟื้นจากกันตาย

## 66. ตัวเลือกที่เป็นความลับของเจ้าตัว / เด็คการ์ดเฉพาะตัว (ยูกิ มุโต้ `characters/yugi_muto.js` · GRID_PLAN §7.42)
- ฮุค `privateChoices(p)` → true = `view.buildStateFor` ลบ `choices` ของทุกช่องสกิลออกจาก state ที่ส่งให้คนอื่น (เจ้าตัว/ตัวคู่ยังได้ — `mine`)
- ข้อมูลเฉพาะตัวที่ต้องซ่อนรายคน: `yugiState(engine, p, mine)` → เจ้าตัว `{ hand, deck, max, guard }` · คนอื่น `{ count }` → `players[].yugi` → `YugiHand` (HUD จอคอม)
- เด็ค/มือเก็บที่ `p.yugi` (สร้างใหม่ใน `resetCombat` — Echo สวมร่างได้เด็คใหม่) · ตัวเลือก `form` = `draw` / `drop:<i>` / `play:<i>` (i = ตำแหน่งบนมือ)
- ชนะทันทีกลางตาเดินแบบมีคลิป: `engine.queueCutscene(p, key)` + `engine.deferAfterCutscene(() => engine.declareWinner(p))` ใน `applyInstantSkill` → `useSkill` พักเล่นคลิป → ผลหลังคลิป → `pausePlayingForCutscene.resume` เรียก `gameOver()` ตัดจบ · ป้าย/เสียงสกิลต้องเงียบ (`silentFlash` + `skillSound` null)
- หลบแน่นอนจากผลของตัวเอง: ฮุคเดิม `grantedDodge` / `dodgeSure` (§41)
- อนิเมชันมือการ์ดฝั่ง client: server ใส่ `fx = { seq, kind: draw|drop|play, i, card, drew }` ทุกครั้งที่มือเปลี่ยน → `YugiHand` เทียบ seq แล้วสร้างการ์ดบิน/ผี (ไม่ตรงกับมือจริง = จัดใหม่เงียบๆ) · หน้าทดสอบ `?hud=1&game=1&yugi=1&scn=my` (จำลองเด็คในเครื่อง)
- เสียงต่อการกระทำ: `applyInstantSkill` จด `p.yugi.sound` → ฮุค `skillSound` คืนแล้วล้าง · ชนะ = `engine.skillFlash({ …, sound })` ของตัวเอง + `silentFlash` กันป้ายซ้อน

## 67. ยิงขวดยา / กระเป๋าวิเศษ / แปลงร่างไก่-นก / ภูมิต่ำ-สูง / ล่องหนสถานะ / ไม่รับผลต่อเทิร์น (Ophy `characters/ophy.js` · GRID_PLAN §7.43)
- **ไก่ / นก** `server/morph.js` (สถานะ `chicken` ดีบัฟ · `bird`): ใครก็ติดได้ · จุดเช็ค `action.baseMovOf` (3 / 6) · `baseRangeOf` (ไก่ `[1,1]` · นก `[1,0]`) · `action.flies` (นก) ·
  `skills.useSkill` (ไม่มีสกิล) · `passiveSeal.sealed` (ไม่มีสกิลติดตัว) · `attack.strike` + `estimateAttackOn` (ไก่ตี 1 ตายตัว) · `view.displayImg` + `players[].morph` (BoardStage = ภาพตัวเต็ม) · `stageNoSkill`
- **สถานะ Universal ใหม่**: `immLow` ภูมิต่ำ (ดีบัฟ) · `immHigh` ภูมิสูง · `invis` ล่องหน (บัฟ) — คราบธาตุ `Element.auraTurnsFor` (+2 / −1) · ดาเมจปฏิกิริยาใน `typeAdjust` (`reactShift` ±1 เมื่อ `match.reactEls`) ·
  สถานะจากปฏิกิริยา (น้ำแข็งกัด/ตรึง/กระตุ้น/ตาบอด) ±เทิร์นผ่าน `rTurns` · ฮุคตัวละคร `reactionShift(p)` → ส่วนต่างเพิ่ม (Ophy −1)
- **ล่องหนสถานะ** `statuses.invis` → `visibility.stealthed` นับด้วย · ศัตรูที่ห่างไม่เกิน 2 ช่อง (จากช่องที่มอง `eyeOf`) เห็น · ล่องหนของตัวละคร (ฮุค `stealthed`) ยังใช้ `seenBy` เหมือนเดิม
- **`Element.apply(t, el, src, { force: true })`** = ติดคราบได้แม้ t เป็นต้นตอเอง (ยาที่ยิง/ดื่มโดนตัวเอง) · **`Element.withRing(r, fn)`** = ขยายวงรอบตัวของปฏิกิริยาชั่วคราว (5×5 → r 2 · `elemReact.wide`)
- **ไม่รับผลสถานะต่อเทิร์น**: ฮุค `dotShrug(engine, p, kind)` → true (kind `burn`/`frost`/`poison`/`shock`) ใน `phases/draw.js` · เวลาสถานะยังเดิน (ลุกไหม้/น้ำแข็งกัดลด 1 เหมือนทำงาน)
- **ปุ่มโจมตีเป็นปุ่มอื่น**: ฮุค `hudActions` คืน `{ key: "ophy:throw", tiles, square: 3, img, cost }` → Game.jsx เอาไปแทนปุ่มโจมตี (`AttackButton potion`) แทนปุ่มพิเศษ ·
  `pickReq.kind === "action"` ส่ง `square` ให้ BoardStage แสดงกรอบ n×n ตามเมาส์ในโหมดเลือกช่องแบบรายการ
- **ยิงในตาเดิน** = `engine.skillBeat(0.85, land)` + `pausePlayingForCutscene()` (ขวดลอยถึงก่อนผลลง) · **สวนกลับ** (Lock in) จดใน `onAttacked` แล้วลงผลใน `setImmediate` หลังการกระทำนั้นจบ (`flushCounters` — เทสต์เรียกตรง)
- **กระเป๋า/ไอเทมให้เพื่อน**: `shop.tradeMate` (export) · ไอเทม `ophyPotion { potion }` ใช้จากกระเป๋าทั่วไป → `ophy.drinkItem` (วาร์ป = `opts.tile`) · BagScreen `onOphyWarp` → pickReq `ophyWarp`
- **โซ่ Soul Chain**: `ACTIONS` รับฟังก์ชัน `(p, key)` แล้ว (Ophy: ดื่มน้ำยาวาร์ป `ophy.drinkMoves`)
- **เดิน/ของบนพื้น**: วัตถุดิบที่ตก + ช่องพลังงานเก็บที่ `p.ophy.drops/nodes` (ทุกคนเห็น — `useCharLayers` → `ophyGround` → `ophyGroundItems`) · เก็บใน `afterWalk` คืนบันทึก `{ undo }` (ย้อนเดิน = ของกลับ/พลังงานคืน)
- **เครื่องมือ dev**: `ECHO_DEV_OPHY=1` = เริ่มพร้อมวัตถุดิบทุกชนิด 9 + ยาครบทุกขวด · launch `server-ophy` / `client-ophy` · หน้าทดสอบ `?board=1&ophy=1` (`OphyFxDev.jsx` · `window.__ophyFx(kind)`)
- ระบบการ์ดใหม่ (2026-12-03 · GRID_PLAN §7.43): ยิงยาทิ้งการ์ด 1 ใบทุกครั้ง (calculated เฉพาะนัดแรก · `throwState().card`) · Lock in สวนได้ 2 ครั้ง/เทิร์น · วัตถุดิบจากการ์ดผ่าน `onCardReceived`
- **ฮุคกลางใหม่ (ปรับสมดุลครั้งที่ 2 · 2026-12-04)**:
  - `onCardTurnEnd(engine, p)` — `server/deck.js endOfOwnTurn` หลังรับ/ไม่รับการ์ดของตานั้น (ครั้งเดียวต่อเทิร์น · แต้มในมือนิ่งแล้ว) · Ophy: น้ำบริสุทธิ์ตามแต้มรวม (`waterFor`)
  - `Status.onDebuffLanded(fn(p, key))` (`characters/_universal_status.js`) — ตัวฟังเมื่อดีบัฟใน `BASIC_DEBUFF_CLEAR`/`SOFT_DEBUFF_STEP` ติดจริงผ่าน `applyBuff`/`applyDebuff`/`applyPoison`/`applyShock`/`applyCurse`/`applyBurn`/`applyBleed`/`applySpellburden` (ไม่ครอบคลุมโค้ดที่เขียน `p.statuses` ตรง เช่นสตันไพ่แตก) · Ophy: สสารวิญญาณ 85%
  - ดื่มยาจำกัด `drinks { round, n }` (≤4 · พลังงาน 1/ครั้ง → `ophyState.drinkLeft`) · แบ่งจำนวน = client แก้ layout ค้าง แล้วส่ง `ophy:sort` ตอน ✓ (server ตรวจยอดรวมเท่าเดิมอยู่แล้ว)
  - `AttackButton { auto, onCancel }` — ✘ มุมปุ่มยิงยา = พักโหมดยิงต่อเนื่องของ calculated (กดยิงยาซ้ำไม่พักแล้ว)


## 68. ธาตุหิน (ตกผลึก) / ยูนิต AI ตัวใหญ่ / สิงร่างยูนิตของตัวเอง (ไอเซ็น มาโคโตะ `characters/aizen_makoto.js` · GRID_PLAN §7.44)
- **ธาตุหิน** `rock` 🪨 (`server/element.js`): ไม่มีคราบ (ไม่อยู่ใน `AURA_KEYS`) · `apply(t, "rock")` เจอคราบใดก็ได้ → `crystallize` = คราบหาย · ไม่มีดาเมจ · `rooted` 1 เทิร์น (+1 ถ้าเป้าเดินแล้ว แบบเยือกแข็ง) · ไม่ลามลูกโซ่ · เหตุการณ์ `elemReact` key `crystal` (client `elementReactFx.js` case `crystal`) · เสียงยืม `elem_freeze`
  · client: `ELEMENTS.rock` · `PANEL_KEYS` (ตารางมุมขวาบนมีหิน) · **ไม่อยู่ใน `ELEMENT_KEYS`** = ระเบิดธาตุเลือกหินไม่ได้
- **ยูนิต AI ตัวใหญ่** (`server/unitAi.js`): `planTurn` ใช้ `sizeOf(u)` + `smashes(u)` กับ `Board.reachable` · ช่องว่างเช็คทั้งกรอบ (`footprint`) · ระยะจากกรอบตัว — ไคจู 3×3 ตั้ง `u.boardSize = 3` หลัง `summon.spawn`
  · ท่าตีของยูนิตเป็นกรอบ/กรวย: ฮุค `strikeAllows` ของ characterId ยูนิตเช็ครูปท่า (`Board.rectToward` / `coneToward`) — AI เลือกช่องที่ตีถึงจริง
- **สิงร่างยูนิตของตัวเอง** (ไม่ใช่ `server/possess.js` ซึ่งคุมตาของผู้เล่นอื่น): ระเบียนผู้เล่นรับตำแหน่ง/ขนาด/เลือด/เกราะ/`statuses` ของยูนิต แล้วลบยูนิต (`summon.remove`) · ของเดิมเก็บใน `p.aizen.ride` ·
  `maxHp`/`maxArmor`/`range`/`strikeRect`/`strikeCone`/`attackBaseOverride`/`attackElement` ตามร่าง · เลือดหมด = `preventDeath` คืนร่างเดิม · ลงร่าง = `spawn` ยูนิตใหม่ที่ช่องเดิมด้วยค่าที่เหลือ
- ยูนิตฮุครายตัว `aizen_kaiju` (CHAR_HOOKS ไม่อยู่ใน MODULES — `tests/character-rules.test.js` ยกเว้นไว้) · ภาพหมาก `aizenState().standee` → BoardStage `standee`
- **ร่างออร์บ ดาร์ก** (ชุดสกิลแยกในตัวเดียว): `skillPub` (`flash: true`) + `skillArea` + `skillCost` + `skillLocks` ตามร่าง · ขยาย 3×3 ด้วย `engine.resizeUnit` (ฮุค `smashes` = พังสิ่งกีดขวาง · ไม่มีที่ = ลองใหม่ `onActorStart`/`onRoundStartTick`) · ติดตัวแทนชั่วคราวด้วย `characterPub().passive` · ติดตัวมืดผ่านฮุค `onArmorLost`
- **ป้ายสถานะร่าง** `aizenOrb` (statuses = เทิร์นที่เหลือ · ลูป endTurn ลดเอง · `onEndTurn` คืนร่างเมื่อหมด) · ออร่า `units[].aura "aizenOrb"` + `aizenEl` (BoardCanvas คัดฟิลด์) → `boardUnits` `aizenAuraBack` (กลางตัวตาม `u.size`)
- **ท่าตีปกติ** `attackStyle` → `AIZEN_MS`/`AIZEN_HIT_P` (boardFxBasic STYLE_MS) · วาดใน `aizenFx.strikeFx` จาก `e.lane` (ช่องทั้งกรอบ/กรวย)
- **เอฟเฟกต์** socket `aizenFx` → `useCharSocketFx` → `aizenEventFx` (fx + เสียงตามจังหวะ + จอสั่น) → `boardDraw` `aizenFx` · ฟิลด์ `sound: false` = คลิปเพิ่งเล่น (ไม่มีเสียงเอฟเฟกต์ — กฎผู้ใช้) · เสียงไคจูตอนตี `attackSound` · เท้าไคจู `onUnitWalked`

## 69. สนามกลืนกิน (กระดานชั่วคราว 10×10) / หยุดนาฬิกาโลก / หลับไหลตื่นเมื่อถูกตี / พิษกลับผล / สกิลเน่าเปื่อย (โอเบรอน วอร์ติเกิร์น `characters/oberon_vortigern.js` · `server/oberonField.js` · GRID_PLAN §7.46)
- **สนามกลืนกิน** (`server/oberonField.js`): `enter(caster, until)` สลับ `match.board` เป็น `{ area: Board.OBERON_AREA }` (90 · 10×10 ไม่มีสิ่งกีดขวาง) **โดยไม่ผ่าน `placeOnBoard`** — กระดานเดิมทั้งก้อน (ทุกชั้น · ร้าน `match.shops` · `match.elemFields` · wrap) เก็บใน `match.oberonField.saved`
  · ทุกยูนิตที่มีชีวิต (ผู้เล่น/ตัวอัญเชิญ/ไคจู/มอน) ลง: ผู้ร่ายกลาง · ที่เหลือช่องขอบตามทิศเดิมจากผู้ร่าย (ใกล้ลงก่อน · ตัวใหญ่ `placeBig` · ไม่ว่าง = `nearFreeTile`) · ชั้นมิติ `Dim.resetAll()`
  · `exit(reason)` ("end" จบเทิร์นสุดท้าย / "death" ผู้ร่ายตาย) = คืนกระดาน + ทุกคนกลับช่องเดิม (ยูนิตที่เกิดในสนาม = ข้างเจ้าของ) · ล้างสถานะ `twilight` · `extend(n)` ยืด · `publicInfo()` → state `oberonField { on, by, until, left, seq }`
  · `action.boardMap` คืนผังเปล่าเมื่ออยู่ area 90 (ไม่ซ้อนชั้น Colony/Fodlan) · `action.placeOnBoard` ระหว่างสนาม (ด่าน/ภูมิภาคใหม่) = ทิ้งสนามเงียบๆ (`reason "map"`)
- **นาฬิกาโลกหยุด**: `blocksWorld()` → `endTurn.maybeJourneyAdvance` ไม่เปลี่ยนภูมิภาค · `shop.maybeMoveShop` ไม่ย้าย/นับร้าน · ออกจากสนาม = `legStart`/`cycleShift`/`shopCycleRound`/`merchantCycle` ตั้งจากค่าที่จดไว้ + จำนวนเทิร์นในสนาม (ตั้งตรง ไม่บวกสะสม)
  · กลางคืน: `dayNight.isNightRound` = true ระหว่างสนาม (ตัวละครที่ผูกกลางคืนได้ผล) · **ผลภูมิภาคไม่เกิด** — `Journey.current()` = null · `Journey.nightTaxOn` = false (ผู้ใช้: ผลภูมิภาคเกิดแค่ในพื้นที่ของมัน)
- **หลับไหลตื่นเมื่อถูกตี — ทุกแหล่ง** (กฎผู้ใช้ 2026-11-27): `combat.tookDamage` ลบ `sleep` เมื่อเสียหาย ยกเว้นดาเมจจากสถานะ (`p._statusDamage`) · ปฏิกิริยาธาตุ (`match.reactEls`) ยังปลุก
- **สถานะ `twilight` (สนธยา)**: สแตค (`NO_TICK_STATUS` + client `PERMANENT_STATUS_KEYS`) · อยู่ใน `SOFT_DEBUFF_STEP` = ล้างได้ทีละ 1 · ตั้งตรง (ต้านไม่ได้)
- **พิษกลับผล**: ฮุค `poisonInverts(p)` → true = `tickPoison` ฟื้นแทนเสีย · `poisonAtkPenalty` 0 (ตัวละครบวก +1 เองใน `damageBonus`)
- **สกิลเน่าเปื่อย** (ล็อกช่องสกิลของคนอื่นเฉพาะเทิร์น): `p.skillRot = { tier, round, by }` → `oberonField.rotBlocks(p, tier)` ด่านใน `skills.useSkill` · view `chainLocks` ใส่ `locked: true, rot: true` ให้ช่องนั้น (ทุกตัวละคร แม้ไม่มีฮุค `skillLocks`)
- **แปลงร่างข้ามตัวละครกลางเกม** (ลอกคราบ ฤดูร้อน → วอร์ติเกิร์น): ตั้ง `p.characterId` ใหม่ + สถานะ/ฮุค `resetCombat` ใหม่ · Echo ที่สวมอยู่ = แก้ `p.echoQ.mimic` ตาม · ฮุค `resetCombat` ถูกเรียกกับทุกคน — **ห้ามสร้างอ็อบเจกต์ `{ mounted, horseHp }` ให้คนอื่น** (Eos `eosRide.onHorse` สแกนทุกฟิลด์ = ขี่โชโกโบะไม่ได้)
- client: ธีม `board/oberonTheme.js` (area 90 — ภาพ `characters/oberon_vortigern/abyss_bg.webp` จาก `.claude/plans/oberon-abyss-bg.py` (อุโมงค์ชั้นหิน "คล้ายตัวเอง" รอบหลุม) · `animBack` วาด 2 ชั้นซูม 1/q + หมุน ROT_STEP ไขว้กัน = พุ่งเข้าหลุมไม่มีรอยต่อ · กระดานโปร่ง (`base` ว่าง · ช่องจาง) · ฝุ่นเกลียว `ambient` · แก้ q/ROT_STEP/ตำแหน่งหลุมต้องแก้ทั้งสคริปต์และ `BG` ในธีม) · เอฟเฟกต์ `board/oberonFx.js` (socket `oberonFx` → `useBoardEventFx` · ท่าตี `obvScythe`/`obvCharge` ใน STYLE_MS) · Vesper ใต้หมาก `oberonVesper` (`units[].obv`) · หน้าทดสอบ `?board=1&oberon=1&area=90` (`window.__obvFx(kind)` · `window.__obvSlow = N` เล่นช้า)

## ปืนใหญ่บนเรือ ด่าน Origin IV (server/originShip.js · 2026-12-03)
- เรือ = ช่อง `wreck` 2×2 กลางด่าน IV (ช่องกีดขวางเท่าเดิม · client วาดเป็นเรือใบลำเดียว `boardProps.drawBigShip`)
- ยืนติดเรือ → ปุ่ม HUD `shipCannon` "ยิงปืนใหญ่" (view.js actions · socket charAction) ใช้แทนการตีของตา → เลือกช่องในแนวยิง
- แนวยิง = ช่องเรือแต่ละช่อง × ทิศที่ไม่ใช่เรือ ไกล 7 (หยุดที่สิ่งกีดขวาง) · ทุกคนในแนว (ยกเว้นคนยิง) ดาเมจ 3 ลงเกราะก่อน + กระเด็น 1 · หลบได้ (หลบหลีก/ช่องกำบัง)
- กราบ (ทิศ) ที่ยิงแล้วบรรจุใหม่ 2 เทิร์น (`match.originShip.cd`) · ตัวเลขเดียวกับปืนใหญ่ Nautilus ชั้น 2 (ผู้ใช้เลือก)
- เฉพาะ `match.world === "earth"` + area 4 · ฉาก = socket `shipFx` → client `board/shipFx.js` · เทสต์ `tests/origin-ship-cannon.test.js`

## 70. จ่ายสกิลด้วยเลือด / มองไม่เห็นเฉพาะคน / เผยทุกคนที่ซ่อน / กระสุนแทนตีปกติ (ไจกะ ทราบัน `characters/chaika.js` · GRID_PLAN §7.48)
- **จ่ายด้วยเลือด** (ฮุคกลางใน `skills.useSkill`): `bloodPay(engine, p, tier, cost, opts)` → จำนวนแต้มที่จ่ายด้วยเลือด (0 = ปกติ) · ด่านแต้มเช็ค `cost − blood` · หักจริงหลังผ่านทุกด่านด้วย `payBlood(engine, p, n, tier)` (ใต้ `withEffectSource(null)`) · ป่าพลาดเป้าคืนเฉพาะแต้ม · ตัวเลือกที่จ่ายด้วยเลือดได้ส่ง `choices[].payable` → client `choiceOk` ไม่เช็คแต้ม
- **มองไม่เห็นเฉพาะคน**: ฮุค broadcast `blindsViewer(engine, viewer, target)` → true = viewer มองไม่เห็น target (หลังเช็คทีมใน `visibility.hiddenFromOne`) · ไจกะ: ดีบัฟ `chaikaBlind` (+ `viewer.chaikaBlindBy`) ซ่อนไจกะและทีม
- **เผยทุกคนที่ซ่อน**: ฮุค broadcast `exposesAll(engine, viewer, target)` → true = เห็น (ทะลุล่องหน/หายตัว/พุ่ม/หมอก · ชั้นมิติยังบัง) · ไจกะ: `flareRound === roundNumber`
- **กระสุนแทนตีปกติ**: `attackBaseOverride` (ดาเมจกระสุน แทนพลังโจมตีพื้นฐาน 1 · บัฟอื่นบวกต่อ) · `attackElement` · `beforeStrikeHit` (Boiler แปะไฟก่อน) · `onStrikeLanded` ผล · `afterBoardAttack` ใช้กระสุน + ผลหลังฉาก (ผลัก/ฟื้น) · `preAttackClip` คิวคลิป hit ไว้หลังฉากยิง แล้วคืนคลิป shoot (`preAttackClip` คืน array ได้แล้ว = หลายคลิปก่อนฉาก)
- คลิปครั้งเดียวต่อเกม: จดที่ `p.cutsceneShown` ของระบบกลาง (ล้างทุกต้นเกม · ฟื้นคืนชีพไม่เล่นซ้ำ) · เหตุการณ์ `chaikaFx` ส่ง `clip` ให้ client เล่นเสียงเฉพาะตอนไม่มีคลิป
- **แนวยิง 4 ทิศ / รอบทิศ 360°** (ระบบกลาง 2026-12-04): ฮุค `strikeRay(p)` → `{ len, width, diag }` · `Board.rayToward(map, x, y, size, target, len, width, diag)` — `diag` = เส้นมุมใดก็ได้ผ่านกลางเป้า (`rayLine` สุ่มจุดตามเส้น + เส้นขนาน ±1 เมื่อกว้าง 3 · เป้าห่างเชบีเชฟ ≤ len) · ไม่มี `diag` = 4 ทิศตรง (`rayTiles`) · Colony ไม่เกินครึ่งวง · `action.canStrike`/`laneVictims` + client `players[].strikeRay` (BoardStage `planFor`) · ใช้แทน `attackLane`/`strikeRect` · ไจกะ: ตั้งปืนกระสุนแนวเล็งรอบทิศ · Commander/Burner/กระสุนเทพ กว้าง 3
- **ความเสียหายหน่วง** (ไจกะ The Silencer): สถานะ `chaikaDelay` + ฮุค broadcast `auraIncoming(engine, p, n, kind)` (เพิ่มอาร์กิวเมนต์ `kind` — `mixed`/`direct`) คืน −n แล้วจดคิว `p.chaikaDelayQ` (ต้นตอ · ธาตุ · ชนิด) → ลงต้นเทิร์นหน้าใน `onRoundStartTick` (ธง `match.chaikaFlushing` กันหน่วงซ้ำ)
- **ตีเพื่อนเพื่อขนย้าย**: `strikesAllies` + `allyStrike` (ไจกะ Slugger ผลักเพื่อนไม่มีดาเมจ) · **ปุ่ม HUD เลือกจุด + พรีวิว**: `hudActions` คืน `blast` (รัศมีข้าวหลามตัด) → Game.jsx ส่งต่อ `boardPick.blast` (เดิมส่งแค่ `square`)
- **หลุมดำ/หมอกพิษ**: `elemField` ส่ง `hits: [{ id, dmg, at }]` ทุกต้นเทิร์น — client (`useBoardEventFx`) ขึ้นตัวเลขดาเมจ (เดิมไม่มีตัวรับ ผู้เล่นเห็นว่าไม่ลด)

## 71. ทอยลูกเต๋าแข่ง / Poise / ห้ามรับการ์ดเฉพาะเทิร์น / หมากภาพท่าทางเป็นแผ่นเฟรม (Bamboo-hatted Kim `characters/bamboo_kim.js` · GRID_PLAN §7.47)
- **ทอยแข่ง** (`clash(engine, p, foe, mod)` ในโมดูล — ยังไม่ใช่ระบบกลาง): d20 + mod vs d20 · เสมอทอยใหม่ · สุ่มผ่าน `DICE.d20/heads` (เทสต์แทนค่าได้)
- **ฮุคกลางใหม่ `blocksTakeCard(p)`** → true = รับการ์ดตอนจบตาไม่ได้ (`deck.canTake` · เทียบ `nodraw` แต่ไม่ใช่สถานะ ต้านไม่ได้)
- **หมากภาพท่าทาง**: state `kim.standee` + BoardStage `standeeAnim { frames, fps, poses: { hit, atk, move } }` → `freddyFx.drawStandee` ตัดแผ่นเฟรมแนวนอน · โดนตี (`u.hitT` < 450 ms) > พุ่ง/ตี (`u.ox/oy` เลื่อน) > เดิน > ยืน · ตัวอื่นใช้ซ้ำได้แค่ส่ง `standeeAnim`
- เอฟเฟกต์ socket `kimFx` (`dice` / `swing` / `impact` / `coin` / `stance` / `mark`) → `client/src/board/kimFx.js` · จังหวะ server `BEAT { dice 0.75, swing 0.32 }` ตรงกับ `KIM_FX`
- ตั้งท่ากันการโจมตีใช้ `blocksAttack` (ตัวเอง) + `shieldsFrom` (คนอื่น) — `combat.adjustIncomingDamage` เรียก `attackBlocked` กับทุกดาเมจจากศัตรูในตาเดินอยู่แล้ว ไม่ต้องดักซ้ำ
- **ลำดับยิงกระสุน (ผู้ใช้สั่ง 2026-12-03)**: คลิป shoot → ฉากกระสุนบนกระดาน (ฮุค `attackFxTotal` = 1.4 วิ ถ้ามีคลิป hit) → คลิป hit → ออกจากคลิป 0.2 วิ → เอฟเฟกต์/เสียงตอนปะทะ (ปฏิกิริยา · ติดคราบ · ตกรอบ) → พัก 1.6 วิ
  · `preAttackClip(engine, ผู้ตี, card)` ย้าย `card.hitFx` ไป `p.chaika.afterClipFx` แล้ว `afterBoardAttack` ปล่อยหลังคลิป (setTimeout หลังสถานะออกจาก CUTSCENE — ส่งตอนคลิปยังค้าง = client ตัดเสียง)
  · Blinder (ปุ่ม HUD): ทอยหลบตอนระเบิด → คลิป hit → `skillBeat` แล้วผลลง

## 71. เสียง/เอฟเฟกต์ไม่ซ้อนคลิปวีดีโอ (ระบบกลาง — กฎผู้ใช้ 2026-11-03 · ย้ำ 2026-12-03 จาก QA ไจกะ)
- **client `audio.js`**: ระหว่าง `playCutsceneVideo` เล่นอยู่ (`activeClips`) `playSfx`/`playSfxNow` คืน `null` (รวมเสียงพากย์และเสียงในคิว `SFX_QUEUED`) · คลิปเริ่ม = เสียงเอฟเฟกต์ที่ยังดังอยู่ถูกตัด · ข้ามด่านได้ด้วย `opts.duringClip` (ตอนนี้ใช้แค่ในเทสต์ระดับเสียง)
- **server ตีปกติ**: `attack.boardAttack` ตั้ง `match.fxHold` — `engine.sfx`/`engine.boardFx` ที่เกิดระหว่างคิดผล (ปฏิกิริยาธาตุ · `iceFx` ตกรอบ/ผลัก) เข้า `card.hitFx` = เล่นตรงจังหวะปะทะ (client `hitFx.current` รู้จัก `elemAura`/`elemReact`/`elemBomb`/`iceFx`/`sfx`) · เสียงเฉพาะบางคน (`onlyFor`) / ของที่เกิดหลังส่งการ์ด = พักไว้ปล่อยตอนฉากตีเริ่ม (`flushFxHold` ใน `flushVoices`) · กันค้าง: `nextActor` และการย้อนเวลา (`timeStop`) ล้าง `match.fxHold`
- เดิมเสียงปฏิกิริยา (เช่น `elem_crystal` = ไฟล์ของไอเซ็น) ดังทันทีตอนคิดผล ก่อนคลิปก่อนฉากตี (ไจกะ shoot · เซลินคริ · ฯลฯ) และเอฟเฟกต์ไปเล่นใต้วีดีโอ
- ฮุค `attackFxTotal(engine, p, card)` → วินาทีของฉากตีทั้งก้อน (แทนสูตร 3 วิ + ป้าย 2 วิ · ไม่ใช้เมื่อมีตีสวน)

