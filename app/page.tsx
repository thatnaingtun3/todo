"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import BottomNav from "@/components/BottomNav";
import SectionList, { type TodoGroup } from "@/components/SectionList";
import Sidebar from "@/components/Sidebar";
import SmartListCards from "@/components/SmartListCards";
import TodoSheet, { type SheetPayload } from "@/components/TodoSheet";
import { groupKey, quickDate, type GroupKey } from "@/lib/date";
import type { Filter, Todo } from "@/lib/types";
import { PlusIcon } from "@/components/icons";

const GROUP_TITLES: Record<GroupKey, string> = {
  overdue: "Overdue",
  today: "Today",
  tomorrow: "Tomorrow",
  upcoming: "Upcoming",
  none: "No Date",
  completed: "Completed",
};

const GROUP_ORDER: GroupKey[] = [
  "overdue",
  "today",
  "tomorrow",
  "upcoming",
  "none",
  "completed",
];

const EPOCH = new Date(0);

function endOfToday(now: Date): number {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

function isTodayOrOverdue(todo: Todo, now: Date): boolean {
  if (todo.done || !todo.dueAt) return false;
  const time = new Date(todo.dueAt).getTime();
  return !Number.isNaN(time) && time <= endOfToday(now);
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>({ kind: "all" });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [sheetDate, setSheetDate] = useState("");

  const loadTodos = useCallback(async () => {
    try {
      const res = await fetch("/api/todos", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load todos");
      setTodos(data.todos);
      setPageError(null);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Failed to load todos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/todos", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load todos");
        if (active) {
          setTodos(data.todos);
          setPageError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setPageError(err instanceof Error ? err.message : "Failed to load todos");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timeout = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 30_000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  const editingTodo = useMemo(
    () => (editingId ? todos.find((todo) => todo.id === editingId) ?? null : null),
    [editingId, todos]
  );

  const effectiveNow = useMemo(() => now ?? EPOCH, [now]);

  const counts = useMemo(() => {
    let today = 0;
    let scheduled = 0;
    let completed = 0;
    let pending = 0;
    for (const todo of todos) {
      if (todo.done) {
        completed += 1;
        continue;
      }
      pending += 1;
      if (todo.dueAt) scheduled += 1;
      if (isTodayOrOverdue(todo, effectiveNow)) today += 1;
    }
    return { today, scheduled, all: pending, completed };
  }, [todos, effectiveNow]);

  const lists = useMemo(() => {
    const names = new Set<string>(["All Tasks"]);
    for (const todo of todos) {
      if (todo.listName) names.add(todo.listName);
    }
    return Array.from(names).sort((a, b) =>
      a === "All Tasks" ? -1 : b === "All Tasks" ? 1 : a.localeCompare(b)
    );
  }, [todos]);

  const groups: TodoGroup[] = useMemo(() => {
    const filtered = todos.filter((todo) => {
      switch (filter.kind) {
        case "today":
          return isTodayOrOverdue(todo, effectiveNow);
        case "scheduled":
          return !todo.done && Boolean(todo.dueAt);
        case "completed":
          return todo.done;
        case "list":
          return todo.listName === filter.name;
        case "all":
        default:
          return true;
      }
    });

    const buckets = new Map<GroupKey, Todo[]>();
    for (const todo of filtered) {
      const key = groupKey(todo, effectiveNow);
      const list = buckets.get(key) ?? [];
      list.push(todo);
      buckets.set(key, list);
    }

    return GROUP_ORDER.filter((key) => buckets.has(key)).map((key) => {
      const items = [...(buckets.get(key) ?? [])];
      if (key === "completed") {
        items.sort((a, b) =>
          (b.completedAt ?? b.createdAt).localeCompare(a.completedAt ?? a.createdAt)
        );
      } else {
        items.sort((a, b) => {
          if (a.dueAt && b.dueAt) return a.dueAt.localeCompare(b.dueAt);
          if (a.dueAt) return -1;
          if (b.dueAt) return 1;
          return a.createdAt.localeCompare(b.createdAt);
        });
      }
      return { key, title: GROUP_TITLES[key], todos: items };
    });
  }, [todos, filter, effectiveNow]);

  const title =
    filter.kind === "today"
      ? "Today"
      : filter.kind === "scheduled"
        ? "Scheduled"
        : filter.kind === "all"
          ? "All"
          : filter.kind === "completed"
            ? "Completed"
            : filter.name;

  const dateLabel = now
    ? now.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "";

  const emptyText =
    filter.kind === "today"
      ? "No reminders for today."
      : filter.kind === "scheduled"
        ? "No scheduled reminders."
        : filter.kind === "completed"
          ? "Nothing completed yet."
          : filter.kind === "list"
            ? "This list is empty."
            : "No reminders yet. Tap + to add one.";

  function openCreate() {
    setEditingId(null);
    setSheetDate(filter.kind === "today" ? quickDate(0) : "");
    setError(null);
    setSheetOpen(true);
  }

  function openEdit(todo: Todo) {
    setEditingId(todo.id);
    setError(null);
    setSheetOpen(true);
  }

  function closeSheet() {
    setSheetOpen(false);
    setEditingId(null);
    setError(null);
  }

  async function submitSheet(payload: SheetPayload) {
    const id = editingId;
    setBusyId(id ?? "new");
    setError(null);
    try {
      const res = await fetch(id ? `/api/todos/${id}` : "/api/todos", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Failed to save reminder");
      closeSheet();
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save reminder");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleTodo(todo: Todo) {
    setBusyId(todo.id);
    try {
      const res = await fetch(`/api/todos/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !todo.done }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update todo");
      setPageError(null);
      await loadTodos();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Failed to update todo");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteTodo(todo: Todo) {
    setBusyId(todo.id);
    try {
      const res = await fetch(`/api/todos/${todo.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Failed to delete todo");
      }
      setPageError(null);
      if (editingId === todo.id) closeSheet();
      await loadTodos();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : "Failed to delete todo");
    } finally {
      setBusyId(null);
    }
  }

  async function uploadFile(todoId: string, file: File) {
    setBusyId(todoId);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch(`/api/todos/${todoId}/attachments`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to upload file");
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload file");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteAttachment(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/attachments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "Failed to delete attachment");
      }
      await loadTodos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete attachment");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex min-h-dvh w-full bg-background font-sans">
      <Sidebar
        counts={counts}
        lists={lists}
        active={filter}
        onSelect={setFilter}
        onAdd={openCreate}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:items-center">
        <main className="safe-top w-full max-w-[720px] flex-1 px-4 pb-28 pt-5 sm:px-6 lg:pb-10 lg:pt-8">
          <header className="mb-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-secondary">
                {dateLabel}
              </p>
              <h1 className="truncate text-[28px] font-bold tracking-tight text-foreground sm:text-[34px]">
                {title}
              </h1>
            </div>
            <button
              type="button"
              onClick={openCreate}
              aria-label="New reminder"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-accent/25 transition-opacity hover:opacity-90 lg:hidden"
            >
              <PlusIcon className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </header>

          <div className="lg:hidden">
            <SmartListCards
              counts={counts}
              active={filter}
              onSelect={setFilter}
            />
          </div>

          {pageError && (
            <p className="mt-5 rounded-xl bg-danger/10 px-3 py-2 text-[13px] text-danger">
              {pageError}
            </p>
          )}

          <div className="mt-5">
            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="h-16 animate-pulse rounded-2xl bg-card"
                  />
                ))}
              </div>
            ) : groups.length === 0 ? (
              <div className="rounded-2xl bg-card px-6 py-12 text-center">
                <p className="text-[16px] font-medium text-foreground">
                  {emptyText}
                </p>
                <p className="mt-1 text-[13px] text-secondary">
                  Tap the + button to add a reminder.
                </p>
              </div>
            ) : (
              <SectionList
                groups={groups}
                busyId={busyId}
                showList={filter.kind !== "list"}
                now={effectiveNow}
                onToggle={toggleTodo}
                onEdit={openEdit}
                onDelete={deleteTodo}
              />
            )}
          </div>
        </main>
      </div>

      <BottomNav counts={counts} active={filter} onSelect={setFilter} />

      {sheetOpen && (
        <TodoSheet
          key={editingId ?? "new"}
          open={sheetOpen}
          todo={editingTodo}
          lists={lists}
          defaultDate={sheetDate}
          defaultList={filter.kind === "list" ? filter.name : "All Tasks"}
          busy={busyId === (editingId ?? "new")}
          busyId={busyId}
          error={error}
          onClose={closeSheet}
          onSubmit={submitSheet}
          onUpload={uploadFile}
          onDeleteAttachment={deleteAttachment}
          onDeleteTodo={deleteTodo}
        />
      )}
    </div>
  );
}
