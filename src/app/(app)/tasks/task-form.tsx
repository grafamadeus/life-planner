"use client";

import { keepValues } from "@/lib/keep-form-values";
import { Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useCloseModal } from "@/components/modal";
import type { Task, TaskCategory } from "@/lib/data/types";
import { QUADRANTS, quadrantOf, type QuadrantKey } from "@/lib/quadrants";
import { deleteTask, saveTask, type TaskFormState } from "./actions";
import { DateField } from "@/components/date-field";

/** Создание и редактирование задачи. */
export function TaskForm({
  task,
  categories,
  defaultDate,
}: {
  task?: Task;
  categories: TaskCategory[];
  defaultDate: string | null;
}) {
  const close = useCloseModal();
  const [state, action, pending] = useActionState<TaskFormState, FormData>(saveTask, {
    ok: false,
  });
  const [quadrant, setQuadrant] = useState<QuadrantKey>(
    task ? quadrantOf(task).key : "calm-important",
  );
  const [categoryId, setCategoryId] = useState(task?.categoryId ?? "");
  const [addingCategory, setAddingCategory] = useState(false);
  const [deleting, startDelete] = useTransition();

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      {task && <input type="hidden" name="id" value={task.id} />}
      <input type="hidden" name="quadrant" value={quadrant} />
      <input type="hidden" name="categoryId" value={addingCategory ? "" : categoryId} />

      <input
        name="title"
        autoFocus
        defaultValue={task?.title}
        placeholder="Что нужно сделать"
        className="field text-lg font-semibold"
        autoComplete="off"
      />
      <textarea
        name="description"
        defaultValue={task?.description ?? ""}
        placeholder="Описание (необязательно)"
        rows={3}
        className="field resize-none"
      />

      <div>
        <span className="mb-1.5 block text-sm font-medium">Дата</span>
        <DateField
          name="dueDate"
          defaultValue={task ? task.dueDate : defaultDate}
          placeholder="Без даты"
          clearable
          ariaLabel="Дата"
        />
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium">Категория</span>
        <div className="flex flex-wrap gap-1.5">
          <Chip active={!addingCategory && !categoryId} onClick={() => { setCategoryId(""); setAddingCategory(false); }}>
            Без категории
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.id}
              active={!addingCategory && categoryId === c.id}
              onClick={() => {
                setCategoryId(c.id);
                setAddingCategory(false);
              }}
            >
              {c.name}
            </Chip>
          ))}
          {addingCategory ? (
            <input
              name="newCategory"
              autoFocus
              placeholder="Новая категория"
              className="w-40 rounded-full bg-canvas px-3 py-1.5 text-sm outline-none ring-ink focus:ring-2"
            />
          ) : (
            <button
              type="button"
              onClick={() => setAddingCategory(true)}
              className="flex items-center gap-1 rounded-full border border-dashed border-ink/25 px-3 py-1.5 text-sm text-muted transition hover:border-ink hover:text-ink"
            >
              <Plus size={13} /> новая
            </button>
          )}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-sm font-medium">Срочность и важность</span>
        <div className="grid grid-cols-2 gap-2">
          {QUADRANTS.map((q) => (
            <button
              type="button"
              key={q.key}
              onClick={() => setQuadrant(q.key)}
              className={`rounded-2xl p-3 text-left transition-colors ${
                quadrant === q.key ? "bg-ink text-paper" : "bg-canvas hover:bg-stone"
              }`}
            >
              <div className="text-sm font-semibold">{q.title}</div>
              <div className={`text-xs ${quadrant === q.key ? "text-paper/60" : "text-muted"}`}>
                {q.hint}
              </div>
            </button>
          ))}
        </div>
      </div>

      {state.error && <p className="text-sm text-down">{state.error}</p>}

      <div className="flex gap-2">
        {task && (
          <button
            type="button"
            disabled={deleting}
            onClick={() =>
              startDelete(async () => {
                await deleteTask(task.id);
                close();
              })
            }
            className="flex items-center justify-center rounded-full bg-down/10 px-5 text-down transition hover:bg-down/20"
            aria-label="Удалить задачу"
          >
            <Trash2 size={16} />
          </button>
        )}
        <button
          disabled={pending}
          className="flex-1 rounded-full bg-ink py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
        >
          {pending ? "Сохраняю…" : task ? "Сохранить" : "Добавить задачу"}
        </button>
      </div>
    </form>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
        active ? "bg-ink text-paper" : "bg-canvas hover:bg-stone"
      }`}
    >
      {children}
    </button>
  );
}
