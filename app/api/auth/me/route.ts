import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await connection();
  try {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ user: null }, { status: 401 });
    }
    return Response.json({ user });
  } catch (error) {
    console.error("GET /api/auth/me failed", error);
    return Response.json({ error: "Failed to load account" }, { status: 500 });
  }
}
