"use client";

import { useState } from "react";
import { useCategoryFilter } from "@/components/category-filter";
import type { CategorySlice } from "@/lib/data/dashboard";
import { formatMoney, type Currency } from "@/lib/format";

/** Оттенки от чёрного к светло-серому: самая большая категория самая тёмная. */
const SHADES = ["#141414", "#4a4a47", "#7b7a75", "#a3a29d", "#c4c3be", "#dcdbd7"];

/**
 * Кольцевая диаграмма трат по категориям. При наведении на сектор
 * или строку списка в центре видна сумма и доля категории.
 * Если на странице есть фильтр категорий, клик по строке или сектору
 * фильтрует операции по этой категории.
 */
export function CategoryDonut({
  data,
  currency,
}: {
  data: CategorySlice[];
  currency: Currency;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const filter = useCategoryFilter();
  const selectedIdx = filter?.selected ? data.findIndex((d) => d.name === filter.selected) : -1;
  const selected = selectedIdx >= 0 ? selectedIdx : null;
  const total = data.reduce((s, d) => s + d.amount, 0);

  if (total === 0) {
    return (
      <p className="py-16 text-center text-sm text-muted">
        В этом месяце трат пока нет
      </p>
    );
  }

  const r = 70;
  const c = 2 * Math.PI * r;
  const gap = 4;
  const lengths = data.map((d) => (d.amount / total) * c);
  const segments = data.map((d, i) => ({
    ...d,
    i,
    len: lengths[i],
    offset: lengths.slice(0, i).reduce((a, b) => a + b, 0),
    color: SHADES[Math.min(i, SHADES.length - 1)],
  }));

  const active = hover ?? selected;
  const focus = active !== null ? data[active] : data[0];
  const focusPct = Math.round((focus.amount / total) * 100);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row-reverse sm:items-center">
      <div className="relative h-48 w-48 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          {segments.map((s) => (
            <circle
              key={s.name}
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={active === s.i ? 26 : 20}
              opacity={selected !== null && selected !== s.i ? 0.35 : 1}
              strokeDasharray={`${Math.max(0, s.len - gap)} ${c}`}
              strokeDashoffset={-s.offset}
              className="rise cursor-pointer transition-[stroke-width] duration-300"
              style={{ "--i": s.i + 3 } as React.CSSProperties}
              onMouseEnter={() => setHover(s.i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => filter?.toggle(s.name)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-3xl font-semibold tracking-tight">{focusPct}%</div>
          <div className="max-w-24 truncate text-xs text-muted">{focus.name}</div>
          {active !== null && (
            <div className="mt-0.5 text-xs font-semibold">
              {formatMoney(focus.amount, currency)}
            </div>
          )}
        </div>
      </div>

      <ul className="w-full space-y-1">
        {segments.map((s) => (
          <li
            key={s.name}
            onMouseEnter={() => setHover(s.i)}
            onMouseLeave={() => setHover(null)}
            onClick={() => filter?.toggle(s.name)}
            role={filter ? "button" : undefined}
            aria-pressed={filter ? selected === s.i : undefined}
            className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm transition ${
              filter ? "cursor-pointer" : "cursor-default"
            } ${selected === s.i ? "bg-stone" : hover === s.i ? "bg-canvas" : ""} ${
              selected !== null && selected !== s.i ? "opacity-50" : ""
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
            <span className="flex-1">{s.name}</span>
            <span className="tabular-nums text-muted">
              {formatMoney(s.amount, currency)}
            </span>
            <span className="w-10 text-right font-semibold tabular-nums">
              {Math.round((s.amount / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
