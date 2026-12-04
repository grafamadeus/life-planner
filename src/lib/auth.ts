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
  // getClaims проверяет токен на месте, без запроса к серверу входа на каждой странице.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const meta = (claims.user_metadata ?? {}) as Record<string, string | undefined>;
  const email = typeof claims.email === "string" ? claims.email : "";
  return {
    id: claims.sub,
    name: meta.full_name ?? meta.name ?? (email || "Пользователь"),
    email,
    avatarUrl: meta.avatar_url ?? meta.picture ?? null,
  };
});
