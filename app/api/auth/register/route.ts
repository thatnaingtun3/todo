import { getPool } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      password?: unknown;
      name?: unknown;
    } | null;
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const name = typeof body?.name === "string" ? body.name.trim().slice(0, 80) : "";

    if (!EMAIL_RE.test(email) || email.length > 200) {
      return Response.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    if (password.length < 8) {
      return Response.json(
        { error: "Password must be at least 8 characters" },
        { status: 400 }
      );
    }
    if (password.length > 200) {
      return Response.json({ error: "Password is too long" }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    try {
      const { rows } = await getPool().query<{
        id: string;
        email: string;
        name: string;
      }>(
        `INSERT INTO users (email, name, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, email, name`,
        [email, name || email.split("@")[0], passwordHash]
      );
      await createSession(rows[0].id);
      return Response.json({ user: rows[0] }, { status: 201 });
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "23505") {
        return Response.json(
          { error: "An account with this email already exists" },
          { status: 409 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error("POST /api/auth/register failed", error);
    return Response.json({ error: "Failed to create account" }, { status: 500 });
  }
}
