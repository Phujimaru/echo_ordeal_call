import { useMemo } from "react";

export function RoundBanner({ round }) {
  const sparks = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + 0.4;
        const d = 26 + (i % 5) * 9;
        return {
          sx: `${(Math.cos(a) * d).toFixed(1)}vw`,
          sy: `${(Math.sin(a) * d * 0.9).toFixed(1)}vh`,
          size: 3 + (i % 3) * 2,
          delay: 0.12 + (i % 6) * 0.04,
        };
      }),
    []
  );

  return (
    <div className="rb">
      <div className="rb-wash" />
      <span className="rb-slash rb-slash-a" />
      <span className="rb-slash rb-slash-b" />

      <span className="rb-numeral">{round}</span>

      <div className="rb-title flex flex-col items-center gap-1">
        <span className="av-label" style={{ fontSize: "1.1rem", color: "var(--oc-ice)" }}>รอบที่</span>
        <span className="av-title text-8xl leading-none" style={{ fontFamily: "var(--font-av-numeral)", fontWeight: 400 }}>{round}</span>
      </div>

      {sparks.map((s, i) => (
        <span
          key={i}
          className="rb-spark"
          style={{
            width: s.size,
            height: s.size,
            marginLeft: -s.size / 2,
            marginTop: -s.size / 2,
            "--sx": s.sx,
            "--sy": s.sy,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
