import { cache } from "react";
import { isDemo } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
};

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  if (isDemo) {
    return {
      id: "demo",
      name: "Демо-пользователь",
      email: "demo@example.com",
      avatarUrl: null,
    };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    name: meta.full_name ?? meta.name ?? user.email ?? "Пользователь",
    email: user.email ?? "",
    avatarUrl: meta.avatar_url ?? meta.picture ?? null,
  };
});
