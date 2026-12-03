"use client";

import { useState } from "react";
import type { MonthPoint } from "@/lib/data/dashboard";
import { formatCompact, formatMoney, type Currency } from "@/lib/format";
import { Segmented } from "./segmented";

type Mode = "expense" | "income";

/**
 * Столбики по месяцам: прошлые месяцы заштрихованы, текущий чёрный.
 * При наведении на столбик всплывает тёмная подсказка с суммами.
 */
export function MonthlyBars({
  data,
  currency,
}: {
  data: MonthPoint[];
  currency: Currency;
}) {
  const [mode, setMode] = useState<Mode>("expense");
  const currentIdx = data.findIndex((d) => d.current);
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? currentIdx;

  const values = data.map((d) => d[mode]);
  const max = niceMax(Math.max(...values, 1));
  const filled = values.filter((v) => v > 0);
  const avg = filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : 0;
  const total = values.reduce((a, b) => a + b, 0);
  const grid = [1, 0.75, 0.5, 0.25, 0];

  const tip = data[active];
  const prev = active > 0 ? data[active - 1][mode] : 0;
  const change = prev ? ((tip[mode] - prev) / prev) * 100 : null;

  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-semibold">
            {mode === "expense" ? "Расходы" : "Доходы"} по месяцам
          </h2>
          <span className="text-sm text-muted">
            {formatMoney(total, currency)} за год
          </span>
        </div>
        <Segmented
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: "expense", label: "Расходы" },
            { value: "income", label: "Доходы" },
          ]}
        />
      </div>

      <div className="relative flex min-h-64 flex-1 gap-2 sm:gap-3">
        {/* Подписи оси */}
        <div className="flex w-8 shrink-0 flex-col sm:w-10 justify-between pb-6 text-right text-[11px] text-muted">
          {grid.map((g) => (
            <span key={g} className="-translate-y-1/2">
              {formatCompact(max * g, currency)}
            </span>
          ))}
        </div>

        <div className="relative flex-1">
          {/* Сетка */}
          <div className="absolute inset-x-0 top-0 bottom-6">
            {grid.map((g) => (
              <div
                key={g}
                className="absolute inset-x-0 border-t border-dashed border-line"
                style={{ top: `${(1 - g) * 100}%` }}
              />
            ))}
            {avg > 0 && (
              <div
                className="absolute inset-x-0 border-t border-dashed border-ink/40"
                style={{ top: `${(1 - avg / max) * 100}%` }}
              >
                <span className="absolute -top-5 right-0 rounded bg-canvas px-1.5 text-[10px] text-muted">
                  среднее {formatCompact(avg, currency)}
                </span>
              </div>
            )}
          </div>

          {/* Столбики */}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => {
              const v = d[mode];
              const h = (v / max) * 100;
              const isActive = i === active;
              return (
                <div
                  key={d.month}
                  className="flex flex-1 cursor-pointer flex-col items-center"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  <div className="relative flex w-full flex-1 items-end justify-center">
                    {v > 0 && (
                      <div
                        className={`grow-y w-[46%] max-w-9 rounded-full transition-colors duration-300 ${
                          d.current || isActive
                            ? "bg-ink"
                            : "bg-[repeating-linear-gradient(135deg,#d6d5d1_0_2px,transparent_2px_7px)] ring-1 ring-inset ring-[#d6d5d1]"
                        }`}
                        style={
                          {
                            height: `${h}%`,
                            "--i": i,
                          } as React.CSSProperties
                        }
                      />
                    )}
                  </div>
                  <span
                    className={`mt-2 h-4 text-[9px] sm:text-[11px] ${
                      isActive ? "font-semibold text-ink" : "text-muted"
                    }`}
                  >
                    {d.month}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Подсказка */}
          {tip && tip[mode] > 0 && (
            <div
              className="pointer-events-none absolute z-10 w-44 -translate-x-1/2 rounded-2xl bg-ink p-3 text-paper shadow-xl transition-all duration-300 ease-out"
              style={{
                left: `clamp(88px, ${((active + 0.5) / data.length) * 100}%, calc(100% - 88px))`,
                top: `max(0px, calc(${(1 - tip[mode] / max) * 100}% - 110px))`,
              }}
            >
              <div className="mb-2 text-xs font-semibold">{tip.month}</div>
              <Row label="Доходы" value={formatMoney(tip.income, currency)} />
              <Row label="Расходы" value={formatMoney(tip.expense, currency)} />
              {change !== null && (
                <Row
                  label="к прошлому"
                  value={`${change >= 0 ? "+" : ""}${change.toFixed(1)}%`}
                  cls={
                    (change >= 0) === (mode === "income")
                      ? "text-[#6fe0b0]"
                      : "text-[#ff8e89]"
                  }
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  cls = "",
}: {
  label: string;
  value: string;
  cls?: string;
}) {
  return (
    <div className="flex justify-between py-0.5 text-[11px]">
      <span className="text-paper/60">{label}</span>
      <span className={`font-semibold ${cls}`}>{value}</span>
    </div>
  );
}

function niceMax(v: number) {
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const n = v / pow;
  return (steps.find((s) => s >= n * 1.1) ?? 10) * pow;
}
