export const TODO_SELECT = `id, title, done, created_at AS "createdAt",
  due_at AS "dueAt", notes, priority, list_name AS "listName",
  completed_at AS "completedAt", sort_order AS "sortOrder",
  remind_phone AS "remindPhone", reminder_sent_at AS "reminderSentAt"`;

export type TodoRow = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string | Date;
  dueAt: string | Date | null;
  notes: string;
  priority: number;
  listName: string;
  completedAt: string | Date | null;
  sortOrder: number;
  remindPhone: string | null;
  reminderSentAt: string | Date | null;
};

function iso(value: string | Date | null): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function serializeTodo(row: TodoRow) {
  return {
    ...row,
    createdAt: iso(row.createdAt) ?? String(row.createdAt),
    dueAt: iso(row.dueAt),
    completedAt: iso(row.completedAt),
    priority: Number(row.priority),
    sortOrder: Number(row.sortOrder),
    remindPhone: row.remindPhone ?? null,
  };
}
