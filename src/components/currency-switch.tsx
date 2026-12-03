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
    document.cookie = `currency=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => {
      setCurrent(next);
      router.refresh();
    });
  }

  return <Segmented options={OPTIONS} value={current} onChange={change} />;
}
