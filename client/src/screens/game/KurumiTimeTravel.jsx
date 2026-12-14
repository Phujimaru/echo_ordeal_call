// ============================================================
//  โทคิซากิ คุรุมิ — ฉากเปลี่ยนเส้นเวลา (Yud Bet ย้อน · Yud Aleph เดินหน้า) · state.kurumiTime
//   { seq, mode: "rewind" | "forward", from, to (เลขเทิร์น), fromArea, toArea (ภูมิภาค), moves: [{ id, from, to }], secs }
//  ผู้ใช้ 2026-12-14: "ไม่เอานาฬิกาหมุนเฉยๆ — ให้เห็นการเปลี่ยนแปลง โลกหมุนย้อน · ย้อนแผนที่ = เห็นเส้นไหลย้อนกลับไปสถานะเดิม แล้วซูมเข้า"
//  ลำดับ (สัดส่วนของ D):
//   0 → back   กระดานลอยขึ้น (requestArenaLeave) · ม่านดำแดง · ลูกโลกถอยออกจากภูมิภาคปัจจุบัน
//   back → spin ลูกโลกหมุนเร่งขึ้น (ย้อน = หมุนกลับทิศ) · เลขเทิร์นนับลง/ขึ้นทีละเทิร์น · ม่านเวลาแดงพาดผ่าน
//               ภูมิภาคเปลี่ยน = เส้นทางสีแดงจากอดีตถึงปัจจุบันหดไหลย้อนกลับไปภูมิภาคเดิม (ดาวหางวิ่งถอยหลัง)
//   spin → dive โลกช้าลง หันภูมิภาคปลายทางเข้ากลาง → ดิ่งลง · crash = แฟลชแดง → กระดานลงใหม่ (requestArenaLand)
//   หลังลง: เส้นแดงของทุกคนไหลจากตำแหน่งตอนนี้กลับไปตำแหน่งในอดีต (window "kurumi-trails" → useCharSocketFx → kurumiFx kurumiTrail)
//  เสียง: ติ๊กต็อกเร่ง (ย้อน = เล่นถอยหลัง) · ติ๊กทุกเลขเทิร์น · ฆ้องตอนชน · เพลงผู้ใช้เล่นผ่าน state.skillMusic (ครั้งเดียวจนจบ)
//  โทนดำ-แดง (ลูกโลกย้อมแดงด้วย filter) · พอร์ทัลเหนือ HUD · dev: window.__kurumiScene("rewind", { fromArea, toArea })
// ============================================================
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import GlobeCanvas from "../../globe/GlobeCanvas";
import { geoDir } from "../../globe/globeCore";
import { clampJourneyArea, journeyArea, areaGeo } from "../../journey/areas";
import {
  REDUCED, clamp01, easeOutCubic, easeInOutCubic, span, aimAngles, setAim, createDiveCamera, slerpDir, glowTexture,
} from "../../oc/intro/diveKit";
import { DiveStreaks, DiveImpact } from "../../oc/intro/DiveFx";
import { requestArenaLand, requestArenaLeave } from "../../journey/arena/arenaLandBus";
import { playSfx } from "../../audio";
import "../../oc/intro/dive.css";
import "./kurumiTimeTravel.css";

const T = { back: 0.14, spin: 0.62, aim: 0.74, dive: 0.76, crash: 0.88 };
const TURNS = 2;      // รอบที่โลกหมุนระหว่างย้อน/เดินหน้า — ต้องเป็นจำนวนเต็ม (เศษรอบ = ภูมิภาคปลายทางค้างอยู่ขอบโลกตอนดิ่ง)
const N = 120, RAD = 8;
const RED = 0xe0122f, DEEP = 0x5a0010;
let lastSeq = 0; // seq ที่เล่นแล้ว (ข้าม remount)

function stepTimes(n, D) {
  const a = T.back * D + 250, b = T.spin * D;
  return Array.from({ length: n }, (_, i) => Math.round(a + (b - a) * Math.pow((i + 1) / n, 0.85)));
}

export default function KurumiTimeTravel({ scene: sceneProp, lowQ = false }) {
  const [dev, setDev] = useState(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined;
    window.__kurumiScene = (mode = "rewind", o = {}) => setDev({ seq: Date.now(), mode, from: 7, to: mode === "rewind" ? 2 : 12, fromArea: o.fromArea || 3, toArea: o.toArea || (mode === "rewind" ? 1 : 3), moves: o.moves || [], secs: 9 });
    return () => { delete window.__kurumiScene; };
  }, []);
  const scene = dev && (!sceneProp || dev.seq > (sceneProp.seq || 0)) ? dev : sceneProp;
  const [run, setRun] = useState(null);
  useEffect(() => {
    if (!scene || !scene.seq || scene.seq <= lastSeq) return;
    lastSeq = scene.seq;
    setRun({ ...scene, D: Math.max(4000, Math.round((scene.secs || 9) * 1000)) });
  }, [scene]);
  if (!run) return null;
  return createPortal(<TimeTravel key={run.seq} s={run} lowQ={lowQ} onDone={() => setRun(null)} />, document.body);
}

function TimeTravel({ s, lowQ, onDone }) {
  const D = s.D;
  const back = s.mode !== "forward";
  const a = clampJourneyArea(s.fromArea || 1);
  const b = clampJourneyArea(s.toArea || a);
  const same = a === b;
  const [phase, setPhase] = useState(0); // 0 ถอย · 1 หมุน · 2 หันเป้า · 3 ดิ่ง · 4 ชน/เผย
  const [num, setNum] = useState(s.from);
  const [beat, setBeat] = useState(0);
  const wrapRef = useRef(null);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, Math.max(0, ms)));
    requestArenaLeave();
    at(T.back * D, () => { setPhase(1); playSfx(back ? "kurumi_rewind" : "kurumi_forward"); });
    const n = Math.abs((s.to || 0) - (s.from || 0));
    const dir = s.to >= s.from ? 1 : -1;
    stepTimes(n, D).forEach((ms, i) => at(ms, () => { setNum(s.from + dir * (i + 1)); setBeat((v) => v + 1); playSfx("kurumi_tick"); }));
    at(T.aim * D, () => setPhase(2));
    at(T.dive * D, () => setPhase(3));
    at(T.crash * D, () => { setPhase(4); playSfx("kurumi_bell"); });
    at((T.crash + (1 - T.crash) * 0.1) * D, requestArenaLand);
    // กระดานลงเสร็จ (~1.1 วิ) แล้วเส้นของทุกคนไหลกลับตำแหน่งเดิม
    //  ไม่ผูกกับตัวจับเวลาของฉาก (ฉากปิดตัวที่ D ก่อนกระดานลงเสร็จ) — ยิงครั้งเดียวต่อ seq
    if (Array.isArray(s.moves) && s.moves.length) setTimeout(() => window.dispatchEvent(new CustomEvent("kurumi-trails", { detail: { moves: s.moves, back } })), T.crash * D + 1300);
    at(D, () => doneRef.current && doneRef.current());
    return () => timers.forEach(clearTimeout);
  }, [D]); // eslint-disable-line react-hooks/exhaustive-deps

  const onReady = (core) => {
    const { THREE, spin } = core;
    const start = performance.now();
    core.setAutoSpin(0);
    core.setDrag(false);
    const dA = geoDir(areaGeo(a)), dB = geoDir(areaGeo(b));
    const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    const disposables = [], added = [];
    const add = (...o) => { spin.add(...o); added.push(...o); };
    const tex = glowTexture(THREE);

    // ---------- เส้นทางอดีต → ปัจจุบัน (เฉพาะภูมิภาคเปลี่ยน) — ย้อน = หดจากปลาย (ปัจจุบัน) กลับไปต้น (อดีต) ----------
    //  ผิวโลกจากภูมิภาคในอดีต (pastDir) ไปภูมิภาคปัจจุบัน (nowDir) · เดินหน้า = ไม่มีเส้น (ภูมิภาคไม่เปลี่ยนในฉากนี้)
    const pastDir = back ? dB : dA, nowDir = back ? dA : dB;
    let tubeGeo = null, glowGeo = null, path = null;
    const headGlowMat = new THREE.SpriteMaterial({ map: tex, color: RED, transparent: true, depthWrite: false, opacity: 0 });
    const headCoreMat = new THREE.SpriteMaterial({ map: tex, color: 0xffd0d6, transparent: true, depthWrite: false, opacity: 0 });
    const headGlow = new THREE.Sprite(headGlowMat), headCore = new THREE.Sprite(headCoreMat);
    add(headGlow, headCore);
    disposables.push(headGlowMat, headCoreMat);
    if (!same) {
      const ang = Math.acos(Math.max(-1, Math.min(1, pastDir.dot(nowDir))));
      const lift = 0.03 + 0.07 * (ang / Math.PI);
      const pts = [];
      for (let i = 0; i <= N; i++) { const t = i / N; pts.push(slerpDir(THREE, pastDir, nowDir, t).multiplyScalar(1.008 + lift * Math.sin(Math.PI * t))); }
      path = new THREE.CatmullRomCurve3(pts);
      tubeGeo = new THREE.TubeGeometry(path, N, 0.0075, RAD, false);
      glowGeo = new THREE.TubeGeometry(path, N, 0.022, RAD, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: RED });
      const glowMat = new THREE.MeshBasicMaterial({ color: DEEP, transparent: true, opacity: 0.55, depthWrite: false });
      add(new THREE.Mesh(glowGeo, glowMat), new THREE.Mesh(tubeGeo, tubeMat));
      disposables.push(tubeGeo, glowGeo, tubeMat, glowMat);
      // ย้อน: เส้นเต็มตั้งแต่ต้น แล้วหด · เดินหน้า (ไม่ควรมี) = ค่อยๆ ลาก
      tubeGeo.setDrawRange(0, back ? tubeGeo.index.count : 0);
      glowGeo.setDrawRange(0, back ? glowGeo.index.count : 0);
    }
    // วงคลื่นเวลาที่ภูมิภาคต้นทาง/ปลายทาง
    const ringAt = (dir, r0, r1) => {
      const geo = new THREE.RingGeometry(r0, r1, 64);
      const mat = new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(dir).multiplyScalar(1.007);
      m.quaternion.setFromUnitVectors(Z, dir);
      add(m);
      disposables.push(geo, mat);
      return { m, mat };
    };
    const rings = [0, 1, 2].map(() => ringAt(dA, 0.03, 0.038));
    const landRing = ringAt(dB, 0.05, 0.064);

    const diveCam = createDiveCamera(core, { lowQ, wrapEl: () => wrapRef.current });
    const aimDir = dA.clone(), base = new THREE.Vector3(), P = new THREE.Vector3(), head = new THREE.Vector3();
    const perSeg = RAD * 6;
    const off = core.onFrame(() => {
      const now = performance.now();
      const u = (now - start) / D;
      // ---------- หมุนโลก: มุมหมุนรอบแกนโลก (ย้อน = กลับทิศ) + เลื่อนฐานจากต้นทางไปปลายทาง ----------
      const k = span(u, T.back, T.spin);
      const turn = (back ? -1 : 1) * TURNS * Math.PI * 2 * (REDUCED ? 0 : easeInOutCubic(k));
      slerpDir(THREE, dA, dB, easeInOutCubic(span(u, T.back + 0.1, T.aim)), base);
      aimDir.copy(base).applyAxisAngle(Y, -turn).normalize();
      const aim = aimAngles(core, aimDir);
      setAim(core, aim.yaw, aim.pitch);

      // ---------- เส้นทางหด/ไหล (ภูมิภาคเปลี่ยน) ----------
      if (path) {
        const f = easeInOutCubic(span(u, T.back + 0.05, T.spin - 0.02)); // 0 → 1
        const shown = back ? 1 - f : f; // ส่วนที่ยังเห็น (จากอดีต)
        const segs = Math.round(shown * N);
        tubeGeo.setDrawRange(0, segs * perSeg);
        glowGeo.setDrawRange(0, segs * perSeg);
        path.getPointAt(clamp01(shown), head);
        const hk = span(u, T.back, T.back + 0.04) * (1 - span(u, T.spin - 0.02, T.spin + 0.03));
        headGlow.position.copy(head); headCore.position.copy(head);
        headGlowMat.opacity = 0.95 * hk; headCoreMat.opacity = hk;
        headGlow.scale.setScalar(0.2 * (1 + 0.15 * Math.sin(now / 70))); headCore.scale.setScalar(0.07);
      }
      // ---------- คลื่นเวลา ----------
      rings.forEach((r, i) => {
        const q = ((u - T.back) * 2.4 + i / 3) % 1;
        const on = u > T.back && u < T.spin;
        r.m.scale.setScalar(1 + (back ? 1 - q : q) * 7);
        r.mat.opacity = on ? 0.8 * Math.sin(Math.PI * q) : 0;
      });
      const lk = span(u, T.aim - 0.04, T.aim + 0.1);
      landRing.m.scale.setScalar(1 + easeOutCubic(lk) * 6);
      landRing.mat.opacity = lk > 0 && lk < 1 ? 0.9 * (1 - lk) : 0;

      // ---------- กล้อง: ถอยออกจากภูมิภาคปัจจุบัน → ระยะปกติ → ดิ่งลงปลายทาง ----------
      if (REDUCED) diveCam.frame(P.set(0, 0, 0), 0, 0);
      else if (u < T.back) {
        const e = 1 - easeInOutCubic(span(u, 0.02, T.back));
        P.copy(dA); spin.localToWorld(P);
        diveCam.frame(P, e, Math.pow(e, 1 / 2.4), { scaleWrap: false, shake: false });
      } else {
        const d = clamp01((u - T.dive) / (T.crash - T.dive));
        P.copy(dB); spin.localToWorld(P);
        diveCam.frame(P, Math.pow(d, 2.4), d);
      }
    });
    return () => {
      off();
      spin.remove(...added);
      disposables.forEach((x) => x.dispose());
      core.world.rotation.set(0, 0, 0);
    };
  };

  const crash = phase >= 4;
  const A = journeyArea(b);
  return (
    <div
      className={`ocd ocd-travel kut ocd-p${Math.max(0, phase - 1)}${crash ? " is-crash" : ""}${lowQ ? " is-lowq" : ""}`}
      data-mode={back ? "rewind" : "forward"}
      style={{ "--rev": `${Math.round((1 - T.crash) * D)}ms`, "--in": `${Math.round(Math.min(700, T.back * D * 0.5))}ms` }}
      aria-hidden="true"
    >
      <div className="ocd-bg kut-bg" />
      <div className="ocd-globe kut-globe" ref={wrapRef}>
        <GlobeCanvas shared={false} layout={{ x: 0, y: 0, s: 1 }} drag={false} sand={!lowQ} autoSpin={0} onReady={onReady} />
      </div>
      {/* ม่านเวลา: แถบแดงพาดผ่านจอทิศเดียวกับการหมุน */}
      {!lowQ && phase >= 1 && phase < 3 && (
        <div className="kut-sweep">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--i": i }} />)}</div>
      )}
      <DiveStreaks show={phase === 0 && !REDUCED} seed={b + 23} lowQ={lowQ} reverse />
      <DiveStreaks show={phase === 3} seed={b + 7} lowQ={lowQ} />
      {/* เลขเทิร์น + ชื่อกระสุน */}
      {phase < 4 && (
        <div className="kut-hud">
          <div className="kut-numeral"><b>{back ? "XII" : "XI"}</b><span>{back ? "Yud Bet" : "Yud Aleph"}</span></div>
          <div className="kut-turn">
            <span className="kut-turn-k">เทิร์น</span>
            <span key={beat} className="kut-turn-n" data-dir={back ? "down" : "up"}>{num}</span>
          </div>
          {!same && <div className="kut-area"><b>{journeyArea(a).numeral}</b><i>⟶</i><b>{A.numeral}</b></div>}
        </div>
      )}
      <DiveImpact area={b} lowQ={lowQ} banner={!same} />
    </div>
  );
}
