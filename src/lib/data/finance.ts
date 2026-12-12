import {
  convert,
  getDisplayCurrency,
  getKgsPerUsd,
  type Currency,
} from "@/lib/currency";
import { MONTHS_SHORT, toISODate } from "@/lib/format";
import { userNow } from "@/lib/timezone-server";
import { financeStore } from "./store";
import type { Category, Debt, Transaction } from "./types";

export type CategorySlice = { name: string; amount: number };

export type MonthPoint = {
  month: string;
  income: number;
  expense: number;
  current: boolean;
};

export type FinanceOverview = {
  currency: Currency;
  kgsPerUsd: number;
  /** Первый день выбранного месяца, YYYY-MM-DD */
  month: string;
  income: number;
  expense: number;
  prevIncome: number;
  prevExpense: number;
  /** Накопленный остаток: все доходы минус все расходы по конец выбранного месяца */
  totalBalance: number;
  /** Общий остаток на конец текущего месяца: с ним сверяется сумма на карте */
  balanceNow: number;
  byCategory: CategorySlice[];
  monthly: MonthPoint[];
  /** Операции выбранного месяца; display — сумма в валюте показа */
  transactions: (Transaction & { display: number })[];
  debts: (Debt & { display: number })[];
  categories: Category[];
};

/** Парсит "2026-12" из адреса; по умолчанию текущий месяц. */
export function parseMonth(value: string | undefined | null, now: Date) {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  return m
    ? new Date(Number(m[1]), Number(m[2]) - 1, 1)
    : new Date(now.getFullYear(), now.getMonth(), 1);
}

export async function getFinanceOverview(
  monthDate: Date,
  opts: { includeSettledDebts?: boolean } = {},
): Promise<FinanceOverview> {
  const store = financeStore();
  const [currency, kgsPerUsd] = await Promise.all([
    getDisplayCurrency(),
    getKgsPerUsd(),
  ]);
  const fx = (amount: number, from: Currency) =>
    convert(amount, from, currency, kgsPerUsd);

  const y = monthDate.getFullYear();
  const mi = monthDate.getMonth();
  const monthStart = toISODate(new Date(y, mi, 1));
  const monthEnd = toISODate(new Date(y, mi + 1, 1));
  const prevStart = toISODate(new Date(y, mi - 1, 1));
  const yearStart = toISODate(new Date(y, 0, 1));
  const yearEnd = toISODate(new Date(y + 1, 0, 1));
  const from = prevStart < yearStart ? prevStart : yearStart;
  const to = monthEnd > yearEnd ? monthEnd : yearEnd;
  const now = await userNow();
  const nowEnd = toISODate(new Date(now.getFullYear(), now.getMonth() + 1, 1));

  const [all, debts, categories, amounts] = await Promise.all([
    store.listTransactions(from, to),
    store.listDebts(opts.includeSettledDebts),
    store.listCategories(),
    store.listAllAmounts(monthEnd > nowEnd ? monthEnd : nowEnd),
  ]);
  const sumBefore = (before: string) =>
    amounts.reduce(
      (s, t) => (t.occurredOn < before ? s + (t.kind === "income" ? 1 : -1) * fx(t.amount, t.currency) : s),
      0,
    );
  const totalBalance = sumBefore(monthEnd);
  const balanceNow = sumBefore(nowEnd);

  const monthly: MonthPoint[] = MONTHS_SHORT.map((month, i) => ({
    month,
    income: 0,
    expense: 0,
    current: i === mi,
  }));
  let income = 0, expense = 0, prevIncome = 0, prevExpense = 0;
  const slices = new Map<string, number>();
  const transactions: FinanceOverview["transactions"] = [];

  for (const t of all) {
    const v = fx(t.amount, t.currency);
    const isExpense = t.kind === "expense";
    const d = t.occurredOn;

    if (d >= yearStart && d < yearEnd) {
      const p = monthly[Number(d.slice(5, 7)) - 1];
      if (isExpense) p.expense += v;
      else p.income += v;
    }
    if (d >= monthStart && d < monthEnd) {
      transactions.push({ ...t, display: v });
      if (isExpense) {
        expense += v;
        const name = t.categoryName ?? "Без категории";
        slices.set(name, (slices.get(name) ?? 0) + v);
      } else income += v;
    } else if (d >= prevStart && d < monthStart) {
      if (isExpense) prevExpense += v;
      else prevIncome += v;
    }
  }

  return {
    currency,
    kgsPerUsd,
    month: monthStart,
    income,
    expense,
    prevIncome,
    prevExpense,
    totalBalance,
    balanceNow,
    byCategory: [...slices]
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
    monthly,
    transactions,
    debts: debts.map((d) => ({ ...d, display: fx(d.amount, d.currency) })),
    categories,
  };
}
