import { randomUUID } from "node:crypto";
import { getSessionUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { getFiles } from "@/lib/storage";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

type AttachmentRow = {
  id: string;
  filename: string;
  contentType: string;
  size: string | number;
  createdAt: string;
};

export async function POST(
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
    const pool = getPool();
    const todo = await pool.query(
      `SELECT 1 FROM todos WHERE id = $1 AND user_id = $2`,
      [id, user.id]
    );
    if (!todo.rowCount) {
      return Response.json({ error: "Todo not found" }, { status: 404 });
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "file is required" }, { status: 400 });
    }
    if (file.size === 0) {
      return Response.json({ error: "file is empty" }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return Response.json(
        { error: "file must be 10 MB or smaller" },
        { status: 413 }
      );
    }

    const contentType = file.type || "application/octet-stream";
    const safeName =
      file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120) || "file";
    const objectKey = `todos/${id}/${randomUUID()}-${safeName}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    await getFiles().upload(objectKey, bytes, { contentType });

    try {
      const { rows } = await pool.query<AttachmentRow>(
        `INSERT INTO todo_attachments (todo_id, object_key, filename, content_type, size)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, filename, content_type AS "contentType", size,
                   created_at AS "createdAt"`,
        [id, objectKey, file.name, contentType, file.size]
      );
      return Response.json(
        { attachment: { ...rows[0], size: Number(rows[0].size) } },
        { status: 201 }
      );
    } catch (error) {
      // Do not leave an orphaned object if recording the row failed.
      await getFiles()
        .delete(objectKey)
        .catch(() => undefined);
      throw error;
    }
  } catch (error) {
    console.error("POST /api/todos/[id]/attachments failed", error);
    return Response.json({ error: "Failed to upload file" }, { status: 500 });
  }
}
