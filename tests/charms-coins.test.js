// เครื่องราง (server/charms.js) · ถุงเหรียญบนกระดาน (server/coinBags.js) · ร้านปรับ 2026-12-06 (ยาเร่ง · ขนนกฟีนิกซ์)
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');
const match = require('../server/match.js');
const Shop = require('../server/shop.js');
const Charms = require('../server/charms.js');
const Coins = require('../server/coinBags.js');
const combat = require('../server/combat.js');
const deck = require('../server/deck.js');
const action = require('../server/phases/action.js');

const realRandom = Math.random;
test.beforeEach(() => {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  match.shops = []; match.shopCycleRound = null; match.merchantCycle = null; match.coinBags = [];
  engine.setGameState('PLAYING');
  engine.setRoundNumber(1);
  engine.setGameMode('ffa');
  match.action = null; match.actorId = null;
});
test.afterEach(() => { Math.random = realRandom; engine.clearPhaseTimer(); });

let uid = 0;
function mk(pos, over = {}) {
  const id = `c${++uid}`;
  const p = Object.assign({
    id, name: id, alive: true, characterId: 'dummy', hp: 10, armor: 0, skillPoints: 0,
    gold: 50, inventory: [], charms: [], cards: [{ value: 5, color: 'red' }], takeCard: false, locked: false,
    statuses: {}, statusAmt: {}, cutsceneShown: {}, seen: {}, dmgHp: 0, dmgArmor: 0, pos: pos ? { ...pos } : null,
  }, over);
  engine.players[id] = p;
  return p;
}
function actor(p) {
  engine.setGameState('ACTION');
  match.actorId = p.id;
  match.action = { locked: false, canto: false, from: { ...p.pos } };
}

test('โรงช่าง: สุ่มเครื่องราง 3 แบบ แบบละ 1 ชิ้น · ซื้อ = สวมทันที ไม่เข้ากระเป๋า · เต็ม 2 ช่องต้องเลือกอันที่ทิ้ง', () => {
  Math.random = () => 0.99;
  engine.maybeMoveShop();
  const forge = Shop.shopById('forge');
  const offer = forge.items.filter((it) => Charms.isCharm(it.type));
  assert.equal(offer.length, 3);
  for (const it of offer) { assert.equal(it.stockMax, 1); assert.equal(it.price, Charms.CHARMS[it.type].price); }
  const p = mk({ x: forge.x, y: forge.y + 1 });
  actor(p);
  Shop.buyShopItem(p.id, forge.id, offer[0].id);
  assert.equal(p.charms.length, 1);
  assert.equal(p.charms[0].type, offer[0].type);
  assert.equal(p.inventory.length, 0);
  assert.equal(p.gold, 50 - offer[0].price);
  // ใส่ตรงๆ อีก 1 ให้เต็ม แล้วลองซื้อชิ้นที่ 3
  const other = Object.keys(Charms.CHARMS).find((t) => !offer.some((o) => o.type === t));
  assert.ok(Charms.equip(p, other));
  assert.equal(Charms.equip(p, other), null, 'เต็ม 2 ช่องแล้ว ไม่เลือกอันที่ทิ้ง = สวมไม่ได้');
  const gold = p.gold;
  Shop.buyShopItem(p.id, forge.id, offer[1].id);
  assert.equal(p.charms.length, 2, 'เต็มแล้วไม่เลือกอันที่ทิ้ง = ซื้อไม่ได้');
  assert.equal(p.gold, gold);
  const drop = p.charms[0].uid;
  Shop.buyShopItem(p.id, forge.id, offer[1].id, { replaceUid: drop });
  assert.equal(p.charms.length, 2);
  assert.ok(p.charms.some((c) => c.type === offer[1].type));
  assert.ok(!p.charms.some((c) => c.uid === drop));
  assert.deepEqual(engine.buildStateFor(p.id).players.find((x) => x.id === p.id).charms.map((c) => c.type).sort(), p.charms.map((c) => c.type).sort());
});

test('ร้านยา: ยาเปลี่ยนสีการ์ดเลิกขาย · ยาเร่ง = เทิร์นหน้าความเร็ว +5 · ยาเกราะ +2', () => {
  Math.random = () => 0.99;
  engine.maybeMoveShop();
  const apoth = Shop.shopById('apoth');
  assert.ok(!apoth.items.some((it) => it.type === 'cardColor'));
  const armor = apoth.items.find((it) => it.type === 'armor');
  assert.equal(armor.value, 2);
  const p = mk({ x: apoth.x, y: apoth.y + 1 });
  actor(p);
  const haste = apoth.items.find((it) => it.type === 'haste');
  Shop.buyShopItem(p.id, apoth.id, haste.id);
  const it = p.inventory.find((x) => x.type === 'haste');
  assert.ok(it);
  const base = deck.speedOf(p);
  engine.useInventoryItem(p.id, it.uid);
  assert.equal(deck.speedOf(p), base, 'เทิร์นนี้ยังไม่เร็วขึ้น');
  engine.setRoundNumber(2);
  assert.equal(deck.speedOf(p), base + 5);
  engine.setRoundNumber(3);
  assert.equal(deck.speedOf(p), base);
});

test('เครื่องราง: รอยเท้าพเนจร เดิน +1 · ขนนกวายุ หลบ +10% · ไพ่ลับในแขนเสื้อ แต้มการ์ด +3 (เกิน 21 ได้ถึง 24 · ไพ่แตกนับการ์ดจริง)', () => {
  const p = mk({ x: 3, y: 3 });
  const mov = action.movOf(p), speed = deck.speedOf(p);
  Charms.equip(p, 'charmTravel');
  Charms.equip(p, 'charmSwift');
  assert.equal(action.movOf(p), mov + 1);
  assert.equal(deck.speedOf(p), speed + 3);
  p.cards = [{ value: 10, color: 'red' }, { value: 10, color: 'blue' }];
  assert.equal(deck.cardPointsOf(p), 23, '20 + 3');
  p.cards = [{ value: 10, color: 'red' }, { value: 10, color: 'blue' }, { value: 1, color: 'green' }];
  assert.equal(deck.cardPointsOf(p), 24, '21 + 3 = 24 เพดาน');
  assert.equal(deck.bustedOf(p), false, 'การ์ดจริง 21 ไม่แตก');
  p.charms = [];
  Charms.equip(p, 'charmFeather');
  assert.equal(Charms.evadeBonus(p), 10);
});

test('เครื่องราง: นักล่า +1 ใส่เป้าเลือดไม่เกินครึ่ง · โล่ −1 ครั้งแรกของเทิร์น · ดาเมจต่อเทิร์นไม่โดน', () => {
  const a = mk({ x: 1, y: 1 });
  const t = mk({ x: 5, y: 5 }, { hp: 10, armor: 0 });
  Charms.equip(a, 'charmHunter');
  engine.withEffectSource(a, () => combat.dealMixed(t, 2));
  assert.equal(t.hp, 8, 'เลือดเกินครึ่ง = ปกติ');
  t.hp = 5;
  engine.withEffectSource(a, () => combat.dealMixed(t, 2));
  assert.equal(t.hp, 2, 'เลือดไม่เกินครึ่ง +1');
  const g = mk({ x: 7, y: 7 }, { hp: 10, armor: 0 });
  Charms.equip(g, 'charmGuard');
  engine.withEffectSource(a, () => combat.dealMixed(g, 3));
  assert.equal(g.hp, 8, 'ครั้งแรก −1');
  engine.withEffectSource(a, () => combat.dealMixed(g, 3));
  assert.equal(g.hp, 5, 'ครั้งที่สองของเทิร์นเดียวกันไม่ลด');
  engine.setRoundNumber(2);
  g._statusDamage = true;
  engine.withEffectSource(a, () => combat.dealMixed(g, 1));
  g._statusDamage = false;
  assert.equal(g.hp, 4, 'ดาเมจต่อเทิร์นไม่ใช้โล่');
});

test('เครื่องราง: วิญญาณ สังหารแล้วฟื้น 3 · หนาม ผู้ตีประชิดเสีย 1 · โชคลาภ/เยียวยา จบเทิร์น', () => {
  const k = mk({ x: 1, y: 1 }, { hp: 4 });
  const v = mk({ x: 2, y: 1 }, { hp: 1, armor: 0 });
  Charms.equip(k, 'charmSoul');
  engine.withEffectSource(k, () => { combat.dealMixed(v, 1); if (v.hp <= 0) combat.instantDeath(v); });
  assert.equal(v.alive, false);
  assert.equal(k.hp, 7);
  const t = mk({ x: 4, y: 4 }, { hp: 10 });
  const a = mk({ x: 4, y: 5 }, { hp: 10, armor: 0 });
  Charms.equip(t, 'charmThorn');
  Charms.onStrikeHit(a, t, 1);
  assert.equal(a.hp, 9);
  Charms.onStrikeHit(a, t, 2);
  assert.equal(a.hp, 9, 'ไม่ประชิด = ไม่โดน');
  const m = mk({ x: 9, y: 9 }, { hp: 3, gold: 0 });
  Charms.equip(m, 'charmLuck');
  Charms.equip(m, 'charmMend');
  Charms.onEndTurn();
  assert.equal(m.gold, 1);
  assert.equal(m.hp, 4);
});

test('ขนนกฟีนิกซ์ (พ่อค้าเร่): ตายครั้งถัดไปรอดด้วยพลังชีวิต 1 แล้วหาย · absolute ไม่ช่วย', () => {
  assert.ok(Shop.SHOP_ITEMS.cara.includes('phoenix'));
  const p = mk({ x: 1, y: 1 }, { hp: 1, inventory: [{ uid: 'f1', type: 'phoenix' }, { uid: 'f2', type: 'phoenix' }] });
  p.hp = 0;
  combat.instantDeath(p);
  assert.equal(p.alive, true);
  assert.equal(p.hp, 1);
  assert.equal(p.inventory.length, 1);
  p.hp = 0;
  combat.instantDeath(p, 'absolute');
  assert.equal(p.alive, false);
});

test('ถุงเหรียญ: ต้นเทิร์นปรากฏ 2 ถุง (สูงสุด 4) ห่างทุกคน 2 ช่อง · เดินผ่าน = เก็บ 3 เหรียญ · ย้อน = คืน · โหมดอื่นไม่มี', () => {
  const p = mk({ x: 0, y: 0 }, { gold: 0 });
  Coins.spawnRound();
  assert.equal(match.coinBags.length, 2);
  for (let i = 0; i < 3; i++) Coins.spawnRound();
  assert.equal(match.coinBags.length, 4);
  for (const b of match.coinBags) assert.ok(Math.abs(b.x - p.pos.x) + Math.abs(b.y - p.pos.y) >= 2);
  const b = match.coinBags[0];
  const rec = Coins.collectAlong(p, [{ x: b.x, y: b.y }]);
  assert.equal(p.gold, 3);
  assert.equal(match.coinBags.length, 3);
  rec.undo();
  assert.equal(p.gold, 0);
  assert.equal(match.coinBags.length, 4);
  assert.equal(engine.buildStateFor(p.id).coinBags.length, 4);
  match.coinBags = [];
  engine.setGameMode('moon');
  Coins.spawnRound();
  assert.equal(match.coinBags.length, 0);
});

test('โทรเลข (ร้านยา 4): เปิดร้านไกลได้ = ล็อกการเดิน · เปิดดูไม่เสีย · ซื้อครั้งแรกใช้ 1 ใบ แล้วซื้อต่อได้ · เปิดใหม่ต้องใช้อีกใบ · ไม่มีโทรเลข = ซื้อไกลไม่ได้', () => {
  Math.random = () => 0.99;
  engine.maybeMoveShop();
  const apoth = Shop.shopById('apoth'), forge = Shop.shopById('forge');
  const tg = apoth.items.find((it) => it.type === 'telegraph');
  assert.ok(tg); assert.equal(tg.price, 4);
  // ยืนไกลจากทุกร้าน
  const far = (s) => Math.abs(s.x - 0) + Math.abs(s.y - 0) > 1;
  assert.ok(far(apoth) && far(forge));
  const p = mk({ x: 0, y: 0 }, { gold: 30, inventory: [{ uid: 't1', type: 'telegraph' }, { uid: 't2', type: 'telegraph' }] });
  actor(p);
  const armor = apoth.items.find((it) => it.type === 'armor');
  Shop.buyShopItem(p.id, apoth.id, armor.id);
  assert.equal(p.gold, 30, 'ยังไม่เปิดผ่านโทรเลข = ซื้อไม่ได้');
  Shop.viewShop(p.id, apoth.id);
  assert.equal(match.action.locked, true, 'เปิดแล้วเดินไม่ได้');
  assert.equal(p.inventory.filter((it) => it.type === 'telegraph').length, 2, 'เปิดดูไม่เสีย');
  Shop.buyShopItem(p.id, apoth.id, armor.id);
  assert.equal(p.inventory.filter((it) => it.type === 'telegraph').length, 1, 'ซื้อครั้งแรกใช้ 1 ใบ');
  Shop.buyShopItem(p.id, apoth.id, armor.id);
  assert.equal(p.inventory.filter((it) => it.type === 'armor').length, 2);
  assert.equal(p.inventory.filter((it) => it.type === 'telegraph').length, 1, 'ซื้อต่อในการเปิดเดียวกันไม่เสียเพิ่ม');
  const forgeItem = forge.items.find((it) => it.type === 'elemBomb');
  Shop.buyShopItem(p.id, forge.id, forgeItem.id);
  assert.ok(!p.inventory.some((it) => it.type === 'elemBomb'), 'ร้านที่ไม่ได้เปิดผ่านโทรเลข = ซื้อไม่ได้');
  Shop.viewShop(p.id, forge.id);
  Shop.buyShopItem(p.id, forge.id, forgeItem.id);
  assert.ok(p.inventory.some((it) => it.type === 'elemBomb'));
  assert.equal(p.inventory.filter((it) => it.type === 'telegraph').length, 0, 'เปิดใหม่ใช้อีกใบ');
  assert.equal(engine.buildStateFor(p.id).action.telegraph.shopId, forge.id);
});

test('เงาสะท้อนไพ่: การ์ดใบแรกของเทิร์นที่ใช้ (ตี/สกิล/ปัด) ไม่หายแต่สีหาย · ใช้อีกครั้ง = หาย · เทิร์นละ 1 ใบ · กลับลงกองด้วยสีเดิม (ผู้ใช้ 2026-12-07)', () => {
  const p = mk({ x: 3, y: 3 });
  p.cards = [{ value: 7, color: 'red' }, { value: 4, color: 'blue' }];
  Charms.equip(p, 'charmTwin');
  const r1 = deck.spendCard(p, p, 0);
  assert.equal(r1.kept, true, 'ใบแรกของเทิร์นไม่หาย');
  assert.equal(p.cards.length, 2);
  assert.equal(p.cards[0].color, null, 'สีหาย');
  assert.equal(p.cards[0].value, 7, 'แต้มคงเดิม');
  const r2 = deck.spendCard(p, p, 1);
  assert.ok(!r2.kept, 'เทิร์นละ 1 ใบ — ใบที่สองทิ้งตามปกติ');
  assert.equal(p.cards.length, 1);
  match.roundNumber++;
  const pile = match.discardPile.length;
  const r3 = deck.spendCard(p, p, 0);
  assert.ok(!r3.kept, 'ใบที่สีหายแล้วใช้อีก = หาย (แม้เทิร์นใหม่)');
  assert.equal(p.cards.length, 0);
  assert.deepEqual(match.discardPile[pile], { value: 7, color: 'red' }, 'กลับลงกองด้วยสีเดิม');
});

test('แบบเดียวกันสวมซ้อนได้: ผลบวกกัน · ไพ่ลับในแขนเสื้อ / เงาสะท้อนไพ่ ใส่ 2 อันผลเท่าเดิม (ผู้ใช้ 2026-12-07)', () => {
  const p = mk({ x: 3, y: 3 });
  const mov = action.movOf(p);
  assert.ok(Charms.equip(p, 'charmTravel'));
  assert.ok(Charms.equip(p, 'charmTravel'), 'แบบซ้ำสวมได้');
  assert.equal(action.movOf(p), mov + 2, 'รอยเท้าพเนจร 2 อัน = เดิน +2');
  p.charms = [];
  Charms.equip(p, 'charmSwift'); Charms.equip(p, 'charmSwift');
  assert.equal(Charms.cardBonus(p), 3, 'ไพ่ลับในแขนเสื้อ 2 อัน = +3 เท่าเดิม');
  p.charms = [];
  Charms.equip(p, 'charmTwin'); Charms.equip(p, 'charmTwin');
  p.cards = [{ value: 5, color: 'red' }, { value: 6, color: 'blue' }];
  assert.equal(deck.spendCard(p, p, 0).kept, true);
  assert.ok(!deck.spendCard(p, p, 1).kept, 'เงาสะท้อนไพ่ 2 อัน = เทิร์นละ 1 ใบเท่าเดิม');
});

test('โทรเลข: เปิดร้านหนึ่งแล้วไม่ซื้อ เปลี่ยนไปเปิดอีกร้านได้ ไม่เสียโทรเลข · กระเป๋าเต็มก็ซื้อได้ (โทรเลขที่ใช้ไปคืนช่อง) · ทุกคนได้โทรเลข 1 ใบตอนเริ่มเกม (ผู้ใช้ 2026-12-07)', () => {
  Math.random = () => 0.99;
  engine.maybeMoveShop();
  const apoth = Shop.shopById('apoth'), forge = Shop.shopById('forge');
  const slots = Shop.bagSlotsOf ? Shop.bagSlotsOf({ inventory: [] }) : 5;
  const filler = Array.from({ length: slots - 1 }, (_, i) => ({ uid: `f${i}`, type: 'resist' }));
  const p = mk({ x: 0, y: 0 }, { gold: 30, inventory: [{ uid: 't1', type: 'telegraph' }, ...filler] });
  actor(p);
  Shop.viewShop(p.id, apoth.id); // เปิดร้านยา ไม่ซื้อ
  Shop.viewShop(p.id, forge.id); // เปลี่ยนไปโรงช่าง
  assert.equal(engine.buildStateFor(p.id).action.telegraph.shopId, forge.id, 'เปลี่ยนร้านได้');
  assert.equal(p.inventory.filter((it) => it.type === 'telegraph').length, 1, 'เปิดดู/เปลี่ยนร้านไม่เสียโทรเลข');
  assert.equal(p.inventory.length, slots, 'กระเป๋าเต็ม');
  const bomb = forge.items.find((it) => it.type === 'elemBomb');
  Shop.buyShopItem(p.id, forge.id, bomb.id);
  assert.ok(p.inventory.some((it) => it.type === 'elemBomb'), 'กระเป๋าเต็มก็ซื้อได้ — โทรเลขที่ใช้ไปคืนช่อง');
  assert.ok(!p.inventory.some((it) => it.type === 'telegraph'));
  assert.equal(p.inventory.length, slots);
});

test('เนตรเหยี่ยว: การกระทำแรก (ตี/สกิล) ในตาเดินของตัวเองแต่ละเทิร์น = แม่นยำ · ครั้งที่สอง/ตาคนอื่น = ไม่ · เทิร์นใหม่กลับมา (ผู้ใช้ 2026-12-07)', () => {
  const Status = require('../characters/_universal_status.js');
  const p = mk({ x: 3, y: 3 });
  const q = mk({ x: 4, y: 3 });
  actor(p);
  assert.equal(Status.accurateActive(p), false, 'ไม่สวม = ไม่แม่นยำ');
  Charms.aimStart(p);
  assert.equal(Status.accurateActive(p), false, 'ไม่สวม aimStart ไม่มีผล');
  assert.ok(Charms.equip(p, 'charmAim'));
  Charms.aimStart(p);
  assert.equal(Status.accurateActive(p), true, 'การกระทำแรก = แม่นยำ');
  match.actorId = q.id;
  assert.equal(Status.accurateActive(p), false, 'ตาคนอื่น (ตีสวน) ไม่ติด');
  match.actorId = p.id;
  Charms.aimStart(p);
  assert.equal(Status.accurateActive(p), false, 'การกระทำที่สองของเทิร์น = ไม่แม่นยำ');
  match.roundNumber++;
  Charms.aimStart(p);
  assert.equal(Status.accurateActive(p), true, 'เทิร์นใหม่ใช้ได้อีก');
  // ตีจริง: เป้าหลบ 100% ก็ยังโดน
  q.statuses.evade = 3; q.statusAmt.evade = 100; q.cards = [];
  match.roundNumber++;
  p.charmAimLive = false;
  const hp = q.hp + q.armor;
  action.attackTarget(p.id, q.id);
  assert.ok(q.hp + q.armor < hp, 'ตีครั้งแรกเจาะหลบหลีกได้');
  // เทียบ: ไม่สวม = หลบพ้น
  const r = mk({ x: 3, y: 4 });
  const t = mk({ x: 4, y: 4 }, { cards: [] });
  t.statuses.evade = 3; t.statusAmt.evade = 100;
  actor(r);
  const hp2 = t.hp + t.armor;
  action.attackTarget(r.id, t.id);
  assert.equal(t.hp + t.armor, hp2, 'ไม่สวม = หลบหลีก 100% หลบพ้น');
});
