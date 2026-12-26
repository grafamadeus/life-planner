import { PendingLink } from "./nav-pending";
import { Card, type Tone } from "./card";

export function Stat({
  tone,
  index,
  label,
  value,
  delta,
  visual,
  href,
  link,
  action,
  plainDelta = false,
  className = "",
}: {
  tone: Tone;
  index: number;
  label: string;
  value: React.ReactNode;
  delta: React.ReactNode;
  visual?: React.ReactNode;
  href?: string;
  link?: React.ReactNode;
  /** Кнопка поверх всей карточки: нажатие в любом месте выполняет действие. */
  action?: React.ReactNode;
  plainDelta?: boolean;
  className?: string;
}) {
  const dark = tone === "ink";
  return (
    <Card tone={tone} index={index} className={`@container relative flex flex-col ${className}`}>
      <div className={`text-sm ${dark ? "text-paper/70" : "text-muted"}`}>{label}</div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {/* Сумма всегда целиком: на узкой карточке шрифт уменьшается по ширине карточки. */}
          <div className="whitespace-nowrap text-[clamp(18px,11cqw,28px)] font-semibold leading-tight tracking-tight">
            {value}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs">
            {delta}
            {!plainDelta && (
              <span className={dark ? "text-paper/60" : "text-muted"}>
                к прошлому месяцу
              </span>
            )}
          </div>
        </div>
        {visual && <div className="shrink-0">{visual}</div>}
      </div>
      {link && (
        <div
          className={`mt-5 border-t border-dashed pt-3 text-sm ${dark ? "border-paper/20" : "border-ink/15"}`}
        >
          {href ? (
            <PendingLink href={href} mode="page" className="link-u font-medium">
              {link}
            </PendingLink>
          ) : (
            link
          )}
        </div>
      )}
      {action}
    </Card>
  );
}
