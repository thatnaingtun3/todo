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
          <h2 className="hud-label mb-2 flex items-center gap-2 px-1">
            <span className="h-px w-4 bg-cyan" />
            {group.title}
            <span className="text-cyan">[{group.todos.length}]</span>
          </h2>
          <ul className="hud-panel hud-brackets overflow-hidden">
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
                  <div className="absolute bottom-0 left-[56px] right-3 border-t border-dashed border-line" />
                )}
              </div>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
