// หน้าแรกของโปรแกรม ECHO (ธีม ORDEAL CALL) — เปิดโปรแกรม → สร้างห้อง / เข้าร่วม
//  คำสั่งจริงอยู่ใน main.js ผ่าน window.echo (preload.js) · ลูกโลก = window.EchoGlobe (vendor/globe.js)
//  เพลง main5 เล่นทันทีที่เปิด แล้วส่งตำแหน่งเพลง + ระดับเสียงให้หน้าเกม (#music=main5&mt=…&vol=… ดู client/src/audio.js)
//  มุมขวาบน: ปุ่มเสียง + เมนู หน้าตาเดียวกับในเกม (client/src/components/VolumeControl.jsx · vendor/volume.css)
const $ = (id) => document.getElementById(id);
const SCREENS = ["boot", "home", "host", "join"];
const params = new URLSearchParams(location.search);
// กลับมาจากห้อง (F10/ห้องปิด) — ด่านผ่านไปแล้วตั้งแต่ตอนเปิด ไปเมนูเลยไม่ต้องแตะเพื่อเริ่ม
const BACK = params.has("back");

// ตำแหน่ง/ขนาดลูกโลกของแต่ละหน้า (หน่วยฉาก: จอสูง ~3.44) — ชุดเดียวกับต้นแบบที่ผู้ใช้อนุมัติ
const LAYOUT = {
  // boot: ย่อเล็ก ฝั่งขวาตรงที่เจ้าหญิงในภาพ splash แหงนมอง — กลางห่างขอบขวา 41.9vh ทุกขนาดจอ (ภาพยึดขอบขวา) · โลโก้อยู่ใต้ลูกโลก (launcher.css) · แตะแล้วขยายไปหน้าเมนู (ผู้ใช้ 2026-12-05)
  get boot() { return { x: (innerWidth / 2 - 0.419 * innerHeight) / (innerHeight / 3.44), y: 0.42, s: 0.62 }; },
  home: { x: 1.6, y: 0, s: 1.05 }, // ขยับขวา/ย่อเล็กน้อย เว้นที่ให้เจ้าหญิง Echo ยืนแตะโลก (.echo-hero ใน launcher.css คำนวณจากค่านี้)
  host: { x: 1.6, y: 0, s: 1.05 }, // เท่าหน้าแรก — เจ้าหญิง Echo อยู่ต่อ ปลายนิ้วยังแตะโลก (ผู้ใช้ 2026-12-05)
  join: { x: 1.6, y: 0, s: 1.05 },
  enter: { x: 0, y: 0, s: 4.4 }, // ซูมจนโลกล้นจอ (ฉากเปลี่ยนเข้าห้อง)
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ฉากเปิดโปรแกรม (launcher.css body.intro): ทุกชิ้นค่อยๆ เข้าไล่ลำดับ ~2.3 วิ แล้วปลดคลาส (คีย์เฟรมเป็น backwards ล้วน ปลดแล้วไม่กระตุก)
setTimeout(() => document.body.classList.remove("intro"), 2600);

// ภาพเจ้าหญิงหน้าเมนู: ถอดรหัสภาพให้เสร็จก่อนค่อยให้โผล่ (body.hero-ready) — ไม่งั้นเฟรมแรกที่วาดภาพสะดุด ทรานสิชันข้ามไปจนภาพเด้งขึ้นเต็ม
const heroReady = (() => {
  const img = document.querySelector(".echo-hero");
  const done = () => document.body.classList.add("hero-ready");
  if (!img || !img.decode) { done(); return Promise.resolve(); }
  return img.decode().catch(() => {}).then(done);
})();

// ---------- ระดับเสียง (หลอดเดียวกับในเกม: 0–1 · ความดังจริง = ฐาน × ระดับ^1.6 แบบ masterGain ใน audio.js) ----------
const VOL_KEY = "echo_vol"; // ชื่อเดียวกับในเกม (localStorage ของหน้านี้แยกจากของหน้าเกมอยู่แล้ว)
const MUSIC_BASE = 0.75 * 0.59; // MUSIC_BASE × LOUDNESS_GAIN ของ main5.0.mp3 ในเกม (Marble Phantasm Moon Castle 0.59 — 2026-12-06)
const CLICK_BASE = 0.55;
const clampVol = (v) => Math.max(0, Math.min(1, v));
let volume = 0.8;
try {
  const saved = parseFloat(localStorage.getItem(VOL_KEY));
  if (Number.isFinite(saved)) volume = clampVol(saved);
} catch { /* ไม่มี storage */ }
// กลับมาจากห้อง: main.js ส่งระดับเสียงล่าสุดในหน้าเกมมาด้วย (?vol=)
{
  const fromGame = parseFloat(params.get("vol"));
  if (Number.isFinite(fromGame)) {
    volume = clampVol(fromGame);
    try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* ไม่มี storage */ }
  }
}
const gain = () => Math.pow(volume, 1.6);
const musicVolume = () => Math.min(1, MUSIC_BASE * gain());

// ---------- เสียงคลิก (ทุกการกด — เหมือน installClickSound ในเกม) ----------
const clickPool = Array.from({ length: 4 }, () => {
  const a = new Audio("vendor/click.mp3");
  a.preload = "auto";
  return a;
});
let clickIdx = 0;
let lastClickAt = 0;
function clickSound() {
  const now = performance.now();
  if (now - lastClickAt < 90) return; // กันดังซ้อน (ตัวดักทั้งหน้า + โค้ดที่เรียกเอง)
  lastClickAt = now;
  const v = CLICK_BASE * gain();
  if (v <= 0) return;
  const a = clickPool[clickIdx++ % clickPool.length];
  a.volume = Math.min(1, v);
  try { a.currentTime = 0; } catch { /* ยังโหลดไม่เสร็จ */ }
  a.play().catch(() => {});
}
const CLICKABLE = "button, a[href], [role=\"button\"], input[type=\"checkbox\"], input[type=\"radio\"], select, summary, label[for]";
document.addEventListener("click", (e) => {
  const el = e.target instanceof Element ? e.target.closest(CLICKABLE) : null;
  if (!el || el.disabled) return;
  clickSound();
}, true);

// ---------- เพลง main5 ----------
const music = new Audio("vendor/main5.0.mp3");
music.loop = true;
music.preload = "auto";
music.volume = 0;
let fadeRaf = 0;

function fadeMusic(target, ms) {
  cancelAnimationFrame(fadeRaf);
  const from = music.volume;
  const t0 = performance.now();
  const tick = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    music.volume = Math.max(0, Math.min(1, from + (target - from) * k));
    if (k < 1) fadeRaf = requestAnimationFrame(tick);
  };
  fadeRaf = requestAnimationFrame(tick);
}

function startMusic() {
  music.play().then(() => fadeMusic(musicVolume(), 1500)).catch(() => {
    // เล่นเองไม่ได้ (ไม่น่าเกิดในโปรแกรม — main.js ตั้ง autoplayPolicy ไว้) → เล่นเมื่อแตะจอครั้งแรก
    const retry = () => {
      document.removeEventListener("pointerdown", retry, true);
      document.removeEventListener("keydown", retry, true);
      startMusic();
    };
    document.addEventListener("pointerdown", retry, true);
    document.addEventListener("keydown", retry, true);
  });
}
startMusic();

// ---------- มุมขวาบน: ปุ่มเมนูเดียว → แผง เสียง / การแสดงผล / ออกจากเกม ----------
const BARS = 5;
let lastOn = volume > 0 ? volume : 0.8; // ระดับก่อนกดปิดเสียง
let menuOpen = false;

// โหมดมืด (ชื่อเดียวกับในเกม — client/src/uiTheme.js) · localStorage ของหน้านี้แยกจากหน้าเกม → main.js ส่งค่าข้ามกันตอนเข้า/ออกห้อง (?ui= / #ui=)
const THEME_KEY = "echo_ui_theme";
let uiTheme = "light";
try { uiTheme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch { /* ไม่มี storage */ }
{
  const fromGame = params.get("ui");
  if (fromGame === "dark" || fromGame === "light") {
    uiTheme = fromGame;
    try { localStorage.setItem(THEME_KEY, uiTheme); } catch { /* ไม่มี storage */ }
  }
}
function applyTheme() {
  document.documentElement.dataset.ui = uiTheme;
  const btn = document.getElementById("theme-btn");
  if (btn) { btn.classList.toggle("is-on", uiTheme === "dark"); btn.setAttribute("aria-pressed", String(uiTheme === "dark")); }
}
applyTheme();
function setTheme(t) {
  uiTheme = t === "dark" ? "dark" : "light";
  try { localStorage.setItem(THEME_KEY, uiTheme); } catch { /* ไม่มี storage */ }
  applyTheme();
}

function setVolume(v) {
  volume = clampVol(v);
  if (volume > 0) lastOn = volume;
  try { localStorage.setItem(VOL_KEY, String(volume)); } catch { /* ไม่มี storage */ }
  if (!entering) {
    cancelAnimationFrame(fadeRaf);
    music.volume = musicVolume();
  }
  renderVolume();
}

function renderVolume() {
  const pct = Math.round(volume * 100);
  const muted = volume <= 0;
  const lit = muted ? 0 : Math.max(1, Math.ceil(volume * BARS - 0.001));
  $("menu-btn").classList.toggle("is-muted", muted);
  [...$("vol-bars").children].forEach((bar, i) => bar.classList.toggle("on", i < lit));
  $("vol-num").textContent = String(pct);
  $("vol-pct").classList.toggle("is-muted", muted);
  $("vol-slider").style.setProperty("--fill", `${pct}%`);
  [...$("vol-track").querySelectorAll("b")].forEach((tick, i) => tick.classList.toggle("on", i * 10 <= pct));
  const range = $("vol-range");
  if (Number(range.value) !== pct) range.value = String(pct);
  range.setAttribute("aria-valuetext", `${pct}%`);
  $("vol-mute").classList.toggle("is-on", muted);
  $("vol-mute").setAttribute("aria-pressed", String(muted));
}

function setPanel(open) {
  menuOpen = !!open;
  $("menu-panel").hidden = !menuOpen;
  $("menu-btn").classList.toggle("is-open", menuOpen);
  $("menu-btn").setAttribute("aria-expanded", String(menuOpen));
}

function initCorner() {
  for (let i = 0; i <= 10; i++) {
    const tick = document.createElement("b");
    tick.style.left = `${i * 10}%`;
    $("vol-track").append(tick);
  }
  renderVolume();
  applyTheme();
  $("menu-btn").addEventListener("click", () => setPanel(!menuOpen));
  $("theme-btn").addEventListener("click", () => setTheme(uiTheme === "dark" ? "light" : "dark"));
  $("vol-range").addEventListener("input", (e) => setVolume(Number(e.target.value) / 100));
  $("vol-mute").addEventListener("click", () => setVolume(volume <= 0 ? (lastOn > 0 ? lastOn : 0.8) : 0));
  $("menu-quit").addEventListener("click", quit);
  // คลิกนอกแผง / Esc = ปิดแผง (Esc ไม่ส่งต่อให้ปุ่มลัดอื่น เช่น Esc ในหน้าเข้าร่วม = ย้อนกลับ)
  document.addEventListener("pointerdown", (e) => {
    if (menuOpen && !$("ocv").contains(e.target)) setPanel(false);
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuOpen) {
      e.stopImmediatePropagation();
      setPanel(false);
    }
  }, true);
}

// ---------- ลูกโลก ----------
let globe = null;
let earthReady = false;
let earthProgress = 0;
try {
  globe = window.EchoGlobe.createGlobe($("globe"), { layout: LAYOUT[BACK ? "home" : "boot"], drag: false, sand: true });
  const earth = window.EchoGlobe.getEarth((p) => {
    earthProgress = p;
    renderBar();
  });
  earth.ready.then(() => {
    earthReady = true;
    maybeReady();
  });
} catch (err) {
  // ไม่มี vendor/globe.js หรือเครื่องไม่รองรับ WebGL — หน้าแรกยังใช้ได้ แค่ไม่มีลูกโลก
  console.error("ลูกโลกไม่พร้อม:", err);
  globe = null;
  earthReady = true;
  earthProgress = 1;
}

// ---------- สลับหน้า ----------
let current = "none";
function show(name) {
  current = name;
  document.body.dataset.screen = name;
  for (const s of SCREENS) $(s).hidden = s !== name;
  document.body.classList.toggle("can-drag", !!globe && name !== "boot");
  if (globe && LAYOUT[name]) {
    globe.setLayout(LAYOUT[name]);
    globe.setDrag(name !== "boot");
  }
}
// ลูกโลกจอ boot คิดจากขนาดจอ → ปรับใหม่เมื่อหน้าต่างเปลี่ยนขนาด
window.addEventListener("resize", () => { if (globe && current === "boot") globe.setLayout(LAYOUT.boot, true); });

function setMessage(text) {
  $("message").textContent = text || "";
  $("message").hidden = !text;
}

function goHome() {
  show("home");
  $("go-host").focus({ preventScroll: true });
}

// ---------- ด่านตอนเปิดโปรแกรม ----------
// แถบเดียว: ตรวจเวอร์ชัน 0–15% · ไฟล์เกม 15–85% · สร้างลูกโลก 85–100% (ระหว่างอัปเดต แถบ = % ที่โหลดตัวอัปเดต)
const gate = { version: 0, media: 0, update: null, passed: false, failed: false };
let ready = false;

function renderBar() {
  const pct = gate.update != null
    ? gate.update
    : 15 * gate.version + 70 * gate.media + 15 * (gate.passed ? earthProgress : Math.min(earthProgress, gate.media));
  $("boot-bar").style.width = `${Math.max(0, Math.min(100, pct))}%`;
}

function setStatus(text) {
  $("boot-status").textContent = text || "";
}

const mb = (bytes) => (bytes / 1024 ** 2).toFixed(0);

function renderMediaProgress({ doneBytes, totalBytes, totalFiles }) {
  gate.media = !totalFiles || !totalBytes ? 1 : Math.min(1, doneBytes / totalBytes);
  // โหลดคู่กับอัปเดต: ข้อความอัปเดตมาก่อน (ไฟล์เกมโหลดเงียบๆ อยู่ข้างหลัง)
  if (gate.update == null && gate.version) setStatus(totalFiles && gate.media < 1 ? `กำลังโหลดไฟล์เกม ${mb(doneBytes)} / ${mb(totalBytes)} MB` : "ไฟล์เกมครบแล้ว");
  renderBar();
}

function renderUpdate({ phase, version, percent }) {
  if (phase === "checking") {
    setStatus("กำลังตรวจเวอร์ชัน");
  } else if (phase === "downloading") {
    gate.update = percent || 0;
    setStatus(`กำลังอัปเดตเป็นเวอร์ชัน ${version} · ${(percent || 0).toFixed(0)}%`);
  } else if (phase === "restarting") {
    gate.update = 100;
    setStatus("อัปเดตเสร็จแล้ว กำลังเปิดโปรแกรมใหม่");
  }
  renderBar();
}

function showGateError(error) {
  gate.failed = true;
  show("boot");
  setStatus("");
  $("boot-error").textContent = error;
  $("boot-error").hidden = false;
  $("boot-retry").hidden = false;
  $("boot-retry").focus({ preventScroll: true });
}

async function runGates() {
  gate.version = 0;
  gate.media = 0;
  gate.update = null;
  gate.failed = false;
  $("boot-error").hidden = true;
  $("boot-retry").hidden = true;
  if (!BACK) show("boot");
  setStatus("กำลังตรวจเวอร์ชัน");
  renderBar();

  // ตรวจเวอร์ชัน + เตรียมไฟล์เกมพร้อมกัน (เดิมรอทีละด่าน) — มีอัปเดต = โปรแกรมปิดไปติดตั้งหลังไฟล์เกมชุดใหม่ครบ
  const mediaJob = window.echo.prepareMedia();
  const update = await window.echo.checkUpdate();
  if (!update.ok) return showGateError(update.error);
  gate.version = 1;
  gate.update = null;
  if (gate.media < 1) setStatus("กำลังตรวจไฟล์เกม");
  renderBar();

  const media = await mediaJob;
  if (!media.ok) return showGateError(media.error);
  gate.media = 1;
  gate.passed = true;
  renderBar();
  maybeReady();
}

// ด่านผ่าน + ลูกโลกสร้างเสร็จ → แตะเพื่อเริ่ม (กลับจากห้อง = ไปเมนูเลย ไม่รอลูกโลก)
function maybeReady() {
  if (!gate.passed || ready) return;
  if (BACK) {
    ready = true;
    goHome();
    return;
  }
  if (!earthReady) {
    setStatus("กำลังเตรียมพร้อม");
    return;
  }
  ready = true;
  renderBar();
  setStatus("");
  $("tap").hidden = false;
  $("boot").classList.add("ready");
}

function onTap(event) {
  if (!ready || current !== "boot") return;
  if (event.type === "keydown" && ["F10", "F11", "Tab", "Shift", "Control", "Alt", "Meta", "Escape"].includes(event.key)) return;
  if (event.target instanceof Element && event.target.closest("#ocv")) return; // กดปุ่มเสียง/เมนูด้วยคีย์บอร์ด
  clickSound();
  // เจ้าหญิงในจอแรกสลายเป็นละออง (1.1 วิ) แล้วค่อยเข้าเมนู — ช้าลงให้เห็นการหายตัว (ผู้ใช้ 2026-12-05)
  if (document.body.classList.contains("dissolving")) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { goHome(); return; }
  // แตะ → สลายเป็นละอองพุ่งออก (1.1 วิ) → ละอองบินกลับมารวมตัวเป็นเจ้าหญิงภาพที่ 2 ในหน้าเมนู แล้วภาพค่อยๆ ชัดขึ้นแทนละออง (ผู้ใช้ 2026-12-06)
  document.body.classList.add("dissolving", "gathering");
  burstMotes();
  setTimeout(gatherMotes, 650);
  setTimeout(() => { goHome(); setTimeout(() => { document.body.classList.remove("dissolving"); $("splash-burst").replaceChildren(); }, 1200); }, 1100);
  // ปลดภาพจริงเมื่อละอองเกาะเป็นรูปร่างแล้ว (2.05 วิ) และภาพถอดรหัสเสร็จแล้วเท่านั้น
  Promise.all([wait(2050), heroReady]).then(() => document.body.classList.remove("gathering"));
}

// ละอองแสงรอบตัวเจ้าหญิงจอแรก: จุดสุ่มในบริเวณตัวเธอ (ครึ่งซ้ายจอ — ภาพยึดขอบขวา สูงเต็มจอ ตัวอยู่ช่วง x ≈ 100vw − 178vh … 100vw − 100vh)
function moteEl(x, y, extra) {
  const i = document.createElement("i");
  const star = Math.random() < 0.25;
  const s = star ? 14 + Math.random() * 10 : 5 + Math.random() * 7;
  if (star) i.className = "star";
  i.style.cssText = `--x:${x};--y:${y};--s:${s.toFixed(1)}px;${extra}`;
  return i;
}
function herSpot() {
  // สุ่มจุดในกรอบรอบตัวเธอ (หน่วย vh จากขอบขวา + vh จากขอบบน) — ผม/หน้า/ไหล่
  const fromRight = 75 + Math.random() * 100; // vh จากขอบขวา
  const top = 5 + Math.random() * 90;
  return [`calc(100vw - ${fromRight.toFixed(1)}vh)`, `${top.toFixed(1)}vh`];
}
function makeMotes() {
  const box = $("splash-motes");
  if (!box || box.childElementCount) return;
  for (let k = 0; k < 48; k++) {
    const [x, y] = herSpot();
    box.appendChild(moteEl(x, y, `--d:${(6 + Math.random() * 7).toFixed(1)}s;--w:${(-Math.random() * 10).toFixed(1)}s;--dx:${(Math.random() * 4 - 2).toFixed(1)}vw`));
  }
}
function burstMotes() {
  const box = $("splash-burst");
  if (!box) return;
  for (let k = 0; k < 60; k++) {
    const [x, y] = herSpot();
    const a = Math.random() * Math.PI * 2, r = 6 + Math.random() * 16;
    box.appendChild(moteEl(x, y, `--d:${(0.8 + Math.random() * 0.6).toFixed(2)}s;--w:${(Math.random() * 0.5).toFixed(2)}s;--dx:${(Math.cos(a) * r).toFixed(1)}vh;--dy:${(Math.sin(a) * r - 10).toFixed(1)}vh`));
  }
}
makeMotes();

// ---------- ละอองรวมตัวเป็นเจ้าหญิงหน้าเมนู ----------
// จุดบนตัวเธอในภาพ img/echo_menu.webp (สัดส่วน u,v ของภาพ — สุ่มจากพิกเซลทึบล่วงหน้า: หน้าเว็บ file:// อ่านพิกเซลรูปด้วย canvas ไม่ได้)
//  ถ้าเปลี่ยนภาพ echo_menu.webp ต้องสร้างชุดนี้ใหม่ (Pillow: พิกเซล alpha > 200 ทุก 9 px สุ่ม 260 จุด)
const HERO_PTS = [0.391,0.009,0.296,0.009,0.225,0.051,0.320,0.060,0.344,0.068,0.462,0.077,0.344,0.085,0.285,0.094,0.249,0.094,0.368,0.103,0.474,0.103,0.296,0.103,0.225,0.111,0.439,0.111,0.285,0.128,0.415,0.128,0.332,0.137,0.379,0.137,0.415,0.188,0.249,0.197,0.451,0.205,0.202,0.205,0.379,0.205,0.249,0.214,0.142,0.222,0.237,0.239,0.190,0.239,0.427,0.248,0.308,0.248,0.142,0.256,0.356,0.256,0.451,0.256,0.178,0.265,0.190,0.265,0.130,0.265,0.213,0.274,0.747,0.274,0.498,0.274,0.391,0.282,0.403,0.282,0.142,0.291,0.664,0.299,0.237,0.299,0.119,0.308,0.403,0.316,0.202,0.325,0.462,0.325,0.273,0.325,0.190,0.333,0.332,0.333,0.498,0.342,0.095,0.342,0.344,0.342,0.462,0.350,0.154,0.350,0.344,0.359,0.296,0.359,0.439,0.368,0.427,0.368,0.652,0.368,0.368,0.368,0.308,0.368,0.107,0.368,0.640,0.376,0.356,0.385,0.225,0.393,0.557,0.393,0.308,0.393,0.296,0.393,0.427,0.402,0.617,0.402,0.545,0.402,0.012,0.402,0.024,0.410,0.676,0.410,0.190,0.410,0.356,0.410,0.107,0.419,0.391,0.419,0.344,0.419,0.249,0.419,0.593,0.419,0.462,0.427,0.664,0.436,0.462,0.436,0.415,0.436,0.462,0.444,0.415,0.453,0.332,0.462,0.628,0.462,0.320,0.470,0.462,0.479,0.119,0.479,0.202,0.479,0.617,0.487,0.356,0.487,0.237,0.487,0.462,0.496,0.308,0.496,0.273,0.504,0.308,0.504,0.332,0.504,0.202,0.521,0.261,0.530,0.308,0.530,0.213,0.530,0.545,0.547,0.462,0.547,0.296,0.556,0.213,0.556,0.261,0.564,0.249,0.564,0.427,0.564,0.462,0.564,0.486,0.573,0.273,0.581,0.320,0.590,0.344,0.598,0.474,0.607,0.664,0.607,0.154,0.607,0.213,0.607,0.605,0.607,0.498,0.615,0.534,0.615,0.522,0.615,0.249,0.624,0.617,0.624,0.723,0.632,0.296,0.632,0.451,0.641,0.723,0.641,0.202,0.641,0.700,0.641,0.190,0.641,0.593,0.650,0.190,0.650,0.403,0.650,0.676,0.650,0.605,0.650,0.522,0.650,0.225,0.650,0.747,0.658,0.273,0.658,0.723,0.658,0.806,0.658,0.498,0.658,0.166,0.658,0.593,0.667,0.427,0.667,0.510,0.667,0.545,0.675,0.142,0.675,0.830,0.675,0.190,0.692,0.569,0.692,0.237,0.701,0.261,0.701,0.474,0.701,0.794,0.709,0.913,0.709,0.273,0.709,0.261,0.718,0.379,0.726,0.581,0.726,0.190,0.735,0.213,0.735,0.498,0.735,0.451,0.735,0.522,0.735,0.854,0.735,0.202,0.744,0.130,0.744,0.842,0.744,0.166,0.744,0.735,0.744,0.332,0.752,0.368,0.752,0.652,0.752,0.261,0.752,0.960,0.752,0.439,0.752,0.308,0.761,0.569,0.761,0.534,0.761,0.723,0.769,0.628,0.769,0.735,0.778,0.581,0.778,0.462,0.778,0.154,0.778,0.889,0.786,0.617,0.786,0.937,0.786,0.403,0.786,0.700,0.786,0.154,0.786,0.391,0.795,0.723,0.795,0.427,0.803,0.628,0.803,0.379,0.803,0.700,0.803,0.439,0.803,0.545,0.803,0.711,0.812,0.854,0.812,0.273,0.812,0.415,0.812,0.522,0.812,0.166,0.821,0.273,0.821,0.605,0.821,0.154,0.821,0.640,0.821,0.534,0.829,0.391,0.829,0.308,0.829,0.368,0.838,0.700,0.838,0.225,0.838,0.308,0.846,0.202,0.846,0.178,0.846,0.735,0.855,0.688,0.863,0.652,0.872,0.498,0.872,0.296,0.872,0.534,0.872,0.783,0.872,0.486,0.880,0.130,0.880,0.652,0.889,0.379,0.889,0.557,0.889,0.783,0.897,0.308,0.897,0.605,0.897,0.261,0.897,0.344,0.906,0.119,0.906,0.628,0.915,0.332,0.915,0.545,0.932,0.391,0.932,0.166,0.932,0.617,0.932,0.510,0.940,0.534,0.940,0.545,0.940,0.427,0.940,0.213,0.957,0.249,0.957,0.462,0.966,0.296,0.966,0.261,0.966,0.285,0.974,0.427,0.974,0.356,0.991];
const HERO_AR = 759 / 1053; // กว้าง/สูง ของ echo_menu.webp
// ตำแหน่งภาพเจ้าหญิงหน้าเมนู (ตรงกับ .echo-hero ใน launcher.css: สูง 80vh ชิดล่าง · left = 50vw − 29.2vh)
function heroRect() {
  const vh = innerHeight / 100, h = 80 * vh, w = h * HERO_AR;
  return { x: innerWidth / 2 - 29.2 * vh, y: innerHeight - h, w, h };
}
function gatherMotes() {
  if (window.matchMedia && window.matchMedia("(max-aspect-ratio: 4/3)").matches) return; // จอแคบไม่มีภาพเจ้าหญิงหน้าเมนู
  let box = $("echo-gather");
  if (!box) { box = document.createElement("div"); box.id = "echo-gather"; box.className = "echo-gather"; document.body.appendChild(box); }
  box.replaceChildren();
  const vh = innerHeight / 100, R = heroRect();
  for (let k = 0; k < HERO_PTS.length; k += 2) {
    const star = Math.random() < 0.2;
    const s = star ? 12 + Math.random() * 8 : 5 + Math.random() * 6;
    // จุดเริ่ม = กลุ่มละอองที่เพิ่งพุ่งออกจากตัวเธอในจอแรก (ครึ่งซ้ายจอ) · จุดหมาย = จุดบนตัวเธอในภาพหน้าเมนู
    const a = Math.random() * Math.PI * 2, r = (10 + Math.random() * 22) * vh;
    const fx = innerWidth - (75 + Math.random() * 100) * vh + Math.cos(a) * r, fy = (5 + Math.random() * 90) * vh + Math.sin(a) * r - 10 * vh;
    const tx = R.x + HERO_PTS[k] * R.w - s / 2, ty = R.y + HERO_PTS[k + 1] * R.h - s / 2;
    // โค้งเข้าหาตัว: จุดกึ่งกลางเยื้องตั้งฉากกับทางบิน (วนเข้าแบบเกลียว)
    const mx = (fx + tx) / 2 + (ty - fy) * 0.35 * (Math.random() < 0.5 ? -1 : 1), my = (fy + ty) / 2 - (tx - fx) * 0.2;
    const i = document.createElement("i");
    if (star) i.className = "star";
    i.style.width = i.style.height = `${s.toFixed(1)}px`;
    box.appendChild(i);
    // บินถึงตัวที่ ~1.0–1.3 วิ → เกาะเป็นรูปร่างค้างไว้ → จางลงตอนภาพจริงชัดขึ้น (body.gathering ปลดที่ 2.05 วิหลังแตะ)
    const fly = 950 + Math.random() * 350, delay = Math.random() * 250, hold = 1900 - 650 - delay - fly, fade = 700;
    const dur = fly + Math.max(150, hold) + fade;
    i.animate([
      { transform: `translate(${fx}px, ${fy}px) scale(.5)`, opacity: 0 },
      { transform: `translate(${mx}px, ${my}px) scale(1.15)`, opacity: 1, offset: (fly * 0.5) / dur },
      { transform: `translate(${tx}px, ${ty}px) scale(1)`, opacity: 1, offset: fly / dur },
      { transform: `translate(${tx}px, ${ty}px) scale(1)`, opacity: 0.95, offset: (dur - fade) / dur },
      { transform: `translate(${tx}px, ${ty - 0.8 * vh}px) scale(.3)`, opacity: 0 },
    ], { duration: dur, delay, easing: "cubic-bezier(.45,.05,.25,1)", fill: "both" });
  }
  setTimeout(() => box.replaceChildren(), 3200);
}

// ---------- สร้างห้อง ----------
let hostSeq = 0;

function ipCard(address, label, dim) {
  const card = document.createElement("div");
  card.className = "ip" + (dim ? " dim" : "");
  const text = document.createElement("div");
  const k = document.createElement("div");
  k.className = "k";
  k.textContent = label;
  const v = document.createElement("div");
  v.className = "v";
  v.textContent = address;
  text.append(k, v);
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "copy";
  copy.textContent = "คัดลอก";
  copy.addEventListener("click", async () => {
    await window.echo.copy(address);
    copy.textContent = "คัดลอกแล้ว";
    setTimeout(() => { copy.textContent = "คัดลอก"; }, 1500);
  });
  card.append(text, copy);
  return card;
}

function renderAddresses({ radmin, other }) {
  $("ip-list").replaceChildren(
    ...radmin.map((a) => ipCard(a, "Radmin VPN", false)),
    ...other.map((o) => ipCard(o.address, `วงแลน · ${o.name}`, true)),
  );
  $("no-radmin").hidden = radmin.length > 0;
}

// แผงสร้างห้องกางเต็มตั้งแต่แรก (ผู้ใช้ 2026-12-04 — ไม่หดรอข้อมูล): แถว IP โครงเปล่า 2 แถวขนาดเท่าของจริง รอ IP มาแทน
function ipSkeletons() {
  return [false, true].map((dim) => {
    const card = document.createElement("div");
    card.className = "ip skel" + (dim ? " dim" : "");
    card.setAttribute("aria-hidden", "true");
    card.innerHTML = '<div><div class="k">&nbsp;</div><div class="v">&nbsp;</div></div><span class="copy">&nbsp;</span>';
    return card;
  });
}

async function startHosting() {
  const seq = ++hostSeq;
  setMessage("");
  show("host");
  $("host-status").textContent = ""; // โครงแถว IP บอกว่ากำลังเปิดอยู่แล้ว — ไม่มีบรรทัดสถานะ (แผงไม่หดตอนข้อมูลมา)
  $("ip-list").replaceChildren(...ipSkeletons());
  $("no-radmin").hidden = true;
  $("enter-room").disabled = true;
  const result = await window.echo.host();
  if (seq !== hostSeq) return; // กดปิดห้องระหว่างรอ
  if (!result.ok) {
    goHome();
    setMessage(result.error);
    return;
  }
  $("host-status").textContent = "";
  renderAddresses(result.addresses);
  $("enter-room").disabled = false;
  $("enter-room").focus({ preventScroll: true });
}

async function closeHosting() {
  hostSeq++;
  await window.echo.closeHostedRoom();
  goHome();
}

// ---------- เข้าร่วม ----------
function openJoin() {
  setMessage("");
  show("join");
  $("join-status").textContent = "";
  $("join-status").classList.remove("err");
  $("join-ip").focus({ preventScroll: true });
  $("join-ip").select();
}

async function join(event) {
  event.preventDefault();
  if (entering) return;
  const button = $("join-go");
  const status = $("join-status");
  button.disabled = true;
  status.classList.remove("err");
  status.textContent = "กำลังเชื่อมต่อ";
  const result = await window.echo.join($("join-ip").value);
  if (!result.ok) {
    status.classList.add("err");
    status.textContent = result.error;
    button.disabled = false;
    return;
  }
  status.textContent = "กำลังเข้าห้อง";
  const entered = await enterRoom((t, v, ui) => window.echo.enterJoinedRoom(t, v, ui));
  if (!entered) button.disabled = false;
}

// ---------- ฉากเปลี่ยนเข้าห้อง ----------
//  ซ่อนแผง → ลูกโลกเลื่อนมากลางแล้วซูมจนล้นจอ → ขาวทั้งจอ (หน้าเกมเริ่มด้วยจอขาว-ฟ้าต่อกันพอดี)
//  เพลงค่อยๆ เบาลง แล้วส่งตำแหน่งเพลงให้หน้าเกมเล่นต่อ
let entering = false;

async function enterRoom(go) {
  if (entering) return false;
  entering = true;
  document.body.classList.add("leaving");
  if (globe) {
    globe.setDrag(false);
    globe.setAutoSpin(0.5);
    globe.setLayout(LAYOUT.enter);
  }
  $("whiteout").classList.add("on");
  setPanel(null);
  fadeMusic(0, 850);
  await wait(900);
  const result = await go(music.currentTime, volume, uiTheme);
  if (result && result.ok) return true; // main.js กำลังโหลดหน้าเกม — หน้านี้จะถูกแทนที่

  // เข้าไม่สำเร็จ → ถอยกลับหน้าเดิม
  entering = false;
  document.body.classList.remove("leaving");
  $("whiteout").classList.remove("on");
  fadeMusic(musicVolume(), 600);
  if (globe) {
    globe.setAutoSpin(0.1);
    show(current);
  }
  if (result && result.error) {
    if (current === "join") {
      $("join-status").classList.add("err");
      $("join-status").textContent = result.error;
    } else {
      $("host-status").textContent = result.error;
    }
  }
  return false;
}

function quit() {
  fadeMusic(0, 250);
  window.echo.quit();
}

// ---------- เริ่ม ----------
async function init() {
  initCorner();
  window.echo.onUpdateStatus(renderUpdate);
  window.echo.onMediaProgress(renderMediaProgress);

  $("boot-retry").addEventListener("click", (e) => {
    e.stopPropagation();
    runGates();
  });
  $("boot").addEventListener("click", onTap);
  document.addEventListener("keydown", onTap);

  $("go-host").addEventListener("click", startHosting);
  $("go-join").addEventListener("click", openJoin);
  $("quit").addEventListener("click", quit);
  $("enter-room").addEventListener("click", () => enterRoom((t, v, ui) => window.echo.enterHostedRoom(t, v, ui)));
  $("host-close").addEventListener("click", closeHosting);
  $("join-form").addEventListener("submit", join);
  $("join-back").addEventListener("click", goHome);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !entering && current === "join") goHome();
  });

  const info = await window.echo.info();
  $("version").textContent = `เวอร์ชัน ${info.version}`;
  if ($("mark-version")) $("mark-version").textContent = info.version.split(".").slice(0, 2).join(".");
  $("join-ip").value = info.lastHost;
  setMessage(params.get("message"));
  await runGates();
}

init();
