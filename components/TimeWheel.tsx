"use client";

import { useEffect, useMemo, useRef } from "react";

function parseTime(value: string): { h24: number; minute: number } {
  const [h, m] = value.split(":").map(Number);
  return {
    h24: Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 9,
    minute: Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0,
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function WheelColumn({
  items,
  selected,
  label,
  onSelect,
}: {
  items: { value: string; label: string }[];
  selected: string;
  label: string;
  onSelect: (value: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const button = container.querySelector<HTMLElement>(
      `[data-value="${selected}"]`
    );
    if (button) {
      container.scrollTop =
        button.offsetTop - (container.clientHeight - button.clientHeight) / 2;
    }
  }, [selected]);

  return (
    <div
      ref={containerRef}
      role="listbox"
      aria-label={label}
      className="no-scrollbar wheel-mask h-[132px] snap-y snap-mandatory overflow-y-auto py-11"
    >
      {items.map((item) => {
        const isActive = item.value === selected;
        return (
          <button
            key={item.value}
            type="button"
            role="option"
            aria-selected={isActive}
            data-value={item.value}
            onClick={() => onSelect(item.value)}
            className={`flex h-11 w-full snap-center items-center justify-center font-mono text-[18px] tabular-nums transition-colors ${
              isActive
                ? "font-semibold text-cyan drop-shadow-[0_0_6px_rgba(75,227,240,0.6)]"
                : "text-muted opacity-60"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export default function TimeWheel({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const { h24, minute } = parseTime(value);
  const isPM = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  const hours = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const hour = index + 1;
        return { value: String(hour), label: String(hour) };
      }),
    []
  );

  const minutes = useMemo(() => {
    const list: number[] = [];
    for (let m = 0; m < 60; m += 5) list.push(m);
    if (!list.includes(minute)) {
      list.push(minute);
      list.sort((a, b) => a - b);
    }
    return list.map((m) => ({ value: String(m), label: pad(m) }));
  }, [minute]);

  function update(nextH12: number, nextMinute: number, nextPM: boolean) {
    const base = nextH12 % 12;
    const nextH24 = nextPM ? base + 12 : base;
    onChange(`${pad(nextH24)}:${pad(nextMinute)}`);
  }

  return (
    <div className="relative mt-2 rounded-md border border-line bg-bg/70 px-2">
      <div className="pointer-events-none absolute inset-x-2 top-1/2 h-11 -translate-y-1/2 rounded-md border-y border-cyan/50 bg-cyan/10 shadow-[0_0_12px_rgba(75,227,240,0.15)]" />
      <div className="relative grid grid-cols-[1fr_1fr_0.9fr]">
        <WheelColumn
          label="Hour"
          items={hours}
          selected={String(h12)}
          onSelect={(next) => update(Number(next), minute, isPM)}
        />
        <WheelColumn
          label="Minute"
          items={minutes}
          selected={String(minute)}
          onSelect={(next) => update(h12, Number(next), isPM)}
        />
        <WheelColumn
          label="AM or PM"
          items={[
            { value: "AM", label: "AM" },
            { value: "PM", label: "PM" },
          ]}
          selected={isPM ? "PM" : "AM"}
          onSelect={(next) => update(h12, minute, next === "PM")}
        />
      </div>
    </div>
  );
}
