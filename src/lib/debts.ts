import type { Debt } from "@/lib/data/types";

export type DisplayDebt = Debt & { display: number };

export type DebtGroup = {
  key: string;
  person: string;
  /** Сколько мне должны минус сколько должен я, по активным долгам, в валюте показа. */
  net: number;
  active: number;
  /** Ближайший срок возврата среди активных долгов. */
  nextDue: string | null;
  items: DisplayDebt[];
};

/** Долги, собранные по человеку («Аяна» и «аяна » — один человек). Порядок как во входном списке. */
export function groupDebts(debts: DisplayDebt[]): DebtGroup[] {
  const groups = new Map<string, DebtGroup>();
  for (const d of debts) {
    const key = d.person.trim().toLocaleLowerCase("ru");
    let g = groups.get(key);
    if (!g) {
      g = { key, person: d.person.trim(), net: 0, active: 0, nextDue: null, items: [] };
      groups.set(key, g);
    }
    g.items.push(d);
    if (!d.settled) {
      g.active += 1;
      g.net += d.direction === "owed_to_me" ? d.display : -d.display;
      if (d.dueDate && (!g.nextDue || d.dueDate < g.nextDue)) g.nextDue = d.dueDate;
    }
  }
  // Люди с активными долгами выше полностью закрытых.
  return [...groups.values()].sort((a, b) => Number(b.active > 0) - Number(a.active > 0));
}

export function debtsWord(n: number) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return "долг";
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "долга";
  return "долгов";
}
