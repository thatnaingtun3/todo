"use client";

import { DayPicker } from "react-day-picker";
import { parseLocalDate } from "@/lib/date";

const classNames = {
  root: "apple-calendar",
  months: "relative",
  month: "",
  nav: "absolute right-0 top-0 flex items-center gap-1",
  button_previous:
    "flex h-9 w-9 items-center justify-center rounded-full bg-fill text-accent transition-colors",
  button_next:
    "flex h-9 w-9 items-center justify-center rounded-full bg-fill text-accent transition-colors",
  chevron: "h-4 w-4",
  month_caption:
    "flex h-9 items-center px-1 text-[15px] font-semibold text-foreground",
  caption_label: "text-[15px] font-semibold",
  month_grid: "mt-2 w-full border-collapse",
  weekdays: "",
  weekday:
    "pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-secondary",
  weeks: "",
  week: "",
  day: "p-1 text-center align-middle",
  day_button:
    "mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[15px] text-foreground transition-colors hover:bg-fill focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
  selected: "rdp-selected",
  today: "rdp-today",
  outside: "rdp-outside",
};

export default function CalendarPanel({
  value,
  onChange,
}: {
  value: string;
  onChange: (dateStr: string) => void;
}) {
  const selected = parseLocalDate(value) ?? undefined;
  const monthKey = selected
    ? `${selected.getFullYear()}-${selected.getMonth()}`
    : "none";

  return (
    <div className="rounded-2xl bg-fill px-2 pb-2 pt-2">
      <DayPicker
        key={monthKey}
        mode="single"
        selected={selected}
        onSelect={(date) => {
          if (date) {
            onChange(
              `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
            );
          }
        }}
        defaultMonth={selected}
        showOutsideDays
        classNames={classNames}
      />
    </div>
  );
}
