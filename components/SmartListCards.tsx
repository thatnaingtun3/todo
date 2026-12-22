"use client";

import type { Filter } from "@/lib/types";
import { CalendarIcon, CheckCircleIcon, SunIcon } from "./icons";

type Card = {
  filter: Filter;
  label: string;
  count: number;
  icon: React.ReactNode;
  tint: string;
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
      tint: "bg-accent",
    },
    {
      filter: { kind: "scheduled" },
      label: "Scheduled",
      count: counts.scheduled,
      icon: <CalendarIcon className="h-4 w-4" />,
      tint: "bg-danger",
    },
    {
      filter: { kind: "completed" },
      label: "Completed",
      count: counts.completed,
      icon: <CheckCircleIcon className="h-4 w-4" />,
      tint: "bg-secondary",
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
            className={`flex min-h-[88px] flex-col items-start justify-between rounded-2xl bg-card p-3 text-left transition-shadow ${
              isActive ? "ring-2 ring-accent" : ""
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-white ${card.tint}`}
            >
              {card.icon}
            </span>
            <span>
              <span className="block text-2xl font-bold leading-none text-foreground">
                {card.count}
              </span>
              <span className="mt-1 block text-[13px] text-secondary">
                {card.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
