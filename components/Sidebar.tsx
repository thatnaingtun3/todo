"use client";

import type { Filter } from "@/lib/types";
import {
  CalendarIcon,
  CheckCircleIcon,
  ListIcon,
  LogoutIcon,
  PlusIcon,
  SunIcon,
} from "./icons";

export default function Sidebar({
  counts,
  lists,
  active,
  user,
  onSelect,
  onAdd,
  onSignOut,
}: {
  counts: { today: number; scheduled: number; all: number; completed: number };
  lists: string[];
  active: Filter;
  user: { email: string; name: string } | null;
  onSelect: (filter: Filter) => void;
  onAdd: () => void;
  onSignOut: () => void;
}) {
  const smart: { filter: Filter; label: string; count: number; icon: React.ReactNode; tint: string }[] = [
    { filter: { kind: "today" }, label: "Today", count: counts.today, icon: <SunIcon className="h-4 w-4" />, tint: "text-cyan border-cyan/40 bg-cyan/10" },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <CalendarIcon className="h-4 w-4" />,
      tint: "text-magenta border-magenta/40 bg-magenta/10",
    },
    { filter: { kind: "all" }, label: "All", count: counts.all, icon: <ListIcon className="h-4 w-4" />, tint: "text-muted border-line bg-panel-2" },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CheckCircleIcon className="h-4 w-4" />,
      tint: "text-lime border-lime/40 bg-lime/10",
    },
  ];

  function itemClass(isActive: boolean) {
    return `flex min-h-[44px] w-full items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-[14px] transition-colors ${
      isActive
        ? "hud-glow border-cyan/50 bg-cyan/10 font-semibold text-cyan"
        : "border-transparent text-text hover:border-line hover:bg-panel-2"
    }`;
  }

  return (
    <aside className="hidden w-72 shrink-0 flex-col gap-6 px-4 py-6 lg:flex">
      <div>
        <p className="hud-label mb-2 flex items-center gap-2 px-3">
          <span className="h-px w-4 bg-cyan" />
          Smart Lists
        </p>
        <nav className="space-y-1">
          {smart.map((entry) => {
            const isActive = active.kind === entry.filter.kind;
            return (
              <button
                key={entry.label}
                type="button"
                onClick={() => onSelect(entry.filter)}
                aria-current={isActive ? "page" : undefined}
                className={itemClass(isActive)}
              >
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-md border ${entry.tint}`}
                >
                  {entry.icon}
                </span>
                <span className="flex-1">{entry.label}</span>
                <span className="font-mono text-[12px] font-normal text-muted">
                  [{entry.count}]
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div>
        <p className="hud-label mb-2 flex items-center gap-2 px-3">
          <span className="h-px w-4 bg-cyan" />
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
                <span className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-panel-2 text-cyan">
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
        className="hud-cut hud-brackets hud-glow-magenta flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-magenta bg-magenta/10 px-4 font-mono text-[12px] font-semibold uppercase tracking-wider text-magenta transition-colors hover:bg-magenta/20"
      >
        <PlusIcon className="h-4 w-4" />
        New Reminder
      </button>

      {user && (
        <div className="mt-auto border-t border-line pt-4">
          <p className="hud-label mb-1 flex items-center gap-2 px-3">
            <span className="h-px w-4 bg-cyan" />
            Account
          </p>
          <p className="truncate px-3 text-[14px] font-medium text-text">
            {user.name}
          </p>
          <p className="truncate px-3 font-mono text-[11px] text-muted">
            {user.email}
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-2 flex min-h-[44px] w-full items-center gap-2.5 rounded-md border border-transparent px-3 text-left text-[14px] text-muted transition-colors hover:border-magenta/40 hover:bg-magenta/10 hover:text-magenta"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-magenta/40 bg-magenta/10 text-magenta">
              <LogoutIcon className="h-4 w-4" />
            </span>
            Sign out
          </button>
        </div>
      )}
    </aside>
  );
}
