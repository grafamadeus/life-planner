"use server";

import { revalidatePath } from "next/cache";
import { taskStore } from "@/lib/data/store";
import type { TaskInput } from "@/lib/data/types";

export type TaskFormState = { ok: boolean; error?: string; at?: number };

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function parse(fd: FormData): TaskInput | string {
  const title = str(fd, "title");
  if (!title) return "Напишите, что нужно сделать";
  const dueDate = str(fd, "dueDate");
  const quadrant = str(fd, "quadrant"); // "urgent-important" и т.п.
  return {
    title,
    description: str(fd, "description") || null,
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : null,
    categoryId: str(fd, "categoryId") || null,
    urgent: quadrant.startsWith("urgent"),
    important: quadrant.endsWith("-important"),
  };
}

/** Сегодняшняя дата по Бишкеку: новая задача без даты получает её. */
function todayInBishkek() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bishkek" }).format(new Date());
}

async function run(fn: () => Promise<unknown>): Promise<TaskFormState> {
  try {
    await fn();
    revalidatePath("/", "layout");
    return { ok: true, at: Date.now() };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Не удалось сохранить. Попробуйте ещё раз.", at: Date.now() };
  }
}

export async function saveTask(
  _prev: TaskFormState,
  fd: FormData,
): Promise<TaskFormState> {
  const input = parse(fd);
  if (typeof input === "string") return { ok: false, error: input, at: Date.now() };

  const store = taskStore();
  const newCategory = str(fd, "newCategory");
  const id = str(fd, "id");

  return run(async () => {
    if (newCategory) {
      await store.addCategory(newCategory);
      const cats = await store.listCategories();
      input.categoryId = cats.find((c) => c.name === newCategory)?.id ?? null;
    }
    if (id) await store.update(id, input);
    else await store.add({ ...input, dueDate: input.dueDate ?? todayInBishkek() });
  });
}

export async function setTaskDone(id: string, done: boolean) {
  await taskStore().update(id, { done });
  revalidatePath("/", "layout");
}

export async function moveTask(id: string, urgent: boolean, important: boolean) {
  await taskStore().update(id, { urgent, important });
  revalidatePath("/", "layout");
}

export async function deleteTask(id: string) {
  await taskStore().remove(id);
  revalidatePath("/", "layout");
}
