"use client";

import type { Filter } from "@/lib/types";
import { CalendarIcon, CheckCircleIcon, ListIcon, PlusIcon, SunIcon } from "./icons";

export default function Sidebar({
  counts,
  lists,
  active,
  onSelect,
  onAdd,
}: {
  counts: { today: number; scheduled: number; all: number; completed: number };
  lists: string[];
  active: Filter;
  onSelect: (filter: Filter) => void;
  onAdd: () => void;
}) {
  const smart: { filter: Filter; label: string; count: number; icon: React.ReactNode; tint: string }[] = [
    { filter: { kind: "today" }, label: "Today", count: counts.today, icon: <SunIcon className="h-4 w-4" />, tint: "bg-accent" },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <CalendarIcon className="h-4 w-4" />,
      tint: "bg-danger",
    },
    { filter: { kind: "all" }, label: "All", count: counts.all, icon: <ListIcon className="h-4 w-4" />, tint: "bg-secondary" },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CheckCircleIcon className="h-4 w-4" />,
      tint: "bg-secondary",
    },
  ];

  function itemClass(isActive: boolean) {
    return `flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[15px] transition-colors ${
      isActive ? "bg-accent/15 font-semibold text-accent" : "text-foreground hover:bg-fill"
    }`;
  }

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-6 px-4 py-6 lg:flex">
      <div>
        <p className="mb-2 px-3 text-[12px] font-semibold uppercase tracking-wide text-secondary">
          Smart Lists
        </p>
        <nav className="space-y-1">
          {smart.map((entry) => (
            <button
              key={entry.label}
              type="button"
              onClick={() => onSelect(entry.filter)}
              aria-current={active.kind === entry.filter.kind ? "page" : undefined}
              className={itemClass(active.kind === entry.filter.kind)}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${entry.tint}`}
              >
                {entry.icon}
              </span>
              <span className="flex-1">{entry.label}</span>
              <span className="text-[13px] font-normal text-secondary">
                {entry.count}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <div>
        <p className="mb-2 px-3 text-[12px] font-semibold uppercase tracking-wide text-secondary">
          My Lists
        </p>
        <nav className="space-y-1">
          {lists.map((name) => {
            const isActive = active.kind === "list" && active.name === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onSelect({ kind: "list", name })}
                aria-current={isActive ? "page" : undefined}
                className={itemClass(isActive)}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-fill text-accent">
                  <ListIcon className="h-4 w-4" />
                </span>
                <span className="flex-1 truncate">{name}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="mt-auto flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
      >
        <PlusIcon className="h-4 w-4" />
        New Reminder
      </button>
    </aside>
  );
}
