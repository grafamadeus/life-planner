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
  /** Операция создана долгом: при его открытии или возврате. Правится через сам долг. */
  debtId?: string | null;
  debtEvent?: "open" | "settle" | null;
};

export type Debt = {
  id: string;
  direction: "i_owe" | "owed_to_me";
  person: string;
  amount: number;
  currency: Currency;
  /** Когда взял или дал в долг: дата операции в доходах/расходах */
  openedOn: string;
  /** Деньги не передавались (например, работа сделана, оплаты ещё нет) */
  noCash: boolean;
  /** Куда записать операцию при возврате; нет — в «Долги» */
  settleSubcategoryId: string | null;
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

export type NewDebt = Omit<Debt, "id" | "settled" | "openedOn"> & { openedOn?: string };

/** Хранилище финансов: Supabase в боевом режиме, память сервера в демо. */
export interface FinanceStore {
  listCategories(): Promise<Category[]>;
  listTransactions(from: string, to: string): Promise<Transaction[]>;
  listDebts(includeSettled?: boolean): Promise<Debt[]>;
  /** Все операции за всё время, только суммы: для общего остатка. */
  /** Все операции с датой раньше before (YYYY-MM-DD, не включая) */
  listAllAmounts(before: string): Promise<Pick<Transaction, "kind" | "amount" | "currency" | "occurredOn">[]>;

  addTransaction(t: NewTransaction): Promise<void>;
  updateTransaction(id: string, t: NewTransaction): Promise<void>;
  deleteTransaction(id: string): Promise<void>;

  addCategory(c: { name: string; color: string; kind: Kind }): Promise<string>;
  deleteCategory(id: string): Promise<void>;
  addSubcategory(categoryId: string, name: string): Promise<string>;
  deleteSubcategory(id: string): Promise<void>;

  addDebt(d: NewDebt): Promise<void>;
  updateDebt(id: string, d: NewDebt): Promise<void>;
  /** `today` — сегодняшняя дата пользователя: ею датируется операция возврата. */
  setDebtSettled(id: string, settled: boolean, today: string): Promise<void>;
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

// ───────────── Когда-нибудь ─────────────

export type SomedayFolder = {
  id: string;
  name: string;
  icon: string | null;
  open: number;
  done: number;
};

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  site: string | null;
};

export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string | null;
  size: number | null;
  /** Ссылка для показа и скачивания (временная) */
  url: string;
};

export type SomedayItem = {
  id: string;
  folderId: string | null;
  title: string;
  description: string | null;
  links: LinkPreview[];
  done: boolean;
  createdAt: string;
  attachments: Attachment[];
};

export type SomedayItemPatch = Partial<
  Pick<SomedayItem, "folderId" | "title" | "description" | "links" | "done">
>;

export interface SomedayStore {
  listFolders(): Promise<SomedayFolder[]>;
  listItems(): Promise<SomedayItem[]>;
  addFolder(name: string, icon: string | null): Promise<void>;
  deleteFolder(id: string): Promise<void>;
  addItem(i: { folderId: string | null; title: string; description: string | null; links: LinkPreview[] }): Promise<string>;
  updateItem(id: string, patch: SomedayItemPatch): Promise<void>;
  deleteItem(id: string): Promise<void>;
  /** Файл уже загружен в Storage браузером, записываем строку о нём */
  addAttachment(itemId: string, a: { storagePath: string; fileName: string; mimeType: string | null; size: number | null }): Promise<void>;
  /** Только демо: файл приходит целиком через сервер */
  addAttachmentData?(itemId: string, file: File): Promise<void>;
  deleteAttachment(id: string): Promise<void>;
}
