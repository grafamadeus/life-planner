/* Полукруглая шкала с делениями, как «Sales performance» в референсе. */

export function Gauge({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  const p = max ? Math.min(1, value / max) : 0;
  const cx = 150;
  const cy = 150;
  const r = 104;
  const start = Math.PI * 0.95;
  const end = Math.PI * 0.05;
  const angle = (t: number) => start - (start - end) * t;
  const pt = (a: number, rad: number) => [
    cx + rad * Math.cos(a),
    cy - rad * Math.sin(a),
  ];
  const [sx, sy] = pt(start, r);
  const [ex, ey] = pt(end, r);
  const arcLen = r * (start - end);
  const [kx, ky] = pt(angle(p), r);

  const ticks = Array.from({ length: 31 }, (_, i) => i / 30);

  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <svg viewBox="0 0 300 175" className="w-full overflow-visible">
        <defs>
          <linearGradient id="gauge-fill" x1="0" x2="1">
            <stop offset="0" stopColor="#8a8a85" />
            <stop offset="1" stopColor="#fafaf8" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const a = angle(t);
          const major = Math.round(t * 30) % 5 === 0;
          const [x1, y1] = pt(a, r + 18);
          const [x2, y2] = pt(a, r + (major ? 30 : 25));
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fafaf8"
              strokeOpacity={t <= p ? 0.9 : 0.25}
              strokeWidth={major ? 2.2 : 1.4}
              strokeLinecap="round"
            />
          );
        })}
        <path
          d={`M${sx},${sy} A${r},${r} 0 0 1 ${ex},${ey}`}
          fill="none"
          stroke="#fafaf8"
          strokeOpacity="0.12"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d={`M${sx},${sy} A${r},${r} 0 0 1 ${ex},${ey}`}
          fill="none"
          stroke="url(#gauge-fill)"
          strokeWidth="16"
          strokeLinecap="round"
          className="draw-to"
          style={
            { "--len": arcLen, "--to": arcLen * (1 - p) } as React.CSSProperties
          }
        />
        <circle
          cx={kx}
          cy={ky}
          r="10"
          fill="#141414"
          stroke="#fafaf8"
          strokeWidth="4"
          className="rise"
          style={{ "--i": 6 } as React.CSSProperties}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <div className="text-5xl font-semibold tracking-tight">
          {value}
          <span className="text-2xl text-paper/50">/{max}</span>
        </div>
        <div className="mt-1 text-sm text-paper/60">{label}</div>
      </div>
    </div>
  );
}
