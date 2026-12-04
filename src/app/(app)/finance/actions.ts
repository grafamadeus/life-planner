"use server";

import { revalidatePath } from "next/cache";
import { financeStore } from "@/lib/data/store";
import type { Kind, NewDebt } from "@/lib/data/types";
import { toISODate, type Currency } from "@/lib/format";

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
  // «Ожидаю оплату»: мне должны, но деньги от меня не уходили.
  const noCash = direction === "owed_to_me" && fd.get("noCash") === "on";
  const d: NewDebt = {
    direction,
    person,
    amount: value,
    currency: currency(fd),
    openedOn: date(fd, "openedOn") ?? toISODate(new Date()),
    dueDate: date(fd, "dueDate"),
    note: str(fd, "note") || null,
    noCash,
    settleSubcategoryId: noCash ? str(fd, "settleSubcategoryId") || null : null,
  };
  const id = str(fd, "id");
  return run(() => (id ? financeStore().updateDebt(id, d) : financeStore().addDebt(d)));
}

export async function setDebtSettled(id: string, settled: boolean) {
  await financeStore().setDebtSettled(id, settled);
  revalidatePath("/", "layout");
}

export async function deleteDebt(id: string) {
  await financeStore().deleteDebt(id);
  revalidatePath("/", "layout");
}
