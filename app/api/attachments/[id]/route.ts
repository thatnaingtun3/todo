import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { deleteObject, getFiles } from "@/lib/storage";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AttachmentRow = {
  objectKey: string;
  filename: string;
  contentType: string;
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // Request-time download: never prerender this handler at build time.
  await connection();
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return Response.json({ error: "Attachment not found" }, { status: 404 });
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ error: "Please sign in" }, { status: 401 });
    }
    const { rows } = await getPool().query<AttachmentRow>(
      `SELECT a.object_key AS "objectKey", a.filename,
              a.content_type AS "contentType"
       FROM todo_attachments a
       JOIN todos t ON t.id = a.todo_id
       WHERE a.id = $1 AND t.user_id = $2`,
      [id, user.id]
    );
    const attachment = rows[0];
    if (!attachment) {
      return Response.json({ error: "Attachment not found" }, { status: 404 });
    }

    let data: ArrayBuffer;
    try {
      const file = await getFiles().download(attachment.objectKey);
      data = await file.arrayBuffer();
    } catch (error) {
      console.error(`Failed to download object ${attachment.objectKey}`, error);
      return Response.json(
        { error: "Stored file is unavailable" },
        { status: 404 }
      );
    }

    const asciiName = attachment.filename
      .replace(/[^\x20-\x7e]/g, "_")
      .replace(/["\\]/g, "_");
    return new Response(data, {
      headers: {
        "Content-Type": attachment.contentType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(attachment.filename)}`,
        "Content-Length": String(data.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/attachments/[id] failed", error);
    return Response.json(
      { error: "Failed to load attachment" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return Response.json({ error: "Attachment not found" }, { status: 404 });
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ error: "Please sign in" }, { status: 401 });
    }
    const { rows } = await getPool().query<{ objectKey: string }>(
      `DELETE FROM todo_attachments a
       USING todos t
       WHERE a.id = $1 AND t.id = a.todo_id AND t.user_id = $2
       RETURNING a.object_key AS "objectKey"`,
      [id, user.id]
    );
    if (!rows[0]) {
      return Response.json({ error: "Attachment not found" }, { status: 404 });
    }
    await deleteObject(rows[0].objectKey);
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("DELETE /api/attachments/[id] failed", error);
    return Response.json(
      { error: "Failed to delete attachment" },
      { status: 500 }
    );
  }
}
