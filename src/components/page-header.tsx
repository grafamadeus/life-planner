import { CalendarDays } from "lucide-react";
import { getDisplayCurrency } from "@/lib/currency";
import { monthName } from "@/lib/format";
import { userNow } from "@/lib/timezone-server";
import { CurrencySwitch } from "./currency-switch";

/** Крупный заголовок страницы и строка с переключателем валюты. */
export async function PageHeader({
  title,
  withCurrency = false,
  actions,
  center,
}: {
  title: string;
  withCurrency?: boolean;
  actions?: React.ReactNode;
  /** Что показать по центру вместо подписи текущего месяца */
  center?: React.ReactNode;
}) {
  const currency = withCurrency ? await getDisplayCurrency() : null;

  return (
    <div className="mb-6">
      <h1 className="rise text-4xl font-semibold tracking-tight sm:text-5xl">
        {title}
      </h1>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {currency ? <CurrencySwitch value={currency} /> : <span />}
        {center ?? (
          <span className="flex items-center gap-2 text-sm text-muted">
            <CalendarDays size={15} />
            {monthName(await userNow())}, с начала месяца
          </span>
        )}
        <div className="flex items-center gap-2">{actions}</div>
      </div>
    </div>
  );
}
