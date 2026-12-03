export type Tone = "ink" | "paper" | "stone";

const TONES: Record<Tone, string> = {
  ink: "bg-ink text-paper",
  paper: "bg-paper text-ink",
  stone: "bg-stone/80 text-ink",
};

export function Card({
  tone = "paper",
  index = 0,
  className = "",
  children,
}: {
  tone?: Tone;
  /** Порядок появления: карточки всплывают одна за другой. */
  index?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rise min-w-0 rounded-[28px] p-5 sm:p-6 ${TONES[tone]} ${className}`}
      style={{ "--i": index } as React.CSSProperties}
    >
      {children}
    </section>
  );
}

export function CardTitle({
  children,
  hint,
  action,
}: {
  children: React.ReactNode;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-baseline gap-3">
        <h2 className="font-semibold">{children}</h2>
        {hint && <span className="text-sm opacity-60">{hint}</span>}
      </div>
      {action}
    </div>
  );
}

/** Зелёная или красная плашка изменения «↑ 12%». */
export function Delta({
  value,
  goodWhenUp = true,
  dark = false,
}: {
  value: number | null;
  goodWhenUp?: boolean;
  dark?: boolean;
}) {
  if (value === null || !isFinite(value)) return null;
  const up = value >= 0;
  const good = up === goodWhenUp;
  const cls = good
    ? dark
      ? "bg-up/25 text-[#6fe0b0]"
      : "bg-up/12 text-up"
    : dark
      ? "bg-down/25 text-[#ff8e89]"
      : "bg-down/10 text-down";
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${cls}`}>
      {up ? "↑" : "↓"} {Math.abs(value).toFixed(1)}%
    </span>
  );
}

export function pctChange(now: number, before: number) {
  if (!before) return null;
  return ((now - before) / before) * 100;
}
