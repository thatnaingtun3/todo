import { getSessionUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { deleteObject } from "@/lib/storage";
import { TODO_SELECT, serializeTodo, type TodoRow } from "@/lib/todo-server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return Response.json({ error: "Todo not found" }, { status: 404 });
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ error: "Please sign in" }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as {
      title?: unknown;
      done?: unknown;
      notes?: unknown;
      dueAt?: unknown;
      priority?: unknown;
      listName?: unknown;
      remindPhone?: unknown;
    } | null;

    const updates: string[] = [];
    const values: unknown[] = [];

    if (typeof body?.done === "boolean") {
      values.push(body.done);
      updates.push(`done = $${values.length}`);
      values.push(body.done);
      updates.push(
        `completed_at = CASE WHEN $${values.length} THEN COALESCE(completed_at, now()) ELSE NULL END`
      );
    }
    if (typeof body?.title === "string") {
      const title = body.title.trim();
      if (!title) {
        return Response.json(
          { error: "title cannot be empty" },
          { status: 400 }
        );
      }
      if (title.length > 500) {
        return Response.json(
          { error: "title must be 500 characters or fewer" },
          { status: 400 }
        );
      }
      values.push(title);
      updates.push(`title = $${values.length}`);
    }
    if (body?.notes !== undefined) {
      const notes = typeof body.notes === "string" ? body.notes.slice(0, 5000) : "";
      values.push(notes);
      updates.push(`notes = $${values.length}`);
    }
    if (body?.dueAt !== undefined) {
      let dueAt: string | null = null;
      if (body.dueAt !== null && body.dueAt !== "") {
        if (typeof body.dueAt !== "string") {
          return Response.json({ error: "dueAt must be a date" }, { status: 400 });
        }
        const parsed = new Date(body.dueAt);
        if (Number.isNaN(parsed.getTime())) {
          return Response.json(
            { error: "dueAt must be a valid date" },
            { status: 400 }
          );
        }
        dueAt = parsed.toISOString();
      }
      values.push(dueAt);
      updates.push(`due_at = $${values.length}`);
      updates.push(`reminder_sent_at = NULL`);
    }
    if (body?.remindPhone !== undefined) {
      let remindPhone: string | null = null;
      if (body.remindPhone !== null && body.remindPhone !== "") {
        if (typeof body.remindPhone !== "string") {
          return Response.json(
            { error: "remindPhone must be text" },
            { status: 400 }
          );
        }
        const cleaned = body.remindPhone.trim().replace(/[\s\-().]/g, "");
        if (!/^\+?\d{7,15}$/.test(cleaned)) {
          return Response.json(
            { error: "Phone must be 7 to 15 digits, with optional +" },
            { status: 400 }
          );
        }
        remindPhone = cleaned;
      }
      values.push(remindPhone);
      updates.push(`remind_phone = $${values.length}`);
      updates.push(`reminder_sent_at = NULL`);
    }
    if (body?.priority !== undefined) {
      const priority = body.priority;
      if (
        typeof priority !== "number" ||
        !Number.isInteger(priority) ||
        priority < 0 ||
        priority > 3
      ) {
        return Response.json(
          { error: "priority must be between 0 and 3" },
          { status: 400 }
        );
      }
      values.push(priority);
      updates.push(`priority = $${values.length}`);
    }
    if (body?.listName !== undefined) {
      const listName =
        typeof body.listName === "string" && body.listName.trim()
          ? body.listName.trim().slice(0, 100)
          : "All Tasks";
      values.push(listName);
      updates.push(`list_name = $${values.length}`);
    }
    if (updates.length === 0) {
      return Response.json(
        { error: "Provide fields to update" },
        { status: 400 }
      );
    }

    values.push(id);
    const idParam = values.length;
    values.push(user.id);
    const { rows } = await getPool().query<TodoRow>(
      `UPDATE todos SET ${updates.join(", ")}
       WHERE id = $${idParam} AND user_id = $${values.length}
       RETURNING ${TODO_SELECT}`,
      values
    );
    if (!rows[0]) {
      return Response.json({ error: "Todo not found" }, { status: 404 });
    }
    return Response.json({ todo: serializeTodo(rows[0]) });
  } catch (error) {
    console.error("PATCH /api/todos/[id] failed", error);
    return Response.json({ error: "Failed to update todo" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return Response.json({ error: "Todo not found" }, { status: 404 });
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ error: "Please sign in" }, { status: 401 });
    }
    const pool = getPool();
    const { rows: attachmentRows } = await pool.query<{ objectKey: string }>(
      `SELECT a.object_key AS "objectKey"
       FROM todo_attachments a
       JOIN todos t ON t.id = a.todo_id
       WHERE a.todo_id = $1 AND t.user_id = $2`,
      [id, user.id]
    );
    const { rowCount } = await pool.query(
      `DELETE FROM todos WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );
    if (!rowCount) {
      return Response.json({ error: "Todo not found" }, { status: 404 });
    }
    await Promise.all(
      attachmentRows.map((row) => deleteObject(row.objectKey))
    );
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("DELETE /api/todos/[id] failed", error);
    return Response.json({ error: "Failed to delete todo" }, { status: 500 });
  }
}
