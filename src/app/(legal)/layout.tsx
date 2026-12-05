import Link from "next/link";
import { Logo } from "@/components/logo";

/** Публичные страницы (политика, условия): открываются без входа. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-10 sm:py-16">
      <Link href="/" className="mb-8 flex items-center gap-3">
        <Logo />
        <span className="font-semibold">Life Planner</span>
      </Link>
      <article className="rise legal rounded-[28px] bg-paper p-6 text-[15px] leading-relaxed sm:p-10">
        {children}
      </article>
      <nav className="mt-6 flex gap-4 text-sm text-muted">
        <Link href="/privacy" className="link-u">
          Политика конфиденциальности
        </Link>
        <Link href="/terms" className="link-u">
          Условия использования
        </Link>
      </nav>
    </main>
  );
}
