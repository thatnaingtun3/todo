"use client";

import type { Filter } from "@/lib/types";
import { AllIcon, CompletedIcon, ScheduledIcon, TodayIcon } from "./icons";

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
    {
      filter: { kind: "today" },
      label: "Today",
      count: counts.today,
      icon: <TodayIcon className="h-6 w-6" strokeWidth={1.4} />,
    },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <ScheduledIcon className="h-6 w-6" strokeWidth={1.4} />,
    },
    {
      filter: { kind: "all" },
      label: "All",
      count: counts.all,
      icon: <AllIcon className="h-6 w-6" strokeWidth={1.4} />,
    },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CompletedIcon className="h-6 w-6" strokeWidth={1.4} />,
    },
  ];

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-cyan/40 bg-panel/95 backdrop-blur-xl lg:hidden">
      <div className="grid grid-cols-4">
        {tabs.map((tab) => {
          const isActive = active.kind === tab.filter.kind;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onSelect(tab.filter)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 font-mono text-[10px] uppercase tracking-wider ${
                isActive ? "text-magenta" : "text-muted"
              }`}
            >
              {isActive && (
                <span className="absolute inset-x-4 top-0 h-0.5 bg-magenta shadow-[0_0_8px_rgba(197,0,60,0.8)]" />
              )}
              <span className={`relative ${isActive ? "drop-shadow-[0_0_6px_rgba(197,0,60,0.7)]" : ""}`}>
                {tab.icon}
                {tab.count > 0 && (
                  <span
                    className={`absolute -right-3 -top-1.5 min-w-[16px] rounded-sm px-1 text-center font-mono text-[10px] font-semibold leading-4 ${
                      isActive ? "bg-magenta text-white" : "bg-panel-2 text-muted"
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
