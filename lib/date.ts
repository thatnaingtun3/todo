function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function daysBetween(from: Date, to: Date): number {
  const ms = startOfDay(to).getTime() - startOfDay(from).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDue(
  dueAt: string | null,
  now: Date = new Date(),
  opts: { withTime?: boolean } = {}
): string {
  if (!dueAt) return "";
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return "";
  const withTime = opts.withTime ?? true;
  const diff = daysBetween(now, date);
  let day: string;
  if (diff === 0) day = "Today";
  else if (diff === 1) day = "Tomorrow";
  else if (diff === -1) day = "Yesterday";
  else if (diff > 1 && diff < 7) {
    day = date.toLocaleDateString(undefined, { weekday: "long" });
  } else {
    day = date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }
  // Midnight means a date-only reminder, so show the day alone.
  if (!withTime || (date.getHours() === 0 && date.getMinutes() === 0)) {
    return day;
  }
  return `${day} · ${formatTime(date)}`;
}

export function isOverdue(dueAt: string | null, done: boolean, now: Date = new Date()): boolean {
  if (!dueAt || done) return false;
  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < now.getTime();
}

export type GroupKey =
  | "overdue"
  | "today"
  | "tomorrow"
  | "upcoming"
  | "none"
  | "completed";

export function groupKey(todo: { dueAt: string | null; done: boolean }, now: Date = new Date()): GroupKey {
  if (todo.done) return "completed";
  if (!todo.dueAt) return "none";
  const date = new Date(todo.dueAt);
  if (Number.isNaN(date.getTime())) return "none";
  if (date.getTime() < now.getTime()) return "overdue";
  const diff = daysBetween(now, date);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  return "upcoming";
}

export function toDateInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function defaultTime(): string {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return `${String(date.getHours()).padStart(2, "0")}:00`;
}

/** Combine a local "YYYY-MM-DD" date and optional "HH:MM" time into an ISO string. */
export function combineLocal(dateStr: string, timeStr: string, withTime: boolean): string | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (withTime && timeStr) {
    const [hh, mm] = timeStr.split(":").map(Number);
    if (Number.isFinite(hh) && Number.isFinite(mm)) date.setHours(hh, mm, 0, 0);
  }
  return date.toISOString();
}

export function parseLocalDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function dateToInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateLabel(dateStr: string): string {
  const date = parseLocalDate(dateStr);
  if (!date) return "";
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function quickDate(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return toDateInput(date.toISOString());
}
