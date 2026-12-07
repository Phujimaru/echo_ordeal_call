// ป้าย Overload Force (server/overload.js · ผู้ใช้ 2026-12-07) — กลางบนที่เดียวกับป้าย HUNT OR BE HUNT ขึ้นเฉพาะตอนมีผล
//  ออกแบบใหม่ (ผู้ใช้: "รกตา ไม่สวย"): ไม่มีประโยค — หกเหลี่ยมสายฟ้า · OVERLOAD · เพดาน 42 · ขีดเทิร์นที่เหลือ · ×2 เมื่อรับการ์ดทีละ 2 ใบ
//  OverloadAura = แผงวงจรไหลขึ้นตามขอบจอระหว่างมีผล (ผู้ใช้: "เอฟเฟกต์แผงวงจรวิ่งไหลขึ้น คล้าย hunt") — transform/opacity เท่านั้น
import "./overloadBadge.css";

export default function OverloadBadge({ info }) {
  if (!info) return null;
  const total = Math.max(1, info.duration | 0 || 5);
  const left = Math.max(0, Math.min(total, info.left | 0));
  return (
    <div className="ovf" role="status" aria-label={`Overload Force · เพดานแต้ม ${info.cap || 42} · เหลือ ${left} เทิร์น${info.double ? " · รับการ์ดทีละ 2 ใบ" : ""}`}>
      <span className="ovf-bolt" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M13 2 L4 14 H11 L10 22 L20 9 H13 Z" /></svg></span>
      <b className="ovf-title">OVERLOAD</b>
      <span className="ovf-cap" title="เพดานแต้มการ์ด"><b>{info.cap || 42}</b></span>
      <span className="ovf-pips" title={`เหลือ ${left} เทิร์น`}>
        {Array.from({ length: total }, (_, i) => <i key={i} data-on={i < left ? "true" : "false"} />)}
      </span>
      {info.double && <span className="ovf-x2" title="รับการ์ดทีละ 2 ใบ">×2</span>}
    </div>
  );
}

// แผงวงจรไหลขึ้นตามขอบซ้าย/ขวา — เส้นทองแดงหักมุม + จุดบัดกรี + แสงวิ่งตามเส้น (ค่าคงที่ ไม่สุ่มทุกเฟรม)
const TRACES = Array.from({ length: 9 }, (_, i) => {
  const x = 8 + ((i * 23) % 84);              // ตำแหน่งในแถบ (%)
  const j = 10 + ((i * 17) % 30);             // ระยะหักมุม
  const dir = i % 2 ? 1 : -1;
  const y1 = 20 + ((i * 31) % 50), y2 = y1 + 18 + ((i * 7) % 20);
  return { d: `M ${x} 200 V ${y2 + 100} H ${x + dir * j} V ${y1 + 100} H ${x} V 100 V ${y2} H ${x + dir * j} V ${y1} H ${x} V 0`, x, j, dir, y1, y2, dur: 2.2 + ((i * 13) % 12) / 10, delay: -((i * 0.53) % 2.6), c: i % 3 === 0 ? "g" : "p" };
});
export function OverloadAura() {
  return (
    <div className="ova" aria-hidden="true">
      {["l", "r"].map((side) => (
        <div key={side} className={`ova-edge ova-${side}`}>
          <svg className="ova-board" viewBox="0 0 100 200" preserveAspectRatio="none">
            {TRACES.map((t, i) => (
              <g key={i} data-c={t.c}>
                <path className="ova-trace" d={t.d} />
                <path className="ova-run" d={t.d} style={{ animationDuration: `${t.dur}s`, animationDelay: `${t.delay}s` }} />
                <circle className="ova-pad" cx={t.x + t.dir * t.j} cy={t.y1} r="1.6" />
                <circle className="ova-pad" cx={t.x + t.dir * t.j} cy={t.y1 + 100} r="1.6" />
              </g>
            ))}
          </svg>
        </div>
      ))}
    </div>
  );
}
