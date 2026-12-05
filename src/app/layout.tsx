import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Life Planner",
  description: "Финансы, задачи и планы «Когда-нибудь» в одном месте",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Каждая страница рендерится на запрос: так Next.js ставит nonce из политики безопасности
  // (см. src/proxy.ts) на свои скрипты, иначе статические страницы не запустятся.
  await connection();
  return (
    <html lang="ru" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
