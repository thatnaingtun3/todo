"use client";

import type { Todo } from "@/lib/types";
import TodoRow from "./TodoRow";

export type TodoGroup = {
  key: string;
  title: string;
  todos: Todo[];
};

export default function SectionList({
  groups,
  busyId,
  showList,
  now,
  onToggle,
  onEdit,
  onDelete,
}: {
  groups: TodoGroup[];
  busyId: string | null;
  showList?: boolean;
  now: Date;
  onToggle: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
}) {
  const visible = groups.filter((group) => group.todos.length > 0);
  return (
    <div className="space-y-6">
      {visible.map((group) => (
        <section key={group.key}>
          <h2 className="mb-1.5 px-4 text-[13px] font-semibold uppercase tracking-wide text-secondary">
            {group.title}
            <span className="ml-1.5 font-normal normal-case tracking-normal">
              {group.todos.length}
            </span>
          </h2>
          <ul className="overflow-hidden rounded-2xl bg-card">
            {group.todos.map((todo, index) => (
              <div key={todo.id} className="relative">
                <TodoRow
                  todo={todo}
                  busy={busyId === todo.id}
                  showList={showList}
                  now={now}
                  onToggle={onToggle}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
                {index < group.todos.length - 1 && (
                  <div className="absolute bottom-0 left-[56px] right-0 h-px bg-separator" />
                )}
              </div>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
