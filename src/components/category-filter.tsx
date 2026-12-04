"use client";

import { createContext, useContext, useState } from "react";

type Ctx = { selected: string | null; toggle: (name: string | null) => void };

const CategoryFilterContext = createContext<Ctx | null>(null);

/** Общий выбор категории для «Куда ушли деньги» и списка операций. */
export function CategoryFilterProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<string | null>(null);
  const toggle = (name: string | null) => setSelected((cur) => (name === null || cur === name ? null : name));
  return (
    <CategoryFilterContext.Provider value={{ selected, toggle }}>{children}</CategoryFilterContext.Provider>
  );
}

/** null, если фильтра на странице нет (например, на главной). */
export function useCategoryFilter() {
  return useContext(CategoryFilterContext);
}
