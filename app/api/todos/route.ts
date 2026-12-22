import { connection } from "next/server";
import { getPool } from "@/lib/db";
import { TODO_SELECT, serializeTodo, type TodoRow } from "@/lib/todo-server";

type AttachmentRow = {
  id: string;
  todoId: string;
  filename: string;
  contentType: string;
  size: string | number;
  createdAt: string | Date;
};

function iso(value: string | Date | null): string | null {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function GET() {
  // Request-time data: never prerender this handler at build time.
  await connection();
  try {
    const pool = getPool();
    const [todosResult, attachmentsResult] = await Promise.all([
      pool.query<TodoRow>(
        `SELECT ${TODO_SELECT}
         FROM todos ORDER BY sort_order ASC, created_at DESC`
      ),
      pool.query<AttachmentRow>(
        `SELECT id, todo_id AS "todoId", filename, content_type AS "contentType",
                size, created_at AS "createdAt"
         FROM todo_attachments ORDER BY created_at ASC`
      ),
    ]);

    const attachmentsByTodo = new Map<
      string,
      { id: string; filename: string; contentType: string; size: number; createdAt: string }[]
    >();
    for (const row of attachmentsResult.rows) {
      const { todoId, ...attachment } = row;
      const list = attachmentsByTodo.get(todoId) ?? [];
      list.push({
        ...attachment,
        size: Number(attachment.size),
        createdAt: iso(attachment.createdAt) ?? String(attachment.createdAt),
      });
      attachmentsByTodo.set(todoId, list);
    }

    return Response.json({
      todos: todosResult.rows.map((todo) => ({
        ...serializeTodo(todo),
        attachments: attachmentsByTodo.get(todo.id) ?? [],
      })),
    });
  } catch (error) {
    console.error("GET /api/todos failed", error);
    return Response.json({ error: "Failed to load todos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      notes?: unknown;
      dueAt?: unknown;
      priority?: unknown;
      listName?: unknown;
    } | null;
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return Response.json({ error: "title is required" }, { status: 400 });
    }
    if (title.length > 500) {
      return Response.json(
        { error: "title must be 500 characters or fewer" },
        { status: 400 }
      );
    }

    const notes =
      typeof body?.notes === "string" ? body.notes.slice(0, 5000) : "";
    const priority =
      typeof body?.priority === "number" && Number.isInteger(body.priority)
        ? body.priority
        : 0;
    if (priority < 0 || priority > 3) {
      return Response.json(
        { error: "priority must be between 0 and 3" },
        { status: 400 }
      );
    }
    const listName =
      typeof body?.listName === "string" && body.listName.trim()
        ? body.listName.trim().slice(0, 100)
        : "All Tasks";

    let dueAt: string | null = null;
    if (body?.dueAt != null && body.dueAt !== "") {
      if (typeof body.dueAt !== "string") {
        return Response.json({ error: "dueAt must be a date" }, { status: 400 });
      }
      const parsed = new Date(body.dueAt);
      if (Number.isNaN(parsed.getTime())) {
        return Response.json({ error: "dueAt must be a valid date" }, { status: 400 });
      }
      dueAt = parsed.toISOString();
    }

    const { rows } = await getPool().query<TodoRow>(
      `INSERT INTO todos (title, notes, due_at, priority, list_name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${TODO_SELECT}`,
      [title, notes, dueAt, priority, listName]
    );
    return Response.json(
      { todo: { ...serializeTodo(rows[0]), attachments: [] } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/todos failed", error);
    return Response.json({ error: "Failed to create todo" }, { status: 500 });
  }
}
