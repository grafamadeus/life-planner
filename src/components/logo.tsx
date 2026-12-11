/** Буква «L» с засечками (DM Serif Display) в квадрате 640×640. */
export const LOGO_PATH =
  "M196.2 485V480L206.8 476Q217.2 472 220 466.2Q222.8 460.5 222.8 450.5V189.5Q222.8 179.5 219.8 173.5Q216.8 167.5 206.8 164L196.2 160V155H323.8V160L314.8 164Q305.2 167.5 301.8 173.8Q298.2 180 298.2 190V475H375.2Q393.8 475 402.5 466Q411.2 457 419.2 440L438.8 398H443.8L439.2 485Z";

/** Логотип: светлая буква L на чёрном квадрате со скруглёнными углами. */
export function Logo({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 640" className={`shrink-0 rounded-2xl ${className}`} role="img" aria-label="Life Planner">
      <rect width="640" height="640" fill="var(--color-ink)" />
      <path d={LOGO_PATH} fill="var(--color-paper)" />
    </svg>
  );
}
