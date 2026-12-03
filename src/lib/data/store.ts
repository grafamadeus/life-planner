import { isDemo } from "@/lib/env";
import { demoStore } from "./demo-store";
import { demoSomedayStore } from "./someday-demo";
import { supabaseSomedayStore } from "./someday-supabase";
import { supabaseStore } from "./supabase-store";
import { demoTaskStore } from "./tasks-demo";
import { supabaseTaskStore } from "./tasks-supabase";
import type { FinanceStore, SomedayStore, TaskStore } from "./types";

export function financeStore(): FinanceStore {
  return isDemo ? demoStore() : supabaseStore();
}

export function taskStore(): TaskStore {
  return isDemo ? demoTaskStore() : supabaseTaskStore();
}

export function somedayStore(): SomedayStore {
  return isDemo ? demoSomedayStore() : supabaseSomedayStore();
}
