// ถุงเหรียญบนกระดาน (server/coinBags.js · ผู้ใช้สั่ง 2026-12-06) — ทุกคนเห็น · เดินผ่าน = เก็บ
//  coinBagItems(items, g, bags, now, lowQ, depthOf): ถุงลอยขึ้นลง + วงแสงทอง + ประกาย · เรียงความลึกกับตัวละคร
import { P, gEllipse, glow } from "./boardGeo";

const TAU = Math.PI * 2;
const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const GOLD = "255,200,60";
const rgba = (c, a) => `rgba(${c},${Math.max(0, Math.min(1, a))})`;
const okT = (t) => !!t && Number.isFinite(t.x) && Number.isFinite(t.y);
const additive = (g, fn) => { const o = g.globalCompositeOperation; g.globalCompositeOperation = "lighter"; fn(); g.globalCompositeOperation = o; };

function emoji(g, ch, x, y, px, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.font = `${Math.max(8, px | 0)}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 0, 0); g.restore();
}
function spark(g, x, y, r, a, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = rgba("255,250,220", a);
  g.beginPath();
  for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU, rr = i % 2 ? r * 0.3 : r; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  g.closePath(); g.fill(); g.restore();
}

function drawBag(g, b, i, now, lowQ) {
  const t = REDUCED ? 0 : now / 1000;
  const tx = b.x + 0.5, ty = b.y + 0.5;
  g.save();
  gEllipse(g, tx, ty, 0.2, 0.01, 20); g.fillStyle = rgba("0,0,0", 0.28); g.fill();
  gEllipse(g, tx, ty, 0.34, 0.012, 28); g.strokeStyle = rgba(GOLD, 0.45 + Math.sin(t * 2 + i) * 0.15); g.lineWidth = 1.6; g.stroke();
  const [px, py, ps] = P(tx, ty, 0.36 + Math.sin(t * 2.2 + i) * 0.06);
  additive(g, () => glow(g, px, py, ps * 0.36, GOLD, 0.7));
  emoji(g, "💰", px, py, ps * 0.34, Math.sin(t * 1.4 + i) * 0.18);
  if (!lowQ) for (let k = 0; k < 2; k++) {
    const ph = (t * 0.9 + k * 0.5 + i * 0.37) % 1;
    const an = (k / 2) * TAU + t * 0.6;
    spark(g, px + Math.cos(an) * ps * 0.2, py - ps * 0.1 - ph * ps * 0.25, ps * 0.04 * (1 - ph), 0.9 * (1 - ph), t * 3);
  }
  g.restore();
}

export function coinBagItems(items, g, bags, now, lowQ, depthOf) {
  if (!Array.isArray(bags)) return;
  bags.forEach((b, i) => {
    if (!okT(b)) return;
    items.push({ d: depthOf(b.x + 0.5, b.y + 0.5) - 0.001, f: () => drawBag(g, b, i, now, lowQ) });
  });
}
