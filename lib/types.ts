export type Attachment = {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  createdAt: string;
};

export type Todo = {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  dueAt: string | null;
  notes: string;
  priority: number;
  listName: string;
  completedAt: string | null;
  sortOrder: number;
  remindPhone: string | null;
  attachments: Attachment[];
};

export type Filter =
  | { kind: "today" }
  | { kind: "scheduled" }
  | { kind: "all" }
  | { kind: "completed" }
  | { kind: "list"; name: string };
