import { cookies } from "next/headers";
import type { Currency } from "@/lib/format";

export type { Currency };
export const CURRENCY_COOKIE = "currency";

/** Курс на случай, если сервис курсов недоступен. */
const FALLBACK_KGS_PER_USD = 87.5;

export async function getDisplayCurrency(): Promise<Currency> {
  const value = (await cookies()).get(CURRENCY_COOKIE)?.value;
  return value === "USD" ? "USD" : "KGS";
}

/** Сколько сомов в одном долларе. Обновляется раз в 12 часов. */
export async function getKgsPerUsd(): Promise<number> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 60 * 60 * 12 },
      signal: AbortSignal.timeout(3000),
    });
    const json = await res.json();
    const rate = Number(json?.rates?.KGS);
    return rate > 0 ? rate : FALLBACK_KGS_PER_USD;
  } catch {
    return FALLBACK_KGS_PER_USD;
  }
}

export function convert(
  amount: number,
  from: Currency,
  to: Currency,
  kgsPerUsd: number,
) {
  if (from === to) return amount;
  return from === "USD" ? amount * kgsPerUsd : amount / kgsPerUsd;
}
