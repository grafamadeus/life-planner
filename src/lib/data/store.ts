import { isDemo } from "@/lib/env";
import { demoStore } from "./demo-store";
import { supabaseStore } from "./supabase-store";
import type { FinanceStore } from "./types";

export function financeStore(): FinanceStore {
  return isDemo ? demoStore() : supabaseStore();
}
