import { DEBT_CATEGORY, debtTxLabel } from "@/lib/debts";
import { createClient } from "@/lib/supabase/server";
import type { Category, Debt, FinanceStore, Transaction } from "./types";

function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

type TxRow = {
  id: string;
  kind: Transaction["kind"];
  amount: number;
  currency: Transaction["currency"];
  occurred_on: string;
  note: string | null;
  subcategory_id: string | null;
  debt_id: string | null;
  debt_event: "open" | "settle" | null;
  subcategory: {
    name: string;
    category: { name: string; color: string } | null;
  } | null;
};

type DebtRow = {
  id: string;
  direction: Debt["direction"];
  person: string;
  amount: number;
  currency: Debt["currency"];
  opened_on: string;
  no_cash: boolean;
  settle_subcategory_id: string | null;
  due_date: string | null;
  note: string | null;
  settled: boolean;
};

export function supabaseStore(): FinanceStore {
  const db = createClient();

  return {
    async listCategories() {
      const { data } = check(
        await (await db)
          .from("categories")
          .select("id, name, color, kind, subcategories(id, name, category_id)")
          .order("created_at")
          .order("name", { referencedTable: "subcategories" }),
      );
      return (data ?? []).map(
        (c): Category => ({
          id: c.id,
          name: c.name,
          color: c.color,
          kind: c.kind,
          subcategories: (c.subcategories ?? []).map(
            (s: { id: string; name: string; category_id: string }) => ({
              id: s.id,
              name: s.name,
              categoryId: s.category_id,
            }),
          ),
        }),
      );
    },

    async listTransactions(from, to) {
      const { data } = check(
        await (await db)
          .from("transactions")
          .select(
            "id, kind, amount, currency, occurred_on, note, subcategory_id, debt_id, debt_event, subcategory:subcategories(name, category:categories(name, color))",
          )
          .gte("occurred_on", from)
          .lt("occurred_on", to)
          .order("occurred_on", { ascending: false })
          .order("created_at", { ascending: false }),
      );
      return ((data ?? []) as unknown as TxRow[]).map((r) => ({
        id: r.id,
        kind: r.kind,
        amount: Number(r.amount),
        currency: r.currency,
        occurredOn: r.occurred_on,
        note: r.note,
        subcategoryId: r.subcategory_id,
        // Операция долга без своей подкатегории идёт в «Долги».
        subcategoryName:
          r.debt_event && !r.subcategory
            ? debtTxLabel(r.kind, r.debt_event)
            : (r.subcategory?.name ?? null),
        categoryName:
          r.debt_id && !r.subcategory ? DEBT_CATEGORY.name : (r.subcategory?.category?.name ?? null),
        categoryColor:
          r.debt_id && !r.subcategory ? DEBT_CATEGORY.color : (r.subcategory?.category?.color ?? null),
        debtId: r.debt_id,
        debtEvent: r.debt_event,
      }));
    },

    async listAllAmounts(before: string) {
      const { data } = check(
        await (await db).from("transactions").select("kind, amount, currency, occurred_on").lt("occurred_on", before),
      );
      return (
        (data ?? []) as {
          kind: Transaction["kind"];
          amount: number;
          currency: Transaction["currency"];
          occurred_on: string;
        }[]
      ).map((r) => ({ kind: r.kind, amount: Number(r.amount), currency: r.currency, occurredOn: r.occurred_on }));
    },

    async listDebts(includeSettled = false) {
      let q = (await db)
        .from("debts")
        .select(
          "id, direction, person, amount, currency, opened_on, no_cash, settle_subcategory_id, due_date, note, settled",
        )
        .order("settled")
        .order("due_date", { ascending: true, nullsFirst: false });
      if (!includeSettled) q = q.eq("settled", false);
      const { data } = check(await q);
      return ((data ?? []) as DebtRow[]).map((d) => ({
        id: d.id,
        direction: d.direction,
        person: d.person,
        amount: Number(d.amount),
        currency: d.currency,
        openedOn: d.opened_on,
        noCash: d.no_cash,
        settleSubcategoryId: d.settle_subcategory_id,
        dueDate: d.due_date,
        note: d.note,
        settled: d.settled,
      }));
    },

    async addTransaction(t) {
      check(
        await (await db).from("transactions").insert({
          kind: t.kind,
          amount: t.amount,
          currency: t.currency,
          subcategory_id: t.subcategoryId,
          occurred_on: t.occurredOn,
          note: t.note,
        }),
      );
    },

    async updateTransaction(id, t) {
      check(
        await (await db)
          .from("transactions")
          .update({
            kind: t.kind,
            amount: t.amount,
            currency: t.currency,
            subcategory_id: t.subcategoryId,
            occurred_on: t.occurredOn,
            note: t.note,
          })
          .eq("id", id),
      );
    },

    async deleteTransaction(id) {
      check(await (await db).from("transactions").delete().eq("id", id));
    },

    async addCategory(c) {
      const { data } = check(
        await (await db).from("categories").insert(c).select("id").single(),
      );
      return data!.id;
    },

    async deleteCategory(id) {
      check(await (await db).from("categories").delete().eq("id", id));
    },

    async addSubcategory(categoryId, name) {
      const { data } = check(
        await (await db)
          .from("subcategories")
          .insert({ category_id: categoryId, name })
          .select("id")
          .single(),
      );
      return data!.id;
    },

    async deleteSubcategory(id) {
      check(await (await db).from("subcategories").delete().eq("id", id));
    },

    async addDebt(d) {
      check(
        await (await db).from("debts").insert({
          direction: d.direction,
          person: d.person,
          amount: d.amount,
          currency: d.currency,
          ...(d.openedOn ? { opened_on: d.openedOn } : {}),
          no_cash: d.noCash,
          settle_subcategory_id: d.settleSubcategoryId,
          due_date: d.dueDate,
          note: d.note,
        }),
      );
    },

    async updateDebt(id, d) {
      check(
        await (await db)
          .from("debts")
          .update({
            direction: d.direction,
            person: d.person,
            amount: d.amount,
            currency: d.currency,
            ...(d.openedOn ? { opened_on: d.openedOn } : {}),
            no_cash: d.noCash,
            settle_subcategory_id: d.settleSubcategoryId,
            due_date: d.dueDate,
            note: d.note,
          })
          .eq("id", id),
      );
    },

    async setDebtSettled(id, settled, today) {
      const client = await db;
      const res = await client
        .from("debts")
        .update({ settled })
        .eq("id", id)
        .eq("settled", !settled)
        .select("id");
      check(res);
      // Триггер в базе датирует возврат по Бишкеку; ставим дату по часовому поясу пользователя.
      if (settled && res.data?.length) {
        check(
          await client
            .from("transactions")
            .update({ occurred_on: today })
            .eq("debt_id", id)
            .eq("debt_event", "settle"),
        );
      }
    },

    async deleteDebt(id) {
      check(await (await db).from("debts").delete().eq("id", id));
    },
  };
}
