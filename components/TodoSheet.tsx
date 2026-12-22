"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  combineLocal,
  defaultTime,
  quickDate,
  toDateInput,
  toTimeInput,
} from "@/lib/date";
import type { Todo } from "@/lib/types";
import CalendarPanel from "./CalendarPanel";
import { PRIORITY_COLORS } from "./PriorityFlag";
import TimeWheel from "./TimeWheel";
import { FlagIcon, PaperclipIcon, TrashIcon } from "./icons";

export type SheetPayload = {
  title: string;
  notes: string;
  dueAt: string | null;
  priority: number;
  listName: string;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const priorityOptions: { value: number; label: string }[] = [
  { value: 0, label: "None" },
  { value: 1, label: "Low" },
  { value: 2, label: "Medium" },
  { value: 3, label: "High" },
];

export default function TodoSheet({
  open,
  todo,
  lists,
  defaultDate,
  defaultList,
  busy,
  busyId,
  error,
  onClose,
  onSubmit,
  onUpload,
  onDeleteAttachment,
  onDeleteTodo,
}: {
  open: boolean;
  todo: Todo | null;
  lists: string[];
  defaultDate?: string;
  defaultList?: string;
  busy: boolean;
  busyId: string | null;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: SheetPayload) => void | Promise<void>;
  onUpload: (todoId: string, file: File) => void;
  onDeleteAttachment: (id: string) => void;
  onDeleteTodo: (todo: Todo) => void;
}) {
  const [title, setTitle] = useState(todo?.title ?? "");
  const [notes, setNotes] = useState(todo?.notes ?? "");
  const [dateStr, setDateStr] = useState(() =>
    todo ? toDateInput(todo.dueAt) : (defaultDate ?? "")
  );
  const [withTime, setWithTime] = useState(
    () => Boolean(todo?.dueAt) && toTimeInput(todo?.dueAt ?? null) !== "00:00"
  );
  const [timeStr, setTimeStr] = useState(() =>
    todo ? toTimeInput(todo.dueAt) || defaultTime() : defaultTime()
  );
  const [priority, setPriority] = useState(todo?.priority ?? 0);
  const [listName, setListName] = useState(
    todo?.listName || defaultList || "All Tasks"
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setLocalError("Add a title first.");
      return;
    }
    setLocalError(null);
    const dueAt = dateStr ? combineLocal(dateStr, timeStr, withTime) : null;
    await onSubmit({
      title: trimmed,
      notes: notes.trim(),
      dueAt,
      priority,
      listName: listName.trim() || "All Tasks",
    });
  }

  const chips: { label: string; value: string }[] = [
    { label: "No Date", value: "" },
    { label: "Today", value: quickDate(0) },
    { label: "Tomorrow", value: quickDate(1) },
    { label: "Next Week", value: quickDate(7) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={todo ? "Edit reminder" : "New reminder"}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 bg-[var(--sheet-backdrop)]"
      />
      <div className="animate-sheet-in relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-card shadow-2xl sm:mb-4 sm:rounded-3xl">
        <div className="flex justify-center pb-1 pt-2 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-separator" />
        </div>

        <header className="flex items-center justify-between border-b border-separator px-4 py-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-1 text-[16px] text-accent"
          >
            Cancel
          </button>
          <h2 className="text-[17px] font-semibold text-foreground">
            {todo ? "Edit Reminder" : "New Reminder"}
          </h2>
          <button
            type="submit"
            form="todo-sheet-form"
            disabled={busy || !title.trim()}
            className="min-h-[44px] px-1 text-[16px] font-semibold text-accent disabled:opacity-40"
          >
            Save
          </button>
        </header>

        <form
          id="todo-sheet-form"
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-8 pt-4"
          style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}
        >
          {(localError || error) && (
            <p className="rounded-xl bg-danger/10 px-3 py-2 text-[13px] text-danger">
              {localError ?? error}
            </p>
          )}

          <div>
            <input
              autoFocus={!todo}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Title"
              maxLength={500}
              aria-label="Title"
              className="min-h-[44px] w-full rounded-xl bg-fill px-3 text-[17px] font-medium text-foreground outline-none placeholder:text-secondary"
            />
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Notes"
              rows={2}
              aria-label="Notes"
              className="mt-2 w-full resize-none rounded-xl bg-fill px-3 py-2.5 text-[15px] text-foreground outline-none placeholder:text-secondary"
            />
          </div>

          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-secondary">
              Date
            </p>
            <div className="flex flex-wrap gap-2">
              {chips.map((chip) => {
                const isActive = dateStr === chip.value;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setDateStr(chip.value)}
                    aria-pressed={isActive}
                    className={`min-h-[36px] rounded-full px-3.5 text-[14px] transition-colors ${
                      isActive
                        ? "bg-accent font-semibold text-white"
                        : "bg-fill text-foreground"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  if (!dateStr) setDateStr(quickDate(1));
                }}
                className="min-h-[36px] rounded-full bg-fill px-3.5 text-[14px] text-accent"
              >
                Pick…
              </button>
            </div>

            {dateStr && (
              <div className="mt-3 space-y-2">
                <CalendarPanel value={dateStr} onChange={setDateStr} />
                <div className="rounded-2xl bg-fill">
                  <div className="flex min-h-[44px] items-center justify-between px-3">
                    <span className="text-[15px] text-foreground">Time</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={withTime}
                      aria-label="Set a time"
                      onClick={() => setWithTime((value) => !value)}
                      className={`relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors ${
                        withTime ? "bg-accent" : "bg-separator"
                      }`}
                    >
                      <span
                        className={`absolute left-0.5 top-0.5 h-[27px] w-[27px] rounded-full bg-white shadow transition-transform ${
                          withTime ? "translate-x-[22px]" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                  {withTime && (
                    <div className="px-2 pb-2">
                      <TimeWheel value={timeStr} onChange={setTimeStr} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-secondary">
              Priority
            </p>
            <div className="grid grid-cols-4 gap-2">
              {priorityOptions.map((option) => {
                const isActive = priority === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setPriority(option.value)}
                    aria-pressed={isActive}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl text-[12px] transition-colors ${
                      isActive ? "bg-accent/15 text-accent ring-1 ring-accent" : "bg-fill text-secondary"
                    }`}
                  >
                    {option.value === 0 ? (
                      <span className="text-[16px] leading-none">–</span>
                    ) : (
                      <FlagIcon
                        className="h-4 w-4"
                        style={{ color: PRIORITY_COLORS[option.value] }}
                      />
                    )}
                    <span className="font-medium">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="todo-list-name"
              className="mb-2 block text-[13px] font-semibold uppercase tracking-wide text-secondary"
            >
              List
            </label>
            <input
              id="todo-list-name"
              list="todo-lists"
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              maxLength={100}
              className="min-h-[44px] w-full rounded-xl bg-fill px-3 text-[15px] text-foreground outline-none"
            />
            <datalist id="todo-lists">
              {lists.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          {todo && (
            <div>
              <p className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-secondary">
                Attachments
              </p>
              {todo.attachments.length > 0 && (
                <ul className="mb-2 divide-y divide-separator rounded-xl bg-fill">
                  {todo.attachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="flex min-h-[44px] items-center gap-2 px-3 text-[14px]"
                    >
                      <PaperclipIcon className="h-4 w-4 shrink-0 text-secondary" />
                      <a
                        href={`/api/attachments/${attachment.id}`}
                        className="min-w-0 flex-1 truncate text-accent"
                      >
                        {attachment.filename}
                      </a>
                      <span className="shrink-0 text-[12px] text-secondary">
                        {formatSize(attachment.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteAttachment(attachment.id)}
                        disabled={busyId === attachment.id}
                        aria-label={`Remove ${attachment.filename}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center text-secondary transition-colors hover:text-danger disabled:opacity-50"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-fill px-3 text-[14px] text-accent">
                <PaperclipIcon className="h-4 w-4" />
                <span>{busyId === todo.id ? "Working…" : "Add attachment (max 10 MB)"}</span>
                <input
                  type="file"
                  className="sr-only"
                  disabled={busyId === todo.id}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      onUpload(todo.id, file);
                      event.target.value = "";
                    }
                  }}
                />
              </label>
            </div>
          )}

          {todo && (
            <button
              type="button"
              onClick={() => onDeleteTodo(todo)}
              disabled={busy}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-danger/10 px-3 text-[15px] font-medium text-danger disabled:opacity-50"
            >
              <TrashIcon className="h-4 w-4" />
              Delete Reminder
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
