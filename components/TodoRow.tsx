"use client";

import { formatDue, isOverdue } from "@/lib/date";
import type { Todo } from "@/lib/types";
import { PriorityFlag } from "./PriorityFlag";
import { CheckIcon, PaperclipIcon, TrashIcon } from "./icons";

export default function TodoRow({
  todo,
  busy,
  showList,
  now,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: Todo;
  busy: boolean;
  showList?: boolean;
  now: Date;
  onToggle: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}) {
  const overdue = isOverdue(todo.dueAt, todo.done, now);
  const dueText = formatDue(todo.dueAt, now);
  const meta: string[] = [];
  if (dueText) meta.push(dueText);
  if (showList && todo.listName) meta.push(todo.listName);

  return (
    <li className="flex items-start gap-1 px-3">
      <button
        type="button"
        onClick={() => onToggle(todo)}
        disabled={busy}
        aria-label={todo.done ? `Mark ${todo.title} as not done` : `Mark ${todo.title} as done`}
        aria-pressed={todo.done}
        className="flex h-11 w-11 shrink-0 items-center justify-center disabled:opacity-50"
      >
        <span
          className={`flex h-[22px] w-[22px] items-center justify-center rounded-[5px] border-2 transition-colors ${
            todo.done
              ? "animate-check-pop hud-glow border-cyan bg-cyan"
              : overdue
                ? "border-magenta/60 bg-transparent"
                : "border-cyan/40 bg-transparent"
          }`}
        >
          {todo.done && <CheckIcon className="h-3.5 w-3.5 text-on-accent" strokeWidth={3} />}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onEdit(todo)}
        className="flex min-w-0 flex-1 items-start gap-2 py-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span
            className={`block text-[16px] leading-snug ${
              todo.done ? "text-lime/70 line-through" : "text-text"
            }`}
          >
            {todo.title}
          </span>
          {todo.notes && !todo.done && (
            <span className="mt-0.5 block truncate text-[13px] text-muted">
              {todo.notes}
            </span>
          )}
          {meta.length > 0 && (
            <span
              className={`mt-1 block font-mono text-[11px] tracking-wide ${
                overdue ? "text-magenta" : "text-muted"
              }`}
            >
              {meta.join(" // ")}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 pt-1">
          {todo.attachments.length > 0 && (
            <span className="flex items-center gap-0.5 font-mono text-[11px] text-muted">
              <PaperclipIcon className="h-3.5 w-3.5" />
              {todo.attachments.length}
            </span>
          )}
          <PriorityFlag priority={todo.priority} />
        </span>
      </button>

      <button
        type="button"
        onClick={() => onDelete(todo)}
        disabled={busy}
        aria-label={`Delete ${todo.title}`}
        className="flex h-11 w-9 shrink-0 items-center justify-center text-muted transition-colors hover:text-magenta disabled:opacity-50"
      >
        <TrashIcon className="h-4 w-4" />
      </button>
    </li>
  );
}
