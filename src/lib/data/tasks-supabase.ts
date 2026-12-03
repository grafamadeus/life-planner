import { createClient } from "@/lib/supabase/server";
import type { Task, TaskInput, TaskStore } from "./types";

const COLUMNS =
  "id, title, description, due_date, category_id, urgent, important, done, category:task_categories(name)";

type Row = {
  id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  category_id: string | null;
  urgent: boolean;
  important: boolean;
  done: boolean;
  category: { name: string } | null;
};

function toTask(r: Row): Task {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    dueDate: r.due_date,
    categoryId: r.category_id,
    categoryName: r.category?.name ?? null,
    urgent: r.urgent,
    important: r.important,
    done: r.done,
  };
}

function toRow(p: Partial<TaskInput & { done: boolean }>) {
  const row: Record<string, unknown> = {};
  if (p.title !== undefined) row.title = p.title;
  if (p.description !== undefined) row.description = p.description;
  if (p.dueDate !== undefined) row.due_date = p.dueDate;
  if (p.categoryId !== undefined) row.category_id = p.categoryId;
  if (p.urgent !== undefined) row.urgent = p.urgent;
  if (p.important !== undefined) row.important = p.important;
  if (p.done !== undefined) row.done = p.done;
  return row;
}

function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

export function supabaseTaskStore(): TaskStore {
  const db = createClient();

  return {
    async listCategories() {
      const { data } = check(
        await (await db).from("task_categories").select("id, name, color").order("name"),
      );
      return data ?? [];
    },

    async listByDate(from, to) {
      const { data } = check(
        await (await db)
          .from("tasks")
          .select(COLUMNS)
          .gte("due_date", from)
          .lt("due_date", to)
          .order("done")
          .order("created_at"),
      );
      return ((data ?? []) as unknown as Row[]).map(toTask);
    },

    async listOpen() {
      const { data } = check(
        await (await db)
          .from("tasks")
          .select(COLUMNS)
          .eq("done", false)
          .order("due_date", { ascending: true, nullsFirst: false })
          .order("created_at"),
      );
      return ((data ?? []) as unknown as Row[]).map(toTask);
    },

    async add(t) {
      check(await (await db).from("tasks").insert(toRow(t)));
    },

    async update(id, patch) {
      check(await (await db).from("tasks").update(toRow(patch)).eq("id", id));
    },

    async remove(id) {
      check(await (await db).from("tasks").delete().eq("id", id));
    },

    async addCategory(name) {
      check(await (await db).from("task_categories").insert({ name }));
    },
  };
}
