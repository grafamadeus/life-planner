"use client";

import { keepValues } from "@/lib/keep-form-values";
import { Plus, Trash2, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Segmented } from "@/components/segmented";
import type { Category, Kind } from "@/lib/data/types";
import {
  addCategory,
  addSubcategory,
  deleteCategory,
  deleteSubcategory,
  type FormState,
} from "./actions";

/** Категории и подкатегории внутри них: «Дом» → «Квартплата». */
export function CategoryManager({ categories }: { categories: Category[] }) {
  const [kind, setKind] = useState<Kind>("expense");
  const list = categories.filter((c) => c.kind === kind);

  return (
    <div className="space-y-4">
      <Segmented
        className="w-full [&>button]:flex-1"
        value={kind}
        onChange={setKind}
        options={[
          { value: "expense", label: "Расходы" },
          { value: "income", label: "Доходы" },
        ]}
      />

      <div className="space-y-3">
        {list.map((c) => (
          <CategoryRow key={c.id} category={c} />
        ))}
      </div>

      <NewCategory kind={kind} />
    </div>
  );
}

function CategoryRow({ category }: { category: Category }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className={`rounded-2xl bg-canvas p-4 transition-opacity ${pending ? "opacity-50" : ""}`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="font-semibold">{category.name}</span>
        {confirm ? (
          <span className="flex gap-2 text-xs">
            <button
              onClick={() => start(() => deleteCategory(category.id))}
              className="rounded-full bg-down px-3 py-1 font-semibold text-paper"
            >
              Удалить с подкатегориями
            </button>
            <button onClick={() => setConfirm(false)} className="px-2 text-muted">
              Отмена
            </button>
          </span>
        ) : (
          <button
            onClick={() => setConfirm(true)}
            className="text-muted transition hover:text-down"
            aria-label={`Удалить категорию ${category.name}`}
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {category.subcategories.map((s) => (
          <span
            key={s.id}
            className="group flex items-center gap-1 rounded-full bg-paper py-1 pl-3 pr-1.5 text-sm"
          >
            {s.name}
            <button
              onClick={() => start(() => deleteSubcategory(s.id))}
              className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition hover:bg-down/10 hover:text-down"
              aria-label={`Удалить ${s.name}`}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <NewSubcategory categoryId={category.id} />
      </div>
    </div>
  );
}

function NewSubcategory({ categoryId }: { categoryId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(
    addSubcategory,
    { ok: false },
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 rounded-full border border-dashed border-ink/25 px-3 py-1 text-sm text-muted transition hover:border-ink hover:text-ink"
      >
        <Plus size={13} /> подкатегория
      </button>
    );
  }

  return (
    <form ref={formRef} onSubmit={keepValues(action)} className="flex items-center gap-1">
      <input type="hidden" name="categoryId" value={categoryId} />
      <input
        name="name"
        autoFocus
        placeholder="Название"
        disabled={pending}
        onBlur={(e) => !e.target.value && setOpen(false)}
        className="w-36 rounded-full bg-paper px-3 py-1 text-sm outline-none ring-ink focus:ring-2"
      />
      <button className="rounded-full bg-ink px-3 py-1 text-sm text-paper">OK</button>
    </form>
  );
}

function NewCategory({ kind }: { kind: Kind }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    addCategory,
    { ok: false },
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      onSubmit={keepValues(action)}
      className="rounded-2xl border border-dashed border-ink/20 p-4"
    >
      <div className="mb-3 text-sm font-medium">Новая категория</div>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-2 sm:grid-cols-2">
        <input name="name" placeholder="Категория, например «Машина»" className="field" />
        <input name="subcategory" placeholder="Первая подкатегория, например «Бензин»" className="field" />
      </div>
      {state.error && <p className="mt-2 text-sm text-down">{state.error}</p>}
      <button
        disabled={pending}
        className="mt-3 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper disabled:opacity-60"
      >
        {pending ? "Сохраняю…" : "Создать"}
      </button>
    </form>
  );
}
