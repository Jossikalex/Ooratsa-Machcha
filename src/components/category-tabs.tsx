"use client";

import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CategoryTabsProps {
  categories: Category[];
  active: string;
  onChange: (id: string) => void;
}

export function CategoryTabs({ categories, active, onChange }: CategoryTabsProps) {
  const tabs = [{ id: "all", name: "All" }, ...categories];

  return (
    <div className="no-scrollbar -mx-2 flex gap-2 overflow-x-auto px-2 pb-2">
      {tabs.map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onChange(category.id)}
          className={cn(
            "whitespace-nowrap rounded-full border px-5 py-2.5 text-sm font-semibold transition-all duration-300 ease-expo",
            active === category.id
              ? "border-espresso bg-espresso text-cream shadow-md"
              : "border-espresso/10 bg-white/50 text-espresso/60 hover:border-espresso/20 hover:bg-white hover:text-espresso"
          )}
        >
          {category.name}
        </button>
      ))}
    </div>
  );
}
