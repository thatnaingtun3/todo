import { getPool } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      password?: unknown;
    } | null;
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return Response.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const { rows } = await getPool().query<{
      id: string;
      email: string;
      name: string;
      passwordHash: string;
    }>(
      `SELECT id, email, name, password_hash AS "passwordHash"
       FROM users WHERE email = $1`,
      [email]
    );
    const user = rows[0];
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json(
        { error: "Wrong email or password" },
        { status: 401 }
      );
    }

    await createSession(user.id);
    return Response.json({
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    console.error("POST /api/auth/login failed", error);
    return Response.json({ error: "Failed to sign in" }, { status: 500 });
  }
}
