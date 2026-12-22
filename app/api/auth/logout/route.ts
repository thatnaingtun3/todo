import { destroySession } from "@/lib/auth";

export async function POST() {
  try {
    await destroySession();
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("POST /api/auth/logout failed", error);
    return Response.json({ error: "Failed to sign out" }, { status: 500 });
  }
}
