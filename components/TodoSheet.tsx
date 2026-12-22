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
  remindPhone: string | null;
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

const fieldClass =
  "min-h-[44px] w-full rounded-md border border-line bg-bg/70 px-3 text-text outline-none transition-colors placeholder:text-muted/70 focus:border-cyan focus:ring-1 focus:ring-cyan";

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
  const [remindPhone, setRemindPhone] = useState(todo?.remindPhone ?? "");
  const [notifyPermission, setNotifyPermission] = useState<string>("default");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open && typeof Notification !== "undefined") {
      const id = window.setTimeout(
        () => setNotifyPermission(Notification.permission),
        0
      );
      return () => window.clearTimeout(id);
    }
  }, [open]);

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
    const phone = remindPhone.trim();
    if (phone && !/^\+?[0-9][0-9\s\-().]{5,19}$/.test(phone)) {
      setLocalError("Enter a valid phone number, for example +1 555 123 4567.");
      return;
    }
    await onSubmit({
      title: trimmed,
      notes: notes.trim(),
      dueAt,
      priority,
      listName: listName.trim() || "All Tasks",
      remindPhone: phone || null,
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
      <div className="hud-cut animate-sheet-in hud-brackets relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[14px] border border-line bg-panel shadow-2xl sm:mb-4 sm:rounded-[14px]">
        <div className="scanline" aria-hidden="true" />
        <div className="flex justify-center pb-1 pt-2 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-line" />
        </div>

        <header className="flex items-center justify-between border-b border-line px-4 py-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-1 font-mono text-[12px] uppercase tracking-wider text-muted"
          >
            Cancel
          </button>
          <h2 className="font-display text-[15px] font-semibold uppercase tracking-wide text-cyan">
            {todo ? "Edit Reminder" : "New Reminder"}
          </h2>
          <button
            type="submit"
            form="todo-sheet-form"
            disabled={busy || !title.trim()}
            className="min-h-[44px] px-1 font-mono text-[12px] font-semibold uppercase tracking-wider text-cyan disabled:opacity-40"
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
            <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 font-mono text-[12px] text-danger">
              ! {localError ?? error}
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
              className={`${fieldClass} text-[17px] font-medium`}
            />
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Notes"
              rows={2}
              aria-label="Notes"
              className={`${fieldClass} mt-2 resize-none py-2.5 text-[15px]`}
            />
          </div>

          <div>
            <p className="hud-label mb-2 flex items-center gap-2">
              <span className="h-px w-4 bg-cyan" />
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
                    className={`min-h-[36px] rounded-md border px-3.5 font-mono text-[12px] uppercase tracking-wide transition-colors ${
                      isActive
                        ? "hud-glow border-cyan bg-cyan font-semibold text-on-accent"
                        : "border-line bg-panel-2 text-text"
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
                className="min-h-[36px] rounded-md border border-cyan/40 bg-panel-2 px-3.5 font-mono text-[12px] uppercase tracking-wide text-cyan"
              >
                Pick…
              </button>
            </div>

            {dateStr && (
              <div className="mt-3 space-y-2">
                <CalendarPanel value={dateStr} onChange={setDateStr} />
                <div className="hud-panel">
                  <div className="flex min-h-[44px] items-center justify-between px-3">
                    <span className="font-mono text-[12px] uppercase tracking-wider text-text">
                      Time
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={withTime}
                      aria-label="Set a time"
                      onClick={() => setWithTime((value) => !value)}
                      className={`relative h-[28px] w-[48px] shrink-0 rounded-md border transition-colors ${
                        withTime
                          ? "border-cyan bg-cyan/25"
                          : "border-line bg-bg"
                      }`}
                    >
                      <span
                        className={`absolute top-[3px] h-[20px] w-[20px] rounded-[4px] transition-all ${
                          withTime
                            ? "left-[23px] bg-cyan shadow-[0_0_8px_rgba(75,227,240,0.7)]"
                            : "left-[3px] bg-muted"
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
            <label
              htmlFor="todo-remind-phone"
              className="hud-label mb-2 flex items-center gap-2"
            >
              <span className="h-px w-4 bg-cyan" />
              Reminder phone
            </label>
            <input
              id="todo-remind-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={remindPhone}
              onChange={(event) => setRemindPhone(event.target.value)}
              placeholder="+1 555 123 4567"
              maxLength={24}
              className={`${fieldClass} text-[15px]`}
            />
            <p className="mt-1.5 font-mono text-[11px] text-muted">
              Send an SMS reminder when the task is due. Needs a date and time.
            </p>
            {notifyPermission !== "granted" &&
              typeof Notification !== "undefined" && (
                <button
                  type="button"
                  onClick={async () => {
                    const result = await Notification.requestPermission();
                    setNotifyPermission(result);
                  }}
                  className="mt-2 min-h-[36px] rounded-md border border-cyan/40 bg-panel-2 px-3 font-mono text-[11px] uppercase tracking-wide text-cyan"
                >
                  Enable device alerts
                </button>
              )}
          </div>

          <div>
            <p className="hud-label mb-2 flex items-center gap-2">
              <span className="h-px w-4 bg-cyan" />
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
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-md border font-mono text-[11px] uppercase transition-colors ${
                      isActive
                        ? "hud-glow border-cyan bg-cyan/10 text-cyan"
                        : "border-line bg-panel-2 text-muted"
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
              className="hud-label mb-2 flex items-center gap-2"
            >
              <span className="h-px w-4 bg-cyan" />
              List
            </label>
            <input
              id="todo-list-name"
              list="todo-lists"
              value={listName}
              onChange={(event) => setListName(event.target.value)}
              maxLength={100}
              className={`${fieldClass} text-[15px]`}
            />
            <datalist id="todo-lists">
              {lists.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          {todo && (
            <div>
              <p className="hud-label mb-2 flex items-center gap-2">
                <span className="h-px w-4 bg-cyan" />
                Attachments
              </p>
              {todo.attachments.length > 0 && (
                <ul className="hud-panel mb-2 overflow-hidden">
                  {todo.attachments.map((attachment, index) => (
                    <li
                      key={attachment.id}
                      className={`flex min-h-[44px] items-center gap-2 px-3 text-[14px] ${
                        index > 0 ? "border-t border-dashed border-line" : ""
                      }`}
                    >
                      <PaperclipIcon className="h-4 w-4 shrink-0 text-muted" />
                      <a
                        href={`/api/attachments/${attachment.id}`}
                        className="min-w-0 flex-1 truncate text-cyan hover:underline"
                      >
                        {attachment.filename}
                      </a>
                      <span className="shrink-0 font-mono text-[11px] text-muted">
                        {formatSize(attachment.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteAttachment(attachment.id)}
                        disabled={busyId === attachment.id}
                        aria-label={`Remove ${attachment.filename}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center text-muted transition-colors hover:text-magenta disabled:opacity-50"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-cyan/40 bg-panel-2 px-3 font-mono text-[12px] uppercase tracking-wide text-cyan">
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
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border border-magenta bg-gradient-to-r from-crimson-deep to-magenta px-3 font-mono text-[12px] font-semibold uppercase tracking-wider text-white disabled:opacity-50"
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
