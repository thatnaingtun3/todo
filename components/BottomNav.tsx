"use client";

import type { Filter } from "@/lib/types";
import { CalendarIcon, CheckCircleIcon, ListIcon, SunIcon } from "./icons";

type Tab = {
  filter: Filter;
  label: string;
  count: number;
  icon: React.ReactNode;
};

export default function BottomNav({
  counts,
  active,
  onSelect,
}: {
  counts: { today: number; scheduled: number; all: number; completed: number };
  active: Filter;
  onSelect: (filter: Filter) => void;
}) {
  const tabs: Tab[] = [
    { filter: { kind: "today" }, label: "Today", count: counts.today, icon: <SunIcon className="h-5 w-5" /> },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <CalendarIcon className="h-5 w-5" />,
    },
    { filter: { kind: "all" }, label: "All", count: counts.all, icon: <ListIcon className="h-5 w-5" /> },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CheckCircleIcon className="h-5 w-5" />,
    },
  ];

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-separator bg-card/90 backdrop-blur-xl lg:hidden">
      <div className="grid grid-cols-4">
        {tabs.map((tab) => {
          const isActive = active.kind === tab.filter.kind;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onSelect(tab.filter)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] ${
                isActive ? "text-accent" : "text-secondary"
              }`}
            >
              <span className="relative">
                {tab.icon}
                {tab.count > 0 && (
                  <span
                    className={`absolute -right-2.5 -top-1.5 min-w-[16px] rounded-full px-1 text-center text-[10px] font-semibold leading-4 ${
                      isActive ? "bg-accent text-white" : "bg-fill text-secondary"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
