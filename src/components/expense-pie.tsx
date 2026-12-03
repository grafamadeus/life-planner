"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategorySlice } from "@/lib/data/dashboard";
import { formatMoney } from "@/lib/format";

export function ExpensePie({ data }: { data: CategorySlice[] }) {
  const total = data.reduce((s, d) => s + d.amount, 0);

  if (total === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-400">
        В этом месяце трат пока нет
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="h-48 w-48 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v) => formatMoney(Number(v))}
              contentStyle={{ borderRadius: 12, border: "none", boxShadow: "0 4px 20px rgb(0 0 0 / 0.08)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full space-y-2">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-3 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 text-slate-600">{d.name}</span>
            <span className="font-medium text-slate-900">
              {Math.round((d.amount / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
