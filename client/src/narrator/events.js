// จังหวะที่เจ้าหญิง Echo พูด — ดูจาก state ที่ server ส่งมาอยู่แล้ว (ไม่มีอะไรฝั่ง server) · ไฟล์นี้ไม่แตะ DOM/เสียง (เทสต์ได้)
//  ผู้ใช้สั่ง 2026-12-17: ให้เธอสร้างความบันเทิง ไม่ใช่แค่ประกาศ → แซวเรื่องที่เพิ่งเกิด (คริ/หลบ/ปัด/ไพ่แตก/เลือดน้อย/คิดนาน) + ชวนคุยตอนเงียบ
//  เข้ามากลางแมตช์ (รีเฟรช/ผู้ชม) = จำสภาพตอนนั้นไว้ ไม่ย้อนพูดเรื่องที่เกิดไปแล้ว
//  ข้อมูลลับ: พูดถึงใครได้ต่อเมื่อเครื่องนี้มองเห็นเขาอยู่ (มีตำแหน่งบนกระดาน) — คนล่องหน/ในพุ่ม = เงียบ
import { rosterAlive, sideOf } from "../duo.js";
import { isMatchPhase } from "../audioPolicy.js";

const isEcho = (p) => (p.character && p.character.id) === "echo" || p.characterId === "echo";
const CLOSE_HP = 2, BIG_DMG = 5, RICH = 40, LONG_FROM = 18, LONG_EVERY = 8;
// ลำดับความสำคัญ: 1 คุยเล่น · 2 แซว · 3 สนาม · 4 ล้ม/ฟื้น · 5 เปิดแมตช์/เดินทาง · 6 สองคนสุดท้าย · 7 จบเกม
const RANK = {
  chat: 1, slow: 1, rich: 1, longGame: 1, offline: 1, back: 1,
  turn: 1, buy: 1, heal: 1, order: 1, hit: 2, skill: 2,
  crit: 2, bigHit: 2, dodge: 2, parry: 2, zeroHit: 2, lowHp: 2, card21: 2, bust: 2, joker: 2,
  night: 3, day: 3, shop: 3, weather: 3, whale: 3, eosBoss: 3,
  firstDeath: 4, death: 4, multiDeath: 4, killStreak: 4, revive: 4, lastTwo: 6, draw: 7,
};
export const rankOf = (kind) => RANK[kind] || (/^(win|lose)/.test(kind) ? 7 : /^(start|region)/.test(kind) ? 5 : 0);
// ผู้ใช้ 2026-12-17: ขึ้นตาผู้เล่น = พูด 1 ครั้ง แล้วเว้นอย่างน้อย 30 วิ (ในตาเดียวกันพูดรัวไป)
//  เรื่องที่เกิดระหว่างช่วงเว้น (คริ/หลบ/ไพ่แตก/กลางคืน…) เก็บเรื่องเด่นสุดไว้พูดแทนคำทักตอนขึ้นตาถัดไป · เรื่องใหญ่ (ล้ม/เปลี่ยนด่าน/จบเกม) พูดได้เลย
export const GAP_MS = 30000;
const SAVE_MS = 45000; // เรื่องที่เก็บไว้เก่ากว่านี้ = ไม่พูดแล้ว
// แซวเรื่องเดิมซ้ำได้อีกหลังผ่านไปกี่เทิร์น
const COOL = { zeroHit: 1, rich: 6, shop: 4, weather: 3, day: 1, longGame: LONG_EVERY, order: 2 };

export function createNarrator() {
  let m = null, sawPregame = false, matchNo = 0;
  let streak = { name: null, n: 0 };

  function winEvent(s) {
    if (s.gameMode === "eos") return { kind: s.winningTeamId ? "winEos" : "loseEos" };
    if (s.gameMode !== "ffa" && s.winningTeamId) { streak = { name: null, n: 0 }; return { kind: "winTeam", team: s.winningTeamId }; }
    const w = rosterAlive(s.players).find((p) => p.alive);
    if (!w || !w.name) { streak = { name: null, n: 0 }; return { kind: "draw" }; }
    streak = streak.name === w.name ? { name: w.name, n: streak.n + 1 } : { name: w.name, n: 1 };
    return { kind: streak.n >= 2 ? "winStreak" : Number.isFinite(w.hp) && w.hp > 0 && w.hp <= CLOSE_HP ? "winClose" : isEcho(w) ? "winEcho" : "win", name: w.name };
  }
  const startKind = (s, list) => s.gameMode === "eos" ? "startEos" : list.length === 1 ? "startSolo" : list.some(isEcho) ? "startEcho" : s.gameMode !== "ffa" ? "startTeam" : list.length === 2 ? "startDuel" : "start";
  const snap = (s, list) => ({
    area: s.journey ? s.journey.area : null, cycle: s.cycle, round: s.roundNumber,
    alive: new Set(list.filter((p) => p.alive).map((p) => p.id)), hp: new Map(list.map((p) => [p.id, p.hp])),
    on: new Set(list.filter((p) => p.connected !== false).map((p) => p.id)), gold: new Map(list.map((p) => [p.id, p.gold || 0])),
    skill: new Set(list.filter((p) => p.skillUsed).map((p) => p.id)), phase: s.gameState,
    atk: s.attack ? s.attack.id : null, card: s.cardFx ? s.cardFx.seq : 0,
    shops: (s.shops || []).map((x) => `${x.id}@${x.x},${x.y}`).join(), weather: !!(s.fodlan && s.fodlan.weather),
    whale: !!(s.fodlan && s.fodlan.board && s.fodlan.board.whale), boss: !!(s.fodlan && s.fodlan.board && s.fodlan.board.bossWarn),
  });

  // state ใหม่ + เวลา (ms) → { kind, seed, name?, foe?, team? } | null
  return function next(s, now = 0) {
    if (!s) { m = null; sawPregame = false; return null; }
    const over = s.gameState === "GAMEOVER";
    if (!over && !isMatchPhase(s.gameState)) { m = null; sawPregame = true; return null; }
    const list = rosterAlive(s.players);
    const cur = snap(s, list);
    const aliveN = cur.alive.size;
    if (!m) {
      const fresh = sawPregame && !over;
      sawPregame = false;
      matchNo++;
      m = { was: cur, seed: `${list.map((p) => `${p.id}${p.character ? p.character.id : ""}`).join()}|${matchNo}`, death: !fresh && aliveN < list.length, two: list.length < 3 || (!fresh && aliveN <= 2), over, kills: new Map(), cool: {}, last: now, turnKey: null, saved: null, actor: null, actorAt: now, long: LONG_FROM };
      return fresh ? speak({ kind: startKind(s, list) }, now, cur.round) : null;
    }
    const was = m.was;
    m.was = cur;
    if (s.gameState === "ACTION" && s.actorId !== m.actor) { m.actor = s.actorId; m.actorAt = now; }
    if (over) {
      if (m.over) return null;
      m.over = true;
      return speak(winEvent(s), now, cur.round);
    }
    const byId = new Map(list.map((p) => [p.id, p]));
    // ชื่อผู้เล่นเจ้าของตัวนั้น (ร่างแยก/มอนสเตอร์ = null) เฉพาะที่เครื่องนี้มองเห็น
    const nameOf = (id) => {
      const u = (s.players || []).find((p) => p.id === id), owner = u && !u.summon ? byId.get(sideOf(u)) : null;
      return owner && !s.masked && (u.pos || !u.alive || owner.id === s.youId) && owner.name ? owner.name : null;
    };
    const eos = s.gameMode === "eos", team = s.gameMode === "duo" || s.gameMode === "trio";
    const sides = new Set(list.filter((p) => p.alive).map((p) => (team ? p.teamId : p.id))).size;
    const out = [];
    // ---------- ล้ม / ฟื้น ----------
    const fell = list.filter((p) => !p.alive && was.alive.has(p.id)), rose = list.filter((p) => p.alive && was.alive.size && !was.alive.has(p.id) && was.hp.has(p.id));
    const a = s.attack && s.attack.id !== was.atk ? s.attack : null;
    if (fell.length) {
      const killer = a && a.kill && a.byId !== a.targetId ? nameOf(a.byId) : null;
      if (killer) m.kills.set(killer, (m.kills.get(killer) || 0) + fell.length);
      if (!eos && !m.two && aliveN === 2 && sides === 2) { m.two = true; m.death = true; out.push({ kind: "lastTwo" }); }
      else if (eos || sides > 1) {
        if (fell.length > 1) out.push({ kind: "multiDeath" });
        else if (!m.death) out.push({ kind: "firstDeath", name: fell[0].name });
        else if (killer && m.kills.get(killer) >= 2) out.push({ kind: "killStreak", name: killer });
        else out.push({ kind: "death", name: fell[0].name });
        m.death = true;
      }
    } else if (rose.length) out.push({ kind: "revive", name: rose[0].name });
    // ---------- สนาม ----------
    if (cur.area != null && was.area != null && cur.area !== was.area) out.push({ kind: `region${cur.area}` });
    else if (cur.cycle === "night" && was.cycle === "day") out.push({ kind: "night" });
    else if (cur.cycle === "day" && was.cycle === "night") out.push({ kind: "day" });
    if (cur.boss && !was.boss) out.push({ kind: "eosBoss" });
    if (cur.whale && !was.whale) out.push({ kind: "whale" });
    if (cur.weather && !was.weather) out.push({ kind: "weather" });
    if (cur.shops && cur.shops !== was.shops && cur.round > 1) out.push({ kind: "shop" });
    // ---------- แซวการตี / ไพ่ / เลือด ----------
    if (a && !a.kill) {
      const by = nameOf(a.byId), to = nameOf(a.targetId);
      if (by && to && by !== to) {
        if (a.parry) out.push({ kind: "parry", name: to, foe: by });
        else if (a.dodge) out.push({ kind: "dodge", name: to, foe: by });
        else if (a.crit && a.dmg > 0) out.push({ kind: "crit", name: by, foe: to });
        else if (a.dmg >= BIG_DMG) out.push({ kind: "bigHit", name: by, foe: to });
        else if (a.dmg === 0) out.push({ kind: "zeroHit", name: by, foe: to });
        else out.push({ kind: "hit", name: by, foe: to });
      }
    }
    if (s.cardFx && s.cardFx.seq !== was.card) {
      const kind = { 21: "card21", bust: "bust", joker: "joker" }[s.cardFx.kind], name = kind && nameOf(s.cardFx.id);
      if (name) out.push({ kind, name });
    }
    for (const p of list) {
      const h0 = was.hp.get(p.id), g0 = was.gold.get(p.id), name = p.alive ? nameOf(p.id) : null;
      if (!name) continue;
      if (Number.isFinite(p.hp) && Number.isFinite(h0) && p.hp > 0 && p.hp <= CLOSE_HP && h0 > CLOSE_HP) out.push({ kind: "lowHp", name });
      if ((p.gold || 0) >= RICH && g0 < RICH) out.push({ kind: "rich", name });
      if (cur.skill.has(p.id) && !was.skill.has(p.id)) out.push({ kind: "skill", name });
      if (Number.isFinite(p.hp) && Number.isFinite(h0) && p.hp >= h0 + 2) out.push({ kind: "heal", name });
      if (s.gameState === "ACTION" && s.actorId === p.id && (p.gold || 0) <= g0 - 3) out.push({ kind: "buy", name });
    }
    for (const p of list) {
      if (was.on.has(p.id) && !cur.on.has(p.id)) out.push({ kind: "offline", name: p.name });
      else if (!was.on.has(p.id) && cur.on.has(p.id)) out.push({ kind: "back", name: p.name });
    }
    // ---------- คุยเล่น ----------
    if (cur.round >= m.long && cur.round !== was.round) { m.long = cur.round + LONG_EVERY; out.push({ kind: "longGame" }); }
    if (!out.length) {
      const name = s.gameState === "ACTION" && s.actorId ? nameOf(s.actorId) : null;
      if (cur.phase === "ORDER" && was.phase !== "ORDER" && s.turnOrder && s.turnOrder.length > 1 && nameOf(s.turnOrder[0])) out.push({ kind: "order", name: nameOf(s.turnOrder[0]) });
      else if (now - m.last >= GAP_MS) out.push(name && now - m.actorAt >= GAP_MS && !m.slow ? { kind: "slow", name } : { kind: "chat" });
    }
    out.sort((x, y) => rankOf(y.kind) - rankOf(x.kind));
    // ขึ้นตาใหม่: เรื่องที่เพิ่งเกิด > เรื่องเด่นที่เก็บไว้ > ทักเจ้าของตา
    const key = s.gameState === "ACTION" && s.actorId ? `${cur.round}|${s.actorId}` : null;
    if (key && key !== m.turnKey) {
      m.turnKey = key; m.slow = false;
      const saved = m.saved && now - m.saved.at < SAVE_MS ? m.saved.ev : null, name = nameOf(s.actorId);
      m.saved = null;
      const ev = out.find((x) => rankOf(x.kind) >= 2) || saved || (name ? { kind: "turn", name } : { kind: "chat" });
      return speak(ev, now, cur.round, true);
    }
    for (const ev of out) {
      const r = speak(ev, now, cur.round);
      if (r) { if (ev.kind === "slow") m.slow = true; return r; }
      if (rankOf(ev.kind) >= 2 && (!m.saved || rankOf(ev.kind) >= rankOf(m.saved.ev.kind) || now - m.saved.at > SAVE_MS)) m.saved = { ev, at: now };
    }
    return null;
  };

  function speak(ev, now, round, turn = false) {
    const cool = COOL[ev.kind];
    if (!turn && rankOf(ev.kind) < 4 && now - m.last < GAP_MS) return null;
    if (cool && m.cool[ev.kind] != null && round - m.cool[ev.kind] < cool) return null;
    m.cool[ev.kind] = round;
    m.last = now;
    return { ...ev, seed: m.seed };
  }
}
