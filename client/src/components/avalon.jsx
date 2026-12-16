import { clickSound } from "../audio";

export function AvButton({ variant = "gold", className = "", onClick, children, silent = false, ...rest }) {
  const variantCls =
    variant === "royal" ? "av-btn-royal" : variant === "ghost" ? "av-btn-ghost" : variant === "blood" ? "av-btn-blood" : "";
  const handle = (e) => {
    if (!silent) clickSound();
    onClick && onClick(e);
  };
  return (
    <button className={`av-btn ${variantCls} ${className}`} onClick={handle} {...rest}>
      {children}
    </button>
  );
}

// tone="white" = หน้าต่างในเกมแบบขาว ORDEAL CALL (avalon-screens.css .av-modal-white — ผู้ใช้สั่ง 2026-11-08)
export function AvModal({ label, title, right, onClose, children, width = "min(56rem, 94vw)", bodyClass = "", tone = "" }) {
  return (
    <div className={`av-modal-veil ${tone === "white" ? "av-modal-white" : ""}`} onClick={onClose}>
      <div className="av-modal" style={{ width }} onClick={(e) => e.stopPropagation()}>
        <div className="av-modal-head">
          <div className="min-w-0">
            {label && <div className="av-label">{label}</div>}
            <div className="av-heading text-2xl text-white truncate">{title}</div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {right}
            <button
              className="av-modal-x"
              onClick={() => {
                clickSound();
                onClose && onClose();
              }}
              aria-label="ปิด"
            >
              ✕
            </button>
          </div>
        </div>
        <div className={`av-modal-body av-scroll ${bodyClass}`}>{children}</div>
      </div>
    </div>
  );
}
