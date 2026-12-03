/* Маленькие декоративные графики для карточек-показателей. */

export function MiniBars({
  values,
  light = false,
}: {
  values: number[];
  light?: boolean;
}) {
  const max = Math.max(...values, 1);
  return (
    <div className="flex h-12 items-end gap-1">
      {values.map((v, i) => (
        <span
          key={i}
          className={`grow-y w-1.5 rounded-full ${
            i === values.length - 1
              ? light
                ? "bg-paper"
                : "bg-ink"
              : light
                ? "bg-paper/35"
                : "bg-ink/25"
          }`}
          style={
            {
              height: `${Math.max(12, (v / max) * 100)}%`,
              "--i": i,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function Sparkline({ values }: { values: number[] }) {
  const w = 84;
  const h = 36;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * (w - 6) + 3,
    h - 4 - ((v - min) / (max - min || 1)) * (h - 10),
  ]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={w} height={h} className="overflow-visible">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        className="draw"
        style={{ "--len": 200 } as React.CSSProperties}
      />
      <circle cx={lx} cy={ly} r="3.5" fill="var(--color-paper)" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Ring({ percent }: { percent: number }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div className="relative h-12 w-12">
      <svg viewBox="0 0 44 44" className="h-12 w-12 -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          className="draw-to"
          style={{ "--len": c, "--to": c * (1 - p / 100) } as React.CSSProperties}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold">
        {Math.round(p)}%
      </span>
    </div>
  );
}
