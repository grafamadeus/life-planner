/** Знаки логотипа (L и четыре полосы) в квадрате 640×640, как на исходной картинке. */
export const LOGO_MARKS = [
  [143, 230, 31, 204],
  [143, 408, 80, 26],
  [243, 230, 30, 204],
  [299, 230, 30, 204],
  [355, 230, 30, 204],
  [465, 230, 31, 204],
] as const;

/** Логотип: светлые знаки на чёрном квадрате со скруглёнными углами. */
export function Logo({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 640" className={`shrink-0 rounded-2xl ${className}`} role="img" aria-label="Life Planner">
      <rect width="640" height="640" fill="var(--color-ink)" />
      {LOGO_MARKS.map(([x, y, w, h]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill="var(--color-paper)" />
      ))}
    </svg>
  );
}
