// ============================================================
//  Bamboo-hatted Kim — unique · id "bamboo_kim" (สเปกผู้ใช้ 2026-12-03 · GRID_PLAN §7.47)
//  พลังชีวิต 13 / เกราะ 2 / แต้มสกิล 0/8 / พลังโจมตีพื้นฐาน 2 · มนุษย์ · กายภาพ · ธาตุปกติ
//
//  Poise 0–50 (p.kim.poise): คริ 1.8%/หน่วย ทั้งตีปกติและสกิล (ผู้ใช้ 2026-12-06 · เดิม 2%) · ติดคริทุกครั้ง Poise −7 (ผู้ใช้ 2026-12-06)
//  ทอยลูกเต๋าแข่ง (clash): Kim d20 (+3 ระหว่างเหรียญหงายหัว · ท่าไม้ตาย −1 ทุก Poise 2) vs เป้า d20 · เสมอทอยใหม่
//
//  ติดตัว 1 วิชาดาบแห่งมาตุภูมิ: ต้นเทิร์น Poise +2 (+1 ทุกครั้งที่ใช้สกิลพื้นฐานครบ 2 ครั้ง · สูงสุด 8/เทิร์น)
//    · ดูดเลือด 50% ของความเสียหายที่ทำ (ปัดขึ้น — นับต่อการกระทำ engine.cmdSeq)
//    · ทุก 3 เทิร์น (ตลอดเกม · นับต้นเทิร์นของ Kim: ครั้งที่ 3, 6, 9…) Poise −4–12 สุ่ม (ผู้ใช้ 2026-12-06 · เดิม ทุก 2 เทิร์น −4–10)
//    · เหลือศัตรูคนเดียว: คริติด = 25% ดาเมจ +1 · ต้นเทิร์นแต้มสกิล +1 · สกิลรอง −1 แต้ม · เพลงบอส Intervallo VII-2 (ผู้ใช้ 2026-12-06 · เลิกพลังโจมตี +1)
//  ติดตัว 2 Yield My Flesh to Claim Their Bones (ครั้งเดียวต่อเกม — ผู้ใช้ 2026-12-03):
//    HP ถึง 0 = ยกเลิกดาเมจก้อนนั้น (คืนเลือด/เกราะก่อนโดน) + HP ไม่ต่ำกว่า 1 ตลอดเทิร์นนี้
//    · Poise ≥ 30 = เทิร์นถัดไปรับการ์ดไม่ได้ แต่เดินลำดับแรก (orderFirst + blocksTakeCard)
//    · รีเซ็ตคูลดาวน์ท่าไม้ตาย + ใช้ท่าไม้ตายฟรี 1 ครั้ง
//  ติดตัว 3 Roll & Roll: เริ่มเกม + ทุกครั้งที่ใช้สกิล ทอยเหรียญ (หน้าเหรียญค้างจนทอยใหม่ — ผู้ใช้ 2026-12-03)
//    หัว = แต้มสกิล +1 + ลูกเต๋าของ Kim +3 · ก้อย = เกราะ +1 + Poise +3 · ชนะลูกเต๋า = ลบดีบัฟสุ่ม 1 อย่าง 1 ขั้น
//
//  พื้นฐาน (2 ตัวเลือก คูลดาวน์แยก 3 เทิร์น): ชักดาบ 2 แต้ม / แทงหมุด 3 แต้ม — พุ่ง 4×1 ชนศัตรูคนแรก → ทอยแข่ง
//  รอง ฟาดฟันลง 5 แต้ม คูลดาวน์ 3: ตั้งท่าคุ้มตัวเอง/คนในกรอบ 5×5 ถึงตาถัดไป ทำงาน 1 ครั้ง (ผู้ใช้ 2026-12-03)
//    ถูกโจมตี = ทอยแข่งกับผู้โจมตี · ชนะ = ไม่รับความเสียหาย + พุ่งไปฟัน (คริได้) + เลือดออก 2 · แพ้ = โดนตามปกติ
//  ท่าไม้ตาย 6 แต้ม คูลดาวน์ 5: พุ่ง 4×1 + Mark Yield My Flesh 2 เทิร์น (โอกาสดาเมจที่ได้รับเหลือ 1 = Poise × 2% ≤ 80%)
//    ชนะ = เฉือนเนื้อหนังมังสาของตน · แพ้ = ผ่าอัฐิศัตรู (ดาเมจ +1 ลดเกราะก่อน — ผู้ใช้ 2026-12-07 เลิกทะลุเกราะ · เลือดออก 2 + เหน็บชา 2)
// ============================================================
const lazyRequire = require("../server/lazyRequire")(require);
const PassiveSeal = require("../server/passiveSeal");
const Board = require("../server/board");
const boxOf = (u) => lazyRequire("../server/phases/action").boxOf(u);
const matchOf = () => lazyRequire("../server/match");
const eng = () => lazyRequire("../server/engine").engine; // ฮุคที่ไม่ได้ engine (skillCost)

const ID = "bamboo_kim";
const DIR = "/characters/bamboo_kim";
const IMG = {
  base: `${DIR}/kim.webp`,
  basic: `${DIR}/skill1.webp`,
  draw: `${DIR}/draw.webp`,
  pin: `${DIR}/acupuncture.webp`,
  secondary: `${DIR}/skill2.webp`,
  ult: `${DIR}/skill3.webp`,
  idle: `${DIR}/idle.webp`, // แผ่นเฟรมยืน 20 เฟรม 10 fps (จาก gif ของผู้ใช้)
  hit: `${DIR}/hit.webp`,
  atk: `${DIR}/counter.webp`,
  move: `${DIR}/move.webp`,
};
const IDLE = { frames: 20, fps: 10, scale: 0.8 }; // scale = ขนาดหมากบนกระดาน (1 = สูง 1.55 ช่อง · ผู้ใช้ว่าตัวใหญ่ไป 2026-12-03)
// เสียงผู้ใช้: kim_attack / kim_skill / kim_counter · เสียงเสริม Mixkit (Free License — ผู้ใช้อนุญาต 2026-12-03): sfx/*.mp3
const SFX = {
  attack: "kim_attack", skill: "kim_skill", counter: "kim_counter",
  dash: "kim_dash", dice: "kim_dice", coin: "kim_coin", draw: "kim_draw", pin: "kim_pin", flay: "kim_flay", bones: "kim_bones",
};
const FX = "kimFx"; // socket event → client/src/board/kimFx.js
// จังหวะฉาก (วินาที) — ตรงกับ KIM_FX ใน kimFx.js: ลูกเต๋ากลิ้ง → ง้าง → ฟันโดน
const BEAT = { dice: 0.75, swing: 0.32 };
const MUSIC = "kim_theme";

const HP = 13, ARMOR = 2, ATK = 2;
const POISE = { max: 50, gainStart: 2, gainMax: 8, perBasic: 2, critPerUnit: 1.8, critLoss: 7 };
const LAST = { critBonusPct: 25, sp: 1, secondaryCut: 1 };
const DRAIN = { every: 3, min: 4, max: 12 };
const YIELD = { poise: 30 };
const COIN = { dice: 3, sp: 1, armor: 1, poise: 3 };
const DASH = { len: 4, stepMs: 70 };
const FORMS = {
  draw: { key: "draw", name: "ชักดาบ", cost: 2, cd: 3, poise: 5, win: { poise: 3, bleed: 3, bonus: 0 }, lose: { poise: 2, bleed: 1, bonus: -1 } },
  pin: { key: "pin", name: "แทงหมุด", cost: 3, cd: 3, poise: 7, win: { poise: 2, bleed: 2, bonus: 0 }, lose: { poise: 0, bleed: 1, bonus: -1 } },
};
const OVER = { name: "ฟาดฟันลง", cost: 5, cd: 3, poise: 8, bleed: 2, reach: 2 };
const ULT = {
  name: "เฉือนเนื้อหนังมังสาของตนเพื่อผ่าอัฐิศัตรู", cost: 6, cd: 5, markTurns: 2, markPct: 2, markMax: 80, diceCut: 2,
  win: { name: "เฉือนเนื้อหนังมังสาของตน", poise: 5, fragile: 4 },
  lose: { name: "ผ่าอัฐิศัตรู", poise: 4, bonus: 1, bleed: 2, numb: 2 },
};
// กรอบ 5×5 รอบตัว (ไม่รวมช่องตัวเอง — เลือกตัวเองผ่าน area.self)
const CELLS_5X5 = [];
for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx || dy) CELLS_5X5.push([dx, dy]);

const isMe = (p) => !!p && p.characterId === ID && (!p.summon || p.summon.full);
const round = () => matchOf().roundNumber || 0;
const cdLeft = (ready, r) => Math.max(0, (ready || 0) - r);
const passiveOn = (p) => PassiveSeal.on(p);
// สุ่มลูกเต๋า/เหรียญผ่านตัวกลาง (เทสต์แทนค่าได้)
const DICE = { d20: () => 1 + Math.floor(Math.random() * 20), heads: () => Math.random() < 0.5 };
const d20 = () => DICE.d20();
const fresh = () => ({
  poise: 0, basicUses: 0, coin: DICE.heads() ? "heads" : "tails", coinPending: true,
  ready: { draw: 0, pin: 0, secondary: 0, ultimate: 0 },
  stance: null, clash: null, counterQ: null, flowQueued: false,
  mark: null, markRoll: null,
  yieldUsed: false, floorRound: -1, firstRound: -1, freeUlt: false, snap: null,
  ls: null, ticks: 0, lastAt: 0,
});
function st(p) { return p.kim || (p.kim = fresh()); }

// ---------- Poise / เหรียญ / ลูกเต๋า ----------
function addPoise(engine, p, n, why) {
  if (!n) return 0;
  const s = st(p), before = s.poise;
  s.poise = Math.max(0, Math.min(POISE.max, before + n));
  const got = s.poise - before;
  if (got && why) engine.log(`🗡️ ${p.name} ${why} — Poise ${got > 0 ? "+" : ""}${got} (${s.poise})`);
  return got;
}
function poiseGain(p) { return Math.min(POISE.gainMax, POISE.gainStart + Math.floor(st(p).basicUses / POISE.perBasic)); }
function fx(engine, p, kind, extra) {
  engine.boardFx(FX, { kind, id: p.id, color: engine.colorOf(p), ...(p.pos ? { at: { ...p.pos } } : {}), size: engine.sizeOf ? engine.sizeOf(p) : 1, ...extra });
}
function flipCoin(engine, p) {
  if (!passiveOn(p)) return;
  const s = st(p);
  s.coin = DICE.heads() ? "heads" : "tails";
  fx(engine, p, "coin", { face: s.coin });
  engine.sfx(SFX.coin);
  coinEffect(engine, p);
}
function coinEffect(engine, p) {
  const s = st(p);
  if (s.coin === "heads") {
    const before = p.skillPoints || 0;
    engine.addSkill(p, COIN.sp, "passive");
    engine.log(`🪙 ${p.name} Roll & Roll — หัว · แต้มสกิล +${(p.skillPoints || 0) - before} · ลูกเต๋า +${COIN.dice}`);
  } else {
    const got = engine.healArmor(p, COIN.armor) || 0;
    engine.log(`🪙 ${p.name} Roll & Roll — ก้อย · เกราะ +${got}`);
    addPoise(engine, p, COIN.poise, "Roll & Roll");
  }
}
const diceBonus = (p) => (passiveOn(p) && st(p).coin === "heads" ? COIN.dice : 0);
// ทอยแข่ง → { win, me, foe } · เสมอทอยใหม่ทั้งคู่
function clash(engine, p, foe, mod = 0) {
  let me = 0, them = 0;
  for (let i = 0; i < 60; i++) {
    me = d20() + mod;
    them = d20();
    if (me !== them) break;
  }
  if (me === them) me += 1; // กันวนไม่จบ (โอกาสเกือบศูนย์)
  const win = me > them;
  engine.log(`🎲 ${p.name} ${me} : ${them} ${foe.name} — ${win ? "ชนะ" : "แพ้"}`);
  if (win && passiveOn(p)) cleanseOne(engine, p);
  return { win, me, foe: them };
}
// ลูกเต๋า 2 ลูกเหนือหัว Kim กับคู่ทอย (ภาพบนกระดาน) + เสียงลูกเต๋า
function showDice(engine, p, t, res) {
  fx(engine, p, "dice", { to: t.pos ? { ...t.pos } : null, targetId: t.id, me: res.me, foe: res.foe, win: res.win });
  engine.sfx(SFX.dice);
}
// ง้าง (ภาพ + เสียงท่า) → พัก BEAT.swing → fn ลงผล
function swingThen(engine, p, t, move, fn) {
  if (!t || !t.alive || !t.pos || !p.alive) return;
  fx(engine, p, "swing", { move, to: { ...t.pos }, targetId: t.id });
  engine.sfx(SFX[move] || SFX.draw);
  engine.skillBeat(BEAT.swing, () => engine.withEffectSource(p, fn));
}
// ทอย → ลูกเต๋าค้างให้เห็น → ฟัน
function duel(engine, p, t, mod, decide) {
  const res = clash(engine, p, t, mod);
  showDice(engine, p, t, res);
  engine.skillBeat(BEAT.dice, () => engine.withEffectSource(p, () => decide(res)));
  return res;
}
// ลบดีบัฟสุ่ม 1 อย่าง 1 ขั้น (เทิร์น/สแตคลด 1)
function cleanseOne(engine, p) {
  const keys = engine.BASIC_DEBUFF_CLEAR.concat(engine.SOFT_DEBUFF_STEP).filter((k) => ((p.statuses && p.statuses[k]) || 0) > 0);
  if (!keys.length) return;
  const k = keys[Math.floor(Math.random() * keys.length)];
  p.statuses[k]--;
  if (p.statuses[k] <= 0) { delete p.statuses[k]; if (p.statusAmt) delete p.statusAmt[k]; }
  engine.log(`🪙 ${p.name} ชนะลูกเต๋า — ดีบัฟลด 1 ขั้น (${k})`);
}

// ---------- เหลือศัตรูคนเดียว ----------
function enemiesLeft(engine, p) {
  return Object.values(engine.players).filter((u) => u && u.alive && (!u.summon || lazyRequire("../server/pveMode").isPveMob(u)) && u.id !== p.id && !engine.sameTeam(p, u)).length;
}
function lastStand(engine, p) { return isMe(p) && p.alive && passiveOn(p) && enemiesLeft(engine, p) === 1; }

// ---------- คริของ Kim (Poise 1.8%/หน่วย + คริสนาม) ----------
const poiseCrit = (p) => (!passiveOn(p) ? 0 : Math.round(st(p).poise * POISE.critPerUnit * 10) / 10);
function critPctOf(engine, p) { return poiseCrit(p) + (engine.critBonusFor ? engine.critBonusFor(p) : 0); }
function rollCrit(engine, p) { return Math.random() * 100 < critPctOf(engine, p); }
// ติดคริทุกครั้ง (ตีปกติ/สกิล) = Poise −7
function critSpend(engine, p) { if (passiveOn(p)) addPoise(engine, p, -POISE.critLoss, "คริติคอล"); }
// เหลือศัตรูคนเดียว: คริติด = 25% ดาเมจ +1 (ลงเพิ่มหลังผล)
function critExtra(engine, p, t) {
  if (!lastStand(engine, p) || !t.alive || Math.random() * 100 >= LAST.critBonusPct) return;
  engine.dealMixed(t, 1, false);
  engine.log(`🗡️ ${p.name} วิชาดาบแห่งมาตุภูมิ — คริติคอล +1 → ${t.name}`);
  if (t.alive && t.hp <= 0) engine.instantDeath(t);
  if (!t.alive) t.pos = null;
}
function slash(engine, p, t, name, { bonus = 0, pierce = false, sure = true, move = "draw", sound = SFX.skill } = {}) {
  if (!t || !t.alive || !t.pos || !p.alive) return null;
  const crit = rollCrit(engine, p);
  const at = { ...t.pos };
  const res = engine.skillStrike(p, t, name, { sure, bonus, pierce, critMult: crit ? 2 : 0 });
  fx(engine, p, "impact", { move, to: at, targetId: t.id, dmg: res ? res.dmg | 0 : 0, dodge: !!(res && (res.dodge || res.blocked)), crit: !!crit, kill: !!(res && res.kill) });
  if (!res || res.dodge || res.blocked) return res;
  engine.sfx(sound);
  if (crit) {
    if (t.alive) critExtra(engine, p, t);
    critSpend(engine, p);
  }
  return res;
}

// ---------- ท่าพุ่ง 4×1 (พื้นฐาน / ท่าไม้ตาย) ----------
function foe(engine, p, u) { return !!u && u.alive && u.id !== p.id && !engine.sameTeam(p, u); }
function planDash(engine, p, dir, name) {
  const tiles = engine.chargeTiles(p, dir, DASH.len);
  const path = [{ ...p.pos }];
  let hit = null;
  for (const c of tiles) {
    if (c.obstacle || c.shop) break;
    const u = c.unitId ? engine.players[c.unitId] : null;
    if (u) {
      if (foe(engine, p, u) && !hit) {
        if (!engine.withEffectSource(p, () => engine.skillDodge(p, u, name))) { hit = u; break; }
        continue; // หลบได้ = พุ่งผ่าน (ลงช่องนี้ไม่ได้)
      }
      break; // เพื่อน / คนที่สอง = หยุดหน้า
    }
    path.push({ x: c.x, y: c.y });
  }
  // ช่องลง = ช่องว่างล่าสุดที่ไปถึง (ผ่านคนที่หลบได้ แต่ไม่ลงทับ)
  const land = [...path].reverse().find((c, i) => i === path.length - 1 || engine.tileFree(c.x, c.y, p.id)) || path[0];
  return { tiles, path, land, hit };
}
function dash(engine, p, dir, name, after) {
  const from = { ...p.pos };
  const plan = planDash(engine, p, dir, name);
  if (plan.land.x !== from.x || plan.land.y !== from.y) {
    engine.rebaseMove(p);
    p.pos = { ...plan.land };
  }
  engine.setDash({ id: p.id, path: plan.path });
  if (plan.path.length > 1) engine.sfx(SFX.dash);
  const reached = plan.tiles.slice(0, Math.max(0, plan.path.length - 1) + (plan.hit ? 1 : 0));
  engine.hitArea(p, reached.map((c) => ({ x: c.x, y: c.y })), plan.hit ? [plan.hit.id] : []);
  const secs = Math.max(0.35, (plan.path.length - 1) * DASH.stepMs / 1000 + 0.25);
  engine.skillBeat(secs, () => {
    const t = plan.hit;
    if (!t || !t.alive || !t.pos || !p.alive) return;
    engine.withEffectSource(p, () => after(t));
  });
}

function castBasic(engine, p, form, dir) {
  const f = FORMS[form] || FORMS.draw, s = st(p), r = engine.roundNumber;
  s.ready[f.key] = r + f.cd + 1;
  s.basicUses += 1;
  flipCoin(engine, p);
  addPoise(engine, p, f.poise, f.name);
  dash(engine, p, dir, f.name, (t) => duel(engine, p, t, diceBonus(p), (res) => {
    const o = res.win ? f.win : f.lose;
    swingThen(engine, p, t, f.key, () => {
      const hit = slash(engine, p, t, f.name, { bonus: o.bonus, move: f.key });
      addPoise(engine, p, o.poise, f.name);
      if (hit && !hit.dodge && !hit.blocked && t.alive && o.bleed) engine.applyBleed(t, o.bleed);
    });
  }));
  return ` — ${f.name}`;
}

function castUlt(engine, p, dir) {
  const s = st(p), r = engine.roundNumber;
  s.ready.ultimate = r + ULT.cd + 1;
  if (s.freeUlt) s.freeUlt = false;
  flipCoin(engine, p);
  s.mark = { until: r + ULT.markTurns - 1, at: engine.severStamp() };
  fx(engine, p, "mark");
  engine.log(`🗡️ ${p.name} Mark Yield My Flesh (${ULT.markTurns} เทิร์น · ${markPct(p)}%)`);
  dash(engine, p, dir, ULT.name, (t) => {
    const mod = diceBonus(p) - Math.floor(st(p).poise / ULT.diceCut);
    duel(engine, p, t, mod, (res) => {
      if (res.win) {
        swingThen(engine, p, t, "flay", () => {
          const hit = slash(engine, p, t, ULT.win.name, { move: "flay" });
          addPoise(engine, p, ULT.win.poise, ULT.win.name);
          if (hit && !hit.dodge && !hit.blocked && t.alive) engine.applyDebuff(t, "fragile", 1, ULT.win.fragile);
        });
      } else {
        swingThen(engine, p, t, "bones", () => {
          const hit = slash(engine, p, t, ULT.lose.name, { bonus: ULT.lose.bonus, move: "bones" });
          addPoise(engine, p, ULT.lose.poise, ULT.lose.name);
          if (hit && !hit.dodge && !hit.blocked && t.alive) {
            engine.applyBleed(t, ULT.lose.bleed);
            if (t.alive) engine.applyDebuff(t, "numb", null, ULT.lose.numb);
          }
        });
      }
    });
  });
  return "";
}
const markOn = (p) => !!(isMe(p) && st(p).mark && round() <= st(p).mark.until);
const markPct = (p) => Math.min(ULT.markMax, st(p).poise * ULT.markPct);

// ---------- ฟาดฟันลง (ตั้งท่า) ----------
function inTurn() {
  const m = matchOf();
  return !!m.mobPhase || (!!m.actorId && ["ACTION", "ATTACKING", "CUTSCENE"].includes(m.gameState)); // mobPhase = ตามอนสนาม Eos
}
// ตั้งท่าคุ้ม u อยู่ไหม และผู้โจมตีเป็นศัตรูของ Kim
function guards(engine, q, u, attacker) {
  const s = isMe(q) && q.alive && q.pos ? st(q) : null;
  if (!s || !s.stance || s.stance.ward !== u.id || !attacker || attacker.id === q.id || attacker.id === u.id) return false;
  return !engine.sameTeam(attacker, q);
}
// ทอยแข่งกับผู้โจมตีครั้งแรก → ชนะ = กันการโจมตีทั้งก้อน (การกระทำเดียวกันกันต่อ) + คิวพุ่งไปฟัน
function stanceClash(engine, q, u, attacker) {
  const s = st(q);
  if (s.clash && s.clash.seq === engine.cmdSeq && s.clash.by === attacker.id && s.clash.ward === u.id) return s.clash.win;
  if (!guards(engine, q, u, attacker)) return false;
  s.stance = null;
  const res = clash(engine, q, attacker, diceBonus(q));
  s.clash = { seq: engine.cmdSeq, by: attacker.id, ward: u.id, win: res.win };
  showDice(engine, q, attacker, res);
  if (res.win) {
    s.counterQ = { by: attacker.id };
    queueFlow(engine, q);
  }
  return res.win;
}
function queueFlow(engine, p) {
  const s = st(p);
  if (s.flowQueued) return;
  s.flowQueued = true;
  engine.deferAfterCutscene(() => settle(engine, p));
  engine.wantFlow();
}
function settle(engine, p) {
  const s = st(p);
  if (matchOf().skillBeats.length) { engine.skillBeat(0.05, () => settle(engine, p)); return; }
  s.flowQueued = false;
  const c = s.counterQ;
  s.counterQ = null;
  const t = c && engine.players[c.by];
  if (!p.alive || !p.pos || !t || !t.alive || !t.pos) return;
  engine.withEffectSource(p, () => {
    const to = counterSpot(engine, p, t);
    if (to) {
      const from = { ...p.pos };
      p.pos = { ...to };
      engine.setDash({ id: p.id, path: [from, { ...to }] });
      engine.sfx(SFX.dash);
    }
    engine.skillBeat(to ? 0.4 : 0.1, () => engine.withEffectSource(p, () => swingThen(engine, p, t, "over", () => counterSlash(engine, p, t))));
  });
}
function counterSpot(engine, p, t) {
  if (Board.dist(boxOf(p), boxOf(t)) <= 1) return null;
  const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => ({ x: Board.wx ? Board.wx(t.pos.x + dx) : t.pos.x + dx, y: t.pos.y + dy }))
    .filter((c) => engine.tileFree(c.x, c.y, p.id));
  const far = (c) => Math.abs(Board.wdx ? Board.wdx(p.pos.x, c.x) : c.x - p.pos.x) + Math.abs(c.y - p.pos.y);
  opts.sort((a, b) => far(a) - far(b));
  return opts[0] || null;
}
function counterSlash(engine, p, t) {
  if (!p.alive || !t.alive || !t.pos) return;
  const hit = slash(engine, p, t, OVER.name, { sure: false, move: "over", sound: SFX.counter });
  if (hit && !hit.dodge && !hit.blocked && t.alive) engine.applyBleed(t, OVER.bleed);
}

// ---------- ข้อมูลให้ client ----------
function pub(engine, p) {
  const s = st(p), r = engine.roundNumber;
  return {
    poise: s.poise, max: POISE.max, gain: poiseGain(p), coin: s.coin,
    stance: s.stance ? s.stance.ward : null,
    mark: markOn(p) ? { left: Math.max(1, s.mark.until - r + 1), pct: markPct(p) } : null,
    last: lastStand(engine, p), yieldUsed: !!s.yieldUsed, freeUlt: !!s.freeUlt,
    standee: IMG.idle, frames: IDLE.frames, fps: IDLE.fps, scale: IDLE.scale, poses: { hit: IMG.hit, atk: IMG.atk, move: IMG.move },
  };
}

module.exports = {
  id: ID,
  IMG, SFX, MUSIC, DICE, POISE, LAST, DRAIN, YIELD, COIN, FORMS, OVER, ULT, CELLS_5X5,
  isMe, clash, poiseGain, lastStand,

  // ธาตุ (ผู้ใช้อนุมัติร่าง 2026-12-07 "ใส่ธาตุให้ครบ"): ชักดาบ = ลม 🌪️ (Kim แรงอยู่แล้ว — ท่าเดียว)
  skillElement(engine, p, tier, opts = {}) { return isMe(p) && tier === "basic" && (FORMS[opts && opts.form] || FORMS.draw).key === "draw" ? "wind" : null; },
  resetCombat(p) { p.kim = isMe(p) ? fresh() : null; },
  maxHp(p) { return isMe(p) ? HP : undefined; },
  maxArmor(p, base) { return isMe(p) ? ARMOR : base; },
  attackBaseOverride(engine, attacker) { return isMe(attacker) ? ATK : 1; },
  critPct(p) { return isMe(p) ? poiseCrit(p) : 0; },
  attackSound(p) { return isMe(p) ? SFX.attack : undefined; },

  // ---------- ต้นเทิร์น: เหรียญเริ่มเกม · Poise +N · ทุก 3 เทิร์น Poise −4–12 · เหลือศัตรูคนเดียว แต้มสกิล +1 ----------
  //  นับต้นเทิร์นของ Kim เอง (s.ticks) ไม่ใช่เลขเทิร์นของแมตช์ — Echo สวมร่างกลางเกม/ฟื้นใน Eos เริ่มนับใหม่
  onRoundStartTick(engine, p) {
    if (!isMe(p) || !p.alive) return;
    const s = st(p);
    if (!passiveOn(p)) return;
    if (s.coinPending) { s.coinPending = false; coinEffect(engine, p); }
    addPoise(engine, p, poiseGain(p), "วิชาดาบแห่งมาตุภูมิ");
    s.ticks = (s.ticks || 0) + 1;
    if (s.ticks % DRAIN.every === 0) {
      const n = DRAIN.min + Math.floor(Math.random() * (DRAIN.max - DRAIN.min + 1));
      addPoise(engine, p, -n, "วิชาดาบแห่งมาตุภูมิ");
    }
    if (lastStand(engine, p)) {
      const before = p.skillPoints || 0;
      engine.addSkill(p, LAST.sp, "passive");
      if ((p.skillPoints || 0) > before) engine.log(`🗡️ ${p.name} วิชาดาบแห่งมาตุภูมิ — แต้มสกิล +${(p.skillPoints || 0) - before}`);
    }
  },
  onActorStart(engine, p) {
    if (!isMe(p)) return;
    const s = st(p);
    if (s.stance) { s.stance = null; engine.log(`🗡️ ${p.name} ${OVER.name} — หมดท่า`); }
  },
  skillMusic(engine, p) {
    if (!lastStand(engine, p)) return null;
    const s = st(p);
    if (!s.lastAt) s.lastAt = Date.now();
    return { music: MUSIC, at: s.lastAt };
  },

  // ---------- ดูดเลือด 50% (ปัดขึ้น · ต่อการกระทำ) ----------
  onDamageDealt(engine, src, victim) {
    if (!isMe(src) || !src.alive || !victim || victim.id === src.id || !passiveOn(src)) return;
    const s = st(src), seq = engine.cmdSeq;
    if (!s.ls || s.ls.seq !== seq || s.ls.round !== engine.roundNumber) s.ls = { seq, round: engine.roundNumber, n: 0, healed: 0 };
    s.ls.n += 1;
    const want = Math.ceil(s.ls.n / 2);
    if (want > s.ls.healed) {
      s.ls.healed = want;
      engine.healHp(src, 1);
    }
  },
  // คริติดจากตีปกติ: เหลือศัตรูคนเดียว = 25% ดาเมจ +1 · Poise −7
  onStrikeResolved(engine, attacker, target, res) {
    if (!isMe(attacker) || !res || !res.crit || !target) return;
    critExtra(engine, attacker, target);
    critSpend(engine, attacker);
  },

  // ---------- ดาเมจเข้า: Mark (เหลือ 1) · จุดคืนเลือดของติดตัว 2 ----------
  //  ตั้งท่าฟาดฟันลงใช้ blocksAttack/shieldsFrom (combat.adjustIncomingDamage เรียก attackBlocked กับทุกดาเมจจากศัตรูแล้ว)
  adjustIncomingDamage(engine, p, n) {
    if (!isMe(p) || !(n > 0) || !p.alive) return n;
    const s = st(p), seq = engine.cmdSeq;
    if (!s.snap || s.snap.seq !== seq || s.snap.round !== engine.roundNumber) s.snap = { seq, round: engine.roundNumber, hp: p.hp, armor: p.armor };
    if (n > 1 && markOn(p)) {
      if (!s.markRoll || s.markRoll.seq !== seq) s.markRoll = { seq, ok: Math.random() * 100 < markPct(p) };
      if (s.markRoll.ok) { engine.log(`🗡️ ${p.name} Mark Yield My Flesh — ความเสียหาย ${n} → 1`); return 1; }
    }
    return n;
  },
  blocksAttack(engine, p, attacker) {
    if (!isMe(p) || !attacker || p._statusDamage || !inTurn()) return null;
    return stanceClash(engine, p, p, attacker) ? { name: OVER.name, img: IMG.secondary } : null;
  },
  shieldsFrom(engine, u, attacker) {
    if (!attacker || !u || u._statusDamage || !inTurn()) return null;
    for (const q of Object.values(engine.players)) {
      if (!isMe(q) || q.id === u.id) continue;
      const s = st(q);
      const done = s.clash && s.clash.seq === engine.cmdSeq && s.clash.by === attacker.id && s.clash.ward === u.id;
      if (!done && !guards(engine, q, u, attacker)) continue;
      if (stanceClash(engine, q, u, attacker)) return { name: OVER.name, img: IMG.secondary };
    }
    return null;
  },

  // ---------- ติดตัว 2: Yield My Flesh to Claim Their Bones ----------
  preventDeath(engine, p) {
    if (!isMe(p)) return false;
    const s = st(p), r = engine.roundNumber;
    if (s.floorRound === r) { p.hp = 1; return true; }
    if (s.yieldUsed || !passiveOn(p)) return false;
    s.yieldUsed = true;
    s.floorRound = r;
    const snap = s.snap && s.snap.round === r && s.snap.seq === engine.cmdSeq ? s.snap : null;
    p.hp = Math.max(1, snap ? snap.hp : 1);
    if (snap) p.armor = Math.max(p.armor || 0, snap.armor || 0);
    s.ready.ultimate = 0;
    s.freeUlt = true;
    if (s.poise >= YIELD.poise) s.firstRound = r + 1;
    engine.log(`🩸 ${p.name} Yield My Flesh to Claim Their Bones — ยกเลิกความเสียหาย · HP ไม่ต่ำกว่า 1 เทิร์นนี้${s.firstRound === r + 1 ? " · เทิร์นหน้าเดินก่อน (ไม่รับการ์ด)" : ""}`);
    return true;
  },
  orderFirst(p) { return isMe(p) && p.alive && st(p).firstRound === round(); },
  blocksTakeCard(p) { return isMe(p) && st(p).firstRound === round(); },

  // ---------- สกิล ----------
  skillPub(p, tier) {
    if (!isMe(p) || tier !== "basic") return null;
    const s = st(p), r = round();
    const choice = (f) => {
      const cd = cdLeft(s.ready[f.key], r);
      return {
        key: f.key, name: f.name, img: f.key === "pin" ? IMG.pin : IMG.draw, cost: f.cost, cd, locked: cd > 0,
        area: { kind: "line", len: DASH.len, width: 1, hostile: true },
        desc: `${f.cost} แต้ม · คูลดาวน์ ${f.cd} เทิร์น · Poise +${f.poise} · พุ่ง 4×1 ชนศัตรูคนแรกแล้วทอยลูกเต๋า 20 หน้าแข่ง — ชนะ: ดาเมจตามพลังโจมตี · Poise +${f.win.poise} · เลือดออก ${f.win.bleed} เทิร์น / แพ้: ดาเมจตามพลังโจมตี −1${f.lose.poise ? ` · Poise +${f.lose.poise}` : ""} · เลือดออก ${f.lose.bleed} เทิร์น`,
      };
    };
    return { choices: [choice(FORMS.draw), choice(FORMS.pin)] };
  },
  skillCost(p, tier, base, opts = {}) {
    if (!isMe(p)) return base;
    if (tier === "basic") return (FORMS[opts.form] || FORMS.draw).cost;
    if (tier === "secondary") return Math.max(0, base - (lastStand(eng(), p) ? LAST.secondaryCut : 0));
    if (tier === "ultimate" && st(p).freeUlt) return 0;
    return base;
  },
  skillFree(p, tier) { return isMe(p) && tier === "ultimate" && !!st(p).freeUlt; },
  skillLocks(engine, p) {
    if (!isMe(p)) return undefined;
    const s = st(p), r = engine.roundNumber;
    const sec = cdLeft(s.ready.secondary, r), ult = cdLeft(s.ready.ultimate, r);
    const bd = Math.min(cdLeft(s.ready.draw, r), cdLeft(s.ready.pin, r));
    return {
      basic: { cd: bd, locked: bd > 0 },
      secondary: { cd: sec, locked: sec > 0 || !!s.stance },
      ultimate: { cd: ult, locked: ult > 0 },
    };
  },
  canUseSkill(engine, p, tier, targets, opts = {}) {
    if (!isMe(p)) return true;
    const s = st(p), r = engine.roundNumber;
    if (!p.pos) return false;
    if (tier === "basic") return cdLeft(s.ready[(FORMS[opts.form] || FORMS.draw).key], r) === 0;
    if (tier === "secondary") {
      if (cdLeft(s.ready.secondary, r) > 0 || s.stance) return false;
      const t = engine.players[(targets || [])[0]];
      if (t && engine.teamModeActive() && t.id !== p.id && !engine.sameTeam(p, t)) return false; // โหมดทีม: ตัวเอง/เพื่อนร่วมทีมเท่านั้น
      return !!t && t.alive && (t.id === p.id || !(t.summon && !t.summon.controlled));
    }
    if (tier === "ultimate") return cdLeft(s.ready.ultimate, r) === 0;
    return false;
  },
  ownsAreaHit(p, tier) { return isMe(p) && (tier === "basic" || tier === "ultimate"); },
  applyInstantSkill(engine, p, tier, targets, opts = {}) {
    if (!isMe(p) || !p.pos) return "";
    const s = st(p), r = engine.roundNumber;
    if (tier === "basic") return castBasic(engine, p, opts.form, opts.dir);
    if (tier === "secondary") {
      const t = engine.players[targets[0]];
      s.ready.secondary = r + OVER.cd + 1;
      flipCoin(engine, p);
      addPoise(engine, p, OVER.poise, OVER.name);
      s.stance = { ward: t.id, at: engine.severStamp() };
      fx(engine, p, "stance", { to: t.pos ? { ...t.pos } : null, targetId: t.id });
      engine.log(`🗡️ ${p.name} ${OVER.name} → ${t.id === p.id ? "ตัวเอง" : t.name}`);
      return "";
    }
    if (tier === "ultimate") return castUlt(engine, p, opts.dir);
    return "";
  },
  skillSound() { return null; }, // เสียงสกิลเล่นตอนฟันโดน (kim_skill / kim_counter)

  // ---------- จังหวะเทิร์น ----------
  onEndTurn(engine) {
    for (const p of Object.values(engine.players)) {
      if (!isMe(p) || !p.kim) continue;
      const s = st(p);
      if (s.mark && engine.roundNumber > s.mark.until) s.mark = null; // เทิร์นสุดท้ายคุ้มถึงตามอน Eos (หมดเองจาก markOn เมื่อขึ้นเทิร์นใหม่)
    }
  },
  onDeath(engine, dead) {
    if (!isMe(dead)) return;
    const s = st(dead);
    s.stance = null; s.counterQ = null; s.mark = null;
  },
  severables(engine, p) {
    if (!isMe(p) || !p.alive) return [];
    const s = st(p), out = [];
    if (s.stance) out.push({ key: "stance", label: OVER.name, at: s.stance.at, cancel: () => { s.stance = null; } });
    if (markOn(p)) out.push({ key: "mark", label: "Mark Yield My Flesh", at: s.mark.at, cancel: () => { s.mark = null; } });
    return out;
  },
  kimState(engine, p) { return isMe(p) ? pub(engine, p) : undefined; },
};
