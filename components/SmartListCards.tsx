"use client";

import type { Filter } from "@/lib/types";
import { CalendarIcon, CheckCircleIcon, SunIcon } from "./icons";

type Card = {
  filter: Filter;
  label: string;
  count: number;
  icon: React.ReactNode;
  chip: string;
};

export default function SmartListCards({
  counts,
  active,
  onSelect,
}: {
  counts: { today: number; scheduled: number; completed: number };
  active: Filter;
  onSelect: (filter: Filter) => void;
}) {
  const cards: Card[] = [
    {
      filter: { kind: "today" },
      label: "Today",
      count: counts.today,
      icon: <SunIcon className="h-4 w-4" />,
      chip: "border-cyan/40 bg-cyan/15 text-cyan",
    },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <CalendarIcon className="h-4 w-4" />,
      chip: "border-magenta/40 bg-magenta/15 text-magenta",
    },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CheckCircleIcon className="h-4 w-4" />,
      chip: "border-lime/40 bg-lime/15 text-lime",
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {cards.map((card) => {
        const isActive =
          active.kind === card.filter.kind && card.filter.kind !== undefined;
        return (
          <button
            key={card.label}
            type="button"
            onClick={() => onSelect(card.filter)}
            aria-pressed={isActive}
            className={`hud-cut hud-panel flex min-h-[88px] flex-col items-start justify-between p-3 text-left transition-all ${
              isActive ? "hud-glow border-cyan" : ""
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-md border ${card.chip}`}
            >
              {card.icon}
            </span>
            <span>
              <span className="font-display block text-2xl font-bold leading-none text-text">
                {card.count}
              </span>
              <span className="hud-label mt-1 block">{card.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
