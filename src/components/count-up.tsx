"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney, type Currency } from "@/lib/format";

/** Число, которое плавно «досчитывает» до значения. */
export function CountUp({
  value,
  currency,
  duration = 900,
}: {
  value: number;
  currency?: Currency;
  duration?: number;
}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = begin + (value - begin) * eased;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return (
    <span className="tabular-nums">
      {currency
        ? formatMoney(shown, currency)
        : Math.round(shown).toLocaleString("ru-RU")}
    </span>
  );
}
