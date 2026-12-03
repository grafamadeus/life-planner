import { toISODate } from "@/lib/format";
import type { Task, TaskCategory, TaskStore } from "./types";

/* Демо-задачи в памяти сервера, сбрасываются при перезапуске. */

type Raw = Omit<Task, "categoryName">;
type State = { categories: TaskCategory[]; tasks: Raw[]; seq: number };

const g = globalThis as unknown as { __demoTasks?: State };

function seed(): State {
  const s: State = { categories: [], tasks: [], seq: 0 };
  const names = ["Работа", "Дом", "Личное", "Здоровье", "Учёба"];
  s.categories = names.map((name, i) => ({ id: `tc${i}`, name, color: "#141414" }));
  const cat = (n: string) => s.categories.find((c) => c.name === n)!.id;

  const now = new Date();
  const day = (n: number) =>
    toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

  const list: [string, number | null, string, boolean, boolean, boolean, string?][] = [
    ["Оплатить квартплату", 0, "Дом", true, true, true],
    ["Подготовить отчёт", 0, "Работа", true, true, true, "Цифры за ноябрь, слайды для созвона"],
    ["Позвонить в автосервис", 0, "Личное", true, false, false],
    ["Прочитать 30 страниц книги", 0, "Учёба", false, true, false],
    ["Записаться к стоматологу", 1, "Здоровье", false, true, false],
    ["Созвон с командой", 1, "Работа", true, true, false],
    ["Купить продукты на неделю", 2, "Дом", true, false, false],
    ["Тренировка", 2, "Здоровье", false, true, false],
    ["Разобрать почту", 3, "Работа", false, false, false],
    ["Подарок маме на день рождения", 5, "Личное", false, true, false],
    ["Продлить страховку машины", 8, "Дом", true, true, false],
    ["Курс по английскому: урок 5", 9, "Учёба", false, true, false],
    ["Отчёт за декабрь", 14, "Работа", false, true, false],
    ["Посмотреть сериал", null, "Личное", false, false, false],
    ["Разобрать шкаф", null, "Дом", false, false, false],
    ["Сверить банковские выписки", -2, "Дом", false, true, true],
    ["Сдать анализы", -4, "Здоровье", true, true, true],
  ];

  for (const [title, d, c, urgent, important, done, description] of list) {
    s.tasks.push({
      id: `t${++s.seq}`,
      title,
      description: description ?? null,
      dueDate: d === null ? null : day(d),
      categoryId: cat(c),
      urgent,
      important,
      done,
    });
  }
  return s;
}

export function demoTaskStore(): TaskStore {
  const s = (g.__demoTasks ??= seed());
  const enrich = (t: Raw): Task => ({
    ...t,
    categoryName: s.categories.find((c) => c.id === t.categoryId)?.name ?? null,
  });
  const order = (a: Raw, b: Raw) =>
    Number(a.done) - Number(b.done) ||
    (a.dueDate ?? "9").localeCompare(b.dueDate ?? "9") ||
    a.id.localeCompare(b.id, undefined, { numeric: true });

  return {
    async listCategories() {
      return [...s.categories].sort((a, b) => a.name.localeCompare(b.name));
    },
    async listByDate(from, to) {
      return s.tasks
        .filter((t) => t.dueDate && t.dueDate >= from && t.dueDate < to)
        .sort(order)
        .map(enrich);
    },
    async listOpen() {
      return s.tasks.filter((t) => !t.done).sort(order).map(enrich);
    },
    async add(t) {
      s.tasks.push({ ...t, id: `t${++s.seq}`, done: false });
    },
    async update(id, patch) {
      const t = s.tasks.find((x) => x.id === id);
      if (t) Object.assign(t, patch);
    },
    async remove(id) {
      s.tasks = s.tasks.filter((t) => t.id !== id);
    },
    async addCategory(name) {
      if (!s.categories.some((c) => c.name === name)) {
        s.categories.push({ id: `tc${++s.seq}`, name, color: "#141414" });
      }
    },
  };
}
