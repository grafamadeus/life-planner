"use server";

import { revalidatePath } from "next/cache";
import { getFinanceOverview } from "@/lib/data/finance";
import { financeStore } from "@/lib/data/store";
import type { Kind, NewDebt } from "@/lib/data/types";
import { type Currency } from "@/lib/format";
import { userNow, userToday } from "@/lib/timezone-server";

export type FormState = { ok: boolean; error?: string; at?: number };

const done = (): FormState => {
  revalidatePath("/", "layout");
  return { ok: true, at: Date.now() };
};
const fail = (error: string): FormState => ({ ok: false, error, at: Date.now() });

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function amount(fd: FormData) {
  const n = Number(str(fd, "amount").replace(/\s/g, "").replace(",", "."));
  return isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function currency(fd: FormData): Currency {
  return str(fd, "currency") === "USD" ? "USD" : "KGS";
}

function date(fd: FormData, key: string) {
  const v = str(fd, key);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}

async function run(fn: () => Promise<unknown>): Promise<FormState> {
  try {
    await fn();
    return done();
  } catch (e) {
    console.error(e);
    return fail("Не удалось сохранить. Попробуйте ещё раз.");
  }
}

export async function addTransaction(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const kind: Kind = str(fd, "kind") === "income" ? "income" : "expense";
  const value = amount(fd);
  const subcategoryId = str(fd, "subcategoryId");
  const occurredOn = date(fd, "occurredOn");
  if (!value) return fail("Введите сумму больше нуля");
  if (!subcategoryId) return fail("Выберите подкатегорию");
  if (!occurredOn) return fail("Укажите дату");

  const t = {
    kind,
    amount: value,
    currency: currency(fd),
    subcategoryId,
    occurredOn,
    note: str(fd, "note") || null,
  };
  const id = str(fd, "id");
  return run(() =>
    id ? financeStore().updateTransaction(id, t) : financeStore().addTransaction(t),
  );
}

export async function deleteTransaction(id: string) {
  await financeStore().deleteTransaction(id);
  revalidatePath("/", "layout");
}

export async function addCategory(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const name = str(fd, "name");
  const kind: Kind = str(fd, "kind") === "income" ? "income" : "expense";
  const firstSub = str(fd, "subcategory");
  if (!name) return fail("Введите название категории");
  if (!firstSub) return fail("Добавьте хотя бы одну подкатегорию");

  return run(async () => {
    const store = financeStore();
    const id = await store.addCategory({
      name,
      kind,
      color: str(fd, "color") || "#7b7a75",
    });
    await store.addSubcategory(id, firstSub);
  });
}

export async function deleteCategory(id: string) {
  await financeStore().deleteCategory(id);
  revalidatePath("/", "layout");
}

export async function addSubcategory(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const categoryId = str(fd, "categoryId");
  const name = str(fd, "name");
  if (!categoryId) return fail("Выберите категорию");
  if (!name) return fail("Введите название подкатегории");
  return run(() => financeStore().addSubcategory(categoryId, name));
}

export async function deleteSubcategory(id: string) {
  await financeStore().deleteSubcategory(id);
  revalidatePath("/", "layout");
}

export async function addDebt(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const person = str(fd, "person");
  const value = amount(fd);
  if (!person) return fail("Укажите, кто должен или кому");
  if (!value) return fail("Введите сумму больше нуля");

  const direction = str(fd, "direction") === "i_owe" ? "i_owe" : "owed_to_me";
  // «Ожидаю оплату» / «Без передачи денег»: долг есть, но деньги не передавались.
  const noCash = fd.get("noCash") === "on";
  const d: NewDebt = {
    direction,
    person,
    amount: value,
    currency: currency(fd),
    openedOn: date(fd, "openedOn") ?? (await userToday()),
    dueDate: date(fd, "dueDate"),
    note: str(fd, "note") || null,
    noCash,
    settleSubcategoryId: noCash ? str(fd, "settleSubcategoryId") || null : null,
  };
  const id = str(fd, "id");
  return run(() => (id ? financeStore().updateDebt(id, d) : financeStore().addDebt(d)));
}

export async function setDebtSettled(id: string, settled: boolean) {
  await financeStore().setDebtSettled(id, settled, await userToday());
  revalidatePath("/", "layout");
}

export async function deleteDebt(id: string) {
  await financeStore().deleteDebt(id);
  revalidatePath("/", "layout");
}

const ADJUST_CATEGORY = "Корректировка";
const ADJUST_SUBCATEGORY = "Сверка остатка";

/** Подкатегория «Корректировка → Сверка остатка» нужного вида; создаётся при первой сверке. */
async function adjustmentSubcategory(kind: Kind) {
  const store = financeStore();
  const cats = await store.listCategories();
  const cat = cats.find((c) => c.kind === kind && c.name === ADJUST_CATEGORY);
  const sub = cat?.subcategories.find((s) => s.name === ADJUST_SUBCATEGORY);
  if (sub) return sub.id;
  const catId = cat?.id ?? (await store.addCategory({ name: ADJUST_CATEGORY, kind, color: "#a3a29d" }));
  return store.addSubcategory(catId, ADJUST_SUBCATEGORY);
}

/**
 * «Сверить остаток»: человек вводит, сколько денег на самом деле.
 * Разницу с «Общим остатком» записываем сегодняшней операцией-корректировкой.
 */
export async function reconcileBalance(
  _prev: FormState,
  fd: FormData,
): Promise<FormState> {
  const raw = str(fd, "actual").replace(/\s/g, "").replace(",", ".");
  const actual = Number(raw);
  if (!raw || !isFinite(actual)) return fail("Введите сумму, которая сейчас на счету");

  try {
    const { balanceNow, currency: cur } = await getFinanceOverview(await userNow());
    const diff = Math.round((actual - balanceNow) * 100) / 100;
    if (Math.abs(diff) < 0.01) return fail("Остаток уже совпадает, корректировка не нужна");
    const kind: Kind = diff > 0 ? "income" : "expense";
    await financeStore().addTransaction({
      kind,
      amount: Math.abs(diff),
      currency: cur,
      subcategoryId: await adjustmentSubcategory(kind),
      occurredOn: await userToday(),
      note: "Сверка с реальным остатком",
    });
    return done();
  } catch (e) {
    console.error(e);
    return fail("Не удалось сохранить. Попробуйте ещё раз.");
  }
}
