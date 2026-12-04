"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import type { Currency } from "@/lib/format";
import { Segmented } from "./segmented";

const OPTIONS: { value: Currency; label: string }[] = [
  { value: "KGS", label: "Сом" },
  { value: "USD", label: "Доллар" },
];

export function CurrencySwitch({ value }: { value: Currency }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [current, setCurrent] = useOptimistic(value);

  function change(next: Currency) {
    // Доллар действует, пока открыт браузер; при новом заходе сайт снова в сомах.
    document.cookie = `currency=${next}; path=/; samesite=lax`;
    startTransition(() => {
      setCurrent(next);
      router.refresh();
    });
  }

  return <Segmented options={OPTIONS} value={current} onChange={change} />;
}
