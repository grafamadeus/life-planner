import { LayoutDashboard, ListChecks, Sparkles, Wallet } from "lucide-react";

export const NAV = [
  { href: "/", label: "Главная", icon: LayoutDashboard },
  { href: "/finance", label: "Финансы", icon: Wallet },
  { href: "/tasks", label: "Задачи", icon: ListChecks },
  { href: "/someday", label: "Когда-нибудь", icon: Sparkles },
] as const;
