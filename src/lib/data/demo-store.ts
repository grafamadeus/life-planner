import { DEBT_CATEGORY, debtTxKind, debtTxLabel } from "@/lib/debts";
import { toISODate } from "@/lib/format";
import type {
  Category,
  Debt,
  FinanceStore,
  Kind,
  Transaction,
} from "./types";

/*
 * Демо-хранилище в памяти сервера: сайт можно «потрогать» без базы.
 * Данные сбрасываются при перезапуске сервера.
 */

type State = {
  categories: Category[];
  tx: Omit<Transaction, "subcategoryName" | "categoryName" | "categoryColor">[];
  debts: Debt[];
  seq: number;
};

const g = globalThis as unknown as { __demoFinance?: State };

function state(): State {
  return (g.__demoFinance ??= seed());
}

function id(s: State) {
  return `d${++s.seq}`;
}

const SEED_CATEGORIES: [string, string, Kind, string[]][] = [
  ["Дом", "#141414", "expense", ["Квартплата", "Коммунальные", "Ремонт"]],
  ["Еда", "#4a4a47", "expense", ["Продукты", "Кафе и рестораны", "Доставка"]],
  ["Транспорт", "#7b7a75", "expense", ["Такси", "Топливо", "Общественный транспорт"]],
  ["Развлечения", "#a3a29d", "expense", ["Кино", "Игры", "Подписки"]],
  ["Здоровье", "#c4c3be", "expense", ["Аптека", "Врачи", "Спорт"]],
  ["Другое", "#dcdbd7", "expense", ["Подарки", "Разное"]],
  ["Доходы", "#1f9d6b", "income", ["Зарплата", "Подработка", "Другое"]],
];

function seed(): State {
  const s: State = { categories: [], tx: [], debts: [], seq: 0 };
  for (const [name, color, kind, subs] of SEED_CATEGORIES) {
    const cid = id(s);
    s.categories.push({
      id: cid,
      name,
      color,
      kind,
      subcategories: subs.map((n) => ({ id: id(s), name: n, categoryId: cid })),
    });
  }

  const sub = (name: string) =>
    s.categories.flatMap((c) => c.subcategories).find((x) => x.name === name)!
      .id;

  // Детерминированный «случайный» генератор, чтобы демо выглядело одинаково.
  let r = 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);

  const now = new Date();
  const plan: [string, number, number, Kind][] = [
    ["Зарплата", 1, 75000, "income"],
    ["Подработка", 1, 8000, "income"],
    ["Квартплата", 1, 15000, "expense"],
    ["Коммунальные", 1, 2500, "expense"],
    ["Продукты", 6, 1500, "expense"],
    ["Кафе и рестораны", 3, 900, "expense"],
    ["Доставка", 2, 700, "expense"],
    ["Такси", 5, 350, "expense"],
    ["Топливо", 2, 1800, "expense"],
    ["Подписки", 1, 900, "expense"],
    ["Кино", 1, 600, "expense"],
    ["Аптека", 1, 800, "expense"],
    ["Спорт", 1, 2500, "expense"],
    ["Подарки", 1, 1500, "expense"],
  ];

  for (let m = 0; m <= now.getMonth(); m++) {
    const lastDay =
      m === now.getMonth()
        ? now.getDate()
        : new Date(now.getFullYear(), m + 1, 0).getDate();
    for (const [name, count, base, kind] of plan) {
      for (let i = 0; i < count; i++) {
        const day = kind === "income" || name === "Квартплата" ? 1 : 1 + Math.floor(rnd() * lastDay);
        const amount = Math.round((base * (0.75 + rnd() * 0.5)) / 50) * 50;
        s.tx.push({
          id: id(s),
          kind,
          amount: name === "Зарплата" ? base + m * 1000 : amount,
          currency: "KGS",
          occurredOn: toISODate(new Date(now.getFullYear(), m, day)),
          note: null,
          subcategoryId: sub(name),
        });
      }
    }
  }

  const inDays = (n: number) =>
    toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  s.debts.push(
    { id: id(s), direction: "owed_to_me", person: "Эрлан", amount: 5000, currency: "KGS", openedOn: inDays(-12), dueDate: inDays(2), note: null, noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "owed_to_me", person: "Аяна", amount: 10000, currency: "KGS", openedOn: inDays(-20), dueDate: inDays(9), note: "За билеты", noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "owed_to_me", person: "Аяна", amount: 5000, currency: "KGS", openedOn: inDays(-6), dueDate: inDays(4), note: "Такси и ужин", noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "owed_to_me", person: "Аяна", amount: 3000, currency: "KGS", openedOn: inDays(-2), dueDate: null, note: "Подарок Эрлану", noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "i_owe", person: "Кредитная карта", amount: 250, currency: "USD", openedOn: inDays(-25), dueDate: inDays(6), note: "Минимальный платёж", noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "i_owe", person: "Айгерим", amount: 1500, currency: "KGS", openedOn: inDays(-9), dueDate: inDays(12), note: null, noCash: false, settleSubcategoryId: null, settled: false },
    { id: id(s), direction: "owed_to_me", person: "Бакыт", amount: 3000, currency: "KGS", openedOn: inDays(-45), dueDate: inDays(-20), note: null, noCash: false, settleSubcategoryId: null, settled: true },
  );
  return s;
}

export function demoStore(): FinanceStore {
  const s = state();

  const enrich = (t: State["tx"][number]): Transaction => {
    const cat = s.categories.find((c) =>
      c.subcategories.some((x) => x.id === t.subcategoryId),
    );
    const sub = cat?.subcategories.find((x) => x.id === t.subcategoryId);
    if (t.debtId && t.debtEvent && !sub) {
      return {
        ...t,
        subcategoryName: debtTxLabel(t.kind, t.debtEvent),
        categoryName: DEBT_CATEGORY.name,
        categoryColor: DEBT_CATEGORY.color,
      };
    }
    return {
      ...t,
      subcategoryName: sub?.name ?? null,
      categoryName: cat?.name ?? null,
      categoryColor: cat?.color ?? null,
    };
  };

  /** Как триггер debt_cashflow в базе: операция при открытии и при возврате долга. */
  const debtTx = (debtId: string, d: Omit<Debt, "id" | "settled">, event: "open" | "settle") => {
    if (event === "open" && d.noCash) return;
    s.tx.push({
      id: id(s),
      kind: debtTxKind(d.direction, event),
      amount: d.amount,
      currency: d.currency,
      occurredOn: event === "open" ? d.openedOn : toISODate(new Date()),
      note: d.person,
      subcategoryId: event === "settle" ? d.settleSubcategoryId : null,
      debtId,
      debtEvent: event,
    });
  };

  return {
    async listCategories() {
      return structuredClone(s.categories);
    },
    async listTransactions(from, to) {
      return s.tx
        .filter((t) => t.occurredOn >= from && t.occurredOn < to)
        .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn) || b.id.localeCompare(a.id, undefined, { numeric: true }))
        .map(enrich);
    },
    async listAllAmounts(before: string) {
      return s.tx.filter((t) => t.occurredOn < before).map(({ kind, amount, currency, occurredOn }) => ({ kind, amount, currency, occurredOn }));
    },
    async listDebts(includeSettled = false) {
      return s.debts
        .filter((d) => includeSettled || !d.settled)
        .sort(
          (a, b) =>
            Number(a.settled) - Number(b.settled) ||
            (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9"),
        )
        .map((d) => ({ ...d }));
    },
    async addTransaction(t) {
      s.tx.push({ ...t, id: id(s) });
    },
    async updateTransaction(tid, t) {
      const i = s.tx.findIndex((x) => x.id === tid);
      if (i >= 0) s.tx[i] = { ...t, id: tid };
    },
    async deleteTransaction(tid) {
      s.tx = s.tx.filter((t) => t.id !== tid);
    },
    async addCategory(c) {
      const cid = id(s);
      s.categories.push({ ...c, id: cid, subcategories: [] });
      return cid;
    },
    async deleteCategory(cid) {
      const cat = s.categories.find((c) => c.id === cid);
      const subIds = new Set(cat?.subcategories.map((x) => x.id));
      s.tx.forEach((t) => {
        if (t.subcategoryId && subIds.has(t.subcategoryId)) t.subcategoryId = null;
      });
      s.categories = s.categories.filter((c) => c.id !== cid);
    },
    async addSubcategory(categoryId, name) {
      const sid = id(s);
      s.categories
        .find((c) => c.id === categoryId)
        ?.subcategories.push({ id: sid, name, categoryId });
      return sid;
    },
    async deleteSubcategory(sid) {
      s.tx.forEach((t) => {
        if (t.subcategoryId === sid) t.subcategoryId = null;
      });
      s.categories.forEach(
        (c) => (c.subcategories = c.subcategories.filter((x) => x.id !== sid)),
      );
    },
    async addDebt(d) {
      const did = id(s);
      const full = { ...d, openedOn: d.openedOn ?? toISODate(new Date()) };
      s.debts.push({ ...full, id: did, settled: false });
      debtTx(did, full, "open");
    },
    async updateDebt(did, d) {
      const x = s.debts.find((y) => y.id === did);
      if (!x) return;
      Object.assign(x, { ...d, openedOn: d.openedOn ?? x.openedOn });
      const hasOpen = s.tx.some((t) => t.debtId === did && t.debtEvent === "open");
      if (x.noCash) s.tx = s.tx.filter((t) => !(t.debtId === did && t.debtEvent === "open"));
      else if (!hasOpen) debtTx(did, x, "open");
      for (const t of s.tx) {
        if (t.debtId !== did || !t.debtEvent) continue;
        Object.assign(t, { kind: debtTxKind(x.direction, t.debtEvent), amount: x.amount, currency: x.currency, note: x.person });
        if (t.debtEvent === "open") t.occurredOn = x.openedOn;
        if (t.debtEvent === "settle") t.subcategoryId = x.settleSubcategoryId;
      }
    },
    async setDebtSettled(did, settled, today) {
      const d = s.debts.find((x) => x.id === did);
      if (!d || d.settled === settled) return;
      d.settled = settled;
      if (settled) {
        debtTx(did, d, "settle");
        s.tx[s.tx.length - 1].occurredOn = today;
      }
      else s.tx = s.tx.filter((t) => !(t.debtId === did && t.debtEvent === "settle"));
    },
    async deleteDebt(did) {
      s.debts = s.debts.filter((d) => d.id !== did);
      s.tx = s.tx.filter((t) => t.debtId !== did);
    },
  };
}
