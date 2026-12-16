// ============================================================
//  ศาลของนารุโฮโดะ ริวอิจิ — ระบบกลาง (GRID_PLAN §7.38 · GAME_SYSTEM §62 · สัญญา .claude/plans/naruhodo-contract.md)
//   1. บันทึกเหตุการณ์ (match.courtLog) → หลักฐาน (p.naruhodo.evidence) / ข้อแก้ตัว (p.courtAlibi) / การเห็นของทุกคน (ev.seenBy)
//      ทำงานเฉพาะแมตช์ที่มีนารุโฮโดะ (รวม Echo สวมร่าง — characterId)
//   2. ศาล (match.court): พักทั้งเกมด้วยจังหวะแบบเปิดต่อกัน (engine.skillBeat open → cutscene.runSkillFlow · เฟส ATTACKING)
//      จบคดี = ไม่มีจังหวะถัดไป → กลับตาเดินของนารุโฮโดะด้วยเวลาที่เหลือ (pausePlayingForCutscene)
//   3. รอเดี๋ยว!!! (match.holdIt): แทรกตาศัตรูเป็นตาพิเศษ (TimeStop.interrupt kind "holdIt") 15 วิ เลือก เดิน 2 / เก็บหลักฐาน / คัดค้าน
//  บทพูดทั้งหมด: server/courtLines.js
// ============================================================
Object.assign(module.exports, {
  fresh, st, isNaru, active, who, actorOf, noteAct, noteMove, lastEventOf, addEvidence, noteEvidence, liveEvidence,
  scoutSees, statementPool, balancePool, subjectOf, statementsOf, minLiesOf, contradicts, presentResult, aiTestimony,
  start, view, testimony, act, object, gallery, side, skip, abort, alibiTotal, subjectEvents,
  discardEvidence, pinEvidence, canHold, holdIt, holdStart, holdClock, holdItAct, holdItAlibi, holdEnded, holdView,
});

const lazyRequire = require("./lazyRequire")(require);
const match = require("./match");
const { CHAR_BY_ID } = require("../characters");
const Ev = require("../characters/_court_evidence");
const Lines = require("./courtLines");

const ID = "naruhodo_ryuichi";
const RULES = {
  cred: 6, rounds: 3, statements: 4, minLies: 2, confess: 1, pressPer: 1, counselObj: 1, poolMax: 10, // ผู้ใช้ 2026-11-20 (เดิม 5 / 3 / 3 / กอง 9) · 3 ยก: เพื่อนผู้ใช้เล่นทดสอบ 2026-11-21 (เดิม 4)
  // ความสมดุล (ผู้ใช้ 2026-11-20 "ให้แฟร์" — จูนด้วย scripts/court-sim.js): ยื่นถูก/ผิดเสียเท่ากัน · ยื่นได้ยกละ presentPer ครั้ง · จำเลยได้ข้อแก้ตัวโบนัสต่อคดี
  //  ผลจำลอง (5000 คดี/คู่): ทนายมือใหม่ vs จำเลยมือใหม่ ≈ 47% · ทนายเก่ง vs จำเลยเก่ง ≈ 45% · ฝั่งเก่งชนะชัด · เสมอ < 15% · กลาง 3–4 ยก
  //  pressReveals = กดดันประโยคที่มี 📍 → เห็น 📍 (ข้อแก้ตัวไม่แตก — เลี่ยงได้ หรือใช้พยานทะลุ)
  //  รอบ 2 (หลังเพิ่มคำโกหกลับ): แปะ 📍 = ใช้ข้อแก้ตัวทันที (pinSpends — ไม่คืนตอนจบยก) · ทั้งยกไม่คัดค้านเลย (มีหลักฐานในมือ) = ทนาย −idlePenalty
  //   ผลจำลอง 2026-11-21 (3 ยก · ตำรวจ 2 · เรียกพยาน 1/ยก · โบนัส 📍 2 · ชน 📍 −2): มือใหม่ vs มือใหม่ ≈ 41% · เก่ง vs เก่ง ≈ 51% · อ่านขาด vs จำเลยเก่ง ≈ 69% · เสมอ ≤ 17%
  presentPer: 2, bonusAlibi: 2, pressReveals: true, pinSpends: true, idlePenalty: 1, // 2026-11-21: ข้อแก้ตัวโบนัส 2 กลับมา (ถ่วงกับหลักฐานตำรวจ + เรียกพยาน)
  // คำโกหกลับ (ผู้ใช้เลือกข้อ ก 2026-11-20): โกหกเรื่องที่ฝั่งทนายไม่มีหลักฐาน ได้ไม่เกิน maxBlind ต่อคำให้การ · กองมีได้ไม่เกิน blindPool
  maxBlind: 1, blindPool: 2,
  wrong: 1, alibiBurn: 2, witnessBreak: 2, counselMiss: 1, maxEvidence: 5, maxAlibi: 3, sightRange: 4, naruSight: 6, // เห็นกับตา: นารุโฮโดะ 6 ช่อง (2026-11-21 · เดิม 4) · ผู้เล่นอื่น (ผู้ช่วย/พยาน) 4
  dmg: { weapon: 2, foot: 2, receipt: 2, witness: 2 },
  heal: { receipt: 1 },
  throwKick: 3, sideChanges: 1, galleryFloor: 3, // ประชาชนเลือกฝ่ายตอนเปิดศาล (เปลี่ยนได้ 1 ครั้ง = สละรางวัล) · ต่อยกต่อฝ่าย: เชียร์ได้ผล +1 ครั้งเดียว · โห่/ปา −1 ครั้งเดียว
  policeEvidence: 2, summonPer: 1, evidenceCap: 7, // หลักฐานจากตำรวจตอนเปิดศาล · ขอให้ศาลเรียกพยาน ยกละครั้ง · แฟ้มระหว่างคดีถือได้ถึง 7
  // คำตัดสิน (2026-11-21): มีความผิด = จำเลย −9 (เกราะก่อน · ไม่ใช่ตายทันที) + ทนายฟื้นเท่าความน่าเชื่อถือที่เหลือ · ไม่มีความผิด = ทนาย −5 + สตั้น 1
  guiltyDmg: 9, freeDmg: 5, freeStun: 1,
  ultCd: 2,
  sec: { testimony: 75, cross: 120, object: 8, gallery: 20, sides: 15 },
  aiObject: 0.45,
};
const HOLD = { range: 4, cd: 3, secs: 25, flash: 1.5, alibi: 8, move: 2 }; // เวลาตาแทรก 25 วิ · สวนด้วยข้อแก้ตัว 8 วิ (2026-11-21)
const TYPE_OF = { attack: "weapon", basic: "weapon", secondary: "receipt", item: "receipt", note: "receipt", ultimate: "witness", move: "foot" };
Object.assign(module.exports, { ID, RULES, HOLD, whyNot });
const JUDGE = "ผู้พิพากษา";
const FINALE = { src: "/characters/naruhodo_ryuichi/court/finale.mp4", ms: 5300 }; // คลิปฉากจบ (ผู้ใช้ 2026-11-20 · 5.07 วิ เสียงในตัว) ครั้งเดียวต่อคดี
module.exports.FINALE = FINALE;

const lazy = {
  combat: () => lazyRequire("./combat"),
  view: () => lazyRequire("./view"),
  vis: () => lazyRequire("./visibility"),
  board: () => lazyRequire("./board"),
  action: () => lazyRequire("./phases/action"),
  engine: () => lazyRequire("./engine").engine,
  pve: () => lazyRequire("./pveMode"),
  lobby: () => lazyRequire("./lobby"),
};

// ---------- ตัวช่วย ----------
function fresh() {
  return { evidence: [], seq: 0, holdReady: 0, noMoveNext: false, holdSever: 0, scout: null, scoutReady: 0, ultReady: 0, objection: null };
}
function st(p) { return p.naruhodo || (p.naruhodo = fresh()); }
function isNaru(p) { return !!p && (!p.summon || p.summon.full) && p.characterId === ID; }
function active() { return Object.values(match.players).some(isNaru); }
function who(p) {
  if (!p) return "";
  if (p.summon) return p.name || "";
  const ch = CHAR_BY_ID[p.characterId];
  return (ch && ch.name) || p.name || "";
}
// ระบบคู่ (เคท & เอมิลิโกะ — server/duo.js): ตัวที่สองไม่มี socket → ดูการเชื่อมต่อของเจ้าของ
const human = (p) => { const o = p && p.duoOf ? match.players[p.duoOf] : p; return !!o && !o.summon && o.connected !== false; };
const round = () => match.roundNumber || 0;
const now = () => Date.now();
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function boxDist(a, b) {
  const Board = lazy.board();
  return Board.dist(Board.boxOf(a), Board.boxOf(b));
}
// ผู้กระทำที่นับในบันทึก: ยูนิตที่ถูกเรียกที่มีเจ้าของเป็นผู้เล่น = เจ้าของ · มอน/บอส/ไม่มีเจ้าของ = ตัวมันเอง (ไม่มีข้อแก้ตัว)
//  ระบบคู่: ทั้งสองตัวนับเป็นฝ่ายเดียว = เจ้าของ (หลักฐาน/ข้อแก้ตัว/คำให้การรวมกัน · ชื่อในเหตุการณ์ยังเป็นชื่อตัวที่ลงมือ)
function actorOf(u) {
  if (!u) return null;
  if (!u.summon) return u.duoOf && match.players[u.duoOf] ? match.players[u.duoOf] : u;
  const o = match.players[u.summon.ownerId];
  if (o && !o.summon && !lazy.pve().isPveMob(u)) return o;
  return u;
}
const foeOf = (a, b) => !!a && !!b && a.id !== b.id && !lazy.combat().sameTeam(a, b);

// ---------- บันทึกเหตุการณ์ ----------
// u = ตัวที่ลงมือ (ยูนิต) · kind attack|basic|secondary|ultimate|item|move · skill = ชื่อท่า/ไอเทม · targetIds = เป้า
function noteAct(u, kind, skill, targetIds) {
  if (!u || !active() || !TYPE_OF[kind]) return null;
  const actor = actorOf(u);
  if (!actor || isNaru(actor)) return null;
  const tid = (targetIds || []).find((id) => id && id !== u.id && id !== actor.id && match.players[id]);
  const tgt = tid ? match.players[tid] : null;
  const ev = {
    id: `e${(match.courtLogSeq = (match.courtLogSeq || 0) + 1)}`, round: round(),
    actorId: actor.id, actorName: who(u.summon ? actor : u), kind, skill: String(skill || ""), targetName: tgt ? who(tgt) : null,
    type: TYPE_OF[kind], seenBy: [],
  };
  // ใครเห็น: ห่าง ≤ 4 จากตัวที่ลงมือ + มองเห็น ตอนเกิดเหตุ (ทุกผู้เล่น — ใช้ทั้งหลักฐาน/พยาน/ผู้ช่วยทนาย)
  if (u.pos) {
    for (const q of Object.values(match.players)) {
      if (q.summon || !q.alive || !q.pos || q.id === actor.id || q.id === u.id || q.duoOf === actor.id) continue;
      if (boxDist(q, u) > (isNaru(q) ? RULES.naruSight : RULES.sightRange) || lazy.vis().hiddenFrom(q, u)) continue; // นารุโฮโดะเห็นได้ 6 · คนอื่น 4
      ev.seenBy.push(q.id);
    }
  }
  const log = match.courtLog || (match.courtLog = []);
  log.push(ev);
  if (log.length > 400) log.splice(0, log.length - 400);
  const narus = Object.values(match.players).filter((n) => isNaru(n) && foeOf(n, actor));
  let saw = false;
  for (const n of narus) if (ev.seenBy.includes(n.id)) { saw = true; addEvidence(n, ev); }
  // ไม่มีนารุโฮโดะฝ่ายตรงข้ามคนไหนเห็น = ข้อแก้ตัว +1 (ผู้เล่นเท่านั้น)
  if (!saw && narus.length && !actor.summon) actor.courtAlibi = Math.min(RULES.maxAlibi, (actor.courtAlibi || 0) + 1);
  return ev;
}
// เดินไกล ≥ 3 ช่องในตาเดิน (จบตา — ฮุค broadcast afterActorEnd)
function noteMove(u) {
  const a = match.action;
  if (!u || !a || match.actorId !== u.id || a.extra || !Array.isArray(a.trail)) return null;
  if (a.trail.length - 1 < 3) return null;
  return noteAct(u, "move", "เดิน", []);
}
function lastEventOf(actorId, skipKeys) {
  const log = match.courtLog || [];
  for (let i = log.length - 1; i >= 0; i--) if (log[i].actorId === actorId && !(skipKeys && skipKeys.has(log[i].id))) return log[i];
  return null;
}
function descOf(ev) {
  if (ev.kind === "move") return `รอยเท้าของ ${ev.actorName} เดินข้ามสนามตอนเทิร์น ${ev.round}`;
  if (ev.kind === "note") return `ข้อสังเกตเรื่อง ${ev.actorName} จากการสืบสวนตอนเทิร์น ${ev.round}`;
  return ev.targetName ? `${ev.actorName} ใช้ ${ev.skill} ใส่ ${ev.targetName} ตอนเทิร์น ${ev.round}` : `${ev.actorName} ใช้ ${ev.skill} ตอนเทิร์น ${ev.round}`;
}
function liveEvidence(n) { return n && n.naruhodo ? n.naruhodo.evidence.filter((e) => !e.used) : []; }
// ใส่หลักฐานลงแฟ้ม (ถือสูงสุด 5 · เต็ม = ตัดอันเก่าสุด) · มีเหตุการณ์นี้อยู่แล้ว = null
function addEvidence(n, ev, opts = {}) {
  if (!n || !ev) return null;
  const cap = opts.cap || RULES.maxEvidence;
  const s = st(n);
  if (s.evidence.some((e) => e.evKey === ev.id)) return null;
  const icon = Ev.iconFor(ev.type, ev.id);
  const item = {
    id: `v${++s.seq}`, evKey: ev.id, round: ev.round, actorId: ev.actorId, actorName: ev.actorName, kind: ev.kind,
    skill: ev.skill, targetName: ev.targetName, type: ev.type, icon, name: Ev.EV_ICON_NAMES[icon] || "",
    desc: opts.source === "police" ? `รายงานตำรวจ — ${descOf(ev)}` : opts.source === "summon" ? `พยานที่ศาลเรียก — ${descOf(ev)}` : descOf(ev),
    used: false, ...(opts.source ? { source: opts.source } : {}),
  };
  s.evidence = s.evidence.filter((e) => !e.used);
  // เต็มแล้ว = ตัดอันเก่าสุดที่ไม่ได้ปักหมุด 📌 (ผู้ใช้ 2026-11-20) · ปักครบทุกช่อง = ไม่รับหลักฐานใหม่
  while (s.evidence.length >= cap) {
    const i = s.evidence.findIndex((e) => !e.pinned);
    if (i < 0) return null;
    s.evidence.splice(i, 1);
  }
  s.evidence.push(item);
  return item;
}
// ปักหมุด/ถอนหมุดหลักฐาน 📌 — ชิ้นที่ปักไม่หลุดตอนแฟ้มเต็ม (ทำได้ทุกเมื่อ ยกเว้นระหว่างคดี/ตาแทรก)
function pinEvidence(id, evId) {
  const p = match.players[id];
  if (!isNaru(p) || !p.alive || !p.naruhodo || match.court || match.holdIt) return false;
  const e = st(p).evidence.find((x) => x.id === evId && !x.used);
  if (!e) return false;
  e.pinned = !e.pinned;
  lazy.view().broadcastState();
  return true;
}
// ทิ้งหลักฐานเอง (ผู้ใช้ 2026-11-20: "ต้องทิ้งได้" — แฟ้มเต็มแล้วหลักฐานดีหลุด สู้คดีไม่ได้) — ไม่เสียแต้ม/ตาเดิน · ห้ามระหว่างมีคดีหรือตาแทรก
function discardEvidence(id, evId) {
  const p = match.players[id];
  if (!isNaru(p) || !p.alive || !p.naruhodo || match.court || match.holdIt) return false;
  const s = st(p), before = s.evidence.length;
  s.evidence = s.evidence.filter((e) => e.id !== evId);
  if (s.evidence.length === before) return false;
  lazy.view().broadcastState();
  return true;
}
// หลักฐาน "ข้อสังเกต" (สืบสวน/รอเดี๋ยว!!! ไม่เจอเหตุการณ์ใหม่) — ผูกกับเป้า
function noteEvidence(n, t) {
  const actor = actorOf(t);
  const ev = { id: `n${n.id}:${(st(n).seq + 1)}:${round()}`, round: round(), actorId: actor.id, actorName: who(actor), kind: "note", skill: "ข้อสังเกต", targetName: null, type: "receipt" };
  return addEvidence(n, ev);
}
// สืบสวน: เห็นเป้าทะลุล่องหน/พุ่ม จนจบเทิร์นหน้า (visibility.hiddenFromOne)
function scoutSees(viewer, target) {
  if (!isNaru(viewer) || !target || !viewer.naruhodo) return false;
  const sc = viewer.naruhodo.scout;
  return !!sc && sc.targetId === target.id && round() <= sc.until;
}

// ---------- คำให้การ ----------
// ประโยคจากบันทึกจริงของจำเลย: lie = ปฏิเสธสิ่งที่ทำ (k = จุดที่หลักฐานจับได้) · truth = เรื่องจริง/จริงครึ่งเดียว
// ประโยคคำให้การ (ผู้ใช้ 2026-11-20 "เหมือนเฉลยมาแล้ว" → ทุกรูปแบบมีทั้งจริงและโกหก ถ้อยคำกองเดียวกัน)
//  events = บันทึกของจำเลย (ทุกตัวของฝ่าย) · info = { skills: [ชื่อท่าในชุด], roster: [ชื่อผู้เล่นที่ยังอยู่ (ไม่ใช่จำเลย)],
//   round: เทิร์นปัจจุบัน, hitBy: { ชื่อ: เทิร์นแรกที่คนนั้นลงมือใส่จำเลย } }
//  ประโยค = { form, kind: lie|truth, pos (ยอมรับการกระทำของตัวเอง — กดดันประโยคจริง = รับสารภาพ), text, k (จุดที่หลักฐานต้องตรง), evKey }
//  ทุกประโยคโกหกมีเหตุการณ์จริงอย่างน้อย 1 อันที่หักล้างได้ (evKey)
function statementPool(events, proven, info = {}) {
  const out = [], seen = new Set(), used = []; // used = ถ้อยคำไม่ซ้ำกันในกองเดียว
  const evs = (events || []).filter((e) => e.kind !== "note");
  // ฝั่งทนายถืออะไรอยู่ (หลักฐานในแฟ้ม + สิ่งที่ผู้ช่วย/ประชาชนเห็น) — โกหกได้เฉพาะเรื่องที่ฝั่งทนายหักล้างได้ (ที่เหลือ = ข้อแก้ตัว 📍)
  //  ไม่ส่ง contest (เทสต์/เรียกตรง) = ทุกเหตุการณ์นับว่าหักล้างได้
  const contest = info.contest ? evs.filter((e) => info.contest.has(e.id)) : evs;
  const add = (form, kind, ctx, k, pos) => {
    const st = { form, kind, pos: !!pos, k, evKey: null };
    if (kind === "lie") {
      const hit = contest.find((e) => contradicts(st, e));
      // ฝั่งทนายไม่มีอะไรหักล้าง = คำโกหกลับ (blind — หักล้างได้เมื่อพยาน/ผู้ช่วยนำเหตุการณ์นั้นเข้ามา)
      const any = hit || evs.find((e) => contradicts(st, e));
      if (!any) return;
      st.evKey = any.id;
      if (!hit) st.blind = true;
    }
    const text = Lines.pick(form === "denySkill" && ctx.skill === "ตีปกติ" ? "denyAttack" : form, ctx, used);
    if (!text || seen.has(text) || (proven && proven.includes(text))) return;
    seen.add(text);
    out.push({ ...st, text });
  };
  const deeds = evs.filter((e) => e.kind !== "move");
  const moves = evs.filter((e) => e.kind === "move");
  const round = Math.max(1, info.round || Math.max(1, ...evs.map((e) => e.round || 1)));
  const roster = (info.roster || []).filter(Boolean);
  const kit = [...new Set([...(info.skills || []), ...deeds.map((e) => e.skill)])].filter(Boolean);
  const hitOn = (t) => deeds.filter((e) => e.targetName === t);
  const shuf = (arr) => shuffle(arr);
  const targets = [...new Set(deeds.map((e) => e.targetName).filter(Boolean))];
  // 1) ปฏิเสธท่า (ทั้งเกม)
  for (const sk of shuf(kit).slice(0, 5)) add("denySkill", deeds.some((e) => e.skill === sk) ? "lie" : "truth", { skill: sk }, { skill: sk });
  // 2) ปฏิเสธเป้า (ทั้งเกม) · จริง = ผู้เล่นที่ยังอยู่และไม่เคยแตะ
  for (const t of shuf([...new Set([...roster, ...targets])]).slice(0, 5)) {
    if (hitOn(t).length) add("denyTarget", "lie", { target: t }, { target: t });
    else if (roster.includes(t)) add("denyTarget", "truth", { target: t }, { target: t });
  }
  // 3) ท่านี้โดนแค่คนเดียว (ยอมรับ) · โกหก = ท่านี้เคยโดนคนอื่นด้วย
  for (const sk of shuf([...new Set(deeds.filter((e) => e.targetName).map((e) => e.skill))]).slice(0, 3)) {
    const ts = [...new Set(deeds.filter((e) => e.skill === sk && e.targetName).map((e) => e.targetName))];
    if (ts.length === 1) add("onlyTarget", "truth", { skill: sk, target: ts[0] }, { skill: sk, claim: ts[0] }, true);
    const t2 = shuf([...new Set([...roster, ...ts])].filter((t) => ts.some((x) => x !== t)))[0];
    if (t2) add("onlyTarget", "lie", { skill: sk, target: t2 }, { skill: sk, claim: t2 }, true);
  }
  // 4) สิ่งที่ใส่คนนี้มีท่าเดียว (ยอมรับ) · โกหก = เคยใช้ท่าอื่นใส่ด้วย
  for (const t of shuf(targets).slice(0, 3)) {
    const sks = [...new Set(hitOn(t).map((e) => e.skill))];
    if (sks.length === 1) add("onlySkill", "truth", { skill: sks[0], target: t }, { target: t, claim: sks[0] }, true);
    const s2 = shuf(kit.filter((sk) => sks.some((x) => x !== sk)))[0];
    if (s2) add("onlySkill", "lie", { skill: s2, target: t }, { target: t, claim: s2 }, true);
  }
  // 5) เทิร์นว่าง — โกหกเฉพาะเทิร์นที่ฝั่งทนายมีหลักฐาน · จริง = เทิร์นที่ไม่มีเหตุการณ์
  const turns = shuf(Array.from({ length: round }, (_, i) => i + 1));
  let busy = 0, idle = 0;
  for (const n of turns) {
    const any = evs.some((e) => e.round === n);
    if (any && busy < 3) { busy++; add("idleTurn", "lie", { turn: n }, { turn: n }); } // เทิร์นที่ฝั่งทนายไม่มีหลักฐาน = คำโกหกลับ
    else if (!any && idle < 2) { idle++; add("idleTurn", "truth", { turn: n }, { turn: n }); }
  }
  // 6) ไม่ได้ขยับตั้งแต่เทิร์น n — โกหกเฉพาะเมื่อฝั่งทนายมีรอยเท้าหลังจากนั้น
  for (const n of turns.slice(0, 3)) {
    if (moves.some((e) => e.round >= n)) add("stillSince", "lie", { turn: n }, { from: n });
    else if (moves.length || n > 1) add("stillSince", "truth", { turn: n }, { from: n });
  }
  // 7) เป้าคนแรก (ยอมรับ)
  const firstHit = deeds.filter((e) => e.targetName).sort((x, y) => x.round - y.round)[0];
  if (firstHit) {
    add("firstVictim", "truth", { target: firstHit.targetName }, { claim: firstHit.targetName }, true);
    const firstOn = (t) => { const h = hitOn(t).sort((x, y) => x.round - y.round)[0]; return h ? h.round : Infinity; };
    for (const t2 of shuf(roster.filter((t) => t !== firstHit.targetName && firstOn(t) > firstHit.round)).slice(0, 2)) {
      add("firstVictim", "lie", { target: t2 }, { claim: t2, before: firstOn(t2) }, true);
    }
  }
  // 8) อีกฝ่ายลงมือก่อน (ยอมรับ)
  const hitBy = info.hitBy || {};
  for (const t of shuf(targets).slice(0, 2)) {
    const mine = hitOn(t).sort((x, y) => x.round - y.round)[0];
    const theirs = hitBy[t];
    if (theirs != null && theirs < mine.round) add("defended", "truth", { target: t }, { target: t }, true);
    else add("defended", "lie", { target: t }, { target: t, before: theirs != null ? theirs : Infinity }, true);
  }
  return out;
}
// หลักฐานหักล้างประโยคได้ไหม — ประโยคจริงไม่มีวันถูกหักล้าง · ป้ายผิดถูกจับด้วยหลักฐานที่ตรงช่องที่อ้าง แต่แสดงค่าจริงอีกอย่างเท่านั้น
// ข้อมูลแมตช์สำหรับสร้างประโยค: ท่าในชุดของจำเลย · ผู้เล่นที่ยังอยู่ · ใครลงมือใส่จำเลยก่อน (เทิร์นแรก)
function poolInfo(c) {
  const units = defUnits(c);
  const skills = [];
  for (const u of units) {
    const ch = CHAR_BY_ID[u.characterId];
    if (!ch) continue;
    for (const t of ["basic", "secondary", "ultimate"]) if (ch[t] && ch[t].name) skills.push(ch[t].name);
  }
  skills.push("ตีปกติ");
  const names = new Set(units.map(who));
  const roster = Object.values(match.players).filter((q) => !q.summon && q.alive && !isDefUnit(c, q.id)).map(who);
  const hitBy = {};
  for (const e of match.courtLog || []) {
    if (e.actorId === c.sideId || !e.targetName || !names.has(e.targetName)) continue;
    if (hitBy[e.actorName] == null || e.round < hitBy[e.actorName]) hitBy[e.actorName] = e.round;
  }
  // หักล้างได้ = หลักฐานในแฟ้มทนาย + สิ่งที่ผู้ช่วย (ยังไม่ได้ยื่น) / ประชาชน (ยังไม่ได้ขึ้นเป็นพยาน) เห็น
  const contest = new Set(liveEvidence(lawyerOf(c)).map((v) => v.evKey));
  const eyes = [...c.coIds.filter((id) => !c.lent.includes(id)), ...c.galleryIds.filter((id) => !c.witnessUsed.includes(id) && !c.outIds.includes(id))];
  for (const e of match.courtLog || []) if (e.actorId === c.sideId && (e.seenBy || []).some((id) => eyes.includes(id))) contest.add(e.id);
  return { skills, roster, round: round(), hitBy, contest };
}
// คัดสูงสุด 10 ประโยค: โกหก ≤ 5 และจริง ≥ 2 เมื่อมี (ให้เลือกปลอม 2 จริง 2 ได้เสมอ) · คละรูปแบบ
function balancePool(all) {
  const diverse = (list, n) => {
    const out = [], forms = new Set();
    for (const s of shuffle(list)) if (out.length < n && !forms.has(s.form)) { out.push(s); forms.add(s.form); }
    for (const s of shuffle(list)) if (out.length < n && !out.includes(s)) out.push(s);
    return out;
  };
  const open = all.filter((s) => s.kind === "lie" && !s.blind), blind = all.filter((s) => s.kind === "lie" && s.blind), truths = all.filter((s) => s.kind === "truth");
  const nB = Math.min(blind.length, RULES.blindPool);
  const nL = Math.min(open.length, Math.max(3, RULES.poolMax - truths.length - nB), RULES.poolMax - nB - Math.min(truths.length, RULES.minLies), 5);
  const nT = Math.min(truths.length, RULES.poolMax - nL - nB);
  return [...diverse(open, nL), ...diverse(blind, nB), ...diverse(truths, nT)];
}
function contradicts(s, ev, defendantId) {
  if (!s || s.kind !== "lie" || !ev || !s.k || ev.kind === "note") return false;
  if (defendantId && ev.actorId !== defendantId) return false;
  const k = s.k;
  switch (s.form) {
    // เทียบที่ "เรื่อง" (ท่า/เป้า) เทิร์นไหนก็ได้ — มีแค่รูปแบบเทิร์นที่ต้องตรงเทิร์น (ผู้ใช้ 2026-11-20)
    case "denySkill": return ev.skill === k.skill;
    case "denyTarget": return ev.targetName === k.target;
    case "onlyTarget": return ev.skill === k.skill && !!ev.targetName && ev.targetName !== k.claim;
    case "onlySkill": return ev.targetName === k.target && ev.skill !== k.claim;
    case "idleTurn": return ev.round === k.turn;
    case "stillSince": return ev.kind === "move" && ev.round >= k.from;
    case "firstVictim": return !!ev.targetName && ev.targetName !== k.claim && ev.round < k.before;
    case "defended": return ev.targetName === k.target && ev.round < k.before;
    default: // ประโยครุ่นเก่า/ทดสอบ (ไม่มี form)
      return (k.skill != null && ev.skill === k.skill) || (k.target != null && ev.targetName === k.target) || (k.turn != null && ev.round === k.turn);
  }
}
// เรื่องของประโยค (คำใบ้ตอนกดดัน — ไม่บอกว่าจริง/โกหก)
function subjectOf(s) {
  const k = (s && s.k) || {};
  switch (s && s.form) {
    case "denySkill": case "onlyTarget": return k.skill === "ตีปกติ" ? "การตีปกติ" : `ท่า ${k.skill}`;
    case "denyTarget": case "onlySkill": case "defended": return `${k.target}`;
    case "idleTurn": return `เทิร์น ${k.turn}`;
    case "stillSince": return `การเดินหลังเทิร์น ${k.from}`;
    case "firstVictim": return "ลำดับการลงมือ";
    default: return k.skill ? `ท่า ${k.skill}` : k.target ? `${k.target}` : k.turn != null ? `เทิร์น ${k.turn}` : "เรื่องทั่วไป";
  }
}
// ทำไมหลักฐานไม่ขัด (ผู้พิพากษาพูด 1 บรรทัด — บอกแค่รายละเอียดที่เทียบ) → [คีย์บทพูด, ctx]
function whyNot(s, ev, sideId) {
  if (!s || !ev) return ["whyNone", {}];
  if (sideId && ev.actorId !== sideId) return ["whyOther", { who: ev.actorName }];
  const k = s.k || {};
  const tgt = (want) => (ev.targetName ? ["whyTarget", { evTarget: ev.targetName, target: want }] : ["whyNoTarget", { target: want }]);
  switch (s.form) {
    case "denySkill": return ev.skill !== k.skill ? ["whySkill", { evSkill: ev.skill, skill: k.skill }] : ["whyNone", {}];
    case "denyTarget": return ev.targetName !== k.target ? tgt(k.target) : ["whyNone", {}];
    case "onlyTarget": return ev.skill !== k.skill ? ["whySkill", { evSkill: ev.skill, skill: k.skill }] : ["whyNone", {}];
    case "onlySkill": return ev.targetName !== k.target ? tgt(k.target) : ["whyNone", {}];
    case "idleTurn": return ev.round !== k.turn ? ["whyTurn", { evTurn: ev.round, turn: k.turn }] : ["whyNone", {}];
    case "stillSince": return ev.kind !== "move" ? ["whyNotFoot", {}] : ev.round < k.from ? ["whyTurn", { evTurn: ev.round, turn: k.from }] : ["whyNone", {}];
    case "firstVictim": case "defended": return ["whyOrder", {}];
    default: return ["whyNone", {}];
  }
}
function presentResult(s, ev, defendantId) {
  if (s.kind === "truth") return { kind: "irrelevant", dL: RULES.wrong };
  if (!contradicts(s, ev, defendantId)) return { kind: "wrong", dL: RULES.wrong };
  if (s.alibi && ev.type !== "witness") return { kind: "alibi", dL: RULES.alibiBurn, burn: true, breakAlibi: true };
  if (s.alibi && ev.type === "witness") return { kind: "pierce", dD: RULES.witnessBreak, breakAlibi: true, burn: true };
  return { kind: "hit", dD: RULES.dmg[ev.type] || 2, healL: RULES.heal[ev.type] || 0, burn: true, reveal: ev.type === "foot" };
}
// จำเลย AI: ปลอม/จริงพอดีตาม minLiesOf · แปะข้อแก้ตัวสุ่ม
// คำให้การต่อรอบ = 4 ประโยค ปลอม 2 จริง 2 พอดี (ผู้ใช้ 2026-11-20) — ถ้าในกองมีไม่พอ ฝั่งที่ขาดเติมด้วยอีกฝั่ง
function statementsOf(pool) { return Math.min(RULES.statements, usableLies(pool) + (pool || []).filter((s) => s.kind !== "lie").length); }
//  นับคำโกหกที่ใช้ได้ = โกหกปกติ + คำโกหกลับไม่เกิน maxBlind
function usableLies(pool) {
  const open = (pool || []).filter((s) => s.kind === "lie" && !s.blind).length;
  const blind = (pool || []).filter((s) => s.kind === "lie" && s.blind).length;
  return open + Math.min(RULES.maxBlind, blind);
}
function minLiesOf(pool) {
  const n = statementsOf(pool), L = usableLies(pool), T = (pool || []).filter((s) => s.kind !== "lie").length;
  return Math.min(L, Math.max(Math.min(RULES.minLies, L), n - T));
}
function aiTestimony(pool, alibi) {
  const n = statementsOf(pool);
  const open = shuffle(pool.filter((s) => s.kind === "lie" && !s.blind)), blind = shuffle(pool.filter((s) => s.kind === "lie" && s.blind));
  const truths = shuffle(pool.filter((s) => s.kind === "truth"));
  const nl = minLiesOf(pool);
  // ใช้คำโกหกลับ 1 ประโยคเมื่อมี (60%) หรือเมื่อโกหกปกติไม่พอ
  const useBlind = blind.length && nl > 0 && (open.length < nl || Math.random() < 0.6) ? Math.min(RULES.maxBlind, 1) : 0;
  const lies = [...blind.slice(0, useBlind), ...open.slice(0, nl - useBlind)];
  let list = [...lies, ...truths.slice(0, n - lies.length)];
  list = shuffle(list).map((s) => ({ key: s.key, alibi: false }));
  let a = alibi;
  for (const x of shuffle(list)) {
    const s = pool.find((q) => q.key === x.key);
    if (s && s.kind === "lie" && a > 0 && Math.random() < 0.45) { x.alibi = true; a--; }
  }
  return list;
}

// ---------- ฉาก (beat steps) ----------
// เวลาของแต่ละขั้น = client/src/court/courtSteps.js stepMs (ตัวเลขชุดเดียวกัน — server คิด sum ตรงกับที่ client เล่น)
const STEP = { pan: 420, gavelHit: 640, testifyLine: 2500, banner: { test: 1500, cross: 1900 } };
const sayMs = (text) => Math.min(5200, 1300 + Array.from(String(text || "")).length * 48);
// say: who L/D/J = ทนาย/จำเลย/ผู้พิพากษา · C = ฝ่ายค้าน · T = ผู้ช่วยทนาย/พยาน · G = ประชาชน (C/T/G ใส่ id ผู้เล่น — client ใช้ภาพหมากของคนนั้น)
const say = (who2, name, text, color, id) => ({ k: "say", who: who2, name: name || "", text, ...(color ? { color } : {}), ...(id ? { id } : {}), ms: sayMs(text) });
const sayP = (who2, p, text, color) => say(who2, who(p), text, color, p && p.id);
const P = (c, key, ctx) => Lines.pick(key, ctx, c.used);
const inner = (c, key, ctx) => say("L", c.names.L, P(c, key, ctx), "blue");
const line = (c, whoK, key, ctx, color) => say(whoK, whoK === "J" ? JUDGE : whoK === "L" ? c.names.L : whoK === "D" ? c.names.D : (ctx && ctx.C) || c.names.D, P(c, key, ctx), color);
const chance = (n) => Math.random() < n;
// ใครสักคนในกลุ่ม (ยังอยู่ · ไม่ถูกไล่) — บทแทรกของประชาชน/ผู้ช่วย/ฝ่ายค้าน
function someone(c, ids) {
  const live = ids.filter((id) => { const q = match.players[id]; return q && q.alive && !c.outIds.includes(id); });
  return live.length ? match.players[live[Math.floor(Math.random() * live.length)]] : null;
}
function coSays(c, steps, key, ctx, n) {
  const co = c.coIds.length && chance(n) ? someone(c, c.coIds) : null;
  if (co) steps.push(cam("cocounsel", co.id), sayP("T", co, P(c, key, { ...ctx, C: who(co) })));
}
function aside(c, steps, ctx, n = 0.25) { if (chance(n)) steps.push(cam("judge"), line(c, "J", "judgeAside", ctx)); }
const cam = (camK, who2) => ({ k: "cam", cam: camK, ...(who2 ? { who: who2 } : {}), ms: STEP.pan });
const gavelS = (n) => ({ k: "gavel", n, ms: n * STEP.gavelHit });
const shout = (who2, kind, name) => ({ k: "shout", who: who2, kind, ...(name ? { name } : {}), ms: 950 });
const hurtS = (side, n) => ({ k: "hurt", side, n, ms: 1100 });
const healS = (side, n) => ({ k: "heal", side, n, ms: 800 });
const evPub = (e) => ({ icon: e.icon, name: e.name, desc: e.desc });
const stepsMs = (steps) => steps.reduce((a, s) => a + (Number(s.ms) || 0), 0);

// ---------- ศาล ----------
function court() { return match.court || null; }
function ctxOf(c, extra) { return { L: c.names.L, D: c.names.D, round: c.round, ...(extra || {}) }; }
function alibiTotal(c = court()) {
  if (!c) return 0;
  const ids = [...new Set([c.sideId || c.defendantId, ...c.counselIds])];
  return (c.bonusAlibi || 0) + ids.reduce((a, id) => a + ((match.players[id] && match.players[id].courtAlibi) || 0), 0);
}
// ใช้ข้อแก้ตัว: โบนัสของคดีก่อน (ไม่ติดตัวหลังคดี) แล้วค่อยของจำเลย/ฝ่ายค้าน
function consumeAlibi(c, n) {
  while (n > 0 && (c.bonusAlibi || 0) > 0) { c.bonusAlibi--; n--; }
  for (const id of [...new Set([c.sideId || c.defendantId, ...c.counselIds])]) {
    const p = match.players[id];
    while (n > 0 && p && (p.courtAlibi || 0) > 0) { p.courtAlibi--; n--; }
  }
}
function lawyerOf(c) { return match.players[c.lawyerId]; }
function defendantOf(c) { return match.players[c.defendantId]; }
const unitIds = (c) => (c.defendantUnits || []).map((u) => u.id);
const defUnits = (c) => unitIds(c).map((id) => match.players[id]).filter(Boolean);
const isDefUnit = (c, id) => unitIds(c).includes(id);
const liveIds = (c, ids) => ids.filter((id) => { const p = match.players[id]; return p && p.alive && !c.outIds.includes(id); });
const humansIn = (c, ids) => liveIds(c, ids).filter((id) => human(match.players[id]));

// เริ่มคดี (ท่าไม้ตายโดน) — lawyer = นารุโฮโดะ · t = จำเลย
function start(lawyer, t) {
  if (match.court || !lawyer || !t) return false;
  const combat = lazy.combat();
  const pve = lazy.pve();
  // จำเลยระบบคู่ = ทั้งคู่ขึ้นแท่นพยานด้วยกัน (ตัวที่ถูกเลือกก่อน · ตัวที่ล้มแล้วไม่ขึ้น)
  const units = [t, ...lazyRequire("./duo").unitsOf(t).filter((u) => u.id !== t.id && u.alive && !u.summon)];
  const uids = units.map((u) => u.id);
  const others = Object.values(match.players).filter((q) => !q.summon && q.alive && q.id !== lawyer.id && !uids.includes(q.id));
  const coIds = others.filter((q) => combat.sameTeam(q, lawyer)).map((q) => q.id);
  const counselIds = others.filter((q) => !coIds.includes(q.id) && combat.sameTeam(q, t)).map((q) => q.id);
  const pveMode = pve.isPveCoop();
  const galleryIds = pveMode ? [] : others.filter((q) => !coIds.includes(q.id) && !counselIds.includes(q.id)).map((q) => q.id);
  const counsel0 = counselIds.length ? match.players[counselIds[0]] : null;
  match.court = {
    id: (match.courtSeq = (match.courtSeq || 0) + 1), phase: "opening", round: 0, rounds: RULES.rounds, deadline: null,
    lawyerId: lawyer.id, defendantId: t.id, sideId: actorOf(t).id, coIds, counselIds, galleryIds, outIds: [],
    defendantUnits: units.map((u) => ({ id: u.id, name: who(u), img: (CHAR_BY_ID[u.characterId] && CHAR_BY_ID[u.characterId].img) || u.img || null })),
    names: { L: who(lawyer), D: units.map(who).join(" & "), C: counsel0 ? who(counsel0) : "" },
    cred: { L: RULES.cred, D: RULES.cred }, list: null, cx: 0, pool: null, picks: null,
    witnessUsed: [], lent: [], pressLeft: RULES.pressPer, presentLeft: RULES.presentPer, counselLeft: RULES.counselObj, bonusAlibi: RULES.bonusAlibi,
    beat: null, beatSeq: 0, verdict: null, music: "trial", musicAt: lazy.engine().nextTransformCounter(),
    proven: [], crossLeft: RULES.sec.cross * 1000, crossEnd: 0, pending: null, objected: false, hits: 0,
    rx: {}, tally: {}, throws: 0, lastThrow: null, cheers: {}, witnessSide: {}, warned: { L: 0, D: 0 }, used: [],
    sides: {}, sideChanged: [], took: [], feed: [], feedSeq: 0, rxQueue: [], summonLeft: RULES.summonPer,
  };
  st(lawyer).ultReady = Number.MAX_SAFE_INTEGER; // คูลดาวน์นับหลังคดีจบ
  lazy.engine().log(`⚖️ ${lawyer.name} เริ่มการไต่สวน — จำเลย ${t.name}`);
  const c = match.court;
  const ctx = ctxOf(c);
  const steps = [gavelS(3), cam("judge"), line(c, "J", "openJudge", ctx), cam("defense"), line(c, "L", "openLawyer", ctx), inner(c, "openInner", ctx),
    cam("witness"), line(c, "D", "openDefendant", ctx)];
  if (RULES.bonusAlibi > 0) steps.push(line(c, "D", "openAlibiBonus", ctx));
  if (counselIds.length) steps.push(cam("prosecution", counselIds[0]), sayP("C", counsel0, P(c, "openCounsel", { ...ctx, C: c.names.C })));
  if (coIds.length) { const co = match.players[coIds[0]]; steps.push(cam("cocounsel", co.id), sayP("T", co, P(c, "openCo", { ...ctx, C: who(co) }))); }
  if (galleryIds.length) {
    steps.push(cam("wide"), line(c, "J", "openGallery", ctx));
    const g = someone(c, galleryIds);
    if (g) steps.push(sayP("G", g, P(c, "openGalleryShout", { ...ctx, G: who(g) })));
  }
  // หลักฐานจากตำรวจ (2026-11-21 "ไม่มีหลักฐานก็สู้ไม่ได้"): เหตุการณ์จริงของจำเลยที่ยังไม่อยู่ในแฟ้ม — เลือกเรื่องที่ฝั่งทนายไม่มีใครเห็นก่อน
  const police = policeEvidence(c);
  if (police.length) {
    steps.push(cam("judge"), line(c, "J", "policeJudge", ctx));
    for (const v of police) steps.push({ k: "present", ev: evPub(v), ms: 1500 });
    steps.push(cam("defense"), inner(c, "policeInner", ctx));
  }
  // ประชาชนเลือกฝ่ายตั้งแต่เปิดศาล (15 วิ · กดครบก่อนก็ไปต่อ)
  beat(c, steps, (cc) => (humansIn(cc, cc.galleryIds).length ? wait(cc, "sides", RULES.sec.sides, startTestimony) : startTestimony(cc)), "opening");
  return true;
}
// ทุกจังหวะของคดี = จังหวะแบบเปิด (ปล่อยก่อนหมดเวลาได้ — engine.releaseBeat)
function beat(c, steps, next, phase) {
  if (c.rxQueue && c.rxQueue.length) steps = [...galleryPrelude(c), ...steps]; // เสียงจากประชาชนที่ค้าง
  c.beat = { seq: ++c.beatSeq, steps };
  c.phase = phase || "beat";
  const ms = Math.max(300, stepsMs(steps));
  c.deadline = now() + ms;
  updateMusic(c);
  lazy.engine().skillBeat(ms / 1000, guarded(c.id, next), { open: true });
}
function wait(c, phase, secs, next) {
  c.phase = phase;
  c.beat = null;
  c.deadline = now() + Math.round(secs * 1000);
  updateMusic(c);
  lazy.engine().skillBeat(secs, guarded(c.id, next), { open: true });
}
function guarded(id, fn) {
  return () => {
    const c = court();
    if (!c || c.id !== id) return;
    if (gone(c)) { abort("gone"); return; }
    try { fn(c); } catch (err) {
      console.error("[court] ฉากศาลผิดพลาด — ปิดคดี:", err);
      abort("error");
    }
  };
}
// ทนายตาย/หลุด/หาย หรือจำเลยหายจากเกม = ยุติ ไม่มีผล
function gone(c) {
  const L = lawyerOf(c);
  return !L || !L.alive || L.connected === false || !defUnits(c).some((u) => u.alive);
}
function abort(why) {
  const c = court();
  if (!c) return;
  const L = lawyerOf(c);
  if (L && L.naruhodo) L.naruhodo.ultReady = round() + RULES.ultCd;
  match.court = null;
  lazy.engine().log(`⚖️ คดีถูกยุติ${why === "gone" ? " — คู่ความไม่อยู่" : ""}`);
}

function startTestimony(c) {
  c.round++;
  c.list = null;
  c.picks = null;
  c.cx = 0;
  c.pressLeft = RULES.pressPer;
  c.presentLeft = RULES.presentPer;
  c.summonLeft = RULES.summonPer;
  c.rx = {}; c.tally = {}; c.throws = 0; c.lastThrow = null;
  c.idleDone = false;
  c.counselLeft = RULES.counselObj;
  c.crossLeft = RULES.sec.cross * 1000;
  c.rx = {}; c.tally = {}; c.throws = 0; c.lastThrow = null;
  const events = (match.courtLog || []).filter((e) => e.actorId === c.sideId);
  const all = statementPool(events, c.proven, poolInfo(c));
  let pool = shuffle(balancePool(all));
  const gen = shuffle(Lines.STATEMENTS.generic);
  while (pool.length < RULES.statements && gen.length) pool.push({ form: "generic", kind: "truth", pos: false, text: gen.shift() });
  pool = pool.map((s, i) => ({ ...s, key: `r${c.round}s${i}` }));
  c.pool = pool;
  if (humansIn(c, [...unitIds(c), ...c.counselIds]).length) wait(c, "testimony", RULES.sec.testimony, finishTestimony);
  else finishTestimony(c);
}
// จำเลย/ฝ่ายค้านส่งคำให้การ (socket courtTestimony)
function testimony(id, picks) {
  const c = court();
  if (!c || c.phase !== "testimony" || c.picks) return false;
  if (!isDefUnit(c, id) && !c.counselIds.includes(id)) return false;
  if (!Array.isArray(picks)) return false;
  const n = Math.min(RULES.statements, c.pool.length);
  if (picks.length !== n) return false;
  const keys = new Set();
  let pins = 0;
  for (const x of picks) {
    const s = x && c.pool.find((q) => q.key === x.key);
    if (!s || keys.has(s.key)) return false;
    keys.add(s.key);
    if (x.alibi === true) { if (s.kind !== "lie") return false; pins++; }
  }
  if (pins > alibiTotal(c)) return false;
  // ปลอม/จริงต้องพอดี (ผู้ใช้ 2026-11-20: 4 ประโยค = ปลอม 2 จริง 2 · กองมีไม่พอ = minLiesOf ปรับให้)
  const lies = picks.filter((x) => (c.pool.find((q) => q.key === x.key) || {}).kind === "lie").length;
  if (lies !== minLiesOf(c.pool)) return false; // ปลอม/จริงต้องพอดีตามกติกา
  const blinds = picks.filter((x) => (c.pool.find((q) => q.key === x.key) || {}).blind).length;
  if (blinds > RULES.maxBlind) return false; // คำโกหกลับได้ไม่เกิน 1
  c.picks = picks.map((x) => ({ key: x.key, alibi: x.alibi === true }));
  lazy.engine().releaseBeat();
  return true;
}
function finishTestimony(c) {
  const picks = c.picks || aiTestimony(c.pool, alibiTotal(c));
  c.list = picks.map((x) => {
    const s = c.pool.find((q) => q.key === x.key);
    return { key: s.key, text: s.text, kind: s.kind, blind: !!s.blind, form: s.form || null, pos: !!s.pos, k: s.k || null, evKey: s.evKey || null, alibi: !!x.alibi, done: false, pressed: false, presentTried: false, alibiShown: false };
  });
  c.pool = null;
  if (RULES.pinSpends) consumeAlibi(c, c.list.filter((x) => x.alibi).length); // แปะ 📍 = ใช้ข้อแก้ตัวไปแล้ว (ไม่คืน)
  const ctx = ctxOf(c);
  // 1) ผู้พิพากษาสั่งให้การ (ฉาก) → 2) testify: client เล่นคำให้การเอง (แบนเนอร์ 1.5 วิ + 2.5 วิ/ประโยค — beat = null)
  //  → 3) แบนเนอร์ซักค้าน + ความคิดในใจ → ซักค้าน
  const intro = [cam("judge"), line(c, "J", "testJudge", ctx), cam("witness"), line(c, "D", c.round > 1 ? "testDefendantLate" : "testDefendant", ctx)];
  if (c.round >= c.rounds) intro.splice(2, 0, line(c, "J", "testJudgeFinal", ctx)); // ยกสุดท้าย
  beat(c, intro, (cc) => {
    wait(cc, "testify", (STEP.banner.test + STEP.testifyLine * cc.list.length) / 1000, (c3) => {
      const outro = [cam("defense"), inner(c3, "testInner", ctx), { k: "banner", kind: "cross", ms: STEP.banner.cross }, cam("defense"), inner(c3, "crossInner", ctx)];
      beat(c3, outro, enterCross);
    });
  });
}
function enterCross(c) {
  if (verdictDue(c)) { toVerdict(c); return; }
  if (c.list.every((s) => s.done)) { endRound(c); return; }
  c.pending = null;
  const left = Math.max(5000, c.crossLeft);
  c.crossEnd = now() + left;
  wait(c, "cross", left / 1000, crossNext);
}
// ทนาย/ผู้ช่วยกด (socket courtAct)
function act(id, { type, idx, evId, evKey } = {}) {
  const c = court();
  if (!c || c.phase !== "cross" || c.pending) return false;
  const lawSide = id === c.lawyerId || c.coIds.includes(id);
  if (!lawSide) return false;
  const i = Number(idx);
  const s = Number.isInteger(i) ? c.list[i] : null;
  if (type === "view") {
    if (!s) return false;
    c.cx = i;
    lazy.view().broadcastState();
    return true;
  }
  if (type === "press") {
    if (!s || s.done || s.pressed || c.pressLeft <= 0) return false;
    c.pending = { type, idx: i, by: id };
  } else if (type === "present") {
    if (!s || s.done || s.presentTried || (c.presentLeft || 0) <= 0) return false; // ยื่นได้ยกละ presentPer ครั้ง
    const ev = liveEvidence(lawyerOf(c)).find((e) => e.id === evId);
    if (!ev) return false;
    c.presentLeft--;
    c.pending = { type, idx: i, evId: ev.id, by: id };
  } else if (type === "summon") {
    if (!s || s.done || (c.summonLeft || 0) <= 0) return false; // ขอให้ศาลเรียกพยาน ยกละครั้ง
    c.summonLeft--;
    c.pending = { type, idx: i, by: id };
  } else if (type === "end") {
    c.pending = { type, by: id };
  } else if (type === "lend") {
    if (!c.coIds.includes(id) || c.lent.includes(id)) return false;
    const e = sightingEvent(c, id, evKey);
    if (!e || st(lawyerOf(c)).evidence.some((v) => v.evKey === e.id)) return false;
    c.pending = { type, evKey: e.id, by: id };
  } else return false;
  c.crossLeft = Math.max(0, c.crossEnd - now());
  lazy.engine().releaseBeat();
  return true;
}
function crossNext(c) {
  const p = c.pending;
  c.pending = null;
  if (!p) { c.crossLeft = 0; endRound(c); return; } // หมดเวลาซักค้าน = จบยก
  c.cx = Number.isInteger(p.idx) ? p.idx : c.cx;
  if (p.type === "end") { endRound(c); return; }
  if (p.type === "press") { doPress(c, p); return; }
  if (p.type === "lend") { doLend(c, p); return; }
  if (p.type === "summon") { doSummon(c, p); return; }
  if (p.type === "witness") { doWitness(c, p); return; }
  if (p.type === "present") { doPresent(c, p); return; }
  enterCross(c);
}
function doPress(c, p) {
  const s = c.list[p.idx];
  s.pressed = true;
  c.pressLeft--;
  const ctx = ctxOf(c);
  const steps = [cam("defense"), shout("L", "holdit"), line(c, "L", "pressLawyer", ctx), cam("witness")];
  if (s.alibi && RULES.pressReveals) {
    // กดดันเจอ 📍: เห็นว่ามีข้อแก้ตัว (ไม่แตก · ข้อแก้ตัวยังอยู่) — ทนายเลี่ยงได้ หรือใช้พยานทะลุ (สมดุล 2026-11-20)
    s.alibiShown = true;
    steps.push(line(c, "D", "pressAlibiDef", ctx), cam("judge"), line(c, "J", "pressAlibiJudge", ctx), cam("defense"), inner(c, "pressAlibiInner", ctx));
  } else if (s.alibi) {
    s.alibi = false;
    s.alibiShown = true;
    consumeAlibi(c, 1);
    steps.push(line(c, "D", "pressAlibiDef", ctx), cam("judge"), line(c, "J", "pressAlibiJudge", ctx));
    const e = s.evKey && (match.courtLog || []).find((x) => x.id === s.evKey);
    const got = e ? addEvidence(lawyerOf(c), e) : null;
    if (got) steps.push({ k: "present", ev: evPub(got), ms: 1500 });
    steps.push(cam("defense"), inner(c, "pressAlibiInner", ctx));
  } else if (s.kind === "lie" || !s.pos) {
    // โกหก (ไม่มีข้อแก้ตัว) หรือคำปฏิเสธที่จริง = ยืนยันคำเดิม ไม่มีผล — ถ้อยคำกองเดียวกัน ห้ามบอกใบ้
    // คำใบ้จากผู้พิพากษา: ประโยคนี้เกี่ยวกับเรื่องอะไร (พูดเหมือนกันทั้งจริงและโกหก)
    steps.push(line(c, "D", "pressHoldDef", ctx), cam("judge"), line(c, "J", "pressHint", { ...ctx, subject: subjectOf(s) }), cam("defense"), inner(c, "pressNothingInner", ctx));
  } else {
    // ประโยคจริงโดนกดดัน = รับสารภาพต่อหน้าศาล → จำเลยเสียความน่าเชื่อถือ (ผู้ใช้ 2026-11-20)
    steps.push(line(c, "D", "pressTruthDef", ctx), cam("defense"), line(c, "L", "pressConfessLawyer", ctx, "red"),
      cam("witness"), hurtS("D", RULES.confess), line(c, "D", "pressConfessDef", ctx), cam("judge"), line(c, "J", "pressConfessJudge", ctx));
    s.done = true;
    c.hits = (c.hits || 0) + 1;
    credHit(c, "D", RULES.confess, steps);
    if (c.cred.D > 0) steps.push(cam("defense"), inner(c, "pressConfessInner", ctx));
  }
  beat(c, steps, afterAction);
}
function doLend(c, p) {
  const e = (match.courtLog || []).find((x) => x.id === p.evKey);
  c.lent.push(p.by);
  const got = e ? addEvidence(lawyerOf(c), e, { cap: RULES.evidenceCap }) : null;
  const co = who(match.players[p.by]);
  const ctx = ctxOf(c, { C: co, skill: e && e.skill, target: e && e.targetName, turn: e && e.round });
  const steps = [cam("cocounsel", p.by), say("T", co, P(c, "coLend", ctx), null, p.by)];
  if (got) steps.push({ k: "present", ev: evPub(got), ms: 1500 });
  beat(c, steps, afterAction);
}
function doPresent(c, p) {
  const ev = liveEvidence(lawyerOf(c)).find((e) => e.id === p.evId);
  if (!ev) { enterCross(c); return; }
  const ctx = ctxOf(c, { ev: ev.name });
  // หลักฐานชี้ขาด (จำเลยหมดความน่าเชื่อถือ) = คลิปฉากจบเล่นแทนทั้งก้อน — ห้ามเสียงตะโกน/เสียงยื่นหลักฐานก่อนคลิป (กฎผู้ใช้ 2026-11-03)
  const fin = isFinale(c, c.list[p.idx], ev);
  const steps = fin ? [cam("defense")] : [cam("defense"), shout("L", "takethat"), line(c, "L", "presentLawyer", ctx), { k: "present", ev: evPub(ev), ms: 1500 }];
  c.held = { idx: p.idx, evId: ev.id, objected: false };
  const counsel = liveIds(c, c.counselIds);
  if (c.counselLeft > 0 && counsel.length) {
    const humans = humansIn(c, c.counselIds);
    beat(c, steps, (cc) => {
      if (humans.length) wait(cc, "objectWindow", RULES.sec.object, resolvePresent);
      else { if (Math.random() < RULES.aiObject) cc.held.objected = counsel[0]; resolvePresent(cc); }
    });
    return;
  }
  beat(c, steps, resolvePresent);
}
// ฝ่ายค้านกด คัดค้าน! (socket courtObject)
function object(id) {
  const c = court();
  if (!c || c.phase !== "objectWindow" || !c.held || c.held.objected || c.counselLeft <= 0) return false;
  if (!c.counselIds.includes(id) || c.outIds.includes(id)) return false;
  c.held.objected = id;
  lazy.engine().releaseBeat();
  return true;
}
function resolvePresent(c) {
  const h = c.held;
  c.held = null;
  const L = lawyerOf(c);
  const s = c.list[h.idx];
  const ev = liveEvidence(L).find((e) => e.id === h.evId);
  if (!s || !ev) { afterAction(c); return; }
  const r = presentResult(s, ev, c.sideId);
  const steps = [];
  const ctx = ctxOf(c, { ev: ev.name, skill: ev.skill, target: ev.targetName, turn: ev.round });
  if (h.objected) {
    c.counselLeft--;
    s.presentTried = true;
    const cn = who(match.players[h.objected]) || c.names.C;
    steps.push(cam("prosecution", h.objected), shout("C", "objection", cn), say("C", cn, P(c, "counselObject", ctx), null, h.objected), cam("judge"));
    // ทายใจ: หลักฐานจะจับได้จริง = ปัดตก (หลักฐานไม่เสีย) · หลักฐานผิดอยู่แล้ว = ฝ่ายจำเลย −1 (คัดค้านมั่ว)
    if (r.kind === "hit" || r.kind === "pierce" || r.kind === "alibi") {
      steps.push(line(c, "J", "counselJudgeOk", ctx), cam("defense"), inner(c, "counselInnerOk", ctx));
      if (chance(0.5)) steps.push(cam("prosecution", h.objected), say("C", cn, P(c, "counselCheer", { ...ctx, C: cn }), null, h.objected));
    } else {
      steps.push(line(c, "J", "counselJudgeBad", ctx), hurtS("D", RULES.counselMiss), inner(c, "counselInnerBad", ctx));
      credHit(c, "D", RULES.counselMiss, steps);
    }
    presentOut(c, steps, ctx);
    beat(c, steps, afterAction);
    return;
  }
  if (r.kind === "irrelevant" || r.kind === "wrong") {
    s.presentTried = true;
    const [why, wctx] = whyNot(s, ev, c.sideId); // เหตุผลจากรายละเอียดที่เทียบ (ทั้งโกหกและจริง — ไม่บอกใบ้)
    steps.push(cam("judge"), line(c, "J", why, { ...ctx, ...wctx }), hurtS("L", r.dL), cam("witness"), line(c, "D", "wrongDefendant", ctx), cam("defense"), inner(c, "wrongInner", ctx));
    credHit(c, "L", r.dL, steps);
    coSays(c, steps, "coCheer", ctx, 0.6);
    aside(c, steps, ctx, 0.2);
  } else if (r.kind === "alibi") {
    ev.used = true;
    s.alibi = false;
    s.alibiShown = true;
    if (!RULES.pinSpends) consumeAlibi(c, 1);
    steps.push(cam("witness"), line(c, "D", "alibiDefendant", ctx), cam("judge"), line(c, "J", "alibiJudge", ctx), hurtS("L", r.dL), cam("defense"), inner(c, "alibiInner", ctx));
    credHit(c, "L", r.dL, steps);
    coSays(c, steps, "coCheer", ctx, 0.5);
  } else {
    ev.used = true;
    s.done = true;
    if (s.alibi) { s.alibi = false; s.alibiShown = true; if (!RULES.pinSpends) consumeAlibi(c, 1); }
    c.proven.push(s.text);
    c.hits++;
    const key = r.kind === "pierce" ? null : { weapon: "hitWeapon", foot: "hitFoot", receipt: "hitReceipt", witness: "hitWitness" }[ev.type];
    if (!c.finaleUsed && c.cred.D - r.dD <= 0) {
      // ฉากจบ: คลิป "ผมขอคัดค้าน" (มีเสียงในตัว) เงียบเพลงศาลระหว่างคลิป → หลักฐาน/ดาเมจหลังคลิป → คำตัดสิน
      c.finaleUsed = true;
      c.silent = true;
      steps.push(cam("defense"), { k: "clip", src: FINALE.src, ms: FINALE.ms }, { k: "present", ev: evPub(ev), ms: 1500 }, cam("witness"), hurtS("D", r.dD), line(c, "D", "defOne", ctx));
      c.cred.D = 0;
    } else {
      steps.push(shout("L", "objection"), cam("defense"), r.kind === "pierce" ? line(c, "L", "pierceLawyer", ctx, "red") : line(c, "L", key || "hitWeapon", ctx, "red"),
        { k: "clash", ms: 1500 }, cam("witness"), hurtS("D", r.dD), line(c, "D", "hitDefendant", ctx), cam("judge"), line(c, "J", r.kind === "pierce" ? "pierceJudge" : "hitJudge", ctx));
      credHit(c, "D", r.dD, steps);
      if (c.cred.D > 0) {
        if (chance(0.5)) steps.push(cam("defense"), inner(c, "hitInner", ctx));
        coSays(c, steps, "coHit", ctx, 0.5);
        const g = chance(0.35) ? someone(c, c.galleryIds) : null;
        if (g) steps.push(cam("wide"), sayP("G", g, P(c, "galleryCheer", { ...ctx, G: who(g) })));
        const cs = c.counselIds.length && chance(0.4) ? someone(c, c.counselIds) : null;
        if (cs) steps.push(cam("prosecution", cs.id), sayP("C", cs, P(c, "counselCheer", { ...ctx, C: who(cs) })));
      }
    }
    if (r.healL > 0 && c.cred.L < RULES.cred) {
      c.cred.L = Math.min(RULES.cred, c.cred.L + r.healL);
      steps.push(healS("L", r.healL), inner(c, "healInner", ctx));
    }
    if (r.reveal) {
      let any = false;
      for (const q of c.list) if (!q.done && q.alibi) { q.alibiShown = true; any = true; }
      if (any) steps.push(inner(c, "revealInner", ctx));
    }
  }
  presentOut(c, steps, ctx);
    beat(c, steps, afterAction);
}
// ความน่าเชื่อถือลด + บทตามเกณฑ์ (≤2 / 1)
function credHit(c, side, n, steps) {
  c.cred[side] = Math.max(0, c.cred[side] - n);
  const v = c.cred[side];
  const ctx = ctxOf(c);
  if (v > 0 && v <= 2 && c.warned[side] !== (v === 1 ? 1 : 2)) {
    c.warned[side] = v === 1 ? 1 : 2;
    if (side === "D") {
      steps.push(cam("witness"), line(c, "D", v === 1 ? (chance(0.5) ? "defOne" : "crossFinalDef") : "defLow", ctx));
      if (v === 2) steps.push(cam("judge"), line(c, "J", "judgeWarnD", ctx));
      if (v === 1) steps.push(cam("defense"), inner(c, "crossFinal", ctx));
    } else {
      steps.push(cam("defense"), inner(c, v === 1 ? "lawOne" : "lawLow", ctx));
      if (v === 2) steps.push(cam("judge"), line(c, "J", "judgeWarnL", ctx));
    }
  }
}
function afterAction(c) {
  if (verdictDue(c)) { toVerdict(c); return; }
  if (c.list && c.list.every((s) => s.done)) { endRound(c); return; }
  enterCross(c);
}
function isFinale(c, s, ev) {
  if (!s || !ev || c.finaleUsed) return false;
  const r = presentResult(s, ev, c.sideId);
  return (r.kind === "hit" || r.kind === "pierce") && c.cred.D - r.dD <= 0;
}
// ยื่นครบโควตาของยก (ยังเหลือประโยค) — บทสั้นๆ ให้รู้ว่ายกนี้คัดค้านไม่ได้แล้ว
function presentOut(c, steps, ctx) {
  if ((c.presentLeft || 0) > 0 || verdictDue(c) || !c.list || c.list.every((s) => s.done)) return;
  steps.push(cam("defense"), inner(c, "presentOutInner", ctx));
  if (chance(0.5)) steps.push(cam("judge"), line(c, "J", "presentOutJudge", ctx));
  else steps.push(cam("witness"), line(c, "D", "presentOutDef", ctx));
}
function verdictDue(c) { return c.cred.L <= 0 || c.cred.D <= 0; }

// ---------- ประชาชน ----------
function endRound(c) {
  // ทั้งยกไม่คัดค้านเลย ทั้งที่มีหลักฐานในมือและยังมีประโยคค้าง = ทนายเสียความน่าเชื่อถือ (กันการนั่งเฉยรอเสมอ)
  if (RULES.idlePenalty && !c.idleDone && (c.presentLeft || 0) >= RULES.presentPer && liveEvidence(lawyerOf(c)).length && c.list && c.list.some((x) => !x.done)) {
    c.idleDone = true; // ยกละครั้ง (ล้างตอนเริ่มยกใหม่)
    const ctx = ctxOf(c);
    const steps = [cam("judge"), gavelS(1), line(c, "J", "idleJudge", ctx), hurtS("L", RULES.idlePenalty)];
    credHit(c, "L", RULES.idlePenalty, steps);
    steps.push(cam("defense"), inner(c, "idleInner", ctx));
    beat(c, steps, (cc) => { if (verdictDue(cc)) toVerdict(cc); else endRound(cc); });
    return;
  }
  nextRound(c);
}
function nextRound(c) {
  if (verdictDue(c) || c.round >= c.rounds) { toVerdict(c); return; }
  startTestimony(c);
}
// เหตุการณ์ของจำเลยที่ viewer เห็นเอง (พยาน/ผู้ช่วยทนาย)
function sightingsOf(c, viewerId) {
  return (match.courtLog || []).filter((e) => e.actorId === c.sideId && (e.seenBy || []).includes(viewerId));
}
function sightingEvent(c, viewerId, key) {
  return sightingsOf(c, viewerId).find((e) => e.id === key) || null;
}
// ประชาชนเลือกฝ่าย (socket courtSide { side: L|D }) — เลือกได้ตั้งแต่เปิดศาล · เปลี่ยนได้ RULES.sideChanges ครั้ง
function side(id, sd) {
  const c = court();
  if (!c || (sd !== "L" && sd !== "D") || !c.galleryIds.includes(id) || c.outIds.includes(id) || c.phase === "verdict") return false;
  const cur = c.sides[id];
  if (cur === sd) return false;
  if (cur) {
    if (c.sideChanged.filter((x) => x === id).length >= RULES.sideChanges) return false;
    c.sideChanged.push(id);
  }
  c.sides[id] = sd;
  if (c.phase === "sides" && humansIn(c, c.galleryIds).every((g) => c.sides[g])) lazy.engine().releaseBeat();
  else lazy.view().broadcastState();
  return true;
}
// socket courtGallery { e: cheer|boo|throw|witnessL|witnessD, evKey } — ทำตามฝ่ายที่เลือก
//  เชียร์ = ฝ่ายตัวเอง +1 · โห่/ปา = อีกฝ่าย −1 (ต่อยกต่อฝ่าย: เชียร์ได้ผลครั้งเดียว · โห่+ปาได้ผลรวมครั้งเดียว · ไม่ทำให้ต่ำกว่า 1) · ยกละ 1 ครั้งต่อคน
//  พยาน (ครั้งเดียวต่อคดี) ได้ระหว่างซักค้าน: witnessL (ฝ่ายทนาย) = ยื่นเหตุการณ์ที่ตัวเองเห็นเป็นหลักฐาน · witnessD (ฝ่ายจำเลย) = ข้อแก้ตัว +1
const EMO = { cheer: "👏", boo: "👎", throw: "🍅" };
const REACT_PHASES = new Set(["testify", "cross", "beat", "objectWindow"]);
function gallery(id, { e, evKey } = {}) {
  const c = court();
  if (!c || !c.galleryIds.includes(id) || c.outIds.includes(id)) return false;
  const p = match.players[id];
  const sd = c.sides[id];
  if (!p || !p.alive || !sd) return false;
  const other = sd === "L" ? "D" : "L";
  if (e === "cheer" || e === "boo" || e === "throw") {
    if (!REACT_PHASES.has(c.phase) || c.rx[id]) return false;
    c.rx[id] = { e };
    if (!c.took.includes(id)) c.took.push(id);
    const tgt = e === "cheer" ? sd : other;
    // ผู้ใช้ 2026-11-21: ต่อฝ่ายต่อยก เชียร์ได้ผล +1 ครั้งเดียว · โห่/ปา (ใช้ช่องเดียวกัน) −1 ครั้งเดียว — กดเพิ่มได้แค่ฉาก/อีโมจิ
    const slot = e === "cheer" ? "cheer" : "boo";
    const got = c.tally[`${slot}${tgt}`];
    // โห่/ปา ดันความน่าเชื่อถือต่ำกว่า galleryFloor (3) ไม่ได้ (ผู้ใช้ 2026-11-21 — ใช้กับประชาชนเท่านั้น)
    if (!got && e !== "cheer" && c.cred[tgt] <= RULES.galleryFloor) c.booIgnored = true;
    if (!got && (e === "cheer" ? c.cred[tgt] < RULES.cred : c.cred[tgt] > RULES.galleryFloor)) {
      c.cred[tgt] += e === "cheer" ? 1 : -1;
      c.tally[`${slot}${tgt}`] = true;
      updateMusic(c);
    }
    if (e === "cheer") { const t = c.cheers[id] || (c.cheers[id] = { L: 0, D: 0 }); t[sd]++; }
    if (e === "throw") { c.throws++; c.lastThrow = id; }
    c.feed.push({ id, e: EMO[e], side: tgt, seq: ++c.feedSeq });
    if (c.feed.length > 8) c.feed.shift();
    c.rxQueue.push({ id, e: EMO[e], side: tgt });
    if (c.throws > RULES.throwKick && !c.outIds.includes(c.lastThrow)) { c.outIds.push(c.lastThrow); c.kickQueue = c.lastThrow; }
    lazy.view().broadcastState();
    return true;
  }
  if (e === "witnessL" || e === "witnessD") {
    if (c.phase !== "cross" || c.pending || c.witnessUsed.includes(id)) return false;
    if ((e === "witnessL" && sd !== "L") || (e === "witnessD" && sd !== "D")) return false;
    let key = null;
    if (e === "witnessL") {
      const ev = sightingEvent(c, id, evKey);
      if (!ev || st(lawyerOf(c)).evidence.some((v) => v.evKey === ev.id)) return false;
      key = ev.id;
    }
    c.pending = { type: "witness", by: id, e, evKey: key };
    c.crossLeft = Math.max(0, c.crossEnd - now());
    lazy.engine().releaseBeat();
    return true;
  }
  return false;
}
// ปฏิกิริยาประชาชนที่ค้าง → ฉากสั้นต้นจังหวะถัดไป (เสียงเชียร์/โห่ + 1 บรรทัด · ไล่คนปาเกิน)
function galleryPrelude(c) {
  const out = [];
  if (!c.rxQueue || !c.rxQueue.length) return out;
  const rx = c.rxQueue.splice(0);
  const ctx = ctxOf(c);
  out.push(cam("wide"), { k: "gallery", rx, ms: 1800 });
  const r = rx[rx.length - 1];
  const g = who(match.players[r.id]);
  const key = r.e === "👏" ? "galleryCheer" : r.e === "👎" ? "galleryBoo" : "galleryThrow";
  out.push(say("G", g, P(c, key, { ...ctx, G: g }), null, r.id));
  if (rx.some((x) => x.e === "🍅") && chance(0.5)) out.push(cam("defense"), inner(c, "galleryTomatoGag", ctx));
  if (c.kickQueue) {
    const id = c.kickQueue, kg = who(match.players[id]);
    c.kickQueue = null;
    out.push({ k: "kick", id, ms: 700 }, say("J", JUDGE, P(c, "galleryKick", { ...ctx, G: kg }), "red"), say("G", kg, P(c, "galleryKickLine", { ...ctx, G: kg }), null, id));
  } else if (c.booIgnored) out.push(gavelS(1), cam("judge"), line(c, "J", "galleryFloorJudge", ctx));
  else if (chance(0.5)) out.push(gavelS(1), cam("judge"), line(c, "J", "galleryJudge", ctx));
  c.booIgnored = false;
  return out;
}
function doWitness(c, p) {
  const id = p.by, g = who(match.players[id]);
  const ctx = ctxOf(c);
  c.witnessUsed.push(id);
  c.witnessSide[id] = p.e === "witnessL" ? "L" : "D";
  if (!c.took.includes(id)) c.took.push(id);
  const steps = [];
  if (p.e === "witnessL") {
    const ev = (match.courtLog || []).find((x) => x.id === p.evKey);
    const got = ev ? addEvidence(lawyerOf(c), ev, { cap: RULES.evidenceCap }) : null;
    steps.push(cam("cocounsel", id), say("T", g, P(c, "witnessL", { ...ctx, skill: ev && ev.skill, target: ev && ev.targetName, turn: ev && ev.round }), null, id));
    if (got) steps.push({ k: "present", ev: evPub(got), ms: 1500 });
  } else {
    const D = match.players[c.sideId];
    if (D && !D.summon) D.courtAlibi = Math.min(RULES.maxAlibi, (D.courtAlibi || 0) + 1);
    steps.push(cam("cocounsel", id), say("T", g, P(c, "witnessD", ctx), null, id));
  }
  steps.push(cam("judge"), line(c, "J", "witnessJudge", ctx));
  beat(c, steps, afterAction);
}
// เหตุการณ์ของจำเลยที่ "เรื่องตรง" กับประโยค (ท่า/เป้า/เทิร์น/การเดิน) — ใช้กับขอให้ศาลเรียกพยาน
function subjectEvents(c, s) {
  const k = (s && s.k) || {};
  return (match.courtLog || []).filter((e) => e.actorId === c.sideId && e.kind !== "note" && (
    (k.skill != null && e.skill === k.skill) || (k.target != null && e.targetName === k.target) || (k.claim != null && (e.targetName === k.claim || e.skill === k.claim))
    || (k.turn != null && e.round === k.turn) || (k.from != null && e.kind === "move" && e.round >= k.from)
    || (s.form === "firstVictim" && !!e.targetName)));
}
// ขอให้ศาลเรียกพยาน (ยกละครั้ง): หลักฐาน 1 ชิ้นเรื่องเดียวกับประโยคที่ดูอยู่ · ไม่มีบันทึก = ผู้พิพากษาบอกว่าไม่มี
function doSummon(c, p) {
  const s = c.list[p.idx];
  const ctx = ctxOf(c, { subject: subjectOf(s) });
  const held = new Set(st(lawyerOf(c)).evidence.map((v) => v.evKey));
  const pool = subjectEvents(c, s).filter((e) => !held.has(e.id));
  const steps = [cam("defense"), line(c, "L", "summonLawyer", ctx), cam("judge"), gavelS(1)];
  const ev = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  const got = ev ? addEvidence(lawyerOf(c), ev, { cap: RULES.evidenceCap, source: "summon" }) : null;
  if (got) steps.push(line(c, "J", "summonJudge", ctx), { k: "present", ev: evPub(got), ms: 1500 }, cam("defense"), inner(c, "summonInner", ctx));
  else steps.push(line(c, "J", "summonNone", ctx), cam("defense"), inner(c, "summonNoneInner", ctx));
  beat(c, steps, afterAction);
}
function policeEvidence(c) {
  const L = lawyerOf(c);
  const held = new Set(st(L).evidence.map((v) => v.evKey));
  const evs = (match.courtLog || []).filter((e) => e.actorId === c.sideId && e.kind !== "note" && !held.has(e.id));
  const eyes = [c.lawyerId, ...c.coIds, ...c.galleryIds];
  const unseen = shuffle(evs.filter((e) => !(e.seenBy || []).some((id) => eyes.includes(id))));
  const seen = shuffle(evs.filter((e) => !unseen.includes(e)));
  const out = [];
  for (const e of [...unseen, ...seen]) {
    if (out.length >= RULES.policeEvidence) break;
    const v = addEvidence(L, e, { cap: RULES.evidenceCap, source: "police" });
    if (v) out.push(v);
  }
  return out;
}

// ---------- คำตัดสิน ----------
function toVerdict(c) {
  let w = "tie";
  if (c.cred.D <= 0) w = "guilty";
  else if (c.cred.L <= 0) w = "free";
  else if (c.cred.D < c.cred.L) w = "guilty";
  else if (c.cred.L < c.cred.D) w = "free";
  // ชนะคดีทุกทาง (ครบยก/รับสารภาพ/ผู้ช่วยพลาด) = คลิป "ผมขอคัดค้าน" ก่อนคำตัดสิน ถ้ายังไม่ได้เล่นตอนยื่นหลักฐาน (ผู้ใช้ 2026-11-21)
  //  เงียบเพลงศาลระหว่างคลิป (silent + phase beat) แล้วกลับมาตัดสินใหม่
  if (w === "guilty" && !c.finaleUsed) {
    c.finaleUsed = true;
    c.silent = true;
    beat(c, [cam("defense"), { k: "clip", src: FINALE.src, ms: FINALE.ms }], toVerdict);
    return;
  }
  const winSide = w === "guilty" ? "L" : w === "free" ? "D" : null;
  const rewards = [];
  if (winSide) {
    // ประชาชนฝ่ายที่ชนะที่มีส่วนร่วม (เชียร์/โห่/ปา/พยาน) = พลังชีวิต +1 · พยาน +2 เหรียญด้วย
    const ids = new Set(c.took.filter((id) => c.sides[id] === winSide && !c.sideChanged.includes(id))); // เปลี่ยนฝ่ายแล้ว = สละรางวัล
    for (const id of ids) {
      const p = match.players[id];
      if (!p || !p.alive || c.outIds.includes(id)) continue;
      rewards.push({ id, name: who(p), hp: 1, ...(c.witnessSide[id] === winSide ? { gold: 2 } : {}) });
    }
  }
  const heal = w === "guilty" ? Math.max(0, c.cred.L) : 0;
  c.verdict = { w, rewards, ...(w === "free" ? { lawyerDmg: RULES.freeDmg, lawyerStun: RULES.freeStun } : {}), ...(w === "guilty" ? { lawyerHeal: heal, defendantDmg: RULES.guiltyDmg } : {}) };
  const ctx = ctxOf(c);
  const steps = [cam("judge"), gavelS(3), line(c, "J", w === "guilty" ? "verdictGuilty" : w === "free" ? "verdictFree" : "verdictTie", ctx), { k: "verdict", w, ms: 3800 }];
  if (w === "guilty") {
    steps.push(cam("defense"), inner(c, "afterGuiltyLawyer", ctx), cam("witness"), line(c, "D", "afterGuiltyDef", ctx), cam("judge"), line(c, "J", "afterGuiltyJudge", ctx));
    if (heal > 0) steps.push(cam("defense"), healS("L", heal), inner(c, "afterGuiltyHeal", { ...ctx, n: heal }));
  }
  else if (w === "free") steps.push(cam("witness"), line(c, "D", "afterFreeDef", ctx), cam("defense"), inner(c, "afterFreeLawyer", ctx));
  else steps.push(line(c, "J", "afterTieJudge", ctx), cam("defense"), inner(c, "afterTieInner", ctx));
  beat(c, steps, applyVerdict, "verdict");
}
function applyVerdict(c) {
  const combat = lazy.combat(), engine = lazy.engine();
  const L = lawyerOf(c), D = defendantOf(c);
  const v = c.verdict;
  const units = defUnits(c);
  match.court = null;
  if (L && L.naruhodo) L.naruhodo.ultReady = round() + RULES.ultCd;
  if (v.w === "guilty" && units.some((u) => u.alive)) {
    // มีความผิด = จำเลย −9 ลดเกราะก่อน (2026-11-21 · เดิมตายแน่นอน) · ต้นตอ = ทนาย (ตายจากนี้ = ทนายสังหาร) · ระบบคู่ = ทั้งคู่
    for (const u of units) {
      if (!u.alive) continue;
      combat.withEffectSource(L, () => {
        lazyRequire("./element").withElement("bolt", () => combat.dealMixed(u, RULES.guiltyDmg, false)); // สายฟ้า ⚡ ตอนตัดสิน "คัดค้าน!" (ผู้ใช้ 2026-12-07)
        if (u.alive && u.hp <= 0) combat.instantDeath(u);
      });
      engine.log(`⚖️ ${u.name} มีความผิด — −${RULES.guiltyDmg}`);
      if (!u.alive) { u.pos = null; engine.log(`💀 ${u.name} ตกรอบ!`); }
    }
    // ชนะคดี = ทนายฟื้นพลังชีวิตเท่าความน่าเชื่อถือที่เหลือ (ผู้ใช้ 2026-11-20 · ท่อ healHp ปกติ — ติดห้ามฟื้นก็ไม่ได้)
    if (L && L.alive && v.lawyerHeal > 0) {
      const got = combat.healHp(L, v.lawyerHeal);
      if (got) engine.log(`⚖️ ${L.name} ชนะคดี — ฟื้นพลังชีวิต ${got}`);
    }
  } else if (v.w === "free" && L && L.alive) {
    combat.withEffectSource(null, () => combat.dealMixed(L, RULES.freeDmg, false));
    if (L.alive && L.hp <= 0) combat.instantDeath(L);
    if (!L.alive) L.pos = null;
    else {
      L.statuses.stun = Math.max(L.statuses.stun || 0, RULES.freeStun);
      const a = match.action;
      if (a && match.actorId === L.id) { a.locked = true; a.noStrike = true; a.noSkill = true; } // แพ้คดี = ตานี้ทำอะไรต่อไม่ได้
    }
    engine.log(`⚖️ ${D ? D.name : "จำเลย"} ไม่มีความผิด — ${L.name} −${RULES.freeDmg} + สตั้น ${RULES.freeStun} เทิร์น`);
  } else engine.log("⚖️ คดีไม่มีข้อสรุป");
  for (const r of v.rewards) {
    const p = match.players[r.id];
    if (!p || !p.alive) continue;
    combat.healHp(p, r.hp);
    if (r.gold) engine.addGold(p, r.gold);
  }
}

// ---------- เพลง ----------
function updateMusic(c) {
  if (c.silent && c.phase === "beat") { if (c.music !== null) { c.music = null; c.musicAt = lazy.engine().nextTransformCounter(); } return; }
  c.silent = false;
  let m = "think";
  if (c.phase === "opening" || c.phase === "testimony" || c.phase === "testify") m = c.hits > 0 ? "objection" : "trial";
  else if (c.hits > 0) m = "objection";
  if (c.cred.L <= 2) m = "trouble";
  if (c.cred.D <= 2) m = "cornered";
  if (c.cred.D === 1) m = "pursuit";
  if (c.verdict && c.verdict.w === "guilty") m = "victory";
  if (m !== c.music) { c.music = m; c.musicAt = lazy.engine().nextTransformCounter(); }
}

// ---------- state ต่อผู้ชม ----------
function view(viewerId, controlId) {
  const c = court();
  if (!c) return null;
  const ids = [viewerId, controlId].filter(Boolean);
  const isDef = ids.some((id) => isDefUnit(c, id)) || c.counselIds.some((id) => ids.includes(id));
  const isLaw = ids.includes(c.lawyerId) || c.coIds.some((id) => ids.includes(id));
  const me = controlId || viewerId;
  return {
    id: c.id, phase: c.phase, round: c.round, rounds: c.rounds, deadline: c.deadline,
    lawyerId: c.lawyerId, defendantId: c.defendantId, defendantUnits: (c.defendantUnits || []).map((u) => ({ ...u })), coIds: [...c.coIds], counselIds: [...c.counselIds], galleryIds: [...c.galleryIds], outIds: [...c.outIds],
    cred: { ...c.cred },
    list: c.list ? c.list.map((s) => ({ text: s.text, done: s.done, pressed: s.pressed, presentTried: s.presentTried, alibiShown: s.alibiShown, ...(isDef ? { alibi: s.alibi, kind: s.kind, blind: !!s.blind } : {}) })) : null,
    cx: c.cx,
    pool: isDef && c.phase === "testimony" && c.pool ? c.pool.map((s) => ({ key: s.key, text: s.text, kind: s.kind, blind: !!s.blind })) : null, // blind = คำโกหกลับ (🌫 ฝั่งจำเลยเท่านั้น)
    maxBlind: isDef && c.phase === "testimony" ? RULES.maxBlind : undefined,
    minLies: isDef && c.phase === "testimony" && c.pool ? minLiesOf(c.pool) : undefined, nStatements: isDef && c.phase === "testimony" && c.pool ? statementsOf(c.pool) : undefined, // เลือก nStatements ประโยค · ปฏิเสธ (🎭) พอดี minLies
    alibiLeft: isDef ? alibiTotal(c) : undefined,
    evidence: isLaw ? liveEvidence(lawyerOf(c)) : undefined,
    sightings: me && !isDefUnit(c, me) ? sightingsOf(c, me).map((e) => { const icon = Ev.iconFor(e.type, e.id); return { key: e.id, desc: descOf(e), icon, name: Ev.EV_ICON_NAMES[icon] || "", type: e.type }; }) : [],
    witnessUsed: [...c.witnessUsed], lent: [...c.lent],
    rx: Object.keys(c.rx), // ประชาชนที่ใช้สิทธิ์เชียร์/โห่/ปาในยกนี้แล้ว
    sides: { ...c.sides }, feed: c.feed.slice(), summonLeft: c.summonLeft,
    sideChangeLeft: me && c.galleryIds.includes(me) ? (c.sides[me] ? Math.max(0, RULES.sideChanges - c.sideChanged.filter((x) => x === me).length) : 1) : undefined,
    pressLeft: c.pressLeft, presentLeft: c.presentLeft, counselLeft: c.counselLeft,
    beat: c.beat, verdict: c.verdict, music: c.music,
  };
}
function skip() { return false; } // กดข้ามข้อความ (client) — ไม่มีผลฝั่ง server

// ============================================================
//  รอเดี๋ยว!!! (ปุ่มติดตัว · แทรกตาศัตรู)
// ============================================================
function canHold(p) {
  if (!isNaru(p) || !p.alive || !p.pos) return false;
  if (!lazyRequire("./passiveSeal").on(p)) return false; // ลบสกิลติดตัว = กดไม่ได้
  const s = st(p);
  if (round() < s.holdReady || (p.statuses.stun || 0) > 0 || ((p.statuses.sleep || 0) > 0 && !p.sleepFresh)) return false;
  if (match.gameState !== "ACTION" || !match.action || match.action.extra || match.court || match.holdIt || match.timeFreeze) return false;
  const actor = match.players[match.actorId];
  if (!actor || actor.id === p.id || !actor.alive || !actor.pos || actor.summon) return false;
  if (lazy.combat().sameTeam(p, actor) || (lazyRequire("./duo").sideKey(actor) || actor.id) === (lazyRequire("./duo").sideKey(p) || p.id)) return false;
  if (boxDist(p, actor) > HOLD.range || lazy.vis().hiddenFrom(p, actor)) return false;
  return true;
}
function holdIt(id) {
  const p = match.players[id];
  if (!canHold(p)) return false;
  const s = st(p), engine = lazy.engine();
  const actor = match.players[match.actorId];
  s.holdReady = round() + HOLD.cd;
  s.noMoveNext = true;
  s.holdSever = engine.severStamp();
  match.holdIt = { seq: (match.holdItSeq = (match.holdItSeq || 0) + 1), lawyerId: p.id, actorId: actor.id, phase: "flash", deadline: now() + HOLD.flash * 1000, result: null };
  engine.boardFx("naruhodoHoldIt", { kind: "shout", id: p.id, by: p.id, targetId: actor.id, from: { ...p.pos }, to: { ...actor.pos } });
  engine.log(`✋ ${p.name} รอเดี๋ยว!!! — แทรกตาของ ${actor.name}`);
  engine.timeStop.interrupt(p.id, "holdIt", match.timeLeft);
  return true;
}
// ฮุค onExtraTurn kind "holdIt": ตาแทรกห้ามทุกอย่างนอกจาก holdItAct (action.holdIt — action.canAct) · ฉาก 待った! ก่อน
function holdStart(p) {
  const a = match.action, h = match.holdIt;
  if (!a || !h || h.lawyerId !== p.id) return;
  a.holdIt = true; a.locked = true; a.noStrike = true; a.noSkill = true; a.movLeft = HOLD.move;
  const engine = lazy.engine();
  engine.skillBeat(HOLD.flash, () => {
    const hh = match.holdIt;
    if (!hh || hh.lawyerId !== p.id) return;
    hh.phase = "choose";
    hh.deadline = now() + HOLD.secs * 1000;
    hh.clocked = false;
  }, { open: true });
  engine.pausePlayingForCutscene();
}
// ฮุค clockSeconds: กลับจากฉาก 待った! = 15 วิ
function holdClock(p) {
  const h = match.holdIt, a = match.action;
  if (!h || !a || a.extra !== "holdIt" || h.lawyerId !== p.id || h.phase !== "choose" || h.clocked) return 0;
  h.clocked = true;
  return HOLD.secs;
}
function endHold(secs) {
  const engine = lazy.engine();
  engine.skillBeat(secs, () => {}, { open: true });
  engine.pausePlayingForCutscene(null, { endTurn: true });
}
// socket holdItAct { kind: move|gather|object, tile, evId }
function holdItAct(id, { kind, tile, evId } = {}) {
  const p = match.players[id], h = match.holdIt, a = match.action;
  if (!p || !h || h.lawyerId !== id || h.phase !== "choose" || h.result || match.gameState !== "ACTION" || match.actorId !== id || !a || a.extra !== "holdIt") return false;
  const engine = lazy.engine();
  const actor = match.players[h.actorId];
  if (kind === "move") {
    if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.y)) return false;
    a.holdIt = false; a.locked = false;
    let ok = false;
    try { ok = lazy.action().moveTo(id, tile.x, tile.y); } finally { if (match.action === a) { a.holdIt = true; a.locked = true; } }
    if (!ok || !a.moved) return false;
    h.result = { kind: "move" };
    if (match.gameState === "ACTION" && match.actorId === id) endHold(1);
    return true;
  }
  if (!actor || !actor.alive) return false;
  if (kind === "gather") {
    const s = st(p);
    const held = new Set(s.evidence.map((e) => e.evKey));
    const ev = lastEventOf(actorOf(actor).id, held);
    const got = ev ? addEvidence(p, ev) : noteEvidence(p, actor);
    h.result = { kind: "gather", ev: got ? evPub(got) : null };
    engine.boardFx("naruhodoScout", { kind: "gather", id: p.id, by: p.id, targetId: actor.id, from: { ...p.pos }, to: actor.pos ? { ...actor.pos } : null, icon: got ? got.icon : null });
    endHold(1.2);
    return true;
  }
  if (kind === "object") {
    const ev = liveEvidence(p).find((e) => e.id === evId && e.actorId === actorOf(actor).id);
    if (!ev) return false;
    h.evId = ev.id;
    h.result = null;
    if ((actorOf(actor).courtAlibi || 0) > 0 && human(actor)) {
      h.phase = "alibi";
      h.deadline = now() + HOLD.alibi * 1000;
      engine.skillBeat(HOLD.alibi, () => resolveObject(p), { open: true });
      engine.skillBeat(1.2, () => {}, { open: true });
      engine.pausePlayingForCutscene(null, { endTurn: true });
      return true;
    }
    resolveObject(p);
    endHold(1.2);
    return true;
  }
  return false;
}
// ผู้ถูกแทรกสวนด้วยข้อแก้ตัว (socket holdItAlibi)
function holdItAlibi(id) {
  const h = match.holdIt;
  if (!h || h.phase !== "alibi" || h.alibiUsed) return false;
  const actor = match.players[h.actorId];
  const side = actor && actorOf(actor);
  const ok = actor && (actor.id === id || lazyRequire("./duo").controlledId(id) === actor.id || side.id === id);
  if (!ok || (side.courtAlibi || 0) <= 0) return false;
  h.alibiUsed = true;
  lazy.engine().releaseBeat();
  return true;
}
function resolveObject(p) {
  const h = match.holdIt;
  if (!h || !p) return;
  const engine = lazy.engine(), combat = lazy.combat();
  const actor = match.players[h.actorId];
  const ev = liveEvidence(p).find((e) => e.id === h.evId);
  if (ev) ev.used = true;
  h.phase = "choose";
  const side = actor && actorOf(actor);
  if (h.alibiUsed && side && (side.courtAlibi || 0) > 0) {
    side.courtAlibi--;
    combat.withEffectSource(null, () => combat.dealArmorOnly(p, 2, false));
    h.result = { kind: "object", ok: false, ev: ev ? evPub(ev) : null };
    engine.boardFx("naruhodoHoldIt", { kind: "alibi", id: p.id, by: p.id, targetId: h.actorId, icon: ev ? ev.icon : null });
    engine.log(`📍 ${actor.name} ข้อแก้ตัว! คำคัดค้านของ ${p.name} ล้ม — เกราะ −2`);
    return;
  }
  h.result = { kind: "object", ok: true, ev: ev ? evPub(ev) : null };
  const a = match.action;
  const r = a && a.resume;
  if (r && r.action) { r.action.noSkill = true; r.action.noStrike = true; }
  if (actor) {
    actor.statuses.naruhodoObjected = 1;
    st(p).objection = { targetId: actor.id, round: round(), at: engine.severStamp() };
  }
  engine.boardFx("naruhodoHoldIt", { kind: "object", id: p.id, by: p.id, targetId: h.actorId, icon: ev ? ev.icon : null, from: p.pos ? { ...p.pos } : null, to: actor && actor.pos ? { ...actor.pos } : null });
  engine.log(`☝️ ${p.name} คัดค้าน! — ${actor ? actor.name : ""} ใช้สกิล/ตีไม่ได้จนจบตานี้`);
}
// ตาแทรกจบ (ฮุค onActorEnd) — ล้างสถานะ
function holdEnded(p) {
  const h = match.holdIt;
  if (h && h.lawyerId === p.id) match.holdIt = null;
}
function holdView(viewerId, controlId) {
  const h = match.holdIt;
  if (!h) return null;
  const ids = [viewerId, controlId].filter(Boolean);
  const actor = match.players[h.actorId];
  return {
    seq: h.seq, lawyerId: h.lawyerId, actorId: h.actorId, phase: h.phase, deadline: h.deadline, result: h.result || null,
    canAlibi: h.phase === "alibi" && !!actor && (ids.includes(h.actorId) || ids.includes(actorOf(actor).id)) && (actorOf(actor).courtAlibi || 0) > 0 && !h.alibiUsed,
  };
}
