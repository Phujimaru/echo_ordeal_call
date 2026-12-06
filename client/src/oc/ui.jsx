// ชิ้นส่วน UI กลางของธีม ORDEAL CALL (คลาสอยู่ใน oc/theme.css)
import { useContext } from "react";
import { PATCH_VERSION } from "../data/patch";
import { SharedGlobeContext } from "../globe/SharedGlobe";

/** พื้นหน้าจอขาวอมฟ้า + มุมจอ 4 มุม + ชื่อแพตช์มุมซ้ายบน */
//  อยู่ใต้ลูกโลกร่วม (SharedGlobeStage) = พื้นโปร่งใส ให้เห็นโลก/พื้นที่ฉากร่วมวาดไว้ข้างล่าง
export function OcScreen({ children, className = "", mark = true, ...rest }) {
  const shared = !!useContext(SharedGlobeContext);
  return (
    <div className={`oc-screen${shared ? " is-shared" : ""} ${className}`} {...rest}>
      {children}
      <div className="oc-chrome" aria-hidden="true">
        <i className="oc-tick tl" /><i className="oc-tick tr" /><i className="oc-tick bl" /><i className="oc-tick br" />
        {mark && <span className="oc-mark">ECHO <b>{PATCH_VERSION}</b></span>} {/* ชื่อเกมเหลือ ECHO อย่างเดียว (ผู้ใช้ 2026-12-03 ตัด RISING RESONANCE) */}
      </div>
    </div>
  );
}

export function OcPanel({ as: Tag = "div", className = "", children, ...rest }) {
  return <Tag className={`oc-panel ${className}`} {...rest}>{children}</Tag>;
}

export function OcButton({ variant = "", className = "", type = "button", children, ...rest }) {
  return <button type={type} className={`oc-btn ${variant} ${className}`} {...rest}>{children}</button>;
}

/** โลโก้ ECHO เดิม + ชื่อแพตช์ใต้โลโก้ */
export function EchoLogo({ small = false, patch = false }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: small ? 6 : 12, alignItems: small ? "flex-start" : "center" }}>
      <div className="oc-echo-logo" role="img" aria-label="ECHO" style={small ? { width: "min(300px,70vw)" } : undefined} />
      {patch && <p className="oc-logo-text" style={{ margin: 0, fontSize: small ? 14 : 22 }}>RISING <span>RESONANCE</span></p>}
    </div>
  );
}

// ลวดลายประจำหน้าก่อนเกม (ผู้ใช้ชอบ 2026-12-06 — แผงโหวต · แผงที่นั่ง · หน้าเลือกตัว): ประกายสี่แฉกแบบเจ้าหญิง Echo + เส้นไล่ฟ้า→ม่วงจางออก + จุดไข่ปลา
export function EchoOrnament({ className = "" }) {
  return (
    <svg className={`oc-orn ${className}`} viewBox="0 0 132 14" aria-hidden="true">
      <defs>
        <linearGradient id="ocOrnLine" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#3d8bd9" />
          <stop offset="0.55" stopColor="#7b4bb6" />
          <stop offset="1" stopColor="#bca6ef" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="s" d="M7 0.5 C7.6 4.6 9.4 6.4 13.5 7 C9.4 7.6 7.6 9.4 7 13.5 C6.4 9.4 4.6 7.6 0.5 7 C4.6 6.4 6.4 4.6 7 0.5 Z" />
      <path className="s2" d="M20 4 C20.25 5.9 21.1 6.75 23 7 C21.1 7.25 20.25 8.1 20 10 C19.75 8.1 18.9 7.25 17 7 C18.9 6.75 19.75 5.9 20 4 Z" />
      <rect x="27" y="6.25" width="78" height="1.5" rx="0.75" fill="url(#ocOrnLine)" />
      <circle cx="112" cy="7" r="1.3" className="d" />
      <circle cx="119" cy="7" r="1" className="d" />
      <circle cx="125" cy="7" r="0.7" className="d" />
    </svg>
  );
}
