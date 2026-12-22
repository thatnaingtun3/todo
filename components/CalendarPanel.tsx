"use client";

import { DayPicker } from "react-day-picker";
import { parseLocalDate } from "@/lib/date";

const classNames = {
  root: "cyber-calendar",
  months: "relative",
  month: "",
  nav: "absolute right-0 top-0 flex items-center gap-1",
  button_previous:
    "flex h-9 w-9 items-center justify-center rounded-md border border-line bg-panel-2 text-cyan transition-colors",
  button_next:
    "flex h-9 w-9 items-center justify-center rounded-md border border-line bg-panel-2 text-cyan transition-colors",
  chevron: "h-4 w-4",
  month_caption:
    "flex h-9 items-center px-1 font-mono text-[13px] uppercase tracking-wider text-text",
  caption_label: "font-mono text-[13px] uppercase tracking-wider",
  month_grid: "mt-2 w-full border-collapse",
  weekdays: "",
  weekday:
    "pb-1 text-center font-mono text-[10px] font-semibold uppercase tracking-widest text-muted",
  weeks: "",
  week: "",
  day: "p-1 text-center align-middle",
  day_button:
    "mx-auto flex h-10 w-10 items-center justify-center rounded-md font-mono text-[14px] text-text transition-colors hover:bg-panel-2 focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan",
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
    <div className="rounded-md border border-line bg-bg/70 px-2 pb-2 pt-2">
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
