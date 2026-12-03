import type { Currency } from "@/lib/format";

export type Kind = "expense" | "income";

export type Subcategory = { id: string; name: string; categoryId: string };

export type Category = {
  id: string;
  name: string;
  color: string;
  kind: Kind;
  subcategories: Subcategory[];
};

export type Transaction = {
  id: string;
  kind: Kind;
  amount: number;
  currency: Currency;
  occurredOn: string;
  note: string | null;
  subcategoryId: string | null;
  subcategoryName: string | null;
  categoryName: string | null;
  categoryColor: string | null;
};

export type Debt = {
  id: string;
  direction: "i_owe" | "owed_to_me";
  person: string;
  amount: number;
  currency: Currency;
  dueDate: string | null;
  note: string | null;
  settled: boolean;
};

export type NewTransaction = {
  kind: Kind;
  amount: number;
  currency: Currency;
  subcategoryId: string;
  occurredOn: string;
  note: string | null;
};

export type NewDebt = Omit<Debt, "id" | "settled">;

/** Хранилище финансов: Supabase в боевом режиме, память сервера в демо. */
export interface FinanceStore {
  listCategories(): Promise<Category[]>;
  listTransactions(from: string, to: string): Promise<Transaction[]>;
  listDebts(includeSettled?: boolean): Promise<Debt[]>;

  addTransaction(t: NewTransaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;

  addCategory(c: { name: string; color: string; kind: Kind }): Promise<string>;
  deleteCategory(id: string): Promise<void>;
  addSubcategory(categoryId: string, name: string): Promise<string>;
  deleteSubcategory(id: string): Promise<void>;

  addDebt(d: NewDebt): Promise<void>;
  setDebtSettled(id: string, settled: boolean): Promise<void>;
  deleteDebt(id: string): Promise<void>;
}

// ───────────── Задачи ─────────────

export type TaskCategory = { id: string; name: string; color: string };

export type Task = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  categoryId: string | null;
  categoryName: string | null;
  urgent: boolean;
  important: boolean;
  done: boolean;
};

export type TaskInput = {
  title: string;
  description: string | null;
  dueDate: string | null;
  categoryId: string | null;
  urgent: boolean;
  important: boolean;
};

export interface TaskStore {
  listCategories(): Promise<TaskCategory[]>;
  /** Задачи со сроком в диапазоне [from, to) */
  listByDate(from: string, to: string): Promise<Task[]>;
  /** Все невыполненные задачи, с датой и без */
  listOpen(): Promise<Task[]>;
  add(t: TaskInput): Promise<void>;
  update(id: string, patch: Partial<TaskInput & { done: boolean }>): Promise<void>;
  remove(id: string): Promise<void>;
  addCategory(name: string): Promise<void>;
}
