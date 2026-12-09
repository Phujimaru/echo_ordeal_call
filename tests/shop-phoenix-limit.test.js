// ขนนกฟีนิกซ์: ผู้เล่น 1 คนซื้อได้ 1 ชิ้นต่อกระเป๋า (ผู้ใช้ 2026-12-09) — ซื้อซ้ำไม่ได้ · ใช้/ทิ้งไปแล้วซื้อใหม่ได้ · เพื่อนส่ง/แลกให้ซ้ำไม่ได้
const test = require('node:test');
const assert = require('node:assert/strict');
const { engine } = require('../server.js');

test.beforeEach(() => {
  for (const k of Object.keys(engine.players)) delete engine.players[k];
  engine.setShopItems([]);
  engine.setShopPos(null);
  engine.setGameState('PLAYING');
  engine.setRoundNumber(1);
});
test.afterEach(() => { engine.clearPhaseTimer(); engine.setGameMode('ffa'); });

let uid = 0;
function mk(pos, over = {}) {
  const id = `ph${++uid}`;
  const p = Object.assign({
    id, name: id, alive: true, characterId: 'dummy', hp: 5, armor: 2, skillPoints: 0,
    gold: 0, inventory: [], cards: [{ value: 1, color: 'red' }], takeCard: false, locked: false, busted: false,
    statuses: {}, statusAmt: {}, cutsceneShown: {}, seen: {},
    colorTrigger: { blue: 0, red: 0, green: 0, yellow: 0 },
    dmgHp: 0, dmgArmor: 0, pos: { ...pos },
  }, over);
  engine.players[id] = p;
  return p;
}
const feather = (i) => ({ id: `shop_9_${i}`, type: 'phoenix', price: 3, sold: false, soldTo: null });
const feathers = (p) => p.inventory.filter((it) => it && it.type === 'phoenix').length;

test('ซื้อขนนกฟีนิกซ์ได้ 1 ชิ้นต่อกระเป๋า · ใช้/ทิ้งแล้วซื้อใหม่ได้', () => {
  engine.setShopPos({ x: 6, y: 3 });
  engine.setShopItems([feather(0), feather(1)]);
  const p = mk({ x: 5, y: 3 }, { gold: 20 });
  engine.setActor(p.id);
  engine.buyShopItem(p.id, 'shop_9_0');
  assert.equal(feathers(p), 1);
  assert.equal(p.gold, 17);
  engine.buyShopItem(p.id, 'shop_9_1');
  assert.equal(feathers(p), 1, 'ชิ้นที่ 2 ซื้อไม่ได้');
  assert.equal(p.gold, 17, 'ไม่เสียเหรียญ');
  p.inventory = [];
  engine.buyShopItem(p.id, 'shop_9_1');
  assert.equal(feathers(p), 1, 'ไม่มีแล้วซื้อใหม่ได้');
});

test('เพื่อนส่ง/แลกขนนกฟีนิกซ์ให้คนที่มีอยู่แล้วไม่ได้ · แลกขนนกกับขนนกได้', () => {
  engine.setGameMode('duo');
  const a = mk({ x: 6, y: 4 }, { teamId: 'A' });
  const b = mk({ x: 7, y: 4 }, { teamId: 'A' });
  a.inventory = [{ uid: 'f1', type: 'phoenix', price: 3 }];
  b.inventory = [{ uid: 'f2', type: 'phoenix', price: 3 }, { uid: 'x1', type: 'armor', value: 1 }];
  engine.setActor(a.id);
  assert.equal(engine.giveItem(a.id, 'f1', b.id), false, 'ส่งให้คนที่มีแล้วไม่ได้');
  assert.equal(feathers(a), 1);
  a.inventory = [{ uid: 'f1', type: 'phoenix', price: 3 }, { uid: 'y1', type: 'armor', value: 1 }];
  assert.equal(engine.swapItem(a.id, 'y1', b.id, 'f2'), false, 'แลกแล้วได้ 2 ชิ้นไม่ได้');
  assert.notEqual(engine.swapItem(a.id, 'f1', b.id, 'f2'), false, 'ขนนกแลกขนนกได้');
  b.inventory = [{ uid: 'x1', type: 'armor', value: 1 }];
  assert.notEqual(engine.giveItem(a.id, 'f2', b.id), false, 'คนที่ยังไม่มี รับได้');
});
