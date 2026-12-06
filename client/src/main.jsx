import React from "react";
import { createRoot } from "react-dom/client";
// ธีมกลาง ORDEAL CALL ต้องโหลดก่อน App — CSS ของแต่ละหน้า (import ในคอมโพเนนต์) จะได้ทับค่าพื้นฐานอย่าง
//  .oc-panel { position: relative } ได้ (เคยโหลดทีหลัง ทำให้แผงเลือกโหมดหลุดไปมุมซ้ายบนในเกมจริง)
import "./oc/theme.css";
import App from "./App.jsx";
import "./index.css";
// โหมดมืดของ UI ในเกม: ตั้ง <html data-ui> ก่อนเรนเดอร์ + กฎทับธีมขาว (ต้องโหลดหลัง CSS อื่น)
import "./uiTheme.js";
import "./ui-theme.css";
import "./oc/rounded.css"; // หน้าก่อนเกมแบบมน (2026-12-06) — ท้ายสุด

// ?arena=1..3 = หน้าดูสนาม 2.5D (เฉพาะ dev) — ดู journey/arena/ArenaPreview.jsx
const ArenaPreview = import.meta.env.DEV && new URLSearchParams(location.search).has("arena")
  ? React.lazy(() => import("./journey/arena/ArenaPreview.jsx"))
  : null;
// ?hud=1 = หน้าดูแผงตัวเรา (เฉพาะ dev) — ดู screens/hud/HudPreview.jsx · ?hud=1&game=1 = กระดานจริงด้วย state จำลอง
const hudQ = new URLSearchParams(location.search);
const HudPreview = import.meta.env.DEV && hudQ.has("hud")
  ? React.lazy(() => (hudQ.get("game") === "1" ? import("./screens/hud/GamePreview.jsx") : import("./screens/hud/HudPreview.jsx")))
  : null;

// ?board=1 = หน้าดูกระดานเดินได้แบบ Fire Emblem (เฉพาะ dev) — ดู board/BoardPreview.jsx
const BoardPreview = import.meta.env.DEV && hudQ.has("board")
  ? React.lazy(() => import("./board/BoardPreview.jsx"))
  : null;

// ?victory=1|team|draw = หน้าดูหน้าจบเกม (เฉพาะ dev) — ดู components/VictoryPreview.jsx
const VictoryPreview = import.meta.env.DEV && hudQ.has("victory")
  ? React.lazy(() => import("./components/VictoryPreview.jsx"))
  : null;

// ?travel=3-5 = หน้าดูฉากเปลี่ยนภูมิภาค (เฉพาะ dev) — ดู oc/intro/TravelPreview.jsx
const TravelPreview = import.meta.env.DEV && hudQ.has("travel")
  ? React.lazy(() => import("./oc/intro/TravelPreview.jsx"))
  : null;


// ?eos / ?eos=zone = หน้าดูฉากเข้าสนาม Eos + ป้ายเข้าพื้นที่ (เฉพาะ dev) — ดู eos/EosPreview.jsx
const EosPreview = import.meta.env.DEV && hudQ.has("eos")
  ? React.lazy(() => import("./eos/EosPreview.jsx"))
  : null;



// ?freddy=foe|freddy|watch = หน้าดูมินิเกมประตูของเฟรดดี้ ฟาซแบร์ (เฉพาะ dev) — ดู screens/hud/FreddyDoorsPreview.jsx
const FreddyPreview = import.meta.env.DEV && hudQ.has("freddy")
  ? React.lazy(() => import("./screens/hud/FreddyDoorsPreview.jsx"))
  : null;

// ?court=1 = ลองเล่นฉากศาลของนารุโฮโดะ (เฉพาะ dev) — ดู court/CourtPreview.jsx
const CourtPreview = import.meta.env.DEV && hudQ.has("court") ? React.lazy(() => import("./court/CourtPreview.jsx")) : null;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {CourtPreview ? <React.Suspense fallback={null}><CourtPreview /></React.Suspense> : FreddyPreview ? <React.Suspense fallback={null}><FreddyPreview /></React.Suspense> : EosPreview ? <React.Suspense fallback={null}><EosPreview /></React.Suspense> : TravelPreview ? <React.Suspense fallback={null}><TravelPreview /></React.Suspense> : VictoryPreview ?<React.Suspense fallback={null}><VictoryPreview /></React.Suspense> : BoardPreview ? <React.Suspense fallback={null}><BoardPreview /></React.Suspense> : HudPreview ? <React.Suspense fallback={null}><HudPreview /></React.Suspense> : ArenaPreview ? <React.Suspense fallback={null}><ArenaPreview /></React.Suspense> : <App />}
  </React.StrictMode>
);
