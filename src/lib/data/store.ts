import { isDemo } from "@/lib/env";
import { demoStore } from "./demo-store";
import { supabaseStore } from "./supabase-store";
import { demoTaskStore } from "./tasks-demo";
import { supabaseTaskStore } from "./tasks-supabase";
import type { FinanceStore, TaskStore } from "./types";

export function financeStore(): FinanceStore {
  return isDemo ? demoStore() : supabaseStore();
}

export function taskStore(): TaskStore {
  return isDemo ? demoTaskStore() : supabaseTaskStore();
}
